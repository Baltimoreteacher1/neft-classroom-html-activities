// Math Fluency Lab — student app. Four primary destinations and a Comfort dialog.
// Links meant for the full lab (assignments, teacher, games, writing,
// tools, daily mix, checkup) are forwarded to lab.html unchanged, so no shared link breaks.
import { GRADES, getSkill } from "../problem-bank.js";
import { topicsFor } from "../skill-path.js";
import {
  PROFILE_NAMES,
  activeProfile,
  lastVisit,
  loadTutor,
  progressSummary,
  masteryForGrade,
  saveGrade,
  savedGrade,
  selectLearner,
  skillMeters,
  skillStates,
} from "./store.js";
import { meterMini } from "./meter.js";
import { recommendedNext } from "./recommend.js";
import { blurbOf as blurbFor, recStripHtml, titleOf as titleFor } from "./rec-view.js";
import { applyPrefs, prefs, readAloudOn, setPref, setReadAloud } from "./prefs.js";
import { keepLegible, setPanLabel } from "./legible.js";
import { queryWords, skillMatcher } from "./search.js";
import { stageFromParam } from "./stage-param.js";
import { mountStudio } from "./explore-studio.js";
import { ROOT, parsePath, skillPath, viewPath } from "./routes.js";
import {
  esc,
  gradeName,
  gradeShort,
  lang,
  named,
  setLanguage,
  toggleLang,
  tr,
} from "./words.js";

const params = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));
const LAB_VIEWS = [
  "teacher",
  "games",
  "write",
  "path",
  "notebook",
  "models",
  "practice",
  "progress",
];
const forwardToLab =
  LAB_VIEWS.includes(params.get("view")) ||
  ["daily", "mission", "checkup", "realworld"].includes(params.get("start")) ||
  params.get("stage") === "play" ||
  ["assignment", "factplan", "videos", "board"].some((k) => hash.has(k)) ||
  params.has("diagnostics") ||
  params.has("publisher-demo") ||
  params.has("tour") ||
  params.has("profile");
if (forwardToLab) location.replace(`${ROOT}lab.html${location.search}${location.hash}`);

const app = document.getElementById("app");
document.querySelector(".skip-link")?.addEventListener("click", (event) => {
  event.preventDefault();
  app.focus();
});
setPanLabel(() => tr("Picture: scroll sideways to see all of it"));
keepLegible(app);
const liveRegion = document.getElementById("live");
const live = (text) => {
  liveRegion.textContent = "";
  setTimeout(() => (liveRegion.textContent = text), 30);
};
// What a student reads about a skill: the authored title when there is one, else the bank title in the interface
// language; the one-line description is the skill's big idea (bilingual), else the bank rule.
const titleOf = (s) => titleFor({ ...s, grade: s.grade ?? grade });
const blurbOf = (s) => blurbFor({ ...s, grade: s.grade ?? grade });
const parseGrade = (raw) => (raw === "K" || raw === "k" ? 0 : raw === null ? null : Number(raw));
let grade = (() => {
  const g = parseGrade(params.get("grade"));
  return GRADES.some((e) => e.grade === g) ? g : savedGrade();
})();
// A shared link may name its language (`lang=es`); it applies to this visit without changing the saved choice.
if (["en", "es"].includes(params.get("lang"))) setLanguage(params.get("lang"), { persist: false });
applyPrefs();

function setGrade(g) {
  grade = g;
  saveGrade(g);
  document.documentElement.dataset.band = g <= 2 ? "k2" : g <= 5 ? "35" : "68";
}
if (grade !== null) setGrade(grade);

function nav(active) {
  const items = [
    ["home", "Today", viewPath("home", grade)],
    ["library", "Skills", viewPath("library", grade)],
    ["games", "Games", "arcade/"],
    ["progress", "My Progress", viewPath("progress", grade)],
  ];
  document.getElementById("nav").innerHTML = items
    .map(
      ([id, label, href]) =>
        `<a href="${href}" class="nav-link" ${id === "games" ? "" : `data-go="${id}"`} ${active === id ? 'aria-current="page"' : ""}>${esc(tr(label))}</a>`,
    )
    .join("");
  document.getElementById("brand-name").textContent = tr("Math Fluency Lab");
  document.getElementById("more-btn").textContent = tr("Comfort");
  document.getElementById("learner-btn").setAttribute("aria-label", tr("Switch learner"));
  document.getElementById("learner-btn").setAttribute("title", tr("Switch learner"));
  document.getElementById("lang-btn").textContent = lang() === "es" ? "English" : "Español";
}

