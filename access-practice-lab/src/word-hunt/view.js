// Home Word Hunt (/word-hunt). A learner or family member finds real things at home or in class, either with the
// device camera (objects recognised on the device by the vendored MediaPipe detector, camera.js) or by tapping
// things in a picture room (scenes.js). Juno the fox names each one in English and Spanish and reads it aloud.
// Found words join "My Hunt" on this device and can be added to word review (the Living Dictionary, /wordbook).
//
// Privacy: no frame, image or label leaves the device; the only requests are the vendored static files.
// Safety: only authored allowlist words (content/word-hunt/words.json) at confidence >= 0.6 are suggested, "person"
// is always ignored, and a camera suggestion is named only after the learner confirms "Is it a ...? Yes".
import { crumbsHTML, setComponentsI18n } from "../components.js";
import { mascot } from "../games/art.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { speak, speakSpanish, stop as stopSpeech } from "../speech.js";
import { announce, BASE, ensureStylesheet, html, safeJson, storage, toHtml } from "../util.js";
import { normalizeEntry } from "../vocab-ecosystem/model.js";
import { mergeImported } from "../vocab-ecosystem/store.js";
import { releaseDetector, reloadForCamera, startCamera } from "./camera.js";
import {
  buildIndex,
  markFound,
  missionProgress,
  normalizeState,
  pickCandidate,
  reviewEntryFor,
  STORE_KEY,
} from "./model.js";
import {
  cardHTML,
  collectionHTML,
  huntHTML,
  missionOf,
  missionsHTML,
  V,
} from "./templates.js";

let I = makeI18n("en");
let index = null;
let wordsPromise = null;
let root = null;
let band = "3-5";
const S = {
  mode: "picture",
  current: null,
  session: null,
  pending: null,
  memory: undefined,
  skip: new Map(),
};

