// "My Year in Bridge City" (flag memorable_my_year): a printable book put together on this device, and the class book a teacher
// prints from the teacher's own device. A4 and Letter. Sentences are the learner's own picks (My window) or, with no picks,
// sentences written alone on the episode's strong path: nothing is ranked or scored. Nothing here is fetched or sent.
import { getStudentName } from "../store.js";
import { html, icon, raw } from "../util.js";
import { panelArt } from "./art-places.js";
import { propPicture } from "./art-props.js";
import { earlierTexts, pairHTML } from "./capsule-ui.js";
import { capsuleOf, loadCapsule, seasonView } from "./capsule.js";
import { loadEpisode, loadSeason, pathHref } from "./load.js";
import { BAND_MAP, epNumber, seasonOf } from "./model.js";
import { backHTML } from "./screens.js";
import { cardState, loadCity } from "./state.js";
import { pick } from "./task-ui.js";

export const SENTENCES_PER_PAGE = 4;
export const WORDS_PER_PAGE = 6;
export const MAX_PICKS = 12;
export const FALLBACK_PICKS = 8;

/** Other parts of the site (Episode Maker, later) add pages to My Year by calling this. A source gets { band, city } and returns [{ title: [en, es], html }]. */
export const bookSources = new Set();
export const addBookSource = (fn) => bookSources.add(fn);

/** How much one printed sheet holds. Long sentences get fewer to a page, so a page is never cut across two sheets. */
export const PAGE_CHARS = 1500;
export const CLASS_PAGE_CHARS = 1100;
export const CLASS_MAX_LINES = 3;
/** Sentences in order, a new page when the count or the length would not fit one sheet. */
export function packLines(items, max = SENTENCES_PER_PAGE, budget = PAGE_CHARS) {
  const pages = [];
  let size = 0;
  for (const it of items) {
    const len = String(it.line).length;
    if (!pages.length || pages.at(-1).length >= max || size + len > budget) {
      pages.push([]);
      size = 0;
    }
    pages.at(-1).push(it);
    size += len;
  }
  return pages;
}
/** A class book page holds the newest sentences that fit it (at least one, at most CLASS_MAX_LINES), in story order. */
export function fitPicks(picks, budget = CLASS_PAGE_CHARS, max = CLASS_MAX_LINES) {
  const out = [];
  let size = 0;
  for (const p of [...picks].reverse()) {
    if (out.length >= max || (out.length && size + String(p.line).length > budget)) break;
    out.push(p);
    size += String(p.line).length;
  }
  return out.reverse();
}
export const chunk = (list, n) =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const epOrder = (a, b) => epNumber(a.id) - epNumber(b.id);

/**
 * The sentences in the book: the learner's own My window picks (city.shown holds "band/id"). With no picks, up to FALLBACK_PICKS
 * sentences written alone (no help open, not spoken) on the episode's strong path, newest first. In story order. No ranking.
 */
export function sentencePicks(
  done,
  shown,
  band,
  { max = MAX_PICKS, fallback = FALLBACK_PICKS } = {},
) {
  const rows = Object.entries(done || {})
    .filter(([, d]) => d?.line && !d.spoken)
    .map(([id, d]) => ({
      id,
      line: d.line,
      alone: d.stage === "independent",
      t: String(d.again || d.t),
    }));
  const chosen = rows.filter((r) => (shown || []).includes(`${band}/${r.id}`));
  const list = chosen.length
    ? chosen
    : rows
        .filter((r) => r.alone && done[r.id].path === "strong")
        .sort((a, b) => b.t.localeCompare(a.t))
        .slice(0, fallback);
  return list.slice(0, max).sort(epOrder);
}

/** The pages of one book as plain data: [{ kind, … }]. Cover first, one closing page last. */
export function bookPages({
  name,
  band,
  picks,
  gold,
  postcards = [],
  capsules = [],
  extras = [],
  facts,
}) {
  const pages = [{ kind: "cover", name, band, facts }];
  packLines(picks).forEach((items, i, all) =>
    pages.push({ kind: "sentences", items, n: i + 1, of: all.length }),
  );
  chunk(gold, WORDS_PER_PAGE).forEach((items, i, all) =>
    pages.push({ kind: "words", items, n: i + 1, of: all.length }),
  );
  for (const p of postcards) pages.push({ kind: "postcard", ...p });
  for (const c of capsules) pages.push({ kind: "capsule", ...c });
  for (const x of extras) pages.push({ kind: "extra", ...x });
  pages.push({ kind: "end", name });
  return pages;
}

