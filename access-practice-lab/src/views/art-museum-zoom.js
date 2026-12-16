// Zoom viewer for Art Museum paintings. The paintings are SVG, so they stay sharp at any size.
// A magnifier button on each gallery painting opens a full-screen viewer:
//   pointer: drag to move, wheel to zoom at the cursor, double-click to zoom in or reset
//   touch:   drag with one finger, pinch with two, double-tap
//   keyboard: + / - zoom, arrow keys move, 0 resets; buttons and a slider do the same.
// Pure transform math lives in zoomAt/clampPan below; nothing leaves the device.
import { artSVG } from "../art-museum/art.js";
import { closeButtonHTML, openDialog } from "./art-museum-kit.js";
import { html, raw } from "../util.js";

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 6;
const STEP = 1.5;
const PAN = 40;

/** Keep the painting covering the viewport: offsets lie between w·(1−s) and 0. */
export function clampPan(v, w, h) {
  const s = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.s));
  return {
    s,
    x: Math.min(0, Math.max(w * (1 - s), v.x)),
    y: Math.min(0, Math.max(h * (1 - s), v.y)),
  };
}

/** Zoom to `s` keeping viewport point (px, py) fixed under the pointer. */
export function zoomAt(v, s, px, py, w, h) {
  const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, s));
  const k = next / v.s;
  return clampPan({ s: next, x: px - (px - v.x) * k, y: py - (py - v.y) * k }, w, h);
}

/** The magnifier button that sits on a painting's corner. */
export function zoomButtonHTML(I, art) {
  return html`<button
    type="button"
    class="am-zoom-btn"
    data-am-zoom="${art.id}"
    aria-label="${I.S(`Zoom in on ${art.title.en}`, `Ampliar ${art.title.es}`)}"
    title="${I.S("Zoom in", "Ampliar")}"
  >
    <span aria-hidden="true">🔍</span
    ><span class="am-zoom-btn-text">${I.T("Zoom", "Ampliar")}</span>
  </button>`;
}

function dialogHTML(I, art) {
  return html`<dialog class="am-dark am-zoom" aria-labelledby="amZoomTitle">
    <div class="am-dark-inner">
      <header class="am-dark-head">
        <div>
          <p class="am-dark-kicker">${I.T("Zoom in", "Ampliar")}</p>
          <h2 id="amZoomTitle" lang="en">${I.TARGET(art.title.en, art.title.es)}</h2>
        </div>
        ${closeButtonHTML(I, I.S("Close the zoom view", "Cerrar la vista ampliada"))}
      </header>
      <div
        class="am-zoom-view"
        data-am-zoom-view
        tabindex="0"
        role="img"
        aria-label="${I.S(art.alt.en, art.alt.es)}"
        aria-describedby="amZoomHow"
      >
        <div class="am-zoom-stage" data-am-zoom-stage>${raw(art.markup || artSVG(art.id))}</div>
      </div>
      <p id="amZoomHow" class="am-zoom-how">
        ${I.T("Drag to move. Pinch, scroll or use + and − to zoom. You can also move with the arrow keys. Press 0 to start over.", "Arrastra para mover. Pellizca, desplaza o usa + y − para el zoom. También puedes mover con las flechas. Presiona 0 para volver al inicio.")}
      </p>
      <div
        class="am-zoom-bar"
        role="group"
        aria-label="${I.S("Zoom controls", "Controles de zoom")}"
      >
        <button
          type="button"
          class="am-zoom-ctl"
          data-am-zoom-out
          aria-label="${I.S("Zoom out", "Alejar")}"
        >
          −
        </button>
        <input
          type="range"
          class="am-zoom-range"
          data-am-zoom-range
          min="${ZOOM_MIN}"
          max="${ZOOM_MAX}"
          step="0.25"
          value="1"
          aria-label="${I.S("Zoom level", "Nivel de zoom")}"
        />
        <button
          type="button"
          class="am-zoom-ctl"
          data-am-zoom-in
          aria-label="${I.S("Zoom in", "Ampliar")}"
        >
          +
        </button>
        <output class="am-zoom-level" data-am-zoom-level aria-live="polite">100%</output>
        <button type="button" class="am-zoom-fit" data-am-zoom-reset>
          ${I.T("Fit", "Ajustar")}
        </button>
      </div>
    </div>
  </dialog>`;
}

