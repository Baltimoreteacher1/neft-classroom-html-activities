// Math World: a map (or a plain list) of every Grade 6 lesson in Units 2 to 9, grouped into regions in teaching order.
// Nothing is locked. Progress comes from saved work on this device; the class-board view never shows it.
import { bi, esc, figure, lessonInfo, loadError, mountLanguage, recall, reference, remember, storage } from './common.mjs';
import { MOTIFS } from './motifs.mjs';
import { allEvidence } from './progress.mjs';
import { recommend } from './recommend.mjs';
import { LESSON_ORDER, REGIONS, regionById, regionOf } from './regions.mjs';

const BASE = '/curriculum/math-world/';
const VIEW_KEY = 'ewl:math-world:view';
const INVESTIGATE = '/curriculum/almost-right-lab/investigate/';
const root = document.getElementById('mw-root');
const query = () => new URLSearchParams(location.search);
const board = query().get('board') === '1';
const link = (params) => `${BASE}?${new URLSearchParams({ ...params, ...(board ? { board: '1' } : {}) })}`;

const LEVEL_TEXT = {
  none: ['Not started', 'Sin empezar'],
  exploring: ['Exploring', 'Explorando'],
  practicing: ['Practicing', 'Practicando'],
  independent: ['On your own', 'Por tu cuenta'],
  transfer: ['Used it somewhere new', 'Usado en algo nuevo'],
};
const badge = (e) => (board || !e ? '' : `<span class="mw-level" data-level="${e.level}">${bi(...LEVEL_TEXT[e.level])}</span>`);

const stations = (l) => [
  ['Explore the model', 'Explora el modelo', l.lab?.href],
  ['Learn and practice', 'Aprende y practica', l.route],
  ['Practice set', 'Serie de práctica', l.practice?.regular],
  ['Challenge', 'Reto', l.practice?.challenge],
  ['Find the mistake', 'Encuentra el error', `${INVESTIGATE}?lesson=${l.id}`],
].filter((s) => s[2]);

const lessonRow = (l, e) =>
  `<li class="mw-lesson"><h3><span class="mw-lesson__id">${esc(l.id)}</span> ${esc(l.title)} ${badge(e)}</h3>
    <ul class="mw-stations">${stations(l)
      .map(([en, es, href]) => `<li><a href="${esc(href)}" aria-label="${esc(`${en}, lesson ${l.id}`)}">${bi(en, es)}</a></li>`)
      .join('')}</ul></li>`;

// ---- Home ---------------------------------------------------------------------------------------------------------------
function nextSteps(evidence, traps) {
  if (board) return '';
  const list = recommend(evidence, { names: traps });
  if (!list.length) return '';
  return `<section class="mw-next" aria-labelledby="mw-next-h"><h2 id="mw-next-h">${bi('Ideas for what to do next', 'Ideas para lo siguiente')}</h2>
    <ul>${list.map((s) => `<li><a class="ms-btn" href="${esc(s.href)}">${bi(...s.label)}</a><span>${bi(...s.reason)}</span></li>`).join('')}</ul>
    <p class="ar-note">${bi('These come from the work saved on this device. You can go anywhere.', 'Salen del trabajo guardado en este dispositivo. Puedes ir a cualquier parte.')}</p></section>`;
}

function regionCard(r, i, byLesson) {
  const started = r.lessons.filter((l) => byLesson.get(l)?.level !== 'none').length;
  return `<li class="mw-stop"><a href="${link({ region: r.id })}">
    ${MOTIFS[r.id]}<span class="mw-stop__n">${bi(`Stop ${i + 1} · Unit ${r.lessons[0].split('-')[0]}`, `Parada ${i + 1} · Unidad ${r.lessons[0].split('-')[0]}`)}</span>
    <strong>${bi(r.name, r.nameEs)}</strong>
    ${board ? `<span>${bi(`${r.lessons.length} lessons`, `${r.lessons.length} lecciones`)}</span>` : `<span class="mw-meter"><progress max="${r.lessons.length}" value="${started}" aria-label="${esc(r.name)}: lessons started"></progress> ${bi(`${started} of ${r.lessons.length} lessons started`, `${started} de ${r.lessons.length} lecciones empezadas`)}</span>`}
  </a></li>`;
}

