"""Fresh-profile browser check. Pass the served URL and optionally mobile and/or demo."""
import sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 engine=os.getenv("ENGINE","chromium")
 if engine=="webkit":b=pw.webkit.launch()
 elif engine=="firefox":b=pw.firefox.launch()
 else:b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 print(engine,b.version)
 mobile="mobile" in sys.argv
 t=b.new_page(has_touch=mobile,is_mobile=mobile,viewport={'width':568 if mobile else 960,'height':320 if mobile else 540})
 t.set_default_timeout(90000)
 errors=[]
 t.on('pageerror',lambda e:print('error',e) or errors.append(str(e)))
 t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 t.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
 t.goto(sys.argv[1])
 t.wait_for_selector('#start')
 t.evaluate('window.r=phGame.scene.scenes[0].__pollyRuntime;void 0')
 def press(selector):
  if mobile:t.tap(selector)
  else:t.click(selector)
 retry='retry' in sys.argv
 if retry:t.route('**/living.webp',lambda route:route.abort(),times=1)
 demo='demo' in sys.argv
 if demo:
  press('#help')
  press('#tryBlood')
 else:
  press('#start')
  press('#openingNight button:last-child')
  press('#tape .skip')
 if retry:
  t.wait_for_selector('#soundcheckLoad button')
  assert not t.evaluate('r.world.polly.engaged')
  press('#soundcheckLoad button')
 t.wait_for_function("r.encounter.stage==='E1' && r.lesson.visible")
 t.wait_for_timeout(1800)
 print('opening',t.evaluate('[r.lesson.text,r.tip.text,r.world.elapsedMs]'))
 assert t.evaluate('!r.world.polly.engaged && r.world.enemies[0].hp===6')
 if mobile:
  pad=t.locator('#move-pad').bounding_box()
  t.touchscreen.tap(pad['x']+.86*pad['width'],pad['y']+pad['height']/2)
  if not t.evaluate('r.world.polly.engaged'):
   # Hold a thumb across a simulation tick.
   c=t.context.new_cdp_session(t)
   c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=pad['x']+.86*pad['width'],y=pad['y']+pad['height']/2)]))
   t.wait_for_function('r.world.polly.engaged')
   c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 else:
  t.keyboard.down('d')
  t.wait_for_function('r.world.polly.engaged')
  t.keyboard.up('d')
 t.wait_for_function("r.guide.visible && (r.guide.text.endsWith('HIT') || r.guide.text.includes('DODGE'))")
 print('contact',t.evaluate('[r.guide.text,r.lesson.text,r.tip.text]'))
 for key,selector in [('j','light'),('j','light'),('k','heavy')]:
  if mobile:t.tap('#touch-'+selector)
  else:t.keyboard.press(key)
  t.wait_for_timeout(110)
 t.wait_for_function("r.encounter.stage==='MOVE1'",timeout=30000)
 print('clear',t.evaluate('[r.lesson.text,r.tip.text,r.world.polly.performance.best,r.world.polly.hp]'))
 assert t.evaluate("r.world.polly.performance.best>=1 && r.world.polly.hp>0")
 if demo:
  t.wait_for_selector('#scoreBlood')
  print(t.inner_text('#scoreBlood'))
  press('#againBlood')
  t.wait_for_function("r.encounter.stage==='E1'")
  press('#stopBlood')
  t.wait_for_selector('#help')
  assert not t.evaluate("localStorage.getItem('polly.rat-hole.profile.v1')")
  assert not errors,errors
  print('Practice, replay and exit without saving passed')
  sys.exit(0)
 t.wait_for_function("JSON.parse(localStorage.getItem('polly.rat-hole.profile.v1')).node===1")
 t.reload()
 t.wait_for_selector('#start')
 press('#start')
 t.wait_for_function("()=>{const s=phGame.scene.scenes[0].__pollyRuntime;return s.encounter.stage==='E2' && s.world.enemies.length>0}",timeout=25000)
 assert not errors,errors
 print('Fresh start, first contact and checkpoint reload passed')
