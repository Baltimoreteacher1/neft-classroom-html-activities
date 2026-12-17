// secret_word — one partner sees a word and describes it without saying it; the other finds it on the board.
// The clue-giver needs language to win, and every play deals a new order. No clock, no score against anyone.
// Playing alone: the page reads the meaning, and the player finds the word and says a sentence.
import { h } from "./_kit.js";
import { iconNode, listenControls, slBtn, startKind } from "./_audio.js";

const ROUNDS = 4;

export default function mount(root, ctx) {
  const kit = startKind(root, ctx, "secret_word");
  const { words, starters } = ctx.payload;
  const played = Number(ctx.loadState?.()?.played) || 0;
  ctx.saveState?.({ played: played + 1 });
  const deck = ctx
    .shuffle(words, `${kit.seed}:deck:${played}`)
    .slice(0, Math.min(ROUNDS, words.length));
  const board = ctx.shuffle(words, `${kit.seed}:board:${played}`);
  let pos = 0;
  let guesses = 0;
  let out = new Set();
  let solo = false;

  const dots = kit.dots(deck.length, "Secret words");
  const stage = h("div", { class: "sl-stage lg-secret" });
  root.append(h("div", { class: "sg-topbar" }, dots.el), stage);
  const giver = () => (pos % 2 === 0 ? "Partner 1" : "Partner 2");
  const finder = () => (pos % 2 === 0 ? "Partner 2" : "Partner 1");
  const paint = (...nodes) => {
    deck.forEach((_, k) => dots.set(k, k < pos ? "ok" : k === pos ? "now" : ""));
    dots.label(`Secret word ${Math.min(pos + 1, deck.length)} of ${deck.length}`);
    stage.replaceChildren(
      h("p", { class: "sl-count", text: `Secret word ${pos + 1} of ${deck.length}` }),
      ...nodes.filter(Boolean),
    );
    stage.querySelector("[data-focus]")?.focus({ preventScroll: true });
  };
  const title = (text) =>
    h("h3", { class: "sl-prompt", tabindex: "-1", "data-focus": "", text });

  function ready() {
    out = new Set();
    if (solo) return findIt();
    paint(
      title(`${giver()}, take the screen. ${finder()}, look away.`),
      h("div", { class: "lg-envelope", "aria-hidden": "true" }, h("span", { text: "?" })),
      h(
        "div",
        { class: "sg-actions" },
        slBtn("Open the secret word", { primary: true, key: "open", onclick: showSecret }),
        pos === 0
          ? slBtn("I am playing alone", {
              ghost: true,
              key: "solo",
              onclick: () => {
                solo = true;
                ready();
              },
            })
          : null,
      ),
    );
  }

  function showSecret() {
    const w = deck[pos];
    paint(
      title("Describe it. Do not say the word!"),
      h(
        "div",
        { class: "lg-secretcard" },
        iconNode(w.icon, "lg-secretcard__pic"),
        h("strong", { class: "lg-secretcard__term", text: w.term }),
        h("span", { class: "lg-secretcard__def", text: w.def }),
      ),
      h("p", { class: "sl-ask", text: "Start your clue like this:" }),
      h("ul", { class: "lg-starters" }, ...starters.map((s) => h("li", { text: s }))),
      h(
        "div",
        { class: "sg-actions" },
        slBtn(`Hide it. ${finder()} is ready`, { primary: true, key: "hide", onclick: findIt }),
      ),
    );
  }

  function findIt() {
    const w = deck[pos];
    const fb = kit.feedback(
      solo ? "Listen to the meaning. Then tap the word." : "Listen to your partner. Ask a question. Then tap the word.",
    );
    const caption = h("p", { class: "sl-caption", text: w.def });
    const cards = board.map((b) => {
      const btn = h(
        "button",
        { type: "button", class: "lg-wordcard", "data-key": `w-${b.term}` },
        iconNode(b.icon, "lg-wordcard__pic"),
        h("span", { text: b.term }),
      );
      const mark = () => {
        btn.classList.toggle("is-out", out.has(b.term));
        btn.setAttribute("aria-disabled", String(out.has(b.term)));
        btn.setAttribute("aria-label", out.has(b.term) ? `${b.term}, not this one` : b.term);
      };
      mark();
      btn.addEventListener("click", () => {
        if (out.has(b.term)) return;
        guesses++;
        if (b.term === w.term) return found(w);
        out.add(b.term);
        mark();
        kit.fx(btn, "sg-shake");
        fb.set(
          solo
            ? `Not “${b.term}.” Listen to the meaning again.`
            : `Not “${b.term}.” Ask your partner for one more clue.`,
          "no",
        );
      });
      return btn;
    });
    paint(
      title(solo ? "Which word is it?" : `${finder()}, find the secret word`),
      solo ? listenControls(w.def, caption, { label: "meaning" }).el : null,
      solo ? caption : null,
      h("div", { class: "lg-board", role: "group", "aria-label": "Word cards" }, ...cards),
      fb.el,
      solo
        ? null
        : h(
            "div",
            { class: "sg-actions" },
            slBtn(`${giver()} needs to see it again`, { ghost: true, key: "again", onclick: showSecret }),
          ),
    );
  }

  function found(w) {
    const last = pos + 1 >= deck.length;
    const card = h(
      "div",
      { class: "lg-secretcard is-found" },
      iconNode(w.icon, "lg-secretcard__pic"),
      h("strong", { class: "lg-secretcard__term", text: w.term }),
      w.example ? h("span", { class: "lg-secretcard__def", text: w.example }) : null,
    );
    paint(
      title(`Found it: ${w.term}!`),
      card,
      h("p", {
        class: "sl-ask",
        text: solo
          ? `Say your own sentence with “${w.term}.”`
          : `${finder()}, which clue helped you most? Say “I knew it was ${w.term} because ___.”`,
      }),
      h(
        "div",
        { class: "sg-actions" },
        slBtn(last ? "Finish" : "Next secret word", {
          primary: true,
          key: "next",
          onclick: () => {
            if (last)
              return kit.finishOpen(
                guesses <= deck.length + 2 ? 3 : 2,
                `You found ${deck.length} secret words in ${guesses} guesses. Play again for a new mix.`,
              );
            pos++;
            ready();
          },
        }),
      ),
    );
    kit.fx(card, "sg-pop");
    ctx.announce(`Found it: ${w.term}.`);
  }

  ready();
  return () => kit.destroy();
}
