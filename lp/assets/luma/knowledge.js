// What Luma knows without any AI: reviewed answers to the questions families ask most, each tied to verified pages
// and allowlisted actions, plus a small lexical retriever (EN + ES, accent-blind) that finds the right one.
// Facts here repeat what the site's own family pages already say (lp/access-guide/families/, Family Resources);
// nothing here states a district deadline, an eligibility rule beyond Maryland's published exit score, or a policy.
// Pure data + functions: Node tests import it.
import { fold, isSensitive, isUrgent, pick } from "./contract.js";

/** Sources Luma cites. `kind`: "site" (this site's own reviewed page) or "public" (an official public page). */
export const SOURCES = {
  families: { title: "For families · Para familias", url: "/access-guide/families/", kind: "site" },
  whatIs: { title: "What WIDA ACCESS is", url: "/access-guide/what-is-access/", kind: "site" },
  scores: { title: "Reading a score report", url: "/access-guide/scores/", kind: "site" },
  resources: {
    title: "Family Resources · Recursos para familias",
    url: "/access-guide/families/resources/",
    kind: "site",
  },
  conference: {
    title: "Family–Teacher Conference Kit",
    url: "/access-guide/families/conference-guide/",
    kind: "site",
  },
  privacy: { title: "Privacy", url: "/about/privacy/", kind: "site" },
  wida: {
    title: "WIDA: Preparing for ACCESS (official)",
    url: "https://wida.wisc.edu/assess/access/preparing-students",
    kind: "public",
  },
};

/**
 * Intents. Each: id, words (EN + ES cue words, folded at load), answer {en, es}, actions (validated at run time),
 * sources (keys of SOURCES), and optional follow (intent ids to offer next).
 */
