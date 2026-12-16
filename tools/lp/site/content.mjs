// Content + Language library: /content/, /content/<area>/, /content/<area>/grade-<n>/, /content/<area>/grade-<n>/<slug>/.
import fs from "node:fs";
import { art, sectionHead } from "./atlas.mjs";
import { AREAS } from "./data.mjs";
import { icon } from "./icons.mjs";
import { postcardPanel, unitEntry } from "./postcards.mjs";
import { ELD, esc, gradeName, html, raw } from "./util.mjs";
import { vocabCards } from "./words.mjs";

// Math Fluency Lab crosswalk (docs/fluency-lab-crosswalk.json): grade-band deep links for the /content/math hub,
// since lp/content/math has authored unit pages for Grade 6 only but the Lab itself is built out K-8.
const FLUENCY_CROSSWALK = JSON.parse(
  fs.readFileSync(new URL("../../../docs/fluency-lab-crosswalk.json", import.meta.url), "utf8"),
);

// Codes checked on 2026-11-27 (docs/sources.md). Anything else shows [VERIFY].
export const VERIFIED_CODES = new Set([
  "1.GR.A.2",
  "1.MD.B.3",
  "1.NBT.A.1",
  "1.NBT.B.2",
  "1.NBT.B.3",
  "1.OA.B.4",
  "1.OA.C.6",
  "1.OA.D.8",
  "2.DS.A.1",
  "2.MD.C.8",
  "2.NBT.A.1",
  "2.NBT.A.2",
  "2.NBT.A.4",
  "2.NBT.B.5",
  "2.NBT.B.7",
  "2.OA.B.2",
  "2.OA.C.3",
  "3-ESS2-1",
  "3.GR.A.2",
  "3.MD.C.7",
  "3.MD.D.8",
  "3.NBT.A.1",
  "3.NBT.A.2",
  "3.NBT.A.3",
  "3.NF.A.3",
  "3.OA.C.7",
  "4-ESS2-1",
  "4.GR.A.1",
  "4.NBT.A.1",
  "4.NBT.A.3",
  "4.NBT.B.4",
  "4.NBT.B.5",
  "4.NBT.B.6",
  "4.NF.A.1",
  "4.NF.A.2",
  "4.OA.B.4",
  "5-PS1-2",
  "5.MD.C.5",
  "5.NBT.A.3",
  "5.NBT.B.5",
  "5.NBT.B.6",
  "5.NBT.B.7",
  "5.NF.A.1",
  "5.NF.B.4",
  "5.NOS.D.16",
  "6.EE.A.2",
  "6.EE.B.7",
  "6.EE.C.9",
  "6.G.A.1",
  "6.NS.A.1",
  "6.NS.C.5",
  "6.NS.C.6",
  "6.RP.A.1",
  "6.RP.A.2",
  "6.RP.A.3",
  "6.SP.A.1",
  "6.SP.B.5",
  "7.EE.B.4",
  "7.G.B.4",
  "7.GR.A.1",
  "7.NS.A.1",
  "7.NS.A.2",
  "7.NS.A.3",
  "7.RP.A.1",
  "7.RP.A.2",
  "7.RP.A.3",
  "7.SP.C.7",
  "8.EE.A.1",
  "8.EE.A.3",
  "8.EE.B.6",
  "8.EE.C.7",
  "8.EE.C.8",
  "8.F.A.1",
  "8.G.A.3",
  "8.G.B.7",
  "8.GR.A.1",
  "8.NS.A.2",
  "8.SP.A.1",
  "D2.Civ.1.3-5",
  "D2.Civ.10.6-8",
  "D2.Civ.14.6-8",
  "D2.Eco.4.3-5",
  "D2.Eco.4.6-8",
  "D2.Geo.2.3-5",
  "D2.His.14.6-8",
  "K.AT.A.1",
  "K.AT.A.2",
  "K.AT.B.3",
  "K.NOS.A.2",
  "K.NOS.B.6",
  "K.NOS.B.8",
  "K.NOS.C.10",
  "K.NOS.D.11",
  "L.7.5",
  "MS-LS1-2",
  "MS-LS1-6",
  "MS-LS2-1",
  "MS-PS1-2",
  "MS-PS2-2",
  "RI.4.2",
  "RL.6.2",
  "W.3.3",
  "W.5.1",
  "W.7.1",
  "W.8.3",
]);
export const isVerified = (std) => !std.verify && VERIFIED_CODES.has(std.code);
export const unitPath = (u) => `/content/${u.area}/grade-${u.grade}/${u.slug}/`;
const area = (slug) => AREAS.find((a) => a.slug === slug);

