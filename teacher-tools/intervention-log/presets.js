// Intervention Log: supports and progress-monitoring presets for language learners.
// A preset sets the area, the measure and unit, a monitoring schedule, and a starting support plan that
// changes with the student's WIDA level and the tier. Everything it fills in is editable text, not a rule.
export const WIDA_BANDS = [
  { id: "1-2", label: "WIDA 1-2 (entering, emerging)" },
  { id: "3-4", label: "WIDA 3-4 (developing, expanding)" },
  { id: "5-6", label: "WIDA 5-6 (bridging, reaching)" },
];

export const bandFor = (wida) =>
  wida >= 1 && wida <= 2
    ? "1-2"
    : wida <= 4 && wida >= 3
      ? "3-4"
      : wida >= 5 && wida <= 6
        ? "5-6"
        : "";

export const TIER_PLAN = {
  "Tier 2": "3x/week, 20-30 min, small group of 3-6",
  "Tier 3": "5x/week, 30 min, 1:1 or pair",
};

export const PRESETS = [
  {
    id: "vocabulary",
    label: "Vocabulary: taught words",
    area: "Vocabulary",
    unit: "words of 10",
    measure:
      "Of 10 taught words, how many the student says and uses in a sentence. Check once a week.",
    concern: "Academic words from the current unit",
    bands: {
      "1-2":
        'Pre-teach 5-6 high-use words with a picture, a gesture and the home-language word when you can. The student says the word, matches it to a picture and uses a frame ("I see a ___."). Open every session with a quick picture check of earlier words.',
      "3-4":
        "Teach 6-8 academic words with a student-friendly definition, an example and a non-example. The student completes a word map (meaning, picture, sentence) and uses each word in a spoken sentence with a partner. Point out cognates and word parts.",
      "5-6":
        "Teach 8 words a week with multiple meanings, word families and collocations. The student uses the words in a short written paragraph and a partner checks the use. Review earlier words in a new context each week.",
    },
  },
  {
    id: "fluency",
    label: "Reading fluency",
    area: "Reading",
    unit: "words/min",
    measure:
      "Words read correctly in 1 minute on an unseen passage at the student's level. Use the middle score of 3 passages when you can. Check once a week.",
    concern: "Reading fluency: accuracy and phrasing",
    bands: {
      "1-2":
        "Echo and choral read short, leveled text with picture support. Build sight words and sound-letter patterns. Read the same passage 3 times in a session and graph the words read correctly.",
      "3-4":
        "Repeated reading with a teacher model: the teacher reads, the student reads along, then alone. Mark phrases with slashes. After reading, the student retells in a sentence frame so speed does not replace meaning.",
      "5-6":
        "Repeated reading of a grade-level passage with a focus on phrasing and punctuation. Partner reading with feedback. Finish with two questions on meaning so the student reads for understanding.",
    },
  },
  {
    id: "comprehension",
    label: "Reading comprehension",
    area: "Reading",
    unit: "% correct",
    measure:
      "Questions answered correctly on a short passage. The student may answer by pointing, speaking or writing. Check once a week.",
    concern: "Understanding what was read",
    bands: {
      "1-2":
        'Preview the text with pictures and key words, in the home language when possible. Read a short text together. Answer who and what questions by pointing, saying a word or using a frame ("The ___ is ___.").',
      "3-4":
        'Preview vocabulary and read in chunks. Stop after each chunk to summarize with frames ("First ... then ...") and answer a question using words from the text.',
      "5-6":
        "Teach one strategy at a time (main idea or inference) with a think-aloud. The student annotates, then answers in a written paragraph that cites the text.",
    },
  },
  {
    id: "oral",
    label: "Oral language: speaking",
    area: "Oral language",
    unit: "rubric points",
    measure:
      "Speaking score from a 2-minute talk prompt, using the WIDA Speaking level (1-6) or your 4-point class rubric. Same prompt format each week.",
    concern: "Speaking in complete sentences",
    bands: {
      "1-2":
        "Short daily conversations on familiar topics with sentence frames and visuals. Model, repeat, then swap in new words. Accept gestures and single words and build to phrases and short sentences.",
      "3-4":
        'Structured partner talk with sentence starters and a word bank. Prompt for a second sentence ("Tell me more." "Because ..."). Record a short audio sample every two weeks to listen back together.',
      "5-6":
        "Academic discussion routines with claim, evidence and reasoning stems. Ask for precise vocabulary and full explanations. The student summarizes a partner's idea before adding their own.",
    },
  },
  {
    id: "writing",
    label: "Writing",
    area: "Writing",
    unit: "rubric points",
    measure:
      "Score on a 10-minute writing prompt using a 4-point rubric (ideas, organization, language). Same prompt type each week.",
    concern: "Writing sentences and paragraphs",
    bands: {
      "1-2":
        "Label pictures and write one sentence from a frame. Build sentences with word cards before writing. Let the student plan in the home language (draw, list or write notes) and then write in English.",
      "3-4":
        "Plan with a graphic organizer. Expand sentences with who, where, when and why. Model, then co-write a paragraph. Revise one thing at a time with a short checklist.",
      "5-6":
        "Teach one paragraph feature a week (topic sentence, evidence, transition). Study a mentor text, then write and revise against the rubric in a short conference.",
    },
  },
  {
    id: "attendance",
    label: "Attendance",
    area: "Attendance",
    unit: "days of 5",
    measure: "Days present each week.",
    concern: "Missing school days",
    plain:
      "Call or message the family in their home language, with an interpreter if needed, to learn what gets in the way. Agree on one small step with the family. Greet the student at the door and check in weekly.",
    frequency: "Weekly check-in",
  },
  {
    id: "behavior",
    label: "Behavior",
    area: "Behavior",
    unit: "points of 10",
    measure: "Daily check-in points (0-10) on a goal the student helped choose.",
    concern: "Staying on task",
    plain:
      "Check in and check out with a trusted adult each day. Teach and practice the expected behavior with visuals and home-language support. Give specific praise, and share the daily points with the family.",
    frequency: "Daily check-in",
  },
];

/** The text a preset fills in for this tier and WIDA level. */
export function presetFor(id, tier, wida) {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) return null;
  const band = bandFor(wida);
  const strategy = p.plain || p.bands[band || "3-4"];
  return {
    area: p.area,
    unit: p.unit,
    measure: p.measure,
    concern: p.concern,
    strategy,
    frequency: p.frequency || TIER_PLAN[tier] || TIER_PLAN["Tier 2"],
    note: band ? `Support written for WIDA ${band}.` : "Set the WIDA level to match the support to the student.",
  };
}
