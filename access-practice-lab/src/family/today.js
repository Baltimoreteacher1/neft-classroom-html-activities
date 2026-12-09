// A deterministic ten-minute family plan. The date and band choose only public practice content; checklist state stays
// on this device. This page never reads a learner's answers or sends family information.
import { bandRows, loadEsGuide, loadTalkTable } from "../content.js";
import { i18nFor } from "../i18n.js";
import { BASE, announce, html, storage } from "../util.js";
import { printSheet } from "../print-sheet.js";
import { SKILL_GUIDE } from "./plan.js";

const CHECK_KEY = "accessPracticeLab:v1:family-today:checklist";
const READS_URL = `${BASE}/content/reading-path/library/texts.json`;
let reads;
let talk;
let spanishGuide;

const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const asDate = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const dayOffset = (d) => (d.getDay() + 6) % 7;
export const weekDates = (today) => {
  const monday = new Date(today);
  monday.setDate(monday.getDate() - dayOffset(monday));
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
};
export const wordsFor = (band, date, talkBand) => {
  const rows = [...new Map(
    Object.values(talkBand || {}).flat().flatMap((card) => card.words || [])
      .filter((word) => /^\p{L}[\p{L}'’-]*$/u.test(word.en || "") && word.es)
      .map((word) => [word.en.toLocaleLowerCase(), word]),
  ).values()];
  if (rows.length < 5) return [];
  const start = hash(`${band}:${asDate(date)}:words`) % rows.length;
  return Array.from({ length: 5 }, (_, i) => rows[(start + i) % rows.length]);
};
const oneOf = (rows, key) => rows[hash(key) % rows.length];
const loadReads = async () => {
  if (!reads) reads = await fetch(READS_URL).then((r) => (r.ok ? r.json() : Promise.reject(new Error("read-alouds unavailable"))));
  return reads.items || [];
};
/**
 * The date's talk card, five words and five-minute activity for a band. Pure: `table` is the Talk Table and `activities`
 * the band's rows. "5 minutes tonight" (family/tonight.js) uses this too, so the two never disagree about a day.
 */
export function pickPlan(band, date, { table, activities = [] }) {
  const key = `${band}:${asDate(date)}`;
  const talkBand = table.bands[band] || table.bands["3-5"] || table.bands.K;
  const talk = oneOf(Object.values(talkBand).flat(), `${key}:talk`);
  const short = activities.filter((r) => r.minutes <= 5);
  const activity = oneOf(short.length ? short : activities, `${key}:activity`);
  return { date: asDate(date), talk, words: wordsFor(band, date, talkBand), activity };
}
async function planFor(band, date) {
  const table = (talk ||= await loadTalkTable());
  const activities = await bandRows(band).catch(() => []);
  const plan = pickPlan(band, date, { table, activities });
  spanishGuide ||= await loadEsGuide().catch(() => ({}));
  if (plan.activity) plan.activity.esTitle = spanishGuide[plan.activity.id]?.skill || spanishGuide[plan.activity.id]?.directions || "";
  const shelf = (await loadReads()).filter((r) => ["fiction", "nonfiction", "poetry", "play"].includes(r.kind));
  const read = oneOf(shelf, `${band}:${asDate(date)}:read`);
  return { ...plan, read };
}
const text = (pair, lang) => (Array.isArray(pair) ? pair[lang === "es" ? 1 : 0] : pair?.[lang] || pair?.en) || "";
const dayLabel = (date, lang) => new Intl.DateTimeFormat(lang === "es" ? "es" : "en", { weekday: "long", month: "short", day: "numeric" }).format(date);
const loadChecks = () => {
  try { return JSON.parse(storage.get(CHECK_KEY) || "{}"); } catch { return {}; }
};
const saveChecks = (checks) => storage.set(CHECK_KEY, JSON.stringify(checks));
// The header's EN / ES / EN+ES choice is the only language control; print uses Spanish only in Español mode.
const selectedLang = (I) => (I.spanish ? "es" : "en");
/** Minutes for each part of the plan. The activity uses its own estimate, so the total on the page is honest. */
const PART_MINUTES = { talk: 2, words: 2, read: 2 };
const activityMinutes = (row) => Number(row?.minutes) || 5;
const WEEKDAYS = [
  ["Monday", "Lunes"],
  ["Tuesday", "Martes"],
  ["Wednesday", "Miércoles"],
  ["Thursday", "Jueves"],
  ["Friday", "Viernes"],
];

function printable(week, band, lang) {
  const days = week.map((p, i) => html`<li><strong>${text(WEEKDAYS[i], lang)}</strong><p>${text(p.talk.q, lang)}</p><p>${p.words.map((w) => text(w, lang)).join(" · ")}</p><p>${(lang === "es" ? p.activity?.esTitle : p.activity?.title) || (lang === "es" ? "Elige una actividad de cinco minutos" : "Choose a five-minute activity")}</p><p>${text(p.read?.title, lang)}</p><span>□</span></li>`);
  const title = lang === "es" ? "Plan de práctica en casa · 10 minutos" : "Today at home · 10-minute plan";
  return html`<article class="family-today-print"><h1>${title}</h1><p>${band}</p><h2>${lang === "es" ? "Plan de lunes a viernes" : "Monday–Friday planner"}</h2><ol>${days}</ol><h2>${lang === "es" ? "Mis cinco palabras" : "My five words"}</h2><ul>${week[0].words.map((w) => html`<li>${text(w, lang)}</li>`)}</ul><p>${lang === "es" ? "Práctica, no una calificación." : "Practice, not a grade."}</p></article>`;
}

/** One numbered step: what to do, about how long, and one line for the grown-up. */
const step = (I, n, title, min, body, grown) => html`<li class="panel today-step">
  <h2><span class="today-n" aria-hidden="true">${n}</span> ${title}</h2>
  <p class="fine today-min">${I.T(`About ${min} min`, `Unos ${min} min`)}</p>
  ${body}
  <p class="today-grown"><strong>${I.T("You", "Usted")}</strong> ${grown}</p>
</li>`;

export async function render(ctx) {
  const I = i18nFor(ctx), band = ctx.band;
  const today = new Date();
  const dates = weekDates(today);
  const plans = await Promise.all(dates.map((d) => planFor(band, d)));
  const todayPlan = plans.find((p) => p.date === asDate(today)) || await planFor(band, today);
  const checks = loadChecks()[todayPlan.date] || [];
  const both = (pair) => I.T(text(pair, "en"), text(pair, "es"));
  const act = todayPlan.activity;
  const guide = SKILL_GUIDE[act?.domain] || SKILL_GUIDE.Reading;
  const actMin = activityMinutes(act);
  const total = PART_MINUTES.talk + PART_MINUTES.words + actMin + PART_MINUTES.read;
  const weekLang = selectedLang(I);
  return {
    title: I.S("Today at home", "Hoy en casa"),
    html: html`<article class="family-today" data-family-today>
      <p class="eyebrow">${I.T("For families", "Para familias")} · ${I.T(`Grades ${band}`, `Grados ${band}`)}</p>
      <h1 tabindex="-1">${I.T("Today at home", "Hoy en casa")}</h1>
      <p class="lead">${I.T(`About ${total} minutes. Do the four steps in order. Any language is welcome.`, `Unos ${total} minutos. Hagan los cuatro pasos en orden. Pueden usar cualquier idioma.`)}</p>
      <ol class="today-steps">
        ${step(I, 1, I.T("Talk together", "Conversen"), PART_MINUTES.talk,
          html`<p class="today-q">${both(todayPlan.talk.q)}</p><p>${I.T("Your child can start:", "Su hijo o hija puede empezar así:")} <em>${both(todayPlan.talk.starter)}</em></p>`,
          I.T("Ask the question. Listen to the whole answer. Then ask: “Why?”", "Haga la pregunta. Escuche toda la respuesta. Luego pregunte: “¿Por qué?”"))}
        ${step(I, 2, I.T("Five words", "Cinco palabras"), PART_MINUTES.words,
          html`<ul class="today-words">${todayPlan.words.map((w, i) => html`<li><label><input type="checkbox" data-today-check="${i}" ${checks.includes(i) ? "checked" : ""}> <strong lang="en">${w.en}</strong> <span lang="es">${w.es}</span></label><button class="btn small" type="button" data-today-say="${w.en}">${I.T("Hear it", "Escuchar")}<span class="visually-hidden"> ${w.en}</span></button></li>`)}</ul>`,
          I.T("Press Hear it. Your child says the word back. Check the box.", "Toque Escuchar. Su hijo o hija repite la palabra. Marque la casilla."))}
        ${step(I, 3, I.T("One short activity", "Una actividad corta"), actMin,
          act
            ? html`<p>${I.T(`Your child ${guide.child[0]}.`, `Su hijo o hija ${guide.child[1]}.`)}</p><p class="fine" lang="${I.spanish && act.esTitle ? "es" : "en"}">${I.spanish ? act.esTitle || act.title : act.title}</p><a class="btn btn-primary" href="${BASE}/${act.domain}/${act.level}/${act.id}?grades=${encodeURIComponent(band)}">${I.T("Start the activity", "Empezar la actividad")}</a>`
            : html`<p>${I.T("No short activity is ready for this grade today.", "Hoy no hay una actividad corta para este grado.")}</p>`,
          I.T(...guide.grown))}
        ${step(I, 4, I.T("Read aloud", "Lean en voz alta"), PART_MINUTES.read,
          html`<h3>${both(todayPlan.read.title)}</h3><p>${both([text(todayPlan.read.text, "en").split("\n")[0], text(todayPlan.read.text, "es").split("\n")[0]])}</p><a class="btn" href="${BASE}/reading-path/library?grades=${encodeURIComponent(band)}">${I.T("More read-alouds", "Más lecturas")}</a>`,
          I.T("Read it out loud. Your child reads it after you.", "Léalo en voz alta. Su hijo o hija lo lee después de usted."))}
      </ol>
      <details class="fam-fold today-week-fold">
        <summary>${I.T("This week and printing", "Esta semana e imprimir")}</summary>
        <ol class="today-week">${plans.map((p, i) => html`<li><strong>${dayLabel(dates[i], weekLang)}</strong>: ${both(p.talk.q)} <span>· ${p.words.map((w) => w.en).join(", ")}</span></li>`)}</ol>
        <button class="btn" type="button" data-today-print>${I.T("Print Monday–Friday planner", "Imprimir el plan de lunes a viernes")}</button>
      </details>
      <p class="fine">${I.T("Practice, not a grade. The plan changes each day. Your checkmarks stay on this device.", "Es práctica, no una calificación. El plan cambia cada día. Sus marcas quedan en este dispositivo.")}</p>
    </article>`,
  };
}

export function onClick(e, ctx, I = i18nFor(ctx)) {
  const say = e.target.closest?.("[data-today-say]");
  if (say) { import("../speech.js").then(({ speak }) => speak(say.dataset.todaySay)); return true; }
  if (e.target.closest?.("[data-today-print]")) {
    const selected = selectedLang(I), dates = weekDates(new Date()), plans = dates.map(async (d) => planFor(ctx.band, d));
    Promise.all(plans)
      .then((week) => printSheet(printable(week, ctx.band, selected)))
      .catch(() => announce(I.S("The planner could not load. Connect and try again.", "No se pudo cargar el plan. Conéctate e inténtalo de nuevo.")));
    return true;
  }
  return false;
}

export function onChange(e, ctx) {
  const input = e.target.closest?.("[data-today-check]");
  if (!input) return;
  const date = asDate(new Date()), all = loadChecks(), checks = new Set(all[date] || []), n = Number(input.dataset.todayCheck);
  input.checked ? checks.add(n) : checks.delete(n);
  all[date] = [...checks].sort();
  for (const old of Object.keys(all).sort().slice(0, Math.max(0, Object.keys(all).length - 14))) delete all[old];
  saveChecks(all);
}