const verifyTag = (std) =>
  isVerified(std)
    ? ""
    : html` <span class="approx" title="This code has not been checked against the official source yet.">[VERIFY]</span>`;

const SUBJECT_ART = {
  math: "subject-math",
  science: "subject-science",
  ela: "subject-ela",
  "social-studies": "subject-social",
};

// A unit as a ledger row. The heading is one level below the heading it sits under (h2 straight after the page h1,
// h3 under a section h2); the whole row is one link target.
function unitCard(u, level = 3, n = 0) {
  const h = `h${level}`;
  return html`<article class="at-row at-row--unit">
  <span class="at-row-n" aria-hidden="true">${n ? String(n).padStart(2, "0") : `G${u.grade}`}</span>
  <div class="at-row-main">
  ${raw(`<${h}${level === 2 ? ' class="h3"' : ""}>`)}<a class="card-link" href="${unitPath(u)}">${u.title}</a>${raw(`</${h}>`)}
  <p>${u.summary}</p>
  <div class="meta"><span class="chip">${gradeName(u.grade)}</span><span class="chip">${u.standard.code}</span><span class="chip teal">${u.eld}</span><span class="chip amber">${u.klu}</span></div>
  </div>
  <span class="at-row-go" aria-hidden="true"><span data-i18n="at.open">Open</span> →</span>
</article>`;
}

export const contentHero = () => ({
  size: "lg",
  eyebrow: { t: "Content + Language", k: "nav.content" },
  title: [
    { t: "Lessons where the", k: "at.content.h1a" },
    { t: "language", em: true, k: "at.content.h1b" },
    { t: "is planned for you.", k: "at.content.h1c" },
  ],
  lede: {
    t: "Choose a subject. Then choose a grade. Each unit has key words, sentence frames at three levels and an activity you can use right away.",
    k: "at.content.lede",
  },
  scene: "aud-educator",
});

const PANEL_TONE = ["sky", "warm", "blush", "deep"];
const STEPS = [
  ["Standards", "the content standard and its WIDA ELD Standard and Key Language Use."],
  ["Language demands", "the English you need for whole texts, sentences and words."],
  ["Objectives", "one content objective and one language objective."],
  ["Frames", "for levels 1–2, 3–4 and 5–6."],
  ["Vocabulary", "with tiers, Spanish, cognates and word parts."],
  ["An activity", "you can print, edit in the Activity Builder or turn into a game."],
];

