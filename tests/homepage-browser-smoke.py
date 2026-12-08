"""Optional in-memory Chromium smoke test for the homepage.

Requires Python Playwright and Chromium. It avoids local HTTP navigation, which
some managed environments block, and uses the same data contracts as the site.
"""
from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
JS = ROOT / "js"
MODULES = ["i18n.js", "question-types.mjs", "core.js", "backup-format.mjs", "backup.js", "home-thumbnails.mjs"]


def module_wrap(name: str) -> str:
    raw = (JS / name).read_text()

    def rewrite(match):
        members = re.sub(r"\b(\w+)\s+as\s+(\w+)", r"\1: \2", match.group(1))
        return f"const {{{members}}}=window.__testModules[{json.dumps(match.group(2).split('/')[-1])}];"

    raw = re.sub(r"^import \{([^}]+)\} from ['\"]([^'\"]+)['\"];", rewrite, raw, flags=re.M)
    exports = re.findall(r"^export (?:const|function|async function|class|let)\s+(\w+)", raw, re.M)
    raw = re.sub(r"^export ", "", raw, flags=re.M)
    return f'''window.__testModules[{json.dumps(name)}]=(()=>{{
      const location=window.__testLocation;
      const localStorage=window.__testStorage;
      const sessionStorage=window.__testSession;
      const history=window.__testHistory;
      {raw}
      return {{{','.join(exports)}}};
    }})();'''


def bundle_home() -> str:
    raw = (JS / "home.js").read_text()

    def rewrite(match):
        members = re.sub(r"\b(\w+)\s+as\s+(\w+)", r"\1: \2", match.group(1))
        return f"const {{{members}}}=window.__testModules[{json.dumps(match.group(2).split('/')[-1])}];"

    raw = re.sub(r"^import \{([^}]+)\} from ['\"]([^'\"]+)['\"];", rewrite, raw, flags=re.M)
    if re.search(r"^import ", raw, re.M):
        raise AssertionError("Unbundled import remains in home.js")
    return "\n".join(module_wrap(name) for name in MODULES) + f'''
      window.__testReady=(async()=>{{
        const location=window.__testLocation;
        const localStorage=window.__testStorage;
        const sessionStorage=window.__testSession;
        const history=window.__testHistory;
        {raw}
      }})();'''


def prepare_html() -> str:
    html = (ROOT / "index.html").read_text()
    html = re.sub(r'<script type="module"[^>]*></script>', "", html)
    styles = []
    for path in ["css/style.css", "css/home.css", "css/motion.css"]:
        css = (ROOT / path).read_text()
        css = re.sub(r"^@import[^;]+;", "", css, count=1, flags=re.M)
        styles.append(css)
    html = html.replace('<link rel="stylesheet" href="css/style.css"><link rel="stylesheet" href="css/home.css">',
                        "<style>" + "\n".join(styles) + "</style>")
    html = html.replace('<link rel="stylesheet" href="css/motion.css">', "")
    return html


async def setup(page, viewport):
    await page.set_viewport_size(viewport)
    await page.set_content(prepare_html(), wait_until="load")
    await page.evaluate('''() => {
      const values = Object.create(null);
      const storage = dict => ({
        get length() { return Object.keys(dict).length; },
        key(index) { return Object.keys(dict)[index] ?? null; },
        getItem(key) { return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : null; },
        setItem(key, value) { dict[key] = String(value); },
        removeItem(key) { delete dict[key]; },
        clear() { for (const key of Object.keys(dict)) delete dict[key]; }
      });
      window.__testStorage = storage(values);
      window.__testSession = storage(Object.create(null));
      window.__testLocation = { search: '', hash: '', pathname: '/index.html', href: 'https://langkah.test/index.html' };
      window.__testHistory = { replaceState() {}, pushState() {} };
      window.__testModules = {};
      window.__allData = { 'data/catalog.json': window.__catalogFixture };
      window.fetch = async path => {
        const data = window.__allData[path];
        return { ok: data !== undefined, status: data === undefined ? 404 : 200, async json() { return data; } };
      };
    }''')
    catalog = json.loads((ROOT / "data/catalog.json").read_text())
    await page.evaluate("catalog => window.__catalogFixture = catalog", catalog)
    await page.evaluate("() => { window.__allData['data/catalog.json'] = window.__catalogFixture; }")
    await page.add_script_tag(content=bundle_home())
    await page.evaluate("window.__testReady")
    await page.add_script_tag(content=(JS / "shell.js").read_text())


