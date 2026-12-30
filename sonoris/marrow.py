"""Marrow Engine • 64 bars, D, 192 BPM. Run from project root."""
import json
from pathlib import Path

def load(name):
    return json.loads(Path(name).read_text())

# The other players bring their signature phrases in D.
score={k:v for k,v in load('sonoris/punk.json').items() if k.startswith(('breaks','rivals'))}
def hit(part,*args):
    score.setdefault(part,[]).append([t,*args])

def chord(part,n,length,palm=False):
    hit(part,2 if palm else 0,length,n,n+7,n+12)

sections=[
 ('Four knocks', [0,0,6,1,0,0,8,6]),
 ('Burial rites',[0,1,0,6,0,1,8,7]),
 ('Marrow engine',[0,8,5,1,0,8,6,1]),
 ('Cold iron',[0,6,1,0,3,1,6,0]),
 ('One empty bar',[0,0,1,6,0,3,1,0]),
 ('Black ice',[0,1,5,6,8,7,6,1]),
 ('Marrow reprise',[0,8,5,1,0,8,6,1]),
 ('Exhumation',[0,1,0,6,0,3,1,0])]
for bar in range(64):
    s,b=divmod(bar,8)
    root=sections[s][1][b]
    slow=s==4 or bar<4 or bar>=60
    blast=s in (1,3,5) or 56<=bar<60
    hook=s in (2,6)
    motif=[0,0,1,0,0,0,6,5,0,0,0,3,1,0,6,1] if b%2==0 else [0,0,0,6,0,1,0,0,5,0,0,1,3,1,0,0]
    steps=[0,3,7,8,12,14] if slow else [0,2,3,4,7,8,10,11,12,14,15] if hook else list(range(16))
    for i in range(16):
        t=(bar*16+i)*2500
        if bar==39:
            if i%4==0:hit('bass',4,2600,12)
            for kit in ['drums','rook','blitz']:
                if i%4==0:hit(kit,3,141,110)
            continue
        if bar==63 and i:continue
        if i==0 and not b:hit('lead',1,9300,24)
        if i in steps:
            n=root+(motif[i] if not hook else (7 if i in (7,14) else 0))
            ring=i in [0,7,12] or slow
            length=39500 if bar==63 else 2500*(min([j for j in steps if j>i]+[16])-i)-115
            chord('guitars',n,length,not ring)
            if i%2==0 or slow or i in (3,7,11):
                hit('bass',4,length if slow or i%2 else max(2700,length),n)
        if not slow or i in steps:
            # Sable's descending line crosses Rook's rising toms.
            high=root+[19,18,15,13,12,13,18,13][(i//2+b)%8]
            chord('sable',high,2390 if not slow else 4740)
        if i in (0,3,5,8,11,13):hit('iris',1,4570,root+[12,13,18,19,24,22][(i//3+b)%6])
        if i in (0,4,10,14):hit('lux',1,8800 if i<14 else 4600,root+[19,24,27,25][[0,4,10,14].index(i)])
        if s==5 and (b or i):
            hit('lead',1,2370,root+[12,18,19,22,24,25,27,30,31,30,27,25,24,22,19,18][(i+3*b)%16])
        elif hook and i in (3,7,8,12):
            hit('lead',1,2260 if i==7 else 9540,root+[24,25,30,27][[3,7,8,12].index(i)])
        elif slow and i==7:hit('lead',1,18200,root+18)
        for kit in ('drums','rook','blitz'):
            death=kit=='rook'
            if not i and (b%2==0 or bar==63):hit(kit,3,800,137)
            if i%(4 if slow else 2)==0:hit(kit,3,'h',59 if i%4 else 85)
            if (b in (3,7) and i>=10) or (death and b==6 and i>=12):
                hit(kit,3,[190,170,141,123,101,86][i-10],115)
            elif i in ([8] if slow else range(1,16,2) if death and blast else [2,6,10,14] if kit=='blitz' else [4,12]):
                hit(kit,3,'s',105 if blast and death else 132)
            kick=(i in steps and i!=8) if slow else (i%2==0 if blast else i not in (4,12)) if death else (i%4 in (0,1,3) if kit=='blitz' else i in (0,3,7,8,10,14))
            if kick:hit(kit,3,'k',128 if i%4==0 else 106)
            if death and blast and i in (4,6,12,14):
                score[kit].append([t+1250,3,'k',95])
# Solo kit, solo guitar and both halves of Black Ice, exactly two bars each.
for key in ['breaks1','breaks3','breaks11','breaks17']:score[key]=[]
for i in range(32):
    t=i*2500
    for k in ('breaks1','breaks17'):
        if i%2==0 or k=='breaks1':hit(k,3,'k',119)
        if i%2 and i<24:hit(k,3,'s',111)
        if i>=24:hit(k,3,202-15*(i-24),123)
        if i%8==0:hit(k,3,740,125)
    hit('breaks3',1,2450,[31,30,27,25,24,25,27,30][i%8]-[0,5,6,0][i//8])
    chord('breaks11',[19,20,25,24,19,20,15,13][i//4],2430)
pattern=load('data/pattern-maps/punk.json')
pattern['trackId']='marrow'
for section,(title,_) in zip(pattern['sections'],sections):
    section['label']=section['id']=title
for path,data in [('sonoris',score),('data/pattern-maps',pattern)]:
    Path(path+'/marrow.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
