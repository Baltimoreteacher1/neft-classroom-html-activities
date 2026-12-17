// Language Studio Player — shell: routing, state, level switch, activity runner, celebration, ctx construction.
import { createExportCard, openExportDialog } from "../export-bar.js";
import { exportUrl, renderHome, unitExportItems, widaOf } from "./studio-home.js";
import { lessonKeep, lessonRoute, renderLessonPage } from "./studio-lessons.js";
import { mergeTries } from "../../shared/bcpss/choice-feedback.js";
import { figureNode } from "../../shared/bcpss/lesson-figures.js";
import { OPEN_NOTE, objectiveFor, recapFor } from "./studio-objective.js";
import { howToBlock, readAloud, winExtras } from "./studio-enhance.js";
import { lessonChips } from "./studio-lesson-links.js";
import { lookForsCardFlag } from "./studio-kinds/_flags.js";
import { buildLookFors } from "../../shared/bcpss/look-fors.mjs";
import { fillVocabPictures } from "../../shared/bcpss/term-pictures-fill.js";
import { createActivityTools } from "../../shared/activity-tools/activity-tools.js";
import { readLevel, saveLevel } from "../../shared/activity-tools/level.js";
import { topicPictures } from "../../shared/activity-tools/topic-pictures.js";
import { mountStudioCoach } from "./studio-coach.js";
import { watchAnswers } from "./studio-signals.js";
import { mountPlay } from "./studio-play.js";
import { SAYS_ALREADY, TESTS_MEANINGS, TESTS_WORDS } from "./studio-kind-sets.js";
import {
  LEVELS,
  LEVEL_INFO,
  activityStateKey,
  announce,
  esc,
  gradeBand,
  h,
  loadProgress,
  makeVocabIcon,
  reducedMotion,
  rng,
  saveProgress,
  shuffle,
  starSvg,
  stopSpeaking,
  storeGet,
  storeSet,
  tts,
} from "./studio-core.js";

const KINDS = new Set([
  "word_sort",
  "match",
  "cloze",
  "unscramble",
  "dictogloss",
  "info_gap",
  "error_analysis",
  "sentence_combine",
  "quiz",
  "talk_cards",
  "write_scaffold",
  "sequence",
  "clue_game",
  "read_annotate",
  "flash_retrieval",
  "listen_and_show",
  "sentence_xray",
  "speak_and_record",
  "exit_check",
  "point_and_say",
  "tpr_cards",
  "home_language_bridge",
  "cognate_detective",
  "morph_lab",
  "paragraph_builder",
  "mission_escape",
  "secret_word",
  "talk_dice",
  "sentence_bridge",
  "picture_reveal",
]);
const main = document.getElementById("stMain");
const levelHost = document.getElementById("stLevel");
const fx = document.getElementById("stFx");
const app = {
  detail: null,
  unit: null,
  studio: null,
  connections: null,
  unitId: "",
  level: "l3_4",
  progress: null,
  band: "g68",
  family: false,
  allowed: () => true,
};
const FAMILY_KINDS = new Set([
  "match",
  "word_sort",
  "clue_game",
  "cloze",
  "unscramble",
  "quiz",
  "sequence",
  "talk_cards",
]);
let cleanup = null;
let coach = null;
let signals = null;
let play = null;
let tools = null;
let routeToken = 0;

// ---------- URL + navigation ----------
function currentIndex() {
  const n = Number.parseInt(new URLSearchParams(location.search).get("a") || "", 10);
  return Number.isInteger(n) &&
    n >= 1 &&
    n <= (app.studio?.activities.length || 0) &&
    app.allowed(n)
    ? n
    : null;
}
function urlFor(index, keep = null) {
  const p = new URLSearchParams();
  p.set("unit", app.unitId);
  if (index) p.set("a", String(index));
  else for (const [k, v] of Object.entries(keep || {})) p.set(k, v);
  p.set("level", app.level);
  if (app.family) p.set("mode", "family");
  return `${location.pathname}?${p}`;
}
export function go(index, { replace = false } = {}) {
  const url = urlFor(index);
  if (replace) history.replaceState(history.state, "", url);
  else history.pushState({ studio: true, depth: (history.state?.depth || 0) + 1 }, "", url); // marks entries this page added; depth = how many to pop to leave the studio
  route();
  if (!replace) window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
}
Object.assign(app, { go, route: () => route(), hasKind: (kind) => KINDS.has(kind) });