const goldOf = (words, now = Date.now()) =>
  Object.values(words || {})
    .filter((c) => cardState(c, now).stage === "gold")
    .sort((a, b) => String(a.met).localeCompare(String(b.met)));
const wordCard = (I, c) =>
  html`<li class="ks-word">
    <span class="ks-word-pic" aria-hidden="true">${raw(propPicture(c.pic || "book"))}</span
    ><span
      ><strong lang="en">${c.w}</strong> <span lang="es">${c.es}</span><br /><span lang="en"
        >${c.def[0]}</span
      ><br /><em lang="en">${c.ex}</em></span
    >
  </li>`;
const titleOf = (index, band, id) => index?.[band]?.[id] || ["", ""];

function pageHTML(I, p, base) {
  const { band, index } = base;
  const label = (id) => html`<h2 id="${id}"></h2>`;
  switch (p.kind) {
    case "cover":
      return html`<section class="ks-page ks-cover" aria-labelledby="ksCover">
        <h1 id="ksCover" tabindex="-1" data-bc-focus>
          ${I.T("My Year in Bridge City", "Mi año en Ciudad Puente")}
        </h1>
        <p class="ks-name" lang="en">${p.name}</p>
        <p>${pick(I, BAND_MAP[p.band].label)}</p>
        <ul class="ks-facts">
          <li>
            ${I.T(`${p.facts.done} episodes finished`, `${p.facts.done} episodios terminados`)}
          </li>
          <li>
            ${I.T(`${p.facts.alone} done on my own`, `${p.facts.alone} hechos por mi cuenta`)}
          </li>
          <li>
            ${I.T(`${p.facts.gold} gold word cards`, `${p.facts.gold} tarjetas de palabras doradas`)}
          </li>
        </ul>
      </section>`;
    case "sentences":
      return html`<section class="ks-page" aria-labelledby="ksS${p.n}">
        <h2 id="ksS${p.n}">
          ${I.T("Sentences I wrote", "Oraciones que escribí")}
          <span class="bc-small">${p.n} / ${p.of}</span>
        </h2>
        <ul class="ks-lines">
          ${p.items.map(
            (x) =>
              html`<li>
                <blockquote lang="en">${x.line}</blockquote>
                <p class="bc-small">
                  ${pick(I, titleOf(index, band, x.id).slice(0, 2))} ·
                  ${I.T(`Season ${seasonOf(epNumber(x.id))}`, `Temporada ${seasonOf(epNumber(x.id))}`)}${x.alone ? html` · ${I.T("on my own", "por mi cuenta")}` : ""}
                </p>
              </li>`,
          )}
        </ul>
      </section>`;
    case "words":
      return html`<section class="ks-page" aria-labelledby="ksW${p.n}">
        <h2 id="ksW${p.n}">
          ${I.T("My gold words", "Mis palabras doradas")}
          <span class="bc-small">${p.n} / ${p.of}</span>
        </h2>
        <ul class="ks-words">
          ${p.items.map((c) => wordCard(I, c))}
        </ul>
      </section>`;
    case "postcard":
      return html`<section class="ks-page" aria-labelledby="ksP${p.season}">
        <h2 id="ksP${p.season}">
          ${I.T(`Postcard: end of Season ${p.season}`, `Postal: fin de la temporada ${p.season}`)}
        </h2>
        <div class="bc-pic" role="img" aria-label="${I.S(p.alt[0], p.alt[1])}">
          ${raw(panelArt(p.panel, band, { stage: p.season - 1 }))}
        </div>
        <p lang="es">${p.sum[1]}</p>
        <p lang="en" class="bc-small">${p.sum[0]}</p>
        ${p.line ? html`<blockquote lang="en">${p.line}</blockquote>` : ""}
      </section>`;
    case "capsule":
      return html`<section class="ks-page" aria-labelledby="ksC${p.season}">
        <h2 id="ksC${p.season}">
          ${I.T(`My time capsule: Season ${p.season}`, `Mi cápsula del tiempo: temporada ${p.season}`)}
        </h2>
        ${pairHTML(I, p.view, `ksCD${p.season}`)}
      </section>`;
    case "extra":
      return html`<section class="ks-page" aria-label="${I.S(p.title[0], p.title[1])}">
        <h2>${pick(I, p.title)}</h2>
        ${raw(p.html)}
      </section>`;
    default:
      return html`<section class="ks-page ks-end" aria-labelledby="ksEnd">
        <h2 id="ksEnd">${I.T("What I want to write next", "Lo que quiero escribir después")}</h2>
        ${raw('<p class="bc-rule" aria-hidden="true"></p>'.repeat(5))}
        <p class="bc-small">
          ${I.T("This book was put together on this device. Nothing was sent anywhere.", "Este libro se armó en este dispositivo. No se envió nada a ningún lugar.")}
        </p>
      </section>`;
  }
}

