// Sentence Frame Builder content (teacher-tools/sentence-frames/frames-data.js): the one table of language
// functions, WIDA-style bands, frames and function words. All frames are original wording.
// Slots: {topic} = the topic name, {w1} and {w2} = the first two topic words. "____" is a blank the student fills.
// Slots sit only after a preposition or at the start of a plural-safe frame, never after "a/an/this/each" and
// never before "is/has/does", so inserted words cannot cause article or agreement errors (checked in the tests).

export const BANDS = [
  {
    id: "1-2",
    label: "Levels 1-2",
    names: "Entering and Emerging",
    canDo:
      "Students answer with words, short phrases, or one simple sentence, with pictures, gestures, and a model to copy.",
    tip: "Say each frame aloud and have students repeat it. Pair it with a picture or a real object. Accept a pointed answer or one word first, then build up to the frame.",
  },
  {
    id: "3-4",
    label: "Levels 3-4",
    names: "Developing and Expanding",
    canDo:
      "Students connect ideas in a few sentences and use common connectors, with a frame to start from.",
    tip: "Model one frame with a think-aloud, then have partners say it before they write. Ask for one more detail with because or and.",
  },
  {
    id: "5-6",
    label: "Levels 5-6",
    names: "Bridging and Reaching",
    canDo:
      "Students build multi-clause sentences with precise vocabulary and support their ideas, using frames as a prompt for structure.",
    tip: "Offer the frames as options, not requirements. Ask students to combine two frames or swap in a more precise word from the bank.",
  },
];

