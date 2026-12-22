// Future Language Lab — Language Director Studio stage (system "director").
//
// The student's three story beats become a small film: a 16:9 theater with a backdrop chosen from the setting name,
// mood lighting, stickers for the things each beat names (director-art.js), a caption strip, a clapperboard,
// and a filmstrip of the three acts. The place is a painting (stage-paint.js) over the drawn backdrop, and each scene
// has its own camera shot. The whole picture is static SVG/HTML first; "Play my film" adds one focal
// motion at a time (clapper snap, a slow Ken Burns push, the spoken beat as a subtitle). Under calm motion the film
// just switches acts with subtitles. The original controls and data attributes are kept exactly.

import { html, icon, raw } from "../util.js";
import { BACKDROPS, backdropFor, moodLayer, propDefs, propsFor } from "./director-art.js";
import { MOOD_DEFS, paintedMood, setArt, shotStyle } from "./stage-paint.js";
import { reducedMotion } from "./stage-motion.js";

const INK = "#15324a";
// The things the student names land in the corner of the shot as small round stickers, so the painting stays clear.
const SLOT_X = [294, 252, 210];
const SLOT_Y = 154;

function slotsSVG(beat, act) {
  const ids = propsFor(beat);
  return SLOT_X.map((cx, k) => {
    const id = ids[k];
    return `<g class="fl-sticker" data-fl-sticker="${k}"${id ? "" : ' visibility="hidden"'}><circle cx="${cx}" cy="${SLOT_Y}" r="18" fill="#fffdf7" stroke="#f0b443" stroke-width="2"/><use data-fl-slot="${k}" href="${id ? `#flp-${id}` : ""}" x="${cx - 13}" y="${SLOT_Y - 13}" width="26" height="26"${act != null ? ` data-fl-slot-act="${act}"` : ""}/></g>`;
  }).join("");
}

const paint = (href, style) =>
  `<image class="fl-th-paint" href="${href}" width="320" height="180" preserveAspectRatio="xMidYMid slice" style="${style}"/>`;

function clapperSVG(act) {
  return `<g class="fl-clap" transform="translate(12 12)">
    <rect x="0" y="12" width="44" height="30" rx="3" fill="${INK}"/>
    <text x="22" y="34" text-anchor="middle" class="fl-clap-num" data-fl-clap-num fill="#fafcff">${act + 1}</text>
    <g class="fl-clap-stick"><rect x="0" y="2" width="44" height="9" rx="2" fill="#fafcff" stroke="${INK}" stroke-width="1.6"/>
      <path d="M6 2 L12 11 M18 2 L24 11 M30 2 L36 11" stroke="${INK}" stroke-width="3"/></g>
  </g>`;
}

const label = (I, setting, mood, beats) =>
  `${setting}, ${mood}. ${beats.map((b, i) => `${I.S(`Scene ${i + 1}`, `Escena ${i + 1}`)}: ${String(b || "").trim() || "…"}`).join(" ")}`;

function theaterHTML(I, mission, setting, mood, beats, act) {
  const art = setArt(mission, setting);
  const bd = backdropFor(setting);
  const acts = beats
    .map(
      (b, i) =>
        `<g class="fl-th-act" data-fl-act="${i}"${i === act ? "" : ' visibility="hidden"'}>${slotsSVG(b)}</g>`,
    )
    .join("");
  return html`<div
    class="fl-theater fl-th--${bd} fl-th-mood--${mood}${art ? " is-painted" : ""}"
    role="img"
    aria-label="${label(I, setting, mood, beats)}"
    data-fl-th-prefix="${I.S("Scene", "Escena")}"
  >
    ${raw(`<svg class="fl-theater-svg" viewBox="0 0 320 180" aria-hidden="true" focusable="false">
      <defs>${propDefs()}${MOOD_DEFS}<clipPath id="fl-th-clip"><rect width="320" height="180" rx="10"/></clipPath></defs>
      <g clip-path="url(#fl-th-clip)">
        <g class="fl-th-backdrop">${BACKDROPS[bd]}${art ? paint(art.src, shotStyle(mission, art, act)) : ""}</g>
        ${art ? paintedMood(mood) : moodLayer(mood)}
        ${acts}
      </g>
      ${clapperSVG(act)}
      <rect width="320" height="180" rx="10" fill="none" stroke="${INK}" stroke-width="2.5"/>
    </svg>`)}
  </div>`;
}

