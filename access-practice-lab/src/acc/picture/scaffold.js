// Scaffold model: one pure function decides which supports an item shows, from the item's practice band and the mode.
// Every renderer asks this module instead of deciding on its own, so support fades the same way in every domain.
//
//   band   the item's meta.band: "early" | "building" | "strong" (practice bands, never WIDA levels; see
//          content/item-meta.js). early carries the support the brief gives WIDA levels 1-2, building 3-4, strong 5-6.
//   mode   "formative" (learning mode) | "summative" (test simulation).
//   fade   0 (default) or 1: an adaptive offer the learner accepted ("try with fewer supports"). It moves the item
//          one band toward strong for display only. The item's band tag never changes.
//
// What the model never does: change what is scored, reveal an answer, or add support to a test simulation.
// Pictures that are part of the item (a stimulus scene, picture answer cards) stay in a test simulation, because real
// test items carry pictures too; supports (frames, word chips, glosses, read-aloud options, captions, evidence lens,
// planning strip) are learning-mode only.

export const BANDS = Object.freeze(["early", "building", "strong"]);

const BASE = Object.freeze({
  early: {
    optionPictures: "large",
    optionAudio: true,
    frame: "open",
    wordChips: "open",
    sentenceBuilder: true,
    planStrip: false,
    glosses: true,
  },
  building: {
    optionPictures: "small",
    optionAudio: true,
    frame: "closed",
    wordChips: "closed",
    sentenceBuilder: false,
    planStrip: true,
    glosses: true,
  },
  strong: {
    optionPictures: "none",
    optionAudio: false,
    frame: "none",
    wordChips: "none",
    sentenceBuilder: false,
    planStrip: true,
    glosses: false,
  },
});

/** Normalizes anything to a known band; unknown bands get the middle band, never the heaviest support. */
export const bandOf = (item) => (BANDS.includes(item?.meta?.band) ? item.meta.band : "building");

/**
 * @param {{ band?: string, mode?: string, fade?: number }} input
 * @returns {{ band: string, shownBand: string, learn: boolean, optionPictures: "large"|"small"|"none",
 *   optionAudio: boolean, frame: "open"|"closed"|"none", wordChips: "open"|"closed"|"none", sentenceBuilder: boolean,
 *   planStrip: boolean, glosses: boolean, evidenceLens: boolean, captions: boolean, modelCompare: boolean,
 *   checklistUpfront: boolean, sceneHotspots: boolean }}
 */
export function scaffoldFor({ band = "building", mode = "summative", fade = 0 } = {}) {
  const b = BANDS.includes(band) ? band : "building";
  const shown = BANDS[Math.min(BANDS.length - 1, BANDS.indexOf(b) + (fade > 0 ? 1 : 0))];
  const learn = mode === "formative";
  const base = BASE[shown];
  // Picture answer cards belong to the item, so they keep the item's OWN band in both modes (a fade never hides a
  // picture the item was written with: that would change the item, not the support).
  const optionPictures = BASE[b].optionPictures;
  if (!learn) {
    return {
      band: b,
      shownBand: shown,
      learn,
      optionPictures,
      optionAudio: false,
      frame: "none",
      wordChips: "none",
      sentenceBuilder: false,
      planStrip: false,
      glosses: false,
      evidenceLens: false,
      captions: false,
      modelCompare: false,
      checklistUpfront: false,
      sceneHotspots: false,
    };
  }
  return {
    band: b,
    shownBand: shown,
    learn,
    optionPictures,
    optionAudio: base.optionAudio,
    frame: base.frame,
    wordChips: base.wordChips,
    sentenceBuilder: base.sentenceBuilder,
    planStrip: base.planStrip,
    glosses: base.glosses,
    evidenceLens: true,
    captions: true,
    modelCompare: true,
    checklistUpfront: true,
    sceneHotspots: true,
  };
}

/**
 * Adaptive offer from recent evidence on the same skill (adapt/mastery.js fadeAdvice). Returns what to OFFER, never
 * what to force: the learner chooses. "fade" offers fewer supports; "return-supports" offers the full set back.
 */
export function adaptiveOffer(advice, { band, fade = 0 } = {}) {
  if (advice === "fade" && fade === 0 && band !== "strong")
    return {
      kind: "fewer",
      text: "You have been getting these right on your own. Want to try this one with fewer supports?",
      action: "Try with fewer supports",
    };
  if (advice === "return-supports" && fade > 0)
    return {
      kind: "more",
      text: "These have been tricky lately. Your supports are back on.",
      action: null,
    };
  return null;
}
