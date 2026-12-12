// Shared state and language helpers for the Rain Garden Investigation. No DOM work happens here.
import { mission } from './mission.js';
import { missionEs } from './mission-es.js';
import { ui, fill, plain, plainPair } from './i18n.js';
import { initialState, transition, load, save, clear } from './model.js';
import { icon } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let storage; try { storage = window.localStorage; } catch { storage = null; }
const loaded = load(storage);
/** Mutable UI state. `state` is the saved work; the rest is per-visit view state. */
export const S = { state: loaded.state, storageOK: loaded.available, view: 'garden', open: '', lastField: '', status: '', lastGot: '' };
export const apply = (action) => { S.state = transition(S.state, action); S.storageOK = save(storage, S.state); };
export const resetWork = () => { const ok = clear(storage); S.state = { ...initialState(), lang: S.state.lang }; S.open = ''; return ok; };
export const lang = () => S.state.lang;

const mainLang = () => (lang() === 'es' ? 'es' : 'en');
/** Inline text. EN: English. ES: Spanish. Both: English with small Spanish underneath. */
export function bi(en, es) {
  const l = lang();
  if (l === 'en') return esc(en);
  if (l === 'es') return `<span lang="es">${esc(es)}</span>`;
  return `<span lang="en">${esc(en)}</span><small class="sub" lang="es">${esc(es)}</small>`;
}
/** Paragraph text. EN and ES show one language; the other language sits behind a small reveal. Both: English + "En español". */
export function block(en, es, cls = '') {
  const l = lang(); const c = cls ? ` ${cls}` : '';
  if (l === 'en') return `<p class="tx${c}">${esc(en)}</p>`;
  if (l === 'es') return `<p class="tx${c}" lang="es">${esc(es)}</p><details class="xl"><summary lang="en">${esc(ui.inEnglish[1])}</summary><p lang="en">${esc(en)}</p></details>`;
  return `<p class="tx${c}" lang="en">${esc(en)}</p><details class="xl"><summary lang="es">${esc(ui.enEspanol[1])}</summary><p lang="es">${esc(es)}</p></details>`;
}
const pickUi = (key) => { const e = ui[key]; return [fill(e[0], []), fill(e[1], [])]; };
export const t = (key, ...a) => bi(fill(ui[key][0], a), fill(ui[key][1], a));
export const tb = (key, cls = '') => block(...pickUi(key), cls);
export const P = (key, ...a) => plain(lang(), key, ...a);
export const pair = (en, es) => plainPair(lang(), en, es);
const idx = () => (lang() === 'es' ? 1 : 0);
export const stageTitle = (i) => bi(ui.stageTitles[0][i], ui.stageTitles[1][i]);
export const guideLine = (i) => bi(ui.guide[0][i], ui.guide[1][i]);
export const guidePlain = (i) => pair(ui.guide[0][i], ui.guide[1][i]);
export const gotLine = (n) => pair(ui.got[0][n % 3], ui.got[1][n % 3]);
export { mission, missionEs, ui, fill };
export const evidence = (id) => mission.evidence.find((e) => e.id === id);
export const evTitle = (id) => bi(evidence(id).title, missionEs.evidence[id].title);
export const evTitlePlain = (id) => pair(evidence(id).title, missionEs.evidence[id].title);
export const evBlock = (id) => block(evidence(id).text, missionEs.evidence[id].text);
export const evPlain = (id) => pair(evidence(id).text, missionEs.evidence[id].text);
export const sayParts = (en, es) => (lang() === 'en' ? [[en, 'en-US']] : lang() === 'es' ? [[es, 'es-US']] : [[en, 'en-US'], [es, 'es-US']]);
export const sayButton = (en, es, label = true) => `<button type="button" class="btn say" data-say="${esc(JSON.stringify(sayParts(en, es)))}" aria-label="${esc(P('listen'))}">${icon.listen}${label ? `<span class="lbl">${t('listen')}</span>` : ''}</button>`;
export { idx, mainLang };
