# Homepage thumbnail artwork

The homepage catalogue uses 25 original, locally stored SVG illustrations in `assets/home-thumbnails/`.

## Design and behaviour

- The images use a shared 16:9 artboard, muted editorial colour palettes, and a consistent illustration style.
- The art is decorative; lesson titles appear on a separate dark panel below the image.
- Card descriptions remain available as the link's accessible name but are not repeated as visible body copy.
- Images are local SVG files, lazy-loaded and decoded asynchronously. The homepage does not depend on a third-party image host.
- Assignments are stable. Related lesson/practice pairs share artwork, and the same item keeps the same image between visits.
- Unknown future items use a pathway-specific fallback image.

## Assignment map

The resource-to-artwork assignments live in `js/home-thumbnails.mjs`. To add a new catalogue item to the homepage, add an explicit assignment when it has a distinct topic; otherwise it will use its pathway fallback.

## Regenerating the artwork

Run:

```bash
python3 tools/generate_home_thumbnails.py
```

The script writes the SVG artwork into `assets/home-thumbnails/`. No package installation or external network access is required.

## Verification

Run:

```bash
node tests/homepage-thumbnails.mjs
python3 tests/homepage-browser-smoke.py
```

The browser smoke test also checks the carousel controls, bilingual interface, local progress, backup controls, and mobile navigation.
