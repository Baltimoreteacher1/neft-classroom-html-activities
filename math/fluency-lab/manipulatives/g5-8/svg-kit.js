// SVG view kit for the Grades 5-8 manipulatives: coordinate helpers and mountManipulative(), which draws a view,
// wires drag (pointer), keyboard (arrow keys on handles, steppers) and tap (data-tap regions), and keeps an HTML
// text equivalent beside the drawing. The model decides everything; a view only draws model state.
import { say } from "./model-kit.js";

export const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** A linear map from model units to SVG units for a plane drawn inside [pad, size - pad]. */
export function plane({ xmin, xmax, ymin, ymax, w = 320, h = 320, pad = 24 }) {
  const sx = (x) => pad + ((x - xmin) / (xmax - xmin)) * (w - 2 * pad);
  const sy = (y) => h - pad - ((y - ymin) / (ymax - ymin)) * (h - 2 * pad);
  const ix = (X) => xmin + ((X - pad) / (w - 2 * pad)) * (xmax - xmin);
  const iy = (Y) => ymin + ((h - pad - Y) / (h - 2 * pad)) * (ymax - ymin);
  return { sx, sy, ix, iy, w, h, pad, xmin, xmax, ymin, ymax };
}

/** Grid lines, axes and every-n tick labels for a plane. */
export function grid(P, { every = 1, label = 2, axes = true } = {}) {
  const out = [];
  for (let x = Math.ceil(P.xmin); x <= P.xmax; x += every) {
    out.push(
      `<line class="mv-grid${x === 0 && axes ? " mv-axis" : ""}" x1="${P.sx(x)}" y1="${P.sy(P.ymin)}" x2="${P.sx(x)}" y2="${P.sy(P.ymax)}"/>`,
    );
    if (label && x % label === 0 && x !== 0)
      out.push(
        `<text class="mv-tick" x="${P.sx(x)}" y="${P.sy(Math.max(P.ymin, Math.min(0, P.ymax))) + 13}" text-anchor="middle">${x < 0 ? `−${-x}` : x}</text>`,
      );
  }
  for (let y = Math.ceil(P.ymin); y <= P.ymax; y += every) {
    out.push(
      `<line class="mv-grid${y === 0 && axes ? " mv-axis" : ""}" x1="${P.sx(P.xmin)}" y1="${P.sy(y)}" x2="${P.sx(P.xmax)}" y2="${P.sy(y)}"/>`,
    );
    if (label && y % label === 0 && y !== 0)
      out.push(
        `<text class="mv-tick" x="${P.sx(Math.max(P.xmin, Math.min(0, P.xmax))) - 5}" y="${P.sy(y) + 4}" text-anchor="end">${y < 0 ? `−${-y}` : y}</text>`,
      );
  }
  return out.join("");
}

/** Clips the line y = m·x + b (m a number) to the plane and returns an SVG line. */
export function lineAcross(P, m, b, cls) {
  const pts = [];
  for (const x of [P.xmin, P.xmax]) {
    const y = m * x + b;
    if (y >= P.ymin && y <= P.ymax) pts.push([x, y]);
  }
  if (m !== 0)
    for (const y of [P.ymin, P.ymax]) {
      const x = (y - b) / m;
      if (x > P.xmin && x < P.xmax) pts.push([x, y]);
    }
  if (pts.length < 2) return "";
  const [a, c] = pts;
  return `<line class="${cls}" x1="${P.sx(a[0])}" y1="${P.sy(a[1])}" x2="${P.sx(c[0])}" y2="${P.sy(c[1])}"/>`;
}

const DEFS = `<defs><pattern id="mv-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="mv-hatch-line"/></pattern><pattern id="mv-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" class="mv-dot-fill"/></pattern></defs>`;

const UI = {
  less: { en: "less", es: "menos" },
  more: { en: "more", es: "más" },
  drag: { en: "Drag, or use the arrow keys.", es: "Arrastra o usa las flechas del teclado." },
};

let uid = 0;

/**
 * Mounts a manipulative. view.render(problem, state, lang) returns
 * { viewBox, body, handles: [{ x, y, keyX?, keyY?, label, map(X, Y) -> {key: value} }], title }.
 * onChange(nextState) is called for every change; the host stores state and calls update().
 */
