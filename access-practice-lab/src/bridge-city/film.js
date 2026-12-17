// /path/<band>/film: the class film (flag memorable_class_film). A 90-second season recap drawn on a canvas on the teacher's
// device and recorded with MediaRecorder. Burned-in English and Spanish captions; a version with a small synthesized motif and
// a version with no audio at all. Nothing is uploaded: the file is a blob the teacher saves. Without MediaRecorder the same
// timeline plays as a captioned slideshow, moved by hand. Pure parts: film-model.js.
import { html, icon, raw, toHtml } from "../util.js";
import { panelArt, placeArt } from "./art-places.js";
import { FILM_MS, buildTimeline, chooseLines, frameAt, wrapText } from "./film-model.js";
import { loadKit, loadSeason, pathHref } from "./load.js";
import { DISTRICTS } from "./model.js";
import { backHTML } from "./screens.js";
import { linesOf, loadCity } from "./state.js";

const W = 1280;
const H = 720;
const ART_H = 540;
const NAVY = "#17324D";
const PAPER = "#F7F4EC";
const AMBER = "#F2C15B";
const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.classList.contains("calm-motion");
export const canRecord = () =>
  typeof MediaRecorder !== "undefined" &&
  typeof HTMLCanvasElement !== "undefined" &&
  "captureStream" in HTMLCanvasElement.prototype;

let F = null; // { band, season, kit, eps, shown, examples, stones, picked, tl, slides, i, job, result }

// ── what goes in the film ────────────────────────────────────────────────────
const sampleOf = (ep) => {
  const l = ep.line;
  return l.mode === "choose"
    ? l.options.find((o) => o.q === "strong")?.t[0]
    : l.mode === "build"
      ? l.strong?.[0]
      : l.samples?.strong;
};
function timeline() {
  const season = F.season;
  const { example, lines } = chooseLines({
    shown: F.shown,
    examples: F.examples,
    picked: [...F.picked],
  });
  const districts = Object.keys(DISTRICTS).flatMap((domain) => {
    const ep = F.eps.find((e) => e.domain === domain);
    return ep
      ? [{ domain, name: DISTRICTS[domain].name, title: ep.title, sum: ep.sum, panel: ep.open[0] }]
      : [];
  });
  const cal = F.calendar.seasons[season - 1];
  return buildTimeline({
    band: F.band,
    season,
    seasonName: cal.name,
    stageName: cal.stage,
    districts,
    lines,
    example,
    stones: F.stones,
    copy: F.kit.film.copy,
  });
}
export async function openFilm(base, season) {
  const city = loadCity();
  const s = Math.max(1, Math.min(3, season || 1));
  const [kit, eps] = await Promise.all([loadKit(), loadSeason(base.band, s)]);
  const shownIds = new Set(city.shown || []);
  const shown = linesOf(city, base.band)
    .filter((l) => shownIds.has(`${base.band}/${l.id}`))
    .map((l) => l.line);
  const examples = eps.map(sampleOf).filter(Boolean).slice(0, 8);
  F = {
    band: base.band,
    season: s,
    calendar: base.calendar,
    kit,
    eps,
    shown,
    examples,
    stones: city.extra?.klass?.[base.band]?.stones || 0,
    picked: new Set(),
    slides: !canRecord(),
    i: 0,
    job: null,
    result: null,
  };
  F.picked = new Set((F.shown.length ? F.shown : F.examples).slice(0, 4).map((_, i) => i));
  F.tl = timeline();
}

// ── drawing ──────────────────────────────────────────────────────────────────
const svgOf = (a, band) =>
  a.panel
    ? panelArt(a.panel, band, { stage: a.stage })
    : placeArt(a.place, a.time, { stage: a.stage, extra: a.extra });
