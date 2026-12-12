#!/usr/bin/env node
// Builds the TWR sets for every BCPSS unit: access-practice-lab/content/twr/units/<unitId>.json.
// Source of truth: the unit's authored Writing Lab (db/seeds/bcpss/v2/writing/<unitId>.mjs), so every sentence a
// student meets is about that unit's own lessons, characters and numbers, and every item names the lesson it comes
// from ("From lesson: Rounding and estimating sums"). The lab's TWR player (src/twr/view.js) plays these sets, the
// unit page (/twr/unit/<unitId>) lists them, and the classroom Unit Finder links them (tools/build-twr-unit-index.mjs).
// Pure transformation, no invented content: rules and Spanish frames are the lab's own, content is the unit's.
// Run after any Writing Lab seed change: node tools/build-twr-unit-sets.mjs   (tools/twr-unit-sets.test.mjs checks it)
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LAB = join(ROOT, "access-practice-lab");
export const OUT_DIR = join(LAB, "content/twr/units");

/** The six strategies a unit pack teaches, in the lab's learning order (sentences -> join -> paragraphs). */
export const UNIT_STRATEGIES = [
  "sentence-sense",
  "because-but-so",
  "expand",
  "appositives",
  "conjunctions",
  "outline",
];

/** Unit grade -> TWR content band (same mapping as access-teacher/classroom/twr-match.js twrContentBand). */
export function bandOfGrade(grade) {
  const g = String(grade);
  if (g === "K" || g === "1") return g;
  if (g === "2" || g === "3") return "2-3";
  if (g === "4" || g === "5") return "3-5";
  return "6-8";
}
const AREA = {
  ELA: "Literature",
  Math: "Math",
  Science: "Science",
  "Social Studies": "Social Studies",
};
export const unitSetId = (unitId, slug) => `${unitId}--${slug}`;

// ---------------------------------------------------------------------------------------------- text helpers
const clean = (s) =>
  String(s || "")
    .replace(/\s+/g, " ")
    .trim();
