// Talk to Bridge City — /access-practice-lab/talk-worlds[/<scene>][?tab=<band>]
// Real conversations with six city characters, understood on the device by authored scene graphs (no model, no
// network beyond the lab's own static files). Captions first; read-aloud is off until the learner turns it on.
// Recording uses the on-device recorder only (never window.SpeechRecognition): the learner hears themselves, then types.
import { logAttempt } from "../../../shared/award/event-log.js";
import { createLocalRecorder } from "../../../shared/award/on-device-speech.js";
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE, ensureStylesheet, esc, raw, rawText } from "../util.js";
import { fillLine, noteSupport, respond, startConversation } from "./engine.js";
import { summarize } from "./summary.js";
import { BANDS, validateScene } from "./validate.js";

const CONTENT = `${BASE}/content/talk-city`;
const ART = `${BASE}/pictures/talk-city`;
const BAND_OF = { K: "K-1", 1: "K-1", "2-3": "2-3", "3-5": "3-5", "4-5": "3-5", "6-8": "6-8" };
const LEVELS = ["starting", "growing", "expanding"];
const KLU_LABEL = {
  "ask-for-help": ["Ask for help", "Pedir ayuda"],
  "give-directions": ["Give directions", "Dar indicaciones"],
  "explain-process": ["Explain a process", "Explicar un proceso"],
  "opinion-reason": ["Opinion with a reason", "Opinión con una razón"],
  retell: ["Retell", "Volver a contar"],
  compare: ["Compare", "Comparar"],
};

const cache = { index: null, scenes: new Map(), svg: new Map() };
let session = null; // { scene, cast, state, level, logged }
let timers = [];
let audioUrl = "";
let recorder = null;
let recording = false;

const getJson = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
};
async function loadIndex() {
  cache.index ||= await getJson(`${CONTENT}/index.json`);
  return cache.index;
}
async function loadScene(id) {
  if (!cache.scenes.has(id)) cache.scenes.set(id, await getJson(`${CONTENT}/scenes/${id}.json`));
  return cache.scenes.get(id);
}
async function loadPortrait(castId) {
  if (!cache.svg.has(castId)) {
    const r = await fetch(`${ART}/${castId}.svg`);
    cache.svg.set(castId, r.ok ? await r.text() : "");
  }
  return cache.svg.get(castId);
}

/** Markup-safe output from the lab's i18n helpers (they return a plain string or raw markup). */
const out = (v) => (typeof v === "string" ? esc(v) : rawText(v));
const reduceMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function bandOf(ctx, index) {
  const asked = String(ctx.route?.tab || "")
    .toUpperCase()
    .replace("K-1", "K-1");
  const wanted = index.bands.find((b) => b.toUpperCase() === asked);
  return wanted || BAND_OF[ctx.band] || "6-8";
}

function mapHTML(I, index, band) {
  const tabs = BANDS.map(
    (b) =>
      `<a class="tc-band" href="${BASE}/talk-worlds?tab=${b}" ${b === band ? 'aria-current="page"' : ""}>${esc(b === "K-1" ? "K–1" : b.replace("-", "–"))}</a>`,
  ).join("");
  const places = index.cast
    .map((c) => {
      const scenes = index.scenes.filter((s) => s.cast === c.id && s.band === band);
      const links = scenes
        .map(
          (s) =>
            `<a class="btn btn-primary tc-go" href="${BASE}/talk-worlds/${esc(s.id)}?tab=${band}">${out(I.T(s.title.en, s.title.es))}<span class="tc-klu">${out(I.T(...KLU_LABEL[s.klu]))}</span></a>`,
        )
        .join("");
      return `<li class="tc-place">
        <img src="${ART}/${esc(c.id)}.svg" width="72" height="72" alt="" />
        <div><p class="tc-place-name"><span class="tc-pin" aria-hidden="true">${c.pin}</span>${out(I.T(c.place.en, c.place.es))}</p>
        <p class="tc-place-who">${esc(c.name)} · ${out(I.T(c.role.en, c.role.es))}</p>${links}</div>
      </li>`;
    })
    .join("");
  return `<div class="tc">
    ${rawText(crumbsHTML([[I.S("Home", "Inicio"), `${BASE}/`], [I.S("Talk to Bridge City", "Habla con Bridge City")]], { i18n: I }))}
    <h1>${out(I.T("Talk to Bridge City", "Habla con Bridge City"))}</h1>
    <p class="tc-lead">${out(I.T("Pick a place on the map and have a real conversation with the person there. Type your answers, or record yourself first and listen. Everything stays on this device.", "Elige un lugar del mapa y conversa de verdad con la persona que está allí. Escribe tus respuestas, o grábate primero y escúchate. Todo se queda en este dispositivo."))}</p>
    <nav class="tc-bands" aria-label="${esc(I.S("Grade band", "Grupo de grados"))}">${tabs}</nav>
    <img class="tc-map" src="${ART}/city-map.svg" width="560" height="300" alt="${esc(I.S("Map of Bridge City: six numbered places around a river with a bridge. The same places are listed below.", "Mapa de Bridge City: seis lugares numerados alrededor de un río con un puente. Los mismos lugares aparecen abajo."))}" />
    <ol class="tc-places">${places}</ol>
  </div>`;
}

