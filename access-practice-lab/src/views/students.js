// Student Hub (/students): the student door. Three steps, each one a URL so Back always works:
//   1. grade (?pick=, or the grade this device chose before; K, 1 and 2–3 go to their own early hub at /early),
//   2. "What do you want to do today?": six big picture doors into existing places (destinations come from
//      src/sitemap.js) plus one-click "Start practicing",
//   3. smart start (?skill= then ?support=): skill, then how much help, then a real five-activity Jump in set
//      (src/quick-start.js), started as a practice session so it ends on the "You finished!" screen.
// Continue appears only when this device has real unfinished work (the same rules as the home Continue card).
import { keepInView } from "../keep-in-view.js";
import { rememberAudience } from "../audience.js";
import { isEarlyBand } from "../bands.js";
import { bandDomains, findActivity, loadStudioIndex } from "../content.js";
import { getEngagement, myWeek, saveEngagement } from "../engagement.js";
import { activeGradeFocus } from "../grade-focus.js";
import { GRADE_PICKS, currentPick, resolvePick } from "../grade-bands.js";
import { latestModuleResume } from "../home-resume.js";
import { i18nFor } from "../i18n.js";
import { loadStudio } from "../lang/studio.js";
import { jumpSetAttrs, pickSet, practicePool } from "../quick-start.js";
import { loadRecord, needsReview } from "../store.js";
import { BASE, CORE_DOMAINS, DOMAIN_META, TIERS, ensureStylesheet, html, icon, raw } from "../util.js";
import { continueTarget, recentRoom } from "./home-start.js";
import {
  backHTML,
  crumbsFor,
  doorHTML,
  doors,
  gradePickerHTML,
  hubUrl,
  previewHTML,
  stepFor,
  stepsHTML,
} from "./students-nav.js";

export { doors };

const SKILLS = [...CORE_DOMAINS, "mix"];
const SUPPORT_LABEL = {
  A: ["More support", "Más apoyo"],
  B: ["Some support", "Algo de apoyo"],
  C: ["More on my own", "Más por mi cuenta"],
};

/** Where a band's Student Hub is: the early hub for K–3, this page for grades 3–8. */
export const studentHubHref = (band) =>
  isEarlyBand(band) ? `${BASE}/early?grades=${band}` : `${BASE}/students?grades=${band}`;

/** A ?pick= value: a picker id ("4-5"), or a content band a shared link may carry ("3-5" opens Grades 4–5). */
export function pickFrom(value) {
  if (GRADE_PICKS.some((p) => p.id === value)) return value;
  return GRADE_PICKS.find((p) => p.content.includes(value))?.id || "";
}

const FIND_DOOR = (band) => ({
  id: "find",
  icon: "search",
  href: `${BASE}/search?for=student&grades=${band}`,
  name: ["Find all activities", "Buscar todas las actividades"],
  line: ["Search every activity.", "Busca todas las actividades."],
});

const MORE_PLACES = [
  {
    id: "adventures",
    href: "/language-adventures/",
    name: ["Story Adventures", "Aventuras con cuentos"],
    line: ["Make choices in a story, then speak and write about them.", "Toma decisiones en un cuento y luego habla y escribe sobre ellas."],
  },
  {
    id: "studios",
    href: "/studios/language",
    name: ["Language Studios", "Estudios del lenguaje"],
    line: ["Build words, rehearse ideas, and revise your writing.", "Forma palabras, ensaya ideas y revisa tu escritura."],
  },
];

export function transferStep(domain) {
  if (domain === "Speaking" || domain === "Writing") return MORE_PLACES[1];
  return MORE_PLACES[0];
}

export function transferHTML(I, domain, title = "") {
  const place = transferStep(domain);
  const domainName = DOMAIN_META[domain];
  return html`<section class="stu-transfer panel" aria-labelledby="stuTransferTitle">
    <div>
      <h2 id="stuTransferTitle">${I.T("Use what you practiced", "Usa lo que practicaste")}</h2>
      <p>${title ? html`${I.T("You worked on", "Trabajaste en")} <span lang="en">${title}</span>. ` : ""}${domainName ? I.T(`Now try ${domainName.name.toLowerCase()} in a different activity.`, `Ahora prueba ${domainName.es.toLowerCase()} en otra actividad.`) : I.T("Try a new kind of language activity.", "Prueba otra actividad de lenguaje.")}</p>
    </div>
    <a class="btn btn-primary" href="${place.href}" data-transfer-step>${I.T(...place.name)} ${icon("arrow-right")}</a>
  </section>`;
}

