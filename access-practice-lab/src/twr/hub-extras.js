// TWR hub extras: the subject lens (?subject=), the teacher bar (?from=teacher), the writing-journey medallion and
// My Sentence Book. Everything reads saved records on this device or the authored set files; nothing is sent anywhere.
// The medallion is the shared progress asset (progress-rive.js upgrades it to Rive; the SVG is the whole experience
// without Rive). views/twr.js composes these into the hub.
import { BAND_INFO } from "../bands.js";
import { hearBtn } from "../prep/ui.js";
import { BASE, html, icon, raw } from "../util.js";
import { isDone, loadState } from "./model.js";
import { BAND_TOKEN, SETS_PER_STRATEGY, STAGES, setIdFor, strategiesFor } from "./registry.js";

/** Classroom subjects (access-teacher unit finder) and the set `area` each one maps to. */
export const SUBJECT_AREAS = Object.freeze({
  ELA: { area: "Literature", en: "Reading (ELA)", es: "Lectura (ELA)" },
  Math: { area: "Math", en: "Math", es: "Matemáticas" },
  Science: { area: "Science", en: "Science", es: "Ciencias" },
  "Social Studies": { area: "Social Studies", en: "Social Studies", es: "Estudios sociales" },
});

/** The page's lens: { subject, teacher } from the query string. Unknown subjects are ignored. */
export function hubLens(search = typeof location === "undefined" ? "" : location.search) {
  const p = new URLSearchParams(search);
  const subject = Object.hasOwn(SUBJECT_AREAS, p.get("subject") || "") ? p.get("subject") : "";
  return { subject, teacher: p.get("from") === "teacher" };
}

/** A hub or strategy link that keeps the lens (subject and teacher bar) the person arrived with. */
export function lensHref(path, band, lens = hubLens()) {
  const p = new URLSearchParams({ grades: BAND_INFO[band]?.picker || band });
  if (lens.subject) p.set("subject", lens.subject);
  if (lens.teacher) p.set("from", "teacher");
  return `${BASE}/twr${path}?${p}`;
}

/** Sets in the lens subject, in learning order (stage, then strategy, then set). `setsOf(slug)` loads a strategy. */
export async function subjectSets(band, subject, setsOf) {
  const area = SUBJECT_AREAS[subject]?.area;
  if (!area) return [];
  const order = STAGES.map((s) => s.id);
  const list = strategiesFor(band).sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage));
  const loaded = await Promise.all(list.map((s) => setsOf(s.slug).catch(() => [])));
  return list.flatMap((strat, i) =>
    loaded[i].filter((set) => set.area === area).map((set) => ({ strat, set })),
  );
}

export function subjectRowHTML(I, band, lens) {
  const chip = (subject, en, es) =>
    html`<a
      class="twr-subject ${lens.subject === subject ? "is-on" : ""}"
      href="${lensHref("", band, { ...lens, subject })}"
      ${lens.subject === subject ? raw('aria-current="true"') : ""}
      >${I.T(en, es)}</a
    >`;
  return html`<nav class="twr-subjects" aria-label="${I.S("Write about", "Escribe sobre")}">
    <span class="twr-subjects-label">${I.T("Write about:", "Escribe sobre:")}</span>
    ${chip("", "Everything", "Todo")}
    ${Object.entries(SUBJECT_AREAS).map(([k, v]) => chip(k, v.en, v.es))}
  </nav>`;
}

export function subjectLaneHTML(I, band, lens, picks) {
  if (!lens.subject) return "";
  const name = SUBJECT_AREAS[lens.subject];
  if (!picks.length)
    return html`<p class="twr-lane-empty">
      ${icon("bulb")}
      ${I.T(`No ${name.en} sets for this grade band yet. Every skill below works with any topic.`, `Todavía no hay conjuntos de ${name.es} para esta banda. Todas las destrezas de abajo sirven para cualquier tema.`)}
    </p>`;
  return html`<section class="twr-lane" aria-labelledby="twrLaneH">
    <h2 id="twrLaneH">
      ${icon("writing")} ${I.T(`Writing about ${name.en}`, `Escribir sobre ${name.es}`)}
      <span class="twr-stage-lead"
        >${I.T(`${picks.length} sets, in learning order`, `${picks.length} conjuntos, en orden de aprendizaje`)}</span
      >
    </h2>
    <ol class="twr-lane-list">
      ${picks.map(({ strat, set }) => {
        const done = isDone(set.id);
        return html`<li class="twr-lane-card ${done ? "is-done" : ""}">
          <a href="${lensHref(`/${strat.slug}/${set.id}`, band, lens)}">
            <span class="twr-lane-skill"
              >${icon(strat.icon)} ${I.T(strat.title[0], strat.title[1])}</span
            >
            <span class="twr-lane-title">${I.T(set.title, set.titleEs)}</span>
            <span class="twr-lane-meta"
              >${done ? html`${icon("check")} ${I.T("Done", "Hecho")}` : I.T(`about ${set.minutes} min`, `unos ${set.minutes} min`)}</span
            >
          </a>
        </li>`;
      })}
    </ol>
  </section>`;
}

/** First unfinished set in the lens subject, for the "Start here" card. */
export const nextInLane = (picks) => picks.find((p) => !isDone(p.set.id)) || null;

