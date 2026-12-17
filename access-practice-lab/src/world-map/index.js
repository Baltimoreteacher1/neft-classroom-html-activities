// The world map on the student home (flag world_map): the places of the lab drawn as one illustrated map, with a plain
// list one tap away. Every place is a real link, so it works with a tap, a click, the Tab key or a screen reader; drag,
// the arrow keys and the zoom buttons only move the picture. students.js renders it and calls mountWorld() after.
import { animate, motionOK } from "../engage/motion.js";
import { applyTokens } from "../engage/tokens.js";
import { announce, ensureStylesheet, html, icon, raw, rawText } from "../util.js";
import { GROUPS, PLACES, PLACE_BY_ID, placeHref, placeName, startPlace } from "./places.js";
import { markVisited, placeProgress, progressWords, savedView, saveView, visitedPlaces } from "./progress.js";

const TALL = "(max-width: 40rem)";
const ZOOMS = [1, 1.4, 1.9];
const KEY_STEP = 140;
const lowData = () => document.documentElement.hasAttribute("data-a11y-lowdata");
const isTall = () => matchMedia(TALL).matches;

const MAP_NAME = { "3-5": ["Language Island", "La isla del lenguaje"], "6-8": ["Harbor City", "La ciudad del puerto"] };

/** Everything the map and the list show, worked out once: [{ id, href, name, line, group, words, isNew, isStart }]. */
export function worldModel({ band, cluster, weeks = 0, openHref = "", nextSkill = "", seen = visitedPlaces(), read }) {
  const progress = placeProgress(band, { cluster, weeks, ...(read ? { read } : {}) });
  const start = startPlace({ openHref, nextSkill });
  return PLACES.map((p) => {
    const words = progressWords(progress[p.id]);
    return { id: p.id, group: p.group, href: placeHref(p, band), name: placeName(p), line: p.line, words, isNew: !words && !seen.has(p.id), isStart: p.id === start };
  });
}

const noteHTML = (I, m) =>
  m.words
    ? html`<span class="wm-note is-done">${icon("check")}${I.T(...m.words)}</span>`
    : m.isNew
      ? html`<span class="wm-note is-new">${I.T("New", "Nuevo")}</span>`
      : "";

const startHTML = (I) => html`<span class="wm-start">${I.T("Start here", "Empieza aquí")}</span>`;

async function mapHTML(I, { band, model }) {
  const [{ buildingSVG }, { cloudsSVG, sceneSVG }, { themeFor }] = await Promise.all([import("./buildings.js"), import("./scene.js"), import("./layouts.js")]);
  const theme = themeFor(band);
  const shape = isTall() ? "tall" : "wide";
  const L = theme[shape];
  const { ground, water } = sceneSVG(theme, L);
  const pct = (v) => `${Math.round(v * 1e4) / 100}%`;
  // Tab follows the map the way the eye does: row by row, left to right.
  const row = (m) => Math.round(L.at[m.id][1] / (shape === "tall" ? 1 : 290));
  const ordered = [...model].sort((a, b) => row(a) - row(b) || L.at[a.id][0] - L.at[b.id][0]);
  const clouds = cloudsSVG(L);
  return html`<div class="wm-view is-${shape}" data-wm-view data-w="${L.w}" data-h="${L.h}" tabindex="0" role="region" aria-label="${I.S("Map. Use the arrow keys to move it.", "Mapa. Usa las flechas para moverlo.")}">
      <div class="wm-stage" data-wm-stage>
        ${raw(ground)}${raw(water)}
        <ul class="wm-places" role="list">
          ${ordered.map((m) => {
            const [x, y] = L.at[m.id];
            return html`<li class="wm-place${m.isNew ? " is-new" : ""}${m.isStart ? " is-start" : ""}" style="left:${pct((x - L.art / 2) / L.w)};top:${pct((y - (L.art * 162) / 204) / L.h)};width:${pct(L.art / L.w)}">
              <a href="${m.href}" data-map-place="${m.id}" draggable="false">
                ${raw(buildingSVG(m.id, theme.night))}
                <span class="wm-tag"><strong>${I.T(...m.name)}</strong>${m.isStart ? startHTML(I) : ""}${m.isStart && m.isNew ? "" : noteHTML(I, m)}</span>
              </a>
            </li>`;
          })}
        </ul>
        ${raw(clouds)}
      </div>
    </div>
    <div class="wm-tools" role="group" aria-label="${I.S("Move the map", "Mover el mapa")}">
      <button type="button" data-wm-zoom="1" aria-label="${I.S("Zoom in", "Acercar")}"><span aria-hidden="true">+</span></button>
      <button type="button" data-wm-zoom="-1" aria-label="${I.S("Zoom out", "Alejar")}"><span aria-hidden="true">&minus;</span></button>
      ${motionOK() ? html`<button type="button" data-wm-still aria-pressed="false" aria-label="${I.S("Pause the moving pictures", "Pausar los dibujos en movimiento")}">${icon("pause")}</button>` : ""}
    </div>`;
}

