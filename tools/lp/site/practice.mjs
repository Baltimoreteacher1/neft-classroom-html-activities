// Practice pages: /practice/, /practice/<cluster>/, /practice/<cluster>/<domain>/, /practice/<cluster>/<domain>/<set>/.
// Every set page is complete without JavaScript (all items listed, printable); lp/assets/practice.js turns it into
// the one-task-per-screen student mode, adds audio, recording, feedback, teacher view and project view.
import fs from "node:fs";
import { art, DOMAIN_CLASS, emblem, sectionHead, tx } from "./atlas.mjs";
import { icon } from "./icons.mjs";
import { DISCLAIMER } from "./layout.mjs";
import { castOf, strategyFor } from "./listen-cast.mjs";
import { postcardPanel, practiceEntry } from "./postcards.mjs";
import { retellPanel, retellSheet } from "./retell.mjs";
import { coverOf, renderScene } from "./scenes.mjs";
import { splitSentences } from "./sentences.mjs";
import { CLUSTERS, DOMAINS, ELD, esc, hashFile, html, PL_LABEL, raw, words } from "./util.mjs";
import { vizMount } from "./visualize.mjs";
import { buildWordLab, seededShuffle } from "./wordlab.mjs";
import { keyWordsIn, setGlossary, vocabCards, wordEntries } from "./words.mjs";

// docs/fluency-lab-crosswalk.json: the Math Fluency Lab has no "cluster" of its own on this site, so these
// practice pages point to it by matching grade band instead.
const FLUENCY_BANDS = JSON.parse(
  fs.readFileSync(new URL("../../../docs/fluency-lab-crosswalk.json", import.meta.url), "utf8"),
).gradeBandLinks;
const fluencyNote = (band) =>
  html`<section class="section note"><p><strong>Math practice:</strong> the <a href="${FLUENCY_BANDS[band].deepLink}">Math Fluency Lab</a> has math for ${FLUENCY_BANDS[band].label.toLowerCase()}. See the idea. Try it with a model. Then solve one problem at a time. Help is there when you need it.</p></section>`;

const LAB_DOMAIN = {
  listening: "/wida-access/listening/",
  reading: "/wida-access/reading/",
  speaking: "/wida-access/speaking/",
  writing: "/wida-access/writing/",
};
export const setPath = (s) => `/practice/${s.cluster}/${s.domain}/${s.slug}/`;
/** Speaking pages load their own sheet (hub, set cards and task layout), so site.css, which every page waits for, stays
 *  small and a change to it cannot take the speaking styles with it. */
export const speakingCss = () =>
  `/lp/assets/speaking.css?v=${hashFile(new URL("../../../lp/assets/speaking.css", import.meta.url))}`;

const cluster = (slug) => CLUSTERS.find((c) => c.slug === slug);
const domain = (slug) => DOMAINS.find((d) => d.slug === slug);

export const onPageDisclaimer = () =>
  html`<p class="disclaimer on-page" data-disclaimer><span data-i18n="disclaimer">${DISCLAIMER}</span></p>`;

const chips = (s) =>
  html`<span class="chip">${cluster(s.cluster).label}</span><span class="chip teal">${domain(s.domain).label}</span><span class="chip">${s.contentArea}</span><span class="chip">${s.minutes} min</span>`;

/** The standard, the Key Language Use and the teaching summary: shown in the teacher view only (practice.js). */
const teacherMeta = (s) =>
  html`<div class="no-print" data-teacher data-no-wordpop hidden><p class="meta"><span class="chip" title="${ELD[s.eld]}">${s.eld}</span><span class="chip amber">${s.klu}</span></p><p class="muted">${s.summary}</p></div>`;
/** Level and language-use labels on a question or a task: also teacher view only. */
const teacherChips = (...labels) =>
  html`<span data-teacher hidden>${labels.map((l) => html` · <span class="chip">${l}</span>`)}</span>`;
/** The three writing dimensions, named the way a student would say them. */
const CHECK_LABEL = { Discourse: "Whole piece", Sentence: "Sentences", "Word/Phrase": "Words" };

// A set as a ledger row: the heading is one level below the heading it sits under (h2 straight after the page h1,
// h3 under a section h2). The whole row is one link target; data-set-card/.meta are read by site.js (Done chip).
/** The left slot of a set card: the set's cover as a thumbnail (decorative: the title is the link), with the list
 *  number on it, or the skill emblem when a set has no cover. */
function rowLead(s, n, slug) {
  const c = coverOf(s);
  const num = n ? String(n).padStart(2, "0") : "";
  if (!c) return html`<span class="at-row-n" aria-hidden="true">${num || emblem(slug)}</span>`;
  return html`<span class="at-row-n at-row-thumb" aria-hidden="true"><img src="/lp/assets/pictures/${c.file}" width="640" height="400" alt="" loading="lazy" decoding="async">${num ? html`<b>${num}</b>` : ""}</span>`;
}

function setCard(s, level = 3, n = 0) {
  const h = `h${level}`;
  const d = domain(s.domain);
  if (s.domain === "speaking") return speakingCard(s, h, level, n);
  return html`<article class="at-row ${DOMAIN_CLASS[s.domain]}" data-set-card="${s.id}">
  ${rowLead(s, n, d.slug)}
  <div class="at-row-main">
  ${raw(`<${h}${level === 2 ? ' class="h3"' : ""}>`)}<a class="card-link" href="${setPath(s)}">${s.title}</a>${raw(`</${h}>`)}
  <p>${s.studentSummary}</p>
  <div class="meta">${chips(s)}</div>
  </div>
  <span class="at-row-go" aria-hidden="true"><span data-i18n="practice.start">Start</span> →</span>
</article>`;
}

/** A speaking set as a card a student can read: its picture-word number, a line to the student, the subject and the
 *  time, and one Start. ELD and Key Language Use stay on the set page, in the teacher view. */
function speakingCard(s, h, level, n) {
  return html`<article class="at-row at-row--speak ${DOMAIN_CLASS[s.domain]}" data-set-card="${s.id}">
  ${rowLead(s, n, "speaking")}
  <div class="at-row-main">
  ${raw(`<${h}${level === 2 ? ' class="h3"' : ""}>`)}<a class="card-link" href="${setPath(s)}">${s.title}</a>${raw(`</${h}>`)}
  <p>${s.studentSummary}</p>
  <div class="meta"><span class="chip teal">${s.contentArea}</span><span class="chip">${s.minutes} min</span></div>
  </div>
  <span class="at-row-go" aria-hidden="true"><span data-i18n="practice.start">Start</span> →</span>
</article>`;
}

const DOMAIN_KEY = (slug) => `at.d.${slug}`;
const dLabel = (d) => ({ t: d.label, k: DOMAIN_KEY(d.slug) });
const dVerb = (d) => ({ t: d.verb, k: `at.dv.${d.slug}` });
const clusterNote = (c) => ({ t: c.note, k: `at.cn.${c.slug}` });

