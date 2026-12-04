// Connections use shipped task and unit data. Sources are copied intact, including data labels and units.
import { loadUnits, loadWritingTasks } from "../content.js";
import { BAND_INFO } from "../bands.js";
import { BASE, html } from "../util.js";
import { MOVES } from "./model.js";

const courseBands = new Set(["3-5", "6-8"]);
const pair = (value, fallback = "") =>
  typeof value === "string"
    ? [value, value]
    : [value?.en || fallback, value?.es || value?.en || fallback];
const gradeQuery = (band) => BAND_INFO[band]?.picker || band;
const taskHref = (band, id) => `${BASE}/write/${encodeURIComponent(id)}?grades=${gradeQuery(band)}`;
const lessonHref = (band, unit, lesson) =>
  `${BASE}/units/${encodeURIComponent(unit)}/${encodeURIComponent(lesson)}?grades=${gradeQuery(band)}`;

async function unitsFor(band) {
  if (!courseBands.has(band)) return [];
  const course = await loadUnits(band).catch(() => null);
  return course?.units || [];
}

async function contentFor(band) {
  if (!courseBands.has(band)) return { tasks: [], units: [] };
  const [writing, course] = await Promise.all([
    loadWritingTasks().catch(() => null),
    unitsFor(band),
  ]);
  return {
    tasks: (writing?.tasks || []).filter((task) => task.band === band),
    units: course,
  };
}

function sourceParts(source) {
  const lines = [];
  if (source.title) lines.push(source.title);
  if (source.text) lines.push(...(Array.isArray(source.text) ? source.text : [source.text]));
  const table = source.table;
  if (table) {
    if (table.caption) lines.push(table.caption);
    const headers = table.headers || [];
    lines.push(headers.join(" | "));
    for (const row of table.rows || []) {
      lines.push(row.map((cell, index) => `${headers[index] || index + 1}: ${cell}`).join("; "));
    }
  }
  const chart = source.chart;
  if (chart) {
    if (chart.title) lines.push(chart.title);
    for (const row of chart.data || [])
      lines.push(`${row.label}: ${row.value}${chart.unit ? ` ${chart.unit}` : ""}`);
  }
  return lines.filter((line) => typeof line === "string" && line.trim());
}

export function topicFromTask(task, band) {
  const sources = (task.sources || []).map(sourceParts);
  const facts = (task.sources || []).flatMap((source) => {
    if (source.table) {
      const { headers = [], rows = [] } = source.table;
      return rows.map(
        (row) =>
          `${source.title}: ${row.map((cell, index) => `${headers[index] || index + 1}: ${cell}`).join("; ")}`,
      );
    }
    if (source.chart)
      return (source.chart.data || []).map(
        (row) =>
          `${source.title}: ${row.label}: ${row.value}${source.chart.unit ? ` ${source.chart.unit}` : ""}`,
      );
    return (Array.isArray(source.text) ? source.text : [source.text]).filter(
      (text) => typeof text === "string",
    );
  });
  return {
    id: `task:${task.id}`,
    title: [task.title, task.titleEs || task.title],
    stem: "",
    kernel: "",
    combine: [],
    source: sources.map((lines) => lines.join("\n\n")).join("\n\n"),
    facts,
    words: (task.vocab || []).map((word) => word.term).filter(Boolean),
    prompt: [task.prompt, task.promptEs || task.prompt],
    sourceQuery: { task: task.id },
    origin: {
      href: taskHref(band, task.id),
      title: [task.title, task.titleEs || task.title],
      kind: "task",
    },
    contentArea: task.contentArea || "",
  };
}

export function topicFromLesson(unit, lesson, band) {
  const keys = [
    ...new Set((lesson.steps || []).filter((step) => step.t === "read").map((step) => step.text)),
  ];
  const texts = keys.map((key) => unit.texts?.[key]).filter(Boolean);
  const paragraphs = texts.flatMap((text) =>
    String(text.on || text.en || "")
      .split(/\n\s*\n/)
      .filter(Boolean),
  );
  const source = texts
    .map((text) => `${pair(text.title)[0]}\n\n${text.on || text.en || ""}`)
    .join("\n\n");
  if (!source.trim() || !paragraphs.length) return null;
  const prompt = lesson.steps?.find((step) => step.t === "reflect" && step.q)?.q || unit.question;
  return {
    id: `lesson:${unit.id}:${lesson.id}`,
    title: pair(lesson.title),
    stem: "",
    kernel: "",
    combine: [],
    source,
    facts: paragraphs,
    words: (unit.vocab || []).map((word) => word.term).filter(Boolean),
    prompt: pair(prompt),
    sourceQuery: { lesson: `${unit.id}:${lesson.id}` },
    origin: {
      href: lessonHref(band, unit.id, lesson.id),
      title: pair(lesson.title),
      kind: "lesson",
      unitTitle: pair(unit.title),
    },
    contentArea: pair(unit.title)[0],
  };
}

