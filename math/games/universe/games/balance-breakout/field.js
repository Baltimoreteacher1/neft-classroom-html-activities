// A typed number for the consoles: the student writes the value, nothing is
// preset. Blocks and groups in the vault are whole, so every amount is a whole number.

import { el } from "../../runtime/chrome.js";
import { tidy } from "./math.js";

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

/**
 * One choice out of a few, nothing chosen yet. The buttons stay where they are when
 * one is pressed, so the keyboard keeps its place. `read()` gives the value or null.
 */
export function choice(options) {
  let picked = null;
  const buttons = options.map((o) =>
    el(
      "button",
      {
        type: "button",
        "aria-pressed": "false",
        on: {
          click: () => {
            picked = o.value;
            buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(options[i] === o)));
          },
        },
      },
      o.label,
    ),
  );
  return { row: el("div.chips", null, buttons), read: () => picked };
}

const PIECES = ["x", "+", "−", "×", "÷", "=", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

/**
 * The hot bar of the Clue Forge: the student lays the pieces of an equation on it
 * one by one, or types them. `strike(lengthNow)` sounds each piece.
 */
export function hotBar({ label, erase, strike }) {
  const input = el("input.bar", { type: "text", inputmode: "none", autocomplete: "off", spellcheck: "false", maxlength: "24", "aria-label": label });
  const show = (text) => {
    input.value = tidy(text);
    input.style.setProperty("--heat", String(Math.min(1, input.value.replace(/ /g, "").length / 6)));
  };
  input.addEventListener("input", () => {
    // Mid-line edits are left alone, so the cursor does not jump.
    if (input.selectionEnd === input.value.length) show(input.value);
    strike();
  });
  const press = (piece) => () => {
    show(piece ? input.value + piece : input.value.trimEnd().slice(0, -1));
    strike();
  };
  const keys = PIECES.map((p) => el("button", { type: "button", on: { click: press(p) } }, p));
  keys.push(el("button", { type: "button", "aria-label": erase, on: { click: press("") } }, "⌫"));
  return { input, tray: el("div.tray", null, keys), read: () => input.value };
}
