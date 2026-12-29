from scipy.io import wavfile
from scipy import signal
from glob import glob
import numpy as np
s,x=wavfile.read(__import__('sys').argv[1]);x=x.mean(axis=1)/32768;print(s,len(x)/s,abs(x).max(),np.std(x))
f,t,z=signal.stft(x,s,nperseg=2048,noverlap=1808)
w=abs(z)
def onset(a,b):
 y=w[(f>=a)&(f<b)]
 flux=np.maximum(0,np.diff(y,axis=1,prepend=0)).sum(axis=0)
 return flux/np.percentile(flux,98)
low=onset(35,145); mid=onset(160,1800);hi=onset(3500,11500)
v=low+mid+hi
import json
from pathlib import Path
plan=json.loads(Path('sonoris/rent-plan.json').read_text())
bpm=plan['musical_frame']['tempo_bpm']
length=round(len(x)*1000/s)
bar=240000/bpm
sections=[dict(id=sec['section'],label=sec['section'],startMs=sec['start_bar']*bar,endMs=sec['end_bar']*bar) for sec in plan['sections']]
layers={r:dict(role=r,events=[]) for r in ['DRUMS','BASS','RHYTHM_GUITAR','LEAD_KEYS','VOCALS']}
locks=[]
# These are attack proxies in the stereo mix, not separated instrumental stems.
for n,ms in enumerate(np.arange(0,length,bar/4)):
 window=np.where(abs(t*1000-ms)<=55)[0]
 k=window[v[window].argmax()]
 if v[k]<0.38: continue
 start=round(t[k]*1000)
 ids=[]
 for role,band,threshold in [('DRUMS',hi,0),('BASS',low,.25),('RHYTHM_GUITAR',mid,.35)]:
  strength=float(max(band[max(k-3,0):k+4]))
  if strength<threshold:continue
  key=f'{role}-{n}'
  ids.append(key)
  layers[role]['events'].append(dict(id=key,role=role,kind='ACCENT',strength=min(1,strength),startMs=start,endMs=start+1))
 if len(ids)==3 and v[k]>1.7:
  locks.append(dict(id=f'lock-{n}',eventIds=ids,startMs=start,endMs=start+1))
span=dict(startMs=0,endMs=length)
out=dict(schema='polly.pattern-map.v1',trackId='rent',durationMs=length,tempoRegions=[dict(**span,bpm=bpm)],meterRegions=[dict(**span,numerator=4,denominator=4)],sections=sections,layers=layers,alignments=locks)
Path('data/pattern-maps/rent.json').write_text(json.dumps(out,indent=2))
print(len(layers['DRUMS']['events']),len(locks))
