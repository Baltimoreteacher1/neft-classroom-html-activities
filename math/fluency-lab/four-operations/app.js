// Four Operations: the hub and the four operation areas. One program for all five pages; the page names its
// operation on <body data-op>. Language, comfort settings, learners and saved progress are the lab's own.
import { getSkill } from "../problem-bank.js";
import { applyPrefs, bindListen, listenButton, prefs, readAloudOn, setPref, setReadAloud } from "../shell/prefs.js";
import { PROFILE_NAMES, activeProfile, recordPractice, saveGrade, savedGrade, selectLearner } from "../shell/store.js";
import { skillPath } from "../shell/routes.js";
import { lang, toggleLang } from "../shell/words.js";
import { LEVELS, OPS, OP_NAME, SIGN, T, diagnose, errorTask, levelOfGrade, make, pick, makeSet, rng, sameAnswer, skillById, skillsFor, startSkill, strategyTask, SLIPS } from "./core.js";
import { CONTENT } from "./content.js";
import { factCounts, factTop, suggest } from "./facts.js";
import { factsView } from "./facts-view.js";
import { DEFAULTS, mountModel } from "./models.js";
import { loadOps, noteAnswer, noteReviewed, opTotals, saveOps } from "./store.js";

const ROOT = "/math/fluency-lab/";
const HERE = `${ROOT}four-operations/`;
const op = OPS.includes(document.body.dataset.op) ? document.body.dataset.op : null;
const app = document.getElementById("app");
const liveRegion = document.getElementById("live");
const profile = activeProfile().active;
let record = loadOps(profile);

const t = (en, es) => (lang() === "es" ? es : en);
const tx = (text) => pick(text, lang());
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const live = (text) => {
  liveRegion.textContent = "";
  setTimeout(() => (liveRegion.textContent = text), 40);
};
const persist = () => {
  if (!saveOps(record, profile)) live(t("This device could not save your work.", "Este dispositivo no pudo guardar tu trabajo."));
};

const params = new URLSearchParams(location.search);
const parseGrade = (raw) => (raw === null || raw === "" ? null : /^k$/i.test(raw) ? 0 : Number(raw));
let grade = parseGrade(params.get("grade"));
if (!(Number.isInteger(grade) && grade >= 0 && grade <= 8)) grade = savedGrade();
if (params.get("lang") === "es" || params.get("lang") === "en") {
  const { setLanguage } = await import("../shell/words.js");
  setLanguage(params.get("lang"), { persist: false });
}
let tab = ["learn", "facts", "practice", "downloads"].includes(params.get("tab")) ? params.get("tab") : "learn";
let skillId = op && skillById(params.get("skill"))?.op === op ? params.get("skill") : null;
if (params.get("skill") && skillId) tab = params.get("tab") || "practice";

