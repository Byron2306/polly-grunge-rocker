"""Alternative rhythm seats for the Backline multitrack session."""
import numpy as np
from extreme import S, instruments, mono, filt, encode, lufs, root

def guitars(back):
    variants={}
    for name in ['sable','iris']:
        g=np.zeros_like(back)
        play,_,_=instruments(len(g),73.416,np.random.default_rng(364),g,None,None)
        for bar in range(32):
            chord=([0,3,5,0] if bar//4%2==0 else [7,5,3,0])[bar%4]
            base=bar*2.5
            if name=='sable':
                for i in range(32):
                    k=([12,15,19,17,15,12,14,12] if bar%2 else [19,19,17,15,12,12,15,14])[i//4]
                    play(base+i*.078125,[chord+7,chord+k],.080)
            else:
                for i in range(16):
                    k=([12,19,24,15,22,17,19] if bar%2 else [19,24,27,14,17,22,24])[i%7]
                    play(base+i*.15625,[chord+k],.32 if i%7==0 else .18,clean=True)
        for c in range(2):
            v=filt(g[:,c],120,4750)
            d=int(S*(.074 if name=='sable' else .234))
            v[d:]+=.21*v[:-d]
            g[:,c]=mono(v)
        variants[name]=g
    return variants

def print_mixes(variants,back,bottom,who,kit):
    for name,g in variants.items():
        bass=mono(bottom)[:,None]*.056
        rhythm=(back-bass)*.38+g*.071
        rhythm[-640:]*=np.linspace(1,0,640)[:,None]
        mix=bass+rhythm+kit[:,None]
        mix[-640:]*=np.linspace(1,0,640)[:,None]
        mix*=10**((-16-lufs(mix))/20)
        print(name,who,lufs(mix))
        encode(np.clip(mix,-.98,.98),root/('backline-'+who+'-'+name+'.mp3'))
