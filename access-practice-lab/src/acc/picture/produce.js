// Speaking and writing: "Talk About the Picture" and "Build It, Then Write It". Everything here is learning support the
// scaffold model switches on or off; the response itself (the recording, the written text) is unchanged, and nothing
// is ever put into a learner's writing unless they press a button to put it there.
import { h } from "../engine/dom.js";
import { cardElement } from "./scenes.js";

const STEPS = [
  ["READY", "Get ready"],
  ["PREPARING", "Think"],
  ["RECORDING", "Talk"],
  ["REVIEWING", "Listen back"],
  ["SUBMITTED", "Saved"],
];
const STEP_OF = {
  READY: 0,
  PREPARING: 1,
  RECORDING: 2,
  PROCESSING: 2,
  REVIEWING: 3,
  CONFIRMING: 3,
  SUBMITTED: 4,
};
const CONNECTORS = [
  "first",
  "then",
  "next",
  "after that",
  "finally",
  "in the end",
  "because",
  "so",
  "but",
  "when",
  "at first",
];

/** The question as a partner's speech bubble: the stem element itself moves into the bubble (no duplicate text). */
export function partnerBubble({ doc, box, item, speak }) {
  const stem = box.querySelector(".acc-stem");
  if (!stem) return;
  const hear = h(doc, "button", {
    type: "button",
    class: "acc-btn acc-btn-quiet acc-hear",
    "data-act": "hear-question",
    text: "Hear the question",
  });
  hear.addEventListener("click", () => speak?.(item.stem));
  const bubble = h(
    doc,
    "div",
    { class: "acc-bubble" },
    h(doc, "p", { class: "acc-partner-name", text: "Your partner asks" }),
  );
  const wrap = h(
    doc,
    "div",
    { class: "acc-partner" },
    h(doc, "div", { class: "acc-partner-face" }, cardElement(doc, "partner")),
    bubble,
  );
  stem.replaceWith(wrap);
  bubble.append(stem, hear);
}

/** Words you can use + a sentence starter. Writing: tapping a word or a starter adds it at the cursor (the learner's choice). */
export function helpers({ doc, item, spec, sc, write, speak, onOpen }) {
  const words = spec?.words || [];
  const frame = item.support?.frame;
  const showWords = words.length && sc.wordChips !== "none";
  // The frame itself lives in the support ladder ("Sentence starter"), so it is never shown twice. Helpers only turn it
  // into tap-to-add starter tiles for early-band writing.
  const starters = frame && sc.frame !== "none" && sc.sentenceBuilder && write ? starterTiles(frame) : [];
  const showFrame = starters.length > 0;
  if (!showWords && !showFrame) return null;
  const body = h(doc, "div", { class: "acc-helpers-body" });
  if (showWords) {
    const chips = words.map((w) => {
      const b = h(doc, "button", {
        type: "button",
        class: "acc-chip",
        "data-word": w,
        "data-i18n-skip": "",
        lang: "en",
        text: w,
      });
      b.setAttribute("aria-label", write ? `Add the words "${w}" to my writing` : `Hear "${w}"`);
      b.addEventListener("click", () => (write ? write(w) : speak?.(w)));
      return b;
    });
    body.append(
      h(doc, "p", { class: "acc-helpers-title", text: "Words you can use" }),
      h(doc, "div", { class: "acc-chips" }, ...chips),
    );
  }
  if (showFrame) {
    body.append(
      h(doc, "p", {
        class: "acc-helpers-title",
        text: "Build a sentence: tap a starter",
      }),
    );
      body.append(
        h(
          doc,
          "div",
          { class: "acc-chips acc-starters" },
          ...starters.map((t) => {
            const b = h(doc, "button", {
              type: "button",
              class: "acc-chip acc-starter",
              "data-i18n-skip": "",
              lang: "en",
              text: t,
            });
            b.setAttribute("aria-label", `Add "${t}" to my writing`);
            b.addEventListener("click", () => write(`${t} `));
            return b;
          }),
        ),
      );
  }
  const open = (showWords ? sc.wordChips : sc.frame) === "open";
  const det = h(
    doc,
    "details",
    { class: "acc-helpers" },
    h(doc, "summary", { text: "Helpers: words and sentence starters" }),
    body,
  );
  det.open = open;
  // Help is recorded when the learner USES it (opens a closed panel, taps a word or starter), never just because a
  // band shows it open: an early-band item can still be done on one's own.
  let settled = !open;
  det.addEventListener("toggle", () => {
    if (settled && det.open) onOpen?.();
    settled = true;
  });
  body.addEventListener("click", (e) => e.target.closest?.("button") && onOpen?.());
  return det;
}

/** Sentence starters from a frame: the words before each blank ("In the beginning,", "Then"). */
export function starterTiles(frame) {
  const out = [];
  for (const sentence of String(frame).split(/(?<=[.!?])\s+/)) {
    const head = sentence.split(/_{2,}/)[0].trim();
    if (head && head.split(/\s+/).length <= 6 && !out.includes(head)) out.push(head);
  }
  return out.slice(0, 6);
}

/** Recorder steps the learner can see: Get ready, Think, Talk, Listen back, Saved. Follows the recorder's real state. */
export function recorderSteps({ doc, speakEl }) {
  const ol = h(
    doc,
    "ol",
    { class: "acc-steps", "aria-label": "Recording steps" },
    ...STEPS.map(([, label], i) => h(doc, "li", { "data-step": String(i), text: label })),
  );
  const sync = () => {
    const at = STEP_OF[speakEl.dataset.state] ?? 0;
    for (const li of ol.children) {
      const i = Number(li.dataset.step);
      li.classList.toggle("is-done", i < at);
      li.toggleAttribute("aria-current", i === at);
      if (i === at) li.setAttribute("aria-current", "step");
    }
  };
  sync();
  const mo = new MutationObserver(sync);
  mo.observe(speakEl, { attributes: true, attributeFilter: ["data-state"] });
  speakEl.before(ol);
  return () => mo.disconnect();
}