const gradeShort = (g) => (g === 0 ? "K" : String(g));
const gradeLong = (g) => (g === 0 ? t("Kindergarten", "Kínder") : t(`Grade ${g}`, `Grado ${g}`));
const currentSkill = () => skillById(skillId) || startSkill(op, grade ?? 3);
const query = (extra = {}) => {
  const q = new URLSearchParams();
  if (grade !== null) q.set("grade", gradeShort(grade).toLowerCase());
  for (const [k, v] of Object.entries(extra)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
};
const syncUrl = () => history.replaceState(null, "", `${location.pathname}${op ? query({ tab, skill: skillId }) : query()}`);

function setGrade(g) {
  grade = g;
  saveGrade(g);
  document.documentElement.dataset.band = g <= 2 ? "k2" : g <= 5 ? "35" : "68";
}

/* ---------- shared chrome ---------- */
function chrome() {
  document.documentElement.lang = lang();
  applyPrefs();
  document.documentElement.dataset.contrast = record.contrast ? "high" : "auto";
  if (grade !== null) document.documentElement.dataset.band = grade <= 2 ? "k2" : grade <= 5 ? "35" : "68";
  document.getElementById("brand-name").textContent = t("Math Fluency Lab", "Laboratorio de Fluidez Matemática");
  document.getElementById("nav").innerHTML = [
    [`${ROOT}today/`, t("Today", "Hoy")],
    [`${ROOT}skills/`, t("Skills", "Destrezas")],
    [`${ROOT}arcade/`, t("Games", "Juegos")],
    [`${ROOT}progress/`, t("My Progress", "Mi progreso")],
    [HERE, t("4 Operations", "4 operaciones")],
  ]
    .map(([href, label]) => `<a class="nav-link" href="${href}" ${href === HERE ? 'aria-current="page"' : ""}>${esc(label)}</a>`)
    .join("");
  document.getElementById("lang-btn").textContent = lang() === "es" ? "English" : "Español";
  document.getElementById("lang-btn").setAttribute("lang", lang() === "es" ? "en" : "es");
  document.getElementById("more-btn").textContent = t("Comfort", "Comodidad");
  document.getElementById("adults-link").textContent = t("For Adults", "Para adultos");
  document.querySelector(".skip-link").textContent = t("Skip to content", "Saltar al contenido");
}

function comfort() {
  const dlg = document.getElementById("more");
  const { ids, active } = activeProfile();
  const p = prefs();
  const toggle = (name, label, on) => `<label class="toggle"><input type="checkbox" data-pref="${name}" ${on ? "checked" : ""}/> <span>${esc(label)}</span></label>`;
  dlg.querySelector("[data-more-body]").innerHTML = `<h2 id="more-title">${esc(t("Comfort", "Comodidad"))}</h2><div class="settings">
    ${toggle("largeText", t("Larger text", "Texto más grande"), p.largeText)}
    ${toggle("readingFont", t("Reading font", "Letra de lectura"), p.readingFont)}
    ${toggle("reduceMotion", t("Reduce motion", "Reducir movimiento"), p.reduceMotion)}
    ${toggle("contrast", t("High contrast", "Alto contraste"), record.contrast)}
    ${"speechSynthesis" in window ? toggle("readAloud", t("Read aloud", "Leer en voz alta"), readAloudOn(grade ?? 3)) : ""}
    <label class="field"><span>${esc(t("Learner on this device", "Estudiante en este dispositivo"))}</span><select data-learner>${PROFILE_NAMES.map((name, id) => `<option value="${id}" ${id === active ? "selected" : ""}>${esc(ids.includes(id) ? name : `${name} (${t("new", "nuevo")})`)}</option>`).join("")}</select></label>
  </div>`;
  dlg.querySelectorAll("[data-pref]").forEach((input) =>
    input.addEventListener("change", () => {
      const name = input.dataset.pref;
      if (name === "contrast") {
        record.contrast = input.checked;
        persist();
        document.documentElement.dataset.contrast = input.checked ? "high" : "auto";
      } else if (name === "readAloud") {
        setReadAloud(input.checked, grade ?? 3);
        render();
      } else setPref(name, input.checked);
    }),
  );
  dlg.querySelector("[data-learner]").addEventListener("change", (e) => {
    if (selectLearner(Number(e.target.value))) location.assign(location.pathname);
  });
  dlg.showModal();
}

function gradePicker() {
  return `<div class="grade-row" role="group" aria-label="${esc(t("Choose your grade", "Elige tu grado"))}">${[0, 1, 2, 3, 4, 5, 6, 7, 8]
    .map((g) => `<button type="button" class="grade-chip" data-grade="${g}" aria-pressed="${g === grade}" aria-label="${esc(gradeLong(g))}">${gradeShort(g)}</button>`)
    .join("")}</div>`;
}
function bindGrades() {
  app.querySelectorAll("[data-grade]").forEach((b) =>
    b.addEventListener("click", () => {
      setGrade(Number(b.dataset.grade));
      skillId = null;
      session = null;
      syncUrl();
      render();
      app.querySelector(`[data-grade="${grade}"]`)?.focus();
      live(gradeLong(grade));
    }),
  );
}

const progressLine = (name) => {
  const totals = opTotals(record, skillsFor(name).map((s) => s.id));
  const size = skillsFor(name).length;
  return totals.tries
    ? t(`${totals.practiced} of ${size} skills practiced · ${totals.right} of ${totals.tries} right on the first try`, `${totals.practiced} de ${size} destrezas practicadas · ${totals.right} de ${totals.tries} correctas al primer intento`)
    : t(`${size} skills ready to practice`, `${size} destrezas listas para practicar`);
};

const factLine = (name) => {
  const counts = factCounts(name, record.facts[name], factTop(name, grade));
  return counts.solid + counts.growing + counts.shaky ? `<p class="op-progress">${esc(t(`${counts.solid} of ${counts.total} basic facts known`, `${counts.solid} de ${counts.total} operaciones básicas dominadas`))}</p>` : "";
};

/* ---------- hub ---------- */
function hub() {
  document.title = `${t("4 Operations", "4 operaciones")} · ${t("Math Fluency Lab", "Laboratorio de Fluidez Matemática")}`;
  app.innerHTML = `
    <section class="ops-hero">
      <p class="eyebrow">${esc(t("Math Fluency Lab", "Laboratorio de Fluidez Matemática"))}</p>
      <h1 tabindex="-1">${esc(t("4 Operations", "4 operaciones"))}</h1>
      <p class="lead">${esc(t("Build accuracy, flexible thinking and comfortable speed. Learn a strategy, practice it, and fix mistakes.", "Gana precisión, pensamiento flexible y una rapidez cómoda. Aprende una estrategia, practícala y corrige errores."))}</p>
      <p class="pick-label">${esc(t("Your grade (you can change it any time)", "Tu grado (puedes cambiarlo cuando quieras)"))}</p>
      ${gradePicker()}
    </section>
    <ul class="op-grid">${OPS.map((name) => {
      const start = grade === null ? null : startSkill(name, grade);
      return `<li class="op-card" data-op="${name}">
        <span class="op-sign" aria-hidden="true">${SIGN[name]}</span>
        <h2>${esc(tx(OP_NAME[name]))}</h2>
        <p>${esc(tx(CONTENT[name].card))}</p>
        <p class="op-progress">${esc(progressLine(name))}</p>
        ${factLine(name)}
        <div class="op-actions">
          <a class="btn btn-primary" href="${HERE}${name}/${query()}">${esc(t("Explore", "Explorar"))}<span class="sr-only"> ${esc(tx(OP_NAME[name]))}</span></a>
          <a class="btn btn-secondary" href="${HERE}${name}/${query({ tab: "facts" })}">${esc(t("Facts", "Operaciones básicas"))}<span class="sr-only"> ${esc(tx(OP_NAME[name]))}</span></a>
          ${start ? `<a class="btn btn-secondary" href="${HERE}${name}/${query({ tab: "practice", skill: start.id })}">${esc(t("Start", "Empezar"))}: ${esc(tx(start.title))}</a>` : ""}
        </div></li>`;
    }).join("")}</ul>
    <details class="panel skill-index"><summary>${esc(t("Find a skill", "Buscar una destreza"))}</summary><div class="skill-cols">${OPS.map(
      (name) => `<div><h3>${esc(tx(OP_NAME[name]))}</h3><ul>${skillsFor(name)
        .map((s) => `<li><a href="${HERE}${name}/${query({ tab: "practice", skill: s.id })}">${esc(tx(s.title))}</a> <span class="tag">${esc(gradeLong(s.grade))}</span></li>`)
        .join("")}</ul></div>`,
    ).join("")}</div></details>
    <p class="more-links">${esc(t("Also in the lab", "También en el laboratorio"))}:
      <a href="${ROOT}skills/">${esc(t("All grade skills", "Todas las destrezas por grado"))}</a> ·
      <a href="${ROOT}manipulatives/">${esc(t("Hands-on Math Models", "Modelos de matemáticas para manipular"))}</a> ·
      <a href="${ROOT}lab.html?view=models">${esc(t("Math tools and models", "Herramientas y modelos"))}</a> ·
      <a href="${ROOT}arcade/">${esc(t("Games", "Juegos"))}</a></p>`;
  bindGrades();
}

/* ---------- operation page ---------- */
function operationPage() {
  document.title = `${tx(OP_NAME[op])} · ${t("4 Operations", "4 operaciones")}`;
  const tabs = [["learn", t("Learn", "Aprender")], ["facts", t("Facts", "Operaciones básicas")], ["practice", t("Practice", "Practicar")], ["downloads", t("Downloads", "Descargas")]];
  app.innerHTML = `
    <p class="crumbs"><a href="${HERE}${query()}">← ${esc(t("4 Operations", "4 operaciones"))}</a></p>
    <header class="op-head" data-op="${op}"><span class="op-sign" aria-hidden="true">${SIGN[op]}</span>
      <div><h1 tabindex="-1">${esc(tx(OP_NAME[op]))}</h1><p>${esc(tx(CONTENT[op].card))}</p><p class="op-progress">${esc(progressLine(op))}</p></div></header>
    <nav class="tabs" aria-label="${esc(t("Sections", "Secciones"))}">${tabs.map(([id, label]) => `<button type="button" data-tab="${id}" aria-current="${id === tab ? "page" : "false"}">${esc(label)}</button>`).join("")}</nav>
    <div id="panel"></div>`;
  app.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => openTab(b.dataset.tab)));
  ({ learn, facts, practice, downloads })[tab](app.querySelector("#panel"));
}
let leaveFacts = null;
function facts(panel) {
  leaveFacts = factsView(panel, { op, grade, record, persist, live, t, lang: lang(), esc, showTime: timed, render });
}
function openTab(next) {
  tab = next;
  syncUrl();
  render();
  app.querySelector(`[data-tab="${tab}"]`)?.focus();
}

