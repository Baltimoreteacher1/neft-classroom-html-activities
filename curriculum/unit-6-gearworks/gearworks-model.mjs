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

export const SCHEMA_VERSION = 2;
export const SAVE_KEY = "ewl:gearworks:unit6:v2";

/** Unlockable repair-bot cosmetics (navy / teal / amber / emerald / coral / sky — zero purple). */
export const BOT_PAINTS = [
  {
    id: "teal",
    cost: 0,
    body: "#1FA6A2",
    accent: "#F2C15B",
    visor: "#081521",
    name: { en: "Teal Spark", es: "Chispa turquesa" },
  },
  {
    id: "solar",
    cost: 3,
    body: "#F2C15B",
    accent: "#1FA6A2",
    visor: "#0F2238",
    name: { en: "Solar Gold", es: "Oro solar" },
  },
  {
    id: "emerald",
    cost: 6,
    body: "#22B573",
    accent: "#FFE082",
    visor: "#071F18",
    name: { en: "Emerald Circuit", es: "Circuito esmeralda" },
  },
  {
    id: "blaze",
    cost: 10,
    body: "#E76F51",
    accent: "#F2C15B",
    visor: "#1D1210",
    name: { en: "Copper Blaze", es: "Llama cobriza" },
  },
  {
    id: "sky",
    cost: 15,
    body: "#38BDF8",
    accent: "#F2C15B",
    visor: "#081521",
    name: { en: "Cryo Alloy", es: "Aleación criogénica" },
  },
];

export const BOT_TOPPERS = [
  { id: "antenna", cost: 0, name: { en: "Signal Beacon", es: "Antena guía" } },
  { id: "rotor", cost: 4, name: { en: "Twin Gyro Rotor", es: "Rotor doble" } },
  { id: "crown", cost: 8, name: { en: "Solar Crown", es: "Corona solar" } },
  { id: "coil", cost: 12, name: { en: "Tesla Arc Fin", es: "Aleta eléctrica" } },
];

export const BOT_TRAILS = [
  { id: "none", cost: 0, name: { en: "Standard Treads", es: "Orugas estándar" } },
  { id: "sparks", cost: 5, name: { en: "Amber Sparks", es: "Chispas ámbar" } },
  { id: "rings", cost: 9, name: { en: "Pulse Rings", es: "Ondas de pulso" } },
];

export const DEFAULT_COSMETICS = Object.freeze({
  paint: "teal",
  topper: "antenna",
  trail: "none",
});

/** Collectible mastery & exploration badges (zero timers, zero speed pressure). */
export const BADGES = [
  {
    id: "first-machine",
    icon: "⚡",
    name: { en: "First Spark", es: "Primera chispa" },
    desc: { en: "Power up your first factory machine.", es: "Enciende tu primera máquina de la fábrica." },
  },
  {
    id: "core-clear",
    icon: "🔋",
    name: { en: "Power Architect", es: "Arquitecto de potencia" },
    desc: { en: "Clear every exponent charge in Power Core.", es: "Supera todas las cargas de exponentes del Núcleo." },
  },
  {
    id: "line-clear",
    icon: "🧱",
    name: { en: "Expression Builder", es: "Constructor de expresiones" },
    desc: { en: "Master terms, substitution, and distribution on the Assembly Line.", es: "Domina términos, sustitución y distribución en Ensamblaje." },
  },
  {
    id: "wire-breaker",
    icon: "🛡️",
    name: { en: "Wire Breaker", es: "Cortacorrientes" },
    desc: { en: "Sync the LCM beacons to make live factory wires safe.", es: "Sincroniza las balizas con mcm para apagar los cables vivos." },
  },
  {
    id: "gears-clear",
    icon: "⚙️",
    name: { en: "Vault Cracker", es: "Maestro de engranajes" },
    desc: { en: "Crack every GCF and LCM lock in the Gear Vault.", es: "Abre todas las cerraduras de MCD y mcm en la Bóveda." },
  },
  {
    id: "tinker-pro",
    icon: "🔬",
    name: { en: "Holo-Bench Tinker", es: "Ingeniero de laboratorio" },
    desc: { en: "Experiment hands-on with the interactive Holo-Bench tools.", es: "Experimenta con las herramientas interactivas del Holo-Banco." },
  },
  {
    id: "scrap-hunter",
    icon: "🧲",
    name: { en: "Scrap Scavenger", es: "Cazador de chatarra" },
    desc: { en: "Collect 2 hidden scrap bolts on the factory floors.", es: "Recoge 2 pernos ocultos en los pisos de la fábrica." },
  },
  {
    id: "combo-three",
    icon: "✦",
    name: { en: "Overdrive x3", es: "Racha x3" },
    desc: { en: "Land 3 clean first-try solves in a row.", es: "Logra 3 respuestas seguidas al primer intento." },
  },
  {
    id: "reactor-hero",
    icon: "🌟",
    name: { en: "City Restorer", es: "Salvador de la ciudad" },
    desc: { en: "Complete all 27 charges and bring the reactor online.", es: "Completa las 27 cargas y enciende el reactor de la ciudad." },
  },
];

