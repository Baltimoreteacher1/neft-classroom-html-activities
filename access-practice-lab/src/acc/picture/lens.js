// Evidence lens, word help and picture hotspots: the three ways the picture layer points at meaning in the stimulus.
// Text is only ever wrapped in place (split text nodes, wrap in <mark>/<span>), never rewritten, so screen readers,
// the highlighter's offsets and the passage text stay exactly the same.
import { h } from "../engine/dom.js";
import { objectsOf, spotlight } from "./scenes.js";

const textNodes = (root) => {
  const walker = root.ownerDocument.createTreeWalker(root, 4);
  const out = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n);
  return out;
};

/** Wraps characters [start, end) of `scope`'s text in elements made by `make()`. Returns the wrappers. */
function wrapRange(scope, start, end, make) {
  const made = [];
  let pos = 0;
  for (const node of textNodes(scope)) {
    const len = node.nodeValue.length;
    const from = Math.max(start, pos);
    const to = Math.min(end, pos + len);
    if (to > from) {
      let target = node;
      if (from > pos) target = target.splitText(from - pos);
      if (to - from < target.nodeValue.length) target.splitText(to - from);
      const el = make();
      target.parentNode.insertBefore(el, target);
      el.append(target);
      made.push(el);
    }
    pos += len;
  }
  return made;
}

/** Finds each quote in the scopes and marks it. Returns the first mark (to scroll to), or null. */
export function markEvidence(scopes, quotes, { soft = false } = {}) {
  let first = null;
  for (const q of quotes) {
    for (const scope of scopes) {
      const at = scope.textContent.indexOf(q);
      if (at < 0) continue;
      const doc = scope.ownerDocument;
      const marks = wrapRange(scope, at, at + q.length, () => {
        const m = doc.createElement("mark");
        m.className = `acc-evidence${soft ? " is-soft" : ""}`;
        m.dataset.accEvidence = "";
        return m;
      });
      first ||= marks[0] || null;
      break;
    }
  }
  return first;
}

/** The paragraph (or transcript) element holding a quote: the gentle "look here" after a miss. */
export function scopeHolding(scopes, quotes) {
  return scopes.find((s) => quotes.some((q) => s.textContent.includes(q))) || null;
}

/**
 * Tap-a-word help for a passage: the first time each glossed word appears it gets a dotted underline (pointer path),
 * and a "Word help" list holds a real button per word (keyboard and screen-reader path). Opening one calls onOpen.
 */
export function mountGlosses({ doc, scroll, glosses, speak, onOpen }) {
  const words = Object.keys(glosses);
  if (!words.length) return;
  const card = h(doc, "div", {
    class: "acc-gloss-card",
    role: "region",
    "aria-label": "Word help",
    "aria-live": "polite",
    hidden: true,
  });
  const show = (word, from) => {
    const g = glosses[word];
    onOpen?.(word);
    const es = h(doc, "p", {
      class: "acc-gloss-es",
      lang: "es",
      hidden: true,
      "data-i18n-skip": "",
      text: g.es,
    });
    const esBtn = h(doc, "button", {
      type: "button",
      class: "acc-btn acc-btn-quiet",
      "aria-expanded": "false",
      text: "Show in Spanish",
    });
    esBtn.addEventListener("click", () => {
      es.hidden = !es.hidden;
      esBtn.setAttribute("aria-expanded", String(!es.hidden));
    });
    const hear = h(doc, "button", {
      type: "button",
      class: "acc-btn acc-btn-quiet",
      text: "Hear it",
    });
    hear.addEventListener("click", () => speak?.(`${word}. ${g.def}`));
    const close = h(doc, "button", {
      type: "button",
      class: "acc-btn acc-btn-quiet",
      text: "Close",
    });
    close.addEventListener("click", () => {
      card.hidden = true;
      from?.focus?.();
    });
    card.replaceChildren(
      h(doc, "p", { class: "acc-gloss-word-title", "data-i18n-skip": "", lang: "en", text: word }),
      h(doc, "p", { class: "acc-gloss-def", "data-i18n-skip": "", lang: "en", text: g.def }),
      es,
      h(doc, "div", { class: "acc-gloss-actions" }, hear, esBtn, close),
    );
    card.hidden = false;
  };
  const spans = [...scroll.querySelectorAll(".acc-ptext")];
  for (const word of words) {
    const re = new RegExp(`(?<![\\p{L}])${word}(?![\\p{L}])`, "iu");
    for (const span of spans) {
      const m = re.exec(span.textContent);
      if (!m) continue;
      const [mark] = wrapRange(span, m.index, m.index + m[0].length, () => {
        const s = doc.createElement("span");
        s.className = "acc-gloss-word";
        s.dataset.gloss = word;
        return s;
      });
      mark?.addEventListener("click", () => show(word, null));
      break;
    }
  }
  const list = h(
    doc,
    "details",
    { class: "acc-wordhelp" },
    h(doc, "summary", { text: "Word help" }),
    h(
      doc,
      "div",
      { class: "acc-wordhelp-list" },
      ...words.map((w) => {
        const b = h(doc, "button", {
          type: "button",
          class: "acc-chip",
          "data-i18n-skip": "",
          lang: "en",
          text: w,
        });
        b.addEventListener("click", () => show(w, b));
        return b;
      }),
    ),
  );
  scroll.append(list, card);
}

/** "What's in the picture?": a button per named object; pressing one lights it up in the scene and says its name. */
export function mountHotspots({ doc, figure, sceneEl, sceneId, speak, onOpen }) {
  const objs = objectsOf(sceneId);
  if (!objs.length) return;
  const status = h(doc, "p", {
    class: "acc-visually-hidden",
    role: "status",
    "aria-live": "polite",
  });
  const pick = (o) => {
    spotlight(sceneEl, o.id);
    status.textContent = o.label;
    speak?.(o.label);
    onOpen?.();
    for (const b of list.querySelectorAll("[data-spot]"))
      b.setAttribute("aria-pressed", String(b.dataset.spot === o.id));
  };
  const list = h(
    doc,
    "div",
    { class: "acc-spots" },
    ...objs.map((o) => {
      const b = h(doc, "button", {
        type: "button",
        class: "acc-chip",
        "aria-pressed": "false",
        "data-spot": o.id,
        "data-i18n-skip": "",
        lang: "en",
        text: o.label,
      });
      b.addEventListener("click", () => pick(o));
      return b;
    }),
  );
  for (const g of sceneEl.querySelectorAll("[data-object]")) {
    const o = objs.find((x) => x.id === g.dataset.object);
    if (o) g.addEventListener("click", () => pick(o));
  }
  figure.append(
    h(
      doc,
      "details",
      { class: "acc-spots-wrap" },
      h(doc, "summary", { text: "What is in the picture?" }),
      list,
      status,
    ),
  );
}
