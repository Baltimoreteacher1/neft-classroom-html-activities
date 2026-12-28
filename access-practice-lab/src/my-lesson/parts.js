// Markup for a student lesson (view.js holds the state and the events). One job on each screen, short sentences, and
// every practice line in English with Spanish help beside it when the student asked for Spanish.
// ES-REVIEW: the Spanish lines are drafts with no native review.
import { characterHTML } from "../ui/character-state.js";
import { html, icon } from "../util.js";
import { LINKS, goalLinks, linkSentence, loose, mapSpots, notesFrom, solReply } from "./engine.js";
import { FRAMES, LEVELS, TALK, WORDS, gradeInfo } from "./frames.js";
import { isEarly } from "./lesson.js";
import { STEPS } from "./store.js";

const STEP_NAME = {
  words: ["Words", "Palabras"],
  map: ["Idea map", "Mapa de ideas"],
  say: ["Say it", "Dilo"],
  tell: ["Tell Sol", "Cuéntale a Sol"],
  done: ["My page", "Mi página"],
};
const say = (text, label) =>
  html`<button type="button" class="ml-say" data-ml="say" data-text="${text}" aria-label="${label}">${icon("volume")}</button>`;
const sol = (I, state, line) =>
  characterHTML(I, { id: "ml-sol", name: "Sol", role: "Missed class today", esRole: "Faltó a clase hoy", portrait: "maker", state, line });

export function topHTML(I, lesson, question, work, reached) {
  return html`<header class="ml-top${work.step === "words" ? "" : " is-small"}">
      <p class="ml-kicker">${I.T("A lesson from your teacher", "Una lección de tu docente")}</p>
      <h1 id="mlTitle" tabindex="-1" lang="en">${lesson.topic}</h1>
      <p class="ml-question"><span class="ml-q-label">${I.T("Big question", "Gran pregunta")}</span>
        <span lang="en">${question}</span> ${say(question, I.S("Hear the question", "Escuchar la pregunta"))}</p>
    </header>
    <nav class="ml-steps" aria-label="${I.S("Lesson steps", "Pasos de la lección")}"><ol>
      ${STEPS.map((s, i) => html`<li><button type="button" id="mlStep-${s}" class="ml-step${reached[s] ? " is-done" : ""}" data-ml="step" data-step="${s}" ${work.step === s ? html`aria-current="step"` : ""}><span class="ml-step-n" aria-hidden="true">${reached[s] ? icon("check") : i + 1}</span><span>${I.T(...STEP_NAME[s])}${reached[s] ? html`<span class="visually-hidden"> ${I.S("(done)", "(hecho)")}</span>` : ""}</span></button></li>`)}
    </ol></nav>`;
}

const nextHTML = (I, step, primary = true, inline = false) => {
  const to = STEPS[STEPS.indexOf(step) + 1];
  const button = html`<button type="button" class="btn ${primary ? "btn-primary" : ""} btn-big" data-ml="step" data-step="${to}">${I.T(`Next: ${STEP_NAME[to][0]}`, `Siguiente: ${STEP_NAME[to][1]}`)} ${icon("arrow-right")}</button>`;
  return inline ? button : html`<p class="ml-next">${button}</p>`;
};