function setLevel(level) {
  if (!LEVELS.includes(level) || level === app.level) return;
  app.level = level;
  saveLevel(level);
  app.progress = saveProgress(app.unitId, { level });
  history.replaceState(history.state, "", urlFor(currentIndex(), lessonKeep()));
  renderLevelSwitch();
  announce(`${LEVEL_INFO[level].name} level selected.`);
  route();
}
app.setLevel = setLevel;

function renderLevelSwitch() {
  levelHost.replaceChildren(
    ...LEVELS.map((level) => {
      const info = LEVEL_INFO[level];
      return h(
        "button",
        {
          type: "button",
          "aria-pressed": String(level === app.level),
          "aria-label": `${info.name} (${info.wida})`,
          title: `${info.name}: ${info.wida}`,
          onclick: () => setLevel(level),
        },
        info.name,
      );
    }),
  );
}

// ---------- activity ctx ----------
function makeCtx(index, activity, root, onDone) {
  const vocabIcon = makeVocabIcon(app.studio.vocab);
  const key = activityStateKey(app.unitId, index);
  return {
    unit: app.unit,
    studio: app.studio,
    connections: app.connections,
    activity,
    payload: activity.payload,
    level: app.level,
    rng,
    shuffle,
    tts,
    esc,
    announce,
    vocabIcon,
    done: onDone,
    saveState: (obj) => storeSet(key, obj),
    loadState: () => storeGet(key),
    root,
    notes: () => tools?.notes() || "",
  };
}

function confetti() {
  if (reducedMotion() || app.family) return;
  const colors = [
    "--st-listening",
    "--st-reading",
    "--st-speaking",
    "--st-writing",
    "--st-vocab",
    "--st-star",
  ];
  fx.replaceChildren();
  for (let i = 0; i < 44; i++) {
    const piece = h("span", { class: "st-confetti" });
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = `var(${colors[i % colors.length]})`;
    piece.style.setProperty("--dx", `${(Math.random() - 0.5) * 240}px`);
    piece.style.setProperty("--r", `${360 + Math.random() * 540}deg`);
    piece.style.setProperty("--t", `${1.8 + Math.random() * 1.4}s`);
    piece.style.animationDelay = `${Math.random() * 0.35}s`;
    fx.append(piece);
  }
  window.setTimeout(() => fx.replaceChildren(), 3600);
}

const STAR_WORDS = {
  3: "Brilliant — nearly all first try!",
  2: "Strong work — you kept going and got it.",
  1: "You finished it. Try again later for more stars!",
};
function celebrate(index, result, winHost) {
  const stars = Math.max(1, Math.min(3, Math.round(result?.stars || 1)));
  const prev = app.progress.stars[index] || 0;
  app.progress = saveProgress(app.unitId, {
    stars: { ...app.progress.stars, [index]: Math.max(prev, stars) },
    last: index,
    tries: {
      ...app.progress.tries,
      [index]: mergeTries(app.progress.tries?.[index], result?.tries),
    },
  });
  const acts = app.studio.activities;
  const nextIdx =
    acts.findIndex((_, i) => i + 1 > index && app.allowed(i + 1) && !app.progress.stars[i + 1]) +
      1 || acts.findIndex((_, i) => i + 1 > index && app.allowed(i + 1)) + 1;
  const heading = h(
    "h2",
    { tabindex: "-1" },
    result?.open ? "Finished!" : stars === 3 ? "Awesome!" : stars === 2 ? "Nice work!" : "Done!",
  );
  const recap = recapFor(acts[index - 1].kind, app.level);
  const actions = h(
    "div",
    { class: "st-win__actions" },
    nextIdx
      ? h(
          "button",
          {
            type: "button",
            class: "st-btn st-btn--primary st-btn--lg",
            onclick: () => go(nextIdx),
          },
          `Next: ${acts[nextIdx - 1].title} →`,
        )
      : h(
          "button",
          { type: "button", class: "st-btn st-btn--primary st-btn--lg", onclick: () => go(null) },
          "Back to the studio",
        ),
    h("button", { type: "button", class: "st-btn", onclick: () => go(index) }, "Play again"),
    nextIdx
      ? h(
          "button",
          { type: "button", class: "st-btn st-btn--ghost", onclick: () => go(null) },
          "All activities",
        )
      : null,
  );
  winHost.replaceChildren(
    h(
      "section",
      { class: "st-win", "aria-label": "Activity complete" },
      result?.open
        ? null
        : h(
            "div",
            { class: "st-stars", role: "img", "aria-label": `${stars} of 3 stars` },
            [1, 2, 3].map((n) => starSvg(n <= stars)),
          ),
      heading,
      h("p", { class: "st-win__detail" }, result?.detail || STAR_WORDS[stars]),
      result?.open ? h("p", { class: "st-win__next" }, OPEN_NOTE) : null,
      h(
        "div",
        { class: "st-win__recap" },
        h("p", { class: "st-win__recap-label" }, "What you can say now"),
        h("p", null, recap),
      ),
      tools?.work() || null,
      winExtras(app, { index, activity: acts[index - 1], stars }),
      actions,
    ),
  );
  announce(
    result?.open
      ? "Activity finished. Show your work to a partner or your teacher."
      : `Activity complete. ${stars} of 3 stars.`,
  );
  confetti();
  winHost.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
}

