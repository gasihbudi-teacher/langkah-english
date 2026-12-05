const form = document.querySelector('#tanya-form');
const question = form.elements.question;
const submit = form.querySelector('button[type="submit"]');
const status = document.querySelector('#tanya-status');
const answer = document.querySelector('#tanya-answer');
const answerText = document.querySelector('#tanya-answer-text');

const mode = form.elements.mode;
const grade = form.elements.grade;
const gradeField = document.querySelector('#tanya-grade');
const quota = document.querySelector('#tanya-quota');
let quotaRequest = 0;

function showGrade() {
  const curriculum = mode.value === 'curriculum';
  gradeField.hidden = !curriculum;
  grade.disabled = !curriculum;
  grade.required = curriculum;
}

async function refreshQuota() {
  const currentRequest = ++quotaRequest;
  let message = 'Kuota bersama belum bisa dimuat.';
  try {
    const response = await fetch('/api/tanya', { signal: AbortSignal.timeout(8000) });
    if (response.ok) {
      const { remaining, limit } = await response.json();
      if (Number.isInteger(remaining) && Number.isInteger(limit)) {
        message = `Sisa pertanyaan hari ini · kuota bersama: ${remaining} dari ${limit}`;
      }
    }
  } catch {
    // The tutor still accepts requests when the counter cannot be loaded.
  }
  if (currentRequest === quotaRequest) quota.textContent = message;
}

document.querySelector('#tanya-mode').addEventListener('change', showGrade);
showGrade();
refreshQuota();

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = question.value.trim();
  if (!text || submit.disabled) return;

  submit.disabled = true;
  answer.hidden = true;
  answerText.textContent = '';
  status.textContent = 'Menyiapkan jawaban…';
  try {
    const response = await fetch('/api/tanya', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: text,
        mode: mode.value,
        grade: mode.value === 'curriculum' ? Number(grade.value) : undefined,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      status.textContent = response.status === 429
        ? 'Kuota bersama hari ini sudah habis. Kuota terisi lagi pukul 07.00 WIB / 08.00 WITA / 09.00 WIT.'
        : 'Tanya AI sedang tidak tersedia. Coba lagi nanti.';
      return;
    }
    const { answer: reply } = await response.json();
    if (typeof reply !== 'string' || !reply.trim()) throw new Error('Missing answer');
    answerText.textContent = reply;
    answer.hidden = false;
    status.textContent = 'Jawaban AI tersedia di bawah.';
  } catch {
    status.textContent = 'Jawaban belum bisa dimuat. Coba lagi nanti.';
  } finally {
    refreshQuota();
    submit.disabled = false;
  }
});
