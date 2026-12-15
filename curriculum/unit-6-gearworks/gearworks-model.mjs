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
      en: "The reactor needs five copies of 3/8. Write the repeated factor as a power.",
      es: "El reactor necesita cinco copias de 3/8. Escribe el factor repetido como una potencia.",
    },
    stem: {
      en: "The same factor repeats. Build the power.",
      es: "El mismo factor se repite. Construye la potencia.",
    },
    baseOptions: ["3/8", "3", "8", "3 · 8"],
    exponentOptions: [2, 3, 4, 5],
    answer: { base: "3/8", exponent: 5 },
    hint: {
      en: "Count the copies of 3/8. That count is the exponent.",
      es: "Cuenta las copias de 3/8. Ese número es el exponente.",
    },
    hint2: {
      en: "There are five copies, so the exponent is 5. The full factor 3/8 stays the base.",
      es: "Hay cinco copias, así que el exponente es 5. El factor completo 3/8 queda como base.",
    },
    sol: {
      en: "(3/8) · (3/8) · (3/8) · (3/8) · (3/8) = (3/8)⁵. The base 3/8 is the repeated factor. The exponent 5 counts five factors.",
      es: "(3/8) · (3/8) · (3/8) · (3/8) · (3/8) = (3/8)⁵. La base 3/8 es el factor repetido. El exponente 5 cuenta cinco factores.",
    },
  },
  {
    id: "core-equivalent-3-5",
    station: "core",
    dok: 1,
    pts: 1,
    type: "multi",
    prompt: {
      en: "Wire the calibrator to every circuit whose value matches 2⁵. Choose all that apply.",
      es: "Conecta el calibrador a cada circuito cuyo valor coincida con 2⁵. Elige todas las opciones correctas.",
    },
    options: [
      { id: "A", en: "2 · 5", es: "2 · 5", why: { en: "2 · 5 multiplies the base by the exponent one time. That is 10, not 32.", es: "2 · 5 multiplica la base por el exponente una vez. Eso es 10, no 32." } },
      { id: "B", en: "2 · 2 · 2 · 2 · 2", es: "2 · 2 · 2 · 2 · 2", why: { en: "Five factors of 2 is exactly what 2⁵ means.", es: "Cinco factores de 2 es exactamente lo que significa 2⁵." } },
      { id: "C", en: "5 · 5", es: "5 · 5", why: { en: "Here 5 is the base and 2 is the exponent. The base must be 2.", es: "Aquí 5 es la base y 2 el exponente. La base debe ser 2." } },
      { id: "D", en: "10", es: "10", why: { en: "10 is 2 · 5. A power multiplies the base by itself, not by the exponent.", es: "10 es 2 · 5. Una potencia multiplica la base por sí misma, no por el exponente." } },
      { id: "E", en: "32", es: "32", why: { en: "2 · 2 · 2 · 2 · 2 = 32, so the value matches.", es: "2 · 2 · 2 · 2 · 2 = 32, así que el valor coincide." } },
      { id: "F", en: "25", es: "25", why: { en: "25 is 5². The base and the exponent are swapped.", es: "25 es 5². La base y el exponente están cambiados." } },
    ],
    answer: ["B", "E"],
    hint: {
      en: "2⁵ means five factors of 2. Multiply them out to check the value.",
      es: "2⁵ significa cinco factores de 2. Multiplícalos para comprobar el valor.",
    },
    hint2: {
      en: "2 · 2 = 4, then 4 · 2 = 8, then 8 · 2 = 16, then 16 · 2 = 32.",
      es: "2 · 2 = 4, luego 4 · 2 = 8, luego 8 · 2 = 16, luego 16 · 2 = 32.",
    },
    sol: {
      en: "2⁵ = 2 · 2 · 2 · 2 · 2 = 32. B and E are the same value written two ways.",
      es: "2⁵ = 2 · 2 · 2 · 2 · 2 = 32. B y E son el mismo valor escrito de dos formas.",
    },
  },
  {
    id: "core-cube-gift",
    station: "core",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "A cube-shaped power cell has edges 3.5 centimeters long. Its volume is V = s³.",
      es: "Una celda de energía cúbica tiene aristas de 3.5 centímetros. Su volumen es V = s³.",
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
        accept: ["3.5^3", "3.5*3.5*3.5"],
        width: "md",
        placeholder: "__^__",
      },
      {
        key: "value",
        label: { en: "Part B · volume in cubic centimeters", es: "Parte B · volumen en centímetros cúbicos" },
        suffix: "cm³",
        accept: ["42.875"],
        numeric: 42.875,
        width: "sm",
      },
    ],
    hint: {
      en: "The side length is the base. The exponent 3 says three equal factors.",
      es: "La medida del lado es la base. El exponente 3 dice tres factores iguales.",
    },
    hint2: {
      en: "3.5 · 3.5 = 12.25, and 12.25 · 3.5 = 42.875.",
      es: "3.5 · 3.5 = 12.25, y 12.25 · 3.5 = 42.875.",
    },
    sol: {
      en: "V = 3.5³ = 3.5 · 3.5 · 3.5 = 42.875. The power cell holds 42.875 cubic centimeters.",
      es: "V = 3.5³ = 3.5 · 3.5 · 3.5 = 42.875. La celda contiene 42.875 centímetros cúbicos.",
    },
  },
  {
    id: "core-power-meaning",
    station: "core",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "The fabricator runs 5³ − (3½ + 4) − 24 ÷ 8. Choose the instruction that tells it how to compute 5³.",
      es: "El fabricador usa 5³ − (3½ + 4) − 24 ÷ 8. Elige la instrucción para calcular 5³.",
    },
    options: [
      { id: "A", en: "Multiply 5 by 3.", es: "Multiplicar 5 por 3.", why: { en: "5 · 3 = 15. The exponent is not a multiplier; it counts factors.", es: "5 · 3 = 15. El exponente no es un multiplicador; cuenta factores." } },
      { id: "B", en: "Add 5 and 3.", es: "Sumar 5 y 3.", why: { en: "5 + 3 = 8. An exponent never means addition.", es: "5 + 3 = 8. Un exponente nunca significa suma." } },
      { id: "C", en: "Multiply 5 by itself.", es: "Multiplicar 5 por sí mismo.", why: { en: "That is 5². The exponent is 3, so there are three factors.", es: "Eso es 5². El exponente es 3, así que hay tres factores." } },
      { id: "D", en: "Multiply 5 by itself three times.", es: "Multiplicar 5 por sí mismo tres veces.", why: { en: "5 · 5 · 5 = 125. The exponent counts three factors of 5.", es: "5 · 5 · 5 = 125. El exponente cuenta tres factores de 5." } },
    ],
    answer: "D",
    hint: {
      en: "The exponent tells how many copies of the base multiply together.",
      es: "El exponente dice cuántas copias de la base se multiplican.",
    },
    hint2: {
      en: "Three copies of 5 multiply: 5 · 5 · 5.",
      es: "Tres copias de 5 se multiplican: 5 · 5 · 5.",
    },
    sol: {
      en: "5³ = 5 · 5 · 5 = 125, so the expression is 125 − 7.5 − 3.",
      es: "5³ = 5 · 5 · 5 = 125, así que la expresión es 125 − 7.5 − 3.",
    },
  },
  {
    id: "core-evaluate-2-6",
    station: "core",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "The reactor display flashes 4⁴. Enter its value to restore the next circuit.",
      es: "La pantalla del reactor muestra 4⁴. Escribe su valor para restaurar el siguiente circuito.",
    },
    fields: [
      { key: "value", label: { en: "4⁴ =", es: "4⁴ =" }, accept: ["256"], numeric: 256, width: "sm" },
    ],
    hint: {
      en: "Write four factors of 4, then multiply two at a time.",
      es: "Escribe cuatro factores de 4 y multiplica de dos en dos.",
    },
    hint2: {
      en: "4 · 4 = 16, and 16 · 16 = 256. Four factors of 4 make 4⁴.",
      es: "4 · 4 = 16 y 16 · 16 = 256. Cuatro factores de 4 forman 4⁴.",
    },
    sol: {
      en: "4⁴ = 4 · 4 · 4 · 4 = 256.",
      es: "4⁴ = 4 · 4 · 4 · 4 = 256.",
    },
  },
  {
    id: "core-cube-volume",
    station: "core",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "A cube-shaped beacon has 8-centimeter edges. What is its volume?",
      es: "Una baliza con forma de cubo tiene aristas de 8 centímetros. ¿Cuál es su volumen?",
    },
    options: [
      { id: "A", en: "24 cm³", es: "24 cm³", why: { en: "24 is 8 · 3. A volume multiplies length, width and height.", es: "24 es 8 · 3. El volumen multiplica largo, ancho y alto." } },
      { id: "B", en: "64 cm³", es: "64 cm³", why: { en: "64 = 8², which is one face. The cube has three dimensions.", es: "64 = 8², que es una cara. El cubo tiene tres dimensiones." } },
      { id: "C", en: "512 cm³", es: "512 cm³", why: { en: "8³ = 512. Length, width and height are all 8.", es: "8³ = 512. El largo, el ancho y la altura son 8." } },
      { id: "D", en: "192 cm³", es: "192 cm³", why: { en: "192 is 3 · 8², which counts three faces. Volume fills the cube.", es: "192 es 3 · 8², que cuenta tres caras. El volumen llena el cubo." } },
    ],
    answer: "C",
    hint: {
      en: "V = s³ uses the side length three times.",
      es: "V = s³ usa la medida del lado tres veces.",
    },
    hint2: {
      en: "8 · 8 = 64, then 64 · 8 = 512.",
      es: "8 · 8 = 64, luego 64 · 8 = 512.",
    },
    sol: {
      en: "V = 8³ = 512 cubic centimeters.",
      es: "V = 8³ = 512 centímetros cúbicos.",
    },
  },
  {
    id: "core-fraction-power",
    station: "core",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Evaluate (⅕)³. Write your answer as a fraction or a decimal.",
      es: "Evalúa (⅕)³. Escribe tu respuesta como fracción o decimal.",
    },
    fields: [
      { key: "value", label: { en: "(⅕)³ =", es: "(⅕)³ =" }, accept: ["1/125", "0.008"], numeric: 0.008, width: "sm", placeholder: "__/__" },
    ],
    hint: {
      en: "Multiply ⅕ by itself three times.",
      es: "Multiplica ⅕ por sí misma tres veces.",
    },
    hint2: {
      en: "⅕ · ⅕ = 1/25, and 1/25 · ⅕ = 1/125. You can also multiply the numerators and the denominators.",
      es: "⅕ · ⅕ = 1/25, y 1/25 · ⅕ = 1/125. También puedes multiplicar numeradores y denominadores.",
    },
    sol: {
      en: "(⅕)³ = ⅕ · ⅕ · ⅕ = 1/125 = 0.008.",
      es: "(⅕)³ = ⅕ · ⅕ · ⅕ = 1/125 = 0.008.",
    },
  },
  {
    id: "core-nine-to-sixth",
    station: "core",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Write 7 · 7 · 7 · 7 · 7 using an exponent.",
      es: "Escribe 7 · 7 · 7 · 7 · 7 usando un exponente.",
    },
    fields: [
      { key: "expr", label: { en: "Expression", es: "Expresión" }, accept: ["7^5"], width: "sm", placeholder: "__^__" },
    ],
    hint: {
      en: "The base is the factor that repeats. The exponent counts the copies.",
      es: "La base es el factor que se repite. El exponente cuenta las copias.",
    },
    hint2: {
      en: "There are five factors of 7, so the exponent is 5.",
      es: "Hay cinco factores de 7, así que el exponente es 5.",
    },
    sol: {
      en: "7 · 7 · 7 · 7 · 7 = 7⁵. Five factors of 7.",
      es: "7 · 7 · 7 · 7 · 7 = 7⁵. Cinco factores de 7.",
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
      en: "Program the sorter for 7m + ½ + 4n² + 9n + 6. Select every true instruction about its parts.",
      es: "Programa el clasificador para 7m + ½ + 4n² + 9n + 6. Elige cada instrucción correcta sobre sus partes.",
    },
    options: [
      { id: "A", en: "7, 4 and 9 are coefficients.", es: "7, 4 y 9 son coeficientes.", why: { en: "Each number multiplies a variable, so each is a coefficient.", es: "Cada número multiplica una variable, así que cada uno es un coeficiente." } },
      { id: "B", en: "½ and 6 are constants.", es: "½ y 6 son constantes.", why: { en: "Neither is attached to a variable, so both are constants.", es: "Ninguno está unido a una variable, así que ambos son constantes." } },
      { id: "C", en: "There are 6 terms.", es: "Hay 6 términos.", why: { en: "Count the parts added together: 7m, ½, 4n², 9n, 6. That is five terms.", es: "Cuenta las partes sumadas: 7m, ½, 4n², 9n, 6. Son cinco términos." } },
      { id: "D", en: "½ and 6 are like terms.", es: "½ y 6 son términos semejantes.", why: { en: "Both are constants, so they can be combined: ½ + 6 = 6½.", es: "Ambos son constantes, así que se pueden combinar: ½ + 6 = 6½." } },
      { id: "E", en: "7m, 4n² and 9n are like terms.", es: "7m, 4n² y 9n son términos semejantes.", why: { en: "Like terms need the same variable and the same power. m, n² and n are different.", es: "Los términos semejantes necesitan la misma variable y la misma potencia. m, n² y n son diferentes." } },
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
      en: "The expression has five terms: 7m, ½, 4n², 9n, 6. Coefficients are 7, 4, 9. Constants are ½ and 6, and those two combine.",
      es: "La expresión tiene cinco términos: 7m, ½, 4n², 9n, 6. Los coeficientes son 7, 4, 9. Las constantes son ½ y 6, y esas dos se combinan.",
    },
  },
  {
    id: "line-write-miles",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "A rover travels k kilometers. Write an expression for three and one-half times the distance, then 6 kilometers less.",
      es: "Un rover recorre k kilómetros. Escribe una expresión para tres y medio por la distancia, y luego resta 6 kilómetros.",
    },
    fields: [
      {
        key: "expr",
        label: { en: "Expression", es: "Expresión" },
        accept: ["3.5k-6", "3.5*k-6", "3.5k+-6", "3.5*k+-6", "7/2k-6", "(7/2)k-6", "3.5k - 6", "3.5(k)-6", "-6+3.5k", "3½k-6", "3.5*k-6.0"],
        width: "lg",
        placeholder: "__k − __",
      },
    ],
    hint: {
      en: "Start with 3.5 times k. Then subtract 6 from that product.",
      es: "Empieza con 3.5 por k. Luego resta 6 del producto.",
    },
    hint2: {
      en: "Three and one-half is 3.5. \"Six less than the product\" means subtract 6 after multiplying.",
      es: "Tres y medio es 3.5. \"Seis menos que el producto\" significa restar 6 después de multiplicar.",
    },
    sol: {
      en: "3.5k − 6. The distance is multiplied by 3.5, and 6 is subtracted from the product.",
      es: "3.5k − 6. La distancia se multiplica por 3.5 y se resta 6 del producto.",
    },
  },
  {
    id: "line-ribbon",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Set the ribbon cutter. It needs ⅔ yard for each of 18 supply bags and 7 extra yards for safety banners. The program is 18r + b, where r is the ribbon per bag and b is the ribbon for banners. Enter the total yards to cut.",
      es: "Ajusta la cortadora de cinta. Necesita ⅔ de yarda para cada una de 18 bolsas de suministros y 7 yardas más para avisos de seguridad. El programa es 18r + b, donde r es la cinta por bolsa y b la cinta para los avisos. Escribe el total de yardas.",
    },
    fields: [
      { key: "value", label: { en: "Total yards", es: "Yardas en total" }, suffix: "yd", accept: ["19"], numeric: 19, width: "sm" },
    ],
    hint: {
      en: "Substitute r = ⅔ and b = 7 into 18r + b.",
      es: "Sustituye r = ⅔ y b = 7 en 18r + b.",
    },
    hint2: {
      en: "18 · ⅔ = 12 because 18 ÷ 3 = 6 and 6 · 2 = 12. Then add 7.",
      es: "18 · ⅔ = 12 porque 18 ÷ 3 = 6 y 6 · 2 = 12. Luego suma 7.",
    },
    sol: {
      en: "18(⅔) + 7 = 12 + 7 = 19 yards of ribbon.",
      es: "18(⅔) + 7 = 12 + 7 = 19 yardas de cinta.",
    },
  },
  {
    id: "line-snacks",
    station: "line",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Carlos buys one party tray for $28. Dana buys bags of pretzels for $4 each and bags of popcorn for $6 each. Part A: choose the expression for the difference between what Dana paid and what Carlos paid, with p pretzels and c popcorn. Part B: how much more does Dana spend when p = 5 and c = 4?",
      es: "Carlos compra una bandeja para fiesta por $28. Dana compra bolsas de pretzels a $4 y bolsas de palomitas a $6. Parte A: elige la expresión de la diferencia entre lo que pagó Dana y lo que pagó Carlos, con p pretzels y c palomitas. Parte B: ¿cuánto más gasta Dana cuando p = 5 y c = 4?",
    },
    fields: [
      {
        key: "expr",
        type: "select",
        label: { en: "Part A · expression", es: "Parte A · expresión" },
        options: [
          { id: "A", en: "(6p + 4c) − 28", es: "(6p + 4c) − 28" },
          { id: "B", en: "28 − 4p + 6c", es: "28 − 4p + 6c" },
          { id: "C", en: "(4p + 6c) − 28", es: "(4p + 6c) − 28" },
          { id: "D", en: "28 − 4c + 6p", es: "28 − 4c + 6p" },
        ],
        answer: "C",
        feedback: {
          A: { en: "The prices are swapped: pretzels cost $4 and popcorn costs $6.", es: "Los precios están cambiados: los pretzels cuestan $4 y las palomitas $6." },
          B: { en: "This subtracts the bags from Carlos's tray and changes the signs. Dana's total comes first.", es: "Esto resta las bolsas de la bandeja de Carlos y cambia los signos. Primero va el total de Dana." },
          D: { en: "This starts with 28 and swaps the prices. The difference is Dana's total minus 28.", es: "Esto empieza con 28 y cambia los precios. La diferencia es el total de Dana menos 28." },
        },
      },
      { key: "value", label: { en: "Part B · dollars more", es: "Parte B · dólares de más" }, prefix: "$", accept: ["16"], numeric: 16, width: "sm" },
    ],
    hint: {
      en: "Dana's total is 4p + 6c. The difference is Dana's total minus Carlos's $28.",
      es: "El total de Dana es 4p + 6c. La diferencia es el total de Dana menos los $28 de Carlos.",
    },
    hint2: {
      en: "4(5) + 6(4) = 20 + 24 = 44. Then 44 − 28.",
      es: "4(5) + 6(4) = 20 + 24 = 44. Luego 44 − 28.",
    },
    sol: {
      en: "The difference is (4p + 6c) − 28. With p = 5 and c = 4: 20 + 24 = 44, and 44 − 28 = 16. Dana spends $16 more.",
      es: "La diferencia es (4p + 6c) − 28. Con p = 5 y c = 4: 20 + 24 = 44, y 44 − 28 = 16. Dana gasta $16 más.",
    },
  },
  {
    id: "line-equivalent-or-not",
    station: "line",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "Are 3(x + 4) + 2x and 2(x + 5) + 3x equivalent? Explain with the difference.",
      es: "¿Son equivalentes 3(x + 4) + 2x y 2(x + 5) + 3x? Explica con la diferencia.",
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
          yes: { en: "Distribute both: 3x + 12 + 2x = 5x + 12, and 2x + 10 + 3x = 5x + 10. The constants differ.", es: "Distribuye las dos: 3x + 12 + 2x = 5x + 12, y 2x + 10 + 3x = 5x + 10. Las constantes son distintas." },
        },
      },
      {
        key: "diff",
        label: { en: "How much greater is 3(x + 4) + 2x?", es: "¿Cuánto mayor es 3(x + 4) + 2x?" },
        accept: ["2"],
        numeric: 2,
        width: "xs",
      },
    ],
    hint: {
      en: "Distribute the factor to every term inside the parentheses, then combine like terms.",
      es: "Distribuye el factor a cada término dentro del paréntesis y luego combina términos semejantes.",
    },
    hint2: {
      en: "5x + 12 compared with 5x + 10. Only the constants are different.",
      es: "5x + 12 comparado con 5x + 10. Solo las constantes son diferentes.",
    },
    sol: {
      en: "3(x + 4) + 2x = 3x + 12 + 2x = 5x + 12. 2(x + 5) + 3x = 2x + 10 + 3x = 5x + 10. They are not equivalent: the first is greater by 2 for every value of x.",
      es: "3(x + 4) + 2x = 3x + 12 + 2x = 5x + 12. 2(x + 5) + 3x = 2x + 10 + 3x = 5x + 10. No son equivalentes: la primera es mayor por 2 para cualquier valor de x.",
    },
  },
  {
    id: "line-6x18",
    station: "line",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "Which expression is equivalent to 8x + 20?",
      es: "¿Qué expresión es equivalente a 8x + 20?",
    },
    options: [
      { id: "A", en: "4(2x + 4) + 5", es: "4(2x + 4) + 5", why: { en: "4(2x + 4) = 8x + 16, then + 5 gives 8x + 21. That is one too many.", es: "4(2x + 4) = 8x + 16, luego + 5 da 8x + 21. Hay uno de más." } },
      { id: "B", en: "2(4x + 6) + 8", es: "2(4x + 6) + 8", why: { en: "2(4x + 6) = 8x + 12, and 12 + 8 = 20. This matches.", es: "2(4x + 6) = 8x + 12, y 12 + 8 = 20. Esta coincide." } },
      { id: "C", en: "8(x + 2) + 2", es: "8(x + 2) + 2", why: { en: "8(x + 2) = 8x + 16, then + 2 gives 8x + 18. Two short.", es: "8(x + 2) = 8x + 16, luego + 2 da 8x + 18. Faltan dos." } },
      { id: "D", en: "16(½x + 1) + 3", es: "16(½x + 1) + 3", why: { en: "16(½x + 1) = 8x + 16, then + 3 gives 8x + 19. One short.", es: "16(½x + 1) = 8x + 16, luego + 3 da 8x + 19. Falta uno." } },
    ],
    answer: "B",
    hint: {
      en: "Distribute each choice and compare the constant term with 20.",
      es: "Distribuye cada opción y compara la constante con 20.",
    },
    hint2: {
      en: "You need the constants to total 20. Test the one that distributes to 8x + 12 and then adds 8.",
      es: "Necesitas que las constantes sumen 20. Prueba la que se distribuye a 8x + 12 y luego suma 8.",
    },
    sol: {
      en: "2(4x + 6) + 8 = 8x + 12 + 8 = 8x + 20.",
      es: "2(4x + 6) + 8 = 8x + 12 + 8 = 8x + 20.",
    },
  },
  {
    id: "line-evaluate-n",
    station: "line",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Program the press. Its setting is 7 + 4(n − 3). Enter the output for n = 8.",
      es: "Programa la prensa. Su ajuste es 7 + 4(n − 3). Escribe el resultado cuando n = 8.",
    },
    fields: [
      { key: "value", label: { en: "Value", es: "Valor" }, accept: ["27"], numeric: 27, width: "sm" },
    ],
    hint: {
      en: "Parentheses first: replace n, then subtract 3.",
      es: "Primero los paréntesis: sustituye n y luego resta 3.",
    },
    hint2: {
      en: "n − 3 = 5, and 4 · 5 = 20, then add 7.",
      es: "n − 3 = 5, y 4 · 5 = 20, luego suma 7.",
    },
    sol: {
      en: "7 + 4(8 − 3) = 7 + 4(5) = 7 + 20 = 27.",
      es: "7 + 4(8 − 3) = 7 + 4(5) = 7 + 20 = 27.",
    },
  },
  {
    id: "line-distribute-four",
    station: "line",
    dok: 2,
    pts: 1,
    type: "multi",
    prompt: {
      en: "Which expressions are equivalent to 4(3x + 2)? Choose all that apply.",
      es: "¿Qué expresiones son equivalentes a 4(3x + 2)? Elige todas las que apliquen.",
    },
    options: [
      { id: "A", en: "12x + 8", es: "12x + 8", why: { en: "4 · 3x = 12x and 4 · 2 = 8.", es: "4 · 3x = 12x y 4 · 2 = 8." } },
      { id: "B", en: "4 · 3x + 4 · 2", es: "4 · 3x + 4 · 2", why: { en: "This is the distributive property itself, before it is simplified.", es: "Esta es la propiedad distributiva antes de simplificar." } },
      { id: "C", en: "12x + 2", es: "12x + 2", why: { en: "Only the 3x was multiplied by 4. The 2 must be multiplied too.", es: "Solo se multiplicó 3x por 4. También hay que multiplicar el 2." } },
      { id: "D", en: "2(6x + 4)", es: "2(6x + 4)", why: { en: "2(6x + 4) = 12x + 8. Doubling a factor and halving the other keeps the product.", es: "2(6x + 4) = 12x + 8. Doblar un factor y reducir el otro a la mitad mantiene el producto." } },
      { id: "E", en: "4(3x) + 2", es: "4(3x) + 2", why: { en: "The 2 never entered the parentheses, so it was not multiplied by 4.", es: "El 2 nunca entró en el paréntesis, así que no se multiplicó por 4." } },
    ],
    answer: ["A", "B", "D"],
    hint: {
      en: "Distribute 4 to both terms inside the parentheses.",
      es: "Distribuye el 4 a los dos términos del paréntesis.",
    },
    hint2: {
      en: "Equivalent forms can look different: 12x + 8, 4 · 3x + 4 · 2, and 2(6x + 4) all have the same value.",
      es: "Las formas equivalentes pueden verse distintas: 12x + 8, 4 · 3x + 4 · 2 y 2(6x + 4) tienen el mismo valor.",
    },
    sol: {
      en: "4(3x + 2) = 12x + 8. A, B and D are the same value written differently; C lost the 4 on the 2, and E dropped the parentheses.",
      es: "4(3x + 2) = 12x + 8. A, B y D son el mismo valor escrito de otra forma; C perdió el 4 sobre el 2 y E quitó el paréntesis.",
    },
  },

  /* --------------------------------------------------------------- GEARS ---- */
  {
    id: "gears-trays",
    packing: { field: "trays", totals: [42, 70] },
    station: "gears",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The repair crew has 42 power cells and 70 gear wheels. Pack them into identical supply crates with none left over. What is the greatest number of crates? How many cells and gears go in each crate?",
      es: "El equipo de reparación tiene 42 celdas de energía y 70 engranajes. Empáquenlos en cajas iguales, sin que sobre ninguna pieza. ¿Cuál es el mayor número de cajas? ¿Cuántas piezas de cada tipo van en una caja?",
    },
    fields: [
      { key: "trays", label: { en: "Crates", es: "Cajas" }, accept: ["14"], numeric: 14, width: "xs" },
      { key: "muffins", label: { en: "Cells per crate", es: "Celdas por caja" }, accept: ["3"], numeric: 3, width: "xs" },
      { key: "cookies", label: { en: "Gears per crate", es: "Ruedas por caja" }, accept: ["5"], numeric: 5, width: "xs" },
    ],
    hint: {
      en: "Identical groups with none left over need a common factor. \"Greatest\" means the GCF.",
      es: "Grupos idénticos sin sobrantes necesitan un factor común. \"Mayor\" significa el MCD.",
    },
    hint2: {
      en: "42 = 14 · 3 and 70 = 14 · 5. The greatest common factor is 14.",
      es: "42 = 14 · 3 y 70 = 14 · 5. El máximo común divisor es 14.",
    },
    sol: {
      en: "GCF(42, 70) = 14 crates. Each crate gets 42 ÷ 14 = 3 cells and 70 ÷ 14 = 5 gears. Check: 14 · 3 = 42 and 14 · 5 = 70.",
      es: "MCD(42, 70) = 14 cajas. Cada caja recibe 42 ÷ 14 = 3 celdas y 70 ÷ 14 = 5 ruedas. Comprobación: 14 · 3 = 42 y 14 · 5 = 70.",
    },
  },
  {
    id: "gears-skaters",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "Tomás skates a lap every 6 minutes. Lena skates a lap every 14 minutes. If they start at the same time, after how many minutes will they be back at the starting line together for the first time?",
      es: "Tomás patina una vuelta cada 6 minutos. Lena patina una vuelta cada 14 minutos. Si empiezan al mismo tiempo, ¿después de cuántos minutos volverán a la línea de salida juntos por primera vez?",
    },
    fields: [
      { key: "minutes", label: { en: "Minutes", es: "Minutos" }, suffix: "min", accept: ["42"], numeric: 42, width: "sm" },
    ],
    hint: {
      en: "\"Together for the first time\" means the least common multiple.",
      es: "\"Juntos por primera vez\" significa el mínimo común múltiplo.",
    },
    hint2: {
      en: "List the multiples of 6 and of 14 until they agree: 6, 12, 18, 24, 30, 36, 42 and 14, 28, 42.",
      es: "Enumera los múltiplos de 6 y de 14 hasta que coincidan: 6, 12, 18, 24, 30, 36, 42 y 14, 28, 42.",
    },
    sol: {
      en: "LCM(6, 14) = 42 minutes. Tomás finishes 7 laps and Lena finishes 3 laps at that moment.",
      es: "mcm(6, 14) = 42 minutos. Tomás completa 7 vueltas y Lena 3 vueltas en ese momento.",
    },
  },
  {
    id: "gears-factor-24b60",
    station: "gears",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The gate code is 28b + 42. Factor it using the greatest common factor.",
      es: "El código de la puerta es 28b + 42. Factorízalo usando el máximo común divisor.",
    },
    fields: [
      { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: ["14"], numeric: 14, width: "xs" },
      {
        key: "inside",
        label: { en: "Sum inside the parentheses", es: "Suma dentro del paréntesis" },
        accept: ["2b+3", "3+2b", "2b + 3"],
        width: "sm",
        placeholder: "__b + __",
      },
    ],
    hint: {
      en: "Find the GCF of 28 and 42, then divide both terms by it.",
      es: "Halla el MCD de 28 y 42 y divide los dos términos entre él.",
    },
    hint2: {
      en: "14 is the GCF. 28b ÷ 14 = 2b, and 42 ÷ 14 = 3.",
      es: "14 es el MCD. 28b ÷ 14 = 2b y 42 ÷ 14 = 3.",
    },
    sol: {
      en: "GCF(28, 42) = 14, so 28b + 42 = 14(2b + 3). Check by distributing: 14 · 2b = 28b and 14 · 3 = 42.",
      es: "MCD(28, 42) = 14, así que 28b + 42 = 14(2b + 3). Comprueba distribuyendo: 14 · 2b = 28b y 14 · 3 = 42.",
    },
  },
  {
    id: "gears-lcm-69",
    machinePeriods: [10, 15],
    station: "gears",
    dok: 1,
    pts: 1,
    type: "entry",
    prompt: {
      en: "The wire breaker needs both signal beacons to flash together. They flash every 10 and 15 seconds, starting together now. Set the breaker to the first second when both flash again.",
      es: "Para cortar la corriente, las dos balizas deben parpadear a la vez. Parpadean cada 10 y 15 segundos y empiezan juntas. Ajusta el interruptor al primer segundo en que vuelvan a coincidir.",
    },
    fields: [
      { key: "lcm", label: { en: "LCM(10, 15) in seconds =", es: "mcm(10, 15) en segundos =" }, accept: ["30"], numeric: 30, width: "sm" },
    ],
    hint: {
      en: "List multiples of 10 and 15. Stop at the first number in both lists.",
      es: "Enumera los múltiplos de 10 y 15. Detente en el primer número que aparece en ambas listas.",
    },
    hint2: {
      en: "Multiples of 10: 10, 20, 30. Multiples of 15: 15, 30.",
      es: "Múltiplos de 10: 10, 20, 30. Múltiplos de 15: 15, 30.",
    },
    sol: {
      en: "LCM(10, 15) = 30 seconds. It is the first multiple the two flash cycles share.",
      es: "mcm(10, 15) = 30 segundos. Es el primer múltiplo que comparten los dos ciclos.",
    },
  },
  {
    id: "gears-gcf-3648",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "entry",
    prompt: {
      en: "The engine room has 96 copper bolts and 144 steel bolts. What is the greatest common factor of 96 and 144?",
      es: "La sala de máquinas tiene 96 pernos de cobre y 144 de acero. ¿Cuál es el máximo común divisor de 96 y 144?",
    },
    fields: [
      { key: "gcf", label: { en: "GCF(96, 144) =", es: "MCD(96, 144) =" }, accept: ["48"], numeric: 48, width: "sm" },
    ],
    hint: {
      en: "Try the largest factor of 96 that also divides 144.",
      es: "Prueba el factor más grande de 96 que también divida 144.",
    },
    hint2: {
      en: "96 = 48 · 2 and 144 = 48 · 3. No larger factor divides both numbers.",
      es: "96 = 48 · 2 y 144 = 48 · 3. Ningún factor mayor divide los dos números.",
    },
    sol: {
      en: "GCF(96, 144) = 48, so 96 + 144 = 48(2 + 3).",
      es: "MCD(96, 144) = 48, así que 96 + 144 = 48(2 + 3).",
    },
  },
  {
    id: "gears-18x24",
    station: "gears",
    dok: 2,
    pts: 1,
    type: "choice",
    prompt: {
      en: "Which expression is equivalent to 20x + 32?",
      es: "¿Qué expresión es equivalente a 20x + 32?",
    },
    options: [
      { id: "A", en: "4(5x + 8)", es: "4(5x + 8)", why: { en: "4 · 5x = 20x and 4 · 8 = 32. This matches.", es: "4 · 5x = 20x y 4 · 8 = 32. Esta coincide." } },
      { id: "B", en: "4(5x + 32)", es: "4(5x + 32)", why: { en: "This gives 20x + 128. Only the 5x was divided by 4, not the 32.", es: "Esto da 20x + 128. Solo se dividió 5x entre 4, no el 32." } },
      { id: "C", en: "2(10x + 18)", es: "2(10x + 18)", why: { en: "This gives 20x + 36. The constant is too large.", es: "Esto da 20x + 36. La constante es demasiado grande." } },
      { id: "D", en: "5(4x + 7)", es: "5(4x + 7)", why: { en: "This gives 20x + 35. The constant is too large.", es: "Esto da 20x + 35. La constante es demasiado grande." } },
    ],
    answer: "A",
    hint: {
      en: "The GCF of 20 and 32 goes outside the parentheses.",
      es: "El MCD de 20 y 32 va fuera del paréntesis.",
    },
    hint2: {
      en: "GCF(20, 32) = 4. Divide both terms by 4.",
      es: "MCD(20, 32) = 4. Divide los dos términos entre 4.",
    },
    sol: {
      en: "20x + 32 = 4(5x + 8). Distribute to check: 20x + 32.",
      es: "20x + 32 = 4(5x + 8). Distribuye para comprobar: 20x + 32.",
    },
  },
  {
    id: "gears-teeth",
    station: "gears",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "A 16-tooth gear meshes with a 24-tooth gear. Both start with a marked tooth touching. After how many teeth pass the meeting point do the marked teeth touch again, and how many full turns does the 16-tooth gear make?",
      es: "Un engranaje de 16 dientes engrana con uno de 24 dientes. Ambos empiezan con un diente marcado en contacto. ¿Después de cuántos dientes pasa el punto de encuentro hasta que los dientes marcados se toquen otra vez, y cuántas vueltas completas da el engranaje de 16 dientes?",
    },
    fields: [
      { key: "teeth", label: { en: "Teeth until they meet again", es: "Dientes hasta que se encuentren" }, accept: ["48"], numeric: 48, width: "sm" },
      { key: "turns", label: { en: "Turns of the 16-tooth gear", es: "Vueltas del engranaje de 16" }, accept: ["3"], numeric: 3, width: "xs" },
    ],
    hint: {
      en: "The marked teeth meet at a common multiple of 16 and 24. \"Again for the first time\" means the least one.",
      es: "Los dientes marcados se encuentran en un múltiplo común de 16 y 24. \"Otra vez por primera vez\" significa el menor.",
    },
    hint2: {
      en: "Multiples of 24: 24, 48. Multiples of 16: 16, 32, 48. And 48 ÷ 16 = 3.",
      es: "Múltiplos de 24: 24, 48. Múltiplos de 16: 16, 32, 48. Y 48 ÷ 16 = 3.",
    },
    sol: {
      en: "LCM(16, 24) = 48 teeth. The 16-tooth gear turns 48 ÷ 16 = 3 times while the 24-tooth gear turns twice.",
      es: "mcm(16, 24) = 48 dientes. El engranaje de 16 da 48 ÷ 16 = 3 vueltas mientras el de 24 da dos.",
    },
  },
  {
    id: "gears-tanks",
    packing: { field: "tanks", totals: [45, 60] },
    station: "gears",
    dok: 2,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The crew has 45 power cells and 60 lenses. Pack them into identical repair kits with none left over. What is the greatest number of kits they can make, and how many of each part goes in one kit?",
      es: "El equipo tiene 45 celdas de energía y 60 lentes. Empácalas en kits de reparación idénticos sin que sobren. ¿Cuál es el mayor número de kits que pueden hacer y cuántas piezas de cada tipo van en cada kit?",
    },
    fields: [
      { key: "tanks", label: { en: "Repair kits", es: "Kits de reparación" }, accept: ["15"], numeric: 15, width: "xs" },
      { key: "fish", label: { en: "Cells per kit", es: "Celdas por kit" }, accept: ["3"], numeric: 3, width: "xs" },
      { key: "snails", label: { en: "Lenses per kit", es: "Lentes por kit" }, accept: ["4"], numeric: 4, width: "xs" },
    ],
    hint: {
      en: "Identical kits with none left over: find the GCF of 45 and 60.",
      es: "Kits idénticos sin sobrantes: halla el MCD de 45 y 60.",
    },
    hint2: {
      en: "45 = 15 · 3 and 60 = 15 · 4.",
      es: "45 = 15 · 3 y 60 = 15 · 4.",
    },
    sol: {
      en: "GCF(45, 60) = 15 kits. Each kit gets 45 ÷ 15 = 3 cells and 60 ÷ 15 = 4 lenses.",
      es: "MCD(45, 60) = 15 kits. Cada kit recibe 45 ÷ 15 = 3 celdas y 60 ÷ 15 = 4 lentes.",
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
      en: "The reactor formula is 5(2x + 3) + 6. Find its output when x = 4.",
      es: "La fórmula del reactor es 5(2x + 3) + 6. Halla su resultado cuando x = 4.",
    },
    fields: [
      { key: "value", label: { en: "Output", es: "Resultado" }, accept: ["61"], numeric: 61, width: "sm" },
    ],
    hint: {
      en: "Substitute 4 for x inside the parentheses, then multiply by 5.",
      es: "Sustituye 4 por x dentro del paréntesis y luego multiplica por 5.",
    },
    hint2: {
      en: "2 · 4 + 3 = 11, then 5 · 11 + 6.",
      es: "2 · 4 + 3 = 11, luego 5 · 11 + 6.",
    },
    sol: {
      en: "5(2 · 4 + 3) + 6 = 5(11) + 6 = 55 + 6 = 61. The expression simplifies to 10x + 21.",
      es: "5(2 · 4 + 3) + 6 = 5(11) + 6 = 55 + 6 = 61. La expresión se simplifica a 10x + 21.",
    },
  },
  {
    id: "reactor-factor-24t36",
    station: "reactor",
    dok: 3,
    pts: 2,
    type: "entry",
    prompt: {
      en: "The reactor's final lock shows 36t + 48. Factor it as a product of a sum.",
      es: "La última cerradura del reactor muestra 36t + 48. Factorízala como el producto de una suma.",
    },
    fields: [
      { key: "outside", label: { en: "GCF outside", es: "MCD afuera" }, accept: ["12"], numeric: 12, width: "xs" },
      { key: "inside", label: { en: "Sum inside", es: "Suma adentro" }, accept: ["3t+4", "4+3t"], width: "sm", placeholder: "__t + __" },
    ],
    hint: {
      en: "What number divides both 36 and 48? Use the largest one.",
      es: "¿Qué número divide 36 y 48? Usa el más grande.",
    },
    hint2: {
      en: "GCF(36, 48) = 12. 36t ÷ 12 = 3t and 48 ÷ 12 = 4.",
      es: "MCD(36, 48) = 12. 36t ÷ 12 = 3t y 48 ÷ 12 = 4.",
    },
    sol: {
      en: "36t + 48 = 12(3t + 4), because 12 · 3t = 36t and 12 · 4 = 48.",
      es: "36t + 48 = 12(3t + 4), porque 12 · 3t = 36t y 12 · 4 = 48.",
    },
  },
  {
    id: "reactor-compare-powers",
    station: "reactor",
    dok: 2,
    pts: 2,
    type: "choice",
    prompt: {
      en: "Which statement about 4³ and 3⁴ is true?",
      es: "¿Qué enunciado sobre 4³ y 3⁴ es verdadero?",
    },
    options: [
      { id: "A", en: "4³ is greater because 4 > 3.", es: "4³ es mayor porque 4 > 3.", why: { en: "4³ = 64 and 3⁴ = 81. A larger base does not always win.", es: "4³ = 64 y 3⁴ = 81. Una base mayor no siempre gana." } },
      { id: "B", en: "They are equal because 4 + 3 = 3 + 4.", es: "Son iguales porque 4 + 3 = 3 + 4.", why: { en: "64 and 81 are not equal. Addition commutes; powers do not.", es: "64 y 81 no son iguales. La suma conmuta; las potencias no." } },
      { id: "C", en: "3⁴ is greater by 17.", es: "3⁴ es mayor por 17.", why: { en: "3⁴ = 81 and 4³ = 64, so 81 − 64 = 17.", es: "3⁴ = 81 y 4³ = 64, así que 81 − 64 = 17." } },
      { id: "D", en: "4³ is greater by 17.", es: "4³ es mayor por 17.", why: { en: "The difference is right but the direction is reversed: 81 is the larger value.", es: "La diferencia es correcta pero la dirección está invertida: 81 es el valor mayor." } },
    ],
    answer: "C",
    hint: {
      en: "Evaluate both powers before you compare them.",
      es: "Evalúa las dos potencias antes de compararlas.",
    },
    hint2: {
      en: "4 · 4 · 4 = 64 and 3 · 3 · 3 · 3 = 81.",
      es: "4 · 4 · 4 = 64 y 3 · 3 · 3 · 3 = 81.",
    },
    sol: {
      en: "4³ = 64 and 3⁴ = 81, so 3⁴ is greater by 81 − 64 = 17.",
      es: "4³ = 64 y 3⁴ = 81, así que 3⁴ es mayor por 81 − 64 = 17.",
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
