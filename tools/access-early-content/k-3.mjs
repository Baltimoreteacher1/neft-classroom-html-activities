// Kindergarten, math pass: one picture-first task per domain in the language of mathematics (size words, number
// words, comparing, counting). Adult-hosted. Built with k.mjs by tools/build-access-early-content.mjs; fields: see
// g23.mjs. Practice task labels only; taskLevel 1 = name or say a word or short sentence, never a proficiency level.

const v = (en, def, es) => [en, def, es];
const GROWN = {
  use: "With a grown-up beside the child. The grown-up may tap the speaker, point, and repeat; the child answers by pointing or saying a word.",
};

const listening = {
  goals: {},
  activities: [
    {
      id: "gk-l-a-big-small",
      level: "A",
      title: "Which Is Big?",
      skill: "Listening for a size word",
      teacher: GROWN,
      dir: ["Listen. Point to the big one.", "Escucha. Señala el grande."],
      script:
        "Pip sees an elephant and an ant. A bird flies over them. The elephant is big. The ant is small.",
      q: ["Which animal is big?", "¿Cuál animal es grande?"],
      options: [
        ["a", "elephant", "🐘"],
        ["b", "ant", "🐜"],
        ["c", "bird", "🐦"],
      ],
      answer: "a",
      vocab: [
        v("big", "not small; large", "grande: no pequeño"),
        v("small", "not big; little", "pequeño: no grande"),
      ],
      frame: "The ___ is big.",
      correct: "The elephant is big. The ant is small.",
      distractorFeedback: {
        b: "The ant is small. Listen for the big one.",
        c: "The bird flies over them. The story does not say the bird is big.",
      },
      hint: "Listen for the word big.",
      wida: [
        "Inform: identify the bigger of two things from oral input",
        "Language for Mathematics",
      ],
    },
  ],
};

const reading = {
  goals: {},
  activities: [
    {
      id: "gk-r-b-three-stars",
      level: "B",
      title: "Read: three stars",
      skill: "Reading a number word",
      teacher: GROWN,
      dir: [
        "Read the sentence. Tap the picture that matches.",
        "Lee la oración. Toca el dibujo que coincide.",
      ],
      passage: ["I see three stars."],
      q: ["How many stars do I see?", "¿Cuántas estrellas veo?"],
      options: [
        ["a", "1 star", "⭐"],
        ["b", "3 stars", "⭐"],
        ["c", "5 stars", "⭐"],
      ],
      answer: "b",
      vocab: [
        v("three", "the number 3", "tres: el número 3"),
        v(
          "star",
          "a shiny point of light in the night sky",
          "estrella: punto brillante en el cielo de noche",
        ),
      ],
      frame: "I see ___ stars.",
      correct: "I see three stars.",
      distractorFeedback: {
        a: "One star is not the number in the sentence. Read the number word again: three.",
        c: "Five stars is too many. Read the number word again: three.",
      },
      hint: "Point to the number word. Say it out loud.",
      wida: ["Inform: read a number word in a sentence", "Language for Mathematics"],
    },
  ],
};

const speaking = {
  goals: {},
  activities: [
    {
      id: "gk-s-a-more-cookies",
      level: "A",
      taskLevel: 1,
      title: "Which Has More?",
      skill: "Telling which group has more",
      scene: "more-less",
      teacher: GROWN,
      dir: [
        "Look at the cookies. Say which plate has more.",
        "Mira las galletas. Di cuál plato tiene más.",
      ],
      q: ["Which plate has more cookies?", "¿Cuál plato tiene más galletas?"],
      model: ["Omar, age 5", "The left plate has more!"],
      sayFor: ["I said which plate has more.", "I looked at the picture."],
      vocab: [
        v("more", "a bigger number of things", "más: una cantidad mayor de cosas"),
        v("plate", "a flat dish for food", "plato: recipiente plano para la comida"),
      ],
      frame: "The ___ plate has more.",
      correct: "You said which plate has more.",
      wida: ["Inform: tell which group has more", "Language for Mathematics"],
    },
  ],
};

const writing = {
  goals: {},
  activities: [
    {
      id: "gk-w-b-i-have-stars",
      level: "B",
      title: "I Have Stars",
      skill: "Writing how many of something",
      teacher: GROWN,
      dir: [
        "Draw some stars. Count them. Write how many.",
        "Dibuja unas estrellas. Cuéntalas. Escribe cuántas hay.",
      ],
      q: ["How many stars did you draw?", "¿Cuántas estrellas dibujaste?"],
      bank: ["one", "two", "three", "four", "five", "stars"],
      writeFor: ["I wrote a number word.", "I counted my stars."],
      lines: 2,
      vocab: [
        v(
          "count",
          "to say numbers in order for things",
          "contar: decir los números en orden para las cosas",
        ),
        v("draw", "to make a picture with a pencil", "dibujar: hacer un dibujo con un lápiz"),
      ],
      frame: "I have ___ stars.",
      correct: "Your sentence tells how many stars you drew.",
      models: {
        A: "I have three stars.",
        B: "I have three yellow stars.",
      },
      modelNotes: {
        A: "Uses the frame with a number word from the word bank.",
        B: "Adds a color word to tell more.",
      },
      wida: ["Inform: write how many things in a picture", "Language for Mathematics"],
    },
  ],
};

export default {
  domains: { Listening: listening, Reading: reading, Speaking: speaking, Writing: writing },
};