const printBar = (I, band, extra = "") =>
  html`${backHTML(I, band)}
    <p class="bc-go no-print">
      <button type="button" class="btn btn-primary" data-bc="print">
        ${icon("print")} ${I.T("Print", "Imprimir")}
      </button>
      ${extra}<span class="bc-small"
        >${I.T("In the print window, choose A4 or Letter. Every page is one sheet.", "En la ventana de impresión, elige A4 o Carta. Cada página es una hoja.")}</span
      >
    </p>`;

export async function yearRoom(I, base) {
  const { band, index } = base;
  const city = loadCity();
  const progress = city.bands[band];
  const done = progress?.done || {};
  const picks = sentencePicks(done, city.shown, band);
  const gold = goldOf(city.words);
  const postcards = [];
  for (const season of [1, 2, 3]) {
    const id = `s${season}-20`;
    if (!done[id]) continue;
    const ep = await loadEpisode(band, id);
    if (ep)
      postcards.push({
        season,
        panel: ep.end[0],
        alt: ep.end[0].alt,
        sum: ep.sum,
        line: done[id].line || "",
      });
  }
  const capsule = loadCapsule();
  const capsules = capsuleOf(capsule, band)
    ? [1, 2, 3]
        .map((season) => ({ season, view: seasonView(capsule, band, season, progress, "", { earlier: (pair) => earlierTexts(progress, pair) }) }))
        .filter((x) => x.view.state === "open" && !x.view.fresh)
    : [];
  const extras = [];
  for (const fn of bookSources) extras.push(...(await fn({ band, city })));
  const facts = {
    done: Object.keys(done).length,
    alone: Object.values(done).filter((d) => d.stage === "independent").length,
    gold: gold.length,
  };
  const pages = bookPages({
    name: getStudentName() || I.S("Me", "Yo"),
    band,
    picks,
    gold,
    postcards,
    capsules,
    extras,
    facts,
  });
  const empty = !picks.length && !gold.length && !postcards.length && !capsules.length;
  return html`<div class="bc ks ks-book" data-band="${band}" data-pages="${pages.length}">
    ${printBar(I, band, html`<a class="btn" href="${pathHref(band, "place")}">${I.T("Choose my sentences", "Elegir mis oraciones")}</a> `)}
    ${empty ? html`<p class="bc-empty">${I.T("Your book fills in as you finish episodes. Finish one on your own and its sentence can go in the book.", "Tu libro se llena a medida que terminas episodios. Termina uno por tu cuenta y su oración puede ir en el libro.")}</p>` : ""}
    ${pages.map((p) => pageHTML(I, p, base))}
  </div>`;
}

