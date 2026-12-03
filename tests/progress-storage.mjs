import fs from 'node:fs';
import assert from 'node:assert/strict';
import { makeBackup } from '../js/backup-format.mjs';

const KEY = 'langkah.progress.v1';
const warning = 'Browser storage is unavailable or full. Your latest progress changes are kept only in this page session and may be lost when you reload or close the page.';
const indonesianWarning = 'Penyimpanan browser tidak tersedia atau penuh. Perubahan progres terbaru hanya tersimpan selama sesi halaman ini dan bisa hilang saat halaman dimuat ulang atau ditutup.';
const i18nSource = fs.readFileSync(new URL('../js/i18n.js', import.meta.url), 'utf8');
assert.ok(i18nSource.includes(`storageWarning:${JSON.stringify(warning)},`));
assert.ok(i18nSource.includes(`storageWarning:${JSON.stringify(indonesianWarning)},`));
const source = fs.readFileSync(new URL('../js/core.js', import.meta.url), 'utf8')
  .replace('import {t,language} from "./i18n.js";', `const t=k=>k==="storageWarning"?${JSON.stringify(warning)}:k, language=()=>"id";`)
  .replace('import {validateQuestion,score as scoreResponses} from "./question-types.mjs";', 'const validateQuestion=()=>{}, scoreResponses=()=>{};');

let instance = 0;
function storageMock(initial = null, { failWrites = false } = {}) {
  let value = initial;
  return {
    reads: 0,
    writes: 0,
    failWrites,
    get length() { return 0; },
    key() { return null; },
    getItem(key) {
      assert.equal(key, KEY);
      this.reads++;
      return value;
    },
    setItem(key, next) {
      assert.equal(key, KEY);
      this.writes++;
      if (this.failWrites) throw new Error('QuotaExceededError');
      value = String(next);
    },
    storedValue() { return value; }
  };
}

async function createProgress(storage) {
  globalThis.location = { search: '' };
  const notices = [];
  const main = {
    querySelector(selector) {
      return selector === '.storage-warning'
        ? notices.find(node => node.className.split(/\s+/).includes('storage-warning')) ?? null
        : null;
    },
    prepend(node) { notices.unshift(node); }
  };
  globalThis.document = {
    createElement(tagName) {
      return {
        tagName,
        attributes: {},
        setAttribute(name, value) { this.attributes[name] = value; },
        remove() { const index = notices.indexOf(this); if (index >= 0) notices.splice(index, 1); }
      };
    },
    querySelector(selector) { return selector === 'main' ? main : null; }
  };
  globalThis.localStorage = storage;
  const uniqueSource = `${source}\n// isolated progress-storage test instance ${++instance}`;
  const url = `data:text/javascript;base64,${Buffer.from(uniqueSource).toString('base64')}`;
  const { progress } = await import(url);
  return { progress, notices };
}

// Successful saves retain the existing key and JSON data shape.
{
  const storage = storageMock();
  const { progress, notices } = await createProgress(storage);
  const expected = {
    lessons: { 'lesson-one': 123 },
    attempts: [],
    activity: [{ title: 'Lesson one', at: 123, kind: 'Lesson completed' }]
  };

  progress.write(expected);

  assert.equal(storage.writes, 1);
  assert.deepEqual(JSON.parse(storage.storedValue()), expected);
  assert.deepEqual(progress.read(), expected);
  assert.equal(notices.length, 0);
}

// A failed write must win over a still-readable but stale localStorage value.
{
  const stale = { lessons: { old: 1 }, attempts: [], activity: [] };
  const latest = { lessons: { current: 2 }, attempts: [], activity: [] };
  const storage = storageMock(JSON.stringify(stale), { failWrites: true });
  const { progress, notices } = await createProgress(storage);

  progress.write(latest);

  // The browser can still read the old record; progress.read() must not use it.
  assert.deepEqual(JSON.parse(storage.getItem(KEY)), stale);
  const readsBeforeProgressRead = storage.reads;
  assert.deepEqual(progress.read(), latest);
  assert.equal(storage.reads, readsBeforeProgressRead);
  const backup = makeBackup(storage, progress.read());
  assert.equal(backup.format, 'langkah-progress-backup');
  assert.equal(backup.version, 1);
  assert.deepEqual(backup.progress, latest, 'backup export includes the latest session-only progress');
  assert.equal(notices.length, 1);
  assert.equal(notices[0].textContent, warning);
  assert.equal(notices[0].attributes.role, 'status');
  assert.ok(notices[0].className.includes('storage-warning'));
}

// Repeated failed writes must build on the latest session value, not stale storage.
{
  const stale = { lessons: { old: 1 }, attempts: [], activity: [] };
  const storage = storageMock(JSON.stringify(stale), { failWrites: true });
  const { progress, notices } = await createProgress(storage);

  progress.write({ lessons: { first: 10 }, attempts: [], activity: [] });
  progress.complete('second-lesson', 'Second lesson');
  progress.complete('third-lesson', 'Third lesson');
  progress.save({
    attemptId: 'attempt-one',
    title: 'Sample assessment',
    result: { percentage: 75 }
  });

  const saved = progress.read();
  assert.deepEqual(Object.keys(saved.lessons).sort(), ['first', 'second-lesson', 'third-lesson']);
  assert.equal(saved.attempts.length, 1);
  assert.equal(saved.attempts[0].attemptId, 'attempt-one');
  assert.equal(saved.activity.length, 3);
  assert.equal(storage.writes, 4);
  assert.equal(notices.length, 1, 'show one warning despite repeated failed writes');
  assert.deepEqual(JSON.parse(storage.getItem(KEY)), stale, 'the old persistent value remains unchanged');
}

// A later successful save persists the accumulated session state and clears the warning.
{
  const storage = storageMock(JSON.stringify({ lessons: {}, attempts: [], activity: [] }), { failWrites: true });
  const { progress, notices } = await createProgress(storage);

  progress.complete('saved-after-recovery', 'Saved after recovery');
  assert.equal(notices.length, 1);
  storage.failWrites = false;
  progress.complete('saved-persistently', 'Saved persistently');

  const persisted = JSON.parse(storage.storedValue());
  assert.ok(persisted.lessons['saved-after-recovery']);
  assert.ok(persisted.lessons['saved-persistently']);
  const readsBefore = storage.reads;
  assert.deepEqual(progress.read(), persisted);
  assert.ok(storage.reads > readsBefore, 'successful recovery re-enables persistent reads');
  assert.equal(notices.length, 0, 'remove the warning once the latest state is persisted');
}

console.log('PASS: successful saves, stale-readable fallback, session backup export, repeated failed updates, and recovery.');
