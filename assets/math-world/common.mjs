// Shared by the Math World pages: safe storage, the language toggle and lesson data.
import { bi, esc } from '../math-studio/items.mjs';

export { bi, esc };
export const LANG_KEY = 'ewl:math-studio:lang';

export const storage = (() => {
  try {
    localStorage.getItem(LANG_KEY);
    return localStorage;
  } catch {
    return null;
  }
})();
export const remember = (key, value) => {
  try {
    storage?.setItem(key, value);
  } catch {
    /* a preference only */
  }
};
export const recall = (key) => {
  try {
    return storage?.getItem(key) || '';
  } catch {
    return '';
  }
};

export function mountLanguage(button) {
  let lang = recall(LANG_KEY) || 'en';
  const apply = () => {
    document.body.classList.toggle('ms-es', lang === 'es');
    button.setAttribute('aria-pressed', String(lang === 'es'));
  };
  button.addEventListener('click', () => {
    lang = lang === 'es' ? 'en' : 'es';
    remember(LANG_KEY, lang);
    apply();
  });
  apply();
}

export async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}
let referenceData;
/** Lesson links and mix-up names, fetched once. A failed load is tried again next time. */
export function reference() {
  referenceData ||= getJson('/data/math-world/reference.json').catch((error) => {
    referenceData = null;
    throw error;
  });
  return referenceData;
}
export const lessonInfo = async () => new Map((await reference()).lessons.map((l) => [l.id, l]));

/* The shared renderer clips its one-letter default axis labels, so coordinate planes name their axes. */
const named = (spec) => (spec.t === 'coord' ? { xlabel: 'x-axis', ylabel: 'y-axis', ...spec } : spec);
export const figure = (spec) => (spec && window.StudioViz ? `<div class="ar-figure">${window.StudioViz.render(named(spec))}</div>` : '');

export function loadError(root, retry) {
  root.innerHTML = `<p>${bi('This page did not load. Check your connection and try again. Your saved work is still on this device.', 'Esta página no cargó. Revisa tu conexión y vuelve a intentarlo. Tu trabajo guardado sigue en este dispositivo.')}</p><button type="button" class="ms-btn" id="mw-retry">${bi('Try again', 'Volver a intentar')}</button>`;
  root.querySelector('#mw-retry').addEventListener('click', retry);
}
