"""Run with python3 tests/lesson-views-browser.py (Playwright and Chromium)."""
import json
import re
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def assert_view(page, selected):
    for name in ("summary", "full", "practice"):
        button = page.locator(f'[data-lesson-view="{name}"]')
        expect(button).to_have_attribute("aria-pressed", str(name == selected).lower())
        assert page.locator(f"#lesson-{name}-view").is_visible() == (name == selected)
    assert page.locator("#lesson-shared-content").is_visible() == (selected is not None)
    assert page.locator("#lesson-view-cue").is_visible() == (selected is None)


def verify_lesson(page, url, resource):
    page.goto(url + resource["id"], wait_until="domcontentloaded")
    summary = page.locator('[data-lesson-view="summary"]')
    full = page.locator('[data-lesson-view="full"]')
    practice = page.locator('[data-lesson-view="practice"]')
    assert_view(page, None)
    summary.click()
    assert_view(page, "summary")
    assert not page.locator("#lesson-practice").is_visible()
    data = json.loads((ROOT / resource["file"]).read_text())
    panel = page.locator("#lesson-summary-view")
    if "blocks" in data["rangkuman"]:
        expected = []
        for block in data["rangkuman"]["blocks"]:
            value = block["text"]
            if block["type"] == "heading":
                value = re.sub(r"^(\d+)\. ", r"\1 ", value)
            if block["type"] != "text" or value.strip() != "---":
                expected.append(value)
        assert panel.locator(".summary-sections").inner_text().split() == " ".join(expected).split()
        if resource["id"] == "grade12-discussion-text":
            cards = panel.locator(".summary-section")
            expect(cards).to_have_count(4)
            expect(cards.locator("h2 .summary-section-number")).to_have_text(["1", "2", "3", "4"])
            expect(cards.nth(1).locator("h3").first).to_have_text("1. Issue (Isu)")
            assert all(card.is_visible() for card in cards.all())
    else:
        expect(panel.locator(".summary-example")).to_have_text(data["rangkuman"]["example"])
    grades = data["rangkuman"].get("gradeExamples", {})
    panels = panel.locator(".summary-grades details")
    expect(panels).to_have_count(len(grades))
    for i, grade in enumerate(sorted(grades)):
        item = panels.nth(i)
        example = item.locator(".grade-example")
        expect(example).to_be_hidden()
        expect(item.locator("summary")).to_contain_text(grade)
        item.locator("summary").press("Enter")
        expect(example).to_be_visible()
        expect(example).to_have_text(grades[grade]["example"])
        expect(item.locator('p[lang="id"]')).to_have_text(
            grades[grade]["explanation"].replace("[[", "").replace("]]", ""))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        item.locator("summary").press("Enter")
        expect(example).to_be_hidden()
    faq = panel.locator(".summary-faq")
    items = data["rangkuman"].get("faq", [])
    if items:
        expect(faq).to_be_visible()
        disclosures = faq.locator("details")
        expect(disclosures).to_have_count(len(items))
        for item in disclosures.all():
            answer = item.locator("p")
            expect(answer).to_be_hidden()
            item.locator("summary").press("Enter")
            expect(answer).to_be_visible()
    else:
        expect(faq).to_have_count(0)
    summary.press("Enter")
    assert_view(page, None)
    full.click()
    assert_view(page, "full")
    assert not page.locator("#lesson-practice").is_visible()
    full.press("Space")
    assert_view(page, None)
    practice.click()
    assert_view(page, "practice")
    assert page.locator("#practice .panel").count() == len(data["practice"])
    practice.press("Enter")
    assert_view(page, None)
    full.click()
    assert_view(page, "full")
    summary.click()
    assert_view(page, "summary")
    full.click()
    assert_view(page, "full")
    page.locator(".reader-index > summary").click()
    page.locator('.lesson-toc a[href="#practice"]').click()
    assert_view(page, "practice")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def verify_beginner_guide(page, url):
    page.goto(url + "noun")
    page.locator('[data-lesson-view="summary"]').click()
    grade = page.locator(".summary-grades details").nth(1)
    grade.locator("summary").click()
    page.locator('[data-lesson-view="full"]').click()
    phase = page.locator(".scaffold-phase").first
    expect(phase).to_have_js_property("open", False)
    phase.locator(":scope > summary").press("Enter")
    meaning = phase.locator(".lesson-translation").first
    meaning.locator("summary").press("Enter")
    page.locator("[data-check-hint]").click()
    answer = page.locator("[data-check-answer]").get_attribute("data-check-answer")
    page.locator(f'[data-check-choice="{answer}"]').click()
    draft = page.locator(".writing-self-check textarea")
    response = "A cat sleeps in the garden."
    draft.fill(response)

    for lang in ("en", "id"):
        page.locator(f"[data-lang={lang}]").click()
        assert_view(page, "full")
        expect(meaning.locator(".translation-content")).to_be_visible()
        expect(page.locator(".checkpoint-hint-text")).to_be_visible()
        expect(page.locator(".checkpoint-result")).to_have_attribute("data-correct", "true")
        expect(draft).to_have_value(response)
        expect(grade).to_have_js_property("open", True)

    page.locator('[data-lesson-view="summary"]').click()
    expect(grade.locator(".grade-example")).to_be_visible()
    page.reload()
    assert_view(page, None)
    expect(grade).to_have_js_property("open", False)
    expect(draft).to_have_value("")


def main():
    catalog = json.loads((ROOT / "data/catalog.json").read_text())
    lessons = [r for r in catalog["resources"] if r["type"] == "lesson"]
    handler = partial(StaticFiles, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/lesson.html?id="
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for width in (390, 1280):
            page = browser.new_page(viewport={"width": width, "height": 840}, reduced_motion="reduce")
            page.route("https://**/*", lambda route: route.abort())
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            for resource in lessons:
                verify_lesson(page, url, resource)
            verify_beginner_guide(page, url)
            page.goto(url + "grade12-discussion-text#belajar-langkah-1")
            assert_view(page, None)
            page.locator('[data-lesson-view="summary"]').click()
            assert_view(page, "summary")
            page.locator('[data-lesson-view="full"]').click()
            assert_view(page, "full")
            page.locator('[data-lesson-view="practice"]').click()
            choice = page.locator("#practice [data-answer]").first
            choice.click()
            page.locator('[data-lesson-view="full"]').click()
            expect(choice).to_have_attribute("aria-pressed", "true")
            page.locator("[data-lang=en]").click()
            assert_view(page, "full")
            expect(choice).to_have_attribute("aria-pressed", "true")
            page.locator(".focus-button").click()
            page.locator('[data-lesson-view="summary"]').click()
            assert "focus-reading" not in page.locator("body").get_attribute("class").split()
            page.locator("#complete").click()
            page.reload()
            assert_view(page, None)
            page.locator('[data-lesson-view="summary"]').click()
            expect(page.locator("#completion")).not_to_be_empty()
            assert not errors, errors
            page.close()
            print(f"PASS {len(lessons)} lesson routes at {width}px", flush=True)
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()
