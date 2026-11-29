// Feature 3: TALK WORLDS — 10 Offline Spoken Conversation Scenes + Branching Engine + JSON Validator.
// 5 scenes for K–5, 5 scenes for 6–8. Each targets 1 Key Language Use and 1 WIDA standard.
// Supports voice (on-device recorder/WASM) or typed fallback, repair strategies, and an
// "Ayuda" sentence-frame ladder recorded in the Scaffold Dial event log.

const LINKING_WORDS =
  /\b(because|so|first|then|next|finally|however|also|although|therefore|since|for example)\b/i;

function mkScene(cfg) {
  return {
    ...cfg,
    needs_review: true,
    offlineReady: true,
    repairPrompts: [
      { en: "Can you say that again?", es: "¿Puedes decirlo otra vez?" },
      { en: "What do you mean?", es: "¿Qué quieres decir?" },
      {
        en: "Could you speak a little slower, please?",
        es: "¿Puedes hablar un poco más despacio, por favor?",
      },
    ],
  };
}

export const TALK_SCENES = Object.freeze([
  // ── K–5 Scenes (5) ─────────────────────────────────────────────────────────
  mkScene({
    id: "cafeteria-line",
    gradeBand: "K-5",
    pldLevel: 1,
    standard: "ELD-SI",
    klu: "Inform",
    skillId: "ELD-SI.INF.S.T1",
    titleEn: "Cafeteria Line",
    titleEs: "En la fila de la cafetería",
    character: "Ms. Rivera (Cafeteria Helper)",
    settingColor: "#e6f4f1",
    openingEn:
      "Hi there! Today we have chicken tacos, rice, and apple slices. What would you like for lunch?",
    openingEs:
      "¡Hola! Hoy tenemos tacos de pollo, arroz y rodajas de manzana. ¿Qué te gustaría almorzar?",
    slots: ["taco", "rice", "apple", "milk", "water", "lunch", "please", "want", "like"],
    minWordsDetailed: 5,
    followUpShortEn: "Tell me more! Which food and drink would you like?",
    followUpDetailedEn: "Great choice! Here is your tray. Would you like a napkin or a fork too?",
    closingEn: "You ordered politely and clearly! Enjoy your lunch.",
    closingEs: "¡Pediste tu almuerzo con claridad y cortesía!",
    frames: [
      {
        level: 5,
        en: "I would like ___, please. (Quisiera ___, por favor.)",
        es: "Quisiera ___, por favor.",
      },
      { level: 4, en: "May I have ___ and ___?", es: "¿Me puede dar ___ y ___?" },
      {
        level: 3,
        en: "Keywords: tacos, rice, apple, please",
        es: "Palabras clave: tacos, arroz, manzana",
      },
    ],
  }),
  mkScene({
    id: "library-desk",
    gradeBand: "K-5",
    pldLevel: 2,
    standard: "ELD-LA",
    klu: "Inform",
    skillId: "ELD-LA.INF.S.T2",
    titleEn: "Library Desk",
    titleEs: "En el mostrador de la biblioteca",
    character: "Mr. Chen (Librarian)",
    settingColor: "#dbeafe",
    openingEn: "Welcome to the library! What kind of book are you looking for today?",
    openingEs: "¡Bienvenido a la biblioteca! ¿Qué tipo de libro buscas hoy?",
    slots: ["book", "animal", "space", "story", "soccer", "science", "read", "about", "because"],
    minWordsDetailed: 7,
    followUpShortEn: "Tell me more! What topic or story do you want to read about?",
    followUpDetailedEn: "Ooh, I know the exact shelf for that! Why do you want to read about it?",
    closingEn: "Awesome! You explained what you were looking for and found a great book.",
    closingEs: "¡Excelente! Explicaste bien lo que buscabas.",
    frames: [
      {
        level: 5,
        en: "I am looking for a book about ___ because ___. (Busco un libro sobre ___ porque ___.)",
        es: "Busco un libro sobre ___ porque ___.",
      },
      { level: 4, en: "Do you have a book about ___?", es: "¿Tiene un libro sobre ___?" },
      {
        level: 3,
        en: "Keywords: animals, planets, story, check out",
        es: "Palabras clave: animales, planetas, historia",
      },
    ],
  }),
  mkScene({
    id: "bus-stop",
    gradeBand: "K-5",
    pldLevel: 2,
    standard: "ELD-SS",
    klu: "Explain",
    skillId: "ELD-SS.EXP.S.T2",
    titleEn: "Morning Bus Stop",
    titleEs: "En la parada del autobús",
    character: "Mateo (Classmate)",
    settingColor: "#fef3c7",
    openingEn: "Hey! I'm new to this neighborhood. How do we know when Bus 14 is coming?",
    openingEs: "¡Hola! Soy nuevo en este vecindario. ¿Cómo sabemos cuándo viene el autobús 14?",
    slots: ["bus", "corner", "sign", "wait", "street", "first", "then", "number", "stop"],
    minWordsDetailed: 7,
    followUpShortEn: "Tell me more! Where should I wait and what should I look for?",
    followUpDetailedEn:
      "That helps so much! Wait — what did you mean about the sign? Can you add one more detail?",
    closingEn: "Thanks for explaining the routine step by step!",
    closingEs: "¡Gracias por explicar la rutina paso a paso!",
    frames: [
      {
        level: 5,
        en: "First, wait near ___. Then look for ___. (Primero espera cerca de ___. Luego busca ___.)",
        es: "Primero espera cerca de ___. Luego busca ___.",
      },
      { level: 4, en: "You can tell because ___.", es: "Puedes saberlo porque ___." },
      {
        level: 3,
        en: "Keywords: first, then, corner, number 14",
        es: "Palabras clave: primero, luego, esquina",
      },
    ],
  }),
  mkScene({
    id: "nurses-office",
    gradeBand: "K-5",
    pldLevel: 2,
    standard: "ELD-SI",
    klu: "Narrate",
    skillId: "ELD-SI.NAR.S.T2",
    titleEn: "Nurse's Office",
    titleEs: "En la enfermería",
    character: "Nurse Patel",
    settingColor: "#ffe4e6",
    openingEn: "Come sit down, friend. Tell me what happened and how you are feeling.",
    openingEs: "Siéntate por favor. Cuéntame qué pasó y cómo te sientes.",
    slots: ["fell", "hurt", "head", "knee", "stomach", "recess", "running", "ice", "feel", "when"],
    minWordsDetailed: 7,
    followUpShortEn: "Tell me more! Where does it hurt and when did it start?",
    followUpDetailedEn:
      "I understand. Let's put a cool pack on it. Did anything else happen right after?",
    closingEn: "You described what happened clearly so Nurse Patel could help right away!",
    closingEs: "¡Describiste claramente lo que pasó para recibir ayuda!",
    frames: [
      {
        level: 5,
        en: "I was ___ when I ___. My ___ hurts. (Estaba ___ cuando ___. Me duele ___.)",
        es: "Estaba ___ cuando ___. Me duele ___.",
      },
      { level: 4, en: "It started when ___.", es: "Empezó cuando ___." },
      {
        level: 3,
        en: "Keywords: recess, fell, knee, stomach, ice",
        es: "Palabras clave: recreo, caí, rodilla, hielo",
      },
    ],
  }),
  mkScene({
    id: "playground-disagreement",
    gradeBand: "K-5",
    pldLevel: 3,
    standard: "ELD-SI",
    klu: "Argue",
    skillId: "ELD-SI.ARG.S.T2",
    titleEn: "Playground Disagreement",
    titleEs: "Desacuerdo en el recreo",
    character: "Sam (Teammate)",
    settingColor: "#d1fae5",
    openingEn:
      "Wait, I think we should play kickball instead of soccer today! What do you think is fair?",
    openingEs:
      "Espera, ¡creo que deberíamos jugar kickball en vez de fútbol hoy! ¿Qué te parece justo?",
    slots: ["think", "fair", "turn", "because", "soccer", "kickball", "agree", "both", "half"],
    minWordsDetailed: 8,
    followUpShortEn: "Tell me more! Why do you think your idea is fair for everyone?",
    followUpDetailedEn:
      "Good point! I hear your reason. How could we make sure everyone gets a turn?",
    closingEn: "You shared your opinion kindly and gave a strong reason!",
    closingEs: "¡Compartiste tu opinión con respeto y diste una buena razón!",
    frames: [
      {
        level: 5,
        en: "I think we should ___ because ___. (Creo que deberíamos ___ porque ___.)",
        es: "Creo que deberíamos ___ porque ___.",
      },
      { level: 4, en: "A fair plan is ___ so that ___.", es: "Un plan justo es ___ para que ___." },
      {
        level: 3,
        en: "Keywords: fair, because, take turns, both",
        es: "Palabras clave: justo, porque, turnos",
      },
    ],
  }),

  // ── 6–8 Scenes (5) ─────────────────────────────────────────────────────────
  mkScene({
    id: "science-lab-partner",
    gradeBand: "6-8",
    pldLevel: 3,
    standard: "ELD-SC",
    klu: "Explain",
    skillId: "ELD-SC.EXP.S.T3",
    titleEn: "Science Lab Partner",
    titleEs: "Compañero del laboratorio de ciencias",
    character: "Sofia (Lab Partner)",
    settingColor: "#fef3c7",
    openingEn:
      "Look at the beaker — the ice melted twice as fast near the lamp! How should we explain why in our lab report?",
    openingEs:
      "Mira el vaso — ¡el hielo se derritió el doble de rápido cerca de la lámpara! ¿Cómo lo explicamos en el informe?",
    slots: [
      "heat",
      "energy",
      "lamp",
      "temperature",
      "melt",
      "faster",
      "because",
      "solid",
      "liquid",
    ],
    minWordsDetailed: 10,
    followUpShortEn: "Tell me more! How did the lamp's thermal energy change the ice?",
    followUpDetailedEn:
      "Nice scientific explanation! What evidence from our data table should we add next?",
    closingEn: "Strong cause-and-effect science talk with clear academic vocabulary!",
    closingEs: "¡Excelente explicación científica de causa y efecto!",
    frames: [
      {
        level: 5,
        en: "The ice melted faster because the lamp increased ___. As a result, ___. (El hielo se derritió más rápido porque ___.)",
        es: "El hielo se derritió más rápido porque ___.",
      },
      {
        level: 4,
        en: "When thermal energy increases, ___.",
        es: "Cuando aumenta la energía térmica, ___.",
      },
      {
        level: 3,
        en: "Keywords: thermal energy, temperature, evidence, because",
        es: "Palabras clave: energía térmica, temperatura",
      },
    ],
  }),
  mkScene({
    id: "group-project",
    gradeBand: "6-8",
    pldLevel: 4,
    standard: "ELD-MA",
    klu: "Argue",
    skillId: "ELD-MA.ARG.S.T3",
    titleEn: "Math Group Project",
    titleEs: "Proyecto de matemáticas en grupo",
    character: "Diego (Group Member)",
    settingColor: "#d1fae5",
    openingEn:
      "We need to present our survey results. I want a pie chart, but Ava wants a bar graph. Which model should we choose and why?",
    openingEs:
      "Debemos presentar los resultados de la encuesta. Yo quiero gráfica circular y Ava de barras. ¿Cuál elegimos y por qué?",
    slots: [
      "graph",
      "chart",
      "compare",
      "data",
      "percent",
      "easier",
      "because",
      "evidence",
      "bar",
      "pie",
    ],
    minWordsDetailed: 11,
    followUpShortEn: "Tell me more! Compare both graphs and give a mathematical reason.",
    followUpDetailedEn:
      "I hadn't thought of that! How would you answer Ava if she says the other chart is clearer?",
    closingEn:
      "You defended a mathematical choice with clear reasoning and respected another viewpoint!",
    closingEs: "¡Defendiste una elección matemática con razonamiento claro!",
    frames: [
      {
        level: 5,
        en: "I recommend a ___ because it helps us compare ___. However, ___. (Recomiendo ___ porque ___.)",
        es: "Recomiendo ___ porque ___.",
      },
      {
        level: 4,
        en: "The evidence shows ___ is clearer when ___.",
        es: "La evidencia muestra que ___ es más claro cuando ___.",
      },
      {
        level: 3,
        en: "Keywords: compare, data, clearer, however, because",
        es: "Palabras clave: comparar, datos, sin embargo",
      },
    ],
  }),
  mkScene({
    id: "neighborhood-store",
    gradeBand: "6-8",
    pldLevel: 3,
    standard: "ELD-MA",
    klu: "Inform",
    skillId: "ELD-MA.INF.S.T3",
    titleEn: "Neighborhood Market",
    titleEs: "En la tienda del vecindario",
    character: "Mr. Morales (Store Owner)",
    settingColor: "#e6f4f1",
    openingEn:
      "Welcome! Our club supplies are on sale: notebooks are 3 for $6 or $2.25 each. What do you need and which deal works better for your budget?",
    openingEs:
      "¡Bienvenido! Los cuadernos están a 3 por $6 o $2.25 cada uno. ¿Qué necesitas y qué oferta conviene más a tu presupuesto?",
    slots: [
      "notebook",
      "price",
      "each",
      "dollar",
      "better",
      "deal",
      "unit",
      "save",
      "because",
      "budget",
    ],
    minWordsDetailed: 10,
    followUpShortEn: "Tell me more! Compare the unit price so I know which bundle to pack.",
    followUpDetailedEn:
      "Smart calculation! You compared the unit rate accurately. Anything else on your club list?",
    closingEn: "Clear real-world math communication!",
    closingEs: "¡Comunicación matemática muy clara para la vida real!",
    frames: [
      {
        level: 5,
        en: "The 3-for-$6 deal is better because each notebook costs ___. (La oferta de 3 por $6 conviene más porque cada uno cuesta ___.)",
        es: "La oferta conviene más porque cada uno cuesta ___.",
      },
      {
        level: 4,
        en: "Comparing the unit price, we save ___.",
        es: "Comparando el precio unitario, ahorramos ___.",
      },
      {
        level: 3,
        en: "Keywords: unit price, save, budget, because",
        es: "Palabras clave: precio unitario, ahorrar",
      },
    ],
  }),
  mkScene({
    id: "history-debate",
    gradeBand: "6-8",
    pldLevel: 4,
    standard: "ELD-SS",
    klu: "Argue",
    skillId: "ELD-SS.ARG.S.T4",
    titleEn: "Community History Seminar",
    titleEs: "Seminario de historia comunitaria",
    character: "Luna (Discussion Leader)",
    settingColor: "#dbeafe",
    openingEn:
      "Our city can restore the old train depot as a museum or turn it into a youth science center. What is your claim and what evidence supports it?",
    openingEs:
      "La ciudad puede restaurar la antigua estación como museo o crear un centro juvenil de ciencias. ¿Cuál es tu postura y qué evidencia la apoya?",
    slots: [
      "claim",
      "community",
      "museum",
      "science",
      "history",
      "students",
      "because",
      "evidence",
      "however",
    ],
    minWordsDetailed: 12,
    followUpShortEn:
      "Tell me more! Add one piece of community evidence and connect it with 'because' or 'however'.",
    followUpDetailedEn:
      "Compelling argument! Could you also address one concern from someone who chose the other option?",
    closingEn: "Well-structured academic argument with evidence and counterclaim awareness!",
    closingEs: "¡Argumento académico bien estructurado con evidencia!",
    frames: [
      {
        level: 5,
        en: "My claim is that the city should ___ because ___. Although some people prefer ___, ___. (Mi postura es que ___.)",
        es: "Mi postura es que la ciudad debe ___ porque ___.",
      },
      {
        level: 4,
        en: "One reason this benefits the community is ___.",
        es: "Una razón por la que beneficia a la comunidad es ___.",
      },
      {
        level: 3,
        en: "Keywords: claim, evidence, community, although, however",
        es: "Palabras clave: afirmación, evidencia, aunque",
      },
    ],
  }),
  mkScene({
    id: "book-club-retell",
    gradeBand: "6-8",
    pldLevel: 4,
    standard: "ELD-LA",
    klu: "Narrate",
    skillId: "ELD-LA.NAR.S.T4",
    titleEn: "Book Club Retell",
    titleEs: "Club de lectura",
    character: "Maya (Book Club Partner)",
    settingColor: "#ffe4e6",
    openingEn:
      "I missed Chapter 4! Can you narrate what happened to the main character and how they changed?",
    openingEs:
      "¡Me perdí el capítulo 4! ¿Puedes narrar qué le pasó al personaje principal y cómo cambió?",
    slots: [
      "first",
      "then",
      "character",
      "decided",
      "realized",
      "finally",
      "changed",
      "because",
      "challenge",
    ],
    minWordsDetailed: 12,
    followUpShortEn:
      "Tell me more! Use time words like 'first', 'then', and 'finally' to connect the events.",
    followUpDetailedEn:
      "Oh, what a turning point! Why do you think the character made that choice at the end?",
    closingEn: "Vivid narrative retell with clear transitions and character insight!",
    closingEs: "¡Narración muy clara con transiciones y análisis del personaje!",
    frames: [
      {
        level: 5,
        en: "First, the character ___. Then, ___. Finally, they realized ___. (Primero ___. Luego ___. Al final ___.)",
        es: "Primero ___. Luego ___. Al final se dio cuenta de ___.",
      },
      {
        level: 4,
        en: "At the turning point, ___ changed because ___.",
        es: "En el punto de giro, ___ cambió porque ___.",
      },
      {
        level: 3,
        en: "Keywords: first, then, finally, turning point, realized",
        es: "Palabras clave: primero, luego, al final",
      },
    ],
  }),
]);