export const practiceHero = () => ({
  eyebrow: { t: "Practice", k: "nav.practice" },
  title: [
    { t: "Four skills.", k: "at.practice.h1a" },
    { t: "One step", em: true, k: "at.practice.h1b" },
    { t: "at a time.", k: "at.practice.h1c" },
  ],
  lede: {
    t: "Choose your grade. Then choose a skill and start. You do not need to log in. Your progress stays on this device.",
    k: "at.practice.lede",
  },
  actions: [
    { href: "#grades", label: { t: "Choose your grade", k: "at.practice.pickGrade" } },
    { href: "/practice/my-practice/", kind: "ghost", label: { t: "My practice", k: "mine.title" } },
  ],
  scene: "aud-student",
});

export function practiceHome(data) {
  const count = (pred) => data.practice.filter(pred).length;
  return html`<div class="wrap at-main">
<section class="section note" aria-labelledby="early-practice"><div class="at-sec-head"><p class="atlas-eyebrow" data-i18n="early.start">Start here</p><h2 class="atlas-display-md" id="early-practice" data-i18n="early.practiceTitle">Kindergarten to Grade 3: start with pictures</h2></div><p data-i18n="early.practiceText">Kindergarten and Grade 1: hear stories, play with sounds and words, and write about pictures. Grades 2–3: try six short lessons.</p><div class="btn-row"><a class="btn btn-primary" href="/practice/early-primary/" data-i18n="early.practiceCta">Start K–3 practice</a><a class="btn" href="/access-practice-lab/learn?grades=2-3" data-i18n="early.learnCta">Open the Grades 2–3 lessons</a></div></section>
<section class="section note"><p class="atlas-eyebrow">School council · 12 minutes</p><h2 class="atlas-display-md">Our Place, Our Voice</h2><p>Find a cooler place to read. Listen to two neighbors. Try a plan on the map. Then say why you chose it.</p><a class="btn btn-primary" href="/practice/our-place/">Explore the courtyard</a></section>
<section class="at-section" aria-labelledby="grades">
${sectionHead({ id: "grades", eyebrow: { t: "Step 1", k: "at.step1" }, title: { t: "Choose your grade", k: "at.practice.pickGrade" } })}
<ol class="at-ribbon">${CLUSTERS.map((c, i) => {
    const n = count((s) => s.cluster === c.slug);
    return html`<li class="at-panel at-panel--${i + 1}">
  ${art(`grade-${c.slug.replace("grades-", "")}`, { cls: "at-panel-art" })}
  <div class="at-panel-body"><h3><a class="at-stretch" href="/practice/${c.slug}/" data-i18n="at.cl.${c.slug}">${c.label}</a></h3><p>${tx(clusterNote(c))}</p><p class="at-go"><span>${n}</span> <span data-i18n="at.sets">practice sets</span> <span aria-hidden="true">→</span></p></div>
</li>`;
  })}</ol></section>
<section class="at-section" aria-labelledby="skills">
${sectionHead({ id: "skills", eyebrow: { t: "Step 2", k: "at.step2" }, title: { t: "Then choose a skill", k: "at.practice.pickSkill" }, lede: { t: "Every grade has all four skills: listening, reading, speaking and writing.", k: "at.practice.skillsLede" } })}
<ul class="at-skills">${DOMAINS.map((d) => {
    const n = count((s) => s.domain === d.slug);
    return html`<li class="at-skill ${DOMAIN_CLASS[d.slug]}">${emblem(d.slug)}<h3>${tx(dLabel(d))}</h3><p>${tx(dVerb(d))}</p><p class="at-skill-n"><span>${n}</span> <span data-i18n="at.sets">practice sets</span></p></li>`;
  })}</ul></section>
<section class="at-section at-shelf-wrap" aria-label="More ways to practice">
<ul class="at-shelf">
<li><a class="at-shelf-row" href="/practice/my-practice/"><span><strong data-i18n="mine.title">My practice</strong><span data-i18n="mine.cardText">See every set you finished on this device, and print it to show your teacher.</span></span><span aria-hidden="true">→</span></a></li>
<li><a class="at-shelf-row" href="/tools/playlist-maker/"><span><strong data-i18n="at.practice.playlist">Teachers: make a playlist</strong><span data-i18n="at.practice.playlistText">Choose sets in the order you want and share one link or QR code. No student accounts.</span></span><span aria-hidden="true">→</span></a></li>
</ul>
</section>
<section class="section note"><p><strong data-i18n="wl.shelfTitle">New: Word Lab on every set</strong> <span data-i18n="wl.shelfText">After each set, play three short word games: Match it, Fill the gap and Build it. Your stars are saved on this device.</span></p><p><strong data-i18n="retell.shelfTitle">New: Tell it back</strong> <span data-i18n="retell.shelfText">After you read or listen, say the big idea in your own words. Sentence starters can help you. There is no score.</span></p></section>
<section class="section note"><p><strong>More practice:</strong> the full <a href="/access-practice-lab/">ACCESS Practice Lab</a> has many more activities and practice tests. It also has a 12-week plan.</p></section>
<section class="section note"><p><strong>Math practice:</strong> the <a href="/math/fluency-lab/">Math Fluency Lab</a> has math for K–8. Choose your grade there. See the idea. Try it with a model. Then solve one problem at a time.</p></section>
${onPageDisclaimer()}
</div>`;
}

/** The grade-band strip on every practice page: the same three bands, in the same place, as plain links. Switching
 * keeps the skill (and falls back to the band's page when a skill is not set), so the choice is one click on any page. */
const bandNav = (current, skill = "") =>
  html`<nav class="band-nav no-print" aria-label="Grade band" data-i18n-label="at.bandNav.nav"><span class="band-nav-label" data-i18n="at.bandNav.label">Grade</span><ul>${CLUSTERS.map(
    (c) =>
      html`<li><a href="/practice/${c.slug}/${skill ? `${skill}/` : ""}" data-i18n="at.cl.${c.slug}" ${c.slug === current ? raw('aria-current="page"') : ""}>${c.label}</a></li>`,
  )}</ul></nav>`;

const CLUSTER_BAND = { "grades-2-3": "2-3", "grades-4-5": "4-5", "grades-6-8": "6-8" };

/** The domain scene for a band. scene-<skill>.svg is drawn for a primary room (bunting, small chairs, a picture
 *  book), so Grades 6-8 has its own four: a study table, an evidence board, a findings presentation, a revised
 *  draft. Both are 1200x520, so a band hub and a skill page read as the same set. */
const BAND_SCENE = { "grades-6-8": "-68" };
const domainScene = (c, d) => `scene-${d.slug}${BAND_SCENE[c.slug] ?? ""}`;

export const clusterHero = (c) => ({
  eyebrow: { t: "Practice", k: "nav.practice" },
  title: [
    { t: c.label.replace("–", "\u2060–\u2060"), k: `at.cl.${c.slug}` },
    { t: "practice", em: true, k: "at.word.practice" },
  ],
  lede: { t: `${c.note} Choose a skill.`, k: `at.cn2.${c.slug}` },
  scene: `grade-${c.slug.replace("grades-", "")}`,
});