// The shell's progress screen must not use `?view=progress`: that address is the full lab's, and forwarding old links
// to it (LAB_VIEWS) is a promise, so reloading the shell's own URL would land a learner in the other app.
const SHELL_VIEWS = { library: "library", "my-progress": "progress" };

// The skill screen (its models, studio panels and picture lab) loads when a skill opens.
const loadSkill = () => import("./skill.js");

async function route(view, opts = {}) {
  window.scrollTo(0, 0);
  if (view === "skill") {
    if (opts.push) history.pushState(null, "", skillPath(opts.skill.grade, opts.skill.id, opts.stage));
    nav("library");
    try {
      const { mountSkill } = await loadSkill();
      mountSkill(app, opts.skill, { stage: opts.stage, go: route, live });
      document.title = `${titleOf(opts.skill)} · ${tr("Math Fluency Lab")}`;
    } catch {
      app.innerHTML = `<section class="panel"><h1>${esc(titleOf(opts.skill))}</h1><p>${esc(tr("Could not load this skill right now."))}</p><div class="actions"><button type="button" class="btn btn-primary" data-retry-skill>${esc(tr("Try again"))}</button><button type="button" class="btn btn-secondary" data-go="library">${esc(tr("All skills"))}</button></div></section>`;
      app.querySelector("[data-retry-skill]")?.addEventListener("click", () => route("skill", { ...opts, push: false }));
    }
    return;
  }
  history[opts.push ? "pushState" : "replaceState"](
    null,
    "",
    viewPath(view, grade),
  );
  nav(view === "library" ? "library" : view === "progress" ? "progress" : "home");
  await ({ home, library, progress })[view]();
  document.title = `${tr("Math Fluency Lab")} · EduWonderLab`;
  app.querySelector("h1")?.focus({ preventScroll: true });
}

const openSkill = (s, stage = "see", push = true) =>
  route("skill", { skill: { ...s, grade: s.grade ?? grade }, stage, push });

function gradePicker(compact = false) {
  return `<div class="grade-grid${compact ? " is-compact" : ""}" role="group" aria-label="${esc(tr("Choose your grade"))}">${GRADES.map(
    (g) =>
      `<button type="button" class="grade-btn" data-grade="${g.grade}" aria-pressed="${g.grade === grade}"><span class="grade-num">${gradeShort(g.grade)}</span><span class="grade-label">${esc(gradeName(g.grade))}</span></button>`,
  ).join("")}</div>`;
}

// The way into the Four Operations area, shown on Today with or without a chosen grade.
function operationsCard() {
  const es = lang() === "es";
  const names = es ? ["Suma", "Resta", "Multiplicación", "División"] : ["Addition", "Subtraction", "Multiplication", "Division"];
  return `<section class="ops-entry" aria-labelledby="ops-entry-title">
    <div class="ops-entry-signs" aria-hidden="true">${["+", "−", "×", "÷"].map((sign) => `<span>${sign}</span>`).join("")}</div>
    <div>
      <h2 id="ops-entry-title">${es ? "4 operaciones" : "4 Operations"}</h2>
      <p>${es ? "Gana precisión, rapidez y pensamiento flexible en las cuatro operaciones: aprende, practica y repasa." : "Build accuracy, speed, and flexible thinking across all four operations: learn, practice, and review."}</p>
      <p class="ops-entry-list">${names.join(" · ")}</p>
    </div>
    <a class="btn btn-primary btn-lg" href="${ROOT}four-operations/${grade === null ? "" : `?grade=${grade === 0 ? "k" : grade}`}">${es ? "Abrir 4 operaciones" : "Open 4 Operations"} <span aria-hidden="true">→</span></a>
  </section>`;
}

