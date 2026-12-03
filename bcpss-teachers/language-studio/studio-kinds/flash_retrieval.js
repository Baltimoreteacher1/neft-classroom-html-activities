// flash_retrieval ("Word Flip") — every word in one vertical list. Tap a word to open a popup with a picture and a
// simple definition. "Quiz me" runs the spaced-retrieval check on the same cards: say the answer out loud, reveal it,
// then self-rate. "Not yet" cards come back once at the end of the pile. Nothing is scored.
import { closeWordPopup, termEntryFor, wordButton } from "../../../shared/bcpss/word-popup.js";
import { h } from "./_kit.js";
import { emojiOf, iconNode, slBtn, startKind } from "./_audio.js";

const WHICH_WORD = /^Which word means:\s*(.+?)\??\s*$/i;
const WHAT_IS = /^What (?:is|are) (?:a |an |the )?['"‘“]?(.+?)['"’”]?\?$/i;
const MEAN_TO = /^What does it mean to (.+?)\?$/i;
const WHAT_MEANS = /^What does (?:the word )?['"‘“]?(.+?)['"’”]? mean\?$/i;

/** One card -> what the word list and popup show. Newer cards carry `def` and `example`; cards already
 * seeded as prompt/answer pairs are read back: "Which word means: <def>?" -> the answer is the word,
 * "What is a <word>?" -> the answer is the meaning, any other question stands in for the word. */
export function wordOf(card) {
  const prompt = String(card.prompt || "").trim();
  const answer = String(card.answer || "").trim();
  const icon = emojiOf(card.icon);
  const example = card.example || "";
  if (card.def) return { term: answer, def: card.def, example, icon };
  const clue = prompt.match(WHICH_WORD);
  if (clue) return { term: answer, def: clue[1], example, icon };
  const named = prompt.match(WHAT_IS) || prompt.match(WHAT_MEANS);
  const action = prompt.match(MEAN_TO);
  return { term: named ? named[1] : action ? `to ${action[1]}` : prompt, def: answer, example, icon };
}

export default function mount(root, ctx) {
  const kit = startKind(root, ctx, "flash_retrieval");
  const { cards } = ctx.payload;
  const words = cards.map(wordOf);
  let alive = true;
  kit.onCleanup(() => {
    alive = false;
    closeWordPopup();
  });

  const dots = kit.dots(cards.length, "Card progress");
  const top = h("div", { class: "sg-topbar" });
  const stage = h("div", { class: "sl-stage" });
  root.append(top, stage);

  // ---------- word list ----------
  function showList() {
    top.replaceChildren();
    const heading = h("h3", {
      class: "sl-wordlist__title",
      tabindex: "-1",
      "data-focus": "",
      text: "Tap a word to see its picture and meaning.",
    });
    const list = h("ul", { class: "sl-wordlist" });
    words.forEach((w, k) => {
      const addIcon = (emoji) => row.prepend(h("span", { class: "sl-wordrow__icon", "aria-hidden": "true", text: emoji }));
      const row = wordButton({
        term: w.term,
        def: w.def,
        emoji: w.icon,
        example: w.example,
        className: "sl-wordrow",
        large: ctx.projector,
      });
      if (w.icon) addIcon(w.icon);
      row.dataset.key = `w${k}`;
      list.append(h("li", {}, row));
      // The shared picture map may know a better icon than the card does.
      if (!w.icon)
        termEntryFor(w.term).then((t) => {
          if (alive && t?.emoji) addIcon(t.emoji);
        });
    });
    const quiz = slBtn("Quiz me", { primary: true, key: "quiz", onclick: showQuiz });
    const done = slBtn("Done", {
      key: "done",
      onclick: () => kit.finish(0, cards.length, `You looked at ${cards.length} words`),
    });
    stage.replaceChildren(heading, list, h("div", { class: "sg-actions" }, quiz, done));
    ctx.announce(`${words.length} words. Tap a word to see its picture and meaning.`);
    heading.focus({ preventScroll: true });
  }

  // ---------- quiz (say it, flip it, rate it) ----------
  function showQuiz() {
    const queue = cards.map((_, i) => i);
    const again = new Set(); // cards already given a second look
    let pos = 0;
    top.replaceChildren(dots.el);

    const backToList = () =>
      slBtn("Back to the words", { ghost: true, key: "list", onclick: showList });

    function show() {
      const idx = queue[pos];
      const card = cards[idx];
      dots.resize(queue.length);
      queue.forEach((_, k) => dots.set(k, k < pos ? "ok" : k === pos ? "now" : ""));
      const label = `Card ${pos + 1} of ${queue.length}${pos >= cards.length ? ", another look" : ""}`;
      dots.label(label);
      const fb = kit.feedback("Say your answer out loud. Then press Show answer.");
      const answer = h(
        "p",
        { class: "sl-answer", id: "slAnswer", tabindex: "-1", hidden: true },
        h("b", { text: "Answer: " }),
        card.answer,
      );
      const ratings = h("div", {
        class: "sl-ratings",
        role: "group",
        "aria-label": "How did it go?",
        hidden: true,
      });
      const reveal = slBtn("Show answer", { primary: true, key: "reveal" });
      reveal.setAttribute("aria-expanded", "false");
      reveal.setAttribute("aria-controls", "slAnswer");
      reveal.addEventListener("click", () => {
        answer.hidden = false;
        ratings.hidden = false;
        reveal.hidden = true;
        fb.set("Was your answer close to this one?", "hint");
        answer.focus({ preventScroll: true });
      });
      const rate = (gotIt) => {
        if (!gotIt && !again.has(idx)) {
          again.add(idx);
          queue.push(idx);
          ctx.announce("Not yet. This card comes back at the end.");
        } else ctx.announce(gotIt ? "Got it." : "Not yet. We will practice it again later.");
        pos++;
        if (pos >= queue.length) return summary();
        show();
      };
      ratings.append(
        slBtn("Got it", { primary: true, key: "got", onclick: () => rate(true) }),
        slBtn("Not yet", { key: "not", onclick: () => rate(false) }),
      );
      const heading = h("h3", {
        class: "sl-card__prompt",
        tabindex: "-1",
        "data-focus": "",
        text: card.prompt,
      });
      stage.replaceChildren(
        h("p", { class: "sl-count", text: label }),
        h(
          "div",
          { class: "sl-card" },
          iconNode(card.icon, "sl-icon sl-icon--big"),
          heading,
          kit.speakBtn(card.prompt, "Listen to the question"),
          answer,
        ),
        fb.el,
        h("div", { class: "sg-actions" }, reveal, ratings),
        h("div", { class: "sg-actions" }, backToList()),
      );
      heading.focus({ preventScroll: true });
    }

    function summary() {
      dots.resize(queue.length);
      queue.forEach((_, k) => dots.set(k, "ok"));
      const second = again.size;
      const msg = second
        ? `You practiced ${cards.length} cards. ${second} ${second === 1 ? "card" : "cards"} got a second look. That is how remembering grows.`
        : `You practiced ${cards.length} cards and remembered them all. Nice work.`;
      const done = slBtn("Finish", {
        primary: true,
        key: "finish",
        onclick: () => kit.finish(0, cards.length, `You practiced ${cards.length} cards`),
      });
      stage.replaceChildren(
        h("p", { class: "sl-summary", tabindex: "-1", "data-focus": "", text: msg }),
        h("div", { class: "sg-actions" }, done, backToList()),
      );
      ctx.announce(msg);
      stage.querySelector("[data-focus]")?.focus({ preventScroll: true });
    }

    show();
  }

  showList();
  return () => kit.destroy();
}
