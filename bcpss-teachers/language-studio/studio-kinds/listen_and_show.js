// listen_and_show — hear a sentence, tap what it describes. Audio first (never autoplays); the text appears
// after the first listen. Wrong picks nudge; the "why" shows after the right pick. A hint button removes one choice.
// Listening Lab (payload.transcript === "toggle", payload.mode "choose" | "sort"): the words are shown from the start
// for WIDA levels 1-2 and hidden for levels 3-6, with a Show/Hide transcript button; a replay counter is shown.
// payload.prompt / groupLabel override the wording; the activity's derived.notice is shown as a draft note.
import { listeningLadderFlag } from "./_flags.js";
import { h, hintLadder } from "./_kit.js";
import { choiceStage, listenControls, startKind } from "./_audio.js";
import { listeningLadder, playCounter, transcriptToggle } from "./_listen.js";
import { retellLadderEnabled } from "../../../shared/bcpss/retell-ladder.mjs";
import { mountRetellLadder } from "./retell-ladder-view.js";

export default function mount(root, ctx) {
  const kit = startKind(root, ctx, "listen_and_show");
  const { items } = ctx.payload;
  const lab = ctx.payload.transcript === "toggle";
  // Flag "listening_ladder" (default off): disabled is identical to the pre-feature behavior —
  // the original binary show/hide transcriptToggle, not the 3-rung ladder.
  const ladderOn = listeningLadderFlag.isEnabled();
  let pos = 0;
  let missed = 0;
  // Which Listening Ladder rung (audio / keywords / transcript) each item's student needed, for
  // the Language Snapshot feature to read later. Device-local only, same as every other saved
  // activity state here — nothing here sends it anywhere. Only meaningful with the flag on.
  const rungsNeeded = ladderOn ? ctx.loadState()?.rungsNeeded || [] : [];

  const dots = kit.dots(items.length, "Progress");
  const stage = h("div", { class: "sl-stage" });

  /** Flag-gated: after the last item, retell it (own words, picture cues, add a detail, add a
   * reason) before the activity actually finishes. items[] carries no picture-cue field today,
   * so pictureCues is honestly empty here rather than invented. */
  function showRetellLadder(finishNow) {
    const continueBtn = h("button", { type: "button", class: "sl-btn", text: "Continue" });
    stage.replaceChildren(
      h("p", { class: "sl-prompt", text: "One more thing before you finish:" }),
      h("div", { class: "retell-ladder-host" }),
      continueBtn,
    );
    mountRetellLadder(stage.querySelector(".retell-ladder-host"), {
      unitId: ctx.unit.id,
      itemId: `listen_and_show:${ctx.activity?.title || ""}:${items.length - 1}`,
      pictureCues: [],
    });
    continueBtn.addEventListener("click", finishNow);
  }
  // Lab: a three-step hint ladder (a nudge, a way to think, a way to narrow down), never the answer itself.
  const hints = lab
    ? hintLadder(ctx, () => [
        "Press Listen again, or Listen slowly. Catch the key words.",
        ctx.payload.mode === "sort"
          ? "Say it in your own words. What is it about? Which group is about that?"
          : "Say the meaning in your own words. Which word means that?",
        "Cross off a choice that cannot be right. Then compare the ones that are left.",
      ])
    : null;
  root.append(h("div", { class: "sg-topbar" }, dots.el), ...(hints ? [hints] : []), stage);

  function show() {
    const it = items[pos];
    items.forEach((_, k) => dots.set(k, k < pos ? "ok" : k === pos ? "now" : ""));
    dots.label(`Sentence ${pos + 1} of ${items.length}`);
    let heard = false;
    hints?.reset();
    const plays = lab ? playCounter() : null;
    const caption = h("p", { class: "sl-caption", id: "slCaption", hidden: true, text: it.say });
    const listen = listenControls(it.say, caption, {
      label: "sentence",
      onHeard: () => {
        heard = true;
        if (!lab) caption.hidden = false;
      },
      onPlay: plays?.set,
    });
    // Lab: the ladder owns the caption (audio only -> key words -> full transcript, by level);
    // with no speech on the device the words are always shown (the ladder starts at its top rung).
    // Flag off: the original binary transcriptToggle, exactly as it rendered before this feature.
    const transcript = lab
      ? ladderOn
        ? listeningLadder({ text: it.say, level: ctx.level, available: listen.available, caption })
        : transcriptToggle({ text: it.say, level: ctx.level, available: listen.available, caption })
      : null;
    const prompt = h("h3", {
      class: "sl-prompt",
      tabindex: "-1",
      "data-focus": "",
      text: ctx.payload.prompt || "Listen. Then tap what the sentence is about.",
    });
    const choice = choiceStage(kit, {
      options: it.options,
      answer: it.answer,
      why: it.why,
      hint: !lab,
      label: lab ? ctx.payload.groupLabel || "Choices" : "What is the sentence about?",
      retry: "Not this one yet. Listen again, slowly if you like, then try another choice.",
      gate: () => (heard ? "" : "Press Listen first, then choose."),
      nextLabel: pos + 1 >= items.length ? "Finish" : "Next",
      onNext: ({ wrong }) => {
        if (wrong) missed++;
        if (ladderOn && transcript) {
          rungsNeeded[pos] = transcript.rung();
          ctx.saveState({ rungsNeeded });
        }
        if (pos + 1 >= items.length) {
          const finishNow = () =>
            kit.finish(
              missed,
              items.length,
              `${items.length - missed} of ${items.length} right on the first try`,
            );
          if (retellLadderEnabled() && ctx.unit?.id) {
            return showRetellLadder(finishNow);
          }
          return finishNow();
        }
        pos++;
        show();
      },
    });
    const draft =
      lab && ctx.activity?.derived?.notice
        ? h("p", { class: "sl-note ll-draft", text: ctx.activity.derived.notice })
        : null;
    stage.replaceChildren(
      ...[
        h("p", {
          class: lab ? "sl-count ll-count" : "sl-count",
          text: `Sentence ${pos + 1} of ${items.length}`,
        }),
        prompt,
        listen.el,
        plays?.el,
        transcript ? transcript.el : caption,
        choice.el,
        draft,
      ].filter(Boolean),
    );
    prompt.focus({ preventScroll: true });
  }

  show();
  return () => kit.destroy();
}