// ── 1 · words ─────────────────────────────────────────────────────────────────
const SORT = [
  ["know", ["I know it", "La sé"]],
  ["think", ["Sort of", "Más o menos"]],
  ["new", ["It's new", "Es nueva"]],
];
export function wordsHTML(I, lesson, work) {
  const fresh = lesson.words.filter((r) => work.sort[r.w] === "new").length;
  return html`<section class="ml-card" aria-labelledby="mlH">
    <h2 id="mlH">${I.T("Hear each word. How well do you know it?", "Escucha cada palabra. ¿Qué tan bien la sabes?")}</h2>
    <ul class="ml-words" role="list">
      ${lesson.words.map((r, i) => html`<li class="ml-word${work.sort[r.w] ? ` is-${work.sort[r.w]}` : ""}">
        <div class="ml-word-head">${say(r.w, I.S(`Hear ${r.w}`, `Escuchar ${r.w}`))}<strong lang="en">${r.w}</strong>${r.s && I.mode !== "en" ? html`<span class="ml-word-es" lang="es">${r.s}</span>` : ""}</div>
        ${
          r.m
            ? html`<p class="ml-mean" lang="en">${r.m}</p>`
            : isEarly(lesson)
              ? html`<p class="ml-mean">${I.T("What does it mean? Tell a partner.", "¿Qué significa? Díselo a tu pareja.")}</p>`
              : html`<label class="ml-mean-own"><span>${I.T("What does it mean? Ask a partner or your teacher.", "¿Qué significa? Pregunta a alguien de tu clase o a tu docente.")}</span><input type="text" maxlength="160" autocomplete="off" value="${work.mean[r.w] || ""}" data-ml-field="mean" data-word="${r.w}" aria-label="${I.S(`My meaning for ${r.w}`, `Mi significado de ${r.w}`)}" /></label>`
        }
        <div class="ml-sort" role="radiogroup" aria-label="${I.S(`How well do you know ${r.w}?`, `¿Qué tan bien sabes ${r.w}?`)}">
          ${SORT.map(([id, name]) => html`<label class="ml-pick"><input type="radio" id="mlSort-${i}-${id}" name="mlSort${i}" value="${id}" data-ml-field="sort" data-word="${r.w}" ${work.sort[r.w] === id ? "checked" : ""} /><span>${I.T(...name)}</span></label>`)}
        </div>
      </li>`)}
    </ul>
    <p class="ml-note" role="status">${fresh ? I.T(fresh === 1 ? "1 new word. Sol will ask you about it later." : `${fresh} new words. Sol will ask you about them later.`, fresh === 1 ? "1 palabra nueva. Sol te preguntará por ella después." : `${fresh} palabras nuevas. Sol te preguntará por ellas después.`) : ""}</p>
    ${nextHTML(I, "words")}
  </section>`;
}

