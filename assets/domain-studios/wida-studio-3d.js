// Enhances the four standalone WIDA ACCESS domain studios (/wida-access/{listening,reading,speaking,writing}/)
// with:
//   1. The shared 3D + Rive Interactive Domain Studio Workbench (Rive 2.5D state machine + Three.js 3D Orbit Lab + Calm 2D)
//   2. Spacious, uncrowded publisher-grade studio layout (collapsible Task Drawer + Prev/Next Task Command Bar)
//   3. Live telemetry observers connected to audio playback, passage evidence/checks, mic recording, and writing drafts.

import {
  getWorkbenchInstance,
  hydrateStudioWorkbenches,
  studioWorkbenchString,
} from "/access-practice-lab/src/domain-studios/stage-3d.js";

function detectStudioDomain() {
  const p = location.pathname.toLowerCase();
  if (p.includes("/listening")) return "Listening";
  if (p.includes("/reading")) return "Reading";
  if (p.includes("/speaking")) return "Speaking";
  if (p.includes("/writing")) return "Writing";
  return "";
}

function wireUncrowdedShell(domain) {
  const shell = document.querySelector(".studio-shell");
  const sidebar = shell?.querySelector(".sidebar-wrapper");
  if (!shell || !sidebar || document.querySelector(".ws3-command-bar")) return;

  // Start spacious & uncrowded on desktop and mobile; full task drawer opens with one click.
  shell.dataset.ws3Drawer = "closed";

  const bar = document.createElement("div");
  bar.className = "ws3-command-bar no-print";
  bar.setAttribute("data-nsr-ignore", "true");
  bar.innerHTML =
    `<div class="ws3-cmd-left">` +
    `<button type="button" class="ws3-drawer-btn" data-ws3-toggle-drawer aria-expanded="false">` +
    `<span aria-hidden="true">☰</span> <span data-ws3-drawer-label>Browse ${domain} Tasks</span>` +
    `</button>` +
    `<span class="ws3-active-task-pill" data-ws3-task-pill>${domain} Studio · Spacious View</span>` +
    `</div>` +
    `<div class="ws3-cmd-right">` +
    `<button type="button" class="ws3-step-btn" data-ws3-step="-1">← Previous</button>` +
    `<button type="button" class="ws3-step-btn" data-ws3-step="1">Next task →</button>` +
    `</div>`;

  shell.parentNode.insertBefore(bar, shell);

  const toggleBtn = bar.querySelector("[data-ws3-toggle-drawer]");
  const pill = bar.querySelector("[data-ws3-task-pill]");

  const getCards = () => [
    ...sidebar.querySelectorAll(".concept-card, button[data-task], #sidebarNav button"),
  ];

  const syncTaskPill = () => {
    const cards = getCards();
    const activeIdx = cards.findIndex(
      (c) => c.classList.contains("active") || c.getAttribute("aria-current") === "true",
    );
    const heading =
      document.getElementById("currentTaskHeading")?.textContent?.trim() ||
      cards[activeIdx]?.textContent?.trim()?.replace(/\s+/g, " ")?.slice(0, 48) ||
      `${domain} Studio`;
    if (pill) {
      pill.textContent =
        cards.length && activeIdx >= 0
          ? `Task ${activeIdx + 1} of ${cards.length} · ${heading.slice(0, 42)}`
          : heading.slice(0, 52);
    }
  };

  toggleBtn?.addEventListener("click", () => {
    const open = shell.dataset.ws3Drawer !== "open";
    shell.dataset.ws3Drawer = open ? "open" : "closed";
    toggleBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      const details = sidebar.querySelector("details#allTasks");
      if (details) details.open = true;
    }
  });

  bar.addEventListener("click", (e) => {
    const stepBtn = e.target.closest("[data-ws3-step]");
    if (!stepBtn) return;
    const dir = Number(stepBtn.dataset.ws3Step) || 1;
    // Use native Listening stepper buttons if present
    if (dir < 0 && document.getElementById("listenPrevTask")) {
      document.getElementById("listenPrevTask").click();
      setTimeout(syncTaskPill, 40);
      return;
    }
    if (dir > 0 && document.getElementById("listenNextTask")) {
      document.getElementById("listenNextTask").click();
      setTimeout(syncTaskPill, 40);
      return;
    }
    const cards = getCards();
    if (!cards.length) return;
    const curIdx = Math.max(
      0,
      cards.findIndex(
        (c) => c.classList.contains("active") || c.getAttribute("aria-current") === "true",
      ),
    );
    const nextIdx = (curIdx + dir + cards.length) % cards.length;
    cards[nextIdx]?.click();
    setTimeout(syncTaskPill, 40);
  });

  sidebar.addEventListener("click", (e) => {
    if (e.target.closest(".concept-card, #sidebarNav button")) {
      setTimeout(() => {
        syncTaskPill();
        if (window.innerWidth < 960) {
          shell.dataset.ws3Drawer = "closed";
          toggleBtn?.setAttribute("aria-expanded", "false");
        }
      }, 60);
    }
  });

  setTimeout(syncTaskPill, 120);
}