const bare = (s) => clean(s).replace(/[.!?]+$/, "");
const words = (s) => clean(s).split(" ").filter(Boolean).length;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const unbracket = (s) => clean(String(s).replace(/\[([^\]]*)\]/g, "$1"));
const ensureEnd = (s) => (/[.!?]["')]?$/.test(clean(s)) ? clean(s) : `${clean(s)}.`);
/** A stable 0..n-1 rotation from a string, so option order differs item to item but never between builds. */
function spin(key, n) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % n;
}
/** Options a, b, c... in a stable rotated order; returns { options, answer } for the right one at index `right`. */
function lettered(texts, right, key) {
  const r = spin(key, texts.length);
  const order = texts.map((_, i) => (i + r) % texts.length);
  const options = order.map((src, i) => ({ id: "abcdefgh"[i], text: texts[src] }));
  return { options, answer: options[order.indexOf(right)].id };
}

// ---------------------------------------------------------------------------------------------- shared copy
/** The lab's own rule for a strategy at a band (content/twr/<band>/<slug>.json, first set), nearest band if absent. */
function labRule(band, slug) {
  const order = ["K", "1", "2-3", "3-5", "6-8"];
  const from = order.indexOf(band);
  const tries = [...order.slice(from), ...order.slice(0, from).reverse()];
  for (const b of tries) {
    try {
      const L = JSON.parse(readFileSync(join(LAB, "content/twr", b, `${slug}.json`), "utf8"))
        .sets[0].learn;
      return { rule: L.rule, ruleEs: L.ruleEs };
    } catch {
      /* band has no file for this strategy: try the next nearest */
    }
  }
  throw new Error(`no lab rule for ${slug}`);
}

const TITLES = {
  "sentence-sense": ["Sentence or Fragment?", "¿Oración o fragmento?"],
  "because-but-so": ["Because · But · So", "Because · But · So: razón, contraste, resultado"],
  expand: ["Grow the Sentence", "Haz crecer la oración"],
  appositives: ["Appositives", "Aposiciones"],
  conjunctions: ["Clue-Word Starts", "Empieza con una palabra clave"],
  outline: ["Outline to Paragraph", "Del esquema al párrafo"],
};
const TIPS = {
  "sentence-sense": [
    "Read each item aloud and ask: who or what is it about, and what happens? Fix fragments together before students write.",
    "Lee cada ejemplo en voz alta y pregunta: ¿de quién o de qué trata y qué sucede? Arreglen juntos los fragmentos antes de que escriban.",
  ],
  "because-but-so": [
    "Have partners say all three endings aloud first, so each joining word's meaning is clear before anyone writes.",
    "Pide que las parejas digan los tres finales en voz alta primero, para que el significado de cada palabra quede claro antes de escribir.",
  ],
  expand: [
    "Post the question words and have students point to each one as they add a detail to the kernel.",
    "Muestra las palabras de pregunta y pide que los estudiantes señalen cada una al agregar un detalle a la oración base.",
  ],
  appositives: [
    "Cover the appositive with a finger: if the sentence still makes sense, the commas are in the right places.",
    "Tapa la aposición con un dedo: si la oración sigue teniendo sentido, las comas están en el lugar correcto.",
  ],
  conjunctions: [
    "Sort the clue words on the board into time, reason, contrast and condition before students choose.",
    "Clasifica las palabras clave en la pizarra en tiempo, razón, contraste y condición antes de que los estudiantes elijan.",
  ],
  outline: [
    "Model turning one key-word note into a full detail sentence on the board before students write the paragraph.",
    "Modela en la pizarra cómo convertir una nota de palabras clave en una oración de detalle completa antes de que escriban el párrafo.",
  ],
};
const MINUTES = {
  "sentence-sense": 6,
  "because-but-so": 7,
  expand: 6,
  appositives: 6,
  conjunctions: 7,
  outline: 10,
};

// ---------------------------------------------------------------------------------------------- item builders
const CONJ_SAYS = {
  because: ["Because is followed by the reason.", "Because va seguido de la razón."],
  but: ["But shows a change of direction.", "But muestra un cambio de dirección."],
  so: ["So tells the result.", "So dice el resultado."],
};
const CONJ_CHECK = {
  because: ["explains why", "explica por qué"],
  but: ["turns the idea a different way", "lleva la idea en otra dirección"],
  so: ["is what happens as a result", "es lo que pasa como resultado"],
};
const stemFor = (kernel, conj) =>
  conj === "because" ? `${bare(kernel)} because` : `${bare(kernel)}, ${conj}`;

function bbsItem(b, conj, focus, key) {
  const ends = ["because", "but", "so"].map((c) => clean(b[c]));
  const right = ["because", "but", "so"].indexOf(conj);
  const quoted = bare(ends[right]);
  return {
    kind: "choice",
    lesson: focus,
    prompt: `Which ending fits the word ${conj}?`,
    text: stemFor(b.kernel, conj),
    ...lettered(ends, right, key),
    why: `${CONJ_SAYS[conj][0]} "${quoted}" ${CONJ_CHECK[conj][0]}.`,
    whyEs: `${CONJ_SAYS[conj][1]} "${quoted}" ${CONJ_CHECK[conj][1]}.`,
  };
}

const SUBS = [
  "after",
  "although",
  "as",
  "because",
  "before",
  "even though",
  "if",
  "once",
  "since",
  "unless",
  "until",
  "when",
  "whenever",
  "where",
  "while",
];
function fragmentWhy(f) {
  if (f.is_sentence)
    return [
      "It is a complete sentence. It names who or what, and it tells what happens.",
      "Es una oración completa. Dice quién o qué, y dice lo que sucede.",
    ];
  const text = bare(f.text).toLowerCase();
  const first = SUBS.find((s) => text.startsWith(`${s} `));
  const fix = ensureEnd(f.fix);
  if (first)
    return [
      `It is a fragment: it starts with "${first}", so it is only part of an idea. A fix: "${fix}"`,
      `Es un fragmento: empieza con "${first}", así que es solo parte de una idea. Un arreglo: "${fix}"`,
    ];
  if (bare(fix).toLowerCase().endsWith(text))
    return [
      `It is a fragment: it does not say who or what. A fix: "${fix}"`,
      `Es un fragmento: no dice quién o qué. Un arreglo: "${fix}"`,
    ];
  return [
    `It is a fragment, not a whole idea. A fix: "${fix}"`,
    `Es un fragmento, no una idea completa. Un arreglo: "${fix}"`,
  ];
}

const ASKS = {
  who: ["Who?", "who did it", "quién lo hizo"],
  what: ["What?", "what happened", "qué pasó"],
  when: ["When?", "the time", "el tiempo"],
  where: ["Where?", "the place", "el lugar"],
  why: ["Why?", "the reason", "la razón"],
  how: ["How?", "the way it happens", "la manera en que pasa"],
};
function expandItem(e, k, focus, key) {
  const value = clean(e.parts[k]);
  const others = Object.keys(ASKS).filter((x) => x !== k && !(x in e.parts));
  const pool = others.length >= 2 ? others : Object.keys(ASKS).filter((x) => x !== k);
  const two = [pool[spin(`${key}1`, pool.length)]];
  two.push(pool.filter((x) => x !== two[0])[spin(`${key}2`, pool.length - 1)]);
  const asks = [k, ...two].map((x) => ASKS[x][0]);
  return {
    kind: "choice",
    lesson: focus,
    prompt: `Which question does "${value}" answer?`,
    text: `${bare(e.kernel)} … ${value}`,
    ...lettered(asks, 0, key),
    why: `"${value}" tells ${ASKS[k][1]}, so it answers ${ASKS[k][0]}`,
    whyEs: `"${value}" dice ${ASKS[k][2]}, así que responde ${ASKS[k][0]}`,
  };
}

const CATEGORY = {
  after: "time",
  as: "time",
  before: "time",
  once: "time",
  until: "time",
  when: "time",
  whenever: "time",
  while: "time",
  because: "reason",
  since: "reason",
  although: "contrast",
  "even though": "contrast",
  if: "condition",
  unless: "condition",
  where: "place",
};
const MEANS = {
  time: [
    "time: when or in what order things happen",
    "tiempo: cuándo o en qué orden pasan las cosas",
  ],
  reason: ["the reason", "la razón"],
  contrast: ["a surprise or contrast", "una sorpresa o un contraste"],
  condition: [
    "a condition: what has to be true first",
    "una condición: lo que tiene que ser cierto primero",
  ],
  place: ["the place", "el lugar"],
};
// Wrong answers must not also fit: "while" and "as" can carry contrast, so they never get "although" as a decoy.
const SOFT_TIME = new Set(["while", "as", "whenever"]);
const DISTRACT = {
  time: ["although", "unless"],
  reason: ["although", "until"],
  contrast: ["because", "until"],
  condition: ["although", "after"],
  place: ["because", "although"],
};

/** Splits a clue-word model into its starting clause and the main clause, or null when it cannot do so safely. */
export function splitSub(s) {
  const m = clean(s.model);
  const at = m.indexOf(", ");
  if (at < 0 || !m.toLowerCase().startsWith(s.conjunction.toLowerCase())) return null;
  return { lead: m.slice(0, at), rest: m.slice(at + 2) };
}
function subBlanks(s, focus) {
  const conj = s.conjunction.toLowerCase();
  const m = clean(s.model);
  const rest = m.slice(conj.length);
  const answer = cap(conj);
  const decoys = SOFT_TIME.has(conj) ? ["unless", "because"] : DISTRACT[CATEGORY[conj]];
  const options = [answer, ...decoys.map(cap)];
  const means = MEANS[CATEGORY[conj]];
  return {
    kind: "blanks",
    lesson: focus,
    prompt: "Choose the clue word that fits the meaning.",
    parts: [{ options: lettered(options, 0, m).options.map((o) => o.text), answer }, rest],
    model: m,
    why: `${answer} shows ${means[0]}. That is how these two ideas connect.`,
    whyEs: `${answer} muestra ${means[1]}. Así se conectan estas dos ideas.`,
  };
}
function subLeadItem(s, all, focus, key) {
  const own = splitSub(s);
  const leads = [
    own.lead,
    ...all
      .filter((x) => x !== s)
      .map((x) => splitSub(x)?.lead)
      .filter(Boolean),
  ];
  if (leads.length < 3 || new Set(leads).size < 3) return null;
  return {
    kind: "choice",
    lesson: focus,
    prompt: "Which beginning fits this sentence?",
    text: `____, ${own.rest}`,
    ...lettered(leads.slice(0, 3), 0, key),
    why: `"${own.lead}" connects to ${bare(own.rest).split(" ").slice(0, 6).join(" ")}… The other beginnings are about different ideas.`,
    whyEs: `"${own.lead}" se conecta con ${bare(own.rest).split(" ").slice(0, 6).join(" ")}… Los otros comienzos tratan de otras ideas.`,
  };
}

const STARTER_LABEL = {
  question: "A question",
  appositive: "A sentence with an appositive",
  subordinate: "A sentence that starts with a clue word",
  statement: "A plain statement",
  exclamation: "An exclamation",
  command: "A command",
};
const STARTER_WHY = {
  question: [
    "It asks the reader something, so it is a question.",
    "Le pregunta algo al lector, así que es una pregunta.",
  ],
  appositive: [
    "It renames someone or something between commas, so it uses an appositive.",
    "Renombra a alguien o algo entre comas, así que usa una aposición.",
  ],
  subordinate: [
    "It begins with a clue word such as when, because or before, then a comma.",
    "Empieza con una palabra clave como when, because o before, y luego una coma.",
  ],
  statement: [
    "It simply tells the big idea, so it is a statement.",
    "Solo dice la idea principal, así que es una afirmación.",
  ],
  exclamation: [
    "It shows strong feeling and ends with an exclamation point.",
    "Muestra un sentimiento fuerte y termina con un signo de exclamación.",
  ],
  command: [
    "It tells the reader to do something, so it is a command.",
    "Le dice al lector que haga algo, así que es una orden.",
  ],
};

// ---------------------------------------------------------------------------------------------- one set
function set(ctx, slug, { learn, items, write, familyTalk, uses = [] }) {
  const [t, tEs] = TITLES[slug];
  return {
    id: unitSetId(ctx.unit.id, slug),
    slug,
    unit: ctx.unit.id,
    title: `${ctx.w.title} · ${t}`,
    titleEs: `${ctx.w.title} · ${tEs}`,
    area: ctx.area,
    minutes: MINUTES[slug],
    // The lessons a set practises: its questions', its writing task's, and any notes the writing step builds on.
    lessons: ctx.w.lessons
      .map((l) => l.title)
      .filter((t) => [...items.map((i) => i.lesson), write.lesson, ...uses].includes(t)),
    learn: { ...labRule(ctx.band, slug), ...learn },
    items,
    write,
    familyTalk,
    teacherTip: { en: TIPS[slug][0], es: TIPS[slug][1] },
  };
}

const END = { label: ["I ended with a period", "Terminé con un punto"], end: true };
const CAP = { label: ["I started with a capital letter", "Empecé con mayúscula"], cap: true };
const MIN = (n) => ({
  label: [`I wrote at least ${n} words`, `Escribí al menos ${n} palabras`],
  min: n,
});

/** Every TWR set for one unit, from its authored Writing Lab. */
export function unitSets(unit, w) {
  const focus = new Map(w.lessons.map((l) => [l.id, l.title]));
  const L = (id) => focus.get(id) || "";
  const ctx = { unit, w, band: bandOfGrade(unit.grade), area: AREA[unit.subject] || unit.subject };
  const out = [];

  // Sentence or fragment?
  const frags = w.fragments.slice(0, 7);
  const firstWhole = frags.find((f) => f.is_sentence);
  const fixMe = frags.find((f) => !f.is_sentence);
  out.push(
    set(ctx, "sentence-sense", {
      learn: {
        model: ensureEnd(firstWhole.text),
        notice: "This is a whole idea: it names who or what, and it tells what happens.",
      },
      items: frags.map((f, i) => {
        const [why, whyEs] = fragmentWhy(f);
        return {
          kind: "choice",
          prompt: "Is this a complete sentence or a fragment?",
          text: clean(f.text),
          ...lettered(
            ["A complete sentence", "A fragment (only part of a sentence)"],
            f.is_sentence ? 0 : 1,
            `${unit.id}f${i}`,
          ),
          why,
          whyEs,
        };
      }),
      write: {
        prompt: `Fix this fragment so it is a complete sentence: "${clean(fixMe.text)}"`,
        promptEs: `Arregla este fragmento para que sea una oración completa: "${clean(fixMe.text)}"`,
        checks: [
          ...(/^[A-Z]/.test(clean(fixMe.fix)) ? [CAP] : []),
          END,
          MIN(Math.max(4, words(fixMe.fix) - 2)),
        ],
        model: ensureEnd(fixMe.fix),
      },
      familyTalk: {
        en: `At home, read this aloud and make it a whole sentence together: "${clean(fixMe.text)}"`,
        es: `En casa, lean esto en voz alta y conviértanlo juntos en una oración completa: "${clean(fixMe.text)}"`,
      },
    }),
  );

  // Because · But · So: two kernels practised three ways each, the third written from scratch.
  const [b0, b1, b2] = w.bbs;
  const lanesModel = (b) =>
    `${bare(b.kernel)} because ${clean(b.because)} ${stemFor(b.kernel, "but")} ${clean(b.but)} ${stemFor(b.kernel, "so")} ${clean(b.so)}`;
  out.push(
    set(ctx, "because-but-so", {
      learn: {
        model: `${bare(b0.kernel)} because ${clean(b0.because)}`,
        notice: `Look at the word because. What comes after it is the reason: ${bare(b0.because)}.`,
      },
      items: [b0, b2].flatMap((b, j) =>
        ["because", "but", "so"].map((c) => bbsItem(b, c, L(b.lesson), `${unit.id}b${j}${c}`)),
      ),
      write: {
        lesson: L(b1.lesson),
        prompt:
          "Finish this sentence three ways: once with because, once with but, and once with so.",
        promptEs:
          "Termina esta oración de tres maneras: una con because, una con but y una con so.",
        text: bare(b1.kernel),
        frame: `${bare(b1.kernel)} ___`,
        checks: [
          { label: ["I used because", "Usé because"], any: ["because"] },
          { label: ["I used but", "Usé but"], any: ["but"] },
          { label: ["I used so", "Usé so"], any: ["so"] },
          END,
        ],
        model: lanesModel(b1),
      },
      familyTalk: {
        en: `At home, finish this three ways with because, but and so: "${bare(b1.kernel)} ..."`,
        es: `En casa, terminen esto de tres maneras con because, but y so: "${bare(b1.kernel)} ..."`,
      },
    }),
  );

  // Grow the sentence (who, what, when, where, why, how).
  const [e0, e1] = w.expand;
  const exItems = [];
  for (const e of [e0, e1])
    for (const k of Object.keys(e.parts))
      if (exItems.length < 7)
        exItems.push(expandItem(e, k, L(e.lesson), `${unit.id}e${exItems.length}`));
  const e1Asks = Object.keys(e1.parts).map((k) => ASKS[k][0].replace("?", "").toLowerCase());
  out.push(
    set(ctx, "expand", {
      learn: {
        model: ensureEnd(e0.model),
        notice: `The kernel is "${bare(e0.kernel)}". Each added part answers a question: ${Object.entries(
          e0.parts,
        )
          .map(([k, v]) => `${k} (${clean(v)})`)
          .join(", ")}.`,
      },
      items: exItems,
      write: {
        lesson: L(e1.lesson),
        prompt: `Grow the kernel sentence. Add ${e1Asks.slice(0, -1).join(", ")} and ${e1Asks.at(-1)}.`,
        promptEs: "Haz crecer la oración base. Agrega los detalles que responden a las preguntas.",
        text: `Kernel sentence: ${ensureEnd(e1.kernel)}`,
        frame: `${bare(e1.kernel)} ___`,
        checks: [
          ...(/^[A-Z]/.test(clean(e1.model)) ? [CAP] : []),
          END,
          MIN(Math.min(words(e1.model) - 2, words(e1.kernel) + 5)),
        ],
        model: ensureEnd(e1.model),
      },
      familyTalk: {
        en: `At home, take turns growing this sentence with when, where, why or how: "${ensureEnd(e1.kernel)}"`,
        es: `En casa, túrnense para hacer crecer esta oración con when, where, why o how: "${ensureEnd(e1.kernel)}"`,
      },
    }),
  );

  // Appositives: choose the phrase that renames the noun, then the version with the commas in the right places.
  const apItems = [];
  for (const [i, a] of w.appositives.entries()) {
    const right = clean(a.options[a.answer]);
    apItems.push({
      kind: "choice",
      lesson: L(a.lesson),
      prompt: `Which appositive renames "${clean(a.noun)}"?`,
      text: clean(a.sentence).replace("___", "____"),
      ...lettered(a.options.map(clean), a.answer, `${unit.id}a${i}`),
      why: `"${right}" renames ${clean(a.noun)}. The other choices do not describe ${clean(a.noun)}.`,
      whyEs: `"${right}" renombra a ${clean(a.noun)}. Las otras opciones no describen a ${clean(a.noun)}.`,
    });
    if (clean(a.sentence).includes(", ___,")) {
      const fill = (pattern) => clean(a.sentence).replace(", ___,", pattern.replace("X", right));
      const variants = [fill(", X,"), fill(" X"), fill(", X")];
      if (new Set(variants).size === 3)
        apItems.push({
          kind: "choice",
          lesson: L(a.lesson),
          prompt: "Which sentence puts the commas in the right places?",
          ...lettered(variants, 0, `${unit.id}c${i}`),
          why: `An appositive needs a comma on each side: ", ${right},".`,
          whyEs: `Una aposición necesita una coma a cada lado: ", ${right},".`,
        });
    }
  }
  const aW = w.appositives.at(-1);
  const aMid = clean(aW.sentence).includes(", ___,");
  out.push(
    set(ctx, "appositives", {
      learn: {
        model: ensureEnd(w.appositives[0].model),
        notice: `"${clean(w.appositives[0].options[w.appositives[0].answer])}" renames ${clean(w.appositives[0].noun)}. It sits right after it, set off by commas.`,
      },
      items: apItems.slice(0, 7),
      write: {
        lesson: L(aW.lesson),
        prompt: `Add an appositive that tells more about ${clean(aW.noun)}. Put a comma on both sides.`,
        promptEs: `Agrega una aposición que diga más sobre ${clean(aW.noun)}. Pon una coma a cada lado.`,
        text: clean(aW.sentence).replace(aMid ? ", ___," : ", ___", ""),
        frame: clean(aW.sentence),
        checks: [
          aMid
            ? {
                label: ["I added a phrase between two commas", "Agregué una frase entre dos comas"],
                re: ",[^,]{3,},",
              }
            : {
                label: ["I added a phrase after a comma", "Agregué una frase después de una coma"],
                re: ",[^,]{3,}[.!?]$",
              },
          MIN(Math.max(6, words(aW.model) - 3)),
          END,
        ],
        model: ensureEnd(aW.model),
      },
      familyTalk: {
        en: `At home, name a person or place, then add a phrase that tells who or what it is: "${clean(aW.noun)}, ..., ..."`,
        es: `En casa, nombren a una persona o un lugar y agreguen una frase que diga quién o qué es: "${clean(aW.noun)}, ..., ..."`,
      },
    }),
  );

  // Clue-word starts (subordinating conjunctions): pick the clue word, then the beginning that fits.
  const subs = w.subordinate;
  const sItems = [];
  for (const [i, s] of subs.entries()) {
    sItems.push(subBlanks(s, L(s.lesson)));
    const lead = splitSub(s) ? subLeadItem(s, subs, L(s.lesson), `${unit.id}s${i}`) : null;
    if (lead) sItems.push(lead);
  }
  const sW = subs.at(-1);
  const sWconj = sW.conjunction.toLowerCase();
  out.push(
    set(ctx, "conjunctions", {
      learn: {
        model: ensureEnd(subs[0].model),
        notice: `${cap(subs[0].conjunction)} starts the first part, and a comma ends it. Then the main idea comes: ${bare(splitSub(subs[0])?.rest || subs[0].stem)}.`,
      },
      items: sItems.slice(0, 7),
      write: {
        lesson: L(sW.lesson),
        prompt: `Write a beginning that starts with "${sWconj}", add a comma, then finish with the main idea.`,
        promptEs: `Escribe un comienzo con "${sWconj}", pon una coma y termina con la idea principal.`,
        text: `Main idea: ${ensureEnd(sW.stem)}`,
        frame: `${cap(sWconj)} ___, ${bare(sW.stem)}.`,
        checks: [
          { label: [`I used ${sWconj}`, `Usé ${sWconj}`], any: [sWconj] },
          {
            label: [
              "I put a comma after the first part",
              "Puse una coma después de la primera parte",
            ],
            re: ",",
          },
          END,
        ],
        model: ensureEnd(sW.model),
      },
      familyTalk: {
        en: `At home, finish this together: "${cap(sWconj)} ..., ${bare(sW.stem)}."`,
        es: `En casa, terminen esto juntos: "${cap(sWconj)} ..., ${bare(sW.stem)}."`,
      },
    }),
  );

  // Outline to paragraph: keep the notes that belong, drop the ones that do not, name the topic-sentence move.
  const spo = w.spo;
  const topic = unbracket(spo.topic.l3_4);
  const det = spo.details;
  const oItems = [
    {
      kind: "pick",
      prompt: "Check every note that belongs in this paragraph.",
      text: `Topic sentence: ${ensureEnd(topic)}`,
      options: lettered(
        [...det.slice(0, 4).map((d) => clean(d.note)), ...spo.distractors.map(clean)],
        0,
        `${unit.id}o`,
      ).options.map((o) => ({
        ...o,
        right: det.slice(0, 4).some((d) => clean(d.note) === o.text),
      })),
      why: `The details support the topic sentence. "${clean(spo.distractors[0])}" and "${clean(spo.distractors[1])}" are true-sounding, but they are about something else.`,
      whyEs: `Los detalles apoyan la oración temática. "${clean(spo.distractors[0])}" y "${clean(spo.distractors[1])}" suenan bien, pero tratan de otra cosa.`,
    },
    ...spo.distractors.map((d, i) => ({
      kind: "choice",
      lesson: L(det[4 + i]?.lesson || det[i].lesson),
      prompt: "Which note does not belong in this paragraph?",
      text: `Topic sentence: ${ensureEnd(topic)}`,
      ...lettered(
        [clean(d), clean(det[4 + i]?.note || det[i].note), clean(det[(2 + i) % 4].note)],
        0,
        `${unit.id}n${i}`,
      ),
      why: `"${clean(d)}" does not help explain the topic sentence, so it stays out of the outline.`,
      whyEs: `"${clean(d)}" no ayuda a explicar la oración temática, así que no va en el esquema.`,
    })),
    ...spo.starters.map((s, i) => {
      const others = Object.keys(STARTER_LABEL).filter((t) => t !== s.type);
      const pickTwo = [others[spin(`${unit.id}t${i}`, others.length)]];
      pickTwo.push(
        others.filter((t) => t !== pickTwo[0])[spin(`${unit.id}u${i}`, others.length - 1)],
      );
      return {
        kind: "choice",
        prompt: "What kind of topic sentence is this?",
        text: clean(s.text),
        ...lettered(
          [s.type, ...pickTwo].map((t) => STARTER_LABEL[t]),
          0,
          `${unit.id}t${i}`,
        ),
        why: STARTER_WHY[s.type][0],
        whyEs: STARTER_WHY[s.type][1],
      };
    }),
  ];
  const model = clean(w.model.l3_4);
  const tw = [
    ...new Set(w.transitions.map((t) => t.replace(/[,.]/g, "").trim().toLowerCase())),
  ].filter(
    (t) =>
      t &&
      new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i").test(
        model,
      ),
  );
  const outlineText = [
    `Topic: ${ensureEnd(topic)}`,
    ...det.map((d, i) => `Detail ${i + 1}: ${clean(d.note)}`),
  ].join(" · ");
  out.push(
    set(ctx, "outline", {
      learn: {
        model: model
          .split(/(?<=[.!?])\s+/)
          .slice(0, 2)
          .join(" "),
        notice:
          "The first sentence is the big idea. The next sentence turns one key-word note into a full detail.",
      },
      items: oItems,
      write: {
        lesson: L(spo.details[0].lesson),
        prompt: clean(w.prompt.l3_4),
        promptEs:
          "Usa el esquema para escribir un párrafo: empieza con la oración temática, usa los detalles y termina con una conclusión.",
        text: outlineText,
        frame: `${ensureEnd(topic)} ___`,
        checks: [
          MIN(Math.min(30, words(model) - 5)),
          ...(tw.length
            ? [
                {
                  label: ["I used a signal word from the outline", "Usé una palabra de señal"],
                  any: tw,
                },
              ]
            : []),
          END,
        ],
        model,
      },
      uses: det.map((d) => L(d.lesson)),
      familyTalk: {
        en: `At home, tell someone the big idea of this paragraph in one sentence, then two details: ${ensureEnd(topic)}`,
        es: `En casa, díganle a alguien la idea principal de este párrafo en una oración y luego dos detalles: ${ensureEnd(topic)}`,
      },
    }),
  );
  return out;
}

