// Language functions for the Art Museum Tour, one set per grade band. A function names the thinking move
// (describe, notice, compare, give an opinion with evidence, tell the story) and carries the English support for it:
// a Tier 1 starter, Tier 2/3 sentence frames, connector words for the word bank, and the move the written check
// looks for. The move is the same at every tier; the frames grow more academic from band to band.
// Spanish is a draft for native-speaker review.

export const TASK_KINDS = Object.freeze(["describe", "notice", "compare", "opinion", "story"]);

const p = (en, es) => ({ en, es });
const COLORS = [
  "red",
  "blue",
  "yellow",
  "green",
  "orange",
  "purple",
  "pink",
  "black",
  "white",
  "brown",
  "gray",
  "gold",
];

const MOVES = {
  detail: {
    id: "detail",
    en: "Name a detail you can see (a color, a shape, a thing).",
    es: "Nombra un detalle que veas (un color, una forma, una cosa).",
    markers: [
      ...COLORS,
      "see",
      "circle",
      "square",
      "triangle",
      "line",
      "lines",
      "shape",
      "shapes",
      "big",
      "small",
      "shows",
      "there",
    ],
  },
  notice: {
    id: "notice",
    en: "Say what you notice: use notice, see, or look.",
    es: "Di lo que observas: usa notice, see o look.",
    markers: [
      "notice",
      "noticed",
      "see",
      "saw",
      "look",
      "looks",
      "spot",
      "spotted",
      "observe",
      "observed",
      "wonder",
      "detail",
    ],
  },
  compare: {
    id: "compare",
    en: "Use a comparing word: both, same, different, but, or more.",
    es: "Usa una palabra para comparar: both, same, different, but o more.",
    markers: [
      "both",
      "but",
      "same",
      "different",
      "alike",
      "while",
      "whereas",
      "unlike",
      "similar",
      "similarly",
      "more",
      "less",
      "also",
      "however",
      "than",
    ],
  },
  reason: {
    id: "reason",
    en: "Give a reason: use because or since.",
    es: "Da una razón: usa because o since.",
    markers: ["because", "since", "so", "reason", "evidence", "shows"],
  },
  sequence: {
    id: "sequence",
    en: "Use a time word: first, then, next, or finally.",
    es: "Usa una palabra de tiempo: first, then, next o finally.",
    markers: [
      "first",
      "then",
      "next",
      "after",
      "before",
      "later",
      "finally",
      "once",
      "one day",
      "when",
      "suddenly",
      "at last",
    ],
  },
};

const conn = (...pairs) => pairs.map(([en, es]) => p(en, es));

