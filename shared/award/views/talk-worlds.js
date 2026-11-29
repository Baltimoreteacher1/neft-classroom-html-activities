// Feature 3 View: TALK WORLDS — Spoken Conversation Scenes
// Route: /access-practice-lab/talk-worlds
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { speak } from "../../../access-practice-lab/src/speech.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt } from "../event-log.js";
import { createLocalRecorder } from "../on-device-speech.js";
import { evaluateTalkTurn, TALK_SCENES } from "../talk-worlds-engine.js";
import { ensureAwardStyles } from "../theme.js";

function renderSceneArt(scene) {
  return `<svg viewBox="0 0 420 130" width="420" height="130" role="img" aria-label="Illustrated scene: ${esc(scene.titleEn)}" style="background:${scene.settingColor};border-radius:12px;border:1px solid var(--aw-border);max-width:100%">
    <rect x="0" y="96" width="420" height="34" fill="#cbd8d4" fill-opacity="0.5"/>
    <circle cx="88" cy="54" r="24" fill="#0f766e"/>
    <circle cx="80" cy="50" r="3" fill="#ffffff"/><circle cx="96" cy="50" r="3" fill="#ffffff"/>
    <path d="M78 62 Q88 70 98 62" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <rect x="64" y="80" width="48" height="28" rx="12" fill="#115e59"/>
    <rect x="136" y="22" width="264" height="58" rx="12" fill="#ffffff" stroke="#0f766e" stroke-width="1.5"/>
    <text x="150" y="46" font-size="13" font-weight="700" fill="#13211e">${esc(scene.character)}</text>
    <text x="150" y="66" font-size="12" fill="#3c4f4b">${esc(scene.standard)} · ${esc(scene.klu)} · PLD ${scene.pldLevel}</text>
  </svg>`;
}

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const sceneId = ctx.route?.id || TALK_SCENES[0].id;
  const scene = TALK_SCENES.find((s) => s.id === sceneId) || TALK_SCENES[0];

  const sceneTabs = TALK_SCENES.map(
    (s) =>
      `<a class="aw-btn ${s.id === scene.id ? "aw-btn-primary" : ""}" href="${BASE}/talk-worlds/${esc(s.id)}">${esc(s.gradeBand)} · ${esc(s.titleEn)}</a>`,
  ).join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Talk Worlds", "Mundos para Conversar") },
      ])}
      <h1>${T("Talk Worlds", "Mundos para Conversar")}</h1>
      <p class="aw-notice">
        ${T(
          "Practice real school conversations out loud or by typing. Works offline; audio stays on this device.",
          "Practica conversaciones escolares reales en voz alta o escribiendo. Funciona sin internet; tu audio se queda en este dispositivo.",
        )}
      </p>

      <nav aria-label="Conversation scenes" style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem">
        ${raw(sceneTabs)}
      </nav>

      <section class="aw-card">
        <h2>${esc(scene.titleEn)} · <span lang="es" style="color:var(--aw-ink-muted)">${esc(scene.titleEs)}</span></h2>
        ${raw(renderSceneArt(scene))}
        <div id="tw-transcript" style="margin:0.85rem 0;padding:0.75rem;background:var(--aw-surface-alt);border-radius:10px">
          <p><strong>${esc(scene.character)}:</strong> ${esc(scene.openingEn)}</p>
          <p lang="es" style="color:var(--aw-ink-muted);margin:0">${esc(scene.openingEs)}</p>
        </div>

        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.75rem">
          <button type="button" class="aw-btn" id="tw-hear-btn">Listen to character</button>
          <button type="button" class="aw-btn" id="tw-ayuda-btn">Ayuda (Sentence Frames)</button>
          <button type="button" class="aw-btn" id="tw-repair-btn">Can you say that again?</button>
          <button type="button" class="aw-btn" id="tw-rec-btn">Record voice locally</button>
        </div>

        <div id="tw-ayuda-panel" class="aw-card" style="display:none;background:var(--aw-accent-soft)">
          <strong>Sentence-Frame Ladder (recorded in Scaffold Dial):</strong>
          <ul>
            ${raw(scene.frames.map((f) => `<li><strong>L${f.level}:</strong> ${esc(f.en)}</li>`).join(""))}
          </ul>
        </div>

        <label for="tw-reply"><strong>${T("Your answer (speak or type)", "Tu respuesta (habla o escribe)")}</strong></label>
        <textarea id="tw-reply" class="aw-input" rows="2" style="margin:0.4rem 0" placeholder="Type or speak your answer here…"></textarea>
        <button type="button" class="aw-btn aw-btn-primary" id="tw-send-btn">${T("Respond", "Responder")}</button>
        <div id="tw-status" aria-live="polite" style="margin-top:0.65rem"></div>
      </section>
    </div>
  `;
}

export function mount(root, ctx) {
  const sceneId = ctx.route?.id || TALK_SCENES[0].id;
  const scene = TALK_SCENES.find((s) => s.id === sceneId) || TALK_SCENES[0];
  let scaffoldUsed = 1;
  let turns = 0;

  const box = root.querySelector("#tw-transcript");
  const input = root.querySelector("#tw-reply");
  const status = root.querySelector("#tw-status");
  const ayudaPanel = root.querySelector("#tw-ayuda-panel");

  root.querySelector("#tw-hear-btn")?.addEventListener("click", () => speak(scene.openingEn, 0.92));
  root.querySelector("#tw-ayuda-btn")?.addEventListener("click", () => {
    ayudaPanel.style.display = ayudaPanel.style.display === "none" ? "block" : "none";
    scaffoldUsed = Math.max(scaffoldUsed, 4);
  });

  const submitText = (text) => {
    const ev = evaluateTalkTurn(scene, text);
    turns += 1;
    box.innerHTML += `<p><strong>You:</strong> ${esc(text)}</p><p><strong>${esc(scene.character)}:</strong> ${esc(ev.replyEn)}</p>`;
    logAttempt({
      itemId: `talk:${scene.id}:turn-${turns}`,
      skills: [scene.skillId],
      correct: ev.success,
      scaffoldLevel: scaffoldUsed,
      source: "talk-worlds",
    });
    status.innerHTML =
      ev.branch === "detailed"
        ? `<span class="aw-pill" style="background:var(--aw-good-soft);color:var(--aw-good)">${esc(scene.closingEn)}</span>`
        : `<span class="aw-pill">${esc(ev.branch === "repair" ? "Great repair strategy!" : "Add a detail to keep the conversation going!")}</span>`;
    input.value = "";
  };

  root
    .querySelector("#tw-repair-btn")
    ?.addEventListener("click", () => submitText("Can you say that again?"));
  root.querySelector("#tw-send-btn")?.addEventListener("click", () => submitText(input.value));

  const recorder = createLocalRecorder();
  let rec = false;
  const recBtn = root.querySelector("#tw-rec-btn");
  recBtn?.addEventListener("click", async () => {
    if (!rec) {
      const r = await recorder.start();
      if (!r.ok) {
        status.textContent = "Microphone unavailable — type your answer below.";
        return;
      }
      rec = true;
      recBtn.textContent = "Stop voice recording";
    } else {
      await recorder.stop();
      rec = false;
      recBtn.textContent = "Record voice locally";
      status.textContent =
        "Voice clip recorded locally on this device! Confirm or edit your words below and click Respond.";
    }
  });
}
