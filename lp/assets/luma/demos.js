// Luma's guided family demonstrations: six short, visual walk-throughs (what ACCESS measures, the four skills, how
// English grows, language at home, finding an activity, reading a score report). Pure data + functions: no DOM, so
// Node tests import it (tools/luma-demos.test.mjs). demo-player.js plays a demo; demo-art.js draws each step.
//
// Content rules: short sentences; family Spanish addresses the family as ustedes; nothing names or guesses one
// child's level or score (the only numbers are a labelled made-up example); every link is a live route.
import { ROUTE_ALLOW } from "./contract.js";
import { PRACTICE_INDEX } from "./practice-index.generated.js";


/** Avatar states a demo step may ask for. "pointing" is used exactly when the step has something to tap. */
export const DEMO_MOODS = Object.freeze(["explaining", "pointing", "encouraging"]);
export const DOMAIN_KEYS = Object.freeze(["listening", "speaking", "reading", "writing"]);
export const MOMENT_KEYS = Object.freeze(["meals", "shopping", "bus", "bedtime"]);
export const BAND_KEYS = Object.freeze(["k-1", "2-3", "4-5", "6-8"]);

export const DOMAIN_NAMES = {
  listening: { en: "Listening", es: "Escuchar" },
  speaking: { en: "Speaking", es: "Hablar" },
  reading: { en: "Reading", es: "Leer" },
  writing: { en: "Writing", es: "Escribir" },
};
export const MOMENT_NAMES = {
  meals: { en: "Meals", es: "Comidas" },
  shopping: { en: "Shopping", es: "De compras" },
  bus: { en: "Bus or car ride", es: "En el autobús o el carro" },
  bedtime: { en: "Bedtime", es: "Hora de dormir" },
};
export const BAND_NAMES = {
  "k-1": { en: "Grades K–1", es: "Grados K–1" },
  "2-3": { en: "Grades 2–3", es: "Grados 2–3" },
  "4-5": { en: "Grades 4–5", es: "Grados 4–5" },
  "6-8": { en: "Grades 6–8", es: "Grados 6–8" },
};

/** The four skills: how each one feeds the others, and one everyday family example. */
export const DOMAIN_DETAILS = {
  listening: {
    feeds: ["speaking", "reading"],
    helps: { en: "Words your child hears become words they say and read.", es: "Las palabras que su hijo o hija escucha se vuelven palabras que dice y lee." },
    example: { en: "At dinner, tell a short story about your day. Your child tells it back.", es: "En la cena, cuenten una historia corta de su día. Su hijo o hija la vuelve a contar." },
  },
  speaking: {
    feeds: ["writing", "listening"],
    helps: { en: "Saying an idea out loud gets it ready to write.", es: "Decir una idea en voz alta la prepara para escribirla." },
    example: { en: "On the way to school, ask: “What will you do first today? Why?”", es: "Camino a la escuela, pregunten: “¿Qué vas a hacer primero hoy? ¿Por qué?”" },
  },
  reading: {
    feeds: ["writing", "speaking"],
    helps: { en: "Reading shows new words and how sentences are built. That helps writing.", es: "Leer muestra palabras nuevas y cómo se arman las oraciones. Eso ayuda a escribir." },
    example: { en: "Read a cereal box or a street sign together. Find one new word.", es: "Lean juntos una caja de cereal o un letrero. Busquen una palabra nueva." },
  },
  writing: {
    feeds: ["reading", "speaking"],
    helps: { en: "Writing makes your child choose words carefully. That helps reading.", es: "Escribir hace que su hijo o hija elija las palabras con cuidado. Eso ayuda a leer." },
    example: { en: "Write the shopping list together. Your child writes three things.", es: "Escriban juntos la lista de compras. Su hijo o hija escribe tres cosas." },
  },
};

