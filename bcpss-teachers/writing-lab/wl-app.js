// BCPSS Writing Lab — shell: load the unit, overview, level switch, the TWR path stepper and printables.
// URL: /bcpss-teachers/writing-lab/?unit=<unitId>&level=<l1_2|l3_4|l5_6>&step=<key>
import { LEVELS, gradeBand, reducedMotion, stopSpeaking } from "../language-studio/studio-core.js";
import { MOVES } from "./wl-coach.js";
import { analyze } from "./wl-coach-ui.js";
import {
  LEVEL_INFO,
  announce,
  byLevel,
  flush,
  get,
  h,
  isDone,
  loadState,
  stepLessonBanner,
  wl,
  wordHelp,
} from "./wl-core.js";
import { heroLessons, lessonsCard, stepLessonShort } from "./wl-lessons.js";
import { customParam, customizeView, initCustom } from "./wl-custom.js";
import { STEP_ES } from "./wl-guide-content.js";
import {
  clearFresh,
  criteria,
  howItWorks,
  learnCard,
  levelGuide,
  teacherPlan,
} from "./wl-guide.js";
import { hubView } from "./wl-hub.js";
import { bi, toolbar } from "./wl-lang.js";
import { openSaveDialog, printFab, stepSave, topSaveCard } from "./wl-save.js";
import { stepBBS, stepExpand, stepNotes } from "./wl-steps-a.js";
import { stepAppositives, stepFragments, stepSubordinate } from "./wl-steps-b.js";
import { exportHref, workDownloads } from "./wl-export.js";
import { reviseDone, stepDraft, stepMPO, stepPlan, stepRevise } from "./wl-steps-c.js";
import { mpoCounter, stepCounter, stepOral } from "./wl-steps-d.js";
import { stepPicture } from "./wl-steps-pic.js";
import { stepAudience } from "./wl-steps-e.js";
import { stepGym, stepMentor } from "./wl-steps-f.js";
import { mentorSentenceLabEnabled } from "./wl-mentor-sentence.js";
import { sentenceGymEnabled } from "./wl-sentence-gym.js";
import { stopVoice } from "./wl-voice.js";
import { TALK_STEPS, talkApplies } from "../../shared/bcpss/writing-talk.js";

/** The first Writing Revolution sentence strategy (Because · But · So): where the unit-page TWR buttons land. */
const TWR_STEP = "bbs";

const STEPS = [
  {
    key: "audience",
    title: "Choose Your Reader",
    strategy: "Purposeful writing",
    why: "Writers shape an explanation for the person who will read it.",
    run: stepAudience,
  },
  {
    key: "notes",
    title: "Read & Take Notes",
    strategy: "Note-taking",
    why: "Notes in key words help you remember ideas and write them in your own words.",
    run: stepNotes,
  },
  {
    key: "bbs",
    title: "Because · But · So",
    strategy: "Sentence power",
    why: "Three small words push you to explain reasons, problems and results.",
    run: stepBBS,
  },
  {
    key: "expand",
    title: "Stretch a Sentence",
    strategy: "Sentence expansion",
    why: "Question words turn a short sentence into a clear, detailed one.",
    run: stepExpand,
  },
  {
    key: "gym",
    title: "Sentence Gym",
    strategy: "Combining and expanding",
    why: "Combining two ideas and adding a reason and a unit makes a stronger sentence.",
    run: stepGym,
  },
  {
    key: "frag",
    title: "Sentence or Fragment?",
    strategy: "Complete sentences",
    why: "Every sentence needs a who or what and an action.",
    run: stepFragments,
  },
  {
    key: "appos",
    title: "Add an Appositive",
    strategy: "Appositives",
    why: "An appositive packs extra information about a noun into one sentence.",
    run: stepAppositives,
  },
  {
    key: "sub",
    title: "Start With a Clue Word",
    strategy: "Subordinating conjunctions",
    why: "Clue words like when and although show how ideas connect.",
    run: stepSubordinate,
  },
  {
    key: "mentor",
    title: "Mentor Sentence Lab",
    strategy: "Sentence structure",
    why: "Naming the parts of a mentor sentence shows how to build your own.",
    run: stepMentor,
  },
  {
    key: "plan",
    title: "Plan Your Paragraph",
    strategy: "Single-paragraph outline",
    why: "A plan in key words keeps your paragraph on topic.",
    run: stepPlan,
  },
  { key: "counter", ...TALK_STEPS.counter, run: stepCounter },
  { key: "pic", ...TALK_STEPS.pic, run: stepPicture },
  { key: "oral", ...TALK_STEPS.oral, run: stepOral },
  {
    key: "draft",
    title: "Write Your Draft",
    strategy: "Drafting",
    why: "Turn each note into a sentence and connect them with transitions.",
    run: stepDraft,
  },
  {
    key: "revise",
    title: "Revise & Publish",
    strategy: "Revising",
    why: "Good writers reread, check and improve before they share.",
    run: stepRevise,
  },
  {
    key: "mpo",
    title: "Go Further: Essay Plan",
    strategy: "Multi-paragraph outline",
    why: "Grow your paragraph into a short essay with a thesis and body paragraphs.",
    run: (root) => {
      stepMPO(root);
      if (talkApplies("counter", wl.w, wl.unit.grade)) mpoCounter(root);
    },
    optional: true,
  },
];
const stepEs = (k) => STEP_ES[k] || TALK_STEPS[k]?.es;
const GENRE = { explain: "Explain", argue: "Argue", inform: "Inform", narrate: "Narrate" };

