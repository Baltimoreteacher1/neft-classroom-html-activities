// Unit Teaching Kit (access-teacher/classroom/): everything a classroom teacher needs to TEACH a unit's language
// activities, built from the unit's own authored content (db/seeds/bcpss/v2/units/<unitId>.mjs, served as
// `detail.studio` by GET /api/bcpss/units/<unitId>). Pure data and pure functions: no DOM, no network, no storage.
//
// It never writes content of its own about the subject. Every word, frame, passage, question and answer it shows
// comes from the authored unit; this module only chooses, orders and labels it:
//   - three ready-to-teach lessons (warm-up -> activities -> check), sequenced from words to talk to writing
//   - a teacher preview of what is inside each activity (the read-aloud text, the sort groups, the first question)
//   - an answer key for every activity that has right answers
//   - the printable unit materials (word cards, three-level frame card, partner cards, exit tickets, teacher notes)
//
// Levels are SUPPORT levels (Starter, Core, Stretch = the studio's l1_2, l3_4, l5_6), never proficiency labels.

export const LEVELS = Object.freeze([
  { id: "l1_2", name: "Starter", hint: "Most support: pictures, word banks, the first frame." },
  { id: "l3_4", name: "Core", hint: "Some support: frames and key words." },
  { id: "l5_6", name: "Stretch", hint: "On their own: add a reason or a second sentence." },
]);
export const LEVEL_IDS = Object.freeze(LEVELS.map((l) => l.id));
export const levelName = (id) => LEVELS.find((l) => l.id === id)?.name || "";

export const WARMUP_MINUTES = 5;
export const CHECK_MINUTES = 5;

/** What students DO in each kind of activity, in the teacher's words (shown on cards and in plans). */
export const KIND_INFO = Object.freeze({
  match: { verb: "Match words to meanings", device: "either" },
  word_sort: { verb: "Sort words into groups", device: "either" },
  clue_game: { verb: "Guess the word from three clues", device: "either" },
  cloze: { verb: "Fill the gaps in a short text", device: "either" },
  unscramble: { verb: "Build sentences from pieces", device: "either" },
  dictogloss: { verb: "Listen, jot key words, rebuild the text", device: "paper" },
  info_gap: { verb: "Partners trade missing facts", device: "paper" },
  error_analysis: { verb: "Find and fix the language mistake", device: "either" },
  sentence_combine: { verb: "Join two sentences with a connector", device: "either" },
  quiz: { verb: "Choose the best answer and say why", device: "either" },
  talk_cards: { verb: "Partner talk with starters", device: "paper" },
  write_scaffold: { verb: "Write a paragraph with frames", device: "either" },
  sequence: { verb: "Put steps in order with signal words", device: "either" },
  read_annotate: { verb: "Read, mark the language, answer", device: "either" },
  listen_and_show: { verb: "Hear it, tap the answer", device: "device" },
});
export const kindVerb = (kind) => KIND_INFO[kind]?.verb || "Language activity";

const str = (v) => (typeof v === "string" ? v.trim() : "");
const arr = (v) => (Array.isArray(v) ? v : []);
const clip = (text, max) => {
  const s = str(text).replace(/\s+/g, " ");
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
};
/** "[blank]" and "___" become one visible blank for print and screen. */
export const blankify = (text) =>
  str(text)
    .replace(/\[[^\]]+\]/g, "____")
    .replace(/_{3,}/g, "____");

/** The unit's authored activities, numbered the way the Language Studio numbers them (`?a=<n>`, 1-based). */
export function numberedActivities(studio) {
  return arr(studio?.activities).map((a, i) => ({
    n: i + 1,
    kind: str(a.kind),
    domain: str(a.domain) || "Activity",
    title: str(a.title) || `Activity ${i + 1}`,
    minutes: Number.isFinite(Number(a.minutes)) ? Number(a.minutes) : 10,
    grouping: str(a.grouping),
    mission: str(a.mission),
    tip: str(a.tip),
    support: a.support && typeof a.support === "object" ? a.support : {},
    materials: arr(a.materials).filter((m) => typeof m === "string"),
    lesson: a.lesson || null,
    payload: a.payload && typeof a.payload === "object" ? a.payload : {},
  }));
}