// ── 2 · idea map ──────────────────────────────────────────────────────────────
function mapPicture(I, lesson, work, pick) {
  const spots = mapSpots(lesson.words.length);
  const at = (w) => spots[lesson.words.findIndex((r) => r.w === w)];
  const open = loose(lesson, work.links);
  return html`<div class="ml-map" role="group" aria-label="${I.S("Your idea map. Tap two words to connect them.", "Tu mapa de ideas. Toca dos palabras para conectarlas.")}">
    <svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true" focusable="false">${work.links.map((l) => html`<line x1="${at(l.a).x}" y1="${at(l.a).y}" x2="${at(l.b).x}" y2="${at(l.b).y}" vector-effect="non-scaling-stroke"></line>`)}</svg>
    ${work.links.map((l, i) => html`<span class="ml-map-n" style="left:${(at(l.a).x * 2 + at(l.b).x) / 3}%;top:${((at(l.a).y * 2 + at(l.b).y) / 3 / 64) * 100}%" aria-hidden="true">${i + 1}</span>`)}
    ${lesson.words.map((r, i) => html`<button type="button" id="mlNode-${i}" class="ml-node${open.includes(r.w) ? "" : " is-linked"}" style="left:${spots[i].x}%;top:${(spots[i].y / 64) * 100}%" data-ml="node" data-word="${r.w}" aria-pressed="${pick.a === r.w || pick.b === r.w}" lang="en">${r.w}</button>`)}
  </div>`;
}
export function mapHTML(I, lesson, work, pick) {
  const goal = goalLinks(lesson);
  const n = work.links.length;
  const open = loose(lesson, work.links);
  const line = !n
    ? ["How do today's words go together? Show me.", "¿Cómo se conectan las palabras de hoy? Muéstrame."]
    : n < goal
      ? [`I see how “${work.links.at(-1).a}” and “${work.links.at(-1).b}” go together. What else connects?`, `Ya veo cómo se conectan “${work.links.at(-1).a}” y “${work.links.at(-1).b}”. ¿Qué más se conecta?`]
      : open.length
        ? [`This map helps me. “${open[0]}” is still alone. Does it connect to something?`, `Este mapa me ayuda. “${open[0]}” sigue sola. ¿Se conecta con algo?`]
        : ["Every word is on the map. Now tell me about it!", "Todas las palabras están en el mapa. ¡Ahora cuéntame!"];
  const words = (sel, label) => html`<label class="ml-sel"><span>${label}</span><select data-ml-field="${sel}" id="mlSel-${sel}" lang="en"><option value="">${I.S("Choose a word", "Elige una palabra")}</option>${lesson.words.map((r) => html`<option value="${r.w}" ${pick[sel] === r.w ? "selected" : ""}>${r.w}</option>`)}</select></label>`;
  return html`<section class="ml-card" aria-labelledby="mlH">
    <h2 id="mlH">${I.T("Connect the words", "Conecta las palabras")}</h2>
    ${sol(I, n ? (n < goal || open.length ? "react" : "acknowledge") : "listen", line)}
    <div class="ml-map-grid">
      ${mapPicture(I, lesson, work, pick)}
      <div class="ml-build">
        <div class="ml-build-row">
          ${words("a", I.T("First word", "Primera palabra"))}
          <label class="ml-sel"><span>${I.T("Connection", "Conexión")}</span><select data-ml-field="link" id="mlSel-link" lang="en"><option value="-1">${I.S("Choose", "Elige")}</option>${LINKS[lesson.use].map(([en, es], i) => html`<option value="${i}" ${pick.link === i ? "selected" : ""}>${I.mode === "en" ? en : `${en} (${es})`}</option>`)}</select></label>
          ${words("b", I.T("Second word", "Segunda palabra"))}
        </div>
        <label class="ml-line"><span>${I.T("My sentence. Change it so it sounds right and is true.", "Mi oración. Cámbiala para que suene bien y sea verdad.")}</span>
          <input type="text" id="mlLine" maxlength="160" placeholder="${I.S("Your sentence starts here when you choose.", "Tu oración empieza aquí cuando eliges.")}" autocomplete="off" lang="en" data-ml-field="line" value="${pick.line}" /></label>
        <p class="ml-row"><button type="button" class="btn btn-primary" data-ml="add">${I.T("Add to my map", "Agregar a mi mapa")}</button>
          <button type="button" class="btn" data-ml="say-line">${icon("volume")} ${I.T("Hear it", "Escuchar")}</button></p>
      </div>
    </div>
    ${n ? html`<ol class="ml-links" aria-label="${I.S("My connections", "Mis conexiones")}">${work.links.map((l, i) => html`<li><span class="ml-links-n" aria-hidden="true">${i + 1}</span><span lang="en">${l.s}</span><button type="button" class="ml-x" data-ml="drop" data-i="${i}" aria-label="${I.S(`Remove: ${l.s}`, `Quitar: ${l.s}`)}">${icon("close")}</button></li>`)}</ol>` : ""}
    <p class="ml-note" role="status">${n < goal ? I.T(`${n} of ${goal} connections`, `${n} de ${goal} conexiones`) : ""}</p>
    ${nextHTML(I, "map", n >= goal)}
  </section>`;
}

// ── supports shared by Say it and Tell Sol ────────────────────────────────────
export const framesFor = (lesson, level) => {
  const band = gradeInfo(lesson.grade).band;
  return FRAMES[lesson.use][band][level].map((f) => {
    const t = f.replaceAll("{topic}", lesson.topic);
    return t.charAt(0).toUpperCase() + t.slice(1);
  });
};
const blanks = (s) => s.split("___").flatMap((part, i) => (i ? [html`<span class="ml-blank"><span class="visually-hidden">blank</span></span>`, part] : [part]));
const levelTabs = (I, work) => html`<div class="ml-levels" role="group" aria-label="${I.S("How much help?", "¿Cuánta ayuda?")}">
  ${LEVELS.map((l) => html`<button type="button" id="mlLevel-${l.id}" data-ml="level" data-level="${l.id}" aria-pressed="${work.level === l.id}">${I.T(...l.name)}</button>`)}</div>`;