/** Only resolve sources that belong to the learner's current band. Unknown ids never fetch arbitrary paths. */
export async function getLessonSource(search, band) {
  const query = new URLSearchParams(search);
  if (!query.has("task") && !query.has("lesson")) return null;
  const { tasks, units } = await contentFor(band);
  if (query.has("task")) {
    const task = tasks.find((candidate) => candidate.id === query.get("task"));
    return task ? topicFromTask(task, band) : null;
  }
  const [unitId, lessonId] = String(query.get("lesson")).split(":");
  const unit = units.find((candidate) => candidate.id === unitId);
  const lesson = unit?.lessons?.find((candidate) => String(candidate.id) === lessonId);
  return lesson ? topicFromLesson(unit, lesson, band) : null;
}

const topicKeywords = {
  shade: ["heat", "cool", "temperature", "city", "shade"],
  garden: ["garden", "soil", "mulch", "plants", "water"],
  library: ["community", "school", "reading", "books", "voices"],
};
const TWR_LESSON_MATCHES = {
  "because-but-so": { move: "because", cues: ["cause", "effect", "reason", "result", "why", "cycle"] },
  expand: { move: "expand", cues: ["describe", "details", "parts", "character", "setting", "name what"] },
  conjunctions: { move: "because", cues: ["cause", "effect", "connect", "connection", "relationship"] },
  combine: { move: "combine", cues: ["compare", "connect", "connection", "relationship", "system"] },
  transitions: { move: "transitions", cues: ["order", "sequence", "steps", "first", "next", "in order", "cycle", "cause", "effect"] },
  "paragraph-parts": { move: "paragraph", cues: ["paragraph", "topic sentence", "details", "evidence", "claim"] },
  outline: { move: "paragraph", cues: ["plan", "paragraph", "steps", "project", "outline"] },
  thesis: { move: "paragraph", cues: ["claim", "evidence", "argue", "argument", "petition", "recommend", "proposal"] },
};
const textForLesson = (unit, lesson) =>
  `${pair(unit.title)[0]} ${pair(lesson.title)[0]} ${pair(lesson.goal)[0]}`.toLowerCase();
const hasReadableSource = (unit, lesson) =>
  lesson.steps?.some((step) => {
    if (step.t !== "read") return false;
    const text = unit.texts?.[step.text];
    const source = String(text?.on || text?.en || "");
    return source.split(/\n\s*\n/).some((paragraph) => paragraph.trim());
  });

/** Rank only lessons with a real reading source, using each lesson's stated goal and title. */
export function rankTwrLessonConnections(units, strategySlug) {
  const match = TWR_LESSON_MATCHES[strategySlug];
  if (!match) return [];
  return (units || [])
    .flatMap((unit) =>
      (unit.lessons || []).map((lesson) => ({ unit, lesson, text: textForLesson(unit, lesson) })),
    )
    .filter(({ unit, lesson }) => hasReadableSource(unit, lesson))
    .map((choice, index) => ({
      ...choice,
      index,
      score: match.cues.reduce((n, cue) => n + Number(choice.text.includes(cue)), 0),
    }))
    .filter((choice) => choice.score >= 2)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .filter((choice, index, all) => all.findIndex((other) => other.unit.id === choice.unit.id) === index)
    .slice(0, 3);
}

export function twrLessonHref(band, unit, lesson, move) {
  const query = new URLSearchParams({
    grades: gradeQuery(band),
    desk: "1",
    lesson: `${unit.id}:${lesson.id}`,
    move,
  });
  return `${BASE}/twr?${query}`;
}