/* ---------- learn ---------- */
function learn(panel) {
  const c = CONTENT[op];
  panel.innerHTML = `
    <section class="panel"><h2>${esc(t("The big idea", "La idea principal"))}</h2><p class="big">${esc(tx(c.idea))}</p><p><strong>${esc(t("Remember", "Recuerda"))}:</strong> ${esc(tx(c.key))}</p>
      <div class="actions"><button type="button" class="btn btn-primary" data-skip>${esc(t("Go straight to practice", "Ir directo a practicar"))}</button></div></section>
    <section class="panel"><h2>${esc(t("Try a model", "Prueba un modelo"))}</h2>
      <div class="filters" role="group" aria-label="${esc(t("Choose a model", "Elige un modelo"))}">${c.models.map((m, i) => `<button type="button" class="chip" data-pick="${m}" aria-pressed="${i === 0}">${esc(tx({ tenframe: T("Ten-frames", "Marcos de diez"), takeaway: T("Counters", "Fichas"), blocks: T("Place-value blocks", "Bloques"), numberline: T("Number line", "Recta numérica"), array: T("Array", "Arreglo"), groups: T("Equal groups", "Grupos iguales"), share: T("Sharing", "Repartir") }[m]))}</button>`).join("")}</div>
      <div data-model-host></div>
      <p class="note">${esc(t("More hands-on models", "Más modelos para manipular"))}: ${c.lab.map(([id, name]) => `<a href="${ROOT}manipulatives/?model=${id}">${esc(tx(name))}</a>`).join(" · ")}</p></section>
    <section class="panel"><h2>${esc(t("Strategies with worked examples", "Estrategias con ejemplos resueltos"))}</h2><div class="strategies">${c.strategies
      .map((s, i) => `<article class="strategy"><h3>${esc(tx(s.name))}</h3><p>${esc(tx(s.idea))}</p><p class="problem">${esc(tx(s.problem))}</p><ol data-steps="${i}"></ol><button type="button" class="btn btn-secondary" data-reveal="${i}">${esc(t("Show the first step", "Ver el primer paso"))}</button></article>`)
      .join("")}</div></section>
    <section class="panel"><h2>${esc(t("Think it through", "Piénsalo bien"))}</h2>${c.checks
      .map((q, i) => `<fieldset class="check" data-check="${i}"><legend><span class="tag">${esc({ predict: t("Predict", "Predice"), explain: t("Explain", "Explica"), compare: t("Compare", "Compara") }[q.type])}</span> ${esc(tx(q.q))}</legend>${q.choices.map((choice, j) => `<button type="button" class="choice" data-choice="${j}">${esc(tx(choice))}</button>`).join("")}<p class="verdict" role="status"></p></fieldset>`)
      .join("")}</section>
    <details class="panel mini"><summary>${esc(t("Optional mini-lesson (about 4 short steps)", "Minilección opcional (unos 4 pasos cortos)"))}</summary><div data-mini></div></details>`;
  panel.querySelector("[data-skip]").onclick = () => openTab("practice");
  const host = panel.querySelector("[data-model-host]");
  const show = (m) => mountModel(host, m, DEFAULTS[op][m], lang());
  show(c.models[0]);
  panel.querySelectorAll("[data-pick]").forEach((b) => {
    b.onclick = () => {
      panel.querySelectorAll("[data-pick]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      show(b.dataset.pick);
    };
  });
  panel.querySelectorAll("[data-reveal]").forEach((b) => {
    b.onclick = () => {
      const s = c.strategies[Number(b.dataset.reveal)];
      const list = panel.querySelector(`[data-steps="${b.dataset.reveal}"]`);
      if (list.children.length >= s.steps.length) {
        list.innerHTML = "";
        b.textContent = t("Show the first step", "Ver el primer paso");
        return;
      }
      const step = tx(s.steps[list.children.length]);
      list.insertAdjacentHTML("beforeend", `<li>${esc(step)}</li>`);
      live(step);
      b.textContent = list.children.length >= s.steps.length ? t("Hide the steps", "Ocultar los pasos") : t("Next step", "Siguiente paso");
    };
  });
  panel.querySelectorAll("[data-check]").forEach((set) => {
    const q = c.checks[Number(set.dataset.check)];
    set.querySelectorAll("[data-choice]").forEach((b) => {
      b.onclick = () => {
        const right = Number(b.dataset.choice) === q.answer;
        set.querySelectorAll("[data-choice]").forEach((x) => x.removeAttribute("data-state"));
        b.dataset.state = right ? "right" : "wrong";
        set.querySelector(".verdict").textContent = right ? `✓ ${t("Yes.", "Sí.")} ${tx(q.why)}` : `✗ ${t("Not quite. Picture it with a model, then choose again.", "Todavía no. Imagínalo con un modelo y vuelve a elegir.")}`;
      };
    });
  });
  miniLesson(panel.querySelector("[data-mini]"));
}

// Predict, watch the steps, then try one: built from the learner's own starting skill.
function miniLesson(host) {
  const skill = currentSkill();
  const r = rng(97 + skill.grade + skill.id.length);
  const shown = make(skill, r);
  let yours = make(skill, r);
  while (yours.prompt === shown.prompt) yours = make(skill, r);
  let step = 0;
  const draw = () => {
    const titles = [t("1. Look", "1. Mira"), t("2. Follow the steps", "2. Sigue los pasos"), t("3. See the picture", "3. Mira el dibujo"), t("4. Your turn", "4. Tu turno")];
    host.innerHTML = `<p class="eyebrow">${esc(tx(skill.title))}</p><h3 tabindex="-1">${esc(titles[step])}</h3>
      ${step === 0 ? `<p class="problem">${esc(shown.question)}</p><p>${esc(tx(shown.hint1))} ${esc(t("Say your prediction out loud or write it down.", "Di tu predicción en voz alta o escríbela."))}</p>` : ""}
      ${step === 1 ? `<p class="problem">${esc(shown.question)}</p><ol>${shown.steps.map((s) => `<li>${esc(tx(s))}</li>`).join("")}</ol>` : ""}
      ${step === 2 ? `<div data-picture></div><p>${esc(t("How does the picture match the steps?", "¿Cómo se relaciona el dibujo con los pasos?"))}</p>` : ""}
      ${step === 3 ? `<p class="problem">${esc(yours.question)}</p><form class="answer-row"><label class="sr-only" for="mini-answer">${esc(t("Your answer", "Tu respuesta"))}</label><input id="mini-answer" autocomplete="off" inputmode="text"><button class="btn btn-primary">${esc(t("Check", "Comprobar"))}</button></form><p class="verdict" role="status"></p>` : ""}
      <div class="actions">${step ? `<button type="button" class="btn btn-quiet" data-back>${esc(t("Back", "Atrás"))}</button>` : ""}${step < 3 ? `<button type="button" class="btn btn-secondary" data-next>${esc(t("Next", "Siguiente"))}</button>` : `<button type="button" class="btn btn-primary" data-go>${esc(t("Practice this skill", "Practicar esta destreza"))}</button>`}</div>`;
    if (step === 2) {
      const pic = host.querySelector("[data-picture]");
      if (shown.model) mountModel(pic, shown.model.type, shown.model, lang());
      else pic.innerHTML = `<p class="problem">${esc(shown.prompt)} = ${esc(shown.answer)}</p>`;
    }
    host.querySelector("[data-back]")?.addEventListener("click", () => ((step -= 1), draw(), host.querySelector("h3").focus()));
    host.querySelector("[data-next]")?.addEventListener("click", () => ((step += 1), draw(), host.querySelector("h3").focus()));
    host.querySelector("[data-go]")?.addEventListener("click", () => {
      record.lessons[op] = true;
      persist();
      skillId = skill.id;
      openTab("practice");
    });
    host.querySelector("form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = host.querySelector("input").value;
      host.querySelector(".verdict").textContent = sameAnswer(raw, yours.answer, yours.kind) ? `✓ ${t("Correct.", "Correcto.")} ${tx(yours.steps.at(-1))}` : `✗ ${tx(diagnose(yours, raw).msg)}`;
    });
  };
  draw();
}

