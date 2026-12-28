import { PROJECTS, UNIT_NAMES, getProject, studioURL } from "./projects.mjs";
import { askEs, evidenceEs, unitEs } from "./mission-es.mjs";
import { MISSION_BRIEFS } from "./mission-briefs.mjs";
import { applyChange, MISSION_SETTINGS } from "./settings.mjs";
import { WRITING_SUPPORT } from "./writing-support.mjs";
import { FAMILY, fieldsFor, model, matches, number, format, workedExampleFor } from "./math.mjs";
import { fresh, clean, keyFor, progress } from "./state.mjs";
import { visualMarkup } from "./visuals.mjs";
import { STUDIO_RUBRIC } from "./rubric.mjs";
import { diagnose, feedbackText, hasV2 } from "./feedback.mjs";
import { attachExtras, checkpointReport, createWorkbench } from "./workbench.js";
import { mountCompletion } from "./completion-ui.mjs";
import { mountMoments } from "./mission-moments.mjs";
import { OPEN_CHOICE_PROJECTS, SPARKS, simplifyBrief, appOf, brainstormHTML } from "./brainstorm.mjs";
import { carryChecks, forgetChecks, isEased, outOfDate, remainingTasks, taskTotal, withUnit } from "./easy-finish.mjs";
import { resultName } from "./mission-voice.mjs";
import { INGREDIENTS } from "./ratio-lab.mjs";
import { readCompletion } from "./completion.mjs";
import { bindSentenceTools, refreshEase, sentenceTools } from "./ease-view.mjs";
import {
  decideInstruction,
  readInstructionalEvidence,
  recordInstructionalEvidence,
} from "../../../engine/core/instructional-intelligence.js";
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const main = $("#main");
const id = new URL(location.href).searchParams.get("project");
const project = simplifyBrief(getProject(id));
const brief = project && MISSION_BRIEFS[project.id];
const trialField = brief && fieldsFor(project).find((field) => field.key === brief[3]);
// The identity layer (shared/projects/identity) themes the whole page from this attribute.
if (project) document.documentElement.dataset.project = project.id;
// Students on the open-idea mission stay on this page: the header keeps the name but loses every link.
if (project && OPEN_CHOICE_PROJECTS.has(project.id)) {
  const header = document.querySelector(".site-header");
  const brand = header?.querySelector(".brand");
  if (brand) {
    const plain = document.createElement("span");
    plain.className = brand.className;
    plain.innerHTML = brand.innerHTML;
    brand.replaceWith(plain);
  }
  header?.querySelector("nav")?.remove();
}
const stages = ["Plan", "Build", "Test", "Revise", "Explain"];
let toolsOpen = false;
let state,
  workbench,
  storageOK = true,
  restoreMessage = "";
const action = (name, label, secondary = true) =>
  `<button type="button" data-action="${name}" class="${secondary ? "secondary" : ""}">${label}</button>`;
const frame = (s) =>
  `<details class="support" ${state?.supports ? "open" : ""}><summary>Need a starting point?</summary><p>${esc(s)}</p></details>`;