/** A strategy page can offer a few transparent, optional links into matching course sources. */
export async function twrLessonConnectionsHTML(I, band, strategy) {
  if (!courseBands.has(band)) return html``;
  const units = await unitsFor(band);
  const choices = rankTwrLessonConnections(units, strategy.slug);
  if (!choices.length) return html``;
  const move = TWR_LESSON_MATCHES[strategy.slug]?.move;
  return html`<section class="panel twr-lesson-connections" aria-labelledby="twrLessonConnectionsH">
    <p class="twr-eyebrow">${I.T("Optional course connections", "Conexiones opcionales con el curso")}</p>
    <h2 id="twrLessonConnectionsH">${I.T("Try this TWR strategy with a lesson", "Prueba esta estrategia de TWR con una lección")}</h2>
    <p>${I.T("Choose a lesson you are studying. Its reading opens on your writing desk with a related writing move selected.", "Elige una lección que estás estudiando. Su lectura se abre en tu mesa de escritura con una estrategia de escritura relacionada seleccionada.")}</p>
    <ul class="twr-lesson-options">${choices.map(({ unit, lesson }) => html`<li>
      <div><p class="twr-lesson-unit">${I.T(...pair(unit.title))}</p><h3>${I.T(...pair(lesson.title))}</h3><p>${I.T(...pair(lesson.goal))}</p></div>
      <a class="btn" href="${twrLessonHref(band, unit, lesson, move)}">${I.T("Use this lesson with", "Usar esta lección con")} ${I.T(...MOVES.find((item) => item.id === move).title)}</a>
    </li>`)}</ul>
  </section>`;
}

