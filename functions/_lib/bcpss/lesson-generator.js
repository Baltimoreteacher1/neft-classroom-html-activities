// Builds a unit's language lessons from the real curriculum sequence. Pure and deterministic.
//
//   row     db/seeds/bcpss/v2/curriculum-map.mjs      which published lesson, question, week, objective or standard
//   record  db/seeds/bcpss/v2/lesson-content/<unit>   the written language content for that row
//
// Every activity comes from the record, so a lesson on "Count On to Add" practises the language of counting on.
// Record shape and writing rules: db/seeds/bcpss/v2/LESSON_CONTENT_BRIEF.md.

import { termSlug } from "../../../bcpss-teachers/bcpss-term-match.js";
import { LESSON_WORD_TIERS } from "../../../db/seeds/bcpss/v2/lesson-word-tiers.mjs";
import { TERMS } from "../../../db/seeds/bcpss/v2/terms.mjs";
import { WORD_PICTURES } from "../../../db/seeds/bcpss/v2/word-pictures.mjs";
import { clueWithout, hasPicture, namesWord } from "../../../shared/bcpss/word-clues.js";
import * as B from "./lesson-builders.js";

const q = (t) => `“${t}”`;
const bare = (s) =>
  String(s)
    .trim()
    .replace(/[.!?]+$/, "");
const lc1 = (s) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const SUBJ = { ELA: "ELA", Math: "Math", Science: "Science", "Social Studies": "SocialStudies" };
const band = (g) => (["K", "1", "2"].includes(String(g)) ? "K-2" : Number(g) <= 5 ? "3-5" : "6-8");
const FIXED_MIN = { warm_up: 4, input: 5, notice: 5, interact: 6, produce: 5, check: 3 };

/** What students do with language: the record names one of these as `fn`. */
export const FUNCTIONS = {
  name: {
    klu: "Inform",
    text: "name and label ideas",
    forms: ["It is ___.", "This is called ___."],
  },
  describe: {
    klu: "Inform",
    text: "describe with exact details",
    forms: ["It has ___.", "It looks like ___ because ___."],
  },
  sequence: {
    klu: "Inform",
    text: "tell steps or events in order",
    forms: ["First, ___.", "Next, ___.", "Finally, ___."],
  },
  retell: {
    klu: "Narrate",
    text: "retell what happens in order",
    forms: ["At first, ___.", "Then ___."],
  },
  compare: {
    klu: "Explain",
    text: "compare two ideas",
    forms: ["Both ___.", "___, but ___.", "___ is ___ than ___."],
  },
  explain: {
    klu: "Explain",
    text: "explain how or why",
    forms: ["___ because ___.", "___, so ___."],
  },
  justify: {
    klu: "Argue",
    text: "support a claim with a reason",
    forms: ["I know ___ because ___.", "The evidence is ___."],
  },
  ask: {
    klu: "Inform",
    text: "ask and answer questions",
    forms: ["What ___?", "Why ___?", "How do you know ___?"],
  },
};

