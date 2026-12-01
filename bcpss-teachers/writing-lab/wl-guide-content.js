// BCPSS Writing Lab — the instruction text: one mini-lesson per step, in English and Spanish.
// Pairs are [English, Spanish]. Sentence frames are { l1_2, l3_4, l5_6 } lists of [English, Spanish].
// Unit-specific worked examples are built from each unit's own writing data in wl-guide.js, so there is
// one source of truth for the teaching and none of the 162 unit files needs to change.

/** Spanish step headers (title, strategy name, why). English lives in wl-app.js. */
export const STEP_ES = {
  audience: [
    "Elige a quién le escribes",
    "Escritura con propósito",
    "Los escritores adaptan sus explicaciones a la persona que las leerá.",
  ],
  notes: [
    "Leer y tomar notas",
    "Tomar notas",
    "Las notas con palabras clave te ayudan a recordar las ideas y a escribirlas con tus propias palabras.",
  ],
  bbs: [
    "Because · But · So (porque · pero · así que)",
    "Oraciones con fuerza",
    "Tres palabras pequeñas te llevan a explicar razones, problemas y resultados.",
  ],
  expand: [
    "Alarga una oración",
    "Ampliar oraciones",
    "Las palabras interrogativas convierten una oración corta en una oración clara y con detalles.",
  ],
  frag: [
    "¿Oración o fragmento?",
    "Oraciones completas",
    "Toda oración necesita un quién o qué y una acción.",
  ],
  appos: [
    "Agrega una aposición",
    "Aposiciones",
    "Una aposición añade información extra sobre un sustantivo dentro de la misma oración.",
  ],
  sub: [
    "Empieza con una palabra clave",
    "Conjunciones subordinantes",
    "Palabras como when (cuando) y although (aunque) muestran cómo se conectan las ideas.",
  ],
  mentor: [
    "Laboratorio de la oración modelo",
    "Estructura de la oración",
    "Nombrar las partes de una oración modelo muestra cómo construir la tuya.",
  ],
  gym: [
    "Gimnasio de oraciones",
    "Combinar y ampliar",
    "Combinar dos ideas y agregar una razón y una unidad crea una oración más fuerte.",
  ],
  plan: [
    "Planea tu párrafo",
    "Esquema de un párrafo",
    "Un plan con palabras clave mantiene tu párrafo en el tema.",
  ],
  draft: [
    "Escribe tu borrador",
    "Borrador",
    "Convierte cada nota en una oración y únelas con palabras de transición.",
  ],
  revise: [
    "Revisa y publica",
    "Revisión",
    "Los buenos escritores releen, comprueban y mejoran su texto antes de compartirlo.",
  ],
  mpo: [
    "Más allá: plan de ensayo",
    "Esquema de varios párrafos",
    "Convierte tu párrafo en un ensayo corto con una tesis y párrafos de desarrollo.",
  ],
};

