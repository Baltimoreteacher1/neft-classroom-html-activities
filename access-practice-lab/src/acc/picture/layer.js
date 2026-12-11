// Picture layer for the assessment simulator. The canvas calls these hooks (engine/canvas.js `deps.picture`); every
// decision about WHAT to show comes from the scaffold model (scaffold.js) and the picture map (pictures.js), so the
// same item works in learning mode and test simulation without forking content. Nothing here scores an item.
import { h } from "../engine/dom.js";
import { markEvidence, mountGlosses, mountHotspots, scopeHolding } from "./lens.js";
import { glossesFor, itemSpec, stimulusSpec } from "./pictures.js";
import { chime, setSound, soundOn } from "./prefs.js";
import {
  checklist,
  helpers,
  insertAtCursor,
  modelCompare,
  partnerBubble,
  planStrip,
  recorderSteps,
} from "./produce.js";
import { adaptiveOffer, bandOf, scaffoldFor } from "./scaffold.js";
import { cardElement, sceneElement } from "./scenes.js";

const skillKey = (r) => `${r.domain}|${r.klu}|${r.context || "Social and Instructional"}`;

/**
 * @param {object} deps
 * @param {object} deps.map     content/assess/pictures.json
 * @param {object} deps.speech  the lab's speech module ({ speak, stop, canSpeak })
 * @param {Record<string, string>} [deps.advice]  skill key -> fadeAdvice().advice, from this learner's saved evidence
 */
