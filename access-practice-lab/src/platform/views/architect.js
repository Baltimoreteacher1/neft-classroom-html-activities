/**
 * Module 3: Sentence Architect Studio (Interactive Student & Live Teaching Lab)
 * Publisher-grade: K-2 / 3-5 / 6-8 filter, 8 blocks per kernel (2 tiers per slot),
 * Drag-and-Drop + Touch + Click-to-Place + Keyboard, Deconstruction Mode, Read-Aloud, & Saved Portfolio.
 */

import { BASE, html } from "../../util.js";
import { ARCHITECT_KERNELS, L1_AUDIO_CUES, getLanguageMeta } from "../data/platformData.js";
import { evaluateSentenceArchitecture } from "../services/intelligenceAdapter.js";
import { STORAGE_KEYS, readStorage, updateStorage } from "../services/storageService.js";
import { createStateMachine, STATES } from "../state/stateMachine.js";
import { readAudience } from "../../audience.js";
import { resolveRole } from "../role.js";

const SLOTS = [
  { key: "connector", label: "1. Linking word" },
  { key: "verb", label: "2. Action word" },
  { key: "prep", label: "3. Where or when" },
  { key: "evidence", label: "4. Why or how" },
];

const BLOCK_LABELS = {
  "Academic Verb": "Action word",
  "Action Verb": "Action word",
  "Compare Verb": "Compare action",
  "Addition Word": "Linking word",
  "Cause Connector": "Cause-and-effect link",
  "Compare Word": "Compare word",
  "Contrast Clause": "Contrast detail",
  "Contrast Word": "Contrast word",
  "Context Phrase": "Context detail",
  "Evidence Clause": "Evidence detail",
  "Sequence Connector": "Sequence link",
  "Sequence Word": "Sequence word",
  "Where Phrase": "Where detail",
  "Why Clause": "Reason detail",
};