export const LESSONS = {
  audience: {
    goal: [
      "Choose who will read your writing. Then your ideas have a real reader and a reason.",
      "Elige quién leerá tu texto. Así tus ideas tienen un lector real y una razón de ser.",
    ],
    how: [
      [
        "Pick one reader: a classmate, a younger student, or someone in your family or community.",
        "Elige un lector: un compañero, un estudiante menor o alguien de tu familia o comunidad.",
      ],
      [
        "Ask: what does my reader already know? What will be new to them?",
        "Pregunta: ¿qué sabe ya mi lector? ¿Qué será nuevo para él?",
      ],
      [
        "Write one idea you want your reader to understand.",
        "Escribe una idea que quieras que tu lector entienda.",
      ],
    ],
    watch: [
      "Do not write for everyone. One clear reader helps you choose clearer words.",
      "No escribas para todos. Un lector claro te ayuda a elegir palabras más claras.",
    ],
    stuck: [
      "Picture one real person reading. Say your idea to that person out loud.",
      "Imagina a una persona real que lee. Dile tu idea en voz alta.",
    ],
    frames: {
      l1_2: [
        ["I am writing for ___.", "Le escribo a ___."],
        ["I want my reader to know ___.", "Quiero que mi lector sepa ___."],
      ],
      l3_4: [
        ["My reader is ___ because ___.", "Mi lector es ___ porque ___."],
        ["My reader needs to understand ___.", "Mi lector necesita entender ___."],
      ],
      l5_6: [
        [
          "I am writing for ___, so I will explain ___ clearly.",
          "Le escribo a ___, así que explicaré ___ con claridad.",
        ],
        [
          "My reader already knows ___ but not ___.",
          "Mi lector ya sabe ___ pero no ___.",
        ],
      ],
    },
  },
  notes: {
    goal: [
      "Notes keep only the key words, so you can write the idea again in your own words.",
      "Las notas guardan solo las palabras clave para que puedas escribir la idea otra vez con tus propias palabras.",
    ],
    how: [
      [
        "Read the sentence once. Ask: what is the big idea?",
        "Lee la oración una vez. Pregunta: ¿cuál es la idea principal?",
      ],
      [
        "Mark the nouns and strong verbs. Skip small words like the, a and of.",
        "Marca los sustantivos y los verbos fuertes. Salta las palabras pequeñas como the, a y of.",
      ],
      [
        "Use symbols (→, =, +) and short forms. Leave off the end mark.",
        "Usa símbolos (→, =, +) y formas cortas. No pongas punto final.",
      ],
    ],
    watch: [
      "A note is not a shorter copy. If you could read it aloud as a full sentence, cut more.",
      "Una nota no es una copia más corta. Si podrías leerla como una oración completa, recórtala más.",
    ],
    stuck: [
      "Tell a partner the idea in five words. Write those five words.",
      "Dile la idea a un compañero en cinco palabras. Escribe esas cinco palabras.",
    ],
    frames: {
      l1_2: [
        ["The key words are ___ and ___.", "Las palabras clave son ___ y ___."],
        ["It is about ___.", "Trata de ___."],
      ],
      l3_4: [
        ["Key words: ___, ___, ___.", "Palabras clave: ___, ___, ___."],
        ["___ → ___", "___ → ___"],
      ],
      l5_6: [
        [
          "The main idea is ___, shown by ___.",
          "La idea principal es ___, que se muestra con ___.",
        ],
        ["I can shorten ___ to ___.", "Puedo acortar ___ a ___."],
      ],
    },
  },
  bbs: {
    goal: [
      "Because, but and so make you finish a thought with a reason, a problem or a result.",
      "Because, but y so te hacen terminar una idea con una razón, un problema o un resultado.",
    ],
    how: [
      ["Read the beginning of the sentence.", "Lee el comienzo de la oración."],
      [
        "Because answers WHY. But shows a CHANGE or problem. So shows the RESULT.",
        "Because responde POR QUÉ. But muestra un CAMBIO o problema. So muestra el RESULTADO.",
      ],
      [
        "Finish each one in a different way. Do not repeat the same ending.",
        "Termina cada una de forma distinta. No repitas el mismo final.",
      ],
    ],
    watch: [
      "After because, give a reason. After so, give a result. If you swap them, the meaning breaks.",
      "Después de because, da una razón. Después de so, da un resultado. Si los cambias, el significado se rompe.",
    ],
    stuck: [
      "Ask: Why did it happen? What went wrong? What happened next?",
      "Pregunta: ¿Por qué ocurrió? ¿Qué salió mal? ¿Qué pasó después?",
    ],
    frames: {
      l1_2: [
        ["I think ___ because ___.", "Creo que ___ porque ___."],
        ["___, so ___.", "___, así que ___."],
      ],
      l3_4: [
        ["___ because ___.", "___ porque ___."],
        ["___, but ___.", "___, pero ___."],
        ["___, so ___.", "___, así que ___."],
      ],
      l5_6: [
        ["___ because ___, which means ___.", "___ porque ___, lo que significa ___."],
        ["___, but ___ instead.", "___, pero ___ en cambio."],
      ],
    },
  },
  expand: {
    goal: [
      "Question words add the details a reader needs: who, what, when, where, why and how.",
      "Las palabras interrogativas añaden los detalles que el lector necesita: quién, qué, cuándo, dónde, por qué y cómo.",
    ],
    how: [
      ["Start with the short sentence.", "Empieza con la oración corta."],
      [
        "Ask When? Where? How? Why? Add one answer at a time.",
        "Pregunta ¿Cuándo? ¿Dónde? ¿Cómo? ¿Por qué? Agrega una respuesta a la vez.",
      ],
      [
        "Read it aloud. Move a phrase to the front if it sounds better.",
        "Léela en voz alta. Mueve una frase al principio si suena mejor.",
      ],
    ],
    watch: [
      "Two or three added details are enough. A sentence with every answer in it is hard to read.",
      "Dos o tres detalles añadidos son suficientes. Una oración con todas las respuestas es difícil de leer.",
    ],
    stuck: [
      "Pick one question word and answer it with a short phrase from the unit.",
      "Elige una palabra interrogativa y respóndela con una frase corta de la unidad.",
    ],
    frames: {
      l1_2: [["The ___ ___ in the ___.", "El/La ___ ___ en el/la ___."]],
      l3_4: [
        [
          "___ (when), ___ (who) ___ (what) ___ (where).",
          "___ (cuándo), ___ (quién) ___ (qué) ___ (dónde).",
        ],
        ["___ to ___ (why).", "___ para ___ (por qué)."],
      ],
      l5_6: [
        [
          "___ (when), ___ (who) ___ (what) ___ (how) so that ___ (why).",
          "___ (cuándo), ___ (quién) ___ (qué) ___ (cómo) para que ___ (por qué).",
        ],
      ],
    },
  },
  frag: {
    goal: [
      "A complete sentence has a who or what and an action, and it makes sense by itself.",
      "Una oración completa tiene un quién o qué y una acción, y tiene sentido por sí sola.",
    ],
    how: [
      ["Find the subject: who or what?", "Busca el sujeto: ¿quién o qué?"],
      ["Find the verb: what is happening?", "Busca el verbo: ¿qué está pasando?"],
      [
        "Read it alone. If you are still waiting for more, it is a fragment.",
        "Léela sola. Si todavía esperas más, es un fragmento.",
      ],
    ],
    watch: [
      "A group of words that starts with because, when or whereas is a fragment unless a main idea follows it.",
      "Un grupo de palabras que empieza con because, when o whereas es un fragmento a menos que le siga una idea principal.",
    ],
    stuck: [
      "Read it aloud and stop. Do you feel finished? If not, something is missing.",
      "Léela en voz alta y detente. ¿Sientes que terminó? Si no, falta algo.",
    ],
    frames: {
      l1_2: [
        ["The who or what is ___.", "El quién o qué es ___."],
        ["The action is ___.", "La acción es ___."],
      ],
      l3_4: [
        ["This is a fragment because it has no ___.", "Es un fragmento porque no tiene ___."],
        ["The subject is ___ and the verb is ___.", "El sujeto es ___ y el verbo es ___."],
      ],
      l5_6: [
        ["This cannot stand alone because ___.", "Esto no puede estar solo porque ___."],
        ["To fix it, I added ___.", "Para corregirlo, agregué ___."],
      ],
    },
  },
  appos: {
    goal: [
      "An appositive is a short phrase that renames or explains the noun beside it.",
      "Una aposición es una frase corta que nombra de otra manera o explica el sustantivo que tiene al lado.",
    ],
    how: [
      ["Find the noun you want to explain.", "Busca el sustantivo que quieres explicar."],
      [
        "Choose the phrase that tells what or who it is.",
        "Elige la frase que dice qué o quién es.",
      ],
      ["Put commas around the appositive.", "Pon comas alrededor de la aposición."],
    ],
    watch: [
      "Take the appositive out. The sentence must still make sense without it.",
      "Quita la aposición. La oración debe seguir teniendo sentido sin ella.",
    ],
    stuck: [
      "Ask: what is this noun? Answer with “a ___ that ___.”",
      "Pregunta: ¿qué es este sustantivo? Responde con “a ___ that ___” (un/a ___ que ___).",
    ],
    frames: {
      l1_2: [["___ is a ___.", "___ es un/a ___."]],
      l3_4: [
        ["___, a ___, ___.", "___, un/a ___, ___."],
        ["___, the ___ that ___, ___.", "___, el/la ___ que ___, ___."],
      ],
      l5_6: [["___, a ___ known for ___, ___.", "___, un/a ___ conocido/a por ___, ___."]],
    },
  },
  sub: {
    goal: [
      "A clue word at the start of a sentence shows how two ideas connect.",
      "Una palabra clave al comienzo de la oración muestra cómo se conectan dos ideas.",
    ],
    how: [
      [
        "Pick a clue word: time (when, after), contrast (although, while) or reason (because, since).",
        "Elige una palabra clave: tiempo (when, after), contraste (although, while) o razón (because, since).",
      ],
      [
        "Put the clue word first, then the idea it starts.",
        "Pon la palabra clave primero y luego la idea que introduce.",
      ],
      [
        "Add a comma, then finish with the main idea.",
        "Agrega una coma y termina con la idea principal.",
      ],
    ],
    watch: [
      "The idea after the clue word cannot stand alone. It needs the second part after the comma.",
      "La idea después de la palabra clave no puede estar sola. Necesita la segunda parte después de la coma.",
    ],
    stuck: [
      "Say the first part only. If it leaves you waiting for more, you are on the right track.",
      "Di solo la primera parte. Si te deja esperando más, vas por buen camino.",
    ],
    frames: {
      l1_2: [
        ["When ___, ___.", "Cuando ___, ___."],
        ["After ___, ___.", "Después de que ___, ___."],
      ],
      l3_4: [
        ["Although ___, ___.", "Aunque ___, ___."],
        ["While ___, ___.", "Mientras ___, ___."],
      ],
      l5_6: [
        ["Even though ___, ___.", "Aunque ___, ___."],
        ["Unless ___, ___.", "A menos que ___, ___."],
      ],
    },
  },
  plan: {
    goal: [
      "A plan in key words keeps every sentence on one topic before you write.",
      "Un plan con palabras clave mantiene cada oración en un solo tema antes de escribir.",
    ],
    how: [
      [
        "Write the topic sentence: say your big idea.",
        "Escribe la oración principal: di tu idea más importante.",
      ],
      [
        "Choose details that prove it. Leave out details about other topics.",
        "Elige detalles que la prueben. Deja fuera los detalles de otros temas.",
      ],
      [
        "Plan the ending: the concluding sentence says the idea again in new words.",
        "Planea el final: la oración de conclusión dice la idea otra vez con palabras nuevas.",
      ],
    ],
    watch: [
      "Details are key words, not sentences. Save the full sentences for the draft.",
      "Los detalles son palabras clave, no oraciones. Guarda las oraciones completas para el borrador.",
    ],
    stuck: [
      "Read the task again. What is it really asking? Use its words in your topic sentence.",
      "Lee la tarea otra vez. ¿Qué pide en realidad? Usa sus palabras en tu oración principal.",
    ],
    frames: {
      l1_2: [
        ["My topic is ___.", "Mi tema es ___."],
        ["One detail is ___.", "Un detalle es ___."],
      ],
      l3_4: [
        ["My topic sentence is about ___.", "Mi oración principal trata de ___."],
        ["This detail supports my topic because ___.", "Este detalle apoya mi tema porque ___."],
      ],
      l5_6: [
        ["My controlling idea is ___.", "Mi idea central es ___."],
        ["I chose this evidence because ___.", "Elegí esta evidencia porque ___."],
      ],
    },
  },
  draft: {
    goal: [
      "Turn each note into one full sentence, then connect the sentences so the paragraph flows.",
      "Convierte cada nota en una oración completa y luego conéctalas para que el párrafo fluya.",
    ],
    how: [
      ["Start with your topic sentence.", "Empieza con tu oración principal."],
      [
        "Write one sentence for each detail. Add a transition word.",
        "Escribe una oración por cada detalle. Agrega una palabra de transición.",
      ],
      ["End with your concluding sentence.", "Termina con tu oración de conclusión."],
    ],
    watch: [
      "Do not copy sentences from the source. Use your notes and your own words.",
      "No copies oraciones del texto. Usa tus notas y tus propias palabras.",
    ],
    stuck: [
      "Pick a sentence starter from the bank. Write one sentence, stop and read it.",
      "Elige un inicio de oración del banco. Escribe una oración, detente y léela.",
    ],
    frames: {
      l1_2: [
        ["First, ___.", "Primero, ___."],
        ["Then ___.", "Luego ___."],
        ["In the end, ___.", "Al final, ___."],
      ],
      l3_4: [
        ["For example, ___.", "Por ejemplo, ___."],
        ["This shows that ___.", "Esto muestra que ___."],
        ["In conclusion, ___.", "En conclusión, ___."],
      ],
      l5_6: [
        ["This evidence suggests that ___.", "Esta evidencia sugiere que ___."],
        ["As a result, ___.", "Como resultado, ___."],
        ["Overall, ___.", "En general, ___."],
      ],
    },
  },
  revise: {
    goal: [
      "Revising means making your writing clearer and stronger, not only fixing spelling.",
      "Revisar es hacer tu escritura más clara y más fuerte, no solo corregir la ortografía.",
    ],
    how: [
      [
        "Read your paragraph aloud, slowly. Mark any place that sounds confusing.",
        "Lee tu párrafo en voz alta, despacio. Marca cada lugar que suene confuso.",
      ],
      [
        "Check each box honestly. Change one thing for every box you cannot check.",
        "Marca cada casilla con honestidad. Cambia algo por cada casilla que no puedas marcar.",
      ],
      ["Read it one more time, then publish.", "Léelo una vez más y luego publícalo."],
    ],
    watch: [
      "Fix meaning first: ideas, then sentences, then words, then spelling and punctuation.",
      "Corrige primero el significado: ideas, luego oraciones, luego palabras y al final ortografía y puntuación.",
    ],
    stuck: [
      "Ask a partner: What is my paragraph about? If they cannot say it, revise your topic sentence.",
      "Pregunta a un compañero: ¿De qué trata mi párrafo? Si no lo puede decir, revisa tu oración principal.",
    ],
    frames: {
      l1_2: [
        ["I changed ___.", "Cambié ___."],
        ["I added ___.", "Agregué ___."],
      ],
      l3_4: [
        ["I changed ___ to ___ because ___.", "Cambié ___ por ___ porque ___."],
        [
          "I added ___ so the reader understands ___.",
          "Agregué ___ para que el lector entienda ___.",
        ],
      ],
      l5_6: [
        [
          "I revised ___ to make my meaning clearer by ___.",
          "Revisé ___ para aclarar mi significado al ___.",
        ],
        ["A more precise word for ___ is ___.", "Una palabra más precisa para ___ es ___."],
      ],
    },
  },
  mpo: {
    goal: [
      "An essay grows from one big idea, the thesis, into body paragraphs that each have their own topic.",
      "Un ensayo crece desde una idea principal, la tesis, hasta párrafos de desarrollo que tienen cada uno su propio tema.",
    ],
    how: [
      [
        "Write the thesis: one sentence that answers the task.",
        "Escribe la tesis: una oración que responde a la tarea.",
      ],
      [
        "Give each body paragraph one topic that supports the thesis.",
        "Dale a cada párrafo de desarrollo un tema que apoye la tesis.",
      ],
      [
        "Plan a conclusion that returns to the thesis.",
        "Planea una conclusión que regrese a la tesis.",
      ],
    ],
    watch: [
      "Every body paragraph must prove the thesis. If one does not, it belongs in a different essay.",
      "Cada párrafo de desarrollo debe probar la tesis. Si uno no lo hace, pertenece a otro ensayo.",
    ],
    stuck: [
      "Turn each detail from your paragraph plan into the topic of a body paragraph.",
      "Convierte cada detalle de tu plan de párrafo en el tema de un párrafo de desarrollo.",
    ],
    frames: {
      l1_2: [
        ["My big idea is ___.", "Mi idea principal es ___."],
        ["Paragraph 1 is about ___.", "El párrafo 1 trata de ___."],
      ],
      l3_4: [
        ["My thesis is that ___.", "Mi tesis es que ___."],
        ["Body paragraph 1 is about ___.", "El párrafo de desarrollo 1 trata de ___."],
      ],
      l5_6: [
        [
          "I will show that ___ by explaining ___ and ___.",
          "Mostraré que ___ explicando ___ y ___.",
        ],
      ],
    },
  },
};