/** Real unfinished work on this device for the band, or null (never a made-up "continue"). */
async function resumeTarget(I, ctx, band) {
  const engagement = getEngagement(ctx.prefs);
  const resume = engagement.activeSession?.band === band ? engagement.activeSession : null;
  const studio = loadStudio();
  const idx = await loadStudioIndex().catch(() => null);
  const open = Object.entries(studio.missions || {})
    .filter(([, m]) => m.started && !m.done)
    .sort(
      ([, a], [, b]) =>
        (Date.parse(b.updatedAt || b.started || "") || 0) -
        (Date.parse(a.updatedAt || a.started || "") || 0),
    )[0];
  const domains = await bandDomains(band).catch(() => ({}));
  const target = continueTarget(I, {
    band,
    resume,
    openMission: open
      ? { id: open[0], started: open[1].started, updatedAt: open[1].updatedAt }
      : null,
    journey: null,
    recent: recentRoom(band, domains, activeGradeFocus(ctx.prefs, band)),
    moduleResume: latestModuleResume({ band, studio, index: idx || {} }),
  });
  return target && target.kind !== "start" && target.href?.startsWith(BASE) ? target : null;
}

/** "My week": practice days against the learner's own goal, the skills touched, and one next skill (src/engagement.js myWeek). */
function weekHTML(I, w, { pick, band }) {
  const goalLine = w.reached
    ? I.T(`Goal reached: ${w.done} of ${w.goal} practice days. Nice steady work!`, `Meta alcanzada: ${w.done} de ${w.goal} días de práctica. ¡Buen trabajo constante!`)
    : w.any
      ? I.T(`${w.done} of ${w.goal} practice days this week`, `${w.done} de ${w.goal} días de práctica esta semana`)
      : I.T(`Your week starts with one activity. Goal: ${w.goal} days.`, `Tu semana empieza con una actividad. Meta: ${w.goal} días.`);
  const dayLabel = (d) =>
    `${I.S(d.name[0], d.name[1])}: ${d.done ? I.S("practiced", "practicaste") : d.future ? I.S("not yet", "todavía no") : I.S("no practice", "sin práctica")}`;
  return html`<section class="stu-week" aria-labelledby="stuWeekTitle">
    <div class="stu-week-head">
      <h2 id="stuWeekTitle">${I.T("My week", "Mi semana")}</h2>
      <p class="stu-week-goal" data-week-line>${goalLine}</p>
    </div>
    <ol class="stu-week-days" aria-label="${I.S("Practice days this week", "Días de práctica esta semana")}">
      ${w.week.map(
        (d) => html`<li class="stu-day${d.done ? " is-done" : ""}${d.today ? " is-today" : ""}" title="${dayLabel(d)}"
          ><span aria-hidden="true">${I.S(d.letter[0], d.letter[1])}</span
          ><span class="visually-hidden">${dayLabel(d)}</span></li
        >`,
      )}
    </ol>
    <ul class="stu-week-skills" role="list" aria-label="${I.S("Skills practiced this week", "Destrezas practicadas esta semana")}">
      ${CORE_DOMAINS.map((d) => {
        const n = w.skills[d];
        return html`<li class="stu-week-skill is-${d.toLowerCase()}${n ? " is-done" : ""}"
          >${icon(DOMAIN_META[d].icon)}<span
            ><strong>${I.T(DOMAIN_META[d].name, DOMAIN_META[d].es)}</strong
            ><span>${n ? I.T(`${n} this week`, `${n} esta semana`) : I.T("not yet", "todavía no")}</span></span
          ></li
        >`;
      })}
    </ul>
    <div class="stu-week-foot">
      ${
        w.next
          ? html`<a class="btn btn-primary stu-week-next" href="${hubUrl(pick, band, { skill: w.next })}" data-week-next="${w.next}"
              >${I.T(`Next: try ${DOMAIN_META[w.next].name}`, `Siguiente: prueba ${DOMAIN_META[w.next].es}`)} ${icon("arrow-right")}</a
            >`
          : w.any
            ? html`<p class="fine">${I.T("All four skills this week. Pick any one to keep going.", "Las cuatro destrezas esta semana. Elige una para seguir.")}</p>`
            : ""
      }
      <label class="stu-week-pick"
        ><span>${I.T("My goal", "Mi meta")}</span
        ><select data-week-goal>
          ${[3, 4, 5, 7].map((n) => html`<option value="${n}" ${n === w.goal ? raw("selected") : ""}>${I.T(`${n} days a week`, `${n} días por semana`)}</option>`)}
        </select></label
      >
    </div>
  </section>`;
}

