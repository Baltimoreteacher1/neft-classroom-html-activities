// Pure data for the evidence-to-instruction engine. The structure follows the WIDA ELD Standards Framework
// 2020 Edition: grade-level clusters, the four language domains, the four Key Language Uses (Narrate, Inform,
// Explain, Argue) and the five standards' content areas. This file does NOT contain, quote or paraphrase WIDA
// Language Expectations or Proficiency Level Descriptors. It names them by KLU + grade cluster + domain and links
// the official WIDA pages. Everything else is this studio's own instructional planning language: methods and
// routines teachers already use, written generically. Nothing here is a score, a cut score or a WIDA claim.
import { KLU_REFERENCE } from "../../access-practice-lab/src/lang/klu.js";
import { ELD_STANDARDS } from "../../access-practice-lab/src/lang/adapt.js";

export const DATA_VERSION = "2026-12-01.1";

export const WIDA_LINKS = Object.freeze({
  standards: "https://wida.wisc.edu/teach/standards/eld",
  charts: "https://wida.wisc.edu/resources/wida-language-charts-pdf",
  release: "Released August 2026",
  note: "Open the WIDA Language Charts for the exact Language Expectations and Proficiency Level Descriptors for this grade cluster, domain and Key Language Use. This studio names them but does not reproduce them.",
});

export const GRADE_CLUSTERS = Object.freeze(["K", "1", "2-3", "4-5", "6-8", "9-12"]);

/** Grade (K, 1-12, "6", null) to the WIDA 2020 grade-level cluster, or null when the grade is unknown. */
export function gradeClusterOf(grade) {
  if (grade === "K" || grade === "k") return "K";
  const g = Number(grade);
  if (!Number.isFinite(g) || g < 1 || g > 12) return null;
  if (g === 1) return "1";
  if (g <= 3) return "2-3";
  if (g <= 5) return "4-5";
  if (g <= 8) return "6-8";
  return "9-12";
}
/** A representative grade for a cluster, used only to pick the Language Page's own grade band. */
export const CLUSTER_GRADE = Object.freeze({
  K: "K",
  1: 1,
  "2-3": 2,
  "4-5": 4,
  "6-8": 6,
  "9-12": 9,
});

export const DOMAIN_LIST = Object.freeze(["Listening", "Speaking", "Reading", "Writing"]);
export const KLUS = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);
export const DEFAULT_KLU = "Explain";

/** The five WIDA ELD standards as content-area applications (codes from the lab's own adapt.js). */
export const CONTENT_AREAS = Object.freeze(
  Object.entries(ELD_STANDARDS).map(([id, s]) => ({ id, label: s.name, short: s.short })),
);

/** One generic classroom task per Key Language Use and content area. Planning examples, not WIDA text. */
export const CONTENT_APPLICATIONS = Object.freeze({
  Narrate: {
    "ELD-SI": "Retell what happened during a school event or routine, in order.",
    "ELD-LA": "Retell or write a story or a personal narrative with a clear sequence.",
    "ELD-MA": "Tell how a problem was worked through, step by step, in the order it happened.",
    "ELD-SC": "Recount the steps and observations of an investigation in order.",
    "ELD-SS": "Recount a historical event or a person's experience in time order.",
  },
  Inform: {
    "ELD-SI": "Describe a school place, tool or routine to a classmate who is new.",
    "ELD-LA": "Write or present an informational piece that defines a topic and groups facts.",
    "ELD-MA": "Describe a shape, a number pattern or a data display and what it shows.",
    "ELD-SC": "Describe and classify living things or materials using precise words.",
    "ELD-SS": "Describe a place, a community or a group of people and what makes it distinct.",
  },
  Explain: {
    "ELD-SI": "Explain how a classroom routine works and why it helps.",
    "ELD-LA": "Explain how a character's choice led to an event, using evidence from the text.",
    "ELD-MA": "Explain a solution path and why each step works.",
    "ELD-SC":
      "Explain how or why a natural phenomenon happens, linking cause to effect with evidence.",
    "ELD-SS": "Explain the causes and effects of an event or a change over time.",
  },
  Argue: {
    "ELD-SI": "Give an opinion about a classroom choice and a reason for it.",
    "ELD-LA": "Write a claim about a text, support it with evidence and answer another view.",
    "ELD-MA": "Defend a solution or a strategy with reasons and say why another one does not work.",
    "ELD-SC": "Make a claim from data or observation and defend it with evidence and reasoning.",
    "ELD-SS": "Take a position on a historical or civic question and support it with sources.",
  },
});

/** Language function per Key Language Use, in the studio's own words. */
export const KLU_FUNCTIONS = Object.freeze({
  Narrate: "Tell what happened, in order, so a listener or reader can follow.",
  Inform: "Give accurate information: define, describe, classify and compare.",
  Explain: "Tell how something works or why something happens, linking causes to effects.",
  Argue: "Take a position and support it with reasons and evidence.",
});

