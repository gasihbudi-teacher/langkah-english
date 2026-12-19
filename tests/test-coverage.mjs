import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const catalog = read('data/catalog.json');
const quizzes = catalog.resources.filter(r => r.type === 'quiz');
const lessons = catalog.resources.filter(r => r.type === 'lesson');
const forPath = path => quizzes.filter(r => r.placements.some(p => p.pathway === path));

for (const grade of [9, 10, 11, 12]) {
  for (const semester of [1, 2]) {
    const matches = forPath('sas').filter(r => r.placements.some(p =>
      p.pathway === 'sas' && p.grade === grade && p.semester === semester));
    assert.ok(matches.length, `No assessment for grade ${grade}, semester ${semester}`);
  }
}
for (const level of Object.keys(catalog.grammarLevels)) {
  assert.ok(forPath('grammar').some(r => r.difficulty === level), level);
}
for (const lesson of lessons) {
  const ids = read(lesson.file).assessments;
  assert.ok(quizzes.some(q => ids.length ? ids.includes(q.id) : q.relatedLessons.includes(lesson.id)), lesson.id);
}

const additions = [
  "sas-grade-9-semester-1-reading",
  "sas-grade-9-semester-2-reading",
  "sas-grade-10-semester-2-reading",
  "sas-grade-11-semester-2-reading",
  "sas-grade-12-semester-2-reading",
  "grammar-basics-review",
  "grammar-in-context-review"
];
for (const id of additions) {
  const meta = quizzes.find(r => r.id === id);
  assert.ok(meta, id);
  const { questions, questionCount, passages } = read(meta.file);
  assert.equal(questions.length, questionCount);
  assert.ok(questionCount >= 12);
  assert.equal(new Set(questions.map(q => q.prompt)).size, questionCount);
  assert.deepEqual(new Set(questions.map(q => q.answer)), new Set([0, 1, 2, 3]));
  for (const q of questions) {
    const label = id + '/' + q.id;
    assert.equal(q.questionType, 'single', label);
    assert.ok(q.translationId.prompt.trim() && q.explanation.trim(), label);
    for (const options of [q.choices, q.translationId.choices]) {
      assert.equal(options.length, 4, label);
      assert.equal(new Set(options).size, 4, label);
      assert.ok(options[q.answer]?.trim(), label);
    }
    if (meta.kind === 'test') {
      const passage = passages.find(p => p.id === q.passageId);
      assert.ok(q.evidence && passage?.text.includes(q.evidence), label);
    }
  }
}
console.log('Coverage and question checks passed.');
