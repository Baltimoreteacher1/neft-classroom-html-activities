// A typed number for the consoles: the student writes the value, nothing is
// preset. Blocks and groups in the vault are whole, so every amount is a whole number.

import { el } from "../../runtime/chrome.js";

/** A labelled box. `read()` gives a whole number of at least 0, or null when it is not one. */
export function wholeField(label) {
  const input = el("input", {
    type: "text",
    inputmode: "numeric",
    autocomplete: "off",
    maxlength: "3",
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
  const row = el("label", null, el("span", null, label), input);
  Object.assign(row.style, {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: "8px",
    alignItems: "center",
  });
  const read = () => (/^\d+$/.test(input.value.trim()) ? Number(input.value) : null);
  return { row, input, read };
}

/** A line for problems with what was typed (not a wrong answer, so not a miss). */
export function notice() {
  const line = el("p.note", { role: "alert" });
  line.style.color = "var(--gold)";
  return line;
}
