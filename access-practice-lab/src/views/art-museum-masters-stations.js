// Meet the Artists: markup for the five stations (logic in src/art-museum/masters-model.js, wiring in
// art-museum-masters.js). Each function returns the inside of the station panel for the current state.
import {
  ASK_GOAL,
  BRUSH_GOAL,
  INTENTS,
  QUESTION_CARDS,
  SPOTS,
  VISITOR,
  becomeChoices,
  replyMin,
  stationsDone,
  workOf,
} from "../art-museum/masters-model.js";
import { recorderHTML } from "../components.js";
import { isRecording } from "../recorder.js";
import { BASE, html } from "../util.js";
import { dictateButtonHTML } from "./art-museum-kit.js";

export const STEP_META = {
  brush: { icon: "🎨", en: "Bring it back", es: "Devuélvele el color" },
  wake: { icon: "💬", en: "Wake the art", es: "Despierta la obra" },
  ask: { icon: "🎤", en: "Ask the artist", es: "Pregunta al artista" },
  become: { icon: "🎭", en: "Be the artist", es: "Sé el artista" },
  card: { icon: "🖼️", en: "Studio card", es: "Tarjeta de estudio" },
};
const TOPIC = {
  who: ["Who", "Quién"],
  when: ["When", "Cuándo"],
  where: ["Where", "Dónde"],
  how: ["How", "Cómo"],
  why: ["Why", "Por qué"],
  colors: ["Colors", "Colores"],
  feel: ["Feeling", "Sentimiento"],
  hard: ["Hard part", "Lo difícil"],
  secret: ["Secret", "Secreto"],
};
const early = (band) => band === "K" || band === "1";
export const imgSrc = (work, size) =>
  `${BASE}/masterworks/${size === "thumb" ? "thumbs/" : ""}${work.id}.webp`;
/** Spanish under English, only at Tier 3 (the tour's rule: the question never changes, the support does). */
const esLine = (tier, text) =>
  tier === 3 && text ? html`<span class="mta-es" lang="es">${text}</span>` : "";
const hearBtn = (I, text, persona = "narrator") =>
  html`<button
    type="button"
    class="mta-hear"
    data-mta-say="${text}"
    data-mta-persona="${persona}"
    aria-label="${I.S("Hear it", "Escúchalo")}"
  >
    <span aria-hidden="true">🔊</span>
  </button>`;
const feedbackHTML = (msg) =>
  msg
    ? html`<p class="mta-feedback ${msg.ok ? "is-ok" : "is-try"}" role="status">${msg.text}</p>`
    : "";

// ── 1 Bring it back ────────────────────────────────────────────────────────────────────────────────────────────────
export function brushHTML(I, band, tier, work, entry, ui) {
  const done = stationsDone(work, entry).brush;
  const chips = tier >= 2 || early(band);
  return html`<h2>${STEP_META.brush.icon} ${I.T("Bring it back", "Devuélvele el color")}</h2>
    <p class="mta-lead">
      ${I.T(
        "The colors faded away! Describe what you see. Every true word you use paints part of the artwork back.",
        "¡Los colores se borraron! Describe lo que ves. Cada palabra correcta pinta otra vez una parte de la obra.",
      )}
    </p>
    <p class="mta-meter" aria-live="polite">
      <strong>${entry.brush.length}</strong> / ${work.regions.length}
      ${I.T("details painted back", "detalles con color")}${done ? html` · <span class="mta-win">${I.T("Masterpiece restored!", "¡Obra restaurada!")}</span>` : ""}
    </p>
    ${
      early(band)
        ? html`<p class="mta-tip">
              ${I.T("Tap a word you can see, then say it out loud.", "Toca una palabra que veas y dila en voz alta.")}
            </p>
            <div
              class="mta-chips"
              role="group"
              aria-label="${I.S("Words to paint with", "Palabras para pintar")}"
            >
              ${work.regions.map((r, i) => html`<button type="button" class="mta-chip${entry.brush.includes(i) ? " is-on" : ""}" data-mta-brush-word="${r.words[0]}" aria-pressed="${entry.brush.includes(i)}">${r.words[0]}</button>`)}
            </div>`
        : html`<label class="mta-label" for="mta-brush"
              >${I.T(`Describe the artwork. Try to paint back at least ${BRUSH_GOAL} details.`, `Describe la obra. Intenta devolverle el color a ${BRUSH_GOAL} detalles o más.`)}</label
            >
            ${chips ? html`<p class="mta-frames">${I.T("Try:", "Prueba:")} <em>I see a… · There is a… · In the top/bottom, I notice…</em></p>` : ""}
            <textarea id="mta-brush" class="mta-box" rows="3" maxlength="600" data-mta-brush-text>
${ui.brushText || ""}</textarea>
            <div class="mta-row">
              <button type="button" class="mta-go" data-mta-brush>
                ${I.T("Paint with my words", "Pintar con mis palabras")}
              </button>
              ${dictateButtonHTML(I, "#mta-brush")}
              <button type="button" class="mta-ghost" data-mta-hint>${I.T("Hint", "Pista")}</button>
            </div>`
    }
    ${feedbackHTML(ui.msg)}
    ${
      entry.brush.length
        ? html`<ul
            class="mta-found"
            aria-label="${I.S("Details painted back", "Detalles con color")}"
          >
            ${entry.brush.map((i) => html`<li>✨ ${I.T(work.regions[i].label.en, work.regions[i].label.es)}</li>`)}
          </ul>`
        : ""
    }`;
}

