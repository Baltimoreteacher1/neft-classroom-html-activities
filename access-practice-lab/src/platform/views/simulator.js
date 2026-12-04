/**
 * Module 4: Adaptive Speaking Simulator with Measured Lifelines
 * Publisher-grade: K-2 / 3-5 / 6-8 filter, live recording timer + CSS waveform,
 * 3-dimension rubric progress bars, Model Exemplar comparison, & Saved Pride Clips.
 */

import { BASE, esc, html } from "../../util.js";
import { L1_AUDIO_CUES, SPEAKING_PROMPTS, getLanguageMeta } from "../data/platformData.js";
import { evaluateSpeakingResponse } from "../services/intelligenceAdapter.js";
import { STORAGE_KEYS, readStorage, sanitizeAlias, updateStorage } from "../services/storageService.js";
import { createStateMachine, STATES } from "../state/stateMachine.js";
import { readAudience } from "../../audience.js";
import { resolveRole } from "../role.js";

export async function render(ctx) {
  const prefs = readStorage(STORAGE_KEYS.PREFS);
  const speakingStore = readStorage(STORAGE_KEYS.SPEAKING);
  const l1 = prefs.l1 || "es";
  const l1Meta = getLanguageMeta(l1);
  const role = resolveRole(prefs.role, readAudience());
  const bandFilter = speakingStore.bandFilter || "All";

  const filteredPrompts =
    bandFilter === "All" ? SPEAKING_PROMPTS : SPEAKING_PROMPTS.filter((p) => p.band === bandFilter);
  const promptItem = filteredPrompts[0] || SPEAKING_PROMPTS[0];

  const machine = createStateMachine("SpeakingSimulator", {
    promptId: promptItem.id,
    lifelines: [],
    transcript: "",
    evaluation: null,
  });

  return {
    title: "Adaptive Speaking Simulator — ELL Lab",
    html: html`
      <section class="tlp-page">
        <header class="tlp-hero">
          <div>
            <p class="tlp-eyebrow">Practice · Module 4 · K–8 Oral Rehearsal</p>
            <h1>Adaptive Speaking Simulator</h1>
            <p class="tlp-muted tlp-measure">
              Read a question, say or type your answer, then use the feedback to choose one next step. Recordings stay on this device.
            </p>
          </div>
          ${l1 !== "en"
            ? html`<button type="button" class="tlp-btn tlp-btn-ghost" id="tlpSimL1Btn">
                🔊 ${l1Meta.english} Concept Cue
              </button>`
            : ""}
        </header>

        ${role === "teacher"
          ? html`<details class="tlp-card">
              <summary><strong>Teacher guide: model an answer</strong></summary>
              <ol>
                <li>Choose a grade band and prompt, then read it aloud or play it once.</li>
                <li>Model a short answer. Show how a sentence starter or word bank can help a student add a detail.</li>
                <li>Have students record or type their own answer, then review one piece of feedback together.</li>
              </ol>
              <p class="tlp-muted">The feedback is for practice. It is not an official WIDA score or placement.</p>
            </details>`
          : html`<section class="tlp-pride-element" aria-labelledby="tlpSimTaskTitle">
              <h2 id="tlpSimTaskTitle">Try these steps</h2>
              <ol>
                <li>Choose a question and read it or press <strong>Hear prompt read aloud</strong>.</li>
                <li>Say your answer or type it below. You can use a sentence starter or word bank.</li>
                <li>Press <strong>Get feedback</strong>. Pick one suggestion to try next.</li>
              </ol>
              <p class="tlp-muted">You can load a sample answer to try the feedback. Clear it before writing your own.</p>
            </section>`}

        <div class="tlp-card">
          <div class="tlp-actions-row" style="justify-content:space-between;margin-bottom:0.75rem">
            <div class="tlp-actions-row" role="group" aria-label="Choose a grade band for prompts">
              ${["All", "K-2", "3-5", "6-8"].map(
                (b) => html`<button
                  type="button"
                  class="tlp-tab"
                  data-sim-band="${b}"
                  aria-selected="${b === bandFilter ? "true" : "false"}"
                >
                  ${b === "All" ? "All K–8" : `Grades ${b}`}
                </button>`,
              )}
            </div>
            <span class="tlp-muted" style="font-size:0.82rem">${filteredPrompts.length} prompts</span>
          </div>

          <div class="tlp-tabs" role="tablist" aria-label="Select speaking prompt">
            ${filteredPrompts.map(
              (p, i) => html`<button
                type="button"
                class="tlp-tab"
                data-sim-prompt="${p.id}"
                aria-selected="${i === 0 ? "true" : "false"}"
              >
                ${p.subject} · ${p.klu}
              </button>`,
            )}
          </div>

          <h2 id="tlpSimTitle" style="margin:0 0 0.4rem;font-size:1.25rem">${promptItem.title}</h2>
          <p id="tlpSimPrompt" class="tlp-measure" style="margin:0 0 0.65rem">${promptItem.prompt}</p>
          <p style="margin:0 0 1rem">
            <button type="button" class="tlp-btn tlp-btn-ghost" id="tlpSimReadPromptBtn" style="min-height:34px;padding:0.3rem 0.85rem;font-size:0.82rem">
              🔊 Hear Prompt Read Aloud
            </button>
          </p>

          <div class="tlp-actions-row" style="margin-bottom:1rem">
            <span class="tlp-muted" style="font-weight:600">Need help? Choose one:</span>
            <button type="button" class="tlp-btn tlp-btn-ghost" data-lifeline="starter">Sentence Starter</button>
            <button type="button" class="tlp-btn tlp-btn-ghost" data-lifeline="wordbank">Word Bank</button>
            <button type="button" class="tlp-btn tlp-btn-ghost" data-lifeline="replay">🔊 Hear it slowly</button>
          </div>

          <div id="tlpLifelineBox" class="tlp-pride-element" hidden style="margin-bottom:1rem"></div>

          <div class="tlp-actions-row" style="margin-bottom:0.85rem">
            <button type="button" class="tlp-btn tlp-btn-primary" id="tlpRecBtn">🎙️ Start Recording</button>
            <button type="button" class="tlp-btn tlp-btn-ghost" id="tlpSimSampleBtn">Load sample answer</button>
            <span id="tlpWave" class="tlp-waveform" hidden aria-hidden="true"><span></span><span></span><span></span><span></span></span>
            <span id="tlpRecTimer" class="tlp-muted tlp-tabular" hidden>00:00</span>
            <span id="tlpRecStatus" class="tlp-muted" role="status">Ready. You can type if the microphone is unavailable.</span>
          </div>

          <audio id="tlpRecAudio" controls hidden style="width:100%;margin-bottom:0.85rem"></audio>

          <label class="tlp-field">
            <span>Your answer (spoken words appear here)</span>
            <textarea id="tlpSimTranscript" rows="3" placeholder="Say or type your answer here..."></textarea>
          </label>

          <div class="tlp-actions-row">
            <button type="button" class="tlp-btn tlp-btn-primary" id="tlpSimEvalBtn">Get feedback</button>
          </div>
        </div>

        <div class="tlp-card" id="tlpSimFeedback" hidden aria-live="polite"></div>

        ${(speakingStore.clips || []).length
          ? html`<div class="tlp-card">
              <div class="tlp-actions-row" style="justify-content:space-between;margin-bottom:0.5rem">
                <p class="tlp-eyebrow" style="margin:0">Saved Pride Clips (${speakingStore.clips.length})</p>
                <a class="tlp-btn tlp-btn-ghost" style="min-height:32px;padding:0.25rem 0.75rem;font-size:0.8rem" href="${BASE}/family-bridge">Share on Family Bridge →</a>
              </div>
              <ul style="padding-left:1.1rem;margin:0">
                ${speakingStore.clips
                  .slice(-3)
                  .reverse()
                  .map(
                    (c) => html`<li style="margin-bottom:0.35rem">
                      <span class="tlp-badge tlp-badge-level-${c.band}">Band ${c.band}</span>
                      <span class="tlp-badge tlp-badge-accent">${c.lifelineTier}</span>
                      “${c.transcript.slice(0, 90)}${c.transcript.length > 90 ? "…" : ""}”
                    </li>`,
                  )}
              </ul>
            </div>`
          : ""}

        <p style="margin-top:1.25rem">
          <a class="tlp-btn tlp-btn-ghost" href="${BASE}/?grades=${ctx.band}">← Back to ELL Lab Hub</a>
        </p>
      </section>
    `,
    mount(root) {
      let currentPrompt = promptItem;
      let mediaRecorder = null;
      let chunks = [];
      let recognition = null;
      let objectUrl = null;
      let timerHandle = null;
      let seconds = 0;

      const revokeAudio = () => {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
          objectUrl = null;
        }
      };
      window.addEventListener("beforeunload", revokeAudio, { once: true });

      const getTranscriptEl = () => root.querySelector("#tlpSimTranscript");

      root.querySelectorAll("[data-sim-band]").forEach((btn) => {
        btn.addEventListener("click", () => {
          updateStorage(STORAGE_KEYS.SPEAKING, { bandFilter: btn.dataset.simBand });
          ctx.rerender();
        });
      });

      root.querySelectorAll("[data-sim-prompt]").forEach((tab) => {
        tab.addEventListener("click", () => {
          currentPrompt = SPEAKING_PROMPTS.find((p) => p.id === tab.dataset.simPrompt) || promptItem;
          root.querySelectorAll("[data-sim-prompt]").forEach((t) =>
            t.setAttribute("aria-selected", t === tab ? "true" : "false"),
          );
          root.querySelector("#tlpSimTitle").textContent = currentPrompt.title;
          root.querySelector("#tlpSimPrompt").textContent = currentPrompt.prompt;
          root.querySelector("#tlpLifelineBox").hidden = true;
          root.querySelector("#tlpSimFeedback").hidden = true;
          getTranscriptEl().value = "";
          machine.reset({ promptId: currentPrompt.id, lifelines: [] });
        });
      });

      root.querySelectorAll("[data-lifeline]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const kind = btn.dataset.lifeline;
          const nextLifelines = [...new Set([...(machine.context.lifelines || []), kind])];
          machine.transition(STATES.ACTIVE, { lifelines: nextLifelines });
          const box = root.querySelector("#tlpLifelineBox");
          if (kind === "starter") {
            box.hidden = false;
            box.innerHTML = `<strong>Sentence Starter:</strong> ${esc(currentPrompt.starter)}`;
          } else if (kind === "wordbank") {
            box.hidden = false;
            box.innerHTML = `<strong>Word Bank:</strong> ${esc(currentPrompt.wordBank.join(" · "))}`;
          } else if (kind === "replay") {
            if (typeof speechSynthesis !== "undefined") {
              speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(currentPrompt.prompt);
              u.lang = "en-US";
              u.rate = 0.85;
              speechSynthesis.speak(u);
            }
          }
        });
      });

      root.querySelector("#tlpSimReadPromptBtn")?.addEventListener("click", () => {
        if (typeof speechSynthesis === "undefined") return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(currentPrompt.prompt);
        u.lang = "en-US";
        u.rate = 0.92;
        speechSynthesis.speak(u);
      });

      root.querySelector("#tlpSimL1Btn")?.addEventListener("click", () => {
        if (typeof speechSynthesis === "undefined") return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(L1_AUDIO_CUES[l1] || L1_AUDIO_CUES.en);
        u.lang = l1Meta.speechLang;
        u.rate = 0.92;
        speechSynthesis.speak(u);
      });

      root.querySelector("#tlpSimSampleBtn")?.addEventListener("click", () => {
        machine.transition(STATES.ACTIVE);
        getTranscriptEl().value = currentPrompt.modelSample;
        root.querySelector("#tlpRecStatus").textContent = "Sample answer loaded. Edit it or clear it before writing your own.";
      });

      const recBtn = root.querySelector("#tlpRecBtn");
      const recStatus = root.querySelector("#tlpRecStatus");
      const recAudio = root.querySelector("#tlpRecAudio");
      const wave = root.querySelector("#tlpWave");
      const timerEl = root.querySelector("#tlpRecTimer");

      const stopTimer = () => {
        if (timerHandle) clearInterval(timerHandle);
        timerHandle = null;
        wave.hidden = true;
      };

      recBtn?.addEventListener("click", async () => {
        if (mediaRecorder && mediaRecorder.state === "recording") {
          mediaRecorder.stop();
          if (recognition) try { recognition.stop(); } catch {}
          stopTimer();
          recBtn.textContent = "🎙️ Start Recording";
          recStatus.textContent = "Recording stopped (stored in browser memory only).";
          return;
        }
        try {
          if (!navigator.mediaDevices?.getUserMedia) throw new Error("No mic");
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          revokeAudio();
          chunks = [];
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
          mediaRecorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            const blob = new Blob(chunks, { type: "audio/webm" });
            objectUrl = URL.createObjectURL(blob);
            recAudio.src = objectUrl;
            recAudio.hidden = false;
          };
          mediaRecorder.start();
          machine.transition(STATES.ACTIVE);
          seconds = 0;
          wave.hidden = false;
          timerEl.hidden = false;
          timerEl.textContent = "00:00";
          timerHandle = setInterval(() => {
            seconds++;
            const m = String(Math.floor(seconds / 60)).padStart(2, "0");
            const s = String(seconds % 60).padStart(2, "0");
            timerEl.textContent = `${m}:${s}`;
          }, 1000);
          recBtn.textContent = "⏹ Stop Recording";
          recStatus.textContent = "Listening… speak clearly.";

          const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (SpeechRec) {
            recognition = new SpeechRec();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = "en-US";
            recognition.onresult = (event) => {
              let txt = "";
              for (let i = 0; i < event.results.length; i++) txt += event.results[i][0].transcript + " ";
              getTranscriptEl().value = txt.trim();
            };
            recognition.start();
          }
        } catch {
          recStatus.textContent = "Microphone unavailable — type or use 'Try Sample Response' below.";
        }
      });

      root.querySelector("#tlpSimEvalBtn")?.addEventListener("click", () => {
        const transcript = getTranscriptEl().value.trim();
        if (!transcript) {
          recStatus.textContent = "Enter or record a response first.";
          return;
        }
        machine.transition(STATES.EVALUATING);
        const result = evaluateSpeakingResponse(currentPrompt, transcript, machine.context.lifelines);
        machine.transition(STATES.FEEDBACK, { evaluation: result, transcript });

        const dimCard = (label, val) => `
          <div class="tlp-pride-element" style="margin-top:0">
            <div class="tlp-actions-row" style="justify-content:space-between">
              <strong>${label}</strong>
              <span class="tlp-tabular">${val} / 6</span>
            </div>
            <div class="tlp-dim-bar-track"><div class="tlp-dim-bar-fill" style="width:${(val / 6) * 100}%"></div></div>
          </div>`;

        const fb = root.querySelector("#tlpSimFeedback");
        fb.hidden = false;
        fb.innerHTML = `
          <div class="tlp-actions-row" style="justify-content:space-between;margin-bottom:0.75rem">
            <div>
              <span class="tlp-badge tlp-badge-level-${result.band} tlp-tabular">Practice indicator ${result.band} / 6</span>
              <span class="tlp-badge tlp-badge-accent">${esc(result.lifelineTier)}</span>
            </div>
            <span class="tlp-muted tlp-tabular">${result.wordCount} words</span>
          </div>
          <p class="tlp-muted">Practice feedback only. This is not a WIDA score or placement.</p>
          <p style="margin:0.35rem 0"><strong>What worked:</strong> ${esc(result.praise)}</p>
          <p class="tlp-muted" style="margin:0.35rem 0 0.85rem"><strong>Next step:</strong> ${esc(result.nextStep)}</p>
          <div class="tlp-grid-3" style="margin-bottom:1rem">
            ${dimCard("Academic Vocabulary", result.dimensions.vocabulary)}
            ${dimCard("Sentence Complexity", result.dimensions.complexity)}
            ${dimCard("Completeness", result.dimensions.completeness)}
          </div>
          <details style="margin-bottom:1rem">
            <summary style="cursor:pointer;font-weight:600;color:var(--tlp-accent-ink)">Compare with a sample answer</summary>
            <p class="tlp-pride-element" style="margin-top:0.5rem">${esc(currentPrompt.modelSample)}</p>
          </details>
          <div class="tlp-actions-row">
            <button type="button" class="tlp-btn tlp-btn-primary" id="tlpSavePrideClipBtn">Save as Pride Clip</button>
            <a class="tlp-btn tlp-btn-ghost" href="${BASE}/family-bridge">Open Family Bridge →</a>
            <span id="tlpClipStatus" class="tlp-muted" role="status"></span>
          </div>
        `;

        fb.querySelector("#tlpSavePrideClipBtn")?.addEventListener("click", () => {
          machine.transition(STATES.COMPLETE);
          updateStorage(STORAGE_KEYS.SPEAKING, (prev) => ({
            ...prev,
            clips: [
              ...(prev.clips || []).slice(-19),
              {
                id: `clip-${Date.now().toString(36)}`,
                promptId: currentPrompt.id,
                alias: sanitizeAlias("Maya R."),
                band: result.band,
                lifelineTier: result.lifelineTier,
                transcript,
                createdAt: new Date().toISOString(),
              },
            ],
          }));
          fb.querySelector("#tlpClipStatus").textContent = "✓ Saved as Pride Clip for Family Bridge!";
        });
      });
    },
  };
}