/** Universal Word Bank & Sentence Frames drawer: unit vocabulary (with Spanish + audio) and current-level frames. */
function wordHelp() {
  const vocab = app.studio?.vocab || [];
  const frames = app.studio?.frames?.[app.level] || [];
  const connectors = app.studio?.connectors || [];
  if (!vocab.length && !frames.length) return null;
  const openByDefault = app.level === "l1_2";
  return h(
    "details",
    { class: "st-wordhelp", open: openByDefault ? "" : null },
    h("summary", null, `Word bank & sentence frames (${vocab.length} words)`),
    h(
      "div",
      { class: "st-wordhelp__body" },
      frames.length
        ? h(
            "div",
            { class: "st-wordhelp__frames" },
            h("p", { class: "st-wordhelp__sub" }, `${LEVEL_INFO[app.level].name} frames`),
            h("ul", null, ...frames.map((f) => h("li", null, f))),
            connectors.length
              ? h(
                  "p",
                  { class: "st-wordhelp__conns" },
                  h("b", null, "Connectors: "),
                  connectors.join(" · "),
                )
              : null,
          )
        : null,
      vocab.length
        ? h(
            "ul",
            { class: "st-wordhelp__list" },
            ...vocab.map((v) =>
              h(
                "li",
                { class: "st-wordhelp__item" },
                v.icon
                  ? h("span", { class: "st-wordhelp__icon", "aria-hidden": "true" }, v.icon)
                  : null,
                h("b", null, v.term),
                v.es ? h("span", { class: "st-wordhelp__es" }, ` (${v.es})`) : null,
                h(
                  "button",
                  {
                    type: "button",
                    class: "st-wordhelp__speak",
                    "aria-label": `Hear ${v.term}`,
                    onclick: () => tts(v.term, { rate: 0.85 }),
                  },
                  "🔊",
                ),
                h("span", { class: "st-wordhelp__def" }, v.def),
              ),
            ),
          )
        : null,
    ),
  );
}

// Look-Fors Card (Feature 9): a second teacher-only card beside Teacher tip, built from the unit's
// own connections row. Flag off, or a unit with nothing to build from, renders nothing - identical
// to pre-feature behavior either way.
function renderLookForsCard() {
  if (app.family || !lookForsCardFlag.isEnabled()) return null;
  const built = buildLookFors(app.connections);
  if (!built) return null;
  return h(
    "details",
    { class: "st-tip st-look-fors" },
    h("summary", null, "Look-fors (teacher)"),
    built.listenFor ? h("p", null, h("b", null, "Listen for: "), built.listenFor) : null,
    built.lookFors.length ? h("ul", null, ...built.lookFors.map((lf) => h("li", null, lf))) : null,
    built.redirect ? h("p", null, h("b", null, "If stuck, ask: "), `"${built.redirect}"`) : null,
  );
}

function placeholder(root, activity, err) {
  root.replaceChildren(
    h(
      "div",
      { class: "st-card st-stage--placeholder" },
      h("h2", null, "This activity is getting its finishing touches"),
      h(
        "p",
        { class: "st-run__mission" },
        err
          ? "Something went wrong loading it. Try again, or move on to the next one."
          : "Check back soon — it will be ready shortly.",
      ),
      h(
        "p",
        null,
        h(
          "button",
          { type: "button", class: "st-btn", onclick: () => go(null) },
          "Back to all activities",
        ),
      ),
    ),
  );
}