function stageHTML(I, scene, cast, portrait) {
  const levelOpts = [
    [
      "own",
      I.S("On my own", "Por mi cuenta"),
      I.S(
        "No sentence starters. Help is there if you open it.",
        "Sin inicios de oración. Hay ayuda si la abres.",
      ),
    ],
    [
      "starting",
      I.S("Starting", "Comenzando"),
      I.S("Short sentence starters.", "Inicios de oración cortos."),
    ],
    [
      "growing",
      I.S("Growing", "Creciendo"),
      I.S("Longer sentence starters.", "Inicios de oración más largos."),
    ],
    [
      "expanding",
      I.S("Expanding", "Ampliando"),
      I.S("Starters with joining words.", "Inicios con palabras de enlace."),
    ],
  ]
    .map(
      ([v, label, hint], i) =>
        `<label class="tc-level"><input type="radio" name="tcLevel" value="${v}" ${i === 0 ? "checked" : ""} /><span><strong>${esc(label)}</strong> ${esc(hint)}</span></label>`,
    )
    .join("");
  return `<div class="tc tc-scene">
    ${rawText(crumbsHTML([[I.S("Home", "Inicio"), `${BASE}/`], [I.S("Talk to Bridge City", "Habla con Bridge City"), `${BASE}/talk-worlds?tab=${scene.band}`], [I.S(scene.title.en, scene.title.es)]], { i18n: I }))}
    <h1>${out(I.T(scene.title.en, scene.title.es))}</h1>
    <p class="tc-goal"><strong>${out(I.T("Your goal:", "Tu meta:"))}</strong> ${out(I.T(scene.goal.en, scene.goal.es))}</p>
    <div class="tc-stage">
      <figure class="tc-character">
        <div class="tc-portrait" data-expr="listening">${portrait}</div>
        <figcaption><strong>${esc(cast.name)}</strong><br />${out(I.T(cast.role.en, cast.role.es))} · ${out(I.T(cast.place.en, cast.place.es))}</figcaption>
      </figure>
      <div class="tc-talk">
        <form class="tc-setup" data-tc-setup>
          <fieldset><legend>${out(I.T("How do you want to talk?", "¿Cómo quieres conversar?"))}</legend>${levelOpts}</fieldset>
          <button class="btn btn-primary" type="submit">${out(I.T("Start talking", "Empezar a conversar"))}</button>
        </form>
        <div class="tc-chat" data-tc-chat hidden></div>
      </div>
    </div>
  </div>`;
}

export async function render(ctx) {
  await ensureStylesheet("src/talk-city/talk-city.css");
  const I = i18nFor(ctx);
  const title = I.S("Talk to Bridge City", "Habla con Bridge City");
  const index = await loadIndex();
  const id = ctx.route?.id;
  const entry = index.scenes.find((s) => s.id === id);
  if (!entry) {
    session = null;
    return { title, html: raw(mapHTML(I, index, bandOf(ctx, index))) };
  }
  const scene = await loadScene(id);
  const cast = index.cast.find((c) => c.id === scene.cast);
  const check = validateScene(
    scene,
    index.cast.map((c) => c.id),
  );
  if (!check.ok) {
    console.error("[talk-city]", id, check.errors);
    return {
      title,
      html: raw(
        `<section class="panel empty-state"><h1>${out(I.T("This conversation is not ready yet.", "Esta conversación todavía no está lista."))}</h1><p><a class="btn btn-primary" href="${BASE}/talk-worlds">${out(I.T("Back to the city map", "Volver al mapa de la ciudad"))}</a></p></section>`,
      ),
    };
  }
  if (session?.scene.id !== scene.id)
    session = { scene, cast, state: null, level: "own", logged: false };
  const portrait = await loadPortrait(cast.id);
  return {
    title: `${I.S(scene.title.en, scene.title.es)} · ${title}`,
    html: raw(stageHTML(I, scene, cast, portrait)),
  };
}


