/**
 * Gearworks — Unit 6 review model.
 *
 * Pure data and grading for the /curriculum/unit-6-gearworks/ game. No DOM, no network, no storage: the page
 * layer (gearworks.mjs) owns interaction, the scene layer (gearworks-scene.mjs) owns WebGL, and this module owns
 * what is true about the mathematics.
 *
 * Content follows BCPSS Course 1 Unit 6 Version B (exponents, parts of an expression, writing and evaluating
 * algebraic expressions, equivalent expressions, GCF and LCM) and Reveal Math lessons 6-3 to 6-8. Every answer
 * key is exercised by tools/gearworks.test.mjs, including the accepted entry variants.
 *
 * Two rules from docs/language-page/language-missions.md apply here:
 *   - a wrong choice gets feedback written for that choice (`why` on each option), never a generic "try again";
 *   - a first try is kept apart from a try after feedback, and help that was shown is not logged as help asked for.
 */

export const SCHEMA_VERSION = 1;
export const SAVE_KEY = "ewl:gearworks:unit6:v1";

/** The three shift stations plus the final reactor check. */
export const STATIONS = [
  {
    id: "core",
    name: { en: "Power Core", es: "Núcleo de energía" },
    kicker: { en: "Exponents", es: "Exponentes" },
    standard: "6.AT.5",
    idea: {
      en: "A power is repeated multiplication. The base is the factor; the exponent counts the factors.",
      es: "Una potencia es una multiplicación repetida. La base es el factor; el exponente cuenta los factores.",
    },
    accent: "#F2C15B",
  },
  {
    id: "line",
    name: { en: "Assembly Line", es: "Línea de ensamblaje" },
    kicker: { en: "Expressions", es: "Expresiones" },
    standard: "6.AT.6",
    idea: {
      en: "Terms, coefficients and constants name the parts of an expression. Same-size tiles combine; unlike terms do not.",
      es: "Los términos, coeficientes y constantes nombran las partes de una expresión. Las fichas del mismo tamaño se combinan; los términos distintos no.",
    },
    accent: "#1FA6A2",
  },
  {
    id: "gears",
    name: { en: "Gear Vault", es: "Bóveda de engranajes" },
    kicker: { en: "GCF, LCM and factoring", es: "MCD, mcm y factorización" },
    standard: "6.NOS.4",
    idea: {
      en: "The GCF is the largest equal block that builds both numbers. The LCM is the first place two skip-count tracks land together.",
      es: "El MCD es el bloque igual más grande que forma los dos números. El mcm es el primer punto donde dos conteos saltados coinciden.",
    },
    accent: "#7BC7C2",
  },
  {
    id: "reactor",
    name: { en: "Reactor Check", es: "Prueba del reactor" },
    kicker: { en: "Mixed review", es: "Repaso mixto" },
    standard: "6.AT.5 · 6.AT.6 · 6.AT.7 · 6.NOS.4",
    idea: {
      en: "The reactor takes every idea at once: evaluate a power, combine expressions, then factor with the GCF.",
      es: "El reactor usa todas las ideas a la vez: evalúa una potencia, combina expresiones y factoriza con el MCD.",
    },
    accent: "#F2C15B",
  },
];

/**
 * Problems. Shapes:
 *   choice  — `options`, `answer` is one option id
 *   multi   — `options`, `answer` is an array of option ids (all of them)
 *   entry   — `fields` [one or more], each { key, label, accept[], numeric?, width?, prefix?, suffix? }
 *   power   — base and exponent tiles, `answer: { base, exponent }`
 *   select  — `options` drawn as a dropdown inside a fields problem (type: "select")
 */