async function listHTML(I, { band, model }) {
  const pics = lowData() ? null : (await import("./buildings.js")).buildingSVG;
  return html`<div class="wm-list">
    ${GROUPS.map(
      ([id, title]) => html`<section aria-labelledby="wmGroup-${id}">
        <h3 id="wmGroup-${id}">${I.T(...title)}</h3>
        <ul role="list">
          ${model
            .filter((m) => m.group === id)
            .map(
              (m) => html`<li><a class="wm-row${m.isStart ? " is-start" : ""}" href="${m.href}" data-map-place="${m.id}">
                <span class="wm-row-art${band === "6-8" ? " is-night" : ""}" aria-hidden="true">${pics ? raw(pics(m.id, band === "6-8")) : icon("pin")}</span>
                <span class="wm-row-text"><strong>${I.T(...m.name)}</strong><span>${I.T(...m.line)}</span></span>
                <span class="wm-row-end">${m.isStart ? startHTML(I) : ""}${noteHTML(I, m)}</span>
              </a></li>`,
            )}
        </ul>
      </section>`,
    )}
  </div>`;
}

const bodyHTML = (I, state, view) => (view === "list" ? listHTML(I, state) : mapHTML(I, state));
let current = null; // { I, state, view } of the map on screen

/**
 * The whole section. `openHref` is the Continue target when there is one: the page already shows that as its main
 * action, so the Start button only appears when nothing is open.
 */
export async function worldHTML(I, { band, cluster, weeks, openHref = "", nextSkill = "" }) {
  const sheet = ensureStylesheet("world-map.css");
  applyTokens();
  const model = worldModel({ band, cluster, weeks, openHref, nextSkill });
  const state = { band, model };
  const view = savedView();
  current = { I, state, view };
  const start = model.find((m) => m.isStart);
  const [body] = await Promise.all([bodyHTML(I, state, view), sheet]);
  const pick = (id, label, ico) => html`<button type="button" data-wm-pick="${id}" aria-pressed="${String(view === id)}">${icon(ico)}<span>${label}</span></button>`;
  return html`<section class="wm is-${band === "6-8" ? "night" : "day"}" data-world-map data-nsr-ignore aria-labelledby="wmTitle">
    <header class="wm-head">
      <div>
        <h2 id="wmTitle">${I.T(...MAP_NAME[band])}</h2>
        <p>${I.T("Pick a place to go.", "Elige un lugar para visitar.")}</p>
      </div>
      ${!openHref && start ? html`<a class="btn btn-primary wm-go" href="${start.href}" data-map-place="${start.id}" data-map-start>${icon("play")} ${I.T(`Start: ${start.name[0]}`, `Empieza: ${start.name[1]}`)}</a>` : ""}
      <div class="wm-pick" role="group" aria-label="${I.S("Show places as", "Ver los lugares como")}">
        ${pick("map", I.T("Map", "Mapa"), "pin")}${pick("list", I.T("List", "Lista"), "list")}
      </div>
    </header>
    <div class="wm-body" data-wm-body>${body}</div>
  </section>`;
}

