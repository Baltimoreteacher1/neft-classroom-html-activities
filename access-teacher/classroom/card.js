// Classroom teacher page (access-teacher/classroom/index.html): one lesson in, one lesson kit out. The teacher gives a
// grade, a topic, a question, key words and what students will do with language; the page makes a student lesson from
// exactly those (student-lesson.js: a link, a QR code and a board view), a sentence-frame card at three support levels,
// a word card per key word, start cards and teaching moves.
// Lessons are kept on this device (saved-lessons.js); nothing is sent anywhere.
import {
  GRADES,
  MOVES,
  SKILL_FOR_USE,
  USES,
  buildCard,
  cardText,
  gradeInfo,
  studentLink,
} from "./frames.js";
import { loadLibrary, wordRows, wordsForTopic } from "./lesson-words.js";
import { MAX_SAVED, readSaved, savedId, withSaved, withoutSaved, writeSaved } from "./saved-lessons.js";
import { cardsPerSheet, startCardModel, startSheetHTML } from "./start-card.js";
import { lessonLinks, readyHTML, stepsHTML } from "./student-lesson.js";

const KEY = "accessTeacher:v1:classroomLesson";
const $ = (sel) => document.querySelector(sel);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
// A blank keeps the punctuation after it on the same line, so "is ___." never leaves a lone period below.
const blanks = (s) =>
  esc(s).replace(
    /___([.,;:?!]?)/g,
    '<span class="lc-nb"><span class="lc-blank"><span class="visually-hidden">blank</span></span>$1</span>',
  );
