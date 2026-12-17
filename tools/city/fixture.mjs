// A correct episode and the ways to break it. The gate proves it catches every break before it looks at real content.
const P = (extra = {}) => ({
  at: "bridge",
  time: "rain",
  cast: [
    ["mateo", "point"],
    ["okafor", "think"],
  ],
  props: ["stone"],
  alt: [
    "Mateo points at a broken bridge in the rain.",
    "Mateo señala un puente roto bajo la lluvia.",
  ],
  t: [
    "The storm is over, but the bridge is in pieces.",
    "La tormenta terminó, pero el puente está en pedazos.",
  ],
  ...extra,
});
export const goodEpisode = () => ({
  id: "s1-01",
  band: "4-5",
  season: 1,
  n: 1,
  week: 1,
  title: ["The day after", "El día después"],
  klu: "narrate",
  domain: "Listening",
  activity: "a1",
  open: [
    P(),
    P({ say: ["okafor", "Every stone had a sentence on it.", "Cada piedra tenía una oración."] }),
    P(),
  ],
  task: {
    type: "choose",
    clip: [
      "okafor",
      "First we find the stones. Then we clean them.",
      "Primero buscamos las piedras. Luego las limpiamos.",
    ],
    ask: ["What do they do first?", "¿Qué hacen primero?"],
    options: [
      { id: "a", t: ["Find the stones", "Buscar las piedras"], ok: true },
      {
        id: "b",
        t: ["Clean the stones", "Limpiar las piedras"],
        hint: ["That comes after.", "Eso va después."],
      },
      { id: "c", t: ["Go home", "Ir a casa"], hint: ["Nobody says that.", "Nadie dice eso."] },
    ],
    hint: ["Listen again for the order.", "Escucha otra vez el orden."],
  },
  line: {
    mode: "write",
    ask: ["Write what happened, in order.", "Escribe qué pasó, en orden."],
    frame: "First, ___. Then ___.",
    bank: ["storm", "bridge", "then"],
    min: 6,
    need: [
      {
        id: "order",
        label: ["an order word", "una palabra de orden"],
        any: ["first", "then", "next", "after"],
      },
      { id: "what", label: ["what happened", "qué pasó"], any: ["bridge", "storm", "broke*"] },
    ],
    samples: { strong: "First, the storm came. Then the bridge broke.", weak: "The bridge broke." },
    hint: ["Tell two things that happened.", "Cuenta dos cosas que pasaron."],
  },
  strong: [
    P({ t: ["Mr. Okafor carves both sentences.", "El señor Okafor graba las dos oraciones."] }),
  ],
  weak: [
    P({
      t: ["Mr. Okafor asks what came before that.", "El señor Okafor pregunta qué pasó antes."],
    }),
  ],
  end: [P()],
  words: [
    {
      w: "stone",
      es: "piedra",
      def: ["a piece of rock", "un pedazo de roca"],
      pic: "stone",
      ex: "The stone is heavy.",
    },
    {
      w: "storm",
      es: "tormenta",
      def: ["strong wind and rain", "viento y lluvia fuertes"],
      ex: "The storm was loud.",
    },
    {
      w: "sentence",
      es: "oración",
      def: ["words that tell one idea", "palabras que dicen una idea"],
      ex: "Read the sentence.",
    },
  ],
  home: {
    q: ["What old thing does your family keep?", "¿Qué cosa antigua guarda su familia?"],
    frame: "My ___ said that ___.",
  },
  item: "lantern",
  sum: ["A storm broke the bridge.", "Una tormenta rompió el puente."],
});
/** [what is broken, how to break it, words the gate must say] */
export const BREAKS = [
  [
    "missing Spanish",
    (e) => {
      e.open[0].t = ["Only English"];
    },
    /needs \["English"/,
  ],
  [
    "a different number",
    (e) => {
      e.open[0].t = ["It has 12 stones.", "Tiene 15 piedras."];
    },
    /numbers differ/,
  ],
  [
    "no alt text",
    (e) => {
      e.end[0].alt = ["", ""];
    },
    /alt/,
  ],
  [
    "a prop nobody draws",
    (e) => {
      e.open[0].props = ["spaceship"];
    },
    /prop "spaceship"/,
  ],
  [
    "an unreachable strong branch",
    (e) => {
      e.line.samples.strong = "I went home.";
    },
    /strong branch cannot be reached/,
  ],
  [
    "an unreachable weak branch",
    (e) => {
      e.line.samples.weak = "Hello.";
    },
    /weak branch cannot be reached/,
  ],
  [
    "the same two branches",
    (e) => {
      e.weak = e.strong;
    },
    /are the same/,
  ],
  [
    "the answer in the alt text",
    (e) => {
      e.open[0].alt = ["They find the stones.", "Buscan."];
    },
    /given away/,
  ],
  [
    "the answer in a hint",
    (e) => {
      e.task.hint = ["They find the stones first.", "Primero buscan las piedras."];
    },
    /given away/,
  ],
  [
    "two right options",
    (e) => {
      e.task.options[1].ok = true;
    },
    /exactly one/,
  ],
  [
    "an invented tag",
    (e) => {
      e.klu = "describe";
    },
    /klu "describe"/,
  ],
  [
    "the wrong Road week",
    (e) => {
      e.activity = "zzz";
    },
    /not in Road week/,
  ],
  [
    "a level claim",
    (e) => {
      e.sum = ["You are WIDA level 3.", "Eres WIDA nivel 3."];
    },
    /never uses/,
  ],
  [
    "typing in K–1",
    (e) => {
      e.band = "k-1";
    },
    /not used in k-1/,
  ],
];
