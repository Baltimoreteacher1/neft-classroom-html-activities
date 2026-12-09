// WIDA Practice in Every Class — shell: routing, class picker, unit list, unit page, activity frame.
// URL state: ?class=g6-math&unit=g6-math-u1&d=listening&a=0  (each part optional). Data: ./data/<class>.json.

import { PLAYERS, TYPE_NOTE } from "./wida-acts.js";
import {
  DOMAINS,
  LEVELS,
  LEVEL_KEY,
  announce,
  domainIcon,
  h,
  icon,
  isDone,
  listenButton,
  markDone,
  stopSpeaking,
  store,
  unitProgress,
} from "./wida-core.js";

const app = document.getElementById("wdApp");
const BASE = "/bcpss-teachers/wida/";
const GRADES = ["K", "1", "2", "3", "4", "5", "6", "7", "8"];
const SUBJECT_CLASS = { ELA: "subj-ela", Math: "subj-math", Science: "subj-sci", "Social Studies": "subj-ss" };
const DOMAIN_LINE = {
  listening: "Hear the unit’s words and ideas",
  speaking: "Talk about the unit with a partner",
  reading: "Read and prove it with the text",
  writing: "Build sentences, then write",
};

let classes = null;
const packs = new Map();
let cleanup = null;
let level = store.get("level", "3_4");
if (!LEVELS.some((l) => l.id === level)) level = "3_4";
// A teacher link may carry the support level chosen in the Teacher Studio (?level=1_2). It becomes the
// device's level once, and is not carried into the page's own links.
{
  const fromLink = new URLSearchParams(location.search).get("level");
  if (LEVELS.some((l) => l.id === fromLink)) {
    level = fromLink;
    store.set("level", level);
  }
}

const gradeLabel = (g) => (g === "K" ? "Kindergarten" : `Grade ${g}`);
const gradeShort = (g) => (g === "K" ? "K" : `Grade ${g}`);

// ------------------------------------------------------------------------------------------------ routing

function readState() {
  const q = new URLSearchParams(location.search);
  return { cls: q.get("class") || "", unit: q.get("unit") || "", d: q.get("d") || "", a: q.get("a") };
}
function urlFor({ cls, unit, d, a } = {}) {
  const q = new URLSearchParams();
  if (cls) q.set("class", cls);
  if (unit) q.set("unit", unit);
  if (d) q.set("d", d);
  if (a != null && a !== "") q.set("a", String(a));
  const s = q.toString();
  return s ? `${BASE}?${s}` : BASE;
}
function go(state, { replace = false } = {}) {
  const url = urlFor(state);
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  render({ focus: true });
}
/** Links are real links (open in new tab, copy, share); a plain click routes in place. */
function link(state, attrs, ...children) {
  const a = h("a", { ...attrs, href: urlFor(state) }, ...children);
  a.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(state);
  });
  return a;
}
window.addEventListener("popstate", () => render({ focus: true }));

// ------------------------------------------------------------------------------------------------ data

async function getJson(url) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}
async function loadClasses() {
  if (!classes) classes = (await getJson(`${BASE}data/classes.json`)).classes;
  return classes;
}
async function loadPack(id) {
  if (!/^g[k1-8]-(ela|math|sci|ss)$/.test(id)) throw new Error("Unknown class");
  if (!packs.has(id)) packs.set(id, getJson(`${BASE}data/${id}.json`));
  return packs.get(id);
}

// ------------------------------------------------------------------------------------------------ pieces

