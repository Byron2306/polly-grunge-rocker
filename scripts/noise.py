"""Nobody Owns the Noise. 32k Sonoris score. Movements 2 and 3 are concert variations."""
from pathlib import Path
import json,sys
mv=int(sys.argv[1]) if len(sys.argv)>1 else 1
parts=['Grunge','Punk','Glam','Thrash','Death','Black','Prog','All In']
roots=[0,3,10,5,0,10,5,7,8,10,0,3,0,0,6,5,0,1,3,1,0,8,3,10,0,6,5,7,8,10,0,0]
hook=[12,12,19,17,15,14,12,10,12,19,22,24,22,19,17,15]
if mv==2:
 parts=['Black','Death','Thrash','Grunge','Prog','Glam','Punk','All In']
 roots=[0,8,3,10,0,1,6,3,0,0,5,6,8,5,10,7,0,1,5,6,3,10,8,7,0,3,10,5,8,7,0,0]
 hook=[36-x for x in hook[::-1]]
if mv==3:
 parts=['Prog','Grunge','Death','Black','Thrash','Punk','Glam','All In']
 roots=[0,7,8,10,0,5,3,10,0,1,6,5,0,8,10,3,0,3,6,7,8,10,3,5,8,10,0,7,8,10,0,0]
chart={}
roles=['DRUMS','BASS','RHYTHM_GUITAR','LEAD_KEYS','VOCALS']
m=dict(schema='polly.pattern-map.v1',trackId='noise',durationMs=80000,tempoRegions=[dict(startMs=0,endMs=80000,bpm=192)],meterRegions=[],sections=[],layers={r:dict(role=r,events=[]) for r in roles},alignments=[])
def put(key,t,*event):
 chart.setdefault(key,[]).append([t,*event])