export async function render(ctx) {
  const prefs = readStorage(STORAGE_KEYS.PREFS);
  const saved = readStorage(STORAGE_KEYS.ARCHITECT);
  const l1 = prefs.l1 || "es";
  const role = resolveRole(prefs.role, readAudience());
  const l1Meta = getLanguageMeta(l1);
  const bandFilter = saved.bandFilter || "All";

  const filteredKernels =
    bandFilter === "All" ? ARCHITECT_KERNELS : ARCHITECT_KERNELS.filter((k) => k.band === bandFilter);
  const kernelItem =
    filteredKernels.find((k) => k.id === saved.lastKernelId) || filteredKernels[0] || ARCHITECT_KERNELS[0];

  const machine = createStateMachine("SentenceArchitect", {
    kernelId: kernelItem.id,
    placed: {},
    deconstruct: false,
    selectedBlockId: null,
  });

  const renderInner = (root) => {
    const k = ARCHITECT_KERNELS.find((x) => x.id === machine.context.kernelId) || kernelItem;
    const evalResult = evaluateSentenceArchitecture(k, machine.context.placed);
    const pct = (evalResult.level / 5) * 100;
    const usedIds = new Set(Object.values(machine.context.placed).filter(Boolean).map((b) => b.id));

    root.querySelector("#tlpArchStage").textContent = evalResult.sentence;
    root.querySelector("#tlpArchStage").classList.toggle("is-leveled", evalResult.level > 1);
    root.querySelector("#tlpArchLevelBadge").textContent = `Sentence detail ${evalResult.level} / 5`;
    root.querySelector("#tlpArchLevelBadge").className = `tlp-badge tlp-badge-level-${evalResult.level} tlp-tabular`;
    root.querySelector("#tlpArchExplain").textContent = evalResult.explanation;
    root.querySelector("#tlpArchMeterFill").style.width = `${pct}%`;

    const deconstructBox = root.querySelector("#tlpDeconstructBox");
    deconstructBox.hidden = !machine.context.deconstruct;
    if (machine.context.deconstruct) {
      root.querySelector("#tlpDecWho").textContent = evalResult.clauses.whoWhat;
      root.querySelector("#tlpDecAct").textContent = evalResult.clauses.action;
      root.querySelector("#tlpDecWhy").textContent = evalResult.clauses.whyHow;
    }

    SLOTS.forEach((slot) => {
      const el = root.querySelector(`[data-slot-key="${slot.key}"]`);
      const block = machine.context.placed[slot.key];
      el.classList.toggle("is-filled", Boolean(block));
      el.querySelector("[data-slot-val]").textContent = block ? block.text : "Choose a phrase card";
      el.querySelector("[data-slot-clear]").hidden = !block;
    });

    root.querySelectorAll("[data-block-id]").forEach((btn) => {
      const id = btn.dataset.blockId;
      btn.classList.toggle("is-used", usedIds.has(id));
      btn.setAttribute("aria-pressed", machine.context.selectedBlockId === id ? "true" : "false");
    });
  };

  return {
    title: "Sentence Architect Studio — ELL Lab",
    html: html`
      <section class="tlp-page">
        <header class="tlp-hero">
          <div>
            <p class="tlp-eyebrow">Practice · Module 3 · K–8 Linguistic Builder</p>
            <h1>Sentence Architect Studio</h1>
            <p class="tlp-muted tlp-measure">
              Start with a short sentence. Add a phrase to show when, where, how, or why something happened. Read the new sentence to hear what the detail adds.
            </p>
          </div>
          <div class="tlp-actions-row">
            <button type="button" class="tlp-btn tlp-btn-ghost" id="tlpArchDeconstructBtn" aria-pressed="false">
              Show sentence parts
            </button>
            <button type="button" class="tlp-btn tlp-btn-ghost" id="tlpArchResetBtn">
              Reset
            </button>
          </div>
        </header>

        ${role === "teacher"
          ? html`<details class="tlp-card">
              <summary><strong>Teacher guide: model one phrase</strong></summary>
              <ol>
                <li>Choose a grade band and topic, then read the starting sentence aloud.</li>
                <li>Tap one phrase card and ask what detail it adds.</li>
                <li>Compare a shorter and a more detailed phrase. Invite students to build and read another sentence.</li>
              </ol>
              <p class="tlp-muted">The Level 1 to 5 indicator describes this sentence. It is not a WIDA score or a student's proficiency level.</p>
            </details>`
          : html`<section class="tlp-pride-element" aria-labelledby="tlpArchTaskTitle">
              <h2 id="tlpArchTaskTitle">Try these steps</h2>
              <ol>
                <li>Choose a topic card and read the starting sentence.</li>
                <li>Tap one phrase card to add a detail.</li>
                <li>Read the new sentence. Add another phrase or press <strong>Hear sentence</strong>.</li>
              </ol>
            </section>`}

        <div class="tlp-card">
          <div class="tlp-actions-row" style="justify-content:space-between;margin-bottom:0.75rem">
            <div class="tlp-actions-row" role="group" aria-label="Filter by grade band">
              ${["All", "K-2", "3-5", "6-8"].map(
                (b) => html`<button
                  type="button"
                  class="tlp-tab"
                  data-arch-band="${b}"
                  aria-selected="${b === bandFilter ? "true" : "false"}"
                >
                  ${b === "All" ? "All grades" : `Grades ${b}`}
                </button>`,
              )}
            </div>
            ${l1 !== "en"
              ? html`<button type="button" class="tlp-btn tlp-btn-ghost" id="tlpArchL1CueBtn">
                  🔊 ${l1Meta.english} Cue
                </button>`
              : ""}
          </div>

          <div class="tlp-actions-row" role="group" aria-label="Choose a subject and task" style="margin-bottom:1rem">
            ${filteredKernels.map(
              (k) => html`<button
                type="button"
                class="tlp-btn ${k.id === kernelItem.id ? "tlp-btn-primary" : "tlp-btn-ghost"}"
                style="min-height:34px;padding:0.35rem 0.85rem;font-size:0.82rem"
                data-kernel-id="${k.id}"
              >
                ${k.subject} · ${k.klu}
              </button>`,
            )}
          </div>

          <div class="tlp-actions-row" style="justify-content:space-between;align-items:center">
            <span class="tlp-badge tlp-badge-level-1 tlp-tabular" id="tlpArchLevelBadge">Sentence detail 1 / 5</span>
            <span class="tlp-muted" id="tlpArchExplain" aria-live="polite">
              Starting sentence: "${kernelItem.kernel}". Tap a phrase card below to add a detail.
            </span>
          </div>
          <div class="tlp-meter-track" aria-hidden="true">
            <div class="tlp-meter-fill" id="tlpArchMeterFill" style="width:20%"></div>
          </div>

          <div class="tlp-sentence-stage" id="tlpArchStage" aria-live="polite">
            ${kernelItem.kernel}
          </div>

          <div id="tlpDeconstructBox" class="tlp-grid-3" hidden style="margin-bottom:1rem">
            <div class="tlp-pride-element" style="margin-top:0">
              <span class="tlp-eyebrow">Who / What</span>
              <p id="tlpDecWho" style="margin:0;font-weight:600">${kernelItem.whoWhat}</p>
            </div>
            <div class="tlp-pride-element" style="margin-top:0">
              <span class="tlp-eyebrow">Action</span>
              <p id="tlpDecAct" style="margin:0;font-weight:600">${kernelItem.action}</p>
            </div>
            <div class="tlp-pride-element" style="margin-top:0">
              <span class="tlp-eyebrow">Why / How</span>
              <p id="tlpDecWhy" style="margin:0;font-weight:600">${kernelItem.whyHow}</p>
            </div>
          </div>

          <div class="tlp-slots-grid" aria-label="Sentence expansion slots">
            ${SLOTS.map(
              (s) => html`
                <div class="tlp-slot" data-slot-key="${s.key}" tabindex="0" role="button" aria-label="${s.label}">
                  <div class="tlp-actions-row" style="justify-content:space-between">
                    <span class="tlp-eyebrow" style="margin:0">${s.label}</span>
                    <button type="button" class="tlp-icon-btn" style="min-height:24px;padding:0 0.45rem;font-size:0.75rem" data-slot-clear="${s.key}" hidden aria-label="Remove ${s.label}">✕</button>
                  </div>
                  <span data-slot-val class="tlp-muted" style="font-size:0.86rem">Choose a phrase card</span>
                </div>
              `,
            )}
          </div>

          <div>
            <p class="tlp-eyebrow">Phrase cards</p>
            <div class="tlp-block-tray" id="tlpBlockTray">
              ${kernelItem.blocks.map(
                (b) => html`
                  <button
                    type="button"
                    class="tlp-block"
                    draggable="true"
                    data-block-id="${b.id}"
                    data-block-slot="${b.slot}"
                    aria-pressed="false"
                  >
                    <small class="tlp-eyebrow" style="display:block;margin:0 0 0.15rem">
                      ${BLOCK_LABELS[b.category] || b.category} <span class="tlp-tier-tag">${b.tier || "Academic"}</span>
                    </small>
                    ${b.text}
                  </button>
                `,
              )}
            </div>
          </div>

          <div class="tlp-actions-row" style="margin-top:1.25rem;justify-content:space-between">
            <div class="tlp-actions-row">
              <button type="button" class="tlp-btn tlp-btn-ghost" id="tlpArchSpeakBtn">
                🔊 Hear Sentence
              </button>
              <button type="button" class="tlp-btn tlp-btn-primary" id="tlpArchSaveBtn">
                Save this sentence
              </button>
            </div>
            <span id="tlpArchSaveStatus" class="tlp-muted" role="status"></span>
          </div>
        </div>

        ${(saved.savedSentences || []).length
          ? html`<div class="tlp-card">
              <p class="tlp-eyebrow">Saved sentences (${saved.savedSentences.length})</p>
              <ul style="padding-left:1.1rem;margin:0.4rem 0 0">
                ${saved.savedSentences
                  .slice(-4)
                  .reverse()
                  .map(
                    (s) => html`<li style="margin-bottom:0.35rem">
                      <span class="tlp-badge tlp-badge-level-${s.level} tlp-tabular">L${s.level}</span> ${s.sentence}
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
      const getCurrentKernel = () =>
        ARCHITECT_KERNELS.find((x) => x.id === machine.context.kernelId) || kernelItem;

      const placeBlock = (blockId, targetSlot) => {
        const k = getCurrentKernel();
        const block = k.blocks.find((b) => b.id === blockId);
        if (!block) return false;
        if (targetSlot && targetSlot !== block.slot) return false;
        machine.transition(STATES.ACTIVE, {
          placed: { ...machine.context.placed, [block.slot]: block },
          selectedBlockId: null,
        });
        machine.transition(STATES.FEEDBACK);
        renderInner(root);
        return true;
      };

      root.querySelectorAll("[data-arch-band]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const band = btn.dataset.archBand;
          const first = band === "All" ? ARCHITECT_KERNELS[0] : ARCHITECT_KERNELS.find((k) => k.band === band);
          updateStorage(STORAGE_KEYS.ARCHITECT, {
            bandFilter: band,
            ...(first ? { lastKernelId: first.id } : {}),
          });
          ctx.rerender();
        });
      });

      root.querySelectorAll("[data-kernel-id]").forEach((tab) => {
        tab.addEventListener("click", () => {
          updateStorage(STORAGE_KEYS.ARCHITECT, { lastKernelId: tab.dataset.kernelId });
          ctx.rerender();
        });
      });

      root.querySelectorAll("[data-block-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          placeBlock(btn.dataset.blockId, btn.dataset.blockSlot);
        });
        btn.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", btn.dataset.blockId);
        });
      });

      root.querySelectorAll("[data-slot-key]").forEach((slotEl) => {
        const key = slotEl.dataset.slotKey;
        slotEl.addEventListener("dragover", (e) => {
          e.preventDefault();
          slotEl.classList.add("is-over");
        });
        slotEl.addEventListener("dragleave", () => slotEl.classList.remove("is-over"));
        slotEl.addEventListener("drop", (e) => {
          e.preventDefault();
          slotEl.classList.remove("is-over");
          const blockId = e.dataTransfer?.getData("text/plain");
          if (blockId) placeBlock(blockId, key);
        });
        slotEl.addEventListener("keydown", (e) => {
          if ((e.key === "Enter" || e.key === " ") && machine.context.selectedBlockId) {
            e.preventDefault();
            placeBlock(machine.context.selectedBlockId, key);
          }
        });
      });

      root.querySelectorAll("[data-slot-clear]").forEach((clr) => {
        clr.addEventListener("click", (e) => {
          e.stopPropagation();
          const next = { ...machine.context.placed };
          delete next[clr.dataset.slotClear];
          machine.transition(STATES.ACTIVE, { placed: next });
          renderInner(root);
        });
      });

      root.querySelector("#tlpArchDeconstructBtn")?.addEventListener("click", (e) => {
        const next = !machine.context.deconstruct;
        machine.transition(STATES.ACTIVE, { deconstruct: next });
        e.currentTarget.setAttribute("aria-pressed", String(next));
        renderInner(root);
      });

      root.querySelector("#tlpArchResetBtn")?.addEventListener("click", () => {
        machine.reset({ kernelId: machine.context.kernelId, placed: {}, deconstruct: false, selectedBlockId: null });
        renderInner(root);
      });

      root.querySelector("#tlpArchL1CueBtn")?.addEventListener("click", () => {
        if (typeof speechSynthesis === "undefined") return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(L1_AUDIO_CUES[l1] || L1_AUDIO_CUES.en);
        u.lang = l1Meta.speechLang;
        u.rate = 0.92;
        speechSynthesis.speak(u);
      });

      root.querySelector("#tlpArchSpeakBtn")?.addEventListener("click", () => {
        if (typeof speechSynthesis === "undefined") return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(root.querySelector("#tlpArchStage")?.textContent || "");
        u.lang = "en-US";
        u.rate = 0.88;
        speechSynthesis.speak(u);
      });

      root.querySelector("#tlpArchSaveBtn")?.addEventListener("click", () => {
        const k = getCurrentKernel();
        const res = evaluateSentenceArchitecture(k, machine.context.placed);
        machine.transition(STATES.COMPLETE);
        updateStorage(STORAGE_KEYS.ARCHITECT, (prev) => ({
          ...prev,
          completedIds: [...new Set([...(prev.completedIds || []), k.id])],
          savedSentences: [...(prev.savedSentences || []).slice(-19), { id: k.id, sentence: res.sentence, level: res.level }],
        }));
        root.querySelector("#tlpArchSaveStatus").textContent = `✓ Sentence saved. Detail level ${res.level} of 5.`;
      });
    },
  };
}