// The grade buttons sit well below the first screen, so both grade controls must bring them into view.
function showGradePicker() {
  const picker = app.querySelector("#choose-grade");
  picker.scrollIntoView();
  picker.focus({ preventScroll: true });
}

function home() {
  const last = lastVisit();
  const selected = grade !== null;
  const hero = `<section class="flagship-hero">
    <div class="flagship-copy">
      <p class="flagship-kicker"><span aria-hidden="true">✦</span> ${esc(tr("Math Fluency Lab"))}</p>
      <h1 tabindex="-1">${esc(lang() === "es" ? "Mira las matemáticas. Gana fluidez." : "See the math. Build your fluency.")}</h1>
      <p class="flagship-lead">${esc(lang() === "es" ? "Explora modelos, explica tus ideas y practica a tu ritmo." : "Explore models, explain your ideas, and practice at your own pace.")}</p>
      <div class="flagship-actions">
        ${selected
          ? `<a class="btn btn-primary btn-lg" href="lab.html?grade=${grade}&start=daily">${esc(tr("Start today's workout"))}</a>`
          : `<a class="btn btn-primary btn-lg" href="${location.pathname}#choose-grade" data-choose>${esc(lang() === "es" ? "Elegir grado" : "Choose a grade")}</a>`}
        <button type="button" class="flagship-quiet" data-checkup>${esc(tr("Find my starting point"))} <span aria-hidden="true">→</span></button>
      </div>
      <div class="flagship-routine" aria-label="${esc(lang() === "es" ? "Rutina de aprendizaje" : "Learning routine")}">
        ${(lang() === "es" ? ["Observa", "Predice", "Explica"] : ["Notice", "Predict", "Explain"]).map((word, i) => `<span><b>${i + 1}</b> ${word}</span>`).join("")}
      </div>
      ${selected ? `<p class="flagship-grade">${esc(gradeName(grade))} · <button type="button" class="flagship-quiet" data-change>${esc(tr("Change grade"))}</button></p>` : ""}
    </div>
    <div data-studio></div>
  </section>`;
  const dialogHtml = `<dialog class="grade-dialog" aria-label="${esc(tr("Choose your grade"))}"><h2>${esc(tr("Choose your grade"))}</h2>${gradePicker()}<button type="button" class="btn btn-secondary" data-close-grade>${esc(tr("Close"))}</button></dialog>`;
  const bindHero = () => {
    mountStudio(app.querySelector("[data-studio]"), { language: lang(), grade });
    const dialog = app.querySelector(".grade-dialog");
    app.querySelector("[data-checkup]").addEventListener("click", () => {
      if (selected) location.assign(`${ROOT}lab.html?grade=${grade}&start=checkup`);
      else dialog.showModal();
    });
    app.querySelector("[data-close-grade]").addEventListener("click", () => dialog.close());
    dialog.querySelectorAll("[data-grade]").forEach(b => b.addEventListener("click", () => {
      setGrade(Number(b.dataset.grade));
      location.assign(`${ROOT}lab.html?grade=${grade}&start=checkup`);
    }));
  };
  if (!selected) {
    app.innerHTML = `${hero}${operationsCard()}
      <section class="grade-landing" id="choose-grade" tabindex="-1">
        <p class="studio-kicker">${esc(lang() === "es" ? "Tu ruta" : "Your learning path")}</p>
        <h2>${esc(tr("Choose your grade"))}</h2>
        <p>${esc(lang() === "es" ? "Elige un grado para ver habilidades y practicar." : "Choose a grade to see skills and start practicing.")}</p>
        ${gradePicker()}
      </section>${dialogHtml}`;
    bindHero();
    app.querySelector("[data-choose]").addEventListener("click", (event) => {
      // A bare #fragment jump is undone by the router in Safari, which scrolls back to the top.
      event.preventDefault();
      showGradePicker();
    });
    app.querySelector(".grade-landing").querySelectorAll("[data-grade]").forEach(b => b.addEventListener("click", () => {
      setGrade(Number(b.dataset.grade));
      route("home", { push: true });
    }));
    return;
  }
  const topics = topicsFor(grade);
  const resume = last && last.grade === grade ? last : null;
  // The last skill was in another grade (a sibling's turn, or a review in an earlier grade): one quiet link back.
  const elsewhere = last && last.grade !== grade && last.skill ? last : null;
  const start = resume?.skill || topics[0]?.skills[0];
  const summary = progressSummary(grade);
  const meters = keyed(skillMeters(grade));
  const due = topics.flatMap(t => t.skills).filter(s => meters[`${grade}:${s.id}`]?.due);
  const recs = recommendedNext(loadTutor(), grade, {
    exclude: [`${grade}:${start.id}`],
    limit: 2,
  });
  app.innerHTML = `${hero}${dialogHtml}${operationsCard()}
    <section class="home-next">
      ${due.length ? `<article class="review-spotlight">
        <p class="studio-kicker">${esc(lang() === "es" ? "Repaso pendiente" : "Review due")}</p>
        <h2>${esc(titleOf({ ...due[0], grade }))}</h2>
        <p>${esc(lang() === "es" ? "Vuelve a practicar esta habilidad para recordarla." : "Return to this skill to keep it fresh.")}</p>
        <a class="btn btn-secondary" href="${skillPath(grade, due[0].id, "practice")}" data-skill-link="${grade}:${esc(due[0].id)}" data-review-link>
          ${esc(lang() === "es" ? "Empezar repaso" : "Start review")} →</a>
      </article>` : ""}
      <div class="home-grid">
        <article class="feature">
          <p class="feature-kicker">${esc(resume ? tr("Continue learning") : tr("Start here"))}</p>
          <h2 class="feature-title">${esc(titleOf({ ...start, grade }))}</h2>
          <p class="feature-text">${esc(blurbOf({ ...start, grade }))}</p>
          ${meters[`${grade}:${start.id}`] && meters[`${grade}:${start.id}`].stage !== "new" ? meterMini(meters[`${grade}:${start.id}`]) : ""}
          <div class="actions"><button type="button" class="btn btn-primary btn-lg" data-start>${esc(resume ? tr("Continue learning") : tr("Start this skill"))}</button>
          <button type="button" class="btn btn-secondary" data-go="library">${esc(resume ? tr("Choose another skill") : tr("Choose a different skill"))}</button></div>
        </article>
        <article class="feature arcade-feature">
          <p class="feature-kicker">${esc(lang() === "es" ? "Nuevo: mundos 3D" : "New: 3D worlds")}</p>
          <h2 class="feature-title">${esc(lang() === "es" ? "Sala de juegos" : "Fluency Arcade")}</h2>
          <p class="feature-text">${esc(lang() === "es" ? "Vuela, construye, salta y explora con las matemáticas. Sin límite de tiempo." : "Fly, build, hop and explore with math. No timers.")}</p>
          <div class="actions"><a class="btn btn-secondary" href="arcade/?grade=${grade}">${esc(lang() === "es" ? "Jugar" : "Play")}</a></div>
        </article>
      </div>
      ${recStripHtml(recs, { meters })}
      <a class="models-banner" href="manipulatives/">
        <div>
          <strong>${esc(tr("Hands-on Math Models"))}</strong>
          <span>${esc(tr("Build it, check it, explain it"))}</span>
        </div>
        <span class="models-banner-arrow" aria-hidden="true">→</span>
      </a>
      ${elsewhere ? `<p class="quiet-progress">${esc(tr("Continue where you left off"))}: <a href="?grade=${elsewhere.grade}&skill=${esc(elsewhere.skillId)}${elsewhere.stage && elsewhere.stage !== "learn" ? `&stage=${esc(elsewhere.stage)}` : ""}">${esc(titleOf({ ...elsewhere.skill, grade: elsewhere.grade }))} · ${esc(gradeName(elsewhere.grade))}</a></p>` : ""}
      ${summary.practiced.length ? `<p class="quiet-progress"><a href="${viewPath("progress", grade)}" data-go="progress">${esc(tr("My Progress"))}</a> · ${summary.remembered.length} ${esc(tr("Remembered on my own").toLowerCase())} · ${summary.improving.length} ${esc(tr("getting stronger"))}</p>` : ""}
    </section>`;
  bindHero();
  app.querySelector("[data-start]").addEventListener("click", () =>
    openSkill({ ...start, grade }, resume ? stageFromParam(resume.stage) : "see"),
  );
  app.querySelector("[data-change]").addEventListener("click", () => {
    grade = null;
    route("home").then(showGradePicker);
  });
  // What an optional investigation showed, as an honest next step. Loaded after the first screen so it never delays it.
  const shownGrade = grade;
  import("../investigations/suggest.js")
    .then((m) => {
      const next = app.querySelector(".home-next");
      if (!next || grade !== shownGrade) return;
      next.querySelector("[data-inv-strip]")?.remove();
      const html = m.investigationStripHtml(shownGrade, lang());
      if (html) next.insertAdjacentHTML("beforeend", html.replace("<section ", "<section data-inv-strip "));
    })
    .catch(() => {});

}
// skillMeters() is keyed by skill id; the recommendation strip and home use "grade:id".
const keyed = (byId) => Object.fromEntries(Object.entries(byId).map(([id, m]) => [`${grade}:${id}`, m]));

