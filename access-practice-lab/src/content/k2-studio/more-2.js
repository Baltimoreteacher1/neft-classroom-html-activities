// Grade 2 starters, set two: compound words, measuring length, and giving an opinion with a reason for English learners.

import {
  bank,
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

export const MORE_2 = [
  starter({
    id: "2-compound-words",
    grade: "2",
    topic: "phonics",
    art: "🌻",
    minutes: 12,
    does: ["hear", "match", "fill", "choose"],
    title: "Two Words Make One: Compound Words",
    description:
      "Join two small words into one compound word, finish compound words and pick them out of a list.",
    objective: "I can read and build compound words from two smaller words.",
    standards: ["RF.2.3", "L.2.4d"],
    blocks: [
      directions("d1", "Two small words can join to make one big word."),
      hear(
        "a1",
        "Hear compound words",
        "Sun and flower make sunflower. Rain and coat make raincoat. Two words join and make a new word.",
      ),
      match(
        "q1",
        "Match the two small words to the compound word they make.",
        [
          ["sun + flower", "🌻 sunflower"],
          ["rain + coat", "🧥 raincoat"],
          ["snow + man", "⛄ snowman"],
          ["butter + fly", "🦋 butterfly"],
        ],
        {
          hint: "Say the two words fast. What new word do you hear?",
          explanation: "Sun + flower = sunflower, rain + coat = raincoat, snow + man = snowman, butter + fly = butterfly.",
          skill: "compound words",
        },
      ),
      bank(
        "q2",
        "Pick the word that finishes each compound word.",
        "🏀 basket[[ball]] · 🌈 rain[[bow]] · 🐟 gold[[fish]]",
        {
          hint: "Say the picture word. What second word do you hear?",
          explanation: "basketball, rainbow, goldfish.",
          skill: "compound words",
        },
      ),
      choice(
        "q3",
        "Which word is a compound word?",
        ["sunny", "bedroom", "bed"],
        "bedroom",
        {
          hint: "A compound word has two smaller words inside it.",
          explanation: "Bedroom is bed + room. Sunny and bed are not made of two words.",
          skill: "compound words",
        },
      ),
      multi(
        "q4",
        "Tap every compound word.",
        ["football", "happy", "cupcake", "table", "bathtub"],
        ["football", "cupcake", "bathtub"],
        {
          hint: "Can you split the word into two words you know?",
          explanation: "Football is foot + ball, cupcake is cup + cake and bathtub is bath + tub.",
          skill: "compound words",
        },
      ),
      choice(
        "q5",
        "Which two words make notebook?",
        ["note + book", "no + book", "not + ebook"],
        "note + book",
        {
          hint: "Say notebook slowly and listen for each part.",
          explanation: "Notebook is note + book.",
          skill: "compound words",
        },
      ),
    ],
    teacher:
      "K-2 starter: compound words. Ask children to find two more compound words in the room (classroom, backpack, bookshelf) and say the two small words inside each one.",
  }),
  starter({
    id: "2-measure-length",
    grade: "2",
    topic: "math",
    art: "📏",
    minutes: 12,
    does: ["hear", "choose", "order", "sort"],
    title: "Longer, Shorter, How Long?",
    description:
      "Compare lengths, put things in order, choose a ruler, find how much longer and pick inches or feet.",
    objective: "I can compare lengths and choose a tool and a unit to measure.",
    standards: ["2.MD.A.1", "2.MD.A.4"],
    template: "explore-practice",
    blocks: [
      directions("d1", "We measure how long things are. A ruler shows inches."),
      hear(
        "a1",
        "Hear about measuring",
        "A ruler measures how long something is. Line up the zero at the start of the object. Small things use inches. Big things use feet.",
      ),
      choice(
        "q1",
        "A pencil is 6 inches long. A crayon is 3 inches long. Which is longer?",
        ["pencil", "crayon", "the same"],
        "pencil",
        {
          hint: "Which number is bigger, 6 or 3?",
          explanation: "The pencil is 6 inches and the crayon is 3 inches, so the pencil is longer.",
          skill: "compare lengths",
        },
      ),
      order(
        "q2",
        "Put the animals in order from shortest to longest.",
        ["🐜 ant", "🐭 mouse", "🐕 dog", "🐋 whale"],
        {
          hint: "Think about how big each animal is.",
          explanation: "An ant is the shortest, then a mouse, then a dog. A whale is the longest.",
          skill: "order by length",
        },
      ),
      choice(
        "q3",
        "Which tool measures how long a book is?",
        ["📏 ruler", "⚖️ scale", "🌡️ thermometer"],
        "📏 ruler",
        {
          hint: "Which tool has inches on it?",
          explanation: "A ruler measures length. A scale measures weight and a thermometer measures heat.",
          skill: "measurement tools",
        },
      ),
      choice(
        "q4",
        "A ribbon is 9 inches long. A string is 4 inches long. How much longer is the ribbon?",
        ["5 inches", "13 inches", "4 inches"],
        "5 inches",
        {
          hint: "Find the difference: take 4 away from 9.",
          explanation: "9 − 4 = 5, so the ribbon is 5 inches longer.",
          skill: "compare lengths",
        },
      ),
      sort(
        "q5",
        "Sort the things: would you measure them in inches or in feet?",
        [
          ["in", "Inches (small things)"],
          ["ft", "Feet (big things)"],
        ],
        [
          ["🖍️ crayon", "in"],
          ["🍪 cookie", "in"],
          ["🚗 toy car", "in"],
          ["🛋️ couch", "ft"],
          ["🚪 door", "ft"],
          ["🛏️ bed", "ft"],
        ],
        {
          hint: "Small things use inches. Big things use feet.",
          explanation: "A crayon, cookie and toy car are small, so inches. A couch, door and bed are big, so feet.",
          skill: "choose a unit",
        },
      ),
    ],
    teacher:
      "K-2 starter: length. Hand out rulers and have children measure three real objects after the activity. Watch for children who start at the 1 instead of the zero or the edge of the ruler.",
  }),
  starter({
    id: "2-opinion-reason",
    grade: "2",
    topic: "oral",
    art: "💭",
    minutes: 15,
    does: ["hear", "choose", "order", "match", "talk"],
    title: "I Think ... Because ...",
    description:
      "Learn opinion words, tell an opinion from a fact, pick a good reason and say your own opinion with a reason.",
    objective: "I can say what I think and give a reason with because.",
    standards: ["SL.2.4", "W.2.1", "L.2.6"],
    spanish: true,
    blocks: [
      directions("d1", "An opinion tells what you think. A reason tells why."),
      hear(
        "a1",
        "Hear an opinion",
        "I think dogs are great because they are friendly. I think means it is my opinion. Because tells my reason.",
      ),
      words("w1", [
        ["opinion", "What you think or feel.", "opinión", "My opinion is that pizza is the best."],
        ["reason", "Why you think it.", "razón", "My reason is that I like cheese."],
        ["because", "A word that gives a reason.", "porque", "I like recess because it is fun."],
        ["agree", "To think the same.", "estar de acuerdo", "I agree with my partner."],
      ]),
      choice(
        "q1",
        "Which sentence is an opinion?",
        ["Pizza is the best lunch.", "Pizza has cheese.", "Pizza is round."],
        "Pizza is the best lunch.",
        {
          hint: "An opinion is what someone thinks. Others may think something different.",
          explanation: "Best lunch is what one person thinks. The other two sentences are facts.",
          skill: "opinion or fact",
        },
      ),
      choice(
        "q2",
        "Which reason fits? I like recess because ___.",
        ["it is fun to play with friends", "it is Tuesday", "I have shoes"],
        "it is fun to play with friends",
        {
          hint: "A good reason tells why you like it.",
          explanation: "Playing with friends is a reason to like recess. The other two do not tell why.",
          skill: "give a reason",
        },
      ),
      order(
        "q3",
        "Put the parts in order to make an opinion with a reason.",
        ["I think", "summer is the best", "because", "it is warm."],
        {
          hint: "Start with I think. The reason comes after because.",
          explanation: "I think summer is the best because it is warm.",
          skill: "opinion sentence",
        },
      ),
      match(
        "q4",
        "Match each opinion to its reason.",
        [
          ["I like dogs", "They are friendly."],
          ["I like books", "They tell stories."],
          ["I like swimming", "It keeps me cool."],
        ],
        {
          hint: "Which reason tells why for that opinion?",
          explanation: "Dogs are friendly, books tell stories and swimming keeps you cool.",
          skill: "opinion and reason",
        },
      ),
      talk("q5", "Tell your partner your favorite food. Say why.", {
        frame: "I think ___ is the best because ___.",
        hint: "Pick your favorite food. Then think: why do you like it?",
        sample: "I think pizza is the best because it is cheesy and hot.",
        rubric: ["States an opinion", "Gives a reason with because", "Says a whole sentence"],
      }),
    ],
    teacher:
      "K-2 starter for English learners (WIDA-aligned original practice; not official WIDA material). Spanish words appear on the word cards. After the talk, have the partner say: I agree or I think something different, because ... The talk answer is never auto-graded.",
  }),
];