export const FUNCTIONS = Object.freeze({
  K: {
    describe: {
      name: p("Describe", "Describir"),
      move: MOVES.detail,
      starter: p("I see…", "Veo…"),
      frames: [p("I see a ___.", "Veo un/una ___."), p("It is ___.", "Es ___.")],
      connectors: conn(["and", "y"]),
    },
    notice: {
      name: p("Notice", "Observar"),
      move: MOVES.notice,
      starter: p("I see…", "Veo…"),
      frames: [p("I see a ___.", "Veo un/una ___."), p("Look! A ___.", "¡Mira! Un/una ___.")],
      connectors: conn(["look", "mira"], ["see", "ver"]),
    },
    compare: {
      name: p("Compare", "Comparar"),
      move: MOVES.compare,
      starter: p("Both…", "Las dos…"),
      frames: [
        p("Both have ___.", "Las dos tienen ___."),
        p("This one is ___, but that one is ___.", "Esta es ___, pero esa es ___."),
      ],
      connectors: conn(["both", "las dos"], ["but", "pero"]),
    },
    opinion: {
      name: p("Give an opinion", "Dar una opinión"),
      move: MOVES.reason,
      starter: p("I like it because…", "Me gusta porque…"),
      frames: [p("I like ___ because ___.", "Me gusta ___ porque ___.")],
      connectors: conn(["because", "porque"], ["like", "gustar"]),
    },
    story: {
      name: p("Tell the story", "Contar la historia"),
      move: MOVES.sequence,
      starter: p("First…", "Primero…"),
      frames: [p("First, ___.", "Primero, ___."), p("Then, ___.", "Luego, ___.")],
      connectors: conn(["first", "primero"], ["then", "luego"]),
    },
  },
  1: {
    describe: {
      name: p("Describe", "Describir"),
      move: MOVES.detail,
      starter: p("In this picture I see…", "En este cuadro veo…"),
      frames: [
        p("I see a ___ ___.", "Veo un/una ___ ___."),
        p("The ___ is ___.", "El/la ___ es ___."),
      ],
      connectors: conn(["and", "y"], ["there is", "hay"]),
    },
    notice: {
      name: p("Notice", "Observar"),
      move: MOVES.notice,
      starter: p("I notice…", "Observo…"),
      frames: [
        p("I notice a ___ near the ___.", "Observo un/una ___ cerca de ___."),
        p("I see ___ in the ___.", "Veo ___ en ___."),
      ],
      connectors: conn(["near", "cerca de"], ["on", "sobre"]),
    },
    compare: {
      name: p("Compare", "Comparar"),
      move: MOVES.compare,
      starter: p("Both pictures…", "Los dos cuadros…"),
      frames: [
        p("Both pictures have ___.", "Los dos cuadros tienen ___."),
        p("This one has ___, but that one has ___.", "Este tiene ___, pero ese tiene ___."),
      ],
      connectors: conn(["both", "los dos"], ["but", "pero"], ["same", "igual"]),
    },
    opinion: {
      name: p("Give an opinion", "Dar una opinión"),
      move: MOVES.reason,
      starter: p("My favorite is… because…", "Mi favorito es… porque…"),
      frames: [
        p("My favorite is ___ because ___.", "Mi favorito es ___ porque ___."),
        p("I like the ___ because ___.", "Me gusta ___ porque ___."),
      ],
      connectors: conn(["because", "porque"], ["favorite", "favorito"]),
    },
    story: {
      name: p("Tell the story", "Contar la historia"),
      move: MOVES.sequence,
      starter: p("First… Then…", "Primero… Luego…"),
      frames: [
        p("First, the ___ ___.", "Primero, el/la ___ ___."),
        p("Then, ___.", "Luego, ___."),
        p("At the end, ___.", "Al final, ___."),
      ],
      connectors: conn(["first", "primero"], ["then", "luego"], ["next", "después"]),
    },
  },
  "2-3": {
    describe: {
      name: p("Describe", "Describir"),
      move: MOVES.detail,
      starter: p("This artwork shows…", "Esta obra muestra…"),
      frames: [
        p("This artwork shows ___.", "Esta obra muestra ___."),
        p("In the front, I see ___. In the back, I see ___.", "Adelante veo ___. Atrás veo ___."),
      ],
      connectors: conn(
        ["in the front", "adelante"],
        ["in the back", "atrás"],
        ["there are", "hay"],
      ),
    },
    notice: {
      name: p("Notice details", "Observar detalles"),
      move: MOVES.notice,
      starter: p("I notice… I wonder…", "Observo… Me pregunto…"),
      frames: [
        p("I notice ___. It makes me wonder ___.", "Observo ___. Me hace preguntarme ___."),
        p("When I look closely, I see ___.", "Cuando miro de cerca, veo ___."),
      ],
      connectors: conn(["closely", "de cerca"], ["I wonder", "me pregunto"]),
    },
    compare: {
      name: p("Compare", "Comparar"),
      move: MOVES.compare,
      starter: p("Both artworks… but…", "Las dos obras… pero…"),
      frames: [
        p("Both artworks ___.", "Las dos obras ___."),
        p("The first one ___, but the second one ___.", "La primera ___, pero la segunda ___."),
      ],
      connectors: conn(
        ["both", "las dos"],
        ["but", "pero"],
        ["different", "diferente"],
        ["more", "más"],
      ),
    },
    opinion: {
      name: p("Opinion with evidence", "Opinión con evidencia"),
      move: MOVES.reason,
      starter: p("I think… because…", "Pienso que… porque…"),
      frames: [
        p(
          "I think ___ is the best choice because ___.",
          "Pienso que ___ es la mejor opción porque ___.",
        ),
        p("One reason is ___. I can see it in ___.", "Una razón es ___. Lo veo en ___."),
      ],
      connectors: conn(["because", "porque"], ["for example", "por ejemplo"]),
    },
    story: {
      name: p("Tell the story", "Contar la historia"),
      move: MOVES.sequence,
      starter: p("One day… Then… Finally…", "Un día… Luego… Al final…"),
      frames: [
        p("One day, ___.", "Un día, ___."),
        p("Then ___, so ___.", "Luego ___, así que ___."),
        p("Finally, ___.", "Al final, ___."),
      ],
      connectors: conn(["one day", "un día"], ["then", "luego"], ["finally", "al final"]),
    },
  },
  "3-5": {
    describe: {
      name: p("Describe", "Describir"),
      move: MOVES.detail,
      starter: p("The artist shows…", "El artista muestra…"),
      frames: [
        p("The artist shows ___ by using ___.", "El artista muestra ___ usando ___."),
        p(
          "In the foreground there is ___, and in the background there is ___.",
          "En el primer plano hay ___ y en el fondo hay ___.",
        ),
      ],
      connectors: conn(
        ["foreground", "primer plano"],
        ["background", "fondo"],
        ["by using", "usando"],
      ),
    },
    notice: {
      name: p("Notice details", "Observar detalles"),
      move: MOVES.notice,
      starter: p("A detail I notice is…", "Un detalle que observo es…"),
      frames: [
        p("A detail I notice is ___. It shows ___.", "Un detalle que observo es ___. Muestra ___."),
        p(
          "At first I saw ___, but when I looked closer I noticed ___.",
          "Primero vi ___, pero al mirar de cerca observé ___.",
        ),
      ],
      connectors: conn(["at first", "al principio"], ["closer", "más de cerca"]),
    },
    compare: {
      name: p("Compare and contrast", "Comparar y contrastar"),
      move: MOVES.compare,
      starter: p("Both… However…", "Las dos… Sin embargo…"),
      frames: [
        p("Both artworks ___. However, ___.", "Las dos obras ___. Sin embargo, ___."),
        p("___ uses ___, while ___ uses ___.", "___ usa ___, mientras que ___ usa ___."),
      ],
      connectors: conn(
        ["however", "sin embargo"],
        ["while", "mientras que"],
        ["similar", "parecido"],
      ),
    },
    opinion: {
      name: p("Opinion with evidence", "Opinión con evidencia"),
      move: MOVES.reason,
      starter: p("In my opinion… because…", "En mi opinión… porque…"),
      frames: [
        p("In my opinion, ___ because ___.", "En mi opinión, ___ porque ___."),
        p("The evidence is ___, which shows ___.", "La evidencia es ___, lo que muestra ___."),
      ],
      connectors: conn(
        ["in my opinion", "en mi opinión"],
        ["because", "porque"],
        ["evidence", "evidencia"],
      ),
    },
    story: {
      name: p("Tell the story behind it", "Contar la historia detrás"),
      move: MOVES.sequence,
      starter: p("Before this moment… Next… Finally…", "Antes de este momento… Después… Al final…"),
      frames: [
        p("Before this moment, ___.", "Antes de este momento, ___."),
        p("Next, ___ because ___.", "Después, ___ porque ___."),
        p("Finally, ___.", "Al final, ___."),
      ],
      connectors: conn(["before", "antes"], ["next", "después"], ["finally", "al final"]),
    },
  },
  "6-8": {
    describe: {
      name: p("Describe and analyze", "Describir y analizar"),
      move: MOVES.detail,
      starter: p("The composition shows…", "La composición muestra…"),
      frames: [
        p(
          "The composition shows ___, arranged so that ___.",
          "La composición muestra ___, organizado de modo que ___.",
        ),
        p(
          "The artist uses ___ to create a sense of ___.",
          "El artista usa ___ para crear una sensación de ___.",
        ),
      ],
      connectors: conn(
        ["composition", "composición"],
        ["to create", "para crear"],
        ["contrast", "contraste"],
      ),
    },
    notice: {
      name: p("Observe and infer", "Observar e inferir"),
      move: MOVES.notice,
      starter: p("I notice… which suggests…", "Observo… lo que sugiere…"),
      frames: [
        p("I notice ___, which suggests ___.", "Observo ___, lo que sugiere ___."),
        p(
          "A detail that is easy to miss is ___; it matters because ___.",
          "Un detalle fácil de pasar por alto es ___; importa porque ___.",
        ),
      ],
      connectors: conn(["suggests", "sugiere"], ["implies", "implica"]),
    },
    compare: {
      name: p("Compare and contrast", "Comparar y contrastar"),
      move: MOVES.compare,
      starter: p("Whereas… both…", "Mientras que… las dos…"),
      frames: [
        p("Whereas ___ ___, ___ ___.", "Mientras que ___ ___, ___ ___."),
        p(
          "Both works ___; however, they differ in ___.",
          "Las dos obras ___; sin embargo, se diferencian en ___.",
        ),
      ],
      connectors: conn(
        ["whereas", "mientras que"],
        ["however", "sin embargo"],
        ["similarly", "de manera similar"],
      ),
    },
    opinion: {
      name: p("Argue with evidence", "Argumentar con evidencia"),
      move: MOVES.reason,
      starter: p(
        "I would argue… because… Someone might say…",
        "Yo diría… porque… Alguien podría decir…",
      ),
      frames: [
        p("I would argue that ___ because ___.", "Yo diría que ___ porque ___."),
        p(
          "Some viewers might say ___, but the evidence of ___ shows ___.",
          "Algunos podrían decir ___, pero la evidencia de ___ muestra ___.",
        ),
      ],
      connectors: conn(
        ["I would argue", "yo diría"],
        ["because", "porque"],
        ["evidence", "evidencia"],
        ["although", "aunque"],
      ),
    },
    story: {
      name: p("Narrate the story behind it", "Narrar la historia detrás"),
      move: MOVES.sequence,
      starter: p(
        "Before the artist… Later… In the end…",
        "Antes de que el artista… Más tarde… Al final…",
      ),
      frames: [
        p("Before ___, ___.", "Antes de ___, ___."),
        p("Later, ___, which led to ___.", "Más tarde, ___, lo que llevó a ___."),
        p("In the end, ___.", "Al final, ___."),
      ],
      connectors: conn(
        ["before", "antes"],
        ["later", "más tarde"],
        ["which led to", "lo que llevó a"],
      ),
    },
  },
});
