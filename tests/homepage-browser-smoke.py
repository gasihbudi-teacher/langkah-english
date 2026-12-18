"""Run the published homepage modules in Chromium against the local site."""
import asyncio
import json
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def site():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticFiles, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


async def setup(page, viewport, url):
    page.set_default_timeout(5000)
    await page.set_viewport_size(viewport)
    await page.route("https://**/*", lambda route: route.abort())
    await page.goto(url, wait_until="domcontentloaded")
    await page.locator(".selection-list a").first.wait_for(state="attached")
    await page.locator(".home-rail").first.wait_for(state="attached")
    assert not await page.locator(".portal-all").evaluate("el=>el.open")


async def run(url):
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
        page = await browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        await setup(page, {"width": 1440, "height": 960}, url)
        await page.locator(".portal-all > summary").click()
        assert await page.locator("#portal-title").inner_text() == "Portal Belajar Bahasa Inggris"
        assert await page.locator(".portal-intro").inner_text() == "Kumpulan materi dan latihan bahasa Inggris SMP, SMA, TKA, UTBK"
        assert await page.locator(".home-hero-actions, #continue-section, .home-browse-heading h2").count() == 0
        assert await page.locator("#my-progress, .nav-progress, .mobile-progress-link").count() == 0
        results = {}
        results["pathway_links"] = await page.locator(".portal-direct a").count()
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
        results["english_toggle"] = await page.locator("#portal-title").inner_text() == "English Learning Portal"
        assert await page.locator(".portal-intro").inner_text() == "English lessons and practice for junior high, senior high, TKA, and UTBK"
        results["english_rail_title"] = await page.locator("#rail-grammar-title").inner_text()
        await page.locator('.lang-button[data-lang="id"]').click()

        saved = {
            "lessons": {"parts-of-speech": 1764800000000},
            "attempts": [],
            "activity": [{"title": "Parts of Speech", "at": 1764800000000, "kind": "Lesson completed"}],
        }
        await page.evaluate("value => localStorage.setItem('langkah.progress.v1', JSON.stringify(value))", saved)
        await page.evaluate("() => window.dispatchEvent(new Event('pageshow'))")

        assert await page.locator('#track-grammar a[href$="id=parts-of-speech"] .home-card-status').count() == 1
        await track.evaluate("el => { el.scrollLeft = 0; }")
        await track.press("ArrowRight")
        await page.wait_for_function("document.querySelector('#track-grammar').scrollLeft > 0")
        await page.wait_for_timeout(500)
        await track.press("ArrowLeft")
        await page.wait_for_function("document.querySelector('#track-grammar').scrollLeft <= 8")
        results["keyboard_arrow_navigation"] = await track.evaluate("el => el.scrollLeft <= 8")

        links = page.locator(".home-rail").get_by_role("link", name="Lihat semua", exact=True)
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
    with site() as url:
        asyncio.run(run(url))
