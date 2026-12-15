// Sketch pad for the activity tools: freehand drawing as vector strokes in an SVG, plus word labels the student can
// place on the picture. The data is small JSON ({ strokes, labels }), so it saves on the device and redraws at any size.
// Labels are real buttons: drag them, or focus one and use the arrow keys (Delete removes it).
import { el } from "./dom.js";

const NS = "http://www.w3.org/2000/svg";
export const PAD_W = 1000;
export const PAD_H = 640;
const MAX_STROKES = 400;
const MAX_POINTS = 1200; // per stroke
const MAX_LABELS = 16;
export const PENS = [
  { id: "ink", en: "Dark blue", es: "Azul oscuro", color: "#17324d" },
  { id: "red", en: "Red", es: "Rojo", color: "#b3321b" },
  { id: "green", en: "Green", es: "Verde", color: "#0b6e4f" },
  { id: "gold", en: "Orange", es: "Anaranjado", color: "#c26a00" },
  { id: "sky", en: "Light blue", es: "Azul claro", color: "#2b7fc4" },
];
const WIDTHS = [7, 18];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const num = (n) => typeof n === "number" && Number.isFinite(n);

/** Saved data from any source, reduced to what this pad can draw. Anything malformed is dropped. */
export function cleanSketch(raw) {
  const strokes = (Array.isArray(raw?.strokes) ? raw.strokes : [])
    .filter((s) => Array.isArray(s?.d) && s.d.length >= 2 && s.d.length % 2 === 0 && s.d.every(num))
    .slice(-MAX_STROKES)
    .map((s) => ({
      c: PENS[s.c] ? s.c : 0,
      w: WIDTHS[s.w] ? s.w : 0,
      d: s.d.slice(0, MAX_POINTS * 2),
    }));
  const labels = (Array.isArray(raw?.labels) ? raw.labels : [])
    .filter((l) => typeof l?.t === "string" && l.t.trim() && num(l.x) && num(l.y))
    .slice(0, MAX_LABELS)
    .map((l) => ({ t: l.t.slice(0, 40), x: clamp(l.x, 0, PAD_W), y: clamp(l.y, 0, PAD_H) }));
  return { strokes, labels };
}
export const sketchEmpty = (s) => !s?.strokes?.length && !s?.labels?.length;

/** Smooth path through the points (quadratic curves between midpoints). A single point draws a dot. */
export function pathOf(d) {
  if (d.length < 4) return `M${d[0]} ${d[1]}l0.1 0`;
  let out = `M${d[0]} ${d[1]}`;
  for (let i = 2; i < d.length - 2; i += 2) {
    const mx = (d[i] + d[i + 2]) / 2;
    const my = (d[i + 1] + d[i + 3]) / 2;
    out += `Q${d[i]} ${d[i + 1]} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `${out}L${d[d.length - 2]} ${d[d.length - 1]}`;
}

function strokeNode(s) {
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", pathOf(s.d));
  p.setAttribute("fill", "none");
  p.setAttribute("stroke", PENS[s.c].color);
  p.setAttribute("stroke-width", String(WIDTHS[s.w]));
  p.setAttribute("stroke-linecap", "round");
  p.setAttribute("stroke-linejoin", "round");
  return p;
}

/** A read-only picture of a sketch (finish card). */
export function sketchPicture(sketch, label) {
  const { strokes, labels } = cleanSketch(sketch);
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${PAD_W} ${PAD_H}`);
  svg.setAttribute("class", "at-paper");
  svg.setAttribute("aria-hidden", "true");
  for (const s of strokes) svg.append(strokeNode(s));
  return el(
    "div",
    {
      class: "at-canvas at-canvas--still",
      role: "img",
      "aria-label": labels.length ? `${label}: ${labels.map((l) => l.t).join(", ")}` : label,
    },
    svg,
    labels.map((l) => {
      const tag = el("span", { class: "at-label", "aria-hidden": "true" }, el("span", null, l.t));
      tag.style.left = `${(l.x / PAD_W) * 100}%`;
      tag.style.top = `${(l.y / PAD_H) * 100}%`;
      return tag;
    }),
  );
}

/** Distance from point p to a stroke, for the eraser. */
function near(s, x, y, reach) {
  for (let i = 0; i < s.d.length; i += 2)
    if (Math.hypot(s.d[i] - x, s.d[i + 1] - y) <= reach + WIDTHS[s.w] / 2) return true;
  return false;
}

/**
 * Editable pad. opts: { value, words: [string], tx(en, es) -> string, onChange(sketch), announce(text) }.
 * Returns { el, value() }.
 */
