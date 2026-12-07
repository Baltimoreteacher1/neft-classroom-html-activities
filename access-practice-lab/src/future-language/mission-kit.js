// Future Language Lab — small builders for mission data. They return plain objects in exactly the shape
// schema.js validates, so the world-simulation missions read as content instead of nested braces.

export const b = (en, es) => ({ en, es });

export const vocab = (word, aliases, def, example, cognate) => ({
  word,
  aliases,
  def: b(...def),
  example: b(...example),
  cognate,
});

/** A scored content concept. Every field the action engine and the world renderers read is required. */
export const concept = (
  id,
  label,
  keywords,
  worldEffect,
  characterReaction,
  concernPrompt,
  hint,
) => ({
  id,
  label: b(...label),
  keywords,
  worldEffect: b(...worldEffect),
  characterReaction: b(...characterReaction),
  concernPrompt: b(...concernPrompt),
  hint: b(...hint),
});

export const feature = (id, label, markers, modelCue) => ({
  id,
  label: b(...label),
  markers,
  modelCue: b(...modelCue),
});

export const misconception = (id, label, triggers, counter, repair) => ({
  id,
  label: b(...label),
  triggers,
  modelCounterEvidence: b(...counter),
  repairPrompt: b(...repair),
});

export const SEQUENCE_WORDS = feature(
  "sequence",
  [
    "Sequence words (first, next, then, finally)",
    "Palabras de secuencia (first, next, then, finally)",
  ],
  ["first", "next", "then", "after that", "finally", "last", "second", "third", "before", "after"],
  [
    "Put your steps in order with First, Next, Then, Finally.",
    "Ordena tus pasos con First, Next, Then, Finally.",
  ],
);

export const CAUSE_WORDS = feature(
  "causal",
  ["Cause-and-effect words (because, so)", "Palabras de causa y efecto (because, so)"],
  ["because", "so", "since", "therefore", "as a result", "causes", "which means", "that is why"],
  [
    "Connect the cause to the effect with 'because' or 'so'.",
    "Conecta la causa con el efecto usando 'because' o 'so'.",
  ],
);

export const REBUTTAL_MARKERS = [
  "however",
  "although",
  "even though",
  "on the other hand",
  "some people",
  "critics",
  "admittedly",
  "while it is true",
];

export const PROVENANCE = Object.freeze({
  author: "Future Language Lab Curriculum Team",
  standardSource: "WIDA 2020 ELD Standards",
  spanishStatus: "needs_review",
});

export const ARGUE_WORDS = feature(
  "argue",
  [
    "Opinion + evidence words (should, because, the evidence)",
    "Palabras de opinión y evidencia (should, because, the evidence)",
  ],
  ["should", "i think", "the evidence", "this shows", "for example", "because"],
  [
    "Say your choice with 'should', then add 'because' and one fact from a card.",
    "Di tu elección con 'should' y agrega 'because' con un dato de una tarjeta.",
  ],
);

/** Claim / evidence / exact-detail concepts shared by the Argue missions. */
export const evidenceConcepts = (claimWords, evidenceWords, numberWords) => [
  concept(
    "claim",
    ["A clear choice", "Una elección clara"],
    claimWords,
    ["Your choice lights up on the claim board.", "Tu elección se enciende en el tablero."],
    ["Okay, I know what you choose.", "Bien, ya sé qué eliges."],
    ["Which choice do you pick? Name it.", "¿Qué opción eliges? Nómbrala."],
    ["Start with: We should ...", "Empieza con: We should ..."],
  ),
  concept(
    "evidence",
    ["Evidence from a card", "Evidencia de una tarjeta"],
    evidenceWords,
    ["Your evidence card drops onto the balance.", "Tu tarjeta de evidencia cae en la balanza."],
    ["That fact helps me believe you.", "Ese dato me ayuda a creerte."],
    [
      "What fact from the evidence cards supports your choice?",
      "¿Qué dato de las tarjetas apoya tu elección?",
    ],
    [
      "Open the evidence cards. Pick one fact that helps your choice.",
      "Abre las tarjetas. Elige un dato que ayude a tu elección.",
    ],
  ),
  concept(
    "detail",
    ["A number or exact detail", "Un número o detalle exacto"],
    numberWords,
    [
      "The exact detail makes your side of the balance heavier.",
      "El detalle exacto hace más pesado tu lado de la balanza.",
    ],
    ["A number! Now I can check it.", "¡Un número! Ahora puedo comprobarlo."],
    [
      "Can you add the exact number or detail from the card?",
      "¿Puedes agregar el número o detalle exacto de la tarjeta?",
    ],
    [
      "Copy one number from the card into your sentence.",
      "Copia un número de la tarjeta en tu oración.",
    ],
  ),
];