// ── moving the map ───────────────────────────────────────────────────────────────────────────────────────────────
function pan(body, I) {
  const view = body.querySelector("[data-wm-view]");
  if (!view) return null;
  const stage = view.querySelector("[data-wm-stage]");
  const tall = view.classList.contains("is-tall");
  // Two languages in one tag need more height between the rows of the tall sheet.
  const stretch = tall && view.querySelector(".wm-tag .bi-pair") ? 1.24 : 1;
  const [w, h] = [Number(view.dataset.w), Number(view.dataset.h) * stretch];
  view.classList.toggle("is-stretched", stretch > 1);
  const s = { x: 0, y: 0, z: 0, W: 0, H: 0 };
  const apply = () => {
    s.x = Math.min(0, Math.max(view.clientWidth - s.W, s.x));
    s.y = Math.min(0, Math.max(view.clientHeight - s.H, s.y));
    stage.style.transform = `translate3d(${Math.round(s.x)}px, ${Math.round(s.y)}px, 0)`;
  };
  const tools = () => {
    for (const b of body.querySelectorAll("[data-wm-zoom]")) b.disabled = Number(b.dataset.wmZoom) > 0 ? s.z === ZOOMS.length - 1 : s.z === 0;
  };
  /** Fits the sheet to the box. The wide sheet never shrinks past the size where the name tags still have room. */
  const size = (cx = 0.5, cy = 0.5) => {
    const box = view.clientWidth;
    const base = tall ? box / w : Math.max(box / (w - 56), 0.7);
    s.W = w * base * ZOOMS[s.z];
    s.H = h * base * ZOOMS[s.z];
    const room = Math.max(360, Math.round(innerHeight * 0.78));
    view.style.height = `${Math.round(s.z ? Math.min(h * base, room) : h * base)}px`;
    view.classList.toggle("is-zoomed", s.z > 0);
    stage.style.width = `${s.W}px`;
    stage.style.height = `${s.H}px`;
    s.x = view.clientWidth / 2 - cx * s.W;
    s.y = view.clientHeight / 2 - cy * s.H;
    apply();
    tools();
  };
  const center = () => [(view.clientWidth / 2 - s.x) / s.W, (view.clientHeight / 2 - s.y) / s.H];
  const glide = (from) => animate(stage, [{ transform: from }, { transform: stage.style.transform }], { time: "slide" });
  const move = (dx, dy) => {
    const [x, y, from] = [s.x, s.y, stage.style.transform];
    s.x += dx;
    s.y += dy;
    apply();
    if (s.x === x && s.y === y) return false;
    glide(from);
    return true;
  };
  const spot = (el) => {
    const a = el.getBoundingClientRect();
    const b = stage.getBoundingClientRect();
    return [(a.left + a.width / 2 - b.left) / b.width, (a.top + a.height / 2 - b.top) / b.height];
  };
  const reveal = (el) => {
    const pad = 24;
    const v = view.getBoundingClientRect();
    const boxes = [el, ...el.querySelectorAll(".wm-tag, .wm-start")].map((n) => n.getBoundingClientRect());
    const [l, r] = [Math.min(...boxes.map((b) => b.left)), Math.max(...boxes.map((b) => b.right))];
    const [t, b] = [Math.min(...boxes.map((q) => q.top)), Math.max(...boxes.map((q) => q.bottom))];
    const dx = l < v.left + pad ? v.left + pad - l : r > v.right - pad ? v.right - pad - r : 0;
    const dy = t < v.top + pad ? v.top + pad - t : b > v.bottom - pad ? v.bottom - pad - b : 0;
    if (dx || dy) move(dx, dy);
  };

  // A wrapped name leaves its tag as wide as the limit: pull each tag in to the words it holds.
  for (const name of view.querySelectorAll(".wm-tag strong")) {
    const words = document.createRange();
    words.selectNodeContents(name);
    name.style.width = `${Math.ceil(words.getBoundingClientRect().width) + 1}px`;
  }
  let drag = null;
  let dragged = false;
  let pointerDown = false;
  view.addEventListener("pointerdown", (e) => {
    pointerDown = true;
    dragged = false;
    if (e.button === 0 && e.isPrimary) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: s.x, sy: s.y };
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    if (!dragged) {
      if (Math.hypot(dx, dy) < 7) return;
      dragged = true;
      view.setPointerCapture(drag.id);
      view.classList.add("is-dragging");
    }
    s.x = drag.sx + dx;
    s.y = drag.sy + dy;
    apply();
  });
  const drop = () => {
    drag = null;
    pointerDown = false;
    view.classList.remove("is-dragging");
  };
  view.addEventListener("pointerup", drop);
  view.addEventListener("pointercancel", drop);
  // The click that ends a drag must not open the place under the finger.
  view.addEventListener("click", (e) => {
    if (!dragged) return;
    dragged = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  view.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: [KEY_STEP, 0], ArrowRight: [-KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] }[e.key];
    // At the edge the key goes back to the page, so the arrow keys still scroll it.
    if (by && !e.altKey && !e.ctrlKey && !e.metaKey && move(...by)) e.preventDefault();
  });
  view.addEventListener("focusin", (e) => {
    const a = e.target.closest("[data-map-place]");
    if (a && !pointerDown) reveal(a);
  });
  const resize = new ResizeObserver(() => {
    if (view.isConnected) size(...center());
    else resize.disconnect();
  });
  const start = view.querySelector(".wm-place.is-start a");
  size();
  if (start) size(...spot(start));
  resize.observe(view.parentElement);
  // Ambient motion runs only while the map is on screen.
  const live = new IntersectionObserver(([e]) => view.classList.toggle("is-live", e.isIntersecting));
  live.observe(view);
  return {
    zoom(by) {
      const at = s.z ? center() : start ? spot(start) : center();
      s.z = Math.max(0, Math.min(ZOOMS.length - 1, s.z + by));
      size(...at);
      animate(stage, [{ opacity: 0.75 }, { opacity: 1 }], { time: "slide" });
      announce(s.z ? I.S(`Map size ${s.z + 1} of ${ZOOMS.length}`, `Tamaño del mapa ${s.z + 1} de ${ZOOMS.length}`) : I.S("Whole map", "Mapa completo"), { toast: false });
    },
    stop() {
      resize.disconnect();
      live.disconnect();
    },
  };
}

