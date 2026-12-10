// English Essentials (/essentials): a short, self-paced newcomer course. Six topics, three lessons each, one item per
// screen. Every item is original. The exercise kinds are the common newcomer-ELD practice shapes (hear and choose,
// picture to word, sentence frames, label a scene, build a word, build a sentence, read a card, short dialogues,
// dictation, picture talk, picture writing). Contract and authoring rules: access-practice-lab/ESSENTIALS.md.
//
// Pictures: an emoji (kept in content so interface source stays emoji-free), "vv:<id>" for a Visual Vocabulary
// drawing (pictures/visual-vocab/<id>.svg) or "img:<file>" for a scene in pictures/.
//
// Item kinds and their fields (checked by tools/access-essentials.test.mjs):
//   hear     say, choices[{t, pic?}], answer          Listen, then choose the word, letter or picture.
//   pic      pic, choices[], answer                   Look at the picture, choose its word.
//   pairs    pairs[[left, right]]                     Match each pair (tap one, then its partner).
//   frame    pic?, before, after, choices[], answer   Choose the word that finishes the sentence.
//   label    scene, spots[{x, y, word}]               Put each word on its place in the picture.
//   chunks   word, tiles[], pic?, say?                Build the word from its letters or syllables, in order.
//   build    sentence, pic?, listen?                  Build the sentence from word tiles (listen first if listen).
//   card     card[[label, value]], pic?, q, choices[], answer   Read the card, answer the question.
//   dialog   who, line (with ___), choices[], answer, reply?    Listen to a short talk, choose the missing word.
//   dictate  say, answer                              Listen and type what you hear.
//   speak    pic, prompt, model, frame?               Say your answer (record it if you like), then hear a model.
//   write    pic, prompt, min, words[], frame?        Write sentences; the checklist gives feedback.

/** The course seal on the all-topics certificate. */
export const COURSE_PIC = "🌟";

export const GUIDES = {
  diaz: { name: "Mr. Diaz", pic: "img:wida/guide-diaz.svg", persona: "narrator" },
  amara: { name: "Amara", pic: "img:wida/model-amara.svg", persona: "student" },
};

const letterPick = (letter, word, pic) => ({ t: letter, word, pic });

