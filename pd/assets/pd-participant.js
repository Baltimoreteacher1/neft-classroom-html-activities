/* Shared interactive controller for AI for the Classroom Participant Pages (Part 1 & Part 2).
   Saves progress, notes, and choices locally in this browser (no account or server required). */
(() => {
  const pageKey = document.body.dataset.pdSession || "pd-session";
  const STORE_KEY = `ewl:pd:${pageKey}:v1`;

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
      // Storage unavailable (private mode); keep running in memory.
    }
  }

  const liveRegion = document.getElementById("pd-live");
  function announce(msg) {
    if (liveRegion) liveRegion.textContent = msg;
  }

  /* ---------- 1. Persist checkboxes, text inputs, and textareas ---------- */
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

  /* ---------- 2. Section Done Toggles & Overall Progress Bar ---------- */
  const sections = [...document.querySelectorAll("[data-step-section]")];
  const progressFill = document.getElementById("pd-progress-fill");
  const progressLabel = document.getElementById("pd-progress-label");

  function syncSectionVisual(sec) {
    const id = sec.dataset.stepSection;
    const done = Boolean(state[`sec:${id}`]);
    sec.classList.toggle("is-complete", done);
    const btn = sec.querySelector("[data-section-done]");
    if (btn) {
      btn.setAttribute("aria-pressed", String(done));
      btn.textContent = done ? "✓ Section done" : "Mark section done";
    }
    const pill = document.querySelector(`[data-jump-for="${id}"]`);
    if (pill) pill.classList.toggle("is-done", done);
  }

  function updateProgress() {
    let completed = 0;
    sections.forEach((sec) => {
      syncSectionVisual(sec);
      if (state[`sec:${sec.dataset.stepSection}`]) completed += 1;
    });
    const total = sections.length || 1;
    const pct = Math.round((completed / total) * 100);
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressLabel) progressLabel.textContent = `${completed} of ${total} sections done`;
  }

  document.querySelectorAll("[data-section-done]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sec = btn.closest("[data-step-section]");
      if (!sec) return;
      const key = `sec:${sec.dataset.stepSection}`;
      state[key] = !state[key];
      saveState();
      updateProgress();
      announce(state[key] ? "Section marked complete." : "Section marked incomplete.");
    });
  });

  /* ---------- 3. Copy Prompt Buttons (with live fill-in blanks) ---------- */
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

  /* Quick example filler for Part 1 Task 1 */
  document.querySelectorAll("[data-fill-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = btn.closest(".prompt-box");
      if (!box) return;
      const vals = {
        GRADE: "6th grade",
        SUBJECT: "math",
        TOPIC: "equal ratios",
      };
      box.querySelectorAll("input[data-blank]").forEach((inp) => {
        const val = vals[inp.dataset.blank];
        if (val) {
          inp.value = val;
          if (inp.dataset.save) state[inp.dataset.save] = val;
        }
      });
      saveState();
      announce("Filled sample topic: 6th grade math, equal ratios.");
    });
  });

  /* ---------- 4. Built-in Countdown Timers ---------- */
  document.querySelectorAll("[data-timer-mins]").forEach((box) => {
    const totalSec = Math.max(1, Number(box.dataset.timerMins) || 5) * 60;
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

  /* ---------- 5. Fist-to-Five Tracker (Start & End comparison) ---------- */
  function updateF2FSummary() {
    const startVal = state["f2f:start"];
    const endVal = state["f2f:end"];
    const out = document.getElementById("f2f-summary");
    if (!out) return;
    if (startVal !== undefined && endVal !== undefined) {
      const diff = Number(endVal) - Number(startVal);
      const msg =
        diff > 0
          ? `You moved from ${startVal} to ${endVal} (+${diff}). Nice growth!`
          : diff === 0
            ? `You started at ${startVal} and finished at ${endVal}.`
            : `Start: ${startVal} · Now: ${endVal}. Keep practicing with the Keep Exploring guide below.`;
      out.textContent = msg;
      out.hidden = false;
    }
  }

  document.querySelectorAll("[data-f2f]").forEach((group) => {
    const which = group.dataset.f2f;
    const key = `f2f:${which}`;
    const btns = [...group.querySelectorAll(".f2f-btn")];
    function paint() {
      btns.forEach((b) => {
        b.setAttribute("aria-pressed", String(state[key] === b.dataset.val));
      });
      updateF2FSummary();
    }
    btns.forEach((b) => {
      b.addEventListener("click", () => {
        state[key] = b.dataset.val;
        saveState();
        paint();
        announce(`Selected ${b.dataset.val} out of 5.`);
      });
    });
    paint();
  });

  /* ---------- 6. Segmented Comparison Tabs (Vague vs Clear) ---------- */
  document.querySelectorAll("[data-seg-group]").forEach((wrap) => {
    const tabs = [...wrap.querySelectorAll("[data-seg-tab]")];
    const panels = [...wrap.querySelectorAll("[data-seg-panel]")];
    function show(name) {
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.segTab === name)));
      panels.forEach((p) => {
        p.hidden = p.dataset.segPanel !== name;
      });
    }
    tabs.forEach((t) => {
      t.addEventListener("click", () => show(t.dataset.segTab));
    });
  });

  /* ---------- 7. Part 1: Spot the Mistake ---------- */
  document.querySelectorAll("[data-spot-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.dataset.spotBtn;
      const fb = document.getElementById("spot-feedback");
      document.querySelectorAll("[data-spot-row]").forEach((row) => {
        row.classList.remove("is-ok", "is-stop");
        const isWrong = row.dataset.spotRow === "3";
        row.classList.add(isWrong ? "is-stop" : "is-ok");
      });
      if (fb) {
        fb.hidden = false;
        if (idx === "3") {
          fb.className = "feedback-note ok";
          fb.innerHTML =
            "<strong>You caught it!</strong> Line 3 is wrong: 0.35 is <em>less</em> than 0.5 (0.50). Notice how sure the AI sounded even when it was wrong — that is why you check.";
        } else {
          fb.className = "feedback-note stop";
          fb.innerHTML =
            "<strong>Check Line 3 again:</strong> Lines 1 and 2 are right. Line 3 says 0.35 is bigger than 0.5 — that is wrong (0.5 = 0.50). The AI sounded just as sure when it was wrong.";
        }
      }
    });
  });

  /* ---------- 8. Part 1: Safe to Paste Quiz ---------- */
  document.querySelectorAll("[data-safe-vote]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.closest("[data-safe-row]");
      if (!row) return;
      const answer = row.dataset.safeAnswer; // "safe" or "stop"
      const guess = btn.dataset.safeVote;
      const note = row.querySelector("[data-safe-note]");
      row.classList.remove("is-ok", "is-stop");
      row.classList.add(answer === "safe" ? "is-ok" : "is-stop");
      if (note) {
        note.hidden = false;
        const why = row.dataset.safeWhy || "";
        const prefix = guess === answer ? "Correct — " : "Watch out — ";
        note.textContent = prefix + why;
      }
    });
  });

  document.querySelectorAll("[data-rewrite-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.closest("[data-safe-row]");
      if (!row) return;
      const q = row.querySelector(".choice-quote");
      const orig = row.dataset.origPrompt;
      const fix = row.dataset.safeRewrite;
      const isFixed = row.classList.toggle("is-rewritten");
      if (q) q.textContent = isFixed ? fix : orig;
      btn.textContent = isFixed ? "Show original" : "See safe rewrite";
      if (isFixed) {
        row.classList.remove("is-stop");
        row.classList.add("is-ok");
      } else {
        row.classList.remove("is-ok");
        row.classList.add("is-stop");
      }
    });
  });

  /* ---------- 9. Part 2: Redaction Lab (Watch the Names Disappear) ---------- */
  const redactTable = document.getElementById("redact-table");
  if (redactTable) {
    const meter = document.getElementById("pii-meter");
    const cells = [...redactTable.querySelectorAll(".redact-cell")];

    function syncMeter() {
      const left = cells.filter((c) => !c.classList.contains("is-redacted")).length;
      if (!meter) return;
      meter.classList.toggle("is-safe", left === 0);
      meter.textContent =
        left === 0
          ? "✓ 0 private details showing — safe to paste!"
          : `Private details showing: ${left}`;
    }

    redactTable.querySelectorAll(".redact-th").forEach((th) => {
      th.addEventListener("click", () => {
        const col = th.dataset.col;
        const colCells = cells.filter((c) => c.dataset.col === col);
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

  /* ---------- 10. Part 2: Count the Mistakes & Answer Key ---------- */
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
        const key = inp.dataset.countInput;
        const val = parseInt(inp.value, 10);
        if (val !== expected[key]) allRight = false;
      });
      const fb = document.getElementById("counts-feedback");
      const keyBox = document.getElementById("counts-key");
      if (keyBox) keyBox.hidden = false;
      if (fb) {
        fb.hidden = false;
        if (allRight) {
          fb.className = "feedback-note ok";
          fb.innerHTML =
            "<strong>Exact match!</strong> 3 both correct, 2 added, 2 flipped, 1 skipped (total = 8). Keep these numbers — they are your answer key when you test your Gem.";
        } else {
          fb.className = "feedback-note stop";
          fb.innerHTML =
            "<strong>Compare with the key below:</strong> Both correct = <b>3</b>, Added = <b>2</b>, Flipped = <b>2</b>, Skipped Q2 = <b>1</b> (total = 8).";
        }
      }
    });
  }

  /* ---------- 11. Part 2: Would You Trust This? ---------- */
  document.querySelectorAll("[data-trust-vote]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const vote = btn.dataset.trustVote;
      const fb = document.getElementById("trust-feedback");
      if (!fb) return;
      fb.hidden = false;
      if (vote === "no") {
        fb.className = "feedback-note ok";
        fb.innerHTML =
          "<strong>Good catch!</strong> Only 3 of 8 students got both right — 2 added, 2 flipped, and 1 skipped. The vague reply never named the mistake. That is why your Gem is told to <em>count first</em>.";
      } else {
        fb.className = "feedback-note stop";
        fb.innerHTML =
          "<strong>Check against your answer key:</strong> Only 3 of 8 got both right (2 added, 2 flipped, 1 skipped). “Most students understand ratios” is wrong and too vague to teach from. Ask for counts first.";
      }
    });
  });

  /* ---------- 12. Part 2: Pick Your Day ---------- */
  document.querySelectorAll("[data-day-btn]").forEach((btn) => {
    const day = btn.dataset.dayBtn;
    const key = "pick:day";
    function paint() {
      document.querySelectorAll("[data-day-btn]").forEach((b) => {
        b.setAttribute("aria-pressed", String(state[key] === b.dataset.dayBtn));
      });
      const out = document.getElementById("day-picked-out");
      if (out && state[key]) {
        out.textContent = `Plan saved: After my next exit ticket, I will open Class Helper on ${state[key]}.`;
        out.hidden = false;
      }
    }
    btn.addEventListener("click", () => {
      state[key] = day;
      saveState();
      paint();
      announce(`Picked ${day}.`);
    });
    paint();
  });

  /* ---------- 13. Print & Reset Controls ---------- */
  const printBtn = document.getElementById("btn-print-summary");
  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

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

  updateCountSum();
  updateProgress();
})();
