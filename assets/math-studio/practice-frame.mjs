// The lesson's full practice (Practice Studio), shown as the lab's own Practice stage. The studio keeps its engine, URL
// and saved work (/math/practice-studio/<id>/, and the hand-built Unit 4 pages); here it loads in a frame that grows
// with its content, wears the lab's design (practice-skin.css), follows the lab's language, and reports progress back.
// Nothing here knows any mathematics and nothing here changes a studio's save.

const SKIN = new URL('./practice-skin.css', import.meta.url);
SKIN.search = new URL(import.meta.url).search;
const GIVE_UP_MS = 20000;

/** "3 / 28" -> { done: 3, total: 28 }; anything else -> null. */
export function parseCount(text) {
  const m = /(\d+)\s*\/\s*(\d+)/.exec(String(text || ''));
  return m ? { done: Number(m[1]), total: Number(m[2]) } : null;
}

/** Progress over the sections a student is asked to finish: an optional section never counts against them. */
export function requiredProgress(sections, solved) {
  let done = 0, total = 0;
  sections.forEach((sec, i) => {
    if (sec.optional) return;
    total += sec.items.length;
    done += Math.min(sec.items.length, solved(i + 1));
  });
  return { done, total };
}

/** Which level a link inside the studio points to, or null when it leaves the lesson's practice. */
export function levelForPath(path, urls) {
  const clean = (p) => new URL(p, 'https://x.invalid').pathname.replace(/index\.html$/, '');
  return Object.keys(urls).find((k) => clean(urls[k]) === clean(path)) || null;
}

const WORD_PROBLEMS = 'ewl_word_problems_steps_v1'; // one object for every lesson, entries keyed "<lesson>:<step>"

/**
 * Saved studio work for one lesson, so "Start this lesson over" clears the practice with the rest of the lesson.
 * @param {string[]} keys every key in storage
 * @param {string} lessonId
 * @param {string[]} urls the lesson's studio pages: scratch work and drawings are filed by page path
 */
export function studioSaveKeys(keys, lessonId, urls = []) {
  // 4-1 is the hand-built percent studio, saved under its own name.
  const own = lessonId === '4-1' ? ['neft_percent_clean_', 'neft_percent_challenging_'] : [];
  const starts = [...own, `neft_studio_${lessonId}_`, `neft_u4lab_${lessonId}_`, `neft_u4_${lessonId.replace('-', '')}_`,
    `neft_studio_curiosity_seen_v1_${lessonId}_`, `neft_u4_investigation_v1_${lessonId}_`];
  // The studio's settings record (theme, pathway, stats) is filed by unit and lesson number.
  const whole = [`ewl_u${lessonId.replace('-', '_l')}_v2`];
  for (const url of urls) {
    const path = new URL(url, 'https://x.invalid').pathname.replace(/index\.html$/, '');
    starts.push(`fw:${path}:`, `fw:${path}index.html:`);
    if (path.includes('/unit-4/')) whole.push(`neft_u4_thinking_v1_${path.split('/').filter(Boolean).pop()}`);
  }
  return keys.filter((k) => whole.includes(k) || starts.some((s) => k.startsWith(s)));
}

/** Erase that work, including this lesson's entries in the shared word-problem record. */
export function eraseStudioWork(storage, lessonId, urls) {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
  for (const k of studioSaveKeys(keys, lessonId, urls)) storage.removeItem(k);
  const solved = JSON.parse(storage.getItem(WORD_PROBLEMS) || 'null');
  if (!solved) return;
  const kept = Object.entries(solved).filter(([k]) => !k.startsWith(`${lessonId}:`));
  storage.setItem(WORD_PROBLEMS, JSON.stringify(Object.fromEntries(kept)));
}

/**
 * @param {HTMLElement} host   the panel that holds the frame
 * @param {{ urls: Record<string,string>, title: (level: string) => string, isEs: () => boolean,
 *           onLevel: (level: string) => void,
 *           onProgress: (level: string, p: { done: number, total: number, complete: boolean }) => void }} opts
 */