function bindGrades(after) {
  app.querySelectorAll("[data-grade]").forEach((b) =>
    b.addEventListener("click", () => {
      setGrade(Number(b.dataset.grade));
      after();
    }),
  );
}

// Everyday words → topic ids, so "times tables" or "negative numbers" find the right skills.
// A few meaningful filters, never more: everything, new to me, still practising, due for a refresh.
const FILTERS = [
  ["all", "All skills"],
  ["learn", "Learn new"],
  ["practice", "Keep practicing"],
  ["review", "Review"],
];
let filter = "all";

async function library() {
  if (grade === null) {
    app.innerHTML = `<section class="hero"><h1 tabindex="-1">${esc(tr("Choose a Skill"))}</h1>${gradePicker()}</section>`;
    return bindGrades(() => route("library"));
  }
  const topics = topicsFor(grade);
  const { languageProfile } = await import("../language-terms.js");
  const states = skillStates(grade);
  const meters = skillMeters(grade);
  const all = topics.flatMap((t) => t.skills);
  const inState = (id, s) => id === "all" || states[s.id] === id;
  const counts = Object.fromEntries(FILTERS.map(([id]) => [id, all.filter((s) => inState(id, s)).length]));
  if (!counts[filter]) filter = "all";
  const inFilter = (s) => inState(filter, s);
  app.innerHTML = `<section class="library">
      <div class="library-head"><h1 tabindex="-1">${esc(tr("Choose a Skill"))}</h1>${gradePicker(true)}</div>
      <label class="search"><span class="sr-only">${esc(tr("Search skills"))}</span>
        <input type="search" data-search placeholder="${esc(tr("Try “fractions”, “ratio”, “times tables”"))}" aria-label="${esc(tr("Search skills"))}"/></label>
      <div class="filters" role="group" aria-label="${esc(tr("Show"))}">${FILTERS.map(
        ([id, label]) =>
          `<button type="button" class="chip" data-filter="${id}" aria-pressed="${id === filter}" ${id !== "all" && !counts[id] ? "disabled" : ""}>${esc(tr(label))} <span class="chip-count">${counts[id]}</span></button>`,
      ).join("")}</div>
      <div data-results></div></section>`;
  const results = app.querySelector("[data-results]");
  let query = "";
  const textOf = (topic, s) => {
    const terms = languageProfile(s).terms || [];
    return `${s.title} ${titleOf(s)} ${blurbOf(s)} ${s.learn?.rule || ""} ${(s.learn?.steps || []).join(" ")} ${terms.map((term) => `${term.en} ${term.es} ${term.defEn || ""} ${term.defEs || ""}`).join(" ")} ${topic.name} ${named(topic.name)}`;
  };
  const entries = topics.flatMap((topic) => topic.skills.map((s) => ({ text: textOf(topic, s), topicId: topic.id })));
  const draw = () => {
    const words = queryWords(query);
    const matcher = skillMatcher(words, entries);
    const matches = (topic, s) => inFilter(s) && (!words.length || matcher.matches(textOf(topic, s), topic.id));
    const html = topics
      .map((topic) => ({ topic, skills: topic.skills.filter((s) => matches(topic, s)) }))
      .filter((g) => g.skills.length)
      .map(
        ({ topic, skills }) =>
          `<section class="strand"><h2>${esc(named(topic.name))}</h2><div class="cards">${skills
            .map(
              (
                s,
              ) => `<article class="card"><h3>${esc(titleOf(s))}</h3><p>${esc(blurbOf(s))}</p>${meters[s.id] && meters[s.id].stage !== "new" ? meterMini(meters[s.id]) : ""}
          <button type="button" class="btn btn-secondary" data-skill="${esc(s.id)}" aria-label="${esc(`${tr("Start")}: ${titleOf(s)}`)}">${esc(tr("Start"))}</button></article>`,
            )
            .join("")}</div></section>`,
      )
      .join("");
    if (html) {
      results.innerHTML = html;
    } else {
      const otherHits = words.length
        ? GRADES.filter((g) => g.grade !== grade).flatMap((g) => {
            const gTopics = topicsFor(g.grade);
            const gEntries = gTopics.flatMap((topic) => topic.skills.map((s) => ({ text: textOf(topic, s), topicId: topic.id })));
            const gMatcher = skillMatcher(words, gEntries);
            return gTopics.flatMap((topic) =>
              topic.skills
                .filter((s) => gMatcher.matches(textOf(topic, s), topic.id))
                .map((s) => ({ grade: g.grade, skill: s })),
            );
          }).slice(0, 6)
        : [];
      results.innerHTML = `<div class="empty-state">
        <p class="empty">${esc(tr(filter === "all" ? "No skills match that search in this grade." : "No skills match that search and filter."))}</p>
        ${query.trim() ? `<button type="button" class="btn btn-secondary btn-sm" data-clear-search>${esc(tr("Clear search"))}</button>` : ""}
        ${otherHits.length ? `<section class="strand"><h2>${esc(tr("Found in other grades"))}</h2><div class="cards">${otherHits.map(({ grade: og, skill: s }) => `<article class="card"><span class="eyebrow">${esc(gradeName(og))}</span><h3>${esc(titleOf({ ...s, grade: og }))}</h3><p>${esc(blurbOf({ ...s, grade: og }))}</p><a class="btn btn-secondary" href="${skillPath(og, s.id)}" data-skill-link="${og}:${esc(s.id)}">${esc(tr("Start"))}</a></article>`).join("")}</div></section>` : ""}
      </div>`;
      results.querySelector("[data-clear-search]")?.addEventListener("click", () => {
        const searchInput = app.querySelector("[data-search]");
        query = "";
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        draw();
      });
    }
    results
      .querySelectorAll("[data-skill]")
      .forEach((b) =>
        b.addEventListener("click", () =>
          openSkill({ ...getSkill(grade, b.dataset.skill), grade }),
        ),
      );
  };
  app.querySelector("[data-search]").addEventListener("input", (e) => {
    query = e.target.value;
    draw();
  });
  app.querySelectorAll("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      filter = b.dataset.filter;
      app
        .querySelectorAll("[data-filter]")
        .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      draw();
      live(`${tr(b.textContent.replace(/\d+$/, "").trim())}`);
    }),
  );
  bindGrades(() => route("library"));
  draw();
}