export function createSketchPad({ value, words = [], tx, onChange, announce }) {
  let { strokes, labels } = cleanSketch(value);
  const undoStack = [];
  let pen = 0;
  let width = 0;
  let erasing = false;

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${PAD_W} ${PAD_H}`);
  svg.setAttribute("class", "at-paper");
  svg.setAttribute("aria-hidden", "true");
  const tags = el("div", { class: "at-tags" });
  const hint = el(
    "p",
    { class: "at-canvas__hint", "aria-hidden": "true" },
    tx("Draw here", "Dibuja aquí"),
  );
  const canvas = el(
    "div",
    {
      class: "at-canvas",
      role: "group",
      "aria-label": tx(
        "Drawing paper. Draw with a finger, pen or mouse. You can also add word labels, or use Notes.",
        "Papel para dibujar. Dibuja con el dedo, un lápiz o el ratón. También puedes poner palabras o usar Notas.",
      ),
    },
    svg,
    hint,
    tags,
  );

  const snapshot = () =>
    undoStack.push({ strokes: [...strokes], labels: labels.map((l) => ({ ...l })) });
  const changed = () => {
    undoBtn.disabled = !undoStack.length;
    clearBtn.disabled = sketchEmpty({ strokes, labels });
    hint.hidden = !clearBtn.disabled;
    onChange?.({ strokes, labels });
  };
  const place = (tag, l) => {
    tag.style.left = `${(l.x / PAD_W) * 100}%`;
    tag.style.top = `${(l.y / PAD_H) * 100}%`;
  };
  const toPad = (e) => {
    const r = svg.getBoundingClientRect();
    return [
      Math.round(clamp(((e.clientX - r.left) / r.width) * PAD_W, 0, PAD_W)),
      Math.round(clamp(((e.clientY - r.top) / r.height) * PAD_H, 0, PAD_H)),
    ];
  };

  function labelNode(l) {
    const tag = el(
      "button",
      {
        type: "button",
        class: "at-label",
        "aria-label": tx(
          `Label: ${l.t}. Arrow keys move it. Delete removes it.`,
          `Palabra: ${l.t}. Muévela con las flechas. Suprimir la quita.`,
        ),
      },
      el("span", null, l.t),
    );
    place(tag, l);
    let drag = null;
    tag.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      drag = e.pointerId;
      if (erasing) return;
      snapshot();
      tag.setPointerCapture?.(drag);
    });
    tag.addEventListener("pointermove", (e) => {
      if (drag !== e.pointerId || erasing) return;
      [l.x, l.y] = toPad(e);
      place(tag, l);
    });
    const drop = (e) => {
      if (drag !== e.pointerId) return;
      drag = null;
      if (erasing) return remove();
      changed();
    };
    tag.addEventListener("pointerup", drop);
    tag.addEventListener("pointercancel", drop);
    const remove = () => {
      snapshot();
      labels = labels.filter((x) => x !== l);
      paint();
      changed();
      announce(tx(`${l.t} removed.`, `Se quitó ${l.t}.`));
      (tags.querySelector("button") || undoBtn).focus({ preventScroll: true });
    };
    tag.addEventListener("keydown", (e) => {
      const step = {
        ArrowLeft: [-30, 0],
        ArrowRight: [30, 0],
        ArrowUp: [0, -30],
        ArrowDown: [0, 30],
      }[e.key];
      if (step) {
        e.preventDefault();
        snapshot();
        l.x = clamp(l.x + step[0], 0, PAD_W);
        l.y = clamp(l.y + step[1], 0, PAD_H);
        place(tag, l);
        changed();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove();
      }
    });
    return tag;
  }
  function paint() {
    svg.replaceChildren(...strokes.map(strokeNode));
    tags.replaceChildren(...labels.map(labelNode));
  }

  // ---- drawing ----
  let live = null; // { id, stroke, node }
  canvas.addEventListener("pointerdown", (e) => {
    if (live || e.button !== 0 || e.target.closest?.(".at-label")) return;
    e.preventDefault();
    const [x, y] = toPad(e);
    svg.setPointerCapture?.(e.pointerId);
    if (erasing) {
      live = { id: e.pointerId, erased: false };
      return erase(x, y);
    }
    if (strokes.length >= MAX_STROKES)
      return announce(
        tx(
          "The page is full. Undo or start over.",
          "La página está llena. Deshaz o empieza de nuevo.",
        ),
      );
    snapshot();
    const stroke = { c: pen, w: width, d: [x, y] };
    strokes.push(stroke);
    const node = strokeNode(stroke);
    svg.append(node);
    hint.hidden = true;
    live = { id: e.pointerId, stroke, node };
  });
  function erase(x, y) {
    const keep = strokes.filter((s) => !near(s, x, y, 18));
    if (keep.length === strokes.length) return;
    if (!live.erased) snapshot();
    live.erased = true;
    strokes = keep;
    svg.replaceChildren(...strokes.map(strokeNode));
  }
  canvas.addEventListener("pointermove", (e) => {
    if (!live || live.id !== e.pointerId) return;
    const [x, y] = toPad(e);
    if (!live.stroke) return erase(x, y);
    const d = live.stroke.d;
    if (d.length >= MAX_POINTS * 2 || Math.hypot(x - d[d.length - 2], y - d[d.length - 1]) < 5)
      return;
    d.push(x, y);
    live.node.setAttribute("d", pathOf(d));
  });
  const lift = (e) => {
    if (!live || live.id !== e.pointerId) return;
    live = null;
    changed();
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);

  // ---- tools ----
  const toolBtn = (label, attrs, ...kids) =>
    el(
      "button",
      { type: "button", class: "at-btn", "aria-label": label, title: label, ...attrs },
      ...kids,
    );
  const pens = PENS.map((p, i) => {
    const dot = el("span", { class: "at-dot", "aria-hidden": "true" });
    dot.style.background = p.color;
    return toolBtn(tx(p.en, p.es), { class: "at-btn at-pen", onclick: () => pick(i) }, dot);
  });
  const thick = toolBtn(
    tx("Thick line", "Línea gruesa"),
    {
      class: "at-btn at-pen",
      onclick: () => {
        width = width ? 0 : 1;
        sync();
      },
    },
    el("span", { class: "at-thick", "aria-hidden": "true" }),
  );
  const eraser = el(
    "button",
    {
      type: "button",
      class: "at-btn",
      onclick: () => {
        erasing = !erasing;
        sync();
      },
    },
    tx("Eraser", "Borrador"),
  );
  const pick = (i) => {
    pen = i;
    erasing = false;
    sync();
  };
  const sync = () => {
    pens.forEach((b, i) => b.setAttribute("aria-pressed", String(!erasing && i === pen)));
    thick.setAttribute("aria-pressed", String(width === 1));
    eraser.setAttribute("aria-pressed", String(erasing));
    canvas.classList.toggle("is-erasing", erasing);
  };
  const undoBtn = el(
    "button",
    {
      type: "button",
      class: "at-btn",
      onclick: () => {
        const last = undoStack.pop();
        if (!last) return;
        ({ strokes, labels } = last);
        paint();
        changed();
      },
    },
    tx("Undo", "Deshacer"),
  );
  const clearBtn = el(
    "button",
    {
      type: "button",
      class: "at-btn",
      onclick: () => {
        snapshot(); // starting over can be undone
        strokes = [];
        labels = [];
        paint();
        changed();
        undoBtn.focus({ preventScroll: true });
        announce(tx("Page cleared. Undo brings it back.", "Página borrada. Deshacer la recupera."));
      },
    },
    tx("Start over", "Empezar de nuevo"),
  );

  const addLabel = (t) => {
    if (labels.length >= MAX_LABELS) return;
    snapshot();
    const n = labels.length;
    labels.push({ t, x: 170 + (n % 4) * 220, y: 70 + (Math.floor(n / 4) % 4) * 130 });
    paint();
    changed();
    announce(
      tx(
        `${t} is on your picture. Drag it to the right place.`,
        `${t} está en tu dibujo. Arrástrala a su lugar.`,
      ),
    );
  };
  const wordRow = words.length
    ? el(
        "details",
        { class: "at-more" },
        el("summary", null, tx("Label my picture", "Poner palabras en mi dibujo")),
        el(
          "div",
          { class: "at-line" },
          words.map((w) =>
            el(
              "button",
              { type: "button", class: "at-btn", lang: "en", onclick: () => addLabel(w) },
              w,
            ),
          ),
        ),
      )
    : null;

  paint();
  sync();
  undoBtn.disabled = true;
  clearBtn.disabled = sketchEmpty({ strokes, labels });
  hint.hidden = !clearBtn.disabled;
  return {
    el: el(
      "div",
      { class: "at-sketch" },
      el(
        "div",
        { class: "at-line", role: "group", "aria-label": tx("Pens", "Lápices") },
        pens,
        thick,
        eraser,
      ),
      canvas,
      el("div", { class: "at-line" }, undoBtn, clearBtn),
      wordRow,
    ),
    value: () => ({ strokes, labels }),
  };
}
