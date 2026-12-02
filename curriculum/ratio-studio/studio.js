const count = document.querySelector('#batch-count');
const blueTape = document.querySelector('#blue-tape');
const goldTape = document.querySelector('#gold-tape');
const rows = document.querySelector('#ratio-rows');
const line = document.querySelector('#line-chart');
let batches = 1;

function tileHTML(quantity) {
  return Array.from({ length: quantity }, () => '<span class="tile"></span>').join('');
}

function ticks(multiplier, color) {
  return `<div class="number-row ${color}-line"><span>${color === 'blue' ? 'Blue' : 'Gold'}</span><div class="ticks">${Array.from({ length: batches + 1 }, (_, i) => `<span>${i * multiplier}</span>`).join('')}</div></div>`;
}

function render() {
  count.textContent = `${batches} ${batches === 1 ? 'batch' : 'batches'}`;
  blueTape.innerHTML = tileHTML(2 * batches);
  goldTape.innerHTML = tileHTML(3 * batches);
  document.querySelector('#blue-total').textContent = String(2 * batches);
  document.querySelector('#gold-total').textContent = String(3 * batches);
  document.querySelector('#tape-description').textContent = `${batches} ${batches === 1 ? 'batch' : 'batches'}: ${2 * batches} blue tiles and ${3 * batches} gold tiles.`;
  rows.innerHTML = Array.from({ length: batches }, (_, i) => `<tr${i + 1 === batches ? ' class="current" aria-current="true"' : ''}><th scope="row">${i + 1}</th><td>${2 * (i + 1)}</td><td>${3 * (i + 1)}</td></tr>`).join('');
  line.innerHTML = `${ticks(2, 'blue')}${ticks(3, 'gold')}`;
  line.setAttribute('aria-label', `Double number line from zero to ${batches} ${batches === 1 ? 'batch' : 'batches'}. At ${batches} ${batches === 1 ? 'batch' : 'batches'}, blue is ${2 * batches} and gold is ${3 * batches}. Each blue step is 2 and each gold step is 3.`);
  document.querySelector('#less').disabled = batches === 1;
  document.querySelector('#more').disabled = batches === 5;
}

document.querySelector('#less').addEventListener('click', () => { batches = Math.max(1, batches - 1); render(); });
document.querySelector('#more').addEventListener('click', () => { batches = Math.min(5, batches + 1); render(); });
document.querySelectorAll('[data-answer]').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('[data-answer]').forEach((choice) => { choice.classList.toggle('selected', choice === button); choice.setAttribute('aria-pressed', String(choice === button)); });
  const answer = Number(button.dataset.answer);
  const feedback = document.querySelector('#feedback');
  if (answer === 9) {
    feedback.textContent = 'Yes. Three batches need 3 × 3 = 9 gold tiles. Build three batches above to check all three models.';
    feedback.dataset.state = 'correct';
  } else {
    feedback.textContent = answer === 6 ? 'That counts the blue tiles: 2 × 3 = 6. The question asks for gold tiles. How many gold tiles are in one batch?' : 'You may have added blue and gold in each batch. Count only the gold tiles: 3 in each batch.';
    feedback.dataset.state = 'try';
  }
}));

document.querySelector('#check-claim').addEventListener('click', () => {
  const selected = document.querySelector('input[name="claim"]:checked');
  const feedback = document.querySelector('#claim-feedback');
  if (!selected) { feedback.textContent = 'Choose Yes or No first.'; feedback.dataset.state = 'try'; return; }
  const correct = selected.value === 'no';
  feedback.textContent = correct ? 'Correct. Doubling 2 blue gives 4 blue, but doubling 3 gold gives 6 gold, not 9. Both parts must scale by the same factor.' : 'Check both parts. 2 × 2 = 4 blue, but 3 × 2 = 6 gold. A mix with 4 blue and 9 gold changes the relationship.';
  feedback.dataset.state = correct ? 'correct' : 'try';
});

const explanation = document.querySelector('#explanation');
const saveNote = document.querySelector('#save-note');
try { explanation.value = localStorage.getItem('ewl:ratio-studio:explanation') || ''; } catch (_) { saveNote.textContent = 'Storage is unavailable; print your thinking to keep it.'; }
explanation.addEventListener('input', () => {
  try { localStorage.setItem('ewl:ratio-studio:explanation', explanation.value); saveNote.textContent = 'Saved on this device.'; }
  catch (_) { saveNote.textContent = 'Storage is unavailable; print your thinking to keep it.'; }
});
document.querySelector('#print').addEventListener('click', () => window.print());
render();