const main = document.getElementById("wlMain");
const levelHost = document.getElementById("wlLevel");
const params = () => new URLSearchParams(location.search);

function steps() {
  return STEPS.filter((s) => {
    if (s.key === "mpo") return wl.w.mpo;
    if (s.key === "mentor") return mentorSentenceLabEnabled();
    if (s.key === "gym") return sentenceGymEnabled();
    return !TALK_STEPS[s.key] || talkApplies(s.key, wl.w, wl.unit.grade);
  });
}
function url(step) {
  const p = new URLSearchParams();
  p.set("unit", wl.unitId);
  p.set("level", wl.level);
  if (step) p.set("step", step);
  return `${location.pathname}?${p}`;
}
function go(step) {
  flush();
  clearFresh();
  document.body.classList.remove("wl-focus");
  stopSpeaking();
  stopVoice();
  history.pushState(null, "", url(step));
  render();
  window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
}
wl.rerender = () => render();

function setLevel(l) {
  if (l === wl.level) return;
  wl.level = l;
  wl.state.level = l;
  flush();
  history.replaceState(null, "", url(params().get("step")));
  renderLevels();
  announce(`${LEVEL_INFO[l].name} level selected.`);
  render();
}

function renderLevels() {
  levelHost.replaceChildren(
    ...LEVELS.map((l) =>
      h(
        "button",
        {
          type: "button",
          "aria-pressed": String(l === wl.level),
          title: `${LEVEL_INFO[l].name}: ${LEVEL_INFO[l].wida}`,
          "aria-label": `${LEVEL_INFO[l].name} (${LEVEL_INFO[l].wida})`,
          onclick: () => setLevel(l),
        },
        LEVEL_INFO[l].name,
      ),
    ),
  );
}

function printables() {
  const row = (label, sub, part) =>
    h(
      "li",
      { class: "wl-res" },
      h("div", null, h("strong", null, label), h("span", null, sub)),
      h(
        "div",
        { class: "wl-res__btns" },
        h(
          "a",
          {
            class: "st-btn st-btn--sm",
            href: exportHref(part, "pdf"),
            target: "_blank",
            rel: "noopener",
          },
          "PDF",
        ),
        h("a", { class: "st-btn st-btn--sm", href: exportHref(part, "docx") }, "Word"),
        h(
          "a",
          {
            class: "st-btn st-btn--ghost st-btn--sm",
            href: exportHref(part, "html"),
            target: "_blank",
            rel: "noopener",
          },
          "Web page",
        ),
      ),
    );
  return h(
    "section",
    { class: "wl-card wl-resources", "aria-labelledby": "wlRes" },
    h("h2", { id: "wlRes" }, "Print or download"),
    h(
      "ul",
      { class: "wl-res__list" },
      row(
        "Student writing packet",
        `${LEVEL_INFO[wl.level].name} level · every step on paper`,
        "writing",
      ),
      row("Teacher guide & answer key", "All three levels, models, answers, rubric", "writing-key"),
    ),
    h("h3", { class: "wl-sub" }, "Download what I wrote"),
    h(
      "p",
      { class: "wl-field__hint" },
      "Print your paragraph, plan and practice so far, or save them as a Word or PDF file.",
    ),
    workDownloads(reviseDone),
  );
}

