"""Deliberately terminate a disposable Chromium renderer, then reload that tab."""
import os, sys
import asyncio
from playwright.async_api import async_playwright

async def check(pw):
    browser = await pw.chromium.launch(executable_path=os.getenv('CHROME'),
                                 args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page = await browser.new_page(viewport={'width':960,'height':540})
    page.set_default_timeout(60000)
    await page.add_init_script("""let lib;Object.defineProperty(window,'Phaser',{configurable:true,get(){return lib},set(v){lib=v;if(v.Game){const G=v.Game;v.Game=class extends G{constructor(...a){super(...a);window.phGame=this}}}}})""")
    await page.goto(sys.argv[1])
    await page.wait_for_selector('#start')
    assert await page.evaluate('phGame.renderer.type===2')
    await page.reload()
    await page.wait_for_selector('#start')
    assert await page.evaluate('phGame.renderer.type===2')
    session = await page.context.new_cdp_session(page)
    await session.send("Page.enable")
    async with page.expect_event('crash'):
        crash = asyncio.create_task(session.send('Page.crash'))
    crash.cancel()
    await asyncio.gather(crash, return_exceptions=True)
    # Playwright keeps the original Page marked crashed. Query the restored
    # target through Chromium's debugging session after the new load event.
    loaded = asyncio.Event()
    session.on('Page.loadEventFired', lambda _: loaded.set())
    await session.send('Page.reload')
    await asyncio.wait_for(loaded.wait(), 30)
    for _ in range(240):
        state = await session.send('Runtime.evaluate', {
            'expression': "document.querySelector('#start') && window.phGame?.renderer?.type",
            'returnByValue': True})
        if state['result'].get('value') == 1:
            break
        await asyncio.sleep(.25)
    else:
        raise AssertionError(state)
    print('Clean reload retained WebGL and a renderer crash recovered with Canvas')
    await browser.close()

async def main():
    async with async_playwright() as pw:
        await check(pw)

asyncio.run(main())
