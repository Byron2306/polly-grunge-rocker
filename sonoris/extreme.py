"""Sonoris audition renders. Uses Polly's existing recordings and their Pattern Maps."""
import json, subprocess as sp, re
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
S=32000
root=Path('assets/music')
def filt(x,lo,hi):
    return sosfilt(butter(3,[lo,hi],fs=S,btype='bandpass',output='sos'),x)
def mono(x):
    return x/np.maximum(x.std(),1e-6)
def lufs(x):
    r=sp.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(S),'-ac','2','-i','-','-af','ebur128','-f','null','-'],input=x.astype('f').tobytes(),stderr=sp.PIPE,check=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r.stderr.decode())[-1])
def encode(x,path):
    sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i','-','-b:a','144k',str(path)],input=x.astype('f').tobytes(),check=True)
def instruments(n,tonic,rng,guitar,kit,bottom):
        def put(dst,start,x):
            ix=round(start*S)
            if ix<n:dst[ix:ix+len(x)]+=x[:n-ix]
        def play(start,notes,dur,palm=False,clean=False):
            for ch in range(2):
                t=np.arange(int(S*dur))/S
                pick=rng.normal(size=len(t))*np.exp(-t*200)
                a=np.zeros_like(t)
                for note in notes:
                    f=tonic*2**((note+(ch-.5)*.09)/12)
                    phase=2*np.pi*f*(t+.00054*(1-np.exp(-65*t)))
                    for h in range(1,15):
                        a+=np.sin(phase*h*(1+h*h*.000009))*np.sin(.39*h)*np.exp(-t*h*1.9)/(h**.79)
                env=np.clip((dur-t)/.018,0,1)*np.minimum(1,t*950)
                dry=a*np.exp(-t*(18 if palm else 3))+.18*pick
                v=np.tanh(dry*(1.4 if clean else 6.8))*env
                put(guitar[:,ch],start+ch*.009+rng.random()*.003,v)
        def drum(start,voice,vol=1):
            t=np.arange(int(S*.4))/S
            r=rng.normal(size=len(t))
            if voice=='k':v=np.sin(6.283*(54*t+1.9*(1-np.exp(-60*t))))*np.exp(-t*22)+.48*r*np.exp(-330*t)
            elif voice=='s':v=.8*filt(r,540,10000)*np.exp(-t*22)+np.sin(6.283*193*t)*np.exp(-t*29)
            elif voice=='h':v=filt(r,6100,13400)*np.exp(-t*21)
            else:v=np.sin(6.283*(voice*t+.4*(1-np.exp(-55*t))))*np.exp(-t*14)+.2*r*np.exp(-t*80)
            put(kit,start,v*vol*rng.uniform(.9,1.06))
        def low(start,note,d):
            t=np.arange(round(S*d))/S
            w=np.pi*tonic*2**(note/12)*t
            put(bottom,start,np.tanh(2*np.sin(w)+.6*np.sin(2*w))*np.minimum(1,t*600)*np.clip((d-t)/.025,0,1))
        return play,drum,low

def render(track):
    host=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(root/(track+'.ogg')),'-ar',str(S),'-ac','2','-f','f32le','-']),np.float32).reshape(-1,2)
    score=json.loads(Path('data/pattern-maps/'+track+'.json').read_text())
    n=len(host)
    assert n==80*S
    target=lufs(host)
    print(track,target)
    # Two fast Thrash bars occupy one Grunge bar. Both resolve to the same phrase clock.
    step=60/score['tempoRegions'][0]['bpm']/(4 if track=='rent' else 2)
    tonic=73.416 if track=='rent' else 92.499
    auditions=[host[:10*S].copy()]
    for style in ['black','death','prog']:
        rng=np.random.default_rng(113)
        guitar=np.zeros((n,2));kit=np.zeros(n);bottom=np.zeros(n)
        play,drum,low=instruments(n,tonic,rng,guitar,kit,bottom)
        for si,section in enumerate(score['sections']):
            a=section['startMs']/1000
            bars=round((section['endMs']/1000-a)/(16*step))
            for b in range(bars):
                base=a+b*16*step
                alt=(b+si)%2
                last=b==bars-1
                if style=='black':
                    # Rapid alternating picks, an open fifth and a descending upper voice.
                    line=([19,20,19,15,17,15,14,12] if alt else [12,15,14,12,19,17,15,14])
                    for i in range(32):
                        j=i//4
                        play(base+i*step/2,[12,line[j]+12 if last else line[j]+12-12*(si%3==1)],step*.51)
                        if i%2==0:drum(base+i*step/2,'s' if i%4 else 'k',.78)
                        if i%4==0:drum(base+i*step/2,'h',.43)
                    for j in range(4):low(base+j*step*4,[0,0,3,5 if alt else 0][j],step*3.8)
                elif style=='death':
                    # Paired kick runs and gated low power chords with a half-time snare.
                    hits=([0,1,2,5,6,8,11,12,14] if alt else [0,1,3,4,6,8,10,11,12,15])
                    for j,i in enumerate(hits):
                        key=([0,0,1,0,0,6,5,0,3,1] if last else [0,0,0,1,0,0,3,1,0,0])[j]
                        u=base+i*step
                        play(u,[key,key+7],step*.79,True);low(u,key,step*.73)
                        drum(u,'k',1.12)
                        if key==0:drum(u+step*.5,'k',.88)
                    for i in [4,12]:drum(base+i*step,'s',1.55)
                    for i in [0,3,6,8,11,14]:drum(base+i*step,'h',.45)
                else:
                    # 7+7+2 sixteenths. Clean tapped notes ring over displaced bass.
                    for j,i in enumerate([0,3,5,7,10,12,14]):
                        u=base+i*step
                        key=[0,7,3,0,5,7,0][j]
                        low(u,key,step*1.8);drum(u,'k',.9);drum(u,[143,177,116][j%3],.8)
                    for i in range(16):
                        k=([12,19,26,15,22,14,19] if alt else [12,19,24,14,22,17,26])[i%7]
                        play(base+i*step,[k+12 if last and i>11 else k],step*2.15,clean=True)
                        if i in [3,10]:drum(base+i*step,'s')
                        if i%2==0:drum(base+i*step,'h',.37)
        for ch in range(2):
            v=filt(guitar[:,ch],95,4600)
            v=filt(np.tanh(v*1.4),86,5100)
            for ms in ([37,97,144,202] if style=='black' else [24] if style=='death' else [156,312]):
                k=round(S*ms*.001)
                v[k:]+=.18*v[:-k]
            guitar[:,ch]=mono(v)
        guest=guitar*(.63 if style=='death' else .89)+(mono(kit)*(.74 if style=='death' else .47)+mono(bottom)*.46)[:,None]
        guest[-1280:]*=np.linspace(1,0,1280)[:,None]
        guest*=10**((target-lufs(guest))/20)
        mix=host*.62+guest*.83
        mix=np.tanh(mix*1.16)
        mix*=10**((target-lufs(mix))/20)
        mix=np.clip(mix,-.97,.97)
        print(style,lufs(mix),abs(mix).max())
        encode(mix,root/(track+'-'+style+'.mp3'))
        auditions.append(mix[:10*S].copy())
    if track=='rent':
        for x in auditions:
            x[:320]*=np.linspace(0,1,320)[:,None];x[-3200:]*=np.linspace(1,0,3200)[:,None]
            x*=10**((-17-lufs(x))/20)
        encode(np.concatenate(auditions),'Polly-R8-Soundcheck.mp3')
if __name__=='__main__':
    for name in ['rent','chainsaw']:render(name)