function filmstripHTML(I, mission, setting, mood, beats, act) {
  const art = setArt(mission, setting);
  const bd = backdropFor(setting);
  return html`<div
    class="fl-filmstrip"
    role="group"
    aria-label="${I.S("Scenes in my film", "Escenas de mi película")}"
  >
    ${beats.map(
      (b, i) =>
        html`<button
          type="button"
          class="fl-film-thumb${i === act ? " is-current" : ""}"
          data-fl-film-act="${i}"
          data-shot="${art ? shotStyle(mission, art, i) : ""}"
          aria-pressed="${i === act ? "true" : "false"}"
        >
          ${raw(`<svg viewBox="0 0 320 180" aria-hidden="true" focusable="false">${BACKDROPS[bd]}${art ? `${paint(art.thumb, shotStyle(mission, art, i))}${paintedMood(mood)}` : ""}<g class="fl-stickers">${slotsSVG(b, i)}</g></svg>`)}
          <span>${I.T(`Scene ${i + 1}`, `Escena ${i + 1}`)}</span>
        </button>`,
    )}
  </div>`;
}

/**
 * Stage HTML for a director mission. `setting` and `mood` are the chosen select values; `beats` the three beats.
 * Keeps data-fl-dir-setting, data-fl-dir-mood and data-fl-narrate-story. The scene boxes are sceneBoxesHTML().
 */
export function directorStageHTML(
  mission,
  { I, setting, mood, beats = ["", "", ""], act = 0 } = {},
) {
  const set = setting || mission.settings?.[0] || "Stage";
  const md = mood || mission.moods?.[0] || "bright";
  const list = [0, 1, 2].map((i) => beats[i] ?? "");
  const cur = Math.max(0, Math.min(2, Number(act) || 0));
  return html`<div class="fl-stage-card fl-director-stage" data-fl-act-current="${cur}">
    <figure class="fl-theater-frame">
    ${theaterHTML(I, mission, set, md, list, cur)}
    <figcaption class="fl-th-caption" data-fl-th-caption>
      <strong class="fl-th-act-label" data-fl-th-label
        >${I.S(`Scene ${cur + 1}`, `Escena ${cur + 1}`)}</strong
      >
      <span data-fl-th-text lang="en">${String(list[cur] || "").trim() || "…"}</span>
    </figcaption>
    </figure>
    ${filmstripHTML(I, mission, set, md, list, cur)}
    <div class="fl-director-bar">
      <label
        >${I.T("Setting:", "Escenario:")}
        <select data-fl-dir-setting>
          ${(mission.settings || []).map((s) => html`<option value="${s}" ${s === set ? "selected" : ""}>${s}</option>`)}
        </select>
      </label>
      <label
        >${I.T("Mood:", "Ambiente:")}
        <select data-fl-dir-mood>
          ${(mission.moods || []).map((m) => html`<option value="${m}" ${m === md ? "selected" : ""}>${m}</option>`)}
        </select>
      </label>
      <button type="button" class="fl-mini-btn fl-play-film" data-fl-narrate-story>
        ${icon("volume")} ${I.T("Play my film", "Ver mi película")}
      </button>
    </div>
    <p class="fl-twr-banner">
      <strong>${I.T(mission.twrFocus?.en || "", mission.twrFocus?.es || "")}</strong>
    </p>
  </div>`;
}

/** The three scene boxes. They sit in the answer panel, beside the film they play in. */
export function sceneBoxesHTML({ I, beats = ["", "", ""], act = 0 }) {
  const list = [0, 1, 2].map((i) => beats[i] ?? "");
  return html`<div class="fl-beats-list">
      ${list.map(
        (b, idx) =>
          html`<div class="fl-beat-row${idx === act ? " is-on" : ""}" data-fl-scene-row="${idx}">
            <div class="fl-beat-head">
              <strong>${I.T(`Scene ${idx + 1}`, `Escena ${idx + 1}`)}</strong>
              <div class="fl-beat-move">
                <button
                  type="button"
                  class="fl-mini-btn"
                  data-fl-beat-move="${idx}:-1"
                  ${idx === 0 ? "disabled" : ""}
                  aria-label="${I.S(`Move scene ${idx + 1} up`, `Subir escena ${idx + 1}`)}"
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="fl-mini-btn"
                  data-fl-beat-move="${idx}:1"
                  ${idx === 2 ? "disabled" : ""}
                  aria-label="${I.S(`Move scene ${idx + 1} down`, `Bajar escena ${idx + 1}`)}"
                >
                  ↓
                </button>
              </div>
            </div>
            <textarea
              class="fl-beat-input"
              rows="2"
              data-fl-beat="${idx}"
              aria-label="${I.S(`Write scene ${idx + 1}`, `Escena ${idx + 1}`)}"
            >
${b}</textarea>
          </div>`,
      )}
    </div>`;
}

