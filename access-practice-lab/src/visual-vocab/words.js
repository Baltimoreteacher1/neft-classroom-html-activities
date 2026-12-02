// Visual Vocabulary: the one source of truth. Every word has a picture (pictures/visual-vocab/<id>.svg, drawn from the
// scene in tools/lp-art/lib/visual-vocab.mjs), a plain meaning, a Spanish word, one example sentence and a clue.
// The five activities (activities.js), the downloads (doc.js, pptx.js), the static packets
// (tools/generate-visual-vocab-printables.mjs) and the tests all read this file, so a word cannot drift between them.
//
// Authoring rules (checked by tools/access-visual-vocab.test.mjs):
//   - `sentence` contains the English word exactly once, as a whole word, so the cloze and the build-a-sentence tiles
//     are derived from it; the sentence alone must point to this word and no other word of its set.
//   - `clue` never contains the word. `alt` describes the picture and is the picture's text alternative.
//   - Every passage question lists the correct option first, then three distractors; lower support levels use the first
//     three, so the correct answer and two distractors always remain.

/** The support levels (A/B/C) are the lab's own: Starting, Growing, Expanding (util.js TIERS). */
export const VV_LEVELS = ["A", "B", "C"];

export const SETS = [
  {
    id: "weather",
    en: "Weather",
    es: "El clima",
    blurb: [
      "Six kinds of weather you can see out the window.",
      "Seis tipos de clima que puedes ver por la ventana.",
    ],
    cats: [
      { id: "wet", en: "Water falls from the sky", es: "Cae agua del cielo" },
      { id: "dry", en: "No water falls", es: "No cae agua" },
    ],
    passage: {
      title: "A Week of Weather",
      paras: [
        "On Monday it was sunny. We ate lunch outside and wore hats.",
        "On Tuesday it was cloudy, and the sky was gray. On Wednesday it was windy, so my kite flew very high.",
        "On Thursday it was rainy. We wore boots and jumped in the puddles. On Friday it was stormy, with loud thunder, so we stayed inside.",
        "On Saturday it was snowy. We built a snowman and drank hot chocolate.",
      ],
      questions: [
        {
          stem: "Which day was windy?",
          options: ["Wednesday", "Monday", "Thursday", "Saturday"],
          why: "The story says, “On Wednesday it was windy, so my kite flew very high.”",
        },
        {
          stem: "What did the family do when it was rainy?",
          options: [
            "They wore boots and jumped in puddles.",
            "They built a snowman.",
            "They ate lunch outside.",
            "They flew a kite.",
          ],
          why: "On Thursday, the rainy day, they wore boots and jumped in the puddles.",
        },
        {
          stem: "Why did the family stay inside on Friday?",
          options: [
            "It was stormy, with loud thunder.",
            "It was sunny and hot.",
            "It was cloudy and gray.",
            "It was snowy.",
          ],
          why: "Friday was stormy, with loud thunder, so they stayed inside.",
        },
        {
          stem: "In this story, what does cloudy tell you about the sky?",
          options: [
            "It is gray and covered with clouds.",
            "It is bright blue.",
            "It is full of snow.",
            "It is very dark at night.",
          ],
          why: "Tuesday was cloudy, and the story says the sky was gray.",
        },
        {
          stem: "Which weather came right after stormy?",
          options: ["Snowy", "Sunny", "Windy", "Rainy"],
          why: "After stormy Friday, Saturday was snowy.",
        },
      ],
    },
  },
  {
    id: "town",
    en: "Around Town",
    es: "En la ciudad",
    blurb: [
      "Six places you can walk to in a town.",
      "Seis lugares a los que puedes caminar en una ciudad.",
    ],
    cats: [
      { id: "building", en: "Buildings", es: "Edificios" },
      { id: "outside", en: "Outdoor places", es: "Lugares al aire libre" },
    ],
    passage: {
      title: "Saturday in Town",
      paras: [
        "Every Saturday my family walks through our town. First we go to the library. I return two books and borrow a new one.",
        "Next we shop at the market, where we buy apples and bread. Then we play at the park.",
        "Before dinner we walk down the street, past my school, and go home.",
      ],
      questions: [
        {
          stem: "Where does the family go first?",
          options: ["The library", "The market", "The park", "The school"],
          why: "The story says, “First we go to the library.”",
        },
        {
          stem: "What does the family buy at the market?",
          options: ["Apples and bread", "Two books", "A new kite", "Milk and eggs"],
          why: "At the market they buy apples and bread.",
        },
        {
          stem: "What does the family do at the park?",
          options: ["They play.", "They shop.", "They borrow books.", "They eat dinner."],
          why: "The story says, “Then we play at the park.”",
        },
        {
          stem: "What does the family do last?",
          options: [
            "They go home.",
            "They go to the library.",
            "They shop at the market.",
            "They play at the park.",
          ],
          why: "The last sentence says they go home before dinner.",
        },
        {
          stem: "Which place do they walk past on the street?",
          options: ["The school", "The library", "The market", "The park"],
          why: "They walk down the street “past my school.”",
        },
      ],
    },
  },
  {
    id: "classroom",
    en: "In the Classroom",
    es: "En el salón de clases",
    blurb: ["Six things you see in a classroom.", "Seis cosas que ves en un salón de clases."],
    cats: [
      { id: "furniture", en: "Furniture", es: "Muebles" },
      { id: "wall", en: "On the wall", es: "En la pared" },
    ],
    passage: {
      title: "Our Classroom",
      paras: [
        "Our classroom is bright and busy. Each student has a desk and a chair. The teacher writes the lesson on the board.",
        "A big clock hangs above the board, so we know when it is time for lunch. Our books are on the bookshelf near the window. In the morning, the sun shines through the window onto my desk.",
      ],
      questions: [
        {
          stem: "What does the teacher write the lesson on?",
          options: ["The board", "The desk", "The window", "The clock"],
          why: "The teacher writes the lesson on the board.",
        },
        {
          stem: "What shows the students the time?",
          options: ["The clock", "The board", "The bookshelf", "The chair"],
          why: "The clock hangs above the board, so the students know when it is time for lunch.",
        },
        {
          stem: "Where are the books?",
          options: [
            "On the bookshelf near the window",
            "On the board",
            "Under the clock",
            "On the chair",
          ],
          why: "The story says the books are on the bookshelf near the window.",
        },
        {
          stem: "How do the students know when it is time for lunch?",
          options: [
            "They look at the clock.",
            "They look out the window.",
            "They read the board.",
            "They sit in a chair.",
          ],
          why: "The clock hangs above the board, so they know when it is time for lunch.",
        },
        {
          stem: "What does the sun shine through in the morning?",
          options: ["The window", "The board", "The bookshelf", "The clock"],
          why: "The story says the sun shines through the window onto my desk.",
        },
      ],
    },
  },
  {
    id: "nature",
    en: "Plants and Animals",
    es: "Plantas y animales",
    blurb: [
      "Three plants and three animals you can find outside.",
      "Tres plantas y tres animales que puedes encontrar afuera.",
    ],
    cats: [
      { id: "plant", en: "Plants", es: "Plantas" },
      { id: "animal", en: "Animals", es: "Animales" },
    ],
    passage: {
      title: "A Walk in the Garden",
      paras: [
        "After lunch, we walked to the garden. A tall tree gave us shade. A bird sat on a branch and sang.",
        "My dog ran ahead, but a cat watched quietly from the fence. By the path, I found a red flower. I picked up a big leaf that had fallen from the tree and showed it to my sister.",
      ],
      questions: [
        {
          stem: "What gave the family shade?",
          options: ["A tall tree", "A red flower", "A big leaf", "The fence"],
          why: "The story says, “A tall tree gave us shade.”",
        },
        {
          stem: "What was the bird doing?",
          options: [
            "Sitting on a branch and singing",
            "Running ahead",
            "Watching from the fence",
            "Sleeping on the path",
          ],
          why: "A bird sat on a branch and sang.",
        },
        {
          stem: "What did the cat do?",
          options: [
            "It watched from the fence.",
            "It ran ahead.",
            "It sang.",
            "It fell from the tree.",
          ],
          why: "The cat watched quietly from the fence. The dog was the one that ran ahead.",
        },
        {
          stem: "Where did the leaf come from?",
          options: [
            "It fell from the tree.",
            "It grew by the path.",
            "It came from the fence.",
            "The dog brought it.",
          ],
          why: "The leaf “had fallen from the tree.”",
        },
        {
          stem: "What color was the flower?",
          options: ["Red", "Yellow", "Blue", "White"],
          why: "The story says, “I found a red flower.”",
        },
      ],
    },
  },
];