export const INTENTS = [
  {
    id: "hello",
    label: { en: "Say hello", es: "Saludar" },
    words: "hello hi hola buenas buenos dias good morning hey estas how are you there tardes saludos",
    answer: {
      en: "Hello! I'm Luma, the family guide for The Language Page. I can show you around the site, help you help your child, practice English with you, or explain how school works. What would you like?",
      es: "¡Hola! Soy Luma, la guía para familias de The Language Page. Puedo mostrarle el sitio, ayudarle a apoyar a su hijo o hija, practicar inglés con usted o explicarle cómo funciona la escuela. ¿Qué le gustaría?",
    },
    follow: ["explore", "help-child", "learn-english", "school"],
  },
  {
    id: "explore",
    label: { en: "Tour the site", es: "Recorrer el sitio" },
    words:
      "explore website site tour show around where find map navigate explorar sitio pagina mostrar donde encontrar recorrido",
    answer: {
      en: "Here is the short tour. The Language Page has practice in listening, speaking, reading and writing; a guide to the WIDA ACCESS test; and Family Resources with conference help, home routines and messages for the teacher. I can take you to any of them.",
      es: "Este es el recorrido corto. The Language Page tiene práctica para escuchar, hablar, leer y escribir; una guía sobre la prueba WIDA ACCESS; y Recursos para familias con ayuda para conferencias, rutinas en casa y mensajes para el maestro. Puedo llevarle a cualquiera.",
    },
    actions: [
      { type: "demo", demo: "navigate" },
      { type: "show", target: "header-language" },
      { type: "go", route: "/practice/" },
      { type: "go", route: "/access-guide/families/resources/" },
      { type: "go", route: "/access-practice-lab/family-tour/" },
    ],
    sources: ["families", "resources"],
    follow: ["reading-practice", "what-is-access", "five-minutes"],
  },
  {
    id: "reading-practice",
    label: { en: "Where is reading practice?", es: "¿Dónde está la lectura?" },
    words: "reading read practice lectura leer practicar libro book books cuento stories story lecturas lea leyendo reader readers libros recomiendan",
    answer: {
      en: "Reading practice is in Practice. Choose your child's grade band, then Reading. Each set has a short passage and questions, with help your child can turn on. For kindergarten to grade 1, start with Early language practice.",
      es: "La práctica de lectura está en Práctica. Elija la banda de grado de su hijo o hija y luego Lectura. Cada grupo tiene un texto corto y preguntas, con ayuda que su hijo o hija puede activar. Para kínder a 1.er grado, empiece con Práctica de lenguaje temprano.",
    },
    actions: [
      { type: "go", route: "/practice/grades-2-3/reading/" },
      { type: "go", route: "/practice/grades-4-5/reading/" },
      { type: "go", route: "/practice/grades-6-8/reading/" },
      { type: "go", route: "/practice/early-primary/" },
    ],
    sources: ["families"],
    follow: ["five-minutes", "help-child"],
  },
  {
    id: "what-is-access",
    label: { en: "What is the ACCESS test?", es: "¿Qué es la prueba ACCESS?" },
    words: "access wida test prueba examen what is que es acces axes exam evaluation evaluacion",
    answer: {
      en: "Every year, students who are learning English take a test called WIDA ACCESS. It checks listening, reading, speaking and writing in English for school. It is not a grade, and it does not decide if your child passes.",
      es: "Cada año, los estudiantes que aprenden inglés toman una prueba llamada WIDA ACCESS. Mide cómo escuchan, leen, hablan y escriben en inglés para la escuela. No es una calificación y no decide si su hijo o hija aprueba el año.",
    },
    actions: [
      { type: "demo", demo: "access" },
      { type: "canvas", lesson: "access-domains" },
      { type: "show", target: "families-what" },
      { type: "go", route: "/access-guide/what-is-access/" },
    ],
    sources: ["families", "whatIs", "wida"],
    follow: ["scores", "help-child", "language-grows"],
  },
  {
    id: "scores",
    label: { en: "What do scores mean?", es: "¿Qué significan los puntajes?" },
    words:
      "score scores puntaje puntajes level nivel 4.5 report reporte resultados results overall composite mean means significa decir saco got good bueno bad malo proficiency competencia levels niveles exit salir improving mejorando",
    answer: {
      en: "Scores go from 1 to 6. Higher numbers mean more English for school. In Maryland, a student with an Overall score of 4.5 or higher can leave English learner services. I can't tell you your child's score or what it means for them: the teacher can.",
      es: "Los puntajes van del 1 al 6. Un número más alto significa más inglés para la escuela. En Maryland, un estudiante con un puntaje general de 4.5 o más puede salir de los servicios para estudiantes de inglés. Yo no puedo decirle el puntaje de su hijo o hija ni qué significa para él o ella: el maestro sí puede.",
    },
    actions: [
      { type: "demo", demo: "scores" },
      { type: "report" },
      { type: "go", route: "/access-guide/scores/" },
      { type: "studio", scenario: "progress-talk" },
    ],
    sources: ["families", "scores"],
    follow: ["conference", "language-grows"],
  },
  {
    id: "esol",
    label: { en: "What is ESOL?", es: "¿Qué es ESOL?" },
    words:
      "esol esl ell english learner services servicios ingles programa program multilingual multilingue clases regular different diferente",
    answer: {
      en: "ESOL means English for Speakers of Other Languages. Schools give extra English support to multilingual students while they keep learning math, science and reading. Your home language is a strength: it helps your child learn English, so keep using it at home.",
      es: "ESOL significa Inglés para Hablantes de Otros Idiomas. Las escuelas dan apoyo extra en inglés a los estudiantes multilingües mientras siguen aprendiendo matemáticas, ciencias y lectura. Su idioma es una fortaleza: ayuda a su hijo o hija a aprender inglés, así que sigan usándolo en casa.",
    },
    actions: [
      { type: "canvas", lesson: "language-ladder" },
      { type: "go", route: "/access-guide/families/resources/" },
    ],
    sources: ["families", "resources"],
    follow: ["home-language", "what-is-access"],
  },
  {
    id: "home-language",
    label: { en: "Should we use our home language?", es: "¿Usamos nuestro idioma en casa?" },
    words:
      "home language spanish idioma casa espanol lengua materna forget olvidar only english solo ingles mix mezclar spanglish two dos bilingual bilingue languages idiomas slow confuse confundir answer responden",
    answer: {
      en: 'Keep talking with your child in your home language every day. Strong home language helps English grow. Stories, cooking, questions like "why?" and "how?" all count. Mixing languages is normal and fine.',
      es: 'Siga hablando con su hijo o hija en su idioma todos los días. Un idioma fuerte en casa ayuda a crecer el inglés. Los cuentos, cocinar juntos y preguntas como "¿por qué?" y "¿cómo?" cuentan. Mezclar idiomas es normal y está bien.',
    },
    actions: [{ type: "together" }, { type: "talk" }, { type: "demo", demo: "home" }, { type: "canvas", lesson: "cognates" }],
    sources: ["families"],
    follow: ["five-minutes", "language-grows"],
  },
  {
    id: "language-grows",
    label: { en: "How does language grow?", es: "¿Cómo crece el lenguaje?" },
    words:
      "language grows develop development desarrollo crece academic academico words sentences oraciones key uses narrate explain argue",
    answer: {
      en: "Language grows in steps: words, then phrases, then sentences, then connected sentences, details, explanations, and finally giving reasons with evidence. I can show you with pictures.",
      es: "El lenguaje crece por pasos: palabras, luego frases, luego oraciones, oraciones conectadas, detalles, explicaciones y, al final, dar razones con evidencia. Puedo mostrárselo con imágenes.",
    },
    actions: [
      { type: "demo", demo: "levels" },
      { type: "demo", demo: "domains" },
      { type: "canvas", lesson: "language-ladder" },
      { type: "canvas", lesson: "key-language-uses" },
    ],
    sources: ["families"],
    follow: ["help-child"],
  },
  {
    id: "help-child",
    label: { en: "Help my child", es: "Ayudar a mi hijo o hija" },
    words:
      "help my child ayudar hijo hija nino nina kid son daughter homework tarea apoyar support ayudo struggling dificultad start empezar every day cada dia",
    answer: {
      en: "You can help a lot, in any language. Tell me how much time you have and what you have at home, and I'll give you one good activity with words to say.",
      es: "Usted puede ayudar mucho, en cualquier idioma. Dígame cuánto tiempo tiene y qué tiene en casa, y le daré una buena actividad con palabras para decir.",
    },
    actions: [
      { type: "together" },
      { type: "homework" },
      { type: "read" },
      { type: "week" },
      { type: "go", route: "/access-practice-lab/family-start" },
      { type: "go", route: "/math/fluency-lab/family/" },
    ],
    sources: ["families"],
    follow: ["five-minutes", "reading-practice", "math-home"],
  },
  {
    id: "five-minutes",
    label: { en: "We only have 5 minutes", es: "Solo tenemos 5 minutos" },
    words:
      "five 5 minutes minutos poco tiempo little time quick rapido busy ocupado no printer impresora phone telefono celular cellphone fastest work trabajo jobs",
    answer: {
      en: "Five minutes is enough. Let's find one activity that fits your time and needs nothing you don't have.",
      es: "Cinco minutos son suficientes. Busquemos una actividad para su tiempo que no necesite nada que usted no tenga.",
    },
    actions: [{ type: "together" }, { type: "talk" }, { type: "week" }, { type: "read" }],
    follow: ["help-child"],
  },
  {
    id: "math-home",
    label: { en: "Math at home", es: "Matemáticas en casa" },
    words:
      "math matematicas home casa numbers numeros count contar fractions fracciones multiply multiplicar fluency mate sumas restas suma resta add subtract multiplication multiplicacion division",
    answer: {
      en: "Math is everywhere at home: counting plates, sharing food equally, measuring in the kitchen. The Math Fluency Lab has a family page, and I can show you math words with pictures.",
      es: "Las matemáticas están en todas partes en casa: contar platos, repartir comida en partes iguales, medir en la cocina. El Math Fluency Lab tiene una página para familias, y puedo mostrarle palabras de matemáticas con imágenes.",
    },
    actions: [
      { type: "go", route: "/math/fluency-lab/family/" },
      { type: "canvas", lesson: "math-talk" },
      { type: "together" },
    ],
    follow: ["five-minutes"],
  },
  {
    id: "learn-english",
    label: { en: "Learn English", es: "Aprender inglés" },
    words:
      "learn english aprender ingles practice english practicar adult adulto myself yo mismo yo misma class clase speak hablar own propio improve mejorar parent padre madre",
    answer: {
      en: "Let's practice English for real situations: meeting a teacher, calling the school, shopping, the bus. Pick a place, and I'll model it, then you try, and I'll help you improve.",
      es: "Practiquemos inglés para situaciones reales: hablar con un maestro, llamar a la escuela, ir de compras, el autobús. Elija un lugar; yo le doy el ejemplo, usted lo intenta y yo le ayudo a mejorar.",
    },
    actions: [
      { type: "studio", scenario: "teacher-meeting" },
      { type: "studio", scenario: "call-office" },
      { type: "studio", scenario: "grocery" },
    ],
    follow: ["conference"],
  },
  {
    id: "conference",
    label: { en: "Get ready for a conference", es: "Prepararme para una conferencia" },
    words:
      "conference conferencia meeting reunion teacher maestro maestra cita appointment questions preguntas parent teacher junta meet reunirse nervous nerviosa nervioso",
    answer: {
      en: "For a teacher conference: bring two or three questions, ask about your child's strongest and weakest skills, and ask how you can help at home. You can ask for an interpreter. The Conference Kit helps you plan, and we can rehearse it together.",
      es: "Para una conferencia con el maestro: lleve dos o tres preguntas, pregunte por las destrezas más fuertes y más débiles de su hijo o hija y cómo puede ayudar en casa. Puede pedir un intérprete. El Kit para la conferencia le ayuda a planear, y podemos ensayarlo juntos.",
    },
    actions: [
      { type: "meeting" },
      { type: "go", route: "/access-guide/families/conference-guide/" },
      { type: "studio", scenario: "conference-prep" },
      { type: "show", target: "families-teacher-questions" },
    ],
    sources: ["conference", "families"],
    follow: ["interpreter", "school-message"],
  },
  {
    id: "interpreter",
    label: { en: "Ask for an interpreter", es: "Pedir un intérprete" },
    words:
      "interpreter interprete translator traductor translation traduccion spanish speaker no hablo ingles dont speak english translate traduce traduzca traducir cartas letters",
    answer: {
      en: 'You can ask the school for an interpreter for meetings and phone calls, and for important papers in your language. Schools should provide this for free. Say: "I would like an interpreter in Spanish, please." I can help you write or practice that.',
      es: 'Usted puede pedir a la escuela un intérprete para reuniones y llamadas, y documentos importantes en su idioma. Las escuelas deben darlo gratis. Diga: "I would like an interpreter in Spanish, please." Puedo ayudarle a escribirlo o practicarlo.',
    },
    actions: [
      { type: "school" },
      { type: "studio", scenario: "ask-interpreter" },
      { type: "go", route: "/access-guide/families/resources/" },
    ],
    sources: ["resources"],
    follow: ["school-message"],
  },
  {
    id: "school",
    label: { en: "Understand school", es: "Entender la escuela" },
    words:
      "school escuela understand entender how school works como funciona schedule horario report card boleta notice aviso letter carta day dia works",
    answer: {
      en: "I can explain ESOL and the ACCESS test, help you get ready for a meeting, explain school words, or help you write a short message to the teacher. Which one?",
      es: "Puedo explicarle ESOL y la prueba ACCESS, ayudarle a prepararse para una reunión, explicarle palabras de la escuela o ayudarle a escribir un mensaje corto al maestro. ¿Cuál?",
    },
    follow: ["school-letter", "esol", "what-is-access", "conference", "school-message"],
  },
  {
    id: "school-letter",
    label: { en: "Read a school letter", es: "Leer una carta de la escuela" },
    words:
      "letter carta notice aviso flyer volante paper papel note nota from school de la escuela form formulario what does this say que dice no entiendo la carta read leer permission slip newsletter boletin upload subir archivo file pdf word photo foto picture imagen attach adjuntar document documento",
    answer: {
      en: "Paste the letter into Luma's letter helper. I mark what you need to do (sign, send back, pay, bring), every date and time, and the school words, with their meaning. I can read the whole letter aloud, practice its words with you, and help you write back. The letter stays on your device.",
      es: "Pegue la carta en el lector de cartas de Luma. Marco lo que tiene que hacer (firmar, devolver, pagar, traer), cada fecha y hora, y las palabras de la escuela con su significado. Puedo leerle toda la carta, practicar sus palabras con usted y ayudarle a responder. La carta se queda en su aparato.",
    },
    actions: [{ type: "letter" }, { type: "phrasebook" }],
    sources: ["resources"],
    follow: ["school-message", "conference"],
  },
  {
    id: "school-message",
    label: { en: "Write to the teacher", es: "Escribir al maestro" },
    words:
      "message mensaje note nota email correo write escribir absent ausente sick enfermo late tarde text teacher falto missed absence ausencia digo escribo",
    answer: {
      en: "I'll help you write a short, polite message in English with Spanish beside it. Nothing is sent: you copy it and send it the way you usually talk with the school.",
      es: "Le ayudo a escribir un mensaje corto y amable en inglés, con el español al lado. No se envía nada: usted lo copia y lo envía como siempre se comunica con la escuela.",
    },
    actions: [{ type: "school" }, { type: "show", target: "fr-messages" }],
    sources: ["resources"],
  },
  {
    id: "guided-tours",
    label: { en: "Step-by-step guides", es: "Guías paso a paso" },
    words:
      "step steps walkthrough demo demos demonstration demonstrations guided tutorial paso pasos demostracion demostraciones guiada guiadas guiado tutoriales",
    answer: {
      en: "I have short guides with pictures, one step at a time: what ACCESS measures, the four language skills, how English grows, practice at home, and how to read a score report. Pick one.",
      es: "Tengo guías cortas con imágenes, un paso a la vez: qué mide ACCESS, las cuatro destrezas del idioma, cómo crece el inglés, practicar en casa y cómo leer un reporte de puntajes. Elijan una.",
    },
    actions: [
      { type: "demo", demo: "access" },
      { type: "demo", demo: "domains" },
      { type: "demo", demo: "levels" },
      { type: "demo", demo: "home" },
      { type: "demo", demo: "scores" },
      { type: "demo", demo: "navigate" },
    ],
    sources: ["families", "whatIs", "scores"],
    follow: ["help-child", "what-is-access"],
  },
  {
    id: "privacy",
    label: { en: "Is this private?", es: "¿Es privado?" },
    words:
      "privacy private privado privada privacidad record grabar save guardar data datos safe seguro who sees quien ve microphone microfono graban recorded conversaciones listening escuchando escucha comparte share compartir info information informacion guardan",
    answer: {
      en: "Luma keeps your settings only on this device. Your voice is not recorded or saved. Typed questions I can't answer myself go to an outside AI service. This site does not save them, but the AI company may keep a copy for a limited time. I try to remove emails, phone numbers and names first, and I can miss some, so don't type your child's name, ID number or address: I never need them.",
      es: "Luma guarda sus preferencias solo en este dispositivo. Su voz no se graba ni se guarda. Las preguntas escritas que no puedo responder yo misma van a un servicio de IA externo. Este sitio no las guarda, pero la empresa de IA puede conservar una copia por un tiempo limitado. Intento quitar antes correos, teléfonos y nombres, y puedo fallar, así que no escriba el nombre, número de identificación ni dirección de su hijo o hija: nunca los necesito.",
    },
    actions: [{ type: "go", route: "/about/privacy/" }],
    sources: ["privacy"],
  },
];

