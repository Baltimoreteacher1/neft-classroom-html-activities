// The big question (first idea before the lesson, a better answer after it) and the word collection (each finished lesson
// adds its words; the collection is played as mixed games). Everything stays on this device. There are no streaks and
// nothing is taken away: words only add up.
import { clueWithout, hasPicture } from "../../shared/bcpss/word-clues.js";
import { announce, h, makeVocabIcon, rng, shuffle, stopSpeaking, storeGet, storeSet, tts } from "./studio-core.js";

/** Shown wherever a list gives a Spanish word. */
const SPANISH_DRAFT = "Spanish words are a draft. A Spanish speaker has not checked them yet.";
const WORDS_KEY = (unitId) => `bcpss-lesson:words:${unitId}`;
const IDEA_KEY = (lessonId) => `bcpss-lesson:idea:${lessonId}`;

/** Word cards a finished lesson adds. Point and Say carries a picture, a cue and a sentence for each new word. */
export function cardsOf(lesson, studio) {
  const items = (lesson.newcomer_path || []).find((a) => a.kind === "point_and_say")?.payload.items || [];
  return items
    .map((it) => {
      const own = lesson.vocab.find((v) => v.term === it.term)?.card;
      const unit = studio.vocab.find((v) => v.term.toLowerCase() === it.term.toLowerCase());
      return { term: it.term, icon: it.icon || "", def: own?.def || unit?.def || "", example: it.say, es: it.es || "" };
    })
    .filter((c) => c.def);
}

/** `[{ lesson, title, cards }]`, oldest first. */
export const readPacks = (unitId) => {
  const saved = storeGet(WORDS_KEY(unitId));
  return Array.isArray(saved) ? saved.filter((p) => p && Array.isArray(p.cards)) : [];
};

/** Add a lesson's words once. Returns the new cards, or [] when the lesson was already collected. */
export function collectLesson(unitId, lesson, studio) {
  const packs = readPacks(unitId);
  const cards = cardsOf(lesson, studio);
  if (!cards.length || packs.some((p) => p.lesson === lesson.id)) return [];
  storeSet(WORDS_KEY(unitId), [...packs, { lesson: lesson.id, title: lesson.title, cards }]);
  return cards;
}

const picture = (c) =>
  h("span", { "aria-hidden": "true" }, hasPicture(c.icon) ? c.icon : c.term[0].toUpperCase());
export const packList = (cards, fresh = false) =>
  h(
    "div",
    null,
    h(
      "ul",
      { class: `lg-pack${fresh ? " is-new" : ""}` },
      cards.map((c) =>
        h("li", null, picture(c), h("strong", null, c.term), c.es ? h("small", { lang: "es" }, c.es) : null),
      ),
    ),
    cards.some((c) => c.es) ? h("p", { class: "sl-note" }, SPANISH_DRAFT) : null,
  );

/** The hidden-picture rounds these cards can play: a real picture, and two clues that do not say the word. */
const hiddenRounds = (cards) =>
  cards
    .filter((c) => hasPicture(c.icon))
    .map((c) => ({
      term: c.term,
      icon: c.icon,
      clues: [clueWithout(c.term, c.example), clueWithout(c.term, `It means ${c.def}`)].filter(Boolean),
      say: c.example,
    }))
    .filter((r) => r.clues.length === 2);

const GAMES = [
  {
    kind: "secret_word",
    title: "Secret Word",
    about: "Describe it. Your partner finds it.",
    ready: (cards) => cards.length >= 4,
    deal: (cards) => ({
      words: cards.slice(0, 8),
      starters: ["It is something that ___.", "You can see it when ___.", "It is like ___, but ___."],
    }),
  },
  {
    kind: "picture_reveal",
    title: "What Is Hiding?",
    about: "Listen to clues. Guess the picture.",
    ready: (cards) => hiddenRounds(cards).length >= 3,
    deal: (cards) => {
      const rounds = hiddenRounds(cards).slice(0, 4);
      const hidden = new Set(rounds.map((r) => r.term));
      const extra = cards.filter((c) => !hidden.has(c.term)).slice(0, 3);
      return { rounds, extra: extra.map((c) => c.term) };
    },
  },
];

