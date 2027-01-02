import base64,pathlib,json,subprocess
from pathlib import Path
files={}
for mask in ['assets/headliners.webp','assets/roadfilm.webp','assets/codafilm.webp','assets/world25.webp','assets/kit25.webp','assets/living.webp','assets/fullmotion.webp','assets/hidden.webp','assets/speech/*','assets/cast*.webp','assets/districts.webp','assets/axes.webp','assets/foes/*.webp','assets/capital.webp','sonoris/noise.json','data/pattern-maps/noise.json','assets/spire.webp','sonoris/seven.json','data/pattern-maps/seven.json','assets/frost.webp','sonoris/pines.json','data/pattern-maps/pines.json','assets/ossuary.webp','sonoris/marrow.json','data/pattern-maps/marrow.json','assets/rust.webp','assets/riders.webp','sonoris/rust.json','data/pattern-maps/rust.json','sonoris/glam.json','sonoris/punk.json','sonoris/rent.json','sonoris/chainsaw.json','sonoris/backline.json','assets/tour.png','data/pattern-maps/punk.json',*[f'sonoris/tour/{song}/{part}.ogg' for song in ('rent','chainsaw') for part in ('drums','guitars','bass','lead')],'assets/glam*.png','data/pattern-maps/glam.json','assets/garage.png','assets/club.png','assets/title.png','assets/voices/*.wav','assets/motion/*.png','assets/characters/polly/polly-master.png','assets/enemies/*/*-master.png','assets/enemies/rivals.png','assets/environment/rat-hole/production/*.png','assets/music/*','data/pattern-maps/backline.json','data/pattern-maps/rent.json','data/pattern-maps/chainsaw.json']:
 for f in Path().glob(mask):
  mime={'.bin':'application/octet-stream','.webp':'image/webp','.flac':'audio/flac','.wav':'audio/wav','.png':'image/png','.json':'application/json','.ogg':'audio/ogg','.mp3':'audio/mpeg'}[f.suffix]
  # All other stems are rebuilt from the charts. Keep a PCM copy of the
  # compact instrument bank for local browsers without Vorbis decoding.
  raw=f.read_bytes()
  if str(f)=='assets/music/studio.ogg':
   mime='audio/wav'
   raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-af','apad=whole_len=363680','-t','11.365','-f','wav','-'])
  files[str(f)]=[mime,base64.b64encode(raw).decode()]
code=subprocess.check_output(['esbuild','src/main.ts','--bundle','--minify']).decode()
html=Path('index.html').read_text().split('<script src=')[0].replace('Shitty Block Fighter','1.0 RC2 • Dress Rehearsal')
def script(js):return '<script>'+js.replace('</script','<\\/script')+'</script>\n'
html+=script('/*'+Path('vendor/LICENSE.md').read_text()+'*/\n'+Path('vendor/phaser.min.js').read_text())
with Path('Polly-Grunge-Rocker-1.0.0-rc.2.html').open('w') as out:
 out.write(html)
 out.write(script('window.pollyAssets={};function embed(p,type,b){const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);pollyAssets[p]=URL.createObjectURL(new Blob([a],{type}));}'))
 for path,(mime,data) in files.items():
  out.write(script('embed('+json.dumps(path)+','+json.dumps(mime)+',"'+data+'");'))
 out.write(script(code)+'</body></html>')