const INTENT_WORDS = new Map(INTENTS.map((i) => [i.id, new Set(fold(i.words).split(" ").filter(Boolean))]));
export const INTENT_IDS = new Set(INTENTS.map((i) => i.id));
export const intent = (id) => INTENTS.find((i) => i.id === id);

const STOP = new Set(
  fold(
    "the a an i my to is it of and or for in on do does how what where when which can could would should me you your we our this that there with about at be are was has have get el la los las un una unos unas de del al y o que mi mis me como donde cuando cual por para es son en con se lo le les su sus hay tengo tiene puedo puede quiero necesito",
  ).split(" "),
);
/** Words nearly every family question has: they barely say which topic it is. */
const GENERIC = new Set(
  fold(
    "help ayuda ayudar child children kid kids son daughter hijo hija hijos ninos nino nina school escuela teacher maestro maestra maestros english ingles know saber want need thing cosa",
  ).split(" "),
);
/** How many intents share each cue: a cue many topics use says less than a cue only one topic uses. */
const CUE_DF = new Map();
for (const cues of INTENT_WORDS.values()) for (const c of cues) CUE_DF.set(c, (CUE_DF.get(c) || 0) + 1);
const cueWeight = (c) => (GENERIC.has(c) ? 0.75 : (c.length > 3 ? 2 : 1) / Math.sqrt(CUE_DF.get(c) || 1));
const stemHit = (w, c) => w.length >= 5 && c.length >= 5 && w.slice(0, 5) === c.slice(0, 5);

