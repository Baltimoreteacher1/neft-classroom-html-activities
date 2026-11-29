// Feature 7 View: LESSON LANGUAGE SCANNER + CLASSROOM LABEL KIT
// Route: /access-practice-lab/lesson-scanner
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { speak } from "../../../access-practice-lab/src/speech.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import {
  buildLabelQrSvg,
  buildPrintablePacketHtml,
  CLASSROOM_LABELS,
  recordLabelExplored,
  scanLessonText,
} from "../lesson-scanner-engine.js";
import { ensureAwardStyles } from "../theme.js";

const SAMPLE_LESSON =
  "During the water cycle, solar energy causes evaporation from oceans and rivers. When warm vapor rises and cools, condensation forms clouds, and precipitation eventually returns water to the ecosystem. Students should analyze the diagram, compare two variables, and explain why the process occurs because of thermal energy. On the other hand, the data was recorded carefully so the claim can be justified with evidence.";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const tab = ctx.route?.tab || "scanner";
  const scannedSlug = new URLSearchParams(globalThis.location?.search || "").get("label") || "";
  const activeLabel = CLASSROOM_LABELS.find((l) => l.slug === scannedSlug) || null;
  if (activeLabel) recordLabelExplored(activeLabel.slug);

  const labelCardsHtml = CLASSROOM_LABELS.map(
    (l) => `<article class="aw-card" style="display:flex;gap:0.75rem;align-items:center">
      <div>${buildLabelQrSvg(l)}</div>
      <div>
        <strong>${esc(l.en)}</strong> · <span lang="es" style="color:var(--aw-brand)">${esc(l.es)}</span>
        <p style="margin:0.3rem 0;font-size:0.9rem">${esc(l.frameEn)}</p>
        <button type="button" class="aw-btn" data-say-label="${esc(l.en)}">Read aloud</button>
      </div>
    </article>`,
  ).join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Lesson Scanner & Labels", "Escáner y Etiquetas") },
      ])}
      <h1>${T("Lesson Language Scanner & Classroom Label Kit", "Escáner de Lenguaje de Lecciones y Etiquetas")}</h1>
      <p class="aw-notice">
        ${T(
          "100% local in your browser — no text leaves your computer. Exports printable Vocab Cards, Sentence Frame Mats, Bilingual Word Walls, and QR Classroom Labels.",
          "100% local en tu navegador — ningún texto sale de tu computadora.",
        )}
      </p>

      ${
        activeLabel
          ? html`<section class="aw-card" style="background:var(--aw-good-soft);border-color:var(--aw-good)">
              <h2>Scanned Classroom Word Card: ${esc(activeLabel.en)} / <span lang="es">${esc(activeLabel.es)}</span></h2>
              <p><strong>Sentence frame:</strong> ${esc(activeLabel.frameEn)}</p>
              <button type="button" class="aw-btn aw-btn-primary" data-say-label="${esc(activeLabel.en)}. ${esc(activeLabel.frameEn)}">Listen</button>
            </section>`
          : ""
      }

      <div style="display:flex;gap:0.5rem;margin-bottom:1rem;flex-wrap:wrap">
        <a class="aw-btn ${tab === "scanner" ? "aw-btn-primary" : ""}" href="${BASE}/lesson-scanner?tab=scanner">Lesson Language Scanner</a>
        <a class="aw-btn ${tab === "labels" ? "aw-btn-primary" : ""}" href="${BASE}/lesson-scanner?tab=labels">Classroom Label Kit (${CLASSROOM_LABELS.length} QR Labels)</a>
      </div>

      ${
        tab === "labels"
          ? html`<div style="margin-bottom:0.75rem"><button type="button" class="aw-btn aw-btn-primary" id="ls-print-labels">Print Classroom QR Labels (PDF)</button></div>
              <div class="aw-grid">${raw(labelCardsHtml)}</div>`
          : html`<section class="aw-card">
                <label for="ls-input"><strong>Paste your upcoming lesson text, slide notes, or reading passage</strong></label>
                <textarea id="ls-input" class="aw-input" rows="5" style="margin:0.5rem 0">${SAMPLE_LESSON}</textarea>
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
                  <button type="button" class="aw-btn aw-btn-primary" id="ls-scan-btn">Scan lesson locally</button>
                  <button type="button" class="aw-btn" id="ls-export-btn">Export Printable Vocab Cards & Word Wall (PDF/Print)</button>
                </div>
              </section>
              <div id="ls-results" aria-live="polite"></div>`
      }
    </div>
  `;
}

export function mount(root) {
  root.querySelectorAll("[data-say-label]").forEach((btn) => {
    btn.addEventListener("click", () => speak(btn.getAttribute("data-say-label") || "", 0.9));
  });
  root.querySelector("#ls-print-labels")?.addEventListener("click", () => window.print());

  const input = root.querySelector("#ls-input");
  const out = root.querySelector("#ls-results");
  if (!input || !out) return;

  let lastResult = null;
  const run = () => {
    lastResult = scanLessonText(input.value);
    const vList = (arr) =>
      arr.length
        ? arr
            .map(
              (v) =>
                `<span class="aw-pill">${esc(v.word)} → <span lang="es">${esc(v.es)}</span>${v.cognate ? " ★ Cognate" : ""}</span>`,
            )
            .join(" ")
        : "<em>None detected</em>";

    out.innerHTML = `
      <div class="aw-grid">
        <section class="aw-card">
          <h2>Key Language Use & Objective</h2>
          <p><span class="aw-pill">Primary KLU: ${esc(lastResult.primaryKlu)}</span> · ${lastResult.wordCount} words scanned in ${lastResult.elapsedMs}ms</p>
          <p><strong>EN:</strong> ${esc(lastResult.objective.en)}</p>
          <p lang="es" style="color:var(--aw-ink-muted)"><strong>ES:</strong> ${esc(lastResult.objective.es)}</p>
        </section>
        <section class="aw-card">
          <h2>Vocabulary to Pre-Teach</h2>
          <p><strong>Tier 3 (Content):</strong> ${vList(lastResult.tier3)}</p>
          <p><strong>Tier 2 (Academic):</strong> ${vList(lastResult.tier2)}</p>
        </section>
      </div>
      <div class="aw-grid">
        <section class="aw-card">
          <h2>Sentence-Complexity Hot Spots</h2>
          <p><strong>Passive voice (${lastResult.hotSpots.passives.length}):</strong> ${esc(lastResult.hotSpots.passives[0] || "None")}</p>
          <p><strong>Long clauses (${lastResult.hotSpots.longClauses.length}):</strong> ${esc(lastResult.hotSpots.longClauses[0]?.snippet || "None")}</p>
          <p><strong>Idioms / figurative (${lastResult.hotSpots.idioms.length}):</strong> ${lastResult.hotSpots.idioms.map((i) => `${esc(i.phrase)} (${esc(i.meaningEn)})`).join("; ") || "None"}</p>
        </section>
        <section class="aw-card">
          <h2>Sentence Frames by PLD & 3 Leveled Questions</h2>
          <ul>${lastResult.framesByPld.map((f) => `<li><strong>${esc(f.pld)}:</strong> ${esc(f.en)}</li>`).join("")}</ul>
          <ol>${lastResult.questions.map((q) => `<li><strong>${esc(q.level)}:</strong> ${esc(q.promptEn)}</li>`).join("")}</ol>
        </section>
      </div>`;
  };

  root.querySelector("#ls-scan-btn")?.addEventListener("click", run);
  root.querySelector("#ls-export-btn")?.addEventListener("click", () => {
    if (!lastResult) run();
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(buildPrintablePacketHtml(lastResult));
      w.document.close();
      w.print();
    }
  });
  run();
}
