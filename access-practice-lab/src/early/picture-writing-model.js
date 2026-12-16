// Picture to Sentence (/early/picture-writing): the stage ladder for each early band, the support levels, the deep-link
// allowlist and the task schema. Pure data and functions, no DOM and no storage, so Node tests import it directly.
import { parseLevel } from "../lang/write-level.js";

/**
 * The ladder for each band. `frame` is the index into a task's frames for that stage; the say stage has none.
 * K: say it, build it from picture tiles, add a label or detail, write one sentence.
 * Grade 1: a complete sentence, expand it with question words, then 2-3 connected sentences in order.
 * Grades 2-3: because / but / so, first / next / last, then a 4-5 sentence paragraph with a topic and a closing.
 */
export const LADDERS = {
  K: [
    { id: "say", title: ["Say it", "Dilo"] },
    { id: "build", title: ["Build it", "Constrúyela"], frame: 0 },
    { id: "detail", title: ["Add a label", "Agrega un rótulo"], frame: 1 },
    { id: "write", title: ["Write it", "Escríbela"], frame: 2 },
  ],
  1: [
    { id: "say", title: ["Say it", "Dilo"] },
    { id: "sentence", title: ["One sentence", "Una oración"], frame: 0 },
    { id: "expand", title: ["Make it bigger", "Hazla más grande"], frame: 1 },
    { id: "connect", title: ["Two or three sentences", "Dos o tres oraciones"], frame: 2 },
  ],
  "2-3": [
    { id: "say", title: ["Say it", "Dilo"] },
    { id: "because", title: ["Because, but, so", "Because, but, so"], frame: 0 },
    { id: "sequence", title: ["First, next, last", "First, next, last"], frame: 1 },
    { id: "paragraph", title: ["Short paragraph", "Párrafo corto"], frame: 2 },
  ],
};

export const ladderFor = (band) => LADDERS[band] || LADDERS.K;

/** What each writing stage asks for, in the student's words. */
export const STAGE_ASK = {
  build: [
    "Tap the picture tiles to build a sentence. Tell who. Tell what they do. Tell what or where. Then tap an end mark.",
    "Toca las fichas para formar una oración. Di quién. Di qué hace. Di qué o dónde. Después toca un signo final.",
  ],
  detail: [
    "Add a label to the picture. Pick a word that tells more, or type your own.",
    "Agrega un rótulo al dibujo. Escoge una palabra que diga más, o escribe la tuya.",
  ],
  write: [
    "Write one sentence about the picture. You can type it or use the talk button. You can also copy the sentence you built.",
    "Escribe una oración sobre el dibujo. Puedes escribirla o usar el botón para hablar. También puedes copiar la oración que formaste.",
  ],
  sentence: [
    "Write one whole sentence. Start with a capital letter. Put an end mark at the end.",
    "Escribe una oración completa. Empieza con mayúscula. Pon un signo al final.",
  ],
  expand: [
    "Make your sentence longer. Look at the picture. Tell who, what, when, where, why or how.",
    "Haz tu oración más larga. Mira el dibujo. Di quién, qué, cuándo, dónde, por qué o cómo.",
  ],
  connect: [
    "Write two or three sentences in order. Use order words like First, Then and Last.",
    "Escribe dos o tres oraciones en orden. Usa palabras como First, Then y Last.",
  ],
  because: [
    "Write a sentence that tells more. Use because, but or so.",
    "Escribe una oración que diga más. Usa because, but o so.",
  ],
  sequence: [
    "Write what happens in order. Use First, Next and Last.",
    "Escribe lo que pasa en orden. Usa First, Next y Last.",
  ],
  paragraph: [
    "Write a short paragraph. First, write a topic sentence. Next, write three sentences in order. Then write a closing sentence.",
    "Escribe un párrafo corto. Primero, escribe una oración principal. Luego, escribe tres oraciones en orden. Después, escribe una oración final.",
  ],
};

/** Support levels, chosen by a teacher's link or by the student. 1 gives the most help. */
export const SUPPORT = {
  1: ["Most help", "Más ayuda"],
  2: ["Some help", "Algo de ayuda"],
  3: ["Less help", "Menos ayuda"],
};

/**
 * The support level from a link. It reads the same `level` parameter the Writing Studio's teacher links use
 * (src/lang/write-level.js, 1 to 6) and folds it into three: 1-2 most help, 3-4 some help, 5-6 less help.
 * 0 when the link has no valid level. Free text is never read.
 */
export function supportFromSearch(search) {
  const n = parseLevel(search);
  return n ? Math.ceil(n / 2) : 0;
}

/** The `level` value a teacher link carries for a support level: 1, 3 or 5 on the Writing Studio's scale. */
export const levelParamFor = (support) => ({ 1: 1, 2: 3, 3: 5 })[support] || 1;

/**
 * The deep link, read against the allowlist: only a task id that exists in the content and belongs to this band opens a
 * task, only `view=book` opens the writing book. Anything else is ignored, never echoed.
 */
