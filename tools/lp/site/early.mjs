// The public front door for the audio-first Kindergarten and Grade 1 pathways.
// The 2–3 learning engine is a WIDA-cluster experience; this page keeps it easy to find beside the K–1 work.
import { sectionHead } from "./atlas.mjs";
import { html } from "./util.mjs";

const pathways = [
  {
    grade: "Kindergarten",
    gradeEs: "Kínder",
    note: "Start with a story, a sound, or a picture. An adult can read every direction aloud.",
    noteEs:
      "Empieza con un cuento, un sonido o un dibujo. Un adulto puede leer cada instrucción en voz alta.",
    href: "/access-practice-lab/early?grades=K",
    start: "Open Kindergarten practice",
    startEs: "Abrir la práctica de kínder",
  },
  {
    grade: "Grade 1",
    gradeEs: "1.º grado",
    note: "Listen, read a short line, and share an idea. Choose a little help or try on your own.",
    noteEs:
      "Escucha, lee una oración corta y comparte una idea. Elige un poco de ayuda o inténtalo por tu cuenta.",
    href: "/access-practice-lab/early?grades=1",
    start: "Open Grade 1 practice",
    startEs: "Abrir la práctica de 1.º grado",
  },
  {
    grade: "Grades 2–3",
    gradeEs: "Grados 2–3",
    note: "Try six guided lessons in listening, speaking, reading, writing, vocabulary, and language purposes.",
    noteEs:
      "Prueba seis lecciones guiadas de escuchar, hablar, leer, escribir, vocabulario y propósitos del lenguaje.",
    href: "/access-practice-lab/learn?grades=2-3",
    start: "Open the Grades 2–3 Learn Hub",
    startEs: "Abrir el centro de aprendizaje de 2.º–3.º",
  },
];

const activities = [
  [
    "Story Time",
    "Hear a short story, follow along, and tell what happened first, next, and last.",
    "/access-practice-lab/early/story?grades=K",
  ],
  [
    "Letters & Sounds",
    "Explore letter sounds and a step-by-step phonics path with audio support.",
    "/access-practice-lab/early/phonics?grades=K",
  ],
  [
    "Rhyme & Word Play",
    "Listen for rhymes, notice word parts, and grow a useful school-word collection.",
    "/access-practice-lab/early/rhyme?grades=1",
  ],
  [
    "Picture to Sentence",
    "Draw, say an idea, build a sentence, and write it when ready.",
    "/access-practice-lab/early/picture-writing?grades=1",
  ],
  [
    "Words for School",
    "Hear and practice high-use words with short examples and friendly review.",
    "/access-practice-lab/early/words?grades=1",
  ],
  [
    "Wonder Worlds",
    "Explore science, math, community, and the arts through short language missions.",
    "/access-practice-lab/early/discover?grades=2-3",
  ],
];

export const earlyHero = () => ({
  eyebrow: { t: "Early language learning", k: "early.eyebrow" },
  title: [
    { t: "A bright start", k: "early.h1a" },
    { t: "with words", em: true, k: "early.h1b" },
  ],
  lede: {
    t: "Picture-rich, listen-first practice for Kindergarten through Grade 3. Choose a grade, try one short activity, and come back whenever you are ready. No login; progress stays on this device.",
    k: "early.lede",
  },
  actions: [
    { href: "#choose-grade", label: { t: "Choose a grade", k: "early.choose" } },
    {
      href: "/access-practice-lab/family-start?grades=K",
      kind: "ghost",
      label: { t: "Practice with a grown-up", k: "early.family" },
    },
  ],
  scene: "aud-student",
});

export function earlyPage() {
  return html`<div class="wrap at-main">
<section class="at-section" aria-labelledby="choose-grade">
${sectionHead({ id: "choose-grade", eyebrow: { t: "Start here", k: "early.start" }, title: { t: "Pick the grade that fits today", k: "early.pick" }, lede: { t: "These are practice paths, not placement tests. A teacher or family member can help a child choose.", k: "early.pickLede" } })}
<div class="grid cols-3 early-grade-grid">${pathways.map((p, i) => html`<article class="card"><p class="eyebrow">${i === 0 ? "K" : i === 1 ? "1" : "2–3"} · <span lang="es">${p.gradeEs}</span></p><h3 class="h3">${p.grade}</h3><p data-i18n="early.grade.${i}.note">${p.note}</p><a class="btn btn-primary" href="${p.href}" data-i18n="early.grade.${i}.start">${p.start}</a></article>`)}</div>
</section>
<section class="at-section" aria-labelledby="ways-to-practice">
${sectionHead({ id: "ways-to-practice", eyebrow: { t: "Short, repeatable practice", k: "early.routines" }, title: { t: "Choose how you want to learn", k: "early.ways" }, lede: { t: "Children build language by listening, talking, reading, and writing about meaningful ideas. Start with one small step; each activity offers a next move.", k: "early.waysLede" } })}
<div class="grid cols-2">${activities.map(([en, desc, href], i) => html`<article class="card"><p class="eyebrow">${String(i + 1).padStart(2, "0")} · <span data-i18n="early.activityLabel">Practice path</span></p><h3 class="h3"><a class="card-link" href="${href}" data-i18n="early.activity.${i}.title">${en}</a></h3><p data-i18n="early.activity.${i}.desc">${desc}</p><a class="btn small" href="${href}" data-i18n="early.open">Open activity</a></article>`)}</div>
</section>
<section class="at-section" aria-labelledby="one-good-routine">
${sectionHead({ id: "one-good-routine", eyebrow: { t: "For families and teachers", k: "early.adults" }, title: { t: "A calm way to practice", k: "early.calm" } })}
<ol class="at-steps"><li><strong data-i18n="early.step1.title">Choose one activity.</strong> <span data-i18n="early.step1.text">Most are short enough for a quick start or a small-group turn.</span></li><li><strong data-i18n="early.step2.title">Listen and talk first.</strong> <span data-i18n="early.step2.text">Read a direction aloud, point to a picture, and give the child time to think.</span></li><li><strong data-i18n="early.step3.title">Add a little more.</strong> <span data-i18n="early.step3.text">Move from a word to a phrase, then to a complete idea when the child is ready.</span></li></ol>
<div class="section note"><p data-i18n="early.research">The path brings together sound–letter practice, shared reading, vocabulary, oral language, and short writing. These are original classroom resources, informed by the IES early-reading guidance and WIDA’s English language development framework.</p><p><a href="https://ies.ed.gov/ncee/wwc/PracticeGuide/21/i" target="_blank" rel="noopener">IES: Foundational Skills to Support Reading for Understanding in Kindergarten Through 3rd Grade</a> · <a href="https://wida.wisc.edu/teach/standards/eld" target="_blank" rel="noopener">WIDA English Language Development Standards Framework</a></p><p class="muted" data-i18n="early.disclaimer">This site offers original practice. It is not an official WIDA assessment, does not predict a score, and is not affiliated with or endorsed by WIDA.</p></div>
<div class="btn-row"><a class="btn btn-primary" href="/access-teacher/" data-i18n="early.teacher">Open the Teacher Hub</a><a class="btn" href="/access-guide/families/" data-i18n="early.familyGuide">Read the family guide</a><a class="btn" href="/practice/" data-i18n="early.allPractice">Browse all grade-band practice</a></div>
</section>
</div>`;
}
