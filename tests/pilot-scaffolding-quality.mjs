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
  'grade12-curriculum-vitae':7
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
const vocab=read('data/lessons/grade12-academic-vocab.json');
assert.ok(vocab.blocks.find(b=>b.type==='self_check'));
console.log('PASS pilot scaffolding quality: four subject-specific lesson routes, material-specific entry points, no step-level questions, paired language support, and post-teaching checks/practice.');
