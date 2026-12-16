// The ACCESS Guide and the About pages: an editorial, chaptered guide with a sticky chapter rail, and short
// editorial articles. Chapter bodies are the same plain-language text as before; only their frame changed.

import fs from "node:fs";
import { DEMOS } from "../../../lp/assets/luma/demos.js";
import { sectionHead } from "./atlas.mjs";
import { signalsStatus, signalsToggle } from "./layout.mjs";
import { onPageDisclaimer } from "./practice.mjs";
import { reviewStatusLine } from "./review-status.mjs";
import { html, LEVEL_NAMES, raw, slugify } from "./util.mjs";

const approx = () =>
  html`<span class="approx" title="Checked against public sources on 2026-11-27, but not confirmed word for word. See Sources.">approximate</span>`;

function whatIsAccess() {
  return html`<div class="at-chapter prose">
<h2>The four skills (domains)</h2>
<div class="table-wrap"><table><thead><tr><th scope="col">Domain</th><th scope="col">How it works online</th><th scope="col">"Up to" time ${approx()}</th></tr></thead><tbody>
<tr><td>Listening</td><td>Students listen to academic conversations and answer questions ${approx()}. Scored by the test platform. The test adjusts to the student's answers.</td><td>65 min</td></tr>
<tr><td>Reading</td><td>Students read academic texts and answer questions ${approx()}. Scored by the platform; adjusts to the student's answers.</td><td>60 min</td></tr>
<tr><td>Speaking</td><td>A virtual test administrator gives tasks. Students record answers with a headset microphone. Trained raters score them. Tasks are aimed at levels 1, 3 and 5.</td><td>50 min</td></tr>
<tr><td>Writing</td><td>Grades 1–3 write by hand; grades 4–12 type by default. Trained raters score the writing.</td><td>90 min</td></tr>
</tbody></table></div>
<p>The test is untimed. The times above are the most a session is planned to take; most students finish sooner, and times vary by tier.</p>
<h2>Grade-level clusters</h2>
<p>The online test is given in clusters: Grade 1, grades 2–3, grades 4–5, grades 6–8 and grades 9–12. <strong>Grade 3 is in the 2–3 cluster.</strong> Kindergarten has its own paper test given one-on-one. This site also has an early-language path for Kindergarten and Grade 1, with picture-supported, listen-first activities. The <a href="/practice/early-primary/">K–3 path</a> includes that early practice and a six-lesson Learn Hub for grades 2–3. The separate <a href="/practice/grades-2-3/">ACCESS cluster page</a> contains four-skill practice sets written for Grade 3.</p>
<h2>Proficiency levels</h2>
<ol>${LEVEL_NAMES.slice(1).map((n) => html`<li><strong>${n}</strong></li>`)}</ol>
<p>Scores are reported to one decimal, from 1.0 to 6.0. The whole number is the level; the decimal shows progress inside it.</p>
<h2>Composite scores</h2>
<ul><li><strong>Oral language</strong>: 50% Listening + 50% Speaking</li><li><strong>Literacy</strong>: 50% Reading + 50% Writing</li><li><strong>Comprehension</strong>: 70% Reading + 30% Listening</li><li><strong>Overall</strong>: 35% Reading + 35% Writing + 15% Listening + 15% Speaking</li></ul>
<p>WIDA computes composites from scale scores. The <a href="/tools/score-interpreter/">Score Interpreter</a> estimates them from proficiency levels.</p>
<div class="note amber"><p><strong>2025–26 change.</strong> WIDA held a standard-setting in July 2026. Scale scores from 2025–26 are a new baseline, and WIDA advises using 2025–26 proficiency levels with caution. ${approx()}</p></div>
<h2>Maryland</h2>
<p>Maryland has been a WIDA member since 2011. Its exit criterion is an Overall proficiency level of 4.5 or higher on WIDA ACCESS (checked 2026-11-27). Districts apply state rules; check with your district's English learner office.</p>
<p class="muted">Sources and the date each fact was checked are listed in the site's <a href="/about/#sources">sources note</a>.</p>
${onPageDisclaimer()}
</div>`;
}

function scoresGuide() {
  const meaning = [
    "Uses pictures, gestures and single words to understand and share simple ideas.",
    "Uses short phrases and simple sentences about familiar topics, with support.",
    "Uses connected sentences about school topics; errors may still affect meaning sometimes.",
    "Uses detailed, connected language on most school topics, with occasional errors.",
    "Uses academic language close to grade-level peers, with minor gaps in precision.",
    "Uses English across school topics at the level the test measures; ready for grade-level work without language support.",
  ];
  return html`<div class="at-chapter prose">
<h2>What each level means</h2>
<div class="table-wrap"><table><thead><tr><th scope="col">Level</th><th scope="col">In plain words (our wording)</th></tr></thead><tbody>
${meaning.map((m, i) => html`<tr><td><strong>${i + 1} · ${LEVEL_NAMES[i + 1]}</strong></td><td>${m}</td></tr>`)}
</tbody></table></div>
<p>These descriptions are original summaries written for this site, not WIDA's official descriptors.</p>
<h2>Reading the numbers</h2>
<ul><li>A score of <strong>3.6</strong> in Reading means level 3 (Developing), more than halfway toward level 4.</li><li>Look at the <strong>lowest domain</strong>: it usually shows where to focus instruction.</li><li>Compare <strong>Oral</strong> and <strong>Literacy</strong>: a big gap often means a student talks more easily than they read and write, or the other way around.</li></ul>
<p><a class="btn" href="/tools/score-interpreter/">Open the Score Interpreter</a></p>
${onPageDisclaimer()}
</div>`;
}