/** Journey ring (steps visited) plus a snapshot of the paragraph so far, so a returning writer sees where they are. */
function journey() {
  const core = steps().filter((s) => !s.optional);
  const visited = core.filter((s) => isDone(s.key)).length;
  const pct = Math.round((visited / core.length) * 100);
  const text = String(get("draft").text || "").trim();
  const ring = h(
    "div",
    {
      class: "wl-ring",
      style: `--p:${pct}`,
      role: "img",
      "aria-label": `${visited} of ${core.length} steps visited`,
    },
    h("b", null, String(visited)),
    h("span", null, `of ${core.length}`),
  );
  const head = h(
    "div",
    { class: "wl-journey__head" },
    ring,
    h(
      "div",
      null,
      h("h2", { id: "wlJourney" }, text ? "My paragraph so far" : "Your writing journey"),
      h(
        "p",
        { class: "wl-field__hint" },
        visited === core.length
          ? "You walked the whole path. Revise any time and print your published piece."
          : visited
            ? "Pick up where you left off. Your work is saved on this device."
            : `${core.length} short steps take you from notes to a finished paragraph.`,
      ),
    ),
  );
  if (!text)
    return h("section", { class: "wl-card wl-journey", "aria-labelledby": "wlJourney" }, head);
  const a = analyze(text);
  const excerpt = text.length > 220 ? `${text.slice(0, 220).replace(/\s+\S*$/, "")}…` : text;
  return h(
    "section",
    { class: "wl-card wl-journey", "aria-labelledby": "wlJourney" },
    head,
    h("blockquote", { class: "wl-journey__quote" }, excerpt),
    h(
      "p",
      { class: "wl-journey__stats" },
      `${a.stats.words} words · ${a.stats.sentences} sentences · ${a.stats.vocab.length} unit words`,
    ),
    h(
      "ul",
      { class: "wl-moves", "aria-label": "Writing moves I used" },
      ...MOVES.map((m) =>
        h(
          "li",
          { class: a.moves[m.k] ? "is-on" : "" },
          h("span", { class: "wl-tick", "aria-hidden": "true" }, a.moves[m.k] ? "✓" : ""),
          m.label,
          h("span", { class: "st-sr" }, a.moves[m.k] ? " used" : " not yet"),
        ),
      ),
    ),
    h(
      "div",
      { class: "wl-publish" },
      h(
        "button",
        { type: "button", class: "st-btn st-btn--primary", onclick: () => go("draft") },
        "Keep writing →",
      ),
      h(
        "button",
        { type: "button", class: "st-btn", onclick: () => go("revise") },
        "Revise & publish",
      ),
    ),
  );
}

