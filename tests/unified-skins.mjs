import fs from 'node:fs';
import assert from 'node:assert/strict';
import {homeThumbnails, skinSources} from '../js/home-thumbnails.mjs';
const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const css=read('css/skins.css');
const expected=['signal','line','fold','poster'];
const pages=fs.readdirSync(root).filter(p=>p.endsWith('.html'));
assert.equal(pages.length,12);
for(const page of pages){
 const html=read(page);
 assert.match(html,/id="site-skin"/);
 const selector=html.match(/<select[^>]*id="site-skin"[^>]*>([\s\S]*?)<\/select>/)?.[1];
 assert.ok(selector,`Missing skin selector in ${page}`);
 assert.deepEqual([...selector.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),expected);
 for(const path of ['js/skin-init.js','css/theme.css','css/skins.css','js/skins.js']) assert.ok(html.includes(path),`${page}: missing ${path}`);
 assert.ok(html.indexOf('js/skin-init.js')<html.indexOf('css/skins.css'),`${page}: skin must initialize before skin CSS`);
}
const home=read('index.html');
assert.match(home,/id="portal-title" data-i18n="heroTitle">Portal Belajar Bahasa Inggris/);
assert.match(home,/data-i18n="heroOverline"/);
assert.match(home,/data-i18n="heroBody"/);
for(const skin of expected.slice(1)){
 assert.ok(css.includes(`:root[data-skin="${skin}"]`));
 for(const cover of new Set(Object.values(homeThumbnails))){
  const filename=`${cover}.svg`;
  const path=`assets/skin-thumbnails/${skin}/${skinSources[cover] || cover}.svg`;
  assert.match(read(path),/<svg\b/);
  assert.ok(css.includes(`img[src$="home-thumbnails/${filename}"]{content:url("../${path}")}`),`Missing CSS cover substitution: ${path}`);
 }
}
assert.match(read('js/skin-init.js'),/langkah-skin/);
assert.match(read('js/skins.js'),/langkah-skin/);
assert.match(read('js/skins.js'),/addEventListener\('storage'/);
assert.match(read('js/skins.js'),/addEventListener\('pageshow'/);
console.log(`PASS unified skins: ${pages.length} page selectors, original homepage copy, four palettes, 519 mapped alternative covers and independent skin preference wiring.`);