export const SPARK_TOPICS = [
  { id: "powers", name: { en: "Powers & Cubes", es: "Potencias y cubos" } },
  { id: "expressions", name: { en: "Expressions & Distribute", es: "Expresiones y distribuir" } },
  { id: "gcf", name: { en: "GCF & Factoring", es: "MCD y factorizar" } },
  { id: "lcm", name: { en: "LCM Gear Sync", es: "Sincronía mcm" } },
];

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
      en: "The reactor needs four copies of 4/7. Write the repeated factor as a power.",
      es: "El reactor necesita cuatro copias de 4/7. Escribe el factor repetido como una potencia.",
    },
    stem: {
      en: "The same factor repeats. Build the power.",
      es: "El mismo factor se repite. Construye la potencia.",
    },
    baseOptions: ["4/7", "4", "7", "4 · 7"],
    exponentOptions: [2, 3, 4, 5],
    answer: { base: "4/7", exponent: 4 },
    hint: {
      en: "Count the copies of 4/7. That count is the exponent.",
      es: "Cuenta las copias de 4/7. Ese número es el exponente.",
    },
    hint2: {
      en: "There are four copies, so the exponent is 4. The full factor 4/7 stays the base.",
      es: "Hay cuatro copias, así que el exponente es 4. El factor completo 4/7 queda como base.",
    },
    sol: {
      en: "(4/7) · (4/7) · (4/7) · (4/7) = (4/7)⁴. The base 4/7 is the repeated factor. The exponent 4 counts four factors.",
      es: "(4/7) · (4/7) · (4/7) · (4/7) = (4/7)⁴. La base 4/7 es el factor repetido. El exponente 4 cuenta cuatro factores.",
    },
  },
  {
    id: "core-equivalent-3-5",
    station: "core",
    dok: 1,
    pts: 1,
    type: "multi",
    prompt: {
      en: "Wire the calibrator to every circuit whose value matches 3⁵. Choose all that apply.",
      es: "Conecta el calibrador a cada circuito cuyo valor coincida con 3⁵. Elige todas las opciones correctas.",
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
      en: "A cube-shaped power cell has edges 4.2 centimeters long. Its volume is V = s³.",
      es: "Una celda de energía cúbica tiene aristas de 4.2 centímetros. Su volumen es V = s³.",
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
        accept: ["4.2^3", "4.2*4.2*4.2"],
        width: "md",
        placeholder: "4.2^3",
      },
      {
        key: "value",
        label: { en: "Part B · volume in cubic centimeters", es: "Parte B · volumen en centímetros cúbicos" },
        suffix: "cm³",
        accept: ["74.088"],
        numeric: 74.088,
        width: "sm",
      },
    ],
    hint: {
      en: "The side length is the base. The exponent 3 says three equal factors.",
      es: "La medida del lado es la base. El exponente 3 dice tres factores iguales.",
    },
    hint2: {
      en: "4.2 · 4.2 = 17.64, and 17.64 · 4.2 = 74.088.",
      es: "4.2 · 4.2 = 17.64, y 17.64 · 4.2 = 74.088.",
    },
    sol: {
      en: "V = 4.2³ = 4.2 · 4.2 · 4.2 = 74.088. The power cell holds 74.088 cubic centimeters.",
      es: "V = 4.2³ = 4.2 · 4.2 · 4.2 = 74.088. La celda contiene 74.088 centímetros cúbicos.",
    },
  },
  {
    id: "core-power-meaning",
    station: "core",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "The fabricator runs 4³ − (2½ + 5) − 18 ÷ 6. Choose the instruction that tells it how to compute 4³.",
      es: "El fabricador usa 4³ − (2½ + 5) − 18 ÷ 6. Elige la instrucción para calcular 4³.",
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
      en: "The reactor display flashes 3⁴. Enter its value to restore the next circuit.",
      es: "La pantalla del reactor muestra 3⁴. Escribe su valor para restaurar el siguiente circuito.",
    },
    fields: [
      { key: "value", label: { en: "3⁴ =", es: "3⁴ =" }, accept: ["81"], numeric: 81, width: "sm" },
    ],
    hint: {
      en: "Write four factors of 3, then multiply two at a time.",
      es: "Escribe cuatro factores de 3 y multiplica de dos en dos.",
    },
    hint2: {
      en: "3 · 3 = 9, and 9 · 9 = 81. Four factors of 3 make 3⁴.",
      es: "3 · 3 = 9 y 9 · 9 = 81. Cuatro factores de 3 forman 3⁴.",
    },
    sol: {
      en: "3⁴ = 3 · 3 · 3 · 3 = 81.",
      es: "3⁴ = 3 · 3 · 3 · 3 = 81.",
    },
  },
  {
    id: "core-cube-volume",
    station: "core",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "A cube-shaped beacon has 6-centimeter edges. What is its volume?",
      es: "Una baliza con forma de cubo tiene aristas de 6 centímetros. ¿Cuál es su volumen?",
    },
    options: [
      { id: "A", en: "18 cm³", es: "18 cm³", why: { en: "18 is 6 · 3. A volume multiplies length, width and height.", es: "18 es 6 · 3. El volumen multiplica largo, ancho y alto." } },
      { id: "B", en: "36 cm³", es: "36 cm³", why: { en: "36 = 6², which is one face. The cube has three dimensions.", es: "36 = 6², que es una cara. El cubo tiene tres dimensiones." } },
      { id: "C", en: "216 cm³", es: "216 cm³", why: { en: "6³ = 216. Length, width and height are all 6.", es: "6³ = 216. El largo, el ancho y la altura son 6." } },
      { id: "D", en: "108 cm³", es: "108 cm³", why: { en: "108 is 3 · 6², which counts three faces. Volume fills the cube.", es: "108 es 3 · 6², que cuenta tres caras. El volumen llena el cubo." } },
    ],
    answer: "C",
    hint: {
      en: "V = s³ uses the side length three times.",
      es: "V = s³ usa la medida del lado tres veces.",
    },
    hint2: {
      en: "6 · 6 = 36, then 36 · 6 = 216.",
      es: "6 · 6 = 36, luego 36 · 6 = 216.",
    },
    sol: {
      en: "V = 6³ = 216 cubic centimeters.",
      es: "V = 6³ = 216 centímetros cúbicos.",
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
      en: "Program the sorter for 5y + ¼ + 3w² + 8w + 2. Select every true instruction about its parts.",
      es: "Programa el clasificador para 5y + ¼ + 3w² + 8w + 2. Elige cada instrucción correcta sobre sus partes.",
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
      en: "A rover travels k kilometers. Write an expression for four and one-half times the distance, then 7 kilometers less.",
      es: "Un rover recorre k kilómetros. Escribe una expresión para cuatro y medio por la distancia, y luego resta 7 kilómetros.",
    },
    fields: [
      {
        key: "expr",
        label: { en: "Expression", es: "Expresión" },
        accept: ["4.5k-7", "4.5*k-7", "4.5k+-7", "4.5*k+-7", "9/2k-7", "(9/2)k-7", "4.5k - 7", "4.5(k)-7", "-7+4.5k", "4½k-7", "4.5*k-7.0"],
        width: "lg",
        placeholder: "4.5k - 7",
      },
    ],
    hint: {
      en: "Start with 4.5 times k. Then subtract 7 from that product.",
      es: "Empieza con 4.5 por k. Luego resta 7 del producto.",
    },
    hint2: {
      en: "Four and one-half is 4.5. \"Seven less than the product\" means subtract 7 after multiplying.",
      es: "Cuatro y medio es 4.5. \"Siete menos que el producto\" significa restar 7 después de multiplicar.",
    },
    sol: {
      en: "4.5k − 7. The distance is multiplied by 4.5, and 7 is subtracted from the product.",
      es: "4.5k − 7. La distancia se multiplica por 4.5 y se resta 7 del producto.",
    },
  },
  {
    id: "line-ribbon",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Set the ribbon cutter. It needs ¾ yard for each of 24 supply bags and 5 extra yards for safety banners. The program is 24r + b, where r is the ribbon per bag and b is the ribbon for banners. Enter the total yards to cut.",
      es: "Ajusta la cortadora de cinta. Necesita ¾ de yarda para cada una de 24 bolsas de suministros y 5 yardas más para avisos de seguridad. El programa es 24r + b, donde r es la cinta por bolsa y b la cinta para los avisos. Escribe el total de yardas.",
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
      en: "Program the press. Its setting is 5 + 3(n − 2). Enter the output for n = 4.",
      es: "Programa la prensa. Su ajuste es 5 + 3(n − 2). Escribe el resultado cuando n = 4.",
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
    packing: { field: "trays", totals: [36, 60] },
    station: "gears",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The repair crew has 36 power cells and 60 gear wheels. Pack them into identical supply crates with none left over. What is the greatest number of crates? How many cells and gears go in each crate?",
      es: "El equipo de reparación tiene 36 celdas de energía y 60 engranajes. Empáquenlos en cajas iguales, sin que sobre ninguna pieza. ¿Cuál es el mayor número de cajas? ¿Cuántas piezas de cada tipo van en una caja?",
    },
    fields: [
      { key: "trays", label: { en: "Crates", es: "Cajas" }, accept: ["12"], numeric: 12, width: "xs" },
      { key: "muffins", label: { en: "Cells per crate", es: "Celdas por caja" }, accept: ["3"], numeric: 3, width: "xs" },
      { key: "cookies", label: { en: "Gears per crate", es: "Ruedas por caja" }, accept: ["5"], numeric: 5, width: "xs" },
    ],
    hint: {
      en: "Identical groups with none left over need a common factor. \"Greatest\" means the GCF.",
      es: "Grupos idénticos sin sobrantes necesitan un factor común. \"Mayor\" significa el MCD.",
    },
    hint2: {
      en: "36 = 12 · 3 and 60 = 12 · 5. The greatest common factor is 12.",
      es: "36 = 12 · 3 y 60 = 12 · 5. El máximo común divisor es 12.",
    },
    sol: {
      en: "GCF(36, 60) = 12 crates. Each crate gets 36 ÷ 12 = 3 cells and 60 ÷ 12 = 5 gears. Check: 12 · 3 = 36 and 12 · 5 = 60.",
      es: "MCD(36, 60) = 12 cajas. Cada caja recibe 36 ÷ 12 = 3 celdas y 60 ÷ 12 = 5 ruedas. Comprobación: 12 · 3 = 36 y 12 · 5 = 60.",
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
      en: "The gate code is 18b + 30. Factor it using the greatest common factor.",
      es: "El código de la puerta es 18b + 30. Factorízalo usando el máximo común divisor.",
    },
    fields: [
      { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: ["6"], numeric: 6, width: "xs" },
      {
        key: "inside",
        label: { en: "Sum inside the parentheses", es: "Suma dentro del paréntesis" },
        accept: ["3b+5", "5+3b", "3b + 5"],
        width: "sm",
        placeholder: "3b + 5",
      },
    ],
    hint: {
      en: "Find the GCF of 18 and 30, then divide both terms by it.",
      es: "Halla el MCD de 18 y 30 y divide los dos términos entre él.",
    },
    hint2: {
      en: "6 is the GCF. 18b ÷ 6 = 3b, and 30 ÷ 6 = 5.",
      es: "6 es el MCD. 18b ÷ 6 = 3b y 30 ÷ 6 = 5.",
    },
    sol: {
      en: "GCF(18, 30) = 6, so 18b + 30 = 6(3b + 5). Check by distributing: 6 · 3b = 18b and 6 · 5 = 30.",
      es: "MCD(18, 30) = 6, así que 18b + 30 = 6(3b + 5). Comprueba distribuyendo: 6 · 3b = 18b y 6 · 5 = 30.",
    },
  },
  {
    id: "gears-lcm-69",
    machinePeriods: [8, 12],
    station: "gears",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "The wire breaker needs both signal beacons to flash together. They flash every 8 and 12 seconds, starting together now. Set the breaker to the first second when both flash again.",
      es: "Para cortar la corriente, las dos balizas deben parpadear a la vez. Parpadean cada 8 y 12 segundos y empiezan juntas. Ajusta el interruptor al primer segundo en que vuelvan a coincidir.",
    },
    fields: [
      { key: "lcm", label: { en: "LCM(8, 12) in seconds =", es: "mcm(8, 12) en segundos =" }, accept: ["24"], numeric: 24, width: "sm" },
    ],
    hint: {
      en: "List multiples of 8 and 12. Stop at the first number in both lists.",
      es: "Enumera los múltiplos de 8 y 12. Detente en el primer número que aparece en ambas listas.",
    },
    hint2: {
      en: "Multiples of 8: 8, 16, 24. Multiples of 12: 12, 24.",
      es: "Múltiplos de 8: 8, 16, 24. Múltiplos de 12: 12, 24.",
    },
    sol: {
      en: "LCM(8, 12) = 24 seconds. It is the first multiple the two flash cycles share.",
      es: "mcm(8, 12) = 24 segundos. Es el primer múltiplo que comparten los dos ciclos.",
    },
  },
  {
    id: "gears-gcf-3648",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "The engine room has 84 copper bolts and 126 steel bolts. What is the greatest common factor of 84 and 126?",
      es: "La sala de máquinas tiene 84 pernos de cobre y 126 de acero. ¿Cuál es el máximo común divisor de 84 y 126?",
    },
    fields: [
      { key: "gcf", label: { en: "GCF(84, 126) =", es: "MCD(84, 126) =" }, accept: ["42"], numeric: 42, width: "sm" },
    ],
    hint: {
      en: "Try the largest factor of 84 that also divides 126.",
      es: "Prueba el factor más grande de 84 que también divida 126.",
    },
    hint2: {
      en: "84 = 42 · 2 and 126 = 42 · 3. No larger factor divides both numbers.",
      es: "84 = 42 · 2 y 126 = 42 · 3. Ningún factor mayor divide los dos números.",
    },
    sol: {
      en: "GCF(84, 126) = 42, so 84 + 126 = 42(2 + 3).",
      es: "MCD(84, 126) = 42, así que 84 + 126 = 42(2 + 3).",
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
    packing: { field: "tanks", totals: [32, 48] },
    station: "gears",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The crew has 32 power cells and 48 lenses. Pack them into identical repair kits with none left over. What is the greatest number of kits they can make, and how many of each part goes in one kit?",
      es: "El equipo tiene 32 celdas de energía y 48 lentes. Empácalas en kits de reparación idénticos sin que sobren. ¿Cuál es el mayor número de kits que pueden hacer y cuántas piezas de cada tipo van en cada kit?",
    },
    fields: [
      { key: "tanks", label: { en: "Repair kits", es: "Kits de reparación" }, accept: ["16"], numeric: 16, width: "xs" },
      { key: "fish", label: { en: "Cells per kit", es: "Celdas por kit" }, accept: ["2"], numeric: 2, width: "xs" },
      { key: "snails", label: { en: "Lenses per kit", es: "Lentes por kit" }, accept: ["3"], numeric: 3, width: "xs" },
    ],
    hint: {
      en: "Identical kits with none left over: find the GCF of 32 and 48.",
      es: "Kits idénticos sin sobrantes: halla el MCD de 32 y 48.",
    },
    hint2: {
      en: "32 = 16 · 2 and 48 = 16 · 3.",
      es: "32 = 16 · 2 y 48 = 16 · 3.",
    },
    sol: {
      en: "GCF(32, 48) = 16 kits. Each kit gets 32 ÷ 16 = 2 cells and 48 ÷ 16 = 3 lenses.",
      es: "MCD(32, 48) = 16 kits. Cada kit recibe 32 ÷ 16 = 2 celdas y 48 ÷ 16 = 3 lentes.",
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
      en: "The reactor formula is 3(2x + 5) + 4. Find its output when x = 6.",
      es: "La fórmula del reactor es 3(2x + 5) + 4. Halla su resultado cuando x = 6.",
    },
    fields: [
      { key: "value", label: { en: "Output", es: "Resultado" }, accept: ["55"], numeric: 55, width: "sm" },
    ],
    hint: {
      en: "Substitute 6 for x inside the parentheses, then multiply by 3.",
      es: "Sustituye 6 por x dentro del paréntesis y luego multiplica por 3.",
    },
    hint2: {
      en: "2 · 6 + 5 = 17, then 3 · 17 + 4.",
      es: "2 · 6 + 5 = 17, luego 3 · 17 + 4.",
    },
    sol: {
      en: "3(2 · 6 + 5) + 4 = 3(17) + 4 = 51 + 4 = 55. The expression simplifies to 6x + 19.",
      es: "3(2 · 6 + 5) + 4 = 3(17) + 4 = 51 + 4 = 55. La expresión se simplifica a 6x + 19.",
    },
  },
  {
    id: "reactor-factor-24t36",
    station: "reactor",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The reactor's final lock shows 30t + 45. Factor it as a product of a sum.",
      es: "La última cerradura del reactor muestra 30t + 45. Factorízala como el producto de una suma.",
    },
    fields: [
      { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: ["15"], numeric: 15, width: "xs" },
      { key: "inside", label: { en: "Sum inside", es: "Suma adentro" }, accept: ["2t+3", "3+2t"], width: "sm", placeholder: "2t + 3" },
    ],
    hint: {
      en: "What number divides both 30 and 45? Use the largest one.",
      es: "¿Qué número divide 30 y 45? Usa el más grande.",
    },
    hint2: {
      en: "GCF(30, 45) = 15. 30t ÷ 15 = 2t and 45 ÷ 15 = 3.",
      es: "MCD(30, 45) = 15. 30t ÷ 15 = 2t y 45 ÷ 15 = 3.",
    },
    sol: {
      en: "30t + 45 = 15(2t + 3), because 15 · 2t = 30t and 15 · 3 = 45.",
      es: "30t + 45 = 15(2t + 3), porque 15 · 2t = 30t y 15 · 3 = 45.",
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
  const mixed = String(raw).trim().replace(/[−–—]/g, "-").match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const denominator = Number(mixed[3]);
    if (denominator === 0) return Number.NaN;
    const frac = Number(mixed[2]) / denominator;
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
  let cleanChain = 0;
  let comboBolts = 0;
  for (const p of PROBLEMS) {
    const record = records[p.id];
    if (!record?.solved) break;
    if (record.first) {
      const before = Math.floor(cleanChain / 3);
      cleanChain += 1;
      comboBolts += Math.floor(cleanChain / 3) - before;
    } else {
      cleanChain = 0;
    }
  }
  return {
    solved,
    total: PROBLEMS.length,
    firstTry,
    repaired,
    touched,
    charges,
    totalCharges: TOTAL_CHARGES,
    energy: TOTAL_CHARGES ? charges / TOTAL_CHARGES : 0,
    comboBolts,
    cleanChain,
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

export function sanitizeCosmetics(raw, availableBolts = Infinity) {
  const src = raw && typeof raw === "object" ? raw : {};
  const pick = (catalog, id, fallback) => {
    const found = catalog.find((item) => item.id === id);
    return found && found.cost <= availableBolts ? found.id : fallback;
  };
  return {
    paint: pick(BOT_PAINTS, src.paint, DEFAULT_COSMETICS.paint),
    topper: pick(BOT_TOPPERS, src.topper, DEFAULT_COSMETICS.topper),
    trail: pick(BOT_TRAILS, src.trail, DEFAULT_COSMETICS.trail),
  };
}

export function totalBoltsEarned(records = {}, extra = {}) {
  const summary = summarize(records);
  const scrapCount = Array.isArray(extra.scraps) ? extra.scraps.length : Math.max(0, Number(extra.scrapBolts) || 0);
  const sparkBolts = Math.max(0, Number(extra.sparkBolts) || 0);
  return summary.firstTry + summary.comboBolts + scrapCount + sparkBolts;
}

export function computeBadges(records = {}, extra = {}) {
  const summary = summarize(records);
  const scrapCount = Array.isArray(extra.scraps) ? extra.scraps.length : Math.max(0, Number(extra.scrapBolts) || 0);
  const bestChain = Math.max(summary.cleanChain, Number(extra.bestChain) || 0);
  const unlocked = new Set();
  if (summary.solved >= 2 || Number(extra.machinesPowered) >= 1) unlocked.add("first-machine");
  if (summary.byStation.core?.solved === summary.byStation.core?.total) unlocked.add("core-clear");
  if (summary.byStation.line?.solved === summary.byStation.line?.total) unlocked.add("line-clear");
  if (records["gears-lcm-69"]?.solved) unlocked.add("wire-breaker");
  if (summary.byStation.gears?.solved === summary.byStation.gears?.total) unlocked.add("gears-clear");
  if (extra.tinkered) unlocked.add("tinker-pro");
  if (scrapCount >= 2) unlocked.add("scrap-hunter");
  if (summary.comboBolts >= 1 || bestChain >= 3) unlocked.add("combo-three");
  if (summary.solved === summary.total) unlocked.add("reactor-hero");
  return BADGES.map((badge) => ({ ...badge, unlocked: unlocked.has(badge.id) }));
}

function gcdInt(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcmInt(a, b) {
  return Math.abs(Math.trunc(a * b)) / gcdInt(a, b);
}

/**
 * Generates an interactive Bonus Spark challenge for free-play practice and extra Gear Bolts.
 * Deterministic for any integer `seed`, graded by `gradeProblem()` with full EN/ES misconception feedback.
 */
export function generateBonusSpark(topic = "powers", seed = 0) {
  const n = Math.abs(Math.trunc(Number(seed) || 0));
  const SUP = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶"];

  if (topic === "powers") {
    if (n % 2 === 0) {
      const pairs = [
        [2, 4],
        [2, 5],
        [2, 6],
        [3, 3],
        [3, 4],
        [4, 3],
        [5, 3],
        [6, 3],
      ];
      const [base, exp] = pairs[Math.floor(n / 2) % pairs.length];
      const val = base ** exp;
      const multTrap = base * exp;
      const addTrap = base + exp;
      const offTrap = base ** (exp - 1);
      const rawChoices = [
        {
          val,
          correct: true,
          why: {
            en: `${base}${SUP[exp]} multiplies ${exp} copies of ${base} to reach ${val}.`,
            es: `${base}${SUP[exp]} multiplica ${exp} copias de ${base} para llegar a ${val}.`,
          },
        },
        {
          val: multTrap,
          correct: false,
          why: {
            en: `${multTrap} is ${base} · ${exp}. An exponent counts factors of ${base}; it does not multiply ${base} by ${exp}.`,
            es: `${multTrap} es ${base} · ${exp}. Un exponente cuenta factores de ${base}; no multiplica ${base} por ${exp}.`,
          },
        },
        {
          val: offTrap === multTrap ? base ** (exp + 1) : offTrap,
          correct: false,
          why: {
            en: `Count the factors carefully: ${base}${SUP[exp]} needs exactly ${exp} factors of ${base}.`,
            es: `Cuenta bien los factores: ${base}${SUP[exp]} necesita exactamente ${exp} factores de ${base}.`,
          },
        },
        {
          val: addTrap,
          correct: false,
          why: {
            en: `${addTrap} adds ${base} + ${exp}. Powers use repeated multiplication.`,
            es: `${addTrap} suma ${base} + ${exp}. Las potencias usan multiplicación repetida.`,
          },
        },
      ];
      const shift = Math.floor(n / 2) % 4;
      const rotated = rawChoices.map((_, i) => rawChoices[(i + shift) % 4]);
      const letters = ["A", "B", "C", "D"];
      const options = rotated.map((item, idx) => ({
        id: letters[idx],
        en: String(item.val),
        es: String(item.val),
        why: item.why,
      }));
      const answer = letters[rotated.findIndex((item) => item.correct)];
      const chain = Array.from({ length: exp }, () => base).join(" · ");
      return {
        id: `spark-powers-${n}`,
        isBonus: true,
        station: "core",
        dok: 1,
        pts: 1,
        type: "choice",
        prompt: {
          en: `Bonus Spark · Power Core: What is the value of ${base}${SUP[exp]}?`,
          es: `Chispa extra · Núcleo: ¿Cuál es el valor de ${base}${SUP[exp]}?`,
        },
        options,
        answer,
        hint: {
          en: `Write ${exp} copies of ${base} and multiply step by step.`,
          es: `Escribe ${exp} copias de ${base} y multiplica paso a paso.`,
        },
        hint2: {
          en: `Compute ${chain}. Watch out for ${base} · ${exp} = ${multTrap}!`,
          es: `Calcula ${chain}. ¡Cuidado con hacer ${base} · ${exp} = ${multTrap}!`,
        },
        sol: {
          en: `${base}${SUP[exp]} = ${chain} = ${val}.`,
          es: `${base}${SUP[exp]} = ${chain} = ${val}.`,
        },
      };
    }
    const edges = [2, 3, 4, 5, 7, 8, 9, 10];
    const s = edges[Math.floor(n / 2) % edges.length];
    const vol = s ** 3;
    return {
      id: `spark-cube-${n}`,
      isBonus: true,
      station: "core",
      dok: 2,
      pts: 1,
      type: "entry",
      prompt: {
        en: `Bonus Spark · Cube Cell: A cubic battery has ${s}-cm edges. Find its volume V = s³.`,
        es: `Chispa extra · Celda cúbica: Una batería cúbica tiene aristas de ${s} cm. Halla su volumen V = s³.`,
      },
      fields: [
        {
          key: "value",
          label: { en: "Volume", es: "Volumen" },
          suffix: "cm³",
          accept: [String(vol)],
          numeric: vol,
          width: "sm",
        },
      ],
      hint: {
        en: `Multiply length × width × height: all three edges are ${s} cm.`,
        es: `Multiplica largo × ancho × alto: las tres aristas miden ${s} cm.`,
      },
      hint2: {
        en: `${s} · ${s} = ${s * s}, then multiply ${s * s} · ${s}.`,
        es: `${s} · ${s} = ${s * s}, y luego multiplica ${s * s} · ${s}.`,
      },
      sol: {
        en: `V = ${s}³ = ${s} · ${s} · ${s} = ${vol} cm³.`,
        es: `V = ${s}³ = ${s} · ${s} · ${s} = ${vol} cm³.`,
      },
    };
  }

  if (topic === "expressions") {
    if (n % 2 === 0) {
      const specs = [
        [3, 2, 4],
        [4, 3, 2],
        [5, 2, 3],
        [2, 4, 7],
        [6, 2, 5],
        [3, 5, 4],
      ];
      const [a, b, c] = specs[Math.floor(n / 2) % specs.length];
      const ab = a * b;
      const ac = a * c;
      const rawChoices = [
        {
          text: `${ab}x + ${ac}`,
          correct: true,
          why: {
            en: `${a} · ${b}x = ${ab}x and ${a} · ${c} = ${ac}. Both terms inside were multiplied by ${a}.`,
            es: `${a} · ${b}x = ${ab}x y ${a} · ${c} = ${ac}. Los dos términos de adentro se multiplicaron por ${a}.`,
          },
        },
        {
          text: `${ab}x + ${c}`,
          correct: false,
          why: {
            en: `Partial distribution trap! ${b}x was multiplied by ${a}, but ${c} also needs to be multiplied by ${a}.`,
            es: `¡Trampa de distribución parcial! Se multiplicó ${b}x por ${a}, pero también hay que multiplicar ${c} por ${a}.`,
          },
        },
        {
          text: `${a + b}x + ${a + c}`,
          correct: false,
          why: {
            en: `This added ${a} to each part instead of multiplying by ${a}.`,
            es: `Esto sumó ${a} a cada término en vez de multiplicar por ${a}.`,
          },
        },
        {
          text: `${ab + ac}x`,
          correct: false,
          why: {
            en: `${ab}x and ${ac} are unlike terms — one has x and one is a constant, so they stay separate.`,
            es: `${ab}x y ${ac} no son términos semejantes: uno tiene x y el otro es constante, así que no se juntan.`,
          },
        },
      ];
      const shift = Math.floor(n / 2) % 4;
      const rotated = rawChoices.map((_, i) => rawChoices[(i + shift) % 4]);
      const letters = ["A", "B", "C", "D"];
      const options = rotated.map((item, idx) => ({
        id: letters[idx],
        en: item.text,
        es: item.text,
        why: item.why,
      }));
      return {
        id: `spark-dist-${n}`,
        isBonus: true,
        station: "line",
        dok: 2,
        pts: 1,
        type: "choice",
        prompt: {
          en: `Bonus Spark · Assembly Line: Which expression is equivalent to ${a}(${b}x + ${c})?`,
          es: `Chispa extra · Ensamblaje: ¿Qué expresión es equivalente a ${a}(${b}x + ${c})?`,
        },
        options,
        answer: letters[rotated.findIndex((item) => item.correct)],
        hint: {
          en: `Distribute ${a} to EVERY term inside the parentheses.`,
          es: `Distribuye el ${a} a CADA término dentro del paréntesis.`,
        },
        hint2: {
          en: `Multiply ${a} · ${b}x first, then multiply ${a} · ${c}.`,
          es: `Multiplica primero ${a} · ${b}x y luego ${a} · ${c}.`,
        },
        sol: {
          en: `${a}(${b}x + ${c}) = ${a} · ${b}x + ${a} · ${c} = ${ab}x + ${ac}.`,
          es: `${a}(${b}x + ${c}) = ${a} · ${b}x + ${a} · ${c} = ${ab}x + ${ac}.`,
        },
      };
    }
    const evalSpecs = [
      [2, 3, 5, 4],
      [3, 2, 4, 5],
      [4, 1, 6, 3],
      [5, 2, 3, 4],
      [2, 5, 1, 6],
    ];
    const [a, b, c, xVal] = evalSpecs[Math.floor(n / 2) % evalSpecs.length];
    const inside = xVal + b;
    const out = a * inside + c;
    return {
      id: `spark-eval-${n}`,
      isBonus: true,
      station: "line",
      dok: 2,
      pts: 1,
      type: "entry",
      prompt: {
        en: `Bonus Spark · Press Calibration: Evaluate ${a}(x + ${b}) + ${c} when x = ${xVal}.`,
        es: `Chispa extra · Prensa: Evalúa ${a}(x + ${b}) + ${c} cuando x = ${xVal}.`,
      },
      fields: [
        { key: "value", label: { en: "Output", es: "Resultado" }, accept: [String(out)], numeric: out, width: "sm" },
      ],
      hint: {
        en: `Substitute x = ${xVal} inside the parentheses first.`,
        es: `Sustituye primero x = ${xVal} dentro del paréntesis.`,
      },
      hint2: {
        en: `${xVal} + ${b} = ${inside}. Multiply ${a} · ${inside}, then add ${c}.`,
        es: `${xVal} + ${b} = ${inside}. Multiplica ${a} · ${inside} y luego suma ${c}.`,
      },
      sol: {
        en: `${a}(${xVal} + ${b}) + ${c} = ${a}(${inside}) + ${c} = ${a * inside} + ${c} = ${out}.`,
        es: `${a}(${xVal} + ${b}) + ${c} = ${a}(${inside}) + ${c} = ${a * inside} + ${c} = ${out}.`,
      },
    };
  }

  if (topic === "gcf") {
    const specs = [
      [6, 2, 5],
      [8, 3, 5],
      [9, 2, 3],
      [12, 2, 3],
      [7, 3, 4],
      [10, 3, 7],
      [15, 2, 3],
    ];
    const [g, p, q] = specs[n % specs.length];
    const a = g * p;
    const b = g * q;
    if (n % 2 === 0) {
      return {
        id: `spark-gcf-pack-${n}`,
        isBonus: true,
        packing: { field: "kits", totals: [a, b] },
        station: "gears",
        dok: 2,
        pts: 1,
        type: "entry",
        prompt: {
          en: `Bonus Spark · Crate Splitter: Pack ${a} bolts and ${b} gears into identical kits with none left over. What is the greatest number of kits?`,
          es: `Chispa extra · Cajas iguales: Empaca ${a} pernos y ${b} engranajes en kits idénticos sin que sobre nada. ¿Cuál es el mayor número de kits?`,
        },
        fields: [
          { key: "kits", label: { en: "Greatest kits (GCF)", es: "Mayor n.º de kits (MCD)" }, accept: [String(g)], numeric: g, width: "sm" },
        ],
        hint: {
          en: `Find the greatest common factor (GCF) that divides both ${a} and ${b} evenly.`,
          es: `Busca el máximo común divisor (MCD) que divida a ${a} y a ${b} sin residuo.`,
        },
        hint2: {
          en: `List the factors of ${Math.min(a, b)}. Test them from greatest to least until one also divides ${Math.max(a, b)}.`,
          es: `Haz una lista de los factores de ${Math.min(a, b)}. Pruébalos de mayor a menor hasta que uno también divida a ${Math.max(a, b)}.`,
        },
        sol: {
          en: `GCF(${a}, ${b}) = ${g} kits, with ${p} bolts and ${q} gears in each kit.`,
          es: `MCD(${a}, ${b}) = ${g} kits, con ${p} pernos y ${q} engranajes en cada uno.`,
        },
      };
    }
    return {
      id: `spark-gcf-factor-${n}`,
      isBonus: true,
      station: "gears",
      dok: 3,
      pts: 1,
      type: "entry",
      prompt: {
        en: `Bonus Spark · Vault Lock: Factor ${a}x + ${b} using the greatest common factor.`,
        es: `Chispa extra · Cerradura: Factoriza ${a}x + ${b} usando el máximo común divisor.`,
      },
      fields: [
        { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: [String(g)], numeric: g, width: "xs" },
        {
          key: "inside",
          label: { en: "Inside parentheses", es: "Dentro del paréntesis" },
          accept: [`${p}x+${q}`, `${q}+${p}x`],
          width: "sm",
          placeholder: "__x + __",
        },
      ],
      hint: {
        en: `Pull GCF(${a}, ${b}) outside, then divide both terms by that GCF.`,
        es: `Saca el MCD(${a}, ${b}) afuera y divide ambos términos entre ese MCD.`,
      },
      hint2: {
        en: `List the factors of ${a} and of ${b}. Choose the greatest one they share, then divide both terms by it.`,
        es: `Haz una lista de los factores de ${a} y de ${b}. Elige el mayor que compartan y divide los dos términos entre él.`,
      },
      sol: {
        en: `${a}x + ${b} = ${g}(${p}x + ${q}), because ${g} · ${p}x = ${a}x and ${g} · ${q} = ${b}.`,
        es: `${a}x + ${b} = ${g}(${p}x + ${q}), porque ${g} · ${p}x = ${a}x y ${g} · ${q} = ${b}.`,
      },
    };
  }

  const lcmPairs = [
    [4, 6],
    [6, 8],
    [6, 9],
    [6, 10],
    [8, 14],
    [9, 12],
    [10, 15],
    [12, 16],
  ];
  const [a, b] = lcmPairs[n % lcmPairs.length];
  const meet = lcmInt(a, b);
  return {
    id: `spark-lcm-${n}`,
    isBonus: true,
    machinePeriods: [a, b],
    station: "gears",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: `Bonus Spark · Gear Sync: ${a === 8 ? "An" : "A"} ${a}-tooth gear meshes with ${b === 8 ? "an" : "a"} ${b}-tooth gear. Both marked teeth touch now. After how many teeth do the marked teeth touch again for the first time?`,
      es: `Chispa extra · Engranajes: Un engranaje de ${a} dientes engrana con uno de ${b} dientes. Los dientes marcados se tocan ahora. ¿Después de cuántos dientes vuelven a tocarse por primera vez?`,
    },
    fields: [
      { key: "lcm", label: { en: `LCM(${a}, ${b}) =`, es: `mcm(${a}, ${b}) =` }, accept: [String(meet)], numeric: meet, width: "sm" },
    ],
    hint: {
      en: `Skip-count by ${a} and by ${b} until you find the first number on both tracks.`,
      es: `Cuenta de ${a} en ${a} y de ${b} en ${b} hasta hallar el primer número en ambas pistas.`,
    },
    hint2: {
      en: `List multiples of ${b} one at a time. Stop at the first one that ${a} divides evenly.`,
      es: `Escribe los múltiplos de ${b} uno por uno. Detente en el primero que ${a} divida sin residuo.`,
    },
    sol: {
      en: `LCM(${a}, ${b}) = ${meet}. The ${a}-tooth gear turns ${meet / a} times and the ${b}-tooth gear turns ${meet / b} times.`,
      es: `mcm(${a}, ${b}) = ${meet}. El engranaje de ${a} da ${meet / a} vueltas y el de ${b} da ${meet / b} vueltas.`,
    },
  };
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
  const docked = raw.docked === station ? station : null;
  const scraps = Array.isArray(raw.scraps)
    ? [...new Set(raw.scraps.filter((s) => typeof s === "string" && /^\d:\d,\d$/.test(s)))].slice(0, 16)
    : [];
  const sparkBolts = Math.max(0, Math.min(500, Math.trunc(Number(raw.sparkBolts) || 0)));
  const bestChain = Math.max(0, Math.min(500, Math.trunc(Number(raw.bestChain) || 0)));
  const tinkered = Boolean(raw.tinkered);
  const bolts = totalBoltsEarned(records, { scraps, sparkBolts });
  const cosmetics = sanitizeCosmetics(raw.cosmetics, bolts);
  return {
    v: SCHEMA_VERSION,
    updated: Number(raw.updated) || Date.now(),
    station,
    records,
    docked,
    scraps,
    sparkBolts,
    bestChain,
    tinkered,
    cosmetics,
  };
}

export function buildSave({
  station = 0,
  records = {},
  docked = null,
  scraps = [],
  sparkBolts = 0,
  bestChain = 0,
  tinkered = false,
  cosmetics = DEFAULT_COSMETICS,
}) {
  return {
    v: SCHEMA_VERSION,
    updated: Date.now(),
    station,
    records,
    docked,
    scraps: [...new Set(scraps)],
    sparkBolts: Math.max(0, Math.trunc(Number(sparkBolts) || 0)),
    bestChain: Math.max(0, Math.trunc(Number(bestChain) || 0)),
    tinkered: Boolean(tinkered),
    cosmetics: sanitizeCosmetics(cosmetics),
  };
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
