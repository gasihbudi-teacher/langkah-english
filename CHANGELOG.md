# Langkah English --- Changelog

## Content update

- Added five timed reading assessments for Grade 9 in both semesters and Grades 10–12 in semester 2. Each has three original passages and 12 questions.
- Added beginner and intermediate grammar reviews with 16 questions apiece. All 92 new questions include Indonesian translations and explanations.
- Connected 11 lessons that had no assessment links to relevant quizzes. Lessons with existing assessment lists keep their original links.

## Unreleased — Spotify-inspired pathway catalogues

### Platform and learning experience

- Reworked Grammar, Materi Sekolah, UTBK, TKA, SAS, and Soal Berbasis Teks catalogues into a dark, Spotify-inspired nested playlist layout.
- Added square gradient album covers without numbered markers and circular play controls for individual resource rows.
- Added independent Materi and Latihan disclosures; both may remain open simultaneously. All parent and child disclosures start collapsed.
- Preserved existing resource IDs, destinations, progress/draft storage, content, scoring, homepage design, and language controls.
- Added bilingual playlist labels, responsive styling, anchor-aware disclosure opening, and Chromium browser smoke coverage.

### Verification

- `python3 tools/validate.py`: PASS (160 resources, 1,360 questions).
- All 34 Node regression suites: PASS.
- Python unit tests: PASS (17 tests).
- `tests/pathway-playlist-browser-smoke.py`: PASS across six pathway pages and 390px mobile.
- SAS functional-language and homepage browser smoke tests: PASS.
- No deployment or Git operations performed.

## Unreleased — Separate lesson practice panel

### Platform and learning experience

- Added Latihan as a third independent lesson view beside Rangkuman and Penjelasan Bertahap.
- Practice questions are now hidden until the Latihan view is opened; switching views or clicking the active view closes the current panel.
- Preserved answer selections when switching lesson views or changing interface language.
- Updated lesson table-of-contents links so a link to practice opens the Latihan view automatically.
- Updated lesson browser regression coverage and architecture/authoring documentation.

### Verification

- `python3 -B tools/validate.py`: PASS (159 resources, 1,343 questions).
- `python3 -B -m unittest discover -s tests -p 'test_*.py'`: PASS (9 tests).
- `node tests/scoring.mjs`: PASS.
- `node tests/v13e1-presentation.mjs`: PASS (67 lessons).
- Lesson and linked assessment browser smoke test: PASS on mobile and desktop.
- HTTP-based Playwright lesson suite: PASS for all 67 lessons at 390px and 1,280px.


## 2026-10-31 --- V13-E1: Grade 9 Lesson 1

### Educational content

-   Rewrote `grade9-reading` with four measurable objectives and eight
    topic-specific steps.
-   Made scaffold checks optional and purposeful: seven steps have
    paired check/reveal fields; one step has no check.
-   Added a 128-word connected bilingual descriptive passage.
-   Added ten explained examples, four guided practice questions, an
    independent writing prompt and eight end-of-lesson vocabulary items.
-   Added `grade9-place-reading-check`, a dedicated eight-question
    assessment on an unfamiliar descriptive passage.

### Platform and quality assurance

-   Updated catalogue metadata and registered the Grade 9-only
    assessment.
-   Updated lesson schema and Python authoring validator to allow
    omitted scaffold checks while requiring check/reveal pairs.
-   Updated historical regression tests to exempt only the intentionally
    revised Grade 9 Lesson 1 content; the V13-E1 test protects the
    replacement and verifies Grade 10/shared reading resources remain
    unchanged.
-   Added Chromium DOM browser smoke test.

### Verification

-   `python tools/validate.py`: PASS.
-   All 21 Node regression suites: PASS.
-   `tests/v13e1-browser-smoke.py`: PASS; desktop/mobile overflow 0px;
    no page errors.
-   Live GitHub/Cloudflare deployment: not performed.

### Next

-   User previews and reviews Grade 9 Lesson 1.
-   Apply requested corrections before starting Grade 9 Lesson 2.