function crumbs(items) {
  const nav = h("nav", { class: "wd-hero__crumbs", "aria-label": "Where you are" });
  items.forEach((it, k) => {
    if (k) nav.append(h("span", { "aria-hidden": "true" }, "›"));
    nav.append(it.state ? link(it.state, {}, it.label) : h("span", { "aria-current": "page" }, it.label));
  });
  return nav;
}
function hero({ kicker, title, accent, lead, crumbItems, side, cls = "" }) {
  return h(
    "section",
    { class: `wd-hero ${cls}` },
    h(
      "div",
      { class: "wd-hero__inner" },
      h(
        "div",
        {},
        crumbItems ? crumbs(crumbItems) : null,
        kicker ? h("p", { class: "wd-kicker" }, kicker) : null,
        h("h1", { tabindex: "-1", id: "wdTitle" }, title, accent ? [" ", h("em", {}, accent)] : null),
        lead ? h("p", { class: "wd-lead" }, lead) : null,
      ),
      side || null,
    ),
  );
}
function domainKey() {
  return h(
    "div",
    { class: "wd-domain-key" },
    h(
      "ul",
      { style: "display:contents" },
      DOMAINS.map((d) => h("li", {}, domainIcon(d.id), h("div", {}, h("strong", {}, d.name), h("small", {}, d.blurb)))),
    ),
  );
}
function dots(unit) {
  const p = unitProgress(unit);
  return h(
    "span",
    { class: "wd-dots", role: "img", "aria-label": `${p.done} of ${p.total} activities done` },
    DOMAINS.map((d) => {
      const dp = p.domains[d.id];
      return h("i", { class: dp.total && dp.done === dp.total ? `on-${d.id}` : "", title: `${d.name}: ${dp.done}/${dp.total}` });
    }),
  );
}
function levelSwitch() {
  const fs = h(
    "fieldset",
    { class: "wd-level" },
    h("legend", {}, "English level (WIDA)"),
    h(
      "div",
      { class: "wd-level__opts" },
      LEVELS.map((l) => {
        const input = h("input", { type: "radio", name: "wdLevel", value: l.id, checked: l.id === level });
        input.addEventListener("change", () => {
          level = l.id;
          store.set("level", level);
          announce(`${l.label} selected.`);
          render({ focus: false });
          document.querySelector(`input[name="wdLevel"][value="${l.id}"]`)?.focus();
        });
        return h("label", {}, input, h("span", {}, l.label.replace("Levels ", ""), h("small", {}, l.note)));
      }),
    ),
  );
  return fs;
}

// ------------------------------------------------------------------------------------------------ views

function viewHome() {
  document.title = "WIDA Practice in Every Class — The Language Page";
  let grade = store.get("grade", "");
  const grid = h("div", { class: "wd-classes", id: "wdClassGrid" });
  const status = h("p", { class: "wd-sub" });
  const buttons = GRADES.map((g) =>
    h("button", { type: "button", class: "wd-grade", "aria-pressed": String(g === grade), "aria-label": gradeLabel(g) }, g),
  );
  function draw() {
    buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(GRADES[k] === grade)));
    grid.replaceChildren();
    if (!grade) {
      status.textContent = "Choose a grade to see its four content classes.";
      return;
    }
    const list = classes.filter((c) => c.grade === grade);
    status.textContent = `${gradeLabel(grade)}: ${list.length} classes, ${list.reduce((n, c) => n + c.units.length, 0)} units. Each unit has Listening, Speaking, Reading and Writing practice.`;
    for (const c of list)
      grid.append(
        link(
          { cls: c.id },
          { class: `wd-class ${SUBJECT_CLASS[c.subject] || ""}` },
          h("span", { class: "wd-class__subj" }, c.subject),
          h("span", { class: "wd-class__curr" }, `${c.curriculum} · ${gradeShort(c.grade)}`),
          h(
            "span",
            { class: "wd-row", style: "gap:6px" },
            DOMAINS.map((d) => h("span", { class: `wd-ico wd-ico--${d.id}`, style: "width:30px;height:30px;border-radius:9px", title: d.name }, icon(d.id))),
          ),
          h("span", { class: "wd-class__meta" }, h("span", {}, `${c.units.length} units · ${c.units.length * 12} activities`), h("span", { class: "wd-class__go" }, "Open ", "→")),
        ),
      );
  }
  buttons.forEach((b, k) =>
    b.addEventListener("click", () => {
      grade = GRADES[k];
      store.set("grade", grade);
      draw();
      announce(`${gradeLabel(grade)} classes shown.`);
    }),
  );
  draw();
  return [
    hero({
      kicker: "BCPSS K–8 · Content + Language",
      title: "WIDA practice in",
      accent: "every class",
      lead: "Listening, Speaking, Reading and Writing practice built from the unit each content class is teaching right now: ELA, Math, Science and Social Studies.",
      side: domainKey(),
    }),
    h(
      "div",
      { class: "wd-wrap" },
      h(
        "section",
        { class: "wd-section", "aria-labelledby": "wdPickGrade" },
        h("p", { class: "wd-step" }, h("b", {}, "Step 1"), h("span", { id: "wdPickGrade" }, "Choose a grade")),
        h("div", { class: "wd-grades", role: "group", "aria-labelledby": "wdPickGrade" }, buttons),
      ),
      h(
        "section",
        { class: "wd-section", "aria-labelledby": "wdPickClass" },
        h("p", { class: "wd-step" }, h("b", {}, "Step 2"), h("span", { id: "wdPickClass" }, "Choose the class")),
        status,
        grid,
      ),
      howItWorks(),
    ),
  ];
}