/* ---------- practice ---------- */
const MODES = [
  ["guided", T("Guided practice", "Práctica guiada"), T("Models and hints beside each problem. Supports fade as you improve.", "Modelos y pistas en cada problema. Los apoyos disminuyen cuando mejoras."), 8],
  ["independent", T("On my own", "Por mi cuenta"), T("Try first. A hint appears if you need it.", "Intenta primero. Aparece una pista si la necesitas."), 8],
  ["mixed", T("Mixed review", "Repaso mixto"), T("Several skills from your level, shuffled.", "Varias destrezas de tu nivel, mezcladas."), 8],
  ["fluency", T("Fluency round", "Ronda de fluidez"), T("Ten short problems. A timer is optional and only for you.", "Diez problemas cortos. El reloj es opcional y solo para ti."), 10],
  ["mistake", T("Find the mistake", "Encuentra el error"), T("Explain what went wrong, then fix it.", "Explica qué salió mal y corrígelo."), 5],
  ["strategy", T("Which strategies work?", "¿Qué estrategias sirven?"), T("Pick every strategy that works, then solve.", "Elige todas las que sirven y luego resuelve."), 5],
  ["review", T("Review my misses", "Repasar mis errores"), T("Try again the problems you missed.", "Intenta otra vez los problemas que fallaste."), 10],
];
let session = null;
let timed = false;

const newSeed = () => Math.floor(Math.random() * 0xffffffff);
const itemFor = (ref) => ({ ...make(skillById(ref.skillId), rng(ref.seed)), seed: ref.seed });

function draw(skill, used) {
  for (let i = 0; i < 80; i += 1) {
    const s = newSeed();
    const item = { ...make(skill, rng(s)), seed: s };
    if (used.has(item.prompt)) continue;
    if (session?.mode === "mistake" && !errorTask(item, rng(s))) continue;
    if (session?.mode === "strategy" && !strategyTask(item, rng(s))) continue;
    used.add(item.prompt);
    return { skillId: skill.id, seed: s };
  }
  return null;
}

function strategyCapable(skill) {
  return Boolean(strategyTask(make(skill, rng(3)), rng(3)));
}

function startSession(mode) {
  const skill = currentSkill();
  const size = MODES.find((m) => m[0] === mode)[3];
  session = { mode, skillId: skill.id, queue: [], index: 0, right: 0, firstTry: 0, started: Date.now() };
  const used = new Set();
  if (mode === "review") {
    session.queue = record.missed.filter((m) => skillById(m.skillId)?.op === op).slice(0, size).map((m) => ({ ...m }));
  } else {
    const pool = mode === "mixed" ? skillsFor(op).filter((s) => s.level === skill.level) : [mode === "strategy" && !strategyCapable(skill) ? [...skillsFor(op)].reverse().find((s) => s.grade <= skill.grade && strategyCapable(s)) || skillsFor(op).find(strategyCapable) : skill];
    if (mode === "mixed" && pool.length === 1) pool.push(...skillsFor(op).filter((s) => s.grade < skill.grade).slice(-1));
    for (let i = 0; i < size * 3 && session.queue.length < size; i += 1) {
      const ref = draw(pool[i % pool.length], used);
      if (ref) session.queue.push(ref);
    }
  }
  record.modes[mode] = (record.modes[mode] || 0) + 1;
  saveSession();
  render();
  app.querySelector("[data-problem-heading]")?.focus();
}

function saveSession() {
  record.resume = session && session.index < session.queue.length ? { op, mode: session.mode, skillId: session.skillId, queue: session.queue, index: session.index, right: session.right, firstTry: session.firstTry } : null;
  persist();
}

