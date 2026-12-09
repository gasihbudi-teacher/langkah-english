"""Regression tests for cinematic atmosphere and non-destructive resource previews."""
import asyncio
import importlib.util
import json
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('home_smoke', ROOT / 'tests/homepage-browser-smoke.py')
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)

async def run():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        page = await browser.new_page(reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        await smoke.setup(page, {'width':1440,'height':960})
        paths = ['grammar','school','utbk','tka','sas','text-based']
        original_links = await page.locator('#learning-choices a, .home-rail-card').evaluate_all('els => els.map(e=>e.getAttribute("href"))')
        for track in paths:
            b = page.locator(f'button[data-atmosphere="{track}"]')
            await b.click()
            assert await page.locator('.home-scene').get_attribute('data-atmosphere') == track
            assert await b.get_attribute('aria-pressed') == 'true'
            assert await page.locator('[data-atmosphere][aria-pressed="true"]').count() == 1
            assert await page.locator('.home-art-symbol').text_content()
        assert original_links == await page.locator('#learning-choices a, .home-rail-card').evaluate_all('els => els.map(e=>e.getAttribute("href"))')
        assert await page.locator('.home-art-stage').evaluate('e=>getComputedStyle(e).animationName') == 'none'
        # Fixture for one actual authored lesson, not a fabricated example.
        data = json.loads((ROOT/'data/lessons/parts-of-speech.json').read_text())
        await page.evaluate('data=>window.__allData["data/lessons/parts-of-speech.json"]=data', data)
        button = page.locator('[data-preview-id="parts-of-speech"][data-track="grammar"]')
        await button.focus()
        await button.press('Enter')
        dialog = page.locator('#home-preview')
        assert await dialog.evaluate('e=>e.open')
        await page.locator('.home-preview-example').wait_for()
        assert await page.locator('.home-preview-example p').inner_text() == data['rangkuman']['example']
        assert await page.locator('.home-preview-open').get_attribute('href') == 'lesson.html?id=parts-of-speech'
        await page.keyboard.press('Escape')
        assert not await dialog.evaluate('e=>e.open')
        await page.wait_for_function('document.activeElement.dataset.previewId==="parts-of-speech"')
        # Touch-style preview is separate from the card's direct link; quiz does not load or reveal answers.
        await page.set_viewport_size({'width':390,'height':844})
        quiz = page.locator('.home-card-shell:has(a[href^="quiz.html"]) .home-card-preview').first
        quiz_id = await quiz.get_attribute('data-preview-id')
        await quiz.click()
        assert await dialog.evaluate('e=>e.open')
        assert await page.locator('.home-preview-open').get_attribute('href') == f'quiz.html?id={quiz_id}'
        assert await page.locator('.home-preview-example').count() == 0
        await page.locator('.home-preview-close').click()
        assert not await dialog.evaluate('e=>e.open')
        await page.locator('.lang-button[data-lang="en"]').click()
        assert ' '.join((await page.locator('.home-card-preview').first.inner_text()).split()) == 'Preview ↗'
        assert await page.locator('.home-atmosphere-label').text_content() == 'Pathway atmosphere'
        for width in (320,390,768,1024,1440):
            await page.set_viewport_size({'width':width,'height':844})
            assert await page.evaluate('Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth') == 0, width
            assert await page.locator('.home-atmosphere-options').evaluate('e=>e.getBoundingClientRect().right<=innerWidth'), width
        assert not errors, errors
        print('PASS adaptive homepage: six themes, unchanged direct links, keyboard dialog and focus return, authored lesson example, quiz preview without answers, English labels, reduced motion, responsive widths 320–1440.')
        await browser.close()

if __name__ == '__main__': asyncio.run(run())
