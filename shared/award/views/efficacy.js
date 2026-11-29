// Evidence Mode, Efficacy, Methodology, ACCESS 2025-26/2027 Explainer & Guide Characters View
// Route: /access-practice-lab/efficacy
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt, readEvents } from "../event-log.js";
import {
  ACCESS_REDESIGN_EXPLAINER,
  buildDeidentifiedExport,
  DATA_DICTIONARY,
  exportToCsv,
  QUARTERLY_MEASURE_ITEMS,
} from "../evidence-mode.js";
import { GUIDE_CHARACTERS, renderGuideAvatarSvg } from "../guide-characters.js";
import { ensureAwardStyles } from "../theme.js";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const events = readEvents();

  const guidesHtml = GUIDE_CHARACTERS.map(
    (g) => `<article class="aw-card" style="display:flex;gap:0.75rem;align-items:center">
      ${renderGuideAvatarSvg(g.id, 64)}
      <div>
        <span class="aw-pill">${esc(g.klu)}</span>
        <h3 style="margin:0.25rem 0">${esc(g.nameEn)} · <span lang="es" style="color:var(--aw-ink-muted)">${esc(g.nameEs)}</span></h3>
        <p style="margin:0">${esc(g.catchphraseEn)}<br/><span lang="es" style="color:var(--aw-ink-muted)">${esc(g.catchphraseEs)}</span></p>
      </div>
    </article>`,
  ).join("");

  const explainerHtml = ACCESS_REDESIGN_EXPLAINER.points
    .map(
      (p) =>
        `<li><strong>EN:</strong> ${esc(p.en)}<br/><span lang="es" style="color:var(--aw-ink-muted)"><strong>ES:</strong> ${esc(p.es)}</span></li>`,
    )
    .join("");

  const dictRows = DATA_DICTIONARY.map(
    (d) =>
      `<tr><td><code>${esc(d.field)}</code></td><td>${esc(d.type)}</td><td>${esc(d.description)}</td></tr>`,
  ).join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Efficacy & Evidence Mode", "Eficacia y Modo de Evidencia") },
      ])}
      <h1>${T("Efficacy, Methodology & Evidence Mode", "Eficacia, Metodología y Modo de Evidencia")}</h1>
      <p class="aw-notice">
        ${T(
          "Honest limitations: No independent efficacy study has been completed yet. New Spanish copy and ESOL bridge cards are flagged for bilingual educator review. This lab never predicts official WIDA ACCESS scores.",
          "Limitaciones honestas: Todavía no se ha completado un estudio independiente de eficacia. Este laboratorio nunca predice puntuaciones oficiales de WIDA ACCESS.",
        )}
      </p>

      <section class="aw-card">
        <h2>${esc(ACCESS_REDESIGN_EXPLAINER.titleEn)}</h2>
        <p lang="es" style="color:var(--aw-ink-muted)">${esc(ACCESS_REDESIGN_EXPLAINER.titleEs)}</p>
        <ul>${raw(explainerHtml)}</ul>
      </section>

      <section class="aw-card">
        <h2>Meet the 4 Key Language Use Guides</h2>
        <div class="aw-grid">${raw(guidesHtml)}</div>
      </section>

      <section class="aw-card">
        <h2>Quarterly Pre/Post Practice Check & De-Identified Research Export</h2>
        <p>Events currently stored locally: <strong>${events.length}</strong>. Exports contain zero PII (hashed learner ID, date-only timestamps).</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin:0.65rem 0">
          <button type="button" class="aw-btn aw-btn-primary" id="ev-run-pre">Log Sample Quarterly Pre-Check (${QUARTERLY_MEASURE_ITEMS.length} items)</button>
          <button type="button" class="aw-btn" id="ev-export-csv">Download De-Identified CSV</button>
          <button type="button" class="aw-btn" id="ev-export-json">Download De-Identified JSON</button>
        </div>
        <details>
          <summary><strong>Research Export Data Dictionary (${DATA_DICTIONARY.length} fields)</strong></summary>
          <table style="width:100%;border-collapse:collapse;margin-top:0.5rem">
            <thead><tr><th align="left">Field</th><th align="left">Type</th><th align="left">Description</th></tr></thead>
            <tbody>${raw(dictRows)}</tbody>
          </table>
        </details>
      </section>
    </div>
  `;
}

export function mount(root, ctx) {
  root.querySelector("#ev-run-pre")?.addEventListener("click", () => {
    for (const item of QUARTERLY_MEASURE_ITEMS) {
      logAttempt({
        itemId: item.id,
        skills: [
          `${item.standard}.${item.klu.slice(0, 3).toUpperCase()}.${item.domain.slice(0, 1)}.T2`,
        ],
        correct: true,
        scaffoldLevel: 3,
        durationMs: 8000,
        source: "quarterly-pre",
      });
    }
    ctx.rerender();
  });

  const download = (filename, content, mime) => {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  root.querySelector("#ev-export-csv")?.addEventListener("click", () => {
    const exp = buildDeidentifiedExport(readEvents());
    download("thelanguagepage-deidentified-research.csv", exportToCsv(exp), "text/csv");
  });

  root.querySelector("#ev-export-json")?.addEventListener("click", () => {
    const exp = buildDeidentifiedExport(readEvents());
    download(
      "thelanguagepage-deidentified-research.json",
      JSON.stringify(exp, null, 2),
      "application/json",
    );
  });
}
