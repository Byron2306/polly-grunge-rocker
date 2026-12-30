"""No Cover Charge • original D punk set. Run from project root."""
from extreme import S,np,Path,mono,filt,instruments,sp,encode,json
N=80*S
out=Path('sonoris/tour/punk')
out.mkdir(parents=True,exist_ok=True)
chart=json.loads(Path('data/pattern-maps/backline.json').read_text())
chart['trackId']='punk'
chart['tempoRegions'][0]['bpm']=192
for a,title in zip(chart['sections'],['Flyers','At the door','No cover charge','The lockout','No cover charge II','Break the padlock','All ages','Doors wide open']):
    a['id']=a['label']=title
for v in chart['layers'].values():v['events']=[]
mix=np.zeros((N,2))
for name in ['drums','bass','guitars','lead','blitz','rook','iris','lux','sable']:
    g=np.zeros_like(mix)
    k=np.zeros(N)
    b=np.zeros(N)
    play,drum,low=instruments(N,73.416,np.random.default_rng(151+sum(map(ord,name))),g,k,b)
    for bar in range(64):
        section=bar//8
        chorus=section in (2,4,7)
        br=section==5
        progression=([0,7,9,5,0,7,5,5] if chorus else [9,9,5,5,0,0,7,7] if br else [0,0,5,7,0,10,5,7])
        root=progression[bar%8]
        for i in range(16):
            t=bar*1.25+i*.078125
            if bar in (15,31,47,55,63) and i>=8 and name not in ('rook','drums','blitz'):continue
            hit=i in ([0,6,10] if br else [0,4,6,10,12] if chorus else [0,2,4,6,8,11,12,14])
            if name=='drums':
                if i in ([0,6,11] if br else [0,3,6,8,10,14] if bar%2 else [0,6,8,10]):drum(t,'k',1.25)
                if i in ([8] if br else [4,12]):drum(t,'s',1.46)
                if i%2==0:drum(t,'h',.36 if i%4 else .66)
                if bar%4==3 and i>=10:drum(t,260-22*(i-10) if i<15 else 's',1)
                if i in (0,4,8,12):
                    for role in ['DRUMS','BASS','RHYTHM_GUITAR']:
                        ms=round(t*1000)
                        chart['layers'][role]['events'].append(dict(id=role+str(ms),role=role,kind='ACCENT',startMs=ms,endMs=ms+1,strength=1))
            elif name=='rook':
                drum(t,'k',1 if i%4 else 1.35)
                if i%4==2:drum(t,'s',1.3)
                if i%2==0:drum(t,'h',.53)
            elif name=='blitz':
                if i%8 in (0,1,3,6,7):drum(t,'k',1.15)
                if i%4==2:drum(t,'s',1.4)
                if i%2==0:drum(t,'h',.5)
                if bar%4==3 and i>7:drum(t,340-i*14)
            elif name=='bass' and i%2==0:
                low(t,root+(12 if i==10 else 7 if i==14 else 0),.153)
            elif name=='guitars' and hit:
                play(t,[root,root+7,root+12],.294 if br or (chorus and i in (0,6,12)) else .142 if i!=11 else .073,not chorus and i in (2,6,14))
            elif name=='lead' and (chorus or section in (0,6) or bar%4==3):
                hook=([19,19,21,24,23,21,19,16],[14,16,19,16,14,12,14,19])[bar%2]
                if i%2==0 and (section==6 or i not in (2,8,14)):
                    pitch=hook[i//2]+(12 if section==6 else 0)
                    play(t,[pitch,pitch+12],.25 if i in (0,6,12) and section!=6 else .14)
            elif name=='lux' and i in (0,6,10,12,14):
                play(t,[root+7,root+12,root+(15 if root==9 else 16)] if i<12 else [31+i%3],.42 if not i else .15)
            elif name=='sable':play(t,[root+12,root+(13 if i%8>=6 else 19)],.078)
            elif name=='iris' and i in (0,3,6,8,11,14):play(t,[root+[12,19,24,26,31][i%5]],.21,clean=True)
    if name in ['rook','drums','blitz']:x=.62*np.tanh(mono(k)*.18)
    elif name=='bass':x=mono(b)*.095
    else:
        x=np.column_stack([filt(c,115,6200) for c in g.T])
        if name in ['lead','lux','sable']:x[7500:]+=.28*x[:-7500]
        x=mono(x)*(.061 if name=='lead' else .097)
    x[-400:]*=np.linspace(1,0,400).reshape(x[-400:].shape[:1]+(1,)*(x.ndim-1))
    if name in ('bass','drums','lead','guitars'):mix+=x if x.ndim==2 else x[:,None]
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac',str(x.ndim),'-i','-','-c:a','libvorbis','-q:a','4',str(out/(name+'.ogg'))],input=x.astype('f').tobytes(),check=True)
    print(name,flush=True)
for ext in ['mp3','ogg']:encode(.91*np.tanh(mix*1.65),'assets/music/punk.'+ext)
chart['alignments']=[]
for e in chart['layers']['DRUMS']['events'][::2]:
    ms=e['startMs']
    chart['alignments'].append(dict(id='lock'+str(ms),startMs=ms,endMs=ms+1,
        eventIds=[role+str(ms) for role in ['DRUMS','BASS','RHYTHM_GUITAR']]))
Path('data/pattern-maps/punk.json').write_text(json.dumps(chart)+'\n')