// ── 2 Wake the art ─────────────────────────────────────────────────────────────────────────────────────────────────
export function wakeHTML(I, band, tier, work, entry, ui) {
  const v = ui.voice >= 0 ? work.voices[ui.voice] : null;
  const answered = v && entry.wake.includes(ui.voice);
  return html`<h2>${STEP_META.wake.icon} ${I.T("Wake the art", "Despierta la obra")}</h2>
    <p class="mta-lead">
      ${I.T(
        "Things inside this artwork can talk! Tap a glowing speech bubble on the artwork. Listen, then answer it.",
        "¡Las cosas dentro de esta obra pueden hablar! Toca una burbuja brillante en la obra. Escucha y contesta.",
      )}
    </p>
    <p class="mta-meter">
      <strong>${entry.wake.length}</strong> / ${work.voices.length}
      ${I.T("characters answered", "personajes con respuesta")}
    </p>
    <div
      class="mta-voice-list"
      role="group"
      aria-label="${I.S("Who can talk", "Quién puede hablar")}"
    >
      ${work.voices.map((x, i) => html`<button type="button" class="mta-chip${i === ui.voice ? " is-on" : ""}" data-mta-voice="${i}" aria-pressed="${i === ui.voice}">${entry.wake.includes(i) ? "✓ " : "💬 "}${I.T(x.who.en, x.who.es)}</button>`)}
    </div>
    ${
      v
        ? html`<div class="mta-talk">
            <p class="mta-says">
              <strong>${I.T(v.who.en, v.who.es)}:</strong> “${v.says.en}”
              ${hearBtn(I, v.says.en, "character")}${esLine(tier, v.says.es)}
            </p>
            ${
              answered
                ? html`<p class="mta-says mta-says-back">
                    <strong>${I.T(v.who.en, v.who.es)}:</strong> “${v.reply.en}”
                    ${esLine(tier, v.reply.es)}
                  </p>`
                : early(band)
                  ? html`<p class="mta-tip">
                        ${I.T("Say your answer out loud to the artwork, or to a partner.", "Di tu respuesta en voz alta a la obra o a un compañero.")}
                      </p>
                      <button type="button" class="mta-go" data-mta-said-voice>
                        ${I.T("I said my answer", "Dije mi respuesta")}
                      </button>`
                  : html`<label class="mta-label" for="mta-reply"
                        >${I.T(`Answer ${v.who.en.toLowerCase()} (${replyMin(band)} or more words).`, `Contesta (${replyMin(band)} palabras o más).`)}</label
                      >
                      <textarea
                        id="mta-reply"
                        class="mta-box"
                        rows="2"
                        maxlength="600"
                        data-mta-reply-text
                      ></textarea>
                      <div class="mta-row">
                        <button type="button" class="mta-go" data-mta-reply>
                          ${I.T("Answer", "Contestar")}
                        </button>
                        ${dictateButtonHTML(I, "#mta-reply")}
                      </div>`
            }
            ${feedbackHTML(ui.msg)}
          </div>`
        : html`<p class="mta-tip">
            ${I.T("Pick someone to talk to.", "Elige a alguien con quien hablar.")}
          </p>`
    }`;
}