export function contentHome(data) {
  const grades = [...new Set(data.units.map((u) => u.grade))].sort((x, y) => x - y);
  const span = Array.from({ length: grades.at(-1) - grades[0] + 1 }, (_, i) => grades[0] + i);
  return html`<div class="wrap at-main">
<section class="section note" aria-labelledby="early-language-content">
${sectionHead({ id: "early-language-content", eyebrow: { t: "Kindergarten through Grade 3", k: "early.contentEyebrow" }, title: { t: "Kindergarten to Grade 3: start here", k: "early.contentTitle" }, lede: { t: "Choose your grade. Use sounds, stories, talk and short writing to learn about science, math, reading and your community.", k: "early.contentText" } })}
<div class="grid cols-3"><article class="card"><h3 class="h3" data-i18n="early.contentK">Kindergarten</h3><p data-i18n="early.contentKText">Listen, look, name and tell. An adult can read the directions and the story aloud.</p><a class="btn small" href="/access-practice-lab/early?grades=K" data-i18n="early.contentStart">Choose activities</a></article><article class="card"><h3 class="h3" data-i18n="early.content1">Grade 1</h3><p data-i18n="early.content1Text">Start with a word or a picture. Then say a phrase, a sentence and a short explanation.</p><a class="btn small" href="/access-practice-lab/early?grades=1" data-i18n="early.contentStart">Choose activities</a></article><article class="card"><h3 class="h3" data-i18n="early.content23">Grades 2–3</h3><p data-i18n="early.content23Text">Try six short lessons. Practice listening, speaking, reading and writing.</p><a class="btn small" href="/access-practice-lab/learn?grades=2-3" data-i18n="early.learnCta">Open the Grades 2–3 lessons</a></article></div>
</section>
<section class="at-section" aria-labelledby="subjects">
${sectionHead({ id: "subjects", eyebrow: { t: "Four subjects", k: "at.content.subjects" }, title: { t: "Choose a subject", k: "at.content.pick" } })}
<ul class="at-subjects">${AREAS.map((a, i) => {
    const units = data.units.filter((u) => u.area === a.slug);
    const gs = [...new Set(units.map((u) => u.grade))].sort((x, y) => x - y);
    return html`<li class="at-subject at-subject--${PANEL_TONE[i]}">
  ${art(SUBJECT_ART[a.slug], { cls: "at-subject-art" })}
  <div class="at-subject-body"><h3><a class="at-stretch" href="/content/${a.slug}/">${a.label}</a></h3>
  <p>${units.length} ${units.length === 1 ? "unit" : "units"} · grade${gs.length > 1 ? "s" : ""} ${gs.join(", ")}</p><p class="at-subject-eld">${a.eld} · ${ELD[a.eld]}</p></div>
</li>`;
  })}</ul></section>
<section class="at-section" aria-labelledby="scope">
${sectionHead({ id: "scope", eyebrow: { t: "By grade", k: "at.content.scope" }, title: { t: "Find units for your grade", k: "at.content.scopeTitle" }, lede: { t: "Each circle is a grade. The number shows how many units it has. Choose a circle to see them.", k: "at.content.scopeLede" } })}
<ol class="at-scope">${AREAS.map((a) => {
    const units = data.units.filter((u) => u.area === a.slug);
    return html`<li class="at-lane"><h3 class="at-lane-name">${a.label}</h3>
  <ol class="at-track">${span.map((g) => {
    const n = units.filter((u) => u.grade === g).length;
    return n
      ? html`<li><a class="at-stop has-units" href="/content/${a.slug}/grade-${g}/"><span class="at-stop-n">${n}</span><span class="at-stop-g">${gradeName(g)}</span><span class="visually-hidden">: ${n} ${n === 1 ? "unit" : "units"}</span></a></li>`
      : html`<li><span class="at-stop"><span class="at-stop-n" aria-hidden="true">–</span><span class="at-stop-g">${gradeName(g)}</span><span class="visually-hidden">: no units yet</span></span></li>`;
  })}</ol></li>`;
  })}</ol></section>
<section class="at-section" aria-labelledby="organized">
${sectionHead({ id: "organized", eyebrow: { t: "Inside a unit", k: "at.content.inside" }, title: { t: "What you will find in each unit", k: "at.content.how" } })}
<ol class="at-steps">${STEPS.map(([h, text]) => html`<li><strong>${h}</strong> <span>${text}</span></li>`)}</ol></section>
</div>`;
}

/** Practice the math: the Math Fluency Lab by grade band, K-8. lp/content/math has authored unit pages for
 * Grade 6 only; the bands below are how K-5 and 7-8 get a math presence on this site today. */
function fluencyLabBlock() {
  const cw = FLUENCY_CROSSWALK;
  const bands = Object.entries(cw.gradeBandLinks)
    .filter(([k]) => !k.startsWith("$"))
    .map(([, v]) => v);
  return html`<section class="section note"><h2>Practice the math</h2>
<p>The <a href="/math/fluency-lab/">Math Fluency Lab</a> has math for K–8. See the idea. Try it with a model. Then solve one problem at a time.</p>
<div class="grid cols-2">${bands.map((b) => html`<article class="card"><h3 class="h4"><a class="card-link" href="${b.deepLink}">${b.label}</a></h3></article>`)}</div>
<p class="muted">Practice in the Lab first. Then come back and open a unit below. Use its sentence frames to explain your answer. Your progress stays on your device unless you choose to export it.</p>
</section>`;
}