function overview() {
  const w = wl.w;
  const list = steps();
  const next = list.find((s) => !isDone(s.key) && !s.optional) || list[0];
  return h(
    "div",
    { class: "wl-home" },
    topSaveCard({
      doneChecks: reviseDone,
      onMore: () => openSaveDialog(saveContext()),
    }),
    h(
      "section",
      { class: "wl-hero" },
      h(
        "p",
        { class: "wl-eyebrow" },
        `${GENRE[w.genre]} writing · ${wl.unit.subject} · Grade ${wl.unit.grade}`,
      ),
      h("h1", null, w.title),
      h("p", { class: "wl-hero__unit" }, wl.unit.unit_title),
      heroLessons(),
      w.teacher_note
        ? h(
            "p",
            { class: "wl-note" },
            h("span", { class: "wl-note__k" }, "From your teacher"),
            w.teacher_note,
          )
        : null,
      h(
        "div",
        { class: "wl-prompt" },
        h("span", { class: "wl-prompt__k" }, `Your task · ${LEVEL_INFO[wl.level].name}`),
        h("p", null, byLevel(w.prompt)),
      ),
      get("pub").readerLabel
        ? h(
            "p",
            { class: "wl-reader-chip" },
            h("span", { "aria-hidden": "true" }, "↗"),
            `Writing for: ${get("pub").readerLabel}`,
          )
        : null,
      h(
        "button",
        { type: "button", class: "st-btn st-btn--primary st-btn--lg", onclick: () => go(next.key) },
        isDone("audience") || isDone("notes") ? `Continue: ${next.title} →` : "Start writing →",
      ),
      list.some((s) => s.key === TWR_STEP)
        ? h(
            "button",
            {
              type: "button",
              class: "st-btn st-btn--lg wl-twr-btn",
              "data-twr-button": "",
              "aria-label": "TWR sentence strategies: Writing Revolution practice for this unit",
              onclick: () => go(TWR_STEP),
            },
            "TWR sentence strategies →",
          )
        : null,
    ),
    lessonsCard(list),
    journey(),
    howItWorks(),
    levelGuide(setLevel),
    criteria(),
    h(
      "section",
      { class: "wl-card", "aria-labelledby": "wlPath" },
      h("h2", { id: "wlPath" }, "Your writing path"),
      h(
        "ol",
        { class: "wl-path" },
        ...list.map((s, i) =>
          h(
            "li",
            { class: isDone(s.key) ? "is-done" : "" },
            h(
              "button",
              { type: "button", class: "wl-path__btn", onclick: () => go(s.key) },
              h(
                "span",
                { class: "wl-path__n", "aria-hidden": "true" },
                isDone(s.key) ? "✓" : String(i + 1),
              ),
              h(
                "span",
                { class: "wl-path__t" },
                h("b", null, ...bi(s.title, stepEs(s.key)?.[0])),
                h(
                  "span",
                  null,
                  [s.strategy, stepLessonShort(s.key), s.optional ? "optional" : ""]
                    .filter(Boolean)
                    .join(" · "),
                ),
              ),
              h("span", { class: "st-sr" }, isDone(s.key) ? " (visited)" : ""),
            ),
          ),
        ),
      ),
    ),
    printables(),
    h(
      "details",
      { class: "wl-card wl-teacher" },
      h("summary", null, "For teachers: tip, pacing and customizing"),
      h("p", null, w.tip),
      teacherPlan(),
      h(
        "p",
        { class: "wl-teacher__row" },
        h(
          "button",
          { type: "button", class: "st-btn st-btn--sm", onclick: () => go("customize") },
          w.customized ? "Edit my customized version" : "Customize for my class",
        ),
        w.customized ? h("span", { class: "wl-tag" }, "Customized") : null,
      ),
    ),
  );
}

function stepView(step) {
  const list = steps();
  const i = list.findIndex((s) => s.key === step.key);
  const prev = list[i - 1];
  const nxt = list[i + 1];
  const body = h("div", { class: "wl-step__body" });
  wl.step = step.key;
  step.run(body);
  const help = wordHelp();
  if (help) body.prepend(help);
  const learn = learnCard(step.key, body);
  if (learn) body.prepend(learn);
  return h(
    "div",
    { class: "wl-stepwrap" },
    h(
      "nav",
      { class: "wl-rail", "aria-label": "Writing path" },
      h(
        "a",
        { class: "wl-rail__home", href: url(null), onclick: (e) => (e.preventDefault(), go(null)) },
        "Overview",
      ),
      h(
        "ol",
        null,
        ...list.map((s, k) =>
          h(
            "li",
            null,
            h(
              "a",
              {
                href: url(s.key),
                class: `wl-rail__a${s.key === step.key ? " is-current" : ""}${isDone(s.key) ? " is-done" : ""}`,
                "aria-current": s.key === step.key ? "step" : null,
                onclick: (e) => (e.preventDefault(), go(s.key)),
              },
              h("span", { class: "wl-rail__n", "aria-hidden": "true" }, String(k + 1)),
              s.title,
            ),
          ),
        ),
      ),
    ),
    h(
      "article",
      { class: "wl-step" },
      topSaveCard({
        stepKey: step.key,
        stepTitle: step.title,
        doneChecks: reviseDone,
        onMore: () => openSaveDialog(saveContext()),
      }),
      h(
        "header",
        { class: "wl-step__head" },
        h("p", { class: "wl-eyebrow" }, `Step ${i + 1} of ${list.length} · ${step.strategy}`),
        h("h1", { tabindex: "-1", id: "wlStepTitle" }, ...bi(step.title, stepEs(step.key)?.[0])),
        h("p", { class: "wl-step__why" }, ...bi(step.why, stepEs(step.key)?.[2])),
        stepLessonBanner(step.key),
        h(
          "div",
          {
            class: "wl-progress",
            role: "progressbar",
            "aria-valuemin": "0",
            "aria-valuemax": String(list.length),
            "aria-valuenow": String(i + 1),
            "aria-label": "Path progress",
          },
          h("span", { style: `width:${Math.round(((i + 1) / list.length) * 100)}%` }),
        ),
      ),
      body,
      stepSave({
        stepKey: step.key,
        stepTitle: step.title,
        doneChecks: reviseDone,
        onMore: () => openSaveDialog(saveContext()),
      }),
      h(
        "footer",
        { class: "wl-step__nav" },
        prev
          ? h(
              "button",
              { type: "button", class: "st-btn", onclick: () => go(prev.key) },
              `← ${prev.title}`,
            )
          : h("button", { type: "button", class: "st-btn", onclick: () => go(null) }, "← Overview"),
        nxt
          ? h(
              "button",
              { type: "button", class: "st-btn st-btn--primary", onclick: () => go(nxt.key) },
              `Next: ${nxt.title} →`,
            )
          : h(
              "button",
              { type: "button", class: "st-btn st-btn--primary", onclick: () => go(null) },
              "Finish →",
            ),
      ),
    ),
  );
}

