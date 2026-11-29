// Feature 1 View: PUENTE — the Spanish→English Bridge Engine
// Route: /access-practice-lab/puente
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt } from "../event-log.js";
import { addFreeWords, getFreeWords, PUENTE_PATTERNS, scanPuente } from "../puente-engine.js";
import { ensureAwardStyles } from "../theme.js";

const SAMPLE_TEXT =
  "I have 10 years and I like the pizza. Yesterday I go to the library to read a book interesting. It is an important observation about natural energy.";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const freeWords = getFreeWords();

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("PUENTE Bridge", "PUENTE") },
      ])}
      <h1>${T("PUENTE: Spanish → English Bridge", "PUENTE: Español → Inglés")}</h1>
      <p class="aw-notice">
        ${T(
          "Your Spanish is a superpower. English does this differently — here is the bridge. Everything runs locally on this device.",
          "Tu español es un superpoder. El inglés lo hace de otra manera — aquí está el puente. Todo funciona localmente en este dispositivo.",
        )}
      </p>

      <section class="aw-card">
        <label for="puente-input"><strong>${T("Type or paste your English sentences", "Escribe o pega tus oraciones en inglés")}</strong></label>
        <textarea id="puente-input" class="aw-input" rows="4" style="margin:0.5rem 0">${SAMPLE_TEXT}</textarea>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" class="aw-btn aw-btn-primary" id="puente-scan-btn">${T("Find bridges", "Buscar puentes")}</button>
          <span class="aw-pill">${PUENTE_PATTERNS.length} ${T("patterns loaded", "patrones cargados")}</span>
        </div>
      </section>

      <div id="puente-results" aria-live="polite"></div>

      <section class="aw-card">
        <h2>${T("Your Free Words List (Cognate Superpower)", "Tu lista de palabras gratis (Cognados)")} (${freeWords.length})</h2>
        <div id="puente-free-words" style="display:flex;flex-wrap:wrap;gap:0.45rem">
          ${raw(
            freeWords.length
              ? freeWords
                  .map(
                    (w) =>
                      `<span class="aw-pill">${esc(w.en)} ↔ <span lang="es">${esc(w.esTwin)}</span></span>`,
                  )
                  .join("")
              : `<span style="color:var(--aw-ink-muted)">${esc("Scan sentences with academic words (-tion, -ity, -ous, -ly) to collect your Free Words.")}</span>`,
          )}
        </div>
      </section>
    </div>
  `;
}

export function mount(root) {
  const input = root.querySelector("#puente-input");
  const results = root.querySelector("#puente-results");
  const freeBox = root.querySelector("#puente-free-words");

  const runScan = () => {
    const res = scanPuente(input.value);
    if (res.cognates.length) {
      const updated = addFreeWords(res.cognates);
      freeBox.innerHTML = updated
        .map(
          (w) =>
            `<span class="aw-pill">${esc(w.en)} ↔ <span lang="es">${esc(w.esTwin)}</span></span>`,
        )
        .join("");
    }
    logAttempt({
      itemId: "puente-scan",
      skills: ["ELD-LA.EXP.W.T2"],
      correct: true,
      scaffoldLevel: 3,
      source: "puente",
    });

    const bridgeCards = res.bridges
      .map(
        (b) => `
      <article class="aw-card">
        <span class="aw-pill">${esc(b.category)}</span>
        <h3 style="margin:0.4rem 0 0.2rem">${esc(b.titleEn)} · <span lang="es">${esc(b.titleEs)}</span></h3>
        <p style="margin:0.2rem 0;color:var(--aw-ink-muted)">Matched: <code>${esc(b.matchedText)}</code></p>
        <div class="aw-bridge-cols">
          <div class="aw-bridge-es" lang="es">
            <strong>Español</strong>
            <div>${esc(b.spanishExample)}</div>
            <div style="margin-top:0.35rem;font-size:0.88rem">${b.diagram.esParts.map((p) => `<span class="aw-pill">${esc(p)}</span>`).join(" + ")}</div>
          </div>
          <div class="aw-bridge-en">
            <strong>English Bridge</strong>
            <div>${esc(b.englishBridge)}</div>
            <div style="margin-top:0.35rem;font-size:0.88rem">${b.diagram.enParts.map((p) => `<span class="aw-pill">${esc(p)}</span>`).join(" + ")}</div>
          </div>
        </div>
        <p>${esc(b.reasonEn)}<br/><span lang="es" style="color:var(--aw-ink-muted)">${esc(b.reasonEs)}</span></p>
        ${b.dialectNoteEn ? `<p class="aw-notice">${esc(b.dialectNoteEn)}</p>` : ""}
        <details><summary><strong>3 Quick Practice Items</strong></summary>
          <ol>${b.quickPractice.map((q) => `<li>${esc(q.promptEn)} → <em>${esc(q.modelEn)}</em></li>`).join("")}</ol>
        </details>
      </article>`,
      )
      .join("");

    const ffHtml = res.falseFriends.length
      ? `<section class="aw-card"><h2>False-Friend Detector</h2>${res.falseFriends
          .map(
            (f) =>
              `<p><strong>${esc(f.en)}</strong> ≠ <span lang="es">${esc(f.esLooksLike)}</span> — ${esc(f.tipEn)} <span lang="es" style="color:var(--aw-ink-muted)">(${esc(f.tipEs)})</span></p>`,
          )
          .join("")}</section>`
      : "";

    const cogHtml = res.cognates.length
      ? `<section class="aw-card"><h2>Cognate Superpower (${res.cognates.length} free words spotted)</h2><div style="display:flex;flex-wrap:wrap;gap:0.45rem">${res.cognates
          .map(
            (c) =>
              `<span class="aw-pill">${esc(c.en)} ↔ <span lang="es">${esc(c.esTwin)}</span> (${esc(c.rule)})</span>`,
          )
          .join("")}</div></section>`
      : "";

    results.innerHTML =
      (bridgeCards ||
        `<p class="aw-card">No Spanish-transfer bridges needed here — great school English!</p>`) +
      ffHtml +
      cogHtml;
  };

  root.querySelector("#puente-scan-btn")?.addEventListener("click", runScan);
  runScan();
}
