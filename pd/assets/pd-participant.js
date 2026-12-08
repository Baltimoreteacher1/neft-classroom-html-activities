/* Interactive Workshop Studio controller for AI for the Classroom (Part 1 & Part 2).
   Supports Guided Slide-Synced Mode + All-Steps View, live simulators, privacy scanner,
   one-click prompt builder + follow-ups, interactive click-paths, timers, and localStorage save. */
(() => {
  const pageKey = document.body.dataset.pdSession || "pd-session";
  const STORE_KEY = `ewl:pd:${pageKey}:v2`;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  const state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // Private browsing fallback
    }
  }

  const liveRegion = document.getElementById("pd-live");
  function announce(msg) {
    if (liveRegion) liveRegion.textContent = msg;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  }

  /* ---------- 1. Guided Slide-Synced Mode vs. All-Steps Mode ---------- */
  const sections = [...document.querySelectorAll("[data-step-section]")];
  const roadmapBtns = [...document.querySelectorAll("[data-roadmap-step]")];
  const modeBtns = [...document.querySelectorAll("[data-mode-btn]")];

  function setMode(mode) {
    const isGuided = mode !== "all";
    document.body.classList.toggle("mode-guided", isGuided);
    state.viewMode = isGuided ? "guided" : "all";
    modeBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.modeBtn === state.viewMode));
    });
    saveState();
  }

  function setActiveStage(stageId, scrollTop = false) {
    if (!sections.length) return;
    const valid = sections.some((s) => s.dataset.stepSection === stageId)
      ? stageId
      : sections[0].dataset.stepSection;
    state.activeStage = valid;
    sections.forEach((sec) => {
      sec.classList.toggle("is-active-stage", sec.dataset.stepSection === valid);
    });
    roadmapBtns.forEach((btn) => {
      const active = btn.dataset.roadmapStep === valid;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "step" : "false");
    });
    saveState();
    if (scrollTop) {
      const target = document.querySelector(`[data-step-section="${valid}"]`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  roadmapBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveStage(btn.dataset.roadmapStep, true);
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode(btn.dataset.modeBtn);
      announce(btn.dataset.modeBtn === "guided" ? "Guided slide-by-slide mode." : "Showing all steps.");
    });
  });

  document.querySelectorAll("[data-stage-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const curIdx = sections.findIndex((s) => s.dataset.stepSection === state.activeStage);
      const dir = btn.dataset.stageJump === "prev" ? -1 : 1;
      const next = sections[Math.max(0, Math.min(sections.length - 1, curIdx + dir))];
      if (next) {
        if (dir === 1 && curIdx >= 0 && btn.dataset.markDone !== "false") {
          state[`sec:${sections[curIdx].dataset.stepSection}`] = true;
          updateProgress();
        }
        setActiveStage(next.dataset.stepSection, true);
      }
    });
  });

  /* ---------- 2. Persist checkboxes, inputs, textareas ---------- */
  document.querySelectorAll("[data-save]").forEach((el) => {
    const id = el.dataset.save;
    if (el.type === "checkbox") {
      if (typeof state[id] === "boolean") el.checked = state[id];
      el.addEventListener("change", () => {
        state[id] = el.checked;
        saveState();
        updateProgress();
      });
    } else {
      if (typeof state[id] === "string") el.value = state[id];
      el.addEventListener("input", () => {
        state[id] = el.value;
        saveState();
        if (el.matches("[data-count-input]")) updateCountSum();
      });
    }
  });

  /* ---------- 3. Progress Bar & Section Done ---------- */
  const progressFill = document.getElementById("pd-progress-fill");
  const progressLabel = document.getElementById("pd-progress-label");

  function updateProgress() {
    let completed = 0;
    sections.forEach((sec) => {
      const id = sec.dataset.stepSection;
      const done = Boolean(state[`sec:${id}`]);
      sec.classList.toggle("is-complete", done);
      const btn = sec.querySelector("[data-section-done]");
      if (btn) {
        btn.setAttribute("aria-pressed", String(done));
        btn.textContent = done ? "✓ Step complete" : "Mark step complete";
      }
      const rBtn = document.querySelector(`[data-roadmap-step="${id}"]`);
      if (rBtn) {
        rBtn.classList.toggle("is-done", done);
        const tick = rBtn.querySelector(".rm-tick");
        if (tick) tick.textContent = done ? "✓" : "";
      }
      if (done) completed += 1;
    });
    const total = sections.length || 1;
    if (progressFill) progressFill.style.width = `${Math.round((completed / total) * 100)}%`;
    if (progressLabel) progressLabel.textContent = `${completed} of ${total} steps done`;
  }

  document.querySelectorAll("[data-section-done]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sec = btn.closest("[data-step-section]");
      if (!sec) return;
      const key = `sec:${sec.dataset.stepSection}`;
      state[key] = !state[key];
      saveState();
      updateProgress();
    });
  });

  /* ---------- 4. Interactive Click-Path Nodes ---------- */
  document.querySelectorAll(".path-node").forEach((node, idx) => {
    const key = `path:${idx}`;
    if (state[key]) node.classList.add("is-hit");
    node.addEventListener("click", () => {
      const hit = node.classList.toggle("is-hit");
      state[key] = hit;
      saveState();
    });
  });

  /* ---------- 5. Rule Flip/Expand Cards ---------- */
  document.querySelectorAll("[data-rule-card]").forEach((card) => {
    card.addEventListener("click", () => {
      const open = card.getAttribute("aria-expanded") === "true";
      card.setAttribute("aria-expanded", String(!open));
      const ex = card.querySelector(".rule-example");
      if (ex) ex.hidden = open;
    });
  });

  /* ---------- 6. Part 1 Lab 1A: Spot the Mistake + Visual Decimal Bar ---------- */
  document.querySelectorAll("[data-spot-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.dataset.spotBtn;
      const fb = document.getElementById("spot-feedback");
      const viz = document.getElementById("spot-visual");
      document.querySelectorAll("[data-spot-row]").forEach((row) => {
        row.classList.remove("is-ok", "is-stop");
        row.classList.add(row.dataset.spotRow === "3" ? "is-stop" : "is-ok");
      });
      if (viz) viz.hidden = false;
      if (fb) {
        fb.hidden = false;
        if (idx === "3") {
          fb.className = "feedback-note ok";
          fb.innerHTML =
            "<strong>You caught it!</strong> Line 3 is wrong: <b>0.35</b> (35 hundredths) is <em>less</em> than <b>0.5</b> (50 hundredths). The AI sounded 100% confident while being wrong &mdash; that is why you check.";
        } else {
          fb.className = "feedback-note stop";
          fb.innerHTML =
            "<strong>Look closely at Line 3:</strong> Lines 1 and 2 are right. Line 3 claims 0.35 &gt; 0.5, which is backwards (0.5 = 0.50). Notice how sure the AI sounded even when wrong!";
        }
      }
    });
  });

  /* ---------- 7. Part 1 Lab 1B: Live Prompt Upgrade Simulator ---------- */
  const simWrap = document.getElementById("prompt-upgrade-sim");
  if (simWrap) {
    const activeParts = new Set(["role", "task"]);
    const toggleBtns = [...simWrap.querySelectorAll("[data-sim-part]")];
    const promptOut = document.getElementById("sim-prompt-out");
    const aiOut = document.getElementById("sim-ai-out");
    const powerFill = document.getElementById("sim-power-fill");
    const powerLabel = document.getElementById("sim-power-label");

    function renderSim() {
      toggleBtns.forEach((b) => {
        b.setAttribute("aria-pressed", String(activeParts.has(b.dataset.simPart)));
      });
      const count = activeParts.size;
      const lines = [];
      if (activeParts.has("role")) lines.push("<b>Role:</b> Grade 4 math teacher.");
      if (activeParts.has("task")) lines.push("<b>Task:</b> 3 questions on equal fractions.");
      if (activeParts.has("context")) lines.push("<b>Context:</b> Some students are learning English.");
      if (activeParts.has("format")) lines.push("<b>Format:</b> Add a picture clue on each.");

      if (promptOut) {
        promptOut.innerHTML =
          count === 0
            ? "&ldquo;Make a fractions worksheet.&rdquo;"
            : lines.join("<br>");
      }

      if (aiOut) {
        if (count === 0) {
          aiOut.innerHTML =
            "1. 1/2 + 1/2 = ___<br>2. 1/3 + 1/3 = ___<br>3. 3/4 &minus; 1/4 = ___<br><small style='color:var(--stop)'>Generic drill — wrong skill, no visual support.</small>";
        } else if (count < 3) {
          aiOut.innerHTML =
            "1. Circle the fraction equal to 1/2: 2/4 or 1/3.<br>2. Write a fraction equal to 2/3.<br>3. Explain how you know 3/6 = 1/2.<br><small style='color:var(--muted)'>Better topic, but still text-heavy for multilingual learners.</small>";
        } else if (count === 3) {
          aiOut.innerHTML =
            "1. Look at 1/2 and 2/4. Are they equal? Use: <em>&ldquo;They are equal because...&rdquo;</em><br>2. Find a fraction equal to 1/3.<br><small style='color:var(--blue-dark)'>Much clearer! Flip on <b>Format</b> to add picture clues.</small>";
        } else {
          aiOut.innerHTML =
            "<strong>1. [Bar Model]</strong> Shade 1/2 of one bar and 2/4 of another. Are they the same size? Tell your partner: <em>&ldquo;They are the same because...&rdquo;</em><br><small style='color:var(--ok)'>Classroom-ready! Clear role, task, ESOL context, and visual format.</small>";
        }
      }

      const pct = count === 0 ? 15 : count * 25;
      if (powerFill) {
        powerFill.style.width = `${pct}%`;
        powerFill.classList.toggle("is-max", count === 4);
      }
      if (powerLabel) {
        powerLabel.textContent =
          count === 0 ? "Vague (0/4)" : count === 4 ? "Classroom-Ready (4/4)" : `Getting clearer (${count}/4)`;
      }
    }

    toggleBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const p = b.dataset.simPart;
        if (activeParts.has(p)) activeParts.delete(p);
        else activeParts.add(p);
        renderSim();
      });
    });
    renderSim();
  }

  /* ---------- 8. Part 1: Safe to Paste Quiz + Live Privacy Scanner ---------- */
  let safeScore = 0;
  const safeScored = new Set();

  document.querySelectorAll("[data-safe-vote]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.closest("[data-safe-row]");
      if (!row) return;
      const answer = row.dataset.safeAnswer;
      const guess = btn.dataset.safeVote;
      const note = row.querySelector("[data-safe-note]");
      row.classList.remove("is-ok", "is-stop");
      row.classList.add(answer === "safe" ? "is-ok" : "is-stop");
      if (!safeScored.has(row)) {
        safeScored.add(row);
        if (guess === answer) safeScore += 1;
        const badge = document.getElementById("safe-score-badge");
        if (badge) badge.textContent = `${safeScored.size} / 3 checked`;
      }
      if (note) {
        note.hidden = false;
        note.textContent = (guess === answer ? "✓ Spot on — " : "Watch out — ") + (row.dataset.safeWhy || "");
      }
    });
  });

  document.querySelectorAll("[data-rewrite-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.closest("[data-safe-row]");
      if (!row) return;
      const q = row.querySelector(".choice-quote");
      const isFixed = row.classList.toggle("is-rewritten");
      if (q) q.textContent = isFixed ? row.dataset.safeRewrite : row.dataset.origPrompt;
      btn.textContent = isFixed ? "Show original" : "Scrub & fix it";
      row.classList.toggle("is-ok", isFixed);
      row.classList.toggle("is-stop", !isFixed);
    });
  });

  const privInput = document.getElementById("privacy-scanner-input");
  const privOut = document.getElementById("privacy-scanner-out");
  if (privInput && privOut) {
    const scan = () => {
      const txt = privInput.value.trim();
      if (!txt) {
        privOut.hidden = true;
        return;
      }
      const flags = [];
      if (/\b(iep|504|adhd|autism|ell level|wida|speech|behavior plan|diagnosis|medication)\b/i.test(txt)) {
        flags.push("Possible IEP/504/health or individual support detail");
      }
      if (/\b(roster|student id|id\s*#?\d{4,}|\b\d{6,}\b|dob|birthday)\b/i.test(txt)) {
        flags.push("Possible student ID, roster, or record");
      }
      if (/\b[A-Z][a-z]{2,}\s+[A-Z]\.?(\b|$)/.test(txt)) {
        flags.push("Possible student name + initial (e.g., First L.)");
      }
      if (/\b(my student|this student|he has|she has)\b/i.test(txt)) {
        flags.push("Refers to one specific child — try framing for the whole class");
      }
      privOut.hidden = false;
      if (flags.length) {
        privOut.className = "feedback-note stop";
        privOut.innerHTML = `<strong>Hold on — check before pasting:</strong> ${flags.join(" · ")}. Remove private details and describe the whole-class need instead.`;
      } else {
        privOut.className = "feedback-note ok";
        privOut.innerHTML = "<strong>Looks clear of obvious private details!</strong> Still double-check that no student names or unique identifiers are included.";
      }
    };
    privInput.addEventListener("input", scan);
  }

  /* ---------- 9. Quick-Pick Chips & Prompt Add-Ons ---------- */
  document.querySelectorAll("[data-pick-target]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const target = document.querySelector(`[data-blank="${chip.dataset.pickTarget}"]`);
      if (!target) return;
      target.value = chip.dataset.pickValue || "";
      if (target.dataset.save) {
        state[target.dataset.save] = target.value;
        saveState();
      }
      target.focus();
      announce(`Filled ${chip.dataset.pickTarget} with ${target.value}.`);
    });
  });

  document.querySelectorAll("[data-addon-group]").forEach((group) => {
    const targetId = group.dataset.addonGroup;
    const preview = document.getElementById(targetId);
    const chips = [...group.querySelectorAll("[data-addon-text]")];
    function syncAddons() {
      const chosen = chips
        .filter((c) => c.getAttribute("aria-pressed") === "true")
        .map((c) => c.dataset.addonText);
      if (preview) preview.textContent = chosen.length ? " " + chosen.join(" ") : "";
    }
    chips.forEach((c) => {
      c.addEventListener("click", () => {
        const on = c.getAttribute("aria-pressed") !== "true";
        c.setAttribute("aria-pressed", String(on));
        syncAddons();
      });
    });
    syncAddons();
  });

  /* ---------- 10. Copy Prompt & One-Click Follow-Up Copy Buttons ---------- */
  document.querySelectorAll("[data-copy-prompt]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const box = btn.closest(".prompt-box");
      if (!box) return;
      const p = box.querySelector(".prompt-text");
      if (!p) return;
      const text = [...p.childNodes]
        .map((n) => {
          if (n.nodeName === "INPUT") {
            const v = n.value.trim();
            return v || `[${n.dataset.blank || "BLANK"}]`;
          }
          return n.textContent;
        })
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      const ok = await copyText(text);
      const orig = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = orig;
      btn.textContent = ok ? "✓ Copied!" : "Select text to copy";
      announce(ok ? "Prompt copied to clipboard." : "Could not copy automatically.");
      setTimeout(() => {
        btn.textContent = orig;
      }, 2400);
    });
  });

  document.querySelectorAll("[data-copy-literal]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ok = await copyText(btn.dataset.copyLiteral || "");
      const orig = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = orig;
      btn.textContent = ok ? "✓ Copied!" : "Copy failed";
      setTimeout(() => {
        btn.textContent = orig;
      }, 2200);
    });
  });

  document.querySelectorAll("[data-fill-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = btn.closest(".prompt-box");
      if (!box) return;
      const vals = { GRADE: "6th grade", SUBJECT: "math", TOPIC: "equal ratios" };
      box.querySelectorAll("input[data-blank]").forEach((inp) => {
        const val = vals[inp.dataset.blank];
        if (val) {
          inp.value = val;
          if (inp.dataset.save) state[inp.dataset.save] = val;
        }
      });
      saveState();
      announce("Filled sample: 6th grade math, equal ratios.");
    });
  });

  /* Same-goal check buttons in Part 1 Task 3 */
  document.querySelectorAll("[data-goal-check]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fb = document.getElementById("goal-check-feedback");
      if (!fb) return;
      fb.hidden = false;
      if (btn.dataset.goalCheck === "yes") {
        fb.className = "feedback-note ok";
        fb.innerHTML = "<strong>Awesome!</strong> Easier language with the same grade-level goal is true differentiation. Save it to Google Docs!";
      } else {
        fb.className = "feedback-note stop";
        fb.innerHTML =
          '<strong>Quick fix:</strong> Copy and send this in the same chat: <span class="kbd">Keep the grade-level math/content goal, only simplify the reading level and add a word bank.</span>';
      }
    });
  });

  /* ---------- 11. Built-in Timers (minutes or seconds) ---------- */
  document.querySelectorAll("[data-timer-mins], [data-timer-secs]").forEach((box) => {
    const totalSec = box.dataset.timerSecs
      ? Math.max(1, Number(box.dataset.timerSecs) || 30)
      : Math.max(1, Number(box.dataset.timerMins) || 5) * 60;
    let remaining = totalSec;
    let handle = null;
    const disp = box.querySelector(".timer-display");
    const toggleBtn = box.querySelector("[data-timer-toggle]");
    const resetBtn = box.querySelector("[data-timer-reset]");

    function render() {
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      if (disp) disp.textContent = `${m}:${String(s).padStart(2, "0")}`;
    }

    function stop() {
      if (handle) {
        clearInterval(handle);
        handle = null;
      }
      box.classList.remove("is-running");
      if (toggleBtn) toggleBtn.textContent = remaining === 0 ? "Restart" : "Start";
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (handle) {
          stop();
          return;
        }
        if (remaining === 0) {
          remaining = totalSec;
          box.classList.remove("is-done");
        }
        box.classList.add("is-running");
        toggleBtn.textContent = "Pause";
        handle = setInterval(() => {
          remaining = Math.max(0, remaining - 1);
          render();
          if (remaining === 0) {
            stop();
            box.classList.add("is-done");
            announce("Timer finished.");
          }
        }, 1000);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        stop();
        remaining = totalSec;
        box.classList.remove("is-done");
        render();
      });
    }
    render();
  });

  /* ---------- 12. Fist-to-Five Tracker ---------- */
  function updateF2FSummary() {
    const startVal = state["f2f:start"];
    const endVal = state["f2f:end"];
    const out = document.getElementById("f2f-summary");
    if (!out) return;
    if (startVal !== undefined && endVal !== undefined) {
      const diff = Number(endVal) - Number(startVal);
      out.textContent =
        diff > 0
          ? `Growth: You moved from ${startVal} → ${endVal} (+${diff})!`
          : diff === 0
            ? `Start: ${startVal} → End: ${endVal}. Steady and ready!`
            : `Start: ${startVal} → Now: ${endVal}. Keep practicing with the Keep Exploring guide below.`;
      out.hidden = false;
    }
  }

  document.querySelectorAll("[data-f2f]").forEach((group) => {
    const key = `f2f:${group.dataset.f2f}`;
    const btns = [...group.querySelectorAll(".f2f-btn")];
    function paint() {
      btns.forEach((b) => b.setAttribute("aria-pressed", String(state[key] === b.dataset.val)));
      updateF2FSummary();
    }
    btns.forEach((b) => {
      b.addEventListener("click", () => {
        state[key] = b.dataset.val;
        saveState();
        paint();
      });
    });
    paint();
  });

  /* ---------- 13. Part 2: Redaction Lab + Live Clean Output Preview ---------- */
  const redactTable = document.getElementById("redact-table");
  if (redactTable) {
    const meter = document.getElementById("pii-meter");
    const cleanBox = document.getElementById("redact-clean-preview");
    const cells = [...redactTable.querySelectorAll(".redact-cell")];

    function syncMeter() {
      const left = cells.filter((c) => !c.classList.contains("is-redacted")).length;
      if (meter) {
        meter.classList.toggle("is-safe", left === 0);
        meter.textContent =
          left === 0
            ? "✓ 0 private details showing — safe to paste!"
            : `Private details showing: ${left}`;
      }
      if (cleanBox) cleanBox.hidden = left !== 0;
    }

    redactTable.querySelectorAll(".redact-th").forEach((th) => {
      th.addEventListener("click", () => {
        const colCells = cells.filter((c) => c.dataset.col === th.dataset.col);
        const anyOpen = colCells.some((c) => !c.classList.contains("is-redacted"));
        colCells.forEach((c) => c.classList.toggle("is-redacted", anyOpen));
        syncMeter();
      });
    });
    cells.forEach((cell) => {
      cell.addEventListener("click", () => {
        cell.classList.toggle("is-redacted");
        syncMeter();
      });
    });
    const redactAllBtn = document.getElementById("btn-redact-all");
    const redactResetBtn = document.getElementById("btn-redact-reset");
    if (redactAllBtn) {
      redactAllBtn.addEventListener("click", () => {
        cells.forEach((c) => c.classList.add("is-redacted"));
        syncMeter();
      });
    }
    if (redactResetBtn) {
      redactResetBtn.addEventListener("click", () => {
        cells.forEach((c) => c.classList.remove("is-redacted"));
        syncMeter();
      });
    }
    syncMeter();
  }

  /* ---------- 14. Part 2: Count the Mistakes & Answer Key ---------- */
  const countInputs = [...document.querySelectorAll("[data-count-input]")];
  function updateCountSum() {
    const sumEl = document.getElementById("count-sum");
    if (!sumEl || !countInputs.length) return;
    const total = countInputs.reduce((acc, inp) => acc + (parseInt(inp.value, 10) || 0), 0);
    sumEl.textContent = `Total: ${total} / 8`;
    sumEl.className = total === 8 ? "badge badge-ok" : "badge badge-sky";
  }

  document.querySelectorAll("[data-hl-mistake]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.hlMistake;
      document.querySelectorAll("#class-table tbody tr").forEach((tr) => {
        tr.classList.toggle("row-hl", target !== "clear" && tr.dataset.mistake === target);
      });
    });
  });

  const checkCountsBtn = document.getElementById("btn-check-counts");
  if (checkCountsBtn) {
    checkCountsBtn.addEventListener("click", () => {
      const expected = { none: 3, added: 2, flipped: 2, skipped: 1 };
      let allRight = true;
      countInputs.forEach((inp) => {
        if (parseInt(inp.value, 10) !== expected[inp.dataset.countInput]) allRight = false;
      });
      const fb = document.getElementById("counts-feedback");
      const keyBox = document.getElementById("counts-key");
      if (keyBox) keyBox.hidden = false;
      if (fb) {
        fb.hidden = false;
        fb.className = allRight ? "feedback-note ok" : "feedback-note stop";
        fb.innerHTML = allRight
          ? "<strong>Exact match!</strong> 3 both correct, 2 added, 2 flipped, 1 skipped (total = 8). Keep these numbers — they are your answer key when you test your Gem."
          : "<strong>Compare with the key below:</strong> Both correct = <b>3</b>, Added = <b>2</b>, Flipped = <b>2</b>, Skipped Q2 = <b>1</b> (total = 8).";
      }
    });
  }

  /* ---------- 15. Part 2: Would You Trust This? & Pick Your Day ---------- */
  document.querySelectorAll("[data-trust-vote]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fb = document.getElementById("trust-feedback");
      if (!fb) return;
      fb.hidden = false;
      fb.className = btn.dataset.trustVote === "no" ? "feedback-note ok" : "feedback-note stop";
      fb.innerHTML =
        btn.dataset.trustVote === "no"
          ? "<strong>Good catch!</strong> Only 3 of 8 got both right — 2 added, 2 flipped, 1 skipped. The vague reply never named the mistake. That is why your Gem counts first."
          : "<strong>Compare with your key:</strong> Only 3 of 8 got both right (2 added, 2 flipped, 1 skipped). “Most students understand ratios” is wrong and too vague to teach from.";
    });
  });

  document.querySelectorAll("[data-day-btn]").forEach((btn) => {
    const day = btn.dataset.dayBtn;
    const key = "pick:day";
    function paint() {
      document.querySelectorAll("[data-day-btn]").forEach((b) => {
        b.setAttribute("aria-pressed", String(state[key] === b.dataset.dayBtn));
      });
      const out = document.getElementById("day-picked-out");
      if (out && state[key]) {
        out.textContent = `✓ Plan saved: After my next exit ticket, I will open Class Helper on ${state[key]}.`;
        out.hidden = false;
      }
    }
    btn.addEventListener("click", () => {
      state[key] = day;
      saveState();
      paint();
    });
    paint();
  });

  /* ---------- 16. Copy Takeaways Summary, Print, Reset ---------- */
  const copySummaryBtn = document.getElementById("btn-copy-summary");
  if (copySummaryBtn) {
    copySummaryBtn.addEventListener("click", async () => {
      const lines = [
        `AI for the Classroom — ${document.title}`,
        `Start confidence: ${state["f2f:start"] ?? "—"} / 5 | End confidence: ${state["f2f:end"] ?? "—"} / 5`,
      ];
      document.querySelectorAll("textarea[data-save]").forEach((ta) => {
        if (ta.value.trim()) {
          const lbl = document.querySelector(`label[for="${ta.id}"]`);
          lines.push(`${lbl ? lbl.textContent.trim() : ta.id}: ${ta.value.trim()}`);
        }
      });
      if (state["pick:day"]) lines.push(`Planned Class Helper day: ${state["pick:day"]}`);
      const ok = await copyText(lines.join("\n"));
      copySummaryBtn.textContent = ok ? "✓ Summary Copied!" : "Copy failed";
      setTimeout(() => {
        copySummaryBtn.textContent = "Copy My Takeaways";
      }, 2400);
    });
  }

  const printBtn = document.getElementById("btn-print-summary");
  if (printBtn) printBtn.addEventListener("click", () => window.print());

  const resetBtn = document.getElementById("btn-reset-progress");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (!window.confirm("Clear your saved checkmarks and notes on this page?")) return;
      try {
        localStorage.removeItem(STORE_KEY);
      } catch {
        // ignore
      }
      window.location.reload();
    });
  }

  /* Initialize mode, active stage, counts, progress */
  setMode(state.viewMode || "guided");
  setActiveStage(state.activeStage || (sections[0] && sections[0].dataset.stepSection), false);
  updateCountSum();
  updateProgress();
})();
