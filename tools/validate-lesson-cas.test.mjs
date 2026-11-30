import assert from "node:assert/strict";
import { registerFindings } from "./lib/family-spanish.mjs";
import { checkLessonGates, verifyCheckBlock } from "./lib/lesson-cas.mjs";

const item = (stem, stemEs, check) => ({
  storyWorld: "family-party",
  stem,
  stemEs,
  explanation: "They match.",
  explanationEs: "Coinciden.",
  choices: ["a", "b"],
  choicesEs: ["a", "b"],
  correctIndex: 1,
  check,
});
const good = () => ({
  spanishReviewStatus: "needs_review",
  storyWorld: "family-party",
  basicPractice: [
    item("Simplify 2x + 3x.", "Simplifica 2x + 3x.", [
      { choiceIndex: 1, role: "answer", kind: "equivalent", left: "2x + 3x", right: "5x" },
      {
        choiceIndex: 0,
        role: "distractor",
        kind: "different",
        left: "2x + 3x",
        right: "6x",
        variable: "x",
        at: 1,
      },
    ]),
  ],
  corner: {
    powerUp: {
      storyWorld: "family-party",
      qEn: "Which expression matches 5x + 2x?",
      qEs: "¿Qué expresión coincide con 5x + 2x?",
      check: [
        { choiceIndex: 0, role: "answer", kind: "equivalent", left: "5x + 2x", right: "7x" },
        { choiceIndex: 1, role: "distractor", kind: "different", left: "5x + 2x", right: "10x" },
        { choiceIndex: 2, role: "distractor", kind: "different", left: "5x + 2x", right: "7" },
      ],
    },
  },
  conceptSteps: [
    {
      storyWorld: "family-party",
      en: "At x = 2, 2x + 3x is 10.",
      es: "Con x = 2, 2x + 3x es 10.",
      check: [
        {
          role: "worked-step",
          kind: "value-at",
          expression: "2x + 3x",
          values: { x: 2 },
          expected: 10,
        },
      ],
    },
  ],
  v3: {
    storyWorld: "family-party",
    transfer: {
      storyWorld: "family-party",
      stem: { en: "Simplify 2y + 5y.", es: "Simplifica 2y + 5y." },
      choices: [{}, {}],
      check: [
        { choiceIndex: 0, role: "answer", kind: "equivalent", left: "2y + 5y", right: "7y" },
        {
          choiceIndex: 1,
          role: "distractor",
          kind: "different",
          left: "2y + 5y",
          right: "10y",
          variable: "y",
          at: 1,
        },
      ],
    },
    spiral: [
      {
        storyWorld: "family-party",
        q: { en: "What is 3n + 4 at n = 5?", es: "¿Cuánto es 3n + 4 con n = 5?" },
        options: ["12", "19"],
        check: [
          {
            choiceIndex: 0,
            role: "distractor",
            kind: "different",
            left: "3n + 4",
            right: "12",
            variable: "n",
            at: 5,
          },
          {
            choiceIndex: 1,
            role: "answer",
            kind: "value-at",
            expression: "3n + 4",
            values: { n: 5 },
            expected: 19,
          },
        ],
      },
    ],
  },
});
const quietFindings = () => [];
const clean = () =>
  checkLessonGates({
    notes: good(),
    html: '<main><a href="#top">Back</a><img src="/a.svg" alt="Two equal bars"></main>',
    registerFindings: quietFindings,
  });

assert.deepEqual(clean(), [], "valid lesson passes all gates");
assert(
  verifyCheckBlock({ kind: "equivalent", left: "x + x", right: "3x" }).length,
  "CAS gate catches an incorrect answer",
);
const badMath = good();
badMath.basicPractice[0].check[0].right = "6x";
assert(
  checkLessonGates({ notes: badMath, html: "<main></main>", registerFindings: quietFindings }).some(
    (x) => x.includes("expected equivalent"),
  ),
  "broken CAS fixture fails",
);
const badWorld = good();
badWorld.basicPractice[0].storyWorld = "music-studio";
assert(
  checkLessonGates({
    notes: badWorld,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("mixed story worlds")),
  "mixed-world fixture fails",
);
const badWorldText = good();
badWorldText.bigIdea = {
  en: "A party costs $3 per guest.",
  es: "Una fiesta cuesta $3 por invitado.",
};
assert(
  checkLessonGates({
    notes: badWorldText,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("mixed story text")),
  "unlabeled mixed-world text fixture fails",
);
const badDuplicate = good();
badDuplicate.v3.spiral[0].q.en = badDuplicate.basicPractice[0].stem;
assert(
  checkLessonGates({
    notes: badDuplicate,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("duplicate prompt")),
  "duplicate prompt fixture fails",
);
const badParity = good();
badParity.basicPractice[0].stemEs = "";
assert(
  checkLessonGates({
    notes: badParity,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("missing EN/ES parity")),
  "language parity fixture fails",
);
const missingReviewStatus = good();
delete missingReviewStatus.spanishReviewStatus;
assert(
  checkLessonGates({
    notes: missingReviewStatus,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("spanishReviewStatus")),
  "missing Spanish review status fails",
);
const missingTonightTranslation = good();
missingTonightTranslation.learningTonight = { en: "We learn together." };
assert(
  checkLessonGates({
    notes: missingTonightTranslation,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("learningTonight: missing EN/ES parity")),
  "missing family-note translation fails",
);
const badRegister = good();
badRegister.basicPractice[0].stemEs = "Escriban la expresión equivalente.";
assert(
  checkLessonGates({ notes: badRegister, html: "<main></main>", registerFindings }).some((x) =>
    x.includes("Spanish register"),
  ),
  "register fixture fails",
);
const complexEnglish = good();
complexEnglish.conceptSteps[0].en =
  "The aforementioned representation necessitates the consolidation of algebraically homologous quantities through coefficient aggregation while maintaining the indeterminate's multiplicative dimensionality.";
assert(
  checkLessonGates({
    notes: complexEnglish,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("English Flesch–Kincaid")),
  "over-complex English student copy fails the reading-level screen",
);
const complexSpanish = good();
complexSpanish.conceptSteps[0].es =
  "La conceptualización algebraica requiere necesariamente la reorganización sistemática de coeficientes correspondientes mientras se conserva la dimensionalidad multiplicativa de la variable indeterminada.";
assert(
  checkLessonGates({
    notes: complexSpanish,
    html: "<main></main>",
    registerFindings: quietFindings,
  }).some((x) => x.includes("Spanish Fernández–Huerta")),
  "over-complex Spanish student copy fails the reading-level screen",
);
assert(
  checkLessonGates({
    notes: good(),
    html: '<a href="javascript:alert(1)"><img src="a.svg"></a>',
    registerFindings: quietFindings,
  }).some((x) => x.includes("link check")),
  "unsafe link fixture fails",
);
assert(
  checkLessonGates({
    notes: good(),
    html: '<a href="/missing-target.html">Broken</a>',
    repoRoot: "/tmp",
    registerFindings: quietFindings,
  }).some((x) => x.includes("link check: missing local target")),
  "missing-link fixture fails",
);
assert(
  checkLessonGates({
    notes: good(),
    html: '<img src="a.svg" alt="">',
    registerFindings: quietFindings,
  }).some((x) => x.includes("alt-text check")),
  "alt-text fixture fails",
);

console.log("lesson CAS gates: 11 deliberate broken fixtures rejected");