/** The collection for one unit, with mixed games over every word earned so far. Null until there is something to show. */
export function collectionPanel(app) {
  const packs = readPacks(app.unitId);
  if (!packs.length) return null;
  const cards = [...new Map(packs.flatMap((p) => p.cards).map((c) => [c.term.toLowerCase(), c])).values()];
  const host = h("div", { class: "st-stage", hidden: true });
  let cleanup = null;
  const stop = () => {
    stopSpeaking();
    cleanup?.();
    cleanup = null;
  };
  const start = async (game) => {
    const { kind, title } = game;
    stop();
    host.hidden = false;
    const mod = await import(`./studio-kinds/${kind}.js`).catch(() => null);
    if (!mod)
      return host.replaceChildren(
        h("p", { class: "sl-note", role: "status" }, "This game could not open. Check the internet connection and try again."),
      );
    const deal = shuffle(cards, `${Date.now()}`);
    const root = h("div", { class: "st-kind", "data-kind": kind });
    host.replaceChildren(root);
    cleanup = mod.default(root, {
      unit: app.unit,
      studio: app.studio,
      activity: { kind, title, payload: {} },
      payload: game.deal(deal),
      level: app.level,
      rng,
      shuffle,
      tts,
      announce,
      vocabIcon: makeVocabIcon(app.studio.vocab),
      loadState: () => null,
      saveState() {},
      notes: () => "",
      done: (r) => {
        stop();
        const again = h("button", { type: "button", class: "st-btn st-btn--primary st-btn--lg" }, "Deal a new mix");
        again.addEventListener("click", () => start(game));
        host.replaceChildren(h("p", { class: "st-win__detail" }, r.detail), again);
        again.focus({ preventScroll: true });
      },
    });
  };
  const el = h(
    "section",
    { class: "sh-section lg-collection", "aria-labelledby": "lgWordsH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("h2", { id: "lgWordsH" }, "My word collection"),
      h("p", { class: "sh-sub" }, `${cards.length} words from ${packs.length} ${packs.length === 1 ? "lesson" : "lessons"}. Finish a lesson to add its words. Saved on this device.`),
    ),
    GAMES.some((g) => g.ready(cards))
      ? h(
          "div",
          { class: "sg-actions" },
          GAMES.filter((g) => g.ready(cards)).map((g) => h("button", { type: "button", class: "st-btn st-btn--lg", title: g.about, onclick: () => start(g) }, `Play ${g.title}`)),
        )
      : h("p", { class: "sl-note" }, "Finish one more lesson to unlock a game with your words."),
    host,
    packList(cards),
  );
  el.dispose = stop;
  return el;
}

/** The question the lesson answers. Students write a first idea, and see it again when they finish. */
export function bigQuestion(lesson, { student }) {
  const bq = lesson.big_question;
  if (!bq) return null;
  const saved = () => storeGet(IDEA_KEY(lesson.id)) || {};
  const body = h("div", { class: "lg-question__body" });
  const field = (id, label, key) => {
    const box = h("textarea", { id, rows: "2", maxlength: "400" });
    box.value = saved()[key] || "";
    box.addEventListener("input", () => storeSet(IDEA_KEY(lesson.id), { ...saved(), [key]: box.value }));
    return [h("label", { for: id }, label), box];
  };
  const paint = (finished) => {
    const first = String(saved().first || "").trim();
    if (!student) return body.replaceChildren(h("p", null, "Take a few first ideas aloud. Ask the same question again after the last step and listen for what changed."));
    if (!finished) return body.replaceChildren(...field("lgFirst", "What do you think now? Write a first idea in any language. It does not have to be right.", "first"));
    body.replaceChildren(
      ...[
        first ? h("p", { class: "lg-question__first" }, h("b", null, "Your first idea: "), first) : null,
        ...field("lgNow", first ? `What can you add or change now? Start with: ${bq.frame}` : `Answer it now. Start with: ${bq.frame}`, "now"),
      ].filter(Boolean),
    );
  };
  paint(false);
  const el = h(
    "section",
    { class: "lg-question", "aria-labelledby": "lgQuestionH" },
    h("p", { class: "lg-question__eyebrow" }, "Today's big question"),
    h("h2", { id: "lgQuestionH" }, bq.text),
    body,
  );
  return { el, finish: () => paint(true) };
}
