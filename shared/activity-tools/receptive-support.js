// Optional receptive-language supports. Only authored activity pictures and vocabulary enter this panel.
import { el } from "./dom.js";

export function supportPicture(picture) {
  const src = picture?.src;
  if (typeof src !== "string" || typeof picture.alt !== "string" || !picture.alt.trim())
    return null;
  // Local, authored illustrations only. Reject traversal, external hosts and active URL schemes.
  if (!/^(?:\/access-practice-lab\/)?pictures\/[a-zA-Z0-9_/-]+\.(?:svg|webp|png|jpg)$/.test(src))
    return null;
  return { src: src.startsWith("/") ? src : `/access-practice-lab/${src}`, alt: picture.alt };
}

export function supportPictures({ picture, words, tx }) {
  const image = supportPicture(picture);
  const seen = new Set();
  const cards = words.filter((w) => w.icon && !seen.has(w.term) && seen.add(w.term)).slice(0, 8);
  return el(
    "div",
    { class: "at-support" },
    el(
      "p",
      { class: "at-note" },
      tx(
        "Use the pictures to think about the words. Find your answer in what you hear or read.",
        "Usa las imágenes para pensar en las palabras. Busca tu respuesta en lo que escuchas o lees.",
      ),
    ),
    image
      ? el(
          "figure",
          { class: "at-context-picture" },
          el("img", { src: image.src, alt: image.alt, loading: "lazy", decoding: "async" }),
        )
      : null,
    cards.length
      ? el(
          "ul",
          { class: "at-pics", "aria-label": tx("Picture words", "Palabras con imágenes") },
          cards.map((w) =>
            el(
              "li",
              null,
              el("span", { "aria-hidden": "true" }, w.icon),
              el("b", { lang: "en" }, w.term),
              w.es ? el("small", { lang: "es" }, w.es) : null,
            ),
          ),
        )
      : null,
    image || cards.length
      ? el(
          "p",
          { class: "at-note" },
          tx(
            "Pick a picture. How does it connect to what you heard or read?",
            "Elige una imagen. ¿Cómo se relaciona con lo que escuchaste o leíste?",
          ),
        )
      : null,
  );
}

const KINDS = {
  sequence: [
    ["First", "Primero"],
    ["Next", "Después"],
    ["Last", "Al final"],
  ],
  cause: [
    ["Cause: what happened?", "Causa: ¿qué pasó?"],
    ["Effect: what changed?", "Efecto: ¿qué cambió?"],
  ],
  evidence: [
    ["My idea", "Mi idea"],
    ["A detail that supports it", "Un detalle que la apoya"],
  ],
  compare: [
    ["How is the first different?", "¿En qué se diferencia el primero?"],
    ["What they share", "Lo que tienen en común"],
    ["How is the second different?", "¿En qué se diferencia el segundo?"],
  ],
};
const NAMES = {
  sequence: ["Sequence", "Secuencia"],
  cause: ["Cause and effect", "Causa y efecto"],
  evidence: ["Idea and evidence", "Idea y evidencia"],
  compare: ["Compare and contrast", "Comparar y contrastar"],
};

// Students choose what is difficult, then try a short routine with their own text or audio.
// These checks are personal reminders and never contribute to an activity score.
const STRATEGIES = {
  word: {
    name: ["A word is unfamiliar", "No conozco una palabra"],
    steps: [
      ["Return to the sentence with the word.", "Vuelve a la oración donde aparece la palabra."],
      [
        "Look or listen for nearby clues. What might the word mean?",
        "Busca o escucha pistas cercanas. ¿Qué podría significar la palabra?",
      ],
      [
        "Try your meaning in the sentence. Ask for help if it still does not fit.",
        "Prueba tu significado en la oración. Pide ayuda si todavía no encaja.",
      ],
    ],
  },
  connection: {
    name: ["Two ideas are hard to connect", "No sé cómo se relacionan dos ideas"],
    steps: [
      [
        "Return to each idea. Say each one in your own words.",
        "Vuelve a cada idea. Expresa cada una con tus propias palabras.",
      ],
      [
        "Ask how they connect. Does one explain, cause, or contrast with the other?",
        "Pregunta cómo se relacionan. ¿Una explica, causa o contrasta con la otra?",
      ],
      [
        "Finish the thought: These ideas connect because…",
        "Completa la idea: Estas ideas se relacionan porque…",
      ],
    ],
  },
  main: {
    name: ["I lost the main idea", "Perdí la idea principal"],
    steps: [
      [
        "Return to the whole section. What is it mostly about?",
        "Vuelve a toda la sección. ¿De qué trata principalmente?",
      ],
      [
        "Choose a detail that helps explain the main idea.",
        "Elige un detalle que ayude a explicar la idea principal.",
      ],
      [
        "Say the main idea in one sentence. Check that the detail fits.",
        "Expresa la idea principal en una oración. Comprueba que el detalle encaje.",
      ],
    ],
  },
  place: {
    name: ["I lost my place", "Perdí el lugar"],
    steps: [
      ["Think of the last part you understood.", "Piensa en la última parte que entendiste."],
      [
        "Return to that part, then continue a little at a time.",
        "Vuelve a esa parte y continúa poco a poco.",
      ],
      [
        "Pause and explain what happened or what you learned.",
        "Haz una pausa y explica qué pasó o qué aprendiste.",
      ],
    ],
  },
};