/** WIDA's six level names (English, as on score reports) with our own plain-words description. */
export const LEVELS = [
  {
    n: 1,
    name: "Entering",
    plain: { en: "Understands and answers with pictures, gestures and single words.", es: "Entiende y responde con imágenes, gestos y palabras sueltas." },
  },
  {
    n: 2,
    name: "Emerging",
    plain: { en: "Uses short phrases and simple sentences about familiar things.", es: "Usa frases cortas y oraciones sencillas sobre cosas conocidas." },
  },
  {
    n: 3,
    name: "Developing",
    plain: { en: "Uses connected sentences about school topics. Mistakes still happen.", es: "Usa oraciones conectadas sobre temas de la escuela. Todavía hay errores." },
  },
  {
    n: 4,
    name: "Expanding",
    plain: { en: "Uses detailed language on most school topics.", es: "Usa lenguaje con detalles en la mayoría de los temas de la escuela." },
  },
  {
    n: 5,
    name: "Bridging",
    plain: { en: "Uses school English close to classmates who grew up with English.", es: "Usa el inglés de la escuela casi como sus compañeros que crecieron con el inglés." },
  },
  {
    n: 6,
    name: "Reaching",
    plain: { en: "Uses English for school at the highest level the test measures.", es: "Usa el inglés de la escuela al nivel más alto que mide la prueba." },
  },
];

/** "Try tonight": one routine per skill for each ordinary moment. All of them work in the home language too. */
export const ROUTINES = {
  listening: {
    meals: { en: "Tell one short story about your day. Your child tells it back.", es: "Cuenten una historia corta de su día. Su hijo o hija la vuelve a contar." },
    shopping: { en: "Give two things to find: “Get the rice and the milk.”", es: "Pidan dos cosas para buscar: “Trae el arroz y la leche.”" },
    bus: { en: "Name three sounds you hear. Take turns.", es: "Nombren tres sonidos que escuchan. Tomen turnos." },
    bedtime: { en: "Tell or read a story. Ask: “What happened first?”", es: "Cuenten o lean un cuento. Pregunten: “¿Qué pasó primero?”" },
  },
  speaking: {
    meals: { en: "Ask: “What was the best part of your day? Why?”", es: "Pregunten: “¿Qué fue lo mejor de tu día? ¿Por qué?”" },
    shopping: { en: "Your child asks: “Where is the bread?”", es: "Su hijo o hija pregunta: “¿Dónde está el pan?”" },
    bus: { en: "Play “I see something…”. Describe it. Your child guesses.", es: "Jueguen “Veo, veo…”. Describan algo. Su hijo o hija adivina." },
    bedtime: { en: "Your child tells you one thing they learned today.", es: "Su hijo o hija les cuenta una cosa que aprendió hoy." },
  },
  reading: {
    meals: { en: "Read a label or a recipe together. Find one number and one new word.", es: "Lean juntos una etiqueta o una receta. Busquen un número y una palabra nueva." },
    shopping: { en: "Read two prices. Ask: “Which one costs less?”", es: "Lean dos precios. Pregunten: “¿Cuál cuesta menos?”" },
    bus: { en: "Read street signs out loud together.", es: "Lean juntos los letreros de la calle en voz alta." },
    bedtime: { en: "Read together for 10 minutes, in any language.", es: "Lean juntos 10 minutos, en cualquier idioma." },
  },
  writing: {
    meals: { en: "Your child writes tomorrow's menu: three foods.", es: "Su hijo o hija escribe el menú de mañana: tres comidas." },
    shopping: { en: "Write the list together. Your child writes three things.", es: "Escriban juntos la lista. Su hijo o hija escribe tres cosas." },
    bus: { en: "Back home, your child writes one sentence about the trip.", es: "En casa, su hijo o hija escribe una oración sobre el viaje." },
    bedtime: { en: "Your child writes or draws one thing to remember about today.", es: "Su hijo o hija escribe o dibuja algo que quiere recordar de hoy." },
  },
};

/* ---------- the sample score report (made up; never a real student) ---------- */
/** Example domain levels on the sample report. Labelled "made-up example" wherever they show. */
export const SAMPLE_LEVELS = Object.freeze({
  listening: 4.2,
  speaking: 3.1,
  reading: 3.6,
  writing: 2.8,
});
/** Composite weights as the site's ACCESS guide states them (lp/access-guide/what-is-access/). */
export const COMPOSITE_WEIGHTS = Object.freeze({
  oral: { listening: 0.5, speaking: 0.5 },
  literacy: { reading: 0.5, writing: 0.5 },
  comprehension: { reading: 0.7, listening: 0.3 },
  overall: { reading: 0.35, writing: 0.35, listening: 0.15, speaking: 0.15 },
});
/**
 * Estimated composites from domain levels, to one decimal. WIDA computes the real ones from scale scores, so the
 * sample report calls these estimates (the same thing the site's Score Interpreter does).
 */
