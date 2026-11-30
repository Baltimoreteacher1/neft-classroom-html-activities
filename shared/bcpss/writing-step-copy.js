// Writing Lab step copy — ONE source for the on-screen steps (bcpss-teachers/writing-lab/wl-steps-*.js) and the printed /
// Word files (functions/_lib/bcpss/studio-doc-writing*.js). Anything a student reads or fills in on screen is defined here,
// so a printed step cannot drift from the step on the page. Pure data and string helpers: no DOM, no Worker APIs.
// Level keys follow the Lab: l1_2 = Starter, l3_4 = Core, l5_6 = Stretch.

export const CONJ = [
  { c: "because", meaning: "gives a reason" },
  { c: "but", meaning: "shows a change or a problem" },
  { c: "so", meaning: "tells what happens as a result" },
];

export const ASK = {
  who: "Who?",
  what: "What?",
  when: "When?",
  where: "Where?",
  why: "Why?",
  how: "How?",
};

export const SYMBOLS = [
  ["→", "leads to / causes"],
  ["=", "means / is"],
  ["+", "more / and"],
  ["−", "less"],
  ["b/c", "because"],
  ["w/", "with"],
  ["ex.", "example"],
  ["@", "at"],
];

export const RATING = ["Starting", "Getting there", "Got it"];

export const RUBRIC = [
  {
    k: "ideas",
    label: "Ideas",
    rows: [
      "I wrote my main idea.",
      "I explained my idea with details from the unit.",
      "I explained my idea with strong, exact details and unit words.",
    ],
  },
  {
    k: "sentences",
    label: "Sentences",
    rows: [
      "I wrote complete sentences.",
      "I used because, but, or so and transitions.",
      "I used an appositive or a clue-word start, and my sentences flow.",
    ],
  },
  {
    k: "words",
    label: "Words",
    rows: [
      "I used some unit words.",
      "I used unit words correctly.",
      "I used precise unit words to make my meaning clear.",
    ],
  },
];

const TWR_CHECKS = [
  "My topic sentence tells what the paragraph is about.",
  "Each detail supports the topic sentence.",
  "I used transition words to connect ideas.",
  "I used at least one because, but, or so sentence.",
  "My concluding sentence sums up my idea in new words.",
  "Every sentence starts with a capital letter and ends with an end mark.",
];

/** The revise checklist for a level: the unit's own checks, then the shared Writing Revolution checks. */
export const reviseChecks = (unitChecks, level) => [
  ...unitChecks,
  ...TWR_CHECKS.slice(0, level === "l1_2" ? 3 : 6),
];

/** Rule text for steps 4-6 as [text, style] parts; style is "b", "i" or "" (plain). */
export const RULES = {
  frag: [
    ["A sentence ", "b"],
    ["has a who or what (subject) and an action (verb), and it makes sense alone. ", ""],
    ["A fragment ", "b"],
    ["is missing a part.", ""],
  ],
  appos: [
    ["An appositive ", "b"],
    ["is a phrase that renames a noun. It sits right after the noun, between commas: ", ""],
    ["Max, my little brother, loves crabs.", "i"],
  ],
  sub: [
    ["Start with a clue word like ", ""],
    ["when, although, before, since, if", "b"],
    [". The clue part cannot stand alone, so add a comma and finish with the main idea.", ""],
  ],
};

const cap = (s) => (s ? `${s[0].toUpperCase()}${s.slice(1)}` : s);

// ---- Step 1: notes -------------------------------------------------------------------------------------------
export const notesTitle = (level) =>
  level === "l1_2" ? "Pick the best note" : "Turn each sentence into a note";
export const NOTES_HINT = "Key words, symbols and abbreviations. No full sentence.";

/** Starter choices for sentence `i`: the real note, the whole sentence copied, and another sentence's note. */
export function noteChoices(notes, i) {
  const n = notes[i];
  return [
    { t: n.note, ok: true },
    { t: n.sentence.replace(/[.!?]$/, ""), ok: false },
    { t: notes[(i + 1) % notes.length].note, ok: false },
  ];
}

// ---- Step 2: because · but · so ------------------------------------------------------------------------------
export const bbsLabel = ({ c, meaning }) => `${cap(c)}: ${meaning}`;
/** Text already in the box before the student types (Core). Stretch writes the whole sentence. */
export const bbsLead = (level, kernel, c) => (level === "l5_6" ? "" : `${kernel} ${c}`);
export const bbsFull = (level, kernel, c, typed) =>
  level === "l5_6" ? typed : `${bbsLead(level, kernel, c)} ${typed}`;

// ---- Step 3: stretch a sentence -------------------------------------------------------------------------------
export const expandJoin = (level) => ({
  label:
    level === "l1_2" ? "Now write your longer sentence" : "Put it together: your expanded sentence",
  hint:
    level === "l5_6"
      ? "Move the parts around. Try starting with when or where."
      : level === "l3_4"
        ? "Start with the kernel, then add your answers."
        : "",
});

// ---- Step 4-6 labels -------------------------------------------------------------------------------------------
export const FRAG_FIX_LABEL = "Fix it: write a complete sentence";
export const appositiveOwn = (level, noun) => ({
  label:
    level === "l5_6"
      ? "Write your own sentence with an appositive for a different noun from the unit"
      : `Write your own appositive for ${noun}`,
  lead: level === "l5_6" ? "" : `${noun},`,
});
export const appositiveFull = (level, noun, typed) =>
  level === "l5_6" ? typed : `${noun}, ${typed}`;

export const subOwn = (level, conjunction, stem) => {
  const c = cap(conjunction);
  return level === "l5_6"
    ? {
        label: `Write the whole sentence. Start with "${c}" and end with: ${stem}.`,
        lead: "",
        tail: "",
      }
    : { label: `Finish the clue part after "${c}"`, lead: c, tail: `…, ${stem}.` };
};
export const subFull = (level, conjunction, stem, typed) =>
  level === "l5_6" ? typed : `${cap(conjunction)} ${typed}, ${stem}.`;

// ---- Step 10: essay plan ---------------------------------------------------------------------------------------
export const MPO_THESIS_LABEL = "My thesis statement";
export const mpoBodyLabel = (n) => `Body paragraph ${n}: topic + key-word notes`;
export const MPO_CONCLUSION_LABEL = "My conclusion idea";