function testDayGuide() {
  return html`<div class="at-chapter prose">
<h2>Two weeks before</h2><ul><li>Check every headset and microphone with the <a href="/tools/readiness-kit/">Readiness Kit</a>.</li><li>Let students record and play back their own voice so the speaking test is not a surprise.</li><li>Walk through a practice test screen together.</li><li>Send the family letter in English and Spanish.</li></ul>
<h2>The week of the test</h2><ul><li>Practice one short set in each skill: <a href="/practice/">Practice</a>.</li><li>Remind students the test is untimed and shows growth, not a grade.</li><li>Post the schedule and keep routines calm.</li></ul>
<h2>On the day</h2><ul><li>Start with a 2-minute breathing or stretch break.</li><li>Tell students: try every question; it is fine if some are hard, because the test adjusts.</li><li>Celebrate effort afterward, not scores.</li></ul>
<p><a class="btn" href="/tools/readiness-kit/">Open the Readiness Kit</a></p>
${onPageDisclaimer()}
</div>`;
}

/** Pages that cover each guided demo's topic, for readers without JavaScript. */
const DEMO_FALLBACK = {
  access: "/access-guide/what-is-access/",
  domains: "/access-guide/what-is-access/",
  levels: "/access-guide/scores/",
  home: "/access-guide/families/resources/",
  navigate: "/practice/",
  scores: "/access-guide/scores/",
};
export const familyGuideFallbacks = () => DEMOS.map((d) => DEMO_FALLBACK[d.id]);

/** "Step-by-step guides with Luma": six short visual walk-throughs, played in place (lp/assets/luma/demo-player.js). */
function familyGuides() {
  return html`<section class="section luma-guides" data-luma-demos aria-labelledby="luma-guides-title">
<h2 id="luma-guides-title">Step-by-step guides with Luma · <span lang="es">Guías paso a paso con Luma</span></h2>
<p>Short, visual and in English or Spanish. Tap one to start. <span lang="es">Cortas, con imágenes, en inglés o español. Toquen una para empezar.</span></p>
<ul class="luma-guides-list" role="list">${DEMOS.map(
    (d, k) =>
      html`<li><button type="button" class="luma-guide-btn" data-luma-demo="${d.id}" aria-pressed="false" hidden><span class="luma-guide-n" aria-hidden="true">${k + 1}</span><span class="luma-guide-text"><strong>${d.title.en}</strong> <span lang="es">${d.title.es}</span><small>${d.blurb.en} · <span lang="es">${d.blurb.es}</span></small></span></button></li>`,
  )}</ul>
<ul class="luma-guides-nojs" data-luma-demo-nojs>${DEMOS.map((d) => html`<li><a href="${DEMO_FALLBACK[d.id]}">${d.title.en} · <span lang="es">${d.title.es}</span></a></li>`)}</ul>
<div class="luma-guides-stage" data-luma-demo-stage hidden></div>
</section>`;
}

/** The words of the "All family pages" list (EN + ES), kept in tools/lp/data/i18n/family-hub.json. */
const HUB_STRINGS = JSON.parse(
  fs.readFileSync(new URL("../data/i18n/family-hub.json", import.meta.url), "utf8"),
).strings;

/**
 * Every family page on thelanguagepage.com, grouped. Each href answers on this host without redirecting away
 * (functions/_lib/language-page.js: front-layer routes, LAB_PREFIXES, LAB_EXACT and the /studios proxy).
 * /access-practice-lab/practice-together is left out on purpose: on this host it sends people on to the Family Tour.
 */
export const FAMILY_PAGES = [
  ["read", "resources", "/access-guide/families/resources/"],
  ["read", "conference", "/access-guide/families/conference-guide/"],
  ["read", "ai", "/access-guide/families/ai-help/"],
  ["read", "home", "/access-guide/families/language-at-home/"],
  ["read", "luma", "/access-guide/families/luma/"],
  ["school", "postcard", "/family/postcard/"],
  ["school", "bcpss", "/family/bcpss"],
  ["practice", "start", "/access-practice-lab/family-start"],
  ["practice", "tour", "/access-practice-lab/family-tour/"],
  ["practice", "early", "/access-practice-lab/early/family"],
  ["practice", "studios", "/studios/language/family"],
];

