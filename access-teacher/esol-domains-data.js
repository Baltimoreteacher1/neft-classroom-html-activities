// Data for the ESOL Teacher Hub's Four Studios panel (access-teacher/esol-hub.js): the "Teach it" layer per domain,
// the decorative 3D studio motifs and the Four-Domain Quest steps. Kept apart so esol-hub.js stays readable.
import { CONTENT_BANDS, isEarlyBand } from "/access-practice-lab/src/bands.js";
import { raw } from "/access-practice-lab/src/util.js";

// ESOL integration layer for each domain card ("Teach it"). WIDA ELD Standards Framework (2020) terms:
// Key Language Uses (Narrate, Inform, Explain, Argue) and proficiency levels Entering → Bridging. Frames name the
// support a student needs today; they never claim a score or level. Teacher-facing, so English only.
export const KEY_LANGUAGE_USES = Object.freeze({
  Narrate: "tell events in order",
  Inform: "give facts and definitions",
  Explain: "show how or why",
  Argue: "back a claim with evidence",
});
export const SUPPORT_LEVELS = Object.freeze(["Entering · Emerging", "Developing · Expanding", "Bridging"]);

export const DOMAIN_TEACHING = Object.freeze({
  Listening: {
    uses: ["Narrate", "Inform", "Explain"],
    move: "Listen twice: first for the gist, then for one detail.",
    pair: "Speaking",
    pairNote: "Retell what you heard, using the frames.",
    frames: {
      early: ["I hear ___.", "The teacher said to ___.", "First ___, then ___."],
      "3-5": ["I heard ___.", "The speaker said ___ because ___.", "The big idea was ___. One detail was ___."],
      "6-8": [
        "The speaker talked about ___.",
        "The speaker explained that ___ because ___.",
        "The speaker's main point was ___, and one detail that supports it is ___.",
      ],
    },
  },
  Reading: {
    uses: ["Inform", "Explain", "Argue"],
    move: "Read the question first, then point to the line in the text that proves the answer.",
    pair: "Writing",
    pairNote: "Turn the evidence you found into one sentence of your answer.",
    frames: {
      early: ["This is a ___.", "The story is about ___.", "I know ___ because the text says ___."],
      "3-5": [
        "The text is about ___.",
        "The main idea is ___. One detail is ___.",
        "The author says ___, which shows ___.",
      ],
      "6-8": [
        "The text is mostly about ___.",
        "According to the text, ___ because ___.",
        "The author claims ___, and the evidence in paragraph ___ shows ___.",
      ],
    },
  },
  Speaking: {
    uses: ["Narrate", "Explain", "Argue"],
    move: "Give quiet think time, then a partner rehearsal before anyone shares aloud.",
    pair: "Writing",
    pairNote: "Write down the answer you just said, then add one detail.",
    frames: {
      early: ["I see ___.", "I like ___ because ___.", "First ___, next ___, last ___."],
      "3-5": ["I think ___.", "I think ___ because ___.", "I agree with ___ because ___, and I would add ___."],
      "6-8": [
        "My answer is ___.",
        "In my opinion, ___ because ___.",
        "I see your point about ___, but I think ___ because ___.",
      ],
    },
  },
  Writing: {
    uses: ["Inform", "Explain", "Argue"],
    move: "Say it, then write it: students rehearse the sentence aloud before writing it with the frame.",
    pair: "Reading",
    pairNote: "Read a mentor sentence first, then write your own the same way.",
    frames: {
      early: ["I can ___.", "I see a ___. It is ___.", "First, ___. Then, ___. At the end, ___."],
      "3-5": ["___ is ___.", "First, ___. Next, ___. Finally, ___.", "I think ___ because ___. For example, ___."],
      "6-8": [
        "___ is important because ___.",
        "One reason is ___. Another reason is ___.",
        "Although some people think ___, I believe ___ because ___.",
      ],
    },
  },
});

