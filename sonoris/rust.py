"""Industrial Accident. Run from project root. D, 192 bpm, sixteenths at 32 kHz."""
import json
from pathlib import Path

# Use the band's shared D signature and call/response library.
read=lambda name: json.loads(Path(name).read_text())
chart={k:v for k,v in read('sonoris/punk.json').items() if k.startswith(('breaks','rivals'))}
def hit(part,*event):
    chart.setdefault(part,[]).append([t,*event])
for bar in range(64):
    s,b=divmod(bar,8)
    root=[[0,0,1,0,0,0,6,5],[0,0,3,1,0,0,6,1],[0,3,10,5,0,3,8,7],
          [0,1,0,6,0,1,3,1],[0,3,10,5,0,3,8,7],[0,0,6,1,0,3,1,6],
          [0,5,3,7,8,5,1,7],[0,3,10,5,0,3,1,0]][s][b]
    hook=s in (2,4,7)
    half=s==5
    stops=[0,3,6,8,11,14] if half else [0,4,6,10,12] if hook else [0,3,7,10,12,14]
    riff=[0,0,1,0,6,5] if b%2==0 else [0,0,3,0,1,0]
    for i in range(16):
        t=(bar*16+i)*2500
        if bar==63 and i>0:continue
        accent=i in stops
        note=root if hook or half else (root+riff[stops.index(i)] if accent else 0)
        if bar==63:dur=39000
        else:dur=2500*(min([j for j in stops if j>i]+[16])-i)-120 if hook or half else 2260
        if accent or (not hook and not half and i%4!=1 and (s!=0 or b>1)):
            hit('guitars',0 if accent else 2,dur,note,note+7,note+12)
        if accent or i%2==0:hit('bass',4,39000 if bar==63 else 2440 if i+1 in stops or i%2 else 4800,note)
        for kit in ('drums','rook','blitz'):
            snare=[8] if half else [2,6,10,14] if kit=='blitz' and not hook else [4,12]
            if i==0 and (b%2==0 or bar==63):hit(kit,3,820,132)
            if b in (3,7) and i>=12:
                hit(kit,3,[180,155,119,91][i-12] if b==7 else 's',105+i%2*15)
            elif i in snare:hit(kit,3,'s',134)
            if i%2==0:hit(kit,3,'h',68 if i%4==0 else 45)
            if i==0 or (i not in snare and (accent or kit=='rook' or (kit=='blitz' and i%4 in (0,1,3) and not half))):
                hit(kit,3,'k',119 if accent else 93)
        if i in [0,3,6,9,12,14]:hit('iris',1,4700,root+[12,19,13,18,15,12][[0,3,6,9,12,14].index(i)])
        if not half or i%2==0:hit('sable',0,2410,root+(19 if i in (6,7,14,15) else 12),root+26)
        if i in (0,6,10,14):
            hit('lux',1,13200 if not i else 4900,root+[19,24,27,22][[0,6,10,14].index(i)])
        if s==6:
            hit('lead',1,2400,root+[24,27,31,27,30,27,25,24,19,24,25,27,31,30,27,25][(i+b*3)%16])
        elif hook and i in (0,6,8,12,14):
            hit('lead',1,13900 if i==0 else 4760,root+[24,22,19,18,19][[0,6,8,12,14].index(i)])
        elif b%2 and i>=12:hit('lead',1,2400,[30,25,27,24][i-12])
# Hair War on the mill floor. Two bars each for the trading solos.
for key in ("rivals0","rivals1","rivals12","rivals13"):
    chart[key]=[]
for i in range(32):
    t=i*2500
    for drum in ("rivals0","rivals13"):
        if i%4 in (0,1,3):hit(drum,3,"k",117)
        if i%4==2:hit(drum,3,"s",130)
        if i%8==0:hit(drum,3,820,125)
        if i>=24 or (drum=="rivals0" and i%8>4):hit(drum,3,200-14*(i%8),117)
    if i<24:
        hit("rivals1",1,2400,[19,22,24,25,27,25,24,22][i%8]+[0,5,7][i//8])
    elif i==24:hit("rivals1",1,19000,36)
    if i%8 in (0,3,6) or i>=24:
        hit("rivals12",1,2380 if i>=24 else 4820,[24,27,25,30,31,30,25,24][i%8]+(i//8%2)*5)
pattern=read('data/pattern-maps/punk.json')
pattern['trackId']='rust'
for section,title in zip(pattern['sections'],['Ignition','Scrap run','Industrial Accident','Shear pins','Redline','Dead stop','Flying sparks','Kill switch']):
    section['label']=section['id']=title
for name,data in [('sonoris',chart),('data/pattern-maps',pattern)]:
    Path(name+'/rust.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
