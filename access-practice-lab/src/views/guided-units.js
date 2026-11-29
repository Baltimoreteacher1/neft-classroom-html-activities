// Guided Units view (/guided-units, /guided-units/<id>)
// Curated 5-step sequences with local progress tracking and skill-gap recommendations.

import { crumbsHTML } from "../components.js";
import { GUIDED_UNITS, unitHref } from "../content/guided-units.js";
import { i18nFor } from "../i18n.js";
import { recommendNextUnit } from "../lang/recommend-unit.js";
import { announce, BASE, ensureStylesheet, html, icon, raw, safeJson, storage } from "../util.js";

const KEY = "accessPracticeLab:v1:guidedUnits";

function loadState() {
  return safeJson(storage.get(KEY), {}) || {};
}

function saveState(st) {
  storage.set(KEY, JSON.stringify(st));
}

export async function render(ctx) {
  await ensureStylesheet("units.css");
  const I = i18nFor(ctx);
  const st = loadState();
  const rec = await recommendNextUnit(ctx.band);
  const unitId = ctx.route.id;
  const active = unitId ? GUIDED_UNITS.find((u) => u.id === unitId) : null;

  if (active) {
    const doneSteps = new Set(st[active.id]?.steps || []);
    const domainKey = String(active.domain || "").toLowerCase();
    return {
      title: I.S(...active.title),
      html: html`${crumbsHTML([
          [I.S("Lab", "Laboratorio"), `${BASE}/`],
          [I.S("Guided Units", "Unidades guiadas"), `${BASE}/guided-units?grades=${ctx.band}`],
          [I.S(...active.title), null],
        ])}
        <article class="gu-page" aria-labelledby="guUnitTitle">
          <header class="gu-hero">
            <p class="eyebrow">${active.domain} · ${I.T("5-Step Guided Unit", "Unidad guiada de 5 pasos")}</p> <!-- ES-REVIEW -->
            <h1 id="guUnitTitle" tabindex="-1">${I.T(...active.title)}</h1>
            <p class="lead">${I.T(...active.summary)}</p>
            <p class="fine">${doneSteps.size}/${active.steps.length} ${I.T("steps completed", "pasos completados")}</p>
          </header>
          <ol class="gu-steps" data-domain="${domainKey}">
            ${active.steps.map((step, idx) => {
              const done = doneSteps.has(idx);
              return html`<li class="gu-step ${done ? "is-done" : ""}">
                <span class="gu-step-n" aria-hidden="true">${done ? icon("check") : idx + 1}</span>
                <div class="gu-step-body">
                  <p class="gu-step-kind">${step.kind}</p>
                  <a class="gu-step-link" href="${unitHref(step, ctx.band)}">${I.T(...step.label)}</a>
                </div>
                <button type="button" class="btn small ${done ? "btn-primary" : ""}" data-gu-toggle="${active.id}:${idx}" aria-pressed="${done}">
                  ${done ? icon("check") : ""} ${done ? I.T("Completed", "Completado") : I.T("Mark done", "Marcar hecho")} <!-- ES-REVIEW -->
                </button>
              </li>`;
            })}
          </ol>
        </article>`,
    };
  }

  return {
    title: I.S("Guided Units", "Unidades guiadas"),
    html: html`${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/`],
        [I.S("Guided Units", "Unidades guiadas"), null],
      ])}
      <section class="gu-page" aria-labelledby="guTitle">
        <header class="gu-hero">
          <p class="eyebrow">${I.T("Curated 5-Step Sequences", "Secuencias guiadas de 5 pasos")}</p> <!-- ES-REVIEW -->
          <h1 id="guTitle" tabindex="-1">${I.T("Guided Units", "Unidades guiadas")}</h1>
          <p class="lead">${I.T("Follow a focused five-step sequence across listening, reading, writing, and speaking at your own pace.", "Sigue una secuencia enfocada de cinco pasos de escuchar, leer, escribir y hablar a tu propio ritmo.")}</p>
        </header>
        ${rec?.unit ? html`<div class="gu-rec">
          <div class="gu-rec-copy">
            <p class="gu-rec-kicker">${icon("sparkle")} ${I.T("Next Recommended Unit", "Siguiente unidad recomendada")}</p> <!-- ES-REVIEW -->
            <h2><a href="${BASE}/guided-units/${rec.unit.id}?grades=${ctx.band}">${I.T(...rec.unit.title)}</a></h2>
            <p class="fine">${I.T(rec.reasonEn, rec.reasonEs)}</p>
          </div>
          <a class="btn btn-primary" href="${BASE}/guided-units/${rec.unit.id}?grades=${ctx.band}">${I.T("Open unit", "Abrir unidad")} ${icon("arrow-right")}</a>
        </div>` : ""}
        <div class="gu-grid">
          ${GUIDED_UNITS.map((u) => {
            const doneCount = (st[u.id]?.steps || []).length;
            const domainKey = String(u.domain || "").toLowerCase();
            return html`<article class="gu-card" data-domain="${domainKey}">
              <p class="gu-card-meta">
                <span class="un-chip un-chip-${domainKey}">${u.domain}</span>
                <span class="fine">${doneCount}/${u.steps.length} ${I.T("steps", "pasos")}</span>
              </p>
              <h2><a href="${BASE}/guided-units/${u.id}?grades=${ctx.band}">${I.T(...u.title)}</a></h2>
              <p class="fine">${I.T(...u.summary)}</p>
              <a class="btn small gu-card-go" href="${BASE}/guided-units/${u.id}?grades=${ctx.band}">${I.T("Start sequence", "Empezar secuencia")} ${icon("arrow-right")}</a>
            </article>`;
          })}
        </div>
      </section>`,
  };
}

export function onClick(e, ctx) {
  const btn = e.target.closest("[data-gu-toggle]");
  if (!btn) return false;
  const [unitId, idxStr] = btn.dataset.guToggle.split(":");
  const idx = Number(idxStr);
  const st = loadState();
  st[unitId] ||= { steps: [] };
  const set = new Set(st[unitId].steps);
  if (set.has(idx)) set.delete(idx);
  else set.add(idx);
  st[unitId].steps = [...set];
  const unit = GUIDED_UNITS.find((u) => u.id === unitId);
  st[unitId].complete = Boolean(unit && st[unitId].steps.length >= unit.steps.length);
  saveState(st);
  announce("Unit progress updated.");
  ctx.rerender();
  return true;
}
