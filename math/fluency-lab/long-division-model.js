// Standard-algorithm long division board (DMSB: Divide, Multiply, Subtract, Bring Down).
// The learner fills the bracket the way it is written on paper, one box at a time, in cycle order:
// quotient digit, product, difference, then the brought-down digit. Then the next cycle starts.
// `hideAnswer` keeps every tooltip, remainder label and hint from stating a number
// the learner has not typed.
import { t } from "./i18n.js";
import { chime } from "./sounds.js";

const escapeHtml = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Keys boxMistake() hands to t() by variable, listed for the Spanish coverage test.
export const LD_MISTAKE_KEYS = [
  "Type digits only.",
  "Fill the box before this one first.",
  "{q} × {divisor} is more than {cur}. Try a smaller digit.",
  "With {q}, one more group of {divisor} still fits in {cur}. Try a bigger digit.",
  "Multiply again: {q} × {divisor}.",
  "Subtract again: {cur} − {prod}. What is left must be smaller than {divisor}.",
  "Bring down the very next digit of {dividend}.",
];

// What went wrong in a full box, said without giving the digit: which direction, or which two numbers to redo.
export function boxMistake(phase, typed, step, divisor, dividend) {
  if (!/^\d+$/.test(typed)) return { key: "Type digits only." };
  if (phase === "divide")
    return Number(typed) * divisor > step.cur
      ? { key: "{q} × {divisor} is more than {cur}. Try a smaller digit.", vars: { q: typed, divisor, cur: step.cur } }
      : { key: "With {q}, one more group of {divisor} still fits in {cur}. Try a bigger digit.", vars: { q: typed, divisor, cur: step.cur } };
  if (phase === "multiply") return { key: "Multiply again: {q} × {divisor}.", vars: { q: step.qDigit, divisor } };
  if (phase === "subtract")
    return { key: "Subtract again: {cur} − {prod}. What is left must be smaller than {divisor}.", vars: { cur: step.cur, prod: step.prod, divisor } };
  return { key: "Bring down the very next digit of {dividend}.", vars: { dividend } };
}

