// Short classroom rubrics for quick evidence collection (pure data, no DOM).
//
// These are CLASSROOM INDICATORS written for this studio. They are not WIDA rubrics, they do not reproduce
// WIDA descriptors, and a score on them is never an ACCESS score, level or scale score. They describe what a
// teacher can see in one piece of student work or talk, on a 1-4 scale where 4 means "more fully in place".
// Each rubric has 3-4 criteria and takes about a minute or less to score. `domain: null` means the rubric
// fits any domain and the teacher picks the domain when recording the entry.
//
// Shape: { id, title, domain, kind, kluFocus, criteria: [{ id, label, descriptors: { 1, 2, 3, 4 } }], minutesToScore }

const rubric = (id, title, domain, kind, kluFocus, minutesToScore, criteria) =>
  Object.freeze({
    id,
    title,
    domain,
    kind,
    kluFocus,
    minutesToScore,
    criteria: Object.freeze(
      criteria.map(([cid, label, d1, d2, d3, d4]) =>
        Object.freeze({
          id: cid,
          label,
          descriptors: Object.freeze({ 1: d1, 2: d2, 3: d3, 4: d4 }),
        }),
      ),
    ),
  });

export const RUBRICS = Object.freeze([
  rubric(
    "write-because-but-so",
    "Writing: sentences with because, but, so",
    "Writing",
    "writing",
    "Explain",
    1,
    [
      [
        "connect",
        "Connects ideas",
        "Writes single ideas with no connecting word.",
        "Tries a connecting word; the link is unclear or the word does not fit.",
        "Uses because, but or so correctly in most sentences.",
        "Uses because, but and so correctly and chooses the one that fits the meaning.",
      ],
      [
        "sentence",
        "Complete sentences",
        "Mostly words or phrases.",
        "Some complete sentences; others are missing a part.",
        "Most sentences are complete and readable.",
        "Sentences are complete, varied in length and easy to follow.",
      ],
      [
        "words",
        "Words for the topic",
        "Few topic words, or they are used by copying.",
        "Some topic words; a few are used in ways that blur the meaning.",
        "Topic words are used accurately.",
        "Topic words are accurate and some are the student's own choices.",
      ],
    ],
  ),
  rubric(
    "write-evidence-explanation",
    "Writing: explanation with evidence",
    "Writing",
    "writing",
    "Explain",
    3,
    [
      [
        "claim",
        "Says what they think",
        "No clear claim.",
        "A claim is present but vague.",
        "A clear claim that answers the question.",
        "A clear, specific claim that answers the question.",
      ],
      [
        "evidence",
        "Uses evidence",
        "No evidence, or evidence unrelated to the claim.",
        "Evidence is named but not tied to the text or investigation.",
        "Evidence from the text or investigation supports the claim.",
        "Evidence is specific, accurate and well chosen.",
      ],
      [
        "reason",
        "Explains the link",
        "No explanation of how the evidence fits.",
        "A short link, such as 'this shows it'.",
        "Explains how the evidence supports the claim.",
        "Explains the link in the student's own words and extends the idea.",
      ],
      [
        "precision",
        "Precise words",
        "Everyday or repeated words only.",
        "Some content words; some used loosely.",
        "Content words are mostly accurate.",
        "Content words are accurate and varied.",
      ],
    ],
  ),
  rubric(
    "speak-oral-rehearsal",
    "Speaking: oral rehearsal before writing",
    "Speaking",
    "speaking",
    "Narrate",
    2,
    [
      [
        "ideas",
        "Has ideas ready",
        "Needs prompting to start.",
        "Starts with prompting; ideas are thin.",
        "Shares ideas that are ready to write.",
        "Shares organized ideas and adds detail when asked.",
      ],
      [
        "language",
        "Uses taught language",
        "Little of the taught language used.",
        "Uses some frames or words with prompting.",
        "Uses taught frames and words in most turns.",
        "Uses taught language and adapts it to new content.",
      ],
      [
        "clear",
        "Partner can follow",
        "Partner often cannot follow.",
        "Partner follows with questions.",
        "Partner follows most of it.",
        "Partner follows easily and can retell it.",
      ],
    ],
  ),
  rubric(
    "discuss-build-on-ideas",
    "Speaking: academic discussion turns",
    "Speaking",
    "discussion",
    "Argue",
    2,
    [
      [
        "turns",
        "Takes turns",
        "Waits to be called on, or talks over others.",
        "Takes a turn when invited.",
        "Takes turns and invites others.",
        "Keeps the exchange balanced and brings others in.",
      ],
      [
        "build",
        "Builds on others' ideas",
        "Does not refer to what was said.",
        "Repeats a partner's words.",
        "Connects own idea to a partner's idea.",
        "Agrees, disagrees or extends with a reason.",
      ],
      [
        "reason",
        "Gives a reason",
        "States an idea with no reason.",
        "A reason is hinted at.",
        "Gives a reason for an idea.",
        "Gives a reason and an example or evidence.",
      ],
    ],
  ),
  rubric("vocab-in-context", "Vocabulary in context", "Reading", "reading", "Inform", 1, [
    [
      "meaning",
      "Works out the meaning",
      "Skips the word.",
      "Guesses without using the surrounding text.",
      "Uses context clues to explain the meaning.",
      "Uses context clues and checks the guess against the text.",
    ],
    [
      "use",
      "Uses the word",
      "Does not use the word.",
      "Uses the word with the wrong meaning or form.",
      "Uses the word correctly in a sentence.",
      "Uses the word correctly in more than one setting.",
    ],
    [
      "related",
      "Connects to other words",
      "No connections made.",
      "Names a related word when prompted.",
      "Names related words or a word family.",
      "Explains how related words differ in meaning.",
    ],
  ]),
  rubric(
    "read-text-evidence",
    "Reading: comprehension with text evidence",
    "Reading",
    "reading",
    "Inform",
    3,
    [
      [
        "main",
        "Main idea",
        "Cannot say what the text is about.",
        "Names a topic but not the main idea.",
        "States the main idea.",
        "States the main idea and how details build it.",
      ],
      [
        "find",
        "Finds evidence",
        "Points to no part of the text.",
        "Points to the text with help.",
        "Finds a detail that answers the question.",
        "Finds the strongest detail and says why.",
      ],
      [
        "explain",
        "Explains the evidence",
        "No explanation.",
        "Repeats the text word for word.",
        "Explains the evidence in own words.",
        "Explains and connects it to another part of the text.",
      ],
    ],
  ),
  rubric("listen-key-details", "Listening for key details", "Listening", "listening", "Inform", 2, [
    [
      "details",
      "Catches key details",
      "Catches few details.",
      "Catches some details.",
      "Catches most key details.",
      "Catches key details and tells them from minor ones.",
    ],
    [
      "order",
      "Follows the order or links",
      "Order of ideas is unclear.",
      "Follows with a visual or a re-listen.",
      "Follows the order of ideas.",
      "Follows order and cause and effect.",
    ],
    [
      "respond",
      "Responds accurately",
      "Response does not match what was said.",
      "Response is partly accurate.",
      "Response is accurate.",
      "Response is accurate and adds a related idea.",
    ],
  ]),
  rubric("language-objective", "Language objective performance", null, "objective", null, 2, [
    [
      "task",
      "Meets the task",
      "Task is not attempted or is off topic.",
      "Task is partly met.",
      "Task is met.",
      "Task is met with detail beyond what was asked.",
    ],
    [
      "target",
      "Uses the target language",
      "Target language not used.",
      "Target language used with prompting.",
      "Target language used on their own.",
      "Target language used accurately and flexibly.",
    ],
    [
      "meaning",
      "Message is clear",
      "Message is hard to understand.",
      "Message is understood with effort.",
      "Message is clear.",
      "Message is clear and well organized.",
    ],
  ]),
  rubric("independent-attempt", "Independent task attempt", null, "independent", null, 2, [
    [
      "start",
      "Starts on their own",
      "Waits for help before starting.",
      "Starts after a reminder.",
      "Starts on their own.",
      "Starts on their own and plans a next step.",
    ],
    [
      "tools",
      "Uses what was taught",
      "Does not use classroom resources or taught language.",
      "Uses a resource when pointed to it.",
      "Uses taught language or a resource unprompted.",
      "Chooses the resource that fits the task.",
    ],
    [
      "finish",
      "Completes the task",
      "Little is completed.",
      "About half is completed.",
      "Most is completed.",
      "All is completed, with a check or revision.",
    ],
  ]),
  rubric("revision-after-feedback", "Revision after feedback", null, "objective", null, 2, [
    [
      "understand",
      "Understands the feedback",
      "Cannot say what the feedback means.",
      "Restates the feedback without acting on it.",
      "Says what to change.",
      "Says what to change and why.",
    ],
    [
      "change",
      "Makes the change",
      "No change made.",
      "A change is made but misses the feedback.",
      "Makes the change the feedback asked for.",
      "Makes the change and applies it elsewhere.",
    ],
    [
      "better",
      "The message improves",
      "The message is the same or less clear.",
      "The message is slightly clearer.",
      "The message is clearer than the first attempt.",
      "The message is clearly stronger on the target point.",
    ],
  ]),
]);

export const RUBRIC_IDS = Object.freeze(RUBRICS.map((r) => r.id));
const BY_ID = new Map(RUBRICS.map((r) => [r.id, r]));

export const rubricById = (id) => BY_ID.get(id) || null;
export const criterionIds = (rubricId) => (BY_ID.get(rubricId)?.criteria || []).map((c) => c.id);
export const SCORE_WORDS = Object.freeze({
  1: "Beginning to show",
  2: "Showing with support",
  3: "Showing",
  4: "Showing fully",
});