async function showActivity(index) {
  const activity = app.studio.activities[index - 1];
  const shown = app.studio.activities.map((_, i) => i + 1).filter((i) => app.allowed(i));
  const total = shown.length;
  const position = shown.indexOf(index) + 1;
  const domain = activity.domain;
  const earned = app.progress.stars[index] || 0;
  const support = activity.support?.[app.level];
  const goal = objectiveFor(activity.kind, app.level);
  const winHost = h("div", { "aria-live": "polite" });
  const stage = h("section", { class: "st-stage", "aria-label": activity.title });
  const prevIdx = position > 1 ? shown[position - 2] : null;
  const nextActIdx = position < total ? shown[position] : null;
  const jumpSelect = h(
    "select",
    {
      class: "st-run__jump",
      "aria-label": "Jump to another activity in this unit",
      onchange: (e) => {
        const picked = Number.parseInt(e.target.value, 10);
        if (picked && picked !== index) go(picked);
      },
    },
    ...shown.map((actIdx, pos) => {
      const a = app.studio.activities[actIdx - 1];
      const st = app.progress.stars[actIdx] || 0;
      return h(
        "option",
        { value: String(actIdx), selected: actIdx === index ? "" : null },
        `${pos + 1}. ${a.title} (${a.domain})${st ? ` ★${st}` : ""}`,
      );
    }),
  );
  const coachHost = h("div", { class: "st-hero__coach" });
  const howTo = howToBlock(activity.kind);
  const howToDrawer = howTo
    ? h("details", { class: "st-howto-drawer" }, h("summary", null, "How to play"), howTo)
    : null;
  const head = h(
    "header",
    { class: "st-run__head" },
    h(
      "div",
      { class: "st-run__bar" },
      h(
        "button",
        { type: "button", class: "st-btn st-btn--ghost st-btn--sm", onclick: () => go(null) },
        "← All activities",
      ),
      h("span", { class: "st-tag", "data-domain": domain }, domain),
      h("span", { class: "st-tag" }, `${activity.minutes} min`),
      h("span", { class: "st-tag" }, activity.grouping),
      h(
        "div",
        { class: "st-run__stepper", role: "group", "aria-label": "Switch activities" },
        h(
          "button",
          {
            type: "button",
            class: "st-btn st-btn--ghost st-btn--sm",
            disabled: !prevIdx,
            "aria-label": "Previous activity",
            onclick: () => prevIdx && go(prevIdx),
          },
          "← Prev",
        ),
        jumpSelect,
        h(
          "button",
          {
            type: "button",
            class: "st-btn st-btn--ghost st-btn--sm",
            disabled: !nextActIdx,
            "aria-label": "Next activity",
            onclick: () => nextActIdx && go(nextActIdx),
          },
          "Next →",
        ),
      ),
    ),
    h(
      "div",
      {
        class: "st-ribbon",
        role: "progressbar",
        "aria-label": `Activity ${position} of ${total} in this studio`,
        "aria-valuemin": "1",
        "aria-valuemax": String(total),
        "aria-valuenow": String(position),
      },
      h("span", {
        class: "st-ribbon__bar",
        style: `--st-p:${String(total ? position / total : 0)}`,
      }),
    ),
    h(
      "div",
      { class: "st-hero" },
      h(
        "div",
        { class: "st-hero__text" },
        h("h1", { id: "stRunTitle" }, activity.title),
        h(
          "div",
          { class: "st-run__mission-row" },
          h("p", { class: "st-run__mission" }, activity.mission),
          readAloud(`${goal.fn}. ${goal.can}. ${activity.mission}`),
        ),
      ),
      coachHost,
    ),
    h(
      "p",
      { class: "st-run__goal" },
      h("span", { class: "st-run__goal-tag" }, "Language goal"),
      h("b", { class: "st-run__goal-fn" }, goal.fn),
      h("span", { class: "st-run__goal-can" }, goal.can),
    ),
    lessonChips(app, activity),
    support
      ? h(
          "p",
          { class: "st-run__support" },
          h("b", null, `${LEVEL_INFO[app.level].name} tip:`),
          h("span", null, support),
        )
      : null,
    h(
      "div",
      { class: "st-run__drawers" },
      howToDrawer,
      wordHelp(),
      activity.tip && !app.family
        ? h(
            "details",
            { class: "st-tip" },
            h("summary", null, "Teacher tip"),
            h("p", null, activity.tip),
          )
        : null,
      renderLookForsCard(),
    ),
  );
  const wida = widaOf(app.level);
  const actPart = `activity-${index}`;
  const pictures = TESTS_WORDS.has(activity.kind)
    ? null
    : topicPictures(app.studio.vocab, activity.payload);
  tools?.dispose();
  tools = createActivityTools({
    key: `${activityStateKey(app.unitId, index)}:tools`,
    words: app.studio.vocab,
    frames: app.studio.frames?.[app.level],
    level: app.level,
    domain,
    home: app.family,
    hideMeanings: TESTS_MEANINGS.has(activity.kind),
    omit: SAYS_ALREADY.has(activity.kind) ? ["say"] : [],
    announce,
  });
  const topExport = createExportCard({
    title: "Print & Download this activity",
    subtitle: `${activity.title} · ${LEVEL_INFO[app.level].name} (${LEVEL_INFO[app.level].wida})`,
    printUrl: exportUrl(app.unitId, "html", actPart, wida),
    pdfUrl: exportUrl(app.unitId, "pdf", actPart, wida),
    docxUrl: exportUrl(app.unitId, "docx", actPart, wida),
    moreLabel: "All unit printables",
    onMore: () =>
      openExportDialog({
        title: `Print & Download — ${app.unit.unit_title}`,
        items: unitExportItems(app),
      }),
    getFallbackTitle: () => `${activity.title} — ${app.unit.unit_title}`,
    getFallbackRoot: () => main,
  });
  main.replaceChildren(
    h(
      "div",
      { class: "st-run st-view", "data-domain": domain },
      topExport,
      head,
      ...(pictures ? [pictures] : []),
      tools.bar,
      winHost,
      stage,
    ),
  );

  const root = h("div", { class: "st-kind", "data-kind": activity.kind });
  if (TESTS_WORDS.has(activity.kind)) root.dataset.noWordpop = "";
  const figure = figureNode(activity.payload?.figure);
  if (figure) stage.append(figure);
  stage.append(root);
  coach?.dispose();
  coach = null;
  signals?.dispose();
  signals = watchAnswers(stage);
  try {
    coach = mountStudioCoach(coachHost, { domain });
    coach.watch(signals);
  } catch (err) {
    console.warn("[studio] coach unavailable:", err);
    coachHost.remove();
  }
  play?.dispose();
  play = mountPlay({ signals });
  let finished = false;
  const ctx = makeCtx(index, activity, root, (result) => {
    if (finished) return;
    finished = true;
    coach?.done();
    play?.finish();
    celebrate(index, result, winHost);
  });
  if (coach) ctx.tts = coach.tts(ctx.tts);
  const token = routeToken;
  if (!KINDS.has(activity.kind)) return placeholder(root, activity, null);
  try {
    const mod = await import(`./studio-kinds/${activity.kind}.js`);
    if (token !== routeToken) return;
    const result = mod.default(root, ctx);
    cleanup = typeof result === "function" ? result : null;
  } catch (err) {
    console.warn(`[studio] ${activity.kind} unavailable:`, err);
    if (token === routeToken) placeholder(root, activity, err);
  }
}