export function createStrategies({ value, domain, tx, onChange, openTool, availableTools }) {
  let kind = Object.hasOwn(STRATEGIES, value?.kind) ? value.kind : "word";
  const checks = Object.fromEntries(
    Object.keys(STRATEGIES).map((k) => [
      k,
      Array.from({ length: 3 }, (_, i) => value?.checks?.[k]?.[i] === true),
    ]),
  );
  const select = el(
    "select",
    { class: "at-plan-select" },
    Object.entries(STRATEGIES).map(([id, s]) => el("option", { value: id }, tx(...s.name))),
  );
  select.value = kind;
  const steps = el("div", { class: "at-strategy-steps" });
  const save = () => onChange({ kind, checks });
  const paint = () => {
    steps.replaceChildren(
      ...STRATEGIES[kind].steps.map((label, i) => {
        const check = el("input", { type: "checkbox" });
        check.checked = checks[kind][i];
        check.addEventListener("change", () => {
          checks[kind][i] = check.checked;
          save();
        });
        return el("label", { class: "at-strategy-step" }, check, el("span", null, tx(...label)));
      }),
    );
  };
  select.addEventListener("change", () => {
    kind = select.value;
    paint();
    save();
  });
  paint();
  const reset = el(
    "button",
    {
      type: "button",
      class: "at-btn at-btn--text",
      onclick: () => {
        checks[kind].fill(false);
        paint();
        save();
        steps.querySelector("input")?.focus();
      },
    },
    tx("Uncheck these steps", "Desmarcar estos pasos"),
  );
  return el(
    "div",
    { class: "at-support" },
    el(
      "p",
      { class: "at-note" },
      domain === "Listening"
        ? tx(
            "Choose what feels difficult. Pause or replay the audio as you try the steps.",
            "Elige lo que te cuesta. Pausa o repite el audio mientras pruebas los pasos.",
          )
        : tx(
            "Choose what feels difficult. Reread the text as you try the steps.",
            "Elige lo que te cuesta. Vuelve a leer el texto mientras pruebas los pasos.",
          ),
    ),
    el(
      "label",
      { class: "at-plan-box" },
      el("b", null, tx("What would help?", "¿Qué te ayudaría?")),
      select,
    ),
    steps,
    reset,
    el(
      "div",
      { class: "at-line" },
      availableTools.includes("words")
        ? el(
            "button",
            { type: "button", class: "at-btn at-btn--text", onclick: () => openTool("words") },
            tx("Open words", "Abrir palabras"),
          )
        : null,
      availableTools.includes("plan")
        ? el(
            "button",
            { type: "button", class: "at-btn at-btn--text", onclick: () => openTool("plan") },
            tx("Open plan", "Abrir organizador"),
          )
        : null,
    ),
    el(
      "p",
      { class: "at-note" },
      tx(
        "Check a step when you try it. These checks are for you only.",
        "Marca un paso cuando lo pruebes. Estas marcas son solo para ti.",
      ),
    ),
  );
}

export function createPlan({ value, domain, tx, onChange }) {
  const initial = Object.hasOwn(KINDS, value?.kind) ? value.kind : "sequence";
  let kind = initial;
  const drafts = Object.fromEntries(
    Object.keys(KINDS).map((k) => [
      k,
      Array.from({ length: 3 }, (_, i) =>
        typeof value?.drafts?.[k]?.[i] === "string" ? value.drafts[k][i].slice(0, 1000) : "",
      ),
    ]),
  );
  const fields = el("div", { class: "at-plan-fields" });
  const select = el(
    "select",
    { class: "at-plan-select" },
    Object.entries(NAMES).map(([key, label]) => el("option", { value: key }, tx(...label))),
  );
  select.value = kind;
  const save = () => onChange({ kind, drafts });
  const paint = () => {
    fields.dataset.kind = kind;
    fields.replaceChildren(
      ...KINDS[kind].map((label, index) => {
        const area = el("textarea", {
          rows: "3",
          maxlength: "1000",
          dir: "auto",
          "data-nsr-ignore": true,
        });
        area.value = drafts[kind][index];
        area.addEventListener("input", () => {
          drafts[kind][index] = area.value;
          save();
        });
        return el("label", { class: "at-plan-box" }, el("b", null, tx(...label)), area);
      }),
    );
  };
  select.addEventListener("change", () => {
    kind = select.value;
    paint();
    save();
  });
  paint();
  return el(
    "div",
    { class: "at-support" },
    el(
      "p",
      { class: "at-note" },
      domain === "Listening"
        ? tx(
            "Listen once for the main idea. Replay for details. Use words or short notes in the boxes.",
            "Escucha una vez para captar la idea principal. Vuelve a escuchar para encontrar detalles. Usa palabras o notas cortas en los recuadros.",
          )
        : tx(
            "Read once for the main idea. Reread for details. Use words or short notes in the boxes.",
            "Lee una vez para captar la idea principal. Vuelve a leer para encontrar detalles. Usa palabras o notas cortas en los recuadros.",
          ),
    ),
    el(
      "label",
      { class: "at-plan-box" },
      el("b", null, tx("Choose a plan", "Elige un organizador")),
      select,
    ),
    fields,
    el(
      "p",
      { class: "at-note" },
      tx(
        "These are your practice notes. They are not submitted as your answer.",
        "Estas son tus notas de práctica. No se envían como tu respuesta.",
      ),
    ),
  );
}