export function mountStudio(host, opts) {
  const wait = host.querySelector('[data-studio-wait]');
  let frame = null, level = null, stop = () => {};

  const doc = () => { try { return frame?.contentDocument || null; } catch { return null; } };
  const syncLang = () => {
    const d = doc();
    if (d?.body && d.body.classList.contains('show-es') !== opts.isEs()) d.getElementById('toggle-es-btn')?.click();
  };

  function read(d) {
    const api = d.defaultView.StudioRT?.api;
    const banner = d.getElementById('complete-banner');
    const count = api?.sections && api.state
      ? requiredProgress(api.sections, (n) => Object.keys(api.state[`solved${n}`] || {}).filter((k) => !api.state.owed?.[k]).length)
      : parseCount(d.getElementById('header-progress-count')?.textContent);
    if (!count) return null;
    const shown = Boolean(banner && !banner.hidden && d.defaultView.getComputedStyle(banner).display !== 'none');
    return { ...count, complete: shown || (count.total > 0 && count.done >= count.total) };
  }

  function dress(f, lv) {
    const d = f.contentDocument, win = f.contentWindow;
    d.body.classList.add('lab-skin');
    d.body.dataset.embed = '1';
    const undo = [];
    // The frame is as tall as its content, so there is one scrollbar: the lab page's.
    const fit = () => { f.style.height = `${Math.max(320, Math.ceil(d.body.getBoundingClientRect().height))}px`; };
    const ro = new win.ResizeObserver(fit);
    ro.observe(d.body);
    undo.push(() => ro.disconnect());
    // Dialogs and messages in a tall frame would open at the frame's middle, off screen: tell the skin what is in view.
    let timer = 0;
    const view = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const r = f.getBoundingClientRect();
        const top = Math.max(0, -r.top);
        d.documentElement.style.setProperty('--lab-view-top', `${Math.round(top)}px`);
        d.documentElement.style.setProperty('--lab-view-h', `${Math.round(Math.max(280, Math.min(innerHeight, r.bottom) - Math.max(0, r.top)))}px`);
      }, 80);
    };
    addEventListener('scroll', view, { passive: true });
    addEventListener('resize', view);
    undo.push(() => { removeEventListener('scroll', view); removeEventListener('resize', view); clearTimeout(timer); });
    // A link to the other level switches the lab's own tab; any other page opens in the whole window, never in the frame.
    d.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a || e.defaultPrevented || a.target === '_blank' || a.hasAttribute('download') || a.getAttribute('href').startsWith('#')) return;
      const url = new URL(a.href, win.location.href);
      if (!/^https?:$/.test(url.protocol)) return;
      const to = url.origin === location.origin ? levelForPath(url.pathname, opts.urls) : null;
      if (to) { e.preventDefault(); if (to !== lv) opts.onLevel(to); } else a.target = '_top';
    });
    let last = '';
    const report = () => {
      const p = read(d);
      const key = JSON.stringify(p);
      if (!p || key === last) return;
      last = key;
      opts.onProgress(lv, p);
    };
    const mo = new win.MutationObserver(report);
    for (const id of ['header-progress-count', 'complete-banner']) {
      const el = d.getElementById(id);
      if (el) mo.observe(el, { childList: true, characterData: true, subtree: true, attributes: true });
    }
    undo.push(() => mo.disconnect());
    stop = () => undo.forEach((fn) => fn());
    syncLang();
    fit(); view(); report();
  }

  function show(next) {
    if (next === level && frame) { syncLang(); return; }
    stop(); stop = () => {};
    level = next;
    frame?.remove();
    host.dataset.state = 'loading';
    wait.hidden = false;
    const f = document.createElement('iframe');
    f.className = 'ms-studio__frame';
    f.title = opts.title(next);
    const url = opts.urls[next];
    const own = host.parentElement?.querySelector('[data-studio-own]');
    if (own) own.href = url;
    f.src = `${url}${url.includes('?') ? '&' : '?'}embed=1`;
    const open = () => { if (frame !== f) return; host.dataset.state = 'ready'; wait.hidden = true; };
    const giveUp = setTimeout(() => { if (frame === f && host.dataset.state === 'loading') host.dataset.state = 'slow'; }, GIVE_UP_MS);
    f.addEventListener('load', () => {
      if (frame !== f) return;
      clearTimeout(giveUp);
      const d = doc();
      if (!d?.querySelector('.tab-panel')) { host.dataset.state = 'slow'; return; }
      const link = d.createElement('link');
      link.rel = 'stylesheet';
      link.href = SKIN.href;
      const ready = () => { if (frame === f) { dress(f, next); open(); } };
      link.addEventListener('load', ready, { once: true });
      link.addEventListener('error', ready, { once: true });
      d.head.append(link);
    });
    frame = f;
    host.append(f);
  }
  /** Take the frame away; its page writes its last save as it closes. */
  function close() { stop(); stop = () => {}; frame?.remove(); frame = null; }
  return { show, syncLang, close, get level() { return level; } };
}