export function clusterPage(data, c, nextStep = "") {
  return html`<div class="wrap at-main">
${bandNav(c.slug)}
${nextStep}
${c.slug === "grades-2-3" ? html`<section class="section note"><p><strong data-i18n="early.grade3Note">These sets are for Grade 3. Are you in Grade 2? Start with short activities that use pictures.</strong></p><p><a href="/practice/early-primary/" data-i18n="early.grade2Cta">Start Grade 2 practice</a></p></section>` : ""}
<ul class="at-domains" id="skills">${DOMAINS.map((d) => {
    const sets = data.practice.filter((s) => s.cluster === c.slug && s.domain === d.slug);
    return html`<li class="at-domain ${DOMAIN_CLASS[d.slug]}">
  ${art(domainScene(c, d), { cls: "at-domain-art" })}
  <div class="at-domain-body">
  <p class="at-domain-tag">${emblem(d.slug)}<span data-i18n="at.skill">Skill</span></p>
  <h2><a class="at-stretch" href="/practice/${c.slug}/${d.slug}/">${tx(dLabel(d))}</a></h2><p>${tx(dVerb(d))}</p>
  <p class="at-domain-sets"><strong>${sets.length} <span data-i18n="at.setsColon">sets:</span></strong> ${sets.map((s) => s.title).join(" · ")}</p>
  <p class="at-go"><span data-i18n="practice.start">Start</span> <span aria-hidden="true">→</span></p></div></li>`;
  })}</ul>
${roundsSection(data, c)}
${fluencyNote(CLUSTER_BAND[c.slug])}
${onPageDisclaimer()}
</div>`;
}

/** A playlist link the build can write: lp/assets/playlist.js reads "p" + base64url(JSON) as well as the deflated "z"
 *  form the teacher tool makes. No title, so the playlist page shows its own heading in the interface language. */
export const playlistHref = (ids) =>
  `/practice/playlist/#p=p${Buffer.from(JSON.stringify({ s: ids })).toString("base64url")}`;

/** Practice rounds: round n is set n of each skill, so a student meets all four skills in one sitting (or a few). */
export function practiceRounds(data, cluster) {
  const by = DOMAINS.map((d) =>
    data.practice.filter((s) => s.cluster === cluster && s.domain === d.slug),
  );
  const n = Math.min(...by.map((x) => x.length));
  return Array.from({ length: n }, (_, i) => by.map((x) => x[i]));
}

function roundsSection(data, c) {
  const rounds = practiceRounds(data, c.slug);
  if (rounds.length < 2) return "";
  return html`<section class="section at-rounds" aria-labelledby="rounds-${c.slug}">
<div class="at-sec-head"><p class="atlas-eyebrow" data-i18n="rounds.eyebrow">All four skills</p><h2 id="rounds-${c.slug}" data-i18n="rounds.title">Practice rounds</h2>
<p class="at-lede" data-i18n="rounds.text">Each round has one listening, one reading, one speaking and one writing set: the four skills that ACCESS checks. Do a round in one sitting or over a few days. Your progress stays on this device.</p></div>
<ol class="at-round-list">${rounds.map(
    (sets, i) => html`<li class="at-round" data-round-sets="${sets.map((s) => s.id).join(" ")}">
  <h3><a class="at-stretch" href="${playlistHref(sets.map((s) => s.id))}"><span data-i18n="rounds.round">Round</span> ${i + 1}</a></h3>
  <ul class="at-round-sets">${sets.map((s) => html`<li class="${DOMAIN_CLASS[s.domain]}" data-round-set="${s.id}"><span class="at-round-skill">${tx(dLabel(DOMAINS.find((d) => d.slug === s.domain)))}</span> ${s.title}</li>`)}</ul>
  <p class="at-round-foot"><span>${sets.reduce((t, s) => t + s.minutes, 0)} min</span> <span class="at-round-done" data-round-done hidden></span> <span class="at-go" aria-hidden="true"><span data-i18n="practice.start">Start</span> →</span></p>
</li>`,
  )}</ol>
</section>`;
}

export const domainHero = (c, d) => ({
  tone: d.slug,
  emblem: d.slug,
  eyebrow: c.label,
  title: [
    { t: d.label, k: DOMAIN_KEY(d.slug) },
    { t: "practice", em: true, k: "at.word.practice" },
  ],
  lede: `${d.verb} Choose a set. Each one has easy parts and harder parts.`,
  // Speaking keeps the compact strip hero everywhere except Grades 6-8, which
  // gets the matching scene from clusterPage.
  ...(d.slug === "speaking" && !BAND_SCENE[c.slug]
    ? { variant: "strip" }
    : { scene: domainScene(c, d) }),
});

export function domainPage(data, c, d) {
  const sets = data.practice.filter((s) => s.cluster === c.slug && s.domain === d.slug);
  return html`<div class="wrap at-main">
${bandNav(c.slug, d.slug)}
<div class="at-ledger ${DOMAIN_CLASS[d.slug]}">${sets.map((s, i) => setCard(s, 2, i + 1))}</div>
<section class="section note"><p>Want more ${d.label.toLowerCase()} practice? Try the <a href="${LAB_DOMAIN[d.slug]}">${d.label} studio</a> or the <a href="/access-practice-lab/">full Practice Lab</a>.</p></section>
${onPageDisclaimer()}
</div>`;
}

/* ---------- set pages ---------- */

const LETTERS = "ABCD";
/** Pre-teach the set's own words before the task: picture, plain meaning, Spanish, and one tap to hear the word.
 *  Silent when a set has no glossary (Word Lab needs three words, this panel needs one). */
function vocabPanel(set, data) {
  const entries = wordEntries(setGlossary(set), data.pictures, set.id);
  if (!entries.length) return "";
  return html`<section class="lp-vocab" aria-labelledby="vocab-${set.id}" data-no-wordpop>
<h2 class="lp-vocab-title" id="vocab-${set.id}" data-i18n="vocab.title">Words to know</h2>
<p class="lp-vocab-lede" data-i18n="vocab.lede">Look at the picture. Listen to the word. Then say the word. You will see these words again in this set.</p>
${vocabCards(entries)}</section>`;
}

/** How to answer a reading question, the same two-pass shape the Listening Stage gives listening sets. */
const readPlan =
  () => html`<ol class="listen-plan read-plan no-print" aria-label="How to read a question" data-i18n-label="readplan.label">
<li><span class="pass-n" aria-hidden="true">1</span><span><strong data-i18n="readplan.1">Read the question first.</strong> <span data-i18n="readplan.1text">What is it asking you to find?</span></span></li>
<li><span class="pass-n" aria-hidden="true">2</span><span><strong data-i18n="readplan.2">Find the words that prove it.</strong> <span data-i18n="readplan.2text">After you answer, tap Find it in the passage.</span></span></li>
<li><span class="pass-n" aria-hidden="true">3</span><span><strong data-i18n="readplan.3">Check the whole sentence.</strong> <span data-i18n="readplan.3text">Watch for small words: not, all, before, after.</span></span></li>
</ol>`;
/** A drawn scene when the task has one (scenes.mjs), else its icon row or table. */
const picture = (x) => (x.scene ? raw(renderScene(x.scene, x.visual?.alt)) : visual(x.visual));

