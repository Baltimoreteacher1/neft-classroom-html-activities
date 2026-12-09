// Interview the artist (Art Museum room studio). The learner asks; the pretend artist answers from what the tour says
// about the painting (art-museum/interview-model.js). WIDA domains: Speaking (say the question), Listening (the artist
// answers aloud), Reading (the answer is on screen), Writing (type the question).
// The artist is the shared Rive partner (rive/partner): mood follows the conversation (curious → thinking → encouraging,
// clarifying when a statement needs to become a question, celebrating when the interview is done) and `talking` is
// true only while the answer is being spoken. The SVG portrait and the speech bubble carry the same meaning without Rive.
import { renderCharacterSVG } from "../future-language/illustrations.js";
import {
  setPartnerMood,
  speakAsCharacter,
  startPartnerRive,
} from "../future-language/partner-rive.js";
import { artSVG } from "../art-museum/art.js";
import {
  addKind,
  analyzeQuestion,
  artistAnswer,
  exampleQuestions,
  INTERVIEW_GOAL,
  questionCards,
  starters,
  tapsQuestions,
} from "../art-museum/interview-model.js";
import { speak } from "../speech.js";
import { html, raw, toHtml } from "../util.js";
import {
  closeButtonHTML,
  dictateButtonHTML,
  domainTagsHTML,
  markDomain,
  openDialog,
  wireDictation,
} from "./art-museum-kit.js";
import { linkTerms } from "./art-museum-terms.js";

/** The button under a painting, with how far the interview has got. */
export function interviewButtonHTML(I, art, interview) {
  const n = (interview[art.id] || []).length;
  const done = n >= INTERVIEW_GOAL;
  return html`<button
    type="button"
    class="am-tool ${done ? "is-done" : ""}"
    data-am-interview="${art.id}"
  >
    <span class="am-tool-ico" aria-hidden="true">🎤</span>
    <span class="am-tool-name">${I.T("Interview", "Entrevista")}</span>
    <span class="am-tool-state"
      >${done ? I.T("Done ✓", "Hecha ✓") : n ? I.T(`${n} of ${INTERVIEW_GOAL}`, `${n} de ${INTERVIEW_GOAL}`) : I.T("Ask the artist", "Pregunta al artista")}</span
    >
  </button>`;
}

const ACCENT = "#8a2f1c";

function pipsHTML(I, kinds) {
  return html`<div class="am-iv-goal">
    <span class="am-dark-meter" aria-hidden="true"
      >${Array.from({ length: INTERVIEW_GOAL }, (_, i) => html`<span class="am-dark-pip ${i < kinds.length ? "is-on" : ""}"></span>`)}</span
    >
    <span data-am-iv-count
      >${I.T(`Ask about ${INTERVIEW_GOAL} different things: ${Math.min(kinds.length, INTERVIEW_GOAL)} of ${INTERVIEW_GOAL}`, `Pregunta sobre ${INTERVIEW_GOAL} cosas distintas: ${Math.min(kinds.length, INTERVIEW_GOAL)} de ${INTERVIEW_GOAL}`)}</span
    >
  </div>`;
}

function formHTML(I, band, art) {
  return html`<form class="am-iv-ask" data-am-ask-form autocomplete="off">
    <label for="amAskBox" class="am-iv-label">${I.T("Your question for the artist", "Tu pregunta para el artista")}</label>
    <div class="am-iv-starters" role="group" aria-label="${I.S("Start with a question word", "Empieza con una palabra de pregunta")}">
      ${starters(band).map((w) => html`<button type="button" class="am-chip" data-am-starter="${w}" lang="en">${w}…</button>`)}
    </div>
    <div class="am-iv-row">
      <input id="amAskBox" class="am-iv-input" type="text" maxlength="200" lang="en" spellcheck="true" placeholder="What did you…?" />
      ${dictateButtonHTML(I, "#amAskBox")}
      <button type="submit" class="btn btn-primary am-iv-send">${I.T("Ask", "Preguntar")}</button>
    </div>
    <details class="am-iv-ideas">
      <summary>${I.T("Need an idea?", "¿Necesitas una idea?")}</summary>
      <div class="am-chips">${exampleQuestions(band, art).map((q) => html`<button type="button" class="am-chip" data-am-idea="${q}" lang="en">${q}</button>`)}</div>
    </details>
  </form>`;
}

