// Content-Teacher ESOL Bridge — plan one lesson that connects content, WIDA Key Language Use and ELD tier.
// Data comes from the Language Page AI Studio export (lang/language-studio-data.js). It prints as a
// planning sheet and never uploads student information.
import { crumbsHTML } from "../components.js";
import { CONTENT_SUBJECTS, CURRICULUM_BRIDGES, ELD_LEVELS, WIDA_KEY_USES } from "../lang/language-studio-data.js";
import { BASE, announce, ensureStylesheet, html, icon, storage } from "../util.js";

const KEY = "accessPracticeLab:v1:language-studio:teacher-bridge";
const TIER_FIELD = { "Levels 1–2 (Entering / Emerging)": "tier12Scaffold", "Level 3 (Developing)": "tier3Scaffold", "Levels 4–5 (Expanding / Bridging)": "tier45Scaffold" };
let S = { subject: CONTENT_SUBJECTS[0], keyUse: "Explain", tier: ELD_LEVELS[1] };
let shown = false;

function load() {
  try {
    const saved = JSON.parse(storage.get(KEY) || "null");
    if (saved && typeof saved === "object") S = { ...S, ...saved };
  } catch { /* defaults */ }
}
function save() { try { storage.set(KEY, JSON.stringify(S)); } catch { /* volatile */ } }

export async function render(ctx) {
  await ensureStylesheet("language-studio.css");
  if (!shown) { load(); shown = true; }
  const bridge = CURRICULUM_BRIDGES[S.subject];
  const tier = bridge[TIER_FIELD[S.tier]];
  return {
    title: "Content-Teacher ESOL Bridge",
    html: html`
      ${crumbsHTML([["Lab", `${BASE}/?grades=${ctx.band}`], ["Teacher Bridge", null]])}
      <section class="lsx-hero lsx-hero-slim">
        <div class="lsx-hero-copy">
          <p class="lsx-eyebrow">Teacher planning · WIDA 2020</p>
          <h1>Content-Teacher ESOL Bridge</h1>
          <p>Pick your content curriculum, the Key Language Use for today, and your learner tier. The bridge turns one lesson into one clear language objective with frames you can teach from.</p>
        </div>
      </section>

      <div class="lsx-teacher-controls no-print">
        <div class="lsx-tabs" role="group" aria-label="Content curriculum">
          ${CONTENT_SUBJECTS.map((s) => html`<button type="button" class="lsx-chip${S.subject === s ? " is-on" : ""}" data-lsxt-subject="${s}" aria-pressed="${S.subject === s ? "true" : "false"}">${s}</button>`)}
        </div>
        <div class="lsx-tabs" role="group" aria-label="WIDA Key Language Use">
          ${WIDA_KEY_USES.map((k) => html`<button type="button" class="lsx-chip${S.keyUse === k ? " is-on" : ""}" data-lsxt-key="${k}" aria-pressed="${S.keyUse === k ? "true" : "false"}">${k}</button>`)}
        </div>
        <div class="lsx-tabs" role="group" aria-label="ELD tier">
          ${ELD_LEVELS.map((l) => html`<button type="button" class="lsx-chip${S.tier === l ? " is-on" : ""}" data-lsxt-tier="${l}" aria-pressed="${S.tier === l ? "true" : "false"}">${l}</button>`)}
        </div>
      </div>

      <article class="lsx-bridge">
        <header class="lsx-bridge-head">
          <p class="lsx-eyebrow">${S.subject}</p>
          <h2>${bridge.unitFocus}</h2>
          <div class="row-actions no-print"><button type="button" class="btn btn-primary" data-print>${icon("print")} Print planning sheet</button></div>
        </header>
        <div class="lsx-bridge-grid">
          <section class="lsx-card"><h3>${icon("check")} Content objective</h3><p>${bridge.contentObjective}</p></section>
          <section class="lsx-card"><h3>${icon("language")} Language objective · ${S.keyUse}</h3><p>${bridge.languageObjectives[S.keyUse]}</p></section>
          <section class="lsx-card"><h3>${icon("user")} ${tier.label}</h3><p class="lsx-frame-label">Sentence frames</p>
            <ul class="lsx-frames">${tier.frames.map((f) => html`<li>${f}</li>`)}</ul>
            <p><strong>Visual move:</strong> ${tier.visualMove}</p></section>
          <section class="lsx-card"><h3>${icon("writing")} TWR integration</h3><p>${bridge.twrIntegrationMove}</p></section>
          <section class="lsx-card lsx-span"><h3>${icon("clock")} ${bridge.routine.name} · ${bridge.routine.duration}</h3>
            <p>${bridge.routine.purpose}</p>
            <ol class="lsx-steps">${bridge.routine.steps.map((s) => html`<li>${s}</li>`)}</ol></section>
          <section class="lsx-card lsx-span"><h3>${icon("language")} Cognates for this unit</h3>
            <div class="lsx-table-wrap"><table class="lsx-cognate-table">
              <thead><tr><th scope="col">English</th><th scope="col">Español</th><th scope="col">Français</th><th scope="col">Kreyòl</th><th scope="col">العربية</th><th scope="col">Student meaning</th></tr></thead>
              <tbody>${bridge.cognates.map((c) => html`<tr><th scope="row">${c.english}</th><td lang="es">${c.spanish}</td><td lang="fr">${c.french}</td><td lang="ht">${c.creole}</td><td lang="ar" dir="rtl">${c.arabic}</td><td>${c.studentFriendlyMeaning}</td></tr>`)}</tbody>
            </table></div>
          </section>
        </div>
      </article>
      <p class="lsx-tip">${icon("info")} This is a planning tool. It does not collect student names, scores or records.</p>`,
  };
}

export function onClick(e, ctx) {
  const t = e.target;
  const sub = t.closest("[data-lsxt-subject]");
  if (sub) { S.subject = sub.dataset.lsxtSubject; save(); ctx.rerender(); return true; }
  const key = t.closest("[data-lsxt-key]");
  if (key) { S.keyUse = key.dataset.lsxtKey; save(); announce(`Language objective set to ${S.keyUse}.`); ctx.rerender(); return true; }
  const tier = t.closest("[data-lsxt-tier]");
  if (tier) { S.tier = tier.dataset.lsxtTier; save(); ctx.rerender(); return true; }
  return false;
}
