"""Export Polly's existing offline performance scripts to compact note events.
Run from repo root. Only the specified trusted score loops execute, no audio I/O.
"""
from pathlib import Path
import json
from textwrap import dedent

def segment(name,start,end):
    s=Path('sonoris/'+name+'.py').read_text()
    return dedent(s[s.index(start):s.index(end,s.index(start))].rstrip())

def score(song):
    data={}
    def collect(name):
        events=data.setdefault(name,[])
        def play(t,notes,dur,palm=False,clean=False):
            events.append([round(t*32000),2 if palm else 1 if clean else 0,round(dur*32000),*notes])
        def drum(t,voice,vol=1):
            events.append([round(t*32000),3,voice,round(vol*100)])
        def low(t,note,d):events.append([round(t*32000),4,round(d*32000),note])
        return play,drum,low
    def run(code,**names):
        env=dict(song=song,collect=collect,mark=lambda *args:None,sections=[],align=[],roles=[],chart={'layers':{k:{'events':[]} for k in ('BASS','DRUMS','RHYTHM_GUITAR')}})
        env.update(names)
        exec(code,env)
    g,d,b=collect('guitars')[0],collect('drums')[1],collect('bass')[2]
    solo=collect('lead')[0]
    if song=='glam':
        run(segment('glam','for bar in range(32):','score=dict'),g=g,d=d,b=b,solo=solo)
        code=segment('live','for bar in range(32):','def save').splitlines()
        run('\n'.join(line for line in code if 'idx=round' not in line),trem=collect('sable')[0],tap=collect('iris')[0],d=collect('rook')[1])
    elif song=='punk':
        run("for name in ['drums','bass','guitars','lead','blitz','rook','iris','lux','sable']:\n    play,drum,low=collect(name)\n"+'\n'.join("    "+line for line in segment('punk','    for bar in range(64):',"    if name in ['rook','drums'").splitlines()))
    else:
        if song=='backline':
            run(segment('tour','        for b in range(32):',"        save('drums'"),play=g,d=d,low=b,solo=solo)
        for who in ('sable','iris'):
            if song=='backline':
                code=segment('visitors','        for bar in range(32):','        for c in range(2):')
            else:
                code=segment('tour','            for b in range(32):','            for c in range(2):')
            run(code,name=who,who=who,play=collect(who)[0])
        run(segment('tour','    for b in range(32):\n        for i in range(32):','    save(\'rook\''),d=collect('rook')[1])
    helpers=segment('rivals','    def attack','    def shine')
    if song!='punk':
        run(helpers+'\n'+segment('rivals','        for b in range(32):','        shine()'),play=collect('lux')[0],drum=collect('blitz')[1])
    for i in range(13):
        name='breaks'+str(i)
        run(segment('tour','        unit=2.5/32','            for c in range(2):'),i=i,play=collect(name)[0],low=collect(name)[2],d=collect('breaks'+str(i+6) if i>=7 else name)[1])
    slot=0
    for d,r in [(2,-1),(-1,3),(2,0),(2,1),(2,2),(0,3),(1,3),(2,3)]:
        play=collect('rivals'+str(slot))[0] if r>=0 else None
        slot+=int(r>=0)
        drum=collect('rivals'+str(slot))[1] if d>=0 else None
        slot+=int(d>=0)
        run(helpers+'\n'+segment('rivals','        for j in range(32):\n            t=j','        shine()'),d=d,r=r,play=play,drum=drum)
    return {k:v for k,v in data.items() if v}

if __name__=='__main__':
    for song in ('glam','punk','backline','rent','chainsaw'):
        tracks=score(song)
        assert len(tracks)==(38 if song in ('rent','chainsaw') else 42)
        print(song,len(tracks),sum(map(len,tracks.values())))
        Path('sonoris/'+song+'.json').write_text(json.dumps(tracks,separators=(',',':'))+'\n')