export const areaHero = (a) => ({
  eyebrow: { t: "Content + Language", k: "nav.content" },
  title: [{ t: a.label }],
  size: "lg",
  lede: `Choose a grade. Each unit helps you learn ${a.label === "Math" || a.label === "Science" || a.label === "Social Studies" ? a.label.toLowerCase() : "reading and writing"} and the English words you need.`,
  scene: SUBJECT_ART[a.slug],
  variant: "subject",
});

export function areaPage(data, a) {
  const units = data.units.filter((u) => u.area === a.slug);
  const grades = [...new Set(units.map((u) => u.grade))].sort((x, y) => x - y);
  return html`<div class="wrap at-main">
${a.slug === "math" ? fluencyLabBlock() : ""}
${grades.map((g) => html`<section class="at-section"><h2 class="atlas-display-md"><a href="/content/${a.slug}/grade-${g}/">${gradeName(g)}</a></h2><div class="at-ledger at-ledger--pair">${units.filter((u) => u.grade === g).map((u) => unitCard(u))}</div></section>`)}
</div>`;
}

export const gradeHero = (a, grade, count) => ({
  eyebrow: a.label,
  title: [`${gradeName(grade)} ${a.label.toLowerCase() === "math" ? "math" : a.label}`],
  size: "lg",
  lede: `${count} ${count === 1 ? "unit" : "units"}. Open a unit to find key words, sentence frames and an activity.`,
  scene: SUBJECT_ART[a.slug],
  variant: "subject",
});

export function gradePage(data, a, grade) {
  const units = data.units.filter((u) => u.area === a.slug && u.grade === grade);
  return html`<div class="wrap at-main">
<div class="at-ledger">${units.map((u, i) => unitCard(u, 2, i + 1))}</div>
</div>`;
}

/** Build fluency: Fluency Lab links for this unit (docs/fluency-lab-crosswalk.json, merged onto u.fluencyLab
 * by the crosswalk merge). Grades 7-8 and K-5 have no authored unit page like this one, so this section is the
 * only Fluency Lab integration point most students will see for this standard. */
function fluencySection(u) {
  const fl = u.fluencyLab;
  if (!fl) return "";
  const primaryHref = fl.deepLink || fl.nextStepSkills?.[0]?.deepLink;
  const primaryLabel = fl.skill ? `Practice: ${fl.skill.label}` : "Open the Math Fluency Lab";
  const prereq = fl.prerequisite;
  return html`<section class="section"><h2>Build fluency</h2>
<p>${fl.why}</p>
<div class="btn-row no-print">
${primaryHref ? html`<a class="btn" href="${primaryHref}">${raw(icon("game"))} ${primaryLabel}</a>` : ""}
<a class="btn secondary" href="${fl.writingStudio.deepLink}">${raw(icon("blocks"))} Math Writing Studio</a>
</div>
${
  fl.nextStepSkills
    ? html`<p class="muted">Next step once a question is posed: ${fl.nextStepSkills.map((s, i) => html`${i ? ", " : ""}<a href="${s.deepLink}">${s.label}</a>`)}.</p>`
    : ""
}
${
  prereq?.skill
    ? html`<p class="muted">Back up a grade: <a href="${prereq.deepLink}">${prereq.skill.label} (${gradeName(prereq.skill.grade)})</a>. ${prereq.note}</p>`
    : prereq?.note
      ? html`<p class="muted">${prereq.note}</p>`
      : ""
}
${
  fl.forwardLink
    ? html`<p class="muted">${fl.forwardLink.note} <a href="${fl.forwardLink.deepLink}">${fl.forwardLink.skill.label} (${gradeName(fl.forwardLink.skill.grade)})</a>.</p>`
    : ""
}
<p class="muted">${fl.writingStudio.note}</p>
</section>`;
}

