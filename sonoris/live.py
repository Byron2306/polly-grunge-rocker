"""Glass Crown • alternate seats, rendered against the original Sonoris bar grid."""
from pathlib import Path
import sys
delivery=Path(sys.argv[1]) if len(sys.argv)>1 else Path('dist')
delivery.mkdir(parents=True,exist_ok=True)
from extreme import S,instruments,mono,filt,lufs,encode,sp,np,Path
out=Path('sonoris/glass-crown')
n=80*S
rng=np.random.default_rng(1206)
rook=np.zeros(n,'f')
sable=np.zeros((n,2),'f');iris=np.zeros_like(sable)
trem,d,_=instruments(n,82.407,rng,sable,rook,None)
tap,_,_=instruments(n,82.407,rng,iris,None,None)
# Pick attack on each alternating foot, short low-end thump and a narrow beater click.
t=np.arange(round(.15*S))/S
click=filt(rng.normal(size=len(t)),2050,5300)*np.exp(-125*t)
for bar in range(32):
 a=bar*2.5;j=bar%4;part=bar//4
 big=part in (0,3,5,7)
 k=([0,10,5,7] if big else [0,3,0,5] if part!=6 else [8,10,7,3])[j]
 for i in range(32):
  u=a+i*2.5/32
  if i%2==0 or (part in [0,3,6,7] and i%8 in [1,3]) or (j==3 and i>=24):
   if i not in ([12,14,22,30] if not big else [14,30]):
    v=1.15 if i%4==0 else .88 if i%2==0 else .69
    d(u,'k',v)
    idx=round(u*S);rook[idx:idx+len(click)]+=.9*v*click[:n-idx]
  if i%8==4 or (part in (3,6,7) and i%8==2):d(u,'s',1.15 if i%8==4 else .72)
  if i%4==0:d(u,'h',.9 if i%8==0 else .49)
  if i==24:d(u,940,1.3);d(u+.105,1380,1.1)
  if j==3 and i in (25,27,29,31):d(u,212-(i-25)*19,1.1)
  # Two high voices move against a low pedal. Leave space for the downbeat warning.
  if i not in (24,25,31) and (big or i%8<6):
   top=([19,20,19,15,17,15,14,12] if j%2==0 else [12,15,14,12,19,17,15,14])[i//4]
   trem(u,[k,k+7,k+top],.085,palm=False)
   if i%4==0:trem(u,[k+top+12],.21,clean=True)
  if i%2==0 and i not in (24,30):
   z=i//2
   note=[0,12,19,15,24,19,14][z%7]
   tap(u,[k+note],.295 if z in (0,7,14) else .126,clean=z%7!=0)
   if z in (0,7,14):tap(u,[k,k+7],.19,palm=True)
def save(name,v,gain):
 v=mono(v)*gain
 v[-1200:]*=np.linspace(1,0,1200).reshape((-1,)+(1,)*(v.ndim-1))
 v=np.clip(v,-.985,.985).astype('f')
 sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac',str(v.ndim),'-i','-','-sample_fmt','s16',str(out/(name+'.flac'))],input=v.tobytes(),check=True)
for g,delay in [(sable,.095),(iris,.234375)]:
 for c in range(2):
  v=filt(g[:,c],110,5650)
  ix=round((delay+.013*c)*S)
  v[ix:]+=(.23 if g is sable else .39)*v[:-ix]
  g[:,c]=v
save('rook',rook,.102);save('sable',sable,.097);save('iris',iris,.091)
def read(name):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(out/(name+'.flac')),'-f','f32le','-ac','2','-']),np.float32).reshape(n,2)
bed=read('lead')+read('bass')
def mix(d,g):
 x=(bed+read(d)+read(g))*1.12
 print(d,g,lufs(x))
 return np.clip(x,-.99,.99)
both=mix('rook','sable')
encode(both,delivery/('Glass-Crown-Rook-Sable.mp3'))
demo=np.concatenate([mix(d,g)[:S*10] for d,g in [('drums','guitars'),('rook','guitars'),('rook','sable'),('drums','sable')]])
for i in range(4):
 demo[i*S*10:i*S*10+200]*=np.linspace(0,1,200)[:,None]
 demo[(i+1)*S*10-200:(i+1)*S*10]*=np.linspace(1,0,200)[:,None]
encode(demo,delivery/('Glass-Crown-Seat-Test.mp3'))