const listView = (lessons, byLesson) =>
  REGIONS.map((r) => `<section class="mw-list-region" aria-labelledby="mw-l-${r.id}"><h2 id="mw-l-${r.id}"><a href="${link({ region: r.id })}">${bi(r.name, r.nameEs)}</a></h2><ul class="mw-lessons">${r.lessons.map((id) => lessons.get(id) && lessonRow(lessons.get(id), byLesson.get(id))).join('')}</ul></section>`).join('');

function teacherPanel(lessons) {
  return `<details class="mw-teacher"><summary>${bi('For teachers', 'Para maestros')}</summary>
    <p>${bi('Nothing about students is collected or sent. Progress stays in each student’s browser.', 'No se recoge ni se envía nada sobre los estudiantes. El progreso queda en el navegador de cada estudiante.')}</p>
    <ul>
      <li><a href="${BASE}?board=1">${bi('Class board view (hides saved progress)', 'Vista para proyectar (oculta el progreso)')}</a></li>
      <li><a href="${INVESTIGATE}print/?unit=2">${bi('Printable student sheets', 'Hojas para imprimir')}</a></li>
      <li><a href="${BASE}teacher-key/?unit=2">${bi('Answer key (teacher password)', 'Clave de respuestas (contraseña de maestro)')}</a></li>
    </ul>
    <form id="mw-path"><fieldset><legend>${bi('Make a lesson path to share', 'Crea una ruta de lecciones para compartir')}</legend>
      <div class="mw-pick">${REGIONS.map((r) => `<fieldset><legend>${esc(r.name)}</legend>${r.lessons.map((id) => `<label><input type="checkbox" name="l" value="${id}"> ${id} ${esc(lessons.get(id)?.title || '')}</label>`).join('')}</fieldset>`).join('')}</div>
      <button type="submit" class="ms-btn">${bi('Make the link', 'Crear el enlace')}</button>
      <p id="mw-path-out" role="status"></p></fieldset></form></details>`;
}

function home(lessons, evidence, traps) {
  const byLesson = new Map(evidence.map((e) => [e.lesson, e]));
  const view = query().get('view') || recall(VIEW_KEY) || 'map';
  const toggle = `<div class="ar-row mw-views" role="group" aria-label="View / Vista">${[['map', 'Map', 'Mapa'], ['list', 'List', 'Lista']]
    .map(([v, en, es]) => `<button type="button" class="ms-btn${v === view ? '' : ' ms-btn--quiet'}" data-view="${v}" aria-pressed="${v === view}">${bi(en, es)}</button>`)
    .join('')}</div>`;
  root.innerHTML = `${nextSteps(evidence, traps)}${toggle}
    ${view === 'list' ? listView(lessons, byLesson) : `<ol class="mw-map">${REGIONS.map((r, i) => regionCard(r, i, byLesson)).join('')}</ol>`}
    <p class="ar-note">${bi('Unit 1 and Unit 10 are not on the map. Find them on the', 'La Unidad 1 y la Unidad 10 no están en el mapa. Búscalas en la')} <a href="/curriculum/units/">${bi('units page', 'página de unidades')}</a>.</p>
    ${board ? '' : teacherPanel(lessons)}`;
  root.querySelectorAll('[data-view]').forEach((b) =>
    b.addEventListener('click', () => {
      remember(VIEW_KEY, b.dataset.view);
      history.replaceState(null, '', link({ view: b.dataset.view }));
      home(lessons, evidence, traps);
      root.querySelector(`[data-view="${b.dataset.view}"]`).focus();
    }));
  root.querySelector('#mw-path')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const picked = [...event.target.querySelectorAll('input:checked')].map((i) => i.value);
    const out = root.querySelector('#mw-path-out');
    if (!picked.length) {
      out.innerHTML = bi('Choose at least one lesson.', 'Elige al menos una lección.');
      return;
    }
    const url = `${location.origin}${BASE}?path=${picked.join(',')}`;
    out.innerHTML = `<a href="${esc(url)}">${esc(url)}</a>`;
  });
}

