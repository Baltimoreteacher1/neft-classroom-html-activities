// Grades 2–3, math pass: one task per domain in the language of mathematics (comparing votes, reading a clock, adding
// prices, taking away). Built with g23.mjs by tools/build-access-early-content.mjs; fields: see g23.mjs. Talk task
// labels are practice labels, never proficiency levels.

const v = (en, def, es) => [en, def, es];

const listening = {
  goals: {},
  activities: [
    {
      id: "g23-l-c-class-votes",
      level: "C",
      title: "Votes for a Class Pet",
      skill: "Listening to compare numbers in a story",
      dir: [
        "Listen to the story. Tap how many more votes the rabbit got than the turtle.",
        "Escucha el cuento. Toca cuántos votos más tuvo el conejo que la tortuga.",
      ],
      script:
        "Room 4 voted for a class pet. Four children voted for a fish. Seven children voted for a rabbit. Three children voted for a turtle. The rabbit got the most votes. Then the teacher asks about the rabbit and the turtle.",
      q: [
        "How many more votes did the rabbit get than the turtle?",
        "¿Cuántos votos más tuvo el conejo que la tortuga?",
      ],
      options: [
        ["a", "3 more", "🗳️"],
        ["b", "4 more", "🗳️"],
        ["c", "10 more", "🗳️"],
      ],
      answer: "b",
      vocab: [
        v(
          "vote",
          "to choose by saying or marking your pick",
          "votar: elegir diciendo o marcando tu opción",
        ),
        v(
          "difference",
          "how many more or fewer one number is than another",
          "diferencia: cuánto más o menos es un número que otro",
        ),
      ],
      frame: "The rabbit got ___ more votes than the turtle.",
      correct: "Seven minus three is four. The rabbit got 4 more votes than the turtle.",
      distractorFeedback: {
        a: "Three is how many votes the turtle got. Compare 7 and 3.",
        c: "Ten is 7 and 3 put together. How many more means find the difference.",
      },
      hint: "Find the difference between 7 votes and 3 votes.",
      wida: ["Inform: compare two numbers from a spoken story", "Language for Mathematics"],
    },
  ],
};

const reading = {
  goals: {},
  activities: [
    {
      id: "g23-r-b-read-clock",
      level: "B",
      title: "Reading a Clock",
      skill: "Reading a time from a short text",
      dir: ["Read the text. Tap the time on the clock.", "Lee el texto. Toca la hora del reloj."],
      passage: [
        "Mia looks at the clock. Class starts at 3 o'clock.",
        "The short hand points to the 3. The long hand points to the 12.",
        "It is 3 o'clock. Class starts now.",
      ],
      q: ["What time does the clock show?", "¿Qué hora marca el reloj?"],
      options: [
        ["a", "12 o'clock", "🕛"],
        ["b", "3 o'clock", "🕒"],
        ["c", "6 o'clock", "🕕"],
      ],
      answer: "b",
      vocab: [
        v(
          "o'clock",
          "a word for the exact hour on a clock",
          "en punto: palabra para la hora exacta en un reloj",
        ),
        v(
          "hand",
          "the long or short pointer on a clock",
          "manecilla: la aguja larga o corta de un reloj",
        ),
      ],
      frame: "The clock shows ___ o'clock.",
      correct: "The short hand points to 3 and the long hand points to 12. It is 3 o'clock.",
      distractorFeedback: {
        a: "The long hand points to 12, but the short hand tells the hour. Where does it point?",
        c: "The text does not say 6. Find where the short hand points.",
      },
      hint: "The short hand tells the hour. Where does it point?",
      wida: ["Inform: read a time from a short text", "Language for Mathematics"],
    },
  ],
};

const speaking = {
  goals: {},
  activities: [
    {
      id: "g23-s-b-fruit-prices",
      level: "B",
      taskLevel: 3,
      title: "How Much in All?",
      skill: "Adding prices and saying the total",
      scene: "market",
      dir: [
        "Apples cost 2 dollars each. Bananas cost 3 dollars each. Tell how much one apple and one banana cost in all.",
        "Las manzanas cuestan 2 dólares cada una. Los plátanos cuestan 3 dólares cada uno. Di cuánto cuestan en total una manzana y un plátano.",
      ],
      q: [
        "How much do one apple and one banana cost in all?",
        "¿Cuánto cuestan en total una manzana y un plátano?",
      ],
      model: [
        "Maya, age 8",
        "One apple costs 2 dollars and one banana costs 3 dollars. In all they cost 5 dollars.",
      ],
      sayFor: [
        "I told the price of each fruit.",
        "I told how much in all.",
        "I used the words in all.",
      ],
      vocab: [
        v("cost", "the money you pay for something", "costar: el dinero que pagas por algo"),
        v("total", "all of the amounts added together", "total: todas las cantidades sumadas"),
      ],
      frame: "One apple costs ___ and one banana costs ___. In all they cost ___.",
      correct: "You added the prices and told the total.",
      wida: ["Explain: add two prices and tell the total", "Language for Mathematics"],
    },
  ],
};

const writing = {
  goals: {},
  activities: [
    {
      id: "g23-w-c-take-away",
      level: "C",
      title: "Mia's Stickers",
      skill: "Writing the steps to solve a subtraction story",
      dir: [
        "Print your page. Mia had 9 stickers. She gave 4 stickers to a friend. Write the steps to find how many she has left.",
        "Imprime tu página. Mia tenía 9 calcomanías. Le dio 4 calcomanías a una amiga. Escribe los pasos para hallar cuántas le quedan.",
      ],
      q: [
        "How many stickers does Mia have left? Tell how you know.",
        "¿Cuántas calcomanías le quedan a Mia? Di cómo lo sabes.",
      ],
      bank: ["first", "then", "so", "took away", "gave", "left", "9 − 4 = 5"],
      writeFor: [
        "I wrote the number sentence.",
        "I told how many are left.",
        "I used a word like first, then or so.",
      ],
      lines: 5,
      vocab: [
        v(
          "left",
          "what is still there after some are taken away",
          "quedan: lo que sigue ahí después de quitar algunos",
        ),
        v("take away", "to subtract; to make fewer", "quitar: restar; dejar menos"),
      ],
      frame: "First, Mia had ___. Then she gave away ___. So she has ___ left.",
      correct: "Your steps show 9 − 4 = 5 and tell that Mia has 5 stickers left.",
      models: {
        A: "Mia had 9 stickers. She gave 4. She has 5 left.",
        B: "First, Mia had 9 stickers. Then she gave away 4. So she has 5 left.",
        C: "First, Mia had 9 stickers. Then she gave away 4. I took away 4 from 9: 9 − 4 = 5. So Mia has 5 stickers left.",
      },
      modelNotes: {
        A: "States the numbers and the answer.",
        B: "Uses first, then and so to put the steps in order.",
        C: "Adds the number sentence 9 − 4 = 5 and says why it fits.",
      },
      wida: ["Explain: write the steps to solve a subtraction story", "Language for Mathematics"],
    },
  ],
};

export default {
  domains: { Listening: listening, Reading: reading, Speaking: speaking, Writing: writing },
};