function visual(v, iconFn = icon) {
  if (!v) return "";
  if (v.type === "icons")
    return html`<div class="visual-icons" role="img" aria-label="${v.alt}">${v.icons.map((n) => raw(iconFn(n)))}</div>`;
  if (v.type === "table")
    return html`<div class="table-wrap"><table>${v.caption ? html`<caption class="visually-hidden">${v.caption}</caption>` : ""}<thead><tr>${v.headers.map((h) => html`<th scope="col">${h}</th>`)}</tr></thead><tbody>${v.rows.map((r) => html`<tr>${r.map((cell) => html`<td>${cell}</td>`)}</tr>`)}</tbody></table></div>${v.caption ? html`<p class="muted">${v.caption}</p>` : ""}`;
  return "";
}

// Each sentence carries its "paragraph.sentence" ref, the address an item's `evidence` points at (Prove it).
const sentences = (htmlText, p) =>
  splitSentences(htmlText)
    .map((s, i) => `<span class="sentence" data-ref="${p}.${i}">${s}</span>`)
    .join(" ");

// Words that join ideas, highlighted in the sample answers so students can see what makes a higher-level answer.
const CONNECTORS =
  /\b(because|so that|however|although|even though|first|second|next|then|finally|also|for example|for instance|in addition|as a result|therefore|instead|on the other hand|in conclusion|overall|this shows|which means|compared to|but|so)\b/gi;
const markConnectors = (text) =>
  raw(esc(text).replace(CONNECTORS, '<mark class="lang-conn">$1</mark>'));
const connLegend = html`<p class="muted conn-legend"><mark class="lang-conn" data-i18n="stage.connWord">connecting words</mark> <span data-i18n="stage.connLegend">join ideas. Stronger answers use more of them.</span></p>`;

/** ESOL support under a question or task: the words in it that this set teaches, with Spanish. Tap to hear. */
function keyWordsLine(text, glossary) {
  const found = keyWordsIn(text, glossary);
  if (!found.length) return "";
  return html`<p class="esol-words no-print no-read" data-no-wordpop><span class="esol-words-label" data-i18n="esol.keyWords">Key words</span>${found.map(
    (w) =>
      html`<button type="button" class="esol-chip" data-say="${w.term}"><strong>${w.term}</strong><span lang="es">${w.es}</span>${raw(icon("speaker"))}<span class="visually-hidden" data-i18n="speak.hearIt"> (hear it)</span></button>`,
  )}</p>`;
}

/** Question words with Spanish: the first thing an English learner needs to read a question. Same for every set. */
const QUESTION_WORDS = [
  ["Who", "¿Quién?"],
  ["What", "¿Qué?"],
  ["Where", "¿Dónde?"],
  ["When", "¿Cuándo?"],
  ["Why", "¿Por qué?"],
  ["How", "¿Cómo?"],
];
const questionWords = () =>
  html`<details class="accordion esol-qwords no-print no-read" data-no-wordpop><summary><span data-i18n="esol.qwords">Question words</span></summary><div class="body"><ul class="esol-chips">${QUESTION_WORDS.map(
    ([en, es]) =>
      html`<li><button type="button" class="esol-chip" data-say="${en}"><strong>${en}</strong><span lang="es">${es}</span>${raw(icon("speaker"))}</button></li>`,
  )}</ul></div></details>`;

/** Connecting words with Spanish. In writing a tap adds the word to the draft; in speaking a tap says it. */
const CONNECTOR_BANK = [
  ["first", "primero"],
  ["next", "luego"],
  ["because", "porque"],
  ["but", "pero"],
  ["so", "así que"],
  ["also", "también"],
  ["for example", "por ejemplo"],
  ["finally", "finalmente"],
];
const connectorBank = (mode) =>
  html`<div class="field esol-bank no-print no-read" data-no-wordpop><p class="label" data-i18n="esol.connectors">Connecting words</p><div class="btn-row">${CONNECTOR_BANK.map(
    ([en, es]) =>
      mode === "write"
        ? html`<button type="button" class="esol-chip" data-frame="${en}"><strong>${en}</strong><span lang="es">${es}</span></button>`
        : html`<button type="button" class="esol-chip" data-say="${en}"><strong>${en}</strong><span lang="es">${es}</span>${raw(icon("speaker"))}</button>`,
  )}</div></div>`;

/** Home-language planning is allowed, and says so. */
const planTip = () =>
  html`<p class="esol-tip no-print no-read" data-i18n="esol.planTip">You can plan in Spanish or your home language first. Then say or write it in English.</p>`;

function itemCard(item, n, total, kind = "", gloss = []) {
  return html`<li class="q-card" data-item="${item.id}" id="${item.id}">
  <p class="muted"><span>Question ${n} of ${total}</span>${teacherChips(PL_LABEL[item.pl])}</p>
  ${picture(item)}
  <p class="q-stem">${item.stem}</p>
  ${keyWordsLine(item.stem, gloss)}
  ${kind === "listening" || kind === "reading" ? html`<p class="no-print no-read q-tools"><button type="button" class="btn small ghost" data-hear-q>${raw(icon("speaker"))}<span data-i18n="stage.hearQ">Hear the question</span></button></p>` : ""}
  <ul class="choices">${item.choices.map(
    (c, i) =>
      html`<li><button type="button" class="choice" data-choice="${i}" aria-pressed="false"><span class="letter" aria-hidden="true">${LETTERS[i]}</span>${c.icon ? raw(icon(c.icon, { cls: "pic" })) : ""}<span>${c.text}</span></button></li>`,
  )}</ul>
  <div class="feedback" aria-live="polite" hidden></div>
  <p class="muted key-hint no-print" data-i18n="practice.keyHint">Tip: press 1–4 or A–D to choose.</p>
</li>`;
}

function answerKey(set) {
  return html`<section class="teacher-only answer-key" data-teacher data-no-wordpop hidden>
<h2>Answer key and rationale</h2>
<div class="table-wrap"><table><thead><tr><th scope="col">#</th><th scope="col">Level · ELD · KLU</th><th scope="col">Answer</th><th scope="col">Why the other choices are wrong</th></tr></thead><tbody>
${set.items.map((it, i) => {
  const right = it.choices.findIndex((c) => c.correct);
  return html`<tr><td>${i + 1}</td><td>${PL_LABEL[it.pl]}<br>${it.eld}<br>${it.klu}</td><td><strong>${LETTERS[right]}.</strong> ${it.choices[right].text}${it.compute ? html`<br><span class="muted">${it.compute.expr} = ${it.compute.answer}</span>` : ""}</td><td><ul>${it.choices.map((c, j) => (c.correct ? "" : html`<li><strong>${LETTERS[j]}.</strong> ${c.misconception}</li>`))}</ul></td></tr>`;
})}
</tbody></table></div></section>`;
}

/** The Word Lab on paper: same words and sentences as the on-screen games, no script needed. Not for listening sets
 * (the sentences come from the audio script, so a printed copy would hand students the answers to the listening items). */