/** The full pack for one unit: the unit facts the pages show, its lesson focuses, and its sets. */
export function unitPack(unit, w) {
  const sets = unitSets(unit, w);
  return {
    note: "Generated by tools/build-twr-unit-sets.mjs from db/seeds/bcpss/v2/writing/<unitId>.mjs. Do not edit by hand.",
    unit: {
      id: unit.id,
      grade: String(unit.grade),
      subject: unit.subject,
      number: unit.unit_number,
      title: unit.unit_title,
      curriculum: unit.curriculum_name || "",
      band: bandOfGrade(unit.grade),
      writing: w.title,
    },
    lessons: w.lessons.map((l) => ({
      title: l.title,
      sets: sets.filter((s) => s.lessons.includes(l.title)).map((s) => s.slug),
    })),
    sets,
  };
}

export async function buildAll() {
  const seed = await import(pathToFileURL(join(ROOT, "data/bcpss-curriculum-seed.mjs")).href);
  const { WRITING_LOADERS } = await import(
    pathToFileURL(join(ROOT, "db/seeds/bcpss/v2/index.mjs")).href
  );
  const packs = {};
  for (const unit of seed.BCPSS_UNITS) {
    const load = WRITING_LOADERS[unit.id];
    if (!load) continue;
    packs[unit.id] = unitPack(unit, (await load()).default);
  }
  return packs;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const packs = await buildAll();
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });
  for (const [id, pack] of Object.entries(packs))
    writeFileSync(join(OUT_DIR, `${id}.json`), `${JSON.stringify(pack)}\n`);
  const n = Object.values(packs).reduce((a, p) => a + p.sets.length, 0);
  console.log(
    `build-twr-unit-sets: ${Object.keys(packs).length} units, ${n} sets -> ${OUT_DIR.replace(`${ROOT}/`, "")} (${readdirSync(OUT_DIR).length} files)`,
  );
}
