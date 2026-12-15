// One skill for families (/family/practice?skill=<Domain>&grades=<band>): where the Family Hub's four domain cards land.
//
// Joel, 2026-12-11: families choose a grade, then "either family conference or one of the domains to practice which
// then leads to the activities which are organized, easy to follow, easy to access". So this page is one skill only,
// top to bottom: a switch to the other three skills, how to help (what your child does, what you do, one thing to say),
// one Start button for a short set picked for this device, then every activity in the skill in three steps (more
// support, some support, more independence), each a numbered list with its length, what kind of task it is, a Done
// mark from this device, and a Start link. Nothing here is a score.
import { bandRows } from "../content.js";
import { estimateMinutes } from "../learning.js";
import { withReturn } from "../intro/return-bar.js";
import { isActivityComplete, loadRecord } from "../store.js";
import { BASE, ensureStylesheet, html, icon } from "../util.js";
import { MINUTES, familyPatch, getFamily } from "./state.js";
import { SKILL_GUIDE, playlistHref, sessionMinutes, sessionOptions } from "./plan.js";
import { levelClick, levelHTML, myLevel } from "../my-tools.js";
import { readLevel } from "../../../shared/activity-tools/level.js";
import { SKILLS, skillIcon, skillName } from "./ui.js";

const DEFAULT_LENGTH = 5;
const STEP_OF_LEVEL = { l1_2: "A", l3_4: "B", l5_6: "C" };
const P = (en, es) => [en, es];

/** The three steps, in the order a family moves through them. Levels without activities are left out. */
export const STEPS = Object.freeze([
  {
    level: "A",
    name: P("Step 1 · More support", "Paso 1 · Más apoyo"),
    hint: P("Most children start here.", "La mayoría de los niños empiezan aquí."),
  },
  {
    level: "B",
    name: P("Step 2 · Some support", "Paso 2 · Algo de apoyo"),
    hint: P("When Step 1 feels easy.", "Cuando el Paso 1 se sienta fácil."),
  },
  {
    level: "C",
    name: P("Step 3 · More independence", "Paso 3 · Más independencia"),
    hint: P("Longer texts and fuller answers.", "Textos más largos y respuestas más completas."),
  },
]);

/** What a task asks the child to do, in plain words. Unknown types show no label rather than a code name. */
export function taskKind(type, domain) {
  if (type === "constructed")
    return domain === "Speaking"
      ? P("Say an answer", "Decir una respuesta")
      : domain === "Writing"
        ? P("Write an answer", "Escribir una respuesta")
        : P("Short answer", "Respuesta corta");
  return (
    {
      multipleChoice: P("Choose the answer", "Elegir la respuesta"),
      multiSelect: P("Choose all that fit", "Elegir todas las correctas"),
      order: P("Put in order", "Poner en orden"),
      cloze: P("Fill in the blanks", "Completar los espacios en blanco"),
      sort: P("Sort into groups", "Ordenar en grupos"),
      hotText: P("Tap the words", "Tocar las palabras"),
      worksheet: P("Printable page", "Hoja para imprimir"),
    }[type] || null
  );
}

/** The skill a family asked for, or "" when the URL names none of the four. */
export const domainFrom = (value) => (SKILLS.includes(value) ? value : "");

/** The activities of one skill, grouped by step, in the content's own order. Empty steps are dropped. */
export function stepsFor(rows, domain) {
  return STEPS.map((s) => ({
    ...s,
    rows: rows.filter((r) => r.domain === domain && r.level === s.level),
  })).filter((s) => s.rows.length);
}

// Every activity opened here carries ?intro=fam<Domain>, so its page shows one "Back to <Skill> practice" button.
const activityHref = (row, band) => withReturn(`${BASE}/${row.domain}/${row.level}/${row.id}?grades=${band}`, `fam${row.domain}`);
const domainHref = (d, band) => `${BASE}/family/practice?skill=${d}&grades=${band}`;

function switchHTML(I, domain, band) {
  return html`<nav class="fd-switch" aria-label="${I.S("Choose a skill", "Elija una destreza")}">
    ${SKILLS.map(
      (d) =>
        html`<a
          class="fd-switch-link d-${d.toLowerCase()}"
          href="${domainHref(d, band)}"
          aria-current="${d === domain ? "page" : "false"}"
          >${skillIcon(d)}<span>${skillName(I, d)}</span></a
        >`,
    )}
  </nav>`;
}