/**
 * The student's part of a unit page: the words, the sentences, the problems and where to practice, all from the unit's
 * own data. The rest of the page is the teacher's plan. Screen only, so a teacher's printout is the plan alone.
 */
function studentSection(u, words) {
  const steps = [
    ["L1-2", "unit.st.level1", "Start here"],
    ["L3-4", "unit.st.level2", "Say more"],
    ["L5-6", "unit.st.level3", "Challenge"],
  ];
  const problems = u.activity.problems || [];
  const go =
    u.fluencyLab?.deepLink ||
    u.fluencyLab?.nextStepSkills?.[0]?.deepLink ||
    u.crossLinks?.[0]?.href;
  return html`<section class="section unit-student no-print" aria-labelledby="unitStudent" data-no-wordpop>
<div class="unit-student-head"><h2 id="unitStudent" data-i18n="unit.st.title">Students: start here</h2>
<a class="btn secondary" href="#unitTeacher" data-i18n="unit.st.toPlan">Teachers: go to the lesson plan</a></div>
<h3 data-i18n="unit.st.words">1. Learn the words</h3>
<p data-i18n="unit.st.wordsHow">Look at the picture. Listen to the word. Then say it.</p>
${vocabCards(words)}
<h3 data-i18n="unit.st.say">2. Say it</h3>
<p data-i18n="unit.st.sayHow">Pick a sentence. Fill in the blank. Say it to a partner.</p>
<div class="grid cols-3">${steps.map(
    ([k, key, label], i) =>
      html`<div class="band b${i + 1}"><h4 class="h4" data-i18n="${key}">${label}</h4><ul class="unit-frames">${u.frames[
        k
      ].map(
        (f) =>
          html`<li><span>${f}</span><button type="button" class="lp-vocab-hear" data-say="${f.replace(/_{2,}/g, "blank")}" aria-label="Hear the sentence" data-i18n-label="unit.st.hear">${raw(icon("speaker"))}</button></li>`,
      )}</ul></div>`,
  )}</div>
${
  problems.length
    ? html`<h3 data-i18n="unit.st.try">3. Try it</h3>
<p data-i18n="unit.st.tryHow">Answer first. Then open the answer and check.</p>
<ol class="unit-try">${problems.map((p) => html`<li>${p.prompt}<details class="accordion"><summary><span data-i18n="unit.st.check">Check my answer</span></summary><div class="body">${p.answer}</div></details></li>`)}</ol>`
    : ""
}
${go ? html`<p class="btn-row"><a class="btn" href="${go}">${raw(icon("game"))} <span data-i18n="unit.st.practice">Practice this skill</span></a></p>` : ""}
</section>
<div class="unit-teacher-head" id="unitTeacher" tabindex="-1"><h2 data-i18n="unit.st.plan">Teacher lesson plan</h2></div>`;
}