function mountStandaloneWorkbench(domain) {
  if (document.querySelector("[data-ds3-workbench]")) return;
  const anchor =
    document.querySelector(".ws3-command-bar") ||
    document.querySelector(".studio-shell") ||
    document.querySelector(".workspace");
  if (!anchor) return;

  const wrapper = document.createElement("div");
  wrapper.innerHTML = studioWorkbenchString(
    domain,
    { progress: 0.25, stage: 0 },
    { compact: true, id: `ds3-wida-${domain.toLowerCase()}` },
  );
  const wbEl = wrapper.firstElementChild;
  anchor.parentNode.insertBefore(wbEl, anchor);
  hydrateStudioWorkbenches(document);

  const getInst = () => getWorkbenchInstance(wbEl);

  // Domain-specific live interactive telemetry observers
  if (domain === "Listening") {
    let plays = 0;
    let clues = 0;
    let answered = false;
    let solved = false;

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[id*='Play'], [id*='play'], [class*='play'], [data-say], .pm-play-btn")) {
        plays += 1;
        getInst()?.update({ plays, clues, answered, solved, playing: true, burst: plays === 1 });
        setTimeout(() => {
          if (!window.speechSynthesis?.speaking) {
            getInst()?.update({ plays, clues, answered, solved, playing: false });
          }
        }, 2600);
      } else if (t.closest("#modelCanvas")) {
        clues += 1;
        getInst()?.update({ plays, clues, answered, solved, burst: clues === 1 });
      } else if (
        t.closest(".option-btn, .choice-btn, .pm-opt, [role='radio'], input[type='radio']")
      ) {
        answered = true;
        getInst()?.update({ plays, clues, answered, solved });
      } else if (t.closest("[id*='Check'], [id*='check'], .pm-check-btn")) {
        setTimeout(() => {
          const fb = document.querySelector(
            "#feedbackBox, #pmFeedback, .feedback-banner, [role='status']",
          );
          const txt = (fb?.textContent || "").toLowerCase();
          const ok =
            /correct|right|great|well done|exact/.test(txt) &&
            !/not quite|try again|incorrect/.test(txt);
          if (ok) solved = true;
          getInst()?.update({
            plays: Math.max(1, plays),
            clues,
            answered: true,
            checked: true,
            solved,
            burst: ok,
          });
        }, 80);
      }
    });
  } else if (domain === "Reading") {
    let pins = 0;
    let answered = false;
    let solved = false;

    const syncReading = (burst = false, scanning = false) => {
      const bar = document.querySelector(".progress-bar[aria-valuenow]");
      const pct = Number(bar?.getAttribute("aria-valuenow") || 0) / 100;
      getInst()?.update({
        read: true,
        pins,
        answered: answered || pct > 0,
        solved: solved || pct >= 0.99,
        scanning,
        burst,
      });
    };

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("#passageBody, #glossaryHost")) {
        pins += 1;
        syncReading(pins === 1, true);
        setTimeout(() => syncReading(false, false), 1400);
      } else if (t.closest("#itemPanel button, #itemHost label, #itemHost button")) {
        answered = true;
        setTimeout(() => {
          const scoreTxt = document.getElementById("scoreChip")?.textContent || "";
          const m = scoreTxt.match(/(\d+)\s*\/\s*(\d+)/);
          if (m && Number(m[2]) > 0 && Number(m[1]) >= Number(m[2])) solved = true;
          syncReading(t.id === "checkBtn");
        }, 80);
      } else if (t.closest("#setPicker button")) {
        pins = 0;
        answered = false;
        solved = false;
        setTimeout(() => syncReading(false), 80);
      }
    });
  } else if (domain === "Speaking") {
    let planned = false;
    let pins = 0;
    let takes = 0;
    let recording = false;
    let checks = 0;

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("#modelCanvas")) {
        pins += 1;
        planned = true;
        getInst()?.update({ planned, pins, takes, speaking: recording, checks, burst: pins === 1 });
      } else if (t.closest("#recordBtn, [id*='record'], [onclick*='toggleAudioRecording']")) {
        recording = !recording;
        if (!recording) takes += 1;
        getInst()?.update({
          planned: true,
          pins: Math.max(1, pins),
          takes,
          speaking: recording,
          energy: recording ? 0.82 : 0.35,
          checks,
          burst: !recording,
        });
      } else if (t.closest("input[type='checkbox'], [id*='Model'], [onclick*='Model']")) {
        planned = true;
        if (t.matches?.("input[type='checkbox']")) checks += 1;
        getInst()?.update({
          planned,
          pins,
          takes,
          speaking: recording,
          checks,
          solved: takes > 0 && checks > 0,
        });
      }
    });
  } else if (domain === "Writing") {
    let diagramPins = 0;
    let checked = false;

    const syncWriting = (draftText, isTyping = false, burst = false) => {
      getInst()?.update({
        text: draftText,
        planned: diagramPins > 0 || draftText.trim().length >= 6,
        evidence: diagramPins,
        checked,
        drafting: isTyping,
        burst,
      });
    };

    document.addEventListener("input", (e) => {
      if (e.target?.matches?.("textarea")) {
        syncWriting(e.target.value || "", true, false);
      }
    });

    document.addEventListener("click", (e) => {
      const t = e.target;
      const box = document.querySelector("textarea");
      const val = box?.value || "";
      if (t.closest("#modelCanvas")) {
        diagramPins += 1;
        syncWriting(val, false, diagramPins === 1);
      } else if (t.closest("button")) {
        const txt = (t.textContent || "").toLowerCase();
        if (/check|diagnostic|submit|review|save/.test(txt)) {
          checked = true;
          syncWriting(val, false, true);
        }
      }
    });
  }
}

function boot() {
  const domain = detectStudioDomain();
  if (!domain) return;
  document.body.classList.add("ws3-enhanced");
  wireUncrowdedShell(domain);
  mountStandaloneWorkbench(domain);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