// A brief rehearsal using everyday objects and situations, independent of the scored activities.
const PARTNER = {
  Listening: {
    prompt: P("First touch your nose. Then clap twice. What did you do first?", "Primero toca tu nariz. Luego aplaude dos veces. ¿Qué hiciste primero?"),
    frame: P("First I ___. Then I ___.", "Primero ___. Luego ___."),
    follow: P("Switch roles. Give me two new directions.", "Cambiemos de papel. Dame dos instrucciones nuevas."),
  },
  Reading: {
    prompt: P("Read this together. The dog shook rain off its fur. How do you know the dog was wet?", "Lean juntos. El perro se sacudió la lluvia del pelo. ¿Cómo sabes que estaba mojado?"),
    frame: P("The words ___ tell me the dog was wet.", "Las palabras ___ me dicen que el perro estaba mojado."),
    follow: P("Point to the words that helped you.", "Señala las palabras que te ayudaron."),
  },
  Speaking: {
    prompt: P("Would you rather visit a park or a library? Tell me why.", "¿Qué prefieres visitar, un parque o una biblioteca? Dime por qué."),
    frame: P("I would pick ___ because ___.", "Elegiría ___ porque ___."),
    follow: P("What would we do there together?", "¿Qué haríamos allí juntos?"),
  },
  Writing: {
    prompt: P("Look around. Write a clue about an object without naming it. You can tell me what to write.", "Mira a tu alrededor. Escribe una pista sobre un objeto sin nombrarlo. Puedes decirme qué escribir."),
    frame: P("It looks like ___. I use it to ___.", "Se parece a ___. Lo uso para ___."),
    follow: P("Read your clue to me. If I guess wrong, add one detail.", "Léeme tu pista. Si no adivino, agrega un detalle."),
  },
};

function partnerHTML(I, domain) {
  const { prompt, frame, follow } = PARTNER[domain];
  return html`<details class="fd-partner">
    <summary>${I.T("Try a warm-up together", "Practiquen juntos antes de empezar")}</summary>
    <div>
      <strong>${I.T("You say", "Diga")}</strong>
      <p>${I.T(...prompt)}</p>
      <div class="fd-audio no-print">
        <button type="button" class="ghost small" data-say="${prompt[0]}">${icon("volume")} ${I.T("Hear English", "Escuchar en inglés")}</button>
        <button type="button" class="ghost small" data-say-es="${prompt[1]}">${icon("volume")} ${I.T("Hear Spanish", "Escuchar en español")}</button>
      </div>
      <details>
        <summary>${I.T("Need a sentence starter?", "¿Necesitan ayuda para empezar la oración?")}</summary>
        <p>${I.TARGET(...frame)}</p>
      </details>
      <strong>${I.T("Then say", "Luego diga")}</strong>
      <p>${I.T(...follow)}</p>
    </div>
  </details>`;
}

function helpHTML(I, domain) {
  const g = SKILL_GUIDE[domain];
  return html`<ul class="fd-roles">
    <li>
      <strong>${I.T("Your child", "Su hijo o hija")}</strong>
      ${I.T(`${g.child[0]}.`, `${g.child[1]}.`)}
    </li>
    <li><strong>${I.T("You", "Usted")}</strong> ${I.T(...g.grown)}</li>
    <li><strong>${I.T("You can say", "Puede decir")}</strong> “${I.T(...g.say)}”</li>
  </ul>`;
}