// ── Conversation UI ───────────────────────────────────────────────────────────────────────────────────────────────
function chatHTML(I) {
  const { scene, level } = session;
  const own = level === "own";
  const sound = Boolean(session.sound);
  return `<div class="tc-log" role="log" aria-live="polite" tabindex="0" aria-label="${esc(I.S("Conversation", "Conversación"))}" data-tc-log></div>
    <div class="tc-summary" data-tc-summary hidden></div>
    <form class="tc-reply" data-tc-reply>
      <label for="tcInput">${out(I.T("Your answer in English", "Tu respuesta en inglés"))}</label>
      <textarea id="tcInput" rows="2" class="lp-control" autocomplete="off" spellcheck="true" lang="en"></textarea>
      <div class="tc-row">
        <button class="btn btn-primary" type="submit" data-tc-send>${out(I.T("Send", "Enviar"))}</button>
        <button class="btn btn-secondary" type="button" data-tc-again>${out(I.T("Say it again, please", "Repítelo, por favor"))}</button>
      </div>
    </form>
    <div class="tc-frames" data-tc-frames ${own ? "hidden" : ""}>
      <p class="tc-frames-title">${out(I.T("Sentence starters (tap one to put it in the box)", "Inicios de oración (toca uno para ponerlo en la caja)"))}</p>
      <div class="tc-chips" data-tc-chips></div>
    </div>
    <div class="tc-tools">
      ${own ? `<button class="btn btn-secondary" type="button" data-tc-help>${out(I.T("Show sentence starters", "Mostrar inicios de oración"))}</button>` : ""}
      <button class="btn btn-secondary" type="button" data-tc-rec aria-pressed="false">${out(I.T("Record my answer", "Grabar mi respuesta"))}</button>
      <button class="btn btn-secondary" type="button" data-tc-sound aria-pressed="${sound}">${out(I.T("Read replies aloud", "Leer respuestas en voz alta"))}</button>
      <button class="btn btn-secondary" type="button" data-tc-hear>${out(I.T("Hear the last line", "Escuchar la última línea"))}</button>
    </div>
    <div class="tc-recording" data-tc-recording hidden>
      <p>${out(I.T("Your recording. It stays on this device. Listen, then type what you said.", "Tu grabación. Se queda en este dispositivo. Escúchala y luego escribe lo que dijiste."))}</p>
      <audio controls data-tc-audio></audio>
    </div>
    <p class="tc-status" role="status" data-tc-status></p>
    <p class="tc-note">${out(I.T(`Practice conversation with ${session.cast.name}. Nothing is scored.`, `Conversación de práctica con ${session.cast.name}. No hay puntaje.`))}</p>`;
}

function bubble(I, who, en, es) {
  const li = document.createElement("div");
  if (who === "me") {
    li.className = "tc-msg tc-msg--me";
    li.innerHTML = `<span class="tc-who">${out(I.T("You", "Tú"))}</span><p>${esc(en)}</p>`;
  } else {
    li.className = "tc-msg tc-msg--char";
    li.lang = "en";
    li.innerHTML = `<span class="tc-who">${esc(session.cast.name)}</span><p>${out(I.TARGET(en, es))}</p>`;
  }
  return li;
}

function setExpr(root, expr) {
  const p = root.querySelector(".tc-portrait");
  if (p) p.dataset.expr = expr;
}

function renderFrames(root) {
  const { scene, state } = session;
  const box = root.querySelector("[data-tc-chips]");
  if (!box || state.done) return;
  const node = scene.nodes[state.node];
  const level = session.level === "own" ? "growing" : session.level;
  box.innerHTML = (node.frames[level] || [])
    .concat(level === "expanding" ? [] : node.frames[LEVELS[LEVELS.indexOf(level) + 1]] || [])
    .map(
      (f) =>
        `<button type="button" class="tc-chip" data-tc-frame lang="en">${esc(fillLine(scene, f, state.memory, "en"))}</button>`,
    )
    .join("");
}

