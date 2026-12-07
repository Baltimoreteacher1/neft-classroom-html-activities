// Math Literacy Studio: Represent & Explain task data. Pure data, checked by tools/mls-explain.test.mjs
// (every instance solvable inside its controls, every misconception's wrong step really wrong).
// English frames are the language being practiced and stay English; Spanish is a gloss and a draft
// (SPANISH_NOTE in lang.js: not reviewed by a native speaker yet).
const q = (en, es, words) => ({ en, es, words: words || [en] });
const p = (en, es) => ({ en, es });

/** Word-bank card: the English word, a picture, the Spanish gloss. */
const w = (en, es, pic) => ({ en, es, pic });

export const TASKS = [
  {
    id: "ratio-tape",
    kind: "ratio",
    grade: 6,
    title: p("Equivalent ratios on a tape", "Razones equivalentes en una cinta"),
    blurb: p(
      "Grow a recipe. Keep the ratio the same.",
      "Haz crecer una receta. Mantén la misma razón.",
    ),
    learning: p(
      "I can make an equivalent ratio and explain why it is equivalent.",
      "Puedo hacer una razón equivalente y explicar por qué es equivalente.",
    ),
    job: p(
      "Change the parts on the tape. Then explain your ratio.",
      "Cambia las partes de la cinta. Después explica tu razón.",
    ),
    story: (x) =>
      p(
        `A recipe uses ${x.base[0]} ${x.unit.en} of ${x.a.en} for every ${x.base[1]} ${x.unit.en} of ${x.b.en}. Make a bigger batch with ${x.targetA} ${x.unit.en} of ${x.a.en}.`,
        `Una receta usa ${x.base[0]} ${x.unit.es} de ${x.a.es} por cada ${x.base[1]} ${x.unit.es} de ${x.b.es}. Haz una tanda más grande con ${x.targetA} ${x.unit.es} de ${x.a.es}.`,
      ),
    instances: [
      {
        a: q("juice", "jugo"),
        b: q("water", "agua"),
        unit: p("cups", "tazas"),
        base: [2, 3],
        targetA: 6,
      },
      {
        a: q("red paint", "pintura roja", ["red"]),
        b: q("blue paint", "pintura azul", ["blue"]),
        unit: p("cans", "latas"),
        base: [3, 2],
        targetA: 9,
      },
      {
        a: q("flour", "harina"),
        b: q("sugar", "azúcar"),
        unit: p("scoops", "medidas"),
        base: [1, 4],
        targetA: 3,
      },
      {
        a: q("rice", "arroz"),
        b: q("beans", "frijoles", ["bean"]),
        unit: p("cups", "tazas"),
        base: [4, 3],
        targetA: 8,
      },
      {
        a: q("lemon juice", "jugo de limón", ["lemon"]),
        b: q("honey", "miel"),
        unit: p("spoons", "cucharas"),
        base: [2, 5],
        targetA: 4,
      },
      {
        a: q("oats", "avena", ["oat"]),
        b: q("milk", "leche"),
        unit: p("cups", "tazas"),
        base: [3, 4],
        targetA: 6,
      },
    ],
    lang: {
      prompt: p(
        "Explain how you know your new ratio is equivalent.",
        "Explica cómo sabes que tu nueva razón es equivalente.",
      ),
      bank: [
        w("ratio", "razón", "⚖️"),
        w("equivalent", "equivalente", "🟰"),
        w("times", "veces", "✖️"),
        w("for every", "por cada", "🔁"),
        w("multiply", "multiplicar", "✖️"),
        w("same", "igual", "🟰"),
      ],
      kernel: "There are ___ parts of ___ and ___ parts of ___.",
      frames: {
        "1-2": [
          "The ratio is ___ to ___.",
          "I multiplied both parts by ___.",
          "It is equivalent because ___.",
        ],
        "3-4": [
          "The new ratio ___ to ___ is equivalent to ___ to ___ because ___.",
          "Both parts grew ___ times, so ___.",
        ],
        "5-6": ["Explain why multiplying both parts keeps the ratio the same."],
      },
    },
  },
  {
    id: "compare-bars",
    kind: "compare",
    grade: 4,
    title: p("Compare with bars", "Comparar con barras"),
    blurb: p("How many more? How many times as many?", "¿Cuántos más? ¿Cuántas veces más?"),
    learning: p(
      "I can compare two amounts two ways: how many more and how many times as many.",
      "Puedo comparar dos cantidades de dos formas: cuántos más y cuántas veces más.",
    ),
    job: p(
      "Match the long bar two ways. Then write a comparison.",
      "Iguala la barra larga de dos formas. Después escribe una comparación.",
    ),
    story: (x) =>
      p(
        `${x.p.name.en} has ${x.p.value} ${x.unit.en}. ${x.q.name.en} has ${x.q.value} ${x.unit.en}.`,
        `${x.p.name.es} tiene ${x.p.value} ${x.unit.es}. ${x.q.name.es} tiene ${x.q.value} ${x.unit.es}.`,
      ),
    instances: [
      {
        p: { name: p("Maya", "Maya"), value: 12 },
        q: { name: p("Leo", "Leo"), value: 4 },
        unit: p("pages", "páginas"),
      },
      {
        p: { name: p("Ana", "Ana"), value: 15 },
        q: { name: p("Sam", "Sam"), value: 5 },
        unit: p("stickers", "calcomanías"),
      },
      {
        p: { name: p("Rosa", "Rosa"), value: 20 },
        q: { name: p("Ben", "Ben"), value: 4 },
        unit: p("cards", "tarjetas"),
      },
      {
        p: { name: p("Kai", "Kai"), value: 18 },
        q: { name: p("Lia", "Lia"), value: 6 },
        unit: p("shells", "conchas"),
      },
      {
        p: { name: p("Omar", "Omar"), value: 14 },
        q: { name: p("Zoe", "Zoe"), value: 7 },
        unit: p("marbles", "canicas"),
      },
      {
        p: { name: p("Ivy", "Ivy"), value: 24 },
        q: { name: p("Max", "Max"), value: 6 },
        unit: p("beads", "cuentas"),
      },
    ],
    lang: {
      prompt: p(
        "Compare the two amounts. Use both comparisons.",
        "Compara las dos cantidades. Usa las dos comparaciones.",
      ),
      bank: [
        w("more than", "más que", "➕"),
        w("times as many", "veces más", "✖️"),
        w("compare", "comparar", "⚖️"),
        w("difference", "diferencia", "↔️"),
        w("fewer", "menos", "➖"),
      ],
      kernel: "___ has ___. ___ has ___.",
      frames: {
        "1-2": ["___ has ___ more than ___.", "___ has ___ times as many as ___."],
        "3-4": [
          "___ has ___ more ___ than ___, but ___ has ___ times as many.",
          "Both comparisons are true because ___.",
        ],
        "5-6": [
          "Compare the amounts with addition and with multiplication. Say how the two comparisons differ.",
        ],
      },
    },
  },
  {
    id: "unit-rate-steps",
    kind: "process",
    grade: 6,
    title: p("Unit rate, step by step", "Tasa unitaria, paso a paso"),
    blurb: p(
      "Choose each step. Watch the number line move.",
      "Elige cada paso. Mira cómo se mueve la recta numérica.",
    ),
    learning: p(
      "I can find a unit rate in steps and explain each step.",
      "Puedo encontrar una tasa unitaria en pasos y explicar cada paso.",
    ),
    job: p(
      "Choose the operation for each step. Then explain the steps.",
      "Elige la operación de cada paso. Después explica los pasos.",
    ),
    story: (x) =>
      p(
        `${x.n} ${x.item.en} cost $${x.cost}. How much do ${x.m} ${x.item.en} cost?`,
        `${x.n} ${x.item.es} cuestan $${x.cost}. ¿Cuánto cuestan ${x.m} ${x.item.es}?`,
      ),
    instances: [
      {
        item: q("notebooks", "cuadernos", ["notebook"]),
        one: p("notebook", "cuaderno"),
        n: 4,
        cost: 12,
        m: 7,
      },
      {
        item: q("pencils", "lápices", ["pencil"]),
        one: p("pencil", "lápiz"),
        n: 5,
        cost: 10,
        m: 8,
      },
      {
        item: q("tickets", "boletos", ["ticket"]),
        one: p("ticket", "boleto"),
        n: 3,
        cost: 18,
        m: 5,
      },
      {
        item: q("apples", "manzanas", ["apple"]),
        one: p("apple", "manzana"),
        n: 6,
        cost: 12,
        m: 9,
      },
      {
        item: q("stickers", "calcomanías", ["sticker"]),
        one: p("sticker", "calcomanía"),
        n: 8,
        cost: 24,
        m: 3,
      },
      { item: q("books", "libros", ["book"]), one: p("book", "libro"), n: 2, cost: 14, m: 6 },
    ],
    lang: {
      prompt: p("Explain your two steps and the answer.", "Explica tus dos pasos y la respuesta."),
      bank: [
        w("unit rate", "tasa unitaria", "1️⃣"),
        w("per", "por", "➗"),
        w("each", "cada", "👆"),
        w("divide", "dividir", "➗"),
        w("multiply", "multiplicar", "✖️"),
      ],
      kernel: "___ cost $___.",
      frames: {
        "1-2": [
          "First, I divided by ___.",
          "One ___ costs $___.",
          "Then I multiplied by ___, so ___ cost $___.",
        ],
        "3-4": [
          "First, I divided both rows by ___ because ___.",
          "The unit rate is $___ per ___, so ___.",
        ],
        "5-6": ["Explain why you divide first and multiply second."],
      },
    },
  },
  {
    id: "two-strategies",
    kind: "strategies",
    grade: 6,
    title: p("Two strategies, one answer", "Dos estrategias, una respuesta"),
    blurb: p(
      "Unit rate and ratio table, side by side.",
      "Tasa unitaria y tabla de razones, lado a lado.",
    ),
    learning: p(
      "I can solve with two strategies and say how they are alike and different.",
      "Puedo resolver con dos estrategias y decir en qué se parecen y en qué se diferencian.",
    ),
    job: p(
      "Set up both strategies. Then compare them.",
      "Prepara las dos estrategias. Después compáralas.",
    ),
    story: (x) =>
      p(
        `${x.n} ${x.item.en} cost $${x.cost}. How much do ${x.m} ${x.item.en} cost?`,
        `${x.n} ${x.item.es} cuestan $${x.cost}. ¿Cuánto cuestan ${x.m} ${x.item.es}?`,
      ),
    instances: [
      { item: q("bags", "bolsas", ["bag"]), one: p("bag", "bolsa"), n: 3, cost: 6, m: 12 },
      { item: q("cans", "latas", ["can"]), one: p("can", "lata"), n: 4, cost: 8, m: 20 },
      { item: q("boxes", "cajas", ["box"]), one: p("box", "caja"), n: 2, cost: 10, m: 16 },
      { item: q("pens", "plumas", ["pen"]), one: p("pen", "pluma"), n: 5, cost: 15, m: 15 },
      {
        item: q("shirts", "camisetas", ["shirt"]),
        one: p("shirt", "camiseta"),
        n: 3,
        cost: 21,
        m: 9,
      },
      { item: q("melons", "melones", ["melon"]), one: p("melon", "melón"), n: 6, cost: 18, m: 24 },
    ],
    lang: {
      prompt: p(
        "How are the two strategies alike? How are they different?",
        "¿En qué se parecen las dos estrategias? ¿En qué se diferencian?",
      ),
      bank: [
        w("unit rate", "tasa unitaria", "1️⃣"),
        w("ratio table", "tabla de razones", "📋"),
        w("scale factor", "factor de escala", "🔍"),
        w("same", "igual", "🟰"),
        w("different", "diferente", "↔️"),
      ],
      kernel: "Both strategies give $___.",
      frames: {
        "1-2": [
          "Both strategies give $___.",
          "The unit rate finds ___ first.",
          "The ratio table multiplies by ___.",
        ],
        "3-4": [
          "Both the unit rate and the ratio table give $___, but ___.",
          "The unit rate starts with ___, whereas the ratio table ___.",
        ],
        "5-6": ["Compare the two strategies. Which would you use for a new problem, and why?"],
      },
    },
  },
  {
    id: "find-the-mistake",
    kind: "misconception",
    grade: 6,
    title: p("Find the mistake", "Encuentra el error"),
    blurb: p(
      "A worked answer has one wrong step. Find it and fix it.",
      "Una respuesta resuelta tiene un paso incorrecto. Encuéntralo y corrígelo.",
    ),
    learning: p(
      "I can find a mistake in someone's work and explain how to fix it.",
      "Puedo encontrar un error en el trabajo de otra persona y explicar cómo corregirlo.",
    ),
    job: p(
      "Mark the wrong step and choose the fix. Then explain the mistake.",
      "Marca el paso incorrecto y elige la corrección. Después explica el error.",
    ),
    story: (x) =>
      x.kind === "frac-flip"
        ? p(
            `A student divided ${x.dividend.join("/")} by ${x.divisor.join("/")}.`,
            `Un estudiante dividió ${x.dividend.join("/")} entre ${x.divisor.join("/")}.`,
          )
        : x.kind === "rate-flip"
          ? p(
              `A student found the cost of ${x.m} ${x.item.en}. ${x.n} ${x.item.en} cost $${x.cost}.`,
              `Un estudiante buscó el costo de ${x.m} ${x.item.es}. ${x.n} ${x.item.es} cuestan $${x.cost}.`,
            )
          : p(
              `A student grew the ratio ${x.base[0]} ${x.a.en} to ${x.base[1]} ${x.b.en} to ${x.targetA} ${x.a.en}.`,
              `Un estudiante hizo crecer la razón ${x.base[0]} de ${x.a.es} a ${x.base[1]} de ${x.b.es} hasta ${x.targetA} de ${x.a.es}.`,
            ),
    instances: [
      {
        kind: "ratio-add",
        a: q("juice", "jugo"),
        b: q("water", "agua"),
        base: [2, 3],
        targetA: 6,
        rot: 1,
      },
      {
        kind: "rate-flip",
        item: q("notebooks", "cuadernos", ["notebook"]),
        one: p("notebook", "cuaderno"),
        n: 4,
        cost: 8,
        m: 6,
        rot: 2,
      },
      { kind: "frac-flip", dividend: [3, 4], divisor: [1, 2], rot: 3 },
      {
        kind: "ratio-add",
        a: q("flour", "harina"),
        b: q("sugar", "azúcar"),
        base: [3, 5],
        targetA: 9,
        rot: 0,
      },
      {
        kind: "rate-flip",
        item: q("pencils", "lápices", ["pencil"]),
        one: p("pencil", "lápiz"),
        n: 5,
        cost: 20,
        m: 3,
        rot: 3,
      },
      { kind: "frac-flip", dividend: [2, 3], divisor: [1, 4], rot: 1 },
    ],
    lang: {
      prompt: p(
        "Which step is wrong? Explain the mistake and the fix.",
        "¿Qué paso está mal? Explica el error y la corrección.",
      ),
      bank: [
        w("step", "paso", "🪜"),
        w("mistake", "error", "❌"),
        w("should", "debería", "👉"),
        w("instead", "en lugar de", "🔄"),
        w("correct", "correcto", "✅"),
      ],
      kernel: "Step ___ is wrong.",
      frames: {
        "1-2": ["Step ___ is wrong.", "The student ___.", "The answer should be ___."],
        "3-4": [
          "Step ___ is wrong because the student ___.",
          "The student should ___ instead, so the answer is ___.",
        ],
        "5-6": ["Explain the student's thinking, why it does not work, and the fix."],
      },
    },
  },
];

/** The who / what / how many questions that expand a kernel sentence (level 1-2). */
export const EXPAND = [
  p("Who or what?", "¿Quién o qué?"),
  p("How many?", "¿Cuántos?"),
  p("How do you know?", "¿Cómo lo sabes?"),
];
/** Connectives offered at each support level (English: the language being practiced). */
export const CONNECTIVE_SETS = {
  "1-2": ["because", "so"],
  "3-4": ["because", "so", "but", "both ... and"],
  "5-6": ["because", "so", "but", "both ... and", "whereas", "therefore"],
};
export const taskById = (id) => TASKS.find((t) => t.id === id) || null;