/** After a recording exists: hear the item's example answer with its key words marked. Opening it is support. */
export function modelCompare({ doc, item, spec, speakEl, speak, onOpen }) {
  const model = item.support?.model;
  if (!model) return () => {};
  const card = h(doc, "div", { class: "acc-model", hidden: true });
  const btn = h(doc, "button", {
    type: "button",
    class: "acc-btn",
    "data-act": "model-compare",
    hidden: true,
    text: "Compare with an example",
  });
  btn.addEventListener("click", () => {
    onOpen?.();
    const keys = [...(spec?.words || []), ...CONNECTORS];
    const p = h(doc, "p", { class: "acc-model-text", "data-i18n-skip": "", lang: "en" });
    // Mark the key words in place: plain text with <strong> around each key word.
    const re = new RegExp(
      `\\b(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
      "gi",
    );
    let last = 0;
    for (const m of model.matchAll(re)) {
      p.append(doc.createTextNode(model.slice(last, m.index)), h(doc, "strong", { text: m[0] }));
      last = m.index + m[0].length;
    }
    p.append(doc.createTextNode(model.slice(last)));
    const hear = h(doc, "button", {
      type: "button",
      class: "acc-btn acc-btn-quiet",
      text: "Hear the example",
    });
    hear.addEventListener("click", () => speak?.(model));
    card.replaceChildren(
      h(doc, "p", { class: "acc-helpers-title", text: "An example answer" }),
      p,
      h(doc, "p", {
        class: "acc-hint",
        text: "The example is about a different topic. Listen for the bold words, then listen to your recording again.",
      }),
      hear,
    );
    card.hidden = false;
    btn.hidden = true;
    hear.focus();
  });
  const sync = () => {
    btn.hidden =
      !card.hidden || !["REVIEWING", "CONFIRMING", "SUBMITTED"].includes(speakEl.dataset.state);
  };
  sync();
  const mo = new MutationObserver(sync);
  mo.observe(speakEl, { attributes: true, attributeFilter: ["data-state"] });
  speakEl.after(btn, card);
  return () => mo.disconnect();
}

/** Who / what / where / when / why notes. Optional; saved with the session; each note gets a soft tick once its words show up in the writing. */
export function planStrip({ doc, item, tools, save, textarea }) {
  const plan = ((tools.plan ||= {})[item.id] ||= {});
  const slots = ["Who", "What", "Where", "When", "Why"].map((k) => {
    const id = `plan-${item.id}-${k}`;
    const input = h(doc, "input", {
      id,
      type: "text",
      class: "acc-plan-input",
      autocomplete: "off",
      lang: "en",
      "data-plan": k,
    });
    input.value = plan[k] || "";
    input.addEventListener("input", () => {
      plan[k] = input.value.slice(0, 120);
      save();
      paint();
    });
    return h(
      doc,
      "div",
      { class: "acc-plan-slot", "data-slot": k },
      h(doc, "label", { for: id, text: k }),
      input,
    );
  });
  const paint = () => {
    const text = (textarea?.value || "").toLowerCase();
    for (const slot of slots) {
      const note = (plan[slot.dataset.slot] || "").toLowerCase();
      const words = note.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
      slot.classList.toggle(
        "is-used",
        Boolean(words.length) && words.some((w) => text.includes(w)),
      );
    }
  };
  textarea?.addEventListener("input", paint);
  paint();
  const det = h(
    doc,
    "details",
    { class: "acc-plan" },
    h(doc, "summary", { text: "Plan first (optional)" }),
    h(doc, "p", {
      class: "acc-hint",
      text: "Write a few words for each. A tick appears when your writing uses them.",
    }),
    h(doc, "div", { class: "acc-plan-grid" }, ...slots),
  );
  det.open = Object.values(plan).some(Boolean);
  return det;
}

/** The item's own checklist, shown while writing or speaking instead of only after Check. Same saved ticks as before. */
export function checklist({ doc, item, tools, save }) {
  const list = item.constructed?.checklist || item.speaking?.checklist;
  if (!list) return null;
  const saved = new Set(((tools.selfCheck ||= {})[item.id] ||= []));
  return h(
    doc,
    "div",
    { class: "acc-mycheck" },
    h(doc, "p", { class: "acc-helpers-title", text: "My checklist" }),
    h(doc, "p", { class: "acc-hint", text: "Tick what is true about your response." }),
    h(
      doc,
      "ul",
      { class: "acc-checklist" },
      ...list.map((x, i) => {
        const box = h(doc, "input", { type: "checkbox", id: `mycheck-${item.id}-${i}` });
        box.checked = saved.has(i);
        box.addEventListener("change", () => {
          box.checked ? saved.add(i) : saved.delete(i);
          tools.selfCheck[item.id] = [...saved].sort((a, b) => a - b);
          save();
        });
        return h(
          doc,
          "li",
          {},
          h(doc, "label", { for: box.id }, box, h(doc, "span", { text: ` ${x}` })),
        );
      }),
    ),
  );
}

/** Adds text at the cursor of a textarea and tells the renderer, exactly as if the learner had typed it. */
export function insertAtCursor(textarea, text) {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const before = textarea.value.slice(0, start);
  const pad = before && !/\s$/.test(before) ? " " : "";
  textarea.setRangeText(`${pad}${text}`, start, end, "end");
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  textarea.focus();
}