// ── 3 · say it ────────────────────────────────────────────────────────────────
export function sayHTML(I, lesson, work, ui) {
  const talk = TALK[lesson.use];
  const own = work.said.help && !ui.peek;
  return html`<section class="ml-card" aria-labelledby="mlH">
    <h2 id="mlH">${work.said.help ? I.T("Now say it without help", "Ahora dilo sin ayuda") : I.T("Say it to a partner", "Díselo a una pareja")}</h2>
    <p>${work.said.help ? I.T("Look at your map. Answer the big question again.", "Mira tu mapa. Contesta otra vez la gran pregunta.") : I.T("Take turns, and listen to your partner's answer too. No partner? Say it out loud to yourself.", "Túrnense y escucha también la respuesta de tu pareja. ¿No tienes pareja? Dilo en voz alta.")}</p>
    ${work.links.length ? html`<ul class="ml-recall" role="list" aria-label="${I.S("From my map", "De mi mapa")}">${work.links.map((l) => html`<li lang="en">${l.s}</li>`)}</ul>` : ""}
    ${
      own
        ? html`<p><button type="button" class="btn" data-ml="peek">${icon("help")} ${I.T("Show the frames", "Mostrar las frases")}</button></p>`
        : html`${levelTabs(I, work)}
          <ul class="ml-frames" role="list" lang="en">${framesFor(lesson, work.level).map((f) => html`<li>${blanks(f)}</li>`)}</ul>
          <p class="ml-chips"><span>${I.T("Useful words:", "Palabras útiles:")}</span> ${WORDS[lesson.use][work.level].map((w) => html`<span class="ml-chip" lang="en">${w}</span>`)}</p>`
    }
    <dl class="ml-talk"><div><dt>${I.T("Partner A asks", "Pareja A pregunta")}</dt><dd lang="en">${ui.question}</dd></div><div><dt>${I.T("Partner B answers", "Pareja B contesta")}</dt><dd lang="en">${blanks(talk.answer)}</dd></div></dl>
    ${
      ui.canRecord
        ? html`<div class="ml-rec">${ui.recording ? html`<button type="button" id="mlRec" class="btn ml-rec-on" data-ml="rec-stop">${icon("stop")} ${I.T("Stop recording", "Detener la grabación")}</button>` : html`<button type="button" id="mlRec" class="btn" data-ml="rec">${icon("mic")} ${I.T("Record and listen", "Grabar y escuchar")}</button>`}
        ${ui.take && !ui.recording ? html`<audio controls src="${ui.take}" aria-label="${I.S("My recording", "Mi grabación")}"></audio>` : ""}
        <span class="ml-fine">${ui.micError ? I.T("The microphone did not start. You can keep going without it.", "El micrófono no se activó. Puedes seguir sin él.") : I.T("Only on this device. It is gone when you close the page.", "Solo en este dispositivo. Se borra cuando cierras la página.")}</span></div>`
        : ""
    }
    <p class="ml-next">${
      work.said.own
        ? ""
        : html`<button type="button" class="btn btn-primary btn-big" data-ml="${work.said.help ? "said-own" : "said-help"}">${icon("check")} ${work.said.help ? I.T("I said it on my own", "Lo dije sin ayuda") : I.T("I said it", "Ya lo dije")}</button>`
    }${nextHTML(I, "say", work.said.own, true)}</p>
  </section>`;
}