// ---------- routing ----------
function route() {
  routeToken++;
  stopSpeaking();
  try {
    cleanup?.();
  } catch (err) {
    console.warn("[studio] cleanup failed", err);
  }
  cleanup = null;
  coach?.dispose();
  coach = null;
  play?.dispose();
  play = null;
  tools?.dispose();
  tools = null;
  signals?.dispose();
  signals = null;
  fx.replaceChildren();
  const index = currentIndex();
  if (index) {
    showActivity(index);
    document.title = `${app.studio.activities[index - 1].title} — ${app.unit.unit_title} · Language Studio`;
  } else if (lessonRoute() && !app.family) {
    cleanup = renderLessonPage(main, app);
  } else {
    renderHome(main, app);
    document.title = `${app.unit.unit_title} — Language Studio`;
  }
}

function fail(title, text, retry) {
  main.replaceChildren(
    h(
      "div",
      { class: "st-fail st-card" },
      h("h1", null, title),
      h("p", { class: "st-run__mission" }, text),
      h(
        "p",
        { style: "margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap" },
        retry
          ? h(
              "button",
              { type: "button", class: "st-btn st-btn--primary", onclick: retry },
              "Try again",
            )
          : null,
        h("a", { class: "st-btn", href: "/bcpss-teachers/" }, "Back to BCPSS Teachers"),
      ),
    ),
  );
}

