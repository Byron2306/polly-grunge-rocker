"""The Seventh Hand — write the Sonoris performance and combat map at 32 kHz."""
import json
from pathlib import Path
chart={}
parts=['Glass escapement','Seven against nine','Borrowed time','The conductor','Track seven','Counterweight','Unison fracture','All our names']
groups=[[7,9],[7,9],[5,5,6],[11,5],[7,9],[5,5,6],[11,5],[7,9]]
roots=[0,0,8,5,0,3,10,7,0,6,5,8,3,8,0,7,0,10,8,7,5,3,6,7,0,8,3,10,5,8,7,0]
theme=[0,7,14,15,6,10,7,12,19,18,15,14,7,10,6,2]
roles=['DRUMS','BASS','RHYTHM_GUITAR','LEAD_KEYS','VOCALS']
m=dict(schema='polly.pattern-map.v1',trackId='seven',durationMs=80000,tempoRegions=[dict(startMs=0,endMs=80000,bpm=192)],meterRegions=[],sections=[],layers={r:dict(role=r,events=[]) for r in roles},alignments=[])
def put(key,t,kind,*notes):
 chart.setdefault(key,[]).append([t,kind,*notes])
def drum(key,t,s,v):
 put(key,t,3,s,v)
for bar,r in enumerate(roots):
 base=80000*bar
 sec=bar//4
 if bar%4==0:m['sections'].append(dict(id=parts[sec],label=parts[sec],startMs=sec*10000,endMs=sec*10000+10000))
 cursor=0
 accents=[]
 for count in groups[sec]:
  accents.extend(cursor+x for x in {5:[0,3],6:[0,3],7:[0,3,5],9:[0,2,4,6],11:[0,3,6,9]}[count])
  m['meterRegions'].append(dict(startMs=(base+5000*cursor)/32,endMs=(base+5000*(cursor+count))/32,numerator=count,denominator=8))
  cursor+=count
 clean=bar in [0,1,16,17,31]
 phrase=theme[::-1] if sec in (2,5) else theme
 if clean or sec in (3,7):put('lead',base,5,79000,r+12,r+15,r+26)
 for i in range(16):
  t=base+5000*i
  main=i in accents
  if main:
   at=round(t/32);ids=[]
   for role in roles[:3]:
    ids.append(role+str(at))
    m['layers'][role]['events'].append(dict(id=ids[-1],role=role,kind='ACCENT',startMs=at,endMs=at+1,strength=1))
   m['alignments'].append(dict(id='lock'+str(at),startMs=at,endMs=at+1,eventIds=ids))
  tone=r+phrase[i]
  if clean:
   if i%2==0:put('guitars',t,6,32000,12+tone)
   if main:put('lead',t,6,43000,24+tone)
   if i in (0,7):put('bass',t,4,32700,r)
  else:
   if main or sec==6 and i%2==0:
    low=r if i<12 else r+[0,2,3,6][bar%4]
    put('guitars',t,0 if i==0 or sec==3 else 2,9700 if sec==3 else 4450,low,low+7)
    put('bass',t,4,8500,low)
   if sec in [1,2,5,6] and main and i<15:
    put('guitars',t+2500,2,2060,r,r+7)
   if sec in (3,7) and i in (0,5,9,12):
    put('lead',t,1,19100,r+24+[7,10,14,15][[0,5,9,12].index(i)])
   elif sec in [2,5] and bar%2:
    for j in range(2):put('lead',t+2500*j,1,3090,24+r+phrase[(i*2+j+bar)%16])
   elif main and i%3!=1:put('lead',t,6,16700,24+tone)
  if clean or i%2==0:put('lux',t,6 if clean else 1,12600,24+tone)
  for j in range(1 if clean else 2):put('sable',t+2500*j,6 if clean else 1,9900 if clean else 3190,19+r+phrase[i//4*4])
  # Iris plays the displaced version. Answer with tapped octave pairs over the low pedal.
  if clean or main or sec in (1,3,6,7):put('iris',t,6 if clean else 1,17000 if clean else 6060,19+tone)
  if not clean and (i+bar)%3==0:put('iris',t+2500,1,2940,31+tone)
  for k,key in enumerate(['drums','rook','blitz']):
   if clean:
    if main:drum(key,t,'h' if i else 'k',46+6*k)
    continue
   if main:drum(key,t,'k',112)
   if k==1 and (i<12 or main):drum(key,t+2500,'k',91)
   if i%2==0 or k==2:drum(key,t,'h',75 if main else 51)
   if i in ([4,12],[3,7,11,15],[2,6,10,14])[k]:drum(key,t,'s',109)
   if bar%4==3 and i>=12:
    for j in range(2):drum(key,t+2500*j,202-(2*(i-12)+j)*16,106-j*16)
   elif i==0 and bar%4==0:drum(key,t,820,104)
# The short calls have shared instrument assignments across the setlist.
for key,events in json.load(open('sonoris/pines.json')).items():
 if not key.startswith(('breaks','rivals')):continue
 idx=int(key[6:])
 for i in range(16):
  t=i*5000;strong=i in [0,3,5,7,10,13]
  if events[0][1]==3:
   drum(key,t,'k' if strong else 'h',116 if strong else 56)
   if i in [3,7,12,15]:drum(key,t,'s',113)
   if (i+idx)%3==0:drum(key,t+2500,102+i*5,94)
  elif key=='breaks5':put(key,t,4,4800,theme[i])
  else:
   put(key,t,1,5200,theme[(i+idx)%16]+19)
   if strong:put(key,t+2500,1,3150,theme[(i+idx)%16]+31)
for path,data in [('sonoris/seven.json',chart),('data/pattern-maps/seven.json',m)]:
 Path(path).write_text(json.dumps(data,separators=(',',':')))