// ── 4 · tell Sol ──────────────────────────────────────────────────────────────
export function solNotesHTML(I, lesson, text) {
  return html`<section class="ml-notes" aria-labelledby="mlNotesT"><h3 id="mlNotesT">${I.T("Sol's notes", "Las notas de Sol")}</h3>
    <p class="ml-fine">${I.T("Sol writes only what you say.", "Sol escribe solo lo que tú dices.")}</p>
    <dl>${notesFrom(lesson, text).map((n) => html`<div class="${n.line ? "is-full" : "is-empty"}"><dt lang="en">${n.w}</dt><dd>${n.line ? html`<span lang="en">“${n.line}”</span>` : html`<span>${I.T("nothing yet", "nada todavía")}</span>`}</dd></div>`)}</dl></section>`;
}
export function tellHTML(I, lesson, work, ui) {
  const last = work.drafts.at(-1) || "";
  const fresh = lesson.words.map((r) => r.w).filter((w) => work.sort[w] === "new");
  const reply = solReply(lesson, last, { fresh });
  const clear = reply.kind === "clear";
  const STATE = { enter: "listen", unclear: "clarify", partial: "react", correct: "acknowledge" };
  return html`<section class="ml-card" aria-labelledby="mlH">
    <h2 id="mlH">${I.T("Help Sol understand", "Ayuda a Sol a entender")}</h2>
    <div class="ml-tell">
      <div class="ml-tell-main">
        ${sol(I, STATE[reply.event] || "listen", reply.line)}
        <label class="ml-answer"><span lang="en">${ui.question}</span>
          <textarea id="mlDraft" rows="6" maxlength="1200" lang="en" data-ml-field="draft" placeholder="${I.S("Write to Sol in English.", "Escribe a Sol en inglés.")}">${work.draft}</textarea></label>
        <div class="ml-chips" role="group" aria-label="${I.S("Tap a word to add it", "Toca una palabra para agregarla")}">${lesson.words.map((r) => html`<button type="button" class="ml-chip" data-ml="insert" data-text="${r.w}" lang="en">${r.w}</button>`)}</div>
        <p class="ml-row"><button type="button" class="btn ${clear ? "" : "btn-primary"} btn-big" data-ml="tell">${last ? I.T("Tell Sol again", "Contarle otra vez a Sol") : I.T("Tell Sol", "Contarle a Sol")}</button></p>
      </div>
      ${solNotesHTML(I, lesson, last)}
      <details class="ml-help" ${work.level === "own" ? "" : "open"}><summary>${I.T("Sentence frames", "Frases para empezar")}</summary>
          ${levelTabs(I, work)}
          <div class="ml-frames">${framesFor(lesson, work.level).map((f) => html`<button type="button" data-ml="insert" data-text="${f}" data-new="1" lang="en">${blanks(f)}</button>`)}</div></details>
    </div>
    <p class="ml-fine">${I.T("Sol cannot tell if an idea is true. Check your facts with your class notes or your teacher.", "Sol no puede saber si una idea es verdad. Revisa tus datos con tus apuntes o con tu docente.")}</p>
    ${last ? nextHTML(I, "tell", clear) : ""}
  </section>`;
}

// ── 5 · my page ───────────────────────────────────────────────────────────────
export function doneHTML(I, lesson, work, ui) {
  const fresh = lesson.words.map((r) => r.w).filter((w) => work.sort[w] === "new");
  const last = work.drafts.at(-1) || work.draft;
  return html`<section class="ml-card" aria-labelledby="mlH">
    <h2 id="mlH">${I.T("My lesson page", "Mi página de la lección")}</h2>
    ${last ? html`<div class="ml-final"><h3>${I.T("What I told Sol", "Lo que le conté a Sol")}</h3><p lang="en">${last}</p>
      ${work.drafts.length > 1 ? html`<details><summary>${I.T("See my first try", "Ver mi primer intento")}</summary><p lang="en">${work.drafts[0]}</p></details>` : ""}</div>` : html`<p>${I.T("You have not told Sol anything yet.", "Todavía no le has contado nada a Sol.")}</p>`}
    ${work.links.length ? html`<div class="ml-final"><h3>${I.T("My connections", "Mis conexiones")}</h3><ul>${work.links.map((l) => html`<li lang="en">${l.s}</li>`)}</ul></div>` : ""}
    ${
      fresh.length
        ? html`<div class="ml-final"><h3>${I.T("These words were new. Can you use them now?", "Estas palabras eran nuevas. ¿Ya las puedes usar?")}</h3>
          <ul class="ml-later" role="list">${fresh.map((w, i) => html`<li><div role="radiogroup" aria-label="${w}"><strong lang="en">${w}</strong>${[["yes", ["Yes", "Sí"]], ["not", ["Not yet", "Todavía no"]]].map(([id, name]) => html`<label class="ml-pick"><input type="radio" id="mlLater-${i}-${id}" name="mlLater${i}" value="${id}" data-ml-field="later" data-word="${w}" ${work.later[w] === id ? "checked" : ""} /><span>${I.T(...name)}</span></label>`)}</div></li>`)}</ul></div>`
        : ""
    }
    <label class="ml-line"><span>${I.T("One thing I still wonder (you can skip this)", "Algo que todavía me pregunto (puedes saltarlo)")}</span><input type="text" maxlength="160" autocomplete="off" data-ml-field="ask" value="${work.ask}" /></label>
    <p class="ml-row">
      ${ui.inClass && last ? html`<button type="button" class="btn btn-primary" data-ml="share" ${ui.share === "ok" ? "disabled" : ""}>${icon("check")} ${ui.share === "ok" ? I.T("Shared with your teacher", "Compartido con tu docente") : I.T("Share with my teacher", "Compartir con mi docente")}</button>` : ""}
      <button type="button" class="btn ${ui.inClass ? "" : "btn-primary"}" data-ml="print">${icon("print")} ${I.T("Print my page", "Imprimir mi página")}</button>
      <button type="button" class="btn" data-ml="copy">${icon("copy")} ${I.T("Copy my work", "Copiar mi trabajo")}</button>
    </p>
    <p class="ml-note" role="status">${ui.note || ""}</p>
    <p class="ml-fine">${ui.inClass ? I.T("Your work stays on this device unless you press Share.", "Tu trabajo se queda en este dispositivo, a menos que presiones Compartir.") : I.T("Your work stays on this device. Copy it or print it to hand it in.", "Tu trabajo se queda en este dispositivo. Cópialo o imprímelo para entregarlo.")}</p>
    <p class="ml-row"><button type="button" class="btn" data-ml="step" data-step="tell">${I.T("Go back and make it better", "Volver y mejorarlo")}</button>
      <button type="button" class="btn ml-quiet" data-ml="again">${I.T("Start this lesson over", "Empezar de nuevo")}</button></p>
  </section>`;
}

