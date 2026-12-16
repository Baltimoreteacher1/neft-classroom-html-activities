// Holo Tour (/art-museum/holo): one artwork, four stations (Listen, Read, Speak, Write) in a fixed order, then a
// holographic exhibit card for the learner's Holo Vault. One station is open at a time so the screen never asks for
// more than one thing. Loaded on demand by views/art-museum.js. No timers. Progress stays on this device.
import { languageHelpHTML } from "./art-museum-help.js";
import { artSVG } from "../art-museum/art.js";
import { FUNCTIONS } from "../art-museum/frames.js";
import {
  holoArtworks,
  holoCards,
  holoDone,
  listenItem,
  markStation,
  nextStation,
  readItem,
  reviewLabel,
  STATIONS,
} from "../art-museum/holo-model.js";
import { HOTSPOTS } from "../art-museum/hotspots.js";
import { BAND_DEMAND } from "../art-museum/model.js";
import { recorderHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { isRecording } from "../recorder.js";
import { canSpeak, speak, stop as stopSpeech } from "../speech.js";
import { html, raw } from "../util.js";
import { markDomain } from "./art-museum-kit.js";

export const HOLO_REC = "art-museum:holo:";
// Wrong picks (eliminated choices) and one feedback line survive the re-render after a pick.
let st = { artId: "", wrong: { listen: [], read: [] }, flash: null, focus: false, minted: "" };

const crumbs = (I, band, hrefFor, art) =>
  html`<nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
    <a href="${hrefFor(band, "")}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a>
    <span aria-hidden="true">/</span>
    ${art ? html`<a href="${hrefFor(band, "holo")}">Holo Tour</a> <span aria-hidden="true">/</span> <span>${I.TO(art.title)}</span>` : html`<span>Holo Tour</span>`}
  </nav>`;

const stationOf = (id) => STATIONS.find((s) => s.id === id);

function cardHTML(I, band, art, entry, n, total) {
  const label = entry?.label || "";
  return html`<article class="holo-card" data-holo-tilt aria-labelledby="holoCardTitle-${art.id}">
    <div class="holo-card-inner">
      <div class="holo-card-top"><span>Holo Tour</span><span>${n} / ${total}</span></div>
      <div class="holo-card-art">${raw(artSVG(art.id))}</div>
      <h3 id="holoCardTitle-${art.id}" lang="en">${art.title.en}</h3>
      <p class="holo-card-move">${I.T(art.movement.en, art.movement.es)}</p>
      ${label ? html`<blockquote lang="en">“${label}”</blockquote>` : ""}
      <ul class="holo-card-stamps" aria-label="${I.S("Language used", "Lenguaje usado")}">
        ${STATIONS.map((s) => html`<li><span aria-hidden="true">${s.icon}</span> ${I.T(s.en, s.es)}</li>`)}
      </ul>
    </div>
    <span class="holo-card-sheen" aria-hidden="true"></span>
  </article>`;
}

function hubHTML(I, band, progress, hrefFor) {
  const arts = holoArtworks(band);
  const holo = progress.lab.holo || {};
  const cards = holoCards(holo);
  return html`<div class="am am-holo">
    ${crumbs(I, band, hrefFor, null)}
    <section class="holo-hero">
      <p class="holo-kicker">Holo Tour</p>
      <h1 tabindex="-1">
        ${I.T("One artwork. Listen, read, speak and write. Win one holo card.", "Una obra. Escucha, lee, habla y escribe. Gana una tarjeta holo.")}
      </h1>
      <p>
        ${I.T("Pick an artwork. Listen to the guide. Read the museum card. Speak like a guide. Write a label. Finish all four to get the holo card.", "Elige una obra. Escucha la guía. Lee la tarjeta del museo. Habla como guía. Escribe una etiqueta. Termina las cuatro partes para recibir la tarjeta holo.")}
      </p>
      <ol class="holo-legend" aria-label="${I.S("The four stations", "Las cuatro estaciones")}">
        ${STATIONS.map((s) => html`<li><span aria-hidden="true">${s.icon}</span> <strong>${I.T(s.en, s.es)}</strong> <small>${I.T(s.taskEn, s.taskEs)}</small></li>`)}
      </ol>
    </section>
    <section aria-labelledby="holoVault">
      <h2 id="holoVault">
        ${I.T(`Your Holo Vault: ${cards} of ${arts.length} cards`, `Tu bóveda: ${cards} de ${arts.length} tarjetas`)}
      </h2>
      <ul class="holo-vault">
        ${arts.map((a, i) => {
          const e = holo[a.id];
          const done = holoDone(e);
          const n = STATIONS.filter((s) => e?.[s.id]).length;
          return html`<li>
            ${
              done
                ? html`${cardHTML(I, band, a, e, i + 1, arts.length)}<a
                      class="btn small"
                      href="${hrefFor(band, "holo", i + 1)}"
                      >${I.T("Open", "Abrir")}<span class="visually-hidden"> ${a.title.en}</span></a
                    >`
                : html`<a
                    class="holo-slot ${n ? "is-started" : ""}"
                    href="${hrefFor(band, "holo", i + 1)}"
                  >
                    <span class="holo-slot-art">${raw(artSVG(a.id))}</span>
                    <strong lang="en">${a.title.en}</strong>
                    <span class="holo-pips" aria-hidden="true"
                      >${STATIONS.map((s) => html`<i class="${e?.[s.id] ? "is-on" : ""}"></i>`)}</span
                    >
                    <small
                      >${n ? I.T(`${n} of 4 stations. Keep going.`, `${n} de 4 estaciones. Sigue.`) : I.T("Start this tour", "Empieza este recorrido")}</small
                    >
                  </a>`
            }
          </li>`;
        })}
      </ul>
    </section>
    <p class="am-fine">
      ${I.T("This is practice, not a test. Your cards stay on this device. Your recordings are never sent.", "Esto es práctica, no una prueba. Tus tarjetas se quedan en este dispositivo. Tus grabaciones nunca se envían.")}
    </p>
  </div>`;
}

const feedback = (I) =>
  st.flash
    ? html`<p
        class="am-feedback holo-feedback ${st.flash.ok ? "is-ok" : ""}"
        role="status"
        aria-live="polite"
      >
        ${I.T(st.flash.en, st.flash.es)}
      </p>`
    : html`<p class="am-feedback holo-feedback" role="status" aria-live="polite"></p>`;

function choiceList(I, kind, choices, show) {
  return html`<div class="holo-choices" role="group" aria-labelledby="holoQ">
    ${choices.map((c) => {
      const out = st.wrong[kind].includes(c.key);
      return html`<button
        type="button"
        class="holo-choice ${out ? "is-out" : ""}"
        data-holo-pick="${kind}"
        data-key="${c.key}"
        ${out ? raw('aria-disabled="true"') : ""}
      >
        ${show(c)}${out ? html`<span class="visually-hidden">${I.S(" (not this one)", " (no es esta)")}</span>` : ""}
      </button>`;
    })}
  </div>`;
}

function listenHTML(I, band, art, tier) {
  const item = listenItem(band, art.id);
  const bilingual = tier === 3 || I.mode !== "en";
  const voice = canSpeak();
  return html`<h2 id="holoStation" tabindex="-1">
      👂 ${I.T("Listen: the audio guide", "Escuchar: la audioguía")}
    </h2>
    <p>
      ${I.T("Press play. Listen to the guide talk about the artwork. Then choose the art word you heard.", "Presiona reproducir. Escucha a la guía hablar de la obra. Luego elige la palabra de arte que oíste.")}
    </p>
    ${
      voice
        ? html`<button type="button" class="holo-play" data-holo-play="${item.script.en}">
            <span class="holo-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span
            ><span data-holo-play-label
              >${I.T("Play the audio guide", "Reproducir la audioguía")}</span
            >
          </button>`
        : html`<p class="am-note">
            ${I.T("This device cannot read out loud. Read the guide's words below. Or ask a partner to read them to you.", "Este dispositivo no puede leer en voz alta. Lee abajo las palabras de la guía. O pide a un compañero que te las lea.")}
          </p>`
    }
    <details class="holo-transcript" ${!voice ? raw("open") : ""}>
      <summary>${I.T("Show the guide's words", "Mostrar las palabras de la guía")}</summary>
      <p lang="en">${item.script.en}</p>
      ${bilingual ? html`<p lang="es" class="am-fine">${item.script.es}</p>` : ""}
    </details>
    <h3 id="holoQ">
      ${I.T("Which art word did you hear?", "¿Qué palabra de arte oíste?")}
    </h3>
    ${choiceList(
      I,
      "listen",
      item.choices.map((c) => ({ ...c, key: c.en })),
      (c) =>
        html`<span class="holo-pic" aria-hidden="true">${c.pic}</span
          ><strong lang="en">${c.en}</strong
          >${bilingual ? html` <small lang="es">${c.es}</small>` : ""}`,
    )}
    ${feedback(I)}`;
}

function readHTML(I, band, art, tier) {
  const item = readItem(art.id);
  const audioFirst = tier === 3 || BAND_DEMAND[band]?.audioFirst;
  return html`<h2 id="holoStation" tabindex="-1">
      📖 ${I.T("Read: the museum card", "Leer: la ficha del museo")}
    </h2>
    <div class="holo-plate">
      <p class="holo-plate-title" lang="en">${art.title.en} · ${art.movement.en}</p>
      <p lang="en">${art.card.en}</p>
      ${tier === 3 ? html`<p lang="es" class="am-fine">${art.card.es}</p>` : ""}
      ${audioFirst ? html`<button type="button" class="ghost small" data-say="${art.card.en}">🔊 ${I.T("Hear the card", "Escuchar la ficha")}</button>` : ""}
    </div>
    <h3 id="holoQ" lang="en">${item.question.en}</h3>
    ${I.mode !== "en" || tier === 3 ? html`<p class="am-gloss" lang="es">${item.question.es}</p>` : ""}
    ${choiceList(
      I,
      "read",
      item.choices.map((c) => ({ ...c, key: c.id })),
      (c) =>
        html`<span lang="en">${c.en}</span
          >${tier === 3 ? html` <small lang="es">${c.es}</small>` : ""}`,
    )}
    ${feedback(I)}`;
}

function supportHTML(I, band, art, tier, kind) {
  const fn = FUNCTIONS[band]?.[kind] || FUNCTIONS["6-8"][kind];
  if (tier === 1)
    return html`<p class="am-starter">
      <span>${I.T("Start with:", "Empieza con:")}</span> <strong lang="en">${fn.starter.en}</strong>
    </p>`;
  return html`<div class="holo-support">
    <ul class="holo-frames">
      ${fn.frames.map((f) => html`<li lang="en">${f.en}${tier === 3 ? html` <small lang="es">${f.es}</small>` : ""}</li>`)}
    </ul>
    <div
      class="am-chips"
      role="group"
      aria-label="${I.S("Art words for this artwork", "Palabras de arte de esta obra")}"
    >
      ${art.vocab.map((w) => html`<button type="button" class="am-chip" data-holo-insert="${w.en}" lang="en">${tier === 3 ? html`<span aria-hidden="true">${w.pic}</span> ` : ""}${w.en}${tier === 3 ? html` <small lang="es">${w.es}</small>` : ""}</button>`)}
    </div>
  </div>`;
}

function speakHTML(I, band, art, tier) {
  const key = `${HOLO_REC}${art.id}`;
  const young = band === "K" || band === "1";
  return html`<h2 id="holoStation" tabindex="-1">
      🗣️ ${I.T("Speak: be the audio guide", "Hablar: sé la guía")}
    </h2>
    <p>
      ${
        young
          ? I.T(
              "Tell a visitor about this art. Name a color and a thing you see.",
              "Cuéntale a un visitante sobre esta obra. Nombra un color y una cosa que ves.",
            )
          : I.T(
              `Now you are the guide. Your visitor cannot see ${art.title.en}. Tell what is there, where it is and how it feels.`,
              `Ahora tú eres la guía. Tu visitante no puede ver ${art.title.en}. Di qué hay, dónde está y cómo se siente.`,
            )
      }
    </p>
    ${supportHTML(I, band, art, tier, "describe")}
    ${recorderHTML(key, { i18n: I, recording: isRecording(key) })}
    <p class="am-fine">
      ${I.T("No microphone? Say it to a partner. Then press the button.", "¿No tienes micrófono? Dilo a un compañero. Luego presiona el botón.")}
    </p>
    <button type="button" class="ghost" data-holo-partner>
      ${I.T("I said it to a partner", "Se lo dije a un compañero")}
    </button>
    ${feedback(I)}`;
}

function writeHTML(I, band, art, tier, entry) {
  const d = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
  return html`<h2 id="holoStation" tabindex="-1">
      ✏️ ${I.T("Write: the exhibit label", "Escribir: la etiqueta de la obra")}
    </h2>
    <p>
      ${I.T(`Write the label for this artwork. Visitors will read it. Use ${d.minWords} or more words. Use one art word.`, `Escribe la etiqueta de esta obra. Los visitantes la leerán. Usa ${d.minWords} palabras o más. Usa una palabra de arte.`)}
    </p>
    ${supportHTML(I, band, art, tier, "describe")}
    <label for="holoLabel"
      >${I.T("Your label (in English)", "Tu etiqueta (en inglés)")}</label
    >
    <textarea
      id="holoLabel"
      data-holo-label
      rows="${band === "K" || band === "1" ? 2 : 4}"
      maxlength="400"
      lang="en"
      spellcheck="true"
    >
${entry?.label || ""}</textarea>
    <button type="button" class="btn btn-primary" data-holo-check>
      ${I.T("Make my holo card", "Crear mi tarjeta holo")}
    </button>
    ${feedback(I)}`;
}

// The Holo core (rive/holo-core): a ring around four station nodes (Listen top, Read right, Speak bottom, Write
// left). This SVG is the whole picture without Rive; the Rive file draws the same thing over it, with motion.
const NODES = [
  [120, 24],
  [182, 86],
  [120, 148],
  [58, 86],
];
function holoCoreHTML(I, n) {
  const hex = Array.from({ length: 6 }, (_, k) => {
    const a = Math.PI / 6 + (k * Math.PI) / 3;
    return `${(120 + 22 * Math.cos(a)).toFixed(1)},${(86 + 22 * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  const nodes = NODES.map(
    ([x, y], i) =>
      `<circle cx="${x}" cy="${y}" r="11" fill="#12223a" stroke="#5fe3f0" stroke-width="2"/>${i < n ? `<circle cx="${x}" cy="${y}" r="7" fill="#5fe3f0"/>` : ""}`,
  ).join("");
  const svg =
    `<svg viewBox="0 0 240 180" aria-hidden="true" focusable="false"><circle cx="120" cy="86" r="88" fill="#0b1424"/>` +
    `<circle cx="120" cy="86" r="62" fill="none" stroke="#27466b" stroke-width="8"/>` +
    `<circle cx="120" cy="86" r="62" fill="none" stroke="#1aa89c" stroke-width="8" pathLength="100" stroke-dasharray="${n * 25} 100" transform="rotate(180 120 86)"/>` +
    `${nodes}<polygon points="${hex}" fill="#f6c453" stroke="#0b1424" stroke-width="3" stroke-linejoin="round"/></svg>`;
  return html`<div class="holo-core" data-holo-core data-stations="${String(n)}" role="img" aria-label="${I.S(`${n} of 4 stations done on this artwork`, `${n} de 4 estaciones hechas en esta obra`)}">${raw(svg)}</div>`;
}

let core = null; // the Rive controller for the core on screen
const loadStage = () => import("/assets/rive/rive-stage.js").catch(() => null);
function mountCore(host) {
  core?.dispose();
  core = null;
  const el = host.querySelector("[data-holo-core]");
  if (!el) return;
  const mint = st.fireMint;
  st.fireMint = false;
  const proxy = { inner: null, disposed: false, dispose() { this.disposed = true; this.inner?.dispose(); } };
  core = proxy;
  loadStage().then((m) => {
    if (!m || proxy.disposed || !el.isConnected) return;
    proxy.inner = m.mountRiveAsset(el, "holo-core", {
      fallback: el.querySelector("svg"),
      values: { stations: Number(el.dataset.stations) || 0 },
    });
    if (mint) proxy.inner.ready.then((on) => on && !proxy.disposed && proxy.inner.fire("mint"));
  });
}

function runHTML(I, band, progress, hrefFor, index) {
  const arts = holoArtworks(band);
  const art = arts[index];
  if (st.artId !== art.id)
    st = { artId: art.id, wrong: { listen: [], read: [] }, flash: null, focus: false, minted: "" };
  const entry = progress.lab.holo?.[art.id];
  const station = nextStation(entry);
  const tier = progress.tier;
  const listen = listenItem(band, art.id);
  const spot = entry?.listen ? (HOTSPOTS[art.id] || []).find((h) => h[2] === listen?.right) : null;
  const nextArt = arts.find((a, i) => i !== index && !holoDone(progress.lab.holo?.[a.id]));
  const nextHref = nextArt
    ? hrefFor(band, "holo", arts.indexOf(nextArt) + 1)
    : hrefFor(band, "holo");
  return html`<div class="am am-holo am-holo-run">
    ${crumbs(I, band, hrefFor, art)}
    <header class="holo-head">
      <div>
        <p class="holo-kicker">
          Holo Tour ·
          ${I.T(`Artwork ${index + 1} of ${arts.length}`, `Obra ${index + 1} de ${arts.length}`)}
        </p>
        <h1 lang="en">${art.title.en}</h1>
      </div>
      ${holoCoreHTML(I, STATIONS.filter((s) => entry?.[s.id]).length)}
    </header>
    <div class="holo-grid${station ? "" : " is-minted"}">
      <figure class="holo-stage">
        <div class="holo-frame">
          ${raw(artSVG(art.id, { label: I.S(art.alt.en, art.alt.es) }))}
          ${spot ? html`<span class="holo-ping" style="left:${(spot[0] / 4).toFixed(1)}%;top:${(spot[1] / 3).toFixed(1)}%" aria-hidden="true"></span>` : ""}
          <span class="holo-scan" aria-hidden="true"></span>
        </div>
        <figcaption>
          ${I.T(art.movement.en, art.movement.es)}${spot ? html` · <span lang="en">${I.T(`The ${spot[2]} is lit.`, `El/la ${spot[2]} está iluminado.`)}</span>` : ""}
        </figcaption>
      </figure>
      <div class="holo-panel">
        <ol class="holo-rail" aria-label="${I.S("Stations", "Estaciones")}">
          ${STATIONS.map((s) => {
            const done = entry?.[s.id];
            const on = s.id === station;
            return html`<li
              class="${done ? "is-done" : ""} ${on ? "is-on" : ""}"
              ${on ? raw('aria-current="step"') : ""}
            >
              <span class="holo-node" aria-hidden="true">${done ? "✓" : s.icon}</span>
              <span
                >${I.T(s.en, s.es)}${done ? html`<span class="visually-hidden">${I.S(" (done)", " (hecho)")}</span>` : ""}</span
              >
            </li>`;
          })}
        </ol>
        <section class="holo-station" data-holo-active aria-labelledby="holoStation">
          ${
            station === "listen"
              ? listenHTML(I, band, art, tier)
              : station === "read"
                ? readHTML(I, band, art, tier)
                : station === "speak"
                  ? speakHTML(I, band, art, tier)
                  : station === "write"
                    ? writeHTML(I, band, art, tier, entry)
                    : html`<h2 id="holoStation" tabindex="-1">
                          ${st.minted === art.id ? I.T("Your holo card is ready!", "¡Tu tarjeta holo está lista!") : I.T("Your holo card", "Tu tarjeta holográfica")}
                        </h2>
                        <p role="status">
                          ${I.T("You listened, read, spoke and wrote about this artwork in English.", "Escuchaste, leíste, hablaste y escribiste sobre esta obra en inglés.")}
                        </p>
                        ${cardHTML(I, band, art, entry, index + 1, arts.length)}
                        <div class="am-actions">
                          ${entry?.label ? html`<button type="button" class="ghost" data-say="${entry.label}">🔊 ${I.T("Hear my label", "Escuchar mi etiqueta")}</button>` : ""}
                          <a class="btn btn-primary" href="${nextHref}"
                            >${nextArt ? I.T("Next artwork", "Siguiente obra") : I.T("Open my vault", "Abrir mi bóveda")}
                            →</a
                          >
                        </div>`
          }
        </section>
        ${station ? languageHelpHTML(I, band, tier, "holo", { extra: { title: { en: "Words for this artwork", es: "Palabras de esta obra" }, words: art.vocab } }) : ""}
      </div>
    </div>
  </div>`;
}

export function renderHolo(ctx, I, band, progress, hrefFor) {
  const arts = holoArtworks(band);
  const n = Number(ctx.route.tab);
  if (!(n >= 1 && n <= arts.length)) return hubHTML(I, band, progress, hrefFor);
  return runHTML(I, band, progress, hrefFor, n - 1);
}

/** Save one finished station, light the matching domain in the artwork's gallery, and redraw. */
function finish(ctx, band, h, art, station, en, es, label) {
  const p = h.load(band);
  const holo = markStation(p.lab.holo, art.id, station, label);
  h.save(band, { ...p, lab: { ...p.lab, holo } });
  markDomain(h, band, art.roomId, station);
  if (holoDone(holo[art.id])) {
    st.minted = art.id;
    st.fireMint = true;
  }
  st.flash = { ok: true, en, es };
  st.wrong = { listen: [], read: [] };
  st.focus = true;
  ctx.rerender();
}

/** Mark the Speak station after a recording of this artwork (called from views/art-museum.js onRecorded). */
export function holoRecorded(key, band, h) {
  const artId = key.slice(HOLO_REC.length);
  const art = holoArtworks(band).find((a) => a.id === artId);
  if (!art) return;
  const p = h.load(band);
  h.save(band, { ...p, lab: { ...p.lab, holo: markStation(p.lab.holo, art.id, "speak") } });
  markDomain(h, band, art.roomId, "speak");
  st.flash = {
    ok: true,
    en: "You spoke like a guide. Your recording counts.",
    es: "Hablaste como guía. Tu grabación cuenta.",
  };
  st.focus = true;
}

export function mountHolo(host, ctx, band, h) {
  const I = i18nFor(ctx);
  const arts = holoArtworks(band);
  const art = arts[Number(ctx.route.tab) - 1];
  mountCore(host);
  if (st.focus) {
    st.focus = false;
    host.querySelector("#holoStation")?.focus();
  }
  // Tilt the holo cards toward the pointer (motion only when the learner allows it).
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!still)
    host.querySelectorAll("[data-holo-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${(x * 12).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  if (!art) return;
  host.addEventListener("click", async (event) => {
    const play = event.target.closest("[data-holo-play]");
    if (play) {
      const label = play.querySelector("[data-holo-play-label]");
      if (play.classList.contains("is-playing")) {
        stopSpeech();
        return;
      }
      play.classList.add("is-playing");
      label.textContent = I.S("Stop the guide", "Detener la guía");
      await speak(play.dataset.holoPlay, { persona: "narrator" });
      play.classList.remove("is-playing");
      label.textContent = I.S("Play again", "Reproducir otra vez");
      return;
    }
    const pick = event.target.closest("[data-holo-pick]");
    if (pick) {
      if (pick.getAttribute("aria-disabled") === "true") return;
      const kind = pick.dataset.holoPick;
      const key = pick.dataset.key;
      const right =
        kind === "listen"
          ? listenItem(band, art.id)?.right === key
          : readItem(art.id)?.choices.find((c) => c.id === key)?.right;
      if (right) {
        if (kind === "listen")
          finish(
            ctx,
            band,
            h,
            art,
            "listen",
            `Yes, the guide said “${key}”. Look: it is lit on the art.`,
            `Sí, la guía dijo “${key}”. Mira: está iluminado en la obra.`,
          );
        else
          finish(
            ctx,
            band,
            h,
            art,
            "read",
            "Right. The card says so. You read for evidence.",
            "Correcto. La ficha lo dice. Leíste para buscar evidencia.",
          );
        return;
      }
      st.wrong[kind] = [...new Set([...st.wrong[kind], key])];
      st.flash =
        kind === "listen"
          ? {
              ok: false,
              en: "Not that one. Play the guide again. Listen for an art word.",
              es: "Esa no es. Escucha la guía otra vez. Busca una palabra de arte.",
            }
          : {
              ok: false,
              en: "Not yet. Look at the card again. Find the sentence that answers the question.",
              es: "Todavía no. Mira la tarjeta otra vez. Busca la oración que responde la pregunta.",
            };
      pick.classList.add("is-out");
      pick.setAttribute("aria-disabled", "true");
      const fb = host.querySelector(".holo-feedback");
      if (fb) {
        fb.classList.remove("is-ok");
        fb.textContent = I.S(st.flash.en, st.flash.es);
      }
      return;
    }
    if (event.target.closest("[data-holo-partner]")) {
      finish(
        ctx,
        band,
        h,
        art,
        "speak",
        "Spoken like a guide. Partner talk counted.",
        "Hablaste como una guía. La charla con tu compañero cuenta.",
      );
      return;
    }
    const chip = event.target.closest("[data-holo-insert]");
    if (chip) {
      const box = host.querySelector("[data-holo-label]");
      if (!box) return;
      const word = chip.dataset.holoInsert;
      const glue = box.value && !/\s$/.test(box.value) ? " " : "";
      box.value = `${box.value}${glue}${word} `.slice(0, 400);
      box.focus();
      return;
    }
    if (event.target.closest("[data-holo-check]")) {
      const box = host.querySelector("[data-holo-label]");
      const text = (box?.value || "").trim();
      const d = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
      const r = reviewLabel(art, text, d.minWords);
      if (r.ok) {
        finish(
          ctx,
          band,
          h,
          art,
          "write",
          `Label saved with the art word “${r.artWords[0]}”. Your holo card is ready!`,
          `Etiqueta guardada con la palabra “${r.artWords[0]}”. ¡Tu tarjeta está lista!`,
          text,
        );
        return;
      }
      const tips = [];
      if (r.missing.includes("words"))
        tips.push([
          `Add more words: ${r.words} of ${r.minWords}.`,
          `Agrega más palabras: ${r.words} de ${r.minWords}.`,
        ]);
      const example = listenItem(band, art.id)?.right || art.vocab[0].en;
      if (r.missing.includes("artword"))
        tips.push([
          `Use one art word from this artwork, like “${example}”.`,
          `Usa una palabra de arte de esta obra, como “${example}”.`,
        ]);
      const fb = host.querySelector(".holo-feedback");
      if (fb) {
        fb.classList.remove("is-ok");
        fb.textContent = `${I.S("Almost there.", "Ya casi.")} ${tips.map((t) => I.S(t[0], t[1])).join(" ")}`;
      }
    }
  });
}

export function unmountHolo() {
  stopSpeech();
  core?.dispose();
  core = null;
  st = { artId: "", wrong: { listen: [], read: [] }, flash: null, focus: false, minted: "" };
}