function allFamilyPages() {
  const s = (k) => HUB_STRINGS[k];
  const groups = ["read", "school", "practice"];
  return html`<section class="section fh-all" aria-labelledby="fh-all-title" data-suggest-es="family-hub">
<h2 id="fh-all-title">${s("fh.all.title").en} · <span lang="es">${s("fh.all.title").es}</span></h2>
<p>${s("fh.all.lede").en} <span lang="es">${s("fh.all.lede").es}</span></p>
<div class="fh-all-groups">${groups.map(
    (
      g,
    ) => html`<div class="fh-all-group"><h3>${s(`fh.group.${g}`).en} · <span lang="es">${s(`fh.group.${g}`).es}</span></h3>
<ul class="link-cards">${FAMILY_PAGES.filter(([group]) => group === g).map(([, id, href]) => {
      const t = s(`fh.p.${id}.t`);
      const d = s(`fh.p.${id}.d`);
      return html`<li><a href="${href}"><strong>${t.en}</strong> <span lang="es">${t.es}</span></a><p>${d.en} <span lang="es">${d.es}</span></p></li>`;
    })}</ul></div>`,
  )}</div>
</section>`;
}

function familiesGuide(data) {
  const two = (en, es) =>
    html`<div class="at-bilingual"><div class="panel" lang="en"><p class="at-lang" aria-hidden="true">English</p>${en}</div><div class="panel" lang="es" data-suggest-es="family-hub"><p class="at-lang" aria-hidden="true">Español</p>${es}</div></div>`;
  return html`<div class="at-chapter prose">
<section class="luma-home-slot" data-luma-home aria-label="Luma, your family guide · Luma, su guía para familias"><p><a href="/access-guide/families/luma/">Luma, your family guide · <span lang="es">Luma, su guía para familias</span></a></p></section>
${allFamilyPages()}
${familyGuides()}
<section class="section note" aria-labelledby="family-resources-cta" data-luma-target="families-resources">
<h2 id="family-resources-cta">Family Resources · <span lang="es">Recursos para familias</span></h2>
<p>The Family–Teacher Conference Kit, grade-level conference questions, what your child learns by subject, calm home routines, ready-to-send teacher messages, and your rights as a multilingual family. <span lang="es">El Kit para la conferencia, preguntas por grado, qué aprende su hijo o hija por materia, rutinas en casa, mensajes listos para el maestro y sus derechos.</span></p>
<p class="btn-row"><a class="btn btn-primary" href="/access-guide/families/resources/">Family Resources · Recursos para familias</a> <a class="btn secondary" href="/access-guide/families/conference-guide/">Conference Kit · Kit para la conferencia</a> <a class="btn secondary" href="/access-guide/families/ai-help/">Supporting your student with AI · Apoyar a su estudiante con IA</a> <a class="btn secondary" href="/access-guide/families/language-at-home/">Language at home · El idioma en casa</a></p>
</section>
<section class="section" data-luma-target="families-what"><h2>What is the test? · <span lang="es">¿Qué es la prueba?</span></h2>
${two(
  html`<p>Every year, students who are learning English take a test called WIDA ACCESS. It checks listening, reading, speaking and writing in English for school. It is not a grade, and it does not decide if your child passes.</p>`,
  html`<p>Cada año, los estudiantes que aprenden inglés toman una prueba llamada WIDA ACCESS. Mide cómo escuchan, leen, hablan y escriben en inglés para la escuela. No es una calificación y no decide si su hijo o hija aprueba el año.</p>`,
)}</section>
<section class="section"><h2>What do the scores mean? · <span lang="es">¿Qué significan los puntajes?</span></h2>
${two(
  html`<p>Scores go from 1 to 6. Higher numbers mean more English for school. In Maryland, a student with an Overall score of 4.5 or higher can leave English learner services. Ask the teacher what your child's scores mean.</p>`,
  html`<p>Los puntajes van del 1 al 6. Un número más alto significa más inglés para la escuela. En Maryland, un estudiante con un puntaje general de 4.5 o más puede salir de los servicios para estudiantes de inglés. Pregunte al maestro qué significan los puntajes de su hijo o hija.</p>`,
)}
<div class="fam-interactive-slot" data-family-score-explorer></div></section>
<section class="section" data-luma-target="families-help"><h2>How can I help at home? · <span lang="es">¿Cómo puedo ayudar en casa?</span></h2>
${two(
  html`<ul><li>Talk with your child every day, in your home language. Strong home language helps English.</li><li>Ask about school: "What did you learn? Why?"</li><li>Read together, in any language, for 15 minutes.</li><li>Practice together on this site. Nothing is recorded or sent.</li></ul>`,
  html`<ul><li>Hable con su hijo o hija todos los días en su idioma. Un idioma fuerte en casa ayuda con el inglés.</li><li>Pregunte por la escuela: "¿Qué aprendiste? ¿Por qué?"</li><li>Lean juntos 15 minutos, en cualquier idioma.</li><li>Practiquen juntos en este sitio. No se graba ni se envía nada.</li></ul>`,
)}
<div class="fam-interactive-slot" data-family-routine-builder></div>
<p class="btn-row section"><a class="btn" href="/practice/">Practice together · Practicar juntos</a> <a class="btn secondary" href="/access-guide/families/resources/">Family Resources · Recursos para familias</a> <a class="btn secondary" href="/access-practice-lab/family-start">Family activities · Actividades para familias</a></p></section>
<section class="section" data-luma-target="families-teacher-questions"><h2>Questions to ask the teacher · <span lang="es">Preguntas para el maestro</span></h2>
${two(
  html`<ul><li>When is my child's test?</li><li>What are my child's strongest and weakest skills?</li><li>How can I help with the weakest skill?</li></ul>`,
  html`<ul><li>¿Cuándo es la prueba de mi hijo o hija?</li><li>¿Cuáles son sus destrezas más fuertes y más débiles?</li><li>¿Cómo puedo ayudar con la destreza más débil?</li></ul>`,
)}
<div class="fam-interactive-slot" data-family-question-picker></div>
<p class="btn-row section"><a class="btn btn-primary" href="/access-guide/families/conference-guide/">Open the Family–Teacher Conference Kit · Abrir el Kit para la conferencia</a></p></section>
${raw(
  (data && reviewStatusLine(data, "family-hub")) ||
    '<p class="muted">Spanish on this page is a draft awaiting review by a native speaker. <span lang="es">El español de esta página es un borrador pendiente de revisión por un hablante nativo.</span></p>',
)}
${onPageDisclaimer()}
</div>`;
}

export const CHAPTERS = [
  {
    key: "what-is-access",
    href: "/access-guide/what-is-access/",
    title: "What WIDA ACCESS is",
    blurb:
      "Who takes it, the four skills, grade clusters, levels 1–6 and how the online test works.",
    lede: "WIDA ACCESS (formerly ACCESS for ELLs) is the yearly English language proficiency test that multilingual learners take in WIDA member states, including Maryland. It measures how a student uses English for school in four skills.",
    body: whatIsAccess,
  },
  {
    key: "scores",
    href: "/access-guide/scores/",
    title: "Reading a score report",
    blurb: "Domain levels, composite scores and what they mean, in plain language.",
    lede: "A score report shows a proficiency level for each skill and four composite scores. Here is what each part means, in plain language.",
    body: scoresGuide,
  },
  {
    key: "test-day",
    href: "/access-guide/test-day/",
    title: "Getting ready for test day",
    blurb: "Device checks, a practice test screen and calm test-day routines.",
    lede: "Most test-day problems are not about English. They are about headsets, nerves and not knowing the buttons. A little practice fixes all three.",
    body: testDayGuide,
  },
  {
    key: "families",
    href: "/access-guide/families/",
    title: "For families · Para familias",
    blurb: "What the test is and how to help at home, in English and Spanish.",
    lede: html`What the WIDA ACCESS test is and how you can help, in English and Spanish. <span lang="es">Qué es la prueba WIDA ACCESS y cómo puede ayudar, en inglés y en español.</span>`,
    body: familiesGuide,
  },
];

export const chapterHero = (ch, i) => ({
  eyebrow: `ACCESS Guide · ${i + 1} / ${CHAPTERS.length}`,
  title: [ch.title],
  size: "lg",
  lede: ch.lede,
  mini: true,
});

export const guideHero = () => ({
  size: "lg",
  eyebrow: { t: "ACCESS Guide", k: "nav.guide" },
  title: [
    { t: "Plain-language help with the", k: "at.guide.h1a" },
    { t: "ACCESS", em: true, k: "at.guide.h1b" },
    { t: "test.", k: "at.guide.h1c" },
  ],
  lede: {
    t: "For teachers, students and families: what the WIDA ACCESS English language proficiency test is, how to read a score report, and how to get ready.",
    k: "at.guide.lede",
  },
  scene: "scene-families",
});

/** Adds ids to the h2s of a chapter and returns them, so the rail can list the sections of the page you are on. */
function outline(bodyHtml) {
  const items = [];
  const out = String(bodyHtml).replace(/<h2>(.*?)<\/h2>/g, (_, inner) => {
    const label = inner.replace(/<[^>]+>/g, "").trim();
    const id = slugify(label).slice(0, 40) || `s${items.length}`;
    items.push([id, label]);
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { out, items };
}

/** The sticky chapter rail beside every chapter: the four chapters, and the sections of the one you are reading. */
export function guideShell(key, bodyHtml) {
  const { out, items } = outline(bodyHtml);
  const i = CHAPTERS.findIndex((c) => c.key === key);
  const prev = CHAPTERS[i - 1];
  const next = CHAPTERS[i + 1];
  const pager = (c, dir) =>
    c
      ? html`<a class="at-pager-link at-pager-${dir}" href="${c.href}"><span>${dir === "prev" ? "Previous chapter" : "Next chapter"}</span><strong>${c.title}</strong></a>`
      : "";
  return html`<div class="wrap at-guide">
