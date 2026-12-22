// The investigation page: a finder (by unit or lesson) and the five-part player. Every part saves on this device.
import { bi, esc, renderItem } from '../math-studio/items.mjs';
import { keywordEvidence } from '../math-studio/core.mjs';
import { figure, getJson, lessonInfo, reference } from '../math-world/common.mjs';
import { checkTyped, findCard, questionCard } from './cards.mjs';
import { createStore, KEY, summarize } from './store.mjs';

const UNITS = [2, 3, 4, 5, 6, 7, 8, 9];
const UNIT_NAMES = {
  2: ['Statistics', 'Estadística'],
  3: ['Ratios and rates', 'Razones y tasas'],
  4: ['Percents', 'Porcentajes'],
  5: ['Area, surface area and volume', 'Área, área total y volumen'],
  6: ['Expressions and fractions', 'Expresiones y fracciones'],
  7: ['Integers and the coordinate plane', 'Enteros y el plano de coordenadas'],
  8: ['Equations and inequalities', 'Ecuaciones y desigualdades'],
  9: ['Two-variable relationships', 'Relaciones de dos variables'],
};
const BASE = '/curriculum/almost-right-lab/investigate/';
const LANG_KEY = 'ewl:math-studio:lang';
const root = document.getElementById('ar-root');
const storage = (() => {
  try {
    localStorage.getItem(LANG_KEY);
    return localStorage;
  } catch {
    return null;
  }
})();
const store = createStore(storage);

// ---- Data -------------------------------------------------------------------------------------------------------------
const cache = new Map();
const unitItems = async (unit) => {
  if (!cache.has(unit)) cache.set(unit, (await getJson(`/data/math-investigations/unit-${unit}.json`)).items);
  return cache.get(unit);
};

// ---- Language and save notice ------------------------------------------------------------------------------------------
const langBtn = document.getElementById('ms-lang');
let lang = (storage && storage.getItem(LANG_KEY)) || 'en';
const applyLang = () => {
  document.body.classList.toggle('ms-es', lang === 'es');
  langBtn.setAttribute('aria-pressed', String(lang === 'es'));
};
langBtn.addEventListener('click', () => {
  lang = lang === 'es' ? 'en' : 'es';
  try {
    storage?.setItem(LANG_KEY, lang);
  } catch {
    /* preference only */
  }
  applyLang();
});
applyLang();
const savedNote = document.getElementById('ms-saved');
const showSaveState = () => {
  if (store.status === 'blocked' || store.status === 'newer')
    savedNote.innerHTML = bi('Saving is off on this device. Your work stays until you close the page.', 'No se puede guardar en este dispositivo. Tu trabajo se queda hasta que cierres la página.');
  else savedNote.innerHTML = bi('Your work saves on this device.', 'Tu trabajo se guarda en este dispositivo.');
};
showSaveState();

const setHead = (eyebrow, title) => {
  document.getElementById('ar-eyebrow').innerHTML = eyebrow;
  document.getElementById('ar-title').innerHTML = title;
};
const mark = (s) =>
  s.complete
    ? `<span class="ms-card__status">✓ ${bi('Done', 'Hecho')}</span>`
    : s.started
      ? `<span class="ms-card__status ar-open">${bi('Started', 'Empezado')}</span>`
      : '';
const card = (item) =>
  `<li><a class="ms-card ar-card" href="${BASE}?id=${esc(item.id)}"><span class="ms-card__id">${bi(`Lesson ${item.lesson}`, `Lección ${item.lesson}`)}</span><strong>${bi(item.title, item.titleEs)}</strong>${item.level === 2 ? `<span class="ar-stretch">${bi('Stretch', 'Reto')}</span>` : ''}${mark(summarize(store.get(item.id)))}</a></li>`;