function wordLabSheet(set, pictures) {
  if (set.domain === "listening") return "";
  const lab = buildWordLab(set, pictures);
  if (lab.terms.length < 3) return "";
  const order = seededShuffle(
    lab.terms.map((_, i) => i),
    `${set.id}:print`,
    false,
  );
  const L = (n) => String.fromCharCode(65 + n);
  const fillKey = lab.fill.map((f, i) => `${i + 1}. ${f.answer}`).join("   ");
  const sheet = html`<section class="print-only wl-print" data-no-wordpop aria-label="Word Lab">
<h2>Word Lab</h2>
<h3>1. Match it: write the letter of the meaning next to each word.</h3>
<div class="wl-print-match"><ol>${lab.terms.map((t) => html`<li><span class="wl-blank">____</span> ${t.term}</li>`)}</ol>
<ul class="wl-print-defs">${order.map((ti, n) => html`<li><strong>${L(n)}.</strong> ${lab.terms[ti].def}</li>`)}</ul></div>
${
  lab.fill.length
    ? html`<h3>2. Fill the gap: write the word from the bank.</h3>
<p class="wl-print-bank"><strong>Word bank:</strong> ${lab.fillBank.join(" · ")}</p>
<ol>${lab.fill.map((f) => html`<li>${f.before}<span class="wl-blank">__________</span>${f.after}</li>`)}</ol>`
    : ""
}
<h3>${lab.fill.length ? "3" : "2"}. Build it: put the words in order and write the sentence.</h3>
<ol>${lab.build.map((b) => html`<li><p class="wl-print-tokens">${b.tokens.join(" / ")}</p><p class="write-lines"></p></li>`)}</ol>
</section>`;
  const key = html`<section class="teacher-only answer-key wl-key" data-teacher data-no-wordpop hidden>
<h2>Word Lab answer key</h2>
<p><strong>Match it:</strong> ${lab.terms.map((t, ti) => `${t.term} = ${L(order.indexOf(ti))}`).join(", ")}</p>
${lab.fill.length ? html`<p><strong>Fill the gap:</strong> ${fillKey}</p>` : ""}
<p><strong>Build it:</strong></p><ol>${lab.build.map((b) => html`<li>${b.text}</li>`)}</ol>
</section>`;
  return html`${sheet}${key}`;
}

function modeBar() {
  return html`<div class="mode-bar no-print">
  <div class="seg" role="group" aria-label="View">
    <button type="button" data-mode="student" aria-pressed="true" data-i18n="practice.studentMode">Student view</button>
    <button type="button" data-mode="teacher" aria-pressed="false" data-i18n="practice.teacherMode">Teacher view</button>
  </div>
  <div class="btn-row">
    <button type="button" class="btn small secondary" data-print>${raw(icon("print"))}<span data-i18n="practice.print">Print</span></button>
    <button type="button" class="btn small secondary" data-project>${raw(icon("project"))}<span data-i18n="practice.project">Project this</span></button>
  </div>
</div>`;
}

function printHeader(set) {
  return html`<div class="print-only print-header"><span>${set.title} · ${cluster(set.cluster).label} ${domain(set.domain).label}</span><span>Name: ______________________ Date: ________</span></div>`;
}

function readingSet(set) {
  const g = set.passage.glossary || [];
  return html`<div class="practice-shell split">
<section class="source panel passage reading tap-hear atlas-fold" data-content-en aria-labelledby="passage-title">
  <h2 id="passage-title" class="h3">${set.passage.title}</h2>
  <div class="btn-row no-print passage-tools"><button type="button" class="btn small secondary" data-read-passage>${raw(icon("speaker"))}<span data-i18n="practice.listenPassage">Listen to the passage</span></button><button type="button" class="btn small ghost" data-spanish-help aria-pressed="false"><span data-i18n="practice.spanishHelp">Spanish help</span></button><button type="button" class="btn small ghost" data-highlighter aria-pressed="false" hidden>${raw(icon("pencil"))}<span data-i18n="stage.highlighter">Highlighter</span></button></div>
  <p class="no-print no-read passage-tip muted" data-i18n="stage.highlightTip">Tip: turn on the highlighter and tap a sentence to mark it.</p>
  ${set.passage.paragraphs.map((p, i) => raw(`<p data-para="${i}"><span class="para-n" aria-hidden="true">${i + 1}</span>${sentences(esc(p), i)}</p>`))}
  <details class="accordion no-print"><summary><span data-i18n="practice.wordHelp">Word help</span></summary><div class="body"><dl class="kv">${g.map((x) => html`<dt>${x.term}</dt><dd>${x.definition} <span class="muted" lang="es" data-es-gloss>(${x.es}: ${x.esDefinition})</span></dd>`)}</dl></div></details>
</section>
${vizMount(set)}
<div class="q-col">${readPlan()}${questionWords()}<ol class="items" data-content-en data-no-wordpop aria-label="Questions">${set.items.map((it, i) => itemCard(it, i + 1, set.items.length, "reading", g))}</ol></div>
</div>`;
}

function listeningSet(set) {
  const s = set.script;
  const cast = castOf(s.lines);
  const who = (name) => cast.find((c) => c.name === name);
  const tone = (name) => `cast-c${who(name).n % 6}`;
  return html`<div class="practice-shell">
<section class="panel listen-panel listen-stage atlas-fold" data-content-en data-stage>
  <h2 class="h3">${s.title}</h2><p class="muted">${s.setting}</p>
  <ul class="cast" aria-label="Who is talking" data-i18n-label="stage.cast">${cast.map(
    (c) =>
      html`<li class="cast-card ${tone(c.name)}" data-cast="${c.n}"><span class="cast-av" aria-hidden="true">${c.initial}</span><span class="cast-text"><span class="cast-name">${c.name}</span><span class="cast-role" data-i18n="stage.role.${c.role}">${c.role === "adult" ? "Teacher" : "Student"}</span></span><span class="cast-wave" aria-hidden="true"><i></i><i></i><i></i></span></li>`,
  )}</ul>
  <ol class="listen-plan no-print" aria-label="How to listen" data-i18n-label="stage.planLabel">
    <li data-pass="1"><span class="pass-n" aria-hidden="true">1</span><span><strong data-i18n="stage.pass1">First listen: the big idea.</strong> <span data-i18n="stage.pass1Text">Who is talking? What are they talking about?</span></span></li>
    <li data-pass="2"><span class="pass-n" aria-hidden="true">2</span><span><strong data-i18n="stage.pass2">Second listen: the details.</strong> <span data-i18n="stage.pass2Text">Listen for names, numbers and reasons. Write key words.</span></span></li>
  </ol>
  ${questionWords()}
  <div class="stage-controls no-print" data-audio>
    <div class="btn-row">
      <button type="button" class="btn" data-play>${raw(icon("play"))}<span data-i18n="practice.play">Play</span></button>
      <button type="button" class="btn secondary" data-replay-line disabled>${raw(icon("speaker"))}<span data-i18n="stage.replayLine">Replay this line</span></button>
    </div>
    <div class="stage-row">
      <span class="label" id="speed-${set.id}" data-i18n="practice.speed">Speed</span>
      <div class="seg seg-speed" role="group" aria-labelledby="speed-${set.id}">
        <button type="button" data-speed="0.75" aria-pressed="false" data-i18n="stage.slow">Slow</button>
        <button type="button" data-speed="0.9" aria-pressed="true" data-i18n="stage.normal">Normal</button>
        <button type="button" data-speed="1.05" aria-pressed="false" data-i18n="stage.fast">Fast</button>
      </div>
    </div>
    <div class="stage-row" data-voices hidden>
      <span class="label" id="voices-${set.id}" data-i18n="stage.voices">Voices</span>
      <div class="seg seg-voices" role="group" aria-labelledby="voices-${set.id}">
        <button type="button" data-voice-src="device" aria-pressed="true" data-i18n="stage.vDevice">This device</button>
        <button type="button" data-voice-src="studio" aria-pressed="false" data-i18n="stage.vStudio">Studio</button>
        <button type="button" data-voice-src="class" aria-pressed="false" data-i18n="stage.vClass">Class voices</button>
      </div>
    </div>
    <p class="muted stage-voice-note" data-voice-note aria-live="polite"></p>
    <ol class="line-strip no-read" aria-label="Lines of the conversation" data-i18n-label="stage.lines">${s.lines.map(
      (l, i) =>
        html`<li><button type="button" class="line-dot ${tone(l.speaker)}" data-line="${i}" aria-label="Line ${i + 1}: ${l.speaker}"><span aria-hidden="true">${i + 1}</span></button></li>`,
    )}</ol>
    <p class="now-speaking" data-now aria-live="polite"></p>
  </div>
  <p class="muted no-print" data-no-speech hidden>This browser cannot read aloud. Read the words below. You can also ask a teacher to read them to you.</p>
  <details class="accordion no-print listen-notes"><summary><span data-i18n="stage.notes">My notes</span></summary><div class="body"><label class="visually-hidden" for="notes-${set.id}" data-i18n="stage.notes">My notes</label><textarea id="notes-${set.id}" data-notes rows="4" placeholder="Key words, names, numbers…"></textarea></div></details>
  <details class="accordion transcript" data-transcript><summary><span data-i18n="practice.transcript">Show the words</span></summary><div class="body reading tap-hear">
  ${s.lines.map((l, i) => html`<p class="t-line ${tone(l.speaker)}" data-line="${i}"><strong>${l.speaker}:</strong> <span class="line">${l.text}</span></p>`)}
  </div></details>
  <details class="accordion no-print class-voices" data-class-voices hidden><summary><span data-i18n="stage.classTitle">Class voices: record this story with real people</span></summary><div class="body" data-class-body></div></details>
</section>
<div class="q-col"><ol class="items" data-content-en data-no-wordpop aria-label="Questions">${set.items.map((it, i) => itemCard(it, i + 1, set.items.length, "listening", setGlossary(set)))}</ol></div>
</div>`;
}

