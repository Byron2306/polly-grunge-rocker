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
 t.add_init_script("""window.heard=[];let start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer?.duration>1&&!this.loop)heard.push(this.buffer.duration.toFixed(2));return start.apply(this,a)}""")
 t.goto(sys.argv[1])
 t.click('#worldTour');t.click('#flipside')
 t.evaluate('window.w=phGame.scene.scenes[0].__pollyRuntime.world')
 for i in range(4):
  t.locator('#sleeve nav button').nth(i).click()
  t.evaluate('heard=[]')
  t.click('#listenSide');t.wait_for_function('heard.length>0')
  print(t.inner_text('#sleeve article h2'),t.evaluate('heard'))
  t.click('#playSide')
  t.wait_for_function('w.enemies.length===1 && !!w.enemies[0].foe')
  result=t.evaluate("""async()=>{const held=new Set(),send=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true})),tap=k=>{send(k,true);send(k,false)};
    let hits=0,last=-500,evades=0,start=w.elapsedMs;
    while(w.polly.hp>0&&!w.club.finished&&w.elapsedMs-start<95000){
      const p=w.polly,e=w.enemies[0],x=e.position.x-p.position.x,y=e.position.y-p.position.y;
      const dx=Math.abs(x)>52||Math.sign(x)!==p.facing?Math.sign(x):0,dy=Math.abs(y)>9?Math.sign(y):0;
      for(const [code,on] of Object.entries({ShiftLeft:Math.abs(x)>115,KeyA:dx<0,KeyD:dx>0,KeyW:dy<0,KeyS:dy>0})){
        if(on!==phGame.scene.scenes[0].__pollyRuntime.currentKeys.has(code)){send(code,on);if(on)held.add(code);else held.delete(code)}
      }
      if(e.state==='THREATEN'&&e.archetypeTimerMs>=e.foe.wind-165&&!p.performance.ready){tap('Space');evades++}
      if(Math.abs(x)<97&&Math.abs(y)<35&&w.elapsedMs-last>183){tap(++hits%3?'KeyJ':'KeyK');last=w.elapsedMs}
      await new Promise(r=>setTimeout(r,32))
    }
    for(const code of held)send(code,false);
    return {contact:!!w.punk.pollyHit,hp:w.polly.hp,win:w.club.finished,hits,evades,time:Math.round(w.elapsedMs-start),boss:w.enemies[0].hp}
  }""")
  print(result,t.evaluate('heard'),errors)
  assert result['win'] and result['hp']>0 and result['hits'] and result['contact']
  t.wait_for_timeout(5700);t.keyboard.press('Enter');t.wait_for_selector('#sleeve')
  t.wait_for_function("document.querySelector('#listenSide').getAttribute('aria-pressed')==='true'")
  assert str(i+1)+' / 4' in t.inner_text('#inventory')
  t.wait_for_timeout(900)
  assert t.evaluate('heard.filter(x=>Number(x)>10&&Number(x)<20).length>=2')
 t.reload();t.click('#worldTour');t.click('#flipside')
 assert '4 / 4' in t.inner_text('#inventory')
 assert not errors,errors
 print('four clears and saved progress verified')
