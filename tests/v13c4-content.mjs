import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {assertHistoricalContent} from './helpers/historical-content.mjs';
import {validateQuestion,score,isCorrect,isAnswered} from '../js/question-types.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p));
const load=p=>JSON.parse(read(p));
const cat=load('data/catalog.json');
const baseline=load('tests/fixtures/v13c4-v13c3-content-sha256.json');
const intentional=new Set([...load('tests/fixtures/v13e1-r4-intentional-content.json'),'data/lessons/grade9-reading.json']);assertHistoricalContent(read,baseline,intentional,'V13-C3 lesson/quiz changed');
assert.equal(Object.keys(baseline).length,109);
const catalogFiles=new Set(cat.resources.map(resource=>resource.file));
for(const file of Object.keys(baseline))assert.ok(catalogFiles.has(file),`Historical resource missing from the catalogue: ${file}`);
// Design R1 hashes remain historical provenance, not whole-file gates.
// The homepage shell/dashboard (9abe1e5), illustrated wheel and home behavior (aa0a8ab),
// wheel destination update (9274c69), and reduced-motion integration (1a9e099)
// intentionally evolved the homepage. Global/lesson CSS also changed in 617f7ba,
// f09677b, 6334a13, 5178cdf and 4b631dd. Semantic behavior is covered by
// tests/v13-homepage-redesign.mjs and the lesson presentation regressions.
const designR1Baseline=load('tests/fixtures/design-r1-homepage-sha256.json');
assert.deepEqual(Object.keys(designR1Baseline).sort(),['css/style.css','index.html','js/home.js'],'Keep the original Design R1 hashes as historical provenance');
const lessonStyles=read('css/style.css').toString();
// The V13-E1 CSS provenance was superseded by later renderer/layout work; assert behavior, not a comment.
assert.match(lessonStyles,/\.english-term\{/,'English terminology styling must remain available');
assert.match(lessonStyles,/\.lesson-translation \.translation-content\{white-space:pre-line\}/,'Authored Indonesian paragraph breaks must remain visible');
assert.match(lessonStyles,/@media\(forced-colors:active\)/,'Lesson content must retain forced-colors support');
assert.ok(cat.resources.length>=117);
assert.ok(cat.resources.filter(x=>x.type==='lesson').length>=66);
assert.ok(cat.resources.filter(x=>x.type==='quiz').length>=51);
assert.equal(new Set(cat.resources.map(r=>r.id)).size,cat.resources.length);
const ids=['tka-evaluating-facts-opinions-evidence','tka-narrative-appreciation'];
const expectedSteps=[12,10],expectedCompetencies=['Pemahaman Evaluatif','Apresiasi Naratif'];
let steps=0,cards=0,embedded=0,quizItems=0;
for(let i=0;i<ids.length;i++){
 const id=ids[i],meta=cat.resources.find(x=>x.id===id),qm=cat.resources.find(x=>x.id===id+'-practice');
 assert(meta&&qm&&meta.placements[0].pathway==='tka'&&qm.placements[0].pathway==='tka');
 assert.equal(meta.type,'lesson');assert.equal(qm.type,'quiz');
 assert.deepEqual(meta.relatedLessons[0],qm.id);assert.deepEqual(qm.relatedLessons,[id]);
 const lesson=load(meta.file),quiz=load(qm.file);
 assert.deepEqual(lesson.assessments,[qm.id]);
 assert.equal(lesson.blocks[0].type,'definition');assert.equal(lesson.blocks[1].type,'scaffold');
 assert.equal(lesson.blocks[2].type,'synthesis');assert.equal(lesson.blocks.at(-1).type,'vocabulary');
 const sc=lesson.blocks[1];assert.equal(sc.steps.length,expectedSteps[i]);steps+=sc.steps.length;
 assert.equal(sc.modelPosition,'after');
 const modelWords=sc.modelEnglish.trim().split(/\s+/).length;assert(modelWords>=200&&modelWords<=300,`${id} guided model length ${modelWords}`);
 assert(sc.modelIndonesian.length>500);
 assert.equal(new Set(sc.steps.map(x=>x.phase)).size,4);
 assert(sc.steps.every(x=>x.title.length>8&&x.explanation.length>50&&x.english.length>8&&x.indonesian.length>8&&x.why.length>30));assert(sc.steps.every(x=>(!!x.check)===(!!x.checkAnswer)));
 const examples=lesson.blocks.filter(x=>x.type==='example_group').flatMap(x=>x.items);cards+=examples.length;
 assert.equal(examples.length,10);assert.equal(new Set(examples.map(x=>x.english)).size,10);
 assert(examples.every(x=>x.note.length>50&&x.indonesian.length>8));
 assert.equal(lesson.blocks.filter(x=>x.type==='self_check').length,1);
 assert.equal(lesson.blocks.filter(x=>x.type==='checkpoint').length,1);
 assert.equal(lesson.practice.length,3);embedded+=lesson.practice.length;
 assert.equal(quiz.durationSeconds,0);assert.equal(quiz.questions.length,12);quizItems+=quiz.questions.length;
 assert.equal(quiz.passages.length,2);
 const lengths=quiz.passages.map(x=>x.text.trim().split(/\s+/).length);
 assert(lengths[0]>=200&&lengths[0]<=300,`${id} A2 passage length ${lengths[0]}`);
 assert(lengths[1]>=250&&lengths[1]<=350,`${id} B1 passage length ${lengths[1]}`);
 for(const type of ['single','multiple','category'])assert.equal(quiz.questions.filter(x=>x.questionType===type).length,4);
 assert.deepEqual([0,1,2,3].map(n=>quiz.questions.filter(x=>x.questionType==='single'&&x.answer===n).length),[1,1,1,1]);
 for(const q of quiz.questions){
  assert.doesNotThrow(()=>validateQuestion(q),q.id);
  const passage=quiz.passages.find(x=>x.id===q.passageId);
  assert(passage&&passage.text.includes(q.evidence),`Evidence quote missing: ${q.id}`);
  assert(q.translationId?.prompt?.length>8);
  assert(q.explanation.length>110&&q.genre&&q.proficiencyTarget&&q.competency===expectedCompetencies[i]&&q.skill);
  const answer=q.questionType==='single'?q.answer:q.questionType==='multiple'?q.answers:q.statements.map(x=>x.answerCategory);
  assert(isAnswered(q,answer),`Answer must be complete: ${q.id}`);
  assert(isCorrect(q,answer),`Authored answer must score: ${q.id}`);
  if(q.questionType==='category'){
   assert.equal(q.translationId.statements.length,q.statements.length);
   assert.equal(q.translationId.categories.length,q.categories.length);
   assert(q.statements.every(x=>x.explanation.length>25));
   assert(!isAnswered(q,[null,...answer.slice(1)]),'Unanswered category row incorrectly complete');
  }else{
   assert.equal(q.choiceExplanations.length,q.choices.length);
   assert.equal(q.translationId.choices.length,q.choices.length);
   assert(q.choiceExplanations.every(x=>x.length>30));
  }
 }
 const key=quiz.questions.map(q=>q.questionType==='single'?q.answer:q.questionType==='multiple'?q.answers:q.statements.map(x=>x.answerCategory));
 assert.deepEqual(score(quiz.questions,key),{correct:12,incorrect:0,unanswered:0,total:12,percentage:100});
}
assert.equal(steps,22);assert.equal(cards,20);assert.equal(embedded,6);assert.equal(quizItems,24);
const tka=read('js/tka.js').toString(),page=read('tka.html').toString(),i18n=read('js/i18n.js').toString();
assert.match(page,/data-i18n="tkaModulesKicker"/);
assert.match(page,/data-i18n="tkaPracticeKicker"/);
assert.match(page,/Sepuluh modul TKA dan tiga simulasi latihan tersedia/);
assert.match(i18n,/Ten TKA modules and three practice simulations are available/);
assert.match(i18n,/Sepuluh modul TKA dan tiga simulasi latihan tersedia/);
for(const id of [...ids,'tka-classify-outline-summarize-synthesize','tka-context-vocabulary-reference-connectors','tka-implied-ideas-audience-purpose-message','tka-inference-cause-character-prediction'])assert(tka.includes(id),`TKA page does not publish ${id}`);
for(const f of ['css/style.css','js/home.js','tests/v13-homepage-redesign.mjs'])assert(fs.existsSync(path.join(root,f)),`Homepage redesign component missing: ${f}`);
console.log('PASS V13-C4: TKA-07/TKA-08 add 22 steps, 20 explained cards, 6 embedded practices and 24 mixed-format questions; A2/B1 full passages, exact evidence, balanced answer keys, bilingual QA, scoring, all non-remediated V13-C3 lesson/quiz files verified; homepage semantics are covered separately');