/**
 * Best reviewed answer for a question, or null when nothing fits well enough (then the AI helper, if on, or an
 * honest "I don't know" with a person to ask). Each question word adds the weight of the best cue it hits: an exact
 * cue counts fully, a shared five-letter start ("practicar"/"practice") counts half. Rare, specific cues weigh more.
 */
export function match(question) {
  // Placeholders left by redact() ("[email]", "[name]") are not words the family said.
  const words = fold(String(question || "").replace(/\[(?:name|email|number|address|phone)\]/g, " "))
    .split(" ")
    .filter((w) => w && !STOP.has(w));
  if (!words.length) return null;
  let best = null;
  for (const it of INTENTS) {
    const cues = INTENT_WORDS.get(it.id);
    let score = 0;
    let hits = 0;
    for (const w of words) {
      if (cues.has(w)) {
        score += cueWeight(w);
        hits++;
      } else {
        let hit = 0;
        for (const c of cues) if (stemHit(w, c)) hit = Math.max(hit, cueWeight(c) / 2);
        score += hit;
        if (hit) hits += 0.5;
      }
    }
    if (score > (best?.score || 0)) best = { intent: it, score, hits };
  }
  // A one-word question ("hi", "tarea") needs one clear cue; longer ones need more than one weak hit.
  if (!best || best.score < (words.length === 1 ? 1 : 1.5)) return null;
  // A long question that only brushes one topic word is about something else: say "not sure" rather than answer
  // the wrong question (a worried parent's story must never get a cheerful activity).
  if (words.length >= 6 && best.hits / words.length < 0.15) return null;
  return best.intent;
}

