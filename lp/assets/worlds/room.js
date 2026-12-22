// Listening Room panel: who is talking, as a small 3D room beside the Listening Stage, and the same thing in words.
// Listening strategy: track the speaker. Each person's list shows the line numbers heard from them; a button replays
// all of that person's lines (the same re-listening the line dots already allow). No line text is shown here.
import { createRoomWorld } from "./room-3d.js";
import { heardBy, roomModel } from "./room-model.js";
import { createStage, ensureWorldsCss, lowData, webglAvailable } from "./stage3d.js";

const TEXT = {
  eyebrow: { en: "Listening Room", es: "Sala de escucha" },
  title: { en: "Who is talking?", es: "¿Quién está hablando?" },
  lede: {
    en: "Watch who speaks. Each number is a line you heard that person say. Tap a person, or a button below, to hear all of their lines again.",
    es: "Observe quién habla. Cada número es una línea que usted oyó decir a esa persona. Toque a una persona, o un botón de abajo, para oír otra vez todas sus líneas.",
  },
  open: { en: "Open the room in 3D", es: "Abrir la sala en 3D" },
  hide: { en: "Hide the 3D room", es: "Ocultar la sala 3D" },
  reset: { en: "Reset the view", es: "Restablecer la vista" },
  loading: { en: "Opening the room…", es: "Abriendo la sala…" },
  no3d: {
    en: "This device cannot show the 3D room. The list below shows who said each line you heard.",
    es: "Este dispositivo no puede mostrar la sala 3D. La lista de abajo muestra quién dijo cada línea que oyó.",
  },
  lowdata: {
    en: "Low-data mode is on, so the 3D room waits for you. It downloads about 300 KB once.",
    es: "El modo de pocos datos está activado, así que la sala 3D espera. Descarga unos 300 KB una vez.",
  },
  replay: { en: "Hear {name} again ({n} lines)", es: "Oír otra vez a {name} ({n} líneas)" },
  heard: { en: "Heard so far: lines {list}", es: "Oído hasta ahora: líneas {list}" },
  none: { en: "Not heard yet", es: "Todavía no se oyó" },
  now: { en: "Now talking: {name}", es: "Ahora habla: {name}" },
  label3d: {
    en: "3D room with the people in this conversation. The list below says who is talking and which lines you heard.",
    es: "Sala 3D con las personas de esta conversación. La lista de abajo dice quién habla y qué líneas oyó.",
  },
};
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const PREF = "lp:worlds:3d";
const prefOff = () => {
  try {
    return localStorage.getItem(PREF) === "off";
  } catch {
    return false;
  }
};
const setPref = (v) => {
  try {
    localStorage.setItem(PREF, v);
  } catch {}
};

/**
 * Mount after `anchor`. data = the set's client data ({ id, script: lines, cast }), setting/title from the page.
 * opts: { play(indices), lang() }. Returns { line(i), stop(), dispose() } for the Listening Stage hooks.
 */
