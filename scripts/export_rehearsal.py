"""Run python -m scripts.export_rehearsal from the project root."""
import json
from pathlib import Path
from fusion_lab.chainsaw_diplomacy import build_chainsaw_diplomacy, chainsaw_riff_schedule


def export(host, gestures):
    beat = 60000 / host.bpm
    bar = beat * host.numerator * 4 / host.denominator
    duration = host.sections[-1].end_bar * bar
    span = dict(startMs=0, endMs=duration)
    layers, locks = {}, {}
    for role, track in host.tracks.items():
        events = []
        layers[role] = dict(role=role, events=events)
        # Collapse chords and drum stacks to one cue per role. Leave room between cues.
        accents = {}
        for note in track.events:
            if note.start_tick % host.ticks_per_beat == 0:
                accents[note.start_tick] = max(note.velocity, accents.get(note.start_tick, 0))
        for tick, velocity in sorted(accents.items()):
            ms = tick * beat / host.ticks_per_beat
            if ms >= duration:
                continue
            key = f'{role}-{tick}'
            events.append(dict(id=key, role=role, kind='ACCENT', startMs=ms,
                               endMs=min(ms+1, duration), strength=velocity/127,
                               patternId=gestures[int(ms/bar)]))
            locks.setdefault(tick, {})[role] = key
    alignments = []
    for tick, roles in sorted(locks.items()):
        if {'DRUMS','BASS','RHYTHM_GUITAR'} <= roles.keys():
            ms = tick * beat / host.ticks_per_beat
            alignments.append(dict(id=f'lock-{tick}', startMs=ms, endMs=ms+1,
                                   eventIds=list(roles.values()), label='Band lock'))
    return dict(schema='polly.pattern-map.v1', trackId=host.id, durationMs=duration,
                tempoRegions=[dict(**span, bpm=host.bpm)],
                meterRegions=[dict(**span,numerator=host.numerator,denominator=host.denominator)],
                sections=[dict(id=s.id,label=s.id.replace('_',' ').title(),
                               startMs=s.start_bar*bar,endMs=s.end_bar*bar) for s in host.sections],
                layers=layers,alignments=alignments)


if __name__ == '__main__':
    result = export(build_chainsaw_diplomacy(), [row.gesture.value for row in chainsaw_riff_schedule()])
    Path('data/pattern-maps/chainsaw.json').write_text(json.dumps(result, indent=2)+'\n')
    print(len(result['alignments']), 'band locks')