const cap = (s, max = 215) => {
  if (s.length <= max) return s;
  const cut = s
    .slice(0, max - 2)
    .replace(/\s+\S*$/, "")
    .replace(/[\s,;:(]+$/, "");
  const open = (cut.match(/“/g) || []).length > (cut.match(/”/g) || []).length;
  return `${cut}…${open ? "”" : ""}`;
};
const snip = (s, n) => {
  const w = bare(s).split(/\s+/);
  return w.length > n ? `${w.slice(0, n).join(" ")}…` : w.join(" ");
};

const KIND_LABEL = {
  lesson: (r) => `Lesson ${r.ref}`,
  question: (r) => `Focusing Question ${r.ref.slice(2)}`,
  week: (r) => `Week ${r.ref}`,
  objective: (r) => r.ref,
  standard: (r) => r.ref,
};

/** The curriculum lesson a language lesson goes with, in words: program, number and title. */
export function coreLessonLabel(map, row) {
  const part = row.parts > 1 ? ` (part ${row.part} of ${row.parts})` : "";
  return `${map.program}, ${KIND_LABEL[map.kind](row)}${row.title ? `: ${row.title}` : ""}${part}`;
}

/**
 * The curriculum title is the lesson title, with the number teachers know ("Compare Numbers (3-6)"). Rows with no title
 * of their own, rows split into parts, and titles the curriculum uses twice in a unit get a written title instead.
 */
const mapTitle = (map, row) => {
  if (map.kind === "question" || map.kind === "standard" || row.parts > 1) return null;
  if (map.lessons.filter((r) => r.title === row.title).length > 1) return null;
  const title =
    row.ref.includes("-") && map.kind === "lesson" ? `${row.title} (${row.ref})` : row.title;
  return title.length >= 4 && title.length <= 70 ? title : null;
};
export const needsTitle = (map, row) => mapTitle(map, row) === null;

// A word a lesson introduces on its own takes its tier from, in order: the authored per-unit map (lesson-word-tiers.mjs), the
// shared term bank's tier, then tier 3 (the lesson's own new word).
const BANK_TIER = new Map(TERMS.map((t) => [t.id, t.tier]));
export const bankTierOf = (term) => BANK_TIER.get(termSlug(term));

const AUTHORED_TIER = new Map(
  Object.entries(LESSON_WORD_TIERS).flatMap(([unitId, byTier]) =>
    Object.entries(byTier).flatMap(([tier, words]) =>
      words.map((w) => [`${unitId}:${termSlug(w)}`, Number(tier)]),
    ),
  ),
);
export const ownTierOf = (unitId, term) =>
  AUTHORED_TIER.get(`${unitId}:${termSlug(term)}`) ?? bankTierOf(term) ?? 3;

/** A record word is either a term from the unit's own cards or [term, pos, def, example, es, cognate, icon, cue]. */
export function resolveWord(unitId, studio, w) {
  if (typeof w === "string") {
    const v = studio.vocab.find((x) => x.term.toLowerCase() === w.toLowerCase());
    if (!v) throw new Error(`word "${w}" is not one of the unit's word cards`);
    return {
      ...v,
      icon: v.icon || WORD_PICTURES[v.term.toLowerCase()] || "",
      cognate: B.cognateStatusOf(v),
      own: false,
    };
  }
  const [term, pos, def, example, es, cognate, icon, cue] = w;
  return {
    term,
    pos,
    def,
    example,
    es,
    cognate,
    icon,
    cue,
    tier: ownTierOf(unitId, term),
    own: true,
  };
}

const COGNATE_WHY = {
  true: (v) => `${q(v.term)} and ${q(v.es)} look or sound alike and mean the same thing.`,
  partial: (v) => `Part of ${q(v.term)} looks like ${q(v.es)}, and they mean the same thing.`,
  false_friend: (v) =>
    `The Spanish word for ${q(v.term)} here is ${q(v.es)}. A look-alike word means something else.`,
  none: (v) => `${q(v.term)} is ${q(v.es)} in Spanish. The two words do not look alike.`,
};
const note = (v) => v.es_note || COGNATE_WHY[v.cognate](v);

/** Right answer first in the record; the position shown is shuffled the same way every time. */
const place = (right, wrong, seed) => {
  const options = B.pick([right, ...wrong], seed, 3);
  return { options, answer: options.indexOf(right) };
};

const support = (l1_2, l3_4, l5_6) => ({ l1_2, l3_4, l5_6 });

const TALK_JOBS = [
  { icon: "💡", label: "Tell what it means", frame: "I think “[word]” means ___." },
  { icon: "🔎", label: "Give an example", frame: "One example of “[word]” is ___." },
  { icon: "❓", label: "Ask a question with it", frame: "What ___ “[word]” ___?" },
  { icon: "🔗", label: "Link it to today's lesson", frame: "We use “[word]” today because ___." },
  { icon: "↔️", label: "Say what it is not", frame: "“[word]” is not ___ because ___." },
  { icon: "🎭", label: "Act it out and name it", frame: "I am showing “[word].” Look at my ___." },
];

/** The partner activity, built from whichever shape fits this lesson's content. */
function interactFor(rec, id, words, lessonTitle) {
  const d = rec.do;
  const base = { grouping: "Partners", minutes: 6, materials: [] };
  if (d.sort) {
    const items = d.sort.flatMap(([, list], cat) => list.map((text) => ({ text, cat })));
    const names = d.sort.map(([name]) => name);
    return {
      ...base,
      kind: "word_sort",
      domain: "Vocabulary",
      title: "Sort and Say Why",
      mission: cap(
        `Sort ${items.length} cards into ${names.map(q).join(", ")}. Start with ${q(items[0].text)}.`,
      ),
      tip: "Ask for the reason after each card: “Why does it go there?”",
      support: support(
        "Say the card, put it in a group, and say the group name.",
        `Say “I put ___ here because ___.”`,
        "Sort every card, then make one new card for each group and explain it.",
      ),
      payload: {
        categories: names.map((name) => ({ name })),
        items: B.pick(items, `${id}:sort`, items.length),
      },
    };
  }
  if (d.steps)
    return {
      ...base,
      kind: "sequence",
      domain: "Reading",
      title: "Put It in Order",
      mission: cap(
        `Put ${d.steps.length} steps in order for ${q(lessonTitle)}, then tell your partner the whole thing: ${lc1(bare(d.title))}.`,
      ),
      tip: "Have partners read the finished order aloud and listen for the signal words.",
      support: support(
        "Find the first step and the last step, then fill in the middle.",
        "Order the steps and say each one with its signal word.",
        "Order the steps, then explain why two of them cannot trade places.",
      ),
      payload: {
        title: d.title,
        steps: d.steps,
        signals: ["First", "Next", "Then", "After that", "Finally"].slice(
          0,
          Math.max(3, Math.min(5, d.steps.length)),
        ),
      },
    };
  if (d.fix) {
    const items = d.fix.map(([wrong, right, b, c, why], i) => ({
      wrong,
      ...place(right, [b, c], `${id}:fix${i}`),
      why,
    }));
    return {
      ...base,
      kind: "error_analysis",
      domain: "Writing",
      title: "Find It and Fix It",
      mission: cap(
        `Each sentence has a mistake. Start with ${q(snip(items[0].wrong, 14))}, pick the best fix, and say why it works.`,
      ),
      tip: "Ask what the student in the sentence was thinking before you ask for the fix.",
      support: support(
        "Listen to the sentence and point to the part that is not right.",
        "Pick the fix and say why one other choice does not work.",
        "Pick the fix, then write a new sentence with the same mistake for a partner.",
      ),
      payload: { items },
    };
  }
  if (d.build) {
    const items = d.build.map(([word, parts, meaning]) => ({ word, parts, meaning }));
    return { ...B.morphLab(items, "Word Part Lab"), ...base };
  }
  if (d.match)
    return {
      ...base,
      kind: "match",
      domain: "Vocabulary",
      title: "Match the Pairs",
      mission: cap(
        `Match ${d.match.length} pairs, starting with ${q(d.match[0][0])}, and say each pair in a sentence.`,
      ),
      tip: "Partners take turns: one reads the left side, the other finds the match.",
      support: support(
        "Match the two pairs you know best first.",
        "Match every pair and say one sentence for each.",
        "Match every pair, then explain which two were easy to mix up.",
      ),
      payload: {
        left_label: d.labels[0],
        right_label: d.labels[1],
        pairs: d.match.map(([l, r]) => ({ l, r })),
      },
    };
  return {
    ...base,
    kind: "talk_cards",
    domain: "Speaking",
    title: "Talk It Through",
    mission: cap(`Take turns with the cards. Start with ${q(d.talk[0][0])}`),
    tip: `Listen for ${q(words[0].term)} and for a reason after “because.”`,
    support: support(
      "Point to a word card and finish the sentence starter.",
      "Answer with the starter and add a reason.",
      "Answer, then ask your partner a question about their reason.",
    ),
    payload: {
      roles: { a: "Speaker", b: "Listener" },
      cards: d.talk.map(([prompt, starter, follow_up]) => ({ prompt, starter, follow_up })),
      moves: [
        { label: "Ask for more", stem: "Can you say more about ___?" },
        { label: "Ask why", stem: "Why do you think ___?" },
        { label: "Add on", stem: "I want to add that ___." },
      ],
    },
  };
}

function buildLesson({ unit, studio, map, row, rec, seq, before, last }) {
  const id = `${unit.id}-l${String(seq).padStart(2, "0")}`;
  const fn = FUNCTIONS[rec.fn];
  const words = rec.words.map((w) => resolveWord(unit.id, studio, w));
  const fresh = new Set(words.map((w) => w.term.toLowerCase()));
  const review = before.filter((w) => !fresh.has(w.term.toLowerCase())).slice(0, 2);
  const pool = [...words, ...review];
  const [t1, t2] = words.map((w) => w.term);
  const chunks = rec.model.split("|").map((s) => s.trim());
  const mentor = { text: chunks.join(" "), chunks: B.labelChunks(chunks) };
  const [question, frame, answer] = rec.say;
  const canDo = `I can ${rec.goal}.`;
  const lessonTitle = mapTitle(map, row) || rec.t;

  // Neighbouring lessons never play the same way: the opening, the listening game, the sentence work and the speaking task
  // change on different counts, around the partner task the content calls for.
  const deal = [...words, ...before.filter((w) => !fresh.has(w.term.toLowerCase()))].slice(0, 6);
  const secret = seq % 2 === 0 && deal.length >= 4;
  const reveal = seq % 2 === 1;
  const river = seq % 3 === 1;
  const written = seq % 3 === 0 || last;
  const dice = seq % 3 === 2 && !last;

  const flash = B.flashRetrieval(
    pool.map((v) => ({
      prompt: `Which word means: ${lc1(bare(v.def))}?`,
      answer: v.term,
      icon: v.icon,
      def: v.def,
      example: v.example,
    })),
    review.length ? "Words from Last Time and Today" : "Today's Words",
  );
  flash.mission = cap(
    `${review.length ? `Remember ${q(review[0].term)}? ` : ""}Meet ${words.map((v) => q(v.term)).join(", ")}. Say each answer aloud, then flip the card to check.`,
  );

  const game = B.secretWord(
    {
      words: deal.map((v) => ({ term: v.term, icon: v.icon, def: v.def, example: v.example })),
      starters: [
        "It is something that ___.",
        "You can see it when ___.",
        "It is like ___, but ___.",
      ],
    },
    "Secret Word",
  );
  game.mission = cap(
    `Describe a secret word without saying it. Your partner finds it on the board. These words help you ${rec.goal}.`,
  );
  const warm = secret ? game : flash;

  const clues = words.map((v, i) => {
    const others = pool.filter((x) => x.term !== v.term).map((x) => x.term);
    const extra = studio.vocab.map((x) => x.term).filter((t) => !pool.some((x) => x.term === t));
    const wrong = B.pick(others, `${id}:hear${i}`, 2);
    return {
      say: `Listen for the word. It means ${lc1(bare(v.def))}.`,
      ...place(v.term, [...wrong, ...extra].slice(0, 2), `${id}:hear-at${i}`),
      why: `${q(v.term)} fits. ${v.example}`,
    };
  });
  const listen = B.listenAndShow(clues, "Listen and Tap", t1);
  listen.mission = cap(
    `Listen to ${clues.length} clues and tap the word each one describes. Listen for today's idea: ${rec.goal}.`,
  );

  const hidden = B.pictureReveal(
    {
      rounds: words.map((v) => ({
        term: v.term,
        icon: v.icon,
        clues: [
          clueWithout(v.term, v.example),
          clueWithout(v.term, `It means ${lc1(bare(v.def))}.`),
          clueWithout(v.term, v.cue),
        ].filter(Boolean),
        say: v.example,
      })),
      extra: [
        ...pool.filter((v) => !words.includes(v)).map((v) => v.term),
        ...B.pick(
          studio.vocab
            .map((v) => v.term)
            .filter((x) => !pool.some((v) => v.term.toLowerCase() === x.toLowerCase())),
          `${id}:bank`,
          3,
        ),
      ].slice(0, 3),
    },
    "What Is Hiding?",
  );
  // The directions stay off the goal here: it often names one of the hidden words. Use the lesson title (or unit title) only when it does not name one either.
  const grade = String(unit.grade) === "K" ? "Kindergarten" : `Grade ${unit.grade}`;
  const leaksHidden = (text) => words.some((v) => namesWord(v.term, text));
  const safeLabel = !leaksHidden(lessonTitle)
    ? `the lesson ${q(lessonTitle)}`
    : unit.title && !leaksHidden(unit.title)
      ? `the unit ${q(unit.title)}`
      : `${q(`${grade} ${unit.subject}, Unit ${unit.unit_number}, Lesson ${seq}`)}`;
  hidden.mission = cap(
    `Play a clue, watch tiles open, and name ${words.length} hidden words for ${safeLabel}.`,
  );
  const pictured = words.every((v) => hasPicture(v.icon));
  const input =
    reveal && pictured && hidden.payload.rounds.every((r) => r.clues.length >= 2) ? hidden : listen;

  const ask = `Which part tells you about ${q(t1)}?`;
  const crossing = B.sentenceBridge(mentor, "Sentence Bridge", ask);
  crossing.mission = cap(
    `Put ${mentor.chunks.length} planks in order so the walker can cross. Then change one plank and cross on your own sentence. Your goal: ${rec.goal}.`,
  );
  const xray = B.sentenceXray(mentor, "Sentence X-Ray", ask);
  const notice = river ? crossing : xray;
  xray.mission = cap(
    `Look inside this sentence: ${q(snip(mentor.text, 16))} Put the parts back in order and name each job.`,
  );

  const interact = interactFor(rec, id, words, lessonTitle);

  const checklist = [
    `I used the word ${q(t1)}.`,
    "I answered the question that was asked.",
    "I gave a reason or an example.",
  ];
  const produce = written
    ? B.paragraphBuilder(
        {
          klu: fn.klu,
          slots: [
            { label: "Answer", frame },
            { label: "Reason", frame: "I know this because ___." },
            { label: "Example", frame: "For example, ___." },
          ],
          connectors: ["because", "for example"],
          checklist,
          model: answer,
        },
        "Build Your Answer",
      )
    : dice
      ? B.talkDice(
          {
            words: pool.map((v) => ({ term: v.term, icon: v.icon })),
            jobs: TALK_JOBS,
            question,
            frame,
            model: answer,
          },
          "Roll and Talk",
        )
      : B.speakAndRecord({ prompt: question, frame, model: answer, checklist }, "Say It, Hear It");
  produce.mission = cap(
    written
      ? `Write an answer: ${question}`
      : dice
        ? `Roll a word and a job, and say a new sentence each time. Then answer: ${question}`
        : `Answer out loud, record it, and listen back: ${question}`,
  );

  const check = B.exitCheck(
    rec.check.map(([ask, right, b, c, why], i) => ({
      q: ask,
      ...place(right, [b, c], `${id}:exit${i}`),
      why,
    })),
    canDo,
    "Show What You Know",
  );
  check.mission = cap(`Answer ${rec.check.length} questions, then rate your goal: ${canDo}`);

  const arc = Object.entries({ warm_up: warm, input, notice, interact, produce, check }).map(
    ([step, activity]) => ({ step, minutes: FIXED_MIN[step], activity }),
  );

  const point = B.pointAndSay(
    words.map((v) => ({ term: v.term, icon: v.icon, cue: v.cue, say: v.example, es: v.es })),
    "Point and Say",
  );
  point.mission = cap(
    `Point to each picture clue and say the word: ${words.map((v) => q(v.term)).join(", ")}.`,
  );
  const act = B.tprCards(
    rec.act.map((command) => ({ command, icon: "👉" })),
    "Act It Out",
  );
  act.mission = cap(`Listen and do it. The first one is ${q(bare(rec.act[0]))}.`);
  const bridge = B.homeLanguageBridge(
    words.map((v) => ({ term: v.term, es: v.es, note: note(v) })),
    "Home Language Bridge",
  );
  bridge.mission = cap(
    `Say ${words.map((v) => q(v.term)).join(", ")} in English and in your home language. Tell a partner what you notice.`,
  );
  const newcomer = [point, act, bridge];
  if (seq % 2 === 0 && pool.length >= 4) {
    const cog = B.cognateDetective(
      pool.map((v) => ({
        term: v.term,
        es: v.es,
        status: v.cognate === "partial" ? "true" : v.cognate,
        why: note(v),
      })),
      "Cognate Detective",
    );
    cog.mission = cap(
      `Do ${q(pool[0].term)} and ${q(pool[0].es)} look alike? Sort ${pool.length} word pairs to find out. You need these words to ${rec.goal}.`,
    );
    newcomer.push(cog);
  }

  const bank = [...new Set([...pool.map((v) => v.term), "because", "so", "for example"])];
  const finale = last ? B.escapeLocksFor(studio, seq) : [];
  const writeMore = {
    kind: "write_scaffold",
    domain: "Writing",
    title: "Write One More",
    mission: cap(`Make up your own example and write about it. Your goal: ${rec.goal}.`),
    grouping: "Solo",
    minutes: 8,
    tip: "The model shows one good answer; students should use a new example of their own.",
    materials: [],
    support: support(
      "Draw your example first, then label it with two words from the bank.",
      "Write two sentences and join them with a word from the bank.",
      "Write a short paragraph with a reason and an example of your own.",
    ),
    payload: {
      prompt: `${question} Use a new example of your own.`,
      structure: [
        { part: "Answer", frame },
        { part: "Reason", frame: "I know this because ___." },
        { part: "Example", frame: "For example, ___." },
      ],
      word_bank: bank,
      checklist,
      model: answer,
    },
  };
  const riddle = {
    ...writeMore,
    title: "Stump Your Partner",
    grouping: "Partners",
    mission: cap(
      `Write a riddle for one word from this lesson, such as ${q(t2)} or ${q(words[2].term)}. Read it aloud. Can your partner guess the word?`,
    ),
    tip: "A good riddle gives true clues and never says the word. If the partner cannot guess, the writer adds a clue.",
    support: support(
      "Draw your clue and say one sentence about it.",
      "Write two clues and end with “What is it?”",
      "Write three clues that go from hard to easy, so your partner needs the last one.",
    ),
    payload: {
      prompt: `Pick a word from the bank, such as ${q(t2)} or ${q(words[2].term)}. Write clues for it, but do not write the word.`,
      structure: [
        { part: "First clue", frame: "I am ___." },
        { part: "Second clue", frame: "You can see or use me when ___." },
        { part: "Question", frame: "What am I?" },
      ],
      word_bank: pool.map((v) => v.term),
      checklist: ["My clues are true.", "I did not write the word.", "I asked a partner to guess."],
      model: `Here is a clue for a word in this lesson. It means: ${B.stripEnd(words[0].def)}. What is it? (Answer: ${t1})`,
    },
  };
  const parts = B.wordPartItems([...words, ...review, ...B.rotate(studio.vocab, seq)]).map(
    ({ base: _base, ...it }) => it,
  );
  const extra =
    seq % 3 === 0 && parts.length >= 3
      ? { ...B.morphLab(parts, "Word Part Lab") }
      : seq % 2
        ? writeMore
        : riddle;
  const extension =
    finale.length >= 5
      ? B.missionEscape(
          {
            locks: finale,
            certificate: {
              title: `${grade} ${unit.subject} Language Explorer Certificate`,
              badge: `${unit.subject} ${fn.klu} Explorer`,
              can_do: [studio.can_do.content, studio.can_do.language, canDo],
            },
          },
          "Unit Finale: Mission Escape",
        )
      : extra;

  return {
    id,
    unit_id: unit.id,
    version: 1,
    sequence: seq,
    source: "draft_standards_based",
    title: lessonTitle,
    core_lesson_ref: { label: coreLessonLabel(map, row), source: "curriculum_map" },
    big_question: { text: question, frame },
    content_objective: `Students will ${rec.goal}.`,
    language_objective: {
      klu: fn.klu,
      function: fn.text,
      forms: fn.forms,
      by_level: {
        l1_2: `I can ${rec.goal}. I use a word bank and a sentence frame.`,
        l3_4: `I can ${rec.goal}. I write two linked sentences with ${q(t1)} and ${q(t2)}.`,
        l5_6: `I can ${rec.goal}. I give a reason and explain it with an example of my own.`,
      },
    },
    standards: map.kind === "standard" ? [row.ref] : unit.core_standards || [],
    wida: {
      framework: "2020",
      language_expectation: `${SUBJ[unit.subject]}.${band(unit.grade)}.${fn.klu}.Expressive`,
      pld_targets: ["discourse", "sentence", "word"],
    },
    vocab: pool.map((v) => ({
      term: v.term,
      tier: v.tier,
      new_or_review: review.includes(v) ? "review" : "new",
      ...(v.own
        ? {
            card: {
              term: v.term,
              pos: v.pos,
              def: v.def,
              example: v.example,
              es: v.es,
              cognate: v.cognate,
              review_status: "machine",
            },
          }
        : {}),
    })),
    mentor_sentence: mentor,
    arc,
    newcomer_path: newcomer,
    extension,
    exit_check: check,
    teacher_card: {
      minutes: Object.values(FIXED_MIN).reduce((n, m) => n + m, 0),
      materials: ["Whiteboards or sticky notes", "Device with sound for each pair"],
      listen_for: [
        `Students use ${q(t1)} and ${q(t2)} correctly.`,
        `Students can ${rec.goal}.`,
        "Students give a reason, not only an answer.",
      ],
      watchouts: [rec.watch],
      differentiation: {
        ...interact.support,
        newcomer:
          "Use Point and Say, Act It Out and the Home Language Bridge; accept pointing, drawing and home-language answers.",
      },
    },
    media: { images: [], audio: [] },
    review: { pedagogy: "pending", language_qa: "pending", translation: {} },
  };
}

/**
 * One lesson per curriculum row. A null record means a hand-written lesson fills that row.
 * @param {{unit: object, studio: object, map: object, records: Array<object|null>}} input
 * @returns {Array<object|null>}
 */
export function generateLessons({ unit, studio, map, records }) {
  if (records.length !== map.lessons.length)
    throw new Error(
      `${unit.id}: ${records.length} lesson records for ${map.lessons.length} curriculum rows`,
    );
  let before = [];
  return map.lessons.map((row, i) => {
    const rec = records[i];
    if (!rec) {
      before = [];
      return null;
    }
    if (rec.ref !== row.ref)
      throw new Error(`${unit.id} row ${i + 1}: record is for ${rec.ref}, map has ${row.ref}`);
    const last = i === map.lessons.length - 1;
    const lesson = buildLesson({ unit, studio, map, row, rec, seq: i + 1, before, last });
    before = rec.words.map((w) => resolveWord(unit.id, studio, w));
    return lesson;
  });
}
