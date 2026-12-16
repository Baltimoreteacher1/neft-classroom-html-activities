// The end of a practice session (/session-done/<id>): "You finished!" with the four next steps a student needs —
// try another activity, practice this skill again, view my progress, return to the Student Hub. The finish itself is
// unchanged: it counts only activities saved after the session started, awards the session's Passport XP once
// (finishSession), and survives a reload without awarding again. Nothing here erases or rewrites a saved attempt.
import { findActivity } from "../content.js";
import { finishSession, getEngagement, sessionHref } from "../engagement.js";
import { i18nFor } from "../i18n.js";
import { jumpSetAttrs, pickSet, practicePool } from "../quick-start.js";
import { nextStepReason, sessionRows, sessionSummary } from "../session-evidence.js";
import { loadRecord, needsReview } from "../store.js";
import { ART, BASE, DOMAIN_META, ensureStylesheet, html, icon } from "../util.js";
import { studentHubHref, transferHTML } from "./students.js";

function sessionFor(ctx) {
  const engagement = getEngagement(ctx.prefs);
  const id = ctx.route.sessionId;
  const session =
    engagement.activeSession?.id === id
      ? engagement.activeSession
      : engagement.lastSession?.id === id
        ? engagement.lastSession
        : null;
  return { engagement, session: session && session.id === id ? session : null };
}

/**
 * One row per activity: the condition it was done under (on your own / with help / needs another look) and
 * one fact from the learner's own saved work. Read from saved records only; nothing is inferred.
 */
function changedHTML(I, rows) {
  if (!rows.length) return "";
  return html`<section class="done-changed" aria-labelledby="doneChangedTitle">
    <h2 id="doneChangedTitle">${I.T("What you did today", "Lo que hiciste hoy")}</h2>
    <ul class="done-rows">
      ${rows.map(
        (row) => html`<li class="done-row" data-condition="${row.condition}">
          <span class="done-condition">${I.T(row.label.en, row.label.es)}</span>
          <span class="done-row-title"
            ><span lang="en">${row.title}</span>
            <span class="fine"
              >· ${I.T(DOMAIN_META[row.domain]?.name || row.domain, DOMAIN_META[row.domain]?.es || row.domain)}</span
            ></span
          >
          <span class="done-row-ev">${I.T(row.evidence.en, row.evidence.es)}</span>
        </li>`,
      )}
    </ul>
    <p class="fine">
      ${I.T("This shows what you did and how much help you used. It is not a score, a level, or a test result.", "Esto muestra lo que hiciste y cuánta ayuda usaste. No es un puntaje, un nivel ni un resultado de prueba.")}
    </p>
    <p>
      ${I.T("Try this next: find the proof. Tell why you chose it. Then do the same in a new activity.", "Prueba esto ahora: busca la prueba. Di por qué la elegiste. Luego haz lo mismo en una actividad nueva.")}
    </p>
  </section>`;
}

/**
 * The four next steps. New sets come from the same pool as Jump in, at the level the learner just practiced.
 * `reason` says why these steps fit what the learner just did.
 */