export const TOPICS = [
  {
    id: "letters",
    en: "Letters and Sounds",
    es: "Letras y sonidos",
    pic: "🔤",
    lessons: [
      {
        id: "letters-am",
        en: "Letters A to M",
        es: "Letras de la A a la M",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "hear", say: "B", choices: [{ t: "B" }, { t: "D" }, { t: "P" }], answer: 0 },
          { kind: "hear", say: "G", choices: [{ t: "J" }, { t: "G" }, { t: "C" }], answer: 1 },
          {
            kind: "pairs",
            pairs: [
              ["A", "a"],
              ["D", "d"],
              ["G", "g"],
              ["M", "m"],
            ],
          },
          {
            kind: "hear",
            say: "Fish. Fish starts with F.",
            choices: [letterPick("F", "fish", "🐟"), letterPick("H", "hat", "🎩"), letterPick("E", "egg", "🥚")],
            answer: 0,
            show: "pic",
          },
          { kind: "pic", pic: "🍎", choices: ["A", "M", "K"], answer: 0, ask: "first" },
          { kind: "pic", pic: "🐈", choices: ["G", "C", "L"], answer: 1, ask: "first" },
          { kind: "hear", say: "L", choices: [{ t: "I" }, { t: "J" }, { t: "L" }], answer: 2 },
        ],
      },
      {
        id: "letters-nz",
        en: "Letters N to Z",
        es: "Letras de la N a la Z",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "hear", say: "R", choices: [{ t: "R" }, { t: "W" }, { t: "Y" }], answer: 0 },
          {
            kind: "pairs",
            pairs: [
              ["N", "n"],
              ["Q", "q"],
              ["R", "r"],
              ["Y", "y"],
            ],
          },
          { kind: "hear", say: "V", choices: [{ t: "B" }, { t: "Z" }, { t: "V" }], answer: 2 },
          { kind: "pic", pic: "☀️", choices: ["S", "Z", "C"], answer: 0, ask: "first" },
          { kind: "pic", pic: "🐢", choices: ["D", "T", "P"], answer: 1, ask: "first" },
          {
            kind: "hear",
            say: "Window. Window starts with W.",
            choices: [letterPick("U", "umbrella", "☂️"), letterPick("W", "window", "vv:window"), letterPick("V", "van", "🚐")],
            answer: 1,
            show: "pic",
          },
          {
            kind: "pairs",
            pairs: [
              ["P", "p"],
              ["T", "t"],
              ["W", "w"],
              ["Z", "z"],
            ],
          },
        ],
      },
      {
        id: "letters-vowels",
        en: "Short vowel words",
        es: "Palabras con vocales cortas",
        skills: ["Listening", "Writing"],
        items: [
          { kind: "chunks", word: "cat", tiles: ["c", "a", "t"], pic: "🐈", say: "cat" },
          {
            kind: "hear",
            say: "pig",
            choices: [{ t: "pig" }, { t: "peg" }, { t: "pug" }],
            answer: 0,
          },
          { kind: "chunks", word: "sun", tiles: ["s", "u", "n"], pic: "☀️", say: "sun" },
          {
            kind: "hear",
            say: "bed",
            choices: [{ t: "bad" }, { t: "bud" }, { t: "bed" }],
            answer: 2,
          },
          { kind: "chunks", word: "dog", tiles: ["d", "o", "g"], pic: "🐕", say: "dog" },
          { kind: "dictate", say: "map", answer: "map" },
          { kind: "chunks", word: "hen", tiles: ["h", "e", "n"], pic: "🐔", say: "hen" },
        ],
      },
    ],
  },
  {
    id: "hello",
    en: "Hello! All About Me",
    es: "¡Hola! Todo sobre mí",
    pic: "👋",
    lessons: [
      {
        id: "hello-greetings",
        en: "Greetings",
        es: "Saludos",
        skills: ["Listening", "Speaking"],
        items: [
          {
            kind: "dialog",
            who: "diaz",
            line: "Good ___! Welcome to class.",
            choices: ["morning", "night", "bye"],
            answer: 0,
            reply: "Good morning, Mr. Diaz!",
          },
          {
            kind: "dialog",
            who: "amara",
            line: "Hi! My ___ is Amara.",
            choices: ["age", "name", "class"],
            answer: 1,
            reply: "Hi, Amara! My name is ...",
          },
          {
            kind: "dialog",
            who: "amara",
            line: "How are ___ today?",
            choices: ["you", "me", "it"],
            answer: 0,
            reply: "I am fine, thank you.",
          },
          { kind: "build", sentence: "Nice to meet you.", listen: true },
          {
            kind: "dialog",
            who: "diaz",
            line: "See you ___, everyone!",
            choices: ["tomorrow", "yesterday", "hello"],
            answer: 0,
          },
          {
            kind: "speak",
            pic: "img:wida/model-amara.svg",
            prompt: "Say hello to Amara. Tell her your name.",
            model: "Hello, Amara. My name is Sam. Nice to meet you.",
            frame: "Hello, Amara. My name is ___.",
          },
        ],
      },
      {
        id: "hello-me",
        en: "About me",
        es: "Sobre mí",
        skills: ["Reading", "Writing"],
        items: [
          {
            kind: "card",
            pic: "🧒",
            card: [
              ["Name", "Lina"],
              ["Age", "11"],
              ["From", "Honduras"],
              ["Speaks", "Spanish and English"],
            ],
            q: "Where is Lina from?",
            choices: ["Honduras", "Spanish", "Lina"],
            answer: 0,
          },
          {
            kind: "card",
            pic: "🧒",
            card: [
              ["Name", "Lina"],
              ["Age", "11"],
              ["From", "Honduras"],
              ["Speaks", "Spanish and English"],
            ],
            q: "How old is Lina?",
            choices: ["11", "Honduras", "English"],
            answer: 0,
          },
          {
            kind: "card",
            pic: "👦",
            card: [
              ["Name", "Omar"],
              ["Age", "13"],
              ["From", "Afghanistan"],
              ["Speaks", "Dari"],
            ],
            q: "What language does Omar speak?",
            choices: ["Afghanistan", "Dari", "Omar"],
            answer: 1,
          },
          {
            kind: "frame",
            pic: "👦",
            before: "His name is",
            after: ".",
            choices: ["Omar", "Dari", "13"],
            answer: 0,
          },
          { kind: "build", sentence: "I am from Honduras.", pic: "🧒" },
          {
            kind: "write",
            pic: "🪪",
            prompt:
              "Write about you. Tell your name, your age, where you are from, and what languages you speak.",
            min: 3,
            words: ["name", "from", "speak"],
            frame: "My name is ___. I am ___ years old. I am from ___. I speak ___.",
          },
        ],
      },
      {
        id: "hello-numbers",
        en: "Numbers 1 to 20",
        es: "Números del 1 al 20",
        skills: ["Listening", "Writing"],
        items: [
          {
            kind: "hear",
            say: "seven",
            choices: [{ t: "7" }, { t: "11" }, { t: "17" }],
            answer: 0,
          },
          {
            kind: "hear",
            say: "fifteen",
            choices: [{ t: "50" }, { t: "15" }, { t: "5" }],
            answer: 1,
          },
          {
            kind: "chunks",
            word: "seven",
            tiles: ["s", "e", "v", "e", "n"],
            pic: "7️⃣",
            say: "seven",
          },
          {
            kind: "hear",
            say: "twelve",
            choices: [{ t: "2" }, { t: "20" }, { t: "12" }],
            answer: 2,
          },
          {
            kind: "pairs",
            pairs: [
              ["3", "three"],
              ["8", "eight"],
              ["10", "ten"],
              ["20", "twenty"],
            ],
          },
          { kind: "dictate", say: "nine", answer: "nine" },
          {
            kind: "frame",
            pic: "✋",
            before: "I have",
            after: "fingers on one hand.",
            choices: ["five", "fifty", "fifteen"],
            answer: 0,
          },
        ],
      },
    ],
  },
  {
    id: "school",
    en: "My Classroom",
    es: "Mi salón de clases",
    pic: "🏫",
    lessons: [
      {
        id: "school-things",
        en: "Things in the classroom",
        es: "Cosas del salón",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "pic", pic: "vv:desk", choices: ["desk", "clock", "window"], answer: 0 },
          {
            kind: "hear",
            say: "clock",
            choices: [
              { t: "chair", pic: "vv:chair" },
              { t: "clock", pic: "vv:clock" },
              { t: "board", pic: "vv:board" },
            ],
            answer: 1,
            show: "pic",
          },
          { kind: "pic", pic: "vv:bookshelf", choices: ["board", "bookshelf", "chair"], answer: 1 },
          {
            kind: "hear",
            say: "chair",
            choices: [
              { t: "desk", pic: "vv:desk" },
              { t: "window", pic: "vv:window" },
              { t: "chair", pic: "vv:chair" },
            ],
            answer: 2,
            show: "pic",
          },
          { kind: "pic", pic: "✏️", choices: ["pencil", "paper", "pen"], answer: 0 },
          { kind: "chunks", word: "pencil", tiles: ["pen", "cil"], pic: "✏️", say: "pencil" },
          { kind: "pic", pic: "vv:board", choices: ["window", "board", "desk"], answer: 1 },
        ],
      },
      {
        id: "school-where",
        en: "What is in my classroom?",
        es: "¿Qué hay en mi salón?",
        skills: ["Reading", "Writing"],
        items: [
          {
            kind: "label",
            scene: "img:35-listening-classroom.svg",
            alt: "A classroom with a window, a whiteboard, a clock, a bookshelf, a desk and a rug.",
            spots: [
              { x: 18, y: 22, word: "window" },
              { x: 52, y: 23, word: "board" },
              { x: 73, y: 12, word: "clock" },
              { x: 18, y: 56, word: "bookshelf" },
              { x: 52, y: 61, word: "desk" },
              { x: 23, y: 86, word: "rug" },
            ],
          },
          {
            kind: "frame",
            pic: "vv:window",
            before: "In my classroom, there is a",
            after: ".",
            choices: ["window", "park", "tree"],
            answer: 0,
          },
          {
            kind: "frame",
            pic: "vv:clock",
            before: "The",
            after: "is on the wall.",
            choices: ["clock", "rug", "chair"],
            answer: 0,
          },
          {
            kind: "frame",
            pic: "vv:chair",
            before: "I sit on a",
            after: ".",
            choices: ["board", "chair", "clock"],
            answer: 1,
          },
          { kind: "build", sentence: "The books are on the bookshelf.", pic: "vv:bookshelf" },
          {
            kind: "chunks",
            word: "classroom",
            tiles: ["class", "room"],
            pic: "🏫",
            say: "classroom",
          },
        ],
      },
      {
        id: "school-talk",
        en: "Talk about the classroom",
        es: "Habla del salón",
        skills: ["Speaking", "Listening"],
        items: [
          { kind: "build", sentence: "There is a clock on the wall.", listen: true },
          {
            kind: "dialog",
            who: "diaz",
            line: "Please open your ___ to page ten.",
            choices: ["book", "door", "chair"],
            answer: 0,
          },
          {
            kind: "dialog",
            who: "diaz",
            line: "Raise your ___ if you have a question.",
            choices: ["hand", "desk", "pencil"],
            answer: 0,
          },
          { kind: "dictate", say: "desk", answer: "desk" },
          {
            kind: "speak",
            pic: "img:35-speaking-classroom-jobs.svg",
            prompt: "Look at the classroom. What do you see? Say two things.",
            model: "I see a board. I see students at their desks.",
            frame: "I see a ___. I see ___.",
          },
        ],
      },
    ],
  },
  {
    id: "food",
    en: "Food I Like",
    es: "La comida que me gusta",
    pic: "🍎",
    lessons: [
      {
        id: "food-words",
        en: "Food words",
        es: "Palabras de comida",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "pic", pic: "🥕", choices: ["carrot", "corn", "rice"], answer: 0 },
          {
            kind: "hear",
            say: "banana",
            choices: [
              { t: "apple", pic: "🍎" },
              { t: "banana", pic: "🍌" },
              { t: "bread", pic: "🍞" },
            ],
            answer: 1,
            show: "pic",
          },
          { kind: "pic", pic: "🥛", choices: ["juice", "water", "milk"], answer: 2 },
          { kind: "chunks", word: "banana", tiles: ["ba", "na", "na"], pic: "🍌", say: "banana" },
          {
            kind: "hear",
            say: "rice",
            choices: [
              { t: "egg", pic: "🥚" },
              { t: "soup", pic: "🍲" },
              { t: "rice", pic: "🍚" },
            ],
            answer: 2,
            show: "pic",
          },
          {
            kind: "pairs",
            pairs: [
              ["🍎", "apple"],
              ["🍞", "bread"],
              ["🧃", "juice"],
              ["🥚", "egg"],
            ],
          },
        ],
      },
      {
        id: "food-like",
        en: "I like, I don't like",
        es: "Me gusta, no me gusta",
        skills: ["Reading", "Writing"],
        items: [
          {
            kind: "frame",
            pic: "🍎👍",
            before: "I",
            after: "apples.",
            choices: ["like", "likes", "liking"],
            answer: 0,
          },
          {
            kind: "frame",
            pic: "🥦👎",
            before: "I don't like",
            after: ".",
            choices: ["broccoli", "apples", "milk"],
            answer: 0,
          },
          { kind: "build", sentence: "I like carrots more than broccoli.", pic: "🥕👍🥦" },
          {
            kind: "frame",
            pic: "🍌",
            before: "She",
            after: "bananas.",
            choices: ["like", "likes", "liking"],
            answer: 1,
          },
          { kind: "build", sentence: "My favorite food is rice.", pic: "🍚" },
          {
            kind: "write",
            pic: "🍽️",
            prompt:
              "Write about food. What do you like? What don't you like? What is your favorite food?",
            min: 3,
            words: ["like", "favorite"],
            frame: "I like ___. I don't like ___. My favorite food is ___.",
          },
        ],
      },
      {
        id: "food-listen",
        en: "Listen at lunch",
        es: "Escucha en el almuerzo",
        skills: ["Listening", "Speaking"],
        items: [
          { kind: "build", sentence: "I drink juice and eat apples.", listen: true, pic: "🧃🍎" },
          {
            kind: "dialog",
            who: "amara",
            line: "Can I have some ___, please?",
            choices: ["water", "pencil", "window"],
            answer: 0,
            reply: "Here you go.",
          },
          {
            kind: "dialog",
            who: "diaz",
            line: "Are you ___? It is time for lunch.",
            choices: ["hungry", "sleepy", "tall"],
            answer: 0,
          },
          { kind: "dictate", say: "milk", answer: "milk" },
          { kind: "dictate", say: "I like soup.", answer: "I like soup." },
          {
            kind: "speak",
            pic: "img:35t-lunchroom.svg",
            prompt: "Look at the lunchroom. What food do you see? What do you like to eat?",
            model: "I see sandwiches and apples. I like to eat apples.",
            frame: "I see ___. I like to eat ___.",
          },
        ],
      },
    ],
  },
  {
    id: "people",
    en: "People and Feelings",
    es: "Personas y sentimientos",
    pic: "😊",
    lessons: [
      {
        id: "people-feelings",
        en: "How do you feel?",
        es: "¿Cómo te sientes?",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "pic", pic: "😊", choices: ["happy", "sad", "angry"], answer: 0 },
          {
            kind: "hear",
            say: "tired",
            choices: [
              { t: "tired", pic: "😴" },
              { t: "happy", pic: "😊" },
              { t: "scared", pic: "😨" },
            ],
            answer: 0,
            show: "pic",
          },
          { kind: "pic", pic: "😢", choices: ["happy", "sad", "hungry"], answer: 1 },
          {
            kind: "frame",
            pic: "😠",
            before: "He is",
            after: ".",
            choices: ["happy", "angry", "tired"],
            answer: 1,
          },
          {
            kind: "hear",
            say: "excited",
            choices: [
              { t: "sad", pic: "😢" },
              { t: "tired", pic: "😴" },
              { t: "excited", pic: "🤩" },
            ],
            answer: 2,
            show: "pic",
          },
          { kind: "build", sentence: "I feel happy today.", pic: "😊" },
        ],
      },
      {
        id: "people-describe",
        en: "Describe a person",
        es: "Describe a una persona",
        skills: ["Reading", "Listening"],
        items: [
          {
            kind: "frame",
            pic: "👩‍🦱",
            before: "Her hair is black and",
            after: ".",
            choices: ["curly", "tall", "happy"],
            answer: 0,
          },
          {
            kind: "frame",
            pic: "👱",
            before: "My hair is blond and",
            after: ".",
            choices: ["straight", "hungry", "sleepy"],
            answer: 0,
          },
          {
            kind: "pairs",
            pairs: [
              ["tall", "short"],
              ["happy", "sad"],
              ["old", "young"],
              ["big", "small"],
            ],
          },
          {
            kind: "card",
            pic: "🧑‍🏫",
            card: [
              ["Name", "Ms. Park"],
              ["Job", "teacher"],
              ["Hair", "short and brown"],
              ["Likes", "music"],
            ],
            q: "What does Ms. Park like?",
            choices: ["music", "teacher", "brown"],
            answer: 0,
          },
          { kind: "build", sentence: "My friend is tall and funny.", listen: true },
          {
            kind: "dialog",
            who: "amara",
            line: "My brother is ___. He is only two years old.",
            choices: ["young", "old", "tall"],
            answer: 0,
          },
        ],
      },
      {
        id: "people-friend",
        en: "Write about a friend",
        es: "Escribe sobre un amigo",
        skills: ["Writing", "Speaking"],
        items: [
          {
            kind: "chunks",
            word: "friend",
            tiles: ["f", "r", "i", "e", "n", "d"],
            pic: "🤝",
            say: "friend",
          },
          {
            kind: "frame",
            pic: "🤝",
            before: "My friend",
            after: "funny.",
            choices: ["is", "are", "am"],
            answer: 0,
          },
          { kind: "build", sentence: "We play soccer after school.", pic: "⚽" },
          {
            kind: "speak",
            pic: "🤝",
            prompt: "Tell about a friend. What is your friend's name? What is your friend like?",
            model: "My friend is Ana. She is kind and funny. We like to draw.",
            frame: "My friend is ___. My friend is ___.",
          },
          {
            kind: "write",
            pic: "🤝",
            prompt:
              "Write about a friend. Tell your friend's name, what your friend looks like, and what you do together.",
            min: 4,
            words: ["friend", "is", "we"],
            frame: "My friend is ___. My friend has ___ hair. My friend is ___. We like to ___.",
          },
        ],
      },
    ],
  },
  {
    id: "actions",
    en: "Actions and Places",
    es: "Acciones y lugares",
    pic: "🏃",
    lessons: [
      {
        id: "actions-ing",
        en: "What are they doing?",
        es: "¿Qué están haciendo?",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "pic", pic: "🏊", choices: ["swimming", "running", "reading"], answer: 0 },
          { kind: "chunks", word: "swimming", tiles: ["swim", "ming"], pic: "🏊", say: "swimming" },
          {
            kind: "hear",
            say: "reading",
            choices: [
              { t: "eating", pic: "🍽️" },
              { t: "reading", pic: "📖" },
              { t: "singing", pic: "🎤" },
            ],
            answer: 1,
            show: "pic",
          },
          { kind: "pic", pic: "🏃", choices: ["sleeping", "cooking", "running"], answer: 2 },
          {
            kind: "frame",
            pic: "🎤",
            before: "She is",
            after: ".",
            choices: ["singing", "sing", "sings"],
            answer: 0,
          },
          { kind: "chunks", word: "playing", tiles: ["play", "ing"], pic: "⚽", say: "playing" },
          { kind: "build", sentence: "The boy is reading a book.", pic: "📖" },
        ],
      },
      {
        id: "actions-places",
        en: "Places in town",
        es: "Lugares del pueblo",
        skills: ["Listening", "Reading"],
        items: [
          { kind: "pic", pic: "vv:library", choices: ["library", "market", "park"], answer: 0 },
          {
            kind: "hear",
            say: "park",
            choices: [
              { t: "school", pic: "vv:school" },
              { t: "park", pic: "vv:park" },
              { t: "market", pic: "vv:market" },
            ],
            answer: 1,
            show: "pic",
          },
          {
            kind: "frame",
            pic: "vv:market",
            before: "We buy food at the",
            after: ".",
            choices: ["market", "library", "school"],
            answer: 0,
          },
          {
            kind: "dialog",
            who: "amara",
            line: "I borrow books at the ___.",
            choices: ["library", "park", "street"],
            answer: 0,
          },
          { kind: "pic", pic: "vv:street", choices: ["home", "street", "tree"], answer: 1 },
          { kind: "build", sentence: "My home is near the park.", listen: true, pic: "vv:home" },
        ],
      },
      {
        id: "actions-talk",
        en: "Picture talk",
        es: "Habla de una imagen",
        skills: ["Speaking", "Writing"],
        items: [
          {
            kind: "dialog",
            who: "diaz",
            line: "The children ___ playing at the park.",
            choices: ["are", "is", "am"],
            answer: 0,
          },
          { kind: "dictate", say: "They are running.", answer: "They are running." },
          {
            kind: "speak",
            pic: "img:35-speaking-playground.svg",
            prompt: "Look at the playground. What are the children doing? Say two sentences.",
            model: "Two children are playing on the slide. One girl is running.",
            frame: "The children are ___. One child is ___.",
          },
          {
            kind: "write",
            pic: "img:35-speaking-playground.svg",
            prompt: "Write about the picture. Tell what the people are doing.",
            min: 3,
            words: ["are", "is", "playing"],
            frame: "I see ___. The children are ___. One child is ___.",
          },
        ],
      },
    ],
  },
];

/** Every lesson in course order, with its topic. */
export const LESSONS = TOPICS.flatMap((topic) =>
  topic.lessons.map((lesson) => ({ ...lesson, topic })),
);
export const LESSON_BY_ID = Object.freeze(Object.fromEntries(LESSONS.map((l) => [l.id, l])));
export const TOPIC_BY_ID = Object.freeze(Object.fromEntries(TOPICS.map((t) => [t.id, t])));
