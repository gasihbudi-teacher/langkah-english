import assert from 'node:assert/strict';

export function assertCurrentReadingStrategiesPractice(read) {
  const lesson = JSON.parse(read('data/lessons/reading-strategies.json'));
  const practice = lesson.practice;

  // Commit 207f159 deliberately revised rs1 and added the second rs2 task.
  assert.deepEqual(practice.map(question => question.id), ['rs1', 'rs2']);
  assert.equal(practice[0].choices.length, 4, 'rs1 retains its revised four-choice format');
  assert.equal(practice[1].choices.length, 4, 'rs2 retains its four-choice format');
  assert.equal(practice[1].answer, 3, 'rs2 keeps its authored answer position');

  for (const question of practice) {
    assert.ok(question.prompt.trim(), `${question.id}: missing English prompt`);
    assert.ok(question.translationId?.prompt?.trim(), `${question.id}: missing Indonesian prompt`);
    assert.equal(question.translationId.choices.length, question.choices.length);
    assert.ok(question.translationId.choices.every(choice => choice.trim()));
    assert.ok(Number.isInteger(question.answer));
    assert.ok(question.answer >= 0 && question.answer < question.choices.length);
  }
}