<nav class="at-rail" aria-label="ACCESS Guide chapters">
  <p class="at-rail-title"><span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span> ACCESS Guide</p>
  <ol class="at-rail-list">${CHAPTERS.map(
    (c, n) =>
      html`<li><a href="${c.href}"${c.key === key ? raw(' aria-current="page"') : ""}><span class="at-rail-n">${n + 1}</span>${c.title}</a>${
        c.key === key && items.length
          ? html`<ol class="at-rail-sub">${items.map(([id, label]) => html`<li><a href="#${id}">${label}</a></li>`)}</ol>`
          : ""
      }</li>`,
  )}</ol>
</nav>
<div class="at-guide-body">
${raw(out)}
<nav class="at-pager no-print" aria-label="Chapters">${pager(prev, "prev")}${pager(next, "next")}</nav>
</div>
</div>`;
}

const TONES = ["sky", "warm", "blush", "deep"];
export function guideHome() {
  return html`<div class="wrap at-main">
<section class="at-section" aria-labelledby="chapters">
${sectionHead({ id: "chapters", eyebrow: { t: "Four chapters", k: "at.guide.chapters" }, title: { t: "Read in order, or jump to what you need", k: "at.guide.order" } })}
<ol class="at-chapters">${CHAPTERS.map(
    (c, i) => html`<li class="at-chapter-card at-chapter-card--${TONES[i]}">
  <span class="at-chapter-n" aria-hidden="true">${i + 1}</span>
  <div><h3><a class="at-stretch" href="${c.href}">${c.title}</a></h3><p>${c.blurb}</p><p class="at-go"><span data-i18n="at.read">Read chapter</span> <span aria-hidden="true">→</span></p></div>
</li>`,
  )}</ol></section>
