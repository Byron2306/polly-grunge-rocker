"""Run from repo root. Backline is a new 96 BPM rehearsal with one fixed backing."""
from extreme import S,root,filt,mono,encode,instruments,lufs
import numpy as np
import json
from pathlib import Path
n=80*S
g=np.zeros((n,2));bottom=np.zeros(n)
play,_,low=instruments(n,73.416,np.random.default_rng(211),g,None,bottom)
locks=set()
for bar in range(32):
    chord=([0,3,5,0] if bar//4%2==0 else [7,5,3,0])[bar%4]
    for step,shift,length in [(0,0,3),(3,0,1),(4,0,3),(7,2,1),(8,0,4),(12,0,2),(14,3,2)]:
        a=bar*2.5+step*.15625
        key=chord+shift
        d=length*.15
        play(a,[key,key+7,key+12],d,length==1)
        low(a,key,d)
        if step%4==0:locks.add(round(a*1000))
    if bar%4 in (2,3):
        for j,key in enumerate([19,22,17,15] if bar%4==2 else [14,15,12,12]):
            play(bar*2.5+j*.625,[key+12],.52,clean=True)
back=np.stack([mono(filt(ch,105,4400)) for ch in g.T],axis=1)*.081+mono(bottom)[:,None]*.056
back[-640:]*=np.linspace(1,0,640)[:,None]
clips=[]
from visitors import guitars,print_mixes
variants=guitars(back)
for who in ['jax','rook']:
    kit=np.zeros(n)
    _,drum,_=instruments(n,73.416,np.random.default_rng(922),None,kit,None)
    for b in range(32):
        a=b*2.5
        if who=='jax':
            for i in [0,3,6,8,11]:drum(a+i*.15625,'k',1)
            for i in [4,12]:drum(a+i*.15625,'s',1.18)
            for i in range(0,16,2):drum(a+i*.15625,'h',.46 if i%4 else .26)
            if b%2:
                for i in [13,14,15]:drum(a+i*.15625,176-i*4,.7)
        else:
            for i in ([0,2,5,8,10,14] if b%2 else [0,3,6,8,11,14]):
                for offset in [0,.5]:drum(a+(i+offset)*.15625,'k',1.16)
            for i in [4,12]:drum(a+i*.15625,'s',1.19)
            for i in [0,4,8,12]:drum(a+i*.15625,'h',.55)
            if b%4==3:
                for i in [9,10,11]:drum(a+i*.15625,230-i*10,.7)
    kit=.55*np.tanh(mono(kit)*.155)
    kit[-640:]*=np.linspace(1,0,640)
    print_mixes(variants,back,bottom,who,kit)
    mix=back+kit[:,None]
    assert abs(mix).max()<1
    print(who,lufs(mix),lufs(mix[:10*S]),abs(mix).max())
    encode(mix,root/('backline-'+who+'.mp3'))
    clips.append(mix[:10*S])
encode(np.concatenate(clips),'Polly-R9A-Drummers.mp3')
m=json.loads(Path('data/pattern-maps/rent.json').read_text())
m['trackId']='backline'
m['alignments']=[]
for layer in m['layers'].values():layer['events']=[]
for i,t in enumerate(sorted(locks)):
    ids=[]
    for role in ('DRUMS','BASS','RHYTHM_GUITAR'):
        ids.append(role+str(i))
        m['layers'][role]['events'].append(dict(id=ids[-1],kind='ACCENT',startMs=t,endMs=t+1,role=role,strength=1))
    m['alignments'].append(dict(id='lock'+str(i),startMs=t,endMs=t+1,eventIds=ids))
m['sections']=[dict(id='Part '+str(i+1),label='Part '+str(i+1),startMs=i*10000,endMs=(i+1)*10000) for i in range(8)]
Path('data/pattern-maps/backline.json').write_text(json.dumps(m))