/** How to answer a speaking task: the same numbered-plan shape the reading and listening sets give. */
const speakPlan =
  () => html`<ol class="listen-plan speak-plan no-print" aria-label="How to answer a speaking task" data-i18n-label="speakplan.label">
<li><span class="pass-n" aria-hidden="true">1</span><span><strong data-i18n="speakplan.1">Look and listen.</strong> <span data-i18n="speakplan.1text">Look at the picture. Tap Listen to hear the task.</span></span></li>
<li><span class="pass-n" aria-hidden="true">2</span><span><strong data-i18n="speakplan.2">Think.</strong> <span data-i18n="speakplan.2text">Plan your answer. Think of one reason and one detail.</span></span></li>
<li><span class="pass-n" aria-hidden="true">3</span><span><strong data-i18n="speakplan.3">Speak.</strong> <span data-i18n="speakplan.3text">Tap Start. Use the words and sentence starters.</span></span></li>
<li><span class="pass-n" aria-hidden="true">4</span><span><strong data-i18n="speakplan.4">Listen back.</strong> <span data-i18n="speakplan.4text">Play your answer. Check the list. Then try again.</span></span></li>
</ol>`;

/** A speaking task's support line, drawn as what it is. "Words: a, b." and "Use: a, b." become word chips a student
 *  can tap to hear; a frame with blanks ("I think ___ because ___.") becomes one sentence starter per line. The
 *  wording is the data's own, so print, translation and screen readers get the same text. Anything else stays a note. */
function speakSupport(support) {
  if (!support) return "";
  const list = /^(Use the words|Use|Words):\s*(.+?)\.?$/.exec(support.trim());
  if (list && !support.includes("___")) {
    const terms = list[2].split(/,\s*/).filter(Boolean);
    return html`<div class="sp-kit sp-kit--words"><p class="sp-kit-label">${raw(icon("cards"))}<span>${list[1]}:</span></p>
<ul class="sp-chips" aria-label="${list[1]}">${terms.map((term) => html`<li><button type="button" class="sp-chip" data-say="${term}"><span>${term}</span>${raw(icon("speaker"))}<span class="visually-hidden" data-i18n="speak.hearIt"> (hear it)</span></button></li>`)}</ul></div>`;
  }
  if (support.includes("___")) {
    const blank = raw(
      '<span class="sp-blank"><span aria-hidden="true">___</span><span class="visually-hidden">blank</span></span>',
    );
    const lines = support.split(/(?<=[.?!])\s+/).filter(Boolean);
    return html`<div class="sp-kit sp-kit--frames"><p class="sp-kit-label">${raw(icon("frames"))}<span data-i18n="speak.frames">Sentence starters</span></p>
<ul class="sp-frames">${lines.map((l) => html`<li>${l.split("___").map((bit, k) => (k ? html`${blank}${bit}` : bit))}</li>`)}</ul></div>`;
  }
  return html`<p class="note">${support}</p>`;
}

/** Six steps, filled up to the sample's level: how far up the ladder this answer is. Decorative; the level is in the
 *  text beside it. */
const levelMeter = (level) =>
  raw(
    `<span class="lvl-meter" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((n) => `<i${n <= level ? ' class="on"' : ""}></i>`).join("")}</span>`,
  );

function speakingSet(set) {
  return html`<div class="q-col"><ol class="items tasks" data-content-en aria-label="Speaking tasks">${set.tasks.map(
    (task, i) => html`<li class="q-card task" data-task="${task.id}" id="${task.id}">
  <p class="muted sp-task-n"><span>Task ${i + 1} of ${set.tasks.length}</span><span class="sp-t-only"> · <span class="chip">${PL_LABEL[task.pl]}</span> · <span class="chip">${task.klu}</span></span></p>
  <div class="sp-task">
    <div class="sp-task-pic">${task.scene || !set.cover ? picture(task) : raw(renderScene({ kind: "picture", src: set.cover.src, title: "", captions: [set.cover.alt] }, set.cover.alt))}</div>
    <div class="sp-task-body">
      <p class="q-stem">${task.prompt}</p>
      ${keyWordsLine(task.prompt, set.glossary)}
      <div class="recorder no-print" data-recorder data-think="${task.thinkSeconds}" data-respond="${task.responseSeconds}"></div>
      <p class="sp-time"><span class="sp-time-chip">${raw(icon("clock"))}Think: ${task.thinkSeconds} seconds</span><span class="sp-time-chip">${raw(icon("mic"))}Speak: about ${task.responseSeconds} seconds</span></p>
      <p class="sp-privacy no-print">${raw(icon("mic"))}<span data-i18n="practice.recordingPrivate">Your recording stays on this device. It is never uploaded.</span></p>
      ${speakSupport(task.support)}
      ${connectorBank("say")}${planTip()}
    </div>
  </div>
  <details class="accordion"><summary><span data-i18n="practice.models">Hear sample answers</span></summary><div class="body">${connLegend}
  ${task.models.map((m) => html`<div class="model lvl-${m.level}"><p class="lvl"><span>Level ${m.level} sample</span>${levelMeter(m.level)}</p><p class="reading">${markConnectors(m.text)}</p><button type="button" class="btn small ghost no-print" data-say="${m.text}">${raw(icon("speaker"))}<span data-i18n="read.listen">Listen</span></button><p class="muted teacher-note">${m.note}</p></div>`)}
  </div></details>
  <fieldset><legend data-i18n="practice.selfCheck">Check yourself</legend>${task.checklist.map((c, j) => html`<label class="check"><input type="checkbox" data-check="${task.id}-${j}"><span>${c}</span></label>`)}</fieldset>
</li>`,
  )}</ol></div>`;
}