export function mountRoom(
  anchor,
  data,
  { setting = "", title = "", play = () => {}, lang = () => "en" } = {},
) {
  ensureWorldsCss();
  const t = (k, v = {}) =>
    (TEXT[k][lang()] || TEXT[k].en).replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
  const lines = data.script || [];
  const cast = data.cast || [];
  const model = roomModel({ script: lines, cast, setting, title });
  const heard = new Set();
  let now = -1;
  let stage = null;
  let world = null;
  let opening = null;

  const panel = document.createElement("section");
  panel.className = "lw-room no-print";
  panel.dataset.prop = model.prop;
  panel.setAttribute("aria-labelledby", `room-${data.id}-h`);
  anchor.after(panel);
  const q = (sel) => panel.querySelector(sel);

  function frame() {
    panel.innerHTML = `<div class="lw-head"><p class="lw-eyebrow">${esc(t("eyebrow"))}</p><h3 class="lw-title" id="room-${esc(data.id)}-h">${esc(t("title"))}</h3><p class="lw-lede">${esc(t("lede"))}</p></div>
<div class="lw-viewport lw-viewport--room">${data.cover ? `<img class="lw-poster-img" data-lw-poster-img src="/lp/assets/pictures/${esc(data.cover)}" width="640" height="400" alt="" loading="lazy" decoding="async">` : ""}<div class="lw-stage" data-lw-stage></div><div class="lw-poster${data.cover ? " lw-poster--art" : ""}" data-lw-poster><button type="button" class="lw-btn lw-btn--primary" data-lw-open>${esc(t("open"))}</button><p class="lw-note" data-lw-note aria-live="polite"></p></div></div>
<div class="lw-controls" data-lw-controls hidden><button type="button" class="lw-btn lw-btn--ghost" data-lw-reset>${esc(t("reset"))}</button><button type="button" class="lw-btn lw-btn--ghost" data-lw-hide>${esc(t("hide"))}</button></div>
<p class="lw-now" data-lw-now aria-live="polite"></p>
<ul class="lw-cast" data-lw-cast></ul>`;
    list();
    poster();
  }
  function list() {
    const by = heardBy(heard, lines, cast);
    q("[data-lw-cast]").innerHTML = cast
      .map((c) => {
        const idx = model.linesBy[c.n] || [];
        const got = by[c.n] || [];
        return `<li class="lw-cast-row${now >= 0 && lines[now]?.speaker === c.name ? " is-talking" : ""}"><button type="button" class="lw-btn" data-room-replay="${c.n}"${idx.length ? "" : " disabled"}>${esc(t("replay", { name: c.name, n: idx.length }))}</button><span class="lw-heard">${esc(got.length ? t("heard", { list: got.join(", ") }) : t("none"))}</span></li>`;
      })
      .join("");
  }
  function poster(note = "") {
    q("[data-lw-poster]").hidden = !!stage;
    const art = q("[data-lw-poster-img]");
    if (art) art.hidden = !!stage;
    q("[data-lw-controls]").hidden = !stage;
    const open = q("[data-lw-open]");
    if (!webglAvailable()) {
      open.hidden = true;
      q("[data-lw-note]").textContent = t("no3d");
      return;
    }
    open.hidden = !!opening;
    q("[data-lw-note]").textContent = note || (lowData() ? t("lowdata") : "");
  }

  async function open3d() {
    if (stage || opening) return;
    q("[data-lw-note]").textContent = t("loading");
    q("[data-lw-open]").hidden = true;
    opening = createStage(q("[data-lw-stage]"), {
      label: t("label3d"),
      onPick: ({ speaker }) => replay(speaker),
      onLost: () => close3d(t("no3d")),
      view: { yaw: 0, pitch: 0.42, dist: 14, target: [0, 1.6, 0] },
    });
    const s = await opening;
    opening = null;
    if (!s) return poster(t("no3d"));
    stage = s;
    world = createRoomWorld(stage, model);
    for (const i of heard) world.heard(castN(i), i + 1);
    if (now >= 0) world.speak(castN(now));
    poster();
  }
  function close3d(note) {
    world?.dispose();
    stage?.dispose();
    world = stage = null;
    q("[data-lw-stage]").replaceChildren();
    poster(note);
  }
  const castN = (i) => cast.find((c) => c.name === lines[i]?.speaker)?.n ?? -1;
  function replay(n) {
    const idx = model.linesBy[n] || [];
    if (idx.length) play(idx);
  }

  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.matches("[data-lw-open]")) {
      setPref("on");
      open3d();
    } else if (b.matches("[data-lw-hide]")) {
      setPref("off");
      close3d();
      q("[data-lw-open]").focus();
    } else if (b.matches("[data-lw-reset]")) stage?.resetView();
    else if (b.dataset.roomReplay != null) replay(Number(b.dataset.roomReplay));
  });
  const onLang = () => {
    const was = !!stage;
    close3d();
    frame();
    if (was) open3d();
  };
  document.addEventListener("lp:lang", onLang);

  frame();
  let io = null;
  if (webglAvailable() && !prefOff() && !lowData()) {
    io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          io.disconnect();
          io = null;
          open3d();
        }
      },
      { rootMargin: "120px" },
    );
    io.observe(panel);
  }

  return {
    /** A line started playing (Listening Stage hooks.onLine). */
    line(i) {
      if (i < 0 || !lines[i]) return;
      now = i;
      heard.add(i);
      const n = castN(i);
      world?.speak(n);
      world?.heard(n, i + 1);
      q("[data-lw-now]").textContent = t("now", { name: lines[i].speaker });
      list();
    },
    /** Playback stopped or finished. */
    stop() {
      now = -1;
      world?.stop();
      q("[data-lw-now]").textContent = "";
      list();
    },
    dispose() {
      io?.disconnect();
      document.removeEventListener("lp:lang", onLang);
      close3d();
      panel.remove();
    },
  };
}