/** Language features to attend to, by language dimension, for each Key Language Use. */
export const KLU_FEATURES = Object.freeze({
  Narrate: {
    discourse: "Events in order: who and where, what happened, how it ended.",
    sentence: "Past-tense verbs; time clauses such as 'when' and 'after'.",
    wordPhrase: "Time-order words and precise verbs for actions and feelings.",
  },
  Inform: {
    discourse: "A topic statement, grouped facts and a closing point.",
    sentence: "Sentences that define ('X is a kind of Y') and describe ('X has Z').",
    wordPhrase: "Topic words used consistently; adjectives and noun phrases that add detail.",
  },
  Explain: {
    discourse: "A sequence of causes and effects or steps, ending with the result.",
    sentence: "Cause and effect sentences with because, so, when and if.",
    wordPhrase:
      "Connecting words (because, so, therefore) and content verbs such as 'cause' and 'result in'.",
  },
  Argue: {
    discourse: "A claim, reasons with evidence, and a response to another view.",
    sentence: "Claim sentences, 'although' and 'but' clauses, and evidence introduced by a phrase.",
    wordPhrase: "Words that signal evidence and contrast (for example, however, according to).",
  },
});

/** Generic transition and signal words by KLU (common English words, not WIDA lists). */
const GENERIC_SIGNALS = Object.freeze({
  Narrate: ["first", "next", "then", "after that", "finally"],
  Inform: ["is a kind of", "has", "for example", "also", "in addition"],
  Explain: ["because", "so", "when", "as a result", "therefore"],
  Argue: ["I think", "because", "for example", "however", "although"],
});
/** Signal words for a KLU, from the lab's own KLU reference when it covers the grade cluster. */
export function signalsFor(klu, cluster) {
  const band = cluster === "4-5" ? "3-5" : cluster === "6-8" || cluster === "9-12" ? "6-8" : null;
  return KLU_REFERENCE[klu]?.bands?.[band]?.signals?.slice(0, 6) || GENERIC_SIGNALS[klu] || [];
}

/** How supports and talk are scaled for each cluster. Instructional planning scale, not a WIDA Language Expectation. */
export const CLUSTER_NOTES = Object.freeze({
  K: "Mostly oral and visual: students talk, draw and label before any writing.",
  1: "Oral rehearsal first; one or two sentences, with pictures and gestures as anchors.",
  "2-3":
    "Short oral and written pieces of a few connected sentences, with frames and a class chart.",
  "4-5":
    "Paragraph-length oral and written pieces; sentence work leads into a single organized paragraph.",
  "6-8":
    "Multi-paragraph pieces with evidence from a text; students revise for precision and connection.",
  "9-12":
    "Discipline-specific texts and extended pieces; students revise for audience, evidence and register.",
});

/** The focus a teacher can confirm with classroom work. `match` tests rubric criterion names and teacher tags. */
export const FOCUS = Object.freeze({
  connectors: {
    label: "Linking ideas with because, but and so",
    match: /link|connect|because|cohes|transition|conjunction|logic/i,
    routines: ["because-but-so", "subordinating-conjunctions", "sentence-combining"],
  },
  "sentence-expansion": {
    label: "Expanding sentences with detail",
    match: /expand|detail|elabor|descript|sentence|complex|appositive|variety/i,
    routines: ["sentence-expansion", "appositives", "sentence-combining"],
  },
  evidence: {
    label: "Supporting ideas with evidence",
    match: /evidence|reason|support|claim|cite|justif|textual/i,
    routines: ["evidence-based-explanation", "academic-discussion", "explicit-modeling"],
  },
  vocabulary: {
    label: "Using precise academic words",
    match: /vocab|word|term|precis|diction/i,
    routines: [
      "vocabulary-in-context",
      "visual-linguistic-scaffolds",
      "collaborative-language-task",
    ],
  },
  organization: {
    label: "Organizing ideas in order",
    match: /organi|structure|sequence|order|introduc|conclu|topic|paragraph/i,
    routines: ["explicit-modeling", "visual-linguistic-scaffolds", "sentence-combining"],
  },
  "oral-rehearsal": {
    label: "Rehearsing ideas out loud first",
    match: /fluen|oral|rehears|pronun|clarity|retell|speak|talk/i,
    routines: ["structured-oral-rehearsal", "academic-discussion", "collaborative-language-task"],
  },
  comprehension: {
    label: "Finding key ideas and details",
    match: /main idea|key idea|infer|compre|understand|listen|gist/i,
    routines: [
      "vocabulary-in-context",
      "collaborative-language-task",
      "visual-linguistic-scaffolds",
    ],
  },
});
export const FOCUS_ORDER = Object.freeze(Object.keys(FOCUS));

