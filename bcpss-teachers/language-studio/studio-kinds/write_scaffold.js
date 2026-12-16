// write_scaffold: prompt, labeled boxes, word bank, self-check, read aloud, a model to compare with, copy and print.
// A payload may add a thinking path before the writing: `decide` (a first idea that can change), `evidence` (pick the
// facts that help and read why one does not) and `revise` (what to look at after the first draft). See _think.js.
// Writing is never graded here: the page checks only that each required part was started, and says so at the end.
import { draftStatus, labeledParts } from "../../../shared/bcpss/draft-check.js";
import { announce, copyText, h, tts, wordCount } from "../studio-core.js";
import { icon } from "../studio-icons.js";
import { checklist, insertAtCaret } from "../studio-ui.js";
import { hintLadder, stemOf } from "./_kit.js";
import { decideStep, evidenceStep, thinkingLines } from "./_think.js";

const EARLY = new Set(["K", "1", "2"]);
const REVISE = [
  "Is there one word you can make more exact?",
  "Did you give a reason, not only an answer?",
];

/** Frame help by level on the thinking path: the whole frame, its start, or only on request. */
function frameHelp(ctx, frame, id) {
  const whole = h("p", { class: "ws-box__frame", id }, frame);
  const thinking = Boolean(ctx.payload.decide);
  if (!thinking || ctx.level === "l1_2") return whole;
  const stem = ctx.level === "l3_4" ? stemOf(frame.replace(/\[[^\]]*\]/g, "___")) : "";
  const start = stem.split(/\s+/).length > 1 ? `${stem.replace(/[_\s]+$/, "")} …` : "";
  return h(
    "div",
    { class: "ws-box__help" },
    start ? h("p", { class: "ws-box__frame" }, start) : null,
    h("details", { class: "ws-frame" }, h("summary", null, "Show a sentence frame"), whole),
  );
}

