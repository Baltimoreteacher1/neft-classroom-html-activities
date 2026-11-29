// Feature 4 View: Say It Right Studio — Pronunciation Coach for Spanish Speakers
// Route: /access-practice-lab/say-it-right
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { speak } from "../../../access-practice-lab/src/speech.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt } from "../event-log.js";
import { createLocalRecorder, matchMinimalPairLocally } from "../on-device-speech.js";
import {
  RHYTHM_DRILLS,
  renderMouthDiagramSvg,
  SOUND_FAMILIES,
  totalMinimalPairs,
} from "../say-it-right-data.js";
import { ensureAwardStyles } from "../theme.js";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const activeId = ctx.route?.id || SOUND_FAMILIES[0].id;
  const fam = SOUND_FAMILIES.find((f) => f.id === activeId) || SOUND_FAMILIES[0];
  const pairIdx = Math.max(0, Math.min(fam.pairs.length - 1, Number(ctx.route?.tab) || 0));
  const pair = fam.pairs[pairIdx];

  const familyTabs = SOUND_FAMILIES.map(
    (f) =>
      `<a class="aw-btn ${f.id === fam.id ? "aw-btn-primary" : ""}" href="${BASE}/say-it-right/${esc(f.id)}">${esc(f.ipa)}</a>`,
  ).join("");

  const pairBtns = fam.pairs
    .map(
      (p, i) =>
        `<button type="button" class="aw-btn ${i === pairIdx ? "aw-btn-primary" : ""}" data-pair-idx="${i}">${esc(p.target)} / ${esc(p.contrast)}</button>`,
    )
    .join("");

  const rhythmHtml = RHYTHM_DRILLS.map(
    (d) => `<div style="margin-bottom:0.65rem">
      <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center">
        ${d.syllables
          .map(
            (sy) =>
              `<button type="button" class="aw-btn" data-tap-stress="${sy.stress ? "1" : "0"}" style="${sy.stress ? "background:var(--aw-accent-soft);border-color:var(--aw-accent);font-size:1.15rem;font-weight:800" : "opacity:0.85"}">${esc(sy.text)}</button>`,
          )
          .join("")}
      </div>
    </div>`,
  ).join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Say It Right Studio", "Estudio de Pronunciación") },
      ])}
      <h1>${T("Say It Right Studio", "Estudio de Pronunciación")}</h1>
      <p class="aw-notice">
        ${T(
          `Playful intelligibility coaching for Spanish speakers (${SOUND_FAMILIES.length} sound families, ${totalMinimalPairs()} pairs). Your recording stays on this device — works offline.`,
          `Práctica amigable de pronunciación para hablantes de español (${SOUND_FAMILIES.length} familias de sonidos, ${totalMinimalPairs()} pares). Tu grabación se queda en este dispositivo y funciona sin internet.`,
        )}
      </p>

      <nav aria-label="Sound families" style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-bottom:1rem">
        ${raw(familyTabs)}
      </nav>

      <div class="aw-grid">
        <section class="aw-card">
          <h2>${esc(fam.titleEn)}</h2>
          <p lang="es" style="color:var(--aw-ink-muted)">${esc(fam.titleEs)}</p>
          <div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start;margin:0.75rem 0">
            ${raw(renderMouthDiagramSvg(fam.id))}
            <div style="flex:1;min-width:200px">
              <p><strong>${T("Spanish → English Tip", "Consejo Español → Inglés")}</strong></p>
              <p>${esc(fam.contrastNoteEn)}</p>
              <p lang="es" style="color:var(--aw-ink-muted)">${esc(fam.contrastNoteEs)}</p>
            </div>
          </div>
        </section>

        <section class="aw-card">
          <h2>${T("Minimal-Pair Duel", "Duelo de Pares Mínimos")}</h2>
          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.75rem">${raw(pairBtns)}</div>
          <p style="font-size:1.1rem"><strong>Can you make the robot hear <span style="color:var(--aw-brand)">${esc(pair.target.toUpperCase())}</span>, not ${esc(pair.contrast.toUpperCase())}?</strong></p>
          <p style="color:var(--aw-ink-muted)">${esc(pair.hintEn)} · <span lang="es">${esc(pair.hintEs)}</span></p>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin:0.75rem 0">
            <button type="button" class="aw-btn" id="sr-listen-normal">Listen: ${esc(pair.target)} (1.0×)</button>
            <button type="button" class="aw-btn" id="sr-listen-slow">Slow model (0.7×)</button>
            <button type="button" class="aw-btn aw-btn-primary" id="sr-record-btn">Record locally</button>
          </div>
          <audio id="sr-playback" controls style="display:none;width:100%;margin:0.5rem 0"></audio>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.5rem">
            <input id="sr-heard-input" class="aw-input" style="max-width:240px" placeholder="Or type/test what was heard…" aria-label="Word heard check" />
            <button type="button" class="aw-btn" id="sr-check-btn">Check robot ear</button>
          </div>
          <div id="sr-feedback" aria-live="polite" style="margin-top:0.65rem"></div>
        </section>
      </div>

      <section class="aw-card">
        <h2>${T("Rhythm & Stress Tapper", "Ritmo y Acento de Palabras")}</h2>
        <p>${T("Tap the BIG loud syllable harder and the small quiet syllables softly.", "Toca más fuerte la sílaba GRANDE y suave las sílabas pequeñas.")}</p>
        ${raw(rhythmHtml)}
        <p id="sr-rhythm-msg" aria-live="polite" style="color:var(--aw-brand);font-weight:600"></p>
      </section>
    </div>
  `;
}

export function mount(root, ctx) {
  const activeId = ctx.route?.id || SOUND_FAMILIES[0].id;
  const fam = SOUND_FAMILIES.find((f) => f.id === activeId) || SOUND_FAMILIES[0];
  const pairIdx = Math.max(0, Math.min(fam.pairs.length - 1, Number(ctx.route?.tab) || 0));
  const pair = fam.pairs[pairIdx];

  root.querySelectorAll("[data-pair-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ctx.route.tab = btn.getAttribute("data-pair-idx");
      ctx.rerender();
    });
  });

  root.querySelector("#sr-listen-normal")?.addEventListener("click", () => speak(pair.target, 1.0));
  root.querySelector("#sr-listen-slow")?.addEventListener("click", () => speak(pair.target, 0.7));

  const recorder = createLocalRecorder();
  let recording = false;
  const recBtn = root.querySelector("#sr-record-btn");
  const audioEl = root.querySelector("#sr-playback");
  const fb = root.querySelector("#sr-feedback");

  recBtn?.addEventListener("click", async () => {
    if (!recording) {
      const res = await recorder.start();
      if (!res.ok) {
        fb.textContent = "Microphone unavailable — use the model audio and check box below.";
        return;
      }
      recording = true;
      recBtn.textContent = "Stop recording";
    } else {
      const res = await recorder.stop();
      recording = false;
      recBtn.textContent = "Record locally";
      if (res.ok && res.url && audioEl) {
        audioEl.src = res.url;
        audioEl.style.display = "block";
        fb.textContent = "Saved on this device! Play it back at 0.7× or 1.0× next to the model.";
      }
    }
  });

  root.querySelector("#sr-check-btn")?.addEventListener("click", () => {
    const val = root.querySelector("#sr-heard-input")?.value || "";
    const match = matchMinimalPairLocally(val, pair.target, pair.contrast);
    const ok = match.heard === pair.target;
    logAttempt({
      itemId: `sayit:${fam.id}:${pair.target}`,
      skills: ["ELD-SI.INF.S.T2"],
      correct: ok,
      scaffoldLevel: 3,
      source: "say-it-right",
    });
    if (ok) {
      fb.innerHTML = `<span class="aw-pill" style="background:var(--aw-good-soft);color:var(--aw-good)">The robot clearly heard "${esc(pair.target)}"!</span>`;
    } else if (match.heard === pair.contrast) {
      fb.innerHTML = `<span class="aw-pill" style="background:var(--aw-accent-soft);color:var(--aw-accent)">Close! The robot heard "${esc(pair.contrast)}". ${esc(pair.hintEn)}</span>`;
    } else {
      fb.textContent = "Try once more! Listen closely to the slow model and try again.";
    }
  });

  const rhythmMsg = root.querySelector("#sr-rhythm-msg");
  root.querySelectorAll("[data-tap-stress]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const strong = btn.getAttribute("data-tap-stress") === "1";
      rhythmMsg.textContent = strong
        ? "STRONG beat! Loud and clear."
        : "Soft, quick relaxed beat (schwa).";
    });
  });
}