function writingSupport(task) {
  const support = WRITING_SUPPORT[task];
  const languages = state.lang === "es" ? ["es", "en"] : ["en", "es"];
  const labels = {
    en: ["English", "Say it first", "Start with a sentence", "Add your reasoning"],
    es: ["Español", "Dilo primero", "Empieza con una oración", "Añade tu razonamiento"],
  };
  const words = FAMILY[project.family].vocab
    .map(([en, es]) => `${esc(en)} · <span lang="es">${esc(es)}</span>`)
    .join(" / ");
  return `<details class="support writing-support" ${state.supports ? "open" : ""}><summary>Writing help · <span lang="es">Ayuda para escribir</span></summary><div class="writing-languages">${languages.map((lang) => {
    const [language, ...steps] = labels[lang];
    return `<section lang="${lang}" aria-label="${language}"><h4>${language}</h4><dl>${support[lang].map((line, i) => `<dt>${steps[i]}</dt><dd>${esc(line)}</dd>`).join("")}</dl></section>`;
  }).join("")}</div><p><strong>Word bank · <span lang="es">Banco de palabras</span></strong><br>${words}</p></details>`;
}
function textField(key, label, value, help = "", labelEs = "") {
  return `<div class="evidence-field"><label for="${key}">${twoLang(labelEs, label)}</label>${help ? `<p class="hint" id="${key}-help">${esc(help)}</p>` : ""}<textarea id="${key}" name="${key}" data-text="${key}" maxlength="6000" ${help ? `aria-describedby="${key}-help"` : ""}>${esc(value)}</textarea>${sentenceTools(project, state, key)}</div>`;
}
const evidenceStore = {
  get: () => state,
  set: (patch) => {
    state = { ...state, ...patch };
  },
};
function checkActivity(checkId) {
  return `project-studio:${project.id}:${checkId}`;
}
function recordCheck(checkId, correct, signal = null) {
  recordInstructionalEvidence(evidenceStore, {
    activity: checkActivity(checkId),
    itemId: checkId,
    correct,
    independent: signal === null,
    learnerSignal: signal,
    languageAccess: signal === "language-access" ? "learner-requested" : "none",
  });
}
function diagnostic(checkId) {
  const events = readInstructionalEvidence(evidenceStore);
  const evidence = [...events].reverse().find((event) => event.activity === checkActivity(checkId));
  if (!evidence || evidence.kind !== "unclear") return "";
  const decision = decideInstruction(evidence, { hasAuthoredTranslation: true });
  const chosenSignal = state.supportSignals[checkId];
  if (chosenSignal) return `<p class="notice">${esc(supportText(checkId, chosenSignal))}</p>`;
  const options = [
    ["calculation-check", "Help me check the calculation"],
    ["strategy-clarification", "Help me think about a strategy"],
    ["language-access", "Help me understand the question"],
  ];
  const prompt = decision.move === "ask-learner-what-would-help"
    ? "An answer alone does not show what was difficult. What kind of help would you like?"
    : "Choose a kind of help. Your answer does not tell us why it was difficult.";
  return `<div class="notice diagnostic" role="group" aria-label="Choose a kind of math support"><p>${esc(prompt)}</p>${options.map(([signal, label]) => `<button type="button" class="secondary small" data-diagnostic="${checkId}" data-signal="${signal}">${label}</button>`).join(" ")}</div>`;
}
function supportText(checkId, signal) {
  const check = model(project, state.design).checks.find((item) => item.id === checkId);
  if (signal === "calculation-check")
    return `You asked to check the calculation. Check the units and estimate first. ${check?.hint || "Does your result fit the quantities in the model?"}`;
  if (signal === "strategy-clarification")
    return `You asked for help with a strategy. What relationship connects the known quantities to the quantity asked for? ${check?.hint || "Try a drawing, table, or equation to show that relationship."}`;
  return "You asked for language access. You can use Read question aloud, the vocabulary and bilingual frames, or rehearse the question in your strongest language. This request is not evidence that your math understanding is weak.";
}
function catalog() {
  document.title = "Choose your mission — Project Studio";
  main.innerHTML = `<section class="hero"><div><p class="eyebrow">Grade 6 · Project Studio</p><h1>Make something.<br>Make the math matter.</h1><p class="lede">Choose a mission. Build a model, test your thinking and improve your design. Finish with something you can explain, share or print.</p><div class="meta"><span class="chip">${PROJECTS.length} missions</span><span class="chip">All 10 course units + Pre-Unit</span><span class="chip">2–3 class periods</span></div><p class="studio-links"><a href="/math/projects/">Browse the projects gallery</a> · <a href="/math/projects/portfolio/">My project portfolio</a></p></div><aside class="hero-stamp"><strong>Your ideas. Your evidence.</strong><p>Every mission makes room for a different design. The math helps you defend yours.</p></aside></section><div class="catalog-controls"><label for="search">Find a mission<input id="search" type="search" placeholder="Try robots, data, design…"></label><label for="unit-filter">Course unit<select id="unit-filter"><option value="">All units</option>${UNIT_NAMES.map((n, i) => `<option value="${i}">${i ? `Unit ${i} · ` : ""}${esc(n)}</option>`).join("")}</select></label></div><p id="results" role="status"></p><div class="catalog-grid" id="cards"></div>`;
  const requested = new URL(location.href).searchParams.get("unit");
  if (requested !== null && /^\d+$/.test(requested) && Number(requested) <= 10)
    $("#unit-filter").value = requested;
  const show = () => {
    const search = $("#search").value.toLowerCase(),
      unit = $("#unit-filter").value;
    const list = PROJECTS.filter(
      (p) =>
        (unit === "" || String(p.unit) === unit) &&
        [p.title, p.role, p.question, p.family].join(" ").toLowerCase().includes(search),
    );
    $("#results").textContent = `${list.length} mission${list.length === 1 ? "" : "s"} to explore`;
    $("#cards").innerHTML =
      list
        .map(
          (p) => {
            const status = missionStatus(p);
            return `<article class="mission-card"><div class="number">${p.unit ? `Unit ${p.unit} · ` : ""}${esc(UNIT_NAMES[p.unit])}</div><div class="inside"><h2>${esc(p.title)}</h2><p>${esc(p.question)}</p><p><strong>You’ll make:</strong> ${esc(p.product)}</p>${status?.html || ""}<a class="button" href="${studioURL(p.id)}">${status?.verb || "Open"} ${esc(p.title)}</a>${p.classic ? `<details><summary>Earlier work and companion tools</summary><a href="${p.classic}">Continue earlier saved work</a></details>` : ""}</div></article>`;
          },
        )
        .join("") || "<p>No matches. Try another topic or choose All units.</p>";
  };
  $("#search").addEventListener("input", show);
  $("#unit-filter").addEventListener("change", show);
  show();
}
/** Progress on one mission saved on this device, for its card. Empty when it has not been started. */
function missionStatus(p) {
  if (!isEased(p)) return null;
  const complete = readCompletion(p.id);
  let work = null;
  try {
    const raw = localStorage.getItem(keyFor(p.id));
    if (raw) work = clean(p, JSON.parse(raw));
  } catch {
    work = null;
  }
  if (complete) return { verb: "Open", html: '<p class="mission-status">✓ Mission complete</p>' };
  if (!work) return null;
  const total = taskTotal(p), done = total - remainingTasks(p, work, progress(p, work)).length;
  return done > 0
    ? { verb: "Continue", html: `<p class="mission-status"><progress value="${done}" max="${total}" aria-label="Parts finished"></progress>${done} of ${total} done</p>` }
    : null;
}
/** The smoothie mission speaks in the two ingredients the student picked at the mixing station. */
function syncNames() {
  if (project.id !== "unit-3-a") return;
  const lab = state.workbench?.ratiolab;
  const word = (key, usual) => (INGREDIENTS[key]?.en || usual).toLowerCase();
  const a = word(lab?.ia, "mango"), b = word(lab?.ib, "yogurt");
  if (project.names?.a === a && project.names?.b === b) return;
  project.names = { a, b };
  // Stories are written with the usual pair; the Spanish ones say "first" and "second ingredient".
  const swap = { mango: a, yogurt: b };
  project.contextDetails = MISSION_SETTINGS[project.id].settings.map(([, story, goal], i) =>
    [project.choices[i], story[0].replace(/mango|yogurt/g, (usualWord) => swap[usualWord]), goal[0]]);
  // The mixing station is on the Build step: relabel its inputs and picture without redrawing the page.
  for (const field of fieldsFor(project)) {
    const text = $(`label[for="design-${field.key}"]`)?.firstChild;
    if (text?.nodeType === 3) text.nodeValue = field.label;
  }
  const canvas = $("[data-model-canvas]");
  if (canvas) canvas.innerHTML = modelView(model(project, state.design));
}
/** The "Do this next" bar, step checkmarks and footer line, redrawn after every change. */
function drawEase() {
  refreshEase({ project, state, p: progress(project, state), stages });
}
function save() {
  syncNames();
  try {
    localStorage.setItem(keyFor(project.id), JSON.stringify(state));
    storageOK = true;
  } catch {
    storageOK = false;
  }
  drawEase();
  const el = $("#save-status");
  if (el) {
    el.classList.toggle("error", !storageOK);
    const message = storageOK
      ? "Saved on this device · Download a backup before switching devices."
      : "Device saving is unavailable. Keep this tab open and download a backup to keep your work.";
    if (el.textContent !== message) el.textContent = message;
  }
}
function load() {
  state = fresh(project);
  try {
    const raw = localStorage.getItem(keyFor(project.id));
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        state = attachExtras(project, clean(project, parsed), parsed);
        restoreMessage = "Your saved project is ready to continue.";
      } catch {
        restoreMessage =
          "The saved record could not be read. A fresh workspace is open; your previous record has not been deleted.";
      }
    }
  } catch {
    storageOK = false;
    restoreMessage = "Device saving is unavailable. You can still work and download a backup.";
  }
}
function sidebar() {
  const m = model(project, state.design);
  if (brief && !OPEN_CHOICE_PROJECTS.has(project.id)) {
    return `<aside class="sidebar"><section class="card model-canvas" aria-label="Live mathematical representation"><h2>Live model</h2><div data-model-canvas>${modelView(m)}</div></section><details class="card mission-support" ${state.supports ? "open" : ""}><summary>Math and language help</summary><p><strong>Worked example</strong><br>${esc(workedExampleFor(project))}</p>${FAMILY[project.family].vocab.map(([en, es, definition]) => `<p><strong>${esc(en)}</strong> · <span lang="es">${esc(es)}</span><br>${esc(definition)}</p>`).join("")}${state.lang === "es" ? '<p lang="es">Elegí ___ porque ___. Mi evidencia es ___. Cambié ___, así que ___.</p>' : '<p>I chose ___ because ___. My evidence is ___. I changed ___, so ___.</p>'}<p ${state.lang === "es" ? 'lang="es"' : ""}>${esc(project.discourse[state.lang === "es" ? 1 : 0])}</p></details></aside>`;
  }
  if (OPEN_CHOICE_PROJECTS.has(project.id))
    return `<aside class="sidebar"><section class="card soft"><h2 style="font-size:1.15rem">Your 30-minute plan</h2><ol><li>Dream it up: 3 min</li><li>Build it: 15 min</li><li>Test the math: 7 min</li><li>Show it off: 5 min</li></ol><p>Work solo or with a partner. Have fun!</p></section></aside>`;
  return `<aside class="sidebar"><section class="card model-canvas" aria-label="Live mathematical representation"><h2>Live model · ${stages[state.stage]}</h2><div data-model-canvas>${modelView(m)}</div><p class="muted">Updates from your design inputs. Diagram labels and checks use the same values.</p></section><section class="card soft"><h2 style="font-size:1.15rem">Make it yours</h2><p>${esc(project.product)}</p><p><strong>Time plan</strong><br>Day 1: choose, build, test.<br>Day 2: revise, explain, share.</p><p>Work solo or with a partner. Each person explains the math.</p></section><section class="card"><h2 style="font-size:1.15rem">Words that help</h2><details ${state.supports ? "open" : ""}><summary>See a worked example</summary><p>${esc(workedExampleFor(project))}</p><p>Use this strategy with your own numbers. All six math checks still belong to your project.</p></details>${FAMILY[project.family].vocab.map(([en, es, definition]) => `<p><strong>${esc(en)}</strong> · <span lang="es">${esc(es)}</span><br>${esc(definition)}</p>`).join("")}<details ${state.supports ? "open" : ""}><summary>Language supports · Tier 1 and Tier 2/3</summary>${state.lang === "es" ? `<p lang="es"><strong>Tier 1:</strong> Elegí ___ porque ___. Mi evidencia es ___. Cambié ___; por eso ___.</p><p lang="es"><strong>Tier 2/3:</strong> ${esc(project.discourse[1])}</p>` : `<p><strong>Tier 1:</strong> I chose ___ because ___. My evidence is ___. I changed ___, so ___.</p><p><strong>Tier 2/3:</strong> ${esc(project.discourse[0])}</p>`}</details></section></aside>`;
}
function contextIndex() { return Math.max(0, project.choices.indexOf(state.choice)); }
const spanish = () => state.lang === "es";
/** Spanish words for unit 3's two ingredients, following the ones the student picked in the ratio lab. */
function esNames() {
  const lab = state.workbench?.ratiolab;
  const word = (key, usual) => (INGREDIENTS[key]?.es || usual).toLowerCase();
  return { a: word(lab?.ia, "mango"), b: word(lab?.ib, "yogur"), enA: project.names?.a, enB: project.names?.b };
}
/** In Spanish mode: the Spanish words first, the English kept underneath. Otherwise the English alone. */
const twoLang = (es, en) =>
  spanish() && es ? `<span lang="es">${esc(es)}</span> <span class="said-en" lang="en">${esc(en)}</span>` : esc(en);