/** Teach-it content for one domain in one band: Key Language Uses, a frame per support level, move and pairing. */
export function domainTeaching(domainId, band = "6-8") {
  const t = DOMAIN_TEACHING[domainId];
  if (!t) return null;
  const b = CONTENT_BANDS.includes(band) ? band : "6-8";
  const set = t.frames[isEarlyBand(b) ? "early" : b];
  return {
    uses: t.uses.map((name) => ({ name, gloss: KEY_LANGUAGE_USES[name] })),
    frames: SUPPORT_LEVELS.map((level, i) => ({ level, frame: set[i] })),
    move: t.move,
    pair: t.pair,
    pairNote: t.pairNote,
  };
}

// Studio motifs: three SVG planes per domain (back, middle, front) stacked in CSS 3D (esol-domains.css). Decorative.
export const MOTIFS = {
  listening: [
    '<circle cx="70" cy="62" r="34" class="ms"/><circle cx="70" cy="62" r="52" class="ms"/><circle cx="70" cy="62" r="72" class="ms is-faint"/>',
    '<path d="M122 38q14 24 0 48M142 28q22 34 0 68M162 18q30 44 0 88" class="mw"/>',
    '<circle cx="70" cy="62" r="21" class="fm"/><circle cx="70" cy="62" r="8" class="fw"/>',
  ],
  reading: [
    '<path d="M150 50h56l26 64H112z" class="fl is-faint"/><rect x="150" y="6" width="56" height="44" rx="4" class="fl"/><path d="M178 6v44M150 28h56" class="mwh"/>',
    '<g transform="rotate(-8 78 66)"><rect x="40" y="20" width="76" height="92" rx="6" class="fw sm"/><path d="M52 40h50M52 54h50M52 68h36M52 82h46" class="ml"/></g>',
    '<g transform="rotate(6 140 70)"><rect x="104" y="28" width="76" height="88" rx="6" class="fw sm"/><path d="M116 48h52M116 62h52M116 76h38M116 90h46" class="ml"/><path d="M162 28v24l-7-6-7 6V28z" class="fa"/></g>',
  ],
  speaking: [
    '<path d="M46 100C70 16 170 16 194 100" class="md"/><circle cx="46" cy="104" r="10" class="fd"/><circle cx="194" cy="104" r="10" class="fd"/>',
    '<path d="M24 14h92a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H62L46 74V60H24a12 12 0 0 1-12-12V26a12 12 0 0 1 12-12z" class="fl sm"/><path d="M30 30h70M30 44h46" class="ml"/>',
    '<path d="M124 46h92a12 12 0 0 1 12 12v20a12 12 0 0 1-12 12h-20v14l-16-14h-56a12 12 0 0 1-12-12V58a12 12 0 0 1 12-12z" class="fm"/><path d="M134 62h70M134 76h44" class="mwh"/>',
  ],
  writing: [
    '<rect x="28" y="8" width="184" height="104" rx="8" class="fw sm"/><path d="M44 32h152M44 52h152M44 72h152M44 92h152" class="ms"/>',
    '<path d="M44 98c20-30 40 10 60-14s30-40 52-20 26 10 40-6" class="mi"/>',
    '<rect x="56" y="22" width="108" height="11" rx="5.5" class="fd"/><rect x="56" y="41" width="86" height="11" rx="5.5" class="fm"/><rect x="56" y="60" width="60" height="11" rx="5.5" class="fl sm"/><path d="M184 76l22-38 9 5-22 38-11 6z" class="fd"/>',
  ],
};
export const motifPlane = (svg, depth) =>
  `<span class="eh-plane is-${depth}"><svg viewBox="0 0 240 120" focusable="false">${svg}</svg></span>`;
export const motifScene = (slug) =>
  raw(
    `<span class="eh-scene"><span class="eh-plane is-wall"></span>${(MOTIFS[slug] || [])
      .map((svg, i) => motifPlane(svg, ["back", "mid", "front"][i]))
      .join("")}</span>`,
  );

export const QUEST_STEPS = [
  { slug: "listening", icon: "listening", verb: "Listen", note: "catch key words" },
  { slug: "speaking", icon: "speaking", verb: "Speak", note: "use those words" },
  { slug: "reading", icon: "reading", verb: "Read", note: "pin evidence" },
  { slug: "writing", icon: "writing", verb: "Write", note: "build from both" },
];