async function raster(svg) {
  const sized = svg.replace(
    "<svg ",
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" ',
  );
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  return img;
}
const artKey = (a) => JSON.stringify(a);
async function loadArt(tl, band) {
  const imgs = new Map();
  for (const s of tl.scenes)
    for (const a of s.art)
      if (!imgs.has(artKey(a))) imgs.set(artKey(a), await raster(svgOf(a, band)));
  return imgs;
}
function drawArt(ctx, img) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, ART_H);
  const h = ART_H;
  const w = (h * 1280) / 800;
  ctx.drawImage(img, (W - w) / 2, 0, w, h);
}
function drawCaption(ctx, cue) {
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, ART_H, W, H - ART_H);
  if (!cue) return;
  ctx.textBaseline = "top";
  for (const size of [38, 34, 30, 26, 22]) {
    const font = (px, weight = 700) => `${weight} ${px}px system-ui, "Segoe UI", Arial, sans-serif`;
    ctx.font = font(size);
    const en = wrapText(cue.quote ? `“${cue.en}”` : cue.en, 1160, (s) => ctx.measureText(s).width);
    ctx.font = font(Math.round(size * 0.74), 600);
    const es = wrapText(cue.es, 1160, (s) => ctx.measureText(s).width);
    const lh = Math.round(size * 1.22);
    const sh = Math.round(size * 0.74 * 1.22);
    const total = en.length * lh + es.length * sh + (es.length ? 8 : 0);
    if (total > H - ART_H - 24 && size > 22) continue;
    let y = ART_H + Math.max(12, (H - ART_H - total) / 2);
    ctx.fillStyle = PAPER;
    ctx.font = font(size);
    for (const l of en) {
      ctx.fillText(l, 60, y);
      y += lh;
    }
    y += es.length ? 8 : 0;
    ctx.fillStyle = AMBER;
    ctx.font = font(Math.round(size * 0.74), 600);
    for (const l of es) {
      ctx.fillText(l, 60, y);
      y += sh;
    }
    return;
  }
}
/** One frame at `t` ms. A scene fades in over the one before it. */
export function drawFrame(ctx, tl, imgs, t) {
  const f = frameAt(tl, t);
  if (f.prev && f.fade < 1) drawArt(ctx, imgs.get(artKey(f.prev.art.at(-1))));
  ctx.globalAlpha = f.prev ? f.fade : 1;
  drawArt(ctx, imgs.get(artKey(f.scene.art[f.step])));
  ctx.globalAlpha = 1;
  drawCaption(ctx, f.cue);
  return f;
}

// ── sound: a few soft notes per scene, written straight into the recording and never played aloud ─────────────────
function motif(tl) {
  const ac = new AudioContext();
  const dest = ac.createMediaStreamDestination();
  const notes = [261.63, 293.66, 329.63, 392, 440, 523.25];
  const t0 = ac.currentTime + 0.2;
  tl.scenes.forEach((s, i) =>
    [0, 1, 2].forEach((k) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      const at = t0 + s.start / 1000 + k * 0.22;
      o.type = "triangle";
      o.frequency.value = notes[(i * 2 + k * 2) % notes.length];
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.05, at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
      o.connect(g).connect(dest);
      o.start(at);
      o.stop(at + 1.2);
    }),
  );
  return { ac, stream: dest.stream, lead: 0.2 };
}
const MIMES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
  "video/mp4",
];
const mimeOf = () => MIMES.find((m) => MediaRecorder.isTypeSupported?.(m)) || "";

