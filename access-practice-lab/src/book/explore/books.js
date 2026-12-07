// Story Explorer books: in-repo texts made explorable by data. Contract: validateExploreBook() in ./model.js and
// BOOK-STUDIO.md, "Story Explorer". Rights: every text is one this site already publishes (the `source` of each book is
// checked word for word by tools/book-explore.test.mjs); pictures are the Book Studio's own original illustrations
// (src/book/art.js) and the props below. No outside art.
//
// To add interactions to a book, add entries to a page's `interactions` (vocab, action, explore, setting; at most two
// per page) or to `activities` (sequence, process, cause, motivation, concept). New Spanish is marked needs-review.

const t = (en, es) => ({ en, es });

/**
 * Props: small drawings a scene can place (viewBox 0 0 64 64). `origin` says where each comes from:
 * "decodable:sam-red-hat" = copied verbatim from that book's page art in src/reading-path/decodables.js (the test
 * checks it); "original-shapes" = plain geometric shapes drawn for this layer.
 */
export const PROPS = Object.freeze({
  "red-hat": {
    origin: "decodable:sam-red-hat",
    svg: `<path d="M16 26h32l-4-12H20z" fill="#f2765a" stroke="#17324d" stroke-width="2.5"/>`,
  },
  mat: {
    origin: "decodable:sam-red-hat",
    svg: `<rect x="10" y="42" width="44" height="10" rx="3" fill="#1fa6a2" stroke="#17324d" stroke-width="2.5"/>`,
  },
  mop: {
    origin: "decodable:sam-red-hat",
    svg: `<line x1="20" y1="14" x2="40" y2="48" stroke="#17324d" stroke-width="3"/><rect x="34" y="44" width="16" height="8" rx="3" fill="#eaf4f4" stroke="#17324d" stroke-width="2"/>`,
  },
  sun: {
    origin: "decodable:sam-red-hat",
    svg: `<circle cx="48" cy="16" r="8" fill="#f2c15b" stroke="#17324d" stroke-width="2"/>`,
  },
  table: {
    origin: "original-shapes",
    svg: `<rect x="4" y="22" width="56" height="8" rx="2" fill="#8c6239" stroke="#17324d" stroke-width="2"/><rect x="10" y="30" width="5" height="28" fill="#5e4124"/><rect x="49" y="30" width="5" height="28" fill="#5e4124"/>`,
  },
  chair: {
    origin: "original-shapes",
    svg: `<rect x="18" y="6" width="6" height="52" rx="2" fill="#4a8db7" stroke="#17324d" stroke-width="2"/><rect x="18" y="32" width="30" height="7" rx="2" fill="#4a8db7" stroke="#17324d" stroke-width="2"/><rect x="42" y="39" width="6" height="19" fill="#4a8db7" stroke="#17324d" stroke-width="2"/>`,
  },
  bag: {
    origin: "original-shapes",
    svg: `<path d="M22 24a10 10 0 0 1 20 0" fill="none" stroke="#17324d" stroke-width="3"/><rect x="12" y="24" width="40" height="30" rx="6" fill="#f2c15b" stroke="#17324d" stroke-width="2.5"/><rect x="22" y="34" width="20" height="8" rx="2" fill="#f7f4ec" stroke="#17324d" stroke-width="2"/>`,
  },
  cup: {
    origin: "original-shapes",
    svg: `<path d="M18 18h28l-4 40H22z" fill="#f7f4ec" stroke="#17324d" stroke-width="2.5"/><path d="M45 26h6a6 6 0 0 1 0 12h-7" fill="none" stroke="#17324d" stroke-width="2.5"/>`,
  },
});

