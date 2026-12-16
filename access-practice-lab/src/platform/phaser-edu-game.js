// Shared Phaser 3.80.1 Educational Game Framework for The Language Page.
// Lazy-loads /games/vendor/phaser/phaser-3.80.1.min.js (MIT) only when mounted.
// Provides a substantive Math + Academic Language reasoning mission ("Harbor Bridge Builder")
// where constructing mathematically accurate ratio/fraction reasoning with TWR connectors IS the mechanic.
// Automatically supports keyboard/mouse/touch, audio directions, hints, explanatory feedback,
// Save/Resume persistence, and a full prefers-reduced-motion accessible interactive fallback.

import { LP_PALETTE, createAudioIntelController } from "./oss-engines.js";
import { loadPhaser } from "./vendor-loader.js";

export const BRIDGE_MISSIONS = Object.freeze({
  "3-5": [
    {
      id: "g35-m1",
      title: "Equal Parts for the Pier",
      visual: { whole: 4, shaded: 3, label: "3/4 of the walkway planks" },
      prompt: "The bridge crew installed 3 out of 4 equal planks. Build an explanation for the engineer.",
      hint: "Look at the shaded parts (3) compared to all equal parts in one whole (4).",
      slots: [
        {
          label: "Math model",
          choices: ["3/4 of the walkway is finished", "4/3 of the walkway is finished", "1/4 of the walkway is finished"],
          answer: 0,
        },
        {
          label: "Connector",
          choices: ["because", "although", "unless"],
          answer: 0,
        },
        {
          label: "Evidence",
          choices: [
            "3 of the 4 equal-sized planks are locked in place",
            "all 4 planks are still missing from the pier",
            "the planks are different sizes",
          ],
          answer: 0,
        },
      ],
      explanation:
        "3/4 represents 3 equal parts out of 4 equal parts in the whole walkway. Using 'because' links your fraction claim directly to visual evidence.",
    },
    {
      id: "g35-m2",
      title: "Comparing Supply Crates",
      visual: { whole: 6, shaded: 4, label: "4/6 = 2/3 of the cables" },
      prompt: "The crane lifted 4/6 of the steel cables. Explain why 4/6 is equivalent to 2/3.",
      hint: "Group every 2 sixths together — how many equal thirds are shaded?",
      slots: [
        {
          label: "Math claim",
          choices: ["4/6 is equivalent to 2/3", "4/6 is smaller than 1/2", "4/6 equals 4/3"],
          answer: 0,
        },
        {
          label: "Connector",
          choices: ["because", "but", "before"],
          answer: 0,
        },
        {
          label: "Reasoning",
          choices: [
            "grouping 2 sixths into each third covers the exact same amount of the whole",
            "the numerator and denominator both got bigger by 2",
            "six is larger than three",
          ],
          answer: 0,
        },
      ],
      explanation:
        "Equivalent fractions name the same part of the same whole: dividing numerator and denominator of 4/6 by 2 gives 2/3.",
    },
  ],
  "6-8": [
    {
      id: "g68-m1",
      title: "Harbor Ferry Ratio",
      visual: { whole: 5, shaded: 2, label: "Ratio 2:3 (2 electric : 3 solar ferries)" },
      prompt: "The harbor fleet runs 2 electric ferries for every 3 solar ferries. Explain the total for 15 solar ferries.",
      hint: "Multiply both parts of the ratio 2:3 by the same scale factor (15 ÷ 3 = 5).",
      slots: [
        {
          label: "Ratio claim",
          choices: ["The fleet needs 10 electric ferries", "The fleet needs 5 electric ferries", "The fleet needs 14 electric ferries"],
          answer: 0,
        },
        {
          label: "Connector",
          choices: ["because", "however", "meanwhile"],
          answer: 0,
        },
        {
          label: "Proportional justification",
          choices: [
            "scaling 3 solar ferries to 15 multiplies by 5, so 2 × 5 = 10 preserves the 2:3 ratio",
            "adding 12 to 3 gives 15, so adding 12 to 2 gives 14",
            "there are always fewer solar ferries than electric ferries",
          ],
          answer: 0,
        },
      ],
      explanation:
        "Equivalent ratios require multiplicative scaling (×5 on both quantities), not additive shifts (+12).",
    },
    {
      id: "g68-m2",
      title: "Unit Rate Cable Check",
      visual: { whole: 8, shaded: 6, label: "18 meters in 3 minutes = 6 m/min" },
      prompt: "A winch pulls 18 meters of cable in 3 minutes at a constant rate. Justify the unit rate.",
      hint: "Divide total distance (18 m) by total time (3 min) to find meters per 1 minute.",
      slots: [
        {
          label: "Unit rate",
          choices: ["The winch pulls 6 meters per minute", "The winch pulls 54 meters per minute", "The winch pulls 15 meters per minute"],
          answer: 0,
        },
        {
          label: "Connector",
          choices: ["so", "unless", "whereas"],
          answer: 0,
        },
        {
          label: "Prediction",
          choices: [
            "in 5 minutes at the same constant rate it will pull 30 meters",
            "in 5 minutes it will pull 20 meters",
            "the rate changes every minute",
          ],
          answer: 0,
        },
      ],
      explanation:
        "18 ÷ 3 = 6 meters per minute. Using 'so' communicates the logical consequence: 6 m/min × 5 min = 30 meters.",
    },
  ],
});

