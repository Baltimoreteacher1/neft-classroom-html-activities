// Which practice each Reveal Math lesson gets, seeded with that lesson's own worked examples
// (launch.conceptIntro iDo/weDo/youDo and Connect in lessons/<id>/config.json). The exit ticket
// is never used here, so this page cannot hand it out early.
// tools/expression-lab.test.mjs re-reads each config and fails if an example drifts from it.

const T = (en, es) => ({ en, es });
const N = (v) => ({ n: String(v) });
const O = (op, l, r, paren = false) => ({ op, l, r, paren });

/**
 * modes: the practice tabs in teaching order. Each: { mode, kind?, examples: [params], transfer }.
 * examples[i].source is the exact config text the example came from (checked by the test).
 */
export const LESSONS = {
  "6-3": {
    title: "Explore Numerical Expressions with Exponents",
    titleEs: "Explorar expresiones numéricas con exponentes",
    vocab: ["Exponent", "Base", "Power", "Squared", "Cubed"],
    vocabEs: ["Exponente", "Base", "Potencia", "Al cuadrado", "Al cubo"],
    modes: [
      {
        mode: "order",
        templates: ["powerTimes", "powerPlus"],
        examples: [
          { tree: O("^", N(2), N(3)), source: "I want to find the value of 2³." },
          { tree: O("^", N(5), N(2)), source: "Now let's find 5²." },
          { tree: O("^", N(2), N(4)), source: "Start with 2⁴ = 2 × 2 × 2 × 2." },
        ],
      },
    ],
    transfer: {
      mode: "order",
      tree: O("×", N(4), O("^", N(2), N(3))),
      context: T(
        "A single track is 4 MB, and each layer doubles the file size. The size after 3 layers is 4 × 2³ MB.",
        "Una pista sola mide 4 MB y cada capa duplica el tamaño. El tamaño después de 3 capas es 4 × 2³ MB.",
      ),
      source: "The file size after n layers is given by 4 × 2ⁿ.",
    },
  },
  "6-4": {
    title: "Write and Evaluate Numerical Expressions with Exponents",
    titleEs: "Escribir y evaluar expresiones numéricas con exponentes",
    vocab: ["Numerical expression", "Order of operations", "Grouping symbols", "Evaluate"],
    vocabEs: [
      "Expresión numérica",
      "Orden de las operaciones",
      "Símbolos de agrupación",
      "Evaluar",
    ],
    modes: [
      {
        mode: "order",
        templates: [
          "ticket",
          "addTimes",
          "groupSquare",
          "timesGroup",
          "leftRightSub",
          "leftRightDiv",
        ],
        examples: [
          {
            tree: O("+", O("+", O("×", N(2), N(15)), O("×", N(4), N(20))), O("×", N(8), N(2))),
            source: "2 × 15 + 4 × 20 + 8 × 2",
          },
          {
            tree: O(
              "+",
              O("+", O("×", N(2), N(15)), O("×", N(4), N(20))),
              O("×", N(8), O("^", N(2), N(3))),
            ),
            source: "2 × 15 + 4 × 20 + 8 × 2³",
          },
        ],
      },
      {
        mode: "evaluate",
        examples: [
          { a: "1.75", b: "2.50", v: "m", value: "8", form: "b+ax", source: "2.50 + 1.75m" },
        ],
      },
    ],
    transfer: {
      mode: "order",
      tree: O("+", O("×", N(4), O("^", N(3), N(2))), N(6)),
      context: T(
        "Pizzas cost 3² dollars each. The friends order 4 pizzas plus a $6 delivery fee: 4 × 3² + 6.",
        "Cada pizza cuesta 3² dólares. Los amigos piden 4 pizzas más $6 de entrega: 4 × 3² + 6.",
      ),
      source: "The pizzas cost 3² dollars each and they order 4 of them, plus a $6 delivery fee.",
    },
  },
  "6-5": {
    title: "Write and Evaluate Algebraic Expressions",
    titleEs: "Escribir y evaluar expresiones algebraicas",
    vocab: ["Variable", "Coefficient", "Constant", "Term", "Substitute", "Evaluate"],
    vocabEs: ["Variable", "Coeficiente", "Constante", "Término", "Sustituir", "Evaluar"],
    modes: [
      {
        mode: "evaluate",
        examples: [
          {
            a: "12",
            b: "50",
            v: "t",
            value: "3",
            form: "ax+b",
            source: "total revenue = 12t + 50",
          },
          { a: "4.25", b: "23.50", v: "s", value: "30", form: "ax+b", source: "4.25s + 23.50" },
        ],
      },
      {
        mode: "parts",
        examples: [{ expr: "4.25s + 23.50", ask: "coefficient", source: "4.25s + 23.50" }],
      },
    ],
    transfer: {
      mode: "evaluate",
      a: "8",
      b: "25",
      v: "h",
      value: "5",
      form: "b+ax",
      context: T(
        "A music studio charges a $25 setup fee plus $8 per hour: 25 + 8h. Find the cost for 5 hours.",
        "Un estudio de música cobra $25 de instalación más $8 por hora: 25 + 8h. Halla el costo de 5 horas.",
      ),
      source: "A music studio charges a $25 setup fee plus $8 per hour of recording time.",
    },
  },
  "6-6": {
    title: "Identify Equivalent Algebraic Expressions",
    titleEs: "Identificar expresiones algebraicas equivalentes",
    vocab: ["Equivalent", "Like Terms", "Coefficient", "Counterexample"],
    vocabEs: ["Equivalente", "Términos semejantes", "Coeficiente", "Contraejemplo"],
    modes: [
      {
        mode: "equivalent",
        kind: "sort",
        examples: [{ target: "3x + 2x + 10", source: "3x + 2x + 10" }],
      },
      { mode: "parts", examples: [{ expr: "3x + 2x + 10", ask: "term", source: "3x + 2x + 10" }] },
    ],
    transfer: {
      mode: "equivalent",
      kind: "sort",
      target: "4h + 2h + 30",
      context: T(
        "Client A pays 4h + 2h + 30 for h hours. Which other prices are always the same?",
        "El cliente A paga 4h + 2h + 30 por h horas. ¿Qué otros precios son siempre iguales?",
      ),
      source: "Client A pays 4h + 2h + 30 for h hours.",
    },
  },
  "6-8": {
    title: "Generate Equivalent Expressions",
    titleEs: "Generar expresiones equivalentes",
    vocab: [
      "Commutative Property",
      "Associative Property",
      "Distributive Property",
      "Equivalent expressions",
    ],
    vocabEs: [
      "Propiedad conmutativa",
      "Propiedad asociativa",
      "Propiedad distributiva",
      "Expresiones equivalentes",
    ],
    modes: [
      {
        mode: "equivalent",
        kind: "property",
        examples: [
          {
            property: "commutative",
            statement: "6 + 9 = 9 + 6",
            source: "Look at 6 + 9 and 9 + 6.",
          },
          {
            property: "associative",
            statement: "(3 + 5) + 2 = 3 + (5 + 2)",
            source: "(3 + 5) + 2 = 3 + (5 + 2)",
          },
        ],
      },
      { mode: "equivalent", kind: "sort", examples: [] },
    ],
    transfer: {
      mode: "equivalent",
      kind: "property",
      property: "associative",
      statement: "4 × (25 × 17) = (4 × 25) × 17",
      context: T(
        "A sound engineer finds 4 × 25 × 17 in her head by grouping 4 × 25 first. Which property lets her regroup?",
        "Una ingeniera de sonido calcula 4 × 25 × 17 mentalmente agrupando primero 4 × 25. ¿Qué propiedad le permite reagrupar?",
      ),
      source: "4 × 17 × 25",
    },
  },
  "6-14": {
    title: "The Distributive Property",
    titleEs: "La propiedad distributiva",
    vocab: ["Distributive Property", "Factor", "Expand", "Equivalent"],
    vocabEs: ["Propiedad distributiva", "Factor", "Desarrollar", "Equivalente"],
    modes: [
      {
        mode: "distribute",
        examples: [
          { kind: "numeric", a: 3, b: 15, c: 5, source: "3(15 + 5)" },
          { kind: "numeric", a: 2, b: 8, c: 3, source: "2(8 + 3)" },
        ],
      },
      { mode: "distribute", kind: "variable", examples: [] },
      { mode: "distribute", kind: "factor", examples: [] },
    ],
    transfer: {
      mode: "distribute",
      kind: "numeric",
      a: 8,
      b: 12,
      c: 9,
      context: T(
        "Each of 8 practice rooms needs a $12 music stand and a $9 stool: 8(12 + 9).",
        "Cada una de 8 salas de práctica necesita un atril de $12 y un banco de $9: 8(12 + 9).",
      ),
      source: "8(12 + 9)",
    },
  },
  "6-15": {
    title: "Simplify Algebraic Expressions",
    titleEs: "Simplificar expresiones algebraicas",
    vocab: ["Like Terms", "Combine", "Simplify", "Term"],
    vocabEs: ["Términos semejantes", "Combinar", "Simplificar", "Término"],
    modes: [
      {
        mode: "equivalent",
        kind: "simplify",
        examples: [
          { target: "5x + 3x", source: "5x + 3x" },
          { target: "4m + 2m + 6m + 3s + 5s + 1s", source: "4m + 2m + 6m + 3s + 5s + 1s" },
        ],
      },
      { mode: "equivalent", kind: "sort", examples: [] },
    ],
    transfer: {
      mode: "equivalent",
      kind: "simplify",
      target: "8m + 5 + 3m + 7 + 4m + 2",
      context: T(
        "Three stages need 8m + 5, 3m + 7 and 4m + 2 cables. Write the total order in simplest form.",
        "Tres escenarios necesitan 8m + 5, 3m + 7 y 4m + 2 cables. Escribe el pedido total en su forma más simple.",
      ),
      source: "(8m + 5) + (3m + 7) + (4m + 2)",
    },
  },
  "8-1": {
    title: "Understand Equations and Their Solutions",
    titleEs: "Comprender las ecuaciones y sus soluciones",
    vocab: ["Equation", "Solution", "Substitute", "Variable"],
    vocabEs: ["Ecuación", "Solución", "Sustituir", "Variable"],
    modes: [
      {
        mode: "balance",
        kind: "test",
        examples: [
          {
            kind: "test",
            form: "x+a=b",
            v: "n",
            a: "8",
            x: "12",
            guess: "10",
            source: "n + 8 = 20",
          },
        ],
      },
    ],
    transfer: {
      mode: "balance",
      kind: "test",
      form: "x+a=b",
      v: "p",
      a: "14",
      x: "23",
      guess: "21",
      context: T(
        "Recovered paintings p plus 14 still missing equals 37 stolen: p + 14 = 37. Is p = 21 a solution?",
        "Las pinturas recuperadas p más las 14 que faltan son 37 robadas: p + 14 = 37. ¿Es p = 21 una solución?",
      ),
      source: "p + 14 = 37",
    },
  },
  "8-2": {
    title: "Write and Solve Equations Using Addition or Subtraction",
    titleEs: "Escribir y resolver ecuaciones con suma o resta",
    vocab: ["Inverse operation", "Isolate", "Solution", "Balance"],
    vocabEs: ["Operación inversa", "Despejar", "Solución", "Equilibrio"],
    modes: [
      {
        mode: "balance",
        kind: "addsub",
        examples: [
          { kind: "addsub", form: "x+a=b", v: "n", a: "23", x: "35", source: "n + 23 = 58" },
          { kind: "addsub", form: "x-a=b", v: "x", a: "4", x: "13", source: "x − 4 = 9" },
          { kind: "addsub", form: "x+a=b", v: "n", a: "19", x: "27", source: "n + 19 = 46" },
        ],
      },
    ],
    transfer: {
      mode: "balance",
      kind: "addsub",
      form: "x+a=b",
      v: "d",
      a: "4.5",
      x: "7.5",
      context: T(
        "A hiker has 4.5 miles left on a 12-mile trail: d + 4.5 = 12. How far has she walked?",
        "A una excursionista le quedan 4.5 millas de un sendero de 12 millas: d + 4.5 = 12. ¿Cuánto ha caminado?",
      ),
      source: "d + 4.5 = 12",
    },
  },
  "8-3": {
    title: "Write and Solve Equations Using Multiplication or Division",
    titleEs: "Escribir y resolver ecuaciones con multiplicación o división",
    vocab: [
      "Inverse operation",
      "Coefficient",
      "Division Property of Equality",
      "Multiplication Property of Equality",
    ],
    vocabEs: [
      "Operación inversa",
      "Coeficiente",
      "Propiedad de división de la igualdad",
      "Propiedad de multiplicación de la igualdad",
    ],
    modes: [
      {
        mode: "balance",
        kind: "muldiv",
        examples: [
          { kind: "muldiv", form: "ax=b", v: "x", a: "3", x: "7", source: "3x = 21" },
          { kind: "muldiv", form: "x/a=b", v: "x", a: "4", x: "36", source: "x ÷ 4 = 9" },
        ],
      },
    ],
    transfer: {
      mode: "balance",
      kind: "muldiv",
      form: "ax=b",
      v: "k",
      a: "7",
      x: "9",
      context: T(
        "Each fingerprint kit costs $7 and the bill was $63: 7k = 63. How many kits?",
        "Cada kit de huellas cuesta $7 y la cuenta fue $63: 7k = 63. ¿Cuántos kits?",
      ),
      source: "7k = 63",
    },
  },
  "8-4": {
    title: "Write and Represent Inequalities",
    titleEs: "Escribir y representar desigualdades",
    vocab: ["Inequality", "At least / At most", "No more than", "Solution set"],
    vocabEs: ["Desigualdad", "Al menos / A lo más", "No más de", "Conjunto solución"],
    modes: [
      {
        mode: "inequality",
        kind: "write",
        examples: [
          { kind: "write", v: "a", op: ">=", k: 18, phrase: 0, source: "at least 18" },
          { kind: "write", v: "n", op: "<", k: 10, phrase: 0, source: "fewer than 10" },
        ],
      },
      { mode: "inequality", kind: "graph", examples: [] },
    ],
    transfer: {
      mode: "inequality",
      kind: "write",
      v: "s",
      op: "<=",
      k: 65,
      phrase: 0,
      context: T(
        "The getaway car went at most 65 miles per hour.",
        "El auto de escape iba a lo más a 65 millas por hora.",
      ),
      source: "at most 65 miles per hour",
    },
  },
  "8-5": {
    title: "Understand Inequalities and Their Solutions",
    titleEs: "Comprender las desigualdades y sus soluciones",
    vocab: ["Number line", "Open circle", "Closed circle", "Boundary point", "Solution set"],
    vocabEs: [
      "Recta numérica",
      "Círculo abierto",
      "Círculo cerrado",
      "Punto límite",
      "Conjunto solución",
    ],
    modes: [
      {
        mode: "inequality",
        kind: "graph",
        examples: [
          { kind: "graph", v: "t", op: ">=", k: 2, source: "Graph t ≥ 2." },
          { kind: "graph", v: "x", op: "<", k: 5, source: "Graph x < 5." },
        ],
      },
    ],
    transfer: {
      mode: "inequality",
      kind: "graph",
      v: "p",
      op: "<",
      k: 12,
      context: T(
        "Fewer than 12 people were at the scene: p < 12.",
        "Había menos de 12 personas en la escena: p < 12.",
      ),
      source: "p < 12",
    },
  },
  "8-6": {
    title: "Solve and Graph Inequalities",
    titleEs: "Resolver y representar desigualdades",
    vocab: ["Solve", "Graph", "Solution set", "Inverse operation"],
    vocabEs: ["Resolver", "Graficar", "Conjunto solución", "Operación inversa"],
    modes: [
      {
        mode: "inequality",
        kind: "solve",
        examples: [
          { kind: "solve", v: "x", op: ">", k: 50, form: "x+a", a: 3, source: "x + 3 > 53" },
          { kind: "solve", v: "x", op: "<=", k: 13, form: "x-a", a: 5, source: "x − 5 ≤ 8" },
        ],
      },
    ],
    transfer: {
      mode: "inequality",
      kind: "solve",
      v: "x",
      op: ">=",
      k: 8,
      form: "x+a",
      a: 7,
      context: T("Solve and graph x + 7 ≥ 15.", "Resuelve y representa x + 7 ≥ 15."),
      source: "x + 7 ≥ 15",
    },
  },
};

export const LESSON_IDS = Object.keys(LESSONS);
export const DEFAULT_LESSON = "6-5";