function practice(panel) {
  if (session) return session.index < session.queue.length ? problemScreen(panel) : doneScreen(panel);
  const skill = currentSkill();
  const missed = record.missed.filter((m) => skillById(m.skillId)?.op === op).length;
  const resume = record.resume?.op === op ? record.resume : null;
  panel.innerHTML = `
    <section class="panel"><h2>${esc(t("Choose your grade and skill", "Elige tu grado y destreza"))}</h2>${gradePicker()}
      <label class="field"><span>${esc(t("Skill", "Destreza"))}</span><select data-skill-select>${LEVELS.map(
        (level) => `<optgroup label="${esc(tx(level.name))}">${skillsFor(op).filter((s) => s.level === level.id).map((s) => `<option value="${s.id}" ${s.id === skill.id ? "selected" : ""}>${esc(tx(s.title))} (${esc(gradeLong(s.grade))})</option>`).join("")}</optgroup>`,
      ).join("")}</select></label>
      ${skillStatus(skill)}
      <p class="actions"><button type="button" class="btn btn-quiet btn-sm" data-share>${esc(t("Copy a link to this skill", "Copiar un enlace a esta destreza"))}</button></p></section>
    ${nextStep(skill, missed)}
    ${resume ? `<section class="panel resume"><p>${esc(t(`You have a set in progress: problem ${resume.index + 1} of ${resume.queue.length}.`, `Tienes una serie sin terminar: problema ${resume.index + 1} de ${resume.queue.length}.`))}</p><button type="button" class="btn btn-primary" data-resume>${esc(t("Continue", "Continuar"))}</button></section>` : ""}
    <section aria-labelledby="modes-h"><h2 id="modes-h">${esc(t("Choose how to practice", "Elige cómo practicar"))}</h2><ul class="mode-grid">${MODES.map(([id, name, about]) => {
      const empty = id === "review" && !missed;
      return `<li><button type="button" class="mode-card" data-mode="${id}" ${empty ? "disabled" : ""}><strong>${esc(tx(name))}</strong><span>${esc(empty ? t("Nothing to review yet. Missed problems will wait here.", "Todavía no hay nada que repasar. Aquí esperarán los problemas fallados.") : tx(about))}</span>${id === "review" && missed ? `<span class="tag">${missed}</span>` : ""}</button></li>`;
    }).join("")}</ul>
    <label class="toggle"><input type="checkbox" data-timed ${timed ? "checked" : ""}> <span>${esc(t("Show my time after a fluency round (optional)", "Mostrar mi tiempo al final de la ronda (opcional)"))}</span></label></section>`;
  bindGrades();
  panel.querySelector("[data-share]").onclick = (e) => share(e.target, query({ tab: "practice", skill: skill.id }));
  panel.querySelector("[data-suggest]").onclick = (e) => {
    const { suggest: what } = e.currentTarget.dataset;
    if (what !== "next") return startSession(what);
    skillId = nextSkill(skill.id).id;
    syncUrl();
    render();
    app.querySelector("[data-skill-select]").focus();
  };
  panel.querySelector("[data-skill-select]").onchange = (e) => {
    skillId = e.target.value;
    syncUrl();
    render();
    app.querySelector("[data-skill-select]").focus();
  };
  panel.querySelector("[data-timed]").onchange = (e) => (timed = e.target.checked);
  panel.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => startSession(b.dataset.mode)));
  panel.querySelector("[data-resume]")?.addEventListener("click", () => {
    session = { ...structuredClone(resume), started: null };
    render();
    app.querySelector("[data-problem-heading]")?.focus();
  });
}

const nextSkill = (id) => {
  const list = skillsFor(op);
  return list[list.findIndex((s) => s.id === id) + 1];
};

function nextStep(skill, missed) {
  const r = record.skills[skill.id];
  const what = suggest({ tries: r?.tries, right: r?.right, missed, hasNext: Boolean(nextSkill(skill.id)) });
  const why = {
    review: t("You have a few missed problems waiting. Fixing them is the fastest way to grow.", "Tienes algunos problemas fallados. Corregirlos es la forma más rápida de avanzar."),
    guided: t("Practice with models and hints until it feels steady.", "Practica con modelos y pistas hasta que te sientas seguro."),
    independent: t("You are accurate with help nearby. Try it on your own.", "Aciertas con ayuda cerca. Ahora intenta por tu cuenta."),
    next: t("This skill looks solid. The next one is ready.", "Esta destreza ya está firme. La siguiente está lista."),
    mixed: t("Mix several skills to keep them fresh.", "Mezcla varias destrezas para no olvidarlas."),
  }[what];
  const label = what === "next" ? `${t("Try", "Probar")}: ${tx(nextSkill(skill.id).title)}` : tx(MODES.find((m) => m[0] === what)[1]);
  return `<section class="panel suggest"><h2>${esc(t("A good next step", "Un buen siguiente paso"))}</h2><p>${esc(why)}</p><button type="button" class="btn btn-primary" data-suggest="${what}">${esc(label)}</button></section>`;
}

// A link carries only the grade, skill or sheet, never anything about the learner.
async function share(button, search) {
  const url = `${location.origin}${location.pathname}${search}`;
  try {
    await navigator.clipboard.writeText(url);
    button.textContent = t("Link copied", "Enlace copiado");
    live(button.textContent);
  } catch {
    const field = document.createElement("input");
    field.className = "share-url";
    field.readOnly = true;
    field.value = url;
    field.setAttribute("aria-label", t("Link to copy", "Enlace para copiar"));
    button.replaceWith(field);
    field.focus();
    field.select();
  }
}

function skillStatus(skill) {
  const r = record.skills[skill.id];
  const lab = skill.bank ? skill.bank.split(":") : null;
  const link = lab && getSkill(Number(lab[0]), lab[1]) ? ` · <a href="${skillPath(Number(lab[0]), lab[1], "see")}">${esc(t("See the full lesson in Skills", "Ver la lección completa en Destrezas"))}</a>` : "";
  return `<p class="note">${esc(r ? t(`You have tried ${r.tries} problems here; ${r.right} were right on the first try.`, `Has intentado ${r.tries} problemas aquí; ${r.right} salieron bien al primer intento.`) : t("Not practiced yet.", "Todavía no la has practicado."))}${link}</p>`;
}

const inputHelp = (kind) => (kind === "remainder" ? t("Write it like 7 R 2", "Escríbelo como 7 R 2") : kind === "fraction" ? t("Write a fraction like 3/4", "Escribe una fracción como 3/4") : "");