const samRedHat = {
  id: "sam-red-hat",
  band: "k-2",
  grades: t("Grades K–2", "Grados K–2"),
  title: t("Sam and the Red Hat", "Sam y el sombrero rojo"),
  blurb: t(
    "Tap the words that move. Put the story in order.",
    "Toca las palabras que se mueven. Ordena el cuento.",
  ),
  source: {
    file: "access-practice-lab/src/reading-path/decodables.js",
    id: "sam-red-hat",
    kind: "decodable",
  },
  reviewStatus: "needs-review",
  actors: {
    sam: { art: "char-sam", label: t("Sam", "Sam"), x: 8, y: 22, w: 30, h: 70 },
    dog: { art: "char-dog", label: t("the dog", "el perro"), x: 60, y: 48, w: 30, h: 44 },
    hat: {
      prop: "red-hat",
      label: t("the red hat", "el sombrero rojo"),
      x: 42,
      y: 52,
      w: 20,
      h: 20,
    },
    mat: { prop: "mat", label: t("the mat", "el tapete"), x: 36, y: 66, w: 32, h: 28 },
    mop: { prop: "mop", label: t("the mop", "el trapeador"), x: 34, y: 30, w: 22, h: 46 },
    sun: { prop: "sun", label: t("the sun", "el sol"), x: 70, y: 0, w: 28, h: 28 },
  },
  pages: [
    {
      id: "p1",
      text: t("Sam has a red hat.", "Sam tiene un sombrero rojo."),
      scene: { bg: "bg-home", actors: ["sam", "hat"] },
      interactions: [
        {
          id: "v-hat",
          kind: "vocab",
          word: "hat",
          actor: "hat",
          motion: "glow",
          say: t("This is Sam's red hat.", "Este es el sombrero rojo de Sam."),
        },
      ],
    },
    {
      id: "p2",
      text: t("The hat is on a mat.", "El sombrero está en un tapete."),
      scene: { bg: "bg-home", actors: ["mat", "hat"] },
    },
    {
      id: "p3",
      text: t("A big dog ran to the mat.", "Un perro grande corrió al tapete."),
      scene: { bg: "bg-home", actors: ["mat", "hat", "dog"] },
      interactions: [
        {
          id: "v-ran",
          kind: "vocab",
          word: "ran",
          actor: "dog",
          motion: "run",
          say: t("The dog runs fast to the mat.", "El perro corre rápido al tapete."),
        },
        {
          id: "x-p3",
          kind: "explore",
          prompt: t("Tap each thing in the picture.", "Toca cada cosa en el dibujo."),
          spots: [
            { actor: "dog", say: t("A big dog.", "Un perro grande.") },
            { actor: "mat", say: t("A mat.", "Un tapete.") },
            { actor: "hat", say: t("A red hat.", "Un sombrero rojo.") },
          ],
        },
      ],
    },
    {
      id: "p4",
      text: t("The dog sat on the red hat!", "¡El perro se sentó en el sombrero rojo!"),
      scene: { bg: "bg-home", actors: ["mat", "hat", "dog"] },
      interactions: [
        {
          id: "v-sat",
          kind: "vocab",
          word: "sat",
          actor: "dog",
          motion: "sit",
          say: t("The dog sits down. Oh no, the hat!", "El perro se sienta. ¡Ay, el sombrero!"),
        },
      ],
    },
    {
      id: "p5",
      text: t("Sam did not get mad. Sam got a mop.", "Sam no se enojó. Sam buscó un trapeador."),
      scene: { bg: "bg-home", actors: ["sam", "mop"] },
      interactions: [
        {
          id: "a-mop",
          kind: "action",
          actor: "mop",
          motion: "shake",
          label: t("Help Sam use the mop", "Ayuda a Sam a usar el trapeador"),
          say: t("Swish, swish. Sam cleans up.", "Fras, fras. Sam limpia."),
        },
      ],
    },
    {
      id: "p6",
      text: t("Sam and the dog nap in the sun.", "Sam y el perro duermen la siesta al sol."),
      scene: { bg: "bg-park", actors: ["sam", "dog", "sun"] },
    },
  ],
  activities: [
    {
      id: "seq",
      kind: "sequence",
      prompt: t("Put the pictures in story order.", "Pon los dibujos en el orden del cuento."),
      items: [
        { id: "s1", page: "p2", text: t("The hat is on a mat.", "El sombrero está en un tapete.") },
        {
          id: "s2",
          page: "p3",
          text: t("A big dog ran to the mat.", "Un perro grande corrió al tapete."),
        },
        {
          id: "s3",
          page: "p4",
          text: t("The dog sat on the red hat!", "¡El perro se sentó en el sombrero rojo!"),
        },
        { id: "s4", page: "p5", text: t("Sam got a mop.", "Sam buscó un trapeador.") },
      ],
      hints: [
        t(
          "What happened first? Find the hat before the dog came.",
          "¿Qué pasó primero? Busca el sombrero antes de que llegara el perro.",
        ),
        t(
          "The dog had to run to the mat before it could sit.",
          "El perro tuvo que correr al tapete antes de sentarse.",
        ),
        t("Go back and read pages 2 to 5 again.", "Vuelve a leer las páginas 2 a 5."),
      ],
    },
  ],
};

