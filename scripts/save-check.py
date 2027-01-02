"""Chromium file import, migration, corrupt save protection and export."""
import json,os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl','--disable-dev-shm-usage'])
    t=b.new_page(viewport={'width':960,'height':540})
    t.set_default_timeout(20000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(sys.argv[1])
    key='polly.rat-hole.profile.v1'
    t.evaluate("k=>localStorage.setItem(k,'{broken')",key)
    t.reload()
    t.click('#more23')
    t.click('#book')
    assert 'protected' in t.inner_text('#notice').lower()
    def upload(data):
        t.set_input_files('#case input',{'name':'tour.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    upload({'game':'Wrong game'})
    t.wait_for_function("document.querySelector('#notice').textContent.includes('Invalid')")
    assert t.evaluate('k=>localStorage.getItem(k)',key)=='{broken'
    upload(dict(game='Polly Grunge Rocker',version=1,node=1,settings=dict(music=True,voices=True,volume=.7),lessons=dict(riff=False,reply=False),roster=['polly','jax'],seats=dict(lead='polly',drums='jax')))
    t.wait_for_selector('#confirm')
    assert t.evaluate('k=>localStorage.getItem(k)',key)=='{broken'
    t.click('#confirm')
    with t.expect_download() as d:t.click('#export')
    save=json.loads(d.value.path().read_bytes())
    assert save['version']==3 and save['node']==1
    t.reload()
    t.wait_for_selector('#start')
    assert t.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)==save
    assert not errors,errors
    print('Corrupt profile protected, invalid import refused, v1 upgraded, JSON export matches reload')
