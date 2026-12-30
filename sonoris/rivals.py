"""Blitz and Lux guest session. Mirrors the clock and key of each tour arrangement."""
import sys
from extreme import S,np,Path,mono,filt,instruments,sp
def save(name,x):
    x=np.clip(x,-.975,.975).astype('f')
    print(song,name,round(float(x.std()),4),flush=True)
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac',str(x.ndim),'-i','-','-c:a','libvorbis','-q:a','4',str(out/(name+'.ogg'))],input=x.tobytes(),check=True)

L=S*5//2
for song,key in [('glam',82.407),('rent',73.416),('chainsaw',82.407),('backline',73.416),('punk',73.416)]:
    if len(sys.argv)>1 and song not in sys.argv:continue
    out=Path('sonoris/tour')/song
    rng=np.random.default_rng(680)
    def take(n):
        global g,kit,play,drum
        g=np.zeros((n,2));kit=np.zeros(n)
        play,drum,_=instruments(n,key,rng,g,kit,None)
    def attack(t,i,fill):
        if i%4 in [0,2,3] and (i%8<4 or i%4==0):drum(t,'k',1.1)
        if i%4==2:drum(t,'s',1.35)
        if i%2==0:drum(t,'h',.68 if i%8==0 else .42)
        if fill and i>=24:drum(t,247-(i-24)*19,.94)
    def root(b):
        if song=='glam':
            part=b//4
            return ([0,10,5,7] if part in (0,3,5,7) else [0,3,0,5] if part!=6 else [8,10,7,3])[b%4]
        if song=='backline':return ([0,3,5,0] if b//4%2==0 else [7,5,3,0])[b%4]
        return ([0,0,3,5,0,7,5,3] if song=='rent' else [0,2,0,1,0,0,5,2])[b%8]
    def shine():
        for c in range(2):
            y=filt(g[:,c],145,6800);delay=round((.214+.035*c)*S)
            y[delay:]+=.31*y[:-delay];g[:,c]=y
        g[-420:]*=np.linspace(1,0,420)[:,None]
    if song!='punk':
        take(L*32)
        for b in range(32):
            k=root(b)
            for j in range(32):attack(b*2.5+j*.078125,j,b%4==3)
            for j,l in [(0,5),(6,2),(8,3),(11,1),(12,4)]:
                play(b*2.5+j*.15625,[k+7,k+12,k+(16 if j in [6,11] else 19)],l*.152)
            if b%2:
                for j,p in enumerate([24,26,28,31]):play(b*2.5+(12+j)*.15625,[k+p],.18,clean=True)
        shine()
        scale=.37 if song=='chainsaw' else 1
        save('lux',mono(g)*.087*scale);save('blitz',.63*np.tanh(mono(kit)*.156)*scale)
    clips=[]
    # Two individual solos, then six guitar and kit pairs interleaved.
    for idx,(d,r) in enumerate([(2,-1),(-1,3),(2,0),(2,1),(2,2),(0,3),(1,3),(2,3)]):
        take(L)
        for j in range(32):
            t=j*.078125
            if d==2:attack(t,j,True)
            if d==1:drum(t,'k',1.1)
            if d==0 and j in (0,6,12,16,22,24):drum(t,'k')
            if d in (0,1) and j%8==4:drum(t,'s',1.28)
            if d>=0 and j%8==0:drum(t,'h',.77)
            if r==3 and j%2==0:
                p=[24,28,31,33,36,35,33,31,28,31,28,26,24,28,31,36][j//2]
                play(t,[p,p-12] if j%4==0 else [p],.19)
            if r==1:play(t,[24,19,15,14][j//8:j//8+1],.083)
            if r==0 and j%4==0:play(t,[12,19,24],.29)
            if r==2 and j%2==0:play(t,[[12,19,24,27,19,24,15][(j//2)%7]],.24,clean=True)
        shine()
        if r>=0:clips.append(mono(g)*.11)
        if d>=0:
            kit[-320:]*=np.linspace(1,0,320)
            clips.append(np.repeat((mono(kit)*.102)[:,None],2,axis=1))
    save('rivals',np.concatenate(clips))
