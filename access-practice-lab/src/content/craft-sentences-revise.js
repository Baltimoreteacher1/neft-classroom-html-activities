// Sentence Lab revision items, original, tied to class subjects.
// Compare: two versions of one idea. `meaning` is same | exact | changed; `changes` are the tags from
//   src/lang/craft-sentence-revise.js CHANGE_TAGS; `frames` are because/but/so sentences, each tagged with the change it
//   describes (a frame is right when its tag is one of `changes`).
// Precise words: `s` holds the vague word in braces; `ok` words fit this sentence, `no` words do not, each with a
//   short meaning note (English, Spanish).
const bi = (en, es) => ({ en, es });
const V = (band, grade, subject, v1, v2, meaning, changes, frames) => ({
  band,
  grade,
  subject,
  v1,
  v2,
  meaning,
  changes,
  frames: frames.map(([text, tag]) => ({ text, tag })),
});
const W = (band, grade, subject, s, ok, no) => ({
  band,
  grade,
  subject,
  s,
  ok: ok.map(([word, en, es]) => ({ word, note: bi(en, es) })),
  no: no.map(([word, en, es]) => ({ word, note: bi(en, es) })),
});

const COMPARE = [
  V(
    "3-5",
    3,
    "science",
    "The ice melted because the sun came out.",
    "The sun came out, so the ice melted.",
    "same",
    ["first"],
    [
      [
        "Version 2 tells the cause first, so the reader thinks about the sun before the ice.",
        "first",
      ],
      ["Version 2 uses more exact words, so we know how much ice melted.", "exact"],
      ["Version 2 adds where the ice was, so the reader can picture it.", "detail"],
    ],
  ),
  V(
    "3-5",
    3,
    "math",
    "Sam has more stickers than Ana.",
    "Sam has 8 more stickers than Ana.",
    "exact",
    ["exact"],
    [
      ["Version 2 gives a number, so the reader knows how many more stickers Sam has.", "exact"],
      ["Version 2 puts Ana first, so Ana gets the attention.", "first"],
      ["Version 2 uses but, so the two ideas now contrast.", "link"],
    ],
  ),
  V(
    "3-5",
    4,
    "social studies",
    "The farmers stayed because the river flooded.",
    "The farmers stayed although the river flooded.",
    "changed",
    ["link"],
    [
      ["Version 2 uses although, so the flood is now a surprise instead of a reason.", "link"],
      ["Version 2 gives the exact date, so we know when the river flooded.", "exact"],
      ["Version 2 tells about the flood first, so the flood gets the attention.", "first"],
    ],
  ),
  V(
    "3-5",
    4,
    "ela",
    "The dog went across the yard.",
    "The dog limped across the yard.",
    "exact",
    ["exact"],
    [
      ["Version 2 uses limped, so the reader knows the dog is hurt.", "exact"],
      ["Version 2 adds a new character, but the yard stays the same.", "detail"],
      ["Version 2 uses so, so the ideas now show a result.", "link"],
    ],
  ),
  V(
    "3-5",
    5,
    "science",
    "Seeds need water.",
    "Seeds need water and warm soil to sprout.",
    "exact",
    ["detail"],
    [
      ["Version 2 adds warm soil, so the reader learns more about what seeds need.", "detail"],
      ["Version 2 starts with the soil, so the soil gets the attention.", "first"],
      ["Version 2 uses but, so the two ideas contrast.", "link"],
    ],
  ),
  V(
    "3-5",
    5,
    "math",
    "Because 4 times 5 is 20, a 4 by 5 rectangle has an area of 20 square units.",
    "A 4 by 5 rectangle has an area of 20 square units because 4 times 5 is 20.",
    "same",
    ["first"],
    [
      ["Version 2 starts with the area, so the reader sees the answer before the reason.", "first"],
      ["Version 2 uses a more exact unit, so the area is clearer.", "exact"],
      ["Version 2 uses so instead of because, but the facts stay the same.", "link"],
    ],
  ),
  V(
    "6-8",
    6,
    "math",
    "The price went up a lot.",
    "The price went up by 25 percent.",
    "exact",
    ["exact"],
    [
      [
        "Version 2 gives a percent, so the reader can compare it with other price changes.",
        "exact",
      ],
      ["Version 2 begins with the percent, so the percent gets the emphasis.", "first"],
      ["Version 2 adds although, but the meaning stays the same.", "link"],
    ],
  ),
  V(
    "6-8",
    6,
    "science",
    "The team tested the bridge after the storm ended.",
    "The team tested the bridge before the storm ended.",
    "changed",
    ["link"],
    [
      ["Version 2 uses before instead of after, so the test now happens during the storm.", "link"],
      ["Version 2 gives the exact time, so the reader knows the hour of the test.", "exact"],
      ["Version 2 adds the name of the team, but the order of events stays the same.", "detail"],
    ],
  ),
  V(
    "6-8",
    7,
    "social studies",
    "Although the law passed, many towns ignored it.",
    "Many towns ignored the law, although it passed.",
    "same",
    ["first"],
    [
      ["Version 2 starts with the towns, so the reader focuses on what the towns did.", "first"],
      ["Version 2 swaps although for because, so the law now causes the problem.", "link"],
      ["Version 2 names the exact towns, so the reader knows where it happened.", "exact"],
    ],
  ),
  V(
    "6-8",
    7,
    "ela",
    "The girl said she was fine.",
    "The girl whispered that she was fine, staring at the floor.",
    "exact",
    ["exact", "detail"],
    [
      ["Version 2 uses whispered, so the reader hears how quietly she speaks.", "exact"],
      ["Version 2 adds that she stares at the floor, so the reader may doubt her.", "detail"],
      ["Version 2 starts with the floor, so the floor gets the attention.", "first"],
    ],
  ),
  V(
    "6-8",
    8,
    "science",
    "Sea levels are rising because the ice caps are shrinking.",
    "Sea levels are rising, and the ice caps are shrinking.",
    "changed",
    ["link"],
    [
      ["Version 2 uses and, so it no longer says that one fact causes the other.", "link"],
      ["Version 2 puts the ice caps first, so the ice caps get the attention.", "first"],
      ["Version 2 gives an exact amount, so the reader knows how fast the ice melts.", "exact"],
    ],
  ),
  V(
    "6-8",
    8,
    "math",
    "The data show a relationship between study time and test scores.",
    "The data show a positive linear association between study time and test scores.",
    "exact",
    ["exact"],
    [
      [
        "Version 2 names the kind of association, so the reader knows scores rise as study time rises.",
        "exact",
      ],
      ["Version 2 uses because, so it now claims that studying causes higher scores.", "link"],
      ["Version 2 starts with test scores, so the scores get the emphasis.", "first"],
    ],
  ),
];