// ── In-place updates (browser only) ────────────────────────────────────────────────────────────
const stageOf = (rootEl) =>
  rootEl?.closest?.(".fl-director-stage") ||
  rootEl?.querySelector?.(".fl-director-stage") ||
  rootEl;
const beatText = (stage, i) =>
  stage?.ownerDocument?.querySelector(`[data-fl-beat="${i}"]`)?.value ?? "";

function patchSlots(uses, beat) {
  const ids = propsFor(beat);
  for (const u of uses) {
    const id = ids[Number(u.dataset.flSlot)];
    const href = id ? `#flp-${id}` : "";
    if (u.getAttribute("href") !== href) u.setAttribute("href", href);
    const sticker = u.closest("[data-fl-sticker]");
    if (id) sticker?.removeAttribute("visibility");
    else sticker?.setAttribute("visibility", "hidden");
  }
}

function setCaption(stage, i, text) {
  const lab = stage.querySelector("[data-fl-th-label]");
  const prefix = stage.querySelector("[data-fl-th-prefix]")?.dataset.flThPrefix || "Scene";
  if (lab) lab.textContent = `${prefix} ${i + 1}`;
  const t = stage.querySelector("[data-fl-th-text]");
  if (t) t.textContent = String(text || "").trim() || "…";
}

/** Show act `idx` (0-2) on the theater, the caption, the clapper and the filmstrip (filmstrip click handler). */
export function showAct(rootEl, idx) {
  const stage = stageOf(rootEl);
  if (!stage?.querySelectorAll) return;
  const i = Math.max(0, Math.min(2, Number(idx) || 0));
  stage.dataset.flActCurrent = String(i);
  for (const g of stage.querySelectorAll("[data-fl-act]")) {
    if (Number(g.dataset.flAct) === i) g.removeAttribute("visibility");
    else g.setAttribute("visibility", "hidden");
  }
  for (const b of stage.querySelectorAll("[data-fl-film-act]")) {
    const on = Number(b.dataset.flFilmAct) === i;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.classList.toggle("is-current", on);
    const cam = on && b.dataset.shot && stage.querySelector(".fl-theater .fl-th-paint");
    if (cam) cam.style.cssText = b.dataset.shot;
  }
  for (const row of stage.ownerDocument.querySelectorAll("[data-fl-scene-row]"))
    row.classList.toggle("is-on", Number(row.dataset.flSceneRow) === i);
  const num = stage.querySelector("[data-fl-clap-num]");
  if (num) num.textContent = String(i + 1);
  setCaption(stage, i, beatText(stage, i));
}

/** While typing beats: restage props, thumbnails, caption and the theater's text alternative. No rerender. */
export function updateDirectorLive(rootEl, beats = []) {
  const stage = stageOf(rootEl);
  if (!stage?.querySelectorAll) return;
  for (const g of stage.querySelectorAll("[data-fl-act]")) {
    patchSlots(g.querySelectorAll("[data-fl-slot]"), beats[Number(g.dataset.flAct)]);
  }
  for (const b of stage.querySelectorAll("[data-fl-film-act]")) {
    patchSlots(b.querySelectorAll("[data-fl-slot]"), beats[Number(b.dataset.flFilmAct)]);
  }
  const cur = Number(stage.dataset.flActCurrent) || 0;
  if (!stage.classList.contains("is-playing")) setCaption(stage, cur, beats[cur]);
  const th = stage.querySelector(".fl-theater");
  if (th) {
    const prefix = th.dataset.flThPrefix || "Scene";
    const head = (th.getAttribute("aria-label") || "").split(". ")[0];
    th.setAttribute(
      "aria-label",
      `${head}. ${[0, 1, 2].map((i) => `${prefix} ${i + 1}: ${String(beats[i] || "").trim() || "…"}`).join(" ")}`,
    );
  }
}