const extraChair = {
  id: "extra-chair",
  band: "3-5",
  grades: t("Grades 3–5", "Grados 3–5"),
  title: t("The extra chair", "La silla extra"),
  blurb: t(
    "Find the setting, link causes to effects and use the text to explain why Ana acts.",
    "Encuentra el ambiente, une causas y efectos y usa el texto para explicar por qué actúa Ana.",
  ),
  source: {
    file: "access-practice-lab/content/reading-path/library/texts.json",
    id: "fiction-1",
    kind: "fluency-library",
  },
  reviewStatus: "needs-review",
  actors: {
    learner: {
      art: "char-leo",
      label: t("the new learner", "el estudiante nuevo"),
      x: 4,
      y: 24,
      w: 28,
      h: 70,
    },
    ana: { art: "char-amara", label: t("Ana", "Ana"), x: 66, y: 24, w: 28, h: 70 },
    table: { prop: "table", label: t("the table", "la mesa"), x: 26, y: 50, w: 46, h: 46 },
    chair: {
      prop: "chair",
      label: t("the chair at the end", "la silla del final"),
      x: 44,
      y: 46,
      w: 22,
      h: 48,
    },
    bag: { prop: "bag", label: t("Ana's bag", "la bolsa de Ana"), x: 46, y: 46, w: 16, h: 18 },
    map: { art: "obj-map", label: t("the map", "el mapa"), x: 34, y: 34, w: 30, h: 26 },
  },
  pages: [
    {
      id: "c1",
      text: t("A new learner stood by the table.", "Un estudiante nuevo estaba junto a la mesa."),
      scene: { bg: "bg-classroom", actors: ["learner", "table"] },
      interactions: [
        {
          id: "set-c1",
          kind: "setting",
          prompt: t(
            "Tap the picture to find where the story happens.",
            "Toca el dibujo para encontrar dónde pasa el cuento.",
          ),
          spots: [
            {
              actor: "table",
              word: t("a long table", "una mesa larga"),
              say: t(
                "A long table where students sit.",
                "Una mesa larga donde se sientan los estudiantes.",
              ),
            },
            {
              actor: "learner",
              word: t("a new student, standing", "un estudiante nuevo, de pie"),
              say: t(
                "The new learner is standing. No one is sitting with him yet.",
                "El estudiante nuevo está de pie. Nadie se sienta con él todavía.",
              ),
            },
          ],
          frame: t("The story happens in ___. I see ___.", "El cuento pasa en ___. Veo ___."),
        },
      ],
    },
    {
      id: "c2",
      text: t("All the chairs were full.", "Las sillas estaban ocupadas."),
      scene: { bg: "bg-classroom", actors: ["learner", "table", "ana"] },
    },
    {
      id: "c3",
      text: t(
        "Ana moved her bag from the empty chair at the end.",
        "Ana quitó su bolsa de la silla al final.",
      ),
      scene: { bg: "bg-classroom", actors: ["ana", "chair", "bag"] },
      interactions: [
        {
          id: "v-moved",
          kind: "vocab",
          word: "moved",
          actor: "bag",
          motion: "move-right",
          say: t("Ana moves her bag off the chair.", "Ana quita su bolsa de la silla."),
        },
        {
          id: "a-chair",
          kind: "action",
          actor: "chair",
          motion: "glow",
          label: t("Show the open chair", "Muestra la silla libre"),
          say: t("Now the chair is open.", "Ahora la silla está libre."),
        },
      ],
    },
    {
      id: "c4",
      text: t("“This place is open,” she said.", "«Este lugar está libre», dijo."),
      scene: { bg: "bg-classroom", actors: ["learner", "chair", "ana"] },
    },
    {
      id: "c5",
      text: t("They drew a map of the school together.", "Dibujaron juntos un mapa de la escuela."),
      scene: { bg: "bg-classroom", actors: ["learner", "map", "ana"] },
      interactions: [
        {
          id: "v-drew",
          kind: "vocab",
          word: "drew",
          actor: "map",
          motion: "grow",
          say: t("Line by line, their map grows.", "Línea por línea, su mapa crece."),
        },
      ],
    },
    {
      id: "c6",
      text: t(
        "By lunch, both had learned a new word.",
        "Para el almuerzo, ambos habían aprendido una palabra nueva.",
      ),
      scene: { bg: "bg-classroom", actors: ["learner", "ana"] },
    },
  ],
  activities: [
    {
      id: "why-ana",
      kind: "motivation",
      question: t(
        "Why did Ana move her bag? Tap a sentence that shows why.",
        "¿Por qué quitó Ana su bolsa? Toca una oración que muestre por qué.",
      ),
      evidence: ["c2", "c4"],
      textWords: ["chair", "chairs", "open", "full", "sit", "place", "learner"],
      frame: t(
        "Ana moved her bag because ___. The text says, “___.”",
        "Ana quitó su bolsa porque ___. El texto dice: «___».",
      ),
      hints: [
        t("Look for a sentence about the chairs.", "Busca una oración sobre las sillas."),
        t("What did Ana say after she moved the bag?", "¿Qué dijo Ana después de quitar la bolsa?"),
        t(
          "Think about the new learner. Where could he sit?",
          "Piensa en el estudiante nuevo. ¿Dónde podía sentarse?",
        ),
      ],
    },
    {
      id: "cause-chair",
      kind: "cause",
      prompt: t("Link each cause to its effect.", "Une cada causa con su efecto."),
      pairs: [
        {
          id: "k1",
          cause: t("All the chairs were full.", "Las sillas estaban ocupadas."),
          effect: t(
            "The new learner had to stand.",
            "El estudiante nuevo tuvo que quedarse de pie.",
          ),
        },
        {
          id: "k2",
          cause: t("Ana moved her bag.", "Ana quitó su bolsa."),
          effect: t("The chair at the end was open.", "La silla del final quedó libre."),
        },
        {
          id: "k3",
          cause: t("They drew a map together.", "Dibujaron un mapa juntos."),
          effect: t("Both learned a new word.", "Los dos aprendieron una palabra nueva."),
        },
      ],
      hints: [
        t(
          "A cause makes something happen. Ask: what happened because of this?",
          "Una causa hace que algo pase. Pregunta: ¿qué pasó por esto?",
        ),
        t(
          "Read the effects. Which one could only happen after a bag moves?",
          "Lee los efectos. ¿Cuál solo puede pasar después de mover una bolsa?",
        ),
      ],
    },
    {
      id: "seq-chair",
      kind: "sequence",
      prompt: t("Put the events in order.", "Pon los sucesos en orden."),
      items: [
        {
          id: "e1",
          page: "c1",
          text: t(
            "A new learner stood by the table.",
            "Un estudiante nuevo estaba junto a la mesa.",
          ),
        },
        { id: "e2", page: "c3", text: t("Ana moved her bag.", "Ana quitó su bolsa.") },
        {
          id: "e3",
          page: "c4",
          text: t("Ana said the place was open.", "Ana dijo que el lugar estaba libre."),
        },
        {
          id: "e4",
          page: "c5",
          text: t("They drew a map of the school.", "Dibujaron un mapa de la escuela."),
        },
      ],
      hints: [
        t(
          "Start with the problem: someone needs a place to sit.",
          "Empieza con el problema: alguien necesita dónde sentarse.",
        ),
        t("Ana acts before she speaks.", "Ana actúa antes de hablar."),
      ],
    },
  ],
};