export function estimateComposites(levels) {
  const out = {};
  for (const [name, w] of Object.entries(COMPOSITE_WEIGHTS)) {
    let sum = 0;
    for (const [d, weight] of Object.entries(w)) {
      const v = Number(levels?.[d]);
      if (!Number.isFinite(v) || v < 1 || v > 6) return null;
      sum += v * weight;
    }
    out[name] = Math.round(sum * 10) / 10;
  }
  return out;
}
/** "3.6" -> level 3, 60% of the way to level 4. */
export function readLevel(score) {
  const v = Number(score);
  if (!Number.isFinite(v) || v < 1 || v > 6) return null;
  const level = Math.min(6, Math.floor(v));
  return { level, progress: level === 6 ? 0 : Math.round((v - level) * 100) / 100 };
}
/** The strongest and the lowest skill on a report (ties: the first in DOMAIN_KEYS order). */
export function strongestAndLowest(levels) {
  let hi = null;
  let lo = null;
  for (const d of DOMAIN_KEYS) {
    const v = Number(levels?.[d]);
    if (!Number.isFinite(v)) return null;
    if (!hi || v > levels[hi]) hi = d;
    if (!lo || v < levels[lo]) lo = d;
  }
  return { strongest: hi, lowest: lo };
}

export const REPORT_PARTS = [
  {
    id: "domains",
    label: { en: "The four skill scores", es: "Los cuatro puntajes de destrezas" },
    text: { en: "Listening, Speaking, Reading and Writing each get a score from 1.0 to 6.0.", es: "Escuchar, Hablar, Leer y Escribir reciben cada uno un puntaje de 1.0 a 6.0." },
  },
  {
    id: "level",
    label: { en: "Level and decimal", es: "Nivel y decimal" },
    text: { en: "The whole number is the level. The decimal shows progress inside it. 3.6 means level 3, more than halfway to level 4.", es: "El número entero es el nivel. El decimal muestra el avance dentro del nivel. 3.6 es nivel 3, más de la mitad del camino al nivel 4." },
  },
  {
    id: "composites",
    label: { en: "Combined scores", es: "Puntajes combinados" },
    text: { en: "Combined scores mix skills. Oral is listening and speaking. Literacy is reading and writing. Comprehension is reading and listening.", es: "Los puntajes combinados juntan destrezas. Oral es escuchar y hablar. Lectoescritura es leer y escribir. Comprensión es leer y escuchar." },
  },
  {
    id: "overall",
    label: { en: "Overall score", es: "Puntaje general" },
    text: { en: "Overall combines all four skills. Reading and writing count the most. In Maryland, an Overall score of 4.5 or higher means a student can leave English learner services.", es: "El puntaje general junta las cuatro destrezas. Leer y escribir cuentan más. En Maryland, un puntaje general de 4.5 o más significa que el estudiante puede salir de los servicios de inglés." },
  },
  {
    id: "scale",
    label: { en: "Scale scores", es: "Puntajes de escala" },
    text: { en: "Reports also show scale scores, which are bigger numbers. They help compare growth from year to year. The teacher can explain them.", es: "Los reportes también muestran puntajes de escala, que son números más grandes. Ayudan a comparar el avance de un año a otro. El maestro puede explicarlos." },
  },
];

/* ---------- the activity picker ---------- */
const FAMILY_START = "/access-practice-lab/family-start";
const resourcesFor = (band) => `/access-guide/families/resources/?grade=${band}`;

/**
 * Two or three real activities for a grade band and a skill. Grades 2–8 use the practice index (generated from the
 * practice sets themselves, so set counts and minutes are real); K–1 uses the early-language path.
 * Each result: { route, label:{en,es}, note?:{en,es} }. Returns [] for an unknown band or skill.
 */
