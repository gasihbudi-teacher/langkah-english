const form = document.querySelector('#tanya-form');
const question = form.elements.question;
const submit = form.querySelector('button[type="submit"]');
const status = document.querySelector('#tanya-status');
const answer = document.querySelector('#tanya-answer');
const answerText = document.querySelector('#tanya-answer-text');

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
      body: JSON.stringify({ question: text }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      status.textContent = response.status === 429
        ? 'Sudah terlalu banyak pertanyaan. Coba lagi nanti.'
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
    submit.disabled = false;
  }
});