function howItWorks() {
  const item = (n, title, text) =>
    h("li", { class: "wd-card", style: "list-style:none" }, h("p", { class: "wd-label" }, `${n}`), h("h3", { class: "wd-h2", style: "font-size:1.1rem" }, title), h("p", { style: "margin:0;color:var(--muted)" }, text));
  return h(
    "section",
    { class: "wd-section", "aria-labelledby": "wdHow" },
    h("h2", { class: "wd-h2", id: "wdHow" }, "How teachers use it"),
    h(
      "ul",
      { class: "wd-classes", style: "padding:0;margin:12px 0 0" },
      item("Before the lesson", "Pre-teach the words", "Hear It, Find It and True or Not True give students the unit’s key words before they meet them in class."),
      item("During the unit", "Talk, read and prove", "Partner talk cards, an info gap and a leveled passage with proof sentences fit a station or a small group."),
      item("After the lesson", "Write about it", "Sentence building and a short written answer with a word bank and a live checklist."),
      item("Any time", "Set the level", "Choose WIDA levels 1–2, 3–4 or 5–6. Passages, starters and support change to match."),
    ),
  );
}

async function viewClass(state) {
  const pack = await loadPack(state.cls);
  document.title = `${gradeShort(pack.grade)} ${pack.subject} · WIDA Practice — The Language Page`;
  const units = pack.units.map((u) => {
    const p = unitProgress(u);
    return link(
      { cls: pack.id, unit: u.id },
      { class: "wd-unit" },
      h("span", { class: "wd-unit__num", "aria-hidden": "true" }, h("span", {}, h("small", {}, "Unit"), u.number)),
      h(
        "span",
        {},
        h("span", { class: "wd-unit__title", style: "display:block" }, h("span", { class: "wd-sr" }, `Unit ${u.number}: `), u.title),
        h("span", { class: "wd-unit__sum", style: "display:-webkit-box" }, u.summary),
        h(
          "span",
          { class: "wd-unit__foot" },
          u.klu ? h("span", { class: "wd-chip" }, `Language: ${u.klu}`) : h("span"),
          h("span", { class: "wd-row", style: "gap:8px;font-size:.84rem;color:var(--muted)" }, `${p.done}/${p.total}`, dots(u)),
        ),
      ),
    );
  });
  return [
    hero({
      crumbItems: [{ label: "WIDA Practice", state: {} }, { label: `${gradeShort(pack.grade)} ${pack.subject}` }],
      kicker: `${pack.curriculum} · ${pack.units.length} units`,
      title: `${gradeLabel(pack.grade)}`,
      accent: pack.subject,
      lead: "Choose the unit your class is in. Every unit has three activities for each WIDA domain.",
      side: domainKey(),
    }),
    h(
      "div",
      { class: "wd-wrap" },
      h("section", { class: "wd-section", "aria-labelledby": "wdUnitsH" }, h("h2", { class: "wd-h2", id: "wdUnitsH" }, "Units"), h("p", { class: "wd-sub" }, "The dots fill in as Listening, Speaking, Reading and Writing are finished on this device."), h("div", { class: "wd-units" }, units)),
      h(
        "p",
        { class: "wd-sub", style: "margin-top:24px" },
        "Teaching this unit? The ",
        h("a", { href: `/bcpss-teachers/?unit=${encodeURIComponent(pack.units[0].id)}` }, "Teacher Studio"),
        " has the full lesson-by-lesson language plan, and the ",
        h("a", { href: `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(pack.units[0].id)}` }, "Language Studio"),
        " has more games for every unit.",
      ),
    ),
  ];
}

