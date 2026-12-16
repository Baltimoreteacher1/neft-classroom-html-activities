// TWR: the one list of strategies, the three stages they sit in, and which grade bands have each one.
// The hub, the strategy pages, the sitemap test and the content test all read this file; content lives in
// content/twr/<band>/<strategy>.json (three sets per strategy per band). Pure data, no DOM.
//
// TWR here means the sentence-first writing method popularized by The Writing Revolution (Hochman and Wexler):
// teach writing through the content being learned, sentence skills first, then paragraphs. Every activity in the
// lab is original; no published TWR text is reproduced.

/** Content bands TWR ships, youngest first. Same ids as src/bands.js CONTENT_BANDS. */
export const TWR_BANDS = ["K", "1", "2-3", "3-5", "6-8"];

export const STAGES = [
  {
    id: "sentences",
    title: ["Build sentences", "Construye oraciones"],
    lead: ["Strong sentences come first.", "Las oraciones fuertes van primero."],
  },
  {
    id: "join",
    title: ["Join ideas", "Une ideas"],
    lead: ["Put sentences together so they sound smooth.", "Une oraciones para que suenen bien."],
  },
  {
    id: "paragraphs",
    title: ["Write paragraphs", "Escribe párrafos"],
    lead: ["Plan it. Write it. Make it better.", "Planea. Escribe. Mejora."],
  },
];