// ── the class book ───────────────────────────────────────────────────────────
const DEMO_NAMES = ["Sam", "Rosa", "Ali", "Mei"];
/** Four made-up learners from the episodes' own sample sentences. Marked as an example everywhere they appear. */
export function demoStudents(eps) {
  return DEMO_NAMES.map((name, i) => {
    const mine = eps
      .slice(i * 3, i * 3 + 3)
      .filter((e) => e.line.mode === "write" && e.line.samples?.strong);
    return {
      name: `Example: ${name}`,
      demo: true,
      picks: mine.map((e) => ({ id: e.id, line: e.line.samples.strong, alone: true })),
      gold: eps
        .slice(i * 3, i * 3 + 3)
        .map((e) => ({ ...e.words[0], met: "", pic: e.words[0].pic })),
    };
  });
}
export function classPages({ students, band, stones, sessions, demo }) {
  return [
    { kind: "classcover", band, stones, sessions, demo, count: students.length },
    ...students.map((s) => ({ kind: "student", ...s })),
  ];
}
function classPageHTML(I, p, base) {
  if (p.kind === "classcover")
    return html`<section class="ks-page ks-cover" aria-labelledby="ksCC">
      <h1 id="ksCC" tabindex="-1" data-bc-focus>
        ${I.T("Our class in Bridge City", "Nuestra clase en Ciudad Puente")}
      </h1>
      <p>${pick(I, BAND_MAP[p.band].label)}</p>
      <p class="ks-name" aria-hidden="true">${raw("&nbsp;")}</p>
      <p class="bc-small">${I.T("Class name", "Nombre de la clase")}: ______________________</p>
      <ul class="ks-facts">
        <li>${I.T(`${p.count} student pages`, `${p.count} páginas de estudiantes`)}</li>
        <li>
          ${I.T(`${p.stones} stones in the class bridge`, `${p.stones} piedras en el puente de la clase`)}
        </li>
        <li>${I.T(`${p.sessions} class sessions`, `${p.sessions} sesiones de clase`)}</li>
      </ul>
      ${p.demo ? html`<p class="ks-demo"><strong>${I.T("Example class.", "Clase de ejemplo.")}</strong> ${I.T("These pages use made-up students and the episodes’ own sample sentences. Nothing here is a real student’s work.", "Estas páginas usan estudiantes inventados y las oraciones de muestra de los episodios. Nada de esto es trabajo de un estudiante real.")}</p>` : ""}
    </section>`;
  return html`<section class="ks-page ks-student" aria-labelledby="ksN${base.n}">
    <h2 id="ksN${base.n}" lang="en">${p.name}</h2>
    ${
      p.picks.length
        ? html`<ul class="ks-lines">
            ${p.picks.map(
              (x) =>
                html`<li>
                  <blockquote lang="en">${x.line}</blockquote>
                  <p class="bc-small">
                    ${pick(I, titleOf(base.index, base.band, x.id).slice(0, 2))}${x.alone ? html` · ${I.T("on their own", "por su cuenta")}` : ""}
                  </p>
                </li>`,
            )}
          </ul>`
        : html`<p class="bc-empty">
            ${I.T("No sentences chosen yet.", "Todavía no hay oraciones elegidas.")}
          </p>`
    }
    ${
      p.gold.length
        ? html`<h3>${I.T("Gold words", "Palabras doradas")}</h3>
            <ul class="ks-words">
              ${p.gold.slice(0, 4).map((c) => wordCard(I, c))}
            </ul>`
        : ""
    }
    <p class="bc-small">
      ${I.T("Teacher note", "Nota del docente")}: ____________________________________
    </p>
  </section>`;
}

export async function classBookRoom(I, base, id) {
  const { band, index } = base;
  const city = loadCity();
  const done = city.bands[band]?.done || {};
  const real =
    !id && Object.keys(done).length
      ? [
          {
            name:
              getStudentName() || I.S("This device’s student", "Estudiante de este dispositivo"),
            demo: false,
            picks: fitPicks(sentencePicks(done, city.shown, band)),
            gold: goldOf(city.words),
          },
        ]
      : [];
  const students = real.length ? real : demoStudents(await loadSeason(band, 1).catch(() => []));
  const k = city.extra.klass?.[band];
  const pages = classPages({
    students,
    band,
    stones: k?.stones || 0,
    sessions: Object.keys(k?.sessions || {}).length,
    demo: !real.length,
  });
  const other = real.length
    ? html`<a class="btn" href="${pathHref(band, "classbook/demo")}"
        >${I.T("See the example class", "Ver la clase de ejemplo")}</a
      > `
    : !Object.keys(done).length
      ? ""
      : html`<a class="btn" href="${pathHref(band, "classbook")}"
          >${I.T("Use this device’s work", "Usar el trabajo de este dispositivo")}</a
        > `;
  return html`<div class="bc ks ks-book ks-class" data-band="${band}" data-pages="${pages.length}">
    ${printBar(I, band, other)}
    <p class="bc-small no-print">
      ${I.T("This book uses only the work saved on this device. A real class book needs the students to have used this device.", "Este libro usa solo el trabajo guardado en este dispositivo. Un libro de clase real necesita que los estudiantes hayan usado este dispositivo.")}
    </p>
    ${pages.map((p, n) => classPageHTML(I, p, { n, index, band }))}
  </div>`;
}