/** The sheet that prints: the student's page with a line for a name they write by hand. */
export const printHTML = (lesson, work, question) => html`<article class="ml-print" lang="en">
  <p class="ml-print-name">Name ______________________________ Date ______________</p>
  <h1>${lesson.topic}</h1><p><strong>${question}</strong></p>
  <h2>My answer</h2><p>${work.drafts.at(-1) || work.draft}</p>
  ${work.links.length ? html`<h2>My connections</h2><ul>${work.links.map((l) => html`<li>${l.s}</li>`)}</ul>` : ""}
  <h2>Words</h2><ul>${lesson.words.map((r) => html`<li><strong>${r.w}</strong>${r.m || work.mean[r.w] ? `: ${r.m || work.mean[r.w]}` : ""}</li>`)}</ul>
  ${work.ask ? html`<h2>I still wonder</h2><p>${work.ask}</p>` : ""}
</article>`;

export function openHTML(I, saved, problem) {
  return html`<section class="ml-card ml-open" aria-labelledby="mlTitle">
    <h1 id="mlTitle" tabindex="-1">${I.T("My lessons", "Mis lecciones")}</h1>
    ${problem ? html`<p class="ml-problem" role="alert">${I.T("That lesson link did not open. Ask your teacher to send it again.", "Ese enlace no se abrió. Pide a tu docente que lo envíe otra vez.")}</p>` : html`<p>${I.T("Open the link or scan the code your teacher gave you.", "Abre el enlace o escanea el código que te dio tu docente.")}</p>`}
    <p><a class="btn" href="/access-practice-lab/students">${I.T("Practice something else", "Practicar otra cosa")}</a></p>
    ${saved.length ? html`<h2>${I.T("Lessons on this device", "Lecciones en este dispositivo")}</h2><ul class="ml-saved" role="list">${saved.map((x) => html`<li><button type="button" class="btn" data-ml="open" data-id="${x.id}"><strong lang="en">${x.lesson.topic}</strong> <span>${I.T(...STEP_NAME[x.work.step])}</span></button></li>`)}</ul>` : ""}
  </section>`;
}
/** The first form of a sentence, once the student has chosen all three parts. Never before: the page makes no claims. */
export const firstLine = (lesson, pick) =>
  pick.a && pick.b && pick.link >= 0 ? linkSentence(pick.a, LINKS[lesson.use][pick.link][0], pick.b) : "";