export function mountManipulative(
  host,
  model,
  view,
  problem,
  state,
  { lang = "en", onChange = () => {}, disabled = false } = {},
) {
  const id = `mv${(uid += 1)}`;
  let cur = { problem, state, lang, disabled };
  host.innerHTML = `<figure class="mv-figure"><svg class="mv-svg" role="group" aria-labelledby="${id}-t ${id}-d" focusable="false"></svg><figcaption><p id="${id}-d" class="mv-explain" aria-live="polite"></p><p class="mv-hint" hidden></p></figcaption></figure><div class="mv-controls" role="group"></div><div class="mv-actions" role="group"></div>`;
  const svg = host.querySelector("svg");
  const explainEl = host.querySelector(".mv-explain");
  const controlsEl = host.querySelector(".mv-controls");
  const actionsEl = host.querySelector(".mv-actions");
  let handles = [];
  let dragging = -1;

  const setKeys = (pairs) => {
    if (cur.disabled) return;
    let next = cur.state;
    for (const [k, v] of Object.entries(pairs)) next = model.set(cur.problem, next, k, v);
    if (JSON.stringify(next) !== JSON.stringify(cur.state)) onChange(next);
  };
  const controlFor = (key) => model.controls(cur.problem, cur.state).find((c) => c.key === key);

  function draw(focusIndex = -1) {
    const { problem: p, state: s } = cur;
    const out = view.render(p, s, cur.lang);
    handles = out.handles || [];
    svg.setAttribute("viewBox", out.viewBox);
    const title = `<title id="${id}-t">${esc(say(model.title, cur.lang))}</title>`;
    const handleSvg = handles
      .map((h, i) => {
        const keys = [h.keyX, h.keyY].filter(Boolean).map(controlFor).filter(Boolean);
        const valueText = keys.map((c) => `${say(c.label, cur.lang)} ${c.value}`).join(", ");
        return `<g class="mv-handle" data-h="${i}" tabindex="${cur.disabled ? -1 : 0}" role="slider" aria-label="${esc(say(h.label, cur.lang))}" aria-valuenow="${keys[0] ? keys[0].value : 0}" aria-valuetext="${esc(valueText)}" aria-valuemin="${keys[0] ? keys[0].min : 0}" aria-valuemax="${keys[0] ? keys[0].max : 0}"><circle class="mv-handle-hit" cx="${h.x}" cy="${h.y}" r="26"/><circle class="mv-handle-dot" cx="${h.x}" cy="${h.y}" r="9"/></g>`;
      })
      .join("");
    svg.innerHTML = title + DEFS + out.body + handleSvg;
    explainEl.textContent = model.explain(p, s, cur.lang);
    const hint = host.querySelector(".mv-hint");
    hint.hidden = !handles.length;
    hint.textContent = say(UI.drag, cur.lang);
    drawControls();
    if (focusIndex >= 0) svg.querySelector(`[data-h="${focusIndex}"]`)?.focus();
  }

  function drawControls() {
    const { problem: p, state: s } = cur;
    const focused = host.contains(document.activeElement)
      ? document.activeElement?.dataset?.step
      : null;
    controlsEl.innerHTML = model
      .controls(p, s)
      .map((c) => {
        const label = esc(say(c.label, cur.lang));
        const dis = cur.disabled ? " disabled" : "";
        return `<div class="mv-stepper"><span class="mv-step-label" id="${id}-${c.key}">${label}</span><button type="button" class="mv-step" data-step="${c.key}:-1" aria-label="${label}: ${esc(say(UI.less, cur.lang))}"${dis || (c.value <= c.min ? " disabled" : "")}>−</button><output class="mv-step-value" aria-labelledby="${id}-${c.key}">${c.value < 0 ? `−${-c.value}` : c.value}</output><button type="button" class="mv-step" data-step="${c.key}:1" aria-label="${label}: ${esc(say(UI.more, cur.lang))}"${dis || (c.value >= c.max ? " disabled" : "")}>+</button></div>`;
      })
      .join("");
    const acts = model.actions ? model.actions(p, s) : [];
    actionsEl.innerHTML = acts
      .map(
        (a) =>
          `<button type="button" class="mv-act" data-act="${esc(a.id)}"${cur.disabled ? " disabled" : ""}>${esc(say(a.label, cur.lang))}</button>`,
      )
      .join("");
    actionsEl.hidden = !acts.length;
    if (focused) {
      const again = controlsEl.querySelector(`[data-step="${focused}"]`);
      if (again && !again.disabled) again.focus();
      else
        controlsEl
          .querySelector(`[data-step^="${focused.split(":")[0]}:"]:not([disabled])`)
          ?.focus();
    }
  }

  controlsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-step]");
    if (!btn) return;
    const [key, d] = btn.dataset.step.split(":");
    const c = controlFor(key);
    if (c) setKeys({ [key]: c.value + Number(d) });
  });
  actionsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (btn && !cur.disabled) onChange(model.act(cur.problem, cur.state, btn.dataset.act));
  });

  const toSvg = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const pnt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [pnt.x, pnt.y];
  };
  svg.addEventListener("pointerdown", (e) => {
    if (cur.disabled) return;
    const g = e.target.closest("[data-h]");
    if (g) {
      dragging = Number(g.dataset.h);
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    const pl = e.target.closest("[data-plane]");
    if (pl) {
      dragging = Number(pl.dataset.plane);
      svg.setPointerCapture(e.pointerId);
      const at = toSvg(e);
      if (at && handles[dragging]?.map) setKeys(handles[dragging].map(at[0], at[1]));
      return;
    }
    const tap = e.target.closest("[data-tap]");
    if (tap) setKeys(JSON.parse(tap.dataset.tap));
  });
  svg.addEventListener("pointermove", (e) => {
    if (dragging < 0) return;
    const at = toSvg(e);
    const h = handles[dragging];
    if (at && h?.map) setKeys(h.map(at[0], at[1]));
  });
  const stop = () => {
    dragging = -1;
  };
  svg.addEventListener("pointerup", stop);
  svg.addEventListener("pointercancel", stop);
  svg.addEventListener("keydown", (e) => {
    const g = e.target.closest("[data-h]");
    if (!g) return;
    const i = Number(g.dataset.h);
    const h = handles[i];
    const step = {
      ArrowRight: [h.keyX, 1],
      ArrowLeft: [h.keyX, -1],
      ArrowUp: [h.keyY, 1],
      ArrowDown: [h.keyY, -1],
    }[e.key];
    if (!step) return;
    e.preventDefault();
    const [key, d] = step;
    const c = key && controlFor(key);
    if (!c) return;
    pendingFocus = i;
    setKeys({ [key]: c.value + d * (h.invertY && key === h.keyY ? -1 : 1) });
  });
  let pendingFocus = -1;

  draw();
  return {
    update(nextProblem, nextState, nextLang = cur.lang, nextDisabled = cur.disabled) {
      cur = { problem: nextProblem, state: nextState, lang: nextLang, disabled: nextDisabled };
      const f = pendingFocus;
      pendingFocus = -1;
      draw(f);
    },
    explain: () => model.explain(cur.problem, cur.state, cur.lang),
    destroy() {
      host.innerHTML = "";
    },
  };
}

/** A horizontal slider track with tap ticks and one draggable handle for an integer control. */
export function track({ x0, x1, y, min, max, value, key, label, every = 1, labelEvery = 1 }) {
  const X = (v) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  const ticks = [];
  for (let v = min; v <= max; v += every) {
    ticks.push(
      `<g data-tap='{"${key}":${v}}' class="mv-tap"><rect x="${X(v) - 9}" y="${y - 16}" width="18" height="32" class="mv-tap-hit"/><line class="mv-track-tick" x1="${X(v)}" y1="${y - 5}" x2="${X(v)}" y2="${y + 5}"/>${(v - min) % labelEvery === 0 ? `<text class="mv-tick" x="${X(v)}" y="${y + 20}" text-anchor="middle">${v < 0 ? `−${-v}` : v}</text>` : ""}</g>`,
    );
  }
  const body = `<line class="mv-track" x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>${ticks.join("")}`;
  const handle = {
    x: X(value),
    y,
    keyX: key,
    label,
    map: (px) => ({ [key]: Math.round(min + ((px - x0) / (x1 - x0)) * (max - min)) }),
  };
  return { body, handle };
}
