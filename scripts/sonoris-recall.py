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
 t.click('#openBay')
 t.click('[data-player=rook]')
 t.click('#mixBay')
 t.wait_for_function("document.querySelector('#cue').textContent.includes('LIVE')")
 assert t.evaluate("phGame.textures.get('fullmotion').has(79)")
 t.click('#studioBay')
 t.wait_for_function("document.querySelector('#barE').textContent.includes('BAR')")
 assert t.input_value('#jamKit')=='rook'
 t.select_option('#jamGuitar','sable')
 t.select_option('#jamSong','glam')
 t.wait_for_function("document.querySelector('#barE').textContent.includes('BAR')")
 t.click('#mixE')
 t.click('#seatPair')
 assert 'SAVED' in t.inner_text('#seatPair')
 t.click('#enterE')
 t.click('#toggleE')
 t.click('#labE .capture')
 t.wait_for_timeout(2950)
 t.click('#labE .capture')
 t.wait_for_selector('#labE .wav:visible')

 with t.expect_download() as d:t.click('#labE .wav')
 data=d.value.path().read_bytes()
 assert len(data)>44100 and len(set(data[44:]))>50
 t.click('#labE .archive')
 t.click('#keepTape')
 t.wait_for_selector('#tapes a')
 t.reload()
 t.click('#liveRoom')
 assert t.get_attribute('[data-guitar=sable]', 'aria-pressed')=='true'
 assert t.get_attribute('[data-kit=rook]', 'aria-pressed')=='true'
 t.click('header .archive')
 t.click('#tapes div button')
 t.wait_for_function("document.querySelector('#tapes audio').currentTime>0.1")
 with t.expect_download() as d:t.click('#tapes a')
 assert data==d.value.path().read_bytes()
 print('Identical WAV',len(data),errors)

 t.click('#tapes div button:last-child')
 t.click('#tapes div button:last-child')
 t.wait_for_selector('#tapes a',state='detached')
 t.keyboard.press('Escape')
 t.wait_for_selector('#tapes', state='hidden')
 t.click('#leaveLive')
 t.click('#openBay')
 t.click('#teach')
 t.wait_for_selector('#pads:visible')
 for i,key in enumerate('JJKJ'):
  t.wait_for_function("(i)=>document.querySelector('#notes').children[i].className==='hot'",arg=i,timeout=4000)
  t.wait_for_timeout(125)
  t.keyboard.press(key)
 assert 'Perfect' in t.inner_text('#cue')
 print('Garage rehearsal passed')
 assert not errors
