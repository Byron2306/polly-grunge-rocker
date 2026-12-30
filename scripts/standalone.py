import base64,pathlib,json,subprocess
from pathlib import Path
files={}
for mask in ['assets/tour.png','data/pattern-maps/punk.json','sonoris/tour/*/*.ogg','sonoris/glass-crown/*.flac','assets/glam*.png','data/pattern-maps/glam.json','assets/garage.png','assets/club.png','assets/title.png','assets/voices/*.wav','assets/motion/*.png','assets/characters/polly/polly-master.png','assets/enemies/*/*-master.png','assets/enemies/rivals.png','assets/environment/rat-hole/production/*.png','assets/music/*','data/pattern-maps/backline.json','data/pattern-maps/rent.json','data/pattern-maps/chainsaw.json']:
 for f in Path().glob(mask):
  mime={'.flac':'audio/flac','.wav':'audio/wav','.png':'image/png','.json':'application/json','.ogg':'audio/ogg','.mp3':'audio/mpeg'}[f.suffix]
  files[str(f)]=[mime,base64.b64encode(f.read_bytes()).decode()]
code=subprocess.check_output(['esbuild','src/main.ts','--bundle','--minify']).decode()
html=Path('index.html').read_text().split('<script src=')[0].replace('Shitty Block Fighter','Rat Hole • R17AB • Breakdown')
def script(js):return '<script>'+js.replace('</script','<\\/script')+'</script>\n'
html+=script('/*'+Path('vendor/LICENSE.md').read_text()+'*/\n'+Path('vendor/phaser.min.js').read_text())
with Path('Polly-Rat-Hole-R17AB.html').open('w') as out:
 out.write(html)
 out.write(script('window.pollyAssets={};function embed(p,type,b){const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);pollyAssets[p]=URL.createObjectURL(new Blob([a],{type}));}'))
 for path,(mime,data) in files.items():
  out.write(script('embed('+json.dumps(path)+','+json.dumps(mime)+',"'+data+'");'))
 out.write(script(code)+'</body></html>')
