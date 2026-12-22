import { parseNumber } from "./deals.mjs";
// Math at the table: the small set of parts every screen is built from.
//
// Text is always an { en, es } pair and always rendered as the page's own .lang-en / .lang-es spans, so the language
// buttons at the top of the lesson keep working on every screen without a redraw.

const SVG_NS = "http://www.w3.org/2000/svg";

function append(node, kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}
function assign(node, attrs) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object")
      for (const [p, x] of Object.entries(v)) node.style.setProperty(p, x);
    else node.setAttribute(k, v === true ? "" : v);
  }
  return node;
}
export const h = (tag, attrs, ...kids) =>
  append(assign(document.createElement(tag), attrs), kids);
export const s = (tag, attrs, ...kids) =>
  append(assign(document.createElementNS(SVG_NS, tag), attrs), kids);

export const fill = (text, vars = {}) =>
  text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

/** An { en, es } pair as the page's two language spans. A var may itself be a pair. */
export function t(pair, vars) {
  const side = (lang) => {
    const own = {};
    for (const [k, v] of Object.entries(vars || {})) own[k] = v?.[lang] ?? v;
    return fill(pair[lang], own);
  };
  return [
    h("span", { class: "lang-en" }, side("en")),
    h("span", { class: "lang-es", lang: "es" }, side("es")),
  ];
}
export const langMode = () => document.body.dataset.homeworkLanguage || "en";
export const lang = () => (langMode() === "es" ? "es" : "en");
/** For attributes, which cannot hold spans. The page swaps data-aria-en / data-aria-es when the language changes. */
export const aria = (pair, vars) => ({
  "aria-label": fill(pair[lang()], vars),
  "data-aria-en": fill(pair.en, vars),
  "data-aria-es": fill(pair.es, vars),
});
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((done) => setTimeout(done, calm() ? 0 : ms));

const ICONS = {
  speaker: "M4 9v6h4l5 4V5L8 9H4z M16 8.5a5 5 0 0 1 0 7 M18.5 6a8.5 8.5 0 0 1 0 12",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  phone: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z M11 18h2",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  eye: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
};
export const icon = (name) =>
  s(
    "svg",
    { viewBox: "0 0 24 24", class: "ft-icon", "aria-hidden": "true", focusable: "false" },
    s("path", { d: ICONS[name] }),
  );

/* ---------------------------------------------------------------- buttons, notes, numbers -- */

export const button = (kids, onclick, cls = "ft-btn", attrs = {}) =>
  h("button", { type: "button", class: cls, onclick, ...attrs }, kids);

/** One line of feedback that screen readers hear. tone: "try" or "good". */
export function note() {
  const el = h("p", { class: "ft-note", role: "status", "aria-live": "polite" });
  return {
    el,
    set(pair, tone = "try", vars) {
      el.dataset.tone = tone;
      el.replaceChildren(...(pair ? t(pair, vars) : []));
    },
  };
}

let serial = 0;
/** A labelled whole-number (or decimal) box. get() is null until it holds a number. */
export function numberBox({ label, hideLabel = false, onenter, cls = "", vars, decimal = false }) {
  const id = `ft_n${++serial}`;
  const input = h("input", {
    id,
    class: "ft-num",
    type: "text",
    inputmode: decimal ? "decimal" : "numeric",
    autocomplete: "off",
    maxlength: 6,
    onkeydown: (e) => {
      if (e.key !== "Enter") return;
      // Without this, a check that moves focus to the next button lets the same key press it.
      e.preventDefault();
      onenter?.();
    },
  });
  const el = h(
    "span",
    { class: `ft-numwrap ${cls}` },
    h("label", { for: id, class: hideLabel ? "hw-sr-only" : "" }, t(label, vars)),
    input,
  );
  return {
    el,
    input,
    get() {
      return parseNumber(input.value);
    },
    bad(on) {
      input.setAttribute("aria-invalid", on ? "true" : "false");
    },
  };
}

/** − value + with a real number the screen reader follows. */
export function stepper({ label, min, max, value, onchange, tint = "" }) {
  let v = value;
  const out = h("output", { class: "ft-step__v", "aria-live": "polite" }, v);
  const step = (d) => () => {
    v = Math.max(min, Math.min(max, v + d));
    out.textContent = v;
    onchange(v);
  };
  const plain = { en: `${label.en}: one less`, es: `${label.es}: uno menos` };
  const more = { en: `${label.en}: one more`, es: `${label.es}: uno más` };
  return h(
    "div",
    { class: "ft-step", "data-tint": tint },
    h("span", { class: "ft-step__l" }, t(label)),
    button("−", step(-1), "ft-step__b", aria(plain)),
    out,
    button("+", step(1), "ft-step__b", aria(more)),
  );
}

/** A labelled slider. The value is shown beside the label unless hideValue is set. */
export function slider({ label, min, max, value, oninput, hideValue = false }) {
  const id = `ft_r${++serial}`;
  const out = h("output", { for: id }, value);
  const input = h("input", {
    id,
    type: "range",
    min,
    max,
    step: 1,
    value,
    class: "ft-range",
    oninput: () => {
      out.textContent = input.value;
      oninput(Number(input.value));
    },
  });
  return {
    el: h(
      "div",
      { class: "ft-slide" },
      h("label", { for: id }, t(label)),
      hideValue ? null : out,
      input,
    ),
    set(next, nextMax) {
      if (nextMax != null) input.max = nextMax;
      input.value = next;
      out.textContent = input.value;
    },
    lock() {
      input.disabled = true;
    },
  };
}