const STORAGE_KEY = "lp.phaser.bridge.v1";

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export async function mountPhaserBridgeGame(container, options = {}) {
  const band = options.band === "3-5" ? "3-5" : "6-8";
  const missions = BRIDGE_MISSIONS[band] || BRIDGE_MISSIONS["6-8"];
  const audio = createAudioIntelController({ rate: 0.96 });
  const saved = loadProgress();
  let missionIdx = Math.min(Number(saved[band]?.missionIdx || 0), missions.length - 1);
  let completed = new Set(Array.isArray(saved[band]?.completed) ? saved[band].completed : []);
  let reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  container.innerHTML = "";
  const root = document.createElement("section");
  root.className = "lp-phaser-game";
  root.setAttribute("aria-label", "Harbor Bridge Math & Language Game");
  root.style.cssText = `background:${LP_PALETTE.paper};border:2px solid ${LP_PALETTE.navy};border-radius:14px;padding:16px;color:${LP_PALETTE.ink};`;

  const topBar = document.createElement("div");
  topBar.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;";
  const heading = document.createElement("h3");
  heading.style.cssText = `margin:0;color:${LP_PALETTE.navy};font-size:1.1rem;`;
  heading.textContent = `Harbor Bridge Reasoning Lab (Grades ${band})`;

  const controls = document.createElement("div");
  controls.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
  const readBtn = document.createElement("button");
  readBtn.type = "button";
  readBtn.textContent = "Listen to directions";
  readBtn.style.cssText = `background:${LP_PALETTE.navy};color:#fff;border:0;border-radius:8px;padding:6px 12px;font-weight:600;cursor:pointer;`;

  const motionBtn = document.createElement("button");
  motionBtn.type = "button";
  motionBtn.textContent = reducedMotion ? "Static view (Reduced motion)" : "Pause canvas animation";
  motionBtn.style.cssText = `background:#fff;color:${LP_PALETTE.navy};border:1px solid ${LP_PALETTE.border};border-radius:8px;padding:6px 12px;font-weight:600;cursor:pointer;`;

  controls.append(readBtn, motionBtn);
  topBar.append(heading, controls);
  root.appendChild(topBar);

  const stageWrap = document.createElement("div");
  stageWrap.style.cssText = `width:100%;max-width:680px;height:190px;margin:0 auto 12px;border-radius:10px;overflow:hidden;border:1px solid ${LP_PALETTE.border};background:${LP_PALETTE.white};position:relative;`;
  root.appendChild(stageWrap);

  const missionBox = document.createElement("div");
  root.appendChild(missionBox);
  container.appendChild(root);

  let phaserGame = null;
  let phaserScene = null;

  function renderStaticVisual(mission, solved) {
    const { whole, shaded, label } = mission.visual;
    const segs = Array.from({ length: whole }, (_, i) => {
      const filled = i < shaded;
      return `<rect x="${40 + i * (560 / whole)}" y="72" width="${560 / whole - 6}" height="46" rx="6" fill="${
        filled ? (solved ? LP_PALETTE.teal : LP_PALETTE.amber) : "#E9E4D8"
      }" stroke="${LP_PALETTE.navy}" stroke-width="2" />`;
    }).join("");
    stageWrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 180" width="100%" height="180" role="img" aria-label="${label}" style="background:#FFFFFF">
      <rect x="0" y="136" width="640" height="44" fill="#D7ECEB" />
      <text x="40" y="38" fill="${LP_PALETTE.navy}" font-size="16" font-weight="700" font-family="system-ui, sans-serif">${mission.title}</text>
      <text x="40" y="58" fill="${LP_PALETTE.slate}" font-size="13" font-family="system-ui, sans-serif">${label}${solved ? " — Bridge span locked!" : ""}</text>
      ${segs}
    </svg>`;
  }

  async function initPhaserStage(mission, solved) {
    if (reducedMotion) {
      if (phaserGame) {
        phaserGame.destroy(true);
        phaserGame = null;
        phaserScene = null;
      }
      renderStaticVisual(mission, solved);
      return;
    }
    try {
      const Phaser = await loadPhaser();
      if (phaserGame) {
        phaserGame.destroy(true);
        phaserGame = null;
      }
      stageWrap.innerHTML = "";
      phaserGame = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: stageWrap,
        width: 640,
        height: 180,
        backgroundColor: "#FFFFFF",
        audio: { noAudio: true },
        scene: {
          create() {
            phaserScene = this;
            // Water layer
            this.add.rectangle(320, 158, 640, 44, 0xd7eceb);
            this.add.text(28, 16, mission.title, {
              fontFamily: "system-ui, sans-serif",
              fontSize: "17px",
              fontStyle: "bold",
              color: LP_PALETTE.navy,
            });
            this.add.text(28, 40, mission.visual.label, {
              fontFamily: "system-ui, sans-serif",
              fontSize: "13px",
              color: LP_PALETTE.slate,
            });
            const { whole, shaded } = mission.visual;
            const segW = Math.floor(560 / whole);
            for (let i = 0; i < whole; i += 1) {
              const fill = i < shaded ? (solved ? 0x1fa6a2 : 0xe0a62e) : 0xe9e4d8;
              const plank = this.add.rectangle(40 + i * segW + segW / 2, 100, segW - 8, 44, fill);
              plank.setStrokeStyle(2, 0x17324d);
              if (i < shaded && solved) {
                this.tweens.add({
                  targets: plank,
                  scaleY: 1.06,
                  duration: 280,
                  yoyo: true,
                  ease: "Sine.easeInOut",
                });
              }
            }
          },
        },
      });
    } catch {
      renderStaticVisual(mission, solved);
    }
  }

  function renderMission() {
    const mission = missions[missionIdx];
    const isSolved = completed.has(mission.id);
    initPhaserStage(mission, isSolved);

    missionBox.innerHTML = `
      <p style="font-weight:700;color:${LP_PALETTE.navy};margin:0 0 8px;">Mission ${missionIdx + 1} of ${missions.length}: ${mission.prompt}</p>
      <div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-bottom:12px;">
        ${mission.slots
          .map(
            (slot, sIdx) => `
          <label style="display:flex;flex-direction:column;gap:4px;font-size:1.0625rem;font-weight:600;color:${LP_PALETTE.navy};">
            <span>${slot.label}</span>
            <select data-bridge-slot="${sIdx}" style="padding:8px;border-radius:8px;border:1px solid ${LP_PALETTE.border};background:#fff;color:${LP_PALETTE.ink};font-size:1.0625rem;">
              <option value="">Choose...</option>
              ${slot.choices.map((ch, cIdx) => `<option value="${cIdx}">${ch}</option>`).join("")}
            </select>
          </label>`,
          )
          .join("")}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <button type="button" data-bridge-check style="background:${LP_PALETTE.tealDark};color:#fff;border:0;border-radius:8px;padding:8px 16px;font-weight:700;cursor:pointer;">Test Bridge Explanation</button>
        <button type="button" data-bridge-hint style="background:#fff;color:${LP_PALETTE.navy};border:1px solid ${LP_PALETTE.border};border-radius:8px;padding:8px 12px;font-weight:600;cursor:pointer;">Show Hint</button>
        ${missions.length > 1 ? `<button type="button" data-bridge-next style="background:#fff;color:${LP_PALETTE.navy};border:1px solid ${LP_PALETTE.border};border-radius:8px;padding:8px 12px;font-weight:600;cursor:pointer;">Next Mission (${missionIdx + 1}/${missions.length})</button>` : ""}
        <span style="margin-left:auto;font-size:1rem;color:${LP_PALETTE.slate};font-weight:600;">Completed: ${completed.size}/${missions.length}</span>
      </div>
      <div data-bridge-feedback role="status" aria-live="polite" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:#fff;border-left:4px solid ${LP_PALETTE.navy};display:none;"></div>
    `;

    const feedbackEl = missionBox.querySelector("[data-bridge-feedback]");
    const showFeedback = (text, ok) => {
      feedbackEl.style.display = "block";
      feedbackEl.style.borderLeftColor = ok ? LP_PALETTE.tealDark : LP_PALETTE.coral;
      feedbackEl.textContent = text;
    };

    missionBox.querySelector("[data-bridge-hint]").addEventListener("click", () => {
      showFeedback(`Hint: ${mission.hint}`, false);
    });

    missionBox.querySelector("[data-bridge-check]").addEventListener("click", () => {
      const selects = [...missionBox.querySelectorAll("[data-bridge-slot]")];
      if (selects.some((s) => s.value === "")) {
        showFeedback("Choose all three parts (Math model, Connector, and Evidence) to test your bridge.", false);
        return;
      }
      const allRight = selects.every((s, idx) => Number(s.value) === mission.slots[idx].answer);
      if (allRight) {
        completed.add(mission.id);
        saveProgress({ ...loadProgress(), [band]: { missionIdx, completed: [...completed] } });
        initPhaserStage(mission, true);
        showFeedback(`Bridge locked! ${mission.explanation}`, true);
      } else {
        showFeedback(`Not locked yet — check your math model and connector. Hint: ${mission.hint}`, false);
      }
    });

    missionBox.querySelector("[data-bridge-next]")?.addEventListener("click", () => {
      missionIdx = (missionIdx + 1) % missions.length;
      saveProgress({ ...loadProgress(), [band]: { missionIdx, completed: [...completed] } });
      renderMission();
    });
  }

  readBtn.addEventListener("click", () => {
    const mission = missions[missionIdx];
    audio.speakSentences(`${mission.title}. ${mission.prompt}`);
  });

  motionBtn.addEventListener("click", () => {
    reducedMotion = !reducedMotion;
    motionBtn.textContent = reducedMotion ? "Enable canvas animation" : "Pause canvas animation";
    renderMission();
  });

  renderMission();

  return {
    destroy() {
      audio.stop();
      if (phaserGame) phaserGame.destroy(true);
    },
  };
}
