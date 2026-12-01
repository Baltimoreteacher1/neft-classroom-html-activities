// Listening Lab controls shared by dictogloss and listen_and_show: replay counter, speed choice, transcript toggle.
// Not a kind itself. On-device speech only; nothing here keeps time or shows a clock.
import { h } from "../studio-core.js";

/** The words are shown from the start for WIDA levels 1-2 and hidden (one tap to show) for levels 3-6. */
export const transcriptDefault = (level) => level === "l1_2";

/** "Not played yet" / "Played 1 time" / "Played 3 times". Call set(n) after every listen. */
export function playCounter(n = 0) {
  const el = h("p", { class: "ll-plays", "data-key": "plays", "aria-live": "polite" });
  const set = (count) => {
    el.dataset.count = String(count);
    el.textContent = count ? `Played ${count} ${count === 1 ? "time" : "times"}` : "Not played yet";
  };
  set(n);
  return { el, set };
}

/**
 * Show / hide the words. `available` false (no speech on this device) forces the words on and removes the toggle,
 * so a student is never left with nothing to read. Returns { el, caption, visible() }; put `caption` where the
 * words should appear (it is already inside `el`).
 */
export function transcriptToggle({ text, level, available = true, caption = null }) {
  const cap = caption || h("p", { class: "sl-caption", id: "slCaption", text });
  const on = { v: !available || transcriptDefault(level) };
  const btn = h("button", {
    type: "button",
    class: "st-btn st-btn--ghost sl-btn ll-transcript",
    "data-key": "transcript",
    "aria-pressed": String(on.v),
  });
  const paint = () => {
    cap.hidden = !on.v;
    btn.setAttribute("aria-pressed", String(on.v));
    btn.textContent = on.v ? "Hide transcript" : "Show transcript";
  };
  btn.addEventListener("click", () => {
    on.v = !on.v;
    paint();
  });
  paint();
  const note = available
    ? null
    : h("p", {
        class: "sl-note",
        text: "Audio is not available on this device. Read the words instead.",
      });
  return {
    el: h("div", { class: "ll-text" }, available ? btn : null, note, cap),
    caption: cap,
    visible: () => on.v,
  };
}

// Function words masked out at the "key words" rung, so the content words (what the sentence is
// actually about) stand out on their own. A small, deliberately plain stoplist — not NLP, no new
// dependency — so it is wrong on edge cases rather than silent; that is an acceptable trade for a
// support rung that still shows the real content words most of the time.
const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "and",
  "or",
  "but",
  "with",
  "as",
  "that",
  "this",
  "it",
  "by",
  "from",
  "into",
  "than",
  "then",
]);

/** The sentence with function words masked to "···", so the content words stand out. */
export function keyWordsOf(text) {
  return String(text)
    .split(/(\s+)/)
    .map((tok) => {
      if (/^\s+$/.test(tok) || !tok) return tok;
      const bare = tok.replace(/[.,!?;:]+$/, "");
      const trailing = tok.slice(bare.length);
      return bare && STOPWORDS.has(bare.toLowerCase()) ? `···${trailing}` : tok;
    })
    .join("");
}

const LADDER_RUNGS = ["audio", "keywords", "transcript"];

/**
 * Listening Ladder: three passes on the SAME sentence — audio only, then audio with key words
 * (function words masked), then the full transcript — the student taps "More support" to go up a
 * rung, never down. `rung()` returns the HIGHEST rung this student reached for this item, meant to
 * be read once the student moves on and saved by the caller (the Language Snapshot feature reads
 * this later; nothing here sends it anywhere). A device with no speech, or a Starter (l1_2)
 * student, starts at the transcript rung outright — the ladder exists to delay support, not to
 * take away the words from a student who is read to by a partner or needs them from the start.
 */
export function listeningLadder({ text, level, available = true, caption = null }) {
  const cap = caption || h("p", { class: "sl-caption", id: "slCaption", text });
  let rung = !available || transcriptDefault(level) ? 2 : 0;
  let maxRung = rung;
  const more = h("button", {
    type: "button",
    class: "st-btn st-btn--ghost sl-btn ll-ladder",
    "data-key": "ladder-more",
  });
  const paint = () => {
    cap.hidden = rung === 0;
    cap.textContent = rung === 1 ? keyWordsOf(text) : text;
    more.hidden = rung >= 2;
    more.textContent = rung === 0 ? "Show key words" : "Show all the words";
  };
  more.addEventListener("click", () => {
    rung = Math.min(2, rung + 1);
    maxRung = Math.max(maxRung, rung);
    paint();
  });
  paint();
  const note = available
    ? null
    : h("p", {
        class: "sl-note",
        text: "Audio is not available on this device. Read the words instead.",
      });
  return {
    el: h("div", { class: "ll-text" }, available ? more : null, note, cap),
    caption: cap,
    rung: () => LADDER_RUNGS[maxRung],
  };
}

/** Slow / Natural speed choice. Auto (nothing pressed) means slow the first time, then natural. */
export function speedControl(slowRate, naturalRate) {
  let mode = "auto";
  const mk = (id, label) =>
    h("button", {
      type: "button",
      class: "st-btn st-btn--ghost st-btn--sm ll-speed__btn",
      "data-key": `speed-${id}`,
      "aria-pressed": "false",
      text: label,
    });
  const slow = mk("slow", "Slow");
  const natural = mk("natural", "Natural");
  const paint = () => {
    slow.setAttribute("aria-pressed", String(mode === "slow"));
    natural.setAttribute("aria-pressed", String(mode === "natural"));
  };
  const pick = (m) => () => {
    mode = mode === m ? "auto" : m;
    paint();
  };
  slow.addEventListener("click", pick("slow"));
  natural.addEventListener("click", pick("natural"));
  const el = h(
    "div",
    { class: "ll-speed", role: "group", "aria-label": "Speaking speed" },
    h("span", { class: "ll-speed__label", text: "Speed" }),
    slow,
    natural,
  );
  return {
    el,
    mode: () => mode,
    rate: (timesHeard) =>
      mode === "slow"
        ? slowRate
        : mode === "natural"
          ? naturalRate
          : timesHeard === 0
            ? slowRate
            : naturalRate,
  };
}