// ── 3 Ask the artist ───────────────────────────────────────────────────────────────────────────────────────────────
export function askHTML(I, band, tier, work, entry, ui) {
  const showCards = early(band) || ui.ideas;
  const log = ui.chat.length
    ? ui.chat
    : [
        {
          who: "artist",
          en: `Hello! I am ${work.artist}. Ask me anything about this work.`,
          es: `¡Hola! Soy ${work.artist}. Pregúntame lo que quieras sobre esta obra.`,
        },
      ];
  return html`<h2>${STEP_META.ask.icon} ${I.T("Ask the artist", "Pregunta al artista")}</h2>
    <p class="mta-lead">
      ${I.T(
        `Interview ${work.artist}. Ask ${ASK_GOAL} different questions. A good question starts with a question word and ends with a question mark.`,
        `Entrevista a ${work.artist}. Haz ${ASK_GOAL} preguntas diferentes. Una buena pregunta empieza con una palabra interrogativa y termina con signo de interrogación.`,
      )}
    </p>
    <ul class="mta-topics" aria-label="${I.S("Topics you asked about", "Temas que preguntaste")}">
      ${INTENTS.map((t) => html`<li class="${entry.ask.includes(t) ? "is-on" : ""}">${entry.ask.includes(t) ? "★" : "☆"} ${I.T(TOPIC[t][0], TOPIC[t][1])}</li>`)}
    </ul>
    <ol class="mta-chat" aria-live="polite" aria-label="${I.S("Interview", "Entrevista")}">
      ${log.map((m) =>
        m.who === "me"
          ? html`<li class="mta-msg is-me">
              <span class="mta-msg-name">${I.T("You", "Tú")}</span>${m.en}
            </li>`
          : html`<li class="mta-msg is-artist">
              <span class="mta-msg-name">${work.short}</span>${m.en}
              ${hearBtn(I, m.en, "artist")}${esLine(tier, m.es)}
            </li>`,
      )}
    </ol>
    ${
      showCards
        ? html`<div
            class="mta-chips"
            role="group"
            aria-label="${I.S("Questions you can ask", "Preguntas que puedes hacer")}"
          >
            ${INTENTS.map((t) => html`<button type="button" class="mta-chip" data-mta-askcard="${QUESTION_CARDS[t].en}">${QUESTION_CARDS[t].en}${tier === 3 ? html` <span lang="es" class="mta-es-inline">${QUESTION_CARDS[t].es}</span>` : ""}</button>`)}
          </div>`
        : ""
    }
    ${
      early(band)
        ? ""
        : html`<form class="mta-ask" data-mta-askform>
            <label class="mta-label" for="mta-q">${I.T("Your question", "Tu pregunta")}</label>
            ${tier >= 2 ? html`<div class="mta-starters">${["What", "Why", "How", "Where", "When", "Did you"].map((s) => html`<button type="button" class="mta-chip mta-chip-sm" data-mta-starter="${s} ">${s}…</button>`)}</div>` : ""}
            <div class="mta-row">
              <input
                id="mta-q"
                class="mta-box mta-input"
                maxlength="200"
                autocomplete="off"
                data-mta-q
              />
              <button type="submit" class="mta-go">${I.T("Ask", "Preguntar")}</button>
              ${dictateButtonHTML(I, "#mta-q")}
            </div>
            ${showCards ? "" : html`<button type="button" class="mta-ghost" data-mta-ideas>${I.T("Need an idea?", "¿Necesitas una idea?")}</button>`}
          </form>`
    }
    ${feedbackHTML(ui.msg)}`;
}