def power(t,n,d,mute=False):put('guitars',t,2 if mute else 0,d,n,n+7)
for b,r in enumerate(roots):
 base=80000*b
 genre=parts[b//4]
 if b%4==0:m['sections'].append(dict(id=genre,label=genre,startMs=2500*b,endMs=2500*b+10000))
 groups=[7,7,2] if genre=='Prog' else [8,8]
 offset=0
 for count in groups:
  m['meterRegions'].append(dict(startMs=(base+offset*5000)/32,endMs=(base+(offset+count)*5000)/32,numerator=count if count!=8 else 4,denominator=8 if count!=8 else 4))
  offset+=count
 acc={'Grunge':[0,3,6,8,11,14],'Punk':[0,2,4,6,8,10,12,14],'Glam':[0,4,7,10,12],'Thrash':[0,3,4,6,8,11,12,14],'Death':[0,1,4,5,7,10,12,13],'Black':[0,4,8,12],'Prog':[0,3,5,7,10,12,14],'All In':[0,3,5,7,8,11,14]}[genre]
 last=b==31
 if last:acc=[0,3,5,7,8]
 if genre in ['Black','Glam','All In'] or b==0:put('lead',base,5,79800,r+12,r+19,r+26)
 for i in range(16):
  t=base+i*5000
  hit=i in acc
  if hit:
   ms=round(t/32);ids=[]
   for role in roles[:3]:
    ids.append(role+str(ms))
    m['layers'][role]['events'].append(dict(id=ids[-1],role=role,kind='ACCENT',startMs=ms,endMs=ms+1,strength=1))
   m['alignments'].append(dict(id='unison'+str(ms),startMs=ms,endMs=ms+1,eventIds=ids))
  if last and i>8:
   if i in [10,12,14]:put('lead',t,6,21000,24+[7,3,0][i//2-5])
   continue
  end=last and i==8
  tight=genre in ['Death','Thrash','Prog']
  note=r+([0,0,1,6][i//4] if genre=='Death' else 0)
  if hit:
   power(t,note,39300 if end else 3950 if tight else 17700 if genre in ['Black','Glam'] else 8300,tight and not end)
   put('bass',t,4,38800 if end else 7900,note)
  if end:
   for key in ['rook','blitz','drums']:put(key,t,3,'k',120);put(key,t,3,900,100)
   for key in ['lead','iris','sable','lux']:put(key,t,1,33000,24 if key!='lux' else 31)
   continue
  if genre=='Thrash' and i%4!=3:power(t+2500,r,2190,True)
  if genre=='Punk' and i%2:power(t,r,4420)
  if genre=='Black':
   for j in [0,1]:put('guitars',t+j*2500,1,3110,19+r+[7,3,2,0][i//4])
  if genre=='Prog' and not hit:put('guitars',t,1,4290,19+r+hook[i]%12)
  if genre=='Grunge' and not hit:put('guitars',t,6,22500,r+12+[0,7,14,15][i%4])
  # A shared refrain moves from exposed bells into the octave lead.
  n=hook[((b%4)*4+i//4)%16]
  if i%4==0 and genre not in ['Death','Thrash','Prog']:
   put('lead',t,6 if genre in ['Grunge','Black'] else 1,22200,n+12)
   if genre in ['Glam','All In']:put('lead',t+300,1,18100,n+19)
  if genre in ['Death','Thrash'] and i in [0,7,12]:put('lead',t,1,11200,24+note+[0,1,6][[0,7,12].index(i)])
  if genre=='Prog' or (mv==3 and genre in ['Glam','Thrash']):
   for j in range(2):put('lead',t+2500*j,1,3160,12+r+hook[(i*2+j+b)%16])
  if genre=='All In' and i in [2,5,9,11,14]:put('lead',t,1,4900,12+hook[i])
  # Alternate guitar chairs. Different phrases share the same cadence.
  if hit or i%7==0:put('iris',t,1,6100,r+12+hook[i])
  if i in [2,5,6,9,12,13] or genre in ['Prog','All In']:put('iris',t+2500,1,3070,r+24+hook[i])
  if i%2==0:put('lux',t,1,12100,12+hook[(i//2+b*2)%16])
  if genre=='Glam' and i%2:put('lux',t,1,5600,19+hook[(i//2+b*2)%16])
  for j in range(2 if genre in ['Black','All In','Death'] else 1):
   put('sable',t+2500*j,1,3940,19+r+[0,7,3,2][i//4])
  for k,key in enumerate(['drums','rook','blitz']):
   if hit:put(key,t,3,'k',112 if i%4==0 else 97)
   if i%2==0 or genre in ['Punk','Black'] or k==2:put(key,t,3,'h',77 if i%4==0 else 48)
   if i in ([4,12] if genre=='Grunge' else [3,7,10,14] if genre=='Prog' else [2,6,10,14] if k==2 or genre in ['Punk','Thrash'] else [4,12]):
    put(key,t,3,'s',115)
   if genre=='Black' and i%2:put(key,t,3,'s',86)
   if genre in ['Death','All In'] or k==1 and (i%2==0 or tight) or k==2 and i%4==1:
    put(key,t+2500,3,'k',96)
   if b%4==3 and i>11:
    for j in range(2):put(key,t+2500*j,3,211-16*(2*(i-12)+j),110-j*20)
   if i==0 and b%4==0:put(key,t,3,920,112)
for name,count,drums in [('breaks',19,{0,1,13,14,15,16,17,18}),('rivals',14,{0,3,5,7,9,11,13})]:
 for k in range(count):
  key=name+str(k)
  for i in range(16):
   t=i*5000
   if k in drums:
    put(key,t,3,'s' if i in [3,7,12,15] else 'k' if i%2==0 else 'h',111 if i%2==0 else 86)
    if (i+k)%3:put(key,t+2500,3,112+5*i if i>10 else 'k',97)
   elif key=='breaks5':put(key,t,4,4810,hook[i]-12)
   else:
    put(key,t,1,5170,hook[(k+i)%16]+12)
    if i%3==1:put(key,t+2500,1,3140,hook[(k+i)%16]+19)
for seq in chart.values():seq.sort(key=lambda e:e[0])
def save(p,x):Path(p).write_text(json.dumps(x,separators=(',',':')))
if mv==1:
 save('sonoris/noise.json',chart)
 save('data/pattern-maps/noise.json',m)
else:save('/tmp/noise%d.json'%mv,chart)
