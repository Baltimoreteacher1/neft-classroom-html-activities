// Original Case File language cases (written for this site; no published text or art). Practice material, not an official
// WIDA item. Key Language Use: Explain (claim, evidence, reasoning). Three support levels keep the same thinking
// and change only the language: words, sentence frames, a full written explanation.
// Pure data; tools/casefile-scenes.test.mjs checks that both languages are complete and every clue has a role.

const p = (en, es) => ({ en, es });

export const LEVELS = [
  { id: 1, name: p("Words and pictures", "Palabras e imágenes") },
  { id: 2, name: p("Sentence frames", "Marcos de oraciones") },
  { id: 3, name: p("Full explanation", "Explicación completa") },
];

export const CASES = {
  "wilted-plant": {
    id: "wilted-plant",
    use: "Explain",
    title: p("The Wilted Plant", "La planta marchita"),
    question: p("Why did the plant wilt?", "¿Por qué se marchitó la planta?"),
    claim: p("The plant wilted because it did not get water.", "La planta se marchitó porque no recibió agua."),
    // role: supports (direct evidence) | context (helps the reasoning) | unrelated (about something else)
    clues: [
      { id: "soil", pic: "soil", role: "supports", word: p("dry soil", "tierra seca"), sentence: p("The soil in the pot is dry and cracked.", "La tierra de la maceta está seca y agrietada."), link: p("Dry soil means no water reached the roots.", "La tierra seca significa que no llegó agua a las raíces.") },
      { id: "can", pic: "can", role: "supports", word: p("empty can", "regadera vacía"), sentence: p("The watering can is empty and has dust inside.", "La regadera está vacía y tiene polvo por dentro."), link: p("An empty, dusty can means nobody used it to water.", "Una regadera vacía y con polvo significa que nadie la usó para regar.") },
      { id: "sun", pic: "sun", role: "context", word: p("sunny window", "ventana soleada"), sentence: p("The pot sits in a sunny window.", "La maceta está en una ventana soleada."), link: p("Sun dries soil faster, so a plant with no water wilts sooner.", "El sol seca la tierra más rápido, así que una planta sin agua se marchita antes.") },
      { id: "sign", pic: "sign", role: "unrelated", word: p("blue sign", "letrero azul"), sentence: p("The classroom door has a blue sign.", "La puerta del salón tiene un letrero azul."), link: p("The sign is about the door, not about the plant.", "El letrero es de la puerta, no de la planta.") },
    ],
    // "Say it" step, by level. Level 3 is free writing: the student checks their own work; nothing scores the language.
    say: {
      1: { frame: p("The plant wilted because", "La planta se marchitó porque"), options: [{ t: p("it did not get water", "no recibió agua"), ok: true }, { t: p("the sign is blue", "el letrero es azul"), ok: false }, { t: p("the door is open", "la puerta está abierta"), ok: false }] },
      2: { frame: p("The clue", "La pista"), tail: p("shows the plant had no water.", "muestra que la planta no tuvo agua."), options: [{ t: p("dry soil", "tierra seca"), ok: true }, { t: p("empty can", "regadera vacía"), ok: true }, { t: p("blue sign", "letrero azul"), ok: false }] },
      3: { prompt: p("Write 2 or 3 sentences that answer the question. Use a clue and explain how it connects.", "Escribe 2 o 3 oraciones que respondan la pregunta. Usa una pista y explica cómo se conecta."), checks: [p("I made a claim.", "Hice una afirmación."), p("I used a clue as evidence.", "Usé una pista como evidencia."), p("I explained how the clue connects.", "Expliqué cómo se conecta la pista.")] },
    },
    done: p("Case closed. You used a clue to explain why. Try it with fewer supports.", "Caso cerrado. Usaste una pista para explicar por qué. Inténtalo con menos apoyos."),
  },
};

export const CASE_IDS = Object.keys(CASES);