function askHTML(I, band, art) {
  if (!tapsQuestions(band)) return formHTML(I, band, art);
  return html`<div class="am-iv-cards" role="group" aria-label="${I.S("Questions to ask", "Preguntas para hacer")}">
      ${questionCards(art).map(
        (q, i) => html`<button type="button" class="am-iv-card" data-am-ask-card="${i}" lang="en">
          <span class="am-iv-card-q">${q.en}</span>${I.mode === "en" ? "" : html`<span class="am-iv-card-es" lang="es">${q.es}</span>`}
        </button>`,
      )}
    </div>
    <p class="am-fine">${I.T("Tap a question. Say it out loud too!", "Toca una pregunta. ¡Dila en voz alta también!")}</p>
    <details class="am-iv-own">
      <summary>${I.T("Ask your own question", "Haz tu propia pregunta")}</summary>
      ${formHTML(I, band, art)}
    </details>`;
}

function dialogHTML(I, band, art, kinds) {
  const hello = artistAnswer(band, art, { form: "empty" });
  return html`<dialog class="am-dark am-iv" aria-labelledby="amIvTitle">
    <div class="am-dark-inner">
      <header class="am-dark-head">
        <div>
          <p class="am-dark-kicker">${I.T("Interview the artist", "Entrevista al artista")}</p>
          <h2 id="amIvTitle" lang="en">${I.TARGET(art.title.en, art.title.es)}</h2>
          ${domainTagsHTML(I, ["speak", "listen", "read", "write"])}
        </div>
        ${closeButtonHTML(I, I.S("Close the interview", "Cerrar la entrevista"))}
      </header>
      <div class="am-iv-scene">
        <div class="am-iv-art" aria-hidden="true">${raw(artSVG(art.id))}</div>
        <div class="am-iv-artist">
          <div class="am-iv-face" data-am-artist>
            ${renderCharacterSVG("Artist", kinds.length >= INTERVIEW_GOAL ? "celebrating" : "curious", ACCENT)}
          </div>
          <div class="am-iv-bubble" data-am-bubble>
            <p class="am-iv-said" lang="en" aria-live="polite" data-am-said>${hello.en}</p>
            ${I.mode === "en" ? "" : html`<p class="am-iv-said-es" lang="es" data-am-said-es>${hello.es}</p>`}
            <button
              type="button"
              class="am-dark-say"
              data-am-hear
              aria-label="${I.S("Hear the artist again", "Escuchar al artista otra vez")}"
            >
              🔊
            </button>
          </div>
        </div>
      </div>
      <div data-am-iv-goal>${pipsHTML(I, kinds)}</div>
      ${askHTML(I, band, art)}
      <p class="am-iv-tip" data-am-iv-tip aria-live="polite"></p>
      <ol
        class="am-iv-log"
        data-am-iv-log
        aria-label="${I.S("Your questions", "Tus preguntas")}"
      ></ol>
      <p class="am-fine">
        ${I.T("This artist is pretend. The answers come from the museum's information about the painting.", "Este artista es imaginario. Las respuestas vienen de la información del museo sobre la pintura.")}
      </p>
    </div>
  </dialog>`;
}

