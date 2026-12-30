// Phone legibility for the lesson pictures. An SVG drawn 560 units wide shrinks its labels to about 6px in a 300px
// column. Labels grow until they read at MIN px, but never into each other or off the picture; a picture that still
// cannot reach FLOOR px keeps that size and scrolls sideways inside its own box.
const MIN = 10;
const FLOOR = 9;

const boxes = (texts) => texts.map((t) => t.getBoundingClientRect());
const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5;

/** Keys of the label pairs that touch, plus labels past the picture's edge. */
function clashes(svg, texts) {
  const list = boxes(texts), frame = svg.getBoundingClientRect(), out = new Set();
  list.forEach((a, i) => {
    if (a.left < frame.left - 1 || a.right > frame.right + 1) out.add(`edge${i}`);
    for (let j = i + 1; j < list.length; j++) if (hit(a, list[j])) out.add(`${i}:${j}`);
  });
  return out;
}

function fit(svg) {
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim());
  texts.forEach((t) => { if (t.dataset.fit !== undefined) t.style.fontSize = t.dataset.fit; });
  svg.style.minWidth = '';
  const vb = svg.viewBox.baseVal, width = svg.getBoundingClientRect().width;
  if (!texts.length || !vb?.width || !width) return;
  const sizes = texts.map((t) => { t.dataset.fit = t.style.fontSize; return parseFloat(getComputedStyle(t).fontSize); });
  const smallest = Math.min(...sizes);
  const k = width / vb.width;
  if (smallest * k >= FLOOR) return;
  const before = clashes(svg, texts);
  const grow = (px) => texts.forEach((t, i) => { t.style.fontSize = `${Math.max(sizes[i], px / k)}px`; });
  for (let px = MIN; px > smallest * k; px -= 0.5) {
    grow(px);
    if ([...clashes(svg, texts)].every((key) => before.has(key))) {
      if (px >= FLOOR) return;
      break;
    }
    texts.forEach((t) => { t.style.fontSize = t.dataset.fit; });
  }
  const got = Math.min(...texts.map((t) => parseFloat(getComputedStyle(t).fontSize)));
  svg.style.minWidth = `${Math.ceil((vb.width * FLOOR) / got)}px`;
  const box = svg.parentElement;
  box.classList.add('vis-scroll');
  // The part off screen has to be reachable from the keyboard too.
  if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;
}

export function fitPictures(root = document) {
  const seen = new WeakMap();
  const watcher = new ResizeObserver((entries) => entries.forEach(({ target }) => {
    const width = Math.round(target.clientWidth);
    if (!width || seen.get(target) === width) return;
    seen.set(target, width);
    const svg = target.querySelector(':scope > svg.sgf-svg');
    if (svg) requestAnimationFrame(() => fit(svg));
  }));
  root.querySelectorAll('svg.sgf-svg').forEach((svg) => watcher.observe(svg.parentElement));
  // Widths measured before the web font arrives are wrong; measure once more when it has.
  document.fonts?.ready.then(() => root.querySelectorAll('svg.sgf-svg').forEach((svg) => { if (svg.getBoundingClientRect().width) fit(svg); }));
}