async function nextStepsHTML(I, ctx, session, practiced, reason) {
  const band = session.band;
  const counts = new Map();
  for (const item of practiced) counts.set(item.domain, (counts.get(item.domain) || 0) + 1);
  const domain = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  const pool = await practicePool({ band, prefs: ctx.prefs }, { level: practiced[0]?.level });
  const just = new Set(session.ids);
  const fresh = pool.atLevel.filter((r) => !just.has(r.id));
  const another = pickSet(fresh, pool.isDone);
  const again = domain ? pickSet(pool.atLevel, pool.isDone, { domain }) : [];
  const hub = studentHubHref(band);
  const meta = DOMAIN_META[domain];
  const step = (cls, attrs, iconName, label) =>
    html`<a class="btn ${cls} done-step" ${attrs}>${icon(iconName)} <span>${label}</span></a>`;
  return html`${reason ? html`<p class="done-why">${I.T(reason.en, reason.es)}</p>` : ""}
  <nav class="done-steps" aria-label="${I.S("What next?", "¿Qué sigue?")}">
    ${another.length ? step("btn-primary", jumpSetAttrs(band, another, I.S("Quick practice · all four skills", "Práctica rápida · las cuatro destrezas")), "sparkle", I.T("Try another activity", "Probar otra actividad")) : step("btn-primary", html`href="${hub}"`, "sparkle", I.T("Try another activity", "Probar otra actividad"))}
    ${again.length && meta ? step("", jumpSetAttrs(band, again, I.S(`Quick practice · ${meta.name}`, `Práctica rápida · ${meta.es}`)), meta.icon, I.T(`Practice ${meta.name.toLowerCase()} again`, `Practicar ${meta.es.toLowerCase()} otra vez`)) : ""}
    ${step("", html`href="${BASE}/passport?grades=${band}"`, "passport", I.T("View my progress", "Ver mi progreso"))}
    ${step("", html`href="${hub}" data-done-hub`, "arrow-left", I.T("Return to Student Hub", "Volver a la página de estudiantes"))}
  </nav>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  // Every view loads its own stylesheet. This one went without, so a direct visit to /session-done (a saved
  // bookmark, a reload, the browser's Back button) painted the whole page unstyled unless the Student Hub had
  // already loaded students.css in the same document.
  await ensureStylesheet("students.css");
  const { engagement, session } = sessionFor(ctx);
  if (!session)
    return {
      title: I.S("Practice", "Práctica"),
      html: html`<section class="session-finish panel done-page">
        <h1 tabindex="-1">
          ${I.T("This practice is over", "Esta práctica terminó")}
        </h1>
        <p>
          <a class="btn btn-primary" href="${studentHubHref(ctx.band)}"
            >${I.T("Return to Student Hub", "Volver a la página de estudiantes")}</a
          >
        </p>
      </section>`,
    };
  const items = (
    await Promise.all(session.ids.map((id) => findActivity(id).catch(() => null)))
  ).filter(Boolean);
  const practiced = items.filter((item) => {
    const result = loadRecord(item.band, item.domain, item.level).results?.[item.activity.id];
    return (
      result?.date && Date.parse(result.date) >= Date.parse(session.started) && !needsReview(result)
    );
  });
  if (!practiced.length)
    return {
      title: I.S("Mission", "Misión"),
      html: html`<section class="session-finish panel done-page">
        <h1 tabindex="-1">${I.T("Ready when you are", "Cuando estés listo")}</h1>
        <p>
          ${I.T("Do one or more activities before you finish. Your place is saved.", "Haz una o más actividades antes de terminar. Tu lugar está guardado.")}
        </p>
        <a class="btn btn-primary" href="${sessionHref(session)}"
          >${I.T("Resume this mission", "Retomar esta misión")}${icon("arrow-right")}</a
        >
      </section>`,
    };
  const earned =
    engagement.activeSession?.id === session.id ? finishSession(ctx, session.id, true).earned : 0;
  const domains = [...new Set(practiced.map((item) => item.domain))];
  const domainNames = domains.map((d) => I.T(DOMAIN_META[d]?.name || d, DOMAIN_META[d]?.es || d));
  const rows = sessionRows(
    practiced.map((item) => ({
      id: item.activity.id,
      title: item.activity.title,
      domain: item.domain,
      result: loadRecord(item.band, item.domain, item.level).results?.[item.activity.id],
    })),
  );
  const reason = nextStepReason(sessionSummary(rows));
  return {
    title: I.S("You finished!", "¡Terminaste!"),
    html: html`<section class="session-finish panel done-page" aria-labelledby="finishTitle">
      <div class="done-hero">
        <img src="${ART}/complete.svg" width="480" height="300" alt="" />
        <div>
          <p class="eyebrow">${I.T("Mission complete", "Misión completa")}</p>
          <h1 id="finishTitle" tabindex="-1">${I.T("You finished!", "¡Terminaste!")}</h1>
          <p class="lead">
            ${I.T(`You practiced ${practiced.length} ${practiced.length === 1 ? "activity" : "activities"}: `, `Practicaste ${practiced.length} ${practiced.length === 1 ? "actividad" : "actividades"}: `)}${domainNames.map((n, i) => html`${i ? ", " : ""}<strong>${n}</strong>`)}.
            ${I.T("There was no timer.", "No hubo cronómetro.")}
          </p>
          ${earned ? html`<p class="reward-chip" role="status">+${earned} ${I.T("Passport points (XP) for finishing this practice", "Puntos del Pasaporte (XP) por terminar esta práctica")}</p>` : html`<p class="fine" role="status">${I.T("You already got today’s points. Your practice is saved.", "Ya recibiste los puntos de hoy. Tu práctica está guardada.")}</p>`}
        </div>
      </div>
      ${(await import("./students-assigned.js")).assignedStripHTML(I)}
      ${changedHTML(I, rows)}
      ${await nextStepsHTML(I, ctx, session, practiced, reason)}
      ${transferHTML(I, practiced.at(-1)?.domain, practiced.at(-1)?.activity.title)}
      <p class="fine">
        ${I.T("You get XP for trying and for practicing often. XP is not a language score or a level.", "Recibes XP por intentarlo y por practicar a menudo. El XP no es un puntaje de lenguaje ni un nivel.")}
      </p>
    </section>`,
  };
}