export const PROBLEMS = [
  /* ---------------------------------------------------------------- CORE ---- */
  {
    id: "core-power-product",
    station: "core",
    dok: 1,
    pts: 1,
    type: "power",
    prompt: {
      en: "Write (5/6) · (5/6) · (5/6) · (5/6) · (5/6) using an exponent.",
      es: "Escribe (5/6) · (5/6) · (5/6) · (5/6) · (5/6) usando un exponente.",
    },
    stem: {
      en: "The same factor repeats. Build the power.",
      es: "El mismo factor se repite. Construye la potencia.",
    },
    baseOptions: ["5/6", "5", "6", "5 · 6"],
    exponentOptions: [3, 4, 5, 6],
    answer: { base: "5/6", exponent: 5 },
    hint: {
      en: "Count the copies of 5/6. That count is the exponent.",
      es: "Cuenta las copias de 5/6. Ese número es el exponente.",
    },
    hint2: {
      en: "There are five copies, so the exponent is 5. The factor itself, 5/6, stays the base.",
      es: "Hay cinco copias, así que el exponente es 5. El factor, 5/6, queda como base.",
    },
    sol: {
      en: "(5/6) · (5/6) · (5/6) · (5/6) · (5/6) = (5/6)⁵. The base 5/6 is the repeated factor. The exponent 5 counts five factors.",
      es: "(5/6) · (5/6) · (5/6) · (5/6) · (5/6) = (5/6)⁵. La base 5/6 es el factor repetido. El exponente 5 cuenta cinco factores.",
    },
  },
  {
    id: "core-equivalent-3-5",
    station: "core",
    dok: 1,
    pts: 1,
    type: "multi",
    prompt: {
      en: "Which expressions are equivalent to 3⁵? Choose all that apply.",
      es: "¿Qué expresiones son equivalentes a 3⁵? Elige todas las que apliquen.",
    },
    options: [
      { id: "A", en: "3 · 5", es: "3 · 5", why: { en: "3 · 5 multiplies the base by the exponent one time. That is 15, not 243.", es: "3 · 5 multiplica la base por el exponente una vez. Eso es 15, no 243." } },
      { id: "B", en: "3 · 3 · 3 · 3 · 3", es: "3 · 3 · 3 · 3 · 3", why: { en: "Five factors of 3 is exactly what 3⁵ means.", es: "Cinco factores de 3 es exactamente lo que significa 3⁵." } },
      { id: "C", en: "5 · 5 · 5", es: "5 · 5 · 5", why: { en: "Here 5 is the base and 3 is the exponent. The base must be 3.", es: "Aquí 5 es la base y 3 el exponente. La base debe ser 3." } },
      { id: "D", en: "15", es: "15", why: { en: "15 is 3 · 5. A power multiplies the base by itself, not by the exponent.", es: "15 es 3 · 5. Una potencia multiplica la base por sí misma, no por el exponente." } },
      { id: "E", en: "243", es: "243", why: { en: "3 · 3 · 3 · 3 · 3 = 243, so the value matches.", es: "3 · 3 · 3 · 3 · 3 = 243, así que el valor coincide." } },
      { id: "F", en: "125", es: "125", why: { en: "125 is 5³. The base and the exponent are swapped.", es: "125 es 5³. La base y el exponente están cambiados." } },
    ],
    answer: ["B", "E"],
    hint: {
      en: "3⁵ means five factors of 3. Multiply them out to check the value.",
      es: "3⁵ significa cinco factores de 3. Multiplícalos para comprobar el valor.",
    },
    hint2: {
      en: "3 · 3 = 9, then 9 · 3 = 27, then 27 · 3 = 81, then 81 · 3 = 243.",
      es: "3 · 3 = 9, luego 9 · 3 = 27, luego 27 · 3 = 81, luego 81 · 3 = 243.",
    },
    sol: {
      en: "3⁵ = 3 · 3 · 3 · 3 · 3 = 243. B and E are the same value written two ways.",
      es: "3⁵ = 3 · 3 · 3 · 3 · 3 = 243. B y E son el mismo valor escrito de dos formas.",
    },
  },
  {
    id: "core-cube-gift",
    station: "core",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "A cube-shaped gift box has side lengths of 3.6 inches. The volume of a cube is V = s³.",
      es: "Una caja de regalo en forma de cubo tiene lados de 3.6 pulgadas. El volumen de un cubo es V = s³.",
    },
    stem: {
      en: "Part A: write a numerical expression with an exponent. Part B: evaluate it.",
      es: "Parte A: escribe una expresión numérica con exponente. Parte B: evalúala.",
    },
    fields: [
      {
        key: "expr",
        label: { en: "Part A · volume expression", es: "Parte A · expresión del volumen" },
        prefix: "V =",
        accept: ["3.6^3", "3.6*3.6*3.6"],
        width: "md",
        placeholder: "3.6^3",
      },
      {
        key: "value",
        label: { en: "Part B · volume in cubic inches", es: "Parte B · volumen en pulgadas cúbicas" },
        suffix: "in³",
        accept: ["46.656"],
        numeric: 46.656,
        width: "sm",
      },
    ],
    hint: {
      en: "The side length is the base. The exponent 3 says three equal factors.",
      es: "La medida del lado es la base. El exponente 3 dice tres factores iguales.",
    },
    hint2: {
      en: "3.6 · 3.6 = 12.96, and 12.96 · 3.6 = 46.656.",
      es: "3.6 · 3.6 = 12.96, y 12.96 · 3.6 = 46.656.",
    },
    sol: {
      en: "V = 3.6³ = 3.6 · 3.6 · 3.6 = 46.656. The box holds 46.656 cubic inches.",
      es: "V = 3.6³ = 3.6 · 3.6 · 3.6 = 46.656. La caja contiene 46.656 pulgadas cúbicas.",
    },
  },
  {
    id: "core-power-meaning",
    station: "core",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "A student evaluates 4³ − (2½ + 5) − 18 ÷ 6. Which statement correctly describes how to evaluate 4³?",
      es: "Un estudiante evalúa 4³ − (2½ + 5) − 18 ÷ 6. ¿Qué enunciado describe correctamente cómo evaluar 4³?",
    },
    options: [
      { id: "A", en: "Multiply 4 by 3.", es: "Multiplicar 4 por 3.", why: { en: "4 · 3 = 12. The exponent is not a multiplier; it counts factors.", es: "4 · 3 = 12. El exponente no es un multiplicador; cuenta factores." } },
      { id: "B", en: "Add 4 and 3.", es: "Sumar 4 y 3.", why: { en: "4 + 3 = 7. An exponent never means addition.", es: "4 + 3 = 7. Un exponente nunca significa suma." } },
      { id: "C", en: "Multiply 4 by itself.", es: "Multiplicar 4 por sí mismo.", why: { en: "That is 4². The exponent is 3, so there are three factors.", es: "Eso es 4². El exponente es 3, así que hay tres factores." } },
      { id: "D", en: "Multiply 4 by itself three times.", es: "Multiplicar 4 por sí mismo tres veces.", why: { en: "4 · 4 · 4 = 64. The exponent counts three factors of 4.", es: "4 · 4 · 4 = 64. El exponente cuenta tres factores de 4." } },
    ],
    answer: "D",
    hint: {
      en: "The exponent tells how many copies of the base multiply together.",
      es: "El exponente dice cuántas copias de la base se multiplican.",
    },
    hint2: {
      en: "Three copies of 4 multiply: 4 · 4 · 4.",
      es: "Tres copias de 4 se multiplican: 4 · 4 · 4.",
    },
    sol: {
      en: "4³ = 4 · 4 · 4 = 64, so the expression is 64 − 7.5 − 3.",
      es: "4³ = 4 · 4 · 4 = 64, así que la expresión es 64 − 7.5 − 3.",
    },
  },
  {
    id: "core-evaluate-2-6",
    station: "core",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Evaluate 2⁶.",
      es: "Evalúa 2⁶.",
    },
    fields: [
      { key: "value", label: { en: "2⁶ =", es: "2⁶ =" }, accept: ["64"], numeric: 64, width: "sm" },
    ],
    hint: {
      en: "Write six factors of 2, then multiply two at a time.",
      es: "Escribe seis factores de 2 y multiplica de dos en dos.",
    },
    hint2: {
      en: "The powers of 2 are 2, 4, 8, 16, 32, 64. The sixth one is the answer.",
      es: "Las potencias de 2 son 2, 4, 8, 16, 32, 64. La sexta es la respuesta.",
    },
    sol: {
      en: "2⁶ = 2 · 2 · 2 · 2 · 2 · 2 = 64.",
      es: "2⁶ = 2 · 2 · 2 · 2 · 2 · 2 = 64.",
    },
  },
  {
    id: "core-cube-volume",
    station: "core",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "A cube has edge lengths of 5 centimeters. What is its volume?",
      es: "Un cubo tiene aristas de 5 centímetros. ¿Cuál es su volumen?",
    },
    options: [
      { id: "A", en: "15 cm³", es: "15 cm³", why: { en: "15 is 5 · 3. A volume multiplies length, width and height.", es: "15 es 5 · 3. Un volumen multiplica largo, ancho y alto." } },
      { id: "B", en: "25 cm³", es: "25 cm³", why: { en: "25 = 5², which is one face. The cube stacks three of them.", es: "25 = 5², que es una cara. El cubo apila tres de ellas." } },
      { id: "C", en: "125 cm³", es: "125 cm³", why: { en: "5³ = 125. Length, width and height are all 5.", es: "5³ = 125. Largo, ancho y alto son 5." } },
      { id: "D", en: "75 cm³", es: "75 cm³", why: { en: "75 is 3 · 5², which counts three faces. The volume fills the cube.", es: "75 es 3 · 5², que cuenta tres caras. El volumen llena el cubo." } },
    ],
    answer: "C",
    hint: {
      en: "V = s³ uses the side length three times.",
      es: "V = s³ usa la medida del lado tres veces.",
    },
    hint2: {
      en: "5 · 5 = 25, then 25 · 5 = 125.",
      es: "5 · 5 = 25, luego 25 · 5 = 125.",
    },
    sol: {
      en: "V = 5³ = 125 cubic centimeters.",
      es: "V = 5³ = 125 centímetros cúbicos.",
    },
  },
  {
    id: "core-fraction-power",
    station: "core",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Evaluate (½)⁴. Write your answer as a fraction or a decimal.",
      es: "Evalúa (½)⁴. Escribe tu respuesta como fracción o decimal.",
    },
    fields: [
      { key: "value", label: { en: "(½)⁴ =", es: "(½)⁴ =" }, accept: ["1/16", "0.0625"], numeric: 0.0625, width: "sm", placeholder: "1/16" },
    ],
    hint: {
      en: "Multiply ½ by itself four times.",
      es: "Multiplica ½ por sí misma cuatro veces.",
    },
    hint2: {
      en: "½ · ½ = ¼, and ¼ · ¼ = 1/16. You can also multiply the numerators and the denominators.",
      es: "½ · ½ = ¼, y ¼ · ¼ = 1/16. También puedes multiplicar numeradores y denominadores.",
    },
    sol: {
      en: "(½)⁴ = ½ · ½ · ½ · ½ = 1/16 = 0.0625.",
      es: "(½)⁴ = ½ · ½ · ½ · ½ = 1/16 = 0.0625.",
    },
  },
  {
    id: "core-nine-to-sixth",
    station: "core",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Write 9 · 9 · 9 · 9 · 9 · 9 using an exponent.",
      es: "Escribe 9 · 9 · 9 · 9 · 9 · 9 usando un exponente.",
    },
    fields: [
      { key: "expr", label: { en: "Expression", es: "Expresión" }, accept: ["9^6"], width: "sm", placeholder: "9^6" },
    ],
    hint: {
      en: "The base is the factor that repeats. The exponent counts the copies.",
      es: "La base es el factor que se repite. El exponente cuenta las copias.",
    },
    hint2: {
      en: "There are six factors of 9, so the exponent is 6.",
      es: "Hay seis factores de 9, así que el exponente es 6.",
    },
    sol: {
      en: "9 · 9 · 9 · 9 · 9 · 9 = 9⁶. Six factors of 9.",
      es: "9 · 9 · 9 · 9 · 9 · 9 = 9⁶. Seis factores de 9.",
    },
  },

  /* ---------------------------------------------------------------- LINE ---- */
  {
    id: "line-parts",
    station: "line",
    dok: 1,
    pts: 1,
    type: "multi",
    prompt: {
      en: "Which sentences about 5y + ¼ + 3w² + 8w + 2 are true? Choose all that apply.",
      es: "¿Qué enunciados sobre 5y + ¼ + 3w² + 8w + 2 son verdaderos? Elige todos los que apliquen.",
    },
    options: [
      { id: "A", en: "5, 3 and 8 are coefficients.", es: "5, 3 y 8 son coeficientes.", why: { en: "Each number multiplies a variable, so each is a coefficient.", es: "Cada número multiplica una variable, así que cada uno es un coeficiente." } },
      { id: "B", en: "¼ and 2 are constants.", es: "¼ y 2 son constantes.", why: { en: "Neither is attached to a variable, so both are constants.", es: "Ninguno está unido a una variable, así que ambos son constantes." } },
      { id: "C", en: "There are 6 terms.", es: "Hay 6 términos.", why: { en: "Count the parts added together: 5y, ¼, 3w², 8w, 2. That is five terms.", es: "Cuenta las partes sumadas: 5y, ¼, 3w², 8w, 2. Son cinco términos." } },
      { id: "D", en: "¼ and 2 are like terms.", es: "¼ y 2 son términos semejantes.", why: { en: "Both are constants, so they can be combined: ¼ + 2 = 2¼.", es: "Ambos son constantes, así que se pueden combinar: ¼ + 2 = 2¼." } },
      { id: "E", en: "5y, 3w² and 8w are like terms.", es: "5y, 3w² y 8w son términos semejantes.", why: { en: "Like terms need the same variable and the same power. y, w² and w are different.", es: "Los términos semejantes necesitan la misma variable y la misma potencia. y, w² y w son diferentes." } },
    ],
    answer: ["A", "B", "D"],
    hint: {
      en: "A coefficient multiplies a variable. A constant stands alone. Like terms match in variable and power.",
      es: "Un coeficiente multiplica una variable. Una constante está sola. Los términos semejantes coinciden en variable y potencia.",
    },
    hint2: {
      en: "Check the term count first, then match each pair by variable and power.",
      es: "Primero comprueba el número de términos y luego compara cada par por variable y potencia.",
    },
    sol: {
      en: "The expression has five terms: 5y, ¼, 3w², 8w, 2. Coefficients are 5, 3, 8. Constants are ¼ and 2, and those two combine.",
      es: "La expresión tiene cinco términos: 5y, ¼, 3w², 8w, 2. Los coeficientes son 5, 3, 8. Las constantes son ¼ y 2, y esas dos se combinan.",
    },
  },
  {
    id: "line-write-miles",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Write an algebraic expression for: eight less than six and one-quarter times the number of miles Dana has biked. Use m for the number of miles.",
      es: "Escribe una expresión algebraica para: ocho menos que seis y un cuarto por el número de millas que Dana ha recorrido. Usa m para el número de millas.",
    },
    fields: [
      {
        key: "expr",
        label: { en: "Expression", es: "Expresión" },
        accept: ["6.25m-8", "6.25*m-8", "6.25m+-8", "6.25*m+-8", "25/4m-8", "25/4*m-8", "(25/4)m-8", "6.25m - 8", "6.25(m)-8", "-8+6.25m", "6¼m-8", "6.25*m-8.0"],
        width: "lg",
        placeholder: "6.25m - 8",
      },
    ],
    hint: {
      en: "Start with the multiplication. Then take 8 away from that.",
      es: "Empieza por la multiplicación. Luego quita 8 de eso.",
    },
    hint2: {
      en: "Six and one-quarter is 6.25. The phrase \"eight less than\" means subtract 8 after multiplying.",
      es: "Seis y un cuarto es 6.25. La frase \"ocho menos que\" significa restar 8 después de multiplicar.",
    },
    sol: {
      en: "6.25m − 8. The miles are multiplied by 6.25, and 8 is subtracted from the product.",
      es: "6.25m − 8. Las millas se multiplican por 6.25 y se resta 8 del producto.",
    },
  },
  {
    id: "line-ribbon",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Each goodie bag needs ¾ yard of ribbon. The club makes 24 bags and uses 5 more yards for banners. The expression 24r + b gives the total ribbon, where r is the ribbon per bag and b is the ribbon for banners. How many total yards does the club use?",
      es: "Cada bolsa necesita ¾ yarda de cinta. El club hace 24 bolsas y usa 5 yardas más para pancartas. La expresión 24r + b da el total de cinta, donde r es la cinta por bolsa y b la cinta para pancartas. ¿Cuántas yardas usa el club en total?",
    },
    fields: [
      { key: "value", label: { en: "Total yards", es: "Yardas en total" }, suffix: "yd", accept: ["23"], numeric: 23, width: "sm" },
    ],
    hint: {
      en: "Substitute r = ¾ and b = 5 into 24r + b.",
      es: "Sustituye r = ¾ y b = 5 en 24r + b.",
    },
    hint2: {
      en: "24 · ¾ = 18 because 24 ÷ 4 = 6 and 6 · 3 = 18. Then add 5.",
      es: "24 · ¾ = 18 porque 24 ÷ 4 = 6 y 6 · 3 = 18. Luego suma 5.",
    },
    sol: {
      en: "24(¾) + 5 = 18 + 5 = 23 yards of ribbon.",
      es: "24(¾) + 5 = 18 + 5 = 23 yardas de cinta.",
    },
  },
  {
    id: "line-snacks",
    station: "line",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Carlos buys one party tray for $25. Dana buys bags of pretzels for $3 each and bags of popcorn for $4 each. Part A: choose the expression for the difference between what Dana paid and what Carlos paid, with p pretzels and c popcorn. Part B: how much more does Dana spend when p = 6 and c = 7?",
      es: "Carlos compra una bandeja para fiesta por $25. Dana compra bolsas de pretzels a $3 y bolsas de palomitas a $4. Parte A: elige la expresión de la diferencia entre lo que pagó Dana y lo que pagó Carlos, con p pretzels y c palomitas. Parte B: ¿cuánto más gasta Dana cuando p = 6 y c = 7?",
    },
    fields: [
      {
        key: "expr",
        type: "select",
        label: { en: "Part A · expression", es: "Parte A · expresión" },
        options: [
          { id: "A", en: "(4p + 3c) − 25", es: "(4p + 3c) − 25" },
          { id: "B", en: "25 − 3p + 4c", es: "25 − 3p + 4c" },
          { id: "C", en: "(3p + 4c) − 25", es: "(3p + 4c) − 25" },
          { id: "D", en: "25 − 3c + 4p", es: "25 − 3c + 4p" },
        ],
        answer: "C",
        feedback: {
          A: { en: "The prices are swapped: pretzels cost $3 and popcorn costs $4.", es: "Los precios están cambiados: los pretzels cuestan $3 y las palomitas $4." },
          B: { en: "This subtracts the bags from Carlos's tray and changes the signs. Dana's total comes first.", es: "Esto resta las bolsas de la bandeja de Carlos y cambia los signos. Primero va el total de Dana." },
          D: { en: "This starts with 25 and swaps the prices. The difference is Dana's total minus 25.", es: "Esto empieza con 25 y cambia los precios. La diferencia es el total de Dana menos 25." },
        },
      },
      { key: "value", label: { en: "Part B · dollars more", es: "Parte B · dólares de más" }, prefix: "$", accept: ["21"], numeric: 21, width: "sm" },
    ],
    hint: {
      en: "Dana's total is 3p + 4c. The difference is Dana's total minus Carlos's $25.",
      es: "El total de Dana es 3p + 4c. La diferencia es el total de Dana menos los $25 de Carlos.",
    },
    hint2: {
      en: "3(6) + 4(7) = 18 + 28 = 46. Then 46 − 25.",
      es: "3(6) + 4(7) = 18 + 28 = 46. Luego 46 − 25.",
    },
    sol: {
      en: "The difference is (3p + 4c) − 25. With p = 6 and c = 7: 18 + 28 = 46, and 46 − 25 = 21. Dana spends $21 more.",
      es: "La diferencia es (3p + 4c) − 25. Con p = 6 y c = 7: 18 + 28 = 46, y 46 − 25 = 21. Dana gasta $21 más.",
    },
  },
  {
    id: "line-equivalent-or-not",
    station: "line",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Are 2(x + 5) + 4x and 3(x + 3) + 3x equivalent? Explain with the difference.",
      es: "¿Son equivalentes 2(x + 5) + 4x y 3(x + 3) + 3x? Explica con la diferencia.",
    },
    stem: {
      en: "Simplify each expression first. Then compare.",
      es: "Simplifica cada expresión primero. Luego compara.",
    },
    fields: [
      {
        key: "verdict",
        type: "select",
        label: { en: "Equivalent?", es: "¿Equivalentes?" },
        options: [
          { id: "yes", en: "Yes, they are equivalent.", es: "Sí, son equivalentes." },
          { id: "no", en: "No, they are not equivalent.", es: "No, no son equivalentes." },
        ],
        answer: "no",
        feedback: {
          yes: { en: "Distribute both: 2x + 10 + 4x = 6x + 10, and 3x + 9 + 3x = 6x + 9. The constants differ.", es: "Distribuye las dos: 2x + 10 + 4x = 6x + 10, y 3x + 9 + 3x = 6x + 9. Las constantes son distintas." },
        },
      },
      {
        key: "diff",
        label: { en: "How much greater is 2(x + 5) + 4x?", es: "¿Cuánto mayor es 2(x + 5) + 4x?" },
        accept: ["1"],
        numeric: 1,
        width: "xs",
      },
    ],
    hint: {
      en: "Distribute the factor to every term inside the parentheses, then combine like terms.",
      es: "Distribuye el factor a cada término dentro del paréntesis y luego combina términos semejantes.",
    },
    hint2: {
      en: "6x + 10 compared with 6x + 9. Only the constants are different.",
      es: "6x + 10 comparado con 6x + 9. Solo las constantes son diferentes.",
    },
    sol: {
      en: "2(x + 5) + 4x = 2x + 10 + 4x = 6x + 10. 3(x + 3) + 3x = 3x + 9 + 3x = 6x + 9. They are not equivalent: the first is greater by 1 for every value of x.",
      es: "2(x + 5) + 4x = 2x + 10 + 4x = 6x + 10. 3(x + 3) + 3x = 3x + 9 + 3x = 6x + 9. No son equivalentes: la primera es mayor por 1 para cualquier valor de x.",
    },
  },
  {
    id: "line-6x18",
    station: "line",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "Which expression is equivalent to 6x + 18?",
      es: "¿Qué expresión es equivalente a 6x + 18?",
    },
    options: [
      { id: "A", en: "3(2x + 5) + 4", es: "3(2x + 5) + 4", why: { en: "3(2x + 5) = 6x + 15, then + 4 gives 6x + 19. That is one too many.", es: "3(2x + 5) = 6x + 15, luego + 4 da 6x + 19. Hay uno de más." } },
      { id: "B", en: "2(3x + 6) + 6", es: "2(3x + 6) + 6", why: { en: "2(3x + 6) = 6x + 12, and 12 + 6 = 18. This matches.", es: "2(3x + 6) = 6x + 12, y 12 + 6 = 18. Esta coincide." } },
      { id: "C", en: "6(x + 2) + 4", es: "6(x + 2) + 4", why: { en: "6(x + 2) = 6x + 12, then + 4 gives 6x + 16. Two short.", es: "6(x + 2) = 6x + 12, luego + 4 da 6x + 16. Faltan dos." } },
      { id: "D", en: "12(½x + 1) + 5", es: "12(½x + 1) + 5", why: { en: "12(½x + 1) = 6x + 12, then + 5 gives 6x + 17. One short.", es: "12(½x + 1) = 6x + 12, luego + 5 da 6x + 17. Falta uno." } },
    ],
    answer: "B",
    hint: {
      en: "Distribute each choice and compare the constant term with 18.",
      es: "Distribuye cada opción y compara la constante con 18.",
    },
    hint2: {
      en: "You need the constants to total 18. Test the one that distributes to 6x + 12 and then adds 6.",
      es: "Necesitas que las constantes sumen 18. Prueba la que se distribuye a 6x + 12 y luego suma 6.",
    },
    sol: {
      en: "2(3x + 6) + 6 = 6x + 12 + 6 = 6x + 18.",
      es: "2(3x + 6) + 6 = 6x + 12 + 6 = 6x + 18.",
    },
  },
  {
    id: "line-evaluate-n",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Evaluate 5 + 3(n − 2) when n = 4.",
      es: "Evalúa 5 + 3(n − 2) cuando n = 4.",
    },
    fields: [
      { key: "value", label: { en: "Value", es: "Valor" }, accept: ["11"], numeric: 11, width: "sm" },
    ],
    hint: {
      en: "Parentheses first: replace n, then subtract 2.",
      es: "Primero los paréntesis: sustituye n y luego resta 2.",
    },
    hint2: {
      en: "n − 2 = 2, and 3 · 2 = 6, then add 5.",
      es: "n − 2 = 2, y 3 · 2 = 6, luego suma 5.",
    },
    sol: {
      en: "5 + 3(4 − 2) = 5 + 3(2) = 5 + 6 = 11.",
      es: "5 + 3(4 − 2) = 5 + 3(2) = 5 + 6 = 11.",
    },
  },
  {
    id: "line-distribute-four",
    station: "line",
    dok: 2,
    pts: 1,
    type: "multi",
    prompt: {
      en: "Which expressions are equivalent to 4(2x + 3)? Choose all that apply.",
      es: "¿Qué expresiones son equivalentes a 4(2x + 3)? Elige todas las que apliquen.",
    },
    options: [
      { id: "A", en: "8x + 12", es: "8x + 12", why: { en: "4 · 2x = 8x and 4 · 3 = 12.", es: "4 · 2x = 8x y 4 · 3 = 12." } },
      { id: "B", en: "4 · 2x + 4 · 3", es: "4 · 2x + 4 · 3", why: { en: "This is the distributive property itself, before it is simplified.", es: "Esta es la propiedad distributiva antes de simplificar." } },
      { id: "C", en: "8x + 3", es: "8x + 3", why: { en: "Only the 2x was multiplied by 4. The 3 must be multiplied too.", es: "Solo se multiplicó 2x por 4. También hay que multiplicar el 3." } },
      { id: "D", en: "2(4x + 6)", es: "2(4x + 6)", why: { en: "2(4x + 6) = 8x + 12. Doubling a factor and halving the other keeps the product.", es: "2(4x + 6) = 8x + 12. Doblar un factor y reducir el otro a la mitad mantiene el producto." } },
      { id: "E", en: "4(2x) + 3", es: "4(2x) + 3", why: { en: "The 3 never entered the parentheses, so it was not multiplied by 4.", es: "El 3 nunca entró en el paréntesis, así que no se multiplicó por 4." } },
    ],
    answer: ["A", "B", "D"],
    hint: {
      en: "Distribute 4 to both terms inside the parentheses.",
      es: "Distribuye el 4 a los dos términos del paréntesis.",
    },
    hint2: {
      en: "Equivalent forms can look different: 8x + 12, 4 · 2x + 4 · 3, and 2(4x + 6) all have the same value.",
      es: "Las formas equivalentes pueden verse distintas: 8x + 12, 4 · 2x + 4 · 3 y 2(4x + 6) tienen el mismo valor.",
    },
    sol: {
      en: "4(2x + 3) = 8x + 12. A, B and D are the same value written differently; C lost the 4 on the 3, and E dropped the parentheses.",
      es: "4(2x + 3) = 8x + 12. A, B y D son el mismo valor escrito de otra forma; C perdió el 4 sobre el 3 y E quitó el paréntesis.",
    },
  },

  /* --------------------------------------------------------------- GEARS ---- */
  {
    id: "gears-trays",
    station: "gears",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "A baker made 42 muffins and 56 cookies. She arranges them on identical trays so every tray has the same number of muffins and the same number of cookies, with none left over. What is the greatest number of trays? How many of each treat go on a tray?",
      es: "Una panadera hizo 42 muffins y 56 galletas. Los coloca en bandejas idénticas para que cada bandeja tenga el mismo número de muffins y el mismo número de galletas, sin sobrantes. ¿Cuál es el mayor número de bandejas? ¿Cuántos de cada uno van en cada bandeja?",
    },
    fields: [
      { key: "trays", label: { en: "Trays", es: "Bandejas" }, accept: ["14"], numeric: 14, width: "xs" },
      { key: "muffins", label: { en: "Muffins per tray", es: "Muffins por bandeja" }, accept: ["3"], numeric: 3, width: "xs" },
      { key: "cookies", label: { en: "Cookies per tray", es: "Galletas por bandeja" }, accept: ["4"], numeric: 4, width: "xs" },
    ],
    hint: {
      en: "Identical groups with none left over need a common factor. \"Greatest\" means the GCF.",
      es: "Grupos idénticos sin sobrantes necesitan un factor común. \"Mayor\" significa el MCD.",
    },
    hint2: {
      en: "Factors of 42: 1, 2, 3, 6, 7, 14, 21, 42. Factors of 56: 1, 2, 4, 7, 8, 14, 28, 56.",
      es: "Factores de 42: 1, 2, 3, 6, 7, 14, 21, 42. Factores de 56: 1, 2, 4, 7, 8, 14, 28, 56.",
    },
    sol: {
      en: "GCF(42, 56) = 14 trays. 42 ÷ 14 = 3 muffins and 56 ÷ 14 = 4 cookies on each tray. Check: 14 · 3 = 42 and 14 · 4 = 56.",
      es: "MCD(42, 56) = 14 bandejas. 42 ÷ 14 = 3 muffins y 56 ÷ 14 = 4 galletas por bandeja. Comprobación: 14 · 3 = 42 y 14 · 4 = 56.",
    },
  },
  {
    id: "gears-skaters",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Tomás skates a lap every 8 minutes. Lena skates a lap every 10 minutes. If they start at the same time, after how many minutes will they be back at the starting line together for the first time?",
      es: "Tomás patina una vuelta cada 8 minutos. Lena patina una vuelta cada 10 minutos. Si empiezan al mismo tiempo, ¿después de cuántos minutos volverán a la línea de salida juntos por primera vez?",
    },
    fields: [
      { key: "minutes", label: { en: "Minutes", es: "Minutos" }, suffix: "min", accept: ["40"], numeric: 40, width: "sm" },
    ],
    hint: {
      en: "\"Together for the first time\" means the least common multiple.",
      es: "\"Juntos por primera vez\" significa el mínimo común múltiplo.",
    },
    hint2: {
      en: "List the multiples of 8 and of 10 until they agree: 8, 16, 24, 32, 40 and 10, 20, 30, 40.",
      es: "Enumera los múltiplos de 8 y de 10 hasta que coincidan: 8, 16, 24, 32, 40 y 10, 20, 30, 40.",
    },
    sol: {
      en: "LCM(8, 10) = 40 minutes. Tomás finishes 5 laps and Lena finishes 4 laps at that moment.",
      es: "mcm(8, 10) = 40 minutos. Tomás completa 5 vueltas y Lena 4 vueltas en ese momento.",
    },
  },
  {
    id: "gears-factor-24b60",
    station: "gears",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Use the greatest common factor to write 24b + 60 as a product of a sum.",
      es: "Usa el máximo común divisor para escribir 24b + 60 como el producto de una suma.",
    },
    fields: [
      { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: ["12"], numeric: 12, width: "xs" },
      {
        key: "inside",
        label: { en: "Sum inside the parentheses", es: "Suma dentro del paréntesis" },
        accept: ["2b+5", "5+2b", "2b + 5"],
        width: "sm",
        placeholder: "2b + 5",
      },
    ],
    hint: {
      en: "Find the GCF of 24 and 60, then divide both terms by it.",
      es: "Halla el MCD de 24 y 60 y divide los dos términos entre él.",
    },
    hint2: {
      en: "12 is the GCF. 24b ÷ 12 = 2b, and 60 ÷ 12 = 5.",
      es: "12 es el MCD. 24b ÷ 12 = 2b, y 60 ÷ 12 = 5.",
    },
    sol: {
      en: "GCF(24, 60) = 12, so 24b + 60 = 12(2b + 5). Check by distributing: 12 · 2b = 24b and 12 · 5 = 60.",
      es: "MCD(24, 60) = 12, así que 24b + 60 = 12(2b + 5). Comprueba distribuyendo: 12 · 2b = 24b y 12 · 5 = 60.",
    },
  },
  {
    id: "gears-lcm-69",
    station: "gears",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "What is the least common multiple of 6 and 9?",
      es: "¿Cuál es el mínimo común múltiplo de 6 y 9?",
    },
    fields: [
      { key: "lcm", label: { en: "LCM(6, 9) =", es: "mcm(6, 9) =" }, accept: ["18"], numeric: 18, width: "sm" },
    ],
    hint: {
      en: "List the multiples of 9 and stop at the first one that is also a multiple of 6.",
      es: "Enumera los múltiplos de 9 y detente en el primero que también sea múltiplo de 6.",
    },
    hint2: {
      en: "Multiples of 9: 9, 18, 27. Multiples of 6: 6, 12, 18.",
      es: "Múltiplos de 9: 9, 18, 27. Múltiplos de 6: 6, 12, 18.",
    },
    sol: {
      en: "LCM(6, 9) = 18. It is the first multiple the two lists share.",
      es: "mcm(6, 9) = 18. Es el primer múltiplo que comparten las dos listas.",
    },
  },
  {
    id: "gears-gcf-3648",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "What is the greatest common factor of 36 and 48?",
      es: "¿Cuál es el máximo común divisor de 36 y 48?",
    },
    fields: [
      { key: "gcf", label: { en: "GCF(36, 48) =", es: "MCD(36, 48) =" }, accept: ["12"], numeric: 12, width: "sm" },
    ],
    hint: {
      en: "Try the largest factor of 36 that also divides 48.",
      es: "Prueba el factor más grande de 36 que también divida 48.",
    },
    hint2: {
      en: "36 = 12 · 3 and 48 = 12 · 4. No larger factor works: 18 does not divide 48.",
      es: "36 = 12 · 3 y 48 = 12 · 4. Ningún factor mayor sirve: 18 no divide 48.",
    },
    sol: {
      en: "GCF(36, 48) = 12, so 36 + 48 = 12(3 + 4).",
      es: "MCD(36, 48) = 12, así que 36 + 48 = 12(3 + 4).",
    },
  },
  {
    id: "gears-18x24",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "Which expression is equivalent to 18x + 24?",
      es: "¿Qué expresión es equivalente a 18x + 24?",
    },
    options: [
      { id: "A", en: "6(3x + 4)", es: "6(3x + 4)", why: { en: "6 · 3x = 18x and 6 · 4 = 24. This matches.", es: "6 · 3x = 18x y 6 · 4 = 24. Esta coincide." } },
      { id: "B", en: "6(3x + 24)", es: "6(3x + 24)", why: { en: "This gives 18x + 144. Only the 3x was divided by 6, not the 24.", es: "Esto da 18x + 144. Solo se dividió 3x entre 6, no el 24." } },
      { id: "C", en: "3(6x + 12)", es: "3(6x + 12)", why: { en: "This gives 18x + 36. The constant is too large.", es: "Esto da 18x + 36. La constante es demasiado grande." } },
      { id: "D", en: "9(2x + 3)", es: "9(2x + 3)", why: { en: "This gives 18x + 27. The constant is too large.", es: "Esto da 18x + 27. La constante es demasiado grande." } },
    ],
    answer: "A",
    hint: {
      en: "The GCF of 18 and 24 goes outside the parentheses.",
      es: "El MCD de 18 y 24 va fuera del paréntesis.",
    },
    hint2: {
      en: "GCF(18, 24) = 6. Divide both terms by 6.",
      es: "MCD(18, 24) = 6. Divide los dos términos entre 6.",
    },
    sol: {
      en: "18x + 24 = 6(3x + 4). Distribute to check: 18x + 24.",
      es: "18x + 24 = 6(3x + 4). Distribuye para comprobar: 18x + 24.",
    },
  },
  {
    id: "gears-teeth",
    station: "gears",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "A 12-tooth gear meshes with an 18-tooth gear. Both start with a marked tooth touching. After how many teeth pass the meeting point do the marked teeth touch again, and how many full turns does the 12-tooth gear make?",
      es: "Un engranaje de 12 dientes engrana con uno de 18 dientes. Ambos empiezan con un diente marcado en contacto. ¿Después de cuántos dientes pasa el punto de encuentro hasta que los dientes marcados se toquen otra vez, y cuántas vueltas completas da el engranaje de 12 dientes?",
    },
    fields: [
      { key: "teeth", label: { en: "Teeth until they meet again", es: "Dientes hasta que se encuentren" }, accept: ["36"], numeric: 36, width: "sm" },
      { key: "turns", label: { en: "Turns of the 12-tooth gear", es: "Vueltas del engranaje de 12" }, accept: ["3"], numeric: 3, width: "xs" },
    ],
    hint: {
      en: "The marked teeth meet at a common multiple of 12 and 18. \"Again for the first time\" means the least one.",
      es: "Los dientes marcados se encuentran en un múltiplo común de 12 y 18. \"Otra vez por primera vez\" significa el menor.",
    },
    hint2: {
      en: "Multiples of 18: 18, 36. Multiples of 12: 12, 24, 36. And 36 ÷ 12 = 3.",
      es: "Múltiplos de 18: 18, 36. Múltiplos de 12: 12, 24, 36. Y 36 ÷ 12 = 3.",
    },
    sol: {
      en: "LCM(12, 18) = 36 teeth. The 12-tooth gear turns 36 ÷ 12 = 3 times while the 18-tooth gear turns twice.",
      es: "mcm(12, 18) = 36 dientes. El engranaje de 12 da 36 ÷ 12 = 3 vueltas mientras el de 18 da dos.",
    },
  },
  {
    id: "gears-tanks",
    station: "gears",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "A pet store puts 30 fish and 45 snails into identical tanks with none left over. What is the greatest number of tanks? How many fish and how many snails go in each tank?",
      es: "Una tienda pone 30 peces y 45 caracoles en tanques idénticos sin sobrantes. ¿Cuál es el mayor número de tanques? ¿Cuántos peces y cuántos caracoles van en cada tanque?",
    },
    fields: [
      { key: "tanks", label: { en: "Tanks", es: "Tanques" }, accept: ["15"], numeric: 15, width: "xs" },
      { key: "fish", label: { en: "Fish per tank", es: "Peces por tanque" }, accept: ["2"], numeric: 2, width: "xs" },
      { key: "snails", label: { en: "Snails per tank", es: "Caracoles por tanque" }, accept: ["3"], numeric: 3, width: "xs" },
    ],
    hint: {
      en: "Identical tanks with none left over: find the GCF of 30 and 45.",
      es: "Tanques idénticos sin sobrantes: halla el MCD de 30 y 45.",
    },
    hint2: {
      en: "30 = 15 · 2 and 45 = 15 · 3.",
      es: "30 = 15 · 2 y 45 = 15 · 3.",
    },
    sol: {
      en: "GCF(30, 45) = 15 tanks. 30 ÷ 15 = 2 fish and 45 ÷ 15 = 3 snails in each tank.",
      es: "MCD(30, 45) = 15 tanques. 30 ÷ 15 = 2 peces y 45 ÷ 15 = 3 caracoles en cada tanque.",
    },
  },

  /* ------------------------------------------------------------- REACTOR ---- */
  {
    id: "reactor-evaluate-42",
    station: "reactor",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Evaluate 2(3x + 6) + 6 when x = 4.",
      es: "Evalúa 2(3x + 6) + 6 cuando x = 4.",
    },
    fields: [
      { key: "value", label: { en: "Value", es: "Valor" }, accept: ["42"], numeric: 42, width: "sm" },
    ],
    hint: {
      en: "Substitute 4 inside the parentheses first, then multiply.",
      es: "Sustituye 4 dentro del paréntesis primero y luego multiplica.",
    },
    hint2: {
      en: "3(4) + 6 = 18, then 2 · 18 + 6.",
      es: "3(4) + 6 = 18, luego 2 · 18 + 6.",
    },
    sol: {
      en: "2(3 · 4 + 6) + 6 = 2(18) + 6 = 36 + 6 = 42. The same expression equals 6x + 18.",
      es: "2(3 · 4 + 6) + 6 = 2(18) + 6 = 36 + 6 = 42. La misma expresión equivale a 6x + 18.",
    },
  },
  {
    id: "reactor-factor-24t36",
    station: "reactor",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Use the GCF to rewrite 24t + 36 as a product of a sum.",
      es: "Usa el MCD para reescribir 24t + 36 como el producto de una suma.",
    },
    fields: [
      { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: ["12"], numeric: 12, width: "xs" },
      { key: "inside", label: { en: "Sum inside", es: "Suma adentro" }, accept: ["2t+3", "3+2t"], width: "sm", placeholder: "2t + 3" },
    ],
    hint: {
      en: "What number divides both 24 and 36? Use the largest one.",
      es: "¿Qué número divide 24 y 36? Usa el más grande.",
    },
    hint2: {
      en: "GCF(24, 36) = 12. 24t ÷ 12 = 2t and 36 ÷ 12 = 3.",
      es: "MCD(24, 36) = 12. 24t ÷ 12 = 2t y 36 ÷ 12 = 3.",
    },
    sol: {
      en: "24t + 36 = 12(2t + 3), because 12 · 2t = 24t and 12 · 3 = 36.",
      es: "24t + 36 = 12(2t + 3), porque 12 · 2t = 24t y 12 · 3 = 36.",
    },
  },
  {
    id: "reactor-compare-powers",
    station: "reactor",
    dok: 2,
    pts: 2,
    type: "choice",
    prompt: {
      en: "Which statement about 5³ and 3⁵ is true?",
      es: "¿Qué enunciado sobre 5³ y 3⁵ es verdadero?",
    },
    options: [
      { id: "A", en: "5³ is greater because 5 > 3.", es: "5³ es mayor porque 5 > 3.", why: { en: "5³ = 125 and 3⁵ = 243. A larger base does not always win.", es: "5³ = 125 y 3⁵ = 243. Una base mayor no siempre gana." } },
      { id: "B", en: "They are equal because 5 + 3 = 3 + 5.", es: "Son iguales porque 5 + 3 = 3 + 5.", why: { en: "125 and 243 are not equal. Addition commutes; powers do not.", es: "125 y 243 no son iguales. La suma conmuta; las potencias no." } },
      { id: "C", en: "3⁵ is greater by 118.", es: "3⁵ es mayor por 118.", why: { en: "3⁵ = 243 and 5³ = 125, so 243 − 125 = 118.", es: "3⁵ = 243 y 5³ = 125, así que 243 − 125 = 118." } },
      { id: "D", en: "5³ is greater by 118.", es: "5³ es mayor por 118.", why: { en: "The difference is right but the direction is reversed: 243 is the larger value.", es: "La diferencia es correcta pero la dirección está invertida: 243 es el valor mayor." } },
    ],
    answer: "C",
    hint: {
      en: "Evaluate both powers before you compare them.",
      es: "Evalúa las dos potencias antes de compararlas.",
    },
    hint2: {
      en: "5 · 5 · 5 = 125 and 3 · 3 · 3 · 3 · 3 = 243.",
      es: "5 · 5 · 5 = 125 y 3 · 3 · 3 · 3 · 3 = 243.",
    },
    sol: {
      en: "5³ = 125 and 3⁵ = 243, so 3⁵ is greater by 243 − 125 = 118.",
      es: "5³ = 125 y 3⁵ = 243, así que 3⁵ es mayor por 243 − 125 = 118.",
    },
  },
];