// ── 4 Be the artist ────────────────────────────────────────────────────────────────────────────────────────────────
const FRAMES = [
  ["I am ___. I am from ___.", "Soy ___. Soy de ___."],
  ["I made it with ___. First, I ___.", "Lo hice con ___. Primero, ___."],
  [
    "I made it because ___. I want people to feel ___.",
    "Lo hice porque ___. Quiero que la gente sienta ___.",
  ],
];
export function becomeHTML(I, band, tier, work, entry, ui) {
  const q = Math.min(ui.q, VISITOR.length - 1);
  const allDone = entry.become.length >= VISITOR.length;
  const visitor = VISITOR[q];
  const notes = visitor.intents.map((i) => work.answers[i]);
  return html`<h2>${STEP_META.become.icon} ${I.T("Be the artist", "Sé el artista")}</h2>
    <p class="mta-lead">
      ${I.T(
        `Now YOU are ${work.artist}. A visitor walks into your studio. Answer in character: use “I” and “my”, and tell one true fact.`,
        `Ahora TÚ eres ${work.artist}. Un visitante entra a tu estudio. Contesta como el artista: usa “yo” y “mi”, y di un dato verdadero.`,
      )}
    </p>
    <ol class="mta-qdots" aria-label="${I.S("Visitor questions", "Preguntas del visitante")}">
      ${VISITOR.map((_, i) => html`<li><button type="button" class="mta-qdot${i === q ? " is-now" : ""}${entry.become.includes(i) ? " is-done" : ""}" data-mta-q-go="${i}" aria-current="${i === q ? "step" : "false"}" aria-label="${I.S(`Question ${i + 1}`, `Pregunta ${i + 1}`)}${entry.become.includes(i) ? " ✓" : ""}">${entry.become.includes(i) ? "✓" : i + 1}</button></li>`)}
    </ol>
    <div class="mta-visitor">
      <span class="mta-visitor-face" aria-hidden="true">🙋</span>
      <p>
        <strong>${I.T("Visitor", "Visitante")}:</strong> “${visitor.q.en}”
        ${hearBtn(I, visitor.q.en, "visitor")}${esLine(tier, visitor.q.es)}
      </p>
    </div>
    ${
      entry.become.includes(q)
        ? html`<p class="mta-says mta-says-back">
              ${I.T("You answered in character. The visitor is nodding and taking notes!", "Contestaste como el artista. ¡El visitante asiente y toma notas!")}
            </p>
            ${ui.becomeText?.[q] ? html`<blockquote class="mta-quote">“${ui.becomeText[q]}”</blockquote>` : ""}`
        : early(band)
          ? html`<p class="mta-tip">
                ${I.T("Which answer would the artist say? Tap it, then say it out loud.", "¿Qué respuesta diría el artista? Tócala y dila en voz alta.")}
              </p>
              <div class="mta-choices">
                ${becomeChoices(work, q).map((c) => html`<button type="button" class="mta-choice" data-mta-pick="${c.right ? "1" : "0"}" data-mta-pick-id="${c.id}">${c.en} ${tier === 3 ? html`<span lang="es" class="mta-es">${c.es}</span>` : ""}</button>`)}
              </div>`
          : html`${tier >= 2 ? html`<p class="mta-frames">${I.T("Try:", "Prueba:")} <em>${FRAMES[q][0]}</em>${tier === 3 ? html` <span lang="es">(${FRAMES[q][1]})</span>` : ""}</p>` : ""}
              <label class="mta-label" for="mta-become"
                >${I.T("Your answer, as the artist", "Tu respuesta, como el artista")}</label
              >
              <textarea
                id="mta-become"
                class="mta-box"
                rows="3"
                maxlength="600"
                data-mta-become-text
              ></textarea>
              <div class="mta-row">
                <button type="button" class="mta-go" data-mta-become>
                  ${I.T("Answer the visitor", "Contestar al visitante")}
                </button>
                ${dictateButtonHTML(I, "#mta-become")}
              </div>`
    }
    ${feedbackHTML(ui.msg)}
    ${
      entry.become.includes(q) || early(band)
        ? ""
        : html`<details class="mta-notes">
              <summary>
                ${I.T("Peek at your interview notes", "Mira tus notas de la entrevista")}
              </summary>
              <ul>
                ${notes.map((n) => html`<li>${n.en}${esLine(tier, n.es)}</li>`)}
              </ul>
            </details>
            <div class="mta-rec">
              <p class="mta-tip">${I.T("Or record your answer out loud. A recording counts too.", "O graba tu respuesta en voz alta. Una grabación también cuenta.")}</p>
              ${recorderHTML(`art-museum:artists:${work.id}:${q}`, { i18n: I, recording: isRecording(`art-museum:artists:${work.id}:${q}`) })}
            </div>`
    }
    ${allDone ? html`<p class="mta-win-line">🎉 ${I.T("Bravo! You were a convincing artist.", "¡Bravo! Fuiste un artista muy convincente.")}</p>` : ""}`;
}