async function viewUnit(state) {
  const pack = await loadPack(state.cls);
  const unit = pack.units.find((u) => u.id === state.unit);
  if (!unit) return viewClass({ cls: pack.id });
  document.title = `Unit ${unit.number}: ${unit.title} · WIDA Practice — The Language Page`;
  const cards = DOMAINS.map((d) => {
    const acts = unit.domains[d.id] || [];
    const doneCount = acts.filter((_, i) => isDone(unit.id, d.id, i)).length;
    return h(
      "section",
      { class: `wd-domain wd-domain--${d.id}`, "aria-labelledby": `wdD-${d.id}` },
      h(
        "div",
        { class: "wd-domain__head" },
        domainIcon(d.id),
        h("div", {}, h("h3", { id: `wdD-${d.id}` }, d.name), h("p", {}, DOMAIN_LINE[d.id])),
        h("span", { class: "wd-domain__count" }, `${doneCount}/${acts.length}`),
      ),
      h(
        "ul",
        { class: "wd-acts" },
        acts.map((a, i) => {
          const done = isDone(unit.id, d.id, i);
          return h(
            "li",
            {},
            link(
              { cls: pack.id, unit: unit.id, d: d.id, a: i },
              { class: `wd-act${done ? " is-done" : ""}` },
              h("span", { class: "wd-act__n", "aria-hidden": "true" }, done ? "✓" : i + 1),
              h("span", { class: "wd-act__t" }, a.title, h("small", {}, TYPE_NOTE[a.type] || ""), done ? h("span", { class: "wd-sr" }, " (done)") : null),
              h("span", { class: "wd-act__arrow", "aria-hidden": "true" }, "→"),
            ),
          );
        }),
      ),
    );
  });

  const wordDetail = h("div", { "aria-live": "polite" });
  const words = h(
    "ul",
    { class: "wd-words" },
    unit.vocab.map((v) => {
      const b = h("button", { type: "button", class: "wd-word", "aria-expanded": "false" }, v.icon ? h("span", { "aria-hidden": "true" }, v.icon) : null, h("b", {}, v.term), v.es ? h("i", { lang: "es" }, v.es) : null);
      b.addEventListener("click", () => {
        for (const x of words.querySelectorAll(".wd-word")) x.setAttribute("aria-expanded", "false");
        b.setAttribute("aria-expanded", "true");
        wordDetail.replaceChildren(
          h(
            "div",
            { class: "wd-word-detail" },
            h("div", { class: "wd-row wd-row--between" }, h("strong", { style: "font-size:1.1rem;color:var(--navy)" }, `${v.icon ? `${v.icon} ` : ""}${v.term}`), listenButton(() => `${v.term}. ${v.def}. ${v.example}`, { label: "Listen", level })),
            h("p", {}, h("b", {}, "Means: "), v.def),
            h("p", {}, h("b", {}, "Example: "), v.example),
            v.es ? h("p", {}, h("b", {}, "Spanish: "), h("span", { lang: "es" }, v.es)) : null,
          ),
        );
      });
      return h("li", {}, b);
    }),
  );

  const t = unit.teacher || {};
  const teacher = h(
    "details",
    { class: "wd-teacher" },
    h("summary", {}, "Teacher notes: language goals, watch-outs and exit ticket"),
    h(
      "div",
      { class: "wd-teacher__body" },
      h(
        "div",
        {},
        h("h4", {}, "Language goal"),
        h("p", {}, unit.canDo?.language || ""),
        unit.klu ? h("p", {}, h("b", {}, "WIDA Key Language Use: "), unit.klu) : null,
        h("h4", { style: "margin-top:12px" }, "Starters at this level"),
        h("ul", {}, (unit.frames?.[LEVEL_KEY[level]] || []).map((f) => h("li", {}, f.replace(/\[([^\]]+)\]/g, "___")))),
        unit.standards?.length ? h("p", { style: "margin-top:12px" }, h("b", {}, "Content standards: "), unit.standards.join(", ")) : null,
      ),
      h(
        "div",
        {},
        t.watchouts?.length ? [h("h4", {}, "Watch for"), h("ul", {}, t.watchouts.map((w) => h("li", {}, h("b", {}, `${w.group}: `), `${w.issue} `, h("em", {}, w.fix))))] : null,
        t.misconception ? [h("h4", { style: "margin-top:12px" }, "Common mix-up"), h("p", {}, t.misconception.pattern), h("p", {}, h("em", {}, t.misconception.redirect || ""))] : null,
        t.exitTicket ? [h("h4", { style: "margin-top:12px" }, "Exit ticket"), h("p", {}, t.exitTicket.prompt), t.exitTicket.frame ? h("p", {}, h("em", {}, t.exitTicket.frame)) : null] : null,
      ),
    ),
  );

  return [
    hero({
      crumbItems: [
        { label: "WIDA Practice", state: {} },
        { label: `${gradeShort(pack.grade)} ${pack.subject}`, state: { cls: pack.id } },
        { label: `Unit ${unit.number}` },
      ],
      kicker: `${gradeShort(pack.grade)} ${pack.subject} · ${pack.curriculum} · Unit ${unit.number}`,
      title: unit.title,
      lead: unit.summary,
    }),
    h(
      "div",
      { class: "wd-wrap" },
      h(
        "div",
        { class: "wd-unit-head", style: "margin-top:-18px;position:relative;z-index:2" },
        h(
          "div",
          {},
          h("p", { class: "wd-eq" }, h("small", {}, "Big question"), unit.question),
          h("ul", { class: "wd-cando" }, h("li", {}, h("b", {}, "I can "), (unit.canDo?.content || "").replace(/^I can\s*/i, "")), h("li", {}, h("b", {}, "I can "), (unit.canDo?.language || "").replace(/^I can\s*/i, ""))),
        ),
        levelSwitch(),
      ),
      h("div", { class: "wd-domains" }, cards),
      h("section", { class: "wd-section", "aria-labelledby": "wdWordsH" }, h("h2", { class: "wd-h2", id: "wdWordsH", style: "font-size:1.2rem" }, "Unit words"), h("p", { class: "wd-sub", style: "margin:0" }, "Tap a word to hear it and see what it means."), words, wordDetail),
      teacher,
    ),
  ];
}

