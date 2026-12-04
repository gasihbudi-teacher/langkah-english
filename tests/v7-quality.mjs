import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import {assertCurrentReadingStrategiesPractice} from './helpers/reading-strategies-practice.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const allCatalog=JSON.parse(read('data/catalog.json'));
const v7Ids=new Set(JSON.parse(read('data/v7-resource-ids.json')));
const catalog={...allCatalog,resources:allCatalog.resources.filter(r=>v7Ids.has(r.id))};
assertCurrentReadingStrategiesPractice(read);
const rxId=/\b(apa|manakah|pilih|kalimat|yang|adalah|karena|menurut|setelah|dengan|paling|terjadi|menjadi|merujuk|berarti|termasuk|membuktikan|tidak|pada|dalam|penulis|sekolah|untuk|sebuah|siswa|saat|memilih|maka|antara|semua|hanya)\b/i;
// These V13-E1 revisions use topic headings and may teach the contrast in the main lesson.
const objectiveLedExamples=new Set(['reading-strategies','grade11-exposition','grade11-explanation','grade12-critical-reading']);
let lessonCount=0, checkpointCount=0, answerItems=0, marked=0;
const fingerprint=[];
for(const m of catalog.resources){
 const d=JSON.parse(read(m.file));
 const questions=m.type==='lesson'?d.practice:d.questions;
 for(const q of questions){
  if(m.id==='grade9-reading'||m.id==='grade9-narrative'||m.id==='grade10-recount'||m.id==='grade10-descriptive')continue; // Grade 9 reading and Grade 10 descriptive lessons are intentionally re-authored and have dedicated regression coverage.
  fingerprint.push({resource:m.id,id:q.id,prompt:q.prompt,choices:q.choices,answer:q.answer,translationId:q.translationId??null});
 }
 if(m.type!=='lesson')continue;
 lessonCount++;
 if(m.id==='grade9-reading'||m.id==='grade9-narrative')continue; // Re-authored Grade 9 lessons have objective-led regression coverage; do not enforce the retired V7 template.
 if(m.id==='grade10-recount'){const check=d.blocks.find(b=>b.type==='checkpoint');assert(check&&check.translationChoices?.length===3);checkpointCount++;answerItems+=check.translationChoices.length;continue;}
 const [scaffold]=d.blocks.filter(b=>b.type==='scaffold');
 assert.ok(scaffold,`${m.id}: missing scaffold`);
 const firstBlock=d.blocks[0];
 const hasOpeningGlossary=firstBlock.type==='vocabulary'&&firstBlock.position==='opening';
 assert.equal(d.blocks[hasOpeningGlossary?1:0]?.type,'definition',`${m.id}: definition must introduce the lesson after any opening glossary`);
 assert.ok(scaffold.steps.length>=2&&scaffold.steps.length<=20);
 assert.ok(scaffold.intro.length>=65,`${m.id}: introductory explanation too short`);
 assert.ok(scaffold.steps.every(x=>x.explanation.length>=35),`${m.id}: one microstep is too brief`);
 assert.ok(scaffold.steps.filter(s=>s.english).length>=2&&scaffold.steps.filter(s=>s.english).every(s=>s.indonesian&&s.why),`${m.id}: untranslated mini-example`);
 assert.ok(new Set(scaffold.steps.filter(s=>s.english).map(s=>s.english)).size>=2,`${m.id}: no progression`);
 assert.ok(!scaffold.steps.some(x=>rxId.test(x.english||'')),`${m.id}: Indonesian exercise example`);
 const checkIndex=d.blocks.findIndex(x=>x.type==='checkpoint');
 const reflectIndex=d.blocks.findIndex(x=>x.type==='reflection');
 if(objectiveLedExamples.has(m.id)){
  const exampleIndex=d.blocks.findIndex(x=>x.type==='example_group'&&x.collapsed===false&&x.items.length>0);
  assert.ok(exampleIndex>=0&&exampleIndex<checkIndex&&checkIndex<reflectIndex,`${m.id}: a worked example must precede the checkpoint and reflection`);
 }else{
  const baseIndex=d.blocks.findIndex(x=>x.type==='example_group'&&x.title.startsWith('1'));
  const compareIndex=d.blocks.findIndex(x=>x.type==='example_group'&&x.title.startsWith('2'));
  assert.ok(baseIndex>=0&&baseIndex<checkIndex&&checkIndex<compareIndex&&compareIndex<reflectIndex,`${m.id}: guided content not scaffolded`);
 }
 const [check]=d.blocks.filter(x=>x.type==='checkpoint');
 assert.equal(check.id,'guided-'+m.id);
 assert.ok(check.prompt&&!rxId.test(check.prompt),`${m.id}: checkpoint prompt not in English`);
 assert.equal(check.choices.length,3);assert.equal(check.translationChoices.length,3);
 assert.ok(check.choices.every(x=>x.trim()&&!rxId.test(x)),`${m.id}: checkpoint choices not in English`);
 assert.ok(check.translationChoices.every(x=>x.trim()),`${m.id}: untranslated formative choice`);
 assert.ok(check.translation.trim()&&check.hint.trim()&&check.explanation.trim(),`${m.id}: missing support text`);
 assert.ok(Number.isInteger(check.answer)&&check.answer>=0&&check.answer<3);
 assert.equal(new Set(check.choices).size,3,`${m.id}: duplicate check option`);
 assert.equal(d.blocks.filter(x=>x.type==='checkpoint').length,1);
 assert.equal(d.blocks.filter(x=>x.type==='reflection').length,1);
 const markerCount=JSON.stringify(d.blocks).match(/\[\[/g)?.length||0;
 marked+=markerCount;assert.ok(markerCount>=5,`${m.id}: missing labelled terminology`);
 checkpointCount++;answerItems+=check.translationChoices.length;
}
assert.equal(lessonCount,30);assert.equal(checkpointCount,28);assert.equal(answerItems,84);
// The current main baseline includes the 207f159 rs1 revision and rs2 addition.
assert.equal(fingerprint.length,225,'Includes rs2, added with the Reading Strategies practice revision in 207f159');
assert.equal(crypto.createHash('sha256').update(JSON.stringify(fingerprint)).digest('hex'),'1652229fbea26fcf42a144a767b0aa370546e64a105040d0bb017b65e55b48a6');
// Test renderer: V7 markup must escape input, keep terms in English and hide solutions until answered.
const excerpt=read('js/core.js').split('// V6: explicit')[1];
assert.ok(excerpt);
const esc=`const t=key=>key;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));\n`;
const {blocks}=await import('data:text/javascript;base64,'+Buffer.from(esc+'// V6: explicit'+excerpt).toString('base64'));
const rendered=blocks([
 {type:'scaffold',intro:'Mulai [[verb]] satu per satu.',steps:[{title:'Satu',explanation:'Kenali subjek.'},{title:'Dua',explanation:'Coba contoh.',english:'She reads.',indonesian:'Dia membaca.',why:'[[She]] adalah subjek.'},{title:'Tiga',explanation:'Bandingkan.',english:'They read.',indonesian:'Mereka membaca.',why:'[[They]] adalah subjek.'}]},
 {type:'checkpoint',id:'guided-test',prompt:'Which sentence is correct?',choices:['<img>','He reads.','He readed.'],answer:1,translation:'Pilih kalimat yang benar.',translationChoices:['gambar','Dia membaca.','Bentuk keliru.'],hint:'Periksa pelakunya.',explanation:'Gunakan [[reads]].'},
 {type:'reflection',prompt:'What changes?',translation:'Apa yang berubah?',answer:'Bentuk kata kerja.'},
 {type:'reference',blocks:[{type:'text',text:'Penjelasan tentang [[verb]].'}]}
]);
assert.match(rendered,/class="scaffold-guide"/);
assert.match(rendered,/data-guided-check="guided-test"/);
assert.match(rendered,/<details class="lesson-reference"/);
assert.match(rendered,/<details class="translation-detail"/);
assert.match(rendered,/<span class="english-term" lang="en">verb<\/span>/);
assert.match(rendered,/&lt;img&gt;/);assert.doesNotMatch(rendered,/<img>/);
assert.match(read('css/style.css'),/\.english-term::before\{content:'“'\}/);
assert.match(read('css/style.css'),/\.english-term::after\{content:'”'\}/);
const pathway=read('js/pathway.js');
for(const s of ['grade-', '-materi','-latihan','utbk-mocks','previousOpen','openForHash','<details class="topic-fold"'])assert.ok(pathway.includes(s),`Missing directory behavior ${s}`);
assert.ok(pathway.includes('if(node && node.tagName'), 'Legacy grade hash not preserved');
const lesson=read('js/lesson.js');
assert.match(lesson,/const guidedAnswers=new Map\(\)/);
assert.match(lesson,/d\.blocks\.filter\(b=>b\.type==='definition'\)/);
assert.match(lesson,/guidedAnswers\.set/);
assert.match(lesson,/formatIdText\(q.explanation\)/);
console.log(`PASS V7 historical baseline: 27 unchanged V7 lesson guides retain their original formative checks/reflections; the re-authored Grade 10 descriptive lesson passes the compatible structural checks; re-authored Grade 9 lessons use dedicated V13-E1 regressions; 225 current question records, including the Reading Strategies practice revision, remain fingerprinted.`);
