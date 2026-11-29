// Feature 5 View: LANGUAGE LABS — Interactive Content-to-Language Simulations
// Route: /access-practice-lab/labs-sim
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt } from "../event-log.js";
import { defaultLabState, LANGUAGE_LABS } from "../language-labs-engine.js";
import { ensureAwardStyles } from "../theme.js";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const labId = ctx.route?.id || LANGUAGE_LABS[0].id;
  const lab = LANGUAGE_LABS.find((l) => l.id === labId) || LANGUAGE_LABS[0];
  const state = defaultLabState(lab);
  const desc = lab.describeState(state);

  const tabs = LANGUAGE_LABS.map(
    (l) =>
      `<a class="aw-btn ${l.id === lab.id ? "aw-btn-primary" : ""}" href="${BASE}/labs-sim/${esc(l.id)}">${esc(l.gradeBand)} · ${esc(l.titleEn)}</a>`,
  ).join("");

  const controlsHtml = lab.controls
    .map(
      (c) => `<label style="display:block;margin:0.5rem 0">
        <strong>${esc(c.labelEn)}</strong>: <span data-val-for="${esc(c.id)}">${c.defaultValue}</span>${esc(c.unit)}
        <input type="range" min="${c.min}" max="${c.max}" value="${c.defaultValue}" data-lab-ctrl="${esc(c.id)}" style="width:100%" />
      </label>`,
    )
    .join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Language Labs", "Laboratorios de Lenguaje") },
      ])}
      <h1>${T("Language Labs", "Laboratorios de Lenguaje")}</h1>
      <p class="aw-notice">
        ${T(
          "Move the sliders, watch what changes, then explain it in English. Works 100% offline.",
          "Mueve los controles, observa qué cambia y explícalo en inglés. Funciona 100% sin internet.",
        )}
      </p>

      <nav aria-label="Language Labs" style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem">
        ${raw(tabs)}
      </nav>

      <div class="aw-grid">
        <section class="aw-card">
          <span class="aw-pill">${esc(lab.standard)} · ${esc(lab.klu)}</span>
          <h2>${esc(lab.titleEn)} · <span lang="es" style="color:var(--aw-ink-muted)">${esc(lab.titleEs)}</span></h2>
          <div id="ll-svg">${raw(lab.renderSvg(state))}</div>
          <div style="margin-top:0.75rem">${raw(controlsHtml)}</div>
          <p id="ll-summary" style="font-weight:600;color:var(--aw-brand)">${esc(desc.summaryEn)}</p>
        </section>

        <section class="aw-card">
          <h2>${T("Auto-Generated Language Task", "Tarea de Lenguaje Generada")}</h2>
          <p id="ll-prompt"><strong>${esc(desc.promptEn)}</strong></p>
          <p id="ll-prompt-es" lang="es" style="color:var(--aw-ink-muted)">${esc(desc.promptEs)}</p>
          <details style="margin:0.6rem 0"><summary><strong>Scaffold Frame (L4–L5)</strong></summary><p>${esc(desc.frameEn)}</p></details>
          <textarea id="ll-response" class="aw-input" rows="4" placeholder="Explain what happened in your simulation…"></textarea>
          <div style="display:flex;gap:0.5rem;align-items:center;margin-top:0.65rem;flex-wrap:wrap">
            <label>Scaffold level:
              <select id="ll-scaffold" class="aw-select" style="width:auto">
                <option value="5">L5 (Full Spanish + Frame)</option>
                <option value="4">L4 (Glossary + Frame)</option>
                <option value="3" selected>L3 (Visuals + English)</option>
                <option value="2">L2 (One Hint)</option>
                <option value="1">L1 (On my own)</option>
              </select>
            </label>
            <button type="button" class="aw-btn aw-btn-primary" id="ll-submit">${T("Save to Event Log", "Guardar en registro")}</button>
          </div>
          <div id="ll-feedback" aria-live="polite" style="margin-top:0.6rem"></div>
        </section>
      </div>
    </div>
  `;
}

export function mount(root, ctx) {
  const labId = ctx.route?.id || LANGUAGE_LABS[0].id;
  const lab = LANGUAGE_LABS.find((l) => l.id === labId) || LANGUAGE_LABS[0];
  const state = defaultLabState(lab);

  const update = () => {
    const desc = lab.describeState(state);
    root.querySelector("#ll-svg").innerHTML = lab.renderSvg(state);
    root.querySelector("#ll-summary").textContent = desc.summaryEn;
    root.querySelector("#ll-prompt").innerHTML = `<strong>${esc(desc.promptEn)}</strong>`;
    root.querySelector("#ll-prompt-es").textContent = desc.promptEs;
  };

  root.querySelectorAll("[data-lab-ctrl]").forEach((input) => {
    input.addEventListener("input", () => {
      const id = input.getAttribute("data-lab-ctrl");
      state[id] = Number(input.value);
      const valEl = root.querySelector(`[data-val-for="${CSS.escape(id)}"]`);
      if (valEl) valEl.textContent = String(state[id]);
      update();
    });
  });

  root.querySelector("#ll-submit")?.addEventListener("click", () => {
    const text = (root.querySelector("#ll-response")?.value || "").trim();
    const scaffoldLevel = Number(root.querySelector("#ll-scaffold")?.value) || 3;
    const ok = text.split(/\s+/).filter(Boolean).length >= 6;
    logAttempt({
      itemId: `lab:${lab.id}`,
      skills: [lab.skillId],
      correct: ok,
      scaffoldLevel,
      source: "language-labs",
    });
    root.querySelector("#ll-feedback").innerHTML = ok
      ? `<span class="aw-pill" style="background:var(--aw-good-soft);color:var(--aw-good)">Recorded! Key Language Use: ${esc(lab.klu)} (L${scaffoldLevel})</span>`
      : `<span class="aw-pill" style="background:var(--aw-accent-soft);color:var(--aw-accent)">Add a bit more detail (at least 6 words) about what changed!</span>`;
  });
}