/** Studio link for a unit, optionally one activity and one level. Same contract as units.js unitStudioUrl. */
export function studioLink(unitId, n = null, level = "") {
  const q = new URLSearchParams({ unit: String(unitId || "") });
  if (Number.isInteger(n) && n > 0) q.set("a", String(n));
  if (LEVEL_IDS.includes(level)) q.set("level", level);
  return `/bcpss-teachers/language-studio/?${q}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Ready-to-teach lessons
// ---------------------------------------------------------------------------------------------------------------

/**
 * Each lesson is a run of slots; a slot names the activity kinds that can fill it, best first. The arc follows how
 * language grows in a unit: hear and own the words, use them to read and talk, then write with them.
 */
export const LESSON_SHAPES = Object.freeze([
  {
    id: "words",
    title: "Lesson 1 · Meet the words",
    focus: "Students hear, see and use the unit's key words.",
    slots: [
      ["match", "listen_and_show", "word_sort", "clue_game"],
      ["word_sort", "clue_game", "match", "quiz"],
      ["dictogloss", "listen_and_show", "sequence"],
    ],
  },
  {
    id: "talk",
    title: "Lesson 2 · Read and talk",
    focus: "Students read a short text and talk with a partner using the words.",
    slots: [
      ["read_annotate", "cloze", "sequence"],
      ["talk_cards", "info_gap"],
      ["info_gap", "unscramble", "clue_game", "quiz", "talk_cards"],
    ],
  },
  {
    id: "write",
    title: "Lesson 3 · Say it, then write it",
    focus: "Students fix and build sentences, then write with frames.",
    slots: [
      ["error_analysis", "unscramble", "quiz", "sequence"],
      ["sentence_combine", "cloze", "sequence"],
      ["write_scaffold"],
    ],
    // The paragraph is the point of this lesson: it is placed before the warm-up activities spend the time.
    anchor: 2,
  },
]);

/** Most activity minutes a lesson holds before its warm-up and check (keeps every lesson inside a 45-minute block). */
export const MAX_ACTIVITY_MINUTES = 35;

function warmupFor(shapeId, studio) {
  const mentor = studio?.mentor;
  const vocab = arr(studio?.vocab);
  if (shapeId === "words" && str(mentor?.text)) {
    return {
      kind: "mentor",
      title: "Warm-up · Read the model sentence",
      how: "Show the sentence. Read it twice with students, then ask about each part.",
      sentence: str(mentor.text),
      gist: str(mentor.gist),
      parts: arr(mentor.chunks).map((c) => ({ text: str(c.text), role: str(c.role), ask: str(c.ask) })),
    };
  }
  if (shapeId === "talk" && vocab.length) {
    return {
      kind: "fits",
      title: "Warm-up · Is it or isn't it?",
      how: "Say each word. Read both sentences. Partners tell each other which one shows the word, and what makes the other one different.",
      items: vocab.slice(0, 3).map((v) => ({
        term: str(v.term),
        icon: str(v.icon),
        yes: str(v.example),
        no: str(v.nonexample),
      })),
    };
  }
  const frames = studio?.frames || {};
  return {
    kind: "frames",
    title: "Warm-up · Say it three ways",
    how: "Show one frame from each level. Partners finish each one out loud before anyone writes.",
    frames: LEVEL_IDS.map((id) => ({ level: levelName(id), frame: str(arr(frames[id])[0]) })).filter(
      (f) => f.frame,
    ),
  };
}

function checkFor(shapeId, studio) {
  const frames = studio?.frames || {};
  const vocab = arr(studio?.vocab);
  if (shapeId === "write" && str(studio?.exit_ticket?.prompt)) {
    const e = studio.exit_ticket;
    return {
      kind: "exit",
      title: "Exit ticket",
      prompt: str(e.prompt),
      frame: str(e.frame),
      model: str(e.model),
      rubric: e.rubric && typeof e.rubric === "object" ? e.rubric : {},
    };
  }
  if (shapeId === "words") {
    const words = vocab.slice(0, 2).map((v) => str(v.term)).filter(Boolean);
    return {
      kind: "say",
      title: "Quick check · Say it with the words",
      prompt: words.length
        ? `Each student says one sentence that uses “${words.join("” or “")}”.`
        : "Each student says one sentence with a new word.",
      frame: str(arr(frames.l1_2)[0]) || str(arr(frames.l3_4)[0]),
      listen: "Listen for the word used with the right meaning, not just said.",
    };
  }
  return {
    kind: "talk",
    title: "Quick check · Answer the big question",
    prompt: str(studio?.essential_question) || "What did you learn today?",
    frame: str(arr(frames.l3_4)[0]) || str(arr(frames.l1_2)[0]),
    listen: "Listen for a reason word (because, so, since) and one unit word.",
  };
}

/**
 * Three ready-to-teach lessons from a unit's activities. Every activity is used at most once across the three
 * lessons; activities left over are returned as `extras` (stations, early finishers, review days).
 */
export function buildLessonPlans(studio) {
  const acts = numberedActivities(studio).filter((a) => a.kind);
  if (!acts.length) return { lessons: [], extras: [] };
  const used = new Set();
  const take = (kinds, budget) =>
    kinds
      .map((k) => acts.find((a) => a.kind === k && !used.has(a.n) && a.minutes <= budget))
      .find(Boolean) || null;

  const lessons = LESSON_SHAPES.map((shape) => ({ shape, steps: [] }));
  const place = (lesson, s) => {
    const kinds = lesson.shape.slots[s];
    if (!kinds || lesson.steps.some((st) => st.slot === s)) return;
    const spent = lesson.steps.reduce((n, a) => n + a.minutes, 0);
    const pick = take(kinds, MAX_ACTIVITY_MINUTES - spent);
    if (pick) {
      used.add(pick.n);
      lesson.steps.push({ ...pick, slot: s });
    }
  };
  // Anchor slots first (the activity a lesson exists for), then slot by slot across the three lessons (slot 1 of
  // every lesson first), so an early lesson cannot use up the only activity of a kind a later lesson depends on.
  for (const lesson of lessons) if (Number.isInteger(lesson.shape.anchor)) place(lesson, lesson.shape.anchor);
  const slotCount = Math.max(...LESSON_SHAPES.map((s) => s.slots.length));
  for (let s = 0; s < slotCount; s++) for (const lesson of lessons) place(lesson, s);
  for (const lesson of lessons) lesson.steps.sort((a, b) => a.slot - b.slot);
  // A lesson whose slots found nothing still gets one activity, so no plan is ever empty.
  for (const lesson of lessons) {
    if (lesson.steps.length) continue;
    const spare = acts.find((a) => !used.has(a.n));
    if (spare) {
      used.add(spare.n);
      lesson.steps.push({ ...spare, slot: 0 });
    }
  }
  const built = lessons
    .filter((l) => l.steps.length)
    .map(({ shape, steps }) => {
      const activityMinutes = steps.reduce((n, a) => n + a.minutes, 0);
      return {
        id: shape.id,
        title: shape.title,
        focus: shape.focus,
        warmup: warmupFor(shape.id, studio),
        steps,
        check: checkFor(shape.id, studio),
        minutes: WARMUP_MINUTES + activityMinutes + CHECK_MINUTES,
      };
    });
  return { lessons: built, extras: acts.filter((a) => !used.has(a.n)) };
}

// ---------------------------------------------------------------------------------------------------------------
// What is inside an activity (teacher preview) and its answer key
// ---------------------------------------------------------------------------------------------------------------

const optionText = (o) => (typeof o === "string" ? o : str(o?.label) || str(o?.text));

/**
 * A short teacher preview of an activity's actual content: `{ count, lines: [{label, text}], read }`. `read` is the
 * passage a teacher reads aloud (dictogloss) or shows (read_annotate, cloze), when there is one.
 */
export function previewOf(activity) {
  const p = activity?.payload || {};
  const lines = [];
  const add = (label, text) => {
    const t = str(text);
    if (t) lines.push({ label, text: t });
  };
  let count = "";
  let read = "";
  switch (activity?.kind) {
    case "match": {
      const pairs = arr(p.pairs);
      count = `${pairs.length} pairs`;
      for (const x of pairs.slice(0, 3)) add(str(x.l), str(x.r));
      break;
    }
    case "word_sort": {
      const cats = arr(p.categories);
      const items = arr(p.items);
      count = `${items.length} cards, ${cats.length} groups`;
      cats.forEach((c, i) =>
        add(
          str(c.name),
          items
            .filter((it) => it.cat === i)
            .slice(0, 3)
            .map((it) => str(it.text))
            .join(", "),
        ),
      );
      break;
    }
    case "clue_game": {
      const cards = arr(p.cards);
      count = `${cards.length} mystery words`;
      if (cards[0]) add("First clue", arr(cards[0].clues)[0]);
      add("Words", cards.map((c) => str(c.term)).join(", "));
      break;
    }
    case "cloze": {
      const answers = arr(p.answers);
      count = `${answers.length} gaps`;
      read = str(p.text).replace(/\{\d+\}/g, "____");
      add("Word bank", arr(p.bank).join(", "));
      break;
    }
    case "unscramble": {
      const items = arr(p.items);
      count = `${items.length} sentences`;
      if (items[0]) add("Example", arr(items[0].parts).join(" "));
      break;
    }
    case "dictogloss": {
      count = `${arr(p.checks).length} ideas to rebuild`;
      read = str(p.text);
      add("Key words", arr(p.key_words).join(", "));
      add("Rebuild frame", blankify(p.frame));
      break;
    }
    case "info_gap": {
      count = "Partner A and Partner B cards";
      add("Goal", p.goal);
      add(str(p.a?.title) || "Partner A", `needs ${arr(p.a?.needs).join(", ")}`);
      add(str(p.b?.title) || "Partner B", `needs ${arr(p.b?.needs).join(", ")}`);
      break;
    }
    case "error_analysis": {
      const items = arr(p.items);
      count = `${items.length} mistakes to fix`;
      if (items[0]) add("Mistake", items[0].wrong);
      break;
    }
    case "sentence_combine": {
      const items = arr(p.items);
      count = `${items.length} pairs to join`;
      if (items[0]) {
        add("Join", arr(items[0].sentences).join(" + "));
        add("With", items[0].connector);
      }
      break;
    }
    case "quiz": {
      const items = arr(p.items);
      count = `${items.length} questions`;
      if (items[0]) add("First question", items[0].q);
      break;
    }
    case "talk_cards": {
      const cards = arr(p.cards);
      count = `${cards.length} talk cards`;
      for (const c of cards.slice(0, 2)) add(clip(c.prompt, 90), blankify(c.starter));
      break;
    }
    case "write_scaffold": {
      const parts = arr(p.structure);
      count = `${parts.length}-part paragraph`;
      add("Prompt", p.prompt);
      add("Parts", parts.map((s) => str(s.part)).join(" → "));
      break;
    }
    case "sequence": {
      const steps = arr(p.steps);
      count = `${steps.length} steps`;
      add("Order", p.title);
      add("Signal words", arr(p.signals).join(", "));
      break;
    }
    case "read_annotate": {
      const qs = arr(p.questions);
      count = `${arr(p.marks).length} things to mark, ${qs.length} questions`;
      read = str(p.text);
      for (const m of arr(p.marks)) add(str(m.label), m.instruction);
      break;
    }
    case "listen_and_show": {
      const items = arr(p.items);
      count = `${items.length} items to hear`;
      if (items[0]) add("Students hear", items[0].say);
      break;
    }
    default:
      break;
  }
  return { count, lines, read };
}

/** The answer key of one activity: an ordered list of `{ q, a }`, or [] for open-ended activities (talk, writing). */
export function answerKeyOf(activity) {
  const p = activity?.payload || {};
  const out = [];
  const push = (q, a) => {
    if (str(a)) out.push({ q: str(q), a: str(a) });
  };
  switch (activity?.kind) {
    case "match":
      for (const x of arr(p.pairs)) push(x.l, x.r);
      break;
    case "word_sort": {
      const cats = arr(p.categories);
      cats.forEach((c, i) =>
        push(
          c.name,
          arr(p.items)
            .filter((it) => it.cat === i)
            .map((it) => str(it.text))
            .join(", "),
        ),
      );
      break;
    }
    case "clue_game":
      for (const c of arr(p.cards)) push(arr(c.clues).join(" / "), c.term);
      break;
    case "cloze":
      arr(p.answers).forEach((a, i) => push(`Gap ${i + 1}`, a));
      break;
    case "unscramble":
      arr(p.items).forEach((it, i) => push(`Sentence ${i + 1}`, arr(it.parts).join(" ")));
      break;
    case "sequence":
      push(p.title, arr(p.steps).map((s, i) => `${i + 1}. ${str(s)}`).join("  "));
      break;
    case "sentence_combine":
      for (const it of arr(p.items)) push(arr(it.sentences).join(" + "), `${it.model} (one way)`);
      break;
    case "error_analysis":
      for (const it of arr(p.items)) push(it.wrong, optionText(arr(it.options)[it.answer]));
      break;
    case "quiz":
      for (const it of arr(p.items)) push(it.q, optionText(arr(it.options)[it.answer]));
      break;
    case "read_annotate":
      for (const m of arr(p.marks)) push(`Mark: ${str(m.label)}`, arr(m.targets).join("; "));
      for (const it of arr(p.questions)) push(it.q, optionText(arr(it.options)[it.answer]));
      break;
    case "info_gap":
      for (const side of ["a", "b"])
        for (const f of arr(p[side]?.has)) push(f.k, f.v);
      break;
    case "dictogloss":
      for (const c of arr(p.checks)) push("Retelling includes", c);
      break;
    case "listen_and_show":
      for (const it of arr(p.items)) push(it.say, optionText(arr(it.options)[it.answer]));
      break;
    case "write_scaffold":
      push("Model paragraph", p.model);
      break;
    default:
      break;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Unit summary and printable materials
// ---------------------------------------------------------------------------------------------------------------

/** The parts of the kit a teacher can print, in the order they appear. `teacher: true` parts are never for students. */
export const PRINT_PARTS = Object.freeze([
  { id: "plans", name: "Lesson plans", note: "One page per lesson: steps, timing, what to say and listen for.", teacher: true },
  { id: "words", name: "Word wall cards", note: "Picture cue, meaning, example and Spanish for every key word." },
  { id: "frames", name: "Sentence frame card", note: "Starter, Core and Stretch frames on one card, plus the model sentence." },
  { id: "partners", name: "Partner cards", note: "Cut-apart A/B fact cards and talk cards for device-free partner work." },
  { id: "exit", name: "Exit tickets", note: "Two per page, with the frame and writing lines." },
  { id: "key", name: "Answer key", note: "Every right answer in the unit, activity by activity.", teacher: true },
  { id: "notes", name: "Teacher notes", note: "Goals, the common mix-up and how to redirect it, first-language tips.", teacher: true },
]);

/** The few facts a teacher reads before teaching: goals, mix-up, first-language notes, connectors. */
export function teacherNotes(studio) {
  return {
    canDo: {
      content: str(studio?.can_do?.content),
      language: str(studio?.can_do?.language),
    },
    question: str(studio?.essential_question),
    misconception: {
      pattern: str(studio?.misconception?.pattern),
      redirect: str(studio?.misconception?.redirect),
    },
    watchouts: arr(studio?.watchouts)
      .map((w) => ({ group: str(w.group), issue: str(w.issue), fix: str(w.fix) }))
      .filter((w) => w.issue),
    connectors: arr(studio?.connectors).map(str).filter(Boolean),
  };
}

/** Word wall cards, one per authored vocabulary term. */
export function wordCards(studio) {
  return arr(studio?.vocab)
    .map((v) => ({
      term: str(v.term),
      icon: str(v.icon),
      pos: str(v.pos),
      def: str(v.def),
      example: str(v.example),
      nonexample: str(v.nonexample),
      es: str(v.es),
      esNote: str(v.es_note),
      cue: str(v.cue),
      family: arr(v.family).map(str).filter(Boolean),
    }))
    .filter((v) => v.term);
}

/** The three-level frame card: authored frames by level, connectors and the model sentence. */
export function frameCard(studio) {
  const frames = studio?.frames || {};
  return {
    question: str(studio?.essential_question),
    levels: LEVELS.map((l) => ({ id: l.id, name: l.name, frames: arr(frames[l.id]).map(str).filter(Boolean) })).filter(
      (l) => l.frames.length,
    ),
    connectors: arr(studio?.connectors).map(str).filter(Boolean),
    mentor: str(studio?.mentor?.text),
  };
}

/** Device-free partner material: every info-gap (A/B fact cards) and talk-card set in the unit. */
export function partnerMaterials(studio) {
  const acts = numberedActivities(studio);
  return {
    gaps: acts
      .filter((a) => a.kind === "info_gap")
      .map((a) => ({
        n: a.n,
        title: a.title,
        goal: str(a.payload.goal),
        sides: ["a", "b"].map((s) => ({
          title: str(a.payload[s]?.title) || (s === "a" ? "Partner A" : "Partner B"),
          has: arr(a.payload[s]?.has).map((f) => ({ k: str(f.k), v: str(f.v) })),
          needs: arr(a.payload[s]?.needs).map(str),
        })),
        ask: arr(a.payload.ask_frames).map(str),
        tell: arr(a.payload.tell_frames).map(str),
      })),
    talk: acts
      .filter((a) => a.kind === "talk_cards")
      .map((a) => ({
        n: a.n,
        title: a.title,
        roles: { a: str(a.payload.roles?.a), b: str(a.payload.roles?.b) },
        cards: arr(a.payload.cards).map((c) => ({
          prompt: str(c.prompt),
          starter: str(c.starter),
          followUp: str(c.follow_up),
        })),
        moves: arr(a.payload.moves).map((m) => ({ label: str(m.label), stem: str(m.stem) })),
      })),
  };
}

/** Counts a teacher sees at a glance on the unit header. */
export function unitAtAGlance(studio) {
  const acts = numberedActivities(studio);
  const minutes = acts.reduce((n, a) => n + a.minutes, 0);
  const domains = [...new Set(acts.map((a) => a.domain))];
  const keyed = acts.filter((a) => answerKeyOf(a).length).length;
  return {
    activities: acts.length,
    minutes,
    words: arr(studio?.vocab).length,
    domains,
    keyed,
    paper: acts.filter((a) => KIND_INFO[a.kind]?.device === "paper").length,
  };
}
