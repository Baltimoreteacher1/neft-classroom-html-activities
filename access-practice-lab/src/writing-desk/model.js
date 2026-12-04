// Original transfer practice: content facts are provided, reasoning stays with the writer.
export const TOPICS = [
  {
    id: "shade",
    title: ["A cooler playground", "Un patio más fresco"],
    stem: "Our playground needs shade",
    kernel: "Students rested.",
    combine: ["The playground has no trees.", "The playground gets hot in the afternoon."],
    source:
      "A class measured two parts of its playground at 1 p.m. The sunny pavement was 38°C. Pavement under a shade sail was 29°C. Students used the shaded area during their break. A shade sail costs money to buy and maintain.",
    facts: [
      "Sunny pavement: 38°C",
      "Shaded pavement: 29°C",
      "Students used the shade at break",
      "A shade sail has purchase and maintenance costs",
    ],
    words: ["temperature", "shade", "surface", "maintain"],
    prompt: [
      "Should the school add more shade? Use a measured detail and explain how it supports your view.",
      "¿Debería la escuela añadir más sombra? Usa un dato medido y explica cómo apoya tu opinión.",
    ],
  },
  {
    id: "garden",
    title: ["The school garden", "El huerto escolar"],
    stem: "The class wants a garden",
    kernel: "Plants grew.",
    combine: ["The students planted beans.", "The students watered the beans each morning."],
    source:
      "A class planted beans in two pots. Both pots had the same soil and received the same amount of water. One pot was near a window; the other was in a dark cupboard. After two weeks, the plants by the window were green. The plants in the cupboard were pale. These observations describe this class experiment.",
    facts: [
      "Same soil and amount of water",
      "One pot near a window; one in a dark cupboard",
      "Window plants were green after two weeks",
      "Cupboard plants were pale",
    ],
    words: ["observe", "compare", "light", "experiment"],
    prompt: [
      "Explain how the two growing conditions differed. Use an observation and explain what it suggests.",
      "Explica cómo eran diferentes las dos condiciones de cultivo. Usa una observación y explica qué sugiere.",
    ],
  },
  {
    id: "library",
    title: ["A library that works for everyone", "Una biblioteca para todos"],
    stem: "The library will open later",
    kernel: "Readers arrived.",
    combine: ["The library offers homework help.", "The library offers homework help on Tuesdays."],
    source:
      "A neighborhood library closes at 4 p.m. A community survey received 60 responses. Thirty-six respondents requested evening hours. Twelve requested more Saturday hours. The other twelve preferred the current hours. The library can test one late evening each week for a month, then ask visitors for feedback. The survey does not describe every resident's opinion.",
    facts: [
      "60 survey responses",
      "36 requested evenings",
      "12 requested more Saturday hours",
      "12 preferred current hours",
      "A one-month trial is possible",
    ],
    words: ["survey", "respondent", "trial", "feedback"],
    prompt: [
      "Recommend whether to test a late opening. Use survey evidence and acknowledge a limit of the survey.",
      "Recomienda si se debería probar un horario nocturno. Usa datos de la encuesta y reconoce una limitación.",
    ],
  },
  {
    id: "own",
    title: ["Bring my own topic", "Traer mi propio tema"],
    stem: "",
    kernel: "",
    combine: [],
    source: "",
    facts: [],
    words: [],
    prompt: [
      "Use a text, class lesson or experience you know. Record where your evidence comes from. Separate what your source says from what you think it means.",
      "Usa un texto, una lección o una experiencia que conozcas. Anota de dónde viene tu evidencia. Separa lo que dice la fuente de lo que crees que significa.",
    ],
  },
];
export const MOVES = [
  {
    id: "because",
    title: ["Because · But · So", "Because · But · So"],
    purpose: [
      "Use one idea to give a reason, show a contrast and explain a result.",
      "Usa una idea para dar una razón, mostrar un contraste y explicar un resultado.",
    ],
    fields: [
      ["stem", "My sentence start", "Mi comienzo"],
      ["because", "Because: why?", "Because: ¿por qué?"],
      ["but", "But: what is the contrast?", "But: ¿cuál es el contraste?"],
      ["so", "So: what happens as a result?", "So: ¿qué ocurre como resultado?"],
    ],
    hints: [
      "Keep the same sentence start. Write only the ending in each connector box. Check the meaning: a reason, a contrast, a result.",
      "Mantén el mismo comienzo. Escribe solo el final en cada cuadro del conector. Revisa el sentido: una razón, un contraste, un resultado.",
    ],
    example:
      "The class saved water because the rain barrel was full. The class saved water, but the garden still needed care. The class saved water, so more was available later.",
  },
  {
    id: "expand",
    title: ["Expand a sentence", "Ampliar una oración"],
    purpose: [
      "Add details that help your reader picture the event.",
      "Añade detalles que ayuden al lector a imaginar lo ocurrido.",
    ],
    fields: [
      ["kernel", "Starting sentence", "Oración inicial"],
      ["who", "Who or what?", "¿Quién o qué?"],
      ["where", "Where and when?", "¿Dónde y cuándo?"],
      ["why", "Why or how?", "¿Por qué o cómo?"],
      ["expanded", "My expanded sentence", "Mi oración ampliada"],
    ],
    hints: [
      "Say the starting sentence. Answer the questions with notes. Then rewrite one clear sentence with the useful details. You do not need every detail.",
      "Di la oración inicial. Responde las preguntas con notas. Luego escribe una oración clara con los detalles útiles. No necesitas todos los detalles.",
    ],
    example: "Birds gathered. → Small birds gathered beside the rain barrel after lunch to drink.",
  },
  {
    id: "combine",
    title: ["Combine sentences", "Combinar oraciones"],
    purpose: [
      "Connect related ideas without repeating the same words.",
      "Conecta ideas relacionadas sin repetir las mismas palabras.",
    ],
    fields: [
      ["first", "First sentence", "Primera oración"],
      ["second", "Second sentence", "Segunda oración"],
      ["combined", "My combined sentence", "Mi oración combinada"],
    ],
    hints: [
      "Find the information the sentences share. Keep the important meaning from both. Choose a connector only if it expresses the relationship you mean.",
      "Busca la información que comparten las oraciones. Conserva el sentido importante de ambas. Elige un conector solo si expresa la relación que quieres.",
    ],
    example:
      "Birds visited the garden. Birds ate seeds there. → Birds visited the garden and ate seeds there.",
  },
  {
    id: "transitions",
    title: ["Use signal words", "Usar palabras señal"],
    purpose: [
      "Show order, addition, contrast or a result so readers can follow your ideas.",
      "Muestra el orden, una idea adicional, un contraste o un resultado para que el lector pueda seguir tus ideas.",
    ],
    fields: [
      ["first", "First: what happened at the start?", "Primero: ¿qué pasó al inicio?"],
      ["also", "Also: what else happened or matters?", "También: ¿qué más pasó o importa?"],
      ["however", "However: what changed or was different?", "Sin embargo: ¿qué cambió o fue diferente?"],
      ["result", "As a result: what happened next?", "Como resultado: ¿qué pasó después?"],
    ],
    hints: [
      "Use only the signals your source supports. Write a short idea after each signal word, then read the lines to check that they show the relationship you mean.",
      "Usa solo las señales que apoya tu fuente. Escribe una idea breve después de cada palabra y luego lee las líneas para comprobar que muestran la relación que quieres.",
    ],
    example:
      "First, the team tested the short ramp. Also, they tried the long ramp. However, only one ramp fit the space. As a result, the class chose the short ramp.",
  },
  {
    id: "paragraph",
    title: ["Plan a paragraph", "Planear un párrafo"],
    purpose: [
      "Build a single-paragraph outline, then explain your evidence.",
      "Crea un esquema de un párrafo y luego explica tu evidencia.",
    ],
    fields: [
      ["topic", "Topic sentence: my main idea", "Oración temática: mi idea principal"],
      ["detail1", "Detail 1: evidence and its source", "Detalle 1: evidencia y su fuente"],
      ["detail2", "Detail 2: another relevant fact", "Detalle 2: otro dato relevante"],
      [
        "reason",
        "My reasoning: how the evidence supports my idea",
        "Mi razonamiento: cómo apoya la evidencia mi idea",
      ],
      ["closing", "Concluding sentence: bring the idea together", "Oración final: unir las ideas"],
    ],
    hints: [
      "Write the topic and concluding sentences in full. Use brief notes for details. When you draft, turn the notes into sentences and explain their connection to your main idea.",
      "Escribe completas la oración temática y la final. Usa notas breves para los detalles. Al redactar, convierte las notas en oraciones y explica su relación con la idea principal.",
    ],
    example:
      "Topic: A rain barrel could help our garden. Detail: stores rainwater → water for dry days. Reason: fewer trips carrying water. Closing: Stored rainwater gives gardeners another way to care for plants.",
  },
];
export function selection(search) {
  const q = new URLSearchParams(search);
  return {
    topic: TOPICS.find((t) => t.id === q.get("topic")) || TOPICS[0],
    move: MOVES.find((m) => m.id === q.get("move")) || MOVES.find((m) => m.id === "paragraph"),
  };
}
export function initialPlan(topic) {
  return {
    fields: {
      stem: topic.stem,
      kernel: topic.kernel,
      first: topic.combine[0] || "",
      second: topic.combine[1] || "",
    },
    draft: "",
    versions: [],
  };
}
export function planText(move, fields) {
  const clean = (v) => String(v || "").trim();
  if (move.id === "because")
    return ["because", "but", "so"]
      .filter((k) => clean(fields[k]) && clean(fields.stem))
      .map(
        (k) =>
          `${clean(fields.stem).replace(/[.!?]+$/, "")}${k === "but" || k === "so" ? "," : ""} ${k} ${clean(fields[k])}`,
      )
      .join("\n");
  if (move.id === "expand") return clean(fields.expanded);
  if (move.id === "combine") return clean(fields.combined);
  if (move.id === "transitions")
    return [
      ["first", "First"],
      ["also", "Also"],
      ["however", "However"],
      ["result", "As a result"],
    ]
      .filter(([key]) => clean(fields[key]))
      .map(([key, signal]) => `${signal}, ${clean(fields[key]).replace(/^[,\s]+/, "")}`)
      .join("\n");
  return ["topic", "detail1", "detail2", "reason", "closing"]
    .map((k) => clean(fields[k]))
    .filter(Boolean)
    .join("\n");
}
export function revisionNotes(text) {
  const t = text.trim();
  if (!t) return [];
  return [
    {
      met: /^[A-ZÁÉÍÓÚÑ¿¡]/.test(t),
      label: ["Check the opening capital.", "Revisa la mayúscula inicial."],
    },
    {
      met: /[.!?]["'”’)]?$/.test(t),
      label: ["Check the final punctuation.", "Revisa la puntuación final."],
    },
    {
      met: null,
      label: [
        "Point to a detail from the source. Does it support your idea?",
        "Señala un detalle de la fuente. ¿Apoya tu idea?",
      ],
    },
    {
      met: null,
      label: [
        "Read aloud. Does each sentence say what you mean?",
        "Lee en voz alta. ¿Dice cada oración lo que quieres?",
      ],
    },
  ];
}
