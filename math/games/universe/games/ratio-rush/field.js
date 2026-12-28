// A typed number for the consoles: the student writes the value, nothing is
// preset. Reading it as an exact fraction keeps 4.5, 9/2 and 4 1/2 the same answer.

import { el } from "../../runtime/chrome.js";
import { parseAmount } from "./math.js";

/** A labelled box. `read()` gives an exact { n, d }, or null when blank or not a number. */
export function amountField(label, value = "", onInput = null) {
  const input = el("input", {
    type: "text",
    inputmode: "decimal",
    autocomplete: "off",
    maxlength: "8",
    value: String(value),
  });
  Object.assign(input.style, {
    width: "6em",
    minHeight: "44px",
    font: "inherit",
    fontWeight: "700",
    textAlign: "center",
    color: "var(--cream)",
    background: "var(--navy)",
    border: "2px solid var(--muted)",
    borderRadius: "10px",
  });
  if (onInput) input.addEventListener("input", onInput);
  const row = el("label", null, el("span", null, label), input);
  Object.assign(row.style, {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: "8px",
    alignItems: "center",
  });
  const read = () => parseAmount(input.value);
  return {
    row,
    input,
    read,
    /** A whole number of at least 1, or null. */
    whole: () => {
      const f = read();
      return f && f.d === 1 && f.n >= 1 ? f.n : null;
    },
  };
}

/** A line for problems with what was typed (not a wrong answer, so not a miss). */
export function notice() {
  const line = el("p.note", { role: "alert" });
  line.style.color = "var(--gold)";
  return line;
}
