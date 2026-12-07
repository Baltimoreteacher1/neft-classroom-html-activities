// Tiny DOM helpers shared by the views. No innerHTML with problem text: everything is textContent.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const kid of kids.flat())
    if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}

const SVGNS = "http://www.w3.org/2000/svg";
export function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs))
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined) el.append(kid);
  return el;
}

let uid = 0;
export const nextId = (p = "xl") => `${p}-${++uid}`;

/** A labelled text input (inputmode text so "x" and "≥" can be typed on phones). */
export function field(label, opts = {}) {
  const id = nextId("in");
  const input = h("input", {
    id,
    type: "text",
    class: "xl-input",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
    inputmode: opts.numeric ? "decimal" : "text",
    ...(opts.attrs || {}),
  });
  const wrap = h("div", { class: "xl-field" }, h("label", { for: id, text: label }), input);
  return { wrap, input };
}

/** A group of choice buttons acting as a radio group (aria-pressed), keyboard and tap friendly. */
export function choices(legend, options, onPick, selected = null) {
  const group = h("div", { class: "xl-choices", role: "group", "aria-label": legend });
  const buttons = options.map(({ value, label }) =>
    h("button", {
      type: "button",
      class: "xl-chip",
      "aria-pressed": String(value === selected),
      "data-value": value,
      text: label,
      onclick: () => {
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn(value)));
        onPick(value);
      },
    }),
  );
  const btn = (v) => buttons.find((b) => b.dataset.value === String(v));
  group.append(...buttons);
  return {
    group,
    buttons,
    value: () =>
      buttons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.value ?? null,
  };
}

export const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
