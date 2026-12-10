// Kindergarten band: a few short, adult-hosted picture activities that sit beside Story Time
// (access-practice-lab/src/early/story.js). Kindergarten practice is done with a grown-up: the player reads every
// direction aloud, the child points or taps, and writing is drawing plus one copied word on paper.
// Built by tools/build-access-early-content.mjs. Field list: see g23.mjs.

const v = (en, def, es) => [en, def, es];
const GROWN = {
  use: "With a grown-up beside the child. The grown-up may tap the speaker, point, and repeat; the child answers by pointing or saying a word.",
};

const listening = {
  description: "Listen with a grown-up. Point to or tap the picture you hear.",
  goals: {
    A: [
      "I can listen and point to a picture.",
      "One word or one short sentence, read aloud by the device or a grown-up.",
    ],
  },
  activities: [
    {
      id: "gk-l-a-find-seed",
      level: "A",
      title: "Find the Seed",
      skill: "Listening for a garden word",
      teacher: GROWN,
      dir: ["Listen. Point to what Pip finds.", "Escucha. Señala lo que encuentra Pip."],
      script:
        "Pip the squirrel digs in the garden. The sun is warm. Pretty flowers grow all around. Dig, dig! Pip finds a tiny seed in the dirt.",
      q: ["What does Pip find in the dirt?", "¿Qué encuentra Pip en la tierra?"],
      options: [
        ["a", "seed", "🌰"],
        ["b", "flower", "🌼"],
        ["c", "sun", "☀️"],
      ],
      answer: "a",
      vocab: [
        v("seed", "a tiny thing a plant grows from", "semilla: cosita de la que crece una planta"),
        v("point", "to show with your finger", "señalar: mostrar con el dedo"),
      ],
      frame: "This is the ___.",
      correct: "Pip digs in the dirt and finds a tiny seed.",
      distractorFeedback: {
        b: "Flowers grow all around, but Pip digs in the dirt. He finds something tiny.",
        c: "The sun is up in the sky. Pip finds something tiny in the dirt.",
      },
      hint: "Listen for the tiny thing Pip finds.",
      wida: ["Identify a named object from oral input"],
    },
    {
      id: "gk-l-a-rain-or-sun",
      level: "A",
      title: "Drip, Drop Weather",
      skill: "Listening for a weather word",
      teacher: GROWN,
      dir: ["Listen. Tap the weather you hear.", "Escucha. Toca el tiempo que oyes."],
      script: "Mia wants to play outside in the sun. Drip, drop! Uh oh. It is raining.",
      q: ["What is the weather now?", "¿Cómo está el tiempo ahora?"],
      options: [
        ["a", "sun", "☀️"],
        ["b", "rain", "🌧️"],
        ["c", "snow", "❄️"],
      ],
      answer: "b",
      vocab: [
        v("rain", "water falling from the sky", "lluvia: agua que cae del cielo"),
        v("sun", "the bright light in the sky", "sol: la luz brillante del cielo"),
      ],
      frame: "It is ___.",
      correct: "Drip, drop! It is raining now.",
      distractorFeedback: {
        a: "Mia wants sun. Then she hears drip, drop.",
        c: "Snow falls softly. It does not go drip, drop.",
      },
      hint: "Listen to the sound the weather makes.",
      wida: ["Identify a weather word from oral input"],
    },
    {
      id: "gk-l-a-garden-bird",
      level: "A",
      title: "Who Says Tweet?",
      skill: "Listening for an animal sound",
      teacher: GROWN,
      dir: ["Listen. Tap who sings from the tree.", "Escucha. Toca quién canta desde el árbol."],
      script:
        "Leo and Grandma plant flowers. A frog hops by. Tweet, tweet! A bird sings hello from the tree.",
      q: ["Who sings from the tree?", "¿Quién canta desde el árbol?"],
      options: [
        ["a", "Grandma", "👵"],
        ["b", "bird", "🐦"],
        ["c", "frog", "🐸"],
      ],
      answer: "b",
      vocab: [
        v("bird", "an animal with feathers and wings", "pájaro: animal con plumas y alas"),
        v("sing", "to make music with your voice", "cantar: hacer música con la voz"),
      ],
      frame: "The ___ says tweet.",
      correct: "Tweet, tweet! The bird sings from the tree.",
      distractorFeedback: {
        a: "Grandma plants flowers with Leo. Listen for who is in the tree.",
        c: "The frog hops by. It does not sing in the tree.",
      },
      hint: "Make the tweet sound. Which animal sings it?",
      wida: ["Identify an animal from an oral clue"],
    },
  ],
};

