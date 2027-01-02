"""Decode shipped media, including every individually addressed MP3 voice clip."""
import json, subprocess
from pathlib import Path
from PIL import Image
from collections import Counter

def decode(data, name):
    result=subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i','pipe:0','-f','null','-'],input=data,stderr=subprocess.PIPE)
    if result.returncode:
        raise RuntimeError((name,result.stderr[:300]))

counts=Counter()
for root in ['assets','sonoris','data/pattern-maps']:
    for path in Path(root).rglob('*'):
        ext=path.suffix
        if path.name.endswith('-phase2.png'):continue  # retired sources excluded from the site
        if ext in ['.png','.webp']:
            with Image.open(path) as im:
                im.load()
        elif ext in ['.mp3','.ogg','.flac','.wav']:
            decode(path.read_bytes(),path)
        elif ext=='.json':
            json.loads(path.read_bytes())
        else:
            continue
        counts[ext]+=1
print(counts)
banks=json.loads(Path('src/music/voiceIndex.ts').read_text().split('>>=',1)[1].strip().rstrip(';'))
for name,cues in banks.items():
    data=Path('assets/speech/'+name+'.bin').read_bytes()
    for text,(offset,size) in cues.items():
        decode(data[offset:offset+size],(name,text))
        counts['voice']+=1
print(counts)
