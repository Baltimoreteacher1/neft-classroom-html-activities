// picture_reveal — a picture hides under nine tiles. Each clue the player hears opens three more. Guess at any time;
// a miss opens the next clue. The text of a clue shows after the first listen. No clock.
import { h } from "./_kit.js";
import { emojiOf, listenControls, slBtn, startKind } from "./_audio.js";

const TILES = 9;
const PER_CLUE = 3;
const spoken = (t) => t.replace(/_{2,}/g, "blank");

export default function mount(root, ctx) {
  const kit = startKind(root, ctx, "picture_reveal");
  const { rounds } = ctx.payload;
  const bank = [...new Set([...rounds.map((r) => r.term), ...(ctx.payload.extra || [])])].sort((a, b) =>
    a.localeCompare(b),
  );
  let pos = 0;
  let missed = 0;
  let retries = 0;
  const dots = kit.dots(rounds.length, "Pictures");
  const stage = h("div", { class: "sl-stage lg-reveal" });
  root.append(h("div", { class: "sg-topbar" }, dots.el), stage);

  function play() {
    const r = rounds[pos];
    const order = ctx.shuffle([...Array(TILES).keys()], `${kit.seed}:tiles:${pos}`);
    const wrong = new Set();
    let clue = 0;
    let solved = false;
    let heard = false;
    dots.label(`Picture ${pos + 1} of ${rounds.length}`);
    rounds.forEach((_, k) => dots.set(k, k < pos ? "ok" : k === pos ? "now" : ""));

    const tiles = Array.from({ length: TILES }, () => h("span", { class: "lg-tile" }));
    const picture = h(
      "div",
      { class: "lg-picture", role: "img" },
      h("span", { class: "lg-picture__art", "aria-hidden": "true", text: emojiOf(r.icon) || r.term[0].toUpperCase() }),
      h("span", { class: "lg-picture__tiles", "aria-hidden": "true" }, ...tiles),
    );
    const openTiles = (count) => {
      order.slice(0, count).forEach((t) => tiles[t].classList.add("is-open"));
      picture.setAttribute(
        "aria-label",
        count >= TILES ? `Picture for ${r.term}` : `Hidden picture. ${count} of ${TILES} tiles are open.`,
      );
    };
    const fb = kit.feedback("Press Listen. Each clue opens more of the picture.");
    const clues = h("ol", { class: "lg-clues" });
    const more = slBtn("Open another clue", {
      key: "more",
      onclick: () => {
        nextClue();
        fb.set(`Clue ${clue} is ready. Press Listen.`);
        clues.querySelector("li:last-child button")?.focus({ preventScroll: true });
      },
    });
    const choices = bank.map((term) => {
      const b = h("button", { type: "button", class: "st-chip sg-chip", "data-key": `t-${term}`, text: term });
      b.addEventListener("click", () => guess(term, b));
      return b;
    });
    const choiceBox = h("div", { class: "sg-bank", role: "group", "aria-label": "Which word is it?" }, ...choices);
    const actions = h("div", { class: "sg-actions" }, more);
    const extra = h("div", { class: "sl-extra" });

    function nextClue() {
      if (clue >= r.clues.length) return;
      const line = r.clues[clue];
      clue++;
      heard = false;
      const mine = clue;
      const caption = h("p", { class: "sl-caption", hidden: true, text: line });
      clues.append(
        h(
          "li",
          { class: "lg-clue" },
          h("b", { text: `Clue ${mine}` }),
          listenControls(spoken(line), null, {
            label: `clue ${mine}`,
            onHeard: () => {
              heard = true;
              caption.hidden = false;
              if (!solved) openTiles(Math.min(TILES - 1, mine * PER_CLUE));
            },
          }).el,
          caption,
        ),
      );
      more.hidden = clue >= r.clues.length;
    }

    function guess(term, btn) {
      if (solved || wrong.has(term)) return;
      if (!heard && clue === 1) return fb.set("Press Listen first. Then guess.", "hint");
      if (term !== r.term) {
        wrong.add(term);
        btn.classList.add("st-chip--no");
        btn.setAttribute("aria-disabled", "true");
        btn.setAttribute("aria-label", `${term}, not this one`);
        kit.fx(btn, "sg-shake");
        const had = clue;
        nextClue();
        fb.set(
          clue > had
            ? `Not “${term}.” Here is another clue. Press Listen.`
            : `Not “${term}.” Listen to the clues once more and try another word.`,
          "no",
        );
        return;
      }
      solved = true;
      if (wrong.size) missed++;
      retries += wrong.size;
      openTiles(TILES);
      picture.classList.add("is-solved");
      btn.classList.add("st-chip--ok");
      choiceBox.classList.add("is-locked");
      for (const c of choices) c.setAttribute("aria-disabled", "true");
      fb.set(`Yes! It is “${r.term}.” You used ${clue} ${clue === 1 ? "clue" : "clues"}.`, "ok");
      extra.append(
        h("p", { class: "sl-why" }, h("b", { text: "Say it: " }), r.say),
      );
      const next = slBtn(pos + 1 >= rounds.length ? "Finish" : "Next picture", {
        primary: true,
        key: "next",
        onclick: () => {
          if (++pos >= rounds.length) return kit.finishTries({ missed, total: rounds.length, retries });
          play();
        },
      });
      actions.replaceChildren(next);
      next.focus({ preventScroll: true });
    }

    const title = h("h3", {
      class: "sl-prompt",
      tabindex: "-1",
      "data-focus": "",
      text: "What is hiding? Listen, guess, and say why.",
    });
    stage.replaceChildren(
      h("p", { class: "sl-count", text: `Picture ${pos + 1} of ${rounds.length}` }),
      title,
      h("div", { class: "lg-reveal__row" }, picture, clues),
      fb.el,
      choiceBox,
      extra,
      actions,
    );
    openTiles(0);
    nextClue();
    title.focus({ preventScroll: true });
  }

  play();
  return () => kit.destroy();
}
