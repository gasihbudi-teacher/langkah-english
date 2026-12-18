import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const pilots={
  'simple-present':7,
  'grade12-academic-vocab':5,
  'grade10-visual-information':5,
  'grade12-curriculum-vitae':7,
  'negative-inversion-grade-12':9
};
for(const [id,expectedSteps] of Object.entries(pilots)){
  const lesson=read(`data/lessons/${id}.json`);
  assert.equal(lesson.id,id,`${id}: stable lesson ID changed`);
  const guides=lesson.blocks.filter(b=>b.type==='scaffold');
  assert.equal(guides.length,1,`${id}: expected exactly one scaffold`);
  const guide=guides[0];
  assert.equal(guide.steps.length,expectedSteps,`${id}: unexpected pilot step sequence`);
  assert.ok(guide.intro?.trim(),`${id}: missing material-specific introduction`);
  const titles=guide.steps.map(s=>s.title.trim().toLowerCase());
  assert.equal(new Set(titles).size,titles.length,`${id}: duplicate step titles`);
  for(const [i,step] of guide.steps.entries()){
    assert.ok(step.title?.trim()&&step.explanation?.trim(),`${id}[${i}]: missing title or explanation`);
    assert.ok(!/[?？]/.test(step.explanation),`${id}[${i}]: scaffolding explanation asks the learner to answer a question`);
    assert.ok(!('check' in step)&&!('checkAnswer' in step),`${id}[${i}]: step-level check should be after teaching`);
    if(step.english || step.indonesian){
      assert.ok(step.english?.trim()&&step.indonesian?.trim(),`${id}[${i}]: English example and Indonesian meaning must be paired`);
    }
  }
  const scaffoldIndex=lesson.blocks.indexOf(guide);
  const checkpointIndex=lesson.blocks.findIndex(b=>b.type==='checkpoint');
  if(checkpointIndex>=0)assert.ok(checkpointIndex>scaffoldIndex,`${id}: checkpoint appears before scaffold`);
}
const visual=read('data/lessons/grade10-visual-information.json');
assert.deepEqual(visual.objectives,[
  'Menemukan kegiatan, hari, waktu, dan lokasi dengan menggabungkan judul, label, angka, dan keterangan pada poster.',
  'Membandingkan persentase pendaftaran dengan memperhatikan total dan label data.',
  'Membuat simpulan yang didukung poster tanpa menyamakan pendaftaran dengan kehadiran.'
]);
const visualGuide=visual.blocks.find(b=>b.type==='scaffold');
assert.equal(visualGuide.modelImage,'assets/reading-week-poster.svg');
assert.ok(fs.existsSync(path.join(root,visualGuide.modelImage)),'Visual Information poster asset missing');
assert.equal(visual.practice.length,3,'Visual Information should have independent practice for schedule, comparison and data limits');
for(const q of visual.practice){
  assert.ok(q.translationId?.prompt&&q.translationId?.choices?.length===q.choices.length,`${q.id}: Indonesian practice support missing`);
}
const cv=read('data/lessons/grade12-curriculum-vitae.json');
assert.ok(cv.blocks.find(b=>b.type==='self_check').criteria.includes('pribadi'));
const simple=read('data/lessons/simple-present.json');
assert.ok(simple.blocks.find(b=>b.type==='checkpoint'));
assert.equal(simple.blocks[0].type,'vocabulary','Simple Present glossary must appear before the definition');
assert.equal(simple.blocks[0].position,'opening','Grammar glossary must render at the start of the lesson');
assert.ok(simple.blocks[0].items.some(item=>item.english==='V1 (Verb 1)'),'Glossary must establish V1 before using it repeatedly');
const simpleGuide=simple.blocks.find(b=>b.type==='scaffold');
assert.equal(simpleGuide.steps.filter(step=>step.pattern).length,5,'Each Simple Present sentence pattern should be shown before its explanation');
const multiLinePatterns=simpleGuide.steps.filter(step=>step.pattern?.includes('\n'));
assert.equal(multiLinePatterns.length,4,'Pattern alternatives should be separated onto their own lines');
for(const step of simpleGuide.steps.filter(step=>step.pattern)){
  assert.ok(!/kata kerja dasar|bentuk dasar/i.test(step.explanation),'Use the glossary term V1 consistently');
}
assert.ok(simpleGuide.steps.find(step=>step.title==='Negatif dengan do/does').pattern.includes('S (I, You, We, They) + do not + V1'));
assert.ok(simpleGuide.steps.find(step=>step.title==='Negatif dengan do/does').pattern.includes('S (He, She, It) + does not + V1'));
const negative=read('data/lessons/negative-inversion-grade-12.json');
assert.equal(negative.blocks[0].type,'vocabulary','Negative Inversion glossary must appear before the definition');
assert.equal(negative.blocks[0].position,'opening','Negative Inversion glossary must render at the start of the lesson');
const negativeTerms=negative.blocks[0].items.map(item=>item.english);
for(const term of ['Negative inversion','Negative/restrictive expression','S (Subject)','Auxiliary (have, can, must, do, is, are)','V1 / V2 / V3','Main clause / subordinate clause','V-ing']){
  assert.ok(negativeTerms.includes(term),`Negative Inversion glossary missing ${term}`);
}
const negativeGuide=negative.blocks.find(b=>b.type==='scaffold');
assert.equal(negative.blocks[0].items.length,7,'Negative Inversion glossary should contain only the notation used in the lesson');
assert.equal(negativeGuide.steps.length,9,'Negative Inversion should follow its diagnosed nine-move recognition route');
assert.equal(negativeGuide.steps.filter(step=>step.pattern).length,8,'Structural moves should show their pattern before explanation');
assert.match(negativeGuide.steps[0].english,/She has never seen snow\.\nNever has she seen snow\./,'Negative Inversion should begin with a meaning-preserving recognition contrast');
assert.match(negativeGuide.steps[1].title,/auxiliary \(have, can, must, do, is, are\)/,'Technical term auxiliary should have examples alongside it');
assert.equal(negativeGuide.steps[2].title,'Under no circumstances','The special negative-expression case should have its own section');
assert.match(negativeGuide.steps[2].english,/Students must not open this door\.\nUnder no circumstances must students open this door\./,'Under no circumstances should contrast the original negative with the inverted form');
assert.match(negativeGuide.steps[2].explanation,/not.*tidak digunakan lagi/i,'Explain why not is not repeated after Under no circumstances');
assert.match(negativeGuide.steps[3].pattern,/do \+ S \+ V1[\s\S]*does \+ S \+ V1/,'Present do/does patterns should be on separate lines');
assert.doesNotMatch(negativeGuide.steps[3].pattern,/did/,'Present and past do-support should not share one pattern block');
assert.match(negativeGuide.steps[4].pattern,/did \+ S \+ V1/,'Past do-support should have its own pattern');
assert.doesNotMatch(negativeGuide.steps[4].pattern,/do \+|does \+/,'Past section should not repeat present patterns');
const onlyAfterNotUntil=negativeGuide.steps[5];
assert.equal(onlyAfterNotUntil.pattern.split('\n').length,2,'Only after and Not until should remain one section with two separate pattern lines');
assert.match(onlyAfterNotUntil.pattern,/Only after \+ S \+ verb/,'Only after pattern should use consistent verb terminology');
assert.match(onlyAfterNotUntil.pattern,/Not until \+ S \+ verb/,'Not until pattern should appear on its own line');
assert.match(onlyAfterNotUntil.pattern,/auxiliary \+ S \+ main verb/,'Clause pattern should use auxiliary, S and main verb terms');
assert.ok(negativeGuide.steps[6].pattern.includes('Hardly / Scarcely') && negativeGuide.steps[6].pattern.includes('No sooner'), 'Hardly/Scarcely and No sooner fixed pairs should be explicit');
assert.match(negativeGuide.steps[7].explanation,/Setelah \[\[but\]\]/,'Not only should keep the second clause in ordinary order');
assert.deepEqual(negativeGuide.steps[7].mistake,{
  incorrect:'Not only did Mira sing, but did she also dance.',
  correct:'Not only did Mira sing, but she also danced.',
  explanation:'Setelah [[but]], klausa kedua memakai urutan biasa ([[she also danced]]), bukan inversi ([[did she also dance]]).'
},'Not only should show a targeted incorrect/correct contrast');
assert.match(negativeGuide.steps[8].pattern,/Only by \+ V-ing/,'Only by should be covered because it appears in the source assessment');
// Rangkuman uses plain Indonesian. The pilot's technical vocabulary belongs to the full guide.
assert.doesNotMatch(JSON.stringify(negative).toLowerCase(),/pemicu|trigger/);
assert.doesNotMatch(JSON.stringify(negative.blocks).toLowerCase(),/kata kerja/,'Negative Inversion should use the agreed terminology consistently');
assert.equal(negative.practice.length,6,'Negative Inversion independent practice must remain unchanged');
assert.equal(negative.assessments[0],'negative-inversion-grade-12-test','Negative Inversion assessment reference must remain unchanged');
const negativeQuiz=JSON.parse(fs.readFileSync(path.join(root,'data/quizzes/negative-inversion-grade-12-test.json'),'utf8'));
assert.equal(negativeQuiz.questions.length,15,'Negative Inversion scored assessment must remain unchanged');
const core=fs.readFileSync(path.join(root,'js/core.js'),'utf8');
assert.match(core,/step\.mistake\.incorrect/,'Inline scaffold mistakes must render inside their teaching step');
const vocab=read('data/lessons/grade12-academic-vocab.json');
assert.ok(vocab.blocks.find(b=>b.type==='self_check'));
console.log('PASS pilot scaffolding quality: five subject-specific lesson routes, material-specific entry points, no step-level questions, paired language support, and post-teaching checks/practice.');
