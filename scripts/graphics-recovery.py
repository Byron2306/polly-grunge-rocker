"""Playwright Chromium regression. Pass the site URL and optionally mobile."""
import sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 mobile='mobile' in sys.argv
 t=b.new_page(has_touch=mobile,is_mobile=mobile,viewport={'width':812 if mobile else 960,'height':375 if mobile else 540})
 t.set_default_timeout(90000)
 errors=[]
 t.on('pageerror',lambda e:print('error',e) or errors.append(str(e)))
 t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 t.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
 t.add_init_script("""if(!localStorage.getItem('polly.rat-hole.profile.v1'))localStorage.setItem('polly.rat-hole.profile.v1',JSON.stringify({game:'Polly Grunge Rocker',version:3,node:7,glam:3,road:{noise:4,masters:1,punk:3,rust:5,marrow:4,pines:4,seven:4,encore:1,benefit:true,patch:true},roster:['polly','jax','dex','vix','finn','rook','sable','iris','blitz','lux'],seats:{drums:'jax',lead:'polly',vocals:'finn',bass:'dex',rhythm:'vix'},settings:{music:true,volume:.7,voices:false},lessons:{reply:true,riff:true},workshop:{training:[],rig:'stock'}}))""")
 t.on('crash',lambda _:errors.append('crash'))
 t.goto(sys.argv[1])
 t.wait_for_selector('#pace')
 t.evaluate("""()=>{
   window.scene=phGame.scene.scenes[0].__pollyRuntime
   window.live=scene.rehearsal.live
   window.ext=phGame.renderer.gl.getExtension('WEBGL_lose_context')
 }""")
 t.click('#worldTour')
 t.locator('#streets .pin').nth(4).click()
 t.click('#drive')
 t.wait_for_function("live.running && scene.loader.current==='ossuary'")
 t.keyboard.press('l')
 t.evaluate('ext.loseContext()')
 t.wait_for_function('scene.lost && !live.running')
 elapsed=t.evaluate('scene.world.elapsedMs')
 t.wait_for_timeout(500)
 assert t.evaluate('scene.world.elapsedMs')==elapsed
 t.evaluate('ext.restoreContext()')
 t.wait_for_function('elapsed=>!scene.lost && live.running && scene.world.elapsedMs>elapsed',arg=elapsed)
 if mobile:
  t.set_viewport_size({'width':375,'height':812})
  t.wait_for_function('!live.running')
  t.set_viewport_size({'width':812,'height':375})
  t.wait_for_function('live.running')
 assert t.evaluate("live.changePair({kit:'blitz',guitar:'lux'})")
 t.wait_for_function("live.current.guitar==='lux' && live.trimAt===Infinity")
 t.evaluate("live.cue('trade')")
 assert t.evaluate("live.studio && live.buffers.size<15")
 t.keyboard.press('b')
 t.wait_for_selector('#streets .pin')
 t.wait_for_function('!live.buffers.size')
 t.evaluate('ext.loseContext()')
 t.get_by_text('RELOAD IN CANVAS MODE',exact=False).click()
 t.wait_for_url('**/*renderer=canvas*')
 t.wait_for_selector('#pace')
 assert t.evaluate('phGame.renderer.type===1')
 assert not errors,errors
 print('Graphics, audio, lineup, release and Canvas recovery passed')
