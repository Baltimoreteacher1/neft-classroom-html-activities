// Small, honest feedback for the Learning Lab: a burst on a right answer, math keys for touch screens, and the lesson
// picture that takes its colour as the student works. None of it grades, times or scores anything.
import { bi } from './items.mjs';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.comfortCalm === 'on';

/** How far through the lesson the student's own work is, 0 to 1. Opening a stage counts for nothing; work does. */
export function lessonProgress(state, { steps, tasks, checks }) {
  const share = (n, of) => (of > 0 ? Math.min(1, Math.max(0, n / of)) : 0);
  const studio = Object.values(state.practice.studio || {}).map((p) => (p.complete ? 1 : share(p.done, p.total)));
  const lab = Object.values(state.practice.items || {}).filter((r) => r.result).length;
  const parts = [
    share(state.understand.step || 0, steps - 1),
    Math.max(0, ...studio, share(lab, 6)),
    share(Object.values(state.apply.responses || {}).filter((t) => String(t).trim().length >= 15).length, tasks),
    share(Object.values(state.reflect.items || {}).filter((r) => r.result).length, checks),
  ];
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

/** Colour the hero picture from left to right. */
export function paintPicture(host, p) {
  if (!host) return;
  const pct = Math.round(p * 100);
  const before = host.dataset.done;
  host.dataset.done = String(pct);
  host.style.setProperty('--done', `${pct}%`);
  const label = host.querySelector('[data-picture-label]');
  if (label) label.innerHTML = pct >= 100 ? bi('Picture finished!', '¡Dibujo terminado!') : bi(`Your work colors this picture: ${pct}%`, `Tu trabajo colorea este dibujo: ${pct}%`);
  // Finished just now, not finished on an earlier visit.
  if (pct >= 100 && before !== undefined && before !== '100') burst(host);
}

const SHAPES = ['50%', '3px', '50% 50% 50% 0'];
const COLORS = ['#1fa6a2', '#f2c15b', '#f09a72', '#6f9a6b', '#1d3557'];
/** A short burst of paper shapes from `el`. Skipped for reduced motion and calm mode. */
export function burst(el) {
  if (!el || calm() || !el.animate) return;
  const box = document.createElement('span');
  box.className = 'ms-burst';
  box.setAttribute('aria-hidden', 'true');
  el.append(box);
  const n = 14;
  const runs = Array.from({ length: n }, (_, i) => {
    const bit = document.createElement('i');
    bit.style.background = COLORS[i % COLORS.length];
    bit.style.borderRadius = SHAPES[i % SHAPES.length];
    box.append(bit);
    const angle = (i / n) * Math.PI * 2 + (i % 2) * 0.2;
    const far = 46 + (i % 3) * 20;
    const x = Math.cos(angle) * far, y = Math.sin(angle) * far;
    return bit.animate(
      [
        { transform: 'translate(0, 0) scale(0.3)', opacity: 1 },
        { transform: `translate(${x}px, ${y}px) scale(1) rotate(${i * 40}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x * 1.15}px, ${y * 1.15 + 26}px) scale(0.7) rotate(${i * 70}deg)`, opacity: 0 },
      ],
      { duration: 850, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' },
    ).finished;
  });
  Promise.allSettled(runs).then(() => box.remove());
}

const NUMBER_KEYS = [
  ['/', 'Fraction bar / Barra de fracción', '/'],
  ['.', 'Decimal point / Punto decimal', '.'],
  ['-', 'Negative sign / Signo negativo', '−'],
];
const SYMBOL_KEYS = [
  ['+', 'Plus / Más', '+'], ['-', 'Minus / Menos', '−'], ['(', 'Open parenthesis / Abrir paréntesis', '('],
  [')', 'Close parenthesis / Cerrar paréntesis', ')'], ['=', 'Equals / Igual', '='], ['<', 'Less than / Menor que', '&lt;'],
  ['>', 'Greater than / Mayor que', '&gt;'], ['≤', 'At most / Menor o igual', '≤'], ['≥', 'At least / Mayor o igual', '≥'],
];

/** Keys a phone keyboard leaves out or hides. Shown by CSS only where there is a touch screen. */
export const mathKeys = (symbols = false) => `<div class="ms-keys" role="group" aria-label="Math keys / Teclas de matemáticas">${[
  ...(symbols ? SYMBOL_KEYS : NUMBER_KEYS),
  ['back', 'Delete / Borrar', '⌫'],
].map(([k, name, face]) => `<button type="button" data-key="${k}" aria-label="${name}">${face}</button>`).join('')}</div>`;

/** The text and cursor after one key is pressed. */
export function pressKey(value, start, end, key) {
  if (key === 'back') {
    const from = start === end ? Math.max(0, start - 1) : start;
    return { value: value.slice(0, from) + value.slice(end), at: from };
  }
  return { value: value.slice(0, start) + key + value.slice(end), at: start + key.length };
}
export function wireKeys(root, input) {
  root.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => {
    if (input.disabled) return;
    const len = input.value.length;
    const next = pressKey(input.value, input.selectionStart ?? len, input.selectionEnd ?? len, b.dataset.key);
    input.value = next.value;
    input.focus({ preventScroll: true });
    input.setSelectionRange(next.at, next.at);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }));
}