/** What the Print / Save dialog needs to know about the page on screen. */
function saveContext() {
  const key = params().get("step") || "";
  const step = steps().find((s) => s.key === key);
  return { stepKey: step ? key : "", stepTitle: step?.title || "", doneChecks: reviseDone };
}

function render() {
  const key = params().get("step");
  if (key === "customize") {
    main.replaceChildren(customizeView(() => go(null)));
    document.title = `Customize · ${wl.w.title} · Writing Lab`;
    document.getElementById("wlStepTitle")?.focus({ preventScroll: true });
    return;
  }
  const step = steps().find((s) => s.key === key);
  main.replaceChildren(
    toolbar(() => (flush(), render())),
    step ? stepView(step) : overview(),
  );
  document.title = `${step ? `${step.title} · ` : ""}${wl.w.title} · Writing Lab`;
  if (step) document.getElementById("wlStepTitle")?.focus({ preventScroll: true });
}

function fail(msg) {
  main.replaceChildren(
    h(
      "div",
      { class: "wl-card wl-error" },
      h("h1", null, "Writing Lab"),
      h("p", null, msg),
      h("a", { class: "st-btn st-btn--primary", href: location.pathname }, "Choose a unit"),
    ),
  );
}

async function boot() {
  const id = String(params().get("unit") || "").trim();
  if (!id) {
    document.title = "Writing Lab · The Language Page";
    return main.replaceChildren(
      toolbar(() => boot()),
      hubView(),
    );
  }
  if (!/^[a-z0-9-]{3,40}$/.test(id))
    return fail("That unit link is not valid. Choose a unit to open its Writing Lab.");
  wl.unitId = id;
  let detail = null;
  try {
    const res = await fetch(`/api/bcpss/units/${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
    });
    if (res.ok) detail = await res.json();
  } catch {
    detail = null;
  }
  if (!detail?.writing)
    return fail("This unit's Writing Lab could not load. Check your connection and try again.");
  wl.unit = detail.unit;
  wl.studio = detail.studio || null;
  wl.connections = Array.isArray(detail.connections)
    ? detail.connections[0]
    : detail.connections || null;
  wl.w = detail.writing;
  initCustom(params());
  wl.state = loadState();
  const lv = params().get("level");
  wl.level = LEVELS.includes(lv) ? lv : LEVELS.includes(wl.state.level) ? wl.state.level : "l3_4";
  document.documentElement.dataset.band = gradeBand(wl.unit.grade);
  const back = document.getElementById("wlStudio");
  if (back)
    back.href = `/bcpss-teachers/language-studio/?unit=${encodeURIComponent(id)}&level=${wl.level}`;
  renderLevels();
  render();
  document.body.append(printFab(saveContext));
}
window.addEventListener("popstate", () => wl.w && render());
boot();