const reading = {
  description:
    "Look at letters and pictures with a grown-up. Tap the picture that starts with the sound.",
  goals: {
    A: [
      "I can match a letter sound to a picture.",
      "First sounds, read aloud by the device or a grown-up.",
    ],
  },
  activities: [
    {
      id: "gk-r-a-sound-s",
      level: "A",
      title: "Starts with S",
      skill: "Matching a first sound to a picture",
      teacher: GROWN,
      dir: [
        "Listen to sss. Tap the picture that starts with sss.",
        "Escucha sss. Toca el dibujo que empieza con sss.",
      ],
      passage: ["S s"],
      q: ["What starts with sss?", "¿Qué empieza con sss?"],
      options: [
        ["a", "sun", "☀️"],
        ["b", "moon", "🌙"],
        ["c", "apple", "🍎"],
      ],
      answer: "a",
      vocab: [
        v("sound", "what you hear", "sonido: lo que oyes"),
        v("letter", "a mark we use to write words", "letra: signo que usamos para escribir"),
      ],
      frame: "___ starts with S.",
      correct: "Sss, sun!",
      distractorFeedback: {
        b: "Moon starts with mmm, not sss.",
        c: "Apple starts with a, not sss.",
      },
      hint: "Say each picture name. Listen to the first sound.",
      wida: ["Connect a letter sound to a word"],
    },
    {
      id: "gk-r-a-sound-m",
      level: "A",
      title: "Starts with M",
      skill: "Matching a first sound to a picture",
      teacher: GROWN,
      dir: [
        "Listen to mmm. Tap the picture that starts with mmm.",
        "Escucha mmm. Toca el dibujo que empieza con mmm.",
      ],
      passage: ["M m"],
      q: ["What starts with mmm?", "¿Qué empieza con mmm?"],
      options: [
        ["a", "dog", "🐕"],
        ["b", "milk", "🥛"],
        ["c", "tree", "🌳"],
      ],
      answer: "b",
      vocab: [
        v("milk", "a white drink", "leche: bebida blanca"),
        v("start", "the beginning", "empezar: el comienzo"),
      ],
      frame: "___ starts with M.",
      correct: "Mmm, milk!",
      distractorFeedback: {
        a: "Dog starts with d. Say mmm again.",
        c: "Tree starts with t. Say mmm again.",
      },
      hint: "Hum mmm. Which picture name starts that way?",
      wida: ["Connect a letter sound to a word"],
    },
  ],
};

