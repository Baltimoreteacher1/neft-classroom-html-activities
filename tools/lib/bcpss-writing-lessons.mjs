// Pure mapping of a unit's Writing Lab onto the unit's real lesson companions. No I/O: the build tool feeds it loaded
// data, tests feed it fixtures. Output is stored inside db/seeds/bcpss/v2/lesson-links/<unitId>.mjs as `writing`;
// functions/_lib/bcpss/lesson-links.js (withWritingLessons) projects it onto detail.writing at request time.
//
// Every Writing Lab step practises one language skill, and every lesson companion teaches one (its language objective).
// Each step is matched to the lesson that teaches its skill; content items (the source text, each Because-But-So,
// expansion, appositive, clue-word sentence, outline detail and the counterargument) are matched to the lesson whose
// skill AND vocabulary fit them best. A link always points at a lesson that exists in the unit and says why:
//   skill  the lesson's language objective is the skill the step practises
//   terms  the item uses vocabulary the lesson teaches (listed)
// Nothing here invents a lesson, a number or a title.
import { mentionedTerms, stem } from "./bcpss-activity-lessons.mjs";

/**
 * The skill each Writing Lab step practises, as words a lesson's language objective uses for it. Weighted: the first
 * group names the skill itself (3 points a word), the second its usual forms (1 point). Ordered as the Lab shows them.
 */
export const STEP_SKILLS = {
  notes: {
    label: "Read & Take Notes",
    core: "find evidence text read detail retell key ideas",
    forms: "summarize central question answer",
  },
  bbs: {
    label: "Because · But · So",
    core: "connect relationship join cause effect",
    forms: "because so reason word ideas",
  },
  expand: {
    label: "Stretch a Sentence",
    core: "complete sentences spoken describe precise",
    forms: "key words name",
  },
  frag: {
    label: "Sentence or Fragment?",
    core: "revise unclear inaccurate fix mistake precise",
    forms: "sentence correct",
  },
  appos: {
    label: "Add an Appositive",
    core: "define key words meet name",
    forms: "describe precise sentence",
  },
  sub: {
    label: "Start With a Clue Word",
    core: "mentor sentence built pattern",
    forms: "although when whereas because contrast compare",
  },
  plan: {
    label: "Plan Your Paragraph",
    core: "sort groups sequence order",
    forms: "paragraph topic signal steps events",
  },
  counter: {
    label: "Answer the Other Side",
    core: "claim evidence support justify argue",
    forms: "reason although opinion different view",
  },
  oral: {
    label: "Say It, Then Write It",
    core: "spoken complete sentences say",
    forms: "key words questions answer",
  },
  draft: {
    label: "Write Your Draft",
    core: "big idea own words paragraph explain",
    forms: "summarize write show",
  },
  revise: {
    label: "Revise & Publish",
    core: "revise unclear inaccurate fix mistake precise",
    forms: "correct sentence",
  },
  mpo: {
    label: "Go Further: Essay Plan",
    core: "claim evidence big idea paragraph",
    forms: "sort groups explain support",
  },
};

/** Writing content lists that carry `lesson`, with the step that shows them (same list as functions/_lib/bcpss/lesson-links.js). */
export const ITEM_LISTS = [
  ["bbs", "bbs"],
  ["expand", "expand"],
  ["appositives", "appos"],
  ["subordinate", "sub"],
];

const words = (s) =>
  String(s)
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .filter(Boolean)
    .map(stem);
const SKILL_WORDS = Object.fromEntries(
  Object.entries(STEP_SKILLS).map(([k, s]) => [
    k,
    { core: new Set(words(s.core)), forms: new Set(words(s.forms)) },
  ]),
);

/** How well a lesson's language objective names a step's skill. */
export function skillScore(step, lesson) {
  const want = SKILL_WORDS[step];
  const have = new Set(words([lesson.language_objective?.function, lesson.title].join(" ")));
  let n = 0;
  for (const w of have) n += want.core.has(w) ? 3 : want.forms.has(w) ? 1 : 0;
  return n;
}

function strings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) if (k !== "lesson") strings(v, out);
  return out;
}

const STRONG_SKILL = 6; // two skill words: the unit's lessons name this skill plainly (the standard lesson sequence does)
const STOP = new Set(
  words(
    "about after again also because before being could does each from have into just like make many more most much only other over same some such than that their them then there these they this those very what when where which while with would your students",
  ),
);
const topicWords = (text) => new Set(words(text).filter((w) => w.length > 3 && !STOP.has(w)));

/**
 * Ranks the unit's lessons for one item of a step. When some lesson names the step's skill plainly, skill leads and
 * vocabulary breaks ties; when none does (hand-authored lessons with their own objectives), vocabulary and topic lead.
 */
