"""In-memory Chromium smoke test and screenshots for the revised Negative Inversion pilot."""
import asyncio, json, shutil, sys
from pathlib import Path
from importlib import import_module
from playwright.async_api import async_playwright, expect
sys.path.insert(0, str(Path(__file__).resolve().parent))
original=import_module('v13e1-browser-smoke')
setup=original.setup
ROOT=original.ROOT
OUT=ROOT.parent/'screenshots'
OUT.mkdir(parents=True,exist_ok=True)

async def main():
    label=sys.argv[1] if len(sys.argv)>1 else 'desktop'
    width,height=(390,844) if label=='mobile' else (1280,900)
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
        page=await browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        await setup(page,'lesson.html','lesson.js','?id=negative-inversion-grade-12')
        await page.locator('[data-lesson-view="full"]').click()
        await page.locator('.scaffold-guide').wait_for()
        await expect(page.locator('.scaffold-step')).to_have_count(9)
        await expect(page.locator('.scaffold-step-mistake')).to_have_count(1)
        await expect(page.locator('.scaffold-step').nth(7).locator('.bad')).to_have_text('✗ Not only did Mira sing, but did she also dance.')
        await expect(page.locator('.scaffold-step').nth(7).locator('.good')).to_have_text('✓ Not only did Mira sing, but she also danced.')
        patterns=page.locator('.scaffold-step .scaffold-pattern pre')
        await expect(patterns).to_have_count(8)
        present=await patterns.nth(2).inner_text()
        past=await patterns.nth(3).inner_text()
        assert 'do + S + V1' in present and 'does + S + V1' in present and 'did + S + V1' not in present
        assert 'did + S + V1' in past and 'do +' not in past and 'does +' not in past
        clauses=await patterns.nth(4).inner_text()
        assert clauses.splitlines()[0].startswith('Only after + S + verb')
        assert clauses.splitlines()[1].startswith('Not until + S + verb')
        glossary=page.locator('.lesson-glossary')
        await expect(glossary).to_contain_text('Negative/restrictive expression')
        await expect(glossary).to_contain_text('Auxiliary (have, can, must, do, is, are)')
        overflow=await page.evaluate('Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth')
        assert overflow==0,(label,overflow)
        assert not errors,errors
        await page.screenshot(path=str(OUT/f'05-negative-inversion-opening-revised-{label}.png'),full_page=False,timeout=15000)
        await page.screenshot(path=str(OUT/f'05-negative-inversion-revised-{label}.png'),full_page=True,timeout=15000)
        await page.locator('.scaffold-step').nth(1).scroll_into_view_if_needed()
        await page.screenshot(path=str(OUT/f'05-negative-inversion-auxiliary-revised-{label}.png'),full_page=False,timeout=15000)
        await page.locator('.scaffold-step').nth(2).scroll_into_view_if_needed()
        await page.screenshot(path=str(OUT/f'05-negative-inversion-negative-expression-revised-{label}.png'),full_page=False,timeout=15000)
        await page.locator('.scaffold-step').nth(3).scroll_into_view_if_needed()
        await page.screenshot(path=str(OUT/f'05-negative-inversion-present-past-revised-{label}.png'),full_page=False,timeout=15000)
        await page.locator('.scaffold-step').nth(5).scroll_into_view_if_needed()
        await page.screenshot(path=str(OUT/f'05-negative-inversion-clause-patterns-revised-{label}.png'),full_page=False,timeout=15000)
        await page.locator('.scaffold-step').nth(7).scroll_into_view_if_needed()
        await page.screenshot(path=str(OUT/f'05-negative-inversion-not-only-revised-{label}.png'),full_page=False,timeout=15000)
        print(json.dumps({'status':'PASS','viewport':label,'steps':await page.locator('.scaffold-step').count(),'pattern_blocks':await patterns.count(),'inline_mistakes':await page.locator('.scaffold-step-mistake').count(),'horizontal_overflow_px':overflow,'page_errors':errors},indent=2))
        await browser.close()

if __name__=='__main__': asyncio.run(main())