export function unitPage(u, words) {
  const a = area(u.area);
  const bands = [
    ["L1-2", "Levels 1–2", "b1"],
    ["L3-4", "Levels 3–4", "b2"],
    ["L5-6", "Levels 5–6", "b3"],
  ];
  const act = u.activity;
  return html`<div class="wrap at-main at-unit">
<div class="print-only print-header"><span>${u.title} · ${gradeName(u.grade)} ${a.label}</span><span>The Language Page</span></div>
${studentSection(u, words)}
<div class="btn-row no-print at-toolbar">
  <a class="btn" href="/tools/game-maker/?from=${esc(u.id)}" data-make-game>${raw(icon("game"))} Make this a game</a>
  <a class="btn secondary" href="/tools/activity-builder/?from=${esc(u.id)}">${raw(icon("blocks"))} Edit the activity</a>
  <button type="button" class="btn secondary" data-print>${raw(icon("print"))} <span data-i18n="tool.print">Print</span></button>
</div>

<section class="section"><h2>Standards</h2>
<dl class="kv">
<dt>${u.standard.framework} standard summary</dt><dd><strong>${u.standard.code}</strong>${verifyTag(u.standard)}: ${u.standard.text}</dd>
<dt>WIDA ELD Standard</dt><dd>${u.eld}: ${ELD[u.eld]}</dd>
<dt>Key Language Use</dt><dd>${u.klu}</dd>
</dl></section>

<section class="section"><h2>Language demands</h2><div class="grid cols-3">
${[
  ["discourse", "Discourse"],
  ["sentence", "Sentence"],
  ["word", "Word / phrase"],
].map(
  ([k, label]) =>
    html`<div class="band"><h3 class="h4">${label}</h3><ul>${u.demands[k].map((d) => html`<li>${d}</li>`)}</ul></div>`,
)}</div></section>

<section class="section"><h2>Objectives</h2>
<dl class="kv"><dt>Content</dt><dd>${u.contentObjective}</dd><dt>Language</dt><dd>${u.languageObjective}</dd></dl></section>

<section class="section"><h2>Sentence frames by proficiency band</h2><div class="grid cols-3">
${bands.map(([k, label, cls]) => html`<div class="band ${cls}"><h3 class="h4">${label}</h3><ul>${u.frames[k].map((f) => html`<li>${f}</li>`)}</ul></div>`)}
</div></section>

<section class="section"><h2 id="unitVocab">Key vocabulary</h2><div class="table-wrap" tabindex="0" role="region" aria-labelledby="unitVocab"><table>
<thead><tr><th scope="col">Word</th><th scope="col">Tier</th><th scope="col">Meaning</th><th scope="col">Spanish</th><th scope="col">Cognate</th><th scope="col">Word parts</th></tr></thead>
<tbody>${u.vocabulary.map((v) => html`<tr><td><strong>${v.term}</strong></td><td>${v.tier}</td><td>${v.definition}</td><td lang="es">${v.es}</td><td>${v.cognate ? "Yes" : "No"}</td><td>${v.morphology}</td></tr>`)}</tbody>
</table></div></section>

<section class="section"><h2>Activity: ${act.title}</h2>
<p class="muted">${act.minutes} minutes · ${act.grouping}</p>
<ol>${act.steps.map((s) => html`<li>${s}</li>`)}</ol>
${act.problems?.length ? html`<h3 class="h4">Problems</h3><ol>${act.problems.map((p) => html`<li>${p.prompt}<details class="accordion no-print"><summary><span>Answer</span></summary><div class="body">${p.answer}</div></details><span class="print-only write-lines"></span></li>`)}</ol>` : ""}
</section>

${fluencySection(u)}
<section class="section"><h2>Five-minute warm-up</h2><p>${u.warmup}</p>
${u.fluencyLab?.deepLink ? html`<p class="note">Say it, then solve it: practice this skill in the <a href="${u.fluencyLab.deepLink}">Math Fluency Lab</a>, then come back and use the frames above to explain your answer.</p>` : ""}
</section>
${u.crossLinks?.length ? html`<section class="section no-print"><h2>Related practice</h2><ul>${u.crossLinks.map((l) => html`<li><a href="${l.href}">${l.label}</a></li>`)}</ul></section>` : ""}
${postcardPanel(unitEntry(u))}
<details class="accordion answer-key print-only"><summary>Answer key</summary><div class="body"><ol>${(act.problems || []).map((p) => html`<li>${p.answer}</li>`)}</ol></div></details>
</div>`;
}

export const unitHero = (u) => ({
  eyebrow: `${area(u.area).label} · ${gradeName(u.grade)}`,
  title: [u.title],
  size: "lg",
  lede: u.summary,
  scene: SUBJECT_ART[u.area],
  variant: "subject",
  noPrint: true,
});

/** What the tools need to preload a unit (Game Maker vocabulary, Activity Builder blocks). */
export function unitToolData(u) {
  return {
    id: u.id,
    title: u.title,
    vocabulary: u.vocabulary.map((v) => ({
      term: v.term,
      definition: v.definition,
      es: v.es,
      cognate: !!v.cognate,
      tier: v.tier,
    })),
    frames: u.frames,
    activity: u.activity,
    klu: u.klu,
  };
}