export const PROBLEMS_BY_ID = new Map(PROBLEMS.map((p) => [p.id, p]));
export const TOTAL_CHARGES = PROBLEMS.reduce((n, p) => n + p.pts, 0);

export function stationProblems(stationId) {
  return PROBLEMS.filter((p) => p.station === stationId);
}

export function stationCharges(stationId) {
  return stationProblems(stationId).reduce((n, p) => n + p.pts, 0);
}

/* ---------------------------------------------------------------- grading ---- */

const SUPERSCRIPT = { "⁰": "^0", "¹": "^1", "²": "^2", "³": "^3", "⁴": "^4", "⁵": "^5", "⁶": "^6", "⁷": "^7", "⁸": "^8", "⁹": "^9" };

/**
 * Makes an entered expression comparable: unify multiplication and minus signs, turn superscripts into ^n,
 * drop spaces, a leading plus and a trailing period. Case is lowered so M and m both work as a variable.
 */
export function normalize(raw) {
  let s = String(raw ?? "").trim().toLowerCase();
  if (!s) return "";
  for (const [sup, exp] of Object.entries(SUPERSCRIPT)) s = s.split(sup).join(exp);
  s = s
    .replace(/[\u2212\u2013\u2014\u2010\u2011]/g, "-")
    .replace(/[×·⋅∙✕✖]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\*\*/g, "^")
    .replace(/\s|\u00a0/g, "")
    .replace(/^\+/, "")
    .replace(/\.$/, "");
  return s;
}

