// Grade 1, math pass: one task per domain in the language of mathematics (adding one more, comparing heights,
// sharing fairly, writing an addition story). Built with g1.mjs by tools/build-access-early-content.mjs; fields: see
// g23.mjs. Talk task labels are practice labels, never proficiency levels.

const v = (en, def, es) => [en, def, es];

const listening = {
  goals: {},
  activities: [
    {
      id: "g1-l-b-blocks-more",
      level: "B",
      title: "How Many Blocks Now?",
      skill: "Listening for how many in all",
      dir: [
        "Listen to the story. Tap how many blocks Ben has now.",
        "Escucha el cuento. Toca cuántos bloques tiene Ben ahora.",
      ],
      script:
        "Ben builds a tower with two blocks. His mom gives him one more block. Ben puts it on top. His tower is taller now. Ben counts all the blocks in his tower.",
      q: ["How many blocks does Ben have now?", "¿Cuántos bloques tiene Ben ahora?"],
      options: [
        ["a", "2 blocks", "🧱"],
        ["b", "3 blocks", "🧱"],
        ["c", "4 blocks", "🧱"],
      ],
      answer: "b",
      vocab: [
        v("more", "added to what you already have", "más: agregado a lo que ya tienes"),
        v("now", "at this time", "ahora: en este momento"),
      ],
      frame: "Ben has ___ blocks now.",
      correct: "Two blocks and one more block make three blocks.",
      distractorFeedback: {
        a: "Two blocks is how many Ben had at first. Listen for the one more block.",
        c: "Four is too many. Count two, then one more.",
      },
      hint: "Start at two. Count one more.",
      wida: ["Inform: tell how many in all from a spoken story", "Language for Mathematics"],
    },
  ],
};

const reading = {
  goals: {},
  activities: [
    {
      id: "g1-r-c-who-tallest",
      level: "C",
      title: "Who Is the Tallest?",
      skill: "Reading to compare heights",
      dir: [
        "Read the sentences. Tap who stands in the back.",
        "Lee las oraciones. Toca quién se para atrás.",
      ],
      passage: [
        "Leo, Ana and Mia stand in a line for a class picture.",
        "The teacher puts the tallest child in the back.",
        "Leo is taller than Ana.",
        "Ana is taller than Mia. Ana stands in the middle.",
        "Mia is the shortest, so she stands in the front.",
      ],
      q: ["Who stands in the back?", "¿Quién se para atrás?"],
      options: [
        ["a", "Leo", "🧒"],
        ["b", "Ana", "🧒"],
        ["c", "Mia", "🧒"],
      ],
      answer: "a",
      vocab: [
        v("taller", "more tall than another", "más alto: con más altura que otro"),
        v(
          "tallest",
          "more tall than all the others",
          "el más alto: con más altura que todos los demás",
        ),
      ],
      frame: "___ is the tallest.",
      correct:
        "The tallest child stands in the back. Leo is taller than Ana, and Ana is taller than Mia, so Leo is in the back.",
      distractorFeedback: {
        b: "Ana stands in the middle. Leo is taller than Ana.",
        c: "Mia is the shortest, so she stands in the front.",
      },
      hint: "Who is taller than everyone? That child goes in the back.",
      wida: ["Explain: compare three heights from a short text", "Language for Mathematics"],
    },
  ],
};

const speaking = {
  goals: {},
  activities: [
    {
      id: "g1-s-b-share-fair",
      level: "B",
      taskLevel: 3,
      title: "Share Fairly",
      skill: "Telling how to share equally",
      scene: "lunch-share",
      dir: [
        "Two friends have 6 crackers. Tell how to share them fairly.",
        "Dos amigos tienen 6 galletas saladas. Di cómo compartirlas de manera justa.",
      ],
      q: [
        "How can the two friends share 6 crackers so each gets the same?",
        "¿Cómo pueden dos amigos compartir 6 galletas saladas para que cada uno tenga la misma cantidad?",
      ],
      model: ["Ben, age 6", "Each friend gets 3 crackers. Three and three is six."],
      sayFor: ["I told how many each friend gets.", "I used the word each."],
      vocab: [
        v("each", "every one of them", "cada uno: todos y todas por separado"),
        v("fair", "the same for everyone", "justo: igual para todos"),
      ],
      frame: "Each friend gets ___.",
      correct: "You told how to share the crackers fairly.",
      wida: ["Explain: tell how to share a number of things equally", "Language for Mathematics"],
    },
  ],
};

const writing = {
  goals: {},
  activities: [
    {
      id: "g1-w-c-add-story",
      level: "C",
      title: "My Adding Story",
      skill: "Writing an addition story",
      dir: [
        "Print your page. Write a story about two groups that you put together. Explain how you found how many in all.",
        "Imprime tu página. Escribe un cuento sobre dos grupos que juntas. Explica cómo encontraste cuántos hay en total.",
      ],
      q: [
        "What two groups can you put together? How many are there in all? Explain how you know.",
        "¿Qué dos grupos puedes juntar? ¿Cuántos hay en total? Explica cómo lo sabes.",
      ],
      bank: ["and", "more", "in all", "altogether", "two", "three", "five"],
      writeFor: [
        "I told about two groups.",
        "I told how many in all.",
        "I explained how I found the total.",
      ],
      lines: 4,
      vocab: [
        v(
          "in all",
          "the total when you put groups together",
          "en total: la cantidad cuando juntas grupos",
        ),
        v("altogether", "all of them counted together", "juntos: todos contados a la vez"),
      ],
      frame: "I have ___ and ___ more. In all I have ___.",
      correct: "Your story tells about two groups and how many in all.",
      models: {
        A: "I have 2 cars and 3 cars. In all I have 5 cars.",
        B: "I have 2 red cars and 3 blue cars. In all I have 5 cars.",
        C: "I have 2 red cars. My brother gives me 3 blue cars. I count 2 and 3 more, so altogether I have 5 cars.",
      },
      modelNotes: {
        A: "Uses the frame with the numbers and the words in all.",
        B: "Adds color words to tell about each group.",
        C: "Tells a short story with a who and uses the word altogether.",
      },
      wida: ["Explain: write a short story that adds two groups", "Language for Mathematics"],
    },
  ],
};

export default {
  domains: { Listening: listening, Reading: reading, Speaking: speaking, Writing: writing },
};