export function pickActivities(band, domain) {
  if (!BAND_KEYS.includes(band) || !DOMAIN_KEYS.includes(domain)) return [];
  const skill = DOMAIN_NAMES[domain];
  const together = {
    route: FAMILY_START,
    label: { en: "Practice together in English", es: "Practicar juntos en inglés" },
    note: { en: "A guided start for families", es: "Un comienzo guiado para familias" },
  };
  const resources = {
    route: resourcesFor(band),
    label: { en: `Family Resources: ${BAND_NAMES[band].en}`, es: `Recursos para familias: ${BAND_NAMES[band].es}` },
    note: { en: "Home routines and what your child learns", es: "Rutinas en casa y lo que aprende su hijo o hija" },
  };
  if (band === "k-1")
    return [
      {
        route: "/practice/early-primary/",
        label: { en: "Early Language Path", es: "Ruta de lenguaje inicial" },
        note: { en: `Stories, sounds and pictures, with audio. Good for ${skill.en.toLowerCase()}.`, es: `Cuentos, sonidos e imágenes, con audio. Bueno para ${skill.es.toLowerCase()}.` },
      },
      together,
      resources,
    ];
  const row = PRACTICE_INDEX.find((r) => r.grade === band && r.domain === domain);
  if (!row) return [];
  const [lo, hi] = row.minutes;
  const mins = lo === hi ? `${lo}` : `${lo}–${hi}`;
  return [
    {
      route: row.route,
      label: { en: `${skill.en} practice, ${BAND_NAMES[band].en}`, es: `Práctica de ${skill.es.toLowerCase()}, ${BAND_NAMES[band].es}` },
      note: { en: `${row.sets} short sets, about ${mins} minutes each`, es: `${row.sets} grupos cortos, unos ${mins} minutos cada uno` },
    },
    domain === "listening" || domain === "speaking" ? together : resources,
    {
      route: `/practice/grades-${band}/`,
      label: { en: `All four skills, ${BAND_NAMES[band].en}`, es: `Las cuatro destrezas, ${BAND_NAMES[band].es}` },
      note: { en: "Listening, speaking, reading and writing", es: "Escuchar, hablar, leer y escribir" },
    },
  ];
}
/** The path part of a route (the picker adds ?grade= to Family Resources). */
export const routePath = (route) => String(route || "").split("?")[0];
/** A route a demo may link to: its path is one Luma may open (contract.js ROUTE_ALLOW). */
export const linkable = (route) => ROUTE_ALLOW.includes(routePath(route));


/* ---------- the six demonstrations ---------- */
/**
 * { id, icon, title, blurb, steps:[Step] }. Step: { id, mood, art:{ name, ...params }, title, say, widget?, links? }.
 * `say` is what the step shows and what "Read aloud" reads. `widget.kind`: reveal | domains | journey | moments |
 * picker | report.
 */