// ---- Finder ------------------------------------------------------------------------------------------------------------
async function finder(unit, lesson) {
  const [items, lessons] = await Promise.all([unitItems(unit), lessonInfo()]);
  const shown = lesson ? items.filter((i) => i.lesson === lesson) : items;
  const name = UNIT_NAMES[unit];
  setHead(
    bi(`Unit ${unit} · ${name[0]}`, `Unidad ${unit} · ${name[1]}`),
    lesson ? bi(`Investigations for lesson ${lesson.replace('-', '\u2011')}`, `Investigaciones de la lección ${lesson.replace('-', '\u2011')}`) : bi('Mistake investigations', 'Investigaciones de errores'),
  );
  const groups = [...new Set(shown.map((i) => i.lesson))].sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]));
  root.innerHTML = `<p class="ar-lede">${bi('A made-up student almost gets it right. Find the first step that goes wrong, repair it, and use the idea somewhere new.', 'Un estudiante inventado casi lo resuelve bien. Encuentra el primer paso que falla, arréglalo y usa la idea en una situación nueva.')}</p>
    <nav class="ar-units" aria-label="Units / Unidades">${UNITS.map((u) => `<a class="ms-btn${u === unit ? '' : ' ms-btn--quiet'}" href="${BASE}?unit=${u}"${u === unit ? ' aria-current="page"' : ''}>${bi(`Unit ${u}`, `Unidad ${u}`)}</a>`).join('')}</nav>
    ${lesson ? `<p><a href="${BASE}?unit=${unit}">${bi(`All of Unit ${unit}`, `Toda la unidad ${unit}`)}</a></p>` : ''}
    ${groups.length ? '' : `<p>${bi('There are no investigations for this lesson yet.', 'Todavía no hay investigaciones para esta lección.')}</p>`}
    ${groups.map((l) => `<section class="ar-lesson"><h2>${esc(l)} · ${esc(lessons.get(l)?.title || '')}</h2><ul class="ms-cards">${shown.filter((i) => i.lesson === l).map(card).join('')}</ul></section>`).join('')}`;
}

// ---- Player -------------------------------------------------------------------------------------------------------------
function whatHappened(item, trap) {
  return `<div class="ar-trap"><h3>${bi(trap.name, trap.nameEs)}</h3><p>${bi(trap.desc || '', trap.descEs)}</p></div>
    <p>${bi(item.why, item.whyEs)}</p>
    <p class="ar-fixed"><strong>${bi('Correct work:', 'Trabajo correcto:')}</strong> ${bi(item.fixed, item.fixedEs)}</p>
    ${figure(item.model)}<p class="ar-note">${bi(item.modelNote, item.modelNoteEs)}</p>`;
}