function recordTry(item, skill, correct, helped, raw) {
  noteAnswer(record, skill.id, { correct, helped, itemSeed: item.seed });
  if (session.mode === "review" && correct) noteReviewed(record, skill.id, item.seed);
  persist();
  if (!skill.bank) return;
  const [g, id] = skill.bank.split(":");
  const bank = getSkill(Number(g), id);
  if (bank) recordPractice({ ...bank, grade: Number(g) }, { question: item.question, answers: [item.answer], kind: item.kind, hint: item.hint2.en, explanation: item.steps.at(-1).en }, { correct, independent: !helped, firstTry: true, raw, level: 1 });
}

function problemScreen(panel) {
  const mode = session.mode;
  const item = itemFor(session.queue[session.index]);
  const skill = skillById(item.skillId);
  const state = { tries: 0, helped: false, recorded: false, done: false, hints: 0 };
  const faded = session.firstTry >= 3;
  const supports = mode === "guided";
  const total = session.queue.length;
  panel.innerHTML = `<section class="panel problem-panel">
    <div class="set-head"><p class="eyebrow">${esc(tx(MODES.find((m) => m[0] === mode)[1]))} · ${esc(tx(skill.title))}</p><button type="button" class="btn btn-quiet btn-sm" data-leave>${esc(t("Stop for now", "Parar por ahora"))}</button></div>
    <progress max="${total}" value="${session.index}" aria-label="${esc(t("Problems finished", "Problemas terminados"))}"></progress>
    <h2 tabindex="-1" data-problem-heading>${esc(t(`Problem ${session.index + 1} of ${total}`, `Problema ${session.index + 1} de ${total}`))}</h2>
    <div data-pre></div>
    <p class="problem" data-question>${esc(item.question)}</p>
    ${readAloudOn(grade ?? skill.grade) ? listenButton(esc(t("Listen", "Escuchar"))) : ""}
    <form class="answer-row" novalidate><label for="answer">${esc(t("Your answer", "Tu respuesta"))}</label><input id="answer" autocomplete="off" inputmode="${item.kind === "number" && !item.answer.includes("-") && skill.grade < 6 ? "decimal" : "text"}" aria-describedby="answer-help"><button class="btn btn-primary" data-check>${esc(t("Check", "Comprobar"))}</button></form>
    <p id="answer-help" class="note">${esc(inputHelp(item.kind))}</p>
    <div class="feedback" role="status" aria-live="polite"></div>
    <div class="actions help-row">
      <button type="button" class="btn btn-secondary" data-hint ${supports ? "" : "hidden"}>${esc(t("Hint", "Pista"))}</button>
      <button type="button" class="btn btn-quiet" data-example ${supports ? "" : "hidden"}>${esc(t("Show a worked example", "Ver un ejemplo resuelto"))}</button>
      <button type="button" class="btn btn-quiet" data-model-toggle ${supports && item.model && faded ? "" : "hidden"}>${esc(t("Show the model", "Ver el modelo"))}</button>
      <button type="button" class="btn btn-primary" data-advance hidden>${esc(session.index + 1 < total ? t("Next problem", "Siguiente problema") : t("Finish", "Terminar"))}</button>
    </div>
    <div data-help></div>
    <div data-model-host></div>
    ${supports && faded ? `<p class="note">${esc(t("You are doing well, so the model is tucked away. Open it if you want it.", "Vas muy bien, así que el modelo está guardado. Ábrelo si lo quieres."))}</p>` : ""}
  </section>`;
  const $ = (s) => panel.querySelector(s);
  const input = $("#answer");
  const feedback = $(".feedback");
  const say = (kind, html) => (feedback.innerHTML = `<div class="msg ${kind}">${html}</div>`);
  const showModel = () => {
    if (!item.model) return;
    mountModel($("[data-model-host]"), item.model.type, item.model, lang());
    $("[data-model-toggle]").hidden = true;
  };
  if (supports && !faded) showModel();
  bindListen(panel, () => item.question, lang);

  // A worked example uses different numbers, so the learner's own answer is still theirs to find.
  const showExample = () => {
    state.helped = true;
    let s = item.seed;
    let ex;
    do ex = make(skill, rng((s += 7919))); while (ex.prompt === item.prompt || ex.answer === item.answer);
    $("[data-help]").innerHTML = `<div class="example"><h3>${esc(t("Worked example", "Ejemplo resuelto"))}: ${esc(ex.question)}</h3><ol>${ex.steps.map((step) => `<li>${esc(tx(step))}</li>`).join("")}</ol></div>`;
  };
  const hint = () => {
    state.helped = true;
    state.hints += 1;
    const lines = [item.hint1, item.hint2].slice(0, state.hints);
    $("[data-help]").innerHTML = `<div class="hint"><strong>${esc(t("Hint", "Pista"))}</strong>${lines.map((l) => `<p>${esc(tx(l))}</p>`).join("")}</div>`;
    if (state.hints >= 2) $("[data-hint]").hidden = true;
  };
  $("[data-hint]").onclick = hint;
  $("[data-example]").onclick = showExample;
  $("[data-model-toggle]").onclick = () => ((state.helped = true), showModel());
  $("[data-leave]").onclick = () => {
    saveSession();
    session = null;
    render();
    app.querySelector("h1")?.focus();
  };
  const finish = () => {
    state.done = true;
    input.readOnly = true;
    $("[data-check]").hidden = true;
    for (const s of ["[data-hint]", "[data-example]"]) $(s).hidden = true;
    $("[data-advance]").hidden = false;
    $("[data-advance]").focus();
  };
  $("[data-advance]").onclick = () => {
    session.index += 1;
    saveSession();
    render();
    (app.querySelector("[data-problem-heading]") || app.querySelector("[data-done-heading]"))?.focus();
  };

  $("form").onsubmit = (e) => {
    e.preventDefault();
    if (state.done) return;
    const raw = input.value.trim();
    if (!raw) return say("retry", esc(t("Type your answer first.", "Primero escribe tu respuesta.")));
    const correct = sameAnswer(raw, item.answer, item.kind);
    const result = diagnose(item, raw);
    const unreadable = !correct && !result.code && /^(Type|Write)/.test(result.msg.en);
    if (unreadable) return say("retry", esc(tx(result.msg)));
    state.tries += 1;
    if (!state.recorded) {
      state.recorded = true;
      recordTry(item, skill, correct, state.helped || mode === "mistake" || mode === "strategy", raw);
      if (correct) session.right += 1;
      if (correct && !state.helped) session.firstTry += 1;
      else session.firstTry = 0;
    }
    if (correct) {
      say("right", `<strong>✓ ${esc(t("Correct!", "¡Correcto!"))}</strong><p>${esc(t("Why it works", "Por qué funciona"))}: ${esc(tx(item.steps.at(-1)))}</p><details><summary>${esc(t("See all the steps", "Ver todos los pasos"))}</summary><ol>${item.steps.map((s) => `<li>${esc(tx(s))}</li>`).join("")}</ol></details>`);
      return finish();
    }
    if (state.tries === 1) {
      say("retry", `<strong>✗ ${esc(t("Not yet. Try again.", "Todavía no. Inténtalo otra vez."))}</strong><p>${esc(tx(result.msg))}</p>`);
      $("[data-hint]").hidden = state.hints >= 2;
      input.select();
      return;
    }
    say("retry", `<strong>✗ ${esc(t("Let’s study this one together.", "Vamos a estudiarlo juntos."))}</strong><p>${esc(tx(result.msg))}</p><ol>${item.steps.map((s) => `<li>${esc(tx(s))}</li>`).join("")}</ol><p>${esc(t("Now try a new one of the same kind.", "Ahora intenta uno nuevo del mismo tipo."))}</p>`);
    const extra = session.queue.length < 16 ? draw(skill, new Set(session.queue.map((q) => itemFor(q).prompt))) : null;
    if (extra) session.queue.splice(session.index + 1, 0, extra);
    finish();
    if (extra) $("[data-advance]").textContent = t("Try a new one like this", "Probar uno parecido");
  };

  if (mode === "mistake") mistakeStep($, item, say);
  else if (mode === "strategy") strategyStep($, item);
  else input.focus({ preventScroll: true });
}