function progress() {
  if (grade === null) return route("library");
  const s = progressSummary(grade);
  const meters = skillMeters(grade);
  const masteryRows = masteryForGrade(grade);
  const list = (rows) =>
    `<ul class="plist">${rows.map(({ skill }) => `<li><a href="?grade=${grade}&skill=${esc(skill.id)}&stage=practice">${esc(titleOf(skill))}</a> ${meterMini(meters[skill.id])}</li>`).join("")}</ul>`;
  const next = topicsFor(grade)
    .flatMap((t) => t.skills)
    .find((sk) => !s.practiced.some((r) => r.skill.id === sk.id));
  app.innerHTML = `<section class="progress"><p class="eyebrow">${esc(gradeName(grade))}</p><h1 tabindex="-1">${esc(tr("My Progress"))}</h1>
    ${s.practiced.length ? `<div class="progress-stats">
      <div class="stat-pill"><strong>${s.remembered.length}</strong><span>${esc(tr("Skills remembered"))}</span></div>
      <div class="stat-pill"><strong>${s.improving.length}</strong><span>${esc(tr("In progress"))}</span></div>
    </div>` : `<p class="lead">${esc(tr("Nothing practiced yet in this grade. Pick a skill to begin."))}</p>`}
    ${s.remembered.length ? `<div class="panel"><h2>${esc(tr("Remembered on my own"))}</h2>${list(s.remembered)}</div>` : ""}
    ${s.improving.length ? `<div class="panel"><h2>${esc(tr("What I am getting stronger at"))}</h2>${list(s.improving)}</div>` : ""}
    <details class="panel"><summary>${esc(tr("Three-part fluency evidence"))}</summary>
      <p class="note">${esc(tr("This evidence uses independent first tries in Practice it and the full Fluency Lab. Older activity and other modes are not included. Strategy choices are the learner’s reflection."))}</p>
      ${masteryRows.length ? `<ul class="plist">${masteryRows.map(({ skill, summary }) => `<li><strong>${esc(titleFor(skill))}</strong><ul class="evidence-list">
        <li>${esc(tr("Accuracy"))}: ${esc(tr(summary.dimensions.accuracy ? "Evidence threshold reached" : "Building evidence"))} (${summary.evidence.independentSessions} ${esc(tr(summary.evidence.independentSessions === 1 ? "independent session" : "independent sessions"))})</li>
        <li>${esc(tr("Strategy flexibility"))}: ${esc(tr(summary.dimensions.flexibility ? "Evidence threshold reached" : "Building evidence"))} (${summary.evidence.explainedStrategies} ${esc(tr("strategies named"))})</li>
        <li>${esc(tr("Helpful strategies"))}: ${esc(tr(summary.dimensions.efficiency ? "Evidence threshold reached" : "Building evidence"))} (${summary.evidence.helpfulStrategySessions} ${esc(tr("sessions where a strategy helped"))}; ${esc(tr(summary.privateMetrics.hintsTrend === "increasing" ? "hint use is rising" : "hint use is not rising"))})</li>
      </ul></li>`).join("")}</ul>` : `<p>${esc(tr("Answer a practice problem to begin collecting this evidence."))}</p>`}
      <p class="note">${esc(tr("Response time is not shown or used to rank learners."))}</p>
    </details>
    <div class="panel"><h2>${esc(tr("What I can try next"))}</h2><ul class="plist">
      ${s.refresh
        .slice(0, 2)
        .map(
          ({ skill }) =>
            `<li><a href="?grade=${grade}&skill=${esc(skill.id)}&stage=practice">${esc(tr("Time for a quick refresh"))}: ${esc(titleOf(skill))}</a></li>`,
        )
        .join("")}
      ${next ? `<li><a href="?grade=${grade}&skill=${esc(next.id)}">${esc(titleOf(next))}</a></li>` : ""}
      ${s.openMistakes ? `<li><a href="lab.html?grade=${grade}&view=notebook">${esc(tr("Mistakes to fix"))}: ${s.openMistakes}</a></li>` : ""}
      <li><a href="${ROOT}four-operations/?grade=${grade === 0 ? "k" : grade}">${lang() === "es" ? "4 operaciones: aprender, practicar y repasar" : "4 Operations: learn, practice and review"}</a></li>
    </ul></div></section>`;
}

