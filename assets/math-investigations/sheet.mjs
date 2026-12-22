// Printable student sheets for the mistake investigations: the same problems, on paper. No answers are written here.
import { bi, esc, figure, loadError, mountLanguage } from '../math-world/common.mjs';
import { loadItems, selection, unitNav } from './sheet-common.mjs';

const root = document.getElementById('mw-root');
const lines = (count) => `<div class="sh-lines" aria-hidden="true">${'<span></span>'.repeat(count)}</div>`;

const question = (q) =>
  `<p>${bi(q.prompt, q.promptEs)}</p>${figure(q.figure)}${
    q.choices ? `<ul class="sh-choices">${q.choices.map((c, i) => `<li><span class="sh-box" aria-hidden="true"></span> ${bi(c, q.choicesEs?.[i] || c)}</li>`).join('')}</ul>` : ''
  }${lines(q.choices ? 1 : 2)}`;

export function sheet(item) {
  return `<article class="sh-page"><header class="sh-head"><span>${bi(`Find the mistake · Lesson ${item.lesson}`, `Encuentra el error · Lección ${item.lesson}`)}</span><span>${bi('Name', 'Nombre')} ________________</span></header>
    <h2>${bi(item.title, item.titleEs)}</h2><p>${bi(item.problem, item.problemEs)}</p>${figure(item.figure)}
    <h3>${bi(`${item.who}’s work (a made-up student)`, `El trabajo de ${item.who} (estudiante inventado)`)}</h3>
    <ol class="sh-steps">${item.steps.map((s) => `<li>${bi(s.work, s.workEs)}</li>`).join('')}</ol>
    <h3>${bi('1. Circle the step where the thinking first goes wrong.', '1. Encierra el paso donde el razonamiento falla por primera vez.')}</h3>
    <h3>${bi('2. Explain why.', '2. Explica por qué.')}</h3>
    <p class="sh-frame">${bi(item.explain.frame, item.explain.frameEs)}</p>
    <p class="sh-words">${bi(`Word bank: ${item.explain.words.join(', ')}`, `Banco de palabras: ${item.explain.wordsEs.join(', ')}`)}</p>${lines(3)}
    <div class="sh-part2${item.repair.figure && item.transfer.figure ? ' sh-cols' : ''}"><div><h3>${bi('3. Repair it.', '3. Corrígelo.')}</h3>${question(item.repair)}</div>
    <div><h3>${bi('4. Try a new problem.', '4. Resuelve un problema nuevo.')}</h3>${question(item.transfer)}</div></div></article>`;
}

async function start() {
  const pick = selection(location.search);
  try {
    const items = await loadItems(pick);
    root.innerHTML = `<div class="sh-tools">${unitNav(pick.lesson ? 0 : pick.unit)}
      <div class="ar-row"><button type="button" class="ms-btn" id="sh-print"${items.length ? '' : ' disabled'}>${bi('Print these sheets', 'Imprimir estas hojas')}</button></div>
      <p class="ar-note">${bi('Each problem prints on one page. With Español on, it prints in both languages on two pages.', 'Cada problema se imprime en una página. Con Español activado, sale en los dos idiomas en dos páginas.')}</p></div>
      ${items.map(sheet).join('') || `<p>${bi('There are no sheets for that lesson.', 'No hay hojas para esa lección.')}</p>`}`;
    root.querySelector('#sh-print').addEventListener('click', () => window.print());
  } catch (error) {
    console.error(error);
    loadError(root, start);
  }
}
mountLanguage(document.getElementById('ms-lang'));
start();
