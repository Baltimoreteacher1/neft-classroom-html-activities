// A typed number for the consoles: the student writes the value, nothing is
// preset. (The runtime's stepper always starts from some number.)

import { el } from "../../runtime/chrome.js";

/** "12.5", "12,5", "25/2" or "12 1/2" as a number; null when it is not one. */
export function parseNumber(raw) {
  const s = String(raw).trim().replace(",", ".");
  if (/^(\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
  const m = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (!m || Number(m[3]) === 0) return null;
  return Number(m[1] || 0) + Number(m[2]) / Number(m[3]);
}

/** A labelled number box. `read()` gives the number, or null when blank or not a number. */
export function numberField(label, value = null) {
  const input = el("input", {
    type: "text",
    inputmode: "decimal",
    autocomplete: "off",
    maxlength: "8",
    value: value === null ? "" : String(value),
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
  return { row, input, read: () => parseNumber(input.value) };
}

/**
 * The line held just above the panel's main button, so on a phone it is never
 * behind it (the runtime keeps a `data-keys` block in reach).
 */
export const beside = (line) => el("div.say", { "data-keys": "" }, line);

/** A line for problems with what was typed (not a wrong answer, so not a miss). */
export function notice() {
  const line = el("p.note", { role: "alert" });
  line.style.color = "var(--gold)";
  return line;
}
