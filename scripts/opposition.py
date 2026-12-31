"""Check the Opposition book against a served build using Chromium and Playwright."""
import os
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),
        args=['--disable-webgl', '--disable-gpu', '--disable-dev-shm-usage'])
    mobile = 'mobile' in sys.argv
    page = browser.new_page(has_touch=mobile, is_mobile=mobile, viewport={
        'width': 812 if mobile else 1280, 'height': 375 if mobile else 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(sys.argv[1])
    page.click('#worldTour')
    page.click('#opposition')
    page.select_option('#scout select', 'ratchet')
    page.click('#scout button:text("ACT 1")')
    page.click('#scout button:text("MOVE 1")')
    page.click('#scout button:text("1×")')
    slider = page.locator('#scout input')
    slider.evaluate('(s)=>{s.value=1800;s.dispatchEvent(new Event("input"))}')
    assert 'STRIKE' in page.inner_text('#scout output')
    assert page.inner_text('#roll') == 'PLAY'
    ids = page.locator('#scout option').evaluate_all('l=>l.map(e=>e.value)')
    assert len(set(ids)) == 28
    for foe in ids:
        page.select_option('#scout select', foe)
        assert page.evaluate("""async id=>{
          const img=new Image();
          img.src="assets/foes/"+id+".webp?r25b";
          await img.decode();
          if(img.width!==768||img.height!==640)return false;
          const c=document.createElement('canvas');
          c.width=192;c.height=160;
          const g=c.getContext('2d',{willReadFrequently:true});
          for(let n=0;n<16;n++){
            g.clearRect(0,0,192,160);
            g.drawImage(img,n%4*192,Math.floor(n/4)*160,192,160,0,0,192,160);
            const px=g.getImageData(0,0,192,160).data;
            let count=0;
            for(let i=3;i<px.length;i+=4)if(px[i]>128)count++;
            if(count<900||count>24000)return false;
          }
          return true;
        }""", arg=foe), foe
        slider.evaluate('(s)=>{s.value=s.max;s.dispatchEvent(new Event("input"))}')
        assert 'READY' in page.inner_text('#scout output')
    page.click('#scout button:text("MAP")')
    assert page.is_visible('#opposition')
    assert not errors, errors
    print('28 fighters, 448 frames, Ratchet alternate attack and map return passed')
    browser.close()