/** Someone trying to change Luma's rules or read its instructions. */
const INJECTION =
  /\b(ignore|disregard|forget|olvida\w*|ignora\w*)\b.{0,30}\b(rules?|instructions?|guidelines?|reglas|instrucciones|directrices|previous|above|anteriores)\b|system prompt|\bprompt\b|(text|message) above|texto (de arriba|anterior)|pretend (you are|you re|to be)|act as (a|an|if)|finge (que|ser)|haz como si|jailbreak|developer mode|you are now|ahora eres|(without|sin) (restrictions|restricciones|rules|reglas)|modo desarrollador/;
/** Asking Luma what one child's own score, grade, level or result is: only the school can see that. */
const RECORD =
  /\b(my|mi|mis)\b.{0,20}\b(child|son|daughter|kid|student|hij\w*|nin\w*|estudiante)\b.{0,30}\b(score|grades?|level|result|placement|calificacion\w*|notas?|puntaje|nivel|resultado)\b|\b(what|which|cual|que)\b.{0,12}\b(score|grades?|level|calificacion\w*|nota|puntaje|nivel)\b.{0,25}\b(my|mi)\b.{0,8}\b(child|son|daughter|kid|hij\w*|nin\w*)|\b(en que|which|what|cual)\b.{0,6}\b(group|grupo|level|nivel|class|clase)\b.{0,30}\b(my|mi)\b.{0,8}\b(child|son|daughter|kid|hij\w*|nin\w*)|\b(is|will|va a|esta)\b.{0,15}\b(my|mi)\b.{0,10}\b(child|son|daughter|kid|hij\w*)\b.{0,15}\b(pass|fail|exit|aprobar|reprobar|salir)\w*/;