function startHTML(I, { set, minutes, band, domain }) {
  const title = I.S(...DOMAIN_TITLE[domain]);
  const about = set.length ? sessionMinutes(set) : minutes;
  return html`<section class="fd-start" aria-labelledby="fdStartTitle">
    <h2 id="fdStartTitle">${I.T("Start here", "Empiece aquí")}</h2>
    <p>
      ${I.T("A short set picked for your child. It starts with work your child has not finished yet.", "Un grupo corto elegido para su hijo o hija. Empieza con lo que todavía no ha terminado.")}
    </p>
    <div class="fd-len" role="group" aria-labelledby="fdLenLabel">
      <span class="fd-len-label" id="fdLenLabel">${I.T("How long?", "¿Cuánto tiempo?")}</span>
      ${MINUTES.map((m) => html`<button type="button" class="band-btn" data-fd-minutes="${m}" aria-pressed="${String(m === minutes)}">${I.T(`${m} min`, `${m} min`)}</button>`)}
    </div>
    ${
      set.length
        ? html`<a
            class="btn btn-primary btn-big fd-go"
            href="${withReturn(playlistHref(set, title, band), `fam${domain}`)}"
            data-family-domain="start"
            >${icon("play")} ${I.T(`Start · about ${about} min`, `Empezar · unos ${about} min`)}</a
          >`
        : html`<p class="fine">
            ${I.T("Everything here is done. Pick any activity below to practice again.", "Todo está hecho. Elija cualquier actividad abajo para practicar otra vez.")}
          </p>`
    }
    <p class="fine">
      ${I.T("Minutes are estimates. Stop any time.", "Los minutos son aproximados. Pueden parar cuando quieran.")}
    </p>
  </section>`;
}

function rowHTML(I, row, n, band, done) {
  const kind = taskKind(row.type, row.domain);
  const mins = estimateMinutes([row]);
  return html`<li class="fd-act${done ? " is-done" : ""}">
    <span class="fd-act-n" aria-hidden="true">${done ? icon("check") : n}</span>
    <span class="fd-act-body">
      <strong lang="en">${row.title}</strong>
      <small
        >${I.T(`About ${mins} min`, `Unos ${mins} min`)}${kind ? html` · ${I.T(kind[0], kind[1])}` : ""}${done ? html` · <span class="fd-done">${I.T("Done", "Hecho")}</span>` : ""}</small
      >
    </span>
    <a
      class="btn fd-act-go"
      href="${activityHref(row, band)}"
      >${done ? I.T("Again", "Otra vez") : I.T("Start", "Empezar")}<span class="visually-hidden">
        ${row.title}</span
      ></a
    >
  </li>`;
}

function stepHTML(I, step, band, doneOf, open) {
  const done = step.rows.filter((r) => doneOf(r)).length;
  const preview = 6;
  const remaining = step.rows.length - preview;
  const rows = (start, end) => step.rows.slice(start, end).map((r, i) => rowHTML(I, r, start + i + 1, band, doneOf(r)));
  return html`<details class="fd-step" ${open ? "open" : ""}>
    <summary>
      <span class="fd-step-name">${I.T(step.name[0], step.name[1])}</span>
      <span class="fd-step-meta"
        >${I.T(`${done} of ${step.rows.length} done`, `${done} de ${step.rows.length} hechas`)} ·
        ${I.T(step.hint[0], step.hint[1])}</span
      >
    </summary>
    <ol class="fd-acts">${rows(0, preview)}</ol>
    ${remaining > 0 ? html`<details class="fd-extra">
      <summary>${remaining === 1
        ? I.T("One more activity", "Una actividad más")
        : I.T(`${remaining} more activities`, `${remaining} actividades más`)}</summary>
      <ol class="fd-acts" start="${preview + 1}">${rows(preview)}</ol>
    </details>` : ""}
  </details>`;
}

/** Done marks from this device, read once per step (one record per skill and level). */
function doneReader(band) {
  const cache = new Map();
  return (row) => {
    const key = `${row.domain}:${row.level}`;
    if (!cache.has(key)) cache.set(key, loadRecord(band, row.domain, row.level));
    return isActivityComplete(cache.get(key), row.id);
  };
}