export const LEVEL_GUIDE = {
  l1_2: [
    "Choose, sort and match first. Sentence frames and word help stay close. Best when English is new.",
    "Elige, ordena y relaciona primero. Los marcos de oraciones y la ayuda con palabras están a la mano. Ideal si el inglés es nuevo.",
  ],
  l3_4: [
    "Write your own sentences with frames, then compare with a model. Best for most writers.",
    "Escribe tus propias oraciones con marcos y luego compáralas con un modelo. Ideal para la mayoría.",
  ],
  l5_6: [
    "Write on your own with fewer frames. Use precise words and your own ideas.",
    "Escribe por tu cuenta con menos marcos. Usa palabras precisas y tus propias ideas.",
  ],
};

export const CRITERIA = [
  ["My topic sentence tells the main idea.", "Mi oración principal dice la idea principal."],
  ["Every detail supports my topic.", "Cada detalle apoya mi tema."],
  [
    "I connect ideas with transitions and because, but or so.",
    "Conecto las ideas con transiciones y con because, but o so.",
  ],
  ["I use unit words correctly.", "Uso las palabras de la unidad correctamente."],
  [
    "My concluding sentence says the idea again in new words.",
    "Mi oración de conclusión dice la idea otra vez con palabras nuevas.",
  ],
];

