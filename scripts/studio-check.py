"""Exercise each full Studio render in Chromium and force sample-bank failure."""
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
    t=b.new_page(viewport={'width':960,'height':540})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    t.set_default_timeout(90000)
    t.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
    def open_player():
        t.goto(sys.argv[1])
        t.wait_for_selector('#liveRoom')
        t.evaluate("""()=>{
          const proto=Object.getPrototypeOf(phGame.scene.scenes[0].__pollyRuntime.rehearsal.live),ready=proto.ready;
          proto.ready=function(...args){window.live=this;return ready.apply(this,args)}
        }""")
        t.click('#liveRoom')
    open_player()
    songs=t.locator('[data-song]').evaluate_all('items=>items.map(i=>i.dataset.song)')
    assert len(set(songs))==10
    for song in songs:
        t.locator('[data-song='+song+']').evaluate('b=>b.click()')
        t.wait_for_function('id=>window.live?.running && live.studio && live.song===id && live.time>.15',arg=song)
        t.wait_for_function('[0,1,2,3].some(i=>live.peak(i)>.01)')
        t.click('#extreme')
        t.click('#trade')
        print(song,'Studio output',t.evaluate('live.buffers.size'))
    t.click('#leaveLive')
    t.route('**/studio.ogg',lambda r:r.abort())
    open_player()
    t.locator('[data-song=marrow]').evaluate('b=>b.click()')
    t.wait_for_function("document.querySelector('#studio output').textContent.includes('Original stereo')")
    t.wait_for_function("document.querySelector('#studio time').textContent!=='0:00'")
    print('Stereo recovery passed')
    assert not errors,errors