// One row per word: id, set, en, es, pos, cat (sort bin), meaning, sentence, clue, alt.
const W = (id, set, en, es, pos, cat, meaning, sentence, clue, alt) => ({
  id,
  set,
  en,
  es,
  pos,
  cat,
  meaning,
  sentence,
  clue,
  alt,
});

export const WORDS = [
  // Weather
  W(
    "sunny",
    "weather",
    "sunny",
    "soleado",
    "adjective",
    "dry",
    "Bright, with the sun shining.",
    "The sun is bright, so it is a sunny day.",
    "The sun shines in a clear sky.",
    "A bright yellow sun in a clear blue sky above green hills and a red flower.",
  ),
  W(
    "cloudy",
    "weather",
    "cloudy",
    "nublado",
    "adjective",
    "dry",
    "Full of clouds, with a gray sky.",
    "Gray clouds cover the sky, so it is cloudy.",
    "Many gray clouds cover the sky.",
    "A pale gray sky filled with thick white and gray clouds over green hills.",
  ),
  W(
    "rainy",
    "weather",
    "rainy",
    "lluvioso",
    "adjective",
    "wet",
    "Raining, with water falling from the sky.",
    "Rain falls all day, so it is a rainy day.",
    "Water falls in drops from dark clouds.",
    "A child holding a red umbrella under dark clouds while rain falls and puddles form.",
  ),
  W(
    "windy",
    "weather",
    "windy",
    "ventoso",
    "adjective",
    "dry",
    "With a lot of wind blowing.",
    "The wind blows my kite high on a windy day.",
    "Air moves fast and pushes a kite up.",
    "A red and yellow kite flying high in a blue sky, with wind lines and leaves blowing past a bending tree.",
  ),
  W(
    "snowy",
    "weather",
    "snowy",
    "nevado",
    "adjective",
    "wet",
    "Covered with snow, or with snow falling.",
    "Snow covers the ground, so it is a snowy day.",
    "White flakes fall and cover the ground.",
    "A snowman with a scarf and a pine tree in white snow while snowflakes fall.",
  ),
  W(
    "stormy",
    "weather",
    "stormy",
    "tormentoso",
    "adjective",
    "wet",
    "With strong wind, heavy rain, thunder and lightning.",
    "Thunder and lightning make it a stormy night.",
    "Dark clouds, loud thunder and a flash of light.",
    "Dark storm clouds with a yellow flash of lightning and heavy rain over a gray sea.",
  ),
  // Around town
  W(
    "library",
    "town",
    "library",
    "biblioteca",
    "noun",
    "building",
    "A place where you can read and borrow books.",
    "I borrow books at the library.",
    "You read and borrow books here.",
    "A tall wooden bookshelf full of colorful books next to a stack of books and a reading lamp.",
  ),
  W(
    "market",
    "town",
    "market",
    "mercado",
    "noun",
    "outside",
    "A place where people buy food and other things.",
    "We buy fresh fruit at the market.",
    "People sell fruit and bread at a stand here.",
    "A stand with a red striped awning and baskets of apples, oranges and bread.",
  ),
  W(
    "park",
    "town",
    "park",
    "parque",
    "noun",
    "outside",
    "A place outside with grass and trees where people play.",
    "We swing and play on the grass at the park.",
    "You swing and play outside on the grass.",
    "Green grass with a tree, a bench, a small pond and a swing set.",
  ),
  W(
    "school",
    "town",
    "school",
    "escuela",
    "noun",
    "building",
    "A place where students learn with teachers.",
    "The teacher and the students learn together at school.",
    "Teachers and students learn together here.",
    "A tall red brick building with a flag on a pole and a yellow bus in front.",
  ),
  W(
    "home",
    "town",
    "home",
    "casa",
    "noun",
    "building",
    "The place where you live with your family.",
    "I sleep in my own bed at home.",
    "The place where your family lives.",
    "A small house with a red roof, a green door and a tree, with smoke rising from the chimney.",
  ),
  W(
    "street",
    "town",
    "street",
    "calle",
    "noun",
    "outside",
    "A road in a town where cars and buses go.",
    "Cars and buses drive on the street.",
    "Cars and buses drive on this road.",
    "A gray road with a white crosswalk, a car, a bus and a traffic light between buildings.",
  ),
  // Classroom
  W(
    "desk",
    "classroom",
    "desk",
    "escritorio",
    "noun",
    "furniture",
    "A table where a student sits to read and write.",
    "I write my answers on my desk.",
    "You write on this table at school.",
    "A wooden table with metal legs, an open book and a yellow pencil on top.",
  ),
  W(
    "chair",
    "classroom",
    "chair",
    "silla",
    "noun",
    "furniture",
    "A seat with a back, for one person.",
    "I sit on my chair when the teacher reads.",
    "You sit on this and lean back.",
    "A teal seat with four legs and a high back.",
  ),
  W(
    "clock",
    "classroom",
    "clock",
    "reloj",
    "noun",
    "wall",
    "A round thing on the wall that shows the time.",
    "The clock on the wall shows what time it is.",
    "Its two hands show what time it is.",
    "A round white face with a navy frame and two hands, hanging on a wall.",
  ),
  W(
    "bookshelf",
    "classroom",
    "bookshelf",
    "estante para libros",
    "noun",
    "furniture",
    "A piece of furniture with shelves that holds books.",
    "Our books are on the bookshelf.",
    "Rows of books stand on its shelves.",
    "A tall wooden cabinet with three shelves holding colorful books.",
  ),
  W(
    "board",
    "classroom",
    "board",
    "pizarra",
    "noun",
    "wall",
    "A large flat surface where the teacher writes.",
    "The teacher writes the lesson on the board.",
    "The teacher writes on this big flat wall surface.",
    "A large green panel on a wall with white shapes and lines drawn on it, and chalk below.",
  ),
  W(
    "window",
    "classroom",
    "window",
    "ventana",
    "noun",
    "wall",
    "An opening in a wall with glass, so you can see outside.",
    "I can see the trees through the window.",
    "You look through its glass to see outside.",
    "A white frame with four glass panes and red curtains, showing a blue sky and a green tree outside.",
  ),
  // Plants and animals
  W(
    "tree",
    "nature",
    "tree",
    "árbol",
    "noun",
    "plant",
    "A tall plant with a thick trunk, branches and leaves.",
    "Birds make nests in the tall tree.",
    "A tall plant with a trunk, branches and leaves.",
    "A tall plant with a thick brown trunk, branches and a wide green top on a grassy hill.",
  ),
  W(
    "flower",
    "nature",
    "flower",
    "flor",
    "noun",
    "plant",
    "The colorful part of a plant that smells sweet.",
    "A bee lands on the red flower.",
    "A colorful plant part that bees visit.",
    "A red plant top with round petals and a yellow center on a long green stem, with a bee beside it.",
  ),
  W(
    "leaf",
    "nature",
    "leaf",
    "hoja",
    "noun",
    "plant",
    "A flat green part that grows on a plant or tree.",
    "The wind blew a yellow leaf off the branch.",
    "A flat green part of a tree that can fall in autumn.",
    "One large flat green shape with a center line and side lines, and a drop of water.",
  ),
  W(
    "bird",
    "nature",
    "bird",
    "pájaro",
    "noun",
    "animal",
    "An animal with feathers and wings that can fly.",
    "The bird sings a song in the morning.",
    "An animal with wings and feathers.",
    "A small red animal with a yellow beak and wings, sitting on a brown branch.",
  ),
  W(
    "dog",
    "nature",
    "dog",
    "perro",
    "noun",
    "animal",
    "A pet that barks and wags its tail.",
    "My dog barks and wags its tail.",
    "A pet that barks and wags its tail.",
    "A brown pet with floppy ears and a red collar, standing on green grass.",
  ),
  W(
    "cat",
    "nature",
    "cat",
    "gato",
    "noun",
    "animal",
    "A small pet with soft fur that says meow.",
    "The cat drinks milk and says meow.",
    "A small furry pet that says meow.",
    "An orange pet with pointed ears and whiskers, sitting on green grass.",
  ),
];

export const WORD_BY_ID = Object.freeze(Object.fromEntries(WORDS.map((w) => [w.id, w])));
export const SET_BY_ID = Object.freeze(Object.fromEntries(SETS.map((s) => [s.id, s])));
export const wordsOf = (setId) => WORDS.filter((w) => w.set === setId);

/** Site-relative picture paths (resolve with BASE at run time). Both are generated by tools/build-visual-vocab-art.mjs. */
export const picturePath = (id, ext = "svg") => `pictures/visual-vocab/${id}.${ext}`;

/** The sentence with its target word replaced by a blank of the same length class; null when the word is not found. */
export function clozeParts(w) {
  const re = new RegExp(`\\b${w.en}\\b`, "i");
  const m = re.exec(w.sentence);
  if (!m) return null;
  return [w.sentence.slice(0, m.index), w.sentence.slice(m.index + m[0].length)];
}