// ── Play my film ───────────────────────────────────────────────────────────────────────────────
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function subtitleWords(stage, text) {
  const t = stage.querySelector("[data-fl-th-text]");
  if (!t) return [];
  t.textContent = "";
  const words = String(text || "")
    .split(/\s+/)
    .filter(Boolean);
  return words.map((w, i) => {
    const s = document.createElement("span");
    s.className = "fl-word";
    s.textContent = w;
    t.append(s);
    if (i < words.length - 1) t.append(" ");
    return s;
  });
}

/**
 * Play the three acts: snap the clapper, push slowly into the backdrop, speak each beat with `speak(text,
 * { onBoundary })` and show it as a subtitle with the spoken word highlighted. Calm motion: act switching and
 * subtitles only. Any key or click outside the play button stops it. Returns { stop(), done }.
 */
export function playFilm(rootEl, beats = [], { speak, stopSpeech } = {}) {
  const stage = stageOf(rootEl);
  let stopped = false;
  let release;
  const stoppedP = new Promise((r) => {
    release = r;
  });
  const anims = [];
  const playBtn = () => stage?.querySelector?.("[data-fl-narrate-story]");
  const onAny = (e) => {
    if (playBtn()?.contains(e.target)) return;
    ctl.stop();
  };
  const ctl = {
    stop() {
      if (stopped) return;
      stopped = true;
      release();
      for (const a of anims) a.cancel?.();
      stopSpeech?.();
      document.removeEventListener("keydown", onAny, true);
      document.removeEventListener("pointerdown", onAny, true);
      stage?.classList?.remove("is-playing");
      if (stage)
        setCaption(
          stage,
          Number(stage.dataset.flActCurrent) || 0,
          beats[Number(stage.dataset.flActCurrent) || 0],
        );
    },
    done: null,
  };
  if (!stage?.querySelector || typeof document === "undefined") {
    ctl.done = Promise.resolve();
    return ctl;
  }
  stage.classList.add("is-playing");
  setTimeout(() => {
    if (stopped) return;
    document.addEventListener("keydown", onAny, true);
    document.addEventListener("pointerdown", onAny, true);
  }, 0);
  const calm = reducedMotion();
  ctl.done = (async () => {
    for (let i = 0; i < 3 && !stopped; i++) {
      showAct(stage, i);
      const text = String(beats[i] || "").trim();
      const words = subtitleWords(stage, text || "…");
      if (!calm) {
        for (const a of anims.splice(0)) a.cancel?.();
        const stick = stage.querySelector(".fl-clap-stick");
        if (stick?.animate)
          anims.push(
            stick.animate([{ transform: "rotate(-24deg)" }, { transform: "rotate(0deg)" }], {
              duration: 260,
              easing: "cubic-bezier(.5,0,.8,.4)",
            }),
          );
        const bd = stage.querySelector(".fl-th-backdrop");
        if (bd?.animate)
          anims.push(
            bd.animate(
              [
                { transform: "scale(1)" },
                { transform: `scale(1.06) translate(${i === 1 ? -6 : 6}px, -3px)` },
              ],
              { duration: 7000, easing: "ease-out", fill: "forwards" },
            ),
          );
      }
      const starts = [];
      let pos = 0;
      for (const w of text.split(/\s+/).filter(Boolean)) {
        const at = text.indexOf(w, pos);
        starts.push(at);
        pos = at + w.length;
      }
      let cur = -1;
      const onBoundary = (e) => {
        if (e?.name && e.name !== "word") return;
        let k = 0;
        while (k + 1 < starts.length && starts[k + 1] <= (Number(e?.charIndex) || 0)) k++;
        words[cur]?.classList.remove("is-speaking");
        cur = k;
        words[k]?.classList.add("is-speaking");
      };
      if (text && speak)
        await Promise.race([Promise.resolve(speak(text, { onBoundary })), stoppedP]);
      else await Promise.race([wait(1400), stoppedP]);
      words[cur]?.classList.remove("is-speaking");
      if (!stopped) await Promise.race([wait(calm ? 300 : 500), stoppedP]);
    }
    if (!stopped) {
      stopped = true;
      document.removeEventListener("keydown", onAny, true);
      document.removeEventListener("pointerdown", onAny, true);
      stage.classList.remove("is-playing");
      for (const a of anims) a.cancel?.();
      setCaption(stage, 2, beats[2]);
    }
  })();
  return ctl;
}