${onPageDisclaimer()}
</div>`;
}

/* ---------- about ---------- */
export const aboutHero = () => ({
  size: "lg",
  eyebrow: { t: "About", k: "nav.about" },
  title: [
    { t: "English for school,", k: "at.about.h1a" },
    { t: "made with care", em: true, k: "at.about.h1b" },
    { t: "by a teacher.", k: "at.about.h1c" },
  ],
  lede: {
    t: "The Language Page helps multilingual learners use English for school, and helps their teachers plan for it.",
    k: "at.about.lede",
  },
  scene: "aud-esol-educator",
});

const sec = (title, inner, id) =>
  html`<section class="at-art-sec"${id ? raw(` id="${id}"`) : ""}><h2>${title}</h2><div class="at-art-body">${inner}</div></section>`;

export function about() {
  return html`<div class="wrap at-main at-article">
<ul class="at-facts">
<li><strong data-i18n="at.about.f1">Free and private</strong><span data-i18n="at.about.f1t">No account needed. Only anonymous activity counts.</span></li>
<li><strong data-i18n="at.about.f2">Original</strong><span data-i18n="at.about.f2t">Every practice item, frame and activity is written for this site.</span></li>
<li><strong data-i18n="at.about.f3">Independent</strong><span data-i18n="at.about.f3t">Not an official WIDA product.</span></li>
</ul>
${sec("Mission", html`<blockquote class="at-pull"><p data-i18n="at.about.mission">Every student who is learning English deserves practice that is free, calm and respectful, and every teacher deserves tools that save time instead of adding work.</p></blockquote><p data-i18n="at.about.missionRest">The Language Page offers both, from Kindergarten through Grade 8, with no account needed.</p>`)}
${sec("What it is not", html`<p>The Language Page is not an official WIDA product and does not use WIDA test items. Practice here is modeled on the general style of the test, so students know what to expect, and aligned to the WIDA ELD Standards Framework, 2020 Edition.</p>`)}
${sec("Sources", html`<p>Facts about WIDA ACCESS on this site were checked against WIDA's public pages and state documents on 2026-11-27. Anything not confirmed word for word is marked <span class="approx">approximate</span>, and standard codes not yet checked against the official source are marked <span class="approx">[VERIFY]</span>.</p>`, "sources")}
${sec("Also on this site", html`<ul class="link-cards"><li><a href="/access-practice-lab/"><strong>The ACCESS Practice Lab</strong></a><p>Hundreds more activities and practice tests.</p></li><li><a href="/access-teacher/"><strong>Teacher Hub</strong></a><p>Class codes, WIDA data and practice tests.</p></li><li><a href="/about/how-we-make-this/"><strong>How we make this</strong></a><p>Methodology, review status and AI use.</p></li><li><a href="/access-practice-lab/method"><strong>How the Practice Lab works</strong></a></li></ul>`)}
${onPageDisclaimer()}
</div>`;
}

export const privacyHero = () => ({
  eyebrow: "About",
  title: ["Privacy"],
  size: "lg",
  lede: "Short version: nobody needs an account. Without one, what you type, choose or record stays on your device, apart from questions you send to the two guides. The site adds up anonymous counts of how practice is used. A student account, when a school or a guardian sets one up, saves that student's work so it opens on another computer. Student accounts are in a trial with made-up students only.",
  mini: true,
});
export function privacy() {
  return html`<div class="wrap at-main at-article">