/** `bands` lists the content bands that have sets for the strategy. Order inside a stage is the learning order. */
export const STRATEGIES = {
  "sentence-sense": {
    slug: "sentence-sense",
    stage: "sentences",
    icon: "writing",
    title: ["Sentence or Fragment?", "¿Oración o fragmento?"],
    blurb: [
      "Is it a whole sentence or only a piece? Find out. Then fix the pieces.",
      "¿Es una oración completa o solo un pedazo? Descúbrelo. Luego arregla los pedazos.",
    ],
    how: [
      [
        "Learn what makes a sentence a whole idea.",
        "Aprende qué hace que una oración sea una idea completa.",
      ],
      ["Sort and fix six examples.", "Clasifica y arregla seis ejemplos."],
      ["Write one whole sentence of your own.", "Escribe una oración completa propia."],
    ],
    bands: ["K", "1", "2-3", "3-5", "6-8"],
  },
  "because-but-so": {
    slug: "because-but-so",
    stage: "sentences",
    icon: "bulb",
    title: ["Because · But · So", "Because · But · So"],
    blurb: [
      "Start one sentence. Finish it three ways: a reason (because), a surprise (but) and a result (so).",
      "Empieza una oración. Termínala de tres maneras: una razón (because), una sorpresa (but) y un resultado (so).",
    ],
    how: [
      ["See how each word changes the meaning.", "Mira cómo cada palabra cambia el significado."],
      ["Choose the ending that fits because, but or so.", "Elige el final que va con because, but o so."],
      ["Finish all three versions yourself.", "Termina tú las tres versiones."],
    ],
    bands: ["K", "1", "2-3", "3-5", "6-8"],
  },
  expand: {
    slug: "expand",
    stage: "sentences",
    icon: "grid",
    title: ["Who, What, When, Where, Why", "Quién, qué, cuándo, dónde, por qué"],
    blurb: [
      "Start with a short sentence. Answer questions to make it longer.",
      "Empieza con una oración corta. Responde preguntas para hacerla más larga.",
    ],
    how: [
      [
        "Meet a short sentence and the question words.",
        "Conoce una oración corta y las palabras de pregunta.",
      ],
      ["Add the detail each question asks for.", "Agrega el detalle que pide cada pregunta."],
      ["Make your own sentence longer.", "Haz más larga tu propia oración."],
    ],
    bands: ["K", "1", "2-3", "3-5", "6-8"],
  },
  appositives: {
    slug: "appositives",
    stage: "sentences",
    icon: "star",
    title: ["Appositive Artist", "Artista de aposiciones"],
    blurb: [
      "Add words that tell who or what a noun is. Put commas around them.",
      "Agrega palabras que digan quién o qué es un sustantivo. Ponlas entre comas.",
    ],
    how: [
      ["See an appositive inside a sentence.", "Mira una aposición dentro de una oración."],
      ["Pick the words that rename the noun.", "Elige las palabras que nombran otra vez al sustantivo."],
      ["Add one to your own sentence.", "Agrega una a tu propia oración."],
    ],
    bands: ["2-3", "3-5", "6-8"],
  },
  conjunctions: {
    slug: "conjunctions",
    stage: "sentences",
    icon: "road",
    title: ["Joining Words", "Palabras que unen"],
    blurb: [
      "Use joining words like when, because and after. They show how ideas go together.",
      "Usa palabras que unen, como when, because y after. Muestran cómo se conectan las ideas.",
    ],
    how: [
      [
        "Learn what each joining word tells the reader.",
        "Aprende qué le dice al lector cada palabra.",
      ],
      ["Choose the word that fits the meaning.", "Elige la palabra que encaja con el significado."],
      ["Write a sentence with one.", "Escribe una oración con una."],
    ],
    bands: ["1", "2-3", "3-5", "6-8"],
  },
  combine: {
    slug: "combine",
    stage: "join",
    icon: "construction",
    title: ["Sentence Combining", "Combinar oraciones"],
    blurb: [
      "Make one smooth sentence from two or three short ones.",
      "Haz una oración fluida con dos o tres oraciones cortas.",
    ],
    how: [
      ["See short sentences join into one.", "Mira cómo oraciones cortas se unen en una."],
      ["Choose the sentence that joins the ideas best.", "Elige la oración que mejor une las ideas."],
      ["Join some sentences yourself.", "Une tú algunas oraciones."],
    ],
    bands: ["1", "2-3", "3-5", "6-8"],
  },
  transitions: {
    slug: "transitions",
    stage: "join",
    icon: "flag",
    title: ["Transition Words", "Palabras de transición"],
    blurb: [
      "Pick the word that tells your reader what comes next.",
      "Elige la palabra que le dice al lector lo que sigue.",
    ],
    how: [
      [
        "Learn words that show order, add an idea, show a difference or tell a result.",
        "Aprende palabras que muestran orden, añaden una idea, muestran una diferencia o dicen un resultado.",
      ],
      [
        "Fill each blank with the word that fits.",
        "Completa cada espacio con la palabra que encaja.",
      ],
      ["Use signal words in your own writing.", "Usa palabras señal en tu escritura."],
    ],
    bands: ["K", "1", "2-3", "3-5", "6-8"],
  },
  "paragraph-parts": {
    slug: "paragraph-parts",
    stage: "paragraphs",
    icon: "reading",
    title: ["Topic Sentence & Details", "Oración temática y detalles"],
    blurb: [
      "Find the topic sentence. Keep the details that fit. Take out the others.",
      "Encuentra la oración temática. Deja los detalles que van. Quita los demás.",
    ],
    how: [
      ["Learn the parts of a paragraph.", "Aprende las partes de un párrafo."],
      [
        "Pick the topic sentence and the details that fit.",
        "Elige la oración temática y los detalles que encajan.",
      ],
      ["Write a topic sentence and details.", "Escribe una oración temática y detalles."],
    ],
    bands: ["2-3", "3-5", "6-8"],
  },
  outline: {
    slug: "outline",
    stage: "paragraphs",
    icon: "evidence",
    title: ["Outline to Paragraph", "Del esquema al párrafo"],
    blurb: [
      "Put your notes in order to make an outline. Then use it to write a paragraph.",
      "Pon tus notas en orden para hacer un esquema. Luego úsalo para escribir un párrafo.",
    ],
    how: [
      [
        "Sort the notes. Find the topic sentence and the details.",
        "Clasifica las notas. Encuentra la oración temática y los detalles.",
      ],
      ["Put the outline in order.", "Pon el esquema en orden."],
      ["Write the paragraph from your outline.", "Escribe el párrafo desde tu esquema."],
    ],
    bands: ["2-3", "3-5", "6-8"],
  },
  summarize: {
    slug: "summarize",
    stage: "paragraphs",
    icon: "sparkle",
    title: ["Summary Sentence", "Oración resumen"],
    blurb: [
      "Say the big idea in one sentence. Tell who or what. Then tell what matters most.",
      "Di la idea principal en una oración. Di quién o qué. Luego di lo que más importa.",
    ],
    how: [
      [
        "Read a short text and find the big idea.",
        "Lee un texto corto y encuentra la idea principal.",
      ],
      [
        "Choose the best summary. Take out what does not fit.",
        "Elige el mejor resumen. Quita lo que no va.",
      ],
      ["Write your own one-sentence summary.", "Escribe tu propio resumen de una oración."],
    ],
    bands: ["1", "2-3", "3-5", "6-8"],
  },
  revise: {
    slug: "revise",
    stage: "paragraphs",
    icon: "retry",
    title: ["Revise & Upgrade", "Revisa y mejora"],
    blurb: [
      "Make a paragraph better. Use stronger sentences, signal words and details.",
      "Mejora un párrafo. Usa oraciones más fuertes, palabras señal y detalles.",
    ],
    how: [
      ["Read a draft. Find the part that is not clear or strong.", "Lee un borrador. Encuentra la parte que no es clara o fuerte."],
      ["Choose the change that makes it better.", "Elige el cambio que lo mejora."],
      ["Make a short draft better yourself.", "Mejora tú un borrador corto."],
    ],
    bands: ["2-3", "3-5", "6-8"],
  },
  thesis: {
    slug: "thesis",
    stage: "paragraphs",
    icon: "medal",
    title: ["Thesis & Conclusion", "Tesis y conclusión"],
    blurb: [
      "Say clearly what you think. At the end, say it again in new words.",
      "Di con claridad lo que piensas. Al final, dilo otra vez con palabras nuevas.",
    ],
    how: [
      [
        "Learn what a thesis claims and what a conclusion does.",
        "Aprende qué afirma una tesis y qué hace una conclusión.",
      ],
      [
        "Pick the strongest thesis and the conclusion that fits.",
        "Elige la tesis más fuerte y la conclusión que encaja.",
      ],
      ["Write a thesis and a closing sentence.", "Escribe una tesis y una oración final."],
    ],
    bands: ["3-5", "6-8"],
  },
};

export const STRATEGY_LIST = Object.values(STRATEGIES);
export const isStrategy = (slug) => Object.hasOwn(STRATEGIES, slug || "");
export const strategiesFor = (band) => STRATEGY_LIST.filter((s) => s.bands.includes(band));
export const SETS_PER_STRATEGY = 3;
/** Set ids are `<token>-<strategy>-<n>`, so the hub can read progress without loading any content. */
export const BAND_TOKEN = { K: "k", 1: "g1", "2-3": "g23", "3-5": "g35", "6-8": "g68" };
export const setIdFor = (band, slug, n) => `${BAND_TOKEN[band]}-${slug}-${n}`;

/** Every activity step the player shows, in order. The practice step holds one question at a time. */
export const TWR_STEPS = [
  ["Learn", "Aprende"],
  ["Practice", "Practica"],
  ["Write", "Escribe"],
  ["Finish", "Termina"],
];