async def run():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
        page = await browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        await setup(page, {"width": 1440, "height": 960})
        assert await page.locator("#hero-title").inner_text() == "Portal Belajar Bahasa Inggris"
        assert await page.locator(".home-hero-description").inner_text() == "Kumpulan materi dan latihan bahasa Inggris SMP, SMA, TKA, UTBK"
        assert await page.locator(".home-hero-actions, #continue-section, .home-browse-heading h2").count() == 0
        assert await page.locator("#my-progress, .nav-progress, .mobile-progress-link").count() == 0
        results = {}
        results["pathway_links"] = await page.locator("#learning-choices a").count()
        results["catalog_rails"] = await page.locator(".home-rail").count()
        results["catalog_cards"] = await page.locator(".home-rail-card").count()
        results["thumbnail_images"] = await page.locator(".home-card-art img").count()
        results["thumbnail_paths_local"] = await page.locator(".home-card-art img").evaluate_all(
            "imgs => imgs.every(img => img.getAttribute('src').startsWith('assets/home-thumbnails/'))"
        )
        results["thumbnail_alt_text_decorative"] = await page.locator(".home-card-art img").evaluate_all(
            "imgs => imgs.every(img => img.getAttribute('alt') === '' && img.getAttribute('aria-hidden') === 'true')"
        )
        results["card_titles_visible"] = await page.locator(".home-card-title").count()

        track = page.locator("#track-grammar")
        results["start_rail_overflows"] = await track.evaluate("el => el.scrollWidth > el.clientWidth")
        await page.locator('[data-target="track-grammar"][data-rail-scroll="1"]').click()
        await page.wait_for_function("document.querySelector('#track-grammar').scrollLeft > 0")
        results["next_control_scrolls"] = await track.evaluate("el => el.scrollLeft > 0")
        await page.wait_for_timeout(500)
        await page.locator('[data-target="track-grammar"][data-rail-scroll="-1"]').click()
        await page.wait_for_timeout(1200)
        results["previous_control_returns"] = await track.evaluate("el => el.scrollLeft <= 8")

        await page.locator('.lang-button[data-lang="en"]').click()
        results["english_toggle"] = await page.locator("#hero-title").inner_text() == "English Learning Portal"
        assert await page.locator(".home-hero-description").inner_text() == "English lessons and practice for junior high, senior high, TKA, and UTBK"
        results["english_rail_title"] = await page.locator("#rail-grammar-title").inner_text()
        await page.locator('.lang-button[data-lang="id"]').click()

        saved = {
            "lessons": {"parts-of-speech": 1764800000000},
            "attempts": [],
            "activity": [{"title": "Parts of Speech", "at": 1764800000000, "kind": "Lesson completed"}],
        }
        await page.evaluate("value => window.__testStorage.setItem('langkah.progress.v1', JSON.stringify(value))", saved)
        await page.evaluate("() => window.dispatchEvent(new Event('pageshow'))")

        await track.evaluate("el => { el.scrollLeft = 0; }")
        await track.press("ArrowRight")
        await page.wait_for_function("document.querySelector('#track-grammar').scrollLeft > 0")
        await page.wait_for_timeout(500)
        await track.press("ArrowLeft")
        await page.wait_for_function("document.querySelector('#track-grammar').scrollLeft <= 8")
        results["keyboard_arrow_navigation"] = await track.evaluate("el => el.scrollLeft <= 8")

        links = page.get_by_role("link", name="Lihat semua", exact=True)
        expected_paths = ["grammar.html", "school.html", "utbk.html", "tka.html", "sas.html", "text-based.html"]
        for width in (320, 360, 390, 480, 481, 768, 1440):
            await page.set_viewport_size({"width": width, "height": 844})
            assert await links.evaluate_all("links => links.map(link => link.getAttribute('href'))") == expected_paths
            for link in await links.all():
                assert await link.evaluate("""link => {
                    const rect = link.getBoundingClientRect();
                    return rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth;
                }"""), f"Lihat semua is outside the viewport at {width}px"
        await page.set_viewport_size({"width": 390, "height": 844})
        results["mobile_horizontal_overflow"] = await page.evaluate(
            "Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth"
        )
        await page.locator(".nav-toggle").click()
        results["mobile_menu_expanded"] = await page.locator(".nav-toggle").get_attribute("aria-expanded")
        results["mobile_menu_visible"] = await page.locator("#primary-navigation").evaluate("el => getComputedStyle(el).display")
        menu = page.locator("#primary-navigation")
        assert await menu.evaluate("""el => {
            const style = getComputedStyle(el);
            const innerWidth = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            const toggle = el.parentElement.querySelector(".nav-toggle");
            const rightAligned = Math.abs(el.getBoundingClientRect().right - toggle.getBoundingClientRect().right) < 2;
            return rightAligned && el.getBoundingClientRect().left > 12 &&
                Math.abs(el.querySelector(".route-menu").offsetWidth - innerWidth) < 2;
        }""")
        await page.keyboard.press("Escape")
        results["mobile_escape_closes_menu"] = await page.locator(".nav-toggle").get_attribute("aria-expanded")


        print(json.dumps(results, ensure_ascii=False, indent=2))
        print("BROWSER_ERRORS", json.dumps(errors, ensure_ascii=False))
        await browser.close()

        assert results["pathway_links"] == 6
        assert results["catalog_rails"] == 6
        assert results["catalog_cards"] >= 50
        assert results["thumbnail_images"] == results["catalog_cards"]
        assert results["thumbnail_paths_local"] and results["thumbnail_alt_text_decorative"]
        assert results["card_titles_visible"] == results["catalog_cards"]
        assert results["start_rail_overflows"]
        assert results["next_control_scrolls"] and results["previous_control_returns"]
        assert results["keyboard_arrow_navigation"]
        assert results["english_toggle"] and results["english_rail_title"] == "Grammar"
        assert results["mobile_horizontal_overflow"] == 0
        assert results["mobile_menu_expanded"] == "true"
        assert results["mobile_menu_visible"] == "grid"
        assert results["mobile_escape_closes_menu"] == "false"
        assert not errors, f"Browser page errors: {errors}"
        print("PASS homepage browser smoke: desktop rails, carousel controls, bilingual UI, local card status and mobile navigation.")


if __name__ == "__main__":
    asyncio.run(run())
