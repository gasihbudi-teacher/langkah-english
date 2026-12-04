import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {assertCurrentReadingStrategiesPractice} from './helpers/reading-strategies-practice.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
// V8 extends the catalogue; this historical regression test checks the untouched V7 baseline.
const allCatalog=JSON.parse(read('data/catalog.json'));
const baselineIds=new Set(JSON.parse(read('data/v7-resource-ids.json')));
const cat={...allCatalog,resources:allCatalog.resources.filter(r=>baselineIds.has(r.id))};
const lessons=cat.resources.filter(r=>r.type==='lesson');
assert.equal(lessons.length,30);
assertCurrentReadingStrategiesPractice(read);
// V13-E1 revisions use objective-led examples, vocabulary and breakdowns.
const shorterExampleSets=new Set(['reading-strategies','grade11-exposition','grade11-explanation']);
const revisedVocabulary=new Set([...shorterExampleSets,'grade12-academic-vocab','advanced-grammar-analysis']);
const separateBreakdownExamples=new Set([...shorterExampleSets,'grade12-critical-reading','reduced-relative-clauses']);
let additions=0,groupsCount=0,markedTerms=0;
const fingerprintInputs=[];
for(const r of cat.resources){
 const d=JSON.parse(read(r.file));
 for(const q of r.type==='lesson'?d.practice:d.questions){
   if(r.id==='grade9-reading'||r.id==='grade9-narrative'||r.id==='grade10-recount'||r.id==='grade10-descriptive')continue; // Grade 9 reading and Grade 10 descriptive lessons are intentionally re-authored and have dedicated regression coverage.
   fingerprintInputs.push({resource:r.id,id:q.id,prompt:q.prompt,choices:q.choices,answer:q.answer,translationId:q.translationId??null});
 }
 if(r.type!=='lesson')continue;
 if(r.id==='grade9-reading'||r.id==='grade9-narrative')continue; // Grade 9 lessons use dedicated objective-led regression checks.
 const groups=d.blocks.filter(b=>b.type==='example_group');
 const minimumExamples=shorterExampleSets.has(r.id)?1:10;
 assert.ok(groups.reduce((n,g)=>n+g.items.length,0)>=minimumExamples,`${r.id}: too few guided examples`);
 assert.ok(groups.every(g=>g.collapsed===false),`${r.id}: core examples should stay visible`);
 assert.ok(groups.every(g=>g.items.every(x=>x.english.trim()&&x.indonesian.trim()&&x.note.trim())),`${r.id}: incomplete example translation/note`);
 assert.ok(groups.every(g=>g.items.every(x=>!x.english.includes('[['))),`${r.id}: English example has Indonesian markup`);
 const vocab=d.blocks.filter(b=>b.type==='vocabulary'&&b.position!=='opening');
 assert.equal(vocab.length,1,`${r.id}: expected one final vocabulary block`);
 assert.equal(d.blocks.at(-1),vocab[0],`${r.id}: final vocabulary must be last`);
 if(!revisedVocabulary.has(r.id))assert.equal(vocab[0].items.length,r.id==='grade10-recount'?8:4,`${r.id}: unexpected vocabulary count`);
 assert.ok(vocab[0].items.length>0,`${r.id}: empty final vocabulary`);
 assert.ok(vocab[0].items.every(x=>x.english?.trim()&&x.indonesian?.trim()));
 const breakdown=d.blocks.filter(b=>b.type==='breakdown');
 assert.equal(breakdown.length,1,`${r.id}: missing sentence breakdown`);
 assert.ok(breakdown[0].parts.length>=2&&breakdown[0].parts.every(x=>x.english&&x.meaning));
 assert.ok(breakdown[0].sentence?.trim(),`${r.id}: missing breakdown sentence`);
 if(!separateBreakdownExamples.has(r.id))assert.equal(breakdown[0].sentence,groups[0].items[0].english,`${r.id}: breakdown differs from example`);
 const summary=d.blocks.filter(b=>b.type==='summary');
 assert.equal(summary.length,1,`${r.id}: missing recap`);
 assert.equal(summary[0].items.length,3,`${r.id}: recap needs 3 reminders`);
 assert.ok(r.estimatedMinutes>=15,`${r.id}: learning time not refreshed`);
 const prose=[...d.objectives,...d.blocks.flatMap(b=>[b.text,b.note,b.explanation,...(b.items||[]).flatMap(x=>x.note??(typeof x==='string'?x:'')),...(b.parts||[]).map(x=>x.meaning)].filter(x=>typeof x==='string')),...d.practice.map(q=>q.explanation)];
 const tokens=prose.flatMap(p=>[...p.matchAll(/\[\[([^\[\]]+)\]\]/g)]);
 markedTerms+=tokens.length;
 assert.ok(tokens.length>=5,`${r.id}: insufficient English term highlighting`);
 assert.ok(prose.every(p=>p.match(/\[\[/g)?.length===p.match(/\]\]/g)?.length || (!p.includes('[[')&&!p.includes(']]'))),`${r.id}: malformed inline markup`);
 additions+=groups.reduce((n,g)=>n+g.items.length,0);groupsCount+=groups.length;
}
assert.ok(markedTerms>=300);
assert.equal(fingerprintInputs.length,225,'Includes rs2, added with the Reading Strategies practice revision in 207f159');
// Fingerprint the current main question set; 207f159 revised Reading Strategies rs1 and added rs2.
const fingerprint=crypto.createHash('sha256').update(JSON.stringify(fingerprintInputs)).digest('hex');
assert.equal(fingerprint,'1652229fbea26fcf42a144a767b0aa370546e64a105040d0bb017b65e55b48a6','V5 questions or English answer positions changed');
assert.match(read('js/lesson.js'),/formatIdText\(q.explanation\)/,'Practice feedback must render safe highlighted terms');
assert.match(read('css/style.css'),/\.english-term/);
const core=read('js/core.js');
const excerpt=core.slice(core.indexOf('// V6: explicit'));
const esc=`const t=key=>key;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));\n`;
const {formatIdText,blocks}=await import('data:text/javascript;base64,'+Buffer.from(esc+excerpt).toString('base64'));
assert.equal(formatIdText('Pakai [[verb]] yang tepat.'),'Pakai <span class="english-term" lang="en">verb</span> yang tepat.');
const escaped=formatIdText('Baca [[<img src=x onerror=alert(1)>]] & lanjut');
assert.ok(escaped.includes('&lt;img')&&escaped.includes('&amp;')&&!escaped.includes('<img'));
const rendered=blocks([{type:'example_group',title:'Contoh',collapsed:true,items:[{english:'She reads.',indonesian:'Dia membaca.',note:'[[She]] diikuti verb.'},{english:'He reads.',indonesian:'Dia membaca.',note:'Juga benar.'}]},{type:'summary',title:'Ringkasan',items:['[[verb]] benar','Pelajari ulang']}]);
assert.match(rendered,/<details/);assert.match(rendered,/<summary/);assert.match(rendered,/lang="en"/);assert.match(rendered,/Dia membaca/);assert.match(rendered,/<aside/);
console.log(`PASS V6: ${lessons.length} expanded lessons, ${additions} new explained examples, ${groupsCount} progressive groups, vocab/breakdown/recap, ${markedTerms} inline English labels; all 225 current question records, including revised Reading Strategies practice, fingerprinted; renderer escapes HTML.`);