const speaking = {
  description: "Look at a picture with a grown-up. Hear a friend, then say a word or a sentence.",
  goals: { A: ["I can say a word about a picture.", "Talk task 1: name what you see."] },
  activities: [
    {
      id: "gk-s-a-garden-see",
      level: "A",
      taskLevel: 1,
      title: "What Do You See?",
      skill: "Naming something in a picture",
      scene: "garden",
      teacher: GROWN,
      dir: ["Look at the garden. Say one thing you see.", "Mira el huerto. Di una cosa que ves."],
      q: ["What do you see?", "¿Qué ves?"],
      model: ["Lina, age 5", "A flower!"],
      sayFor: ["I said a word.", "I pointed to it."],
      vocab: [
        v(
          "flower",
          "the pretty colored part of a plant",
          "flor: la parte bonita y de color de una planta",
        ),
        v("see", "to look with your eyes", "ver: mirar con los ojos"),
      ],
      frame: "I see ___.",
      correct: "You named something you see.",
      wida: ["Name an object in an image"],
    },
    {
      id: "gk-s-a-weather-say",
      level: "A",
      taskLevel: 1,
      title: "Weather Helper",
      skill: "Saying a weather word",
      scene: "park-rain",
      teacher: GROWN,
      dir: [
        "You are the class weather helper! Look at the picture. Say sunny or rainy.",
        "¡Hoy ayudas con el tiempo de la clase! Mira el dibujo. Di si hace sol o llueve.",
      ],
      q: ["What is the weather?", "¿Cómo está el tiempo?"],
      model: ["Lina, age 5", "It is rainy."],
      sayFor: ["I said sunny or rainy.", "I looked at the sky in the picture."],
      vocab: [
        v("rainy", "with rain falling", "lluvioso: con lluvia"),
        v("sunny", "with the sun out", "soleado: con sol"),
      ],
      frame: "It is ___.",
      correct: "Weather helpers look at the sky. You told the class the weather.",
      hint: "Look at the sky and at what the people hold.",
      wida: ["Name the weather in an image"],
    },
    {
      id: "gk-s-a-share-what",
      level: "A",
      taskLevel: 1,
      title: "What Would You Share?",
      skill: "Saying a word to answer a question",
      scene: "garden-share",
      teacher: GROWN,
      dir: [
        "The neighbors share with each other. Say one thing you would share with a friend.",
        "Los vecinos comparten. Di una cosa que compartirías con un amigo.",
      ],
      q: ["What would you share with a friend?", "¿Qué compartirías con un amigo?"],
      model: ["Lina, age 5", "My crayons."],
      sayFor: ["I named one thing to share.", "I said: I would share."],
      vocab: [
        v("share", "to give some to others", "compartir: dar un poco a otros"),
        v("friend", "a person you like to be with", "amigo: persona con quien te gusta estar"),
      ],
      frame: "I would share ___.",
      correct: "You named something to share. Sharing makes a friend smile.",
      hint: "Think of a toy or snack you have. Would a friend like it?",
      wida: ["Answer a question about a personal choice"],
    },
  ],
};

const writing = {
  description: "Print a page. Draw a picture and copy one word with a grown-up.",
  goals: { A: ["I can draw and copy a word.", "Draw first; copy one word from the word bank."] },
  activities: [
    {
      id: "gk-w-a-draw-garden",
      level: "A",
      title: "Draw a Garden",
      skill: "Drawing and copying a label",
      scene: "garden",
      teacher: GROWN,
      dir: [
        "Print your page. Draw a plant. Copy the word plant.",
        "Imprime tu página. Dibuja una planta. Copia la palabra plant.",
      ],
      q: ["Draw a plant and copy the word.", "Dibuja una planta y copia la palabra."],
      bank: ["plant"],
      writeFor: ["I drew a plant.", "I copied the word."],
      lines: 2,
      vocab: [
        v("plant", "a green living thing that grows", "planta: ser vivo verde que crece"),
        v("copy", "to write the same thing you see", "copiar: escribir lo mismo que ves"),
      ],
      frame: "plant",
      correct: "You drew and copied a word.",
      wida: ["Copy a word to label a drawing"],
    },
    {
      id: "gk-w-a-my-name",
      level: "A",
      title: "My Name",
      skill: "Writing your own name",
      teacher: GROWN,
      dir: [
        "Print your page. Write your name. Draw yourself.",
        "Imprime tu página. Escribe tu nombre. Dibújate.",
      ],
      q: ["Write your name.", "Escribe tu nombre."],
      bank: ["name"],
      writeFor: ["I wrote my name.", "I drew me."],
      lines: 2,
      vocab: [
        v("name", "the word people call you", "nombre: la palabra con que te llaman"),
        v("draw", "to make a picture", "dibujar: hacer un dibujo"),
      ],
      frame: "My name is ___.",
      correct: "You wrote your name.",
      wida: ["Write one's own name"],
    },
  ],
};

export default {
  domains: { Listening: listening, Reading: reading, Speaking: speaking, Writing: writing },
};
