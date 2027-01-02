"""Fresh-profile browser check. Pass the served URL and optionally mobile and/or demo."""
import sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 mobile="mobile" in sys.argv
 t=b.new_page(has_touch=mobile,is_mobile=mobile,viewport={'width':568 if mobile else 960,'height':320 if mobile else 540})
 t.set_default_timeout(90000)
 errors=[]
 t.on('pageerror',lambda e:print('error',e) or errors.append(str(e)))
 t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 t.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
 t.set_default_timeout(20000)
 t.add_init_script("""window.pad={connected:true,index:0,id:'Test pad',mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[]})""")
 t.goto(sys.argv[1])
 t.wait_for_selector('#start')
 def press(i):
  t.evaluate('i=>pad.buttons[i].pressed=true',i)
  t.wait_for_timeout(140)
  t.evaluate('i=>pad.buttons[i].pressed=false',i)
  t.wait_for_timeout(150)
 def shot(name):
  if os.getenv('SHOTS'):t.screenshot(path='/tmp/'+name+str(mobile)+'.jpg')
 shot('titleD')
 t.click('#accessOpen')
 shot('accessD')
 t.check('[data-setting="contrast"]')
 t.check('[data-setting="calm"]')
 t.click('#pitSettings nav button:nth-child(2)')
 t.click('#bindings button[data-index="5"]:not([data-pad])')
 t.keyboard.press('u')
 for index,key in [(7,'z'),(12,'o'),(13,'n')]:
  t.click(f'#bindings button[data-index="{index}"]:not([data-pad])')
  t.keyboard.press(key)
 t.click('#bindings button[data-index="6"][data-pad]')
 press(2)
 assert t.inner_text('#bindings button[data-index="6"][data-pad]')=='X'
 shot('bindD')
 t.click('#pitSettings nav button:last-child')
 shot('syncD')
 if not mobile:
  t.evaluate("""() => {
   window.clicks=[];
   const original=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(){
    const osc=original.call(this),start=osc.start.bind(osc);
    osc.start=when=>{clicks.push({when,ctx:this});start(when)};
    return osc;
   }
  }""")
  t.click('#clickTest')
  for i in range(12):
   t.wait_for_function("i=>clicks[i] && clicks[i].ctx.currentTime>=clicks[i].when+.09",arg=i)
   t.keyboard.press('Space')
  t.wait_for_function("document.querySelector('#pitStatus').textContent.includes('Applied')")
  print(t.inner_text('#pitStatus'))
  assert 65<=int(t.input_value('[data-setting=delay]'))<=180
 t.click('#doneAccess')
 t.click('#help')
 help_text=t.inner_text('#guide').lower()
 assert all(word in help_text for word in (['press z','drag to move','z = dodge','tap u'] if mobile else ['press z','o opens sonoris','n toggles music','tap u'])),help_text
 t.click('#back')
 t.click('#more23')
 t.click('#book')
 press(1)
 t.wait_for_selector('#case',state='hidden')
 t.reload()
 t.wait_for_selector('#start')
 assert t.locator('body.pit-contrast.pit-calm').count()==1
 t.evaluate('window.r=phGame.scene.scenes[0].__pollyRuntime;void 0')
 press(0)
 t.wait_for_selector('#openingNight[open]')
 press(1)
 t.wait_for_selector('#tape[open]')
 press(1)
 t.wait_for_function("r.encounter.stage==='E1'")
 t.keyboard.press('j')
 assert not t.evaluate('r.world.polly.engaged')
 t.keyboard.press('u')
 t.wait_for_function('r.world.polly.engaged')
 t.evaluate("pad.axes[0]=.85")
 t.wait_for_function("r.currentKeys.has('KeyD')")
 press(9)
 t.wait_for_selector('#pitSettings[open]')
 ms=t.evaluate('r.world.elapsedMs')
 t.wait_for_timeout(350)
 assert ms==t.evaluate('r.world.elapsedMs')
 t.evaluate('pad.axes[0]=0')
 press(9)
 t.wait_for_selector('#pitSettings',state='hidden')
 t.wait_for_function('v=>r.world.elapsedMs>v',arg=ms)
 t.evaluate("pad.buttons[2].pressed=true")
 t.wait_for_function("r.currentKeys.has('KeyK')")
 shot('fightD')
 t.evaluate('pad.connected=false')
 t.wait_for_function('r.currentKeys.size===0')
 assert not errors,errors
 print('Settings, controller menus, bindings, pause, disconnect passed')
