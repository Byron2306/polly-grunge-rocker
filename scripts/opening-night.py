"""Fresh tour movie, interruption, replay, music and handoff checks."""
import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl','--disable-dev-shm-usage'])
    t=b.new_page(viewport={'width':960,'height':540})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    t.add_init_script("""window.Audio=class extends Audio{constructor(...a){super(...a);window.soundtrack=this}}""")
    t.goto(sys.argv[1])
    t.click('#start')
    t.wait_for_selector('#openingNight[open]')
    t.wait_for_function('soundtrack.currentTime>0')
    t.keyboard.press('Space')
    at=t.evaluate('soundtrack.currentTime')
    t.wait_for_timeout(500)
    assert t.evaluate('soundtrack.paused&&soundtrack.currentTime')==at
    t.click('#openingNight button:first-child')
    t.wait_for_selector('#tape[open]',timeout=35000)
    assert t.evaluate("!soundtrack.getAttribute('src')&&!document.querySelector('#openingNight').open")
    t.reload()
    t.click('#more23')
    t.click('#music')
    t.click('#reel')
    assert t.evaluate('!soundtrack.src')
    t.keyboard.press('Escape')
    t.wait_for_selector('#closeMore')
    assert not t.evaluate("document.querySelector('#tape').open")
    assert not errors,errors
    print('Film score, pause, resume, automatic handoff, muted replay and skip passed')