${sec("What we collect", html`<p><strong>No account needed.</strong> Students, families and teachers can use every activity without signing in. Accounts are a choice (see <a href="#accounts">Student accounts</a> and Teacher accounts below). There is no advertising and there are no third-party trackers that we added. Cloudflare, our host, counts visits. The pages in Practice, Teacher Tools, Content + Language and the ACCESS Guide do not send what you type, choose or record to any server, with five exceptions: the saved work of a student who signed in (see Student accounts below); what a signed-in teacher chooses to save or share (see Teacher accounts below); a question you send to the Mr. Neft guide, which is kept for 90 days with names, emails and phone numbers replaced; a question the Luma family guide cannot answer on its own (see Questions to Luma below); and the teacher key you type into the Activity Signals tool. Luma's settings stay on your device, and it never records your voice. Apart from that, the site counts how activities are used, as anonymous totals. See Activity counts below.</p>`)}
${sec(
  "Questions to Luma",
  html`<p>Luma, the family guide, answers many questions itself, on your device. When it cannot, your question and up to three earlier questions from the same visit are sent to an outside AI service: Google Gemini first, then Anthropic Claude or Cloudflare Workers AI if the one before is not available. Before sending, the site removes emails, long numbers, street addresses and names it recognizes. This is automatic and can miss things, so leave names and personal details out. Luma also tries to catch questions about danger, immigration, legal matters, disability, health or one child's own record, and answers those itself without sending them. That check is automatic and will not catch every wording.</p>
<p>This site does not keep your question to Luma. The AI company handles it under its own terms and may keep a copy for a limited time, for example to check for misuse. Anthropic's and Cloudflare's published business terms say they do not use it to train their models; Google's say the same for paid use only. AI answers can be wrong; check important things with the school.</p>
<p lang="es">Preguntas para Luma (borrador en español): cuando Luma no puede responder, su pregunta y hasta tres preguntas anteriores de la misma visita van a un servicio de IA externo: primero Google Gemini y, si no está disponible, Anthropic Claude o Cloudflare Workers AI. Antes de enviar, el sitio quita correos, números largos, direcciones y los nombres que reconoce. Puede fallar, así que no escriba nombres ni datos personales. Luma también intenta detectar preguntas sobre peligro, inmigración, asuntos legales, discapacidad, salud o el expediente de un niño, y las contesta sin enviarlas, pero no detectará todas las formas de decirlo. Este sitio no guarda su pregunta; la empresa de IA puede conservar una copia por un tiempo limitado según sus propias condiciones. Las condiciones comerciales publicadas de Anthropic y Cloudflare dicen que no la usan para entrenar sus modelos; las de Google dicen lo mismo solo para el uso pagado. Las respuestas de IA pueden estar equivocadas; confirme lo importante con la escuela.</p>`,
  "luma",
)}
${sec(
  "Activity counts",
  html`<p>When you start, ask for help with, finish or leave a practice activity, the page adds one to a total for that activity. We use the totals to find activities that are too hard, too easy or confusing, and to fix them.</p>
<p>A total holds the activity, what happened (started, moved on, asked for help, finished, left), roughly how far through the activity it was (in tenths) and the date in UTC. It never holds a name, an account, a device or browser id, a cookie, your IP address, details about your browser, anything you typed or said, a class code or the time of day.</p>
<p>Counts are not taken on teacher, class or family pages, in the writing studios or for writing activities. The one exception is a teacher's own button press on the Home Echo page, which adds an anonymous count of Echoes (see <a href="#teach-back">Teach-Back Postcards and Home Echo</a>). The owner's report leaves out any activity-day with fewer than 10 events, so a small class cannot be picked out. Daily totals older than 90 days are combined into weekly totals.</p>
<p>Nothing is counted if your browser sends Global Privacy Control or Do Not Track. You can also turn counts off for this browser here. The choice is saved on this device only.</p>
<p>${signalsToggle("signals-status-page")}</p>${signalsStatus("signals-status-page")}
<p>A total cannot be traced to one person, so it cannot be deleted for one person. Clearing your browser data does not remove counts already added.</p>`,
  "activity-counts",
)}
${sec("What stays on your device", html`<ul><li>Display settings (text size, colors, font) and your language choice.</li><li>Drafts in the teacher tools, so you can come back to them.</li><li>Your choice about activity counts, if you turn them off.</li><li>On a teacher's device only: the Home Echo tally, until the teacher resets it. A family's device keeps nothing from a postcard or an Echo.</li><li>Speaking recordings exist only in the open page. They are never uploaded. If you want to keep one, use Download.</li></ul><p>These are stored in your browser's local storage. To remove them, clear this site's data in your browser settings.</p>`)}
${sec("Share links", html`<p>A Game Maker share link holds the whole game inside the link itself. Nothing is stored on our server. Anyone with the link can open the game, so do not put student names in games.</p>`)}
${sec(
  "Teacher workspace and interactive lessons",
  html`<p><strong>For teachers.</strong> Week plans, imported curriculum, lessons and notes are saved in your browser on this device. Slides, documents and spreadsheets are read on your device and are not uploaded. You can download everything as one file or delete it on the <a href="/strategies/week/">week page</a>. Please leave student names out of plans, notes and file names.</p>
<p><strong>Lesson links.</strong> A student lesson link carries the whole student copy in the part of the link after the # sign. Browsers do not send that part to a server. Anyone with the link can open the lesson. Teacher notes and the source file are not in it.</p>
<p><strong>For students.</strong> Answers and writing in a lesson stay in that browser until the student clears them. No microphone is used. The completion code at the end shows which steps were finished. It holds no name, writing or score.</p>`,
  "workspace",
)}
${sec(
  "Student accounts",
  html`<p><strong>Right now this is a trial.</strong> Accounts for real students are turned off. Every class on the site holds made-up students, until a school has signed an agreement or family accounts open. This section says what an account keeps, so you can decide before then.</p>
<p><strong>Who can make one.</strong> An approved teacher at a school that has authorized it, or a parent or guardian who reads the permission box and agrees. A student cannot make an account alone. A class code only asks the teacher.</p>
<p><strong>What we keep.</strong> The first name, nickname or initials an adult typed. A login name we made up. A scrambled form of the PIN that we cannot read back. Grade range and language. The work the student saves in activities: answers, writing, notes and progress. What the student turns in, and what the teacher writes back. When the account was last used. Voice recordings are not sent; they stay on the device.</p>
<p><strong>Who can see it.</strong> The student. A teacher of a class the student is in, from the day they joined. A guardian the teacher or the family linked. The site owner's page shows counts, not names or work; the owner opens one record only to answer a written request, and each time is logged. Students never see each other.</p>
<p><strong>What we never do.</strong> No ads, no selling, no building a profile for anything else, and no training of AI with student work. Saved work is not sent to the AI guides. Activity results here are not WIDA scores.</p>
<p><strong>On shared computers.</strong> A student is signed out after 30 minutes without use or when the browser closes, and the page clears that student's work from the computer. "This is my own device" keeps the sign-in for 30 days.</p>
<p><strong>How long, and how to remove it.</strong> An account nobody uses is deleted after about 400 days, or sooner if the school asks. A teacher can delete a student's account, and a guardian can download or delete a profile they made, at any time. Deleting removes it from our database at once. Backups keep it longer: Cloudflare's automatic ones for up to 30 days, and the site owner's private weekly copies for up to about two months. A school's own rules about student records also apply; ask the school about those.</p>
<p lang="es">Cuentas de estudiantes (borrador en español): por ahora es una prueba y solo hay estudiantes ficticios. Una cuenta la crea un maestro autorizado por la escuela, o una madre, un padre o un tutor que da su permiso. Guardamos el nombre o apodo que escribió el adulto, un nombre de acceso, una forma cifrada del PIN, el grado, el idioma, el trabajo guardado, lo que se entrega y los comentarios del maestro. No enviamos grabaciones de voz. Lo ven el estudiante, los maestros de sus clases y el tutor vinculado. No hay anuncios ni ventas, y no se usa para entrenar IA. El tutor puede descargar o eliminar el perfil que creó. Las copias de seguridad lo conservan hasta unos dos meses más.</p>`,
  "accounts",
)}
${sec(
  "Teacher accounts",
  html`<p>This sign-in is optional, free and for teachers and other adults only. It uses Google. Google tells us an account number, an email address and, for a school account, the school's web domain. We keep the account number, so we know you next time, and a scrambled form of the email that we cannot read back. We do not keep your name, your email address, your school's domain or your picture, and we do not get your password.</p>
<p><strong>What your account can hold.</strong> If you press Sync my weeks: the dates of your weeks, which activities, strategies and packs are on which day, and the kind of help you chose. Your notes, week names, files, lessons you made, class lists and anything about a student are never sent by that button. Classes on My Classroom are separate: see <a href="#accounts">Student accounts</a>.</p>
<p><strong>Teams.</strong> A team has the name its first member typed. Members see the weeks that teammates chose to share. A team lead also sees how many members there are and when each one joined. Nobody sees names or email addresses. If you leave, or delete your account, weeks you shared stay with the team until a team lead removes them, with nothing that points to you.</p>
<p><strong>Cookies and limits.</strong> Signing in sets one cookie for ten minutes while you are at Google, and one that keeps you signed in for 30 days or until you sign out. To stop misuse we count requests by a scrambled form of your internet address and of your account, and remove old counts after about a day, when the next requests come in.</p>
<p><strong>Where it is and how to remove it.</strong> This is stored with Cloudflare, our host. You can download it or delete your account at any time on <a href="/strategies/account/">My account</a>. Deleting removes it from our database at once. Backups keep it a little longer: Cloudflare's automatic ones for up to 30 days, and the site owner's own weekly copies, kept privately in Google Drive and on the owner's computer, for up to about two months.</p>
<p lang="es">Cuentas para docentes (borrador en español): iniciar sesión es opcional, gratis y solo para docentes y otras personas adultas. Se usa Google, que nos da un número de cuenta y un correo. Guardamos el número y una forma cifrada del correo que no podemos leer; no guardamos su nombre, su correo ni su foto. Su cuenta puede guardar las fechas de sus semanas, las actividades de cada día y el tipo de ayuda; nunca sus notas, sus archivos ni nada sobre un estudiante. Puede descargar o borrar todo en Mi cuenta. Las copias de seguridad lo conservan hasta unos dos meses más.</p>`,
  "account",
)}
${sec(
  "Teach-Back Postcards and Home Echo",
  html`<p><strong>Postcards.</strong> A Teach-Back Postcard is a link a teacher makes and sends home. Everything on the card is written in the part of the link after the # sign. Browsers do not send that part to any server, so our server never sees which words or sentence a card shows. The QR code is made on the teacher's device. A card can be printed, and it is shared only when the teacher or family chooses to share it.</p>
<p><strong>Home Echo.</strong> After the routine, a family can tap a few answers and show a short Echo code to the teacher. The code holds only the activity, the week, whether you did it, the language you used, one of four reflections and, if you choose, a grade band. It has no names, no typed words and no device id. A random four-character part keeps two families' codes apart; it does not identify anyone. The family's taps are not stored on the family's device.</p>
<p>When a teacher scans or pastes Echo codes, the tally lives only in that teacher's browser, with a button to reset it. If the teacher presses the button to share it, an anonymous count of Echoes is added to the activity counts described above. Nothing from any Echo is sent, and nothing is sent unless the teacher presses that button.</p>
<p><strong>Known limits.</strong> Echoes are what families report about themselves, and Home Echo is a pilot, not district-wide evidence. Read-aloud uses the voices on your device. Scanning a code with the camera works only in some browsers; pasting the code works everywhere. The Spanish on the postcard and Echo pages is a draft awaiting native-speaker review.</p>`,
  "teach-back",
)}
${sec("Scores", html`<p>The Score Interpreter works entirely in your browser. Nothing you enter is transmitted. Use initials or IDs, never full names.</p>`)}
${sec("Children's privacy", html`<p>A student who is not signed in shares nothing about themselves. The only counts kept then are anonymous totals per activity. An account is made only by a school or by a guardian who gives permission first, and it never asks for a last name, birthday, address, email or school ID number.</p>`)}
${sec("The rest of the site", html`<p>Some other areas, such as the Teacher Hub's class features, have their own privacy notes. See the <a href="/access-practice-lab/privacy">Practice Lab privacy page</a> for those.</p>`)}
${onPageDisclaimer()}
</div>`;
}

export const accessibilityHero = () => ({
  eyebrow: "About",
  title: ["Accessibility"],
  size: "lg",
  lede: "We aim for WCAG 2.2 level AA on every page in Practice, Teacher Tools, Content + Language and the ACCESS Guide.",
  mini: true,
});
export function accessibility() {
  return html`<div class="wrap at-main at-article">