/** Wires the section in `root`. Safe to call when the map is not on the page. */
export function mountWorld(root) {
  const section = root?.querySelector("[data-world-map]");
  if (!section || !current) return;
  const { I, state } = current;
  const body = section.querySelector("[data-wm-body]");
  let view = current.view;
  let mover = pan(body, I);
  let turn = 0;
  const draw = async ({ fade = true } = {}) => {
    const mine = ++turn;
    const next = await bodyHTML(I, state, view);
    if (mine !== turn || !section.isConnected) return;
    mover?.stop();
    body.innerHTML = rawText(next);
    mover = pan(body, I);
    for (const b of section.querySelectorAll("[data-wm-pick]")) b.setAttribute("aria-pressed", String(b.dataset.wmPick === view));
    if (fade) animate(body, [{ opacity: 0 }, { opacity: 1 }], { time: "slide" });
  };
  const shape = matchMedia(TALL);
  const reshape = () => {
    if (!section.isConnected) shape.removeEventListener("change", reshape);
    else if (view === "map") draw({ fade: false }); // turning the device must not blink the map away
  };
  shape.addEventListener("change", reshape);
  section.addEventListener("click", (e) => {
    const place = e.target.closest("[data-map-place]");
    if (place) return markVisited(place.dataset.mapPlace);
    const pick = e.target.closest("[data-wm-pick]");
    if (pick && pick.dataset.wmPick !== view) {
      view = pick.dataset.wmPick;
      current.view = view;
      saveView(view);
      draw().then(() => announce(view === "list" ? I.S("Showing the list", "Se muestra la lista") : I.S("Showing the map", "Se muestra el mapa"), { toast: false }));
    }
    const zoom = e.target.closest("[data-wm-zoom]");
    if (zoom) mover?.zoom(Number(zoom.dataset.wmZoom));
    const still = e.target.closest("[data-wm-still]");
    if (still) {
      const on = body.querySelector("[data-wm-view]").classList.toggle("is-still");
      still.setAttribute("aria-pressed", String(on));
    }
  });
}

export { PLACE_BY_ID };