function finish(root, I) {
  const { scene, state, cast } = session;
  const sum = summarize(scene, state, cast.name);
  if (!session.logged) {
    // A record that the practice happened and whether help was used. No skill and no correctness is claimed.
    logAttempt({
      itemId: `talk-city:${scene.id}`,
      skills: [],
      correct: false,
      scaffoldLevel: state.supported ? 4 : 1,
      source: "conversation-practice",
    });
    session.logged = true;
  }
  root.querySelector("[data-tc-reply]").hidden = true;
  root.querySelector("[data-tc-frames]").hidden = true;
  for (const sel of [".tc-tools", "[data-tc-recording]", "[data-tc-status]"]) root.querySelector(sel)?.setAttribute("hidden", "");
  const box = root.querySelector("[data-tc-summary]");
  box.hidden = false;
  box.innerHTML = `<h2 tabindex="-1">${out(I.T("What you did in this conversation", "Lo que hiciste en esta conversación"))}</h2>
    <ul>${sum.observations.map((o) => `<li>${out(I.T(o.en, o.es))}</li>`).join("")}</ul>
    ${sum.best ? `<p class="tc-best-label">${out(I.T("Your best sentence:", "Tu mejor oración:"))}</p><blockquote lang="en">${esc(sum.best)}</blockquote>` : ""}
    <p>${sum.independent ? out(I.T("You talked on your own, with no starters.", "Conversaste por tu cuenta, sin inicios de oración.")) : out(I.T("You used sentence starters or help in this talk.", "Usaste inicios de oración o ayuda en esta conversación."))}</p>
    <div class="tc-row">
      <button class="btn btn-primary" type="button" data-tc-replay>${out(I.T("Replay our conversation", "Repetir nuestra conversación"))}</button>
      <button class="btn btn-secondary" type="button" data-tc-restart>${out(I.T("Talk again", "Conversar otra vez"))}</button>
      <a class="btn btn-secondary" href="${BASE}/talk-worlds?tab=${scene.band}">${out(I.T("Back to the city map", "Volver al mapa de la ciudad"))}</a>
    </div>`;
  box.querySelector("h2").focus();
}

function say(lines) {
  if (session.sound)
    speak(
      lines.map((l) => l.en),
      { lang: "en-US", persona: "guide" },
    );
}

function startChat(root, I) {
  const { scene } = session;
  session.state = startConversation(scene, { independent: session.level === "own" });
  session.logged = false;
  const chat = root.querySelector("[data-tc-chat]");
  chat.innerHTML = chatHTML(I);
  chat.hidden = false;
  root.querySelector("[data-tc-setup]").hidden = true;
  const log = chat.querySelector("[data-tc-log]");
  const first = session.state.transcript[0];
  log.append(bubble(I, "char", first.en, first.es));
  renderFrames(root);
  say([first]);
  wireChat(root, I);
  chat.querySelector("#tcInput").focus();
}