function writingSet(set) {
  return html`<div class="q-col"><ol class="items tasks" data-content-en aria-label="Writing tasks">${set.tasks.map(
    (task, i) => {
      const paras = (s) => s.split(/\n\n+/).map((p) => html`<p>${markConnectors(p)}</p>`);
      return html`<li class="q-card task" data-task="${task.id}" id="${task.id}" data-min="${task.wordTarget[0]}" data-max="${task.wordTarget[1]}">
  <p class="muted"><span>Task ${i + 1} of ${set.tasks.length}</span> · <span class="chip">${task.wordTarget[0]}–${task.wordTarget[1]} words</span>${teacherChips(PL_LABEL[task.pl], task.klu)}</p>
  <p class="q-stem">${task.prompt}</p>
  ${keyWordsLine(task.prompt, set.glossary)}
  ${task.scene ? html`<div class="w-task-pic">${picture(task)}</div>` : ""}
  <p class="no-print no-read q-tools"><button type="button" class="btn small ghost" data-say="${task.prompt}">${raw(icon("speaker"))}<span data-i18n="stage.hearPrompt">Hear the task</span></button></p>
  <details class="accordion" open><summary><span data-i18n="practice.plan">Plan</span></summary><div class="body organizer" data-organizer="${task.organizer.type}">
  ${task.organizer.fields.map((f, j) => html`<div class="field"><label for="${task.id}-o${j}">${f}</label><input type="text" id="${task.id}-o${j}" data-org="${j}"><span class="print-only write-lines"></span></div>`)}
  </div></details>
  ${planTip()}
  <div class="field"><p class="label" data-i18n="practice.frames">Sentence starters</p><div class="btn-row">${task.frames.map((f) => html`<button type="button" class="chip" data-frame="${f}">${f}</button>`)}</div></div>
  ${connectorBank("write")}
  <div class="field"><label for="${task.id}-text" data-i18n="practice.write">Write</label><textarea id="${task.id}-text" data-text rows="9" spellcheck="true"></textarea>
  <span class="print-only write-lines"></span><span class="print-only write-lines"></span>
  <p class="word-count no-print" aria-live="polite" data-count>0 <span data-i18n="practice.words">words</span> (goal: ${task.wordTarget[0]}–${task.wordTarget[1]})</p></div>
  <fieldset><legend data-i18n="practice.selfCheck">Check yourself</legend>${task.checklist.map((c, j) => html`<label class="check"><input type="checkbox" data-check="${task.id}-${j}"><span><strong>${CHECK_LABEL[c.dimension] || c.dimension}:</strong> ${c.text}</span></label>`)}</fieldset>
  <details class="accordion"><summary><span data-i18n="practice.exemplars">Sample answers</span></summary><div class="body">${connLegend}
  ${task.models.map((m) => html`<div class="model"><p class="lvl">Level ${m.level} sample (${words(m.text)} words)</p><div class="reading">${paras(m.text)}</div><ul class="muted">${m.annotations.map((a) => html`<li>${a}</li>`)}</ul></div>`)}
  </div></details>
</li>`;
    },
  )}</ol></div>`;
}

export function setPage(set, data) {
  const labSheet = wordLabSheet(set, data.pictures);
  // Tell it back: reading and listening sets only (speaking and writing already produce language).
  const retell = set.items ? retellPanel(set, data) : "";
  const retellPrint = set.items ? retellSheet(set, data) : "";
  const body = {
    reading: readingSet,
    listening: listeningSet,
    speaking: speakingSet,
    writing: writingSet,
  }[set.domain](set);
  const siblings = data.practice.filter(
    (s) => s.cluster === set.cluster && s.domain === set.domain && s.id !== set.id,
  );
  if (set.domain === "speaking") return speakingPage(set, data, body, siblings, labSheet);
  return html`<div class="wrap at-main ${DOMAIN_CLASS[set.domain]}">
${bandNav(set.cluster, set.domain)}
${printHeader(set)}
${modeBar()}
${vocabPanel(set, data)}
<div class="practice" data-practice="${set.domain}" data-set="${set.id}">
${teacherMeta(set)}
${body}
${set.items ? answerKey(set) : ""}
${retellPrint}
${labSheet}
</div>
${retell}
<section class="at-section wordlab no-print" id="word-lab" data-wordlab="${set.id}"${set.domain === "listening" ? raw(" data-locked") : ""} aria-label="Word Lab" hidden></section>
<section class="at-section no-print"><h2 class="atlas-display-md" data-i18n="practice.more">More practice</h2><div class="at-ledger at-ledger--pair">${siblings.map((s) => setCard(s))}</div></section>
${postcardPanel(practiceEntry(set, data))}
${onPageDisclaimer()}
</div>`;
}

/** A speaking page, in the order a student needs it: the activity first, then everything else. The page opens on the
 *  task (picture, prompt, Start); the words with Spanish, how it works, the teacher view, the grade picker and more
 *  practice follow. Reading order and focus order are the same as what a student sees. */
function speakingPage(set, data, body, siblings, labSheet) {
  const more = siblings.map((x) => setCard(x));
  return html`<div class="wrap at-main ${DOMAIN_CLASS[set.domain]} sp-page">
${printHeader(set)}
<div class="practice sp-practice" id="practice-start" data-practice="speaking" data-set="${set.id}">
${body}
${labSheet}
</div>
<details class="sp-fold sp-words no-print" id="words"><summary><span data-i18n="speak.words">Word meanings, with Spanish</span></summary>${vocabPanel(set, data)}</details>
<details class="sp-fold no-print"><summary><span data-i18n="speak.how">How this works</span></summary>${speakPlan()}</details>
<section class="sp-teacher no-print" id="teacher-tools" aria-labelledby="sp-teacher-h">
  <h2 class="h3" id="sp-teacher-h" data-i18n="speak.teachers">For teachers</h2>
  ${modeBar()}
  <p class="meta sp-t-only"><span class="chip" title="${ELD[set.eld]}">${set.eld}</span><span class="chip amber">${set.klu}</span><span class="muted">${set.summary}</span></p>
</section>
<section class="at-section wordlab no-print" id="word-lab" data-wordlab="${set.id}" aria-label="Word Lab" hidden></section>
${bandNav(set.cluster, set.domain)}
<section class="at-section no-print"><h2 class="atlas-display-md" data-i18n="practice.more">More practice</h2><div class="at-ledger at-ledger--pair">${more}</div></section>
${postcardPanel(practiceEntry(set, data))}
${onPageDisclaimer()}
</div>`;
}