${sec("Built in on every page", html`<ul><li>Full keyboard use, visible focus, skip link and clear landmarks.</li><li><strong>Display</strong> button: text size, light, dark and high-contrast colors, a reading-friendly font, roomy spacing and a line-focus ruler.</li><li>Read-aloud with the device voice: read a whole page, or turn on "tap a sentence to hear it". Choose the voice and speed.</li><li>Transcripts for every listening passage, and captions are not needed because no audio files are used.</li><li>Large touch targets, no autoplay, no flashing, and reduced motion when your device asks for it.</li><li>An English and Spanish interface.</li></ul>`)}
${sec("How we check", html`<p>Every page is tested with automated tools (axe-core and Lighthouse) and in a real browser at phone, tablet and desktop sizes before it is published. Automated tests find only part of the problems that real users meet.</p>`)}
${sec("Known limits", html`<ul><li>Read-aloud depends on the voices your device has. Some school devices have only one voice.</li><li>A screen-reader review by a person (NVDA and VoiceOver) has not been done yet.</li><li>Spanish interface text has not yet been reviewed by a native speaker.</li><li>On the Home Echo teacher page, scanning a code with the camera works only in browsers that support it. Typing or pasting the code works in every browser.</li></ul>`)}
${sec("Report a problem", html`<p>If something does not work for you, tell your teacher or school ESOL office so they can pass it on. We fix accessibility problems first.</p>`)}
${onPageDisclaimer()}
</div>`;
}