export const PACING = [
  [
    "Day 1",
    "Steps 1–3: Notes, Because · But · So, Stretch a Sentence",
    "Build sentence fluency from the source text.",
  ],
  [
    "Day 2",
    "Steps 4–7: Fragments, Appositive, Clue Word, Plan",
    "Practice the sentence moves, then plan the paragraph.",
  ],
  ["Day 3", "Steps 8–9: Draft, Revise & Publish", "Write, confer, revise and publish."],
  [
    "Day 4 (optional)",
    "Step 10: Essay Plan (grades 5–8)",
    "Grow the paragraph into a thesis and body paragraphs.",
  ],
];

export const CONFER = [
  "Read me your topic sentence. What is the big idea?",
  "Which detail is your strongest? How does it prove your idea?",
  "Show me where you used because, but or so. What does it add?",
  "Which unit word did you use? Tell me what it means.",
];

/** Spanish for the transition words shown in the draft step's bank (keys are lower-case, without the comma). */
export const TRANSITION_ES = {
  first: "primero",
  because: "porque",
  "for example": "por ejemplo",
  so: "así que",
  next: "luego",
  then: "luego",
  therefore: "por lo tanto",
  however: "sin embargo",
  "as a result": "como resultado",
  finally: "finalmente",
  also: "además",
  since: "ya que",
  "in the end": "al final",
  both: "ambos",
  "in contrast": "en contraste",
  "in conclusion": "en conclusión",
  but: "pero",
  "after that": "después de eso",
  whereas: "mientras que",
  "according to": "según",
  "as shown by": "como muestra",
  when: "cuando",
  "on the other hand": "por otro lado",
  while: "mientras",
  similarly: "de manera similar",
  "this shows that": "esto muestra que",
  "that is why": "por eso",
  although: "aunque",
  "i think": "yo creo",
  and: "y",
  "at first": "al principio",
  "this causes": "esto causa",
  later: "más tarde",
  "this leads to": "esto lleva a",
  suddenly: "de repente",
  last: "por último",
  "i claim that": "yo afirmo que",
  "i claim": "yo afirmo",
  "this led to": "esto llevó a",
  yet: "aun así",
  meanwhile: "mientras tanto",
  unlike: "a diferencia de",
  now: "ahora",
  "in addition": "además",
  initially: "al inicio",
  "this proves that": "esto prueba que",
  "this proves": "esto prueba",
  "in short": "en resumen",
  "this shows": "esto muestra",
  "at last": "por fin",
  like: "como",
  "in summary": "en resumen",
  "one day": "un día",
  "according to the text": "según el texto",
  "which means": "lo que significa",
  "in the same way": "de la misma manera",
  "according to the data": "según los datos",
  "over time": "con el tiempo",
  "some argue that": "algunos sostienen que",
  "even though": "aunque",
  "my claim is that": "mi afirmación es que",
  "my claim is": "mi afirmación es",
  "even so": "aun así",
  "long ago": "hace mucho tiempo",
  today: "hoy",
  "in all": "en total",
  "this helps": "esto ayuda",
  "that shows": "eso muestra",
  again: "otra vez",
  "such as": "tal como",
  soon: "pronto",
  before: "antes de",
  if: "si",
  after: "después de",
  eventually: "con el tiempo",
  "for this reason": "por esta razón",
  consequently: "en consecuencia",
  "at the same time": "al mismo tiempo",
  "so that": "para que",
  "it is true that": "es cierto que",
  "this means": "esto significa",
  "this means that": "esto significa que",
  "this caused": "esto causó",
  "which explains": "lo que explica",
  "which led to": "lo que llevó a",
  "i argue that": "yo sostengo que",
  "my opinion is": "mi opinión es",
  "another detail is that": "otro detalle es que",
  "that night": "esa noche",
  "in the morning": "por la mañana",
  "in the evening": "por la tarde",
  "at the turning point": "en el momento decisivo",
  "to check": "para comprobar",
  "faced with": "ante",
  "i predict": "yo predigo",
  "our test showed": "nuestra prueba mostró",
  plus: "más",
  minus: "menos",
  "this works because": "esto funciona porque",
  "that works because": "eso funciona porque",
  "this evidence shows that": "esta evidencia muestra que",
  "from her view": "desde su punto de vista",
  "leading to": "lo que lleva a",
  "for every": "por cada",
};