const PRECISE = [
  W(
    "3-5",
    3,
    "math",
    "We used a ruler to find the {thing} of the pencil.",
    [
      [
        "length",
        "how long something is, from end to end",
        "cuánto mide algo de un extremo al otro",
      ],
      [
        "measurement",
        "a number with a unit that tells a size",
        "un número con una unidad que dice un tamaño",
      ],
    ],
    [
      [
        "weight",
        "how heavy something is; a ruler cannot show it",
        "cuánto pesa algo; una regla no lo muestra",
      ],
      ["area", "the space a flat shape covers", "el espacio que cubre una figura plana"],
    ],
  ),
  W(
    "3-5",
    3,
    "science",
    "The caterpillar {changed} into a butterfly.",
    [
      ["transformed", "changed completely in form", "cambió por completo de forma"],
      [
        "developed",
        "grew and changed step by step over time",
        "creció y cambió paso a paso con el tiempo",
      ],
    ],
    [
      ["moved", "went to a new place, not a new form", "fue a otro lugar, no a otra forma"],
      ["shrank", "got smaller", "se hizo más pequeño"],
    ],
  ),
  W(
    "3-5",
    4,
    "social studies",
    "The {stuff} from the factories was shipped by train.",
    [
      ["goods", "things that are made to be sold", "cosas que se hacen para vender"],
      [
        "products",
        "things a business or a factory makes",
        "cosas que hace una empresa o una fábrica",
      ],
    ],
    [
      [
        "workers",
        "people; a factory ships what it makes",
        "personas; una fábrica envía lo que hace",
      ],
      [
        "money",
        "what people pay, not what a factory makes",
        "lo que la gente paga, no lo que hace una fábrica",
      ],
    ],
  ),
  W(
    "3-5",
    4,
    "ela",
    "The author {says} that the forest is dangerous without stating it directly.",
    [
      [
        "suggests",
        "gives hints without saying it straight out",
        "da pistas sin decirlo directamente",
      ],
      [
        "implies",
        "means something without saying it in words",
        "quiere decir algo sin decirlo con palabras",
      ],
    ],
    [
      [
        "asks",
        "poses a question, not an idea about the forest",
        "hace una pregunta, no da una idea sobre el bosque",
      ],
      [
        "denies",
        "says something is not true, the opposite here",
        "dice que algo no es verdad, lo contrario aquí",
      ],
    ],
  ),
  W(
    "3-5",
    5,
    "math",
    "The {number} of 3, 5 and 7 is 15.",
    [
      ["sum", "the answer when you add", "el resultado de sumar"],
      ["total", "the whole amount after adding", "la cantidad completa después de sumar"],
    ],
    [
      [
        "product",
        "the answer when you multiply; 3 times 5 times 7 is 105",
        "el resultado de multiplicar; 3 por 5 por 7 es 105",
      ],
      ["difference", "the answer when you subtract", "el resultado de restar"],
    ],
  ),
  W(
    "3-5",
    5,
    "science",
    "The {thing} that made the puddle dry up was the hot sun.",
    [
      ["cause", "what makes something happen", "lo que hace que algo pase"],
      [
        "factor",
        "one of the things that helps make a result happen",
        "una de las cosas que ayuda a que pase un resultado",
      ],
    ],
    [
      [
        "result",
        "what happens after; the dry puddle is the result",
        "lo que pasa después; el charco seco es el resultado",
      ],
      ["evidence", "facts that show something is true", "datos que muestran que algo es verdad"],
    ],
  ),
  W(
    "6-8",
    6,
    "math",
    "The {amount} of boys to girls in our class is 2 to 3.",
    [
      [
        "ratio",
        "a comparison of two quantities, like 2 to 3",
        "una comparación de dos cantidades, como 2 a 3",
      ],
      [
        "part-to-part ratio",
        "a ratio that compares one part of a group with another part",
        "una razón que compara una parte de un grupo con otra parte",
      ],
    ],
    [
      [
        "total",
        "the whole amount; the class has 5 parts in all",
        "la cantidad completa; la clase tiene 5 partes en total",
      ],
      [
        "rate",
        "compares quantities with different units, like miles per hour",
        "compara cantidades con unidades distintas, como millas por hora",
      ],
    ],
  ),
  W(
    "6-8",
    6,
    "science",
    "The data {show} that plants may grow taller with more light.",
    [
      [
        "suggest",
        "support an idea without proving it in every case",
        "apoyan una idea sin probarla en todos los casos",
      ],
      ["indicate", "point toward a conclusion", "señalan hacia una conclusión"],
    ],
    [
      [
        "prove",
        "show beyond doubt; one experiment cannot do that, and may does not fit",
        "muestran sin duda; un experimento no puede hacerlo y may no encaja",
      ],
      [
        "guess",
        "form an idea without evidence; data are evidence",
        "forman una idea sin evidencia; los datos son evidencia",
      ],
    ],
  ),
  W(
    "6-8",
    7,
    "social studies",
    "The new tax was {bad} for farmers because it raised the cost of seed.",
    [
      ["costly", "made them pay more money", "les hizo pagar más dinero"],
      ["harmful", "caused damage or loss", "causó daño o pérdida"],
    ],
    [
      [
        "popular",
        "liked by many people, the opposite tone here",
        "apreciado por mucha gente, el tono contrario aquí",
      ],
      [
        "illegal",
        "against the law; a tax is set by law",
        "contra la ley; un impuesto lo fija la ley",
      ],
    ],
  ),
  W(
    "6-8",
    7,
    "ela",
    "The {part} of the story, when Mia finally faces the storm, is the most tense moment.",
    [
      ["climax", "the point of highest tension in a plot", "el punto de mayor tensión de la trama"],
      [
        "turning point",
        "the moment when the story's direction changes",
        "el momento en que cambia la dirección del cuento",
      ],
    ],
    [
      [
        "resolution",
        "the ending, after the problem is solved",
        "el final, después de que se resuelve el problema",
      ],
      ["setting", "the time and place of a story", "el tiempo y el lugar del cuento"],
    ],
  ),
  W(
    "6-8",
    8,
    "math",
    "When x goes up by 1, y goes up by 3, so 3 is the {number} of the line.",
    [
      [
        "slope",
        "how steep a line is: the change in y over the change in x",
        "qué tan inclinada es una recta: el cambio en y sobre el cambio en x",
      ],
      [
        "rate of change",
        "how much y changes for each change of 1 in x",
        "cuánto cambia y por cada cambio de 1 en x",
      ],
    ],
    [
      [
        "y-intercept",
        "where the line crosses the y-axis, when x is 0",
        "donde la recta cruza el eje y, cuando x es 0",
      ],
      ["origin", "the point (0, 0)", "el punto (0, 0)"],
    ],
  ),
  W(
    "6-8",
    8,
    "science",
    "The scientist used the test results as {stuff} for her claim.",
    [
      [
        "evidence",
        "facts or data that support a claim",
        "datos o hechos que apoyan una afirmación",
      ],
      [
        "support",
        "information that helps show a claim is true",
        "información que ayuda a mostrar que una afirmación es verdad",
      ],
    ],
    [
      [
        "hypothesis",
        "a testable prediction made before the test",
        "una predicción que se puede probar, hecha antes de la prueba",
      ],
      [
        "opinion",
        "a belief that the data cannot check",
        "una creencia que los datos no pueden comprobar",
      ],
    ],
  ),
];

const withIds = (rows, letter, kind) =>
  rows.map((row, i) => ({
    ...row,
    id: `${row.band === "3-5" ? "g" : "m"}${letter}${String(i + 1).padStart(3, "0")}`,
    kind,
  }));
export const COMPARE_ITEMS = withIds(COMPARE, "v", "v");
export const PRECISE_ITEMS = withIds(PRECISE, "w", "w");
export const compareFor = (band) => COMPARE_ITEMS.filter((t) => t.band === band);
export const preciseFor = (band) => PRECISE_ITEMS.filter((t) => t.band === band);