/** Open the zoom viewer on one painting. */
export function openZoom(I, art) {
  // `art.markup` (optional) is a ready picture, for artworks that are photos rather than the tour's own drawings.
  const { dlg } = openDialog(dialogHTML(I, art));
  const view = dlg.querySelector("[data-am-zoom-view]");
  const stage = dlg.querySelector("[data-am-zoom-stage]");
  const range = dlg.querySelector("[data-am-zoom-range]");
  const level = dlg.querySelector("[data-am-zoom-level]");
  let v = { s: 1, x: 0, y: 0 };
  const size = () => [view.clientWidth, view.clientHeight];
  const apply = (next) => {
    const [w, h] = size();
    v = clampPan(next, w, h);
    stage.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.s})`;
    range.value = String(v.s);
    level.value = `${Math.round(v.s * 100)}%`;
    view.classList.toggle("is-zoomed", v.s > 1);
  };
  const zoomCenter = (s) => {
    const [w, h] = size();
    apply(zoomAt(v, s, w / 2, h / 2, w, h));
  };
  const local = (e) => {
    const r = view.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  dlg.addEventListener("click", (e) => {
    if (e.target.closest("[data-am-zoom-in]")) zoomCenter(v.s * STEP);
    else if (e.target.closest("[data-am-zoom-out]")) zoomCenter(v.s / STEP);
    else if (e.target.closest("[data-am-zoom-reset]")) apply({ s: 1, x: 0, y: 0 });
  });
  range.addEventListener("input", () => zoomCenter(Number(range.value)));

  view.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const [px, py] = local(e);
      const [w, h] = size();
      apply(zoomAt(v, v.s * Math.exp(-e.deltaY * 0.0025), px, py, w, h));
    },
    { passive: false },
  );
  view.addEventListener("dblclick", (e) => {
    const [px, py] = local(e);
    const [w, h] = size();
    apply(v.s > 1 ? { s: 1, x: 0, y: 0 } : zoomAt(v, 2.5, px, py, w, h));
  });
  view.addEventListener("keydown", (e) => {
    const moves = {
      ArrowLeft: [PAN, 0],
      ArrowRight: [-PAN, 0],
      ArrowUp: [0, PAN],
      ArrowDown: [0, -PAN],
    };
    if (moves[e.key]) apply({ ...v, x: v.x + moves[e.key][0], y: v.y + moves[e.key][1] });
    else if (e.key === "+" || e.key === "=") zoomCenter(v.s * STEP);
    else if (e.key === "-" || e.key === "_") zoomCenter(v.s / STEP);
    else if (e.key === "0") apply({ s: 1, x: 0, y: 0 });
    else return;
    e.preventDefault();
  });

  // Drag with one pointer, pinch with two.
  const pointers = new Map();
  let pinch = null;
  view.addEventListener("pointerdown", (e) => {
    view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: v.s };
    }
  });
  view.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const now = local(e);
    pointers.set(e.pointerId, now);
    const [w, h] = size();
    if (pointers.size >= 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      apply(zoomAt(v, pinch.s * (d / pinch.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w, h));
    } else if (pointers.size === 1) {
      apply({ ...v, x: v.x + now[0] - prev[0], y: v.y + now[1] - prev[1] });
    }
  });
  const lift = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
  };
  view.addEventListener("pointerup", lift);
  view.addEventListener("pointercancel", lift);

  const onResize = () => apply(v);
  window.addEventListener("resize", onResize);
  dlg.addEventListener("close", () => window.removeEventListener("resize", onResize), {
    once: true,
  });
  view.focus();
  return dlg;
}