async function viewActivity(state) {
  const pack = await loadPack(state.cls);
  const unit = pack.units.find((u) => u.id === state.unit);
  const domain = DOMAINS.find((d) => d.id === state.d);
  const idx = Number(state.a);
  const acts = unit?.domains?.[state.d] || [];
  const act = acts[idx];
  if (!unit || !domain || !act || !PLAYERS[act.type]) return viewUnit({ cls: pack.id, unit: state.unit });
  document.title = `${act.title} · ${domain.name} · Unit ${unit.number} — The Language Page`;

  const stage = h("div", { class: "wd-card" });
  const support = act.support?.[LEVEL_KEY[level]];
  const host = h("div");
  const nextState = (() => {
    if (idx + 1 < acts.length) return { cls: pack.id, unit: unit.id, d: domain.id, a: idx + 1 };
    const di = DOMAINS.findIndex((d) => d.id === domain.id);
    const nd = DOMAINS[di + 1];
    return nd ? { cls: pack.id, unit: unit.id, d: nd.id, a: 0 } : { cls: pack.id, unit: unit.id };
  })();
  const nextLabel = nextState.d ? (nextState.d === domain.id ? "Next activity" : `Next: ${DOMAINS.find((d) => d.id === nextState.d).name}`) : "Back to the unit";

  function finish(message) {
    markDone(unit.id, domain.id, idx);
    stopSpeaking();
    cleanup?.();
    cleanup = null;
    const again = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("redo"), h("span", {}, "Do it again"));
    again.addEventListener("click", () => render({ focus: true }));
    stage.replaceChildren(
      h(
        "div",
        { class: "wd-done" },
        h("div", { class: "wd-done__badge wd-pop" }, icon("check")),
        h("h2", { tabindex: "-1", id: "wdDoneH" }, "Activity complete"),
        h("p", {}, message || `${domain.name} practice done for this unit.`),
        h(
          "div",
          { class: "wd-row", style: "justify-content:center" },
          link({ cls: pack.id, unit: unit.id }, { class: "wd-btn wd-btn--ghost" }, icon("arrowL"), h("span", {}, "Unit page")),
          again,
          link(nextState, { class: "wd-btn wd-btn--primary" }, h("span", {}, nextLabel), icon("arrowR")),
        ),
      ),
    );
    document.getElementById("wdDoneH")?.focus();
    announce("Activity complete.");
  }

  stage.append(
    h(
      "div",
      { class: "wd-row wd-row--between", style: "margin-bottom:14px;align-items:flex-end" },
      support ? h("p", { class: "wd-support", style: "margin:0;flex:1 1 300px" }, h("b", {}, `Levels ${level.replace("_", "–")}:`), h("span", {}, support)) : h("span"),
      levelSwitch(),
    ),
    host,
  );
  const ctx = { level, unit, finish };
  queueMicrotask(() => {
    cleanup = PLAYERS[act.type](host, act, ctx) || null;
  });

  const listKey = h(
    "ol",
    { class: "wd-row", style: "list-style:none;padding:0;margin:14px 0 0;gap:6px" },
    acts.map((a, i) =>
      h(
        "li",
        {},
        i === idx
          ? h("span", { class: "wd-chip", "aria-current": "step" }, `${i + 1}. ${a.title}`)
          : link({ cls: pack.id, unit: unit.id, d: domain.id, a: i }, { class: "wd-chip wd-chip--plain", style: "text-decoration:none" }, `${i + 1}. ${a.title}${isDone(unit.id, domain.id, i) ? " ✓" : ""}`),
      ),
    ),
  );

  return [
    hero({
      cls: "wd-act-hero",
      crumbItems: [
        { label: "WIDA Practice", state: {} },
        { label: `${gradeShort(pack.grade)} ${pack.subject}`, state: { cls: pack.id } },
        { label: `Unit ${unit.number}: ${unit.title}`, state: { cls: pack.id, unit: unit.id } },
        { label: domain.name },
      ],
      kicker: null,
      title: act.title,
      lead: act.mission,
      side: h("div", {}, h("span", { class: `wd-pill wd-pill--${domain.id}` }, icon(domain.id), `${domain.name} · ${idx + 1} of ${acts.length}`), listKey),
    }),
    h("div", { class: "wd-stage" }, stage, act.tip ? h("details", { class: "wd-teacher", style: "margin-top:14px" }, h("summary", {}, "Teacher tip"), h("div", { style: "padding:0 18px 16px" }, h("p", { style: "margin:0" }, act.tip))) : null),
  ];
}

// ------------------------------------------------------------------------------------------------ render

let renderToken = 0;
async function render({ focus = false } = {}) {
  const token = ++renderToken;
  stopSpeaking();
  cleanup?.();
  cleanup = null;
  const state = readState();
  app.setAttribute("aria-busy", "true");
  try {
    await loadClasses();
    let nodes;
    if (state.cls && state.unit && state.d && state.a != null) nodes = await viewActivity(state);
    else if (state.cls && state.unit) nodes = await viewUnit(state);
    else if (state.cls) nodes = await viewClass(state);
    else nodes = viewHome();
    if (token !== renderToken) return;
    app.replaceChildren(...[nodes].flat());
  } catch (err) {
    if (token !== renderToken) return;
    app.replaceChildren(
      h(
        "div",
        { class: "wd-error", role: "alert" },
        h("strong", {}, "This practice could not load. "),
        String(err?.message || err),
        " ",
        h("a", { href: BASE }, "Start again"),
      ),
    );
  }
  app.setAttribute("aria-busy", "false");
  if (focus) {
    window.scrollTo(0, 0);
    document.getElementById("wdTitle")?.focus({ preventScroll: true });
  }
}

render();