/** Course lesson pages expose only strategy connections supported by that lesson's source and goal. */
export function lessonTwrOptionsHTML(I, band, unit, lesson) {
  if (!courseBands.has(band)) return html``;
  const strategies = Object.keys(TWR_LESSON_MATCHES)
    .map((slug, index) => ({
      slug,
      index,
      move: TWR_LESSON_MATCHES[slug].move,
      score: rankTwrLessonConnections([{ ...unit, lessons: [lesson] }], slug)[0]?.score || 0,
    }))
    .filter((choice) => choice.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const best = strategies[0];
  if (!best) return html``;
  const titles = {
    "because-but-so": ["Because · But · So", "Porque · Pero · Así que"],
    expand: ["Expand", "Ampliar"],
    conjunctions: ["Conjunctions", "Conjunciones"],
    combine: ["Combine", "Combinar"],
    transitions: ["Transitions", "Transiciones"],
    "paragraph-parts": ["Paragraph Parts", "Partes del párrafo"],
    outline: ["Outline", "Esquema"],
    thesis: ["Thesis", "Tesis"],
  };
  return html`<section class="panel twr-lesson-connections" aria-labelledby="lessonTwrConnectionsH">
    <p class="twr-eyebrow">${I.T("Optional TWR connections", "Conexiones opcionales de TWR")}</p>
    <h2 id="lessonTwrConnectionsH">${I.T("Connect this lesson to TWR", "Conecta esta lección con TWR")}</h2>
    <p>${I.T("Choose a related writing move and use this lesson’s reading as your source.", "Elige una estrategia de escritura relacionada y usa la lectura de esta lección como fuente.")}</p>
    <ul class="twr-lesson-options"><li>
      <div><h3>${I.T(...titles[best.slug])}</h3><p>${I.T("Practice this move with the lesson source on your writing desk.", "Practica esta estrategia con la fuente de la lección en tu mesa de escritura.")}</p></div>
      <a class="btn" href="${twrLessonHref(band, unit, lesson, best.move)}">${I.T("Open in TWR", "Abrir en TWR")} · ${I.T(...MOVES.find((item) => item.id === best.move).title)}</a>
    </li></ul>
  </section>`;
}

const words = (text) =>
  new Set(
    String(text)
      .toLowerCase()
      .match(/[a-z]{4,}/g) || [],
  );
const ignored = new Set([
  "that",
  "with",
  "from",
  "this",
  "their",
  "what",
  "does",
  "your",
  "they",
  "have",
  "will",
  "should",
  "would",
  "could",
  "about",
  "then",
  "into",
  "there",
  "more",
  "writing",
  "lesson",
  "source",
  "paragraph",
]);
function relevance(text, topic) {
  const sought =
    topicKeywords[topic.id] ||
    [...words(`${topic.title?.[0] || ""} ${topic.contentArea || ""}`)].filter(
      (word) => !ignored.has(word),
    );
  const haystack = words(text);
  return sought.reduce((score, word) => score + (haystack.has(word) ? 1 : 0), 0);
}
function deskHref(ctx, sourceQuery) {
  const current = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
  const isTwr = current.get("desk") === "1";
  const query = new URLSearchParams({ grades: gradeQuery(ctx.band), ...sourceQuery });
  query.set(isTwr ? "desk" : "tab", isTwr ? "1" : "desk");
  if (["because", "expand", "combine", "paragraph"].includes(current.get("move")))
    query.set("move", current.get("move"));
  return `${BASE}/${isTwr ? "twr" : "write"}?${query}`;
}

/** Actual class content, with the original lesson and a desk link that brings its sources along. */
export async function lessonConnectionsHTML(I, ctx, topic) {
  const { tasks, units } = await contentFor(ctx.band);
  if (!tasks.length && !units.length) return html``;
  const taskChoices = tasks
    .filter((task) => task.id !== topic.sourceQuery?.task)
    .map((task, index) => ({
      task,
      index,
      score: relevance(`${task.title} ${task.contentArea} ${task.prompt}`, topic),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 3);
  const lessonChoices = units
    .flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })))
    .filter(
      ({ unit, lesson }) =>
        `${unit.id}:${lesson.id}` !== topic.sourceQuery?.lesson &&
        lesson.steps?.some((step) => step.t === "read" && unit.texts?.[step.text]),
    )
    .map((choice, index) => ({
      ...choice,
      index,
      score: relevance(
        `${pair(choice.unit.title)[0]} ${pair(choice.lesson.title)[0]} ${pair(choice.lesson.goal)[0]}`,
        topic,
      ),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .filter(
      (choice, index, all) => all.findIndex((other) => other.unit.id === choice.unit.id) === index,
    )
    .slice(0, 2);
  return html`<section class="wd-connections" aria-labelledby="wd-connections-h"><h2 id="wd-connections-h">${I.T("Bring your lesson to the writing desk", "Trae tu lección a la mesa de escritura")}</h2><p>${I.T("Use the same readings, vocabulary and data from your grade-band lessons. Open the full lesson, or bring its source here to rehearse a writing move.", "Usa las mismas lecturas, palabras y datos de las lecciones de tu grupo de grados. Abre la lección completa o trae su fuente aquí para ensayar una estrategia de escritura.")}</p>
    ${topic.origin ? html`<p><a class="btn btn-primary" href="${topic.origin.href}">${I.T("Return to:", "Volver a:")} ${I.T(...topic.origin.title)}</a></p>` : ""}
    ${taskChoices.length ? html`<h3>${I.T("Source-based writing tasks", "Tareas de escritura con fuentes")}</h3><ul class="wd-connection-list">${taskChoices.map(({ task }) => html`<li><h4>${task.title}</h4><p>${task.contentArea} · ${task.time || ""}</p><div class="wd-actions"><a class="btn" href="${taskHref(ctx.band, task.id)}">${I.T("Open the full writing task", "Abrir la tarea completa")}</a><a class="btn" href="${deskHref(ctx, { task: task.id })}">${I.T("Use this source at my desk", "Usar esta fuente en mi mesa")}</a></div></li>`)}</ul>` : ""}
    ${lessonChoices.length ? html`<h3>${I.T("From the course lessons", "De las lecciones del curso")}</h3><ul class="wd-connection-list">${lessonChoices.map(({ unit, lesson }) => html`<li><h4>${I.T(...pair(lesson.title))}</h4><p>${I.T(...pair(unit.title))}</p><div class="wd-actions"><a class="btn" href="${lessonHref(ctx.band, unit.id, lesson.id)}">${I.T("Open the lesson", "Abrir la lección")}</a><a class="btn" href="${deskHref(ctx, { lesson: `${unit.id}:${lesson.id}` })}">${I.T("Write with this lesson's source", "Escribir con la fuente de esta lección")}</a></div></li>`)}</ul>` : ""}
    <p><a href="${BASE}/units?grades=${gradeQuery(ctx.band)}">${I.T("Browse all course units", "Ver todas las unidades del curso")}</a></p>
  </section>`;
}
