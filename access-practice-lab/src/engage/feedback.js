// The central feedback module. Any surface reports what happened and gets the same response everywhere:
//
//   feedback("correct" | "incorrect" | "partial" | "streak" | "complete", { root, target, I, streak, say })
//
//   target  the element the result belongs to (the chosen answer, the dropped tile)
//   root    the area that holds the fox
//   say     a screen-reader sentence (string). Leave it out when the page already announces its own result.
//
// A miss is a nudge, never a verdict: no red, no buzzer, no lost points.
import { announce } from "../util.js";
import { setFox } from "./fox.js";
import { burst, pop, shake } from "./motion.js";
import { playSound } from "./sound.js";
import { TOKENS, applyTokens } from "./tokens.js";

export const EVENTS = Object.freeze(["correct", "incorrect", "partial", "streak", "complete"]);

const FOX = {
  correct: ["cheer", "You found it!", "¡Lo encontraste!"],
  incorrect: ["encourage", "Good try. Look at the clue.", "Buen intento. Mira la pista."],
  partial: ["thinking", "Part of it fits. Keep going.", "Una parte encaja. Sigue."],
  streak: ["cheer", "{n} in a row!", "¡{n} seguidas!"],
  complete: ["cheer", "Stamp earned!", "¡Ganaste un sello!"],
};

/** What the fox says for an event, as plain text in the page's language. */
export function foxLine(type, I, { streak = 0 } = {}) {
  const [, en, es] = FOX[type] || FOX.partial;
  return I.S(en.replace("{n}", streak), es.replace("{n}", streak));
}

export function feedback(type, { root = document, target = null, I, streak = 0, say = "" } = {}) {
  if (!EVENTS.includes(type)) return;
  applyTokens();
  playSound(type);
  setFox(root, FOX[type][0], I ? foxLine(type, I, { streak }) : "");
  if (type === "incorrect") shake(target);
  else if (type === "partial") pop(target);
  else {
    pop(target);
    burst(target, type === "complete" ? { count: 22 } : {});
  }
  if (say) announce(say, { toast: false });
}

// ── in a row ─────────────────────────────────────────────────────────────────
// Counts first-try right answers in this tab. A miss starts the count again without a word: nothing is lost, nothing is
// shown as broken, and the count never leaves the tab.
const KEY = "accessPracticeLab:v1:inARow";
const read = () => {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || "{}");
    return Number.isInteger(value.n) ? value : { n: 0, last: "" };
  } catch {
    return { n: 0, last: "" };
  }
};

/** Records one checked answer. Returns the new count when it is worth celebrating, else 0. */
export function countInARow(id, firstTryRight) {
  const now = read();
  if (firstTryRight && now.last === id) return 0; // the same item again cannot add
  const n = firstTryRight ? now.n + 1 : 0;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ n, last: firstTryRight ? id : "" }));
  } catch {
    /* no session storage: the note is simply not shown */
  }
  return n >= TOKENS.streakFrom ? n : 0;
}