export function readDeepLink(search, tasks, band) {
  const q = new URLSearchParams(search || "");
  const id = q.get("task") || "";
  const task = tasks.find((t) => t.id === id && t.band === band) || null;
  return {
    taskId: task ? task.id : "",
    support: supportFromSearch(search || ""),
    view: q.get("view") === "book" ? "book" : "",
  };
}

/** A link a teacher can share: the task pre-selected, with its support level. */
export function taskLink(origin, base, band, taskId, support = 0) {
  const level = support ? `&level=${levelParamFor(support)}` : "";
  return `${origin}${base}/early/picture-writing?grades=${encodeURIComponent(band)}&task=${encodeURIComponent(taskId)}${level}`;
}

export const TOPICS = {
  school: ["School", "Escuela"],
  community: ["Community", "Comunidad"],
  science: ["Science", "Ciencias"],
  math: ["Math", "Matemáticas"],
  social: ["Social studies", "Estudios sociales"],
  functional: ["Everyday writing", "Escritura cotidiana"],
  everyday: ["Stories", "Cuentos"],
};
export const ROLES = ["who", "do", "what", "where", "when", "why", "detail"];
export const BANDS = ["K", "1", "2-3"];
const pair = (v) =>
  Array.isArray(v) && v.length === 2 && v.every((s) => typeof s === "string" && s.trim());

/**
 * Problems with one task, as strings (empty when it is sound). `scenes` is the list of scene ids src/early/scenes.js
 * draws and `altOf(id)` its [English, Spanish] alt text.
 */
export function taskProblems(task, { scenes = [], altOf = () => null } = {}) {
  const p = [];
  const id = task?.id || "(no id)";
  if (!/^(k|g1|g2)-[a-z0-9-]+$/.test(task?.id || ""))
    p.push(`${id}: id must look like k-, g1- or g2- plus words`);
  if (!BANDS.includes(task.band)) p.push(`${id}: band must be K, 1 or 2-3`);
  if (!TOPICS[task.topic]) p.push(`${id}: unknown topic ${task.topic}`);
  if (!scenes.includes(task.scene)) p.push(`${id}: scene ${task.scene} is not drawn in scenes.js`);
  const alt = altOf(task.scene);
  if (!pair(alt)) p.push(`${id}: the picture has no English and Spanish alt text`);
  if (!pair(task.title)) p.push(`${id}: title needs English and Spanish`);
  if (!pair(task.say)) p.push(`${id}: the oral prompt needs English and Spanish`);
  if (!Array.isArray(task.ask) || task.ask.length < 3)
    p.push(`${id}: at least three picture questions`);
  for (const a of task.ask || [])
    if (!ROLES.includes(a[0]) || !pair(a.slice(1)))
      p.push(`${id}: bad question ${JSON.stringify(a)}`);
  if (!Array.isArray(task.bank) || task.bank.length < 6)
    p.push(`${id}: a word bank of at least six words`);
  for (const b of task.bank || [])
    if (b.length !== 4 || !b[0] || !b[1] || !b[2] || !ROLES.includes(b[3]))
      p.push(`${id}: bad bank word ${JSON.stringify(b)}`);
  if (!(task.bank || []).some((b) => b[3] === "do")) p.push(`${id}: the bank needs a doing word`);
  if (!Array.isArray(task.keyNouns) || task.keyNouns.length < 2)
    p.push(`${id}: at least two key picture nouns`);
  for (const lvl of ["1", "2", "3"]) {
    const f = task.frames?.[lvl];
    if (!Array.isArray(f) || f.length !== 3 || f.some((s) => typeof s !== "string" || !s.trim()))
      p.push(`${id}: frames for level ${lvl} need three frames`);
  }
  if (
    !Array.isArray(task.models) ||
    !task.models.length ||
    task.models.some((m) => !/^[A-Z].*[.!?]$/.test(m))
  )
    p.push(`${id}: model sentences must start with a capital and end with an end mark`);
  const minModels = { K: 1, 1: 3, "2-3": 4 }[task.band] || 1;
  if ((task.models || []).length < minModels)
    p.push(`${id}: at least ${minModels} model sentences for this band`);
  if (!Array.isArray(task.hints) || task.hints.length !== 3)
    p.push(`${id}: a hint ladder of three steps`);
  for (const h of task.hints || [])
    for (const m of task.models || [])
      if (h.includes(m)) p.push(`${id}: a hint gives away a model sentence`);
  if (task.band === "K") {
    for (const k of ["who", "do", "what"])
      if (!Array.isArray(task.tiles?.[k]) || task.tiles[k].length < 2)
        p.push(`${id}: Kindergarten tiles need two ${k} tiles`);
  }
  if (task.band === "1")
    for (const k of ["when", "why"])
      if (!(task.ask || []).some((a) => a[0] === k))
        p.push(`${id}: Grade 1 tasks ask a ${k} question`);
  return p;
}
