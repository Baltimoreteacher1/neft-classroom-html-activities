// "5 minutes tonight": one card on the family home with one short activity and one thing to talk about. It adds no
// content of its own. The pick is the same one "Today at home" makes for the date and grade band (today.js pickPlan),
// from the Talk Table and the activity list, so the card and the longer plan never disagree. The activity link opens
// the lab's own activity; nothing is saved or sent from here.
// ES-REVIEW: the headings below are a machine-assisted Spanish draft with no native review. The talk prompt, sentence
// start and activity title are the lab's existing authored text (Talk Table, es-guide), which carry their own notes.
import { bandRows, loadEsGuide, loadTalkTable } from "../content.js";
import { BASE, html, icon } from "../util.js";
import { pickPlan } from "./today.js";

/**
 * The card's content for a date: the talk card, and the activity with its Spanish title when the guide has one.
 * Returns null when there is nothing to show (no Talk Table and no activity), so the hub leaves the card out.
 */
export function tonightModel(band, date, { table, activities = [], esGuide = {} }) {
  if (!table?.bands && !activities.length) return null;
  const plan = table?.bands ? pickPlan(band, date, { table, activities }) : { talk: null, activity: activities[0] };
  const a = plan.activity;
  const es = a ? esGuide[a.id]?.skill || esGuide[a.id]?.directions || "" : "";
  return {
    talk: plan.talk ? { q: plan.talk.q, starter: plan.talk.starter } : null,
    activity: a
      ? {
          title: a.title,
          titleEs: es,
          minutes: a.minutes,
          href: `${BASE}/${a.domain}/${a.level}/${a.id}?grades=${encodeURIComponent(band)}`,
        }
      : null,
  };
}

/** The family-home card, or "" when the content cannot load. Never throws, so the hub still renders. */
export async function tonightCardHTML(I, band, date = new Date()) {
  try {
    const [table, activities, esGuide] = await Promise.all([loadTalkTable(), bandRows(band), loadEsGuide().catch(() => ({}))]);
    const m = tonightModel(band, date, { table, activities, esGuide });
    if (!m) return "";
    return cardHTML(I, m, band);
  } catch {
    return "";
  }
}

const pair = (I, p) => (Array.isArray(p) ? I.T(p[0], p[1]) : "");

function cardHTML(I, m, band) {
  const { activity, talk } = m;
  return html`<section class="panel fam-tonight" aria-labelledby="famTonightTitle" data-fam-tonight>
    <p class="eyebrow">${I.T("For families", "Para familias")}</p>
    <h2 id="famTonightTitle">${I.T("5 minutes tonight", "5 minutos esta noche")}</h2>
    <ol class="fam-tonight-steps" role="list">
      ${
        activity
          ? html`<li>
              <h3>${I.T("Do one short activity together", "Hagan juntos una actividad corta")}</h3>
              <p lang="${I.spanish && activity.titleEs ? "es" : "en"}">${I.spanish && activity.titleEs ? activity.titleEs : activity.title}</p>
              ${I.bilingual && activity.titleEs ? html`<p lang="es" class="fine">${activity.titleEs}</p>` : ""}
              <a class="btn btn-primary" href="${activity.href}">${I.T("Open the activity", "Abrir la actividad")}${icon("arrow-right")}<span class="visually-hidden">: <span lang="en">${activity.title}</span></span></a>
            </li>`
          : ""
      }
      ${
        talk
          ? html`<li>
              <h3>${I.T("Then talk about it", "Después conversen")}</h3>
              <p class="fam-tonight-q">${pair(I, talk.q)}</p>
              <p class="fine"><strong>${I.T("Try this start:", "Prueben este comienzo:")}</strong> ${pair(I, talk.starter)}</p>
            </li>`
          : ""
      }
    </ol>
    <p class="fine">${I.T("Any language is welcome for the talk. Practice, not a grade.", "Pueden conversar en el idioma que prefieran. Es práctica, no una calificación.")} <a href="${BASE}/family/today?grades=${encodeURIComponent(band)}">${I.T("See the full ten-minute plan", "Ver el plan completo de diez minutos")}</a></p>
  </section>`;
}