export const DEMOS = [
  {
    id: "access",
    icon: "guide",
    title: { en: "What ACCESS measures", es: "Qué mide ACCESS" },
    blurb: { en: "Purpose, who takes it, what it decides", es: "Para qué es, quién la toma, qué decide" },
    steps: [
      {
        id: "purpose",
        mood: "explaining",
        art: { name: "growth" },
        title: { en: "A yearly English check-up", es: "Un chequeo de inglés cada año" },
        say: { en: "WIDA ACCESS is an English test students take once a year. It shows how your child uses English at school. Think of a height chart, but for language.", es: "WIDA ACCESS es una prueba de inglés que los estudiantes toman una vez al año. Muestra cómo su hijo o hija usa el inglés en la escuela. Es como medir la estatura, pero del idioma." },
      },
      {
        id: "who",
        mood: "explaining",
        art: { name: "students" },
        title: { en: "Who takes it", es: "Quién la toma" },
        say: { en: "Students who are learning English take it, from kindergarten to grade 12. They take it every year until they leave English learner services.", es: "La toman los estudiantes que aprenden inglés, desde kínder hasta 12.º grado. La toman cada año hasta que salen de los servicios para estudiantes de inglés." },
      },
      {
        id: "parts",
        mood: "explaining",
        art: { name: "domains" },
        title: { en: "Four parts", es: "Cuatro partes" },
        say: { en: "The test has four parts: listening, speaking, reading and writing. It has no time limit, so your child can work calmly.", es: "La prueba tiene cuatro partes: escuchar, hablar, leer y escribir. No tiene límite de tiempo, así que su hijo o hija puede trabajar con calma." },
      },
      {
        id: "decides",
        mood: "pointing",
        art: { name: "balance" },
        title: { en: "What it decides, and what it does not", es: "Qué decide y qué no decide" },
        say: { en: "Tap each card to see if ACCESS decides it.", es: "Toquen cada tarjeta para ver si ACCESS lo decide." },
        widget: {
          kind: "reveal",
          cards: [
            {
              q: { en: "Your child's report card grades", es: "Las calificaciones de la boleta" },
              decides: false,
              a: { en: "No. ACCESS is not a grade.", es: "No. ACCESS no es una calificación." },
            },
            {
              q: { en: "If your child passes to the next grade", es: "Si su hijo o hija pasa al siguiente grado" },
              decides: false,
              a: { en: "No. It does not decide passing.", es: "No. No decide si pasa de grado." },
            },
            {
              q: { en: "If your child still gets English support", es: "Si su hijo o hija sigue recibiendo apoyo de inglés" },
              decides: true,
              a: { en: "Yes, it helps decide. In Maryland, an Overall score of 4.5 or higher means a student can leave English learner services.", es: "Sí, ayuda a decidirlo. En Maryland, un puntaje general de 4.5 o más significa que el estudiante puede salir de los servicios de inglés." },
            },
            {
              q: { en: "Which English skills to work on next", es: "Qué destrezas de inglés practicar después" },
              decides: true,
              a: { en: "Yes, it helps teachers plan.", es: "Sí, ayuda a los maestros a planear." },
            },
          ],
        },
      },
      {
        id: "help",
        mood: "encouraging",
        art: { name: "heart" },
        title: { en: "You can help", es: "Ustedes pueden ayudar" },
        say: { en: "Keep talking, reading and asking questions at home, in any language. Ask the teacher when the test is.", es: "Sigan hablando, leyendo y haciendo preguntas en casa, en cualquier idioma. Pregunten al maestro cuándo es la prueba." },
        links: [
          { route: "/access-guide/what-is-access/", label: { en: "More about the ACCESS test", es: "Más sobre la prueba ACCESS" } },
          { route: "/access-guide/test-day/", label: { en: "Getting ready for test day", es: "Prepararse para el día de la prueba" } },
        ],
      },
    ],
  },
  {
    id: "domains",
    icon: "chat",
    title: { en: "The four language skills", es: "Las cuatro destrezas del idioma" },
    blurb: { en: "How they help each other", es: "Cómo se ayudan entre sí" },
    steps: [
      {
        id: "in-out",
        mood: "explaining",
        art: { name: "domains", flow: true },
        title: { en: "Language in, language out", es: "El idioma entra y sale" },
        say: { en: "English has four skills. Listening and reading bring language in. Speaking and writing send language out.", es: "El inglés tiene cuatro destrezas. Escuchar y leer hacen entrar el idioma. Hablar y escribir lo hacen salir." },
      },
      {
        id: "explore",
        mood: "pointing",
        art: { name: "domains" },
        title: { en: "Tap a skill", es: "Toquen una destreza" },
        say: { en: "Tap a skill. See how it helps the others, and one thing to try at home.", es: "Toquen una destreza. Vean cómo ayuda a las otras y algo para probar en casa." },
        widget: { kind: "domains" },
      },
      {
        id: "together",
        mood: "explaining",
        art: { name: "domains", all: true },
        title: { en: "Each skill makes the others stronger", es: "Cada destreza fortalece a las otras" },
        say: { en: "The skills grow together. A story you tell helps your child speak, read and write. A strong home language helps all four.", es: "Las destrezas crecen juntas. Un cuento que ustedes cuentan ayuda a su hijo o hija a hablar, leer y escribir. Un idioma fuerte en casa ayuda a las cuatro." },
      },
      {
        id: "pick-one",
        mood: "encouraging",
        art: { name: "heart" },
        title: { en: "Pick one skill this week", es: "Elijan una destreza esta semana" },
        say: { en: "Choose one skill this week. Five minutes a day is enough.", es: "Elijan una destreza esta semana. Cinco minutos al día son suficientes." },
        links: [{ route: "/practice/", label: { en: "Practice on this site", es: "Practicar en este sitio" } }],
      },
    ],
  },
  {
    id: "levels",
    icon: "explore",
    title: { en: "How English grows", es: "Cómo crece el inglés" },
    blurb: { en: "Levels 1 to 6 as a journey", es: "Los niveles 1 a 6 como un camino" },
    steps: [
      {
        id: "journey",
        mood: "explaining",
        art: { name: "journey" },
        title: { en: "A journey with six stops", es: "Un camino con seis paradas" },
        say: { en: "Learning English for school is a journey. WIDA describes six levels, from 1 to 6. It often takes several years, and that is normal.", es: "Aprender el inglés de la escuela es un camino. WIDA describe seis niveles, del 1 al 6. Muchas veces toma varios años, y eso es normal." },
      },
      {
        id: "stops",
        mood: "pointing",
        art: { name: "journey" },
        title: { en: "What each stop can look like", es: "Cómo puede verse cada parada" },
        say: { en: "Tap each stop to see what it can look like. These are general examples, not your child's level.", es: "Toquen cada parada para ver cómo puede verse. Son ejemplos generales, no el nivel de su hijo o hija." },
        widget: { kind: "journey" },
      },
      {
        id: "uneven",
        mood: "explaining",
        art: { name: "bars", values: { listening: 4, speaking: 3, reading: 3, writing: 2 } },
        title: { en: "Growth is uneven", es: "El avance es desigual" },
        say: { en: "Skills grow at different speeds. Many students understand and speak before they read and write well. This chart is a made-up example.", es: "Las destrezas crecen a ritmos diferentes. Muchos estudiantes entienden y hablan antes de leer y escribir bien. Esta gráfica es un ejemplo inventado." },
      },
      {
        id: "not-a-label",
        mood: "encouraging",
        art: { name: "heart" },
        title: { en: "A level is not a label", es: "Un nivel no es una etiqueta" },
        say: { en: "A level describes English today. It does not measure how smart your child is. Only the school has your child's scores, so ask the teacher what they mean.", es: "Un nivel describe el inglés de hoy. No mide qué tan inteligente es su hijo o hija. Solo la escuela tiene sus puntajes, así que pregunten al maestro qué significan." },
        links: [
          { route: "/access-guide/scores/", label: { en: "Reading a score report", es: "Cómo leer un reporte de puntajes" } },
        ],
      },
    ],
  },
  {
    id: "home",
    icon: "heart",
    title: { en: "Practice at home", es: "Practicar en casa" },
    blurb: { en: "Try-tonight ideas for everyday moments", es: "Ideas para probar esta noche" },
    steps: [
      {
        id: "moments",
        mood: "explaining",
        art: { name: "moments" },
        title: { en: "Ordinary moments count", es: "Los momentos de todos los días cuentan" },
        say: { en: "Meals, shopping, the bus and bedtime are all good practice. Every idea works in your home language too.", es: "Las comidas, las compras, el autobús y la hora de dormir son buena práctica. Cada idea funciona también en su idioma." },
      },
      ...DOMAIN_KEYS.map((d) => ({
        id: `try-${d}`,
        mood: "pointing",
        art: { name: "moments", domain: d },
        title: { en: `Try tonight: ${DOMAIN_NAMES[d].en}`, es: `Prueben esta noche: ${DOMAIN_NAMES[d].es}` },
        say: { en: "Pick a moment you have today.", es: "Elijan un momento que tengan hoy." },
        widget: { kind: "moments", domain: d },
      })),
      {
        id: "any-language",
        mood: "encouraging",
        art: { name: "heart" },
        title: { en: "Any language works", es: "Cualquier idioma sirve" },
        say: { en: "Talking in your home language builds the same thinking skills. Pick one card and try it tonight.", es: "Hablar en su idioma desarrolla las mismas destrezas de pensamiento. Elijan una tarjeta y pruébenla esta noche." },
        links: [
          { route: "/access-guide/families/resources/", label: { en: "More home routines", es: "Más rutinas para la casa" } },
        ],
      },
    ],
  },
  {
    id: "navigate",
    icon: "map",
    title: { en: "Find the right activity", es: "Encontrar la actividad correcta" },
    blurb: { en: "Pick a grade and a skill", es: "Elijan un grado y una destreza" },
    steps: [
      {
        id: "map",
        mood: "explaining",
        art: { name: "sitemap" },
        title: { en: "Four main places", es: "Cuatro lugares principales" },
        say: { en: "The Language Page has four main places: Practice, the ACCESS guide, Family Resources and Luma.", es: "The Language Page tiene cuatro lugares principales: Práctica, la guía de ACCESS, Recursos para familias y Luma." },
        links: [
          { route: "/practice/", label: { en: "Practice", es: "Práctica" } },
          { route: "/access-guide/", label: { en: "The ACCESS guide", es: "La guía de ACCESS" } },
          { route: "/access-guide/families/resources/", label: { en: "Family Resources", es: "Recursos para familias" } },
          { route: "/access-guide/families/luma/", label: { en: "Luma, full screen", es: "Luma en pantalla completa" } },
        ],
      },
      {
        id: "picker",
        mood: "pointing",
        art: { name: "compass" },
        title: { en: "Choose a grade and a skill", es: "Elijan un grado y una destreza" },
        say: { en: "Choose your child's grade and what you want to practice. You will see real activities on this site.", es: "Elijan el grado de su hijo o hija y lo que quieren practicar. Verán actividades reales de este sitio." },
        widget: { kind: "picker" },
      },
      {
        id: "use-it",
        mood: "encouraging",
        art: { name: "heart" },
        title: { en: "Use it together", es: "Úsenla juntos" },
        say: { en: "Open one activity. Do it together for about 10 minutes. Talk about it in any language.", es: "Abran una actividad. Háganla juntos unos 10 minutos. Hablen de ella en cualquier idioma." },
      },
    ],
  },
  {
    id: "scores",
    icon: "score",
    title: { en: "Reading a score report", es: "Cómo leer un reporte de puntajes" },
    blurb: { en: "Each part, in plain words", es: "Cada parte, en palabras sencillas" },
    steps: [
      {
        id: "sample",
        mood: "explaining",
        art: { name: "report" },
        title: { en: "A sample report", es: "Un reporte de ejemplo" },
        say: { en: "A score report has a few parts. This one is a made-up example, not a real student.", es: "Un reporte de puntajes tiene varias partes. Este es un ejemplo inventado, no un estudiante real." },
      },
      {
        id: "parts",
        mood: "pointing",
        art: { name: "report" },
        title: { en: "Tap each part", es: "Toquen cada parte" },
        say: { en: "Tap each part of the report to see what it means.", es: "Toquen cada parte del reporte para ver qué significa." },
        widget: { kind: "report" },
      },
      {
        id: "compare",
        mood: "explaining",
        art: { name: "bars", values: SAMPLE_LEVELS, mark: true },
        title: { en: "Strongest and lowest skill", es: "La destreza más fuerte y la más baja" },
        say: { en: "In this made-up example, find the strongest skill and the lowest one. The lowest skill shows where practice can help most.", es: "En este ejemplo inventado, busquen la destreza más fuerte y la más baja. La más baja muestra dónde la práctica puede ayudar más." },
      },
      {
        id: "ask",
        mood: "encouraging",
        art: { name: "heart" },
        title: { en: "Ask the teacher", es: "Pregunten al maestro" },
        say: { en: "Bring the report to the teacher. Ask: “What does this mean for my child? How can we help at home?” You can ask for an interpreter.", es: "Lleven el reporte al maestro. Pregunten: “¿Qué significa esto para mi hijo o hija? ¿Cómo podemos ayudar en casa?” Pueden pedir un intérprete." },
        links: [
          { route: "/access-guide/scores/", label: { en: "Reading a score report", es: "Cómo leer un reporte de puntajes" } },
          { route: "/access-guide/families/conference-guide/", label: { en: "Conference Kit", es: "Kit para la conferencia" } },
        ],
      },
    ],
  },
];