const gradeName = (g) => (g === "K" ? "Kindergarten" : `Grade ${g}`);

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function write(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

const saved = read();
const params = new URLSearchParams(location.search);
const pickUse = (v) => (USES.some((u) => u.id === v) ? v : "");
const text = (v) => (typeof v === "string" ? v : "");
const plain = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const state = {
  grade: GRADES.includes(params.get("grade")) ? params.get("grade") : GRADES.includes(saved.grade) ? saved.grade : "6",
  topic: text(saved.topic),
  question: text(saved.question),
  words: text(saved.words),
  edits: plain(saved.edits), // the teacher's own meanings and Spanish, by word
  unit: text(saved.unit), // the unit that filled the form, so reopening it keeps the teacher's changes
  unitTerms: Array.isArray(saved.unitTerms) ? saved.unitTerms : [],
  use: pickUse(params.get("use")) || pickUse(saved.use) || "explain",
  spanish: saved.spanish === true,
  meanings: saved.meanings === true,
};
let library = null;
let links = { ready: false, student: "", scan: "", board: "", missing: [], notes: [] };
const rows = () => wordRows(state.words, { edits: state.edits, unitTerms: state.unitTerms, lexicon: library?.lexicon });

function setUp() {
  $("#lcSteps").innerHTML = stepsHTML();
  $("#lcGrade").innerHTML = GRADES.map(
    (g) => `<option value="${g}" ${g === state.grade ? "selected" : ""}>${gradeName(g)}</option>`,
  ).join("");
  $("#lcUses").innerHTML = USES.map(
    (u) =>
      `<label class="lc-use"><input type="radio" name="use" value="${u.id}" ${u.id === state.use ? "checked" : ""} /><span><strong>${esc(u.name[0])}</strong><span>${esc(u.task[0].replace("{topic}", "the topic"))}</span></span></label>`,
  ).join("");
  $("#lcTopic").value = state.topic;
  $("#lcQuestion").value = state.question;
  $("#lcWords").value = state.words;
  $("#lcPrintMeanings").checked = state.meanings;
}

/** The meaning and Spanish of each word, editable. Drawn when the words change, never while a field in it is in use. */
function renderRows() {
  const list = rows();
  $("#lcMeans").hidden = !list.length;
  $("#lcMeanRows").innerHTML = `<div class="lc-mean-cols" aria-hidden="true"><span>Word</span><span>Meaning</span><span>Spanish</span></div>${list
    .map(
      (r) => `<div class="lc-mean-row" role="group" aria-label="${esc(r.w)}">
        <span class="lc-mean-word">${esc(r.w)}</span>
        <label><span>Meaning</span><input type="text" maxlength="140" data-lc-edit="m" data-key="${esc(r.key)}" value="${esc(r.m)}" placeholder="Students write their own" /></label>
        <label><span>Spanish</span><input type="text" maxlength="40" lang="es" data-lc-edit="s" data-key="${esc(r.key)}" value="${esc(r.s)}" /></label>
        <button type="button" class="lc-mean-x" data-lc-remove="${esc(r.w)}" aria-label="Remove ${esc(r.w)}">×</button>
      </div>`,
    )
    .join("")}`;
  const have = list.map((r) => r.w);
  const fromUnit = state.unitTerms.map((t) => t.w).filter((w) => !have.includes(w));
  const more = [...new Set([...fromUnit, ...wordsForTopic(state.topic, library, have)])].slice(0, 10 - list.length);
  $("#lcSuggest").hidden = !more.length;
  $("#lcSuggest").innerHTML = more.length
    ? `<span>${fromUnit.length ? "More from this unit:" : "Words for this topic:"}</span>${more.map((w) => `<button type="button" class="lc-add" data-lc-add="${esc(w)}">+ ${esc(w)}</button>`).join("")}${more.length > 1 ? `<button type="button" class="uf-link" data-lc-add="${esc(more.join(", "))}">Add all</button>` : ""}`
    : "";
}

function renderSaved() {
  const list = readSaved();
  $("#lcSaved").innerHTML = list.length
    ? `<label for="lcSavedPick">Saved lessons</label><select id="lcSavedPick">${list.map((x) => `<option value="${esc(x.id)}">${esc(x.topic)} · ${esc(gradeName(x.grade))}</option>`).join("")}</select><button type="button" class="btn" data-lc-open-saved>Open</button><button type="button" class="btn" data-lc-delete-saved>Delete</button>`
    : "";
}

function cardHTML(card, es) {
  const levels = card.levels
    .map(
      (l) => `<section class="lc-level is-${l.id}">
        <h4>${esc(l.name[0])}${es ? ` <span lang="es">· ${esc(l.name[1])}</span>` : ""}</h4>
        <ul>${l.frames.map((f) => `<li>${blanks(f)}</li>`).join("")}</ul>
        <p class="lc-connectors"><span>Useful words:</span> ${l.connectors.map((w) => `<span class="lc-chip">${esc(w)}</span>`).join(" ")}</p>
      </section>`,
    )
    .join("");
  return `
    <header class="lc-card-head">
      <p class="lc-card-use">${esc(card.useName[0])}${es ? ` <span lang="es">· ${esc(card.useName[1])}</span>` : ""}</p>
      <p class="lc-card-topic">${card.topic ? esc(card.topic) : "Today's topic"}</p>
      <p class="lc-card-task">${esc(card.task[0])}${es ? `<br /><span lang="es">${esc(card.task[1])}</span>` : ""}</p>
    </header>
    ${card.keyWords.length ? `<div class="lc-bank"><p class="lc-label">Key words${es ? ` <span lang="es">· Palabras clave</span>` : ""}</p><p>${card.keyWords.map((w) => `<span class="lc-chip is-key">${esc(w)}</span>`).join(" ")}</p></div>` : ""}
    <div class="lc-levels" data-count="${card.levels.length}">${levels}</div>
    <div class="lc-talk">
      <p class="lc-label">Partner talk${es ? ` <span lang="es">· Hablen en pareja</span>` : ""}</p>
      <p><strong>A asks:</strong> ${esc(card.talk.ask)}</p>
      <p><strong>B answers:</strong> ${blanks(card.talk.answer)}</p>
    </div>
    <p class="lc-card-foot">Pick the level that helps you. Try the next level when you are ready.${es ? ` <span lang="es">Elige el nivel que te ayude. Prueba el siguiente cuando estés listo.</span>` : ""}</p>`;
}

function wordCardsHTML(words, topic, withMeaning) {
  if (!words.length)
    return `<p class="lc-empty">Add key words above and a card appears here for each one.</p>`;
  return words
    .map(
      ({ w, m, s: es }) => `<article class="lc-word">
        <p class="lc-word-term">${esc(w)}</p>
        ${withMeaning && es ? `<p class="lc-word-es" lang="es">${esc(es)}</p>` : ""}
        ${topic ? `<p class="lc-word-topic">${esc(topic)}</p>` : ""}
        <div class="lc-word-draw">Draw it</div>
        <p class="lc-word-label">It means</p>
        ${withMeaning && m ? `<p class="lc-word-mean">${esc(m)}</p>` : `<span class="lc-line"></span>`}
        <p class="lc-word-label">My sentence</p>
        <span class="lc-line"></span><span class="lc-line"></span>
      </article>`,
    )
    .join("");
}

// The QR encoder is a small module on this site; it loads in the background so the page never waits for it. If it
// cannot load, the start cards still print with the typed web address.
let qr = null;
import("../../shared/qr/qr-code.mjs")
  .then((m) => {
    qr = m;
    renderStart();
  })
  .catch(() => renderStart());

// Kill switch (shared/flags/registry.js, student_start_card): off hides the section and its jump link.
import("../../shared/flags/page-flag.js")
  .then(({ pageFlag }) => pageFlag("student_start_card"))
  .then((on) => {
    if (on !== false) return;
    $("#kitStart")?.setAttribute("hidden", "");
    $('a[href="#kitStart"]')?.setAttribute("hidden", "");
    if ($("#lcKit")?.dataset.show === "kitStart") showPart("kitFrames");
  })
  .catch(() => {});

function renderStart() {
  const note = $("#lcStartNote");
  const sheet = $("#lcStartSheet");
  const model = startCardModel({
    grade: state.grade,
    use: state.use,
    topic: state.topic,
    question: links.lesson?.question || "",
    lesson: links.scan,
    origin: location.origin,
    maxBytes: qr?.MAX_BYTES,
    fits: qr?.fitsLarge,
  });
  if (!model.ok) {
    sheet.replaceChildren();
    note.textContent =
      model.error === "origin"
        ? "Open this page from the website (not from a saved file) to make start cards."
        : "Choose a grade and a language use to make start cards.";
    return;
  }
  const svg = qr && model.qrFits ? drawQr(model.url, `QR code that opens ${links.ready ? `the lesson “${state.topic.trim()}”` : model.url}`) : "";
  sheet.dataset.cards = String(cardsPerSheet(state.spanish));
  sheet.replaceChildren();
  sheet.insertAdjacentHTML("beforeend", startSheetHTML(model, { qr: svg, spanish: state.spanish }));
  note.textContent = !model.qrFits
    ? "This lesson is too long for a QR code, so the cards ask students to open the link you share. Shorter meanings or fewer words bring the code back."
    : !qr
      ? "Loading the QR code."
      : links.ready
        ? ""
        : "These cards open general practice. Finish your lesson above and they open the lesson.";
  const fig = $("#lcShareQr");
  fig.hidden = !(links.ready && svg);
  fig.innerHTML = fig.hidden ? "" : `${svg}<figcaption>Scan to open this lesson</figcaption>`;
}
const drawQr = (url, label) => qr.qrSvg(url, { px: 144, label, large: links.ready });

/** The student lesson for what is on the form now. Making the link is async, so only the newest answer is drawn. */
let turn = 0;
async function refreshLesson() {
  const mine = ++turn;
  const next = await lessonLinks({ ...state, rows: rows() });
  if (mine !== turn) return;
  links = next;
  const general = studentLink(state.grade, state.use);
  const early = gradeInfo(state.grade).early;
  const grade = gradeName(state.grade).toLowerCase();
  const skill = SKILL_FOR_USE[state.use];
  const what = early ? `picture-first English practice for ${grade}` : `English practice for ${grade}, starting at ${skill}`;
  const path = links.ready ? links.student : general;
  $("#lcKit").dataset.ready = String(links.ready);
  $("#lcReady").innerHTML = readyHTML(links);
  $("#lcPracticeLine").textContent = links.ready
    ? `Your words, your question, five short steps. Students open it with one tap.`
    : `Until your lesson is ready, this link opens ${what}.`;
  $("#lcLink").textContent = `${location.origin}${path}`;
  $("#lcOpen").href = path;
  $("#lcBoard").hidden = !links.ready;
  if (links.ready) $("#lcBoard").href = links.board;
  $("#lcExtra").innerHTML = links.ready ? `For more practice, open <a href="${esc(general)}">${esc(what)}</a>.` : "";
  renderStart();
}

function render() {
  const info = gradeInfo(state.grade);
  const card = buildCard({ use: state.use, band: info.band, topic: state.topic, words: state.words });
  if (!card) return;
  $("#lcMoves").innerHTML = `<div class="lc-move-group"><p class="lc-label">For “${esc(card.useName[0])}”</p><ul class="lc-move-list">${MOVES[state.use].map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div><div class="lc-move-group"><p class="lc-label">Every lesson</p><ul class="lc-move-list">${MOVES.any.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>`;
  $("#lcCard").innerHTML = cardHTML(card, state.spanish);
  for (const el of document.querySelectorAll("[data-lc-es-note]")) el.hidden = !state.spanish;
  for (const el of document.querySelectorAll('input[name="spanish"]')) el.checked = state.spanish;
  $("#lcWordCards").innerHTML = wordCardsHTML(rows(), card.topic, state.meanings);
  write(state);
  void refreshLesson();
}
function renderAll() {
  setUp();
  renderRows();
  renderSaved();
  render();
}

function onInput(e) {
  const t = e.target;
  if (t.dataset.lcEdit) {
    state.edits[t.dataset.key] = { ...state.edits[t.dataset.key], [t.dataset.lcEdit]: t.value };
    return render();
  }
  // Leaving a text field fires "change" with nothing new. Redrawing then would replace the button being clicked.
  if (state[t.name] === (t.type === "checkbox" ? t.checked : t.value)) return;
  if (["grade", "topic", "question", "words", "use"].includes(t.name)) state[t.name] = t.value;
  else if (["spanish", "meanings"].includes(t.name)) state[t.name] = t.checked;
  else return;
  if (t.name === "words" || t.name === "topic") {
    needLibrary();
    renderRows();
  }
  render();
}

/** Meanings and topic words come from the site's own files. Without them the kit still works; the fields stay empty. */
function needLibrary() {
  if (library) return;
  loadLibrary()
    .then((lib) => {
      if (library) return;
      library = lib;
      if (!document.activeElement?.matches("[data-lc-edit]")) renderRows();
      render();
    })
    .catch(() => {});
}

/** Puts another lesson on the form. A finished lesson that is not saved yet is saved first, so nothing is lost. */
function replaceLesson(next) {
  const kept = links.ready && state.topic.trim() && !readSaved().some((x) => x.id === savedId(state) && x.words === state.words);
  if (kept) writeSaved(withSaved(readSaved(), state));
  Object.assign(state, { topic: "", question: "", words: "", unit: "", edits: {}, unitTerms: [] }, next);
  if (!GRADES.includes(state.grade)) state.grade = "6";
  if (!pickUse(state.use)) state.use = "explain";
  if (state.words) needLibrary();
  renderAll();
}
const say = (msg) => {
  $("#lcSaveNote").textContent = msg;
};

async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    $("#lcStatus").textContent = done;
  } catch {
    $("#lcStatus").textContent = "Copy is blocked in this browser. Select the text and copy it instead.";
  }
}