/** The focus offered when only a score is available: set by the domain and Key Language Use, never by a level. */
export const DEFAULT_FOCUS = Object.freeze({
  Listening: "comprehension",
  Reading: "comprehension",
  Speaking: "oral-rehearsal",
  Writing: "connectors",
});
export const KLU_FOCUS_OVERRIDE = Object.freeze({
  Writing: {
    Narrate: "organization",
    Inform: "sentence-expansion",
    Explain: "connectors",
    Argue: "evidence",
  },
  Speaking: {
    Narrate: "oral-rehearsal",
    Inform: "oral-rehearsal",
    Explain: "oral-rehearsal",
    Argue: "evidence",
  },
  Reading: {
    Narrate: "comprehension",
    Inform: "vocabulary",
    Explain: "comprehension",
    Argue: "evidence",
  },
  Listening: {
    Narrate: "comprehension",
    Inform: "comprehension",
    Explain: "comprehension",
    Argue: "evidence",
  },
});

/** Instructional routines, in this studio's own words. TWR routines are the Writing Revolution's sentence-level moves. */
export const ROUTINES = Object.freeze({
  "explicit-modeling": {
    label: "Explicit modeling, guided practice, independent application",
    steps: [
      "Teacher thinks aloud while producing a model.",
      "Class or group produces one together.",
      "Student produces one alone, with the same expectations.",
    ],
  },
  "because-but-so": {
    label: "Because, but, so (TWR)",
    steps: [
      "Give a sentence stem about the content.",
      "Students finish it three ways: because, but, so.",
      "Compare how each connector changes the meaning.",
    ],
    twr: true,
  },
  "sentence-expansion": {
    label: "Sentence expansion (TWR)",
    steps: [
      "Start with a kernel sentence.",
      "Add who, what, when, where and why, one question at a time.",
      "Read each version aloud and choose the clearest.",
    ],
    twr: true,
  },
  "sentence-combining": {
    label: "Sentence combining (TWR)",
    steps: [
      "Show two short related sentences.",
      "Join them in more than one way.",
      "Discuss which version fits the purpose.",
    ],
    twr: true,
  },
  appositives: {
    label: "Appositives (TWR)",
    steps: [
      "Take a sentence that names a person, place or thing.",
      "Add a short phrase that tells more about it, set off by commas.",
      "Use the same move in the current content.",
    ],
    twr: true,
  },
  "subordinating-conjunctions": {
    label: "Subordinating conjunctions (TWR)",
    steps: [
      "Give a sentence.",
      "Begin it with although, since, when or if and complete the idea.",
      "Check that the sentence is complete and says what you mean.",
    ],
    twr: true,
  },
  "structured-oral-rehearsal": {
    label: "Structured oral rehearsal",
    steps: [
      "Plan with a visual or a frame.",
      "Say it to a partner, then say it again.",
      "Listen to partner feedback, then give it or write it.",
    ],
  },
  "academic-discussion": {
    label: "Academic discussion with sentence frames",
    steps: [
      "Post two or three frames for agreeing, adding on and questioning.",
      "Students use at least one frame in each turn.",
      "Debrief on which frames helped the talk.",
    ],
  },
  "evidence-based-explanation": {
    label: "Evidence-based explanation",
    steps: [
      "State the idea.",
      "Find evidence in the text, data or investigation.",
      "Explain how the evidence supports the idea.",
    ],
  },
  "vocabulary-in-context": {
    label: "Vocabulary in context",
    steps: [
      "Meet each word in the text or investigation.",
      "Give a student-friendly meaning, an image or a gesture.",
      "Use it in talk first, then in writing.",
    ],
  },
  "collaborative-language-task": {
    label: "Collaborative language task",
    steps: [
      "Give each partner a role and a part of the information.",
      "Partners share to complete one product.",
      "Each partner restates the result in their own words.",
    ],
  },
  "visual-linguistic-scaffolds": {
    label: "Visual and linguistic scaffolds",
    steps: [
      "Pair the idea with a diagram, picture or organizer.",
      "Add a frame or word bank that matches the diagram.",
      "Plan to fade each support in turn.",
    ],
  },
});