// Find the mistake: name the slip first, then give the right answer.
function mistakeStep($, item, say) {
  const task = errorTask(item, rng(item.seed));
  const form = $("form");
  if (!task) return;
  $("[data-question]").textContent = `${item.prompt} = ${task.wrong}`;
  $("[data-pre]").innerHTML = `<fieldset class="check"><legend>${esc(t("A student wrote this answer. It is not correct. What most likely happened?", "Un estudiante escribió esta respuesta. No es correcta. ¿Qué es lo más probable que pasó?"))}</legend>${task.choices.map((code) => `<button type="button" class="choice" data-code="${code}">${esc(tx(SLIPS[code].name))}</button>`).join("")}<p class="verdict" role="status"></p></fieldset>`;
  form.hidden = true;
  $("[data-pre]").querySelectorAll("[data-code]").forEach((b) => {
    b.onclick = () => {
      const right = b.dataset.code === task.code;
      b.dataset.state = right ? "right" : "wrong";
      $("[data-pre] .verdict").textContent = right ? `✓ ${tx(SLIPS[task.code].msg)} ${t("Now write the correct answer.", "Ahora escribe la respuesta correcta.")}` : `✗ ${t("Work the problem yourself, compare, and choose again.", "Resuelve el problema, compara y vuelve a elegir.")}`;
      if (right) {
        form.hidden = false;
        $("#answer").focus();
      }
    };
  });
}

// Multiple strategies: more than one works; the learner must select all of them.
function strategyStep($, item) {
  const list = strategyTask(item, rng(item.seed));
  const form = $("form");
  if (!list) return;
  $("[data-pre]").innerHTML = `<fieldset class="check"><legend>${esc(t("Before you solve: choose every strategy that would give the right answer.", "Antes de resolver: elige todas las estrategias que darían la respuesta correcta."))}</legend>${list.map((s, i) => `<label class="choice"><input type="checkbox" value="${i}"> <span>${esc(tx(s.name))}<br><code>${esc(s.expr)}</code></span></label>`).join("")}<button type="button" class="btn btn-secondary" data-strategies>${esc(t("Check my choices", "Comprobar mi elección"))}</button><p class="verdict" role="status"></p></fieldset>`;
  form.hidden = true;
  $("[data-strategies]").onclick = () => {
    const picked = [...$("[data-pre]").querySelectorAll("input:checked")].map((x) => Number(x.value));
    const right = list.every((s, i) => s.works === picked.includes(i));
    $("[data-pre] .verdict").textContent = right ? `✓ ${t("Those work. The other one changes the value. Now solve with the one you like.", "Esas sirven. La otra cambia el valor. Ahora resuelve con la que prefieras.")}` : `✗ ${t("Test each one: does it have the same value as the problem? Try again.", "Prueba cada una: ¿vale lo mismo que el problema? Inténtalo otra vez.")}`;
    if (right) {
      form.hidden = false;
      $("#answer").focus();
    }
  };
}

function doneScreen(panel) {
  const total = session.queue.length;
  const seconds = session.started ? Math.round((Date.now() - session.started) / 1000) : null;
  const strong = session.right >= total * 0.8;
  const mode = session.mode;
  const list = skillsFor(op);
  const next = list[list.findIndex((s) => s.id === session.skillId) + 1];
  record.resume = null;
  persist();
  panel.innerHTML = `<section class="panel done"><h2 tabindex="-1" data-done-heading>${esc(t("Set complete", "Serie terminada"))}</h2>
    <p class="big">${esc(t(`${session.right} of ${total} right on the first try.`, `${session.right} de ${total} correctas al primer intento.`))}</p>
    <p>${esc(strong ? t("Your answers are accurate. A new strategy or the next skill is a good step.", "Tus respuestas son precisas. Una estrategia nueva o la siguiente destreza es un buen paso.") : t("Every miss shows what to work on next. Guided practice and review will help.", "Cada error muestra qué practicar. La práctica guiada y el repaso te ayudarán."))}</p>
    ${mode === "fluency" && timed && seconds !== null ? `<p class="note">${esc(t(`Your time: ${seconds} seconds. It is only for you; it is not saved or ranked.`, `Tu tiempo: ${seconds} segundos. Es solo para ti; no se guarda ni se clasifica.`))}</p>` : ""}
    <div class="actions"><button type="button" class="btn btn-primary" data-again>${esc(t("Choose what’s next", "Elegir lo siguiente"))}</button>
    ${next && strong ? `<button type="button" class="btn btn-secondary" data-next-skill>${esc(t("Try", "Probar"))}: ${esc(tx(next.title))}</button>` : ""}
    <a class="btn btn-quiet" href="${ROOT}progress/${query()}">${esc(t("My Progress", "Mi progreso"))}</a></div></section>`;
  panel.querySelector("[data-again]").onclick = () => {
    session = null;
    render();
    app.querySelector("h1")?.focus();
  };
  panel.querySelector("[data-next-skill]")?.addEventListener("click", () => {
    skillId = next.id;
    session = null;
    syncUrl();
    render();
    app.querySelector("h1")?.focus();
  });
}