const questionEs = (q, m) => (spanish() ? askEs(project, q.id, m.values, esNames()) : "");
const contextDetail = (i) => (spanish() ? project.contextDetailsEs : project.contextDetails)[i];
function contextBrief() {
  const detail = contextDetail(contextIndex());
  return `<p class="context-brief" ${spanish() ? 'lang="es"' : ""}><strong>${spanish() ? "Tu meta" : "Your goal"}:</strong> ${esc(detail[2])}</p>`;
}
/** One card per setting: its name and the situation, so the pick is an informed one. */
function settingCards(legend) {
  return `<fieldset><legend>${legend}</legend><div class="choice-grid setting-grid">${project.choices
    .map((choice, i) => {
      const [name, story] = contextDetail(i);
      return `<label class="choice"><input name="context" type="radio" value="${esc(choice)}" ${state.choice === choice ? "checked" : ""}><span ${spanish() ? 'lang="es"' : ""}><strong>${esc(name)}</strong><small>${esc(story)}</small></span></label>`;
    })
    .join("")}</div></fieldset>`;
}
/** One-input changes to test against the saved first design. */
function changeButtons() {
  return `<div class="twist-grid" role="group" aria-label="Changes to test">${project.changes
    .map(([, , text], i) => `<button class="secondary" type="button" data-twist="${i}" ${spanish() ? 'lang="es"' : ""}>${esc(text[spanish() ? 1 : 0])}</button>`)
    .join("")}</div><p id="change-status" class="hint" role="status"></p>`;
}
function wireBrainstorm() {
  if (!OPEN_CHOICE_PROJECTS.has(project.id)) return;
  const idea = (i) => document.getElementById(`bs-idea-${i}`);
  const app = () => appOf(state);
  const setIdea = (i, text) => {
    const a = app();
    while (a.ideas.length <= i) a.ideas.push("");
    const prev = a.ideas[i];
    a.ideas[i] = text;
    if (prev && state.choice === prev) {
      state.choice = text;
      a.concept = text;
    }
    save();
  };
  document.querySelectorAll("[data-bs-idea]").forEach((el) =>
    el.addEventListener("input", () => {
      setIdea(Number(el.dataset.bsIdea), el.value.slice(0, 60));
      const pick = document.querySelector(`[data-bs-pick="${el.dataset.bsIdea}"]`);
      if (pick) pick.disabled = !el.value.trim();
    }),
  );
  document.querySelectorAll("[data-bs-spark]").forEach((el) =>
    el.addEventListener("click", () => {
      const i = [0, 1, 2, 3, 4, 5].find((k) => idea(k) && !idea(k).value.trim()) ?? 0;
      const input = idea(i);
      if (!input) return;
      const text = SPARKS[Number(el.dataset.bsSpark)];
      input.value = text;
      setIdea(i, text);
      const pick = document.querySelector(`[data-bs-pick="${i}"]`);
      if (pick) pick.disabled = false;
      input.focus();
      const at = text.indexOf("___");
      input.setSelectionRange(at, at + 3);
    }),
  );
  document.querySelectorAll("[data-bs-pick]").forEach((el) =>
    el.addEventListener("click", () => {
      const text = idea(Number(el.dataset.bsPick))?.value.trim();
      if (!text) return;
      setIdea(Number(el.dataset.bsPick), text);
      state.choice = text;
      app().concept = text;
      save();
      render();
    }),
  );
  document.querySelector("[data-bs-add]")?.addEventListener("click", () => {
    const a = app();
    while (a.ideas.length < 3) a.ideas.push("");
    a.ideas.push("");
    save();
    render();
    idea(a.ideas.length - 1)?.focus();
  });
}
function teacherPanel() {
  return `<section class="teacher-panel card" id="teacher-panel"><h2>Teacher &amp; publisher view</h2><p><strong>Standards:</strong> CCSS-M ${project.crosswalk.ccss.join(" · ")} · ${project.crosswalk.smp.join(" · ")} · course codes ${FAMILY[project.family].standards.join(" · ")} · DOK 3</p><h3>Analytic rubric · score each dimension 1–4</h3><div class="rubric-grid">${STUDIO_RUBRIC.map((row) => `<div><strong>${esc(row.name)}</strong><p>${esc(row.levels)}</p></div>`).join("")}</div><h3>Misconceptions to notice</h3><ul>${project.misconceptions.map((item) => `<li>${esc(item)}</li>`).join("")}</ul><div class="actions">${action("exemplar", "Load Completed Exemplar Project", false)}${action("reset", "Reset to Blank Student Workspace")}</div></section>`;
}
function render(focus = false) {
  syncNames();
  document.documentElement.dataset.theme = state.theme || "light";
  const p = progress(project, state);
  document.title = `${project.title} — Project Studio`;
  const open = OPEN_CHOICE_PROJECTS.has(project.id);
  main.innerHTML = `<section class="hero ${brief ? "mission-cover" : ""}${isEased(project) && state.stage > 0 ? " is-compact" : ""}"><div><p class="eyebrow">${project.unit ? `Unit ${project.unit} · ` : ""}${esc(UNIT_NAMES[project.unit])}</p><h1>${esc(project.title)}</h1><p class="lede">${esc(brief?.[0] || project.question)}</p><div class="meta"><span class="chip">${open ? "Math inside your own app" : esc(FAMILY[project.family].label)}</span><span class="chip">${p.passed}/6 math checks</span>${open || brief ? "" : project.crosswalk.ccss.map((code) => `<span class="chip standards-badge">CCSS-M ${esc(code)}</span>`).join("")}${open || brief ? "" : project.crosswalk.smp.map((code) => `<span class="chip standards-badge">${esc(code)}</span>`).join("")}</div></div>${brief ? "" : `<aside class="hero-stamp"><strong>${open ? "You're the app maker!" : "You are the designer."}</strong><p>${open ? "Invent it. Price it. Launch it." : `${esc(project.role)} Make a choice, test it and show why it works.`}</p></aside>`}</section>${restoreMessage ? `<p class="notice" role="status">${esc(restoreMessage)}</p>` : ""}<div class="toolbar ${brief ? "mission-toolbar" : ""}"><span id="save-status" class="save-status ${storageOK ? "" : "error"}" role="status">${storageOK ? "Work stays on this device. Use Download backup to move it." : "Device saving is unavailable. Download a backup to keep your work."}</span>${brief ? `<details class="mission-tools" ${toolsOpen ? "open" : ""}><summary>Project tools</summary>` : ""}<div class="toolbar-actions">${action("backup", "Download backup")}${action("restore", "Restore backup")}${action("supports", state.supports ? "Hide starting points" : "Show starting points")}${action("language", state.lang === "es" ? "ES | EN" : "EN | ES")}${action("teacher", state.role === "teacher" ? "Student" : "Teacher")}${action("theme", state.theme === "dark" ? "Light" : "Dark")}</div>${brief ? "</details>" : ""}</div><input id="import-file" hidden type="file" accept=".json,application/json" aria-label="Choose a project backup"><p id="file-status" role="status"></p><nav class="journey" aria-label="Project stages">${stages.map((s, i) => (open && i === 3 ? "" : `<button type="button" data-stage="${i}" ${state.stage === i ? 'aria-current="step"' : ""}><span class="step-number">${open && i === 4 ? 4 : i + 1}</span>${s}</button>`)).join("")}</nav>${isEased(project) ? '<section id="next-step" class="next-step" aria-label="Do this next"></section>' : ""}<div class="workspace"><section id="stage-panel" class="panel" aria-labelledby="stage-heading"><h2 id="stage-heading" tabindex="-1">${stageTitle()}</h2><div class="read-tools">${action("read", "Read directions aloud")}${action("stop-reading", "Stop reading")}</div>${stageContent()}${isEased(project) && state.stage < 4 ? '<div id="stage-left" class="stage-left"></div>' : ""}<div class="stage-footer">${state.stage > 0 ? `<button class="secondary" type="button" data-stage="${prevStage()}">← ${stages[prevStage()]}</button>` : OPEN_CHOICE_PROJECTS.has(project.id) ? "" : '<a href="/curriculum/projects/studio/">Choose another mission</a>'}${state.stage < 4 ? `<button type="button" data-stage="${nextStage()}">${stages[nextStage()]} →</button>` : ""}</div></section>${sidebar()}</div>${state.role === "teacher" ? teacherPanel() : ""}<details class="compact"><summary>Teacher notes and companion tools</summary><p><strong>Essential standards:</strong> ${FAMILY[project.family].standards.map(esc).join(" · ")}. CCSS-M: ${project.crosswalk.ccss.join(", ")} · ${project.crosswalk.smp.join(", ")}.</p><p>Assess calculations, representations, reasoning and revision separately. On-screen checks verify numeric work; review the explanations and generated SVG representation together. Provide manipulatives, read-aloud and oral rehearsal as needed; the same core evidence applies to every student.</p><p>Use the supplied fictional data and prices. Optional outside research is never required. The generated SVG representation is embedded in the downloadable report.</p>${project.classic && !OPEN_CHOICE_PROJECTS.has(project.id) ? `<p><a href="${project.classic}">Open companion tools or continue earlier saved work</a>. This link carries the mission context; local project data remains on this device.</p>` : ""}<p>No timer, ranking or automatic grade. Download and hand in your work using your teacher’s usual method.</p></details>`;
  bind();
  bindSentenceTools($("#stage-panel"), { project, getState: () => state });
  drawEase();
  workbench?.mount();
  mountPublishCompletion(p);
  if (focus) {
    $("#stage-heading").focus();
    $("#stage-heading").scrollIntoView({ block: "start", behavior: "instant" });
  }
  restoreMessage = "";
}
const prevStage = () => (OPEN_CHOICE_PROJECTS.has(project.id) && state.stage === 4 ? 2 : state.stage - 1);
const nextStage = () => (OPEN_CHOICE_PROJECTS.has(project.id) && state.stage === 2 ? 4 : state.stage + 1);
function stageTitle() {
  return [
    OPEN_CHOICE_PROJECTS.has(project.id) ? "Dream up your app" : brief ? "Choose your assignment" : "Choose a mission that matters to you",
    OPEN_CHOICE_PROJECTS.has(project.id) ? "Build your app" : "Build your first design",
    OPEN_CHOICE_PROJECTS.has(project.id) ? "Test it: does the math work?" : "Test it. Explain the math.",
    OPEN_CHOICE_PROJECTS.has(project.id) ? "" : "Change the design. Defend the change.",
    OPEN_CHOICE_PROJECTS.has(project.id) ? "Show it off" : "Make your case. Share your work.",
  ][state.stage];
}
function stageContent() {
  const p = progress(project, state),
    m = p.m;
  const open = OPEN_CHOICE_PROJECTS.has(project.id);
  if (state.stage === 0 && brief && !open)
    return `<section class="card accent mission-plan"><p><strong>Make</strong> ${esc(project.product)}</p>${settingCards("Pick your setting")}${state.choice ? contextBrief() : ""}<p><strong>First move</strong> ${esc(brief[1])}</p>${textField("vision", "Who is this for? What will count as success?", state.vision)}${writingSupport("plan")}<details><summary>See what to hand in</summary><ol>${project.evidence.map((item) => `<li>${esc(item)}</li>`).join("")}</ol></details></section>`;
  if (state.stage === 0)
    return `${open ? `<p>${esc(brief?.[1])}</p>` + brainstormHTML(state, esc) + planOpenHTML() : ""}${open ? "" : `<section class="card accent"><p class="eyebrow">The brief</p><h3>${esc(project.role)}</h3><p><strong>Your final product:</strong> ${esc(project.product)}</p>${open ? "" : `${settingCards("Choose your setting")}${state.choice ? contextBrief() : ""}`}${textField("vision", "Who is this for, and what measurable goal will your design meet?", state.vision, open ? "Name who will use your app and how your price rule will show it works." : "Name your audience and a result your model can show with numbers.")}${frame("My design is for ___. It succeeds if ___. I can check that by ___.")}<details><summary>What strong work looks like</summary><ol><li>A design with labeled quantities and units.</li><li>Six math checks, with reasoning and a representation.</li><li>A changed design and a comparison of the results.</li><li>A claim supported by math, plus one limitation.</li></ol></details></section><section class="card"><h3>Your evidence checklist</h3><ol>${project.evidence.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p>Your live SVG representation is included in the downloadable mathematical defense report.</p></section>`}`;
  if (state.stage === 1 && open) return "";
  if (state.stage === 1)
    return `<section class="card accent"><p>${open ? "These numbers power the math checks in Test. Change them if you like." : brief ? "Use the starter numbers or change them. Watch how the live model responds. You can type fractions like <strong>3/4</strong> or mixed numbers like <strong>2 1/2</strong>." : "Start with the supplied design or change its numbers. You own the choices. Fractions such as <strong>3/4</strong> and mixed numbers such as <strong>2 1/2</strong> are accepted."}</p>${brief&&!open?`<details class="mission-numbers"><summary>Change the starter numbers (optional)</summary>`:""}<form id="design-form"><fieldset><legend>${open ? "Numbers for your math checks" : "Design inputs"}</legend><div class="field-grid">${fieldsFor(
      project,
    )
      .map(
        (f) =>
          `<label for="design-${f.key}">${esc(f.label)}<small>${f.text ? "These are fictional practice data. Do not enter names or personal records." : `${f.integer ? "Whole numbers" : "Numbers"} from ${f.min} to ${f.max}.`}</small><input id="design-${f.key}" name="${f.key}" data-design="${f.key}" type="text" ${f.text ? "" : 'inputmode="decimal"'} maxlength="200" value="${esc(state.design[f.key])}"></label>`,
      )
      .join(
        "",
      )}</div></fieldset><p class="actions compact"><button type="submit">Update my model</button></p></form><p class="hint">${isEased(project) ? "Change anything you like. You only redo a math check if its answer changes." : "Changing a design input clears its math checks. Your explanations stay available to revise."}</p>${brief&&!open?"</details>":""}</section>${open ? "" : `${brief?`<p class="mission-constraint"><strong>Your constraint:</strong> ${esc(m.decision || "Use the valid-input ranges to build a design you can test.")}</p>`:`<section class="card"><h3>Choose a constraint</h3><p>${esc(m.decision || "Use the valid-input ranges to build a design you can test.")}</p><p>Your model is an estimate. State assumptions instead of treating simulated prices, constant growth or ideal shapes as exact descriptions of the world.</p></section>`}`}`;
  if (state.stage === 2) {
    if (m.errors.length)
      return `<div class="notice">Fix the design inputs before checking the math. ${action("build", "Return to Build")}</div>`;
    const firstPending = m.checks.findIndex((check) => !state.checked[check.id]);
    return `<div class="checkpoint-meter"><progress value="${p.passed}" max="6" aria-label="Math checks completed"></progress><strong>${p.passed} of 6 checks match your current design</strong></div><p>${open ? "Type each answer. Stuck? Tap a hint." : "Enter a number, fraction or mixed number. Round to hundredths unless the prompt says otherwise. Use the hints whenever they help."}</p><div class="${brief ? "focus-checks" : ""}">${m.checks.map((q, i) => `<${brief ? "details" : "section"} class="card check-card ${state.checked[q.id] ? "passed" : ""}" id="card-${q.id}" ${brief && i === firstPending ? "open" : ""}><${brief ? "summary" : "h3"}><span data-check-state>${brief && state.checked[q.id] ? "✓ " : ""}</span>${i + 1}. ${twoLang(questionEs(q, m), q.prompt)}</${brief ? "summary" : "h3"}><form data-check="${q.id}"><div class="answer-row"><label for="answer-${q.id}">${spanish() ? "Tu respuesta" : "Your answer"}${q.unit ? ` (${esc(spanish() ? unitEs(q.unit, esNames()) : q.unit)})` : ""}<input type="text" inputmode="decimal" name="answer" id="answer-${q.id}" data-answer="${q.id}" value="${esc(state.answers[q.id] || "")}" aria-describedby="feedback-${q.id}" maxlength="100"></label><button type="submit">${spanish() ? "Revisar" : "Check answer"} ${i + 1}</button></div></form><p id="feedback-${q.id}" class="feedback ${state.checked[q.id] ? "correct" : ""}" role="status">${state.checked[q.id] ? "Matches this design. " + esc(q.reason) : outOfDate(project, state, q.id) ? "You changed the design, so this answer changed too. Try it with the new numbers." : ""}</p><div id="diagnostic-${q.id}">${diagnostic(q.id)}</div>${frame(q.hint)}<button type="button" class="secondary small" data-action="read-check" data-check-id="${q.id}">${spanish() ? `Leer en voz alta la pregunta ${i + 1}` : `Read question ${i + 1} aloud`}</button>${brief ? ` <button type="button" class="secondary small" data-next-check="${esc(m.checks[i + 1]?.id || "")}" ${state.checked[q.id] ? "" : "hidden"}>${i + 1 === m.checks.length ? "Go to my explanation" : "Open next check"}</button>` : ""}</${brief ? "details" : "section"}>`).join("")}</div><section class="card accent"><h3 id="explain-checks" tabindex="-1">${brief ? "Explain what you found" : "Make your thinking visible"}</h3>${brief ? writingSupport("evidence") : ""}${project.evidence.map((e, i) => textField(`evidence-${i}`, e, state.evidence[i], brief && isEased(project) ? (/^(Draw|Sketch|Plot|Graph|Label|Represent|Decompose|Model)\b/.test(e) ? "Use the live model, or draw on paper. Then type one sentence here." : "One or two sentences is enough.") : brief ? "" : "Explain how the live model and its labels connect to your calculations.", evidenceEs(project, i))).join("")}${brief ? "" : frame("I represented ___ with ___. The calculation ___ shows ___. This makes sense because ___.")}</section>`;
  }
  if (state.stage === 3 && brief && !open) return fieldTest(p);
  if (state.stage === 3)
    return `<section class="card accent"><p class="eyebrow">Design update</p><h3>${esc(project.twist)}</h3><p>Save your tested first design. Then pick one change below, or make your own, and compare the math.</p>${state.baseline ? '<p class="notice good">Your first design is saved as locked Design v1 for comparison.</p>' : action("baseline", "Lock Design v1 baseline", false)}<p id="baseline-status" role="status"></p>${changeButtons()}<div class="actions compact">${action("build", "Change my design")}${action("test", "Recheck the math")}</div>${comparison(p)}${textField("critique", "Mathematical claim: what changed from v1 to v2, and what numeric evidence supports your conclusion?", state.critique, "Use a value from both designs and the change Δ. State the condition under which your conclusion holds.")}${frame("The value changed from ___ to ___, a difference of ___. This supports my claim because ___ .")}${textField("revision", "Model limitation: name one real-world factor this model does not capture.", state.revision, "Choose a factor that could change the decision, such as material thickness, uneven trials, access time or changing rates.")}${frame("The model assumes ___. In the real setting, ___ could change the result because ___ .")}</section><section class="card"><h3>Optional stretch: convince a skeptic</h3><p>Find a different design that works. Is yours always better, or only under your assumptions? Support your answer with a counterexample or a general argument.</p></section>`;
  return `<section class="card accent"><h3>${open ? "Pitch your app" : "Your recommendation"}</h3>${open && brief ? `<p>${esc(brief[2])}</p>` : ""}${open ? `${textField("claim", "Why should people get your app at this price?", state.claim, "Use one number from your bill.")}${writingSupport("claim")}` : `${textField("claim", "What should your audience choose, and why?", state.claim, brief ? "Use your checked numbers. Say what could change your advice." : "Write a claim, support it with math from your design, explain how the evidence supports your claim, and name one limitation.", brief && isEased(project) ? "¿Qué debe elegir tu público y por qué?" : "")}${brief ? writingSupport("claim") : frame("I recommend ___ because ___. My evidence is ___ and ___. This supports my choice because ___. The model does not account for ___.")}`}<h3>${open ? "Launch checklist" : "Review before sharing"}</h3><ul class="review-list">${(open ? ["My math checks match my app.", "My app and price card look the way I want.", "My pitch has a reason and one thing my price leaves out."] : ["My quantities, units and math match the current design.", "My drawing, table, graph or physical model is labeled and ready to include.", "I explained the original and revised designs with evidence.", "My recommendation includes a reason and a limitation."]).map((s, i) => `<li><label><input type="checkbox" data-review="${i}" ${state.review[i] ? "checked" : ""}>${s}</label></li>`).join("")}</ul><div id="readiness">${readiness(p)}</div><div class="actions">${action("report", "Download my report", false)}${action("print", "Print / Save as PDF")}${action("backup", "Download editable backup")}</div><p class="hint">${open ? "Download your report any time. Your teacher reviews it." : "You can export a draft at any time. A complete checklist means ready for a human review, not an automatic grade. Attach your drawing and submit using your teacher’s usual method."}</p></section>${open ? "" : `<details class="card" ${isEased(project) ? "" : "open"}><summary>What your teacher will look for</summary><div class="rubric-grid"><div><strong>Accurate mathematics</strong><p>Correct calculations, notation and units. Explain at least one check.</p></div><div><strong>Useful representations</strong><p>Labels connect the drawing, table, graph or model to the numbers.</p></div><div><strong>Reasoned decisions</strong><p>A claim uses specific evidence and acknowledges a limitation.</p></div><div><strong>Purposeful revision</strong><p>Compare both designs and explain the effect of your change.</p></div></div></details>`}<details><summary>Preview the text report</summary><pre id="report-preview" class="report-preview">${esc(report())}</pre></details>`;
}
function fieldTest(p) {
  if (!state.baseline) {
    return `<section class="card accent"><h3>Save your first design</h3><p>Check all six answers. Then save a copy so you can compare what changes when the new request arrives.</p><div class="actions">${p.passed === 6 ? action("baseline", "Save design and open the update", false) : action("test", "Finish my math checks", false)}</div><p id="baseline-status" role="status"></p></section>`;
  }
  return `<section class="card accent mission-update"><p class="eyebrow">New request</p><h3 id="mission-update" tabindex="-1">${esc(brief[2])}</h3><p>Your first design is saved. Try one change. You only recheck the answers that change.</p><form id="field-trial"><label for="trial-input">${esc(trialField.label)}</label><input id="trial-input" name="trial" type="text" ${trialField.text ? "" : 'inputmode="decimal"'} maxlength="200" value="${esc(state.design[trialField.key])}" aria-describedby="trial-feedback"><p id="trial-feedback" class="hint" role="status">${trialField.text ? "Change one number and keep the commas." : `Enter ${trialField.integer ? "a whole number" : "a number"} from ${trialField.min} to ${trialField.max}.`}</p><div class="actions"><button type="submit">Apply change and test</button>${action("build", "Edit other inputs")}${p.changed && p.passed < p.total ? action("test", "Finish checking my design") : ""}</div></form><details><summary>Other changes to try</summary>${changeButtons()}</details></section><section class="card">${comparison(p)}${writingSupport("revision")}${textField("critique", "What changed? Use a number from each design.", state.critique, "", "¿Qué cambió? Usa un número de cada diseño.")}${textField("revision", "What could make the result different in real life?", state.revision, "", "¿Qué podría cambiar el resultado en la vida real?")}</section>`;
}
function modelView(m) {
  return m.errors.length
    ? `<div class="notice" role="alert"><strong>Check these inputs:</strong><ul>${m.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`
    : `<p class="model-rule">${esc(m.rule)}</p>${visualMarkup(m)}`;
}
/** First design next to the new one: what changed on top, everything that stayed the same folded below. */
function changeTable(p) {
  const old = model(project, state.baseline.design);
  const row = (name, a, b) => `<tr><th scope="row">${esc(name)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`;
  const table = (caption, rows) => `<div class="table-scroll"><table><caption>${caption}</caption><thead><tr><th scope="col">Quantity</th><th scope="col">First</th><th scope="col">New</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  const changed = [], same = [];
  const put = (name, a, b) => (String(a) === String(b) ? same : changed).push(row(name, a, b));
  for (const f of fieldsFor(project)) put(f.label, state.baseline.design[f.key], state.design[f.key]);
  const inputs = changed.length;
  const checked = !p.m.errors.length && p.passed === p.total;
  if (checked)
    old.checks.forEach((q, i) => {
      const name = resultName(project, q.id, "en") || q.unit || q.id;
      put(name.charAt(0).toUpperCase() + name.slice(1), withUnit(q.answer, q.unit), withUnit(p.m.checks[i].answer, p.m.checks[i].unit));
    });
  return `<h3 class="compact">What changed</h3>${inputs ? table("Your first design and your new design", changed) : "<p>Nothing yet. Change one number above.</p>"}${checked || !inputs ? "" : '<p class="notice">Finish the math checks to see how your results changed.</p>'}${same.length ? `<details class="wb-details same-values"><summary>What stayed the same (${same.length})</summary>${table("Same in both designs", same)}</details>` : ""}`;
}
function comparison(p) {
  if (!state.baseline) return "";
  if (isEased(project)) return changeTable(p);
  const old = model(project, state.baseline.design);
  const comparable = !p.m.errors.length && p.passed === p.total;
  const delta = (field) => field.text || !old.values || !p.m.values
    ? "—"
    : format(p.m.values[field.key] - old.values[field.key]);
  return `<h3 class="compact">Design v1 vs. Design v2 · Δ</h3><p>${p.changed ? "At least one design input changed." : "Change at least one input to test a revision."}</p><div class="table-scroll"><table><caption>Baseline → revised design</caption><thead><tr><th scope="col">Quantity</th><th scope="col">Design v1</th><th scope="col">Design v2</th><th scope="col">Δ (v2 − v1)</th></tr></thead><tbody>${fieldsFor(
    project,
  )
    .map(
      (f) =>
        `<tr><th scope="row">${esc(f.label)}</th><td>${esc(state.baseline.design[f.key])}</td><td>${esc(state.design[f.key])}</td><td>${delta(f)}</td></tr>`,
    )
    .join(
      "",
    )}</tbody></table></div>${comparable ? `<details open><summary>Compare checked outcomes</summary><div class="table-scroll"><table><caption>Use two of these outcomes in your explanation</caption><thead><tr><th scope="col">Math check</th><th scope="col">First</th><th scope="col">Current</th></tr></thead><tbody>${old.checks.map((q, i) => `<tr><th scope="row">${esc(q.unit || q.id)} · check ${i + 1}</th><td>${format(q.answer)}</td><td>${format(p.m.checks[i].answer)}</td></tr>`).join("")}</tbody></table></div></details>` : '<p class="notice">Recheck all current answers in Test to reveal the outcome comparison.</p>'}`;
}
function planOpenHTML() {
  return `<section class="card accent"><h3>Who will love your app?</h3>${textField("vision", "Who is it for, and why will they want it?", state.vision, "One sentence is enough.")}${writingSupport("plan")}<p class="muted">Next you will build it, price it and prove your math works.</p></section>`;
}
function readiness(p) {
  if (isEased(project) && !p.ready) {
    const todo = remainingTasks(project, state, p);
    return `<p class="notice" role="status">Draft · ${todo.length} ${todo.length === 1 ? "task" : "tasks"} left</p><ul class="remaining-tasks" aria-label="Remaining tasks">${todo.map(({ stage, label, target }) =>
      `<li><button type="button" class="secondary" data-return-stage="${stage}" data-return-target="${esc(target)}"><span>${stages[stage]}</span> · ${esc(label)} →</button></li>`).join("")}</ul>`;
  }
  const todo = [];
  if (!state.choice || !state.vision.trim()) todo.push(OPEN_CHOICE_PROJECTS.has(project.id) ? "star your app idea and describe your goal" : "choose a context and describe your goal");
  if (p.m.errors.length || p.passed !== 6) todo.push("complete all six current math checks");
  if (state.evidence.some((s) => !s.trim())) todo.push("explain the three evidence prompts");
  if (!OPEN_CHOICE_PROJECTS.has(project.id)) {
    if (!p.changed) todo.push("save a first design and change at least one input");
    if (!state.critique.trim() || !state.revision.trim())
      todo.push("add critique and revision reasoning");
  }
  if (!state.claim.trim()) todo.push("write your recommendation");
  if (!state.review.every(Boolean)) todo.push("finish your self-review");
  return `<p class="notice ${p.ready ? "good" : ""}" role="status">${p.ready ? "Ready for teacher review. Your calculations match; your teacher will review the reasoning and product." : `Draft: ${esc(todo.join("; "))}.`}</p>`;
}
// Readiness can update while students type, so handle its buttons through the stable main element.
main.addEventListener("click", (event) => {
  if (project && event.target.closest("[data-complete]")) drawEase();
  const button = event.target.closest("[data-return-stage]");
  if (!button || !project) return;
  const stage = Number(button.dataset.returnStage);
  if (!Number.isInteger(stage) || stage < 0 || stage > 4) return;
  state.stage = stage;
  save();
  render(true);
  const target = button.dataset.returnTarget;
  const field = target ? main.querySelector(target) : null;
  if (field) {
    const disclosure = field.closest("details");
    if (disclosure) disclosure.open = true;
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: "center", behavior: "instant" });
  }
});
function mountPublishCompletion(p) {
  mountCompletion({ host: $("#stage-panel"), project, state, progress: p });
  mountMoments({ project, state, p, modelOf: (design) => model(project, design), host: $("#stage-panel") });
}
function updatePublish() {
  mountPublishCompletion(progress(project, state));
  if ($("#readiness")) $("#readiness").innerHTML = readiness(progress(project, state));
  if ($("#report-preview")) $("#report-preview").textContent = report();
}
function bind() {
  $("#field-trial")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = $("#trial-input").value.trim();
    const design = { ...state.design, [trialField.key]: value };
    const revised = model(project, design);
    if (revised.errors.length) {
      $("#trial-feedback").textContent = revised.errors.join(" ");
      return;
    }
    if (JSON.stringify(revised.values) === JSON.stringify(model(project, state.design).values)) {
      $("#trial-feedback").textContent = "Try a different value to see what changes.";
      return;
    }
    state.design = design;
    state.checked = carryChecks(project, state);
    state.review[0] = false;
    doAction("test");
  });
  const tools = $(".mission-tools");
  tools?.addEventListener("toggle", () => { toolsOpen = tools.open; });
  document.querySelectorAll("[data-stage]").forEach((b) =>
    b.addEventListener("click", () => {
      state.stage = Number(b.dataset.stage);
      save();
      render(true);
    }),
  );
  document
    .querySelectorAll("[data-action]")
    .forEach((b) =>
      b.addEventListener("click", () => doAction(b.dataset.action, b.dataset.checkId)),
    );
  wireBrainstorm();
  document.querySelectorAll("[data-next-check]").forEach((button) => {
    button.addEventListener("click", () => {
      button.closest("details").open = false;
      const next = button.dataset.nextCheck;
      if (next) {
        document.getElementById(`card-${next}`).open = true;
        document.getElementById(`answer-${next}`).focus();
      } else {
        $("#explain-checks").focus();
      }
    });
  });
  document.querySelectorAll("[name=context]").forEach((el) =>
    el.addEventListener("change", () => {
      state.choice = el.value;
      const index = contextIndex();
      const profile = project.contextDesigns?.[index];
      if (profile) {
        state.design = { ...state.design, ...profile };
        state.checked = carryChecks(project, state);
      }
      save();
      render();
      if (brief) $('[name="context"]:checked')?.focus();
    }),
  );
  document.querySelectorAll("[data-twist]").forEach((el) => el.addEventListener("click", () => {
    // Start from the saved first design, so the comparison has exactly one cause.
    const before = state.baseline?.design || state.design;
    const next = { ...state.design, ...applyChange(before, project.changes[Number(el.dataset.twist)]) };
    if (fieldsFor(project).every((field) => String(next[field.key]) === String(before[field.key]))) {
      $("#change-status").textContent = spanish()
        ? "Tu diseño ya tiene este cambio. Prueba otro."
        : "Your design already has this change. Try another one.";
      return;
    }
    state.design = next;
    state.checked = carryChecks(project, state);
    state.review[0] = false;
    save();
    render();
  }));
  document.querySelectorAll("[data-text]").forEach((el) =>
    el.addEventListener("input", () => {
      const k = el.dataset.text;
      if (k.startsWith("evidence-")) state.evidence[Number(k.split("-")[1])] = el.value;
      else state[k] = el.value;
      save();
      updatePublish();
    }),
  );
  document.querySelectorAll("[data-review]").forEach((el) =>
    el.addEventListener("change", () => {
      state.review[Number(el.dataset.review)] = el.checked;
      save();
      updatePublish();
    }),
  );
  document.querySelectorAll("[data-design]").forEach((el) =>
    el.addEventListener("input", () => {
      state.design[el.dataset.design] = el.value;
      state.checked = carryChecks(project, state);
      state.review[0] = false;
      save();
      if ($("[data-model-canvas]")) $("[data-model-canvas]").innerHTML = modelView(model(project, state.design));
      workbench?.designTyped(el.dataset.design);
    }),
  );
  $("#design-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("[data-model-canvas]")) $("[data-model-canvas]").innerHTML = modelView(model(project, state.design));
    save();
  });
  document.querySelectorAll("[data-answer]").forEach((el) =>
    el.addEventListener("input", () => {
      state.answers[el.dataset.answer] = el.value;
      delete state.checked[el.dataset.answer];
      state.review[0] = false;
      const feedback = $(`#feedback-${el.dataset.answer}`);
      el.removeAttribute("aria-invalid");
      feedback.textContent = "";
      feedback.className = "feedback";
      const card = document.getElementById(`card-${el.dataset.answer}`);
      card.classList.remove("passed");
      showCheckStatus(card, false);
      save();
      refreshMeter();
      workbench?.checksChanged();
    }),
  );
  $("#stage-panel")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-diagnostic]");
      if (!button) return;
      const checkId = button.dataset.diagnostic;
      const signal = button.dataset.signal;
      state.supportSignals[checkId] = signal;
      recordCheck(checkId, false, signal);
      const target = $(`#diagnostic-${checkId}`);
      if (target) target.innerHTML = `<p class="notice" role="status">${esc(supportText(checkId, signal))}</p>`;
      save();
    });
  document.querySelectorAll("[data-check]").forEach((form) =>
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = model(project, state.design).checks.find((q) => q.id === form.dataset.check);
      if (!q) return;
      const input = form.querySelector("[data-answer]");
      const clearEntryHelp = isEased(project);
      if (clearEntryHelp && !Number.isFinite(number(state.answers[q.id]))) {
        const feedback = $(`#feedback-${q.id}`);
        feedback.textContent = "Enter a number, fraction (3/4), or mixed number (2 1/2).";
        feedback.className = "feedback retry";
        input.setAttribute("aria-invalid", "true");
        const panel = $(`#diagnostic-${q.id}`);
        if (panel) panel.innerHTML = "";
        input.focus();
        return;
      }
      const good = matches(state.answers[q.id], q.answer);
      if (clearEntryHelp) {
        if (good) input.removeAttribute("aria-invalid");
        else input.setAttribute("aria-invalid", "true");
      }
      state.checked[q.id] = good;
      const signal = state.supportSignals[q.id] || null;
      recordCheck(q.id, good, signal);
      const feedback = $(`#feedback-${q.id}`);
      feedback.textContent = good
        ? `Matches this design. ${q.reason}`
        : `Not yet. ${hasV2(project) ? feedbackText(diagnose(project, state.design, q.id, state.answers[q.id])) : q.hint} ${clearEntryHelp ? "Try again." : "Try again; your work stays here."}`;
      feedback.className = `feedback ${good ? "correct" : "retry"}`;
      const card = document.getElementById(`card-${q.id}`);
      card.classList.toggle("passed", good);
      showCheckStatus(card, good);
      const diagnosticPanel = $(`#diagnostic-${q.id}`);
      if (diagnosticPanel) diagnosticPanel.innerHTML = good ? "" : diagnostic(q.id);
      save();
      refreshMeter();
      workbench?.checksChanged();
    }),
  );
  $("#import-file").addEventListener("change", importBackup);
}
function showCheckStatus(card, good) {
  if (brief) card.querySelector("[data-check-state]").textContent = good ? "✓ " : "";
  const next = card.querySelector("[data-next-check]");
  if (next) next.hidden = !good;
}
function refreshMeter() {
  const p = progress(project, state);
  const meter = $(".checkpoint-meter");
  if (meter) {
    meter.querySelector("progress").value = p.passed;
    meter.querySelector("strong").textContent = `${p.passed} of 6 checks match your current design`;
    mountPublishCompletion(p);
  }
  const chips = document.querySelectorAll(".meta .chip");
  if (chips[1]) chips[1].textContent = `${p.passed}/6 math checks`;
}
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("#file-status").textContent = `Downloaded ${name}. Keep the file with your project materials.`;
}
function doAction(name, checkId) {
  if (name === "build" || name === "test") {
    state.stage = name === "build" ? 1 : 2;
    save();
    render(true);
  }
  if (name === "backup")
    download(
      `${project.id}-project-backup.json`,
      JSON.stringify(state, null, 2),
      "application/json",
    );
  if (name === "restore") {
    $("#import-file").value = "";
    $("#import-file").click();
  }
  if (name === "theme") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    save();
    render();
  }
  if (name === "language") {
    state.lang = state.lang === "es" ? "en" : "es";
    save();
    render();
  }
  if (name === "supports") {
    state.supports = !state.supports;
    save();
    render();
  }
  if (name === "teacher") {
    state.role = state.role === "teacher" ? "student" : "teacher";
    save();
    render();
    if (state.role === "teacher") document.querySelector("#teacher-panel")?.scrollIntoView({ block: "start" });
  }
  if (name === "exemplar") {
    const m = model(project, state.design);
    state.choice = project.choices[0];
    state.vision = `${project.contextDetails[0][0]} client: meet the stated constraint using checked quantities and a clear model.`;
    state.answers = Object.fromEntries(m.checks.map((q) => [q.id, format(q.answer)]));
    state.checked = Object.fromEntries(m.checks.map((q) => [q.id, true]));
    state.evidence = project.evidence.map((entry, index) => `${entry} Our labels and calculations match: ${m.checks[index % m.checks.length].reason}`);
    state.baseline = { design: { ...state.design, [fieldsFor(project).find((f) => !f.text).key]: String(Number(state.design[fieldsFor(project).find((f) => !f.text).key]) + 1) } };
    state.critique = `Does the model still meet the constraint if ${fieldsFor(project).find((f) => !f.text).label.toLowerCase()} changes? Compare both designs using the displayed values.`;
    state.revision = `The model represents idealized measurements; material thickness, build variation and access needs could change a real decision.`;
    state.claim = `I recommend ${project.contextDetails[0][0]} because the checked results meet the goal. Design v1 and v2 differ by the values shown in the comparison. The model assumes the supplied measurements are exact.`;
    state.review = [true, true, true, true];
    state.role = "teacher";
    state.stage = 4;
    save();
    render(true);
  }
  if (name === "reset") {
    state = fresh(project);
    forgetChecks(project);
    try { localStorage.removeItem(keyFor(project.id)); } catch { storageOK = false; }
    restoreMessage = "Blank student workspace restored.";
    save();
    render(true);
  }
  if (name === "baseline") {
    const p = progress(project, state);
    if (p.passed !== 6 || p.m.errors.length) {
      $("#baseline-status").textContent =
        "Test all six answers for your first design before saving it for comparison.";
      return;
    }
    state.baseline = { design: { ...state.design } };
    save();
    render();
    $("#mission-update")?.focus();
  }
  if (name === "report")
    download(`${project.id}-math-defense.html`, reportHTML(), "text/html;charset=utf-8");
  if (name === "print") {
    let reportNode = $("#print-report");
    if (!reportNode) {
      reportNode = document.createElement("article");
      reportNode.id = "print-report";
      document.body.append(reportNode);
    }
    reportNode.innerHTML = reportHTML();
    window.print();
  }
  if (name === "read" || name === "read-check") {
    if (!("speechSynthesis" in window)) {
      $("#file-status").textContent =
        "Read-aloud is unavailable in this browser. Use your device’s reading tool or ask a partner to read with you.";
      return;
    }
    speechSynthesis.cancel();
    let spoken;
    let spokenLang = "en-US";
    if (name === "read-check") {
      const question = model(project, state.design).checks.find((q) => q.id === checkId);
      const asked = question ? questionEs(question, model(project, state.design)) : "";
      if (asked) spokenLang = "es-US";
      spoken = asked || (question ? `${question.prompt}. Answer in ${question.unit || "numbers"}. Strategy: ${question.hint}` : "");
    } else {
      const copy = $("#stage-panel").cloneNode(true);
      copy
        .querySelectorAll("button,input,textarea,select,details:not([open])")
        .forEach((el) => el.remove());
      spoken = copy.textContent;
    }
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = spokenLang;
    u.rate = 0.88;
    speechSynthesis.speak(u);
  }
  if (name === "stop-reading" && "speechSynthesis" in window) speechSynthesis.cancel();
}
async function importBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const status = $("#file-status");
  if (file.size > 100000) {
    status.textContent =
      "This file is too large for a project backup. Choose the JSON file downloaded by this studio.";
    return;
  }
  try {
    const parsed = JSON.parse(await file.text());
    const candidate = attachExtras(project, clean(project, parsed), parsed);
    const hasWork =
      state.vision.trim() ||
      Object.keys(state.answers).length ||
      state.claim.trim() ||
      state.evidence.some((s) => s.trim());
    if (hasWork) {
      const keep = document.createElement("div");
      keep.className = "notice";
      keep.textContent =
        "Restoring replaces this studio’s current work. Download a backup first if you want to keep it. ";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Replace with this backup";
      button.addEventListener("click", () => {
        state = candidate;
        save();
        restoreMessage = "Backup restored. Your work is ready to continue.";
        render(true);
      });
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "secondary";
      cancel.textContent = "Keep current work";
      cancel.addEventListener("click", () => keep.remove());
      keep.append(button, cancel);
      status.replaceChildren(keep);
    } else {
      state = candidate;
      save();
      restoreMessage = "Backup restored. Your work is ready to continue.";
      render(true);
    }
  } catch (error) {
    status.textContent = `Backup not restored. ${error instanceof Error ? error.message : "Choose a valid Project Studio JSON backup."} Your current work is unchanged.`;
  }
}
function report() {
  const p = progress(project, state),
    m = p.m;
  const lines = [
    `EDUWONDERLAB · ${project.title}`,
    `${project.unit ? `Unit ${project.unit} · ` : ""}${UNIT_NAMES[project.unit]}`,
    p.ready
      ? "READY FOR HUMAN REVIEW — numeric checks are not a grade."
      : "DRAFT — review the unfinished items before submitting.",
    "",
    `MY CONTEXT: ${state.choice || "[not chosen]"}`,
    `MY AUDIENCE AND GOAL: ${state.vision || "[not yet written]"}`,
    "",
    "MY CURRENT DESIGN",
    ...fieldsFor(project).map((f) => `${f.label}: ${state.design[f.key]}`),
    "",
    `MODEL: ${m.rule || "Inputs need attention"}`,
    "",
    "MY MATH CHECKS",
    ...m.checks.map(
      (q, i) =>
        `${i + 1}. ${q.prompt}\nMy answer: ${state.answers[q.id] || "[not answered]"} ${q.unit}\nCheck: ${state.checked[q.id] && matches(state.answers[q.id], q.answer) ? "matches current design" : "not yet checked successfully"}`,
    ),
    "",
    "MY EVIDENCE",
    ...project.evidence.map(
      (e, i) => `${i + 1}. ${e}\n${state.evidence[i] || "[not yet explained]"}`,
    ),
    "",
    "FIRST DESIGN",
    ...(state.baseline
      ? fieldsFor(project).map((f) => `${f.label}: ${state.baseline.design[f.key]}`)
      : ["[not yet saved]"]),
    "",
    `REVISION CHALLENGE: ${trialField ? brief[2] : project.twist}`,
    `REVIEWER QUESTION: ${state.critique || "[not yet written]"}`,
    `MY REVISION AND TRADEOFF: ${state.revision || "[not yet written]"}`,
    "",
    `MY RECOMMENDATION: ${state.claim || "[not yet written]"}`,
    "",
    ...checkpointReport(project, state),
    "ATTACHMENTS: Add your labeled drawing, graph, table or physical-model photo using your teacher’s normal submission method.",
    "SELF-REVIEW: " + state.review.filter(Boolean).length + "/4 checked.",
    "Teacher reviews accuracy, representations, reasoning and revision. No automatic mastery score.",
  ];
  return lines.join("\n");
}
function reportHTML() {
  const p = progress(project, state);
  return `<h1>${esc(project.title)} · Mathematical Defense</h1><p>${p.ready ? "READY FOR HUMAN REVIEW" : "DRAFT — review unfinished items before submitting."}</p><p>${esc(UNIT_NAMES[project.unit])} · ${esc(state.choice || "Context not selected")} · ${p.passed}/6 checks</p><h2>Design and evidence model</h2>${modelView(p.m)}<h2>Recommendation</h2><p>${esc(state.claim || "Draft not yet written")}</p><h2>Revision and limitation</h2><p>${esc(state.revision || "Draft not yet written")}</p><h2>Evidence</h2><ol>${project.evidence.map((e, i) => `<li><strong>${esc(e)}</strong><p>${esc(state.evidence[i] || "Not yet explained")}</p></li>`).join("")}</ol><h2>Design comparison</h2>${state.baseline ? comparison(p) : "<p>Baseline not saved.</p>"}<p class="report-note">Numeric checks support review; they are not an automatic grade.</p>`;
}
if (!id) catalog();
else if (!project) {
  main.innerHTML =
    '<h1>Choose an available project</h1><p>This project link is not in the studio catalogue.</p><a class="button" href="/curriculum/projects/studio/">Browse all missions</a>';
} else {
  load();
  workbench = createWorkbench({
    project,
    getState: () => state,
    save,
    refreshSidebar: () => {
      const canvas = $("[data-model-canvas]");
      if (canvas) canvas.innerHTML = modelView(model(project, state.design));
    },
  });
  if (new URL(location.href).searchParams.get("exemplar") === "true") state.role = "teacher";
  render();
  if (new URL(location.href).searchParams.get("exemplar") === "true") doAction("exemplar");
}
