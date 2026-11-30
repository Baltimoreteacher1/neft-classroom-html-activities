/**
 * Misconception Radar page runtime (the UI half; the detection logic is engine/core/radar/radar.js, inlined ahead of
 * this by scripts/lib/homework-radar.mjs, so there is one implementation). Plain ES5 style like the rest of the page.
 *
 * Everything stays on this device: the log lives in localStorage under ewl-radar:v1:<lesson>, and the only requests are
 * GET /api/flags and the lesson's own practice file. Wording is asset-based ("may have", the thinking behind a
 * choice), nothing is scored, there is no timer, and a family can clear what Radar remembers at any time.
 */
export const RADAR_UI_JS = String.raw`
var CFG = window.__HW_RADAR__ || {};
var LESSON = CFG.lesson || '';
var FLAG = 'family_misconception_radar';
var KEY = 'ewl-radar:v1:' + LESSON;
var KEY_DISMISS = KEY + ':dismissed';
var KEY_PREVIEW = 'ewl-radar-preview';
var FULL = {};
Object.keys(RADAR_REGISTRY).forEach(function (t) {
  var r = RADAR_REGISTRY[t];
  FULL[t] = { id: t, label: r.l, labelEs: r.ls, kind: r.k, kindEs: r.ks, ask: r.a, askEs: r.as };
});
var practiceData = null;

function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
function readLog() { try { return normalise(JSON.parse(lsGet(KEY) || '{}')); } catch (e) { return normalise({}); } }
function writeLog(log) { lsSet(KEY, JSON.stringify(log)); }
function readDismissed() { try { return JSON.parse(lsGet(KEY_DISMISS) || '{}') || {}; } catch (e) { return {}; } }

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function bi(tag, cls, en, es) {
  var n = el(tag, cls);
  var a = el('span', 'lang-en', en);
  var b = el('span', 'lang-es', es || en);
  b.setAttribute('lang', 'es');
  n.appendChild(a);
  n.appendChild(b);
  return n;
}
function button(cls, en, es, onClick) {
  var b = el('button', 'btn ' + cls);
  b.type = 'button';
  b.appendChild(bi('span', '', en, es));
  b.addEventListener('click', onClick);
  return b;
}

function injectStyle() {
  if (document.getElementById('hw-radar-style')) return;
  var s = document.createElement('style');
  s.id = 'hw-radar-style';
  s.textContent =
    '.hw-radar-chip,.hw-radar-fb{margin:.5rem 0 0;font-size:var(--fm-fs-sm);color:var(--fm-info-ink)}' +
    '.hw-radar-chip strong{font-weight:var(--fm-fw-bold)}' +
    '.hw-radar-card{margin:1rem 0;padding:1rem;border:1px solid var(--fm-border);border-radius:var(--fm-radius-md);background:var(--fm-info-tint);color:var(--fm-text)}' +
    '.hw-radar-card h3{margin:0 0 .5rem;font-size:var(--fm-fs-lg)}' +
    '.hw-radar-card p{margin:.5rem 0;line-height:var(--fm-lh-body)}' +
    '.hw-radar-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem}' +
    '.hw-radar-actions .btn,.hw-radar-choice{min-height:44px;min-width:44px}' +
    '.hw-radar-choices{display:grid;gap:.5rem;margin:.75rem 0}' +
    '.hw-radar-choice{text-align:start;padding:.5rem .75rem;border:1px solid var(--fm-border-strong);border-radius:var(--fm-radius-sm);background:var(--fm-raised);color:var(--fm-text);font-size:var(--fm-fs-md)}' +
    '.hw-radar-choice[aria-pressed=true]{border-color:var(--fm-accent-ink);background:var(--fm-accent-tint)}' +
    '.hw-radar-choice.is-right{border-color:var(--fm-success-ink);background:var(--fm-success-tint)}' +
    '.hw-radar-quiet{font-size:var(--fm-fs-sm)}';
  document.head.appendChild(s);
}

function snapshotEvent() {
  var log = readLog();
  document.dispatchEvent(new CustomEvent('ewl:radar', { detail: { lesson: LESSON, en: coachSnapshot(log, FULL, 'en'), es: coachSnapshot(log, FULL, 'es') } }));
}

/* ---- the card ------------------------------------------------------------------------------------------ */
function card() {
  var c = document.getElementById('hw-radar-card');
  if (!c) {
    c = el('section', 'hw-radar-card');
    c.id = 'hw-radar-card';
    c.setAttribute('aria-labelledby', 'hw-radar-title');
  }
  return c;
}
function removeCard() {
  var c = document.getElementById('hw-radar-card');
  if (c && c.parentNode) c.parentNode.removeChild(c);
}
function placeCard(c, anchor) {
  var host = (anchor && anchor.closest && anchor.closest('.problem-section, .hw-subcard, .hw-spiral-item')) || anchor;
  if (host && host.parentNode) host.parentNode.insertBefore(c, host.nextSibling);
}
function heading(c, en, es) {
  c.textContent = '';
  var h = bi('h3', '', en, es);
  h.id = 'hw-radar-title';
  h.tabIndex = -1;
  c.appendChild(h);
  return h;
}

function offerPattern(p, anchor) {
  var e = FULL[p.tag];
  var c = card();
  heading(c, 'Radar noticed a pattern', 'El radar notó un patrón');
  c.appendChild(bi('p', 'hw-radar-lead', 'More than one answer looks like this: ' + e.label + '.', 'Más de una respuesta se parece a esto: ' + (e.labelEs || e.label) + '.'));
  c.appendChild(bi('p', '', e.kind, e.kindEs));
  c.appendChild(bi('p', 'hw-radar-quiet', 'A grown-up could ask: ' + e.ask, 'Un adulto podría preguntar: ' + e.askEs));
  var actions = el('div', 'hw-radar-actions');
  actions.appendChild(button('btn-primary', 'Try 3 quick problems', 'Probar 3 problemas rápidos', function () { startPractice(p.tag, anchor); }));
  actions.appendChild(button('btn-outline-primary', 'Not now', 'Ahora no', function () {
    var d = readDismissed(); d[p.tag] = Date.now(); lsSet(KEY_DISMISS, JSON.stringify(d)); removeCard();
  }));
  c.appendChild(actions);
  c.appendChild(clearControl());
  placeCard(c, anchor);
}

function clearControl() {
  var wrap = el('p', 'hw-radar-quiet');
  var b = button('btn-outline-primary', 'Clear what Radar remembers on this device', 'Borrar lo que el radar recuerda en este dispositivo', function () {
    lsDel(KEY); lsDel(KEY_DISMISS); removeCard(); snapshotEvent();
  });
  wrap.appendChild(b);
  wrap.appendChild(bi('span', '', ' It stays on this device and is never sent anywhere.', ' Se queda en este dispositivo y nunca se envía a ningún lugar.'));
  return wrap;
}

/* ---- the mini-practice ---------------------------------------------------------------------------------- */
function loadPractice(cb) {
  if (practiceData) return cb(practiceData);
  fetch(CFG.practice, { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { practiceData = d; cb(d); })
    .catch(function () { cb(null); });
}

function startPractice(tag, anchor) {
  loadPractice(function (data) {
    var c = card();
    if (!data || !data[tag]) {
      heading(c, 'Practice is not available right now', 'La práctica no está disponible ahora');
      placeCard(c, anchor);
      return;
    }
    var log = readLog();
    var done = Number(log.practiced[tag]) || 0;
    var sets = data[tag];
    var set = sets[done % sets.length];
    placeCard(c, anchor);
    runProblem(c, tag, set, 0, anchor);
  });
}

function runProblem(c, tag, set, index, anchor) {
  var p = set[index];
  var h = heading(c, 'Problem ' + (index + 1) + ' of ' + set.length, 'Problema ' + (index + 1) + ' de ' + set.length);
  c.appendChild(bi('p', 'hw-radar-stem', p.s.en, p.s.es));
  var group = el('div', 'hw-radar-choices');
  group.setAttribute('role', 'group');
  var feedback = el('div', 'hw-radar-fb');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  var next = null;
  p.c.forEach(function (ch, i) {
    var b = el('button', 'hw-radar-choice');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.appendChild(bi('span', '', ch[0], ch[1]));
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(group.children, function (g) { g.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      feedback.textContent = '';
      if (ch[3]) {
        b.classList.add('is-right');
        feedback.appendChild(bi('p', '', 'That works. ' + p.x.en, 'Eso funciona. ' + p.x.es));
        if (next) next.hidden = false;
        if (next) next.focus();
      } else {
        var e = ch[2] && FULL[ch[2]];
        if (e) feedback.appendChild(bi('p', '', e.kind, e.kindEs));
        feedback.appendChild(bi('p', 'hw-radar-quiet', 'Try another choice when you are ready.', 'Prueba otra opción cuando quieras.'));
      }
    });
    group.appendChild(b);
  });
  c.appendChild(group);
  c.appendChild(feedback);
  var actions = el('div', 'hw-radar-actions');
  var last = index === set.length - 1;
  next = button('btn-primary', last ? 'Finish' : 'Next problem', last ? 'Terminar' : 'Siguiente problema', function () {
    if (last) finishPractice(c, tag, anchor);
    else { runProblem(c, tag, set, index + 1, anchor); }
  });
  next.hidden = true;
  actions.appendChild(next);
  actions.appendChild(button('btn-outline-primary', 'Stop for now', 'Parar por ahora', function () { removeCard(); }));
  c.appendChild(actions);
  h.focus();
}

function finishPractice(c, tag, anchor) {
  var log = readLog();
  writeLog(recordPracticed(log, tag, (Number(log.practiced[tag]) || 0) + 1));
  var h = heading(c, 'You practiced this idea', 'Practicaron esta idea');
  c.appendChild(bi('p', '', 'Three problems done. Go back to tonight\'s problems, or try three more.', 'Tres problemas listos. Vuelvan a los problemas de esta noche o prueben tres más.'));
  var actions = el('div', 'hw-radar-actions');
  actions.appendChild(button('btn-primary', 'Try 3 more', 'Probar 3 más', function () { startPractice(tag, anchor); }));
  actions.appendChild(button('btn-outline-primary', 'Back to tonight', 'Volver a esta noche', function () { removeCard(); }));
  c.appendChild(actions);
  h.focus();
  snapshotEvent();
}

/* ---- picks --------------------------------------------------------------------------------------------- */
function afterChange(anchor) {
  snapshotEvent();
  var dismissed = readDismissed();
  var found = detectPatterns(readLog(), FULL).patterns.filter(function (p) { return !p.practiced && !dismissed[p.tag]; });
  if (found.length) offerPattern(found[0], anchor);
  else if (!document.querySelector('#hw-radar-card .hw-radar-choices')) removeCard();
}

function showChip(host, tag, fbEn, fbEs) {
  var e = FULL[tag];
  if (!e || !host) return;
  if (host.radarChip && host.radarChip.parentNode) host.radarChip.parentNode.removeChild(host.radarChip);
  var chip = bi('p', 'hw-radar-chip', 'Thinking spotted: ' + e.label + '.', 'Pensamiento detectado: ' + (e.labelEs || e.label) + '.');
  chip.setAttribute('role', 'status');
  if (fbEn) chip.appendChild(bi('span', 'hw-radar-fb', ' ' + fbEn, ' ' + (fbEs || fbEn)));
  host.insertAdjacentElement('afterend', chip);
  host.radarChip = chip;
}

function onWrong(item, tag, anchor, chipHost, fbEn, fbEs) {
  writeLog(recordPick(readLog(), { item: item, tag: tag, t: Date.now() }));
  showChip(chipHost, tag, fbEn, fbEs);
  afterChange(anchor);
}
function onRight(item, anchor) {
  writeLog(recordFixed(readLog(), item));
  afterChange(anchor);
}

function watchProblems() {
  var obs = new MutationObserver(function (list) {
    list.forEach(function (rec) {
      var s = rec.target;
      if (!s.classList || !s.classList.contains('problem-section')) return;
      var box = s.querySelector('.mc-options[data-radar-item]');
      if (!box) return;
      var item = box.getAttribute('data-radar-item');
      if (s.classList.contains('incorrect')) {
        var sel = box.querySelector("input[type='radio']:checked");
        if (!sel) return;
        var tags = []; try { tags = JSON.parse(box.getAttribute('data-radar-tags') || '[]'); } catch (e) {}
        var tag = tags[Number(sel.value)];
        if (!tag || s.getAttribute('data-radar-seen') === 'i' + sel.value) return;
        s.setAttribute('data-radar-seen', 'i' + sel.value);
        onWrong(item, tag, s, box);
      } else if (s.classList.contains('correct')) {
        if (s.getAttribute('data-radar-seen') === 'c') return;
        s.setAttribute('data-radar-seen', 'c');
        onRight(item, s);
      } else {
        s.removeAttribute('data-radar-seen');
      }
    });
  });
  document.querySelectorAll('.problem-section').forEach(function (s) { obs.observe(s, { attributes: true, attributeFilter: ['class'] }); });
}

function watchButtons() {
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button[data-radar-item]');
    if (!b) return;
    var item = b.getAttribute('data-radar-item');
    if (b.getAttribute('data-correct') === '1') return onRight(item, b);
    var tag = b.getAttribute('data-radar-tag');
    if (!tag) return;
    onWrong(item, tag, b, b.parentNode, b.getAttribute('data-radar-fb-en'), b.getAttribute('data-radar-fb-es'));
  });
}

function flagOn(cb) {
  var q = /[?&]radar=(on|off)\b/.exec(window.location.search);
  if (q) { if (q[1] === 'on') lsSet(KEY_PREVIEW, '1'); else lsDel(KEY_PREVIEW); }
  if (lsGet(KEY_PREVIEW) === '1') return cb(true);
  if (typeof fetch !== 'function') return cb(false);
  fetch('/api/flags', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (b) { cb(Boolean(b && b.flags && b.flags[FLAG] === true)); })
    .catch(function () { cb(false); });
}

flagOn(function (on) {
  if (!on) return;
  injectStyle();
  window.EWLRadar = {
    snapshot: function (lang) { return coachSnapshot(readLog(), FULL, lang === 'es' ? 'es' : 'en'); },
    clear: function () { lsDel(KEY); lsDel(KEY_DISMISS); removeCard(); snapshotEvent(); }
  };
  watchProblems();
  watchButtons();
  snapshotEvent();
});
`;