export function createPictureLayer({ map, speech, advice = {} }) {
  const cleanups = new Set();
  const speak = (text) => {
    if (!speech?.canSpeak?.()) return;
    speech.stop?.();
    speech.speak?.(text, { lang: "en-US" });
  };
  const scaffold = (item, session) =>
    scaffoldFor({
      band: bandOf(item),
      mode: session.mode,
      fade: session.tools?.fade?.[item.id] || 0,
    });
  /** Records help. `shared` help (word help, picture names) belongs to the stimulus, so it counts for every item on it. */
  const help = (session, item, kind, shared = false) => {
    if (session.mode !== "formative" || !session.noteHelp?.(item.id, kind, { stimulus: shared ? item.stimulus : null })) return;
    session.onToolsChange?.();
  };

  function figureFor(doc, spec, { item, session, sc }) {
    if (spec.panels) {
      const label = spec.panelLabel || "Picture";
      return h(
        doc,
        "ol",
        // The prompt already describes every panel in words ("Scene 1: ..."), so the strip is hidden from screen readers
        // instead of being read twice.
        { class: "acc-panels acc-pic-ui", "aria-hidden": "true" },
        ...spec.panels.map((id, i) =>
          h(
            doc,
            "li",
            { class: "acc-panel" },
            cardElement(doc, id),
            h(doc, "span", { class: "acc-panel-num", text: `${label} ${i + 1}` }),
          ),
        ),
      );
    }
    const sceneEl = sceneElement(doc, spec.scene);
    const fig = h(
      doc,
      "figure",
      { class: `acc-figure acc-scene-figure acc-pic-ui${spec.after ? " is-inline" : ""}` },
      sceneEl,
    );
    if (spec.caption)
      fig.append(h(doc, "figcaption", { "data-i18n-skip": "", lang: "en", text: spec.caption }));
    if (sc.sceneHotspots)
      mountHotspots({
        doc,
        figure: fig,
        sceneEl,
        sceneId: spec.scene,
        speak,
        onOpen: () => help(session, item, "picture-names", true),
      });
    return fig;
  }

  return {
    /** Pictures in the passage pane: a scene at the top, an inline figure after a paragraph, or a numbered strip. */
    stimulus({ stim, item, scroll, session }) {
      const doc = scroll.ownerDocument;
      const sc = scaffold(item, session);
      const spec = stimulusSpec(map, session.set.id, stim.id);
      scroll.classList.add(`acc-pic-${stim.kind}`);
      if (spec) {
        const fig = figureFor(doc, spec, { item, session, sc });
        // A passage figure sits after its paragraph; other pictures lead the pane, under the title (after the player).
        // Listening: the player comes first (Play is the first thing to do), so the picture follows it in reading order.
        const anchor = spec.after
          ? scroll.querySelectorAll(".acc-para")[spec.after - 1]
          : scroll.querySelector(":scope > .acc-listen") || scroll.querySelector(".acc-stim-title");
        if (anchor) anchor.after(fig);
        else scroll.prepend(fig);
      }
      const gl =
        sc.glosses && stim.kind === "passage" ? glossesFor(map, session.set.id, stim.id) : null;
      if (gl)
        mountGlosses({
          doc,
          scroll,
          glosses: gl,
          speak,
          onOpen: () => help(session, item, "word-help", true),
        });
      for (const el of scroll.querySelectorAll(".acc-wordhelp, .acc-gloss-card, .acc-spots-wrap"))
        el.classList.add("acc-pic-ui");
    },

    /** Picture callbacks for the renderers, or null when this item has no pictures and no read-aloud. */
    artFor(item, session) {
      const spec = itemSpec(map, item.id);
      const sc = scaffold(item, session);
      const doc = globalThis.document;
      const pic = (part) => (id) => {
        const card = spec?.[part]?.[id];
        return card ? cardElement(doc, card) : null;
      };
      const optionsPictured = spec?.options && sc.optionPictures !== "none";
      const readAloud =
        sc.optionAudio && item.domain === "Listening" && item.options && speech?.canSpeak?.();
      if (!spec && !readAloud) return null;
      return {
        size: sc.optionPictures === "large" ? "large" : "small",
        option: optionsPictured ? pic("options") : null,
        step: pic("steps"),
        token: pic("tokens"),
        zone: pic("zones"),
        listen: readAloud
          ? (text, label) => {
              const b = h(doc, "button", {
                type: "button",
                class: "acc-btn acc-btn-quiet acc-hear-choice",
                "aria-label": `Hear ${label}`,
                text: "Hear",
              });
              b.addEventListener("click", () => {
                help(session, item, "choices-read-aloud");
                speak(text);
              });
              return b;
            }
          : null,
      };
    },

    /** Speaking partner, helpers, recorder steps, example compare; writing helpers, plan, checklist; the adaptive offer. */
    question({ item, box, handle, session, canvas }) {
      const doc = box.ownerDocument;
      const sc = scaffold(item, session);
      const spec = itemSpec(map, item.id);
      const save = () => canvas.save();
      const tools = session.tools;
      box.dataset.band = sc.band;
      if (spec?.partner) partnerBubble({ doc, box, item, speak });
      const place = (el) => el && handle.el.after(el);
      const extras = [];
      if (sc.learn) {
        const offer = adaptiveOffer(advice[skillKey(item)], {
          band: sc.band,
          fade: tools?.fade?.[item.id] || 0,
        });
        if (offer) {
          const note = h(
            doc,
            "div",
            { class: "acc-offer", role: "note" },
            h(doc, "p", { text: offer.text }),
          );
          if (offer.action) {
            const b = h(doc, "button", {
              type: "button",
              class: "acc-btn acc-btn-quiet",
              "data-act": "fewer-supports",
              text: offer.action,
            });
            b.addEventListener("click", () => {
              (tools.fade ||= {})[item.id] = 1;
              save();
              canvas.draw();
              canvas.focusQuestion();
            });
            note.append(b);
          }
          box.querySelector(".acc-instruction")?.after(note);
        }
      }
      if (item.type === "speaking-response") {
        const speakEl = handle.el.matches?.(".acc-speak")
          ? handle.el
          : handle.el.querySelector?.(".acc-speak");
        if (speakEl) cleanups.add(recorderSteps({ doc, speakEl }));
        if (sc.learn) {
          const speakHelpers = helpers({ doc, item, spec, sc, speak, onOpen: () => help(session, item, "helpers") });
          if (speakHelpers) handle.el.before(speakHelpers);
          if (sc.modelCompare && speakEl)
            cleanups.add(
              modelCompare({
                doc,
                item,
                spec,
                speakEl,
                speak,
                onOpen: () => help(session, item, "example"),
              }),
            );
          if (sc.checklistUpfront) extras.push(checklist({ doc, item, tools, save }));
        }
      }
      if (item.type === "constructed-response" && sc.learn) {
        const textarea = handle.el.querySelector?.(".acc-textarea");
        const write = textarea && !textarea.readOnly ? (t) => insertAtCursor(textarea, t) : null;
        // Writing keeps the box on the first screen: helpers wait closed at every band (one tap opens them).
        const helperEl = helpers({
          doc,
          item,
          spec,
          sc: { ...sc, wordChips: sc.wordChips === "open" ? "closed" : sc.wordChips },
          write,
          speak,
          onOpen: () => help(session, item, "helpers"),
        });
        if (helperEl) handle.el.before(helperEl);
        if (sc.planStrip) handle.el.before(planStrip({ doc, item, tools, save, textarea }));
        if (sc.checklistUpfront) extras.push(checklist({ doc, item, tools, save }));
      }
      for (const el of extras.filter(Boolean).reverse()) place(el);
    },

    /** Feedback that points at the evidence: the quote lights up after a right answer or the last try; after a miss
     *  with tries left, only the paragraph that holds it gets a soft outline. A right answer earns a soft chime. */
    feedback({ item, attempt, score, el, canvas }) {
      const session = canvas.session;
      const sc = scaffold(item, session);
      if (!sc.learn) return;
      const spec = itemSpec(map, item.id);
      const last = session.attemptList(item.id).length >= session.config.maxAttempts;
      // Celebrate only the check that just happened, never a redraw of an old one.
      if (score.status === "correct" && attempt === session.attemptList(item.id).at(-1) && session.now() - attempt.t < 3000) {
        el.classList.add("is-celebrating");
        queueMicrotask(() => {
          canvas.body?.querySelector?.(".acc-choice input:checked")?.closest(".acc-choice")?.classList.add("is-right");
          chime();
        });
      }
      if (!sc.evidenceLens || !spec?.evidence?.length || !canvas.stimScroll) return;
      const scroll = canvas.stimScroll;
      const transcript = scroll.querySelector(".acc-transcript");
      const scopes = [
        ...scroll.querySelectorAll(".acc-ptext, .acc-transcript p, .acc-prompt-text"),
      ];
      const doc = el.ownerDocument;
      if (score.status === "correct" || (score.status === "incorrect" && last)) {
        if (transcript) transcript.open = true;
        const mark = markEvidence(scopes, spec.evidence);
        if (mark)
          el.append(
            h(doc, "p", {
              class: "acc-evidence-note",
              text: transcript
                ? "The words that show the answer are highlighted in the transcript."
                : "The words that show the answer are highlighted in the passage.",
            }),
          );
        queueMicrotask(() => mark?.scrollIntoView?.({ block: "center", behavior: "smooth" }));
      } else if (score.status === "incorrect" && !transcript) {
        const scope = scopeHolding(scopes, spec.evidence);
        const para = scope?.closest(".acc-para");
        if (para) {
          para.classList.add("is-look-here");
          const n = para.querySelector(".acc-pnum")?.textContent;
          if (n)
            el.append(
              h(doc, "p", { class: "acc-evidence-note", text: `Look again at paragraph ${n}.` }),
            );
        }
      }
    },

    /** A sound switch inside the Tools panel. */
    tools(details) {
      const doc = details.ownerDocument;
      const b = h(doc, "button", {
        type: "button",
        class: "acc-btn acc-btn-quiet",
        "data-act": "sound",
        "aria-pressed": String(soundOn()),
        text: "Sound",
      });
      b.addEventListener("click", () => {
        setSound(!soundOn());
        b.setAttribute("aria-pressed", String(soundOn()));
      });
      details.append(h(doc, "div", { class: "acc-tools-extra" }, b));
    },

    /** Plain names for the support ladder (the tiers themselves, and what they open, are unchanged). */
    tierLabel(tier) {
      return { 1: "Hint", 2: "Sentence starter", 3: "See an example" }[tier] || null;
    },

    /** True when the question already shows the checklist, so the feedback does not repeat it. */
    checklistUpfront(item, session) {
      return Boolean((item.constructed?.checklist || item.speaking?.checklist) && session && scaffold(item, session).checklistUpfront);
    },

    destroy() {
      for (const c of cleanups) c?.();
      cleanups.clear();
    },
  };
}

/** Advice per skill from this learner's saved evidence (adapt/mastery.js fadeAdvice), read once when a set opens. */
export async function loadAdvice({ openStorage, fadeAdvice, timeoutMs = 1500 }) {
  const timeout = new Promise((resolve) => setTimeout(() => resolve({}), timeoutMs));
  return Promise.race([readAdvice({ openStorage, fadeAdvice }), timeout]);
}
async function readAdvice({ openStorage, fadeAdvice }) {
  try {
    const store = await openStorage();
    const learner = await store.learnerId();
    const rows = await store.progress.list({ learner });
    const by = new Map();
    for (const r of rows) (by.get(skillKey(r)) || by.set(skillKey(r), []).get(skillKey(r))).push(r);
    return Object.fromEntries([...by].map(([k, rs]) => [k, fadeAdvice(rs).advice]));
  } catch {
    return {};
  }
}