/* ---------- downloads ---------- */
function downloads(panel) {
  const own = levelOfGrade(grade ?? 3);
  const files = (level, code) => [["docx", "DOCX", t("edit and print", "editar e imprimir")], ["pdf", "PDF", t("print", "imprimir")], ["html", "HTML", t("practice with answer checking", "practicar con comprobación")]]
    .map(([ext, label, use]) => `<a class="btn btn-secondary" download href="${HERE}downloads/${op}/${op}-${level.slug}-${code}.${ext}">${label}<span class="use">${esc(use)}</span><span class="sr-only"> · ${esc(tx(OP_NAME[op]))}, ${esc(tx(level.name))}, ${code === "es" ? "Español" : "English"}</span></a>`)
    .join("");
  const other = lang() === "es" ? ["en", "English"] : ["es", "Español"];
  panel.innerHTML = `<section class="panel"><h2>${esc(t("Practice and review packets", "Cuadernos de práctica y repaso"))}</h2>
    <p>${esc(t("Each packet has directions, a strategy to review, problems that get harder step by step, and room to show your work.", "Cada cuaderno tiene instrucciones, una estrategia para repasar, problemas que avanzan paso a paso y espacio para mostrar tu trabajo."))}</p>
    ${LEVELS.map((level) => `<article class="packet${level.id === own ? " is-mine" : ""}"><h3>${esc(tx(level.name))}${level.id === own ? ` <span class="tag">${esc(t("your grade", "tu grado"))}</span>` : ""}</h3><p class="note">${esc(skillsFor(op).filter((s) => s.level === level.id).map((s) => tx(s.title)).join(" · "))}</p><div class="actions">${files(level, lang())}</div><details><summary>${esc(other[1])}</summary><div class="actions" lang="${other[0]}">${files(level, other[0])}</div></details></article>`).join("")}
    <p class="note">${esc(t("Teachers: answer keys are on the For Adults page.", "Docentes: las respuestas están en la página Para adultos."))} <a href="${ROOT}adults.html#keys">${esc(t("For Adults", "Para adultos"))}</a></p></section>
    <section class="panel sheet-panel" data-sheet-maker></section>`;
  sheetMaker(panel.querySelector("[data-sheet-maker]"));
}

/* ---------- make your own sheet ---------- */
const SHEET_SIZES = [8, 12, 16, 20];
// "skill.count.seed": the same link always prints the same problems.
function readSheet(raw) {
  const [id, size, seed] = String(raw || "").split(".");
  if (skillById(id)?.op !== op || !SHEET_SIZES.includes(Number(size)) || !/^\d{1,9}$/.test(seed)) return null;
  return { id, size: Number(size), seed: Number(seed) };
}
let sheet = op ? readSheet(params.get("sheet")) : null;

function sheetMaker(host) {
  const picked = sheet?.id || currentSkill().id;
  host.innerHTML = `<h2 class="no-print">${esc(t("Make your own sheet", "Crea tu propia hoja"))}</h2>
    <p class="no-print">${esc(t("Fresh problems for any skill. Print it, or copy a link that prints the same sheet.", "Problemas nuevos para cualquier destreza. Imprímela o copia un enlace que imprime la misma hoja."))}</p>
    <div class="sheet-setup no-print"><label class="field"><span>${esc(t("Skill", "Destreza"))}</span><select data-sheet-skill>${skillsFor(op).map((s) => `<option value="${s.id}" ${s.id === picked ? "selected" : ""}>${esc(tx(s.title))} (${esc(gradeLong(s.grade))})</option>`).join("")}</select></label>
    <label class="field"><span>${esc(t("Problems", "Problemas"))}</span><select data-sheet-size>${SHEET_SIZES.map((n) => `<option ${n === (sheet?.size || 12) ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
    <div class="actions no-print"><button type="button" class="btn btn-primary" data-make>${esc(sheet ? t("New numbers", "Números nuevos") : t("Make the sheet", "Crear la hoja"))}</button>${sheet ? `<button type="button" class="btn btn-secondary" data-print>${esc(t("Print", "Imprimir"))}</button><button type="button" class="btn btn-quiet" data-share>${esc(t("Copy a link to this sheet", "Copiar un enlace a esta hoja"))}</button>` : ""}</div>
    <div data-sheet></div>`;
  const make = () => {
    sheet = { id: host.querySelector("[data-sheet-skill]").value, size: Number(host.querySelector("[data-sheet-size]").value), seed: newSeed() % 1e9 };
    sheetMaker(host);
    host.querySelector("[data-make]").focus();
    live(t("Sheet ready.", "Hoja lista."));
  };
  host.querySelector("[data-make]").onclick = make;
  if (!sheet) return;
  const skill = skillById(sheet.id);
  const items = makeSet([skill], sheet.size, sheet.seed);
  host.querySelector("[data-sheet]").innerHTML = `<div class="sheet"><p class="sheet-name">${esc(t("Name", "Nombre"))}: ________________ &nbsp; ${esc(t("Date", "Fecha"))}: __________</p>
    <h3>${esc(tx(OP_NAME[op]))}: ${esc(tx(skill.title))}</h3><p>${esc(t("Solve each problem. Show how you know.", "Resuelve cada problema. Muestra cómo lo sabes."))}</p>
    <ol>${items.map((item) => `<li><span>${esc(item.question)}</span></li>`).join("")}</ol>
    <p class="sheet-reflect">${esc(t("One strategy I used was ____ because ____.", "Una estrategia que usé fue ____ porque ____."))}</p></div>`;
  host.querySelector("[data-print]").onclick = () => window.print();
  host.querySelector("[data-share]").onclick = (e) => share(e.target, query({ tab: "downloads", sheet: `${sheet.id}.${sheet.size}.${sheet.seed}` }));
}

/* ---------- start ---------- */
function render() {
  leaveFacts?.();
  leaveFacts = null;
  chrome();
  if (op) operationPage();
  else hub();
}
document.querySelector(".skip-link").addEventListener("click", (e) => {
  e.preventDefault();
  app.focus();
});
document.getElementById("lang-btn").addEventListener("click", () => {
  toggleLang();
  const url = new URL(location.href);
  url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  if (session) saveSession();
  render();
});
document.getElementById("more-btn").addEventListener("click", comfort);
render();