export default function mount(root, ctx) {
  const p = ctx.payload;
  const saved = ctx.loadState() || {};
  // Older saves hold { parts, checks } only, and a lesson step may hold another activity's state: read defensively.
  const option = (i) => (p.decide?.options[i] ? i : undefined);
  const facts = (v) => (Array.isArray(v) ? v.filter((i) => p.evidence?.items[i]) : undefined);
  const state = {
    idea: option(saved.idea),
    firstIdea: option(saved.firstIdea),
    evidence: facts(saved.evidence),
    evidenceFirst: facts(saved.evidenceFirst),
    evidenceChecked: saved.evidenceChecked === true,
    parts: p.structure.map((_, i) => (typeof saved.parts?.[i] === "string" ? saved.parts[i] : "")),
    otherWay: p.structure.map((_, i) => saved.otherWay?.[i] === true),
    checks: Array.isArray(saved.checks) ? saved.checks : [],
    draft: Array.isArray(saved.draft) ? saved.draft : null,
  };
  const { parts, otherWay } = state;
  const save = () => ctx.saveState(state);
  const canTell = ctx.level === "l1_2" || EARLY.has(String(ctx.unit?.grade ?? ""));
  let focused = null;

  const boxes = p.structure.map((s, i) => {
    const area = h("textarea", {
      class: "ow-area",
      rows: "3",
      id: `ws-${i}`,
      "aria-describedby": `ws-f-${i}`,
    });
    area.value = parts[i];
    area.addEventListener("focus", () => {
      focused = area;
    });
    area.addEventListener("input", () => {
      parts[i] = area.value;
      save();
      refresh();
    });
    const tell = canTell ? h("input", { type: "checkbox", id: `ws-t-${i}` }) : null;
    if (tell) {
      tell.checked = otherWay[i];
      tell.addEventListener("change", () => {
        otherWay[i] = tell.checked;
        save();
        refresh();
      });
    }
    return {
      area,
      el: h(
        "div",
        { class: "ws-box" },
        h(
          "label",
          { for: area.id },
          h("span", { class: "ws-box__part" }, s.part),
          s.optional ? " (optional)" : null,
        ),
        frameHelp(ctx, s.frame, `ws-f-${i}`),
        area,
        tell
          ? h(
              "label",
              { class: "ws-tell", for: tell.id },
              tell,
              h("span", null, "I drew, said or wrote this part on paper (any language)"),
            )
          : null,
      ),
    };
  });
  focused = boxes[0].area;

  const count = h("span", { class: "ow-count" });
  const compare = h(
    "button",
    { type: "button", class: "st-btn", disabled: true },
    icon("eye", 18),
    "Compare with a model",
  );
  const model = h("section", { class: "ws-model", hidden: true, "aria-label": "Compare and revise" });
  const hint = h("p", { class: "ow-hint", id: "ws-missing", "aria-live": "polite" });
  const finish = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--primary st-btn--lg",
      disabled: true,
      "aria-describedby": "ws-missing",
    },
    "I'm done",
  );
  const total = () => parts.reduce((n, t) => n + wordCount(t), 0);
  const joined = () =>
    parts
      .map((t) => t.trim())
      .filter(Boolean)
      .join(" ");
  const list = checklist(p.checklist, {
    saved: state.checks,
    onChange: (s) => {
      state.checks = s;
      save();
    },
  });
  const status = () => draftStatus(p.structure, parts, otherWay);
  const revised = () => Boolean(state.draft) && state.draft.some((t, i) => t !== parts[i]);

  // Built from the task structure and word bank; the model stays closed until the student has a first draft.
  const hints = hintLadder(ctx, () => {
    const open = status().missing[0];
    const s = p.structure.find((x) => x.part === open) || p.structure[0];
    const used = joined().toLowerCase();
    const unused = p.word_bank.filter((w) => !used.includes(w.toLowerCase())).slice(0, 2);
    return [
      p.hints?.[0] ||
        `Your writing has ${p.structure.length} parts: ${p.structure.map((x) => x.part).join(", ")}. Read the task again before you start.`,
      p.hints?.[1] || `Next up: ${s.part}. Finish the frame in your own words: “${s.frame}”`,
      p.hints?.[2] ||
        (unused.length
          ? `Try using ${unused.map((w) => `“${w}”`).join(" and ")} from the word bank in your ${s.part}.`
          : "Read what you wrote out loud. Does each part say what its frame asks? Use the checklist to find what is missing."),
    ];
  });

  function paintModel() {
    const draft = labeledParts(p.structure, state.draft || []);
    model.replaceChildren(
      h(
        "div",
        { class: "ws-compare" },
        h(
          "div",
          null,
          h("h3", null, "Your first draft"),
          draft.length
            ? draft.map((x) => h("p", null, h("b", null, `${x.part}: `), x.text))
            : h("p", null, "You drew it or said it. Keep your paper next to you."),
        ),
        h(
          "div",
          null,
          h("h3", null, "One strong example"),
          h("p", null, p.model),
          h("p", { class: "ow-hint" }, "Yours can be different and still be right."),
        ),
      ),
      h("h3", null, "Now change one thing in your writing above"),
      h(
        "ul",
        { class: "ws-revise" },
        (p.revise || REVISE).map((q) => h("li", null, q)),
      ),
    );
    model.hidden = false;
  }

  function refresh() {
    const s = status();
    const n = total();
    count.textContent = `${s.done} of ${p.structure.length} parts started · ${n} word${n === 1 ? "" : "s"}`;
    compare.disabled = !s.complete && !state.draft;
    finish.disabled = !s.complete;
    const say = s.complete
      ? state.draft
        ? ""
        : "Every part is started. Compare with a model, then change one thing."
      : `Still to do: ${s.missing.join(", ")}. One clear sentence for each is enough.`;
    if (hint.textContent !== say) hint.textContent = say;
  }
  compare.addEventListener("click", () => {
    if (!state.draft) {
      state.draft = [...parts];
      save();
      announce("Your first draft is saved. Read the model, then change one thing.");
    }
    if (model.hidden) paintModel();
    else model.hidden = true;
    compare.lastChild.textContent = model.hidden ? "Compare with a model" : "Hide the model";
    refresh();
  });

  const bank = h(
    "div",
    { class: "ws-bank" },
    h("p", { class: "ig-label" }, "Word bank: tap to add"),
    h(
      "div",
      { class: "ow-chips" },
      p.word_bank.map((w) =>
        h(
          "button",
          { type: "button", class: "st-chip", onclick: () => insertAtCaret(focused, w) },
          w,
        ),
      ),
    ),
  );

  const readBtn = h(
    "button",
    { type: "button", class: "st-btn" },
    icon("speaker", 18),
    "Read aloud",
  );
  readBtn.addEventListener("click", async () => {
    if (!joined()) return announce("Write something first, then listen to it.");
    readBtn.disabled = true;
    await tts(joined(), { rate: 0.9 });
    readBtn.disabled = false;
  });
  const copyBtn = h("button", { type: "button", class: "st-btn" }, icon("book", 18), "Copy");
  copyBtn.addEventListener("click", async () =>
    announce(
      (await copyText(joined())) ? "Copied." : "Copy did not work. Select the text and copy it.",
    ),
  );
  const printBtn = h(
    "button",
    { type: "button", class: "st-btn" },
    icon("print", 18),
    "Print my writing",
  );
  printBtn.addEventListener("click", () => {
    const area = h(
      "div",
      { id: "stPrintArea" },
      h("h1", null, ctx.activity.title),
      h("p", null, h("b", null, ctx.activity.mission)),
      ...thinkingLines(p, state).map((x) => h("p", null, h("b", null, `${x.label}: `), x.text)),
      ...labeledParts(p.structure, parts).map((x) =>
        h("p", null, h("b", null, `${x.part}: `), x.text),
      ),
    );
    document.body.append(area);
    document.body.classList.add("st-print-writing");
    const cleanup = () => {
      document.body.classList.remove("st-print-writing");
      area.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  });

  finish.addEventListener("click", () => {
    const ticked = list.state().filter(Boolean).length;
    const did = !state.draft
      ? "You finished a first draft."
      : revised()
        ? "You wrote a draft, compared it with a model and changed it."
        : "You wrote a draft and compared it with a model.";
    ctx.done({
      stars: state.draft ? 3 : 2,
      open: true,
      detail: `${did} You checked ${ticked} of ${p.checklist.length} things yourself.`,
    });
  });

  const write = h(
    "div",
    { class: "ws-write" },
    h(
      "div",
      { class: "ws-grid" },
      h(
        "div",
        { class: "ws-main" },
        boxes.map((b) => b.el),
        h("div", { class: "ow-bar" }, count, readBtn, copyBtn, printBtn),
      ),
      h(
        "aside",
        { class: "ws-side" },
        bank,
        h(
          "div",
          { class: "ws-check st-card st-card--flat" },
          h("p", { class: "ig-label" }, "Check your own writing"),
          list.el,
        ),
      ),
    ),
    hints,
    h("div", { class: "ow-bar ws-end" }, compare, finish),
    hint,
    model,
  );
  // On the thinking path each step opens the next one, and stays open so an idea can change.
  const evidence = p.evidence ? evidenceStep(p.evidence, state, { save, open: () => showSteps() }) : null;
  const decide = p.decide ? decideStep(p.decide, state, { save, open: () => showSteps() }) : null;
  function showSteps() {
    if (evidence) evidence.hidden = Boolean(decide) && !Number.isInteger(state.idea);
    write.hidden = Boolean((evidence && !state.evidenceChecked) || (decide && !Number.isInteger(state.idea)));
    decide?.paint();
  }

  root.append(
    h(
      "div",
      { class: "ws" },
      h(
        "div",
        { class: "ws-prompt st-card st-card--flat" },
        h("span", { class: "sh-eyebrow" }, "Your task"),
        h("p", null, p.prompt),
      ),
      decide,
      evidence,
      write,
    ),
  );
  if (state.draft) {
    paintModel();
    compare.lastChild.textContent = "Hide the model";
  }
  refresh();
  showSteps();
}