async function boot() {
  const params = new URLSearchParams(location.search);
  app.unitId = (params.get("unit") || "").replace(/[^a-z0-9_-]/gi, "");
  if (!app.unitId)
    return fail(
      "Pick a unit to begin",
      "Open the Language Studio from a unit page in BCPSS Teachers.",
      null,
    );
  let detail;
  try {
    const res = await fetch(`/api/bcpss/units/${encodeURIComponent(app.unitId)}`, {
      headers: { accept: "application/json" },
    });
    if (res.status === 404)
      return fail(
        "We could not find that unit",
        "Check the link, or choose a unit from BCPSS Teachers.",
        null,
      );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    detail = await res.json();
  } catch (err) {
    console.warn("[studio] load failed", err);
    return fail("The studio did not load", "Check your connection and try again.", () =>
      location.reload(),
    );
  }
  // Words with no authored picture get one from the shared picture map (the word popup's), so the match, sort,
  // cloze and clue activities show a picture beside each word. Never waits more than 1.5 s.
  if (detail?.studio?.vocab) await fillVocabPictures(detail.studio.vocab);
  if (!detail?.studio?.activities?.length)
    return fail(
      "This studio is not ready yet",
      "The activities for this unit are still being written.",
      null,
    );
  app.family = params.get("mode") === "family";
  app.allowed = (i) => !app.family || FAMILY_KINDS.has(detail.studio.activities[i - 1]?.kind);
  const back = document.getElementById("stBack");
  if (app.family) {
    document.documentElement.dataset.mode = "family";
    back.href = `/family/bcpss/?unit=${encodeURIComponent(app.unitId)}`;
    back.setAttribute("aria-label", "Back to family guide");
    back.querySelector("span").textContent = "Back to family guide";
  } else {
    // Fallback only (no previous page): the teacher page reopened on this unit, not the empty grade picker.
    back.href = `/bcpss-teachers/?unit=${encodeURIComponent(app.unitId)}&tab=studio`;
  }
  // Back = the page the teacher came from, with its view intact (the teacher index keeps grade, subject, unit,
  // tab and lesson in its URL). Every studio step pushed one history entry, so leaving takes depth + 1 steps back;
  // with no usable referrer (direct link, new tab) the fallback href above opens the unit instead.
  const returnTo = (() => {
    try {
      const ref = new URL(document.referrer);
      return ref.origin === location.origin && !ref.pathname.startsWith(location.pathname)
        ? ref.pathname + ref.search
        : null;
    } catch {
      return null;
    }
  })();
  back.addEventListener("click", (e) => {
    if (!returnTo || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const steps = (history.state?.depth || 0) + 1;
    if (history.length <= steps) return location.assign(returnTo);
    history.go(-steps);
    // history.go is a no-op if entries were trimmed; still leave the studio.
    setTimeout(() => {
      if (location.pathname.startsWith("/bcpss-teachers/language-studio"))
        location.assign(returnTo);
    }, 700);
  });
  Object.assign(app, {
    detail,
    unit: detail.unit,
    studio: detail.studio,
    // One connections record per unit (l1_watchouts, common_language_misconception, etc.) — the
    // activity engines read this to target wrong-answer feedback at the unit's own documented
    // friction points instead of generic hints.
    connections: detail.connections?.[0] || null,
    band: gradeBand(detail.unit.grade),
  });
  document.documentElement.dataset.band = app.band;
  app.progress = loadProgress(app.unitId);
  // Vocabulary words in the studio's own text open a picture and a simple definition. Activities that test the
  // words mark themselves data-no-wordpop (see startKind), so the popup never hands out an answer.
  import("../../shared/bcpss/word-popup.js")
    .then(({ attachUnitWordPopups }) => attachUnitWordPopups(main, { unitId: app.unitId }))
    .catch(() => {});
  const wanted = params.get("level");
  app.level = LEVELS.includes(wanted)
    ? wanted
    : LEVELS.includes(app.progress.level)
      ? app.progress.level
      : readLevel() || (app.band === "k2" ? "l1_2" : "l3_4");
  renderLevelSwitch();
  route();
  window.addEventListener("popstate", route);
}

boot();
