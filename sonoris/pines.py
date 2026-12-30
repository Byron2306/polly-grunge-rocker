"""Where the Pines Fall Silent. D Aeolian, 192 BPM. 32 kHz sample clock.
Run at project root for the game chart. --suite DIR writes three concert movements.
"""
import json,sys
from pathlib import Path

def read(file):
    return json.loads(Path(file).read_text())

# Each root carries its own third, open fifth and a moving upper voice.
third={0:3,2:3,3:4,5:3,7:3,8:4,10:4,-2:4,-4:4,-5:3}
def chord(root):return [root,root+7,root+12,root+12+third[root],root+19]
a=[0,0,8,8,3,3,10,10]
b=[5,5,0,0,8,8,10,10]
c=[8,8,10,10,0,0,0,0]
d=[0,0,-2,-2,-4,-4,-5,-5]
melody=[
 [19,22,24,26],[27,26,24,22],[20,24,27,26],[24,22,20,19],
 [15,19,22,24],[27,26,24,22],[17,22,26,29],[26,24,22,19]]
reply=[
 [17,20,24,27],[29,27,24,20],[19,24,26,27],[31,29,27,26],
 [20,24,27,32],[31,29,27,24],[22,26,29,34],[32,29,26,22]]
returning=[
 [27,26,24,19],[20,19,17,15],[17,22,26,29],[27,26,22,19],
 [24,26,27,31],[29,27,26,24],[19,22,24,26],[27,26,24,24]]
fall=[
 [24,22,19,15],[19,17,15,12],[14,17,22,24],[26,24,22,17],
 [20,24,27,26],[24,20,19,15],[19,22,26,27],[26,22,19,14]]
# No grid changes between movements. The penultimate group returns the opening tune.
sections={'mist':(a,melody),'rise':(a,melody),'fire':(b,reply),'ice':(d,fall),
          'air':(b,reply),'crest':(c,returning),'echo':(a,melody),'ash':(c,returning)}
orders=[
 'mist rise fire ice air echo crest ash',
 'mist air rise echo ice rise fire ice',
 'fire ice crest fire air rise echo crest',
 'air ice fire crest echo rise crest ash']
def write(file,data):
    Path(file).write_text(json.dumps(data,separators=(',',':'))+'\n')
def compose(movement):
    score={k:v for k,v in read('sonoris/punk.json').items() if k.startswith(('breaks','rivals'))}
    def hit(part,*args):score.setdefault(part,[]).append([t,*args])
    for bar in range(64):
        section,j=divmod(bar,8)
        name=orders[movement].split()[section]
        progression,tune=sections[name]
        root=progression[j]
        ch=chord(root)
        quiet=name in ('mist','air') or name=='ash' and j>=4
        blast=name in ('fire','echo') or name=='crest' and j<4
        if movement==1 and section<4:blast=False
        if movement==2 and name=='ice':blast=True
        if movement==3 and section==7 and j>=4:quiet=True
        for i in range(16):
            t=(bar*16+i)*2500
            note=tune[j][i//4]
            if movement==2 and section in (1,3,6):note=tune[j][(15-i)//4]
            if not i and j%2==0:
                hit('lead',5,106000,ch[2],ch[3],ch[4])
            if quiet:
                if i%2==0 and not (name=='ash' and j>=6):
                    pitch=ch[[0,1,2,3,4,3,1,2][i//2]]+12
                    hit('lead',6,43300,pitch)
                if i in (0,8):
                    for part in ['sable','iris','lux','guitars']:
                        hit(part,6,55000,note+12 if part=='lux' else note)
                if i==0:hit('bass',4,32200,root)
                if name=='mist' and j<6 or name=='ash' or name=='air' and j<5:continue
            else:
                if i%4==0:
                    hit('guitars',0,11700,root,root+7,root+12)
                if i%2==0:
                    hit('bass',4,4970,root if i<14 or j%2==0 else ch[1])
                if i in (0,6,10) and name not in ('echo','fire'):
                    hit('lead',1,15100 if i!=6 else 10020,ch[[3,4,2][[0,6,10].index(i)]]+12)
                if i in (0,3,6,9,12,14):hit('iris',1,7300,ch[[2,4,3,1,3,4][[0,3,6,9,12,14].index(i)]]+12)
                if i%4==0:hit('lux',1,10300,note+12)
                # Two independent tremolo lines. Change the inner line on the offbeat.
                if i%4==0:hit('sable',6,14000,note+12)
                if name!='ice' or i%2==0:
                    hit('sable',1,4240 if name!='ice' else 7450,note+12)
                    if name=='crest' or movement==3:
                        hit('sable',1,3790,ch[3 if i<8 else 4]+12)
            for kit in ('drums','rook','blitz'):
                fast=blast and kit=='rook'
                if not i and (j%2==0 or name=='crest'):hit(kit,3,850,122)
                if i%(4 if quiet else 2)==0:hit(kit,3,'h',38 if i%4 else 59)
                if j==7 and i>=10 or j==3 and i>=12 and name=='rise':
                    hit(kit,3,[202,183,167,142,105,86][i-10],94+i%2*13)
                elif i in (range(1,16,2) if fast else [8] if quiet or name=='ice' else [4,12]):
                    hit(kit,3,'s',82+13*(i%4==1) if fast else 112)
                if i in ([0,10] if quiet else range(0,16,2) if fast else [0,3,6,10,11,14] if kit=='blitz' else [0,2,3,6,8,10,11,14] if kit=='rook' else [0,6,8,11]):
                    hit(kit,3,'k',92 if i%4 else 108)
    # Two-bar individual and shared breaks for Black Ice.
    for k in ('breaks1','breaks3','breaks11','breaks17'):score[k]=[]
    for i in range(32):
        t=i*2500
        for k in ('breaks1','breaks17'):
            if i<24:hit(k,3,'s' if i%2 else 'k',91+i%4*7)
            else:hit(k,3,206-(i-24)*16,106)
            if i%4==0:hit(k,3,'h',74)
        hit('breaks3',1,3980,12+melody[i//16][i%16//4])
        hit('breaks11',1,3920,12+returning[6+i//16][i%16//4])
    return score

if __name__=='__main__':
    if '--suite' in sys.argv:
        for n in (1,2,3):write(Path(sys.argv[-1])/f'pines{n}.json',compose(n))
    else:
        write('sonoris/pines.json',compose(0))
        pattern=read('data/pattern-maps/punk.json')
        pattern['trackId']='pines'
        for section,title in zip(pattern['sections'],['Snowline','The Signal','Crown of Fire','Black Water','Breath','The Return','White Ash','Still']):
            section['label']=section['id']=title
        write('data/pattern-maps/pines.json',pattern)