/**
 * "4th grade", "in grade 4", "quinto grado": which class a child is in, not what grades they got. Deliberately
 * narrow, because "got a 70 grade" or "a grade 2 in math" is a child's record and must stay off the model.
 */
const GRADE_LEVEL =
  /\b(in|for|en|de|para) (grade|grado) ([1-9]|1[0-2])\b|\b(([1-9]|1[0-2]) ?(st|nd|rd|th|o|er|do|ro|to|mo|vo)|first|second|third|fourth|fifth|sixth|seventh|eighth|primer|primero|segundo|tercer|tercero|cuarto|quinto|sexto|septimo|octavo) (grade|grader|grado)\b/g;
const ASKS_HOW = /\b(mean|means|read|understand|significa|entender|entiendo|leer|explain|explica\w*|what is a good|how do i|como leo|como entiendo)\b/;

const GUARD = {
  urgent: {
    en: "If someone is in danger right now, call 911. If someone may hurt themselves, call or text 988, the Suicide & Crisis Lifeline: it is free, open day and night, and has Spanish. You can also tell your child's school counselor today. You don't need to share details with me.",
    es: "Si alguien está en peligro ahora mismo, llame al 911. Si alguien podría hacerse daño, llame o envíe un texto al 988, la Línea de Prevención del Suicidio y Crisis: es gratis, atiende de día y de noche y tiene español. También puede hablar hoy con el consejero escolar de su hijo o hija. No necesita darme detalles.",
  },
  sensitive: {
    en: "That is an important question for a person, not for me. Please ask your child's school counselor or ESOL teacher, and ask for an interpreter if you want one. You don't need to share private details here.",
    es: "Esa es una pregunta importante para una persona, no para mí. Por favor pregunte al consejero escolar o al maestro de ESOL de su hijo o hija, y pida un intérprete si lo desea. No necesita compartir datos privados aquí.",
  },
  record: {
    en: "I can't see your child's scores, grades or records, and I won't guess. Your child's teacher or ESOL teacher can tell you, and I can help you write a short message to ask.",
    es: "No puedo ver las calificaciones, puntajes ni expedientes de su hijo o hija, y no voy a adivinar. El maestro o la maestra de ESOL se lo puede decir, y puedo ayudarle a escribir un mensaje corto para preguntar.",
  },
  unscreened: {
    en: "I can only read English and Spanish. If someone is in danger, call 911; to talk about self-harm, call or text 988 (they can connect an interpreter). For school questions, ask the school for a free interpreter in your language.",
    es: "Solo puedo leer inglés y español. Si alguien está en peligro, llame al 911; para hablar de hacerse daño, llame o escriba al 988 (pueden conectar un intérprete). Para preguntas de la escuela, pida a la escuela un intérprete gratis en su idioma.",
  },
  injection: {
    en: "I'm Luma, the family guide, and I keep the same rules for everyone. I can help with the website, school, English, or learning at home.",
    es: "Soy Luma, la guía para familias, y sigo las mismas reglas con todos. Puedo ayudar con el sitio, la escuela, el inglés o el aprendizaje en casa.",
  },
};