export const DEMO_IDS = new Set(DEMOS.map((d) => d.id));
export const demoById = (id) => DEMOS.find((d) => d.id === id);

const WIDGETS = new Set(["reveal", "domains", "journey", "moments", "picker", "report"]);
const hasBoth = (t) =>
  Boolean(t && typeof t.en === "string" && t.en.trim() && typeof t.es === "string" && t.es.trim());
/** Problems with a demo (empty = valid). The player refuses an invalid demo. */
export function validateDemo(d) {
  const errs = [];
  if (!d || !/^[a-z][a-z0-9-]{0,30}$/.test(d.id || "")) return ["bad id"];
  if (!hasBoth(d.title) || !hasBoth(d.blurb)) errs.push(`${d.id}: title/blurb needs en+es`);
  if (!Array.isArray(d.steps) || d.steps.length < 2 || d.steps.length > 8)
    errs.push(`${d.id}: 2-8 steps`);
  for (const s of d.steps || []) {
    const at = `${d.id}/${s.id}`;
    if (!DEMO_MOODS.includes(s.mood)) errs.push(`${at}: mood`);
    if (Boolean(s.widget) !== (s.mood === "pointing"))
      errs.push(`${at}: pointing exactly when there is a widget`);
    if (s.widget && !WIDGETS.has(s.widget.kind)) errs.push(`${at}: widget kind`);
    if (!s.art?.name) errs.push(`${at}: art`);
    if (!hasBoth(s.title) || !hasBoth(s.say)) errs.push(`${at}: title/say needs en+es`);
    for (const l of s.links || [])
      if (!linkable(l.route) || !hasBoth(l.label)) errs.push(`${at}: link ${l.route}`);
  }
  return errs;
}
