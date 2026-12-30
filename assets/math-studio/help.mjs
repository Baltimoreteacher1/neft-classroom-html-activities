// "Help me": one button and one panel, the same place on every stage and level. It holds this lesson's tips, the word bank,
// sentence starters that drop into the writing box, and choices that change the page (bigger text, fewer questions).
import { bi } from './items.mjs';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const KEY = 'ewl:math-studio:help';

export function setupHelp({ onChange }) {
  const button = $('#ms-help-open'), panel = $('#ms-help');
  if (!button || !panel) return { short: () => false };
  let choices = {};
  try { choices = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* preference only */ }
  const apply = () => {
    document.body.classList.toggle('ms-big', Boolean(choices.big));
    $$('[data-help-choice]', panel).forEach((c) => { c.checked = Boolean(choices[c.dataset.helpChoice]); });
  };
  $$('[data-help-choice]', panel).forEach((c) => c.addEventListener('change', () => {
    choices[c.dataset.helpChoice] = c.checked;
    try { localStorage.setItem(KEY, JSON.stringify(choices)); } catch { /* preference only */ }
    apply(); onChange(c.dataset.helpChoice);
  }));

  const toggle = (open) => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) $('h2', panel).focus({ preventScroll: true });
  };
  button.addEventListener('click', () => toggle(panel.hidden));
  $('[data-help-close]', panel).addEventListener('click', () => { toggle(false); button.focus(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && panel.contains(document.activeElement)) { toggle(false); button.focus(); } });
  $('[data-help-read]', panel)?.addEventListener('click', () => { toggle(false); $('.ls-launcher')?.click(); });

  // A sentence starter goes into the writing box the student used last, or the one on screen.
  let box = null;
  document.addEventListener('focusin', (e) => { if (e.target.matches?.('#ms-main textarea')) box = e.target; });
  const seen = (t) => t?.isConnected && t.offsetParent !== null;
  $$('[data-starter]', panel).forEach((b) => b.addEventListener('click', () => {
    const target = seen(box) ? box : $$('.ms-stage:not([hidden]) textarea').find(seen);
    const note = $('[data-starter-note]', panel);
    if (!target) { note.innerHTML = bi('Open a question with a writing box. Then tap a starter.', 'Abre una pregunta con un cuadro para escribir. Luego toca una frase.'); return; }
    const text = $(document.body.classList.contains('ms-es') ? '.t-es' : '.t-en', b)?.textContent || b.textContent;
    target.value = `${target.value.trimEnd()}${target.value.trim() ? ' ' : ''}${text}`;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    note.innerHTML = bi('Added to your writing box.', 'Se agregó a tu cuadro para escribir.');
    target.focus();
  }));
  // The supports button joins the bar. Floating over the page, it covered Check and Next on small screens.
  const dock = () => {
    const launcher = $('body > .ls-launcher');
    if (launcher) button.before(launcher);
    return Boolean(launcher);
  };
  if (!dock()) {
    const wait = new MutationObserver(() => { if (dock()) wait.disconnect(); });
    wait.observe(document.body, { childList: true });
  }
  apply();
  return { short: () => Boolean(choices.short) };
}
