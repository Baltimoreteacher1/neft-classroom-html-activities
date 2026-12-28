// Topic Studio (/topic-studio): a teacher types this week's content topic and a grade band and gets a ready-to-run
// language lesson for English learners: word warm-up, partner talk with frames at three support choices, a listening
// or reading task, a writing task, matching lab practice and a bilingual family card.
//
// No AI and no network call beyond the site's own content files: model.js matches the topic against an authored
// synonym table and the site's subject, unit and glossary data, then fills authored English and Spanish templates.
// Privacy: the share link holds only topic, band, Key Language Use and words. Saved lessons stay in this browser
// (accessPracticeLab:v1:topic-studio). No student data is read, stored or sent.
import { crumbsHTML } from "../components.js";
import { loadGlossary, loadSubjects, loadUnits } from "../content.js";
import { i18nFor, makeI18n } from "../i18n.js";
import { PRACTICE_KIND, practiceHref } from "../subjects/model.js";
import { $, BASE, DOMAIN_META, ensureStylesheet, html, icon, storage, toHtml } from "../util.js";
import { activityHref } from "../views/room.js";
import {
  MAX_WORDS,
  SAMPLES,
  applyEdits,
  buildLesson,
  buildLexicon,
  decodeShare,
  encodeShare,
  normalizeInput,
  parseWords,
  wordsToText,
} from "./model.js";
import { printHTML, projectorSlides } from "./parts.js";
import { studentHTML, studentLinks } from "./student.js";
import {
  bindUi,
  countText,
  formHTML,
  kluHintHTML,
  matchHTML,
  previewHTML,
  saveHTML,
  stepBarHTML,
  suggestHTML,
} from "./ui.js";

const STORE_KEY = "accessPracticeLab:v1:topic-studio";
const MAX_SAVED = 20;
const state = {
  data: null,
  input: normalizeInput({}),
  wordsText: "",
  // Edits belong to one topic, band and goal: typing a new topic sets them aside, going back brings them back.
  editsBySig: {},
  edit: false,
  lesson: null,
  search: null,
  saveName: "",
  savePick: "",
  slide: 0,
  matchKey: "",
  timer: 0,
  student: null, // { student, board } links for the lesson on screen
};
let I = makeI18n("en");

// ── data and storage ──────────────────────────────────────────────────────────
const getJson = (file) =>
  fetch(`${BASE}/content/topic-studio/${file}`, { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(`topic-studio/${file}: HTTP ${r.status}`);
    return r.json();
  });

async function loadData() {
  if (state.data) return state.data;
  const [table, templates, subjectsIndex, glossary, u35, u68] = await Promise.all([
    getJson("topics.json"),
    getJson("templates.json"),
    loadSubjects(),
    loadGlossary(),
    loadUnits("3-5"),
    loadUnits("6-8"),
  ]);
  const units = [u35, u68].filter(Boolean);
  state.data = {
    table,
    templates,
    subjectsIndex,
    unitsByBand: { "3-5": u35, "6-8": u68 },
    lexicon: buildLexicon({ glossary, units, subjectsIndex }),
  };
  return state.data;
}

function readStore() {
  try {
    const v = JSON.parse(storage.get(STORE_KEY) || "null");
    return v && typeof v === "object"
      ? { last: v.last || null, saved: v.saved || {} }
      : { last: null, saved: {} };
  } catch {
    return { last: null, saved: {} };
  }
}
const writeStore = (v) => storage.set(STORE_KEY, JSON.stringify(v));

const sig = () => `${state.input.topic.toLowerCase()}|${state.input.band}|${state.input.klu}`;
const edits = () => {
  state.editsBySig[sig()] ||= {};
  return state.editsBySig[sig()];
};

function setInput(input, saved = {}) {
  state.input = normalizeInput(input);
  state.wordsText = wordsToText(state.input.words);
  state.editsBySig = { [sig()]: saved && typeof saved === "object" ? { ...saved } : {} };
}

