import fs from 'node:fs';
import assert from 'node:assert/strict';
import {homeThumbnails, homeThumbnailFallbacks} from '../js/home-thumbnails.mjs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const catalog = JSON.parse(read('data/catalog.json'));
const rails = [
  ['grammar', r => r.type === 'lesson' && r.placements.some(p => p.pathway === 'grammar')],
  ['school', r => r.placements.some(p => p.pathway === 'school')],
  ['utbk', r => r.placements.some(p => p.pathway === 'utbk')],
  ['tka', r => r.placements.some(p => p.pathway === 'tka')],
  ['sas', r => r.placements.some(p => p.pathway === 'sas')],
  ['text-based', r => r.placements.some(p => p.pathway === 'text-based')],
];

const visible = new Map();
for (const [path, filter] of rails) {
  const items = catalog.resources
    .filter(filter)
    .sort((a, b) => (Number.isInteger(a.order) ? a.order : 1000) - (Number.isInteger(b.order) ? b.order : 1000)
      || a.title.localeCompare(b.title, 'id', {numeric: true, sensitivity: 'base'}))
    .slice(0, 10);
  for (const item of items) visible.set(item.id, path);
}

for (const {id, placements} of catalog.resources) {
  const path = placements[0].pathway;
  const art = homeThumbnails[id] || homeThumbnailFallbacks[path];
  assert.ok(art, `Missing thumbnail assignment or fallback for visible resource ${id}`);
  const svgPath = new URL(`assets/home-thumbnails/${art}.svg`, root);
  assert.ok(fs.existsSync(svgPath), `Missing thumbnail asset for ${id}: ${art}.svg`);
  const svg = fs.readFileSync(svgPath, 'utf8');
  assert.match(svg, /<svg\b/, `${art}.svg is not an SVG`);
  assert.match(svg, /viewBox="0 0 640 360"/, `${art}.svg must use the shared 16:9 artboard`);
}

const artwork = new Set(Object.values(homeThumbnails));
assert.equal(artwork.size, catalog.resources.length, 'Expected a distinct themed cover for every resource');
assert.ok(visible.size > 0, 'Homepage must retain visible resource rails');
console.log(`PASS homepage thumbnails: ${visible.size} visible resources map to ${artwork.size} local, topic-specific SVG artworks.`);