/** Open the interview for one artwork. `h` is the view's load/save; `room` is the gallery for domain tracking. */
export function openInterview(I, band, room, art, h, ctx) {
  const lang = I.mode === "es" ? "es" : "en";
  let kinds = [...(h.load(band).lab.interview?.[art.id] || [])];
  let changed = false;
  let lastSaid = artistAnswer(band, art, { form: "empty" }).en;
  let stopDictation = null;
  const { dlg } = openDialog(dialogHTML(I, band, art, kinds), () => {
    stopDictation?.();
    if (changed) ctx.rerender();
  });
  startPartnerRive();
  const face = dlg.querySelector("[data-am-artist]");
  const mark = (id) => markDomain(h, band, room.id, id, I);

  const say = (text) => {
    mark("listen");
    return speakAsCharacter(face, speak(text));
  };
  const reply = (question, analysis, viaVoice) => {
    const ans = artistAnswer(band, art, analysis);
    setPartnerMood(face, "thinking");
    const said = dlg.querySelector("[data-am-said]");
    said.textContent = ans.en;
    const es = dlg.querySelector("[data-am-said-es]");
    if (es) es.textContent = ans.es;
    linkTerms([said]);
    lastSaid = ans.en;
    mark("read");
    if (!viaVoice) mark("write");
    const tip = dlg.querySelector("[data-am-iv-tip]");
    tip.textContent =
      analysis.form === "no-mark"
        ? lang === "es"
          ? "¡Buena pregunta! Recuerda: una pregunta termina con ?"
          : "Nice question! Remember: a question ends with a question mark (?)."
        : "";
    if (analysis.form === "statement") {
      setPartnerMood(face, "clarifying");
      const box = dlg.querySelector("#amAskBox");
      if (box && ans.model) {
        tip.innerHTML = toHtml(
          html`<button
            type="button"
            class="am-chip am-chip-found"
            data-am-idea="${ans.model.en}"
            lang="en"
          >
            ${I.T("Use:", "Usa:")} ${ans.model.en}
          </button>`,
        );
      }
      say(ans.en);
      return;
    }
    const { kinds: next, fresh, done } = addKind(kinds, ans.kind);
    const log = dlg.querySelector("[data-am-iv-log]");
    const li = document.createElement("li");
    li.innerHTML = toHtml(
      html`<strong lang="en">${question}</strong>
        <span class="am-iv-kind">${fresh ? "✓" : ""}</span>`,
    );
    log.prepend(li);
    if (fresh) {
      kinds = next;
      changed = true;
      const p = h.load(band);
      h.save(band, { ...p, lab: { ...p.lab, interview: { ...p.lab.interview, [art.id]: kinds } } });
      dlg.querySelector("[data-am-iv-goal]").innerHTML = toHtml(pipsHTML(I, kinds));
    }
    const finishedNow = done && fresh && kinds.length === INTERVIEW_GOAL;
    setTimeout(() => setPartnerMood(face, finishedNow ? "celebrating" : ans.mood), 350);
    say(
      finishedNow
        ? `${ans.en} ${lang === "es" ? "" : "Thank you for the great interview!"}`.trim()
        : ans.en,
    );
    if (finishedNow)
      tip.textContent =
        lang === "es"
          ? "¡Entrevista completa! Puedes seguir preguntando."
          : "Interview complete! You can keep asking questions.";
  };

  dlg.addEventListener("click", (event) => {
    const card = event.target.closest("[data-am-ask-card]");
    if (card) {
      const q = questionCards(art)[Number(card.dataset.amAskCard)];
      reply(q.en, { form: "ok", kind: q.kind, word: q.word || null }, true);
      return;
    }
    const starter = event.target.closest("[data-am-starter]");
    const idea = event.target.closest("[data-am-idea]");
    const box = dlg.querySelector("#amAskBox");
    if ((starter || idea) && box) {
      box.value = idea ? idea.dataset.amIdea : `${starter.dataset.amStarter} `;
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
      return;
    }
    if (event.target.closest("[data-am-hear]")) say(lastSaid);
  });
  dlg.querySelector("[data-am-ask-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const box = dlg.querySelector("#amAskBox");
    const q = box.value.trim();
    const analysis = analyzeQuestion(q, art);
    if (analysis.form === "empty") return box.focus();
    reply(q, analysis, box.dataset.spoken === "1");
    box.dataset.spoken = "";
    if (analysis.form !== "statement") box.value = "";
  });
  stopDictation = wireDictation(dlg, I, (_, box) => {
    mark("speak");
    if (box) box.dataset.spoken = "1";
  });
  (dlg.querySelector("[data-am-ask-card]") || dlg.querySelector("#amAskBox"))?.focus();
}
