// Math Literacy Studio: Language Quest (student activity).
//
//   /math-literacy/quest                    choose a grade and a skill
//   /math-literacy/quest/<skill>[?station=listen|read|speak|write&support=more|standard|extension]
//
// Four short stations, one per WIDA language domain, all about the same mathematics (src/mls/quest-model.js, tested in
// tools/mls-quest.test.mjs). The Language Compass and the Sentence Bridge are Rive pictures of state this page
// computed (src/mls/quest-rive.js); the static SVG under each carries the same meaning. One item at a time, nothing
// timed, a wrong try gets a reason and a retry, never the answer. Progress is saved on this device only
// (accessPracticeLab:v1:mls-quest); recordings stay in the tab.
import { announceFeedback, feedbackPanelHTML } from "../activity-kit.js";
import { recorderHTML } from "../components.js";
import { isRecording } from "../recorder.js";
import { attachBoard, releaseBoard, setBoardListening } from "../mls/board-host.js";
import { loadInventory, loadSkill } from "../mls/content.js";
import { GRADES, gradeLabel } from "../mls/grades.js";
import * as Q from "../mls/quest-model.js";
import {
  bridgeHTML,
  celebrateCompass,
  compassHTML,
  setCompassAudio,
  setCompassFocus,
  startQuestRive,
  stopQuestRive,
  updateBridge,
  updateCompass,
} from "../mls/quest-rive.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { announce, ensureStylesheet, html, icon, raw, storage, toHtml } from "../util.js";

const KEY = "accessPracticeLab:v1:mls-quest";
const LAST_KEY = "accessPracticeLab:v1:mls-quest-last";
const NAMES = {
  listen: ["Listen", "Escuchar"],
  read: ["Read", "Leer"],
  speak: ["Speak", "Hablar"],
  write: ["Write", "Escribir"],
};
const ICONS = { listen: "listening", read: "reading", speak: "speaking", write: "writing" };
const SUPPORT_TEXT = {
  more: ["More support", "Más apoyo", "Shorter text, fewer pieces, a word bank."],
  standard: ["Standard", "Estándar", "Grade-level text and sentence pieces."],
  extension: ["Extension", "Ampliación", "More pieces, no word bank."],
};