export const StandardLongDivisionModel = {
  computeSteps(dividend, divisor) {
    dividend = Math.max(1, Math.floor(Number(dividend) || 432));
    divisor = Math.max(1, Math.floor(Number(divisor) || 12));
    const digits = String(dividend).split("").map(Number);
    const quotient = Math.floor(dividend / divisor);
    const steps = [];
    let cur = 0;
    let started = false;
    for (let i = 0; i < digits.length; i++) {
      cur = cur * 10 + digits[i];
      const qDigit = Math.floor(cur / divisor);
      if (qDigit > 0 || started || i === digits.length - 1) {
        started = true;
        const prod = qDigit * divisor;
        const rem = cur - prod;
        steps.push({
          pos: i,
          digit: digits[i],
          cur,
          qDigit,
          prod,
          rem,
          nextDigit: i < digits.length - 1 ? digits[i + 1] : null,
          nextCur: i < digits.length - 1 ? rem * 10 + digits[i + 1] : null
        });
        cur = rem;
      }
    }
    return { dividend, divisor, quotient, remainder: cur, digits, steps };
  },

  renderHtml(dividend, divisor, opts = {}) {
    const { isSolver = false, hideAnswer = false } = opts;
    const work = this.computeSteps(dividend, divisor);
    const { quotient, remainder, digits, steps } = work;
    const column = (index) => index + 2; // grid column 1 holds the divisor
    // One input per number, spread over that number's place-value columns so digits line up.
    const box = (kind, phase, sIdx, target, endIndex, row, label) => {
      const width = String(target).length;
      const start = column(endIndex - width + 1);
      return `<input type="text" class="ld-cell ld-${kind}-cell${width === 1 ? " ld-cell-one" : ""}" inputmode="numeric" autocomplete="off" maxlength="${width}" style="grid-column:${start} / span ${width};grid-row:${row}" data-ld-target="${target}" data-ld-phase="${phase}" data-ld-step-idx="${sIdx}" placeholder="?" aria-label="${escapeHtml(t("Step {n}: {label}", { n: sIdx + 1, label }))}" />`;
    };

    // DOM order is the order of the algorithm, so Tab, auto-advance and hints all follow it.
    const cells = steps
      .map((st, sIdx) => {
        const row = 3 + sIdx * 2;
        const width = Math.max(String(st.cur).length, String(st.prod).length);
        return [
          box("q", "divide", sIdx, st.qDigit, st.pos, 1, t("Quotient digit")),
          box("prod", "multiply", sIdx, st.prod, st.pos, row, t("Product")),
          `<span class="ld-sub-sign" aria-hidden="true" style="grid-column:${column(st.pos - String(st.prod).length)};grid-row:${row}">−</span>`,
          `<span class="ld-rule-bar" aria-hidden="true" style="grid-column:${column(st.pos - width + 1)} / ${column(st.pos) + 1};grid-row:${row}"></span>`,
          box("diff", "subtract", sIdx, st.rem, st.pos, row + 1, t("Difference")),
          st.nextDigit === null
            ? ""
            : box("bring", "bringdown", sIdx, st.nextDigit, st.pos + 1, row + 1, t("Digit you bring down")),
        ].join("");
      })
      .join("");

    const phases = [
      ["divide", "➗", t("1. Divide (D)")],
      ["multiply", "✖️", t("2. Multiply (M)")],
      ["subtract", "➖", t("3. Subtract (S)")],
      ["bringdown", "⬇️", t("4. Bring Down (B)")],
      ["repeat", "🔁", t("5. Repeat")],
    ];
    const remainderLabel = hideAnswer ? "" : `${t("Remainder")}: ${remainder}`;

    return `
      <div class="ld-model-container">
        <div class="ld-cycle-tracker" aria-label="${escapeHtml(t("Standard algorithm cycle"))}">
          ${phases
            .map(
              ([phase, icon, label], i) =>
                `${i ? `<span class="ld-cycle-arrow" aria-hidden="true">→</span>` : ""}<span class="ld-cycle-step ${i ? "" : "is-active"}" data-ld-phase="${phase}"><span class="ld-cycle-icon" aria-hidden="true">${icon}</span> ${escapeHtml(label)}</span>`,
            )
            .join("")}
        </div>

        <div class="ld-bracket-board">
          <div class="ld-grid" style="grid-template-columns:auto repeat(${digits.length}, var(--ld-col))">
            <span class="ld-divisor-box" style="grid-column:1;grid-row:2">${work.divisor}</span>
            ${digits.map((d, i) => `<span class="ld-digit-cell ${i ? "" : "ld-first"}" style="grid-column:${column(i)};grid-row:2">${d}</span>`).join("")}
            ${cells}
          </div>
          ${remainderLabel ? `<p class="ld-rem-pill">${escapeHtml(remainderLabel)}</p>` : ""}

          <div class="ld-actions">
            <button type="button" class="mini-tool-btn ld-btn-reveal">${escapeHtml(hideAnswer ? t("💡 Hint for the next box") : t("💡 Reveal Next Step"))}</button>
            <button type="button" class="mini-tool-btn ld-btn-reset">🔄 ${escapeHtml(t("Reset"))}</button>
          </div>

          <div class="ld-status-banner" role="status" aria-live="polite">
            <span class="ld-status-text">${escapeHtml(t("Divide, multiply, subtract, bring down. Then repeat."))}</span>
          </div>
        </div>

        ${isSolver ? `
          <div class="solver-calc-row" style="margin-top:0.75rem">
            <span>${escapeHtml(t("Full Quotient"))}: <strong>${work.dividend} ÷ ${work.divisor} =</strong></span>
            <input type="text" class="lcm-prime-input" inputmode="numeric" data-target="${quotient}" data-group="div-final" style="width:78px" aria-label="${escapeHtml(t("Quotient"))}" placeholder="${escapeHtml(t("Quotient"))}" />
            <button type="button" class="outline-action" id="div-copy-ans" style="display:none">${escapeHtml(t("Copy to Answer"))}</button>
          </div>
        ` : ""}
      </div>
    `;
  },

  wireEvents(container, dividend, divisor, onSolved, { hideAnswer = false } = {}) {
    if (!container) return;
    const { quotient, remainder, steps } = this.computeSteps(dividend, divisor);
    const allCells = [...container.querySelectorAll(".ld-cell")];
    const trackerSteps = [...container.querySelectorAll(".ld-cycle-step")];
    const statusBanner = container.querySelector(".ld-status-banner");

    const say = (text) => {
      if (statusBanner) statusBanner.innerHTML = `<span class="ld-status-text">${escapeHtml(text)}</span>`;
    };
    const updatePhase = (phase) =>
      trackerSteps.forEach((s) => s.classList.toggle("is-active", s.dataset.ldPhase === phase));
    const nextCell = () => allCells.find((c) => !c.classList.contains("is-ok"));

    // Marks a box right, then moves to the next box of the algorithm.
    const accept = (cell) => {
      cell.classList.add("is-ok");
      cell.classList.remove("is-wrong");
      if (typeof chime === "function") chime("step");
      const next = nextCell();
      if (next) {
        updatePhase(next.dataset.ldPhase);
        next.focus();
        return;
      }
      updatePhase("repeat");
      say(`🎉 ${t("Solved!")} ${dividend} ÷ ${divisor} = ${quotient}${remainder > 0 ? ` R ${remainder}` : ""}`);
      if (typeof chime === "function") chime("good");
      if (typeof onSolved === "function") onSolved({ quotient, remainder });
    };

    allCells.forEach((cell) => {
      cell.addEventListener("focus", () => updatePhase(cell.dataset.ldPhase));
      cell.addEventListener("input", () => {
        const val = cell.value.trim();
        const target = cell.dataset.ldTarget;
        // A full box keeps focus on the last answer: show it from its first digit.
        requestAnimationFrame(() => (cell.scrollLeft = 0));
        if (val === target) return accept(cell);
        cell.classList.remove("is-ok");
        const full = val.length >= target.length;
        cell.classList.toggle("is-wrong", full);
        if (!full) return;
        // A hint built from an earlier box would print a digit the learner has not found yet.
        if (allCells.indexOf(cell) > allCells.indexOf(nextCell())) return say(t("Fill the box before this one first."));
        const step = steps[Number(cell.dataset.ldStepIdx)];
        const { key, vars } = boxMistake(cell.dataset.ldPhase, val, step, this.computeSteps(dividend, divisor).divisor, dividend);
        say(t(key, vars));
        // A mistake named for the learner is help: the attempt no longer counts as independent.
        document.dispatchEvent(new CustomEvent("vc-help"));
      });
    });

    const hint = (cell) => {
      const step = steps[Number(cell.dataset.ldStepIdx)];
      const phase = cell.dataset.ldPhase;
      updatePhase(phase);
      say(
        phase === "divide"
          ? t("How many times does {divisor} fit into {cur}? Type that digit above the bar.", { divisor, cur: step.cur })
          : phase === "multiply"
            ? t("Multiply the digit you just wrote above the bar by {divisor}.", { divisor })
            : phase === "subtract"
              ? t("Subtract the product from {cur}. Type what is left.", { cur: step.cur })
              : t("Bring down the next digit of {dividend}. Write it next to what is left.", { dividend }),
      );
      cell.focus();
    };

    container.querySelector(".ld-btn-reveal")?.addEventListener("click", () => {
      const cell = nextCell();
      if (!cell) return;
      if (hideAnswer) return hint(cell);
      cell.value = cell.dataset.ldTarget;
      accept(cell);
    });

    container.querySelector(".ld-btn-reset")?.addEventListener("click", () => {
      allCells.forEach((c) => {
        c.value = "";
        c.classList.remove("is-ok", "is-wrong");
      });
      say(t("Divide, multiply, subtract, bring down. Then repeat."));
      updatePhase("divide");
      allCells[0]?.focus();
    });
  }
};
