"""Run from repo root. Build R13 parts and 13 interchangeable solo phrases per song."""
from extreme import S, instruments, filt, mono, np, sp, Path
from scipy.signal import stft, istft
from scipy.ndimage import median_filter
from visitors import guitars
import sys
N=80*S
L=5*S//2
rng=np.random.default_rng(1337)
def save(name,x):
    x=np.clip(x,-.975,.975).astype('f')
    print(song,name,round(float(x.std()),4),flush=True)
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac',str(x.ndim),'-i','-','-c:a','libvorbis','-q:a','4',str(out/(name+'.ogg'))],input=x.tobytes(),check=True)

def split():
    # Complementary masks preserve the original mix when all four stems play.
    x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i','assets/music/'+song+'.ogg','-f','f32le','-ac','2','-ar',str(S),'-']),np.float32).reshape(N,2)
    f,t,z=stft(x.mean(1),S,nperseg=1536,noverlap=1152)
    mag=np.abs(z)
    harm=median_filter(mag,(1,19));perc=median_filter(mag,(13,1))
    drums=perc**2/(perc**2+harm**2+1e-10)
    bass=(1-drums)*np.clip((202-f[:,None])/100,0,1)
    lead=(1-drums-bass)*np.clip((f[:,None]-300)/300,0,1)*np.clip((mag/(perc+1e-7)-2)/6,0,.82)
    # Keep low-mid harmonics of the host riff even with a guest guitarist.
    residual=x.copy()
    for name,mask in [('drums',drums),('bass',bass),('lead',lead)]:
        y=istft(z*mask,S,nperseg=1536,noverlap=1152)[1][:N]
        save(name,y);residual-=y[:,None]
    save('guitars',residual)
    return x.std()