function rankFor(step, text, lessons, vocabTerms) {
  const mentioned = mentionedTerms({ title: "", mission: text, payload: null }, vocabTerms);
  const mine = topicWords(text);
  const cells = lessons.map((lesson) => {
    const skill = skillScore(step, lesson);
    const hits = (lesson.vocab || []).filter((v) => mentioned.has(v.term));
    const terms = hits.reduce((n, v) => n + (v.new_or_review === "new" ? 3 : 1), 0);
    let topic = 0;
    for (const w of topicWords([lesson.title, lesson.content_objective].join(" ")))
      if (mine.has(w)) topic += 1;
    return { lesson, skill, terms, topic, hits: hits.map((v) => v.term) };
  });
  const strong = Math.max(...cells.map((c) => c.skill)) >= STRONG_SKILL;
  for (const c of cells)
    c.points = strong ? 2 * c.skill + c.terms + 0.5 * c.topic : c.skill + 3 * c.terms + 2 * c.topic;
  return cells.sort(
    (a, b) => b.points - a.points || b.skill - a.skill || a.lesson.sequence - b.lesson.sequence,
  );
}

const why = (cell) =>
  cell.skill >= STRONG_SKILL
    ? "skill"
    : cell.hits.length
      ? "terms"
      : cell.skill > 0
        ? "skill"
        : "topic";

/**
 * writing: the unit's Writing Lab content; lessons: the unit's lesson companions (in teaching order).
 * Returns { lessons: [{ id, sequence, title, skill, steps: [stepKey] }],   // only lessons the writing uses, in order
 *           steps:   { <stepKey>: lessonId },                             // the lesson that teaches each step's skill
 *           items:   { source, counter?, bbs: [id], expand: [id], appositives: [id], subordinate: [id], details: [id] },
 *           links:   [{ step, item, id, how, terms? }] }                  // the reason behind every item link
 */
export function linkWriting({ writing, lessons }) {
  if (!writing || !lessons?.length) return null;
  const vocabTerms = [...new Set(lessons.flatMap((l) => (l.vocab || []).map((v) => v.term)))];
  const focus = new Map((writing.lessons || []).map((l) => [l.id, l.title]));
  const textOf = (item) => [focus.get(item?.lesson) || "", ...strings(item)].join(" ");
  const links = [];
  const pick = (step, item, label) => {
    const [best] = rankFor(step, textOf(item), lessons, vocabTerms);
    links.push({
      step,
      item: label,
      id: best.lesson.id,
      how: why(best),
      ...(best.hits.length ? { terms: best.hits } : {}),
    });
    return best.lesson.id;
  };

  const items = {
    source: pick("notes", writing.source, "source"),
    ...(writing.counter && writing.genre === "argue"
      ? { counter: pick("counter", writing.counter, "counter") }
      : {}),
  };
  for (const [list, step] of ITEM_LISTS)
    items[list] = (writing[list] || []).map((x, i) => pick(step, x, `${list}[${i}]`));
  items.details = (writing.spo?.details || []).map((x, i) => pick("plan", x, `details[${i}]`));

  // Steps: the lesson that teaches the step's skill, with all of the step's own content as the tie-break.
  const stepText = {
    notes: [writing.source, writing.notes],
    bbs: writing.bbs,
    expand: writing.expand,
    frag: writing.fragments,
    appos: writing.appositives,
    sub: writing.subordinate,
    plan: writing.spo,
    counter: writing.counter,
    oral: writing.prompt,
    draft: [writing.prompt, writing.model],
    revise: writing.revise,
    mpo: writing.mpo,
  };
  const steps = {};
  for (const step of Object.keys(STEP_SKILLS)) {
    if (stepText[step] == null) continue;
    if (step === "counter" && writing.genre !== "argue") continue;
    if (step === "mpo" && !writing.mpo) continue;
    const [best] = rankFor(step, strings(stepText[step]).join(" "), lessons, vocabTerms);
    // Hand-authored lessons rarely name a step's skill plainly: then the step follows the lesson most of its items use.
    const own = links.filter((l) => l.step === step).map((l) => l.id);
    const mode = own.sort(
      (x, y) => own.filter((v) => v === y).length - own.filter((v) => v === x).length,
    )[0];
    steps[step] = best.skill < STRONG_SKILL && mode ? mode : best.lesson.id;
  }

  const usedBy = new Map();
  const use = (id, step) => {
    if (!usedBy.has(id)) usedBy.set(id, new Set());
    usedBy.get(id).add(step);
  };
  for (const [step, id] of Object.entries(steps)) use(id, step);
  for (const l of links) use(l.id, l.step);
  const order = Object.keys(STEP_SKILLS);
  const used = lessons
    .filter((l) => usedBy.has(l.id))
    .map((l) => ({
      id: l.id,
      sequence: l.sequence,
      title: l.title,
      skill: l.language_objective?.function || "",
      steps: order.filter((s) => usedBy.get(l.id).has(s)),
    }));
  return { lessons: used, steps, items, links };
}
