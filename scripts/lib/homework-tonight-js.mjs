/**
 * Tonight flow, page runtime (the UI half; the rules are engine/core/tonight/tonight.js, inlined ahead of this by
 * scripts/lib/homework-tonight.mjs, so there is one implementation). Plain ES5 style like the rest of the page.
 *
 * It adds no problem and no answer. The page's own time chooser picks which authored problems are active
 * (setHomeworkRoute in the core bundle); this runtime shows those problems ONE at a time, in place, by hiding
 * everything that is not on the path to the current card. Nothing is moved or cloned, so answer checking, hints,
 * the scratchpad, saved progress and print keep working exactly as on the long page. Everything stays on this
 * device: no request is made here at all.
 */
export const TONIGHT_RUNTIME_JS = String.raw`
var body = document.body;
var S = { view: 'home', cards: [], i: 0, minutes: '5', printing: false };
var UI = {};
var OFF = 'data-tn-off';

function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function mode() {
  var c = body.classList;
  return c.contains('lang-mode-es') ? 'es' : c.contains('lang-mode-bilingual') ? 'bilingual' : 'en';
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pair(key, vars) {
  var s = TONIGHT_STRINGS[key];
  return '<span class="lang-en">' + esc(fill(s[0], vars)) + '</span><span class="lang-es" lang="es">' + esc(fill(s[1], vars)) + '</span>';
}
function plain(key, vars) {
  var s = TONIGHT_STRINGS[key];
  return fill(mode() === 'es' ? s[1] : s[0], vars);
}
function setAria(node, key, vars) {
  var s = TONIGHT_STRINGS[key];
  node.setAttribute('data-aria-en', fill(s[0], vars));
  node.setAttribute('data-aria-es', fill(s[1], vars));
  node.setAttribute('aria-label', plain(key, vars));
}
function make(tag, cls, html) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}
function announce(text, lang) {
  UI.live.setAttribute('lang', lang || (mode() === 'es' ? 'es' : 'en'));
  UI.live.textContent = '';
  window.setTimeout(function () { UI.live.textContent = text; }, 30);
}
function reducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---- the page's own state, read not copied ----------------------------------------------------------------- */
function heroEl() { return document.querySelector('.hw-hero'); }
function activeProblems() {
  if (typeof window.fpGetAllActiveProblems === 'function') return window.fpGetAllActiveProblems();
  var panel = document.getElementById('hw_panel_check');
  if (!panel) return [];
  return Array.prototype.filter.call(panel.querySelectorAll('.problem-section'), function (p) { return !p.hidden; });
}
function finished(card) { return card.classList.contains('correct') || card.classList.contains('reviewed'); }
function minutesNow() { return body.dataset.familyPracticeMinutes || '5'; }
function quickPath() {
  var path = 'quick';
  try { path = window.localStorage.getItem(window.familyPathStorageKey()) || 'quick'; } catch (e) {}
  return path === 'quick';
}
function canShowAll() {
  var o = document.getElementById('hw_quick_optional');
  return Boolean(o && !o.hidden);
}

/* ---- single focus: hide everything not on the path to what is shown ------------------------------------------ */
function markable(c) {
  var tag = c.tagName;
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'TEMPLATE' || tag === 'NOSCRIPT' || tag === 'DIALOG') return false;
  if (c.hidden || c.classList.contains('hw-tn-ui') || c.classList.contains('hw-skip') || c.classList.contains('hw-sr-only')) return false;
  if (c.getAttribute('role') === 'dialog' || c.hasAttribute('aria-live')) return false;
  var id = c.id;
  return !(id === 'hw_toast' || id === 'hw_toast_live' || id === 'mathpad_fab' || id === 'math_keypad');
}
function unmark() {
  Array.prototype.forEach.call(document.querySelectorAll('[' + OFF + ']'), function (n) { n.removeAttribute(OFF); });
}
function markPath(targets) {
  unmark();
  var keep = [];
  var ancestors = [body];
  targets.forEach(function (t) {
    for (var e = t; e && e !== document.documentElement; e = e.parentElement) {
      if (keep.indexOf(e) < 0) keep.push(e);
      if (e !== t && ancestors.indexOf(e) < 0) ancestors.push(e);
    }
  });
  ancestors.forEach(function (a) {
    Array.prototype.forEach.call(a.children, function (c) {
      if (keep.indexOf(c) < 0 && markable(c)) c.setAttribute(OFF, '');
    });
  });
}
function targets() {
  if (S.view === 'home') return [heroEl(), UI.homeRow];
  if (S.view === 'done') return [UI.done];
  if (S.view === 'flow') return [S.cards[S.i]];
  return [];
}
function refreshPath() {
  if (S.view === 'whole') return unmark();
  markPath(targets().filter(Boolean));
}

/* ---- phrases that peek at the other language ----------------------------------------------------------------- */
function clearPeeks(root) {
  if (root) { root.removeAttribute('data-tn-peek'); root.removeAttribute('data-tn-peek-all'); }
  Array.prototype.forEach.call((root || document).querySelectorAll('[data-tn-peek],[data-tn-peek-all]'), function (n) {
    n.removeAttribute('data-tn-peek');
    n.removeAttribute('data-tn-peek-all');
  });
  Array.prototype.forEach.call((root || document).querySelectorAll('[data-tn-phrase][aria-expanded]'), function (n) {
    n.setAttribute('aria-expanded', 'false');
  });
  if (UI.peekBtn) UI.peekBtn.setAttribute('aria-pressed', 'false');
}
function inControl(n) {
  return Boolean(n.closest('button, a, summary, label, input, select, textarea, [role="button"], [data-act]'));
}
function decorate(card) {
  Array.prototype.forEach.call(card.querySelectorAll('[data-tn-phrase]'), function (n) {
    n.removeAttribute('data-tn-phrase');
    n.removeAttribute('tabindex');
    n.removeAttribute('role');
    n.removeAttribute('aria-expanded');
  });
  var m = mode();
  var want = peekTarget(m) === 'es' ? 'lang-en' : peekTarget(m) === 'en' ? 'lang-es' : '';
  if (!want) return;
  Array.prototype.forEach.call(card.querySelectorAll('.' + want), function (n) {
    if (inControl(n) || n.querySelector('button, a, input, select, textarea, [tabindex]') || !n.textContent.replace(/\s+/g, '')) return;
    var parent = n.parentNode;
    if (!parent || !parent.querySelector(':scope > .' + (want === 'lang-en' ? 'lang-es' : 'lang-en'))) return;
    n.setAttribute('data-tn-phrase', '');
    n.setAttribute('tabindex', '0');
    n.setAttribute('role', 'button');
    n.setAttribute('aria-expanded', parent.hasAttribute('data-tn-peek') ? 'true' : 'false');
  });
}
function peekPhrase(phrase) {
  var parent = phrase.parentNode;
  var other = parent.querySelector(':scope > .' + (phrase.classList.contains('lang-en') ? 'lang-es' : 'lang-en'));
  if (!other) return;
  if (parent.hasAttribute('data-tn-peek')) {
    parent.removeAttribute('data-tn-peek');
    phrase.setAttribute('aria-expanded', 'false');
    return;
  }
  parent.setAttribute('data-tn-peek', '');
  phrase.setAttribute('aria-expanded', 'true');
  var lang = phrase.classList.contains('lang-en') ? 'es' : 'en';
  announce(fill(TONIGHT_STRINGS.peek_shown[lang === 'es' ? 1 : 0], { name: TONIGHT_STRINGS['peek_name_' + lang][lang === 'es' ? 1 : 0], text: other.textContent.trim() }), lang);
}
function peekWholeCard() {
  var card = S.cards[S.i];
  var target = peekTarget(mode());
  if (!card || !target) return;
  var on = !card.hasAttribute('data-tn-peek-all');
  clearPeeks(card);
  if (on) card.setAttribute('data-tn-peek-all', '');
  UI.peekBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (!on) return;
  var stem = card.querySelector('.problem-stem .lang-' + target);
  announce(fill(TONIGHT_STRINGS.peek_shown[target === 'es' ? 1 : 0], { name: TONIGHT_STRINGS['peek_name_' + target][target === 'es' ? 1 : 0], text: stem ? stem.textContent.trim() : '' }), target);
}

/* ---- chrome ------------------------------------------------------------------------------------------------- */
function ringSvg() {
  var c = ringCircumference();
  return '<svg class="hw-tn-ring" viewBox="0 0 48 48" role="img" focusable="false">' +
    '<circle class="hw-tn-ring__track" cx="24" cy="24" r="' + RING_RADIUS + '" fill="none" stroke-width="5"></circle>' +
    '<circle class="hw-tn-ring__arc" cx="24" cy="24" r="' + RING_RADIUS + '" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + c.toFixed(3) + '" stroke-dashoffset="' + c.toFixed(3) + '" transform="rotate(-90 24 24)"></circle>' +
    '<text class="hw-tn-ring__n" x="24" y="29" text-anchor="middle"></text></svg>';
}
function langButtons() {
  var items = [['en', 'lang_en', 'lang_en_short'], ['es', 'lang_es', 'lang_es_short'], ['bilingual', 'lang_both', 'lang_both_short']];
  return items.map(function (it) {
    var s = TONIGHT_STRINGS[it[1]];
    return '<button type="button" data-tn="lang" data-tn-mode="' + it[0] + '" aria-pressed="false" data-aria-en="' + esc(s[0]) + '" data-aria-es="' + esc(s[1]) + '" aria-label="' + esc(s[0]) + '"><span aria-hidden="true">' + esc(TONIGHT_STRINGS[it[2]][0]) + '</span></button>';
  }).join('');
}
function moreItems() {
  var items = [
    ['words', 'more_words'], ['play', 'more_games'], ['print', 'more_print'], ['help', 'more_help'], ['extra', 'more_extra'], ['options', 'more_options'], ['whole', 'more_whole']
  ];
  return items.map(function (it) {
    return '<li><button type="button" class="fm-btn fm-btn--block" data-tn="more-go" data-tn-to="' + it[0] + '">' + pair(it[1]) + '</button></li>';
  }).join('');
}
function timeButtons() {
  return TIME_CHOICES.map(function (m) {
    return '<button type="button" class="fm-btn" data-tn="time" data-tn-min="' + m + '" aria-pressed="false">' + pair('minutes', { n: m }) + '</button>';
  }).join('');
}
function build() {
  UI.live = make('div', 'hw-sr-only hw-tn-ui');
  UI.live.setAttribute('role', 'status');
  UI.live.setAttribute('aria-live', 'polite');

  UI.top = make('div', 'hw-tn-ui hw-tn-top', ringSvg() +
    '<div class="hw-tn-lang" role="group" data-aria-en="' + esc(TONIGHT_STRINGS.lang_group[0]) + '" data-aria-es="' + esc(TONIGHT_STRINGS.lang_group[1]) + '" aria-label="' + esc(TONIGHT_STRINGS.lang_group[0]) + '">' + langButtons() + '</div>' +
    '<button type="button" class="fm-btn hw-tn-morebtn" data-tn="more" aria-haspopup="dialog">' + pair('more') + '</button>' +
    '<p class="hw-tn-hint">' + pair('peek_hint') + '</p>');
  UI.top.hidden = true;
  UI.ring = UI.top.querySelector('.hw-tn-ring');
  UI.arc = UI.top.querySelector('.hw-tn-ring__arc');
  UI.ringN = UI.top.querySelector('.hw-tn-ring__n');

  UI.bar = make('div', 'hw-tn-ui hw-tn-bar',
    '<button type="button" class="fm-btn hw-tn-back" data-tn="back">' + pair('back') + '</button>' +
    '<button type="button" class="fm-btn hw-tn-peekbtn" data-tn="peek" aria-pressed="false"><span class="lang-en" aria-hidden="true">ES</span><span class="lang-es" lang="es" aria-hidden="true">EN</span></button>' +
    '<button type="button" class="fm-btn fm-btn--primary hw-tn-next" data-tn="next">' + pair('next') + '</button>');
  UI.bar.hidden = true;
  UI.back = UI.bar.querySelector('.hw-tn-back');
  UI.next = UI.bar.querySelector('.hw-tn-next');
  UI.peekBtn = UI.bar.querySelector('.hw-tn-peekbtn');

  UI.done = make('section', 'hw-tn-ui hw-tn-done',
    '<h2 id="hw-tn-done-title" tabindex="-1">' + pair('done_title') + '</h2><p>' + pair('done_body') + '</p>' +
    '<div class="hw-tn-done__actions"><button type="button" class="fm-btn fm-btn--primary" data-tn="keep">' + pair('done_more') + '</button>' +
    '<button type="button" class="fm-btn" data-tn="home">' + pair('done_home') + '</button></div>');
  UI.done.setAttribute('aria-labelledby', 'hw-tn-done-title');
  UI.done.hidden = true;
  UI.keep = UI.done.querySelector('[data-tn="keep"]');

  UI.homeRow = make('div', 'hw-tn-ui hw-tn-homerow', '<button type="button" class="fm-btn fm-btn--block" data-tn="more" aria-haspopup="dialog">' + pair('home_more') + '</button>');
  UI.homeRow.hidden = true;

  UI.more = make('dialog', 'fm-sheet hw-tn-ui hw-tn-more',
    '<span class="fm-sheet__grab" aria-hidden="true"></span>' +
    '<div class="fm-sheet__head"><h2 id="hw-tn-more-title" class="fm-card__title">' + pair('more_title') + '</h2>' +
    '<button type="button" class="fm-btn fm-btn--icon" data-tn="more-close" data-aria-en="' + esc(TONIGHT_STRINGS.more_close[0]) + '" data-aria-es="' + esc(TONIGHT_STRINGS.more_close[1]) + '" aria-label="' + esc(TONIGHT_STRINGS.more_close[0]) + '"><span aria-hidden="true">&times;</span></button></div>' +
    '<div class="fm-sheet__body"><div class="hw-tn-time" role="group" aria-labelledby="hw-tn-time-q"><p id="hw-tn-time-q">' + pair('more_time') + '</p><div class="hw-tn-time-opts">' + timeButtons() + '</div></div>' +
    '<ul class="hw-tn-more-list">' + moreItems() + '</ul></div>');
  UI.more.setAttribute('aria-labelledby', 'hw-tn-more-title');

  UI.returnBtn = make('button', 'fm-btn fm-btn--primary hw-tn-return', pair('home_more'));
  UI.returnBtn.type = 'button';
  UI.returnBtn.setAttribute('data-tn', 'return');
  UI.returnBtn.hidden = true;
  UI.returnBtn.innerHTML = '<span class="lang-en">Tonight view</span><span class="lang-es" lang="es">Vista de esta noche</span>';

  var hero = heroEl();
  hero.parentNode.insertBefore(UI.homeRow, hero.nextSibling);
  [UI.top, UI.bar, UI.live, UI.more, UI.returnBtn].forEach(function (n) { body.appendChild(n); });
  hero.parentNode.insertBefore(UI.done, UI.homeRow.nextSibling);
}

/* ---- views --------------------------------------------------------------------------------------------------- */
function paintRing() {
  var n = S.cards.length;
  var shown = S.view === 'done' ? n : S.i;
  UI.arc.setAttribute('stroke-dashoffset', String(ringOffset(shown, n)));
  var at = Math.min(S.i + 1, n);
  UI.ringN.textContent = S.view === 'done' ? n + '/' + n : at + '/' + n;
  if (S.view === 'done') setAria(UI.ring, 'done_status');
  else setAria(UI.ring, 'problem_of', { n: at, total: n });
}
function paintLang() {
  var m = mode();
  if (m === S.lang) return;
  S.lang = m;
  Array.prototype.forEach.call(UI.top.querySelectorAll('[data-tn="lang"]'), function (b) {
    b.setAttribute('aria-pressed', b.getAttribute('data-tn-mode') === m ? 'true' : 'false');
  });
  Array.prototype.forEach.call(document.querySelectorAll('.hw-tn-ui [data-aria-en]'), function (n) {
    n.setAttribute('aria-label', m === 'es' ? n.getAttribute('data-aria-es') : n.getAttribute('data-aria-en'));
  });
  setAria(UI.peekBtn, peekTarget(m) === 'en' ? 'peek_to_en' : 'peek_to_es');
  if (S.view === 'flow' && S.cards[S.i]) { clearPeeks(S.cards[S.i]); decorate(S.cards[S.i]); }
  if (S.view !== 'whole' && S.cards.length) paintRing();
}
function paintTime() {
  var m = minutesNow();
  Array.prototype.forEach.call(UI.more.querySelectorAll('[data-tn="time"]'), function (b) {
    b.setAttribute('aria-pressed', b.getAttribute('data-tn-min') === m ? 'true' : 'false');
  });
}
function chrome(view) {
  S.view = view;
  if (view !== 'flow' && S.watch) S.watch.disconnect();
  var flow = view === 'flow' || view === 'done';
  body.classList.toggle('hw-tn-home', view === 'home');
  body.classList.toggle('hw-tn-flow', flow);
  UI.top.hidden = !flow;
  UI.bar.hidden = !flow;
  UI.homeRow.hidden = view !== 'home';
  UI.done.hidden = view !== 'done';
  UI.returnBtn.hidden = view !== 'whole';
  UI.next.hidden = view === 'done';
  UI.peekBtn.hidden = view === 'done';
  UI.keep.hidden = nextStep(minutesNow(), canShowAll()) === null;
  refreshPath();
  window.scrollTo(0, 0);
}
function collect() {
  S.cards = activeProblems();
  S.minutes = minutesNow();
}
function showCard(i, userDriven) {
  var old = S.cards[S.i];
  if (old) clearPeeks(old);
  S.i = Math.max(0, Math.min(i, S.cards.length - 1));
  S.cards.forEach(function (c, k) { c.classList.toggle('is-active-problem', k === S.i); });
  var card = S.cards[S.i];
  var panel = document.getElementById('hw_panel_check');
  if (panel && panel.hidden && typeof window.switchHomeworkTab === 'function') window.switchHomeworkTab('check');
  chrome('flow');
  paintRing();
  decorate(card);
  S.watch.disconnect();
  S.watch.observe(card, { childList: true, subtree: true });
  card.setAttribute('tabindex', '-1');
  card.setAttribute('aria-label', plain('problem_of', { n: S.i + 1, total: S.cards.length }));
  if (userDriven) {
    card.focus({ preventScroll: true });
    announce(plain('problem_of', { n: S.i + 1, total: S.cards.length }));
  }
}
function showDone() {
  S.i = S.cards.length;
  chrome('done');
  paintRing();
  var h = document.getElementById('hw-tn-done-title');
  h.focus({ preventScroll: true });
  announce(plain('done_status'));
}
function showHome() {
  S.cards.forEach(function (c) { c.classList.remove('is-active-problem'); });
  chrome('home');
  paintTime();
}
function startFlow() {
  collect();
  if (!S.cards.length) return leave();
  var open = firstOpenIndex(S.cards.map(finished));
  if (open === -1) showDone();
  else showCard(open, true);
}
function leave() {
  clearPeeks();
  chrome('whole');
  body.classList.remove('hw-tn-home', 'hw-tn-flow');
}
function keepGoing() {
  var step = nextStep(minutesNow(), canShowAll());
  var before = S.cards.length;
  if (step === 'all') {
    body.dataset.quickMore = '1';
    if (typeof window.setHomeworkRoute === 'function') window.setHomeworkRoute('quick', { silent: true, keepTab: true });
  } else if (step && typeof window.selectFamilyPracticeTime === 'function') {
    window.selectFamilyPracticeTime(step);
  }
  collect();
  if (S.cards.length > before) showCard(before, true);
  else showCard(Math.max(0, S.cards.length - 1), true);
}
function openMore() {
  paintTime();
  if (typeof UI.more.showModal === 'function') UI.more.showModal();
  else UI.more.setAttribute('open', '');
}
function closeMore() {
  if (typeof UI.more.close === 'function') UI.more.close();
  else UI.more.removeAttribute('open');
}
function openPageTab(tab) {
  leave();
  if (typeof window.switchHomeworkTab === 'function') window.switchHomeworkTab(tab);
  var panel = document.getElementById('hw_panel_' + tab);
  if (panel) {
    panel.setAttribute('tabindex', '-1');
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
}
function moreGo(to) {
  closeMore();
  if (to === 'words' || to === 'play') return openPageTab(to);
  if (to === 'whole') return leave();
  if (to === 'help') { if (typeof window.toggleHelpDrawer === 'function') window.toggleHelpDrawer(); return; }
  if (to === 'print') { var p = document.querySelector('[data-print-plan]'); if (p) p.click(); return; }
  if (to === 'options') {
    leave();
    var sheet = document.getElementById('hw_more_sheet');
    if (sheet && typeof sheet.showModal === 'function') sheet.showModal();
    return;
  }
  if (to === 'extra') {
    if (S.view === 'flow' || S.view === 'done') return keepGoing();
    var step = nextStep(minutesNow(), canShowAll());
    if (step === 'all') { body.dataset.quickMore = '1'; if (typeof window.setHomeworkRoute === 'function') window.setHomeworkRoute('quick', { silent: true, keepTab: true }); }
    else if (step) window.selectFamilyPracticeTime(step);
  }
}
function chooseTime(m) {
  if (typeof window.selectFamilyPracticeTime !== 'function') return;
  window.selectFamilyPracticeTime(m);
  paintTime();
  closeMore();
  if (S.view === 'flow' || S.view === 'done') { collect(); showCard(0, true); }
}

/* ---- events -------------------------------------------------------------------------------------------------- */
function onClick(event) {
  var t = event.target;
  if (!t || !t.closest) return;
  if (t.closest('#hw_start_button') && S.view === 'home') {
    window.setTimeout(function () {
      if (quickPath()) {
        if (body.dataset.activeTab !== 'check' && typeof window.switchHomeworkTab === 'function') window.switchHomeworkTab('check');
        startFlow();
      } else leave();
    }, 0);
    return;
  }
  var phrase = t.closest('[data-tn-phrase]');
  if (phrase) return peekPhrase(phrase);
  var el = t.closest('[data-tn]');
  if (!el) return;
  var act = el.getAttribute('data-tn');
  if (act === 'next') { if (S.i + 1 >= S.cards.length) showDone(); else showCard(S.i + 1, true); }
  else if (act === 'back') { if (S.view === 'done') showCard(S.cards.length - 1, true); else if (S.i === 0) showHome(); else showCard(S.i - 1, true); }
  else if (act === 'peek') peekWholeCard();
  else if (act === 'lang') { if (typeof window.setLanguageMode === 'function') window.setLanguageMode(el.getAttribute('data-tn-mode')); }
  else if (act === 'more') openMore();
  else if (act === 'more-close') closeMore();
  else if (act === 'more-go') moreGo(el.getAttribute('data-tn-to'));
  else if (act === 'time') chooseTime(el.getAttribute('data-tn-min'));
  else if (act === 'keep') keepGoing();
  else if (act === 'home') showHome();
  else if (act === 'return') { showHome(); }
}
function onKey(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  var phrase = event.target && event.target.closest && event.target.closest('[data-tn-phrase]');
  if (!phrase) return;
  event.preventDefault();
  peekPhrase(phrase);
}

function start() {
  var hero = heroEl();
  if (!hero || !hero.parentNode || !document.getElementById('hw_panel_check')) return;
  build();
  window.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  new MutationObserver(function () { paintLang(); }).observe(body, { attributes: true, attributeFilter: ['class'] });
  S.watch = new MutationObserver(function () {
    if (S.view !== 'flow' || !S.cards[S.i] || S.busy) return;
    S.busy = true;
    window.requestAnimationFrame(function () { S.busy = false; if (S.cards[S.i]) decorate(S.cards[S.i]); });
  });
  window.addEventListener('beforeprint', function () { if (S.view !== 'whole') { S.printing = true; unmark(); } });
  window.addEventListener('afterprint', function () { if (S.printing) { S.printing = false; refreshPath(); } });
  UI.more.addEventListener('click', function (e) { if (e.target === UI.more) closeMore(); });
  collect();
  showHome();
  paintLang();
  document.documentElement.setAttribute('data-tonight', 'on');
  window.EWLTonight = { view: function () { return S.view; }, index: function () { return S.i; }, total: function () { return S.cards.length; } };
}

if (document.readyState === 'complete') start();
else window.addEventListener('load', start);
`;