/**
 * Rule-based intent & quality evaluator (zero external embeddings or cloud calls).
 * Branches into:
 *   - "repair": student asked for clarification or response was empty/unclear
 *   - "short": answered briefly -> character asks "Tell me more"
 *   - "detailed": hits topic slots + detail/linking words -> character builds on it
 */
export function evaluateTalkTurn(scene, transcript) {
  const clean = String(transcript || "").trim();
  const words = clean.toLowerCase().match(/[a-z0-9']+/g) || [];
  if (!words.length) {
    return {
      branch: "repair",
      replyEn:
        "I didn't catch that yet — try saying or typing a few words, or tap Ayuda for a frame!",
      replyEs: "Todavía no lo escuché — intenta decir o escribir unas palabras, o toca Ayuda.",
      matchedSlots: [],
      hasLinkingWord: false,
      wordCount: 0,
      success: false,
    };
  }
  if (/\b(say that again|what do you mean|repeat|slower|don'?t understand)\b/i.test(clean)) {
    return {
      branch: "repair",
      replyEn: `Of course! Let me say it another way: ${scene.openingEn}`,
      replyEs: `¡Claro! Te lo digo de otra manera: ${scene.openingEs}`,
      matchedSlots: [],
      hasLinkingWord: false,
      wordCount: words.length,
      usedRepairStrategy: true,
      success: true,
    };
  }

  const matchedSlots = (scene.slots || []).filter((slot) => words.includes(slot.toLowerCase()));
  const hasLinkingWord = LINKING_WORDS.test(clean);
  const detailed =
    words.length >= (scene.minWordsDetailed || 6) &&
    (matchedSlots.length >= 2 || (matchedSlots.length >= 1 && hasLinkingWord));

  if (detailed) {
    return {
      branch: "detailed",
      replyEn: scene.followUpDetailedEn,
      replyEs: scene.closingEs,
      matchedSlots,
      hasLinkingWord,
      wordCount: words.length,
      success: true,
    };
  }
  return {
    branch: "short",
    replyEn: scene.followUpShortEn,
    replyEs: "¡Cuéntame más! Agrega un detalle.",
    matchedSlots,
    hasLinkingWord,
    wordCount: words.length,
    success: matchedSlots.length >= 1,
  };
}

/**
 * Authoring JSON validator so educators/authors can add scenes without writing code.
 */
export function validateTalkScene(scene) {
  const errors = [];
  const required = [
    "id",
    "gradeBand",
    "pldLevel",
    "standard",
    "klu",
    "skillId",
    "titleEn",
    "titleEs",
    "character",
    "openingEn",
    "openingEs",
    "followUpShortEn",
    "followUpDetailedEn",
    "closingEn",
  ];
  for (const k of required) {
    if (!scene?.[k]) errors.push(`missing required field: ${k}`);
  }
  if (!["K-5", "6-8"].includes(scene?.gradeBand)) errors.push("gradeBand must be K-5 or 6-8");
  if (!["Narrate", "Inform", "Explain", "Argue"].includes(scene?.klu))
    errors.push("invalid Key Language Use");
  if (!Array.isArray(scene?.slots) || scene.slots.length < 3)
    errors.push("slots must have at least 3 keywords");
  if (!Array.isArray(scene?.frames) || scene.frames.length < 2)
    errors.push("frames must have at least 2 ladder levels");
  return { ok: errors.length === 0, errors };
}
