// Teacher key for the mistake investigations. It is shown only on a page behind the teacher password
// (the path contains "teacher": functions/_lib/teacher-surface.js).
import { bi, esc, loadError, mountLanguage, reference } from '../math-world/common.mjs';
import { loadItems, selection, unitNav } from './sheet-common.mjs';

const root = document.getElementById('mw-root');
const answer = (q) => (q.choices ? bi(q.choices[q.correct], q.choicesEs?.[q.correct] || q.choices[q.correct]) : esc(q.answer));

function entry(item, traps) {
  const trap = traps[item.trap];
  return `<article class="sh-key"><h2>${esc(item.id)} · ${bi(item.title, item.titleEs)}</h2>
    <dl>
      <dt>${bi('Mix-up', 'Confusión')}</dt><dd>${bi(trap?.name || item.trap, trap?.nameEs || item.trap)}. ${trap ? bi(trap.fix, trap.fixEs) : ''}</dd>
      <dt>${bi('First wrong step', 'Primer paso incorrecto')}</dt><dd>${bi(`Step ${item.errorStep + 1}: ${item.steps[item.errorStep].work}`, `Paso ${item.errorStep + 1}: ${item.steps[item.errorStep].workEs}`)}</dd>
      <dt>${bi('Why', 'Por qué')}</dt><dd>${bi(item.why, item.whyEs)}</dd>
      <dt>${bi('Corrected work', 'Trabajo corregido')}</dt><dd>${bi(item.fixed, item.fixedEs)}</dd>
      <dt>${bi('Repair answer', 'Respuesta de la corrección')}</dt><dd>${answer(item.repair)}<br>${bi(item.repair.explanation, item.repair.explanationEs)}</dd>
      <dt>${bi('New problem answer', 'Respuesta del problema nuevo')}</dt><dd>${answer(item.transfer)}<br>${bi(item.transfer.explanation, item.transfer.explanationEs)}</dd>
    </dl></article>`;
}

async function start() {
  const pick = selection(location.search);
  try {
    const [items, misc] = await Promise.all([loadItems(pick), reference()]);
    root.innerHTML = `<div class="sh-tools">${unitNav(pick.lesson ? 0 : pick.unit)}
      <div class="ar-row"><button type="button" class="ms-btn" id="sh-print">${bi('Print the key', 'Imprimir la clave')}</button>
      <a class="ms-btn ms-btn--quiet" href="/curriculum/almost-right-lab/investigate/print/?unit=${pick.unit}">${bi('Student sheets', 'Hojas del estudiante')}</a></div>
      <p class="ar-note">${bi('Step 1 means the first line of the made-up student’s work.', 'El paso 1 es la primera línea del trabajo del estudiante inventado.')}</p></div>
      ${items.map((i) => entry(i, misc.traps)).join('')}`;
    root.querySelector('#sh-print').addEventListener('click', () => window.print());
  } catch (error) {
    console.error(error);
    loadError(root, start);
  }
}
mountLanguage(document.getElementById('ms-lang'));
start();