// ── helpers ───────────────────────────────────────────────────────────────────
const hrefFor = (item) =>
  item.kind === "activity"
    ? `${activityHref(item.domain, item.level, item.id)}?grades=${encodeURIComponent(item.band)}`
    : practiceHref(BASE, item, item.band);
const kindLabel = (item) =>
  item.kind === "activity"
    ? I.S(item.domain, DOMAIN_META[item.domain]?.es)
    : I.S(...(PRACTICE_KIND[item.kind]?.label || ["Practice", "Práctica"]));
const unitHref = (unit) => `${BASE}/units/${unit.id}?grades=${unit.band}`;
const shareUrl = () => `${location.origin}${BASE}/topic-studio?${encodeShare(state.input)}`;
const subjectName = (id) => state.data.table.subjects[id]?.name || { en: "", es: "" };
const ready = () => Boolean(state.input.topic || state.input.words.length);

function rebuild() {
  state.lesson = applyEdits(buildLesson(state.input, state.data), edits());
  return state.lesson;
}

function setStatus(text) {
  const el = $("[data-ts-status]");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => {
    el.textContent = text;
  }, 40);
}

// ── view ──────────────────────────────────────────────────────────────────────
export async function render(ctx) {
  await ensureStylesheet("src/topic-studio/topic-studio.css");
  I = i18nFor(ctx);
  bindUi({ I, state, subjectName, ready, shareUrl, readStore, hrefFor, kindLabel, unitHref });
  await loadData();
  if (state.search !== location.search) {
    state.search = location.search;
    const shared = decodeShare(location.search);
    if (shared) setInput(shared);
    else if (!state.input.topic && !state.input.words.length) {
      const { last } = readStore();
      if (last?.input) setInput(last.input, last.edits);
    }
  }
  const lesson = rebuild();
  state.student = await studentLinks(lesson, state.input);
  const title = I.S("Topic Studio", "Estudio de temas");
  return {
    title,
    html: html`${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/`],
        [I.S("Teacher Launch Studio", "Estudio de lanzamiento docente"), `${BASE}/launch-studio`],
        [title, null],
      ])}
      <div class="ts">
        <section class="tps-hero">
          <p class="eyebrow">${icon("teacher")} ${I.T("Teacher workspace", "Espacio docente")}</p>
          <h1 tabindex="-1">${title}</h1>
          <p class="lead">
            ${I.T("Type what you are teaching this week. In about a minute you have a language lesson for your English learners, built around that topic and ready to teach.", "Escriba lo que enseña esta semana. En un minuto tendrá una lección de lenguaje para sus estudiantes de inglés, creada alrededor de ese tema y lista para enseñar.")}
          </p>
          <p class="tps-privacy">
            ${icon("lock")}
            ${I.T("Everything stays in this browser. No AI, and no student information.", "Todo se queda en este navegador. Sin IA y sin información de estudiantes.")}
          </p>
        </section>
        <ol class="lp-step-bar tps-stepbar" data-ts-stepbar aria-label="${I.S("Steps", "Pasos")}">
          ${stepBarHTML()}
        </ol>
        <div class="tps-layout">
          <div class="tps-form">${formHTML(lesson)}</div>
          <section class="panel tps-out" aria-labelledby="tps-step3-title">
            <h2 id="tps-step3-title">
              <span class="tps-step-n" aria-hidden="true">3</span>${I.T("Your lesson", "Su lección")}
            </h2>
            <p class="tps-status" data-ts-status role="status" aria-live="polite"></p>
            <div data-ts-preview>${previewHTML()}</div>
            ${saveHTML()}
          </section>
        </div>
        <dialog class="tps-projector" data-ts-projector aria-labelledby="tps-slide-title">
          <div class="tps-proj-body" data-ts-slide></div>
          <div class="tps-proj-bar">
            <button type="button" class="btn btn-secondary" data-ts-action="prev">
              ${I.T("Back", "Atrás")}
            </button>
            <span class="tps-proj-n" data-ts-slide-n></span>
            <button type="button" class="btn btn-primary" data-ts-action="next">
              ${I.T("Next", "Siguiente")}
            </button>
            <button type="button" class="btn ghost" data-ts-action="close">
              ${I.T("Close (Esc)", "Cerrar (Esc)")}
            </button>
          </div>
        </dialog>
      </div>`,
  };
}

/** Rebuild the lesson and redraw the parts that depend on it, keeping focus where it was. */
function refresh({ announce = false } = {}) {
  const lesson = rebuild();
  const active = document.activeElement;
  const preview = $("[data-ts-preview]");
  const keep = preview?.contains(active)
    ? active.dataset.tsAction
      ? `[data-ts-action="${active.dataset.tsAction}"]`
      : null
    : null;
  if (preview) preview.innerHTML = toHtml(previewHTML());
  if (keep) $(keep, preview)?.focus();
  const set = (sel, markup) => {
    const el = $(sel);
    if (el) el.innerHTML = toHtml(markup);
  };
  set("[data-ts-match]", matchHTML(lesson));
  set("[data-ts-stepbar]", stepBarHTML());
  set("[data-ts-suggest]", suggestHTML(lesson));
  set("[data-ts-klu-hint]", kluHintHTML(lesson));
  set("[data-ts-count]", countText());
  for (const r of document.querySelectorAll('[data-ts-field="klu"]'))
    r.checked = r.value === lesson.klu;
  const share = $("[data-ts-share]");
  if (share) share.value = shareUrl();
  void studentLinks(lesson, state.input).then((links) => {
    if (state.lesson !== lesson || links?.student === state.student?.student) return;
    state.student = links;
    set("[data-ts-student]", studentHTML(I, links));
  });
  writeStore({ ...readStore(), last: { input: state.input, edits: edits() } });
  const key = `${lesson.match.via}:${lesson.subject}:${lesson.klu}`;
  if (announce && key !== state.matchKey && ready()) {
    const name = lesson.subject ? subjectName(lesson.subject) : null;
    setStatus(
      name
        ? I.S(
            `Lesson updated. Subject: ${name.en}. Goal: ${lesson.klu}.`,
            `Lección actualizada. Materia: ${name.es}. Meta: ${lesson.klu}.`,
          )
        : I.S(
            "Lesson updated from templates and your words.",
            "Lección actualizada con plantillas y sus palabras.",
          ),
    );
  }
  state.matchKey = key;
}
const refreshSoon = () => {
  clearTimeout(state.timer);
  state.timer = setTimeout(() => refresh({ announce: true }), 160);
};

export function onInput(e) {
  const t = e.target;
  const field = t.dataset?.tsField;
  if (field === "topic") {
    state.input = normalizeInput({ ...state.input, topic: t.value });
    refreshSoon();
  } else if (field === "words") {
    state.wordsText = t.value;
    state.input = normalizeInput({ ...state.input, words: parseWords(t.value) });
    refreshSoon();
  } else if (field === "save-name") state.saveName = t.value.slice(0, 60);
  else if (t.dataset?.tsEdit) {
    edits()[t.dataset.tsEdit] = t.value.slice(0, 400);
    writeStore({ ...readStore(), last: { input: state.input, edits: edits() } });
  } else if (t.dataset?.tsWordDef) {
    edits()[`word:${t.dataset.tsWordDef}`] = t.value.slice(0, 160);
    writeStore({ ...readStore(), last: { input: state.input, edits: edits() } });
  } else if (t.dataset?.tsWordEs) {
    const i = Number(t.dataset.tsWordEs);
    const words = state.input.words.map((w, j) => (j === i ? { ...w, es: t.value } : w));
    state.input = normalizeInput({ ...state.input, words });
    state.wordsText = wordsToText(state.input.words);
    const box = $('[data-ts-field="words"]');
    if (box) box.value = state.wordsText;
  }
}

export function onChange(e) {
  const t = e.target;
  const field = t.dataset?.tsField;
  if (field === "band" || field === "klu" || field === "subject") {
    state.input = normalizeInput({ ...state.input, [field]: t.value });
    refresh({ announce: true });
  } else if (field === "saved") state.savePick = t.value;
}

export function onKey(e) {
  const dlg = $("[data-ts-projector]");
  if (!dlg?.open) return;
  if (["ArrowRight", "PageDown"].includes(e.key)) {
    e.preventDefault();
    goSlide(state.slide + 1);
  } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
    e.preventDefault();
    goSlide(state.slide - 1);
  }
}

function goSlide(n) {
  const slides = projectorSlides(I, state.lesson, state.data.templates);
  state.slide = Math.max(0, Math.min(slides.length - 1, n));
  const s = slides[state.slide];
  const body = $("[data-ts-slide]");
  if (body)
    body.innerHTML = toHtml(
      html`<h2 id="tps-slide-title" class="tps-slide-title">${s.title}</h2>
        ${s.body}`,
    );
  const counter = $("[data-ts-slide-n]");
  if (counter)
    counter.textContent = I.S(
      `${state.slide + 1} of ${slides.length}`,
      `${state.slide + 1} de ${slides.length}`,
    );
  const prev = $('[data-ts-action="prev"]');
  const next = $('[data-ts-action="next"]');
  if (prev) prev.disabled = state.slide === 0;
  if (next) next.disabled = state.slide === slides.length - 1;
  setStatus(
    I.S(
      `Slide ${state.slide + 1} of ${slides.length}`,
      `Diapositiva ${state.slide + 1} de ${slides.length}`,
    ),
  );
}

function printLesson() {
  let host = document.getElementById("topicStudioPrint");
  if (!host) {
    host = Object.assign(document.createElement("div"), { id: "topicStudioPrint" });
    document.body.append(host);
  }
  host.innerHTML = toHtml(
    printHTML(state.lesson, {
      templates: state.data.templates,
      hrefFor,
      unitHref,
      origin: location.origin,
    }),
  );
  document.body.dataset.printing = "topic-studio";
  const done = () => {
    delete document.body.dataset.printing;
    host.replaceChildren();
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

function saveLesson() {
  const store = readStore();
  const name =
    state.saveName.trim() ||
    `${state.input.topic || I.S("Lesson", "Lección")} · ${state.input.band}`;
  if (!store.saved[name] && Object.keys(store.saved).length >= MAX_SAVED)
    return setStatus(
      I.S(
        `You can keep ${MAX_SAVED} lessons here. Delete one first.`,
        `Puede guardar ${MAX_SAVED} lecciones aquí. Elimine una primero.`,
      ),
    );
  store.saved[name] = { input: state.input, edits: edits(), savedAt: new Date().toISOString() };
  const ok = writeStore(store);
  state.saveName = name;
  state.savePick = name;
  setStatus(
    ok
      ? I.S(`Saved "${name}" in this browser.`, `Se guardó "${name}" en este navegador.`)
      : I.S(
          "This browser blocked saving. The lesson stays only until you close the page.",
          "Este navegador no permitió guardar. La lección se conserva solo hasta que cierre la página.",
        ),
  );
}

async function copyStudent() {
  const url = `${location.origin}${state.student?.student || ""}`;
  try {
    await navigator.clipboard.writeText(url);
    setStatus(I.S("Student link copied. Post it where your students get their work.", "Enlace para estudiantes copiado. Publíquelo donde sus estudiantes reciben su trabajo."));
  } catch {
    setStatus(I.S("Copy is blocked in this browser. Open the student lesson and copy its address.", "Este navegador no permite copiar. Abra la lección para estudiantes y copie su dirección."));
  }
}

async function copyShare() {
  try {
    await navigator.clipboard.writeText(shareUrl());
    setStatus(
      I.S(
        "Link copied. It holds only the topic, band, goal and words.",
        "Enlace copiado. Contiene solo el tema, el nivel, la meta y las palabras.",
      ),
    );
  } catch {
    const input = $("[data-ts-share]");
    input?.focus();
    input?.select();
    setStatus(
      I.S(
        "The link is selected. Copy it with your keyboard.",
        "El enlace está seleccionado. Cópielo con el teclado.",
      ),
    );
  }
}

export async function onClick(e, ctx) {
  const t = e.target.closest("[data-ts-action]");
  if (!t) return false;
  const action = t.dataset.tsAction;
  if (action === "try") {
    const s = SAMPLES[Number(t.dataset.tsSample)];
    if (!s) return true;
    const draft = normalizeInput({ topic: s.topic, band: s.band });
    const match = buildLesson(draft, state.data);
    setInput({ ...draft, words: match.suggestions.slice(0, 6) });
    ctx.rerender();
    setStatus(
      I.S(
        `Built a lesson for "${s.topic}". Look at step 3.`,
        `Se creó una lección para "${s.topic}". Mire el paso 3.`,
      ),
    );
    return true;
  }
  if (action === "suggest") {
    const merged = [...state.input.words, ...state.lesson.suggestions].slice(0, MAX_WORDS);
    state.input = normalizeInput({ ...state.input, words: parseWords(wordsToText(merged)) });
    state.wordsText = wordsToText(state.input.words);
    const box = $('[data-ts-field="words"]');
    if (box) box.value = state.wordsText;
    refresh();
    box?.focus();
    setStatus(
      I.S(
        `${state.input.words.length} words in your list.`,
        `${state.input.words.length} palabras en su lista.`,
      ),
    );
    return true;
  }
  if (action === "auto-klu") {
    state.input = normalizeInput({ ...state.input, klu: "" });
    refresh({ announce: true });
    $('[data-ts-field="klu"]:checked')?.focus();
    return true;
  }
  if (action === "edit") {
    state.edit = !state.edit;
    refresh();
    setStatus(
      state.edit
        ? I.S("Edit view on.", "Vista de edición activada.")
        : I.S("Edit view off.", "Vista de edición desactivada."),
    );
    return true;
  }
  if (action === "reset-edits") {
    state.editsBySig[sig()] = {};
    refresh();
    $('[data-ts-action="edit"]')?.focus();
    setStatus(I.S("Your edits are undone.", "Sus cambios se deshicieron."));
    return true;
  }
  if (action === "teach") {
    const dlg = $("[data-ts-projector]");
    if (!dlg) return true;
    dlg.showModal();
    goSlide(0);
    $('[data-ts-action="next"]', dlg)?.focus();
    return true;
  }
  if (action === "prev" || action === "next") {
    goSlide(state.slide + (action === "next" ? 1 : -1));
    return true;
  }
  if (action === "close") {
    $("[data-ts-projector]")?.close();
    return true;
  }
  if (action === "print") {
    printLesson();
    return true;
  }
  if (action === "copy-student") {
    copyStudent();
    return true;
  }
  if (action === "copy") {
    copyShare();
    return true;
  }
  if (action === "save") {
    saveLesson();
    ctx.rerender();
    return true;
  }
  if (action === "load") {
    const entry = readStore().saved[state.savePick || $("[data-ts-field='saved']")?.value];
    if (entry) {
      setInput(entry.input, entry.edits);
      state.saveName = state.savePick;
      ctx.rerender();
      setStatus(I.S("Saved lesson opened.", "Lección guardada abierta."));
    }
    return true;
  }
  if (action === "delete") {
    const store = readStore();
    const name = state.savePick || $("[data-ts-field='saved']")?.value;
    if (name && store.saved[name]) {
      delete store.saved[name];
      writeStore(store);
      state.savePick = "";
      ctx.rerender();
      setStatus(
        I.S(
          "Saved lesson deleted from this browser.",
          "Lección guardada eliminada de este navegador.",
        ),
      );
    }
    return true;
  }
  return false;
}

export function unmount() {
  clearTimeout(state.timer);
  const dlg = document.querySelector("[data-ts-projector]");
  if (dlg?.open) dlg.close();
  state.edit = false;
}
