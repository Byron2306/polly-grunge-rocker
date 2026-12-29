"""Render two isolated guest parts against Polly's original masters and Pattern Maps.
Run from repository root with numpy, scipy and ffmpeg installed.
"""
import json,subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
S=24000
def band(y,lo,hi):
    return sosfilt(butter(3,[lo,hi],fs=S,btype='bandpass',output='sos'),y)
def render(track):
    rng=np.random.default_rng(602)
    score=json.loads(Path('data/pattern-maps/'+track+'.json').read_text())
    base=Path('assets/music')/track
    host=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(base)+'.ogg','-ar',str(S),'-ac','1','-f','f32le','-']),np.float32)
    beat=60/score['tempoRegions'][0]['bpm']
    count=round(score['durationMs']*.001*S)
    assert abs(len(host)-count)<100
    host=host[:count]
    kit=np.zeros(count);weight=np.zeros(count)
    anchors=np.array([e['startMs']*.001 for e in score['layers']['DRUMS']['events']])
    def hit(sec,kind,vol):
        near=anchors[np.argmin(abs(anchors-sec))]
        if abs(near-sec)<.043: sec=near
        pos=round(sec*S)
        t=np.arange(min(int(.44*S),count-pos))/S
        n=rng.normal(size=len(t))
        if kind=='k':
            v=np.sin(2*np.pi*(53*t+1.5*(1-np.exp(-t*66))))*np.exp(-21*t)+.26*n*np.exp(-360*t)
        elif kind=='s':
            v=.65*band(n,640,8900)*np.exp(-25*t)+.54*np.sin(2*np.pi*183*t)*np.exp(-30*t)
        elif kind=='t':
            v=np.sin(2*np.pi*(104*t+.5*(1-np.exp(-t*55))))*np.exp(-16*t)+.18*n*np.exp(-60*t)
        else:
            v=band(n,5400,10700)*np.exp(-(11 if kind=='c' else 40)*t)
        kit[pos:pos+len(t)]+=v*vol*rng.uniform(.93,1.04)*np.minimum(1,t*1800)
    for section in score['sections']:
        start=section['startMs']/1000
        bars=round((section['endMs']/1000-start)/(4*beat))
        sparse=section['id'] in ['Break','bridge','solo']
        for i in range(bars):
            a=start+4*i*beat
            last=i==bars-1
            if i==0:hit(a,'c',.39)
            # Punk offbeat pushes, with D-beat answers at phrase ends.
            if last or (not sparse and i%2==1):
                for step in ([0,3,6,8,11] if beat>.5 else [0,6,10]):hit(a+step*beat/4,'k',.82)
                for step in [4,12]:hit(a+step*beat/4,'s',.86)
                for step in range(0,16,2):hit(a+step*beat/4,'h',.26 if step%4 else .17)
                if last:
                    for k,voice in enumerate('stt'):hit(a+(13+k)*beat/4,voice,.56+.1*k)
            elif not sparse:
                hit(a+beat*1.5,'k',.68);hit(a+beat*3.5,'s',.48)
                for step in [1,3,5,7]:hit(a+step*beat/2,'h',.25)
            # Doom weight blooms on downbeats, leaving turnarounds open.
            dur=beat*(2 if last else 3.85 if sparse or i%2==0 else 2.7)
            ix=round(a*S);t=np.arange(round(dur*S))/S
            weight[ix:ix+len(t)]=np.minimum(1,t/.045)*np.clip((dur-t)/.16,0,1)
    # Parallel bass resynthesis follows actual low frequencies, not assumed score pitches.
    low=band(host,34,134)
    env=np.sqrt(np.maximum(0,sosfilt(butter(2,4,fs=S,output='sos'),low**2)))
    drive=low/(env+.012)
    bass=band(np.tanh(2.4*drive+.32),44,1100)*weight
    # Small room reflections for the dry kit.
    for ms,k in [(21,.17),(37,.1),(58,.07)]:
        delay=ms*S//1000
        kit[delay:]+=k*kit[:-delay]
    parts=np.stack([kit,bass],axis=1)
    parts*=host.std()*np.array([.27,.32])/parts.std(axis=0)
    parts[-480:]*=np.linspace(1,0,480)[:,None]
    assert abs(parts).max()<1
    print(track,'rms',parts.std(axis=0),'peak',abs(parts).max())
    wav='/tmp/'+track+'-guests.wav'
    write(wav,S,(parts*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',wav,'-joint_stereo','0','-b:a','144k',str(base)+'-guests.mp3'],check=True)
if __name__=='__main__':
    for track in ['rent','chainsaw']:render(track)
