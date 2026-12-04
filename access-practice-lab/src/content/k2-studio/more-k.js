// Kindergarten starters, set two: letters and their pictures, flat shapes, and feeling words for English learners.
// Same rules as grade-k.js: every choice a child taps carries a picture, and every question can be heard.

import {
  choice,
  directions,
  hear,
  match,
  multi,
  order,
  sort,
  starter,
  talk,
  words,
} from "./parts.js";

export const MORE_K = [
  starter({
    id: "k-letters-pictures",
    grade: "K",
    topic: "phonics",
    art: "🔤",
    minutes: 10,
    does: ["hear", "match", "sort", "choose", "order"],
    title: "Letters and Their Pictures",
    description:
      "Match letters to pictures, sort by first sound and put the first letters of the alphabet in order.",
    objective: "I can match letters to the first sound of a picture and say the ABC order.",
    standards: ["RF.K.1d", "RF.K.3a"],
    blocks: [
      directions("d1", "Every picture starts with a sound. A letter spells that sound."),
      hear(
        "a1",
        "Hear the letters",
        "A says a, like apple. B says b, like bear. C says k, like cat. D says d, like dog.",
      ),
      match(
        "q1",
        "Match each letter to a picture that starts with it.",
        [
          ["🔤 Aa", "🍎 apple"],
          ["🔤 Bb", "🐻 bear"],
          ["🔤 Cc", "🐱 cat"],
          ["🔤 Dd", "🐶 dog"],
        ],
        {
          hint: "Say the picture word slowly. What sound do you hear first?",
          explanation: "Apple starts with A, bear with B, cat with C and dog with D.",
          skill: "letter sounds",
        },
      ),
      choice(
        "q2",
        "Which picture starts with the sound b?",
        ["🐻 bear", "🐱 cat", "🐶 dog"],
        "🐻 bear",
        {
          hint: "Say b, b, bear.",
          explanation: "Bear starts with the sound b.",
          skill: "beginning sounds",
        },
      ),
      sort(
        "q3",
        "Sort the pictures: do they start with b or d?",
        [
          ["b", "🐻 Bb"],
          ["d", "🐶 Dd"],
        ],
        [
          ["🐻 bear", "b"],
          ["🏀 ball", "b"],
          ["🍌 banana", "b"],
          ["🐶 dog", "d"],
          ["🦆 duck", "d"],
          ["🚪 door", "d"],
        ],
        {
          hint: "Say the word and listen to the first sound.",
          explanation: "Bear, ball and banana start with b. Dog, duck and door start with d.",
          skill: "beginning sounds",
        },
      ),
      multi(
        "q4",
        "Tap every picture that starts with the sound a.",
        ["🍎 apple", "🐜 ant", "🐟 fish", "🐊 alligator"],
        ["🍎 apple", "🐜 ant", "🐊 alligator"],
        {
          hint: "Say each word. Does it start with a?",
          explanation: "Apple, ant and alligator start with a. Fish starts with f.",
          skill: "beginning sounds",
        },
      ),
      order(
        "q5",
        "Put the letters in ABC order.",
        ["🔤 A", "🔤 B", "🔤 C", "🔤 D"],
        {
          hint: "Sing the ABC song. Which letter comes first?",
          explanation: "The order is A, B, C, D.",
          skill: "alphabet order",
        },
      ),
    ],
    teacher:
      "K-2 starter: letters and first sounds. Sing the alphabet song before question 5. The letter cards carry a picture mark so no child has to read a bare letter alone; point to the letter as you say its name.",
  }),
  starter({
    id: "k-find-shapes",
    grade: "K",
    topic: "math",
    art: "🔺",
    minutes: 10,
    does: ["hear", "choose", "sort", "match"],
    title: "Find the Shapes",
    description:
      "Name circles, squares, triangles and rectangles, sort round things from things with corners and count sides.",
    objective: "I can name flat shapes and find them in things around me.",
    standards: ["K.G.A.2", "K.G.A.1"],
    template: "explore-practice",
    blocks: [
      directions("d1", "Shapes are all around us. Look at the sides and the corners."),
      hear(
        "a1",
        "Hear the shapes",
        "A circle is round. A square has four sides that are the same. A triangle has three sides. A rectangle has four sides.",
      ),
      choice(
        "q1",
        "Which shape is a circle?",
        ["🔴 circle", "🟦 square", "🔺 triangle"],
        "🔴 circle",
        {
          hint: "A circle is round, with no corners.",
          explanation: "The circle is round. The square and triangle have corners.",
          skill: "name shapes",
        },
      ),
      sort(
        "q2",
        "Sort the pictures: round things and things with corners.",
        [
          ["round", "⚪ Round, no corners"],
          ["corners", "🔷 Has corners"],
        ],
        [
          ["⚽ ball", "round"],
          ["🕐 clock", "round"],
          ["🍪 cookie", "round"],
          ["📘 book", "corners"],
          ["🎲 dice", "corners"],
          ["🚩 flag", "corners"],
        ],
        {
          hint: "Run your finger around the edge. Do you feel a corner?",
          explanation: "The ball, clock and cookie are round. The book, dice and flag have corners.",
          skill: "describe shapes",
        },
      ),
      match(
        "q3",
        "Match each shape to a thing you can see.",
        [
          ["🔴 circle", "🕐 clock"],
          ["🔺 triangle", "🍕 pizza slice"],
          ["▬ rectangle", "🚪 door"],
        ],
        {
          hint: "Which thing has the same outline as the shape?",
          explanation: "A clock is a circle, a pizza slice is a triangle and a door is a rectangle.",
          skill: "shapes in the world",
        },
      ),
      choice("q4", "How many sides does a 🔺 triangle have?", ["2", "3", "4"], "3", {
        hint: "Touch each side and count: one, two, ...",
        explanation: "A triangle has 3 sides.",
        skill: "count sides",
      }),
      multi(
        "q5",
        "Tap every picture that is a circle.",
        ["🔴 red circle", "🟡 yellow circle", "🟦 blue square", "🔺 red triangle"],
        ["🔴 red circle", "🟡 yellow circle"],
        {
          hint: "Look for the round ones.",
          explanation: "The red and yellow ones are circles. The blue square and red triangle have corners.",
          skill: "name shapes",
        },
      ),
    ],
    teacher:
      "K-2 starter: flat shapes. After the activity, hold up real objects (a clock, a book, a slice of paper cut as a triangle) and ask children to name the shape and one thing about it.",
  }),
  starter({
    id: "k-how-do-you-feel",
    grade: "K",
    topic: "oral",
    art: "😊",
    minutes: 12,
    does: ["hear", "choose", "match", "sort", "talk"],
    title: "How Do You Feel?",
    description:
      "Learn feeling words, match feelings to what happens, sort good and not-good feelings and tell how you feel.",
    objective: "I can name how I feel and say why.",
    standards: ["SL.K.4", "SL.K.6", "L.K.5c"],
    spanish: true,
    blocks: [
      directions("d1", "Listen. Look at each face and say the feeling word."),
      hear(
        "a1",
        "Hear the feeling words",
        "Hello! Faces show how we feel. Happy. Sad. Mad. Scared. Tired. Excited. How do you feel today?",
      ),
      words("w1", [
        ["😀 happy", "Happy is a good feeling.", "feliz", "I am happy to see my friend."],
        ["😢 sad", "Sad is when we want to cry.", "triste", "I am sad when my toy breaks."],
        ["😠 mad", "Mad is when we are upset.", "enojado", "I feel mad when someone takes my turn."],
        ["😨 scared", "Scared is when we feel afraid.", "asustado", "I am scared of loud thunder."],
        ["😴 tired", "Tired is when we need to rest.", "cansado", "I am tired at bedtime."],
        ["🤩 excited", "Excited is a big happy feeling.", "emocionado", "I am excited for my party."],
      ]),
      choice("q1", "Which face is sad?", ["😀 happy", "😢 sad", "😴 tired"], "😢 sad", {
        hint: "Look for the tears.",
        explanation: "The face with tears is sad.",
        skill: "feeling words",
      }),
      match(
        "q2",
        "Match each feeling to when it might happen.",
        [
          ["😀 happy", "🎂 It is my birthday."],
          ["😢 sad", "🧸 My toy broke."],
          ["😴 tired", "🌙 It is bedtime."],
        ],
        {
          hint: "Think: how would you feel when that happens?",
          explanation: "Birthdays make us happy, a broken toy makes us sad and bedtime makes us tired.",
          skill: "feelings and reasons",
        },
      ),
      sort(
        "q3",
        "Sort the faces: feelings that feel good and feelings that do not.",
        [
          ["good", "👍 Feels good"],
          ["notgood", "👎 Does not feel good"],
        ],
        [
          ["😀 happy", "good"],
          ["🤩 excited", "good"],
          ["😢 sad", "notgood"],
          ["😠 mad", "notgood"],
          ["😨 scared", "notgood"],
        ],
        {
          hint: "Ask: would I want to feel this way?",
          explanation: "Happy and excited feel good. Sad, mad and scared do not feel good, and that is okay too.",
          skill: "sort into groups",
        },
      ),
      choice(
        "q4",
        "Which one fits? I feel ___ when I am alone in the dark.",
        ["😨 scared", "😀 happy", "🤩 excited"],
        "😨 scared",
        {
          hint: "Think about a dark room.",
          explanation: "Many children feel scared in the dark.",
          skill: "feeling words",
        },
      ),
      talk("q5", "Talk with a partner. Tell how you feel today.", {
        frame: "I feel ___ because ___.",
        hint: "Point to a face first, then say the sentence.",
        sample: "I feel happy because I see my friend.",
        rubric: ["Names a feeling", "Gives a reason", "Says a whole sentence"],
      }),
    ],
    teacher:
      "K-2 starter for English learners (WIDA-aligned original practice; not official WIDA material). Spanish words appear on the word cards; invite children to say the feeling in their home language. Every feeling is welcome: say so when a child names a hard one. The talk answer is never auto-graded.",
  }),
];
