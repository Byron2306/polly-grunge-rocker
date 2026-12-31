"""Run against a served game using Playwright. Seed the main tour only."""
import sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl','--disable-gpu','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 mobile='mobile' in sys.argv
 t=b.new_page(has_touch=mobile,is_mobile=mobile,viewport={'width':812 if mobile else 960,'height':375 if mobile else 540})
 t.set_default_timeout(30000)
 errors=[]
 t.on('pageerror',lambda e:print('error',e) or errors.append(str(e)))
 t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 t.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
 t.add_init_script("""if(!localStorage.getItem('polly.rat-hole.profile.v1'))localStorage.setItem('polly.rat-hole.profile.v1',JSON.stringify({game:'Polly Grunge Rocker',version:3,node:7,glam:3,road:{noise:4,masters:1,punk:3,rust:5,marrow:4,pines:4,seven:4,encore:1,benefit:true,patch:true},roster:['polly','jax','dex','vix','finn','rook','sable','iris','blitz','lux'],seats:{drums:'jax',lead:'polly',vocals:'finn',bass:'dex',rhythm:'vix'},settings:{music:true,volume:.7,voices:true},lessons:{reply:true,riff:true},workshop:{training:[],rig:'stock'}}))""")

 t.goto(sys.argv[1])
 t.click('#liveRoom')
 t.wait_for_selector('#transport')
 t.wait_for_selector('#trade:enabled')
 t.click('#auto')
 t.click('#extreme')
 t.click('#restart')
 t.click('#watch')
 frames="Array.from(document.querySelectorAll('#concert i'),s=>Number(s.dataset.frame))"
 names="Array.from(document.querySelectorAll('#concert b'),s=>s.textContent)"
 t.wait_for_function("document.querySelector('#concert b').textContent==='ROOK'")
 t.wait_for_timeout(1050)
 t.click('#stageTrade')
 t.wait_for_selector('#concert div[data-solo=true]')
 print(t.evaluate(names))
 t.screenshot(path='/tmp/show25.jpg')
 t.wait_for_function("document.querySelectorAll('#concert [data-solo=true]').length===2")
 print('duet',t.evaluate(names))
 t.click('#transport')
 t.wait_for_timeout(250)
 frozen=t.evaluate(frames)
 t.wait_for_timeout(400)
 assert frozen==t.evaluate(frames)
 t.click('#transport')
 t.click('#watch')
 seen=set()
 for kit,guitar in [('rook','sable'),('jax','vix'),('blitz','lux'),('jax','iris')]:
  t.click('[data-kit='+kit+']')
  t.click('[data-guitar='+guitar+']')
  t.click('#restart')
  t.click('#watch')
  t.wait_for_timeout(950)
  actual=t.evaluate(names)
  print(actual,t.evaluate(frames))
  assert actual==[kit.upper(),'DEX','POLLY',guitar.upper(),'FINN']
  seen.update(actual)
  t.click('#watch')
 assert len(seen)==10
 t.click('#enterE')
 t.click('#stageE')
 t.wait_for_selector('#concert:visible')
 t.click('#leaveLive')
 t.click('#openBay')
 for name in seen:
  t.click('[data-player='+name.lower()+']')
  t.wait_for_timeout(100)
 t.click('[data-player=sable]')
 for i in range(4):
  t.locator('#moves25 button').nth(i).click()
  assert t.locator('#moves25 button').nth(i).get_attribute('aria-pressed')=='true'
 t.screenshot(path='/tmp/bay25.jpg')
 t.click('#exitBay')
 assert not errors,errors
 print('all ten stage and garage selections passed')
