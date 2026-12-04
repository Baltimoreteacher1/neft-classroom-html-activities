// Grade 1 starters, set two: sight words, taking away within 20, and telling your day in order for English learners.

import {
  bank,
  choice,
  directions,
  hear,
  match,
  multi,
  order,
  passage,
  sort,
  starter,
  talk,
  words,
} from "./parts.js";

export const MORE_1 = [
  starter({
    id: "1-sight-words",
    grade: "1",
    topic: "phonics",
    art: "👀",
    minutes: 10,
    does: ["hear", "fill", "order", "choose", "match"],
    title: "Words We Know by Sight",
    description:
      "Read and spell the, said, was, you and they, then use them to finish and build sentences.",
    objective: "I can read and use the sight words the, said, was, you and they.",
    standards: ["RF.1.3g", "L.1.2d"],
    blocks: [
      directions("d1", "Some words do not sound the way they are spelled. We learn them by sight."),
      hear(
        "a1",
        "Hear the sight words",
        "These words are tricky. The. Said. Was. You. They. Look at each word and say it with me.",
      ),
      bank(
        "q1",
        "Pick the sight word that finishes each sentence.",
        "I [[said]] hello. · [[The]] dog ran fast. · [[You]] are my friend. · It [[was]] fun.",
        {
          hint: "Read the whole sentence. Which word makes it sound right?",
          explanation: "I said hello. The dog ran fast. You are my friend. It was fun.",
          skill: "sight words",
        },
      ),
      order(
        "q2",
        "Put the words in order to make a sentence.",
        ["The", "dog", "was", "big."],
        {
          hint: "A sentence starts with a capital letter and ends with a period.",
          explanation: "The sentence is: The dog was big.",
          skill: "build sentences",
        },
      ),
      choice(
        "q3",
        "Which sentence is spelled right?",
        ["Mom sed hello.", "Mom said hello.", "Mom sayd hello."],
        "Mom said hello.",
        {
          hint: "Said is a tricky word. It has ai in the middle.",
          explanation: "Said is spelled s-a-i-d, even though it sounds like sed.",
          skill: "sight words",
        },
      ),
      multi(
        "q4",
        "Tap every sight word from our list.",
        ["the", "cat", "was", "sit", "they"],
        ["the", "was", "they"],
        {
          hint: "Our list is: the, said, was, you, they.",
          explanation: "The, was and they are on our list. Cat and sit are words you can sound out.",
          skill: "sight words",
        },
      ),
      match(
        "q5",
        "Match each word to the sentence it finishes.",
        [
          ["was", "It ___ a sunny day."],
          ["they", "___ like to play."],
          ["said", "Mom ___ it is time."],
          ["you", "I see ___ ."],
        ],
        {
          hint: "Say each sentence with the word in the blank.",
          explanation: "It was a sunny day. They like to play. Mom said it is time. I see you.",
          skill: "sight words in sentences",
        },
      ),
    ],
    teacher:
      "K-2 starter: sight words. Have children tap the word and say it, then read each finished sentence aloud. Add the class's own sight words by customizing the activity.",
  }),
  starter({
    id: "1-take-away-20",
    grade: "1",
    topic: "math",
    art: "➖",
    minutes: 12,
    does: ["hear", "choose", "match", "sort"],
    title: "Take Away Within 20",
    description:
      "Solve take-away problems and stories within 20, match problems to answers and sort small and big answers.",
    objective: "I can subtract within 20 and tell how many are left.",
    standards: ["1.OA.C.6", "1.OA.A.1"],
    template: "explore-practice",
    blocks: [
      directions("d1", "When we take away, some go away. We count how many are left."),
      hear(
        "a1",
        "Hear about taking away",
        "Start with a group. Take some away. Count what is left. Nine take away four leaves five.",
      ),
      choice("q1", "9 − 4 = ?", ["3", "5", "6"], "5", {
        hint: "Start at 9 and count back 4: eight, seven, six, five.",
        explanation: "9 take away 4 is 5.",
        skill: "subtract within 20",
      }),
      choice("q2", "12 − 2 = ?", ["9", "10", "11"], "10", {
        hint: "Count back 2 from 12.",
        explanation: "12 take away 2 is 10.",
        skill: "subtract within 20",
      }),
      choice(
        "q3",
        "🍪 Mia has 7 cookies. She eats 3. How many are left?",
        ["3", "4", "10"],
        "4",
        {
          hint: "She eats some, so there are fewer. Take 3 away from 7.",
          explanation: "7 − 3 = 4. Mia has 4 cookies left.",
          skill: "take-away story",
        },
      ),
      match(
        "q4",
        "Match each take-away problem to its answer.",
        [
          ["8 − 3", "5"],
          ["10 − 4", "6"],
          ["15 − 5", "10"],
          ["14 − 2", "12"],
        ],
        {
          hint: "Count back from the first number.",
          explanation: "8 − 3 = 5, 10 − 4 = 6, 15 − 5 = 10 and 14 − 2 = 12.",
          skill: "subtract within 20",
        },
      ),
      sort(
        "q5",
        "Sort each problem by its answer: 5 or less, or more than 5.",
        [
          ["small", "5 or less"],
          ["big", "More than 5"],
        ],
        [
          ["9 − 7", "small"],
          ["10 − 6", "small"],
          ["8 − 3", "small"],
          ["12 − 4", "big"],
          ["15 − 5", "big"],
          ["11 − 3", "big"],
        ],
        {
          hint: "Solve the problem first, then decide which group it goes in.",
          explanation: "9 − 7 = 2, 10 − 6 = 4 and 8 − 3 = 5. 12 − 4 = 8, 15 − 5 = 10 and 11 − 3 = 8.",
          skill: "compare answers",
        },
      ),
    ],
    teacher:
      "K-2 starter: subtraction within 20. Give children counters or a ten frame to take away by hand. Ask how counting back and thinking of the missing part get the same answer.",
  }),
  starter({
    id: "1-my-day-in-order",
    grade: "1",
    topic: "oral",
    art: "🌞",
    minutes: 12,
    does: ["hear", "order", "choose", "match", "talk"],
    title: "My Day: First, Next, Last",
    description:
      "Listen to a story about a day, put the events in order, learn sequence words and tell your own morning.",
    objective: "I can tell what happens first, next and last, and tell about my day.",
    standards: ["SL.1.4", "RL.1.2", "L.1.6"],
    spanish: true,
    blocks: [
      directions("d1", "Listen to Sam's morning. Then put what happens in order."),
      hear(
        "a1",
        "Hear Sam's morning",
        "First, Sam wakes up. Next, Sam eats breakfast. Then, Sam walks to school. Last, Sam reads a book with Mom.",
      ),
      passage(
        "p1",
        "Sam's morning",
        "First, Sam wakes up. Next, Sam eats breakfast. Then, Sam walks to school. Last, Sam reads a book with Mom.",
      ),
      words("w1", [
        ["first", "It is the beginning.", "primero", "First, I wake up."],
        ["next", "It comes after.", "después", "Next, I eat breakfast."],
        ["then", "It comes after that.", "luego", "Then, I go to school."],
        ["last", "It is the end.", "al final", "Last, I go to bed."],
      ]),
      order(
        "q1",
        "Put Sam's morning in order.",
        ["⏰ Sam wakes up.", "🥣 Sam eats breakfast.", "🚶 Sam walks to school.", "📖 Sam reads with Mom."],
        {
          hint: "Listen for first, next, then and last.",
          explanation: "First Sam wakes up, next eats, then walks to school and last reads with Mom.",
          skill: "sequence",
        },
      ),
      choice(
        "q2",
        "What does Sam do after breakfast?",
        ["🚶 walks to school", "⏰ wakes up", "📖 reads a book"],
        "🚶 walks to school",
        {
          hint: "After breakfast is the next thing in the story.",
          explanation: "After breakfast, Sam walks to school.",
          skill: "retell details",
        },
      ),
      match(
        "q3",
        "Match each word to what it tells us.",
        [
          ["first", "It is the beginning."],
          ["next", "It comes after."],
          ["last", "It is the end."],
        ],
        {
          hint: "Think about where each word goes in a story.",
          explanation: "First is the beginning, next comes after, and last is the end.",
          skill: "sequence words",
        },
      ),
      choice(
        "q4",
        "Which sentence uses a sequence word?",
        ["First, I brush my teeth.", "I like my teeth.", "My teeth are white."],
        "First, I brush my teeth.",
        {
          hint: "Look for first, next, then or last.",
          explanation: "The sentence with First tells the order of things.",
          skill: "sequence words",
        },
      ),
      talk("q5", "Tell your partner two things you do in the morning.", {
        frame: "First, I ___. Next, I ___.",
        hint: "Think of your morning. What do you do first?",
        sample: "First, I brush my teeth. Next, I eat breakfast.",
        rubric: ["Says two things", "Uses first and next", "Tells them in the order they happen"],
      }),
    ],
    teacher:
      "K-2 starter for English learners (WIDA-aligned original practice; not official WIDA material). Read the story twice before the questions. Spanish words appear on the word cards. Listen to the partner talk and note who uses first and next. The talk answer is never auto-graded.",
  }),
];
