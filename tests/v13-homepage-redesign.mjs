import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html');
const home=read('js/home.js');
const css=read('css/home.css');
const core=read('js/core.js');
assert.match(html,/class="dashboard-welcome home-hero"/);
assert.match(html,/id="learning-choices" class="home-pathway-nav"/);
assert.match(html,/id="home-rails"/);
assert.match(html,/id="home-featured-link"/);
assert.match(html,/id="home-primary-link"/);
assert.match(html,/id="continue-section"[^>]*hidden/);
assert.match(html,/id="my-progress"/);
assert.match(html,/<nav id="learning-choices"[^>]*data-i18n-aria="pathNav"/);
const destinations=['grammar.html','school.html','utbk.html','tka.html','sas.html','text-based.html'];
const pathMenu=html.match(/<nav id="learning-choices"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(pathMenu,'Missing direct pathway navigation');
assert.deepEqual([...pathMenu.matchAll(/<a href="([^"]+)"/g)].map(match=>match[1]),destinations);
assert.match(html,/href="tka\.html" aria-label="Persiapan TKA"/,'TKA must remain a first-class homepage destination.');
for(const removed of ['class="learning-wheel"','class="path-list"','id="choices-title"','class="pathway-shortcut"','data-i18n="progressHistory"','id="pathways"','id="journey-title"','id="grades-title"','id="roadmap-title"'])assert.ok(!html.includes(removed),`Obsolete homepage section remains: ${removed}`);
for(const id of ['home-primary-link','home-featured-title','home-featured-description','home-featured-link','home-rails','stats','activity','backup-export','backup-import','backup-status'])assert.match(html,new RegExp(`id="${id}"`),`Homepage feature missing: ${id}`);
assert.match(home,/continueSection\.hidden=!hasProgress/,'Returning-user continuation should not appear for a brand-new learner.');
assert.match(home,/setupBackup\(renderHome\)/,'Backup restore must refresh the progress panel.');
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
  'heroOverline','heroTitle','heroBody','heroPrimary','choiceOne','choiceTwo','choiceThree','choiceFour','navSas','navTextBased',
  'homePathsLabel','homeBrowseKicker','homeBrowseTitle','homeBrowseDesc','homeBrowseAll','homeFeaturedKicker','homeFeaturedCta',
  'homeRailStartTitle','homeRailGrammarTitle','homeRailSchoolTitle','homeRailUtbkTitle','homeRailTkaTitle','homeRailSasTitle','homeRailReadingTitle',
  'homeCardLesson','homeCardPractice','homeCardTest','homeCarouselPrevious','homeCarouselNext','progressNav','backupTitle','backupHelp'
])assert.ok(dictionary.en[key]&&dictionary.id[key],`Missing homepage translation: ${key}`);
console.log('PASS homepage redesign: Netflix-style featured hero and seven catalog rails, six pathway links, accessible carousel controls, bilingual labels, local progress and backup preserved.');
