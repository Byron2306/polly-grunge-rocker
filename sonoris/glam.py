"""Glass Crown. Original Sonoris synthesis, no samples or external recordings."""
from extreme import S,instruments,mono,filt,encode,root
from pathlib import Path
import json,numpy as np, subprocess as sp
out=Path('sonoris/glass-crown');out.mkdir(exist_ok=True)
n=S*80
rhythm=np.zeros((n,2),'f');lead=np.zeros_like(rhythm)
kit=np.zeros(n,'f');bass=np.zeros(n,'f')
rng=np.random.default_rng(1103)
g,d,b=instruments(n,82.407,rng,rhythm,kit,bass)
solo,_,_=instruments(n,82.407,rng,lead,None,None)
roles=['DRUMS','BASS','RHYTHM_GUITAR','LEAD_KEYS','VOCALS']
layers={r:dict(role=r,events=[]) for r in roles}
sections=[];align=[]
def mark(i,t,kind='ONSET'):
 r=roles[i];ms=round(t*1000);id=f'{r}-{ms}'
 layers[r]['events'].append(dict(id=id,role=r,startMs=ms,endMs=ms+80,kind=kind,strength=1))
 return id
for bar in range(32):
 part=bar//4;j=bar%4;a=bar*2.5
 if not j:
  label=['Marquee','Flash','Gold dust','Glass crown','Mirror','Solo','Vice','Curtain'][part]
  sections.append(dict(id=label,label=label,startMs=part*10000,endMs=(part+1)*10000))
 big=part in (0,3,5,7)
 k=([0,10,5,7] if big else [0,3,0,5] if part!=6 else [8,10,7,3])[j]
 for i in range(8):
  t=a+i*.3125
  d(t,'h',.32 if i%2 else .52)
  if i in [0,3,4,7]:d(t,'k',1.24)
  if i in [2,6]:d(t,'s',1.35);d(t+.028,'s',.43)
  if i==6:d(t,940,.8);d(t+.105,1380,.65)
  if i==7 and j==3:
   for m in range(3):d(t+m*.095,176-m*38,.91)
  if i%2==0:mark(0,t,'ACCENT' if not i else 'ONSET')
  b(t,k+(12 if i==5 else 0),.294);mark(1,t)
  if i in ([0,3,5,6] if big else [0,1,2,3,5,7]):
   palm=not big and i in [1,2,5]
   g(t,[k,k+7,k+12],.19 if palm else .79 if not i else .335,palm=palm);mark(2,t)
 for i,v in enumerate(([19,24,22,19,15,17,19,22] if j%2==0 else [24,27,26,22,19,15,17,14]) if big else [12,15,19,17]):
  if not big and i<2:continue
  t=a+i*(.3125 if big else .625)
  if big and i in [1,5] and part!=5:continue
  solo(t,[v+(12 if part==5 else 0)],.63 if i%2==0 else .31,clean=True);mark(3,t)
 align.append(dict(id='star'+str(bar),startMs=bar*2500,endMs=bar*2500+80,eventIds=[r+'-'+str(bar*2500) for r in roles[:3]],label='Downbeat'))
score=dict(schema='polly.pattern-map.v1',trackId='glam',durationMs=80000,tempoRegions=[dict(startMs=0,endMs=80000,bpm=96)],meterRegions=[dict(startMs=0,endMs=80000,numerator=4,denominator=4)],sections=sections,layers=layers,alignments=align)
Path('data/pattern-maps/glam.json').write_text(json.dumps(score))
for ch in range(2):
 rhythm[:,ch]=filt(rhythm[:,ch],115,5150)
 lead[:,ch]=filt(lead[:,ch],180,6100)
 delay=round(S*(.3125 if ch else .46875))
 lead[delay:,ch]+=.31*lead[:-delay,ch]
mix=np.zeros_like(lead)
for name,x,gain in [('drums',kit,.086),('bass',bass,.068),('guitars',rhythm,.083),('lead',lead,.054)]:
 v=mono(x)*gain
 if v.ndim==1:v=np.repeat(v[:,None],2,axis=1)
 v[-1200:]*=np.linspace(1,0,1200)[:,None]
 mix+=v
 sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i','-','-sample_fmt','s16',str(out/(name+'.flac'))],input=v.astype('f').tobytes(),check=True)
mix=np.tanh(mix*1.25)*.93
encode(mix,root/'glam.mp3')
encode(mix,root/'glam.ogg')