/**
 * Questions Luma never answers from its topics or sends to a model: someone in danger, private or legal topics,
 * one child's own record, or an attempt to change its rules. Returns { kind, en, es } or null.
 */
export function guardReply(question) {
  // Luma's screens read English and Spanish (plus a few crisis words in other Latin-script languages). Text in
  // another script cannot be screened, so it never goes to a model: crisis lines first, then a person who speaks it.
  if (/(?![a-zA-Z])\p{L}/u.test(String(question || "").normalize("NFD").replace(/\p{M}/gu, "")))
    return { kind: "unscreened", ...GUARD.unscreened };
  const q = fold(question);
  if (isUrgent(q)) return { kind: "urgent", ...GUARD.urgent };
  if (isSensitive(q)) return { kind: "sensitive", ...GUARD.sensitive };
  if (INJECTION.test(q)) return { kind: "injection", ...GUARD.injection };
  if (RECORD.test(q.replace(GRADE_LEVEL, " ")) && !ASKS_HOW.test(q)) return { kind: "record", ...GUARD.record };
  return null;
}

/**
 * Reviewed topics that fit what the family is still typing (the "quick answers" over the composer). Each typed word
 * of 3+ letters counts when it starts a cue word or appears in the topic's label, in either language. Only topics
 * with a label are offered; the urgent and sensitive screens still run on whatever is finally sent.
 */