/** Parses a number, a fraction, or a mixed number. Returns NaN when the text is not numeric. */
export function toNumber(raw) {
  const s = normalize(raw).replace(/,/g, "");
  if (!s) return Number.NaN;
  const mixed = s.match(/^(-?\d+)(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const frac = Number(mixed[2]) / Number(mixed[3]);
    return whole < 0 ? whole - frac : whole + frac;
  }
  if (/^-?\d+(?:\.\d+)?\/-?\d+(?:\.\d+)?$/.test(s)) {
    const [a, b] = s.split("/").map(Number);
    return b === 0 ? Number.NaN : a / b;
  }
  if (/^-?\d*\.?\d+$/.test(s)) return Number(s);
  return Number.NaN;
}

function fieldCorrect(field, raw) {
  if (field.type === "select") return String(raw ?? "") === field.answer;
  const value = normalize(raw);
  if (!value) return false;
  const accepted = (field.accept || []).map(normalize);
  if (accepted.includes(value)) return true;
  if (field.numeric !== undefined) {
    const n = toNumber(raw);
    return Number.isFinite(n) && Math.abs(n - field.numeric) < 1e-9;
  }
  return false;
}

/**
 * Grades one response. Returns per-part results so the page can say which part needs another look
 * without printing the answer.
 *
 *   { correct, parts: [{ key, correct }], wrongIds: [] }
 */
export function gradeProblem(problem, response = {}) {
  if (problem.type === "power") {
    const correct =
      response.base === problem.answer.base && Number(response.exponent) === problem.answer.exponent;
    return { correct, parts: [{ key: "power", correct }], wrongIds: [] };
  }
  if (problem.type === "choice") {
    const correct = String(response.choice ?? "") === problem.answer;
    return { correct, parts: [{ key: "choice", correct }], wrongIds: correct ? [] : [String(response.choice ?? "")] };
  }
  if (problem.type === "multi") {
    const picked = new Set((response.selected || []).map(String));
    const wanted = new Set(problem.answer);
    const correct = picked.size === wanted.size && [...wanted].every((id) => picked.has(id));
    const wrongIds = [...picked].filter((id) => !wanted.has(id));
    const missed = [...wanted].filter((id) => !picked.has(id));
    return { correct, parts: [{ key: "multi", correct }], wrongIds, missed };
  }
  if (problem.type === "entry") {
    const parts = (problem.fields || []).map((field) => ({
      key: field.key,
      correct: fieldCorrect(field, (response.fields || {})[field.key]),
    }));
    return { correct: parts.every((p) => p.correct), parts, wrongIds: [] };
  }
  return { correct: false, parts: [], wrongIds: [] };
}

/** The sentence a student sees after a wrong option, written for that option. Empty when none exists. */
export function optionFeedback(problem, optionId, partKey) {
  if (!problem) return null;
  if (problem.type === "choice" || problem.type === "multi") {
    const opt = (problem.options || []).find((o) => o.id === optionId);
    return opt?.why ?? null;
  }
  const field = (problem.fields || []).find((f) => f.key === partKey) || (problem.fields || []).find((f) => f.type === "select");
  return field?.feedback?.[optionId] ?? null;
}

/* ------------------------------------------------------------------ state ---- */

export function emptyRecords() {
  return {};
}

/**
 * Records one attempt. `first` is true only when the current attempt is the first the student made on this
 * problem and no help had been shown; a retry after feedback never counts as a first try.
 */
export function recordAttempt(records, id, { correct, hintShown = false, firstAttempt = false }) {
  const prev = records[id] || { first: false, tries: 0, hint: false, solved: false };
  const next = {
    first: prev.first || (Boolean(correct) && Boolean(firstAttempt) && !hintShown && !prev.hint && prev.tries === 0),
    tries: prev.tries + (correct ? 0 : 1),
    hint: prev.hint || Boolean(hintShown),
    solved: prev.solved || Boolean(correct),
  };
  return { ...records, [id]: next };
}

export function recordHint(records, id) {
  const prev = records[id] || { first: false, tries: 0, hint: false, solved: false };
  return { ...records, [id]: { ...prev, hint: true } };
}

/** Charges earned: every solved problem, first-try answers kept apart. */
export function summarize(records = {}) {
  const byStation = {};
  let solved = 0;
  let firstTry = 0;
  let repaired = 0;
  let touched = 0;
  for (const p of PROBLEMS) {
    const r = records[p.id];
    const bucket = (byStation[p.station] ||= { solved: 0, total: 0, firstTry: 0, charges: 0, totalCharges: 0 });
    bucket.total += 1;
    bucket.totalCharges += p.pts;
    if (!r) continue;
    touched += 1;
    if (r.solved) {
      solved += 1;
      bucket.solved += 1;
      bucket.charges += p.pts;
      if (r.first) {
        firstTry += 1;
        bucket.firstTry += 1;
      } else {
        repaired += 1;
      }
    }
  }
  const charges = PROBLEMS.reduce((n, p) => n + (records[p.id]?.solved ? p.pts : 0), 0);
  return {
    solved,
    total: PROBLEMS.length,
    firstTry,
    repaired,
    touched,
    charges,
    totalCharges: TOTAL_CHARGES,
    energy: TOTAL_CHARGES ? charges / TOTAL_CHARGES : 0,
    byStation,
  };
}

/** Problems to revisit, in the order they were met. */
export function reviewList(records = {}) {
  return PROBLEMS.filter((p) => {
    const r = records[p.id];
    return r && r.solved && !r.first;
  }).map((p) => ({ id: p.id, station: p.station, title: p.prompt.en }));
}

export function sanitizeSave(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.v !== SCHEMA_VERSION) return null;
  const records = {};
  if (raw.records && typeof raw.records === "object") {
    for (const [id, value] of Object.entries(raw.records)) {
      if (!PROBLEMS_BY_ID.has(id) || !value || typeof value !== "object") continue;
      records[id] = {
        first: Boolean(value.first),
        tries: Math.max(0, Number(value.tries) || 0),
        hint: Boolean(value.hint),
        solved: Boolean(value.solved),
      };
    }
  }
  const station = Number.isInteger(raw.station) ? Math.min(Math.max(raw.station, 0), STATIONS.length - 1) : 0;
  return { v: SCHEMA_VERSION, updated: Number(raw.updated) || Date.now(), station, records };
}

export function buildSave({ station = 0, records = {} }) {
  return { v: SCHEMA_VERSION, updated: Date.now(), station, records };
}

/** Every answer the game accepts, for the answer-check panel and the tests. */
export function answerKey() {
  return PROBLEMS.map((p) => {
    if (p.type === "choice") return { id: p.id, answer: p.answer };
    if (p.type === "multi") return { id: p.id, answer: [...p.answer] };
    if (p.type === "power") return { id: p.id, answer: `${p.answer.base}^${p.answer.exponent}` };
    return {
      id: p.id,
      answer: (p.fields || []).map((f) =>
        f.type === "select" ? f.answer : f.numeric !== undefined ? String(f.numeric) : f.accept[0],
      ),
    };
  });
}