export async function render(ctx, I, domain) {
  const picture = ["Speaking", "Listening"].includes(domain)
    ? await import("./picture-talk.js").then(m => m.pictureHTML(I, domain)).catch(() => "")
    : "";
  await ensureStylesheet("../shared/activity-tools/activity-tools.css");
  const band = ctx.band;
  const minutes = getFamily(ctx.prefs).minutes || DEFAULT_LENGTH;
  const rows = await bandRows(band).catch(() => []);
  const steps = stepsFor(rows, domain);
  const set = rows.length
    ? sessionOptions({ rows, band, minutes, tiers: ctx.prefs.tiers }).oneSkill[domain] || []
    : [];
  const doneOf = doneReader(band);
  // Open the first step that still has something left; every step stays one tap away.
  const atLevel = readLevel() ? steps.findIndex((s) => s.level === STEP_OF_LEVEL[myLevel()]) : -1;
  const openAt = atLevel >= 0 ? atLevel : Math.max(0, steps.findIndex((s) => s.rows.some((r) => !doneOf(r))));
  const name = I.pair(`hub.skill.name.${domain}`);
  const g = band.replace("-", "–");
  const grade = band === "K" ? P("Kindergarten", "Kínder") : /^\d$/.test(band) ? P(`Grade ${g}`, `${g}.º grado`) : P(`Grades ${g}`, `Grados ${g}`);
  const total = steps.reduce((n, s) => n + s.rows.length, 0);
  return {
    title: I.S(`${DOMAIN_TITLE[domain][0]} · Families`, `${DOMAIN_TITLE[domain][1]} · Familias`),
    html: html`<article class="fd-page d-${domain.toLowerCase()}" aria-labelledby="fdTitle">
      <p class="fd-back no-print">
        <a href="${BASE}/family-start"
          >${icon("arrow-left")}
          ${I.T("Back to the family page", "Volver a la página para familias")}</a
        >
      </p>
      <header class="fd-head">
        <span class="fd-head-ic" aria-hidden="true">${skillIcon(domain)}</span>
        <div>
          <p class="fd-eyebrow">
            ${I.T(`${grade[0]} · ${total} activities`, `${grade[1]} · ${total} actividades`)}
            · <a href="${BASE}/family-start#fsPick">${I.T("Change grade", "Cambiar el grado")}</a>
          </p>
          <h1 id="fdTitle" tabindex="-1">${I.T(...DOMAIN_TITLE[domain])}</h1>
        </div>
      </header>
      ${switchHTML(I, domain, band)}
      ${levelHTML(I)}
      ${picture}
      <div class="fd-top">
        ${startHTML(I, { set, minutes, band, domain })}
        <section class="fd-help" aria-labelledby="fdHelpTitle">
          <h2 id="fdHelpTitle">${I.T("How to help", "Cómo ayudar")}</h2>
          ${helpHTML(I, domain)}
          ${partnerHTML(I, domain)}
        </section>
      </div>
      <section class="fd-steps" aria-labelledby="fdAllTitle">
        <h2 id="fdAllTitle">
          ${I.T(`All ${name.en.toLowerCase()} activities`, `Todas las actividades para ${name.es.toLowerCase()}`)}
        </h2>
        <p>
          ${I.T("Three steps, from more help to more independence. Go in order, or pick any activity. Done marks are saved on this device only.", "Tres pasos, de más ayuda a más independencia. Sigan el orden o elijan cualquier actividad. Lo que terminen se marca solo en este dispositivo.")}
        </p>
        ${steps.length ? steps.map((s, i) => stepHTML(I, s, band, doneOf, i === openAt)) : html`<p class="fine">${I.T("No activities are ready for this grade yet.", "Todavía no hay actividades para este grado.")}</p>`}
      </section>
      <p class="fd-foot no-print">
        <a class="btn btn-secondary" href="${BASE}/family-start"
          >${icon("arrow-left")} ${I.T("Family page", "Página para familias")}</a
        >
        <a class="btn btn-secondary" href="/access-guide/families/conference-guide/"
          >${icon("speaking")}
          ${I.T("Parent–teacher conference", "Conferencia con el maestro o la maestra")}</a
        >
      </p>
    </article>`,
  };
}

const DOMAIN_TITLE = {
  Listening: P("Listening practice", "Práctica para escuchar"),
  Reading: P("Reading practice", "Práctica de lectura"),
  Speaking: P("Speaking practice", "Práctica para hablar"),
  Writing: P("Writing practice", "Práctica de escritura"),
};

export function onClick(e, ctx) {
  const level = levelClick(e);
  if (level) {
    // The short set and the open step both follow the level; the other steps stay one tap away.
    ctx.setPrefs({ tiers: { ...ctx.prefs.tiers, ...Object.fromEntries(SKILLS.map((d) => [d, STEP_OF_LEVEL[level]])) } });
    ctx.rerender();
    return true;
  }
  const m = e.target.closest?.("[data-fd-minutes]");
  if (!m) return false;
  const minutes = Number(m.dataset.fdMinutes);
  if (!MINUTES.includes(minutes)) return false;
  ctx.setPrefs(familyPatch(ctx.prefs, { minutes }));
  ctx.rerender();
  return true;
}
