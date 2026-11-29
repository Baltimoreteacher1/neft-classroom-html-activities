// Student, Family & Teacher Independence Index + Interactive Scaffold Dial View
// Route: /access-practice-lab/independence
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt, readEvents } from "../event-log.js";
import {
  buildTeacherFadePlan,
  computeIndependenceIndex,
  recommendStartScaffold,
  renderIndependenceTrendSvg,
  SCAFFOLD_LEVELS,
} from "../scaffold-dial.js";
import { ensureAwardStyles } from "../theme.js";

const DEMO_SKILL = "ELD-SC.EXP.S.T2";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const events = readEvents();
  const summary = computeIndependenceIndex(events);
  const fade = buildTeacherFadePlan(events);
  const recommended = recommendStartScaffold(DEMO_SKILL, events);
  const activeLevel = Number(ctx.route?.tab) || recommended;

  const dialButtons = SCAFFOLD_LEVELS.map(
    (lvl) => `
      <button type="button" class="aw-btn ${lvl.level === activeLevel ? "aw-btn-primary" : ""}"
        data-dial-level="${lvl.level}" aria-pressed="${lvl.level === activeLevel}">
        <span>${lvl.code}</span> · <span>${esc(lvl.shortEn)}</span>
      </button>`,
  ).join("");

  const activeCfg = SCAFFOLD_LEVELS.find((s) => s.level === activeLevel) || SCAFFOLD_LEVELS[2];

  const fadeHtml = fade.readyToFade.length
    ? fade.readyToFade
        .slice(0, 6)
        .map(
          (f) =>
            `<li><strong>${esc(f.skillId)}</strong> (${Math.round(f.accuracy * 100)}% at L${f.lowestSuccessfulScaffold}) → try <strong>L${f.recommendedNextLevel}</strong></li>`,
        )
        .join("")
    : `<li>${esc("No skills stuck at high support yet. Try logging a few attempts below.")}</li>`;

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Independence Index", "Índice de Independencia") },
      ])}
      <h1>${T("Scaffold Dial & Independence Index", "Control de apoyo e Índice de Independencia")}</h1>
      <p class="aw-notice">
        ${T(
          "Practice readiness only — not an official WIDA ACCESS test, score, or placement. The Independence Index celebrates doing more with less help.",
          "Solo preparación práctica — no es una prueba ni puntuación oficial de WIDA ACCESS. El Índice de Independencia celebra lograr más con menos ayuda.",
        )}
      </p>

      ${
        summary.improvedSinceLastWeek
          ? html`<div class="aw-card" style="background:var(--aw-good-soft);border-color:var(--aw-good)">
              <strong>${T("You did this with less help than last week!", "¡Lo hiciste con menos ayuda que la semana pasada!")}</strong>
              <span> (+${summary.deltaFromLastWeek})</span>
            </div>`
          : ""
      }

      <div class="aw-grid">
        <section class="aw-card" aria-labelledby="aw-ind-score">
          <h2 id="aw-ind-score">${T("Your Independence Index", "Tu Índice de Independencia")}</h2>
          <div style="font-size:3rem;font-weight:800;color:var(--aw-brand)">${summary.index}<span style="font-size:1.2rem;color:var(--aw-ink-muted)">/100</span></div>
          <p>${T("Skills tracked", "Destrezas registradas")}: <strong>${summary.skillsTracked}</strong></p>
          ${raw(renderIndependenceTrendSvg(summary.trend))}
        </section>

        <section class="aw-card" aria-labelledby="aw-dial-heading">
          <h2 id="aw-dial-heading">${T("Try the 5-Level Scaffold Dial", "Prueba el Control de Apoyo de 5 Niveles")}</h2>
          <p>${T("Recommended start for next skill", "Inicio recomendado para la siguiente destreza")}: <span class="aw-pill">Level ${recommended}</span></p>
          <div role="group" aria-label="Scaffold level" style="display:flex;flex-wrap:wrap;gap:0.45rem;margin:0.75rem 0">
            ${raw(dialButtons)}
          </div>
          <p><strong>${esc(activeCfg.labelEn)}</strong><br/><span lang="es" style="color:var(--aw-ink-muted)">${esc(activeCfg.labelEs)}</span></p>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem">
            <button type="button" class="aw-btn aw-btn-primary" id="aw-log-success" data-level="${activeLevel}">
              ${T("Record practice success at this level", "Registrar éxito en este nivel")}
            </button>
          </div>
        </section>
      </div>

      <section class="aw-card" aria-labelledby="aw-fade-heading">
        <h2 id="aw-fade-heading">${T("Teacher View: What to Fade First", "Vista docente: Qué apoyo reducir primero")}</h2>
        <ul>${raw(fadeHtml)}</ul>
      </section>
    </div>
  `;
}

export function mount(root, ctx) {
  root.querySelectorAll("[data-dial-level]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lvl = btn.getAttribute("data-dial-level");
      history.replaceState(null, "", `${BASE}/independence?tab=${lvl}`);
      ctx.route.tab = lvl;
      ctx.rerender();
    });
  });
  root.querySelector("#aw-log-success")?.addEventListener("click", (e) => {
    const lvl = Number(e.currentTarget.getAttribute("data-level")) || 3;
    logAttempt({
      itemId: `dial-demo-${Date.now()}`,
      skills: [DEMO_SKILL],
      correct: true,
      scaffoldLevel: lvl,
      durationMs: 4500,
      source: "scaffold-dial",
    });
    ctx.rerender();
  });
}
