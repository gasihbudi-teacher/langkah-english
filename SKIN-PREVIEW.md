# Unified SIGNAL / LINE-map preview

This preview consolidates the previous themed editions into one site. SIGNAL's component styling, typography, icons, cover geometry and motion are fixed. The homepage uses the LINE interchange-map layout with the original bilingual homepage heading, overline and introduction.

The persistent colour selector offers SIGNAL (default), LINE, FOLD and POSTER. It updates CSS tokens on the document root without page reload, including the map, catalogue, reader surfaces, and generated SIGNAL-geometry resource covers. Preferences are stored independently of learning progress under `langkah-skin`; a pre-paint script restores the preference, and storage/pageshow listeners handle other tabs and restored pages. The small-screen header wraps the controls onto a second row. Tanya AI has a selector next to its existing back link.

No changes to the educational JSON, assessment engine, resource IDs or Cloudflare configuration. No dependencies added. The original metadata and existing brand name are retained; no new slogans are introduced. Existing fixed pedagogical feedback colours and authored content illustrations are not recoloured. SIGNAL retains its prior light study surfaces for long-form reading.

## Verification
- `python tools/validate.py`: PASS (173 resources, 1,480 questions).
- `node --check js/skins.js` and `node --check js/skin-init.js`: PASS.
- Isolated Chromium: all four palette tokens, immediate selection and storage writes, all six pathway links and real resource previews, bilingual original title and accessible selector label, catalogue disclosure and preview dialog, preference restoration via initialization, no homepage script errors, no horizontal overflow at 320 and 390 px.
- All 12 actual HTML page shells: selector present, POSTER switch applies, no horizontal overflow at 320 px with page modules disabled. This is not an end-to-end test of lesson or quiz execution.
- Direct navigation blocked by environment (ERR_BLOCKED_BY_ADMINISTRATOR). Local storage was simulated in the isolated harness. Cross-page reload, cross-tab synchronization, complete quiz attempts, live AI, physical device and Cloudflare deployment remain to be checked. The colour switch preserves DOM state by design; no claim of live timed-quiz verification.