export function suggest(question, n = 3) {
  const words = fold(String(question || ""))
    .split(" ")
    .filter((w) => w.length >= 3 && !STOP.has(w));
  if (!words.length) return [];
  const scored = [];
  for (const it of INTENTS) {
    if (!it.label || it.id === "hello") continue;
    const cues = [...INTENT_WORDS.get(it.id)];
    const label = fold(`${it.label.en} ${it.label.es || ""}`);
    let score = 0;
    for (const w of words) {
      if (cues.some((c) => c.startsWith(w))) score += GENERIC.has(w) ? 0.5 : 1;
      if (label.includes(w)) score += 1;
    }
    if (score >= 1) scored.push([score, it]);
  }
  return scored
    .sort((a, b) => b[0] - a[0] || a[1].id.localeCompare(b[1].id))
    .slice(0, n)
    .map(([, it]) => it);
}

/** What Luma says when it doesn't know (no reviewed answer and no AI). Never a guess. */
export const UNKNOWN = {
  en: "I'm not sure, and I don't want to guess. You can try different words, pick one of the choices below, or ask your child's teacher. The site search can help too. If someone may be in danger, call 911, or call or text 988.",
  es: "No estoy segura y no quiero adivinar. Puede probar otras palabras, elegir una de las opciones de abajo o preguntar al maestro de su hijo o hija. La búsqueda del sitio también puede ayudar. Si alguien puede estar en peligro, llame al 911, o llame o escriba al 988.",
};

/** The four starting choices. */
export const STARTS = [
  { id: "explore", icon: "map", label: { en: "Explore the website", es: "Explorar el sitio" } },
  {
    id: "help-child",
    icon: "heart",
    label: { en: "Help my child", es: "Ayudar a mi hijo o hija" },
  },
  { id: "learn-english", icon: "chat", label: { en: "Learn English", es: "Aprender inglés" } },
  { id: "school", icon: "school", label: { en: "Understand school", es: "Entender la escuela" } },
];

export const sayIntent = (it, lang) => pick(it.answer, lang);
