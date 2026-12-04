# Playlist-style pathway catalogues

## Status

Implemented in the current Langkah English source package as a presentation and interaction update. The latest uploaded ZIP was used as the source of truth.

## Design

The Grammar, Materi Sekolah, UTBK, TKA, SAS, and Soal Berbasis Teks catalogues now use a dark, Spotify-inspired playlist visual language:

- Square gradient album covers with abstract shapes; no numbers or topic-specific image placeholders.
- Parent album rows with title, short description, item count, and disclosure chevron.
- Nested playlist rows for the content groups.
- Circular play controls at the start of every lesson or quiz row. The entire row remains a link to the existing resource.
- Resource descriptions, difficulty labels, and saved status remain visible.
- All disclosure sections are collapsed on first load.

## Interaction model

Native HTML `details` and `summary` elements provide keyboard-accessible disclosure behaviour.

For Grammar and Materi Sekolah:
1. Expand a level or grade album.
2. Expand Materi, Latihan, or both.
3. Each topic appears as a play-button row.

Materi and Latihan are independent. Opening one does not close the other, so both can remain open simultaneously.

Other pathways retain their own content grouping while using the same visual system:

- **UTBK:** one parent album containing Materi, Latihan, and Simulasi sublists.
- **SAS:** grade albums containing Semester 1 and Semester 2 sublists.
- **TKA:** directory albums; the TKA module directory contains skill-group albums, each with independent Materi and Latihan sublists. Supporting materials, standalone practice, and simulations remain separate directories.
- **Soal Berbasis Teks:** one album per reading skill, containing its existing practice rows.

## Preserved behaviour and data

- Existing lesson and quiz resource IDs are unchanged.
- Existing lesson and quiz destinations are unchanged.
- Existing progress storage and quiz draft storage are unchanged.
- Existing lesson completion and quiz attempt status chips remain visible.
- Existing language switching remains available; open disclosures are preserved when the interface language changes.
- Existing page anchors such as `#beginner`, `#grade-9`, and the UTBK section anchors are retained. Hash navigation opens the necessary parent disclosure(s).
- Homepage markup and homepage thumbnail assignments were not modified by this update.
- Lesson content, quiz content, scoring, and catalogue metadata were not edited.

## Implementation

- `js/playlist-ui.js` — shared playlist album, sublist, count, and play-row rendering.
- `js/pathway.js` — Grammar, Materi Sekolah, UTBK, and SAS catalogue grouping.
- `js/tka.js` and `tka.html` — TKA directory and module grouping.
- `js/text-based.js` — reading-skill album rows.
- `css/pathways.css` — dark playlist theme, gradient album covers, responsive layout, focus states, and track rows.
- `js/i18n.js` — bilingual labels for counts and playlist descriptions.
- `js/motion.js` — reveal scanning for the new album and sublist elements.
- `tests/pathway-playlist-browser-smoke.py` — Chromium DOM smoke coverage for nested states, independent disclosures, language-switch preservation, play rows, and mobile overflow.

## Verification

- `python3 tools/validate.py` — PASS (160 resources; 1,360 questions, including embedded practice).
- All 34 `tests/*.mjs` Node regression suites — PASS.
- Python unit tests — PASS (17 tests).
- `tests/pathway-playlist-browser-smoke.py` — PASS across Grammar, Materi Sekolah, UTBK, SAS, TKA, Soal Berbasis Teks, and a 390px mobile viewport.
- `tests/asas-functional-language-browser-smoke.py` — PASS for Grades 10–12, with zero mobile horizontal overflow and no page errors.
- `tests/homepage-browser-smoke.py` — PASS; homepage remains unchanged.
- Live deployment was not performed. Review the pages in a normal local browser and on a real phone before publishing.

## Suggested preview order

1. `grammar.html` — expand Pemula, then open both Materi and Latihan.
2. `school.html` — expand Kelas 9 and compare the two independent sublists.
3. `utbk.html` — open the UTBK album and its Materi, Latihan, or Simulasi sublists.
4. `tka.html` — open Materi TKA, a reading-skill album, then its Materi and Latihan.
5. `sas.html` — open a grade and its semester lists.
6. `text-based.html` — open any reading-skill album.