/* ------------------------------------------------------------------------------------------------ device store */
function loadAll() {
  try {
    const v = JSON.parse(storage.get(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function loadProgress(id, support) {
  const p = { ...Q.emptyProgress(), ...(loadAll()[id] || {}) };
  // tile ids depend on the support level; a different level starts the bridge again
  if (p.placedSupport && p.placedSupport !== support) p.placed = [];
  p.placedSupport = support;
  return p;
}
function save(id, progress) {
  const all = loadAll();
  all[id] = progress;
  storage.set(KEY, JSON.stringify(all));
  storage.set(LAST_KEY, JSON.stringify({ id, support: progress.placedSupport || "standard" }));
}

/* ------------------------------------------------------------------------------------------------ module state */
// st.fb = feedback for the item on screen: { station, itemId, status, chosen: [wrong choices], why }
let st = null;
let I = null;
let mh = null;
let celebrated = false;
const param = (k) => new URLSearchParams(location.search).get(k) || "";
const T = (en, es) => (I ? I.T(en, es) : en);
const S = (en, es) => (I ? I.S(en, es) : en);
const nm = (s) => T(...NAMES[s]);
const labelFor = () => Q.progressSentence(st.quest, st.progress, S);
const compassValues = () => ({
  ...Q.questValues(st.quest, st.progress),
  focus: Q.focusIndex(st.station),
});

/* ------------------------------------------------------------------------------------------------ render */
export async function render(ctx, i18n, sub, h) {
  I = i18n;
  mh = h.mh;
  await ensureStylesheet("mls-quest.css");
  await ensureStylesheet("mls-board.css");
  if (!sub) return h.wrap("Language Quest", await pickerHTML(h), "mlq-page");
  const skill = await loadSkill(sub);
  if (!skill)
    return h.wrap(
      "Language Quest",
      html`${h.crumbs(I, ["Language Quest", mh("quest")], ["Skill not found", null])}
        <section class="panel">
          <h1>${T("That skill is not in the studio", "Esa destreza no está en el estudio")}</h1>
          ${h.backLink("Choose a skill", mh("quest"))}
        </section>`,
    );
  const support = Q.cleanSupport(param("support") || h.supportOf());
  if (!st || st.quest.id !== skill.id || st.quest.support !== support) {
    const quest = Q.buildQuest(skill, { support });
    const progress = loadProgress(skill.id, support);
    st = { skill, quest, progress, station: null, fb: null };
    celebrated = Q.questComplete(quest, progress);
  }
  const want = param("station");
  st.station = Q.STATION_ORDER.includes(want)
    ? want
    : st.station || Q.nextStation(st.quest, st.progress) || "listen";
  const q = st.quest;
  return {
    title: `${q.title} · Language Quest · Math Literacy Studio`,
    chrome: "activity",
    html: html`<div class="ml-page mlq-page">
      ${h.crumbs(I, ["Language Quest", mh("quest")], [q.title, null])}
      <header class="panel mlq-head">
        <p class="eyebrow">${T("Language Quest", "Misión de lenguaje")} · ${gradeLabel(q.grade)}</p>
        <h1 tabindex="-1">${q.title}</h1>
        <p class="lead">${q.objective}</p>
        <p class="mlq-how">
          ${T(
            "Four short stations. Each one uses the same math in a different way: listen, read, speak and write. No timer.",
            "Cuatro estaciones cortas. Cada una usa las mismas matemáticas de otra forma: escuchar, leer, hablar y escribir. Sin reloj.",
          )}
        </p>
      </header>
      <div class="mlq-layout">
        <aside class="panel mlq-map" aria-label="${S("Your stations", "Tus estaciones")}">
          ${compassHTML(compassValues(), labelFor())}
          <nav data-mlq-nav aria-label="${S("Stations", "Estaciones")}">${navHTML()}</nav>
          ${supportHTML(support)}
        </aside>
        <section class="panel mlq-station" data-mlq-station aria-labelledby="mlq-st-h">
          ${stationHTML()}
        </section>
      </div>
      ${h.backLink("Back to Math Literacy Studio", mh(""))}
    </div>`,
  };
}

async function pickerHTML(h) {
  const inv = await loadInventory();
  const grade = param("grade");
  const g = grade !== "" && GRADES.includes(Number(grade)) ? Number(grade) : null;
  let last = null;
  try {
    const saved = JSON.parse(storage.get(LAST_KEY) || "null");
    const skill = inv.skills.find((s) => s.id === saved?.id);
    if (skill && loadAll()[saved.id] && (!saved.support || Q.SUPPORTS.includes(saved.support)))
      last = { ...saved, skill };
  } catch {
    // Ignore old or damaged local preferences; grade selection still works.
  }
  return html`${h.crumbs(I, ["Language Quest", null])}
    <header class="panel mlq-head mlq-pickhead">
      <div>
        <p class="eyebrow">${T("For students", "Para estudiantes")}</p>
        <h1 tabindex="-1">${T("Language Quest", "Misión de lenguaje")}</h1>
        <p class="lead">
          ${T(
            "Pick a math skill. Then listen, read, speak and write about it, one short station at a time.",
            "Elige una destreza de matemáticas. Luego escucha, lee, habla y escribe sobre ella, una estación corta a la vez.",
          )}
        </p>
      </div>
      ${compassHTML({ listen: 0, speak: 0, read: 0, write: 0, focus: 0 }, S("The four stations: listen, speak, read and write.", "Las cuatro estaciones: escuchar, hablar, leer y escribir."), { cls: "is-small" })}
    </header>
    ${last ? html`<section class="panel mlq-return" aria-labelledby="mlq-return-h">
      <div>
        <p class="eyebrow">${T("Saved on this device", "Guardado en este dispositivo")}</p>
        <h2 id="mlq-return-h">${T("Return to your quest", "Vuelve a tu misión")}</h2>
        <p>${last.skill.title} · ${gradeLabel(last.skill.grade)}</p>
      </div>
      <a class="btn primary" href="${mh(`quest/${last.id}`, { support: last.support })}">${T("Open saved quest", "Abrir misión guardada")}</a>
    </section>` : ""}
    <section class="panel">
      <h2>${T("1. Choose your grade", "1. Elige tu grado")}</h2>
      <ul class="mlq-grades">
        ${GRADES.map(
          (x) =>
            html`<li>
              <a
                class="btn ${x === g ? "primary" : ""}"
                href="${mh("quest", { grade: x })}"
                aria-current="${x === g ? "true" : "false"}"
                >${gradeLabel(x)}</a
              >
            </li>`,
        )}
      </ul>
    </section>
    ${
      g === null
        ? ""
        : html`<section class="panel">
            <h2>${T("2. Choose a skill", "2. Elige una destreza")}</h2>
            <ul class="mlq-skills">
              ${inv.skills
                .filter((s) => s.grade === g)
                .map(
                  (s) =>
                    html`<li>
                      <a class="card mlq-skill" href="${mh(`quest/${s.id}`)}"
                        ><strong>${s.title}</strong
                        ><span class="fine">${s.domain}</span>${doneMark(s.id)}</a
                      >
                    </li>`,
                )}
            </ul>
          </section>`
    }`;
}

function doneMark(id) {
  const p = loadAll()[id];
  if (!p) return "";
  const n =
    Object.values(p.done || {}).reduce((a, x) => a + (x.length ? 1 : 0), 0) +
    ((p.placed || []).length ? 1 : 0);
  return n
    ? html`<span class="mlq-started">${icon("check")} ${T("Started", "Empezado")}</span>`
    : "";
}

function navHTML() {
  const v = Q.questValues(st.quest, st.progress);
  const completed = Q.STATION_ORDER.filter((s) => v[s] >= 1).length;
  return html`<p class="mlq-map-progress">${T(`${completed} of 4 station activities complete`, `${completed} de 4 actividades de estación completas`)}</p><ol class="mlq-nav">
    ${Q.STATION_ORDER.map((s, i) => {
      const state = v[s] >= 1 ? S("done", "terminado") : v[s] > 0 ? S("started", "empezado") : "";
      return html`<li>
        <button
          type="button"
          class="mlq-go is-${s} ${s === st.station ? "is-here" : ""} ${v[s] >= 1 ? "is-done" : ""}"
          data-mlq-go="${s}"
          aria-current="${s === st.station ? "step" : "false"}"
        >
          <span class="mlq-num" aria-hidden="true">${v[s] >= 1 ? raw("&#10003;") : i + 1}</span>
          <span class="mlq-go-name">${nm(s)}</span>
          ${state ? html`<span class="visually-hidden">, ${state}</span>` : ""}
        </button>
      </li>`;
    })}
  </ol>`;
}

function supportHTML(support) {
  return html`<details class="mlq-support">
    <summary>
      ${T("Language help", "Ayuda con el lenguaje")}: ${T(...SUPPORT_TEXT[support].slice(0, 2))}
    </summary>
    <fieldset>
      <legend class="visually-hidden">${S("Language help", "Ayuda con el lenguaje")}</legend>
      ${Q.SUPPORTS.map(
        (k) =>
          html`<label class="mlq-sup"
            ><input
              type="radio"
              name="mlq-support"
              value="${k}"
              data-mlq-support
              ${k === support ? raw("checked") : ""}
            />
            <span
              ><strong>${T(...SUPPORT_TEXT[k].slice(0, 2))}</strong
              ><span class="fine">${SUPPORT_TEXT[k][2]}</span></span
            ></label
          >`,
      )}
      <p class="fine">
        ${T("The math stays the same. Only the language help changes.", "Las matemáticas no cambian. Solo cambia la ayuda con el lenguaje.")}
      </p>
    </fieldset>
  </details>`;
}

/* ------------------------------------------------------------------------------------------------ stations */
function stationHead(s) {
  const data = st.quest.stations[s];
  return html`<div class="mlq-sthead is-${s}">
    <span class="mlq-badge" aria-hidden="true">${icon(ICONS[s])}</span>
    <div>
      <h2 id="mlq-st-h" tabindex="-1">
        ${T("Station", "Estación")} ${Q.STATION_ORDER.indexOf(s) + 1}: ${nm(s)}
      </h2>
      <p class="mlq-skillline">
        <span class="mlq-tag">${T("Language", "Lenguaje")}</span> ${data.skill}
      </p>
    </div>
  </div>`;
}

function stationHTML() {
  if (Q.questComplete(st.quest, st.progress) && param("station") === "") return finishHTML();
  const s = st.station;
  const body =
    s === "listen"
      ? listenHTML()
      : s === "read"
        ? readHTML()
        : s === "speak"
          ? speakHTML()
          : writeHTML();
  return html`${stationHead(s)}${body}`;
}

/** The item on screen: the first one not done, unless feedback for a just-finished item is showing. */
function currentItem(s) {
  const items = st.quest.stations[s].items;
  const done = st.progress.done[s] || [];
  if (st.fb?.station === s && st.fb.status === "right")
    return items.find((x) => x.id === st.fb.itemId);
  return items.find((x) => !done.includes(x.id)) || null;
}

function counter(s, it) {
  const items = st.quest.stations[s].items;
  const n = items.indexOf(it) + 1;
  return html`<p class="mlq-count">
    ${T(`Question ${n} of ${items.length}`, `Pregunta ${n} de ${items.length}`)}
  </p>`;
}

function choicesHTML(s, it, key = "answer") {
  const fb = st.fb?.station === s && st.fb.itemId === it.id ? st.fb : null;
  const solved = fb?.status === "right";
  return html`<div
    class="mlq-choices"
    role="group"
    aria-label="${S("Answer choices", "Opciones de respuesta")}"
    data-no-wordpop
  >
    ${it.options.map((o, i) => {
      const wrong = fb?.chosen?.includes(i);
      const right = solved && i === it[key];
      return html`<button
        type="button"
        class="mlq-choice ${wrong ? "is-wrong" : ""} ${right ? "is-right" : ""}"
        data-mlq-answer="${s}:${it.id}:${i}"
        ${wrong || solved ? raw("disabled") : ""}
      >
        ${wrong ? html`<span class="visually-hidden">${S("Not this one:", "Esta no:")} </span>` : ""}${o}
      </button>`;
    })}
  </div>`;
}

function feedbackHTML(s, it, onRight) {
  const fb = st.fb?.station === s && st.fb.itemId === it.id ? st.fb : null;
  if (!fb) return "";
  const last = stationDoneAfter(s);
  const actions =
    fb.status === "right"
      ? html`<button type="button" class="btn primary" data-mlq-next="${s}">
          ${icon("arrow-right")}
          ${last && s === "speak" ? T("Try speaking", "Practica hablar") : last ? T("Next station", "Siguiente estación") : T("Next question", "Siguiente pregunta")}
        </button>`
      : "";
  return html`<div data-mlq-fb tabindex="-1">
    ${feedbackPanelHTML(I, { status: fb.status, why: fb.why, next: fb.next || null, actions })}${fb.status === "right" ? onRight || "" : ""}
  </div>`;
}
const stationDoneAfter = (s) => Q.stationShare(st.quest, st.progress, s) >= 1;

function doneHTML(s, text) {
  const next = Q.nextStation(st.quest, st.progress);
  return html`<div class="mlq-done" data-no-wordpop>
    <p class="mlq-done-title">
      ${icon("check")} ${T(`${NAMES[s][0]} station done`, `Estación ${NAMES[s][1]} terminada`)}
    </p>
    <p>${text}</p>
    ${
      next
        ? html`<button type="button" class="btn primary" data-mlq-go="${next}">
            ${icon("arrow-right")} ${T("Go to", "Ir a")} ${nm(next)}
          </button>`
        : html`<button type="button" class="btn primary" data-mlq-finish>
            ${icon("star")} ${T("See what you did", "Mira lo que hiciste")}
          </button>`
    }
  </div>`;
}

function listenHTML() {
  const L = st.quest.stations.listen;
  const it = currentItem("listen");
  return html`<div class="mlq-listen">
    <div class="mlq-listen-hear">
    <div class="mlq-player" data-no-wordpop>
      <button type="button" class="btn primary" data-mlq-play="1">
        ${icon("volume")} ${T("Play", "Escuchar")}
      </button>
      <button type="button" class="btn" data-mlq-play="0.7">
        ${T("Play slower", "Más despacio")}
      </button>
      <button type="button" class="btn ghost" data-mlq-stop>${T("Stop", "Detener")}</button>
    </div>
    <details class="mlq-script" ${st.quest.support === "more" ? raw("open") : ""}>
      <summary>${T("Show the words", "Mostrar las palabras")}</summary>
      <p>${L.script}</p>
    </details>
    </div>
    <div class="mlq-board-slot" data-mlq-board-slot></div>
    <div class="mlq-listen-ask">
    ${
      it
        ? html`${counter("listen", it)}
            <p class="mlq-q">${it.q}</p>
            ${choicesHTML("listen", it)}${feedbackHTML("listen", it)}`
        : doneHTML(
            "listen",
            T(
              "You listened for the math and answered about it.",
              "Escuchaste las matemáticas y respondiste.",
            ),
          )
    }
    </div></div>`;
}

function readHTML() {
  const R = st.quest.stations.read;
  const it = currentItem("read");
  return html`<article class="mlq-text">
      <h3>${R.title}</h3>
      <p>${R.text}</p>
      <p class="mlq-text-tools" data-no-wordpop>
        <button type="button" class="btn small" data-mlq-say="read">
          ${icon("volume")} ${T("Read it to me", "Léemelo")}
        </button>
      </p>
      ${
        R.simpler
          ? html`<details class="mlq-simpler">
              <summary>${T("Shorter version", "Versión más corta")}</summary>
              <p>${R.simpler}</p>
            </details>`
          : ""
      }
    </article>
    ${
      it
        ? html`${counter("read", it)}
            <p class="mlq-q">${it.q}</p>
            <p class="fine">
              ${T("Choose the answer the text supports.", "Elige la respuesta que apoya el texto.")}
            </p>
            ${choicesHTML("read", it)}${feedbackHTML("read", it)}`
        : doneHTML(
            "read",
            T(
              "You read closely and matched each question to its evidence.",
              "Leíste con atención y uniste cada pregunta con su evidencia.",
            ),
          )
    }`;
}

function speakHTML() {
  const P = st.quest.stations.speak;
  const it = currentItem("speak");
  if (it) {
    const hear = html`<p data-no-wordpop>
      <button type="button" class="btn" data-mlq-say="speak:${it.id}">
        ${icon("volume")} ${T("Hear it", "Escúchala")}
      </button>
      ${T("Then say the whole sentence aloud.", "Luego di la oración completa en voz alta.")}
    </p>`;
    return html`${counter("speak", it)}
      <p class="mlq-q">
        ${T("Which word joins the two parts?", "¿Qué palabra une las dos partes?")}
      </p>
      <p class="mlq-blank">
        ${it.before}
        <span class="mlq-gap" aria-label="${S("blank", "espacio en blanco")}">____</span>
        ${it.after}
      </p>
      ${choicesHTML("speak", it, "answerIndex")}${feedbackHTML("speak", it, hear)}`;
  }
  return html`<section class="mlq-talk" aria-labelledby="mlq-talk-h">
      <h3 id="mlq-talk-h" tabindex="-1">${T("Your turn to talk", "Tu turno de hablar")}</h3>
      <p>${P.skill}</p>
      <ul class="mlq-frames">
        ${P.frames.map((f) => html`<li>${f}</li>`)}
      </ul>
      <p class="fine">
        ${T("Use one sentence starter. Say it to a partner, or record it here.", "Usa un inicio de oración. Dilo a un compañero o grábalo aquí.")}
      </p>
      ${recorderHTML(`mlq-${st.quest.id}`, { prompt: P.frames[0] || "", i18n: I, recording: isRecording(`mlq-${st.quest.id}`) })}
    </section>
    ${doneHTML("speak", T("You chose the joining words. When you are ready, continue to writing.", "Elegiste las palabras de conexión. Cuando quieras, continúa a escribir."))}`;
}

function writeHTML() {
  const W = st.quest.stations.write;
  const placed = st.progress.placed || [];
  const share = Q.bridgeProgress(W.chunks, placed);
  const complete = share >= 1;
  const readout = S(
    `${placed.length} of ${W.chunks.length} phrases in place.`,
    `${placed.length} de ${W.chunks.length} frases en su lugar.`,
  );
  const fb = st.fb?.station === "write" ? st.fb : null;
  return html`<p class="mlq-q">
      ${T("Build the bridge: tap the phrases in order to make the sentence.", "Construye el puente: toca las frases en orden para formar la oración.")}
    </p>
    ${bridgeHTML(share, `${S("Sentence bridge", "Puente de oraciones")}. ${readout}`, complete)}
    <p class="mlq-line" data-no-wordpop>
      ${placed.length ? placed.map((t) => html`<span class="mlq-placed">${W.chunks[t]}</span>`) : html`<span class="fine">${T("Your sentence starts here.", "Tu oración empieza aquí.")}</span>`}
    </p>
    <p class="mlq-readout" aria-hidden="true">${readout}</p>
    ${
      complete
        ? ""
        : html`<div
            class="mlq-tiles"
            role="group"
            aria-label="${S("Phrases", "Frases")}"
            data-no-wordpop
          >
            ${W.order.filter((t) => !placed.includes(t)).map((t) => html`<button type="button" class="mlq-tile" data-mlq-tile="${t}">${W.chunks[t]}</button>`)}
          </div>`
    }
    ${fb ? html`<div data-mlq-fb tabindex="-1">${feedbackPanelHTML(I, { status: fb.status, why: fb.why, next: fb.next || null })}</div>` : ""}
    ${complete ? ownHTML(W) : ""}`;
}

function ownHTML(W) {
  const p = st.progress;
  const res = p.ownStatus ? Q.checkOwnSentence(p.own, st.quest.vocab) : null;
  return html`<p data-no-wordpop>
      <button type="button" class="btn" data-mlq-say="write">
        ${icon("volume")} ${T("Hear the sentence", "Escuchar la oración")}
      </button>
    </p>
    <section class="mlq-own" aria-labelledby="mlq-own-h">
      <h3 id="mlq-own-h">${T("Now write your own", "Ahora escribe la tuya")}</h3>
      <p>${T("Try your own explanation. The check looks for connecting words and lesson vocabulary; a person can help check whether your math makes sense.", "Escribe tu propia explicación. La revisión busca palabras de conexión y vocabulario de la lección; una persona puede ayudarte a revisar si las matemáticas tienen sentido.")}</p>
      ${W.frame ? html`<p>${T("Sentence starter:", "Inicio de oración:")} <em>${W.frame}</em></p>` : ""}
      ${
        W.wordBank.length
          ? html`<p class="mlq-bank" data-no-wordpop>
              <span class="fine"
                >${T("Word bank (tap to add):", "Banco de palabras (toca para agregar):")}</span
              >
              ${W.wordBank.map((w) => html`<button type="button" class="mlq-chip" data-mlq-word="${w}">${w}</button>`)}
            </p>`
          : ""
      }
      <label class="visually-hidden" for="mlq-own">${S("Your sentence", "Tu oración")}</label>
      <textarea id="mlq-own" rows="3" data-mlq-own>${p.own || ""}</textarea>
      <p>
        <button type="button" class="btn primary" data-mlq-checkown>
          ${T("Check my sentence", "Revisar mi oración")}
        </button>
      </p>
      ${
        res
          ? feedbackPanelHTML(I, {
              status: res.status,
              why:
                res.status === "right"
                  ? S(
                      "Your sentence includes a connecting word and a lesson word. Read it again: does your reason explain the math?",
                      "Tu oración incluye una palabra de conexión y una palabra de la lección. Léela de nuevo: ¿tu razón explica las matemáticas?",
                    )
                  : !res.reason
                    ? S("Add a reason with because or so.", "Agrega una razón con because o so.")
                    : S(
                        "Use at least one math word from the lesson.",
                        "Usa por lo menos una palabra de matemáticas de la lección.",
                      ),
            })
          : ""
      }
    </section>
    ${doneHTML("write", T("You built the model sentence. Your own explanation is optional and saves on this device.", "Construiste la oración modelo. Tu explicación es opcional y se guarda en este dispositivo."))}`;
}

function finishHTML() {
  const q = st.quest;
  return html`<div class="mlq-finish">
    <h2 id="mlq-st-h" tabindex="-1">
      ${icon("star")} ${T("You completed the four station activities", "Completaste las actividades de las cuatro estaciones")}
    </h2>
    <ul class="mlq-cando">
      ${Q.STATION_ORDER.map((s) => html`<li class="is-${s}"><strong>${nm(s)}</strong> ${q.stations[s].skill}</li>`)}
    </ul>
    <p>${q.languageObjective}</p>
    <p>${T("You answered the listening, reading and sentence questions and built a model sentence. Speaking aloud and writing your own explanation are optional.", "Respondiste las preguntas de escuchar, leer y completar oraciones, y construiste una oración modelo. Hablar en voz alta y escribir tu propia explicación son opcionales.")}</p>
    ${st.progress.own?.trim() ? html`<section class="mlq-own"><h3>${T("Your explanation", "Tu explicación")}</h3><p>${st.progress.own}</p></section>` : ""}
    <p class="mlq-finish-links">
      <a class="btn primary" href="${mh(`play/${q.id}/auto`)}"
        >${icon("arrow-right")} ${T("Play a game with this skill", "Juega con esta destreza")}</a
      >
      <a class="btn" href="${mh(`learn/${q.id}/story-studio`, { support: q.support })}"
        >${T("Try a math story", "Prueba una historia matemática")}</a
      >
      <a class="btn" href="${mh("quest", { grade: q.grade })}"
        >${T("Choose another skill", "Elige otra destreza")}</a
      >
      <button type="button" class="btn ghost" data-mlq-reset>
        ${T("Start this quest again", "Empezar otra vez")}
      </button>
    </p>
  </div>`;
}

/* ------------------------------------------------------------------------------------------------ feedback text */
const HINTS = {
  listen: {
    identify: [
      "Play it again. Listen for the numbers and what each number counts.",
      "Escucha otra vez. Pon atención a los números y a lo que cuenta cada uno.",
    ],
    error: [
      "Play it again. Listen for the part where someone makes a mistake. What did they do differently?",
      "Escucha otra vez. Busca la parte donde alguien se equivoca. ¿Qué hizo diferente?",
    ],
    _: [
      "Play it again and listen for the math words.",
      "Escucha otra vez y pon atención a las palabras de matemáticas.",
    ],
  },
  read: {
    literal: [
      "The answer is in the text. Find the sentence with words from the question.",
      "La respuesta está en el texto. Busca la oración con palabras de la pregunta.",
    ],
    inference: [
      "The text does not say it in one sentence. Put two sentences together.",
      "El texto no lo dice en una sola oración. Junta dos oraciones.",
    ],
    math: [
      "Do the math the text describes. Then check which answer matches.",
      "Haz las matemáticas que describe el texto. Luego revisa qué respuesta coincide.",
    ],
    _: ["Go back to the text and find the evidence.", "Vuelve al texto y busca la evidencia."],
  },
};

function judge(s, itemId, choice) {
  const r = Q.answerItem(st.quest, st.progress, s, itemId, choice);
  st.progress = r.progress;
  const it = st.quest.stations[s].items.find((x) => x.id === itemId);
  const prev = st.fb?.station === s && st.fb.itemId === itemId ? st.fb.chosen : [];
  if (r.correct) {
    const why =
      s === "listen"
        ? it.why || S("That matches what you heard.", "Eso coincide con lo que escuchaste.")
        : s === "read"
          ? S("Yes. The text gives that evidence.", "Sí. El texto da esa evidencia.")
          : S(Q.CONNECTIVE_JOB[it.answer].en, Q.CONNECTIVE_JOB[it.answer].es);
    st.fb = { station: s, itemId, status: "right", chosen: prev, why };
  } else {
    let why;
    let next = "";
    if (s === "speak") {
      const picked = it.options[choice];
      why = S(Q.CONNECTIVE_JOB[picked].en, Q.CONNECTIVE_JOB[picked].es);
      next = S(
        "Read the two parts again. Is the second part a reason, a difference or a result?",
        "Lee otra vez las dos partes. ¿La segunda parte es una razón, una diferencia o un resultado?",
      );
    } else {
      const h = HINTS[s][it.kind] || HINTS[s]._;
      why = S(...h);
    }
    st.fb = { station: s, itemId, status: "notyet", chosen: [...prev, choice], why, next };
  }
  save(st.quest.id, st.progress);
  return r.correct;
}

const boardArgs = () => ({ skillId: st.quest.id, grade: st.quest.grade, S });

/* ------------------------------------------------------------------------------------------------ in-place updates */
function refresh(root, { focus = "" } = {}) {
  const panel = root.querySelector("[data-mlq-station]");
  const nav = root.querySelector("[data-mlq-nav]");
  if (panel) panel.innerHTML = toHtml(stationHTML());
  if (nav) nav.innerHTML = toHtml(navHTML());
  attachBoard(root, boardArgs());
  updateCompass(compassValues(), labelFor());
  startQuestRive(root);
  const v = Q.questValues(st.quest, st.progress);
  if (!celebrated && Q.questComplete(st.quest, st.progress)) {
    celebrated = true;
    celebrateCompass();
  }
  if (focus) root.querySelector(focus)?.focus({ preventScroll: false });
  return v;
}

function goStation(root, s) {
  st.station = s;
  st.fb = null;
  const u = new URL(location.href);
  u.searchParams.set("station", s);
  history.replaceState(history.state, "", u);
  stopSpeech();
  audio(false);
  refresh(root, { focus: "#mlq-st-h" });
  setCompassFocus(Q.focusIndex(s));
}

/** Audio on or off: the Compass animates and the Thinking Board changes its prompt. */
function audio(on) {
  setCompassAudio(on);
  setBoardListening(on);
}

function sayText(text, rate = 0.9) {
  audio(true);
  speak(text, { rate }).finally(() => audio(false));
}

export function onClick(e, ctx) {
  if (!st) return false;
  const root = document.querySelector(".mlq-page") || document;
  const t = e.target;
  const go = t.closest("[data-mlq-go]");
  if (go) return (goStation(root, go.dataset.mlqGo), true);
  const play = t.closest("[data-mlq-play]");
  if (play) {
    const rate = Number(play.dataset.mlqPlay) === 1 ? 0.9 : 0.7;
    audio(true);
    speak(st.quest.stations.listen.script, { rate, persona: "narrator" }).finally(() =>
      audio(false),
    );
    return true;
  }
  if (t.closest("[data-mlq-stop]")) return (stopSpeech(), audio(false), true);
  const say = t.closest("[data-mlq-say]");
  if (say) {
    const [kind, id] = say.dataset.mlqSay.split(":");
    const Sx = st.quest.stations;
    if (kind === "read") sayText(Sx.read.text);
    else if (kind === "write") sayText(Sx.write.sentence);
    else sayText(Sx.speak.items.find((x) => x.id === id)?.full || "");
    return true;
  }
  const ans = t.closest("[data-mlq-answer]");
  if (ans) {
    const [s, id, c] = ans.dataset.mlqAnswer.split(":");
    judge(s, id, Number(c));
    refresh(root, { focus: "[data-mlq-fb]" });
    announceFeedback(I, st.fb.status, st.fb.why);
    return true;
  }
  const next = t.closest("[data-mlq-next]");
  if (next) {
    st.fb = null;
    const s = next.dataset.mlqNext;
    if (stationDoneAfter(s)) {
      // Show the optional oral practice before moving on: the choice items alone do not require speaking.
      if (s === "speak") return (refresh(root, { focus: "#mlq-talk-h" }), true);
      const n = Q.nextStation(st.quest, st.progress);
      if (n) return (goStation(root, n), true);
      return (finish(root), true);
    }
    refresh(root, { focus: "#mlq-st-h" });
    return true;
  }
  const tile = t.closest("[data-mlq-tile]");
  if (tile) {
    const r = Q.placeTile(st.quest, st.progress, Number(tile.dataset.mlqTile));
    st.progress = r.progress;
    save(st.quest.id, st.progress);
    const W = st.quest.stations.write;
    const share = Q.bridgeProgress(W.chunks, st.progress.placed);
    const readout = S(
      `${st.progress.placed.length} of ${W.chunks.length} phrases in place.`,
      `${st.progress.placed.length} de ${W.chunks.length} frases en su lugar.`,
    );
    if (r.ok) {
      st.fb = r.complete
        ? {
            station: "write",
            status: "right",
            why: S(
              "The sentence is complete. Read it aloud: the reason comes after because.",
              "La oración está completa. Léela en voz alta: la razón va después de because.",
            ),
          }
        : null;
      refresh(root, { focus: r.complete ? "[data-mlq-fb]" : ".mlq-tile" });
      updateBridge(
        share,
        `${S("Sentence bridge", "Puente de oraciones")}. ${readout}`,
        r.complete ? "cross" : "",
      );
      announce(r.complete ? S("Sentence complete.", "Oración completa.") : readout, {
        toast: false,
      });
    } else {
      const tries = st.progress.tries["w-bridge"] || 0;
      const nextWord = W.chunks[st.progress.placed.length].split(/\s+/)[0];
      st.fb = {
        station: "write",
        status: "notyet",
        why: S(
          "That phrase does not come next. Read your sentence so far aloud.",
          "Esa frase no va ahora. Lee en voz alta lo que llevas.",
        ),
        next:
          tries >= 3
            ? S(
                `The next phrase starts with “${nextWord}”.`,
                `La siguiente frase empieza con “${nextWord}”.`,
              )
            : S("Which phrase finishes the idea?", "¿Qué frase completa la idea?"),
      };
      refresh(root, { focus: "[data-mlq-fb]" });
      updateBridge(share, "", "wobble");
      announceFeedback(I, "notyet", st.fb.why);
    }
    return true;
  }
  const word = t.closest("[data-mlq-word]");
  if (word) {
    const ta = root.querySelector("[data-mlq-own]");
    if (ta) {
      ta.value = `${ta.value.trimEnd()}${ta.value.trim() ? " " : ""}${word.dataset.mlqWord} `;
      st.progress.own = ta.value;
      save(st.quest.id, st.progress);
      ta.focus();
    }
    return true;
  }
  if (t.closest("[data-mlq-checkown]")) {
    const ta = root.querySelector("[data-mlq-own]");
    st.progress.own = ta?.value || "";
    st.progress.ownStatus = Q.checkOwnSentence(st.progress.own, st.quest.vocab).status;
    save(st.quest.id, st.progress);
    st.fb = null;
    refresh(root, { focus: "#mlq-own" });
    announce(
      st.progress.ownStatus === "right"
        ? S(
            "Your sentence includes a connecting word and a lesson word. Check whether your reason explains the math.",
            "Tu oración incluye una palabra de conexión y una palabra de la lección. Revisa si tu razón explica las matemáticas.",
          )
        : S(
            "Look at the feedback under your sentence.",
            "Mira la retroalimentación debajo de tu oración.",
          ),
      { toast: false },
    );
    return true;
  }
  if (t.closest("[data-mlq-finish]")) return (finish(root), true);
  if (t.closest("[data-mlq-reset]")) {
    st.progress = { ...Q.emptyProgress(), placedSupport: st.quest.support };
    save(st.quest.id, st.progress);
    celebrated = false;
    goStation(root, "listen");
    return true;
  }
  return false;
}

function finish(root) {
  const u = new URL(location.href);
  u.searchParams.delete("station");
  history.replaceState(history.state, "", u);
  st.fb = null;
  refresh(root, { focus: "#mlq-st-h" });
  setCompassFocus(0);
}

export function onChange(e, ctx) {
  const sup = e.target.closest("[data-mlq-support]");
  if (!sup) return false;
  const u = new URL(location.href);
  if (sup.value === "standard") u.searchParams.delete("support");
  else u.searchParams.set("support", sup.value);
  history.replaceState(history.state, "", u);
  ctx.rerender();
  return true;
}

export function onInput(e) {
  const ta = e.target.closest?.("[data-mlq-own]");
  if (!ta || !st) return false;
  st.progress.own = ta.value;
  save(st.quest.id, st.progress);
  return true;
}

export function mount(root) {
  if (st) attachBoard(root, boardArgs());
  startQuestRive(root);
  if (st) setCompassFocus(Q.focusIndex(st.station));
}

export function unmount() {
  stopSpeech();
  releaseBoard();
  stopQuestRive();
}