// ---- A teacher's path -----------------------------------------------------------------------------------------------------
function path(lessons, evidence, ids) {
  const byLesson = new Map(evidence.map((e) => [e.lesson, e]));
  document.getElementById('mw-title').innerHTML = bi('Your class path', 'La ruta de tu clase');
  root.innerHTML = `<p><a href="${link({})}">${bi('Back to the whole map', 'Volver al mapa completo')}</a></p>
    <ul class="mw-lessons">${ids.map((id) => lessonRow(lessons.get(id), byLesson.get(id))).join('')}</ul>`;
}

// ---- One region ------------------------------------------------------------------------------------------------------------
function region(r, lessons, evidence) {
  const byLesson = new Map(evidence.map((e) => [e.lesson, e]));
  const at = REGIONS.indexOf(r);
  const toy = r.toy;
  document.getElementById('mw-title').innerHTML = bi(r.name, r.nameEs);
  root.innerHTML = `<p><a href="${link({})}">${bi('Back to the map', 'Volver al mapa')}</a></p>
    <section class="mw-banner">${MOTIFS[r.id]}<div><h2>${bi('What you learn here', 'Lo que aprendes aquí')}</h2><p>${bi(r.goal, r.goalEs)}</p></div></section>
    <section class="mw-toy" aria-labelledby="mw-toy-h"><h2 id="mw-toy-h">${bi(toy.title, toy.titleEs)}</h2>
      ${toy.controls.map((c) => `<label class="mw-slider"><span>${bi(c.label, c.labelEs)}: <output data-out="${c.id}">${c.value}</output></span><input type="range" name="${c.id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}"></label>`).join('')}
      <div data-toy-figure></div><p class="mw-say" data-toy-say role="status"></p></section>
    <div class="ar-row"><a class="ms-btn" href="${BASE}practice/?region=${r.id}">${bi('Mixed practice with new numbers', 'Práctica variada con números nuevos')}</a>
      <a class="ms-btn ms-btn--quiet" href="${INVESTIGATE}print/?unit=${r.lessons[0].split('-')[0]}">${bi('Printable sheets', 'Hojas para imprimir')}</a></div>
    <section aria-labelledby="mw-st-h"><h2 id="mw-st-h">${bi('Lessons and stations', 'Lecciones y estaciones')}</h2><ul class="mw-lessons">${r.lessons.map((id) => lessons.get(id) && lessonRow(lessons.get(id), byLesson.get(id))).join('')}</ul></section>
    <nav class="ar-row" aria-label="Regions / Regiones">
      ${REGIONS[at - 1] ? `<a class="ms-btn ms-btn--quiet" href="${link({ region: REGIONS[at - 1].id })}">${bi(`← ${REGIONS[at - 1].name}`, `← ${REGIONS[at - 1].nameEs}`)}</a>` : ''}
      ${REGIONS[at + 1] ? `<a class="ms-btn ms-btn--quiet" href="${link({ region: REGIONS[at + 1].id })}">${bi(`${REGIONS[at + 1].name} →`, `${REGIONS[at + 1].nameEs} →`)}</a>` : ''}</nav>`;
  const inputs = [...root.querySelectorAll('.mw-toy input')];
  const draw = () => {
    const values = Object.fromEntries(inputs.map((i) => [i.name, Number(i.value)]));
    for (const [id, v] of Object.entries(values)) root.querySelector(`[data-out="${id}"]`).textContent = String(v).replace('-', '−');
    const out = toy.view(values);
    root.querySelector('[data-toy-figure]').innerHTML = figure(out.spec);
    root.querySelector('[data-toy-say]').innerHTML = bi(...out.say);
  };
  inputs.forEach((i) => i.addEventListener('input', draw));
  draw();
}

async function start() {
  try {
    const [lessons, misc] = await Promise.all([lessonInfo(), reference()]);
    const known = LESSON_ORDER.filter((id) => lessons.has(id));
    const evidence = allEvidence(board ? null : storage, known);
    const chosen = regionById(query().get('region'));
    const picked = (query().get('path') || '').split(',').filter((id) => lessons.has(id) && regionOf(id));
    if (chosen) region(chosen, lessons, evidence);
    else if (picked.length) path(lessons, evidence, picked);
    else home(lessons, evidence, misc.traps);
  } catch (error) {
    console.error(error);
    loadError(root, start);
  }
}
document.body.classList.toggle('mw-board', board);
mountLanguage(document.getElementById('ms-lang'));
start();
