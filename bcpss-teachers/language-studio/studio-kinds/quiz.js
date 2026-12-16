// quiz — one question per screen. Wrong picks nudge (no answer given); the "why" teaches after the right pick.
// Missed questions come back in a short practice round. error_analysis.js reuses mountChoice().
import { feedbackFor } from "../../../shared/bcpss/choice-feedback.js";
import { figureNode } from "../../../shared/bcpss/lesson-figures.js";
import { createKit, h, withFocus } from "./_kit.js";

const LETTERS = ["A", "B", "C", "D"];

/**
 * opts: { kind, items: [{ options, answer, why }], prompt(item) -> Node, after(item) -> Node|null, word: "question"|"sentence",
 *   hintSteps(item) -> [three strings built from that item, never its answer] }
 */
export function mountChoice(root, ctx, opts) {
  const kit = createKit(root, ctx, opts.kind);
  const { items } = opts;
  const noun = opts.noun || "question";
  const missedFirst = new Set();
  let round = 1;
  let queue = items.map((_, i) => i);
  let pos = 0;
  let retries = 0;
  let opt = []; // [{ text, ok, k }] for the current question; k = the authored option index
  let chosenWrong = new Set();
  let solved = false;
  let wrongHere = 0;

  // Item-specific and answer-safe: built from the item on screen, restarted for every question.
  const hints = kit.hints(() => opts.hintSteps(items[queue[pos]]));
  const dots = kit.dots(items.length, "Progress");
  const banner = h("p", { class: "sg-round", hidden: true });
  const stage = h("div", { class: "sg-q" });
  const fb = kit.feedback();

  function start() {
    const i = queue[pos];
    const it = items[i];
    const base = it.options.map((text, k) => ({ text, ok: k === it.answer, k }));
    opt = round === 1 ? base : ctx.shuffle(base, `${kit.seed}:${i}:r${round}`);
    chosenWrong = new Set();
    solved = false;
    wrongHere = 0;
    hints.reset();
    queue.forEach((_, k) =>
      dots.set(
        k,
        k < pos
          ? missedFirst.has(queue[k]) && round === 1
            ? "miss"
            : "ok"
          : k === pos
            ? "now"
            : "",
      ),
    );
    dots.label(`${noun[0].toUpperCase()}${noun.slice(1)} ${pos + 1} of ${queue.length}`);
    fb.set("");
    render();
    stage.querySelector(".sg-q__prompt")?.focus({ preventScroll: true });
  }

  function choose(k) {
    if (solved || chosenWrong.has(k)) return;
    const i = queue[pos];
    if (opt[k].ok) {
      solved = true;
      if (wrongHere === 0 && round === 1) fb.set("Yes! That is right.", "ok");
      else fb.set("You got it. Read why below.", "ok");
      queue.forEach((_, q) =>
        dots.set(
          q,
          q < pos
            ? missedFirst.has(queue[q]) && round === 1
              ? "miss"
              : "ok"
            : q === pos
              ? "ok"
              : "",
        ),
      );
      render();
      kit.fx(stage.querySelector(".is-ok"), "sg-pop");
      return;
    }
    chosenWrong.add(k);
    wrongHere++;
    retries++;
    if (round === 1) missedFirst.add(i);
    render();
    kit.fx(stage.querySelector(`[data-k="${k}"]`), "sg-shake");
    fb.set(
      feedbackFor(items[i], opt[k].k) ||
        (wrongHere >= kit.hintAfter + 1
          ? "Not that one either. Slow down and read every choice."
          : "Not quite. Read the question again, then try another choice."),
      "no",
    );
  }

  function advance() {
    if (pos + 1 < queue.length) {
      pos++;
      start();
      return;
    }
    if (round === 1 && missedFirst.size) {
      round = 2;
      queue = items.map((_, i) => i).filter((i) => missedFirst.has(i));
      pos = 0;
      dots.resize(queue.length);
      banner.hidden = false;
      banner.textContent = `Practice round: try the ${queue.length === 1 ? `${noun} you missed` : `${queue.length} ${noun}s you missed`} again.`;
      ctx.announce(banner.textContent);
      start();
      return;
    }
    kit.finishTries({ missed: missedFirst.size, total: items.length, retries });
  }

  function render() {
    withFocus(root, () => {
      const i = queue[pos];
      const it = items[i];
      const list = h(
        "div",
        { class: "sg-options", role: "group", "aria-labelledby": "sgQPrompt" },
        ...opt.map((o, k) => {
          const bad = chosenWrong.has(k);
          const good = solved && o.ok;
          const b = h(
            "button",
            {
              type: "button",
              class: `sg-option${good ? " is-ok" : ""}${bad ? " is-no" : ""}`,
              "data-k": String(k),
              "data-key": `o${k}`,
              "aria-disabled": bad || solved ? "true" : null,
              "aria-label": `${LETTERS[k]}. ${o.text}${good ? ". Correct." : bad ? ". Not this one." : ""}`,
            },
            h("span", {
              class: "sg-option__letter",
              "aria-hidden": "true",
              text: good ? "✓" : bad ? "✕" : LETTERS[k],
            }),
            h("span", { class: "sg-option__text", text: o.text }),
          );
          b.addEventListener("click", () => choose(k));
          return b;
        }),
      );
      const prompt = opts.prompt(it);
      prompt.id = "sgQPrompt";
      prompt.tabIndex = -1;
      prompt.classList.add("sg-q__prompt");
      const extra = solved
        ? h(
            "div",
            { class: "sg-why" },
            opts.after?.(it),
            h("p", { class: "sg-why__text" }, h("b", { text: "Why: " }), it.why),
          )
        : null;
      const next = solved
        ? h("button", {
            type: "button",
            class: "st-btn st-btn--primary st-btn--lg",
            "data-key": "next",
            text: pos + 1 >= queue.length && !(round === 1 && missedFirst.size) ? "Finish" : "Next",
          })
        : null;
      next?.addEventListener("click", advance);
      stage.replaceChildren(...[
        prompt,
        figureNode(it.figure),
        list,
        fb.el,
        extra,
        next ? h("div", { class: "sg-actions" }, next) : null,
      ].filter(Boolean));
      if (next && document.activeElement === document.body) next.focus({ preventScroll: true });
    });
  }

  root.append(h("div", { class: "sg-topbar" }, dots.el), banner, stage, hints);
  start();
  return () => kit.destroy();
}