function printPart(part) {
  document.body.dataset.print = part;
  const clear = () => {
    delete document.body.dataset.print;
    window.removeEventListener("afterprint", clear);
  };
  window.addEventListener("afterprint", clear);
  window.print();
}

renderAll();
if (state.words || state.topic) needLibrary();
document.addEventListener("lc:fill-unit", (e) => {
  const d = e.detail || {};
  if (d.unit && d.unit === state.unit) return; // the same unit again: keep what the teacher changed
  replaceLesson({
    grade: GRADES.includes(d.grade) ? d.grade : state.grade,
    topic: text(d.topic).slice(0, 80),
    question: text(d.question).length <= 140 ? text(d.question) : "",
    words: text(d.words),
    unit: text(d.unit),
    unitTerms: Array.isArray(d.terms) ? d.terms : [],
  });
});
for (const type of ["input", "change"]) document.addEventListener(type, onInput);
/** One part of the kit on screen at a time; printing is unchanged. */
function showPart(id) {
  const links = [...document.querySelectorAll(".lc-jump a")];
  if (!links.some((a) => a.hash === `#${id}` && !a.hidden)) return;
  $("#lcKit").dataset.show = id;
  for (const a of links) {
    if (a.hash === `#${id}`) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
}
if (location.hash) showPart(location.hash.slice(1));
document.addEventListener("click", (e) => {
  const part = e.target.closest(".lc-jump a");
  if (part) {
    e.preventDefault();
    showPart(part.hash.slice(1));
  }
  const add = e.target.closest("[data-lc-add]");
  const remove = e.target.closest("[data-lc-remove]");
  if (add || remove) {
    const list = rows().map((r) => r.w);
    state.words = (add ? [...list, add.dataset.lcAdd] : list.filter((w) => w !== remove.dataset.lcRemove)).join(", ");
    $("#lcWords").value = state.words;
    renderRows();
    render();
    $("#lcWords").focus({ preventScroll: true });
  }
  if (e.target.closest("[data-lc-save]")) {
    if (!state.topic.trim()) {
      say("Add a topic first.");
      $("#lcTopic").focus();
    } else {
      const full = readSaved().length >= MAX_SAVED;
      const done = writeSaved(withSaved(readSaved(), state));
      renderSaved();
      say(!done ? "This browser would not save the lesson." : full ? "Saved. Your oldest lesson made room for it." : "Saved on this device.");
    }
  }
  if (e.target.closest("[data-lc-new]")) {
    replaceLesson({});
    say("");
    $("#lcTopic").focus();
  }
  if (e.target.closest("[data-lc-open-saved]")) {
    const row = readSaved().find((x) => x.id === $("#lcSavedPick").value);
    if (row) {
      const { id, ...lesson } = row;
      replaceLesson(lesson);
      say(`Opened “${lesson.topic}”.`);
    }
  }
  if (e.target.closest("[data-lc-delete-saved]")) {
    const row = readSaved().find((x) => x.id === $("#lcSavedPick").value);
    if (row) {
      writeSaved(withoutSaved(readSaved(), row.id));
      renderSaved();
      say(`Deleted “${row.topic}”.`);
    }
  }
  const print = e.target.closest("[data-lc-print]");
  if (print) printPart(print.dataset.lcPrint);
  if (e.target.closest("[data-lc-copy]")) {
    const info = gradeInfo(state.grade);
    const card = buildCard({ use: state.use, band: info.band, topic: state.topic, words: state.words });
    copyText(cardText(card), "Copied the frames. Paste them into your slides or lesson plan.");
  }
  if (e.target.closest("[data-lc-copy-link]"))
    copyText($("#lcLink").textContent, links.ready ? "Copied. Post the link where your students get their work." : "Copied the general practice link.");
});