// Comfort settings stay in the learner shell; adult destinations have their own page.
function more(focusLearner = false) {
  const dlg = document.getElementById("more");
  const { ids, active } = activeProfile();
  const p = prefs();
  const toggle = (name, label, on) =>
    `<label class="toggle"><input type="checkbox" data-pref="${name}" ${on ? "checked" : ""}/> <span>${esc(tr(label))}</span></label>`;
  const learnerOptions = PROFILE_NAMES.map(
    (name, id) =>
      `<option value="${id}" ${id === active ? "selected" : ""}>${esc(ids.includes(id) ? name : `${name} (${tr("new")})`)}</option>`,
  ).join("");
  dlg.querySelector("[data-more-body]").innerHTML = `
    <h2 id="more-title">${esc(tr("Comfort"))}</h2>
    <div class="settings">
      ${toggle("largeText", "Larger text", p.largeText)}
      ${toggle("readingFont", "Reading font", p.readingFont)}
      ${toggle("reduceMotion", "Reduce motion", p.reduceMotion)}
      ${speechSupported() ? toggle("readAloud", "Read aloud", readAloudOn(grade ?? 3)) : ""}
      <label class="field"><span>${esc(tr("Learner on this device"))}</span>
        <select data-learner>${learnerOptions}</select></label>
      <p class="note">${esc(tr("Each learner keeps their own grade and progress on this device."))}</p>
      <p><a href="lab.html?${grade === null ? "" : `grade=${grade}&`}view=progress">${esc(tr("Back up or restore progress"))}</a></p>
    </div>`;
  dlg.querySelectorAll("[data-pref]").forEach((input) =>
    input.addEventListener("change", () => {
      if (input.dataset.pref === "readAloud") setReadAloud(input.checked, grade ?? 3);
      else setPref(input.dataset.pref, input.checked);
      live(`${input.parentElement.textContent.trim()}: ${tr(input.checked ? "On" : "Off")}`);
    }),
  );
  dlg.querySelector("[data-learner]").addEventListener("change", (e) => {
    if (!selectLearner(Number(e.target.value))) return;
    // A learner owns their grade, progress and settings, so the app starts again from their home screen.
    location.assign(location.pathname);
  });
  dlg.showModal();
  if (focusLearner) dlg.querySelector("[data-learner]").focus();
}
const speechSupported = () => "speechSynthesis" in window;

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-skill-link]");
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
    const [g, id] = link.dataset.skillLink.split(":");
    const skill = getSkill(Number(g), id);
    if (skill) {
      event.preventDefault();
      if (Number(g) !== grade) setGrade(Number(g));
      return openSkill({ ...skill, grade: Number(g) }, link.hasAttribute("data-review-link") ? "practice" : "see");
    }
  }
  const go = event.target.closest("[data-go]");
  if (go) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    route(go.dataset.go, { push: true });
  }
});
document
  .getElementById("brand")
  .addEventListener("click", (e) => (e.preventDefault(), route("home", { push: true })));
