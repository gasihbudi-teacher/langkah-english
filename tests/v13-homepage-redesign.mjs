import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html');
const home=read('js/home.js');
const css=read('css/home.css');
const core=read('js/core.js');
assert.match(html,/class="portal portal-line"/);
assert.match(html,/id="portal-title" data-i18n="heroTitle"/);
assert.match(html,/class="portal-direct"/);
assert.match(html,/id="home-rails"/);
assert.doesNotMatch(html,/id="home-featured-link"/);
assert.doesNotMatch(html,/my-progress|Progresku/);
assert.match(html,/<nav class="portal-direct"[^>]*aria-label=/);
const destinations=['grammar.html','school.html','utbk.html','tka.html','sas.html','text-based.html'];
const pathMenu=html.match(/<nav class="portal-direct"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(pathMenu,'Missing direct pathway navigation');
assert.deepEqual([...pathMenu.matchAll(/<a href="([^"]+)"/g)].map(match=>match[1]),destinations);
assert.match(html,/href="tka\.html" data-direct="tka"/,'TKA must remain a first-class homepage destination.');
for(const removed of ['class="learning-wheel"','class="path-list"','id="choices-title"','class="pathway-shortcut"','data-i18n="progressHistory"','id="pathways"','id="journey-title"','id="grades-title"','id="roadmap-title"'])assert.ok(!html.includes(removed),`Obsolete homepage section remains: ${removed}`);
for(const id of ['home-rails'])assert.match(html,new RegExp(`id="${id}"`),`Homepage feature missing: ${id}`);
assert.match(home,/scrollBy\(/,'Carousel controls must scroll their own learning rail.');
assert.match(home,/ArrowLeft.*ArrowRight/s,'Learning rails must support keyboard arrow navigation.');
assert.match(home,/resourceStatus\(resource,record,drafts\)/,'Cards must reflect locally saved lesson and quiz status.');
assert.match(css,/scroll-snap-type:\s*x mandatory/,'Rails should snap to each learning card.');
assert.match(css,/prefers-reduced-motion:\s*reduce/,'Carousel motion must respect reduced-motion preferences.');
assert.match(core,/langkah\.progress\.v1/,'The existing local progress storage key must remain unchanged.');
const source=read('js/i18n.js')+'\nexport {dictionary};';
const {dictionary}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
assert.deepEqual(Object.keys(dictionary.en).sort(),Object.keys(dictionary.id).sort(),'English and Indonesian interface keys must stay in sync.');
for(const key of [
  'heroOverline','heroTitle','heroBody','choiceOne','choiceTwo','choiceThree','choiceFour','navSas','navTextBased',
  'homePathsLabel','homeBrowseAll',
  'homeRailGrammarTitle','homeRailSchoolTitle','homeRailUtbkTitle','homeRailTkaTitle','homeRailSasTitle','homeRailReadingTitle',
  'homeCarouselPrevious','homeCarouselNext'
])assert.ok(dictionary.en[key]&&dictionary.id[key],`Missing homepage translation: ${key}`);
console.log('PASS homepage redesign: interchange portal and six catalogue rails, six pathway links, accessible carousel controls, bilingual labels, local card status preserved.');