function wireChat(root, I) {
  const chat = root.querySelector("[data-tc-chat]");
  const input = chat.querySelector("#tcInput");
  const log = chat.querySelector("[data-tc-log]");
  const status = chat.querySelector("[data-tc-status]");
  const send = chat.querySelector("[data-tc-send]");
  let busy = false;

  const submit = (text) => {
    if (busy || !String(text).trim()) return;
    const result = respond(session.scene, session.state, text);
    if (!result) return;
    busy = true;
    send.disabled = true;
    log.append(bubble(I, "me", text.trim()));
    input.value = "";
    setExpr(root, "thinking");
    const dots = document.createElement("div");
    dots.className = "tc-typing";
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = "<span></span><span></span><span></span>";
    log.append(dots);
    dots.scrollIntoView?.({ block: "nearest" });
    timers.push(
      setTimeout(
        () => {
          dots.remove();
          for (const l of result.lines) log.append(bubble(I, "char", l.en, l.es));
          setExpr(root, result.expression);
          log.lastElementChild?.scrollIntoView?.({ block: "nearest" });
          say(result.lines);
          busy = false;
          send.disabled = false;
          if (result.offerFrames && session.level === "own")
            chat.querySelector("[data-tc-help]")?.classList.add("tc-pulse");
          if (result.done) finish(root, I);
          else {
            renderFrames(root);
            input.focus();
          }
        },
        reduceMotion() ? 150 : 700,
      ),
    );
  };

  chat.querySelector("[data-tc-reply]").addEventListener("submit", (e) => {
    e.preventDefault();
    submit(input.value);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(input.value);
    }
  });
  chat
    .querySelector("[data-tc-again]")
    .addEventListener("click", () =>
      submit(I.S("Can you say that again, please?", "Can you say that again, please?")),
    );
  chat.querySelector("[data-tc-help]")?.addEventListener("click", (e) => {
    noteSupport(session.state, "frames");
    chat.querySelector("[data-tc-frames]").hidden = false;
    e.currentTarget.remove();
    renderFrames(root);
    chat.querySelector("[data-tc-chips] button")?.focus();
  });
  chat.querySelector("[data-tc-chips]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tc-frame]");
    if (!b) return;
    noteSupport(session.state, "frames");
    input.value = b.textContent;
    input.focus();
    const gap = input.value.indexOf("___");
    if (gap >= 0) input.setSelectionRange(gap, gap + 3);
  });
  chat.querySelector("[data-tc-sound]").addEventListener("click", (e) => {
    session.sound = !session.sound;
    session.setPrefs?.({ talkCitySound: session.sound });
    e.currentTarget.setAttribute("aria-pressed", String(session.sound));
    if (!session.sound) stopSpeech();
  });
  chat.querySelector("[data-tc-hear]").addEventListener("click", () => {
    const last = [...session.state.transcript].reverse().find((t) => t.who === "character");
    if (last) speak(last.en, { lang: "en-US", persona: "guide" });
  });
  const recBtn = chat.querySelector("[data-tc-rec]");
  recBtn.addEventListener("click", async () => {
    recorder ||= createLocalRecorder();
    if (!recording) {
      const r = await recorder.start();
      if (!r.ok) {
        status.textContent = I.S(
          "The microphone is not available. You can type your answer.",
          "El micrófono no está disponible. Puedes escribir tu respuesta.",
        );
        return;
      }
      recording = true;
      recBtn.setAttribute("aria-pressed", "true");
      recBtn.textContent = I.S("Stop recording", "Parar la grabación");
      status.textContent = I.S(
        "Recording. Say your answer, then press Stop.",
        "Grabando. Di tu respuesta y luego presiona Parar.",
      );
      return;
    }
    const r = await recorder.stop();
    recording = false;
    recBtn.setAttribute("aria-pressed", "false");
    recBtn.textContent = I.S("Record my answer", "Grabar mi respuesta");
    if (r.ok && r.url) {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = r.url;
      chat.querySelector("[data-tc-audio]").src = audioUrl;
      chat.querySelector("[data-tc-recording]").hidden = false;
      status.textContent = I.S(
        "Recording ready. Listen, then type what you said.",
        "Grabación lista. Escúchala y escribe lo que dijiste.",
      );
    }
  });
  chat.querySelector("[data-tc-summary]").addEventListener("click", (e) => {
    if (e.target.closest("[data-tc-restart]")) {
      stopSpeech();
      startChat(root, I);
    } else if (e.target.closest("[data-tc-replay]")) replay(root);
  });
}

/** Read the characters' side of the conversation aloud, highlighting each line as it is read (the text is always on screen). */
function replay(root) {
  const items = [...root.querySelectorAll("[data-tc-log] .tc-msg")];
  // Only the characters' authored lines are read aloud. A learner's own words never go to a speech voice: on
  // Chromebooks the preferred "Google" voices are network voices, and student text stays on the device.
  const read = [];
  session.state.transcript.forEach((t, k) => {
    if (t.who !== "student") read.push(k);
  });
  speak(
    read.map((k) => session.state.transcript[k].en),
    {
      lang: "en-US",
      onSegment: (i) => items.forEach((el, k) => el.classList.toggle("is-reading", k === read[i])),
    },
  ).then(() => items.forEach((el) => el.classList.remove("is-reading")));
}

export function mount(root, ctx) {
  const form = root.querySelector("[data-tc-setup]");
  if (!form || !session) return;
  const I = i18nFor(ctx);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    session.level = new FormData(form).get("tcLevel") || "own";
    startChat(root, I);
  });
}

export function unmount() {
  for (const t of timers) clearTimeout(t);
  timers = [];
  if (recording) recorder?.stop();
  recording = false;
  recorder = null;
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = "";
  stopSpeech();
}
