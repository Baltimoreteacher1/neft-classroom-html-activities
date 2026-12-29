// Server renderer for the Practice / Family / Assignments pages.
//
// Routes (all rendered by Pages Functions, so they add ZERO files to dist/):
//   /lessons/<id>/practice                student homework practice
//   /lessons/<id>/family-guide            bilingual family guide
//   /lessons/<id>/assignment              printable assignment (no answers anywhere in the page)
//   /lessons/<id>/assignment-answer-key   answer key (teacher gate: path contains "answer-key")
//   /practice-hub/                        teacher view: every lesson, links, copy, QR
//   /practice-hub/family/unit-<n>         family hub per unit (+ /letter, printable)
//   /practice-hub/qr/<id>/<kind>.svg      QR code for a student-facing page
// Data comes from the generated bundle (scripts/pfa/build-pfa-bundle.mjs <- data/practice,
// data/family, data/assignments.json).

import { qrSvg } from "../../../shared/qr/qr-code.mjs";
import {
  BUILD,
  CLIENT_JS,
  CLIENT_LITE,
  CSS,
  FAMILY,
  MAP,
  PRACTICE,
  STUDIO_JS,
} from "./generated/bundle.generated.js";
import { generate, lineTask, tableTask } from "./generators.js";
import { guide, icon, scene, sceneFor, unitArt } from "./illustrations.js";
import { encodeInsight, TAG_LIST } from "./insight-code.js";
import { renderVisual } from "./math-visuals.js";
import { MODEL_BY_LESSON, STUDIO_COPY } from "./model-studio.js";
import { renderModelGallery, renderModelStudio } from "./model-studio-view.js";
import {
  familyPlan,
  medalShelf,
  ring,
  tierDone,
  trail,
  trophy,
  unitMeter,
  unitPath,
} from "./premium.js";
import { bi, biMath, genBody, genCheck, h, lineBody, mathText, tableBody } from "./problem-view.js";
import { t, UI } from "./strings.js";

const ORIGIN = "https://eduwonderlab.com";
const TAXONOMY_LABELS = MAP.taxonomyLabels || {};
const TAXONOMY_STUDENT = MAP.taxonomyStudent || {};
const TAXONOMY_WATCH = MAP.taxonomyWatch || {};

function seededShuffle(arr, seedStr) {
  let s = 0;
  for (const ch of seedStr) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const a = arr.map((x, i) => [x, i]);
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  // never leave a match column in its original order (that would give the answer away)
  if (a.every(([, i], k) => i === k) && a.length > 1) a.push(a.shift());
  return a;
}

const TYPE_ICON = {
  mc: "mc",
  numeric: "numeric",
  select: "select",
  match: "match",
  error: "error",
  explain: "explain",
  gen: "numeric",
  fixit: "error",
  table: "table",
  line: "visual",
};
const TYPE_LABEL = {
  mc: { en: "Multiple choice", es: "Opción múltiple" },
  numeric: { en: "Type the number", es: "Escribe el número" },
  select: { en: "Select all", es: "Selecciona todas" },
  match: { en: "Match", es: "Une" },
  error: { en: "Find the mistake", es: "Encuentra el error" },
  explain: { en: "Explain", es: "Explica" },
  gen: { en: "Solve", es: "Resuelve" },
  fixit: { en: "Fix the mistake", es: "Corrige el error" },
  table: { en: "Complete the table", es: "Completa la tabla" },
  line: { en: "Place it on the number line", es: "Ubícalo en la recta numérica" },
};

