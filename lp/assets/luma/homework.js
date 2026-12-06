// Luma Homework helper: a family pastes (or types) the directions from their child's homework, and Luma marks the
// direction words ("compare", "explain", "estimate"...) and says, in plain words and in their language, what the
// task is asking the child to do, with a sentence starter the child can use. It explains the directions; it never
// does the homework or gives answers. The text stays on this device and is not saved.
// ctx: { lang, mode, stage, say, speakEn, canSpeakEn, onExit }
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { el, put, t } from "./ui.js";

/**
 * Direction words: { id, forms:[lower-case words and phrases found in directions], en/es: what it means,
 * do:{en,es}: what the child does, start: a sentence starter in English for the child }.
 */
export const DIRECTIONS = [
  {
    id: "compare",
    forms: ["compare", "comparing"],
    en: "Tell how two things are the same.",
    es: "Comparar: decir en qué se parecen dos cosas.",
    do: {
      en: "Find what is alike, and also what is different.",
      es: "Buscar en qué se parecen, y también en qué son diferentes.",
    },
    start: "They are alike because...",
  },
  {
    id: "contrast",
    forms: ["contrast", "contrasting"],
    en: "Tell how two things are different.",
    es: "Contrastar: decir en qué son diferentes dos cosas.",
    do: { en: "Name the differences, one by one.", es: "Nombrar las diferencias, una por una." },
    start: "One difference is...",
  },
  {
    id: "explain",
    forms: ["explain", "explanation"],
    en: "Tell how or why, with details.",
    es: "Explicar: decir cómo o por qué, con detalles.",
    do: {
      en: "Say what happened and why, so someone else understands.",
      es: "Decir qué pasó y por qué, para que otra persona entienda.",
    },
    start: "This happens because...",
  },
  {
    id: "describe",
    forms: ["describe", "description"],
    en: "Tell what something is like.",
    es: "Describir: decir cómo es algo.",
    do: {
      en: "Use details: how it looks, sounds, feels, or what it does.",
      es: "Usar detalles: cómo se ve, cómo suena, cómo se siente o qué hace.",
    },
    start: "It is ... and it has...",
  },
  {
    id: "summarize",
    forms: ["summarize", "summary", "sum up"],
    en: "Tell only the most important parts, in a few sentences.",
    es: "Resumir: decir solo las partes más importantes, en pocas oraciones.",
    do: {
      en: "Leave out small details. Keep the main idea.",
      es: "Dejar fuera los detalles pequeños. Quedarse con la idea principal.",
    },
    start: "This text is mostly about...",
  },
  {
    id: "main-idea",
    forms: ["main idea", "central idea"],
    en: "What the text is mostly about.",
    es: "Idea principal: de qué se trata el texto más que nada.",
    do: {
      en: "Say the one big idea all the details are about.",
      es: "Decir la idea grande de la que hablan todos los detalles.",
    },
    start: "The main idea is...",
  },
  {
    id: "evidence",
    forms: [
      "evidence",
      "text evidence",
      "cite",
      "support your answer",
      "use details from the text",
    ],
    en: "Words from the text that prove your answer.",
    es: "Evidencia: palabras del texto que prueban la respuesta.",
    do: {
      en: "Find a sentence in the text and copy or point to it.",
      es: "Buscar una oración en el texto y copiarla o señalarla.",
    },
    start: "The text says...",
  },
  {
    id: "infer",
    forms: ["infer", "inference"],
    en: "Figure something out from clues, when the text doesn't say it.",
    es: "Inferir: descubrir algo con pistas, cuando el texto no lo dice.",
    do: {
      en: "Use clues from the text plus what you already know.",
      es: "Usar pistas del texto y lo que ya sabe.",
    },
    start: "I think ... because the text says...",
  },
  {
    id: "predict",
    forms: ["predict", "prediction"],
    en: "Guess what will happen next, using clues.",
    es: "Predecir: adivinar qué va a pasar, usando pistas.",
    do: {
      en: "Say what will happen and which clue made you think so.",
      es: "Decir qué va a pasar y qué pista le hizo pensarlo.",
    },
    start: "I predict ... because...",
  },
  {
    id: "justify",
    forms: ["justify", "prove", "defend"],
    en: "Give reasons that show your answer is right.",
    es: "Justificar: dar razones que muestran que la respuesta es correcta.",
    do: {
      en: "Say your answer, then 'because' and your reasons.",
      es: "Decir la respuesta, luego 'porque' y las razones.",
    },
    start: "My answer is right because...",
  },
  {
    id: "analyze",
    forms: ["analyze", "analyse", "analysis"],
    en: "Look closely at the parts and how they work together.",
    es: "Analizar: mirar con cuidado las partes y cómo funcionan juntas.",
    do: {
      en: "Break it into parts and say what each part does.",
      es: "Separarlo en partes y decir qué hace cada parte.",
    },
    start: "This part shows...",
  },
  {
    id: "evaluate",
    forms: ["evaluate", "critique"],
    en: "Decide how good or useful something is, and say why.",
    es: "Evaluar: decidir qué tan bueno o útil es algo, y decir por qué.",
    do: { en: "Give an opinion with reasons.", es: "Dar una opinión con razones." },
    start: "I think it works well because...",
  },
  {
    id: "identify",
    forms: ["identify", "list", "label"],
    en: "Find and name it.",
    es: "Identificar: encontrarlo y decir su nombre.",
    do: {
      en: "Point to it or write its name. Short answers are fine.",
      es: "Señalarlo o escribir su nombre. Las respuestas cortas están bien.",
    },
    start: "It is...",
  },
  {
    id: "sequence",
    forms: ["sequence", "in order", "put in order", "first, next"],
    en: "Put things in the order they happen.",
    es: "Secuencia: poner las cosas en el orden en que pasan.",
    do: { en: "Use first, next, then, last.", es: "Usar primero, después, luego, al final." },
    start: "First..., then..., last...",
  },
  {
    id: "cause-effect",
    forms: ["cause and effect", "cause", "effect"],
    en: "What made something happen (cause), and what happened (effect).",
    es: "Causa y efecto: lo que hizo que algo pasara (causa) y lo que pasó (efecto).",
    do: {
      en: "Find the 'why' and the 'what happened'.",
      es: "Buscar el 'por qué' y el 'qué pasó'.",
    },
    start: "Because ..., ... happened.",
  },
  {
    id: "opinion",
    forms: ["opinion", "argue", "argument", "persuade", "claim"],
    en: "Say what you think and try to convince someone.",
    es: "Opinión o argumento: decir lo que piensa y tratar de convencer.",
    do: {
      en: "Give your opinion and at least two reasons.",
      es: "Dar su opinión y al menos dos razones.",
    },
    start: "I believe ... because...",
  },
  {
    id: "estimate",
    forms: ["estimate", "about how many", "about how much"],
    en: "A close guess, not the exact answer.",
    es: "Estimar: un cálculo aproximado, no la respuesta exacta.",
    do: {
      en: "Round the numbers first, then find a close answer.",
      es: "Redondear los números primero y luego buscar una respuesta cercana.",
    },
    start: "It is about...",
  },
  {
    id: "round",
    forms: ["round", "rounding", "nearest ten", "nearest hundred"],
    en: "Change a number to a nearby easier number.",
    es: "Redondear: cambiar un número por uno cercano más fácil.",
    do: {
      en: "Look at the next digit: 5 or more goes up, 4 or less stays.",
      es: "Mire el siguiente dígito: 5 o más sube, 4 o menos se queda.",
    },
    start: "It rounds to...",
  },
  {
    id: "solve",
    forms: ["solve", "find the value", "calculate", "compute"],
    en: "Find the answer to the problem.",
    es: "Resolver o calcular: encontrar la respuesta del problema.",
    do: { en: "Do the math, step by step.", es: "Hacer la cuenta, paso por paso." },
    start: "First I..., then I...",
  },
  {
    id: "show-work",
    forms: ["show your work", "show your thinking", "show how you know"],
    en: "Write or draw every step, not just the answer.",
    es: "Mostrar el trabajo: escribir o dibujar cada paso, no solo la respuesta.",
    do: {
      en: "The teacher wants to see how you got the answer.",
      es: "El maestro quiere ver cómo llegó a la respuesta.",
    },
    start: "Step 1: ...",
  },
  {
    id: "model",
    forms: ["model", "draw a model", "use a model", "number line", "diagram"],
    en: "A drawing that shows the math.",
    es: "Modelo: un dibujo que muestra las matemáticas.",
    do: {
      en: "Draw boxes, groups, a number line or a picture of the problem.",
      es: "Dibujar cajas, grupos, una recta numérica o un dibujo del problema.",
    },
    start: "My model shows...",
  },
  {
    id: "equation",
    forms: ["equation", "write an equation", "number sentence", "expression"],
    en: "Math written with numbers and symbols, like 3 + 4 = 7.",
    es: "Ecuación: matemáticas escritas con números y símbolos, como 3 + 4 = 7.",
    do: {
      en: "Turn the words of the problem into numbers and symbols.",
      es: "Convertir las palabras del problema en números y símbolos.",
    },
    start: "The equation is...",
  },
  {
    id: "word-problem-total",
    forms: ["in all", "altogether", "total", "sum"],
    en: "Put the amounts together (usually add).",
    es: "En total: juntar las cantidades (casi siempre sumar).",
    do: {
      en: "Find how many there are when everything is put together.",
      es: "Encontrar cuántos hay cuando se junta todo.",
    },
    start: "In all there are...",
  },
  {
    id: "word-problem-diff",
    forms: ["how many more", "how many fewer", "difference", "how many are left"],
    en: "Find what is left, or how far apart two amounts are (usually subtract).",
    es: "Cuántos más o cuántos quedan: encontrar lo que queda o la diferencia (casi siempre restar).",
    do: {
      en: "Compare the two amounts or take away.",
      es: "Comparar las dos cantidades o quitar.",
    },
    start: "The difference is...",
  },
  {
    id: "vocabulary",
    forms: ["define", "definition", "meaning", "context clues"],
    en: "Tell what a word means.",
    es: "Definir: decir qué significa una palabra.",
    do: {
      en: "Use the sentence around the word to help (context clues).",
      es: "Usar la oración alrededor de la palabra para ayudarse (pistas de contexto).",
    },
    start: "This word means...",
  },
  {
    id: "observe",
    forms: ["observe", "observation", "record your"],
    en: "Watch carefully and write down what you see.",
    es: "Observar y registrar: mirar con cuidado y anotar lo que ve.",
    do: {
      en: "Write what you see, hear or measure, not what you guess.",
      es: "Escribir lo que ve, oye o mide, no lo que adivina.",
    },
    start: "I observed that...",
  },
  {
    id: "hypothesis",
    forms: ["hypothesis", "hypothesize"],
    en: "A smart guess you can test.",
    es: "Hipótesis: una suposición que se puede probar.",
    do: {
      en: "Say what you think will happen in an experiment, and why.",
      es: "Decir qué cree que va a pasar en un experimento, y por qué.",
    },
    start: "If ..., then...",
  },
  {
    id: "reflect",
    forms: ["reflect", "reflection", "connect", "connection"],
    en: "Think about what you learned or how it relates to your life.",
    es: "Reflexionar o conectar: pensar en lo que aprendió o cómo se relaciona con su vida.",
    do: {
      en: "Share a personal thought or a link to something you know.",
      es: "Compartir un pensamiento propio o una relación con algo que conoce.",
    },
    start: "This reminds me of...",
  },
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FORMS = DIRECTIONS.flatMap((d) => d.forms.map((f) => ({ f, d }))).sort(
  (a, b) => b.f.length - a.f.length,
);
const RE = new RegExp(`\\b(${FORMS.map((x) => esc(x.f)).join("|")})\\b`, "gi");
const BY_FORM = new Map(FORMS.map((x) => [x.f, x.d]));

/** Find direction words in homework text: [{ start, end, d }] in order, longest phrase wins, one per spot. */
export function findDirections(text = "") {
  const out = [];
  for (const m of String(text).matchAll(RE)) {
    const d = BY_FORM.get(m[0].toLowerCase());
    if (d) out.push({ start: m.index, end: m.index + m[0].length, d });
  }
  return out;
}
/** The distinct direction words in the order they first appear. */
export const directionsIn = (text) => [
  ...new Map(findDirections(text).map((x) => [x.d.id, x.d])).values(),
];

export const HOMEWORK_MAX = 3000;
export const SAMPLE =
  "Read the story. Compare the two main characters and use details from the text to support your answer. Then estimate about how many pages you read this week and show your work.";

const W = {
  title: { en: "Homework helper", es: "Ayuda con la tarea" },
  intro: {
    en: "Paste or type the directions from the homework. I mark the direction words and explain what the task asks your child to do. I don't do the homework or give answers. The text stays on this device.",
    es: "Pegue o escriba las instrucciones de la tarea. Yo marco las palabras de instrucción y le explico qué le piden a su hijo o hija. No hago la tarea ni doy respuestas. El texto se queda en este aparato.",
  },
  label: { en: "Homework directions", es: "Instrucciones de la tarea" },
  go: { en: "Explain the directions", es: "Explicar las instrucciones" },
  sample: { en: "Try an example", es: "Probar un ejemplo" },
  none: {
    en: "I didn't find direction words I know. Ask your child: 'What do you have to do first?' and the teacher if it's still unclear.",
    es: "No encontré palabras de instrucción que conozca. Pregúntele a su hijo o hija: '¿Qué tienes que hacer primero?', y al maestro si todavía no está claro.",
  },
  found: {
    en: "{n} direction words. Tap one to hear it.",
    es: "{n} palabras de instrucción. Toque una para oírla.",
  },
  todo: { en: "What to do", es: "Qué hacer" },
  starter: { en: "Your child can start with", es: "Su hijo o hija puede empezar con" },
  tip: {
    en: "Tip: ask your child to tell you the directions in their own words, in any language, before starting.",
    es: "Consejo: pídale a su hijo o hija que le diga las instrucciones con sus propias palabras, en cualquier idioma, antes de empezar.",
  },
  again: { en: "New directions", es: "Otras instrucciones" },
};
const w = (k, l, v = {}) => pick(W[k], l).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

export function openHomework(ctx) {
  const { stage, lang, mode } = ctx;
  const l = mode === "english" ? "en" : lang;
  let text = "";

  function form() {
    const box = el("textarea.luma-letter-box", {
      id: "luma-hw-text",
      maxlength: String(HOMEWORK_MAX),
      rows: "5",
      autocomplete: "off",
      spellcheck: "false",
    });
    box.value = text;
    const heading = el("h3", { tabindex: "-1" }, ico("book"), w("title", l));
    put(
      stage,
      heading,
      el("p.luma-muted", { text: w("intro", l) }),
      el("label.luma-letter-label", { for: box.id, text: w("label", l) }),
      box,
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          {
            type: "button",
            on: { click: () => ((text = box.value.slice(0, HOMEWORK_MAX)), result()) },
          },
          ico("spark"),
          w("go", l),
        ),
        el(
          "button.luma-btn",
          { type: "button", on: { click: () => ((text = SAMPLE), result()) } },
          w("sample", l),
        ),
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    heading.focus();
  }

  function result() {
    const marks = findDirections(text);
    const words = directionsIn(text);
    const parts = [];
    let at = 0;
    for (const m of marks) {
      if (m.start < at) continue;
      parts.push(text.slice(at, m.start));
      parts.push(
        el(
          "button.luma-hw-mark",
          {
            type: "button",
            on: {
              click: () => {
                stage
                  .querySelector(`[data-hw="${m.d.id}"]`)
                  ?.scrollIntoView?.({ block: "nearest" });
                if (ctx.canSpeakEn) ctx.speakEn(text.slice(m.start, m.end));
              },
            },
          },
          text.slice(m.start, m.end),
        ),
      );
      at = m.end;
    }
    parts.push(text.slice(at));
    const heading = el("h3", { tabindex: "-1" }, ico("book"), w("title", l));
    put(
      stage,
      heading,
      el("p.luma-hw-text", { lang: "en" }, parts),
      el("p.luma-muted", {
        role: "status",
        text: words.length ? w("found", l, { n: words.length }) : w("none", l),
      }),
      el(
        "ul.luma-hw-list",
        { role: "list" },
        words.map((d) =>
          el(
            "li.luma-hw-item",
            { "data-hw": d.id },
            el("strong", { lang: "en", text: d.forms[0] }),
            el("span", { text: l === "en" ? d.en : d.es }),
            l !== "en" ? el("span.luma-read-home", { lang: "en", text: d.en }) : null,
            el("span.luma-hw-do", {}, el("b", { text: `${w("todo", l)}: ` }), pick(d.do, l)),
            el(
              "span.luma-hw-start",
              {},
              `${w("starter", l)}: `,
              el("q", { lang: "en", text: d.start }),
              ctx.canSpeakEn
                ? el(
                    "button.luma-tool",
                    {
                      type: "button",
                      "aria-label": `${l === "es" ? "Escuchar" : "Listen"}: ${d.start}`,
                      on: { click: () => ctx.speakEn(d.start) },
                    },
                    ico("listen"),
                  )
                : null,
            ),
          ),
        ),
      ),
      el("p.luma-muted", { text: w("tip", l) }),
      el(
        "div.luma-row",
        {},
        el("button.luma-btn.luma-primary", { type: "button", on: { click: form } }, w("again", l)),
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    ctx.say?.({ en: w("tip", "en"), es: w("tip", "es") }, "explaining");
    heading.focus();
  }

  form();
  ctx.say?.(W.intro, "explaining");
  return { stop: () => (text = "") };
}