export const FUNCTIONS = [
  {
    id: "describe",
    label: "Describe",
    ask: "Say what something looks, feels, or is like.",
    bands: {
      "1-2": {
        frames: [
          "This is ____.",
          "It is ____.",
          "It has ____.",
          "I see ____.",
          "I see ____ and ____.",
        ],
        words: ["big", "small", "long", "round", "hot", "cold", "soft", "hard", "has", "is"],
      },
      "3-4": {
        frames: [
          "The ____ is ____ and ____.",
          "It looks ____ and feels ____.",
          "One thing I notice about {topic} is ____.",
          "It is ____ because ____.",
          "I can see ____ in the picture. It is ____.",
        ],
        words: ["looks", "feels", "sounds", "because", "and", "but", "also", "usually", "notice"],
      },
      "5-6": {
        frames: [
          "When I look closely at {topic}, I notice that ____, which shows ____.",
          "One important feature of {topic} is ____, and another is ____.",
          "Although it appears ____, it is actually ____.",
          "The most noticeable detail is ____, so ____.",
        ],
        words: [
          "appears",
          "resembles",
          "whereas",
          "in addition",
          "notably",
          "characteristic",
          "closely",
          "actually",
        ],
      },
    },
  },
  {
    id: "compare",
    label: "Compare",
    ask: "Say how two things are alike and different.",
    bands: {
      "1-2": {
        frames: [
          "____ and ____ are the same.",
          "____ is big. ____ is small.",
          "This is ____. That is ____.",
          "Same: ____. Different: ____.",
        ],
        words: ["same", "different", "big", "small", "this", "that", "and", "not"],
      },
      "3-4": {
        frames: [
          "{w1} and {w2} are alike because ____.",
          "____ is different from ____ because ____.",
          "____ is ____ than ____.",
          "Both ____ and ____ have ____, but ____ has ____.",
          "One difference between {w1} and {w2} is ____.",
        ],
        words: ["alike", "different", "both", "but", "than", "more", "less", "however", "also"],
      },
      "5-6": {
        frames: [
          "Although ____ and ____ both ____, they differ in that ____.",
          "While ____ is ____, ____ is ____.",
          "Compared to ____, ____ is much more ____ because ____.",
          "The key similarity between {w1} and {w2} is ____; however, ____.",
        ],
        words: [
          "whereas",
          "while",
          "although",
          "in contrast",
          "similarly",
          "compared to",
          "unlike",
          "likewise",
        ],
      },
    },
  },
  {
    id: "explain",
    label: "Explain why (cause)",
    ask: "Give a reason or say what causes something.",
    bands: {
      "1-2": {
        frames: [
          "Because ____.",
          "The reason is ____.",
          "This is because ____.",
          "I think ____ because ____.",
        ],
        words: ["because", "why", "so", "reason", "think", "and"],
      },
      "3-4": {
        frames: [
          "____ happens because ____.",
          "Because ____, ____.",
          "____, so ____.",
          "One reason for this is ____.",
          "First ____. That is why ____.",
        ],
        words: ["because", "so", "since", "that is why", "reason", "cause", "result", "then"],
      },
      "5-6": {
        frames: [
          "____ occurs as a result of ____.",
          "Since ____, it follows that ____.",
          "The main cause of ____ is ____, which leads to ____.",
          "If ____, then ____ because ____.",
        ],
        words: [
          "as a result",
          "therefore",
          "consequently",
          "due to",
          "leads to",
          "since",
          "contributes to",
          "factor",
        ],
      },
    },
  },
  {
    id: "sequence",
    label: "Sequence",
    ask: "Put steps or events in order.",
    bands: {
      "1-2": {
        frames: ["First, ____.", "Next, ____.", "Then, ____.", "Last, ____."],
        words: ["first", "next", "then", "last", "now", "after"],
      },
      "3-4": {
        frames: [
          "First, ____. Next, ____. Finally, ____.",
          "Before ____, we ____.",
          "After ____, ____.",
          "The first step is ____. The next step is ____.",
          "At the end, ____.",
        ],
        words: ["first", "next", "then", "after", "before", "finally", "while", "later", "step"],
      },
      "5-6": {
        frames: [
          "Initially, ____; subsequently, ____; eventually, ____.",
          "Once ____ has happened, ____.",
          "Prior to ____, it is necessary to ____.",
          "The process begins when ____ and ends when ____.",
        ],
        words: [
          "initially",
          "subsequently",
          "meanwhile",
          "eventually",
          "prior to",
          "once",
          "following",
          "ultimately",
        ],
      },
    },
  },
  {
    id: "retell",
    label: "Retell",
    ask: "Tell back a story, text, or event.",
    bands: {
      "1-2": {
        frames: [
          "The story is about ____.",
          "I read about ____.",
          "Who: ____.",
          "At the end, ____.",
        ],
        words: ["story", "who", "where", "what", "end", "was", "said"],
      },
      "3-4": {
        frames: [
          "In the beginning, ____. In the middle, ____. At the end, ____.",
          "The main character is ____. The problem is ____.",
          "First, ____ happened. Then, ____.",
          "The story takes place in ____.",
          "The problem was solved when ____.",
        ],
        words: [
          "character",
          "setting",
          "problem",
          "solution",
          "beginning",
          "middle",
          "end",
          "then",
          "finally",
        ],
      },
      "5-6": {
        frames: [
          "The main conflict is ____, and it is resolved when ____.",
          "The author shows that ____ by describing ____.",
          "Throughout the text, ____ changes from ____ to ____.",
          "The turning point comes when ____, which causes ____.",
        ],
        words: [
          "conflict",
          "resolution",
          "theme",
          "turning point",
          "author",
          "reveals",
          "develops",
          "central idea",
        ],
      },
    },
  },
  {
    id: "opinion",
    label: "Give an opinion and justify",
    ask: "Say what you think and give a reason.",
    bands: {
      "1-2": {
        frames: ["I like ____.", "I do not like ____.", "I think ____.", "Yes, ____. No, ____."],
        words: ["like", "think", "yes", "no", "good", "bad", "because"],
      },
      "3-4": {
        frames: [
          "I think ____ because ____.",
          "I agree with ____ because ____.",
          "In my opinion, ____ is ____ because ____.",
          "I disagree because ____.",
          "One reason is ____. Another reason is ____.",
        ],
        words: [
          "think",
          "agree",
          "disagree",
          "opinion",
          "because",
          "reason",
          "also",
          "for example",
        ],
      },
      "5-6": {
        frames: [
          "I believe that ____ because the evidence shows ____.",
          "Although some people think ____, I maintain that ____ because ____.",
          "The strongest reason for my position is ____, since ____.",
          "I partly agree with ____, but I would add ____.",
        ],
        words: [
          "believe",
          "evidence",
          "although",
          "maintain",
          "position",
          "perspective",
          "for instance",
          "in contrast",
        ],
      },
    },
  },
  {
    id: "question",
    label: "Ask questions",
    ask: "Ask for information, a reason, or more detail.",
    bands: {
      "1-2": {
        frames: ["What is ____?", "Who is ____?", "Where is ____?", "Is it ____?", "Can I ____?"],
        words: ["what", "who", "where", "when", "is", "can", "do"],
      },
      "3-4": {
        frames: [
          "What happens when ____?",
          "Why does ____ ____?",
          "How can we ____?",
          "What is the difference between {w1} and {w2}?",
          "Can you tell me more about {topic}?",
        ],
        words: ["what", "why", "how", "when", "which", "happens", "difference", "more"],
      },
      "5-6": {
        frames: [
          "What would happen if ____?",
          "How does ____ affect ____?",
          "What evidence supports the idea that ____?",
          "What is the relationship between {w1} and {w2}?",
        ],
        words: [
          "would",
          "affect",
          "evidence",
          "relationship",
          "to what extent",
          "suppose",
          "imply",
          "support",
        ],
      },
    },
  },
  {
    id: "predict",
    label: "Predict",
    ask: "Say what will happen next, and why.",
    bands: {
      "1-2": {
        frames: ["I think ____.", "Maybe ____.", "It will ____.", "Next, ____."],
        words: ["think", "maybe", "will", "next", "yes", "no"],
      },
      "3-4": {
        frames: [
          "I predict that ____ will ____ because ____.",
          "I think ____ will happen next because ____.",
          "If ____, then ____.",
          "Maybe ____ will ____.",
        ],
        words: ["predict", "think", "will", "maybe", "if", "then", "because", "next"],
      },
      "5-6": {
        frames: [
          "Based on ____, I predict that ____.",
          "If ____ continues, it is likely that ____.",
          "I anticipate that ____, given that ____.",
          "One possible outcome is ____; another is ____.",
        ],
        words: [
          "predict",
          "anticipate",
          "likely",
          "probably",
          "based on",
          "outcome",
          "given that",
          "suggests",
        ],
      },
    },
  },
];

export const LAYOUTS = [
  {
    id: "strips",
    label: "Sentence strips",
    note: "One frame per strip. Cut along the dashed lines.",
  },
  {
    id: "card",
    label: "Desk card",
    note: "Frames and word bank on one page. Cut in half for two cards.",
  },
  { id: "poster", label: "Wall poster", note: "Large type for a bulletin board or projector." },
];

export const EXAMPLE = {
  fn: "compare",
  band: "3-4",
  topic: "Water and ice",
  words: "water, ice, melts, freezes, liquid, solid",
};