export function teacherBarHTML(I, band, lens, next) {
  if (!lens.teacher) return "";
  const student = lensHref("", band, { ...lens, teacher: false });
  return html`<section class="twr-teacher" aria-labelledby="twrTeacherH">
    <div>
      <h2 id="twrTeacherH">${icon("teacher")} ${I.T("Teacher view", "Vista docente")}</h2>
      <p>
        ${I.T("Project one set as a 5-minute warm-up, or share the link so students practice on their own. Students see this page without this bar; their work saves on their device.", "Proyecte un conjunto como calentamiento de 5 minutos o comparta el enlace para práctica independiente. Los estudiantes ven esta página sin esta barra; su trabajo se guarda en su dispositivo.")}
      </p>
    </div>
    <div class="twr-teacher-actions">
      ${next ? html`<a class="btn btn-primary" href="${next}">${icon("launch")} ${I.T("Project the next set", "Proyectar el siguiente conjunto")}</a>` : ""}
      <button type="button" class="btn" data-twr-copy="${student}">
        ${icon("copy")} ${I.T("Copy student link", "Copiar enlace para estudiantes")}
      </button>
    </div>
    <p class="fine twr-teacher-status" role="status" aria-live="polite" data-twr-copy-status></p>
  </section>`;
}

/** Progress for the medallion: sets done, stages touched (pips) and skills fully finished (stamp milestones). */
export function journeyView(band) {
  const list = strategiesFor(band);
  const ids = (s) =>
    Array.from({ length: SETS_PER_STRATEGY }, (_, i) => setIdFor(band, s.slug, i + 1));
  const done = list.reduce((n, s) => n + ids(s).filter(isDone).length, 0);
  const total = list.length * SETS_PER_STRATEGY;
  const level = STAGES.filter((st) =>
    list.some((s) => s.stage === st.id && ids(s).some(isDone)),
  ).length;
  const skills = list.filter((s) => ids(s).every(isDone)).length;
  return {
    done,
    total,
    progress: total ? done / total : 0,
    level,
    milestones: skills,
    skills,
    skillsOf: list.length,
  };
}

export function journeyHTML(I, band) {
  const v = journeyView(band);
  const pct = Math.round(v.progress * 1000) / 10;
  const pips = [96, 120, 144]
    .map(
      (x, i) => `<circle class="pr-pip${v.level > i ? " is-lit" : ""}" cx="${x}" cy="160" r="7"/>`,
    )
    .join("");
  const svg = `<svg class="pr-svg" viewBox="0 0 240 180" width="240" height="180" aria-hidden="true" focusable="false"><circle class="pr-track" cx="120" cy="82" r="56"/><circle class="pr-arc" cx="120" cy="82" r="56" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 120 82)"/><circle class="pr-disc" cx="120" cy="82" r="34"/><path class="pr-star" d="M120 62 L125.9 73.9 L139 75.8 L129.5 85.1 L131.8 98.2 L120 92 L108.2 98.2 L110.5 85.1 L101 75.8 L114.1 73.9 Z"/>${pips}</svg>`;
  return html`<figure class="pr-figure twr-journey">
    <div
      class="pr-stage"
      role="img"
      aria-label="${I.S(`Writing journey: ${v.done} of ${v.total} sets finished, ${v.skills} of ${v.skillsOf} skills complete.`, `Camino de escritura: ${v.done} de ${v.total} conjuntos terminados, ${v.skills} de ${v.skillsOf} destrezas completas.`)}"
      data-progress-rive="twr"
      data-band="${band}"
      data-progress="${String(v.progress)}"
      data-level="${String(v.level)}"
      data-milestones="${String(v.milestones)}"
    >
      ${raw(svg)}
    </div>
    <figcaption class="pr-caption twr-journey-cap">
      <strong>${I.T(`${v.done} of ${v.total} sets`, `${v.done} de ${v.total} conjuntos`)}</strong>
      <span
        >${I.T("Build · Join · Write: one dot lights for each stage you start.", "Construir · Unir · Escribir: se enciende un punto por cada etapa que empiezas.")}</span
      >
    </figcaption>
  </figure>`;
}

/** Writing the learner finished on this device, newest first. Reads saved set records only. */
export function sentenceBook(band, max = 6) {
  const token = BAND_TOKEN[band];
  const out = [];
  for (const s of strategiesFor(band)) {
    for (let n = 1; n <= SETS_PER_STRATEGY; n++) {
      const id = setIdFor(band, s.slug, n);
      const st = loadState(id);
      const text = String(st.answers?.write || "").trim();
      if (!st.done || !text || !id.startsWith(token)) continue;
      out.push({
        id,
        strat: s,
        text,
        title: st.title || "",
        titleEs: st.titleEs || "",
        at: st.at || "",
      });
    }
  }
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, max);
}

export function sentenceBookHTML(I, band, lens) {
  const pages = sentenceBook(band);
  if (!pages.length) return "";
  return html`<section class="twr-book" id="twr-book" aria-labelledby="twrBookH">
    <h2 id="twrBookH">
      ${icon("reading")} ${I.T("My Sentence Book", "Mi libro de oraciones")}
      <span class="twr-stage-lead"
        >${I.T("Your best writing, saved on this device", "Tu mejor escritura, guardada en este dispositivo")}</span
      >
    </h2>
    <ul class="twr-book-list">
      ${pages.map(
        (p) =>
          html`<li class="twr-book-page">
            <p class="twr-book-skill">
              ${icon(p.strat.icon)}
              ${I.T(p.strat.title[0], p.strat.title[1])}${p.title ? html` · ${I.T(p.title, p.titleEs || p.title)}` : ""}
            </p>
            <p class="twr-book-text" lang="en">${p.text}</p>
            <p class="twr-book-tools">
              ${hearBtn(I, p.text, I.T("Hear it", "Escuchar"))}
              <a class="btn small" href="${lensHref(`/${p.strat.slug}/${p.id}`, band, lens)}"
                >${I.T("Open the set", "Abrir el conjunto")}</a
              >
            </p>
          </li>`,
      )}
    </ul>
  </section>`;
}