const norm = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// Five-letter stems, so "counted" in a frame matches the answer "Count".
const stems = (s) =>
  norm(s)
    .split(" ")
    .filter(Boolean)
    .map((w) => (w.length > 4 ? w.slice(0, 5) : w));

/** The unit's sentence frame, unless it contains the correct answer of any question here (it is unit-wide, not item-wide). */
function safeFrame(ctx) {
  const frame = ctx.studio?.frames?.[ctx.level]?.[0] || "The answer is ___ because ___.";
  const inFrame = stems(frame);
  const spoils = ctx.payload.items.some((it) => {
    const answer = stems(it.options[it.answer]);
    return answer.length > 0 && answer.every((w) => inFrame.includes(w));
  });
  return spoils ? null : frame;
}

export default function mount(root, ctx) {
  return mountChoice(root, ctx, {
    kind: "quiz",
    items: ctx.payload.items,
    noun: "question",
    prompt: (it) => h("h3", { class: "sg-q__text", text: it.q }),
    hintSteps: (it) => {
      const frame = safeFrame(ctx);
      return [
        `Read the question again: “${it.q}” What is it asking you to do?`,
        `There are ${it.options.length} choices. Say the question and one choice together as a sentence. Does it make sense?${frame ? ` Try a frame: “${frame}”` : ""}`,
        "Cross out each choice that does not fit. If two are left, read the question once more for a clue word.",
      ];
    },
  });
}