const loadWords = () => {
  wordsPromise ||= fetch(`${BASE}/content/word-hunt/words.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`word-hunt: words.json ${res.status}`);
      return res.json();
    })
    .catch((error) => {
      wordsPromise = null;
      throw error;
    });
  return wordsPromise;
};
const readState = () => normalizeState(safeJson(storage.get(STORE_KEY), null));
const writeState = (state) => storage.set(STORE_KEY, JSON.stringify(state));
const $ = (sel) => root?.querySelector(sel);
const reducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export async function render(ctx) {
  stopSession();
  I = i18nFor(ctx);
  setComponentsI18n(I);
  band = ctx.band || "3-5";
  await ensureStylesheet("src/word-hunt/word-hunt.css");
  index = buildIndex(await loadWords());
  Object.assign(V, { I, index, mode: S.mode });
  const state = readState();
  if (!index.missions.some((m) => m.id === state.mission)) state.mission = index.missions[0].id;
  const current = S.current && index.byId.get(S.current);
  const foundCount = Object.keys(state.found).filter((id) => index.byId.has(id)).length;
  return {
    title: I.S("Home Word Hunt", "Búsqueda de palabras en casa"),
    html: html`${crumbsHTML([
        [I.S("Home", "Inicio"), `${BASE}/`],
        [I.S("Home Word Hunt", "Búsqueda de palabras en casa"), null],
      ])}
      <div class="wh-page">
        <header class="wh-hero">
          <div class="wh-hero-fox" aria-hidden="true">${mascot("juno", band, "hi", 112)}</div>
          <div>
            <p class="eyebrow">${I.T("Words around you", "Palabras a tu alrededor")}</p>
            <h1 tabindex="-1">${I.T("Home Word Hunt", "Búsqueda de palabras en casa")}</h1>
            <p class="wh-lead">
              ${I.T("Find real things at home or at school. Juno the fox tells you each name in English and Spanish.", "Encuentra cosas reales en casa o en la escuela. Juno, la zorra, te dice cada nombre en inglés y en español.")}
            </p>
          </div>
        </header>
        <section class="wh-missions" aria-labelledby="wh-missions-title">
          <h2 id="wh-missions-title">${I.T("Pick a mission", "Elige una misión")}</h2>
          <ul class="wh-mission-list" data-wh-missions>
            ${missionsHTML(state)}
          </ul>
        </section>
        <div class="wh-layout">
          <section class="wh-hunt panel" aria-labelledby="wh-hunt-title" data-wh-hunt>
            ${huntHTML(state)}
          </section>
          <aside class="wh-side" aria-label="${I.S("Juno and your word", "Juno y tu palabra")}">
            <div class="wh-fox-say">
              <div class="wh-fox-mini" aria-hidden="true">
                ${mascot("juno", band, current ? "cheer" : "think", 64)}
              </div>
              <p data-wh-fox>
                ${current ? I.T(`You found the ${current.en}! In Spanish: ${current.es}.`, `¡Encontraste ${current.es}! En inglés: ${current.en}.`) : I.T("Find something, and I will tell you its name.", "Encuentra algo y te diré su nombre.")}
              </p>
            </div>
            <div class="wh-card-slot" data-wh-card-slot>${cardHTML(current)}</div>
          </aside>
        </div>
        <section class="wh-collection panel" aria-labelledby="wh-collection-title">
          <div class="wh-collection-head">
            <h2 id="wh-collection-title">🧺 ${I.T("My Hunt", "Mi búsqueda")}</h2>
            <p data-wh-total>
              ${I.T(`${foundCount} words found`, `${foundCount} palabras encontradas`)}
            </p>
          </div>
          <div data-wh-collection>${collectionHTML(state)}</div>
          <p class="fine">
            ${I.T("Your words stay on this device. Nothing here is a score.", "Tus palabras se quedan en este dispositivo. Nada aquí es una calificación.")}
            <a href="${BASE}/wordbook"
              >${I.T("Open my word review", "Abrir mi repaso de palabras")}</a
            >
          </p>
        </section>
      </div>`,
  };
}

function placeSpots() {
  for (const spot of root?.querySelectorAll("[data-box]") || []) {
    const [left, top, width, height] = spot.dataset.box.split(",");
    Object.assign(spot.style, {
      left: `${left}%`,
      top: `${top}%`,
      width: `${width}%`,
      height: `${height}%`,
    });
  }
}

function paint(state = readState()) {
  const missions = $("[data-wh-missions]");
  if (missions) missions.innerHTML = toHtml(missionsHTML(state));
  const count = Object.keys(state.found).filter((id) => index.byId.has(id)).length;
  const total = $("[data-wh-total]");
  if (total) total.innerHTML = toHtml(I.T(`${count} words found`, `${count} palabras encontradas`));
  const collection = $("[data-wh-collection]");
  if (collection) collection.innerHTML = toHtml(collectionHTML(state));
}

function paintHunt(state = readState()) {
  stopSession();
  const hunt = $("[data-wh-hunt]");
  if (hunt) hunt.innerHTML = toHtml(huntHTML(state));
  placeSpots();
}

function paintCard(word) {
  const slot = $("[data-wh-card-slot]");
  if (slot) slot.innerHTML = toHtml(cardHTML(word));
  const fox = $("[data-wh-fox]");
  if (fox && word)
    fox.innerHTML = toHtml(
      I.T(
        `You found the ${word.en}! In Spanish: ${word.es}.`,
        `¡Encontraste ${word.es}! En inglés: ${word.en}.`,
      ),
    );
}

function fly(word) {
  const from = $("[data-wh-card] .wh-word-art");
  const to = $(`[data-wh-chip="${word.id}"]`);
  if (!from || !to || reducedMotion() || typeof from.animate !== "function") return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const ghost = from.cloneNode(true);
  ghost.classList.add("wh-ghost");
  Object.assign(ghost.style, {
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
  });
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = ghost.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      {
        transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(0.8)`,
        opacity: 1,
        offset: 0.55,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0.2 },
    ],
    { duration: 700, easing: "cubic-bezier(.2,.7,.3,1)" },
  );
  const done = () => {
    ghost.remove();
    to.classList.add("is-new");
  };
  anim.onfinish = done;
  anim.oncancel = done;
}

function collect(word, via) {
  const before = readState();
  const { state, isNew } = markFound(before, word.id, via);
  if (isNew) writeState(state);
  S.current = word.id;
  paintCard(word);
  paint(state);
  if (via === "picture") {
    const spot = $(`[data-wh-spot="${word.id}"]`);
    if (spot) {
      spot.classList.add("is-found");
      spot.setAttribute(
        "aria-label",
        I.S(
          `${word.en}, found. In Spanish: ${word.es}`,
          `${word.en}, encontrada. En español: ${word.es}`,
        ),
      );
      if (!spot.querySelector(".wh-spot-tag"))
        spot.insertAdjacentHTML(
          "beforeend",
          toHtml(html`<span class="wh-spot-tag" aria-hidden="true">${word.en}</span>`),
        );
    }
  }
  const head = $(".wh-hunt-count");
  const p = missionProgress(missionOf(state.mission), state.found);
  if (head)
    head.textContent = I.S(
      `${p.done} of ${p.total} words found`,
      `${p.done} de ${p.total} palabras encontradas`,
    );
  announce(
    I.S(
      `Found: ${word.en}. In Spanish: ${word.es}. ${p.done} of ${p.total} found.`,
      `Encontraste ${word.es}. En inglés: ${word.en}. ${p.done} de ${p.total} encontradas.`,
    ),
    { toast: false },
  );
  if (isNew) fly(word);
  speak(word.en, { lang: "en-US" }).then((ok) => ok && speakSpanish(word.es));
}