// ── 5 Studio card ──────────────────────────────────────────────────────────────────────────────────────────────────
const SPOT_ICON = { room: "🛏️", school: "🏫", museum: "🏛️", hospital: "🏥", space: "🚀" };
export function cardFaceHTML(I, work, entry) {
  const spot = SPOTS.find((s) => s.id === entry.spot);
  return html`<article class="mta-card">
    <img
      src="${imgSrc(work, "thumb")}"
      alt=""
      width="210"
      height="${Math.round((210 * work.h) / work.w)}"
      loading="lazy"
      decoding="async"
    />
    <div>
      <p class="mta-card-title">${I.T(work.title.en, work.title.es)}</p>
      <p class="mta-card-meta">${work.artist} · ${I.T(work.year.en, work.year.es)}</p>
      ${entry.card ? html`<p class="mta-card-quote">“${entry.card}”</p>` : ""}
      ${spot ? html`<p class="mta-card-spot">${SPOT_ICON[spot.id]} ${I.T(spot.en, spot.es)}</p>` : ""}
    </div>
  </article>`;
}

export function cardHTML(I, band, tier, work, entry, ui, nextId) {
  const next = workOf(nextId);
  return html`<h2>${STEP_META.card.icon} ${I.T("Studio card", "Tarjeta de estudio")}</h2>
    ${
      entry.card
        ? html`<p class="mta-win-line">
              🏅
              ${I.T("Your Studio card is on your Studio Wall!", "¡Tu tarjeta está en tu Muro del estudio!")}
            </p>
            ${cardFaceHTML(I, work, entry)}`
        : html`<p class="mta-lead">
              ${I.T(
                "You are the curator now. Where would you hang this artwork, and why?",
                "Ahora tú eres el curador. ¿Dónde colgarías esta obra y por qué?",
              )}
            </p>
            <div
              class="mta-spots"
              role="radiogroup"
              aria-label="${I.S("Where would you hang it?", "¿Dónde la colgarías?")}"
            >
              ${SPOTS.map((s) => html`<label class="mta-spot-pick"><input type="radio" name="mta-spot" value="${s.id}" ${ui.spot === s.id ? "checked" : ""} data-mta-spot /><span aria-hidden="true">${SPOT_ICON[s.id]}</span> ${I.T(s.en, s.es)}</label>`)}
            </div>
            ${tier >= 2 || early(band) ? html`<p class="mta-frames">${I.T("Try:", "Prueba:")} <em>I would hang it in ___ because ___.</em>${tier === 3 ? html` <span lang="es">(La colgaría en ___ porque ___.)</span>` : ""}</p>` : ""}
            <label class="mta-label" for="mta-card"
              >${I.T("Your reason (use because or so)", "Tu razón (usa porque)")}</label
            >
            <textarea id="mta-card" class="mta-box" rows="3" maxlength="600" data-mta-card-text>
${ui.cardText || ""}</textarea>
            <div class="mta-row">
              <button type="button" class="mta-go" data-mta-card>
                ${I.T("Make my Studio card", "Hacer mi tarjeta")}
              </button>
              ${dictateButtonHTML(I, "#mta-card")}
            </div>`
    }
    ${feedbackHTML(ui.msg)}
    ${
      next
        ? html`<a class="mta-next-work" href="${ui.hrefWork(next.id)}"
            ><img
              src="${imgSrc(next, "thumb")}"
              alt=""
              width="64"
              height="${Math.round((64 * next.h) / next.w)}"
              loading="lazy"
            /><span
              ><small>${I.T("Next, step inside", "Ahora entra en")}</small>
              ${I.T(next.title.en, next.title.es)}</span
            ></a
          >`
        : ""
    }`;
}