def parts():
    g=np.zeros((N,2));bass=np.zeros(N);kit=np.zeros(N)
    play,d,low=instruments(N,key,rng,g,kit,bass)
    lead=np.zeros_like(g);solo=instruments(N,key,rng,lead,None,None)[0]
    if song=='backline':
        for b in range(32):
            a=b*2.5
            k=([0,3,5,0] if b//4%2==0 else [7,5,3,0])[b%4]
            for i,r,l in [(0,0,3),(3,0,1),(4,0,3),(7,2,1),(8,0,4),(12,0,2),(14,3,2)]:
                play(a+i*.15625,[k+r,k+r+7,k+r+12],l*.15,l==1)
                low(a+i*.15625,k+r,l*.15)
            if b%4>=2:
                for j,v in enumerate([19,22,17,15] if b%4==2 else [14,15,12,12]):
                    solo(a+j*.625,[v+12],.52,clean=True)
            for i in [0,3,6,8,11]:d(a+i*.15625,'k')
            for i in [4,12]:d(a+i*.15625,'s',1.18)
            for i in range(0,16,2):d(a+i*.15625,'h',.46 if i%4 else .26)
            if b%2:
                for i in [13,14,15]:d(a+i*.15625,176-i*4,.7)
        save('drums',.55*np.tanh(mono(kit)*.155));save('bass',mono(bass)*.056)
        for name,y in [('guitars',g),('lead',lead)]:
            save(name,mono(np.stack([filt(c,105,4400) for c in y.T],1))*(.075 if y is g else .031))
        for name,y in guitars(g).items():save(name,y*.082)
        scale=.14
    else:
        scale=split()
        for who in ['sable','iris']:
            g.fill(0)
            for b in range(32):
                k=([0,0,3,5,0,7,5,3] if song=='rent' else [0,2,0,1,0,0,5,2])[b%8]
                a=b*2.5
                if who=='sable':
                    for i in range(32):
                        shift=[12,19,15,14,12,10,7,10][(i//4+b%2)%8]
                        if i%8!=7 or b%4==3:play(a+i*.078125,[k+7,k+shift],.082)
                else:
                    for i in range(16):
                        pitch=[12,19,24,27,24,19,15][i%7]
                        play(a+i*.15625,[k+pitch],.36 if i%7==0 else .176,clean=True)
            for c in range(2):
                y=filt(g[:,c],116,5200);delay=round(S*(.113 if who=='sable' else .234375))
                y[delay:]+=.32*y[:-delay];g[:,c]=y
            save(who,mono(g)*min(.102,scale*.67))
    kit.fill(0)
    for b in range(32):
        for i in range(32):
            u=b*2.5+i*.078125
            if i%2==0 or (i%8 in (1,3) and (b%4 in (1,3) or song=='chainsaw')):d(u,'k',1.14 if i%4==0 else .86)
            if i%8==(4 if song=='chainsaw' else 6):d(u,'s',1.25)
            if i%4==0:d(u,'h',.55)
            if b%4==3 and i>=26:d(u,192-(i-26)*15,.88)
    save('rook',.67*np.tanh(mono(kit)*min(.17,scale*1.12)))

def bank():
    clips=[];answers=[]
    rng=np.random.default_rng(400+len(song))
    # Order matches signatureNames in src/music/chemistry.ts.
    for i in range(13):
        g=np.zeros((L,2));kit=np.zeros(L);bass=np.zeros(L)
        play,d,low=instruments(L,key,rng,g,kit,bass)
        unit=2.5/32
        if i in (0,1) or i>=7:
            death=i==1 or i>=10
            for j in range(32):
                if death and (j%8<5 or j>=24):d(j*unit,'k',1.25)
                if not death and j in [0,6,10,16,19,24,30]:d(j*unit,'k',1.16)
                if j in ([4,12,20,28] if death else [3,8,9,14,20,24,25,28]):d(j*unit,'s',1.18)
                if i>=7 and j in [[0,6,12,24],[0,4,10,18,26],[0,7,14,16,23,30]][(i-7)%3]:d(j*unit,135,1.22)
                if j%4==0:d(j*unit,'h',.64)
                if i<2 and j%8 in [2,5,6,7]:d(j*unit,216-4*j,.84)
        if i==5:
            for j,p in enumerate([0,12,0,3,5,7,10,12,15,12,10,7,5,3,0,0]):low(j*unit*2,p,.148)
        if i in (2,3,4,6) or i>=7:
            style=i if i<7 else 2+(i-7)%3
            lines={2:[12,15,17,19,22,19,17,15],3:[24,23,19,15,17,14,15,12],
                   4:[12,19,24,27,24,19,15],6:[19,22,24,27,29,27,24,22,19,15,17,19,24]}
            line=lines[style]
            step={2:4,3:1,4:2,6:2}[style]
            for j in range(0,32,step):
                idx=j//(4 if style==3 else step)
                pitch=line[(idx+dict(glam=0,rent=2,backline=3,chainsaw=5,punk=1)[song])%len(line)]
                if song=='chainsaw' and j%8==4:pitch+=1
                if i>=10:pitch+=7 if j<16 else 0
                notes=[pitch,pitch+7] if style==2 else [pitch+12]
                play(j*unit,notes,unit*step*(1.36 if style==4 else .99),clean=style==4)
            for c in range(2):
                y=filt(g[:,c],160,5400);delay=round(S*(.15625+.018*c))
                y[delay:]+=.26*y[:-delay];g[:,c]=y
        if i>=7:
            answer=mono(kit)[:,None]*np.ones((1,2))*.103
            answer[-640:]*=np.linspace(1,0,640)[:,None];answers.append(answer)
            kit.fill(0)
        clip=mono(g)*.109+mono(kit)[:,None]*.103+mono(bass)[:,None]*.132
        clip[-640:]*=np.linspace(1,0,640)[:,None];clips.append(clip)
    save('breaks',np.concatenate(clips+answers))
for song,key in [('glam',82.407),('rent',73.416),('chainsaw',82.407),('backline',73.416),('punk',73.416)]:
    if len(sys.argv)>1 and song not in sys.argv and '--banks' not in sys.argv:continue
    out=Path('sonoris/tour')/song;out.mkdir(parents=True,exist_ok=True)
    bank()
    if song not in ('glam','punk') and '--banks' not in sys.argv:parts()