document.getElementById("more-btn").addEventListener("click", () => more());
document.getElementById("learner-btn").addEventListener("click", () => more(true));
// The language button re-draws where the learner is: the skill and step (or the library / progress view) live in the
// address bar, which the views keep current, so it is read again rather than the copy taken when the page loaded.
document.getElementById("lang-btn").addEventListener("click", () => {
  toggleLang();
  boot(new URLSearchParams(location.search));
});

function boot(source = params) {
  if (forwardToLab) return;
  const path = parsePath(location.pathname);
  if (path?.grade !== undefined) setGrade(path.grade);
  const pathSkill = path?.view === "skill" ? getSkill(path.grade, path.skillId) : null;
  if (pathSkill)
    return openSkill({ ...pathSkill, grade: path.grade }, stageFromParam(source.get("stage")), false);
  const skill = grade !== null && source.get("skill") ? getSkill(grade, source.get("skill")) : null;
  const view = path?.view || source.get("view");
  if (skill) {
    const stage =
      source.get("start") === "practice" ? "practice" : stageFromParam(source.get("stage"));
    params.delete("skill");
    return openSkill({ ...skill, grade }, stage, false);
  }
  route(path?.view || SHELL_VIEWS[view] || "home");
}
boot();
window.addEventListener("popstate", () => boot(new URLSearchParams(location.search)));