function setStatus(text, warn = false) {
  const el = $("[data-wh-status]");
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("is-warn", warn);
}

function showConfirm(word) {
  S.pending = word;
  const box = $("[data-wh-confirm]");
  if (!box) return;
  box.hidden = false;
  box.innerHTML = toHtml(
    html`<p class="wh-confirm-q" id="wh-confirm-q">
        ${I.T(`Is it a ${word.en}?`, `¿Es ${word.es}?`)}
      </p>
      <div class="wh-confirm-actions" role="group" aria-labelledby="wh-confirm-q">
        <button type="button" class="btn btn-primary" data-wh-yes="${word.id}">
          👍 ${I.T("Yes", "Sí")}
        </button>
        <button type="button" class="btn" data-wh-no="${word.id}">
          ${I.T("Not quite", "No exactamente")}
        </button>
      </div>`,
  );
  announce(
    I.S(
      `Juno asks: is it a ${word.en}? Choose Yes or Not quite.`,
      `Juno pregunta: ¿es ${word.es}? Elige Sí o No exactamente.`,
    ),
    { toast: false },
  );
}

function hideConfirm() {
  S.pending = null;
  const box = $("[data-wh-confirm]");
  if (box) {
    box.hidden = true;
    box.innerHTML = "";
  }
}

function onFrame(detections) {
  if (S.pending) return;
  const now = Date.now();
  for (const [label, until] of S.skip) if (until < now) S.skip.delete(label);
  const { word, memory } = pickCandidate(index, detections, S.memory, new Set(S.skip.keys()));
  S.memory = memory;
  if (word) showConfirm(word);
}

async function startSession() {
  const video = $(".wh-video");
  if (!video || S.session) return;
  const startBtn = $("[data-wh-cam-start]");
  const stopBtn = $("[data-wh-cam-stop]");
  if (startBtn) startBtn.disabled = true;
  const token = {};
  S.session = token;
  try {
    const session = await startCamera(video, {
      allowlist: index.words.map((w) => w.label),
      onFrame,
      onStatus: (status) => {
        if (S.session !== token) return;
        if (status === "asking")
          setStatus(
            I.S(
              "Your browser will ask to use the camera.",
              "Tu navegador va a pedir permiso para usar la cámara.",
            ),
          );
        if (status === "loading")
          setStatus(I.S("Getting Juno ready to look…", "Preparando a Juno para mirar…"));
        if (status === "running")
          setStatus(
            I.S(
              "Juno is looking. Hold one thing in front of the camera.",
              "Juno está mirando. Pon una cosa frente a la cámara.",
            ),
          );
        if (status !== "asking") {
          video.closest(".wh-cam-frame")?.removeAttribute("hidden");
          if (stopBtn) stopBtn.hidden = false;
          if (startBtn) startBtn.hidden = true;
        }
      },
    });
    if (S.session !== token) session.stop();
    else S.session = session;
  } catch (error) {
    if (S.session === token) S.session = null;
    video.srcObject?.getTracks?.().forEach((t) => t.stop());
    video.srcObject = null;
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.hidden = false;
    }
    if (stopBtn) stopBtn.hidden = true;
    video.closest(".wh-cam-frame")?.setAttribute("hidden", "");
    const denied = error?.name === "NotAllowedError" || error?.name === "SecurityError";
    setStatus(
      denied
        ? I.S(
            "The camera was not allowed. That is fine: the picture hunt has the same words.",
            "No se permitió la cámara. No pasa nada: la búsqueda con dibujos tiene las mismas palabras.",
          )
        : I.S(
            "The camera or the object finder could not start on this device. Try the picture hunt.",
            "La cámara o el buscador de objetos no pudo empezar en este dispositivo. Prueba la búsqueda con dibujos.",
          ),
      true,
    );
  }
}

