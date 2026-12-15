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