async function play(item) {
  const unit = Number(item.lesson.split('-')[0]);
  const [items, lessons, misc] = await Promise.all([unitItems(unit), lessonInfo(), reference()]);
  const trap = misc.traps[item.trap] || { name: '', desc: '' };
  const lesson = lessons.get(item.lesson);
  const at = items.findIndex((i) => i.id === item.id);
  const next = items[at + 1];
  setHead(bi(`Lesson ${item.lesson} · ${lesson?.title || ''}`, `Lección ${item.lesson}`), bi(item.title, item.titleEs));
  const part = (id, n, en, es, inner, extra = '') =>
    `<section class="ar-part${extra}" id="ar-${id}" aria-labelledby="ar-h-${id}"><h2 id="ar-h-${id}"><span class="ar-n" aria-hidden="true">${n}</span>${bi(en, es)}</h2>${inner}</section>`;
  root.innerHTML = `<section class="ar-problem" aria-labelledby="ar-h-problem"><h2 id="ar-h-problem">${bi('The problem', 'El problema')}</h2><p class="ar-problem__text">${bi(item.problem, item.problemEs)}</p>${figure(item.figure)}<p class="ar-note">${bi(`${item.who} is a made-up student. ${item.who}’s answer: ${item.studentAnswer}`, `${item.who} es un estudiante inventado. Su respuesta: ${item.studentAnswerEs || item.studentAnswer}`)}</p></section>
    <p class="ar-progress" id="ar-progress" role="status"></p>
    ${part('find', 1, 'Find the first mistake', 'Encuentra el primer error', '<div data-card="find"></div>')}
    <div class="ar-row"><button type="button" class="ms-btn ms-btn--quiet" id="ar-all">${bi('Show all the parts', 'Mostrar todas las partes')}</button></div>
    ${part('why', 2, 'What happened', 'Qué pasó', whatHappened(item, trap), ' ar-later')}
    ${part('repair', 3, 'Repair it', 'Arréglalo', '<div data-card="repair"></div>', ' ar-later')}
    ${part(
      'explain',
      4,
      'Explain it',
      'Explícalo',
      `<label for="ar-text" class="ar-prompt">${bi(item.explain.prompt, item.explain.promptEs)}</label>
       <p class="ar-frame">${bi(item.explain.frame, item.explain.frameEs)}</p>
       <p class="ar-words"><strong>${bi('Words you can use:', 'Palabras que puedes usar:')}</strong> ${item.explain.words.map((w, i) => `<span>${bi(w, item.explain.wordsEs[i])}</span>`).join(' ')}</p>
       <textarea id="ar-text" rows="4" maxlength="1200"></textarea>
       <p class="ar-note" id="ar-used" role="status"></p>`,
      ' ar-later',
    )}
    ${part('transfer', 5, 'Try a new situation', 'Prueba una situación nueva', '<div data-card="transfer"></div>', ' ar-later')}
    <nav class="ar-row ar-next" aria-label="More / Más">
      ${next ? `<a class="ms-btn" href="${BASE}?id=${esc(next.id)}">${bi('Next investigation', 'Siguiente investigación')}</a>` : ''}
      <a class="ms-btn ms-btn--quiet" href="${BASE}?unit=${unit}">${bi(`All of Unit ${unit}`, `Toda la unidad ${unit}`)}</a>
      ${lesson ? `<a class="ms-btn ms-btn--quiet" href="${esc(lesson.route)}">${bi('Learning Lab for this lesson', 'Laboratorio de esta lección')}</a>` : ''}
      <button type="button" class="ms-btn ms-btn--link" id="ar-reset">${bi('Start this one over', 'Empezar de nuevo')}</button>
    </nav>`;

  const $ = (s) => root.querySelector(s);
  const save = (patch) => {
    store.put(item.id, { ...patch, trap: item.trap, lesson: item.lesson });
    showSaveState();
  };
  const refresh = () => {
    const s = summarize(store.get(item.id));
    const reveal = s.found || root.dataset.all === 'true';
    root.querySelectorAll('.ar-later').forEach((el) => {
      el.hidden = !reveal;
    });
    $('#ar-all').hidden = reveal;
    $('#ar-progress').innerHTML = [
      [s.found, 'Find', 'Encontrar'],
      [s.repaired, 'Repair', 'Arreglar'],
      [s.explained, 'Explain', 'Explicar'],
      [s.transferred, 'New situation', 'Situación nueva'],
    ]
      .map(([done, en, es]) => `<span class="${done ? 'is-done' : ''}">${done ? '✓' : '○'} ${bi(en, es)}<span class="sr-only">${done ? ' done' : ' not done'}</span></span>`)
      .join('');
  };
  root.dataset.all = 'false';

  // After a wrong pick, say why that step is not the first mistake. say() clears the box on every new check.
  const whyNot = (host, rec) => {
    const fb = host.querySelector('.ms-feedback');
    const i = rec.response;
    if (rec.result || !item.stepHelp[i] || !fb?.classList.contains('ms-no') || fb.querySelector('.ar-why-not')) return;
    fb.insertAdjacentHTML('beforeend', `<p class="ar-why-not">${bi(item.stepHelp[i], item.stepHelpEs[i])}</p>`);
  };
  const mount = (key, cardData, extra = {}) => {
    const host = $(`[data-card="${key}"]`);
    renderItem(host, cardData, {
      rec: store.get(item.id)[key],
      saveDraft: true,
      check: checkTyped,
      ...extra,
      onChange: (rec) => {
        save({ [key]: rec });
        if (key === 'find') whyNot(host, rec);
        refresh();
      },
    });
    return host;
  };
  const findHost = mount('find', findCard(item));
  findHost.querySelector('legend').innerHTML = bi('Which step is the first mistake?', '¿Cuál es el primer paso con error?');
  // A bare step number reads the same in both languages.
  findHost.querySelectorAll('.ms-choice strong').forEach((el, i) => {
    el.className = 'ar-stepn';
    el.innerHTML = `<span class="sr-only">Step / Paso </span>${i + 1}`;
  });
  mount('repair', questionCard(item.repair, `${item.id}:repair`, figure));
  mount('transfer', questionCard(item.transfer, `${item.id}:transfer`, figure), { independentOnly: true });

  const text = $('#ar-text');
  const used = () => {
    const words = keywordEvidence(text.value, [...item.explain.words, ...item.explain.wordsEs]).used;
    $('#ar-used').innerHTML = words.length
      ? bi(`You used: ${words.join(', ')}. Read it aloud. Does it say why?`, `Usaste: ${words.join(', ')}. Léelo en voz alta. ¿Dice por qué?`)
      : bi('Saved as you type. Nothing is graded or sent.', 'Se guarda mientras escribes. Nada se califica ni se envía.');
  };
  text.value = store.get(item.id).explain || '';
  used();
  text.addEventListener('input', () => {
    save({ explain: text.value });
    used();
    refresh();
  });
  $('#ar-all').addEventListener('click', () => {
    root.dataset.all = 'true';
    refresh();
    $('#ar-h-why').scrollIntoView({ block: 'start' });
  });
  const reset = $('#ar-reset');
  reset.addEventListener('click', () => {
    if (reset.dataset.sure !== 'true') {
      reset.dataset.sure = 'true';
      reset.innerHTML = bi('Press again to erase your work here', 'Presiona otra vez para borrar tu trabajo aquí');
      return;
    }
    save({ find: null, repair: null, transfer: null, explain: '' });
    play(item);
  });
  refresh();
}

