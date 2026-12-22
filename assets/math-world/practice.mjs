// Mixed practice for one region: six seeded questions from the Practice Studio generators, new numbers on request.
// The set is saved on this device under its region, so a reload brings back the same questions and answers.
import { renderItem } from '../math-studio/items.mjs';
import { bi, figure, loadError, mountLanguage, recall, reference, remember, storage } from './common.mjs';
import { buildSet, checkTyped, COUNT, toCard } from './practice-core.mjs';
import { regionById, REGIONS } from './regions.mjs';

const G = window.StudioGen;
const KEY = 'ewl:math-world:practice:v1:';
const root = document.getElementById('mw-root');

const load = (id) => {
  try {
    const v = JSON.parse(recall(KEY + id) || 'null');
    if (v && Number.isInteger(v.set) && Number.isInteger(v.level) && typeof v.recs === 'object') return v;
  } catch {
    /* a damaged save starts a new set */
  }
  return { set: 1, level: 2, recs: {} };
};

function show(region, traps) {
  const state = load(region.id);
  const save = () => remember(KEY + region.id, JSON.stringify(state));
  document.getElementById('mw-title').innerHTML = bi(`Practice: ${region.name}`, `Práctica: ${region.nameEs}`);
  root.innerHTML = `<p><a href="/curriculum/math-world/?region=${region.id}">${bi(`Back to ${region.name}`, `Volver a ${region.nameEs}`)}</a></p>
    <div class="ar-row"><label class="mw-level-pick">${bi('Level', 'Nivel')} <select>${[1, 2, 3, 4].map((l) => `<option${l === state.level ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <button type="button" class="ms-btn ms-btn--quiet" data-new>${bi('New numbers', 'Números nuevos')}</button></div>
    <p class="ar-progress" role="status" data-count></p>
    <div data-items></div>`;
  const count = () => {
    const done = Object.values(state.recs).filter((r) => r.result).length;
    root.querySelector('[data-count]').innerHTML = bi(`${done} of ${COUNT} done`, `${done} de ${COUNT} hechas`);
  };
  buildSet(G, region, state.level, state.set).forEach((item, i) => {
    const host = document.createElement('section');
    host.className = 'ar-part';
    host.setAttribute('aria-label', `Question ${i + 1}`);
    root.querySelector('[data-items]').append(host);
    renderItem(host, toCard(item, `${region.id}:${state.set}:${i}`, item.viz ? figure(item.viz) : ''), {
      rec: state.recs[i],
      saveDraft: true,
      check: (card, text) => checkTyped(G, card, text),
      misconceptions: traps,
      label: [`Question ${i + 1} of ${COUNT}`, `Pregunta ${i + 1} de ${COUNT}`],
      onChange: (rec) => {
        state.recs[i] = rec;
        save();
        count();
      },
    });
  });
  count();
  const restart = (patch) => {
    Object.assign(state, patch, { recs: {} });
    save();
    show(region, traps);
    root.querySelector('[data-new]').focus();
  };
  root.querySelector('[data-new]').addEventListener('click', () => restart({ set: state.set + 1 }));
  root.querySelector('select').addEventListener('change', (e) => restart({ level: Number(e.target.value), set: state.set + 1 }));
}

async function start() {
  try {
    const region = regionById(new URLSearchParams(location.search).get('region'));
    if (!region) {
      root.innerHTML = `<ul class="mw-lessons">${REGIONS.map((r) => `<li><a href="?region=${r.id}">${bi(r.name, r.nameEs)}</a></li>`).join('')}</ul>`;
      return;
    }
    const { traps } = await reference();
    show(region, traps);
  } catch (error) {
    console.error(error);
    loadError(root, start);
  }
}
if (!storage) document.getElementById('ms-saved').innerHTML = bi('Saving is off on this device.', 'No se puede guardar en este dispositivo.');
mountLanguage(document.getElementById('ms-lang'));
start();
