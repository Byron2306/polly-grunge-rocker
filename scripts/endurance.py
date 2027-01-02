"""Run against a served build in a fresh Chromium profile.
CHROME=... ROUNDS=3 python scripts/endurance.py URL [mobile] [canvas]
Set NATIVE_GPU=1 to require a hardware renderer in a headed Chromium.
PRESSURE=1 simulates moderate memory pressure on this browser at each sample.
Set STRESS=1 for backstage, training, Studio churn and an 80-click burst.
Use JAM_SECONDS=210 for a continuous jam instead of circuits. Set NATURAL=1
to sample without forcing GC. Output includes wall seconds, scene, JS heap
MiB, nodes, JS listeners and tracked resources. These are not process RSS.
"""
import sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 native=bool(os.getenv("NATIVE_GPU"))
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),headless=not native,args=(['--disable-software-rasterizer'] if native else ['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])+['--autoplay-policy=no-user-gesture-required'])
 mobile='mobile' in sys.argv
 t=b.new_page(has_touch=mobile,is_mobile=mobile,viewport={'width':812 if mobile else 960,'height':375 if mobile else 540})
 t.set_default_timeout(90000)
 errors=[]
 t.on('pageerror',lambda e:print('error',e) or errors.append(str(e)))
 t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 t.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
 t.add_init_script("""if(!localStorage.getItem('polly.rat-hole.profile.v1'))localStorage.setItem('polly.rat-hole.profile.v1',JSON.stringify({game:'Polly Grunge Rocker',version:3,node:7,glam:3,road:{noise:4,masters:1,punk:3,rust:5,marrow:4,pines:4,seven:4,encore:1,benefit:true,patch:true},roster:['polly','jax','dex','vix','finn','rook','sable','iris','blitz','lux'],seats:{drums:'jax',lead:'polly',vocals:'finn',bass:'dex',rhythm:'vix'},settings:{music:true,volume:.7,voices:false},lessons:{reply:true,riff:true},workshop:{training:[],rig:'stock'}}))""")
 t.on('crash',lambda _:errors.append('crash'))
 import time,json
 samples=[]
 start=time.monotonic()
 url=sys.argv[1]
 t.goto(url+('&' if '?' in url else '?')+'renderer='+('canvas' if 'canvas' in sys.argv else 'webgl'))
 t.wait_for_selector('#pace')
 c=t.context.new_cdp_session(t)
 c.send('Performance.enable')
 t.evaluate("""()=>{
 window.scene=phGame.scene.scenes[0].__pollyRuntime
 window.live=scene.rehearsal.live
 window.deck=live
 const proto=Object.getPrototypeOf(live),ready=proto.ready
 proto.ready=function(...args){window.live=this;return ready.apply(this,args)}
 window.workers=new Set()
 const W=Worker
 window.Worker=class extends W{constructor(...a){super(...a);workers.add(this)}terminate(){workers.delete(this);super.terminate()}}
 }""")
 def mark(tag):
  if os.getenv('PRESSURE'):
   c.send('Memory.simulatePressureNotification',{'level':'moderate'})
  t.wait_for_timeout(250)
  if not os.getenv('NATURAL'):c.send('HeapProfiler.collectGarbage')
  metrics={m['name']:m['value'] for m in c.send('Performance.getMetrics')['metrics']}
  v=t.evaluate("""()=>({tex:Object.keys(phGame.textures.list).length,actors:phGame.scene.scenes[0].children.length,
    workers:workers.size,buffers:live.buffers.size,buses:live.buses.length,stage:scene.loader.current,
    audio:Math.round([...live.buffers.values()].reduce((a,b)=>a+b.length*b.numberOfChannels*4,0)/1048576),
    dom:document.querySelectorAll('*').length})""")
  print(round(time.monotonic()-start),tag,round(metrics['JSHeapUsedSize']/1048576,2),int(metrics['Nodes']),int(metrics['JSEventListeners']),json.dumps(v),errors)
  assert not errors
  assert t.evaluate('!scene.lost && !phGame.renderer.gl?.isContextLost()')
  if tag in ('map','home'):
   assert not any(v[k] for k in ('workers','buses','buffers','stage'))
   assert v['tex']==base['tex']
   assert t.evaluate('!deck.running&&!deck.buffers.size')
   assert t.evaluate('''()=>{const p=JSON.parse(localStorage.getItem("polly.rat-hole.profile.v1"));return p.node===7&&p.roster.length===10&&p.road.noise===4}''')
   samples.append((metrics['JSHeapUsedSize']/1048576,metrics['Nodes'],metrics['JSEventListeners']))
  return v
 gpu=t.evaluate('''()=>{const gl=phGame.renderer.gl;if(!gl)return "Canvas";
 const ext=gl.getExtension("WEBGL_debug_renderer_info");
 return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Unknown'}''')
 print(b.version,gpu)
 if native:
  assert gpu not in ('Canvas','Unknown') and not any(x in gpu.lower() for x in ['swiftshader','llvmpipe','software','softpipe','basic render']),gpu
 assert t.evaluate("!phGame.textures.exists('living')&&!phGame.textures.exists('fullmotion')")
 base=mark('title')
 if int(os.getenv('JAM_SECONDS','0'))>0:
  t.click('#liveRoom')
  t.wait_for_function('live.running&&live!==deck&&live.studio')
  assert t.evaluate('phGame.renderer.type')==(1 if 'canvas' in sys.argv else 2)
  t.click('#extreme')
  t.click('#enterE')
  t.click('#toggleE')
  end=time.monotonic()+int(os.environ['JAM_SECONDS'])
  while time.monotonic()<end:
   t.wait_for_timeout(min(30000,max(1,int(1000*(end-time.monotonic())))))
   assert t.evaluate("live.running&&live.jam.jam&&live.studio")
   print(t.evaluate('[live.time,live.calls.length,live.breaks.length,live.bells.length]'))
   mark('jam')
  t.click('#mixE')
  t.click('#leaveLive')
  t.wait_for_selector('#pace')
  mark('home')
  print('PASS jam')
  sys.exit(0)
 if os.getenv('STRESS'):
  t.click('#worldTour')
  t.click('#crew')
  t.click('#live')
  t.wait_for_function('deck.running',polling=100)
  mark('rat')
  t.keyboard.press('l')
  t.keyboard.press('b')
  t.wait_for_selector('#backBay')
  t.wait_for_function('!scene.loader.current')
  mark('home')
  t.click('#backBay')
  t.click('#cross16')
  t.click('#wet16')
  t.wait_for_function('live!==deck&&live.running')
  mark('training')
  t.click('#dry16')
  t.wait_for_function('live.running')
  t.click('#back16')
  t.click('#exitBay')
  t.click('#returnTitle')
  mark('home')
  for i in range(24):
   t.click('#liveRoom')
   t.wait_for_timeout(45 if i%2 else 280)
   t.click('#leaveLive')
   if i%6==5:mark('home')
  t.click('#liveRoom')
  t.evaluate("""async()=>{for(let i=0;i<80;i++){
     document.querySelectorAll('#songs button')[i%10].click()
     await new Promise(resolve=>setTimeout(resolve,45))
  }}""")
  t.wait_for_function("live.running&&live.song==='chainsaw'")
  assert t.evaluate('live.studio')
  mark('chainsaw')
  t.click('#enterE')
  t.click('#toggleE')
  t.wait_for_timeout(8000)
  t.click('#mixE')
  t.click('#leaveLive')
  mark('home')
  print('PASS stress')
  sys.exit(0)
 for cycle in range(int(os.getenv('ROUNDS','3'))):
  t.evaluate('window.live=deck;true')
  t.click('#worldTour')
  for n in map(int,os.getenv('STOPS','4612537')):
   t.locator('#streets .pin').nth(n).click()
   t.click('#drive')
   t.wait_for_function("scene.loader.current&&!scene.loader.pending&&scene.rehearsal.clockMs()>100")
   t.keyboard.press('l')
   if (cycle+n)%2:
    t.keyboard.press('b')
    t.wait_for_selector('#streets .pin')
    t.wait_for_function('!scene.loader.current&&!deck.buffers.size')
    mark('map')
    t.locator('#streets .pin').nth(n).click()
    t.click('#drive')
   t.wait_for_function('live.running')
   assert t.evaluate('live.studio')
   t.evaluate("live.cue('trade')")
   t.keyboard.press('j')
   t.wait_for_timeout(1050)
   assert t.evaluate("phGame.textures.get('fullmotion').has(79)&&phGame.textures.exists('living')")
   mark('fight'+str(n))
   t.keyboard.press('b')
   t.wait_for_selector('#streets .pin')
   t.wait_for_function('!live.buffers.size&&!scene.loader.current')
   mark('map')
  t.click('#leaveMap')
  for song in os.getenv('SONGS','glam marrow').split():
   t.click('#liveRoom')
   t.wait_for_timeout(350)
   t.click('#leaveLive')
   mark('home')
   t.click('#liveRoom')
   t.evaluate("""async song=>{for(const id of ['rust','rent','pines','seven',song]){
    document.querySelector('[data-song='+id+']').click()
    await new Promise(resolve=>setTimeout(resolve,130))
   }}""",song)
   t.wait_for_function('s=>live!==deck&&live.running&&live.song===s',arg=song)
   t.click('#extreme')
   t.click('#trade')
   assert t.evaluate('live.studio')
   t.click('#transport')
   t.wait_for_function('!live.running')
   t.click('#transport')
   t.wait_for_function('live.running')
   t.wait_for_timeout(1200)
   mark(song)
   t.click('#leaveLive')
   t.wait_for_selector('#pace')
   mark('home')
  if cycle==0:warm=samples[-1]
  elif not os.getenv('NATURAL'):
   for before,after,margin in zip(warm,samples[-1],(4,100,10)):
    assert after<=before+margin,(warm,samples[-1])
  print('round',cycle+1,samples[-1])
 print('PASS',cycle+1)