// ---- Router -------------------------------------------------------------------------------------------------------------
async function route() {
  const q = new URLSearchParams(location.search);
  const id = q.get('id') || '';
  const lesson = q.get('lesson') || (id.match(/^(\d+-\d+)-[a-c]$/) || [])[1] || '';
  const asked = Number(lesson.split('-')[0] || q.get('unit'));
  const unit = UNITS.includes(asked) ? asked : 2;
  try {
    if (id) {
      const item = UNITS.includes(asked) ? (await unitItems(unit)).find((i) => i.id === id) : null;
      if (item) return await play(item);
      setHead(bi('Mistake investigations', 'Investigaciones de errores'), bi('We could not find that investigation', 'No encontramos esa investigación'));
      root.innerHTML = `<p><a class="ms-btn" href="${BASE}">${bi('See all investigations', 'Ver todas las investigaciones')}</a></p>`;
      return;
    }
    await finder(unit, /^\d+-\d+$/.test(lesson) && UNITS.includes(asked) ? lesson : '');
  } catch (error) {
    console.error(error);
    setHead(bi('Mistake investigations', 'Investigaciones de errores'), bi('This page did not load', 'Esta página no cargó'));
    root.innerHTML = `<p>${bi('Check your connection and try again. Your saved work is still on this device.', 'Revisa tu conexión y vuelve a intentarlo. Tu trabajo guardado sigue en este dispositivo.')}</p><button type="button" class="ms-btn" id="ar-retry">${bi('Try again', 'Volver a intentar')}</button>`;
    document.getElementById('ar-retry').addEventListener('click', route);
  }
}
addEventListener('storage', (e) => {
  if (e.key === KEY) store.refresh();
});
route();
