// Two optional aids in the lab toolbar: hear the directions and questions on the open tab, and open
// the Math Workbench in a new tab. Speech uses voices stored on the device, starts only on a press,
// and reuses the site's reader (math symbols, Spanish lines, word highlight).
// The Workbench link is the plain one on purpose: lessons open a clean Workbench with nothing staged.
// Spanish here is an unreviewed draft.

const PICK = 'h2,h3,h4,p,legend,label,li,summary,figcaption';
// Models, readouts, progress, scores and feedback are not directions or questions.
// A closed section (hints, word bank) stays unread until the student opens it.
const SKIP = '.model-workspace,.model-lens,.model-readout,.model-motion,.model-rive,.bridge-grid,.route-card,.mesh-sync-card,'
  + '.practice-progress,.practice-feedback,.explanation,.predict-score,.predict-result,[role="status"],table,details:not([open]) > :not(summary)';
const WORKBENCH_TABS = ['investigate', 'practice', 'create'];

/** The outermost direction and question elements of a panel, in page order. */
export function readable(panel) {
  const all = [...panel.querySelectorAll(PICK)].filter((el) => !el.closest(SKIP));
  return all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
}

/** Reads a list one element at a time. `speak` starts one, `hush` cuts it off, `changed` repaints. */
export function createReadingQueue(speak, hush, changed) {
  let queue = null; // elements still to read; null when quiet
  const next = () => {
    if (!queue) return;
    const item = queue.shift();
    if (item) return void speak(item);
    queue = null;
    changed();
  };
  return {
    get reading() { return Boolean(queue); },
    start(items) { queue = [...items]; changed(); next(); },
    next,
    stop() {
      const was = queue;
      queue = null;
      if (was) hush(); // cleared first, so the reader's "stopped" signal cannot start the next one
      changed();
    },
  };
}

let active = null;
let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  // Anything that can change what is on screen ends the reading. Answer choices do not.
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('button, a, summary') && !event.target.closest('#read-aloud')) setTimeout(() => active?.refresh(), 0);
  }, true);
  document.addEventListener('change', (event) => { if (event.target.closest?.('select')) active?.refresh(); }, true);
  window.addEventListener('hashchange', () => active?.refresh());
  window.addEventListener('pagehide', () => active?.refresh());
}

export function mountLabSupports({ after, panel, tab, lang }) {
  active?.refresh();
  wire();
  const es = () => lang() === 'es';
  const bench = document.createElement('a');
  Object.assign(bench, { id: 'lab-workbench', className: 'lab-link', href: '/curriculum/math-workbench/', target: '_blank', rel: 'noopener' });
  const button = document.createElement('button');
  Object.assign(button, { id: 'read-aloud', className: 'quiet', type: 'button', hidden: true });
  after.after(button, bench);

  let reader = null;
  const queue = createReadingQueue(
    (element) => reader.read({ root: element, kind: 'direction' }),
    () => reader.stop(),
    () => paint(),
  );
  const paint = () => {
    button.textContent = queue.reading ? (es() ? 'Detener la lectura' : 'Stop reading') : es() ? 'Leer en voz alta' : 'Read aloud';
    button.setAttribute('aria-pressed', String(queue.reading));
    bench.textContent = es() ? 'Math Workbench (pestaña nueva)' : 'Math Workbench (new tab)';
    bench.hidden = !WORKBENCH_TABS.includes(tab());
  };
  if ('speechSynthesis' in window) {
    import('/assets/learning-supports/ls-read-aloud.js').then(({ createReader }) => {
      reader = createReader({
        getPrefs: () => ({ rate: 0.9, offlineVoices: true, readLang: 'auto', calm: matchMedia('(prefers-reduced-motion: reduce)').matches }),
        getLang: () => (es() ? 'es' : 'en'),
        onState: (state) => { if (state === 'idle' || state === 'empty') queue.next(); },
      });
      button.hidden = false;
      button.onclick = () => (queue.reading ? queue.stop() : queue.start(readable(panel())));
    }).catch(() => { /* reading aloud is optional; the lab never depends on it */ });
  }
  paint();
  active = { refresh: () => queue.stop() };
  return active;
}