/** Domain-specific instruction: the role in language use, what each phase looks like, how to check and what to collect. */
export const DOMAIN_INSTRUCTION = Object.freeze({
  Listening: {
    mode: "interpretive",
    model:
      "Play or read a short passage twice; think aloud about which words and cues carry the meaning.",
    guided:
      "Listen in short chunks with a graphic organizer; stop to check the key idea and one detail with a partner.",
    independent:
      "Listen once to a new passage and complete the organizer without prompts, then retell.",
    formative:
      "A short listen with an organizer and a spoken or drawn retell, checked against the success criteria.",
    followUp:
      "One new short listening task with no teacher stops, plus a retell the student gives in their own words.",
    stem: "I can listen and show the key ideas and details.",
  },
  Speaking: {
    mode: "expressive",
    model: "Give an oral model of the language use and mark each move on a visual.",
    guided:
      "Rehearse with a partner using a frame, then say it to the group with teacher feedback.",
    independent:
      "Give a short talk or turn with no frame, then self-check against the success criteria.",
    formative:
      "A recorded or observed 60 to 90 second turn, checked with the class success criteria.",
    followUp: "One new speaking turn on a fresh topic, observed without the frame.",
    stem: "I can say my ideas clearly and link them together.",
  },
  Reading: {
    mode: "interpretive",
    model:
      "Read a short grade-level passage aloud and mark how the text is organized and which words matter.",
    guided:
      "Reread in chunks with a partner, annotate key words and connectors, and answer text-based questions.",
    independent:
      "Read a new passage on the same topic and answer evidence questions without prompts.",
    formative: "Two text-evidence questions on a new short passage, plus a one-sentence summary.",
    followUp:
      "One new passage at grade level, read with the same supports removed, and one evidence question.",
    stem: "I can read the text and find evidence for my answer.",
  },
  Writing: {
    mode: "expressive",
    model: "Write a model paragraph aloud, naming the language move each sentence makes.",
    guided:
      "Build sentences together using the routine, then write a short piece with a frame and feedback.",
    independent:
      "Write a new piece on a new topic with no frame, then revise it once with feedback.",
    formative: "A short independent piece scored with the shared rubric and one revision.",
    followUp:
      "One new independent piece on a new topic, scored with the same rubric criteria as before.",
    stem: "I can write my ideas with details and link them together.",
  },
});

/**
 * Proficiency-sensitive support tiers. The tier follows the reported domain level only to set how much support
 * to start with; the task, the text and the thinking stay at grade level. Names describe the supports, never
 * the child.
 */
export const SUPPORT_TIERS = Object.freeze({
  fuller: {
    label: "Fuller supports first",
    start: [
      "a model for every step",
      "sentence frames with most words given",
      "word bank with images",
      "partner rehearsal before any writing or whole-class talk",
      "home-language talk to plan, where it helps",
    ],
    fade: [
      "Attempt 1: model, full frame, word bank with images, partner rehearsal.",
      "Attempt 2: frame with half the words open; keep the word bank.",
      "Attempt 3: sentence starters only; word bank without images.",
      "Independent attempt: no frame; student may keep a personal word list.",
    ],
  },
  partial: {
    label: "Partial supports first",
    start: [
      "a model for the first step only",
      "sentence starters",
      "word bank of unit words",
      "partner rehearsal",
    ],
    fade: [
      "Attempt 1: model, sentence starters, word bank, partner rehearsal.",
      "Attempt 2: starters only; word bank on request.",
      "Attempt 3: no starters; student chooses a support from a menu.",
      "Independent attempt: no supports offered; student may ask for one.",
    ],
  },
  light: {
    label: "Light supports first",
    start: ["a short model", "a checklist of language moves", "a word bank on request"],
    fade: [
      "Attempt 1: short model and checklist.",
      "Attempt 2: checklist only; student marks the moves they used.",
      "Independent attempt: no checklist; student self-checks from memory, then compares.",
    ],
  },
  unknown: {
    label: "Start with partial supports and watch",
    start: ["sentence starters", "word bank of unit words", "partner rehearsal"],
    fade: [
      "Attempt 1: starters and word bank; note which supports are actually used.",
      "Attempt 2: remove the support that was not used; keep the rest.",
      "Independent attempt: no supports offered; compare with attempt 1.",
    ],
  },
});
export const DEMAND_STATEMENT =
  "The task, the text complexity and the thinking demand stay at grade level. Only the language supports change, and they fade as the student shows the language independently.";

/** Tier for a reported domain level (1.0-6.0), or "unknown". Thresholds match the lab's own support choice. */
export const tierFor = (level) =>
  level == null || !Number.isFinite(level)
    ? "unknown"
    : level < 2.5
      ? "fuller"
      : level < 4
        ? "partial"
        : "light";

/** The cycle every plan follows. */
export const CYCLE_STEPS = Object.freeze([
  "Evidence",
  "Instructional response",
  "Student attempt",
  "Feedback",
  "Revision",
  "New independent attempt",
  "Updated planning",
]);

/** Words that would label a student by ability; used by tests and the views' own checks. */
export const ABILITY_WORDS =
  /\b(low|high|medium|struggl\w*|weak|advanced|below|above|remedial|slow|ability|at-risk)\b/i;
