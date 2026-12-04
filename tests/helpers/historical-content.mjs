import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const SUMMARY_ADDITION_PATH = 'data/lessons/tka-reading-foundations.json';

function comparableHistoricalBytes(file, source) {
  if (file !== SUMMARY_ADDITION_PATH) return source;

  const lesson = JSON.parse(source.toString('utf8'));
  assert.ok(
    lesson.rangkuman &&
      typeof lesson.rangkuman.idea === 'string' && lesson.rangkuman.idea.trim() &&
      typeof lesson.rangkuman.example === 'string' && lesson.rangkuman.example.trim() &&
      typeof lesson.rangkuman.exampleExplanation === 'string' && lesson.rangkuman.exampleExplanation.trim(),
    'The approved TKA Reading Foundations rangkuman must remain present.'
  );

  // Commit 617f7ba added this independent quick-view summary while retaining
  // the original lesson blocks, objectives, practice and assessments.
  delete lesson.rangkuman;
  return Buffer.from(`${JSON.stringify(lesson, null, 2)}\n`);
}

export function assertHistoricalContent(read, baseline, intentional, label) {
  for (const [file, expectedDigest] of Object.entries(baseline)) {
    if (intentional.has(file)) continue;
    const comparable = comparableHistoricalBytes(file, read(file));
    const actualDigest = crypto.createHash('sha256').update(comparable).digest('hex');
    assert.equal(actualDigest, expectedDigest, `${label}: ${file}`);
  }
}
