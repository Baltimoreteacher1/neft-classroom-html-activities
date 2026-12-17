// Lesson-first activity discovery for the BCPSS Language Studio.
// All links come from the unit's generated lesson map; this module never infers alignment.
export const WRITING_STEP_TYPES = [
  { key: "notes", domain: "Reading", title: "Read & Take Notes", purpose: "Read the unit source, capture key details, and prepare evidence for your own explanation." },
  { key: "bbs", domain: "Writing", title: "Because · But · So", purpose: "Use the unit idea to explain a reason, complication, or result." },
  { key: "expand", domain: "Writing", title: "Stretch a Sentence", purpose: "Build a more precise sentence from a unit-specific idea." },
  { key: "frag", domain: "Writing", title: "Sentence or Fragment?", purpose: "Repair incomplete thinking and make the unit meaning clear." },
  { key: "appos", domain: "Writing", title: "Add an Appositive", purpose: "Define an important unit term inside a strong sentence." },
  { key: "sub", domain: "Writing", title: "Start With a Clue Word", purpose: "Show how two unit ideas connect with a precise clue word." },
  { key: "plan", domain: "Writing", title: "Plan Your Paragraph", purpose: "Choose and order unit evidence before drafting." },
  { key: "counter", domain: "Writing", title: "Answer the Other Side", purpose: "Consider another view and answer it with unit evidence." },
  { key: "oral", domain: "Writing", title: "Say It, Then Write It", purpose: "Rehearse a content-rich sentence with a partner, then capture it in writing." },
  { key: "draft", domain: "Writing", title: "Write Your Draft", purpose: "Turn your unit notes and plan into a focused paragraph." },
  { key: "revise", domain: "Writing", title: "Revise & Publish", purpose: "Strengthen the paragraph with the unit's own success criteria." },
  { key: "mpo", domain: "Writing", title: "Go Further: Essay Plan", purpose: "Extend the unit explanation into a multi-paragraph plan." },
];

const lower = (value) => String(value || "").trim().toLowerCase();
const domainIs = (activity, domain) => lower(activity?.domain) === lower(domain);
const ACTIVITY_TYPE_LABELS = {
  dictogloss: "Listen, note & reconstruct",
  match: "Vocabulary match",
  word_sort: "Word sort",
  clue_game: "Clue game",
  read_annotate: "Close reading",
  talk_cards: "Partner talk",
  info_gap: "Information gap",
  sequence: "Sequencing",
  cloze: "Cloze passage",
  unscramble: "Sentence builder",
  sentence_combine: "Sentence combining",
  error_analysis: "Error analysis",
  write_scaffold: "Guided writing",
  listen_and_show: "Listen & show",
  quiz: "Quick check",
  flash_retrieval: "Flash retrieval",
  sentence_xray: "Sentence analysis",
  speak_and_record: "Speak & record",
  exit_check: "Exit check",
  point_and_say: "Point & say",
  tpr_cards: "Movement cards",
  home_language_bridge: "Home-language bridge",
  cognate_detective: "Cognate detective",
  morph_lab: "Word parts lab",
  paragraph_builder: "Paragraph builder",
  mission_escape: "Mission challenge",
  secret_word: "Secret word",
  talk_dice: "Roll and talk",
  sentence_bridge: "Sentence bridge",
  picture_reveal: "Picture reveal",
};

export function activityFinderLessons(studio = {}, writing = {}) {
  const rows = new Map();
  for (const activity of studio.activities || []) {
    for (const lesson of activity.lessons || []) {
      if (!lesson?.id || !Number.isFinite(Number(lesson.sequence))) continue;
      const row = rows.get(lesson.id) || { ...lesson, hasReading: false, hasWriting: false };
      row.hasReading ||= domainIs(activity, "Reading");
      row.hasWriting ||= domainIs(activity, "Writing");
      rows.set(lesson.id, row);
    }
  }
  for (const lesson of writing.lessons || []) {
    if (!lesson?.id || !Number.isFinite(Number(lesson.sequence))) continue;
    const steps = WRITING_STEP_TYPES.filter((step) => writing.step_lessons?.[step.key] === lesson.id);
    const row = rows.get(lesson.id) || { ...lesson, hasReading: false, hasWriting: false };
    row.hasReading ||= steps.some((step) => step.domain === "Reading");
    row.hasWriting ||= steps.some((step) => step.domain === "Writing");
    rows.set(lesson.id, row);
  }
  return [...rows.values()].filter((lesson) => lesson.hasReading || lesson.hasWriting)
    .sort((a, b) => Number(a.sequence) - Number(b.sequence) || String(a.title).localeCompare(String(b.title)));
}

/** Activities available for one lesson and language domain, including mapped Writing Lab steps. */
export function activityFinderOptions(studio = {}, writing = {}, lessonId = "", domain = "") {
  if (!lessonId || !["Reading", "Writing"].includes(domain)) return [];
  const options = [];
  for (const [index, activity] of (studio.activities || []).entries()) {
    if (!domainIs(activity, domain) || !(activity.lessons || []).some((lesson) => lesson.id === lessonId)) continue;
    options.push({
      id: `activity-${index + 1}`,
      kind: activity.kind,
      title: activity.title,
      typeTitle: ACTIVITY_TYPE_LABELS[activity.kind] || "Interactive practice",
      domain,
      activity,
      index,
      type: `interactive:${activity.kind}`,
    });
  }
  for (const step of WRITING_STEP_TYPES) {
    if (step.domain !== domain || writing.step_lessons?.[step.key] !== lessonId) continue;
    options.push({ id: `writing-${step.key}`, kind: step.key, title: step.title, typeTitle: step.title, purpose: step.purpose, domain, step: step.key, type: `writing:${step.key}` });
  }
  return options;
}
