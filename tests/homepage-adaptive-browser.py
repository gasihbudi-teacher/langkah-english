"""Regression tests for the interactive portal and non-destructive resource previews."""
import asyncio
import importlib.util
import json
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('home_smoke', ROOT / 'tests/homepage-browser-smoke.py')
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)

async def run(url):
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        page = await browser.new_page(reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        requests = []
        page.on('request', lambda request: requests.append(request.url))
        await smoke.setup(page, {'width':1440,'height':960}, url)
        paths = ['grammar','school','utbk','tka','sas','text-based']
        direct_links = page.locator('.portal-direct a')
        assert await direct_links.evaluate_all("els=>els.map(e=>e.getAttribute('href'))") == [path+'.html' for path in paths]
        original_links = await page.locator('.home-rail-card').evaluate_all('els => els.map(e=>e.href)')
        for track in paths:
            b = page.locator(f'button[data-select="{track}"]')
            await b.click()
            assert await page.locator('.portal').get_attribute('data-selected') == track
            assert await b.get_attribute('aria-pressed') == 'true'
            assert await page.locator('[data-select][aria-pressed="true"]').count() == 1
            assert await page.locator('.selection-open').get_attribute('href') == track + '.html'
            assert await page.locator('.selection-open span:first-child').inner_text() == 'Lihat semua'
            assert await page.locator('.selection-list a').count() == 3
        assert original_links == await page.locator('.home-rail-card').evaluate_all('els => els.map(e=>e.href)')
        assert not await page.locator('html').evaluate("el=>el.classList.contains('motion-ready')")
        await page.locator('.portal-all > summary').click()
        data = json.loads((ROOT/'data/lessons/parts-of-speech.json').read_text())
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
        assert not any('/data/quizzes/' in request for request in requests)
        assert await page.locator('.selection-open span:first-child').inner_text() == 'View all'
        assert await page.locator('.selection-open').get_attribute('href') == 'text-based.html'
        for width in (320,390,768,1024,1440):
            await page.set_viewport_size({'width':width,'height':844})
            assert await page.evaluate('Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth') == 0, width
            assert await page.locator('.selection-open').evaluate('e=>e.getBoundingClientRect().right<=innerWidth'), width
        assert not errors, errors
        print('PASS adaptive homepage: six pathways, unchanged direct links, keyboard dialog and focus return, authored lesson example, quiz preview without answers, English labels, reduced motion, responsive widths 320–1440.')
        await browser.close()

if __name__ == '__main__':
    with smoke.site() as url:
        asyncio.run(run(url))
