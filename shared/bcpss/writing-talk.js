// BCPSS Writing Lab — the three talk-and-plan steps added to the TWR path, as one source of copy for the screen
// (bcpss-teachers/writing-lab/wl-steps-d.js, wl-steps-pic.js) and print/Word/PDF (functions/_lib/bcpss/studio-doc-writing-talk.js):
//   counter  "Answer the Other Side"   argue units with authored `counter` content (db/seeds/bcpss/v2/writing-schema.mjs)
//   oral     "Say It, Then Write It"   every unit: say a sentence aloud (or to a partner), then write it and revise it
//   pic      "Draw and Tell"           K-2 units: picture plan + labels + 1-3 sentences
// Spanish is drafted to the repo style (tú with students) and is not yet reviewed by a native speaker.
// Pure data and helpers: no DOM, no network.

export const TALK_KEYS = ["counter", "pic", "oral"];

export const TALK_STEPS = {
  counter: {
    title: "Answer the Other Side",
    strategy: "Counterargument",
    why: "Strong arguments name what other people think, then show why the claim still holds.",
    es: [
      "Responde al otro lado",
      "Contraargumento",
      "Los argumentos fuertes dicen lo que piensan otras personas y luego muestran por qué la afirmación sigue siendo verdad.",
    ],
  },
  pic: {
    title: "Draw and Tell",
    strategy: "Picture plan",
    why: "A picture with labels helps you plan what you will say and write.",
    es: [
      "Dibuja y cuenta",
      "Plan con dibujo",
      "Un dibujo con rótulos te ayuda a planear lo que vas a decir y escribir.",
    ],
  },
  oral: {
    title: "Say It, Then Write It",
    strategy: "Oral rehearsal",
    why: "Saying a sentence out loud first makes it easier to write it well.",
    es: [
      "Dilo y luego escríbelo",
      "Ensayo oral",
      "Decir una oración en voz alta primero hace más fácil escribirla bien.",
    ],
  },
};

/** The step applies to this unit. grade: "K".."8". */
export function talkApplies(key, w, grade) {
  if (key === "counter") return w?.genre === "argue" && Boolean(w?.counter);
  if (key === "pic") return ["K", "1", "2"].includes(String(grade).toUpperCase());
  return key === "oral";
}

// ---------- Counterargument ----------
export const COUNTER_PARTS = [
  { k: "claim", label: "My claim", hint: "What do you think? Say it in one sentence." },
  {
    k: "opp",
    label: "The other side",
    hint: "What is the strongest reason someone could disagree?",
  },
  {
    k: "reb",
    label: "My answer back",
    hint: "Why does your claim still hold? Use a fact from the unit.",
  },
];
/** Concession + rebuttal frames by level ([blanks] are for the student to fill). */
export const COUNTER_FRAMES = {
  l1_2: ["Some people say [their idea].", "But [my reason]."],
  l3_4: [
    "Some people say [their idea].",
    "It is true that [what makes sense about it].",
    "However, [my reason with a fact].",
  ],
  l5_6: [
    "Although some people argue that [their idea], [my claim] because [evidence].",
    "Even though [their point], the evidence shows [fact].",
    "Others may say [their idea]; however, [my reason with a fact].",
  ],
};
export const COUNTER_DIRECTIONS =
  "Plan in three parts: your claim, the strongest view on the other side, and your answer back with evidence. Then join them with a frame.";
export const COUNTER_JOIN_LABEL = "Put it together: name the other side, then answer it";

// ---------- Oral rehearsal ----------
export const ORAL_FRAMES = {
  l1_2: ["I think [idea] because [reason].", "First, [idea]. Then, [idea]."],
  l3_4: [
    "My main idea is [idea].",
    "One reason is [reason].",
    "For example, [fact from the unit].",
  ],
  l5_6: [
    "I will show that [idea].",
    "The strongest evidence is [fact], which means [why it matters].",
    "When [condition], [result].",
  ],
};
export const ORAL_DIRECTIONS =
  "Say your first sentence out loud to a partner or into the microphone. Then write what you said and make it better.";
export const ORAL_NO_MIC = "Tell your partner, then type 1-2 sentences.";
export const ORAL_SAID_LABEL = "What I said (1-2 sentences)";
export const ORAL_WRITE_LABEL = "Now write it: fix and improve what you said";
export const ORAL_PRIVACY =
  "Recordings stay on this device and are gone when you leave the page. They are never uploaded.";

// ---------- Draw and tell (K-2) ----------
export const PIC_SCENES = [
  {
    id: "park",
    src: "/access-practice-lab/pictures/35-reading-park.svg",
    label: "Park",
    alt: "A city park with trees, a path and a bench.",
  },
  {
    id: "classroom",
    src: "/access-practice-lab/pictures/35-listening-classroom.svg",
    label: "Classroom",
    alt: "A classroom with desks, a board and windows.",
  },
  {
    id: "street",
    src: "/access-practice-lab/pictures/35t-community-street.svg",
    label: "Street",
    alt: "A neighborhood street with houses and shops.",
  },
  {
    id: "garden",
    src: "/access-practice-lab/pictures/35-reading-garden.svg",
    label: "Garden",
    alt: "A garden with plants and flowers.",
  },
  {
    id: "market",
    src: "/access-practice-lab/pictures/35-reading-market.svg",
    label: "Market",
    alt: "A market with stands of food.",
  },
  { id: "blank", src: "", label: "Plain paper", alt: "A plain white page." },
];
/** 3 x 3 spots on the picture, named so a screen reader and the print both say where a sticker is. */
export const PIC_SPOTS = [
  "top left",
  "top middle",
  "top right",
  "middle left",
  "center",
  "middle right",
  "bottom left",
  "bottom middle",
  "bottom right",
];
export const PIC_MAX_STICKERS = 6;
export const PIC_DIRECTIONS =
  "Choose a picture. Put word stickers on it to show your idea. Then tell about your picture in 1-3 sentences.";
export const PIC_PAPER_NOTE = "You can also draw your picture on paper.";
export const PIC_TELL_LABEL = "Tell about my picture (1-3 sentences)";
export const PIC_FRAMES = [
  "I see [a thing].",
  "The [thing] is [where].",
  "I think [idea] because [reason].",
];

/** Saved stickers ([{ w, s }] word + spot index) as print/read-aloud lines: "frog — center". */
export function stickerLines(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((x) => x && typeof x.w === "string" && Number.isInteger(x.s) && PIC_SPOTS[x.s])
    .slice(0, PIC_MAX_STICKERS)
    .map((x) => `${x.w} — ${PIC_SPOTS[x.s]}`);
}

/** Sticker list ⇄ the flat string the Lab saves (keeps the work object to strings for the export validator). */
export const encodeStickers = (list) => list.map((x) => `${x.s}:${x.w}`);
export function decodeStickers(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((v) => /^(\d):(.{1,40})$/.exec(String(v)))
    .filter(Boolean)
    .map((m) => ({ s: Number(m[1]), w: m[2] }))
    .filter((x) => PIC_SPOTS[x.s])
    .slice(0, PIC_MAX_STICKERS);
}