/** The set page header: a strip in the color of its skill, compact so the passage and questions start high. */
export function setHero(set) {
  const c = cluster(set.cluster);
  const d = domain(set.domain);
  if (set.domain === "speaking")
    return {
      tone: d.slug,
      emblem: d.slug,
      variant: "strip",
      noPrint: true,
      eyebrow: `${c.label} · ${d.label}`,
      title: [set.title],
      size: "md",
      lede: set.studentSummary,
      extra: html`<span class="chip">${set.contentArea}</span><span class="chip">${set.minutes} min</span><a class="sp-teacher-link" href="#teacher-tools" data-i18n="speak.teachers">For teachers</a>`,
    };
  return {
    tone: d.slug,
    emblem: d.slug,
    mini: true,
    noPrint: true,
    eyebrow: `${c.label} · ${d.label}`,
    title: [set.title],
    size: "md",
    lede: set.studentSummary,
    extra: chips(set),
    scene: `scene-${d.slug}`,
    cover: coverOf(set),
  };
}

/** Client data for a set: everything practice.js needs, including feedback text (no hidden answers in a test sense:
 * this is practice, and the teacher view shows the same key). */
export function setClientData(set) {
  return {
    id: set.id,
    domain: set.domain,
    title: set.title,
    items: set.items?.map((it) => ({
      id: it.id,
      pl: it.pl,
      stem: it.stem,
      choiceText: it.choices.map((c) => c.text),
      evidence: it.evidence || null,
      choices: it.choices.map((c) => ({
        correct: !!c.correct,
        why: c.why,
        tip: c.correct ? null : strategyFor(c.misconception),
      })),
    })),
    cover: coverOf(set)?.file || null,
    script: set.script?.lines,
    cast: set.script ? castOf(set.script.lines) : undefined,
    // Language Lens (writing) and the speaking self-check: the task's Key Language Use, its checklist, and the
    // set's glossary terms. All public on the page already.
    tasks: set.tasks?.map((t) => ({
      id: t.id,
      klu: t.klu,
      checklist: (t.checklist || []).map((c) => (typeof c === "string" ? c : c.text)),
      // the set's glossary terms this task's own prompt, plan or sample answers use (so a map story is not told to
      // use "trade")
      words: (set.glossary || [])
        .map((g) => g.term)
        .filter((term) => {
          const hay = [t.prompt, ...(t.frames || []), ...(t.models || []).map((m) => m.text)]
            .join(" ")
            .toLowerCase();
          return hay.includes(term.toLowerCase().slice(0, Math.max(4, term.length - 2)));
        }),
    })),
    glossary: (set.glossary || []).map((g) => g.term),
  };
}

/** A compact list of every set for the playlist pages and tools: id, title, path, grades, skill, minutes, scored. */
export function setsIndex(data) {
  return data.practice.map((s) => ({
    id: s.id,
    t: s.title,
    u: setPath(s),
    c: s.cluster,
    cl: CLUSTERS.find((c) => c.slug === s.cluster).label,
    d: s.domain,
    dl: DOMAINS.find((d) => d.slug === s.domain).label,
    m: s.minutes,
    mc: Array.isArray(s.items),
    n: (s.items || s.tasks).length,
  }));
}

/* The student side of a teacher's playlist. The playlist lives in the link (#p=...); progress is read from this device. */
export function playlistPage() {
  return html`<div class="wrap">
<div class="page-head"><span class="eyebrow" data-i18n="nav.practice">Practice</span><h1 data-pl-title><span data-i18n="playlist.title">Your practice playlist</span></h1><p class="lede" data-pl-note></p></div>
<div data-pl-app>
  <p class="empty empty--loading" data-pl-loading data-i18n="playlist.loading">Opening your playlist…</p>
  <div class="empty empty--alert" data-pl-missing hidden><p data-i18n="playlist.missing">This link has no playlist in it. Ask your teacher for the link again.</p><p><a href="/practice/" data-i18n="playlist.browse">Browse all practice</a></p></div>
  <div class="panel" data-pl-progress hidden>
    <p class="progress-label" data-pl-count></p>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Playlist progress"><span data-pl-bar></span></div>
    <p class="btn-row"><a class="btn" href="/practice/" data-pl-next>${raw(icon("play"))} <span data-pl-next-label>Start</span></a></p>
  </div>
  <ol class="pl-list" data-pl-list></ol>
  <div class="btn-row no-print section" data-pl-actions hidden><button type="button" class="btn secondary" data-print>${raw(icon("print"))} <span data-i18n="playlist.print">Print my progress</span></button><a class="btn ghost" href="/practice/my-practice/" data-i18n="mine.title">My practice</a></div>
  <p class="note" data-i18n="playlist.private">Your progress is saved only on this device and is not sent to your teacher. The site adds anonymous counts to its totals (see Privacy). To show your teacher, print this page or show your screen.</p>
</div>
<noscript><p class="note">This page needs JavaScript to read the playlist in its link. <a href="/practice/">Browse all practice</a>.</p></noscript>
${onPageDisclaimer()}
</div>`;
}

/* Everything this device has finished, for the student to print or show. Nothing here is collected. */
export function myPracticePage() {
  return html`<div class="wrap">
<div class="page-head"><span class="eyebrow" data-i18n="nav.practice">Practice</span><h1 data-i18n="mine.title">My practice</h1><p class="lede" data-i18n="mine.lede">Every practice set you finished on this device. Print it to show your teacher. Nothing on this page is sent anywhere.</p></div>
<div data-mine-app>
  <div class="grid cols-3 mine-stats" data-mine-stats hidden>
    <div class="card"><p class="stat" data-mine-sets>0</p><p data-i18n="mine.sets">sets finished</p></div>
    <div class="card"><p class="stat" data-mine-right>0</p><p data-i18n="mine.firstTry">questions right on the first try</p></div>
    <div class="card"><p class="stat" data-mine-minutes>0</p><p data-i18n="mine.minutes">minutes of practice (about)</p></div>
  </div>
  <p class="mine-retells" data-mine-retells hidden></p>
  <div class="empty" data-mine-empty hidden><p data-i18n="mine.empty">You have not finished a practice set on this device yet.</p><p><a href="/practice/" data-i18n="playlist.browse">Browse all practice</a></p></div>
  <div data-mine-list></div>
  <div class="btn-row no-print section" data-mine-actions hidden>
    <button type="button" class="btn secondary" data-print>${raw(icon("print"))} <span data-i18n="mine.print">Print</span></button>
    <button type="button" class="btn ghost" data-mine-clear><span data-i18n="mine.clear">Clear my progress</span></button>
    <button type="button" class="btn ghost" data-mine-confirm hidden><span data-i18n="mine.confirm">Yes, clear it from this device</span></button>
  </div>
</div>
<noscript><p class="note">This page needs JavaScript to read the progress saved on this device.</p></noscript>
${onPageDisclaimer()}
</div>`;
}