// ── recording ────────────────────────────────────────────────────────────────
const $ = (root, s) => root.querySelector(s);
const setStatus = (root, text) => {
  const el = $(root, "[data-film-status]");
  if (el) el.textContent = text;
};
async function record(root, sound, I) {
  if (F.job) return;
  const tl = F.tl;
  const canvas = $(root, "[data-film-canvas]");
  const ctx = canvas.getContext("2d");
  const job = (F.job = { cancelled: false, sound });
  const bar = $(root, "[data-film-bar]");
  bar.hidden = false;
  $(root, "[data-film-stage]").classList.toggle("is-live", !calm());
  root
    .querySelectorAll("[data-bc^=film-make], [data-bc=film-slides]")
    .forEach((b) => b.setAttribute("aria-disabled", "true"));
  $(root, "[data-bc=film-cancel]").hidden = false;
  $(root, "[data-film-result]").replaceChildren();
  setStatus(root, I.S("Getting the pictures ready.", "Preparando las imágenes."));
  let audio = null;
  try {
    const imgs = await loadArt(tl, F.band);
    drawFrame(ctx, tl, imgs, 0);
    const stream = canvas.captureStream(30);
    if (sound) {
      audio = motif(tl);
      for (const t of audio.stream.getAudioTracks()) stream.addTrack(t);
    }
    const mime = mimeOf();
    const rec = new MediaRecorder(stream, {
      ...(mime ? { mimeType: mime } : {}),
      videoBitsPerSecond: 2_500_000,
    });
    const chunks = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise((res) => (rec.onstop = res));
    setStatus(
      root,
      I.S(
        "Making the film. Keep this tab open and in front until it finishes.",
        "Haciendo la película. Mantén esta pestaña abierta y al frente hasta que termine.",
      ),
    );
    rec.start(1000);
    const t0 = performance.now();
    let lastText = -1;
    await new Promise((resolve) => {
      const tick = () => {
        const t = performance.now() - t0;
        if (job.cancelled || t >= tl.total) return resolve();
        drawFrame(ctx, tl, imgs, t);
        bar.value = t;
        const sec = Math.floor(t / 10000);
        if (sec !== lastText) {
          lastText = sec;
          bar.setAttribute(
            "aria-valuetext",
            I.S(
              `${Math.round(t / 1000)} of ${Math.round(tl.total / 1000)} seconds drawn`,
              `${Math.round(t / 1000)} de ${Math.round(tl.total / 1000)} segundos dibujados`,
            ),
          );
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
    if (!job.cancelled) {
      drawFrame(ctx, tl, imgs, tl.total - 1);
      await new Promise((r) => setTimeout(r, 250));
    }
    const wall = performance.now() - t0;
    rec.state !== "inactive" && rec.stop();
    await done;
    if (job.cancelled)
      return void setStatus(
        root,
        I.S("Stopped. Nothing was saved.", "Detenido. No se guardó nada."),
      );
    const blob = new Blob(chunks, { type: rec.mimeType || mime || "video/webm" });
    showResult(root, blob, { sound, wall, hasAudio: stream.getAudioTracks().length > 0 }, I);
  } catch (e) {
    setStatus(
      root,
      I.S(
        `The film could not be made on this device (${e.name || "error"}). The slideshow shows the same scenes.`,
        `No se pudo hacer la película en este dispositivo (${e.name || "error"}). La presentación muestra las mismas escenas.`,
      ),
    );
    F.slides = true;
  } finally {
    audio?.ac.close().catch(() => {});
    F.job = null;
    bar.value = 0;
    bar.hidden = true;
    $(root, "[data-film-stage]")?.classList.remove("is-live");
    root
      .querySelectorAll("[data-bc^=film-make], [data-bc=film-slides]")
      .forEach((b) => b.removeAttribute("aria-disabled"));
    const cancel = $(root, "[data-bc=film-cancel]");
    if (cancel) cancel.hidden = true;
  }
}
function showResult(root, blob, meta, I) {
  if (F.result) URL.revokeObjectURL(F.result.url);
  const url = URL.createObjectURL(blob);
  F.result = { url };
  const ext = blob.type.includes("mp4") ? "mp4" : "webm";
  const name = `bridge-city-${F.band}-season-${F.season}-film${meta.sound ? "" : "-no-audio"}.${ext}`;
  const box = $(root, "[data-film-result]");
  box.dataset.bytes = String(blob.size);
  box.dataset.ms = String(Math.round(meta.wall));
  box.dataset.audio = String(meta.hasAudio);
  box.dataset.mime = blob.type;
  box.innerHTML = toHtml(
    html`<h2 tabindex="-1" data-bc-focus-film>
        ${I.T("Your film is ready", "Tu película está lista")}
      </h2>
      <video
        controls
        playsinline
        preload="metadata"
        src="${url}"
        aria-label="${I.S("Class film with captions", "Película de la clase con subtítulos")}"
      ></video>
      <p>
        <a class="btn btn-primary btn-big" href="${url}" download="${name}" data-film-download
          >${icon("download")} ${I.T("Save the film", "Guardar la película")}</a
        >
        <span class="bc-small"
          >${meta.sound ? I.T("With sound.", "Con sonido.") : I.T("No audio.", "Sin audio.")}
          ${I.T("Captions are part of the picture.", "Los subtítulos son parte de la imagen.")}</span
        >
      </p>
      <p class="bc-small">
        ${I.T("The file stays on this device until you save or share it.", "El archivo se queda en este dispositivo hasta que lo guardes o lo compartas.")}
      </p>`,
  );
  setStatus(
    root,
    I.S("The film is ready. Save it below.", "La película está lista. Guárdala abajo."),
  );
  $(box, "[data-bc-focus-film]")?.focus();
}

// ── the page ─────────────────────────────────────────────────────────────────
const cueText = (c) =>
  html`<p lang="en" ${c.quote ? raw(' class="bc-mine"') : ""}>${c.en}</p>
    ${c.es ? html`<p lang="es" class="bc-small">${c.es}</p>` : ""}`;
function slideHTML(I) {
  const s = F.tl.scenes[F.i];
  const last = F.i === F.tl.scenes.length - 1;
  return html`<section class="bc-film-slides" aria-label="${I.S("Slideshow", "Presentación")}">
    <figure class="bc-panel">
      <div class="bc-pic" aria-hidden="true">${raw(svgOf(s.art.at(-1), F.band))}</div>
      <figcaption>
        <h2 tabindex="-1" data-bc-focus-film>
          ${I.T(`Scene ${F.i + 1} of ${F.tl.scenes.length}`, `Escena ${F.i + 1} de ${F.tl.scenes.length}`)}
        </h2>
        ${s.cues.map(cueText)}
      </figcaption>
    </figure>
    <div class="bc-nav">
      <button
        type="button"
        class="btn btn-big"
        data-bc="film-slide"
        data-v="-1"
        data-fk="film-back"
        ${F.i ? "" : raw('aria-disabled="true"')}
      >
        ${I.T("Back", "Atrás")}
      </button>
      ${last ? html`<button type="button" class="btn btn-big" data-bc="film-slides-off" data-fk="film-off">${I.T("Close the slideshow", "Cerrar la presentación")}</button>` : html`<button type="button" class="btn btn-primary btn-big" data-bc="film-slide" data-v="1" data-fk="film-next">${I.T("Next", "Siguiente")}</button>`}
    </div>
  </section>`;
}
export function filmHTML(I, base) {
  const kit = F.kit.film;
  const rec = canRecord();
  const lines = F.shown.length ? F.shown : F.examples;
  return html`<div class="bc bc-film">
    ${backHTML(I, base.band)}
    <h1 tabindex="-1" data-bc-focus>${I.T(kit.title[0], kit.title[1])}</h1>
    <p>${I.T(kit.intro[0], kit.intro[1])}</p>
    <fieldset class="bc-film-set">
      <legend>${I.T("Season", "Temporada")}</legend>
      <label
        >${I.T("Season", "Temporada")}
        <select data-bc-film-season>
          ${[1, 2, 3].map((n) => html`<option value="${n}" ${raw(n === F.season ? "selected" : "")}>${n}: ${F.calendar.seasons[n - 1].name[0]}</option>`)}
        </select></label
      >
    </fieldset>
    <fieldset class="bc-film-set" data-film-lines>
      <legend>${I.T("Sentences in the film", "Oraciones en la película")}</legend>
      <p class="bc-small">
        ${F.shown.length ? I.T("These are the sentences chosen for the window on this device. Up to four go in.", "Estas son las oraciones elegidas para la vitrina de este dispositivo. Caben hasta cuatro.") : I.T("Example class. This device has no chosen sentences yet, so the film uses sample answers from the season’s own episodes and says so on screen.", "Clase de ejemplo. Este dispositivo todavía no tiene oraciones elegidas, así que la película usa respuestas de muestra de los episodios de la temporada y lo dice en pantalla.")}
      </p>
      <ul class="bc-pick" role="list">
        ${lines.map(
          (l, i) =>
            html`<li>
              <label class="bc-check"
                ><input
                  type="checkbox"
                  data-bc-film-line
                  value="${i}"
                  ${raw(F.picked.has(i) ? "checked" : "")}
                />
                <span lang="en">${l}</span></label
              >
            </li>`,
        )}
      </ul>
    </fieldset>
    <div class="bc-film-actions">
      ${
        rec
          ? html`<button
                type="button"
                class="btn btn-primary btn-big"
                data-bc="film-make-sound"
                data-fk="film-sound"
              >
                ${icon("play")} ${I.T("Make the film, with sound", "Hacer la película, con sonido")}
              </button>
              <button
                type="button"
                class="btn btn-big"
                data-bc="film-make-silent"
                data-fk="film-silent"
              >
                ${I.T("Make the film, no audio", "Hacer la película, sin audio")}
              </button>`
          : html`<p class="bc-demo" role="note">
              ${I.T("This browser cannot record video. The same film is below as a slideshow with captions.", "Este navegador no puede grabar video. La misma película está abajo como una presentación con subtítulos.")}
            </p>`
      }
      <button type="button" class="btn btn-big" data-bc="film-slides" data-fk="film-slides">
        ${I.T("Show as a slideshow", "Mostrar como presentación")}
      </button>
      <button type="button" class="btn btn-big" data-bc="film-cancel" data-fk="film-cancel" hidden>
        ${I.T("Stop", "Detener")}
      </button>
    </div>
    <p class="bc-small">
      ${I.T("The film takes about a minute and a half to make, because it is recorded as it is drawn. Sound is a few soft notes written into the file; nothing plays aloud.", "La película tarda como un minuto y medio en hacerse, porque se graba mientras se dibuja. El sonido son unas notas suaves escritas en el archivo; no se oye nada en voz alta.")}
    </p>
    <p role="status" aria-live="polite" data-film-status></p>
    <div class="bc-film-stage" data-film-stage><canvas width="${W}" height="${H}" data-film-canvas aria-hidden="true"></canvas></div>
    <progress class="bc-film-bar" data-film-bar max="${FILM_MS}" value="0" aria-label="${I.S("Film progress", "Avance de la película")}" hidden></progress>
    <div data-film-result tabindex="-1"></div>
    ${F.slides ? slideHTML(I) : ""}
    <section class="bc-film-script" aria-labelledby="bcFilmT">
      <h2 id="bcFilmT">${I.T("What is in the film", "Qué hay en la película")}</h2>
      <ol class="bc-film-list">
        ${F.tl.scenes.map((s) => html`<li>${s.cues.map(cueText)}</li>`)}
      </ol>
    </section>
  </div>`;
}
export function filmChange(e, root, I) {
  if (F.job) return true;
  const t = e.target;
  if (t.matches?.("[data-bc-film-season]")) {
    const keep = { band: F.band, calendar: F.calendar };
    void openFilm(keep, Number(t.value)).then(() => repaint(root, I, "h1"));
    return true;
  }
  if (t.matches?.("[data-bc-film-line]")) {
    const on = [...root.querySelectorAll("[data-bc-film-line]:checked")].map((x) =>
      Number(x.value),
    );
    F.picked = new Set(on.slice(0, 4));
    if (on.length > 4) t.checked = false;
    F.tl = timeline();
    const list = root.querySelector(".bc-film-list");
    list.innerHTML = toHtml(F.tl.scenes.map((s) => html`<li>${s.cues.map(cueText)}</li>`));
    return true;
  }
  return false;
}
function repaint(root, I, focus) {
  root.innerHTML = toHtml(filmHTML(I, { band: F.band }));
  const to =
    focus === "h1"
      ? root.querySelector("[data-bc-focus]")
      : root.querySelector(`[data-fk="${CSS.escape(focus)}"]`) ||
        root.querySelector("[data-bc-focus-film]");
  to?.focus({ preventScroll: true });
}
/** Returns true when the click was ours. */
export function filmClick(b, I, root) {
  if (!F || b.getAttribute("aria-disabled") === "true") return true;
  const k = b.dataset.bc;
  if (k === "film-make-sound" || k === "film-make-silent")
    return (void record(root, k === "film-make-sound", I), true);
  if (k === "film-cancel") return (void (F.job && (F.job.cancelled = true)), true);
  if (F.job) return true;
  if (k === "film-slides") {
    F.slides = true;
    F.i = 0;
    repaint(root, I, "film-next");
    return true;
  }
  if (k === "film-slides-off") {
    F.slides = false;
    repaint(root, I, "film-slides");
    return true;
  }
  if (k === "film-slide") {
    F.i = Math.max(0, Math.min(F.tl.scenes.length - 1, F.i + Number(b.dataset.v)));
    repaint(root, I, Number(b.dataset.v) > 0 ? "film-next" : "film-back");
    return true;
  }
  return false;
}
export function closeFilm() {
  if (F?.job) F.job.cancelled = true;
  if (F?.result) URL.revokeObjectURL(F.result.url);
  F = null;
}
export const filmHref = (band) => pathHref(band, "film");