const shadowMoves = {
  id: "shadow-moves",
  band: "6-8",
  grades: t("Grades 6–8", "Grados 6–8"),
  title: t("A shadow moves", "Una sombra se mueve"),
  blurb: t(
    "Order the steps of the investigation, move the light, and explain where the shadow falls.",
    "Ordena los pasos de la investigación, mueve la luz y explica dónde cae la sombra.",
  ),
  source: {
    file: "access-practice-lab/content/reading-path/library/texts.json",
    id: "nonfiction-1",
    kind: "fluency-library",
  },
  reviewStatus: "needs-review",
  actors: {
    scientist: {
      art: "char-scientist",
      label: t("the scientist", "la científica"),
      x: 70,
      y: 20,
      w: 28,
      h: 74,
    },
    lamp: { art: "obj-lightbulb", label: t("the light", "la luz"), x: 8, y: 6, w: 22, h: 26 },
    cup: { prop: "cup", label: t("the cup", "la taza"), x: 40, y: 40, w: 18, h: 22 },
    table: { prop: "table", label: t("the table", "la mesa"), x: 20, y: 54, w: 56, h: 42 },
  },
  pages: [
    {
      id: "n1",
      text: t(
        "An object blocks light and makes a shadow.",
        "Un objeto bloquea la luz y hace una sombra.",
      ),
      scene: { bg: "bg-lab", actors: ["table", "cup", "lamp"] },
      interactions: [
        {
          id: "v-blocks",
          kind: "vocab",
          word: "blocks",
          actor: "cup",
          motion: "glow",
          say: t(
            "Light cannot pass through the cup, so a dark shape forms behind it.",
            "La luz no atraviesa la taza, así que se forma una figura oscura detrás.",
          ),
        },
      ],
    },
    {
      id: "n2",
      text: t(
        "A shadow can change when the light or the object moves.",
        "La sombra cambia cuando se mueve la luz o el objeto.",
      ),
      scene: { bg: "bg-lab", actors: ["table", "cup", "lamp", "scientist"] },
    },
    {
      id: "n3",
      text: t("Put a cup on a table.", "Pon una taza en una mesa."),
      scene: { bg: "bg-lab", actors: ["table", "cup"] },
    },
    {
      id: "n4",
      text: t("Shine a light from one side.", "Ilumínala desde un lado."),
      scene: { bg: "bg-lab", actors: ["table", "cup", "lamp"] },
      interactions: [
        {
          id: "a-shine",
          kind: "action",
          actor: "lamp",
          motion: "glow",
          label: t("Turn on the light", "Enciende la luz"),
          say: t("The light shines from the left side.", "La luz brilla desde el lado izquierdo."),
        },
      ],
    },
    {
      id: "n5",
      text: t("Move the light to the other side.", "Mueve la luz al otro lado."),
      scene: { bg: "bg-lab", actors: ["table", "cup", "lamp", "scientist"] },
      interactions: [
        {
          id: "v-move",
          kind: "vocab",
          word: "move",
          actor: "lamp",
          motion: "move-right",
          say: t(
            "The light travels to the other side of the cup.",
            "La luz pasa al otro lado de la taza.",
          ),
        },
      ],
    },
    {
      id: "n6",
      text: t("Watch where the shadow goes.", "Mira adónde va la sombra."),
      scene: { bg: "bg-lab", actors: ["table", "cup", "scientist"] },
    },
    {
      id: "n7",
      text: t(
        "Never point a bright light at anyone’s eyes.",
        "Nunca apuntes una luz brillante a los ojos.",
      ),
      scene: { bg: "bg-lab", actors: ["scientist", "lamp"] },
    },
  ],
  activities: [
    {
      id: "steps",
      kind: "process",
      prompt: t(
        "Put the investigation steps in order.",
        "Pon los pasos de la investigación en orden.",
      ),
      items: [
        { id: "q1", page: "n3", text: t("Put a cup on a table.", "Pon una taza en una mesa.") },
        {
          id: "q2",
          page: "n4",
          text: t("Shine a light from one side.", "Ilumínala desde un lado."),
        },
        {
          id: "q3",
          page: "n5",
          text: t("Move the light to the other side.", "Mueve la luz al otro lado."),
        },
        {
          id: "q4",
          page: "n6",
          text: t("Watch where the shadow goes.", "Mira adónde va la sombra."),
        },
      ],
      hints: [
        t(
          "You need something to make a shadow before you can shine a light on it.",
          "Necesitas algo que haga sombra antes de iluminarlo.",
        ),
        t(
          "You can only move the light after it is shining.",
          "Solo puedes mover la luz después de encenderla.",
        ),
        t("The last step is to observe the result.", "El último paso es observar el resultado."),
      ],
    },
    {
      id: "shadow-lab",
      kind: "concept",
      model: "shadow",
      prompt: t(
        "Move the light with the slider or the arrow keys. Watch the shadow. Then answer.",
        "Mueve la luz con el control deslizante o las flechas. Mira la sombra. Luego responde.",
      ),
      questions: [
        {
          light: 12,
          ask: t(
            "The light is far to the left. Where does the shadow fall?",
            "La luz está muy a la izquierda. ¿Dónde cae la sombra?",
          ),
        },
        {
          light: 88,
          ask: t(
            "The light is far to the right. Where does the shadow fall?",
            "La luz está muy a la derecha. ¿Dónde cae la sombra?",
          ),
        },
        {
          light: 50,
          ask: t(
            "The light is right above the cup. Where is the shadow?",
            "La luz está justo encima de la taza. ¿Dónde está la sombra?",
          ),
        },
      ],
      frame: t(
        "When the light is on the ___ side, the shadow falls on the ___ side, because ___.",
        "Cuando la luz está del lado ___, la sombra cae del lado ___, porque ___.",
      ),
      textWords: ["light", "blocks", "side", "opposite", "cup", "shadow"],
      hints: [
        t(
          "Light travels in straight lines. Trace a line from the light past the top of the cup.",
          "La luz viaja en línea recta. Traza una línea desde la luz pasando por la parte de arriba de la taza.",
        ),
        t(
          "Try it: put the slider where the question says and look at the dark shape.",
          "Pruébalo: pon el control donde dice la pregunta y mira la figura oscura.",
        ),
      ],
    },
    {
      id: "cause-shadow",
      kind: "cause",
      prompt: t("Link each cause to its effect.", "Une cada causa con su efecto."),
      pairs: [
        {
          id: "m1",
          cause: t("The cup blocks the light.", "La taza bloquea la luz."),
          effect: t("A shadow forms behind the cup.", "Se forma una sombra detrás de la taza."),
        },
        {
          id: "m2",
          cause: t("The light moves to the other side.", "La luz pasa al otro lado."),
          effect: t("The shadow moves to the opposite side.", "La sombra pasa al lado opuesto."),
        },
        {
          id: "m3",
          cause: t("The light is right above the cup.", "La luz está justo encima de la taza."),
          effect: t(
            "The shadow is short and under the cup.",
            "La sombra es corta y queda debajo de la taza.",
          ),
        },
      ],
      hints: [
        t(
          "Use the light lab: each cause is something you can try with the slider.",
          "Usa el laboratorio de luz: cada causa es algo que puedes probar con el control.",
        ),
        t(
          "A shadow is always on the side away from the light.",
          "La sombra siempre está del lado contrario a la luz.",
        ),
      ],
    },
  ],
};

export const EXPLORE_BOOKS = Object.freeze([samRedHat, extraChair, shadowMoves]);
export const exploreBookById = (id) => EXPLORE_BOOKS.find((b) => b.id === id) || null;