/** Stop the camera: every track ends and the preview is cleared. Safe when nothing is running. */
function stopSession() {
  const session = S.session;
  S.session = null;
  S.memory = undefined;
  if (session?.stop) session.stop();
  const video = root?.querySelector(".wh-video");
  if (video?.srcObject) {
    for (const track of video.srcObject.getTracks?.() || []) track.stop();
    video.srcObject = null;
  }
  hideConfirm();
}

function onVisibility() {
  if (document.visibilityState !== "hidden" || !S.session) return;
  stopSession();
  const startBtn = $("[data-wh-cam-start]");
  const stopBtn = $("[data-wh-cam-stop]");
  if (startBtn) {
    startBtn.hidden = false;
    startBtn.disabled = false;
  }
  if (stopBtn) stopBtn.hidden = true;
  $(".wh-cam-frame")?.setAttribute("hidden", "");
  setStatus(
    I.S(
      "The camera stopped while the page was hidden. Tap Start camera to go on.",
      "La cámara se apagó mientras la página estaba oculta. Toca Encender la cámara para seguir.",
    ),
  );
}

export function mount(el) {
  root = el;
  placeSpots();
  document.removeEventListener("visibilitychange", onVisibility);
  document.addEventListener("visibilitychange", onVisibility);
}

export function unmount() {
  stopSession();
  releaseDetector();
  document.removeEventListener("visibilitychange", onVisibility);
  root = null;
}

const dataOf = (button, name) => button.getAttribute(name);

export function onClick(event) {
  const button = event.target.closest?.("button");
  if (!button || !root?.contains(button) || !index) return false;
  const word = (attr) => index.byId.get(dataOf(button, attr));
  if (button.hasAttribute("data-wh-mission")) {
    const state = { ...readState(), mission: dataOf(button, "data-wh-mission") };
    writeState(state);
    paint(state);
    paintHunt(state);
    $(`[data-wh-mission="${state.mission}"]`)?.focus();
    const m = missionOf(state.mission);
    announce(I.S(`${m.en} chosen.`, `Elegiste: ${m.es}.`), { toast: false });
  } else if (button.hasAttribute("data-wh-mode")) {
    S.mode = dataOf(button, "data-wh-mode") === "camera" ? "camera" : "picture";
    V.mode = S.mode;
    paintHunt();
    $(`[data-wh-mode="${S.mode}"]`)?.focus();
  } else if (button.hasAttribute("data-wh-spot")) {
    const w = word("data-wh-spot");
    if (w) collect(w, "picture");
  } else if (button.hasAttribute("data-wh-cam-reload")) {
    reloadForCamera();
  } else if (button.hasAttribute("data-wh-cam-start")) {
    void startSession();
  } else if (button.hasAttribute("data-wh-cam-stop")) {
    stopSession();
    paintHunt();
    $("[data-wh-cam-start]")?.focus();
  } else if (button.hasAttribute("data-wh-yes")) {
    const w = word("data-wh-yes");
    hideConfirm();
    // Give the learner time with the card before Juno asks about the same thing again.
    if (w) S.skip.set(w.label, Date.now() + 20000);
    S.memory = undefined;
    $("[data-wh-cam-stop]")?.focus();
    if (w) collect(w, "camera");
  } else if (button.hasAttribute("data-wh-no")) {
    const w = word("data-wh-no");
    if (w) S.skip.set(w.label, Date.now() + 8000);
    hideConfirm();
    S.memory = undefined;
    setStatus(I.S("Thanks! Juno will keep looking.", "¡Gracias! Juno seguirá mirando."));
  } else if (button.hasAttribute("data-wh-say-en")) {
    const w = word("data-wh-say-en");
    if (w) speak([w.en, w.frameEn], { lang: "en-US" });
  } else if (button.hasAttribute("data-wh-say-es")) {
    const w = word("data-wh-say-es");
    if (w)
      speakSpanish(`${w.es}. ${w.frameEs}`).then(
        (r) =>
          r === "no-voice" &&
          announce(
            I.S(
              "This device has no Spanish voice.",
              "Este dispositivo no tiene una voz en español.",
            ),
          ),
      );
  } else if (button.hasAttribute("data-wh-review")) {
    const w = word("data-wh-review");
    if (!w) return true;
    mergeImported([normalizeEntry(reviewEntryFor(w))]);
    paintCard(w);
    $("[data-wh-card] a")?.focus();
    announce(I.S(`${w.en} is in your word review.`, `${w.en} está en tu repaso de palabras.`), {
      tone: "success",
    });
  } else return false;
  if (button.hasAttribute("data-wh-mission") || button.hasAttribute("data-wh-mode")) stopSpeech();
  return true;
}