const chip = (href, on, label, attrs = "") =>
  html`<a class="stu-chip" href="${href}" aria-current="${on ? "true" : "false"}" ${attrs}
    >${label}</a
  >`;

const SKILL_LINE = {
  Listening: ["Hear and understand", "Escucha y entiende"],
  Speaking: ["Say it out loud", "Dilo en voz alta"],
  Reading: ["Read and think", "Lee y piensa"],
  Writing: ["Write your ideas", "Escribe tus ideas"],
  mix: ["All four skills", "Las cuatro destrezas"],
};

/** Skill, then help, then Start. Each choice is a link so the URL holds the state. */
function smartHTML(I, { pick, band, skill, support, pool }) {
  const skillName = (d) =>
    d === "mix" ? I.T("Surprise me", "Sorpréndeme") : I.T(DOMAIN_META[d].name, DOMAIN_META[d].es);
  const skillIcon = (d) => icon(d === "mix" ? "sparkle" : DOMAIN_META[d].icon);
  const skills = SKILLS.filter((d) => d === "mix" || pool.atLevel.some((r) => r.domain === d));
  const set =
    skill && support
      ? pickSet(pool.atLevel, pool.isDone, { domain: skill === "mix" ? "" : skill })
      : [];
  const title =
    skill === "mix" || !skill
      ? I.S("Quick practice · all four skills", "Práctica rápida · las cuatro destrezas")
      : I.S(
          `Quick practice · ${DOMAIN_META[skill].name}`,
          `Práctica rápida · ${DOMAIN_META[skill].es}`,
        );
  return html`<section class="stu-smart" id="stuSmart" aria-labelledby="stuSmartTitle">
    <h2 id="stuSmartTitle">${I.T("Practice a skill", "Practica una destreza")}</h2>
    <div class="stu-q" role="group" aria-labelledby="stuQ1">
      <p class="stu-q-label" id="stuQ1">${I.T("Pick one.", "Elige una.")}</p>
      <div class="stu-skills">
        ${skills.map((d) => html`<a class="stu-skill is-${d}" href="${hubUrl(pick, band, { skill: d, ...(support ? { support } : {}) })}" aria-current="${d === skill ? "true" : "false"}" data-student-skill="${d}"><span class="stu-skill-ico" aria-hidden="true">${skillIcon(d)}</span><strong>${skillName(d)}</strong><span class="stu-skill-line">${I.T(...SKILL_LINE[d])}</span></a>`)}
      </div>
    </div>
    ${
      skill
        ? html`<div class="stu-q" role="group" aria-labelledby="stuQ2">
            <p class="stu-q-label" id="stuQ2">
              ${I.T("More help, or more on your own?", "¿Más ayuda o más por tu cuenta?")}
            </p>
            <div class="stu-chips">
              ${pool.levels.map((l) => chip(hubUrl(pick, band, { skill, support: l }), l === support, html`<strong>${I.T(...SUPPORT_LABEL[l])}</strong><span>${I.T(TIERS[l].name, TIERS[l].es)}</span>`, `data-student-support="${l}"`))}
            </div>
          </div>`
        : ""
    }
    ${
      set.length
        ? html`<div class="stu-q stu-ready">
            <p class="stu-q-label">
              ${I.T(`Ready: ${set.length} short activities`, `Listo: ${set.length} actividades cortas`)}
            </p>
            <a
              class="btn btn-primary btn-big stu-start"
              ${jumpSetAttrs(band, set, title)}
              data-student-start
              >${I.T("Start", "Empezar")} ${icon("arrow-right")}</a
            >
          </div>`
        : skill && support
          ? html`<p class="fine">
              ${I.T("Nothing to practice here yet. Try another skill.", "Todavía no hay práctica aquí. Prueba otra destreza.")}
            </p>`
          : ""
    }
  </section>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  await ensureStylesheet("students.css");
  rememberAudience("student");
  const route = ctx.route || {};
  const asked = route.pick === "choose";
  const fromUrl = pickFrom(route.pick);
  const pick = asked
    ? ""
    : fromUrl || (ctx.prefs.gradePick ? currentPick(ctx.band, ctx.prefs.gradePick, ctx.bands) : "");
  if (fromUrl && fromUrl !== ctx.prefs.gradePick) ctx.setPrefs({ gradePick: fromUrl });
  const band = pick ? resolvePick(pick, ctx.bands).band : "";
  const skill = SKILLS.includes(route.skill) ? route.skill : "";
  const gradeName = GRADE_PICKS.find((p) => p.id === pick)?.name || ["", ""];
  const head = html`<header class="stu-head">
    <h1 id="stuTitle" tabindex="-1">
      ${I.T("What do you want to do today?", "¿Qué quieres hacer hoy?")}
    </h1>
    ${band ? "" : html`<p class="lead">${I.T("Choose your grade to begin. You can change it anytime.", "Elige tu grado para empezar. Puedes cambiarlo cuando quieras.")}</p>`}
  </header>`;
  const title = I.S(
    "Students: what do you want to do today?",
    "Estudiantes: ¿qué quieres hacer hoy?",
  );
  if (!band || isEarlyBand(band))
    return {
      title,
      html: html`<article class="stu-page" aria-labelledby="stuTitle">
        ${crumbsFor(I, { pick, band, gradeName })}
        ${stepsHTML(I, 1)}
        ${head}
        ${band ? html`<p class="lead"><a class="btn btn-primary btn-big" href="${studentHubHref(band)}" data-student-early>${I.T("Open your practice", "Abre tu práctica")} ${icon("arrow-right")}</a></p>` : ""}
        ${gradePickerHTML(I, pick)}
        ${previewHTML(I)}
      </article>`,
    };
  const weekStyles = Promise.all([ensureStylesheet("my-week.css"), ensureStylesheet("subjects.css")]);
  const { subjectCardsHTML } = await import("../subjects/cards.js");
  const pool = await practicePool({ band, prefs: ctx.prefs }, { level: route.support });
  const support = pool.levels.includes(route.support) ? route.support : "";
  const quick = pickSet(pool.atLevel, pool.isDone);
  const resume = await resumeTarget(I, ctx, band);
  const last = getEngagement(ctx.prefs).lastSession;
  const lastItems = last?.band === band
    ? (await Promise.all((last.ids || []).map((id) => findActivity(id).catch(() => null)))).filter(Boolean)
    : [];
  const lastItem = lastItems.reverse().find((item) => {
    const result = loadRecord(item.band, item.domain, item.level).results?.[item.activity.id];
    return result?.date && Date.parse(result.date) >= Date.parse(last.started) && !needsReview(result);
  });
  const step = stepFor({ band, skill, support });
  const skillLabel =
    skill && skill !== "mix"
      ? I.S(DOMAIN_META[skill].name, DOMAIN_META[skill].es)
      : I.S("All four skills", "Las cuatro destrezas");
  await weekStyles;
  const nowBlock = resume
      ? html`<section class="stu-now" aria-label="${I.S("Start here", "Empieza aquí")}">
          <a class="stu-now-main" href="${resume.href}" data-student-door="continue">
            <span class="stu-now-text"><strong>${I.T("Continue where I left off", "Seguir donde lo dejé")}</strong><span>${resume.title}</span></span>
            <span class="stu-now-go" aria-hidden="true">${icon("arrow-right")}</span>
          </a>
          ${quick.length ? html`<a class="btn stu-quick" ${jumpSetAttrs(band, quick, I.S("Quick practice · all four skills", "Práctica rápida · las cuatro destrezas"))} data-student-quick>${icon("play")} ${I.T("Start something new", "Empezar algo nuevo")}</a>` : ""}
        </section>`
      : quick.length
        ? html`<section class="stu-now" aria-label="${I.S("Start here", "Empieza aquí")}">
            <a class="stu-now-main" ${jumpSetAttrs(band, quick, I.S("Quick practice · all four skills", "Práctica rápida · las cuatro destrezas"))} data-student-quick>
              <span class="stu-now-text"><strong>${I.T("Start practicing", "Empezar a practicar")}</strong><span>${I.T("5 short activities. All four skills.", "5 actividades cortas. Las cuatro destrezas.")}</span></span>
              <span class="stu-now-go" aria-hidden="true">${icon("play")}</span>
            </a>
          </section>`
        : "";
  const smartBlock = pool.rows.length ? smartHTML(I, { pick, band, skill, support, pool }) : "";
  return {
    title,
    html: html`<article class="stu-page" aria-labelledby="stuTitle">
      ${crumbsFor(I, { pick, band, gradeName, skill, support, skillLabel })}
      <div class="stu-top">
        ${stepsHTML(I, step)}
        <p class="stu-grade-now">${I.T(gradeName[0], gradeName[1])}</p>
      </div>
      ${head}
      ${backHTML(I, { pick, band, skill, support })}
      ${step === 3 ? smartBlock : ""}
      ${nowBlock}
      ${lastItem ? transferHTML(I, lastItem.domain, lastItem.activity.title) : ""}
      ${step === 3 ? "" : smartBlock}
      <section class="stu-library" aria-labelledby="stuLibraryTitle">
        <h2 id="stuLibraryTitle">${I.T("More ways to learn", "Más formas de aprender")}</h2>
        <ul class="stu-doors" role="list">
          ${[...doors(band), FIND_DOOR(band)].map((d) => doorHTML(I, d))}
        </ul>
      </section>
      <section class="sub-row" aria-labelledby="stuClassesTitle">
        <h2 id="stuClassesTitle">${I.T("English for my classes", "Inglés para mis clases")}</h2>
        <p>${I.T("Words, sentence starters and practice for math, science, social studies and reading.", "Palabras, inicios de oración y práctica para matemáticas, ciencias, estudios sociales y lectura.")}</p>
        ${subjectCardsHTML(I, band, { compact: true })}
      </section>
      ${weekHTML(I, myWeek({ bands: [band], prefs: ctx.prefs }), { pick, band })}
      <details class="stu-more">
        <summary id="stuMoreTitle">${I.T("Explore more of The Language Page", "Explora más de The Language Page")}</summary>
        <ul class="stu-more-links" role="list">${MORE_PLACES.map((place) => html`<li><a href="${place.href}" data-student-place="${place.id}"><strong>${I.T(...place.name)}</strong><span>${I.T(...place.line)}</span></a></li>`)}</ul>
      </details>
    </article>`,
  };
}

/** After a smart-start choice, bring the next question into view (the URL changed, so the page re-rendered). */
export function mount(root, ctx) {
  const r = ctx.route || {};
  // K, 1 and 2–3 have their own student hub (/early): a grade link or shared ?pick= goes straight there.
  const pick = pickFrom(r.pick);
  const band = pick ? resolvePick(pick, ctx.bands).band : "";
  if (band && isEarlyBand(band)) {
    ctx.navigate(studentHubHref(band), { replace: true });
    return;
  }
  if (!r.skill) return;
  const next =
    root.querySelector(r.support ? "[data-student-start]" : "#stuQ2") ||
    root.querySelector("#stuSmart");
  keepInView(next);
  if (r.support) root.querySelector("[data-student-start]")?.focus({ preventScroll: true });
}

/** The weekly goal is the learner's own: changing it here is the same setting as on the band home. */
export function onChange(e, ctx) {
  if (!e.target.matches("[data-week-goal]")) return false;
  const n = Number(e.target.value);
  if (![3, 4, 5, 7].includes(n)) return false;
  saveEngagement(ctx, { weeklyGoal: n });
  Promise.resolve(ctx.rerender?.()).then(() =>
    document.querySelector("[data-week-goal]")?.focus({ preventScroll: true }),
  );
  return true;
}
