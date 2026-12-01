// cloze — fill the gaps from the word bank (tap a word then a gap, tap a gap then a word, or drag). "Check" locks the right ones.
import { whyThatsTricky, wordReturnFlag } from "./_flags.js";
import { createKit, createPicker, enableDrag, h, withFocus } from "./_kit.js";
import { dayOf } from "../../../shared/learner/leitner.js";
import { dueCard, loadDeck, recordReview, saveDeck } from "../../../shared/bcpss/word-return.mjs";

export default function mount(root, ctx) {
  const kit = createKit(root, ctx, "cloze");
  const { text, answers, bank } = ctx.payload;
  const bankOrder = ctx.shuffle(
    bank.map((_, i) => i),
    `${kit.seed}:bank`,
  );
  const filled = answers.map(() => null); // blank -> bank index
  const locked = answers.map(() => false);
  const flagged = answers.map(() => false);
  const missesBy = answers.map(() => 0);
  let misses = 0;
  let finished = false;

  const fb = kit.feedback("Tap a word, then tap a gap. Or drag the word.");
  const meter = kit.meter(answers.length, "Gaps filled correctly");
  const story = h("p", { class: "sg-story" });
  const bankEl = h("div", { class: "sg-bank", role: "group", "aria-label": "Word bank" });
  const check = h("button", {
    type: "button",
    class: "st-btn st-btn--primary st-btn--lg",
    "data-key": "check",
    text: "Check my answers",
  });
  const actions = h("div", { class: "sg-actions" }, check);
  const blankEls = [];

  const picker = createPicker({
    place(chip, slot) {
      if (locked[slot] || finished) return;
      const old = filled.indexOf(chip);
      if (old >= 0) filled[old] = null;
      filled[slot] = chip;
      flagged[slot] = false;
      picker.active = null;
      const next = filled.findIndex((v, i) => v === null && !locked[i]);
      if (next >= 0 && picker.sel === null) picker.active = null;
    },
    remove(slot) {
      if (!locked[slot]) filled[slot] = null;
    },
    changed: render,
  });

  const parts = String(text).split(/\{(\d+)\}/);
  parts.forEach((part, k) => {
    if (k % 2 === 0) {
      story.append(part);
      return;
    }
    const n = Number(part) - 1;
    const b = h("button", {
      type: "button",
      class: "sg-blank",
      "data-key": `blank${n}`,
      "data-blank": String(n),
    });
    b.addEventListener("click", () => {
      if (!locked[n] && !finished) picker.slot(n, filled[n] !== null);
    });
    blankEls[n] = b;
    story.append(b);
  });

  // Word Return (flag "word_return", default off): record a review outcome for each gap's term
  // in the cross-unit on-device Leitner deck. Disabled is identical to the pre-feature behavior —
  // no deck is loaded or written at all.
  const recordWordReturn = (term, outcome) => {
    if (!wordReturnFlag.isEnabled()) return;
    const deck = loadDeck(globalThis.localStorage);
    const def = kit.vocabFor(term)?.def || "";
    saveDeck(
      globalThis.localStorage,
      recordReview(deck, { term, unitId: ctx.unit?.id || "", def }, outcome, dayOf(Date.now())),
    );
  };

  check.addEventListener("click", () => {
    if (finished) return;
    const wasLocked = locked.slice();
    const wrongNow = [];
    answers.forEach((a, i) => {
      if (locked[i]) return;
      if (bank[filled[i]] === a) locked[i] = true;
      else wrongNow.push(i);
    });
    answers.forEach((a, i) => {
      if (locked[i] && !wasLocked[i]) recordWordReturn(a, "hit");
    });
    wrongNow.forEach((i) => recordWordReturn(answers[i], "miss"));
    if (!wrongNow.length) {
      finished = true;
      render();
      kit.fx(story, "sg-pop");
      fb.set("Every gap fits. Read the whole story out loud!", "ok");
      showFinish();
      return;
    }
    wrongNow.forEach((i) => {
      misses++;
      missesBy[i]++;
      flagged[i] = true;
      filled[i] = null;
    });
    render();
    wrongNow.forEach((i) => kit.fx(blankEls[i], "sg-shake"));
    const hintI = wrongNow.find((i) => missesBy[i] >= kit.hintAfter);
    // Flag "why_thats_tricky" (default off): disabled is identical to the pre-feature behavior —
    // never look up a watchout, so the existing POS hint (or nothing) is the only possible hint.
    const watchout =
      hintI !== undefined && whyThatsTricky.isEnabled() ? kit.watchoutFor(answers[hintI]) : null;
    // Language Snapshot (Feature 8) reads this: which real, unit-specific misconceptions a
    // student actually hit. A no-op when Why That's Tricky is off (watchout is always null above).
    if (watchout?.friction_point) {
      const saved = ctx.loadState() || {};
      const misconceptions = [...(saved.misconceptions || []), watchout.friction_point];
      ctx.saveState({ ...saved, misconceptions });
    }
    const pos = hintI !== undefined && !watchout ? kit.vocabFor(answers[hintI])?.pos : "";
    if (whyThatsTricky.isEnabled() && hintI !== undefined && !watchout && !pos)
      console.debug(
        `[cloze] no targeted hint for gap ${hintI + 1} ("${answers[hintI]}"): no matching l1_watchouts friction point and no vocab part of speech on record for this unit.`,
      );
    const left = wrongNow.length;
    const hint = watchout
      ? ` Watch out: ${watchout.friction_point} ${watchout.quick_fix}`
      : pos
        ? ` Hint for gap ${hintI + 1}: it is a ${pos}.`
        : "";
    fb.set(
      `${left} ${left === 1 ? "gap needs" : "gaps need"} another look. Reread the sentence around ${left === 1 ? "it" : "them"}.${hint}`,
      "no",
    );
  });

  function showFinish() {
    const full = String(text).replace(/\{(\d+)\}/g, (_, n) => answers[Number(n) - 1]);
    const extras = bank.filter((w, i) => !filled.includes(i) && !answers.includes(w));
    const listen = kit.speakBtn(full, "Listen to the whole story");
    if (listen) {
      listen.className = "st-btn";
      listen.append(" Listen to the story");
      listen.addEventListener("click", () => kit.reading(story, full, 0.9));
    }
    const done = h("button", {
      type: "button",
      class: "st-btn st-btn--primary st-btn--lg",
      "data-key": "finish",
      text: "Finish",
    });
    done.addEventListener("click", () =>
      kit.finish(
        misses,
        answers.length,
        `${answers.length} gaps, ${misses} ${misses === 1 ? "retry" : "retries"}`,
      ),
    );
    actions.replaceChildren(...[listen, done].filter(Boolean));
    done.focus({ preventScroll: true });
    if (extras.length)
      bankEl.replaceChildren(
        h("p", { class: "sg-extras" }, `Words that did not fit: ${extras.join(", ")}.`),
      );
  }

  function render() {
    withFocus(root, () => {
      const nLocked = locked.filter(Boolean).length;
      meter.set(nLocked);
      answers.forEach((_, i) => {
        const b = blankEls[i];
        const chipText = filled[i] === null ? "" : bank[filled[i]];
        b.textContent = locked[i] ? `${chipText}` : chipText || String(i + 1);
        b.className = `sg-blank${locked[i] ? " is-locked" : ""}${chipText && !locked[i] ? " is-filled" : ""}${flagged[i] ? " is-no" : ""}${picker.active === i ? " is-active" : ""}${!chipText ? " is-empty" : ""}`;
        b.setAttribute("aria-disabled", String(locked[i]));
        b.setAttribute(
          "aria-label",
          locked[i]
            ? `Gap ${i + 1}: ${chipText}, correct`
            : chipText
              ? `Gap ${i + 1}: ${chipText}. Tap to take it out.`
              : `Gap ${i + 1}, empty${flagged[i] ? ", try another word" : ""}`,
        );
      });
      if (finished) return;
      bankEl.replaceChildren(
        ...bankOrder
          .filter((bi) => !filled.includes(bi))
          .map((bi) => {
            const w = bank[bi];
            const ico = ctx.vocabIcon(w);
            const chip = h(
              "button",
              {
                type: "button",
                class: "st-chip sg-chip",
                "data-key": `c${bi}`,
                "aria-pressed": String(picker.sel === bi),
              },
              ico ? h("span", { "aria-hidden": "true", text: ico }) : null,
              w,
            );
            chip.addEventListener("click", () => picker.chip(bi));
            enableDrag(chip, {
              targets: () => blankEls.filter((_, i) => !locked[i]),
              onDrop: (t) => picker.drop(bi, Number(t.dataset.blank)),
            });
            return chip;
          }),
      );
      check.disabled = !answers.every((_, i) => locked[i] || filled[i] !== null);
    });
  }

  const hints = kit.hints(() => {
    const i = Math.max(
      0,
      answers.findIndex((_, k) => !locked[k]),
    );
    const v = kit.vocabFor(answers[i]);
    const kindOfWord =
      {
        noun: "a word that names a thing or an idea",
        verb: "a word that names an action",
        adjective: "a word that describes something",
        adverb: "a word that tells how, when or where",
      }[v?.pos] || "a word from this unit";
    return [
      `Read the whole sentence around gap ${i + 1}, not just the gap.`,
      `Gap ${i + 1} needs ${kindOfWord}.`,
      "Say the sentence out loud with each bank word. Only one keeps the meaning.",
    ];
  });
  // Word Return: surface the single most-due card from ANY unit/grade before this activity's
  // own content, so review happens inside ordinary practice rather than a separate drill the
  // teacher has to assign. Off (or nothing due yet) renders nothing — identical to pre-feature.
  let wordReturnStrip = null;
  if (wordReturnFlag.isEnabled()) {
    const deck = loadDeck(globalThis.localStorage);
    const due = dueCard(deck, dayOf(Date.now()));
    if (due) {
      const note = h("p", { class: "sg-story", role: "status" });
      const respond = (outcome) => {
        saveDeck(globalThis.localStorage, recordReview(deck, due, outcome, dayOf(Date.now())));
        wordReturnStrip.remove();
      };
      const yes = h("button", { type: "button", class: "st-btn st-btn--sm", text: "I remember" });
      const no = h("button", {
        type: "button",
        class: "st-btn st-btn--ghost st-btn--sm",
        text: "Still learning",
      });
      yes.addEventListener("click", () => respond("hit"));
      no.addEventListener("click", () => respond("miss"));
      wordReturnStrip = h(
        "div",
        { class: "st-card sg-storycard", "aria-label": "Word Return" },
        h("p", { class: "sg-story" }, h("strong", null, "Word check: "), due.term),
        due.def ? note : null,
        h("div", { class: "sg-actions" }, yes, no),
      );
      if (due.def) note.textContent = due.def;
    }
  }
  root.append(
    ...[wordReturnStrip].filter(Boolean),
    h("div", { class: "sg-topbar" }, meter.el),
    hints,
    h("div", { class: "st-card sg-storycard" }, story),
    bankEl,
    actions,
  );
  render();
  kit.dock(fb.el);
  return () => kit.destroy();
}
