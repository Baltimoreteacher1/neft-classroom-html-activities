// Supporting Features 9–13 Unified View Hub
// Routes: /story-bridge, /test-rehearsal, /sentence-lab, /word-hunt, /growth-story
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { speak, speakSpanish } from "../../../access-practice-lab/src/speech.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt, readEvents } from "../event-log.js";
import { createLocalRecorder } from "../on-device-speech.js";
import {
  buildExpandedSentence,
  buildGrowthStory,
  CONFIDENCE_MOODS,
  FAMILY_TEACH_CHALLENGES,
  REGISTER_PAIRS,
  REHEARSAL_STEPS,
  STUCK_CARD,
  SYNTAX_SLOTS,
  WORD_HUNT_OBJECTS,
} from "../supporting-engines.js";
import { ensureAwardStyles } from "../theme.js";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const view = ctx.route?.view || "story-bridge";

  const navLinks = [
    ["story-bridge", "9. Story Bridge"],
    ["test-rehearsal", "10. Test Rehearsal & Calm"],
    ["sentence-lab", "11. Sentence Lab"],
    ["word-hunt", "12. Word Hunt"],
    ["growth-story", "13. Growth Story"],
  ]
    .map(
      ([slug, label]) =>
        `<a class="aw-btn ${view === slug ? "aw-btn-primary" : ""}" href="${BASE}/${slug}">${label}</a>`,
    )
    .join("");

  let bodyHtml = "";
  if (view === "story-bridge") {
    const chal = FAMILY_TEACH_CHALLENGES[0];
    bodyHtml = `
      <section class="aw-card">
        <h2>9. Story Bridge · <span lang="es">Puente de Historias</span></h2>
        <p>Record a family story in Spanish on this device, then retell it in English side by side! Audio never leaves your device.</p>
        <div class="aw-bridge-cols">
          <div class="aw-bridge-es" lang="es">
            <strong>1. Historia familiar en español</strong>
            <div style="margin:0.5rem 0"><button type="button" class="aw-btn" id="sb-rec-es">Grabar historia en español</button></div>
            <audio id="sb-audio-es" controls style="display:none;width:100%"></audio>
          </div>
          <div class="aw-bridge-en">
            <strong>2. Student English Retell</strong>
            <div style="margin:0.5rem 0"><button type="button" class="aw-btn aw-btn-primary" id="sb-rec-en">Record English retell</button></div>
            <audio id="sb-audio-en" controls style="display:none;width:100%"></audio>
          </div>
        </div>
        <div class="aw-card" style="background:var(--aw-surface-alt)">
          <h3>Teach Your Family an English Word (Weekly Audio Card)</h3>
          <p><strong>${esc(chal.wordEn)}</strong> ↔ <span lang="es"><strong>${esc(chal.wordEs)}</strong></span></p>
          <p lang="es">${esc(chal.familyPromptEs)}</p>
          <button type="button" class="aw-btn" data-speak-es="${esc(chal.familyPromptEs)}">Escuchar en español</button>
          <button type="button" class="aw-btn" data-speak-en="${esc(chal.wordEn)}. ${esc(chal.frameEn)}">Listen in English</button>
        </div>
      </section>`;
  } else if (view === "test-rehearsal") {
    const stepsHtml = REHEARSAL_STEPS.map(
      (s) => `<article class="aw-card">
        <span class="aw-pill">Step ${s.step}</span>
        <h3>${esc(s.titleEn)} · <span lang="es" style="color:var(--aw-ink-muted)">${esc(s.titleEs)}</span></h3>
        <p>${esc(s.textEn)}</p>
        <p lang="es" style="color:var(--aw-ink-muted)">${esc(s.textEs)}</p>
        <button type="button" class="aw-btn" data-speak-en="${esc(s.textEn)}">Listen EN</button>
        <button type="button" class="aw-btn" data-speak-es="${esc(s.textEs)}">Escuchar ES</button>
      </article>`,
    ).join("");
    bodyHtml = `
      <section class="aw-card">
        <h2>10. Calm Toolkit & Confidence Check-In · <span lang="es">¿Cómo te sientes?</span></h2>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin:0.5rem 0">
          ${CONFIDENCE_MOODS.map((m) => `<button type="button" class="aw-btn" data-mood="${esc(m.id)}">${esc(m.en)} / <span lang="es">${esc(m.es)}</span></button>`).join("")}
        </div>
        <p id="calm-mood-msg" aria-live="polite" style="color:var(--aw-brand);font-weight:600"></p>
        <div class="aw-card" style="background:var(--aw-brand-soft)">
          <strong>What I can do if I get stuck:</strong>
          <ul>${STUCK_CARD.map((c) => `<li>${esc(c.en)} <span lang="es" style="color:var(--aw-ink-muted)">(${esc(c.es)})</span></li>`).join("")}</ul>
        </div>
      </section>
      <div class="aw-grid">${stepsHtml}</div>`;
  } else if (view === "sentence-lab") {
    const reg = REGISTER_PAIRS[0];
    bodyHtml = `
      <section class="aw-card">
        <h2>11. Sentence Lab — Visual Syntax Builder & Expander</h2>
        <div class="aw-grid">
          ${Object.entries(SYNTAX_SLOTS)
            .map(
              ([slot, opts]) => `<label><strong>${esc(slot.toUpperCase())}</strong>
                <select class="aw-select" data-slot="${esc(slot)}">${opts.map((o) => `<option>${esc(o)}</option>`).join("")}</select>
              </label>`,
            )
            .join("")}
        </div>
        <label style="display:block;margin:0.75rem 0"><strong>Expander Layers (3–6):</strong>
          <input type="range" id="sl-layers" min="3" max="6" value="5" style="width:100%"/>
        </label>
        <p id="sl-built" class="aw-card" style="font-size:1.2rem;font-weight:700;background:var(--aw-good-soft)"></p>
        <h3>Register Slider (Casual ↔ School Academic)</h3>
        <div class="aw-bridge-cols">
          <div class="aw-bridge-es"><strong>Casual</strong><p id="sl-reg-casual">${esc(reg.casual)} <span lang="es">(${esc(reg.esCasual)})</span></p></div>
          <div class="aw-bridge-en"><strong>Academic</strong><p id="sl-reg-acad">${esc(reg.academic)} <span lang="es">(${esc(reg.esAcademic)})</span></p></div>
        </div>
        <select id="sl-reg-pick" class="aw-select" style="max-width:340px">
          ${REGISTER_PAIRS.map((r, i) => `<option value="${i}">${esc(r.casual)} → ${esc(r.academic)}</option>`).join("")}
        </select>
      </section>`;
  } else if (view === "word-hunt") {
    const obj = WORD_HUNT_OBJECTS[0];
    bodyHtml = `
      <section class="aw-card">
        <h2>12. Word Hunt (On-Device Camera · Zero Upload)</h2>
        <p class="aw-notice">Camera frames stay strictly in your browser memory — nothing is uploaded. Or switch anytime to Classroom QR Labels.</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.75rem">
          <button type="button" class="aw-btn aw-btn-primary" id="wh-start-cam">Start On-Device Camera</button>
          <a class="aw-btn" href="${BASE}/lesson-scanner?tab=labels">Use Classroom QR Labels Instead</a>
        </div>
        <video id="wh-video" autoplay playsinline muted style="display:none;max-width:340px;border-radius:10px;border:1px solid var(--aw-border)"></video>
        <div class="aw-card" style="background:var(--aw-surface-alt)">
          <label><strong>On-device suggestion check:</strong>
            <select id="wh-select" class="aw-select" style="max-width:260px;margin:0.4rem 0">
              ${WORD_HUNT_OBJECTS.map((o) => `<option value="${esc(o.id)}">${esc(o.en)} (${esc(o.es)})</option>`).join("")}
            </select>
          </label>
          <p id="wh-confirm-q"><strong>Is this a ${esc(obj.en)}? / <span lang="es">¿Es ${esc(obj.es)}?</span></strong></p>
          <button type="button" class="aw-btn aw-btn-primary" id="wh-yes">Yes, confirm word!</button>
          <p id="wh-card" aria-live="polite" style="margin-top:0.5rem"></p>
        </div>
      </section>`;
  } else {
    const events = readEvents();
    const story = buildGrowthStory({
      firstSample: "I see plant grow with water.",
      latestSample:
        "First, we increased sunlight and water. As a result, the plant grew taller because it had more energy for photosynthesis.",
      favoriteWriting:
        "My favorite science lab was the Water Cycle Maker because I explained evaporation and condensation clearly.",
      events,
    });
    bodyHtml = `
      <section class="aw-card">
        <h2>13. Growth Story: Then & Now · <span lang="es">Antes y Ahora</span></h2>
        <p class="aw-notice">${esc(story.noticeEn)} <span lang="es">(${esc(story.noticeEs)})</span></p>
        <p><span class="aw-pill">Share token: ${esc(story.token)}</span> <span class="aw-pill">Expires: ${esc(story.expiresAt)}</span></p>
        <div class="aw-bridge-cols">
          <div class="aw-bridge-es"><strong>THEN (First Sample · ${story.first.wordCount} words)</strong><p>${esc(story.first.text)}</p></div>
          <div class="aw-bridge-en"><strong>NOW (Latest Sample · ${story.latest.wordCount} words)</strong><p>${esc(story.latest.text)}</p></div>
        </div>
        <p><strong>Growth:</strong> +${story.growth.wordDelta} words · +${story.growth.vocabDelta} unique words · Independence Index: <strong>${story.growth.independenceIndex}/100</strong></p>
        <p><strong>Favorite Writing Sample:</strong> ${esc(story.favoriteWriting)}</p>
        <button type="button" class="aw-btn aw-btn-primary" id="gs-print">Print Bilingual Family Story (EN + ES)</button>
      </section>`;
  }

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Student & Family Studio", "Estudio de Estudiantes y Familias") },
      ])}
      <nav aria-label="Supporting features" style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem">
        ${raw(navLinks)}
      </nav>
      ${raw(bodyHtml)}
    </div>
  `;
}

export function mount(root) {
  root
    .querySelectorAll("[data-speak-en]")
    .forEach((b) => b.addEventListener("click", () => speak(b.getAttribute("data-speak-en"), 0.9)));
  root
    .querySelectorAll("[data-speak-es]")
    .forEach((b) =>
      b.addEventListener("click", () => speakSpanish(b.getAttribute("data-speak-es"), 0.9)),
    );

  // Story Bridge recorders
  for (const [btnId, audioId] of [
    ["#sb-rec-es", "#sb-audio-es"],
    ["#sb-rec-en", "#sb-audio-en"],
  ]) {
    const btn = root.querySelector(btnId);
    const aud = root.querySelector(audioId);
    if (!btn) continue;
    const rec = createLocalRecorder();
    let on = false;
    btn.addEventListener("click", async () => {
      if (!on) {
        const r = await rec.start();
        if (r.ok) {
          on = true;
          btn.textContent = "Stop";
        }
      } else {
        const r = await rec.stop();
        on = false;
        btn.textContent = "Record again";
        if (r.ok && r.url && aud) {
          aud.src = r.url;
          aud.style.display = "block";
        }
      }
    });
  }

  // Calm check-in
  root.querySelectorAll("[data-mood]").forEach((b) => {
    b.addEventListener("click", () => {
      const msg = root.querySelector("#calm-mood-msg");
      if (msg)
        msg.textContent =
          "Thank you for checking in! Take one calm breath — you are ready at your own pace.";
    });
  });

  // Sentence Lab
  const builtEl = root.querySelector("#sl-built");
  if (builtEl) {
    const refresh = () => {
      const parts = {};
      root.querySelectorAll("[data-slot]").forEach((sel) => {
        parts[sel.getAttribute("data-slot")] = sel.value;
      });
      const layers = Number(root.querySelector("#sl-layers")?.value) || 5;
      builtEl.textContent = buildExpandedSentence(parts, layers);
    };
    root
      .querySelectorAll("[data-slot], #sl-layers")
      .forEach((el) => el.addEventListener("input", refresh));
    refresh();
    root.querySelector("#sl-reg-pick")?.addEventListener("change", (e) => {
      const r = REGISTER_PAIRS[Number(e.target.value)] || REGISTER_PAIRS[0];
      root.querySelector("#sl-reg-casual").innerHTML =
        `${esc(r.casual)} <span lang="es">(${esc(r.esCasual)})</span>`;
      root.querySelector("#sl-reg-acad").innerHTML =
        `${esc(r.academic)} <span lang="es">(${esc(r.esAcademic)})</span>`;
    });
  }

  // Word Hunt
  root.querySelector("#wh-start-cam")?.addEventListener("click", async () => {
    const vid = root.querySelector("#wh-video");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (vid) {
        vid.srcObject = stream;
        vid.style.display = "block";
      }
    } catch {
      const card = root.querySelector("#wh-card");
      if (card)
        card.textContent =
          "Camera unavailable on this device — use the Classroom QR Labels or pick an object above!";
    }
  });
  root.querySelector("#wh-yes")?.addEventListener("click", () => {
    const id = root.querySelector("#wh-select")?.value;
    const obj = WORD_HUNT_OBJECTS.find((o) => o.id === id) || WORD_HUNT_OBJECTS[0];
    logAttempt({
      itemId: `wordhunt:${obj.id}`,
      skills: ["ELD-SI.INF.S.T1"],
      correct: true,
      scaffoldLevel: 3,
      source: "word-hunt",
    });
    const card = root.querySelector("#wh-card");
    if (card)
      card.innerHTML = `<strong>${esc(obj.en)}</strong> ↔ <span lang="es">${esc(obj.es)}</span> — <em>${esc(obj.frameEn)}</em>`;
    speak(obj.en, 0.9);
  });

  // Growth Story print
  root.querySelector("#gs-print")?.addEventListener("click", () => window.print());
}