function shell({
  title,
  description,
  lang = "en",
  body,
  data = null,
  page,
  canonical,
  noindex = false,
  model,
}) {
  const pre = `(function(){var d=document.documentElement;try{var l=JSON.parse(localStorage.getItem("ewl_pfa_lang"));var q=new URLSearchParams(location.search).get("lang");l=q==="es"||q==="en"||q==="both"?q:l;if(l==="es"||l==="en")d.lang=l;if(l==="both")d.setAttribute("data-both","");var s=JSON.parse(localStorage.getItem("ewl_pfa_size"));if(s===1)d.classList.add("text-lg");if(s===2)d.classList.add("text-xl");if(JSON.parse(localStorage.getItem("ewl_pfa_motion")))d.classList.add("reduce-motion")}catch(e){}d.classList.add("js");d.classList.remove("no-js")})();`;
  return `<!doctype html>
<html lang="${lang}" class="no-js" data-page="${page}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title)}</title>
<meta name="description" content="${h(description)}">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="canonical" href="${ORIGIN}${canonical}">
<meta name="theme-color" content="#17324D">
<link rel="icon" href="data:,">
<meta name="pfa-build" content="${BUILD}">
<link rel="preload" href="/assets/fonts/atkinson-hyperlegible-0aa3443e.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/fraunces-175f6e93.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
<script>${pre}</script>
</head>
<body>
<a class="skip" href="#main">${bi("skip")}</a>
${body}
<div id="pfa-live" class="sr" aria-live="polite" aria-atomic="true"></div>
${data ? `<script type="application/json" id="pfa-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>` : ""}
<script type="module">${page === "pfa-homework" ? CLIENT_JS : CLIENT_LITE}${model ? `\n${STUDIO_JS}` : ""}</script>
</body>
</html>`;
}

function topBar(homeHref = "/curriculum/units/", family = false) {
  return `<header class="bar${family ? " family-bar" : ""}"><div class="bar-in"><a class="brand" href="${homeHref}" aria-label="EduWonderLab">${icon("home")} <span>EduWonderLab</span></a>
<div class="seg" role="group" aria-label="${UI.language.en} / ${UI.language.es}"><button class="tool" type="button" data-set-lang="en" lang="en" aria-pressed="true">English</button><button class="tool" type="button" data-set-lang="es" lang="es" aria-pressed="false">Español</button><button class="tool" type="button" data-set-lang="both" aria-pressed="false" aria-label="${family ? "EN + ES · " : ""}${UI.langBoth.en} / ${UI.langBoth.es}">EN + ES</button></div>
<button class="tool" type="button" data-act="text-size" aria-pressed="false">${icon("text")}<span class="sr">${bi("textSize")}</span></button>
<button class="tool" type="button" data-act="motion" aria-pressed="false">${icon("motion")}<span class="lbl-wide">${bi("reduceMotion")}</span></button>
<button class="tool" type="button" data-act="print">${icon("print")}<span class="sr">${bi("print")}</span></button>
</div></header>`;
}

function player(ref, id, { narrateLabel = "listen" } = {}) {
  if (!ref?.steps?.length) return "";
  const vis = ref.visual
    ? `<div class="player-figure">${renderVisual({ ...ref.visual, alt: ref.vizAlt || ref.visual.alt })}</div>`
    : "";
  const steps = `<ol class="steps">${ref.steps.map((s) => `<li>${biMath(s)}</li>`).join("")}</ol>`;
  const pips = `<div class="pips no-print" role="group" aria-label="${UI.stepOf.en.replace(/ \{.*$/, "")}">${ref.steps.map((_, k) => `<button class="pip" type="button" data-player="pip" data-k="${k + 1}"><span class="sr">${bi("goStep", "span", { k: k + 1 })}</span></button>`).join("")}</div>`;
  return `<div class="player" id="${id}">${vis}${steps}${pips}
<div class="row player-controls no-print" role="group" aria-label="${UI.refresher.en}">
<button class="btn amber" type="button" data-player="again">${icon("replay")}<span>${bi("showAgain")}</span></button>
<button class="btn quiet" type="button" data-player="prev" aria-label="${UI.prevStep.en}">${icon("prev")}<span class="sr">${bi("prevStep")}</span></button>
<button class="btn primary" type="button" data-player="play" aria-pressed="false">${icon("play")}<span class="lbl">${bi("play")}</span></button>
<button class="btn quiet" type="button" data-player="next" aria-label="${UI.nextStep.en}">${icon("next")}<span class="sr">${bi("nextStep")}</span></button>
<button class="btn quiet" type="button" data-player="narrate" aria-pressed="false">${icon("audio")}<span>${bi(narrateLabel)}</span></button>
<span class="player-status" aria-hidden="true"></span>
</div></div>`;
}

// ---------------------------------------------------------------------------------------------
// Homework
function problemCard(p, n, lessonId) {
  const pid = p.id;
  const top = `<div class="p-top"><span class="p-num" aria-hidden="true">${n}</span>${icon(TYPE_ICON[p.type] || "numeric")}<span>${bi(TYPE_LABEL[p.type])}</span></div>`;
  let body = "";
  let check = {
    n,
    hints: p.hints || null,
    solution: p.solution || null,
    misconception: p.misconception,
  };
  const art = (txt) => {
    const sc = sceneFor(txt);
    return sc ? `<div class="p-art" aria-hidden="true">${scene(sc)}</div>` : "";
  };
  if (p.type === "mc") {
    body = `${art(p.prompt.en)}<p class="p-prompt" id="${pid}-q">${biMath(p.prompt)}</p><fieldset class="choices" aria-describedby="${pid}-fb"><legend class="sr">${bi("yourAnswer")}</legend>${p.choices.map((c, i) => `<label class="choice"><input type="radio" name="${pid}-c" value="${i}"> <span>${biMath(c.text)}</span></label>`).join("")}</fieldset>`;
    check = {
      ...check,
      kind: "mc",
      correct: p.choices.findIndex((c) => c.correct),
      why: p.choices.map((c) => c.why),
      tags: p.choices.map((c) => c.tag || null),
    };
  } else if (p.type === "numeric") {
    body = `${art(p.prompt.en)}<p class="p-prompt" id="${pid}-q">${biMath(p.prompt)}</p><div class="answer-row"><label class="sr" for="${pid}-in">${bi("yourAnswer")}</label><input type="text" id="${pid}-in" inputmode="decimal" autocomplete="off" aria-describedby="${pid}-q ${pid}-fb"></div>`;
    check = {
      ...check,
      kind: "entry",
      answer: p.answer,
      answerType: "number",
      known: p.known.map((k) => ({ value: k.value, why: k.why, tag: k.tag })),
    };
  } else if (p.type === "select") {
    body = `<p class="p-prompt" id="${pid}-q">${biMath(p.prompt)}</p><fieldset class="choices" aria-describedby="${pid}-fb"><legend class="sr">${bi("selectAll")}</legend>${p.options.map((o) => `<label class="choice"><input type="checkbox"> <span>${biMath(o.text)}</span></label>`).join("")}</fieldset>`;
    check = { ...check, kind: "select", correct: p.options.map((o) => o.correct) };
  } else if (p.type === "match") {
    const rights = seededShuffle(p.pairs, pid);
    body = `<p class="p-prompt" id="${pid}-q">${biMath(p.prompt)}</p><p class="tier-note">${bi("matchHow")}</p><div class="match-grid" role="group" aria-labelledby="${pid}-q"><div>${p.pairs.map((pr, i) => `<button type="button" class="chip" data-side="l" data-i="${i}" aria-pressed="false">${biMath(pr.left)}<span class="pair-tag" aria-hidden="true"></span></button>`).join("")}</div><div>${rights.map(([pr, i]) => `<button type="button" class="chip" data-side="r" data-i="${i}">${biMath(pr.right)}<span class="pair-tag" aria-hidden="true"></span></button>`).join("")}</div></div>`;
    check = { ...check, kind: "match", pairs: p.pairs.map((_, i) => i) };
  } else if (p.type === "error") {
    body = `<p class="p-prompt" id="${pid}-q">${biMath(p.prompt)}</p><ol class="work-steps">${p.steps.map((s) => `<li><strong>${bi(s.label)}:</strong> ${biMath(s.work)}</li>`).join("")}</ol><fieldset class="choices" aria-describedby="${pid}-fb"><legend>${bi("whichStep")}</legend>${p.steps.map((s, i) => `<label class="choice"><input type="radio" name="${pid}-c" value="${i}"> <span>${bi({ en: `Step ${i + 1}: ${s.label.en}`, es: `Paso ${i + 1}: ${s.label.es}` })}</span></label>`).join("")}</fieldset>`;
    check = { ...check, kind: "error", correct: p.errorStep, fix: p.fix, why: null };
  } else if (p.type === "explain") {
    body = `<p class="p-prompt" id="${pid}-q">${biMath(p.prompt)}</p><p class="frame"><span class="sr">${bi("frameLabel")}: </span>${bi(p.frame)}</p><label for="${pid}-t">${bi("writeHere")}</label><textarea id="${pid}-t" aria-describedby="${pid}-q ${pid}-fb"></textarea>`;
    check = { ...check, kind: "explain", model: p.model };
  } else if (p.type === "table") {
    const tk = tableTask(p.gen, p.seed);
    body = tableBody(tk, pid);
    check = {
      ...check,
      kind: "table",
      answerType: "number",
      blanks: tk.blanks.map((b) => b.answer),
      solution: tk.steps,
      hints: p.hints || lessonHints(lessonId),
    };
  } else if (p.type === "line") {
    const tk = lineTask(p.gen, p.seed);
    body = lineBody(tk, pid);
    check = {
      ...check,
      kind: "line",
      answerType: "number",
      accept: tk.accept,
      known: (tk.distractors || []).map((d) => ({ value: d.value, why: d.why, tag: d.tag })),
      solution: tk.steps,
      hints: p.hints || lessonHints(lessonId),
    };
  } else if (p.type === "gen" || p.type === "fixit") {
    const g = generate(p.gen, p.seed);
    const sc = !g.visual ? art(g.stem.en) : "";
    body = sc + genBody(g, pid, { fixit: p.type === "fixit" });
    check = {
      ...check,
      ...genCheck(g, p.type === "fixit"),
      hints: p.hints || lessonHints(lessonId),
      solution: g.steps,
    };
  }
  const checkLabel = p.type === "explain" ? "checkThinking" : "check";
  const html = `<article class="problem" id="p-${pid}" data-pid="${pid}" data-type="${p.type}" aria-labelledby="${pid}-h">
<h3 class="sr" id="${pid}-h">${bi("problem")} ${n}</h3>${top}${body}
<div class="print-lines" aria-hidden="true"><div class="answer-line"></div></div>
<div class="actions no-print"><button class="btn primary" type="button" data-act="check">${icon("check")}<span>${bi(checkLabel)}</span></button><button class="btn quiet" type="button" data-act="hint">${icon("hint")}<span>${bi("hint")}</span></button><button class="btn quiet" type="button" data-act="say">${icon("audio")}<span>${bi("readAloud")}</span></button><button class="btn quiet" type="button" data-act="similar">${icon("retry")}<span>${bi("similar")}</span></button><button class="btn quiet" type="button" data-act="sketch" data-n="${n}" aria-expanded="false">${icon("pencil")}<span>${bi("sketch")}</span></button></div>
<div class="feedback" id="${pid}-fb"></div><div class="hint-slot"></div></article>`;
  return { html, check };
}

function lessonHints(lessonId) {
  const d = PRACTICE[lessonId];
  const withHints = d?.problems.find((p) => p.hints);
  return (
    withHints?.hints || {
      conceptual: {
        en: "What is the question asking for? Find the numbers that matter.",
        es: "¿Qué pide la pregunta? Busca los números importantes.",
      },
      procedural: {
        en: "Write the first step as a number sentence, then do it.",
        es: "Escribe el primer paso como una operación y luego resuélvelo.",
      },
    }
  );
}

function familyStepGame(ref, lessonId) {
  const steps = ref?.steps || [];
  if (steps.length < 2) return "";
  const orderedSteps = steps.map((step) => `<li>${biMath(step)}</li>`).join("");
  const choices = seededShuffle(steps, `${lessonId}-family-step-game`)
    .map(
      ([step, index]) =>
        `<button class="family-step-choice" type="button" data-step-pick data-step-index="${index}" aria-pressed="false"><span class="family-step-position sr" data-step-position></span><span>${biMath(step)}</span></button>`,
    )
    .join("");
  return `<section class="family-step-game" aria-labelledby="family-game-h">
<h3 id="family-game-h">${bi("familyGameTitle")}</h3><p>${bi("familyGameDirections", "span", { n: steps.length })}</p>
<div class="family-game-interactive no-print" data-family-game-active hidden>
<div class="family-step-choices" role="group" aria-label="${UI.familyGameChoices.en} / ${UI.familyGameChoices.es}">${choices}</div>
<ol class="family-step-sequence" data-step-sequence aria-label="${UI.familyGameSequence.en} / ${UI.familyGameSequence.es}"></ol>
<div class="row family-game-controls"><button class="btn primary" type="button" data-step-game-check disabled>${bi("familyGameCheck")}</button><button class="btn quiet" type="button" data-step-game-undo disabled>${bi("familyGameUndo")}</button><button class="btn quiet" type="button" data-step-game-reset>${bi("familyGameReset")}</button></div>
<p class="family-game-feedback" data-step-game-feedback aria-live="polite" aria-atomic="true"></p>
</div>
<noscript><p>${bi("familyGameNoScript")}</p><details><summary>${bi("familyGameReveal")}</summary><ol>${orderedSteps}</ol><p>${bi("familyGameExplain")}</p></details></noscript>
</section>`;
}

function hero(d, kindKey, extraMeta = "") {
  const lessonLabel = {
    en: `Unit ${d.unit} · Lesson ${d.lessonId}`,
    es: `Unidad ${d.unit} · Lección ${d.lessonId}`,
  };
  return `<section class="hero" aria-labelledby="title"><div><p class="eyebrow">${bi(lessonLabel)} · ${h(d.standard)}${d.ccss ? ` (${h(d.ccss)})` : ""} · ${bi(kindKey)}</p>
<h1 id="title">${bi({ en: d.title.en, es: d.title.es || d.title.en })}</h1>
${extraMeta}</div><div>${unitArt(d.unit)}</div></section>`;
}

// Spiral review: two problems from lessons taught EARLIER in the district pacing order (MAP.sequence,
// from data/pacing-unit-ranges.json), never from the same generator as this lesson: the lesson just
// before and one about six lessons back (spaced retrieval). Uncounted; they never change the score.
export function reviewSources(id) {
  const seq = MAP.sequence || [];
  const i = seq.indexOf(id);
  if (i <= 0) return [];
  const spec = (lid) => JSON.stringify(PRACTICE[lid]?.similar || null);
  const own = spec(id);
  const picks = [];
  const usable = (lid) =>
    PRACTICE[lid]?.similar && spec(lid) !== own && !picks.some((x) => spec(x) === spec(lid));
  for (let k = i - 1; k >= 0 && picks.length < 1; k--) if (usable(seq[k])) picks.push(seq[k]);
  for (let k = i - 6; k >= 0 && picks.length < 2; k--) if (usable(seq[k])) picks.push(seq[k]);
  for (let k = i - 2; k >= 0 && picks.length < 2; k--) if (usable(seq[k])) picks.push(seq[k]);
  return picks;
}
function seedOf(s) {
  let x = 7;
  for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) % 99991;
  return x;
}
// The student-facing misconception messages this page can need: every tag on its problems, plus every
// tag the lesson's similar-problem generators produce (the coach's "tempting" problem uses them).
function tipsFor(checks, specs) {
  const tags = new Set();
  const tempt = new Set(); // tags a generator here can build a problem around
  for (const c of Object.values(checks)) {
    for (const t of c.tags || []) if (t) tags.add(t);
    for (const k of c.known || []) if (k.tag) tags.add(k.tag);
  }
  for (const spec of specs)
    for (let seed = 1; seed <= 60; seed++) {
      const g = generate(spec, seed);
      for (const d of g.distractors || [])
        if (d.tag) {
          tags.add(d.tag);
          tempt.add(d.tag);
        }
    }
  return Object.fromEntries(
    [...tags]
      .filter((t) => TAXONOMY_LABELS[t] && TAXONOMY_STUDENT[t])
      .sort()
      .map((t) => [
        t,
        { label: TAXONOMY_LABELS[t], student: TAXONOMY_STUDENT[t], tempt: tempt.has(t) },
      ]),
  );
}

function vocabGrid(list, prefix) {
  if (!list?.length) return "";
  const cards = list
    .map(
      (w, i) =>
        `<div class="word" id="${prefix}-${i}" data-word-idx="${i}"><h3><span>${bi(w.term)}</span><button class="btn quiet" type="button" data-say="#${prefix}-${i}" aria-label="${h(`${UI.listen.en}: ${w.term.en}`)}">${icon("audio")}<span class="sr">${bi("listen")}</span></button></h3><p class="word-prompt no-print">${bi("vocabQuizPrompt")}</p><p class="word-def">${bi(w.def)}</p><div class="word-actions no-print"><button class="btn quiet word-flip" type="button" data-vocab-flip="${i}" hidden>${icon("hint")}<span class="lbl">${bi("vocabReveal")}</span></button><button class="btn quiet word-gotit" type="button" data-vocab-got="${i}" aria-pressed="false">${icon("check")}<span>${bi("vocabGotIt")}</span></button></div></div>`,
    )
    .join("");
  return `<div class="vocab-bar no-print"><p class="vocab-bar-meta" data-vocab-meter aria-live="polite"></p><button class="btn amber" type="button" data-vocab-mode aria-pressed="false">${icon("cards")}<span class="lbl">${bi("vocabQuiz")}</span></button></div><div class="vocab" data-vocab-deck>${cards}</div>`;
}

export function renderHomework(id) {
  const d = PRACTICE[id];
  if (!d) return null;
  const model = MODEL_BY_LESSON[id];
  const cards = [];
  const checks = {};
  let n = 0;
  const stops = [];
  const present = [1, 2, 3].filter((tier) => d.problems.some((p) => p.tier === tier));
  const tiers = [1, 2, 3].map((tier) => {
    const items = d.problems.filter((p) => p.tier === tier);
    if (!items.length) return "";
    const html = items
      .map((p) => {
        n += 1;
        const c = problemCard(p, n, id);
        checks[p.id] = c.check;
        stops.push({ pid: p.id, n, tier });
        return c.html;
      })
      .join("");
    const badge = { 1: "warm", 2: "build", 3: "stretch" }[tier];
    return `<section class="tier tier-${tier}" aria-labelledby="tier-${tier}"><div class="tier-head"><h2 id="tier-${tier}" class="tier-badge">${icon(badge)}${bi(`tier${tier}`)}</h2><p class="tier-note">${bi(`tier${tier}Note`)}</p></div>${html}${tierDone(tier, tier === present.at(-1))}</section>`;
  });
  cards.push(...tiers);
  // Spiral review from earlier lessons.
  const reviewSpecs = [];
  const reviewHtml = reviewSources(id)
    .map((src, j) => {
      const s = PRACTICE[src];
      const p = {
        id: `${id}-r${j + 1}`,
        type: "gen",
        gen: s.similar,
        seed: seedOf(`${id}>${src}`),
        hints: lessonHints(src),
      };
      reviewSpecs.push(s.similar);
      const c = problemCard(p, `R${j + 1}`, src);
      checks[p.id] = { ...c.check, counted: false, review: true, similarSpec: s.similar };
      const from = bi({
        en: `${UI.reviewFrom.en} ${src}: ${s.title.en}`,
        es: `${UI.reviewFrom.es} ${src}: ${s.title.es || s.title.en}`,
      });
      return `<p class="review-from"><a href="/lessons/${src}/practice">${from}</a></p>${c.html}`;
    })
    .join("");
  if (reviewHtml)
    cards.push(
      `<section class="tier tier-review" aria-labelledby="review-h"><div class="tier-head"><h2 id="review-h" class="tier-badge">${icon("retry")}${bi("reviewTitle")}</h2><p class="tier-note">${bi("reviewNote")}</p></div>${reviewHtml}</section>`,
    );
  const goal = `<p class="goal"${d.objective.translation ? ` data-translation="${d.objective.translation}"` : ""}>${bi({ en: d.objective.en, es: d.objective.es || d.objective.en })}</p>`;
  const meta = `<ul class="meta"><li>${bi("minutes", "span", { n: d.minutes })}</li><li>${bi("problemsCount", "span", { n })}</li><li>${bi("savedHere")}</li><li class="streak" hidden></li></ul>
<div class="progress"><div class="progress-track" role="progressbar" aria-label="${UI.progress.en.replace(/\{.*$/, "").trim() || "Progress"}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="0"><div class="progress-fill"></div></div><div class="progress-label" aria-hidden="true"></div></div>
${trail(stops)}${medalShelf(present)}`;
  const vocab = d.vocab.length
    ? `<section class="section print-hide" aria-labelledby="vocab-h"><h2 id="vocab-h">${icon("book")}${bi("vocab")}</h2>${vocabGrid(d.vocab, "w")}</section>`
    : "";
  const reflect = `<section class="section reflect-section" aria-labelledby="reflect-h"><h2 id="reflect-h">${icon("pencil")}${bi("reflect")}</h2>
<fieldset class="rating"><legend>${bi("confidence")}</legend>${[1, 2, 3, 4].map((k) => `<label><input type="radio" name="conf" value="${k}"> ${bi(`conf${k}`)}</label>`).join("")}</fieldset>
<p class="frame">${bi(d.reflect.frame)}</p><label for="reflect-text">${bi("writeReflection")}</label><textarea id="reflect-text"></textarea></section>`;
  const finish = `<div class="row no-print" id="finish-row" style="margin-top:24px"><button class="btn amber" type="button" data-act="finish">${icon("star")}<span>${bi("finish")}</span></button><a class="btn quiet" href="/lessons/${id}/family-guide">${icon("family")}<span>${bi("familyGuide")}</span></a><a class="btn quiet" href="/lessons/${id}/">${icon("book")}<span>${bi("lessonLink")}</span></a><button class="btn quiet" type="button" data-act="reset">${icon("retry")}<span>${bi("startOver")}</span></button></div>
<section class="section finish" id="finish" hidden aria-labelledby="finish-h"><div class="finish-art">${trophy()}${guide("cheer")}</div><h2 id="finish-h" tabindex="-1" style="justify-content:center">${bi("finishTitle")}</h2>
<p class="score"><span class="score-num">0</span> / <span class="score-total">${n}</span></p><p>${bi("firstTry")}</p>${ring()}<div class="finish-medals">${medalShelf(present, "finish")}</div>
<h3>${bi("revisit")}</h3><ul class="revisit"></ul>
<div class="coach" aria-labelledby="coach-h"><h3 id="coach-h">${icon("hint")}${bi("coachTitle")}</h3><div class="coach-body"></div></div>
<div class="code-box" aria-labelledby="code-h"><h3 id="code-h">${icon("key")}${bi("codeTitle")}</h3><p class="code" translate="no"></p><p class="tier-note">${bi("codeNote")}</p><button class="btn quiet" type="button" data-act="copy-code">${icon("copy")}<span class="lbl">${bi("copyCode")}</span></button></div>
<div class="teacher-card"><h3>${icon("star")} ${bi("showTeacher")}</h3><dl><dt>${bi("lesson")}</dt><dd>${h(id)} · ${bi(d.title.es ? d.title : { en: d.title.en, es: d.title.en })}</dd><dt>${bi("date")}</dt><dd class="tc-date"></dd><dt>${bi("score")}</dt><dd class="tc-score"></dd><dt>${bi("confidenceShort")}</dt><dd class="tc-conf"></dd><dt>${bi("revisit")}</dt><dd class="tc-revisit"></dd></dl><p class="tier-note">${bi("showTeacherNote")}</p></div></section>
<dialog id="reset-dialog"><p>${bi("confirmStart")}</p><div class="row"><button class="btn primary" type="button" data-act="reset-yes">${bi("yes")}</button><button class="btn quiet" type="button" data-act="reset-no">${bi("no")}</button></div></dialog>`;
  const body = `${topBar()}<main id="main">${hero(d, "homework", goal + meta)}
<noscript><p class="section">${bi("noJs")}</p></noscript>
<section class="section print-hide" aria-labelledby="ref-h"><h2 id="ref-h">${icon("play")}${bi("refresher")}</h2><p class="tier-note">${bi("refresherNote")}</p><h3>${bi(d.refresher.title)}</h3>${player(d.refresher, "refresher")}</section>
${model ? renderModelStudio(model, false) : ""}
${cards.join("")}${vocab}${reflect}${finish}</main>
<footer class="foot"><p>${bi("savedHere")} · ${h(d.standard)}</p></footer>`;
  return shell({
    title: `${id} ${d.title.en} · Homework practice · EduWonderLab`,
    description: `Homework practice for Lesson ${id}, ${d.title.en}: worked example, ${n} problems with hints, English and Spanish.`,
    body,
    page: "pfa-homework",
    model,
    canonical: `/lessons/${id}/practice`,
    data: {
      lessonId: id,
      similar: d.similar,
      problems: checks,
      lessonHints: lessonHints(id),
      guideThink: `<span class="hint-guide">${guide("think")}</span>`,
      tips: tipsFor(checks, [d.similar, ...reviewSpecs].filter(Boolean)),
    },
  });
}

// ---------------------------------------------------------------------------------------------
// Family guide
export function renderFamily(id) {
  const f = FAMILY[id];
  const d = PRACTICE[id];
  if (!f || !d) return null;
  const model = MODEL_BY_LESSON[id];
  const guided = f.unit >= 2 && f.unit <= 9 && f.tryIt.length > 1;
  const doDont =
    f.doThis && f.notThat
      ? `<div class="do-dont"><div class="do"><h3>${icon("check")} ${bi("famDo")}</h3><p>${biMath(f.doThis)}</p>${f.doWhy ? `<p>${biMath(f.doWhy)}</p>` : ""}</div><div class="dont"><h3>${bi("famDont")}</h3><p>${biMath(f.notThat)}</p></div></div>`
      : "";
  const words = vocabGrid(f.words, "fw");
  const jumpLinks = [
    ["tonight", "star", "jumpPlan"],
    ["learn-h", "book", "jumpIdea"],
    ["how-h", "play", "jumpExample"],
    ...(model ? [["math-model", "compass", "jumpModel"]] : []),
    ...(f.words.length ? [["words-h", "cards", "jumpWords"]] : []),
    ["try", "family", "jumpTry"],
    ["talk-h", "explain", "jumpTalk"],
  ]
    .map(([href, ic, key]) => `<a href="#${href}">${icon(ic)}<span>${bi(key)}</span></a>`)
    .join("");
  const jumpNav = `<nav class="jump-nav no-print" aria-label="${UI.jumpLabel.en}">${jumpLinks}</nav>`;
  const views = [
    ["learn", "learn-h", "book", "familyViewLearn"],
    ["practice", "try", "pencil", "familyViewPractice"],
    ["help", "talk-h", "explain", "familyViewHelp"],
  ];
  const viewCards = views
    .map(
      ([view, target, ic, label]) =>
        `<a href="#${target}" data-family-card="${view}">${icon(ic)}<span>${bi(label)}</span></a>`,
    )
    .join("");
  const familyNav = guided
    ? `<nav class="family-views no-print" aria-label="${UI.familyViewNav.en} / ${UI.familyViewNav.es}" data-family-views>${viewCards}</nav>`
    : jumpNav;
  const openView = (view) => (guided ? `<div data-family-view="${view}">` : "");
  const closeView = guided ? "</div>" : "";
  const tryIt = f.tryIt
    .map((q, i) => {
      const prompt = guided
        ? `<h3 class="try-number no-print" tabindex="-1">${bi("problemOf", "span", { n: i + 1, total: f.tryIt.length })}</h3><p><strong class="print-only">${i + 1}.</strong> ${biMath(q.prompt)}</p>`
        : `<p><strong>${i + 1}.</strong> ${biMath(q.prompt)}</p>`;
      const frame = guided ? `<p class="try-frame no-print">${bi("explainStart")}</p>` : "";
      const revealLabel = guided
        ? `<span class="try-show-answer">${bi("famShow")}</span><span class="try-hide-answer">${bi("hideAnswer")}</span>`
        : bi("famShow");
      return `<div class="aitem">${prompt}<details class="reveal"><summary>${icon("hint")} ${revealLabel}</summary><div class="reveal-body"><p><strong>${biMath(q.answer)}</strong></p><p>${biMath(q.why)}</p>${frame}</div></details></div>`;
    })
    .join("");
  const tryControls = guided
    ? `<div class="try-controls no-print" hidden><button class="btn quiet" type="button" data-try-prev>${bi("previousProblem")}</button><button class="btn primary" type="button" data-try-next>${bi("nextProblem")}</button><a class="btn primary" href="#talk-h" data-try-talk hidden>${bi("talkAboutIt")}</a></div>`
    : "";
  const body = `${topBar(undefined, guided)}<main id="main">
<section class="hero family-hero${guided ? " family-hero-guided" : ""}" aria-labelledby="title"><div><p class="eyebrow">${bi({ en: `Unit ${f.unit} · Lesson ${id}`, es: `Unidad ${f.unit} · Lección ${id}` })} · ${bi("forFamilies")}</p><h1 id="title">${bi({ en: f.title.en, es: f.title.es || f.title.en })}</h1><p class="goal">${bi("famOptional")}</p></div><div>${scene("home", null)}</div></section>
${familyNav}
${guided ? "" : familyPlan()}
${openView("learn")}
<section class="section" aria-labelledby="learn-h"><h2 id="learn-h">${icon("book")}${bi("famLearning")}</h2><p>${biMath(f.learning)}</p><h3>${bi("famWhy")}</h3><p>${biMath(f.whyItMatters)}</p></section>
<section class="section" aria-labelledby="how-h"><h2 id="how-h">${icon("play")}${bi("famHow")}</h2>${player(d.refresher, "family-example")}${doDont}</section>
${model ? renderModelStudio(model, true) : ""}
<section class="section" aria-labelledby="words-h"><h2 id="words-h">${icon("lang")}${bi("famWords")}</h2>${words}</section>
${closeView}
${openView("practice")}
<section class="section try-section" id="try" aria-labelledby="try-h"${guided ? ' data-guided tabindex="-1"' : ""}><h2 id="try-h">${icon("family")}${bi("famTry")}</h2>${guided ? `<p class="no-print">${bi("tryTogetherNote")}</p>` : ""}${guided ? '<div class="try-toolbar no-print">' : ""}<p class="tried-meter no-print" aria-live="polite" hidden></p>${guided ? `<button class="btn quiet" type="button" data-try-mode hidden>${bi("showAllProblems")}</button></div>` : ""}${tryIt}${tryControls}<p class="print-only fam-answers"><strong>${bi({ en: "Answers for the grown-up:", es: "Respuestas para el adulto:" })}</strong> ${f.tryIt.map((q, i) => `${i + 1}) ${biMath(q.answer)}`).join(" · ")}</p></section>
${guided ? familyStepGame(d.refresher, id) : ""}
${closeView}
${openView("help")}
<section class="section" aria-labelledby="talk-h"><h2 id="talk-h"${guided ? ' tabindex="-1"' : ""}>${icon("explain")}${bi("famTalk")}</h2><p class="tier-note">${bi("famTalkNote")}</p><ul class="talk" data-deck>${f.conversation.map((c) => `<li>${icon("explain")}<span>${biMath(c)}</span></li>`).join("")}</ul></section>
<section class="section" aria-labelledby="stuck-h"><h2 id="stuck-h">${icon("hint")}${bi("famStuck")}</h2><ol>${f.stuck.map((s) => `<li>${biMath(s)}</li>`).join("")}</ol>
<div class="row no-print"><a class="btn primary" href="/lessons/${id}/practice">${icon("pencil")}<span>${bi("famPractice")}</span></a><button class="btn quiet" type="button" data-act="print">${icon("print")}<span>${bi("famPrint")}</span></button><a class="btn quiet" href="/practice-hub/family/unit-${f.unit}">${icon("family")}<span>${bi("familyHub")}</span></a></div></section>
${guided ? familyPlan() : ""}
${closeView}
${guided ? `<p class="family-guide-back no-print"><a href="/practice-hub/family/">${bi("findLesson")}</a></p>` : ""}
</main><footer class="foot"><p>${bi("famOptional")} · ${h(f.standard)}</p></footer>`;
  return shell({
    title: `${id} ${f.title.en} · Family guide · EduWonderLab`,
    description: `Family guide for Lesson ${id}, ${f.title.en}, in English and Spanish: what your child is learning, an example, words to know, and problems to try together.`,
    body,
    page: "pfa-family",
    model,
    canonical: `/lessons/${id}/family-guide`,
    data: { lessonId: id, similar: d.similar, problems: {} },
  });
}

// ---------------------------------------------------------------------------------------------
// Assignment and key
function assignmentItems(d) {
  const out = d.assignment
    .map((p) => {
      if (p.type === "table") {
        const tk = tableTask(p.gen, p.seed);
        const ans = tk.blanks.map((b) => b.answer).join(", ");
        return {
          p,
          block: tableBody(tk, p.id, { print: true }),
          keyBlock: tableBody(tk, p.id, { key: true }),
          answer: { en: ans, es: ans },
          steps: tk.steps,
          tag: p.misconception,
        };
      }
      if (p.type === "line") {
        const tk = lineTask(p.gen, p.seed);
        return {
          p,
          block: lineBody(tk, p.id, { print: true }),
          answer: { en: tk.answerText, es: tk.answerTextEs || tk.answerText },
          steps: tk.steps,
          tag: p.misconception,
        };
      }
      if (p.type === "gen") {
        const g = generate(p.gen, p.seed);
        return {
          p,
          prompt: g.stem,
          visual: g.visual,
          choices: g.kind === "mc" ? g.choices.map((c) => ({ en: c, es: c })) : null,
          unit: g.unit || null,
          answer: g.unit
            ? { en: `${g.answer} ${g.unit.en}`, es: `${g.answer} ${g.unit.es}` }
            : { en: g.answer, es: g.answer },
          steps: g.steps,
          tag: p.misconception,
        };
      }
      if (p.type === "mc")
        return {
          p,
          prompt: p.prompt,
          choices: p.choices.map((c) => c.text),
          answer: (() => {
            const k = p.choices.findIndex((c) => c.correct);
            return {
              en: `${String.fromCharCode(65 + k)}. ${p.choices[k].text.en}`,
              es: `${String.fromCharCode(65 + k)}. ${p.choices[k].text.es}`,
            };
          })(),
          steps: p.solution,
          tag: p.misconception,
        };
      if (p.type === "numeric")
        return {
          p,
          prompt: p.prompt,
          answer: { en: p.answer, es: p.answer },
          steps: p.solution,
          tag: p.misconception,
        };
      if (p.type === "select")
        return {
          p,
          prompt: p.prompt,
          options: p.options.map((o) => o.text),
          answer: {
            en: p.options
              .filter((o) => o.correct)
              .map((o) => o.text.en)
              .join("; "),
            es: p.options
              .filter((o) => o.correct)
              .map((o) => o.text.es)
              .join("; "),
          },
          steps: p.solution,
          tag: p.misconception,
        };
      if (p.type === "match")
        return {
          p,
          prompt: p.prompt,
          pairs: p.pairs,
          answer: {
            en: p.pairs.map((x) => `${x.left.en} → ${x.right.en}`).join("; "),
            es: p.pairs.map((x) => `${x.left.es} → ${x.right.es}`).join("; "),
          },
          steps: p.solution,
          tag: p.misconception,
        };
      if (p.type === "error")
        return {
          p,
          prompt: p.prompt,
          work: p.steps,
          answer: {
            en: `Step ${p.errorStep + 1}. ${p.fix.en}`,
            es: `Paso ${p.errorStep + 1}. ${p.fix.es}`,
          },
          steps: p.solution,
          tag: p.misconception,
        };
      return null;
    })
    .filter(Boolean);
  const anchor = out.find((x) => x.p.type === "gen") || out.find((x) => !x.block) || out[0];
  const k = out.indexOf(anchor) + 1;
  out.push({
    p: { type: "explain", misconception: anchor.tag },
    prompt: {
      en: `Explain how you solved problem ${k}. Use the frame: "I know ___ because ___."`,
      es: `Explica cómo resolviste el problema ${k}. Usa el marco: "Sé que ___ porque ___."`,
    },
    explain: true,
    answer: {
      en: "Answers vary. A strong answer names the steps below and checks the result.",
      es: "Las respuestas varían. Una respuesta completa nombra los pasos de abajo y comprueba el resultado.",
    },
    steps: anchor.steps,
    tag: anchor.tag,
  });
  return out;
}

function assignmentHeader(d, key) {
  return `<section class="hero" aria-labelledby="title"><div><p class="eyebrow">${bi({ en: `Unit ${d.unit} · Lesson ${d.lessonId}`, es: `Unidad ${d.unit} · Lección ${d.lessonId}` })} · ${bi("standard")} ${h(d.standard)}${d.ccss ? ` (${h(d.ccss)})` : ""} ${key ? `<span class="teacher-only">${bi("keyTitle")}</span>` : ""}</p>
<h1 id="title">${bi({ en: d.title.en, es: d.title.es || d.title.en })}</h1><p class="goal"${d.objective.translation ? ` data-translation="${d.objective.translation}"` : ""}>${bi({ en: d.objective.en, es: d.objective.es || d.objective.en })}</p>
<ul class="meta"><li>${bi("minutes", "span", { n: 20 })}</li><li>${bi("assignment")}</li></ul></div><div>${unitArt(d.unit)}</div></section>`;
}

function renderAssignmentPage(id, key) {
  const d = PRACTICE[id];
  if (!d) return null;
  const items = assignmentItems(d);
  const list = items
    .map((it, i) => {
      const choices = it.choices
        ? `<ol type="A">${it.choices.map((c) => `<li>${biMath(c)}</li>`).join("")}</ol>`
        : "";
      const options = it.options
        ? `<ul>${it.options.map((o) => `<li>☐ ${biMath(o)}</li>`).join("")}</ul>`
        : "";
      const pairs = it.pairs
        ? `<div class="match-grid" style="grid-template-columns:1fr 1fr"><ol>${it.pairs.map((x) => `<li>${biMath(x.left)}</li>`).join("")}</ol><ol type="A">${seededShuffle(
            it.pairs,
            `${id}-${i}`,
          )
            .map(([x]) => `<li>${biMath(x.right)}</li>`)
            .join("")}</ol></div>`
        : "";
      const work = it.work
        ? `<ol class="work-steps">${it.work.map((s) => `<li><strong>${bi(s.label)}:</strong> ${biMath(s.work)}</li>`).join("")}</ol>`
        : "";
      const vis = it.visual ? `<div class="p-visual">${renderVisual(it.visual)}</div>` : "";
      const keyBox = key
        ? `<div class="key-answer"><strong>${bi("asAnswer")}:</strong> ${biMath(it.answer)}${it.steps ? `<ol class="lang-en" lang="en">${(it.steps.en || []).map((s) => `<li>${mathText(s)}</li>`).join("")}</ol><ol class="lang-es" lang="es">${(it.steps.es || []).map((s) => `<li>${mathText(s)}</li>`).join("")}</ol>` : ""}${it.tag && TAXONOMY_LABELS[it.tag] ? `<p><strong>${bi("keyMisconception")}:</strong> ${bi(TAXONOMY_LABELS[it.tag])}</p>` : ""}</div>`
        : it.block
          ? ""
          : `<p class="tier-note">${bi("asWork")}</p><div class="workspace"></div><p>${bi("asAnswer")}: </p><div class="answer-line"></div>`;
      const frame =
        it.explain && !key ? `<div class="answer-line"></div><div class="answer-line"></div>` : "";
      return `<div class="aitem" id="a${i + 1}"><h2 style="font-size:1.05rem"><span class="p-num" aria-hidden="true">${i + 1}</span><span class="sr">${bi("problem")} ${i + 1}</span></h2>${it.block ? (key && it.keyBlock ? it.keyBlock : it.block) : `<p>${biMath(it.prompt)}</p>`}${vis}${choices}${options}${pairs}${work}${frame}${keyBox}</div>`;
    })
    .join("");
  const directions = key
    ? `<p class="tier-note">${bi("keyNote")}</p>`
    : `<h2>${bi("asDirections")}</h2><ol class="directions">${["asD1", "asD2", "asD3", "asD4"].map((k) => `<li>${bi(k)}</li>`).join("")}</ol><p>${bi("asName")}: ______________________</p>`;
  const body = `${topBar(key ? "/practice-hub/" : "/curriculum/units/")}<main id="main">${assignmentHeader(d, key)}<section class="section">${directions}</section><section class="section aitems" aria-label="${UI.assignment.en}">${list}</section>
<div class="row no-print" style="margin-top:24px"><button class="btn primary" type="button" data-act="print">${icon("print")}<span>${bi("print")}</span></button>${key ? `<a class="btn quiet" href="/lessons/${id}/assignment">${bi("assignment")}</a>` : `<a class="btn quiet" href="/lessons/${id}/practice">${bi("homework")}</a>`}</div></main>`;
  return shell({
    title: `${id} ${d.title.en} · ${key ? "Assignment answer key" : "Assignment"} · EduWonderLab`,
    description: key
      ? `Answer key for the Lesson ${id} assignment, with full solutions.`
      : `Printable assignment for Lesson ${id}, ${d.title.en}, in English and Spanish.`,
    body,
    page: key ? "pfa-answer-key" : "pfa-assignment",
    canonical: `/lessons/${id}/${key ? "assignment-answer-key" : "assignment"}`,
    noindex: key,
    data: { lessonId: id, problems: {} },
  });
}
export const renderAssignment = (id) => renderAssignmentPage(id, false);
export const renderAnswerKey = (id) => renderAssignmentPage(id, true);

// ---------------------------------------------------------------------------------------------
// Hubs
function unitTitle(u) {
  return typeof u.title === "object" ? u.title : { en: String(u.title), es: String(u.title) };
}

export function renderHub() {
  const units = MAP.units
    .map((u) => {
      const rows = u.lessons
        .map((lid) => {
          const L = MAP.lessons.find((x) => x.id === lid);
          const links = [
            ["homework", L.urls.homework, "pencil", true],
            ["familyGuide", L.urls.family, "family", true],
            ["assignment", L.urls.assignment, "mc", true],
            ["answerKey", L.urls.answerKey, "key", false],
          ];
          const kindOf = {
            homework: "practice",
            familyGuide: "family-guide",
            assignment: "assignment",
          };
          return `<tr><td><strong>${h(lid)}</strong></td><td>${h(L.title)}<br><span class="tier-note">${h(L.standard)}</span></td><td><div class="hub-links">${links
            .map(
              ([k, url, , student]) =>
                `<a class="btn quiet" href="${url}"><span>${bi(k)}</span></a>${student ? `<button class="btn quiet" type="button" data-act="copy" data-url="${url}" aria-label="${h(`${UI.copyLink.en}: ${UI[k].en} ${lid}`)}">${icon("copy")}<span class="lbl sr">${bi("copyLink")}</span></button><details class="qr-pop"><summary class="btn quiet" aria-label="${h(`QR: ${UI[k].en} ${lid}`)}">${icon("qr")}</summary><div class="qr-card"><img src="/practice-hub/qr/${lid}/${kindOf[k]}.svg" width="176" height="176" loading="lazy" alt="${h(`QR code for ${UI[k].en}, lesson ${lid}`)}"></div></details>` : `<span class="teacher-only">${bi({ en: "Teacher sign-in", es: "Acceso docente" })}</span>`}`,
            )
            .join("")}</div></td></tr>`;
        })
        .join("");
      return `<section class="section hub-unit" aria-labelledby="u${u.number}"><h2 id="u${u.number}">${bi("unit")} ${u.number}: ${bi(unitTitle(u))}</h2><p><a class="btn quiet" href="${u.familyHub}">${icon("family")}<span>${bi("familyHub")}</span></a></p><table class="hub-table"><thead><tr><th scope="col">${bi("lesson")}</th><th scope="col">${bi("standard")}</th><th scope="col">${bi("homework")} · ${bi("familyGuide")} · ${bi("assignment")} · ${bi("answerKey")}</th></tr></thead><tbody>${rows}</tbody></table></section>`;
    })
    .join("");
  const body = `${topBar("/curriculum/")}<main id="main"><section class="hero" aria-labelledby="title"><div><p class="eyebrow">${bi({ en: "For teachers", es: "Para docentes" })}</p><h1 id="title">${bi("hubTitle")}</h1><p>${bi("hubIntro")}</p><p class="row"><a class="btn amber" href="/practice-hub/family/">${icon("family")}<span>${bi({ en: "Family pages by unit", es: "Páginas para familias por unidad" })}</span></a><a class="btn primary" href="/practice-hub/insights">${icon("star")}<span>${bi("insOpenHub")}</span></a></p></div><div>${guide("happy")}</div></section>${units}</main>`;
  return shell({
    title: "Practice, family and assignments · EduWonderLab",
    description:
      "Every core lesson's homework practice, family guide, assignment and answer key, with copy-link and QR codes.",
    body,
    page: "pfa-hub",
    canonical: "/practice-hub/",
    data: { lessonId: "hub", problems: {} },
  });
}

export function renderFamilyHub(n, letter = false) {
  const u = MAP.units.find((x) => x.number === n);
  if (!u) return null;
  const ut = unitTitle(u);
  const items = u.lessons.map((lid) => ({ lid, f: FAMILY[lid] })).filter((x) => x.f);
  if (letter) {
    const body = `${topBar(`/practice-hub/family/unit-${n}`)}<main id="main"><section class="section"><div class="letter-art no-print">${unitArt(n)}</div><p class="eyebrow">${bi("unit")} ${n}</p><h1 id="title">${bi(ut)}</h1><p>${bi("famLetterGreeting")}</p><p>${bi({ en: UI.famLetterBody.en.replace("{title}", ut.en), es: UI.famLetterBody.es.replace("{title}", ut.es) })}</p>
<ol>${items.map(({ lid, f }) => `<li><strong>${h(lid)} ${bi({ en: f.title.en, es: f.title.es || f.title.en })}:</strong> ${biMath(f.bigIdea)}</li>`).join("")}</ol>
<p>${bi("famOptional")}</p><p>${bi("famLetterClose")}</p><p class="tier-note">${ORIGIN.replace("https://", "")}/practice-hub/family/unit-${n}</p>
<div class="row no-print"><button class="btn primary" type="button" data-act="print">${icon("print")}<span>${bi("print")}</span></button></div></section></main>`;
    return shell({
      title: `Unit ${n} at a glance · Family letter · EduWonderLab`,
      description: `A printable family letter for Unit ${n}, English and Spanish.`,
      body,
      page: "pfa-family-letter",
      canonical: `/practice-hub/family/unit-${n}/letter`,
      data: { lessonId: `u${n}`, problems: {} },
    });
  }
  const hasGuideShortcuts = n >= 2 && n <= 9;
  const cards = items
    .map(({ lid, f }) => {
      const tags = (f.words || []).slice(0, 4);
      const wordStrip = tags.length
        ? `<ul class="word-tags" aria-label="${UI.famWords.en}">${tags.map((w) => `<li>${bi(w.term)}</li>`).join("")}</ul>`
        : "";
      return `<article class="section lesson-card"><div class="lesson-card-top"><p class="eyebrow">${bi({ en: `Lesson ${lid}`, es: `Lección ${lid}` })}</p><span class="lesson-done-pill no-print" data-lesson-done="${h(lid)}" hidden>${icon("check")}<span>${bi("lessonDonePill")}</span></span></div><h2>${bi({ en: f.title.en, es: f.title.es || f.title.en })}</h2><p>${biMath(f.learning)}</p>${wordStrip}<div class="row"><a class="btn primary" href="/lessons/${lid}/family-guide">${icon("family")}<span>${bi("familyGuide")}</span></a><a class="btn quiet" href="/lessons/${lid}/practice">${icon("pencil")}<span>${bi("homework")}</span></a></div></article>`;
    })
    .join("");
  const body = `${topBar("/curriculum/units/", hasGuideShortcuts)}<main id="main"><section class="hero" aria-labelledby="title"><div><p class="eyebrow">${bi("forFamilies")}</p><h1 id="title">${bi("famHubTitle", "span", { n })}</h1><p class="goal">${bi(ut)}</p>${hasGuideShortcuts ? `<div class="row no-print"><a class="btn primary" href="#unit-lessons">${bi("seeLessons")}</a><a class="btn quiet" href="/practice-hub/family/">${bi("familyHome")}</a></div>` : ""}</div><div>${unitArt(n)}</div></section>
<section class="section" aria-labelledby="howto"><h2 id="howto">${icon("hint")}${bi("famHubHow")}</h2><p>${bi("famHubHowBody")}</p><p><a class="btn amber" href="/practice-hub/family/unit-${n}/letter">${icon("print")}<span>${bi("famLetter")}</span></a></p></section>${unitPath(items.map(({ lid, f }) => ({ lid, title: { en: f.title.en, es: f.title.es || f.title.en } })))}${renderModelGallery(n)}<div class="lesson-grid"${hasGuideShortcuts ? ' id="unit-lessons" tabindex="-1"' : ""}>${cards}</div></main>`;
  return shell({
    title: `Unit ${n} family practice · EduWonderLab`,
    description: `Family pages for every lesson in Unit ${n}, English and Spanish, plus a printable unit letter.`,
    body,
    page: "pfa-family-hub",
    canonical: `/practice-hub/family/unit-${n}`,
    data: { lessonId: `u${n}`, problems: {} },
  });
}

export function renderFamilyIndex() {
  const cards = MAP.units
    .map((u) => {
      const famLids = u.lessons.filter((lid) => FAMILY[lid]);
      return `<article class="section unit-card"><div class="unit-card-art">${unitArt(u.number)}</div><div><div class="unit-card-head"><p class="eyebrow">${bi("unit")} ${u.number}</p><span class="unit-count-pill">${bi("lessonsCount", "span", { n: famLids.length })}</span></div><h2>${bi(unitTitle(u))}</h2>${unitMeter(famLids)}<div class="row"><a class="btn primary" href="${u.familyHub}">${icon("family")}<span>${bi("famHubTitle", "span", { n: u.number })}</span></a><a class="btn quiet" href="${u.familyHub}/letter">${icon("print")}<span>${bi("famLetter")}</span></a></div></div></article>`;
    })
    .join("");
  const body = `${topBar("/curriculum/", true)}<main id="main">
<section class="hero family-index-hero" aria-labelledby="title"><div><h1 id="title">${bi({ en: "Family practice at home", es: "Práctica en familia en casa" })}</h1><p class="goal">${bi("famOptional")}</p><p>${bi("familyStart")}</p><p class="row no-print"><a class="btn primary" href="#family-finder" id="find-jump" hidden>${bi("findLesson")}</a><a class="btn quiet" href="#family-units">${bi("browseUnits")}</a><a class="btn quiet" href="#studio-gallery-heading">${bi(STUDIO_COPY.explore)}</a></p></div><div>${scene("home")}</div></section>
<section class="section family-finder no-print" id="family-finder" aria-labelledby="find-h" role="search" tabindex="-1" hidden>
<h2 id="find-h">${icon("book")}${bi("findLesson")}</h2>
<label for="find-lesson">${bi("findLabel")}</label>
<p class="tier-note" id="find-example">${bi("findExample")}</p>
<div class="find-controls"><input type="search" id="find-lesson" aria-describedby="find-example" autocomplete="off"><button class="btn quiet" type="button" id="find-clear" hidden>${bi("clearSearch")}</button></div>
<p class="find-status" id="find-status" role="status"></p><ul class="find-results" id="find-results" hidden></ul>
</section>
<section id="this-week" class="this-week no-print" hidden></section>
<section aria-labelledby="family-units"><h2 id="family-units" tabindex="-1">${bi("browseUnits")}</h2><div class="unit-grid">${cards}</div></section>${renderModelGallery()}</main>`;
  const unitTitles = Object.fromEntries(MAP.units.map((u) => [u.number, unitTitle(u)]));
  const titles = Object.fromEntries(
    MAP.lessons
      .filter((l) => FAMILY[l.id])
      .map((l) => {
        const f = FAMILY[l.id];
        const unit = unitTitles[l.unit];
        const terms = [f.title, unit, ...f.words.map((w) => w.term)];
        return [
          l.id,
          { ...f.title, u: l.unit, terms: terms.flatMap((term) => [term.en, term.es]).join(" ") },
        ];
      }),
  );
  return shell({
    title: "Family practice at home · EduWonderLab",
    description: "Bilingual family pages for every Grade 6 math unit, with printable unit letters.",
    body,
    page: "pfa-family-index",
    canonical: "/practice-hub/family/",
    data: { lessonId: "families", problems: {}, calendar: MAP.calendar, titles },
  });
}

// Class insights: a teacher pastes the class codes students got on their finish cards; the page
// decodes them in the browser (insight-code.js) and shows what the class understands and what to
// reteach. No request is made with the codes, nothing is stored, and the codes hold no names.
function sampleCodes() {
  // A made-up class of 24 for Lesson 6-6, so a teacher can see the page before real codes exist.
  const tags = [
    "op-multiplied-instead-of-added",
    "algebra-distributive-partial",
    "property-order-vs-grouping",
  ];
  const total = PRACTICE["6-6"]?.problems.length || 9; // the real page's problem count
  return Array.from({ length: 24 }, (_, k) => {
    const missed = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6, 1, 2, 3, 4, 0, 7, 2, 3][k];
    const score = Math.max(0, total - missed);
    const miss = Array.from({ length: total - score }, (__, j) => 1 + ((k * 3 + j * 4) % total));
    return encodeInsight({
      lessonId: "6-6",
      score,
      total,
      conf: 1 + (k % 4),
      revisit: [...new Set(miss)],
      tags: missed <= 1 ? [] : tags.slice(k % 2, (k % 2) + 1 + (missed >= 4 ? 1 : 0)),
      review: k % 3,
    });
  });
}
export function renderInsights() {
  const lessons = Object.fromEntries(
    MAP.lessons.map((L) => [
      L.id,
      { title: { en: L.title, es: PRACTICE[L.id]?.title?.es || L.title }, standard: L.standard },
    ]),
  );
  const tax = Object.fromEntries(
    TAG_LIST.filter((t) => TAXONOMY_LABELS[t]).map((t) => [
      t,
      { label: TAXONOMY_LABELS[t], watch: TAXONOMY_WATCH[t] || "" },
    ]),
  );
  const body = `${topBar("/practice-hub/")}<main id="main"><section class="hero" aria-labelledby="title"><div><p class="eyebrow">${bi({ en: "For teachers", es: "Para docentes" })}</p><h1 id="title">${bi("insTitle")}</h1><p>${bi("insIntro")}</p><p class="tier-note">${bi("insPrivacy")}</p></div><div>${guide("think")}</div></section>
<section class="section no-print" aria-labelledby="paste-h"><h2 id="paste-h">${icon("pencil")}<label for="ins-codes">${bi("insPaste")}</label></h2><textarea id="ins-codes" rows="8" spellcheck="false" autocomplete="off"></textarea>
<div class="row"><button class="btn primary" type="button" data-act="ins-show">${icon("check")}<span>${bi("insShow")}</span></button><button class="btn quiet" type="button" data-act="ins-sample">${icon("retry")}<span>${bi("insSample")}</span></button><button class="btn quiet" type="button" data-act="print">${icon("print")}<span>${bi("print")}</span></button></div></section>
<div id="ins-out" aria-live="polite"></div></main>`;
  return shell({
    title: "Class insights from practice codes · EduWonderLab",
    description:
      "Paste the class codes students get when they finish a practice page to see the class average, the problems to reteach and the misconceptions to address. Decoded in the browser; nothing is sent.",
    body,
    page: "pfa-insights",
    canonical: "/practice-hub/insights",
    data: { lessonId: "insights", problems: {}, lessons, tax, sample: sampleCodes() },
  });
}

export function renderQr(id, kind) {
  if (!PRACTICE[id] || !["practice", "family-guide", "assignment"].includes(kind)) return null;
  return qrSvg(`${ORIGIN}/lessons/${id}/${kind}`, { px: 176 });
}

// ---------------------------------------------------------------------------------------------
// Router. Returns a Response, or null when the path is not a PFA page.
const LESSON_ROUTE =
  /^\/lessons\/(\d{1,2}-\d{1,2})\/(practice|family-guide|assignment|assignment-answer-key)\/?$/;
export function routePfa(pathname) {
  let m = pathname.match(LESSON_ROUTE);
  if (m) {
    const [, id, kind] = m;
    const html = {
      practice: renderHomework,
      "family-guide": renderFamily,
      assignment: renderAssignment,
      "assignment-answer-key": renderAnswerKey,
    }[kind](id);
    return html ? { status: 200, type: "text/html; charset=utf-8", body: html } : null;
  }
  if (/^\/practice-hub\/?$/.test(pathname))
    return { status: 200, type: "text/html; charset=utf-8", body: renderHub() };
  if (/^\/practice-hub\/insights\/?$/.test(pathname))
    return { status: 200, type: "text/html; charset=utf-8", body: renderInsights() };
  if (/^\/practice-hub\/family\/?$/.test(pathname))
    return { status: 200, type: "text/html; charset=utf-8", body: renderFamilyIndex() };
  m = pathname.match(/^\/practice-hub\/family\/unit-(\d{1,2})(\/letter)?\/?$/);
  if (m) {
    const html = renderFamilyHub(Number(m[1]), !!m[2]);
    return html ? { status: 200, type: "text/html; charset=utf-8", body: html } : null;
  }
  m = pathname.match(
    /^\/practice-hub\/qr\/(\d{1,2}-\d{1,2})\/(practice|family-guide|assignment)\.svg$/,
  );
  if (m) {
    const svg = renderQr(m[1], m[2]);
    return svg ? { status: 200, type: "image/svg+xml", body: svg } : null;
  }
  return null;
}

export function pfaResponse(pathname) {
  const r = routePfa(pathname);
  if (!r) return null;
  return new Response(r.body, {
    status: r.status,
    headers: {
      "content-type": r.type,
      "cache-control": "public, max-age=300",
      "x-content-type-options": "nosniff",
      "x-pfa-build": BUILD,
    },
  });
}

export { t };
