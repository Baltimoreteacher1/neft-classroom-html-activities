// "Practice these words": a short round on the school words Luma found in a letter. Each round shows one English
// word (it can be played aloud) and three meanings in the family's language; the family taps the one that fits. A
// miss says "not this one" and lets them try again, without giving the answer away. Nothing is saved or sent: the
// round lives only in this view.
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { PHRASES } from "./phrases.js";
import { el, put } from "./ui.js";

export const QUIZ_MAX = 6;
const ALL = PHRASES.filter((p) => p.group === "words" && p.note);

/** A small stable hash, so the same words always give the same rounds (tests and a fair, repeatable order). */
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const order = (list, seed) => [...list].sort((a, b) => hash(seed + a.id) - hash(seed + b.id));

/**
 * Rounds for these words: [{ word, choices: [phrase x3], answer: index }]. Distractors come from the other school
 * words; the right meaning's position comes from the hash, so it does not settle in one place.
 */
export function makeQuiz(words = []) {
  const known = words.filter((w) => w.note).slice(0, QUIZ_MAX);
  return known.map((word) => {
    const others = order(
      ALL.filter((p) => p.id !== word.id),
      word.id,
    ).slice(0, 2);
    const answer = hash(word.id) % 3;
    const choices = [...others];
    choices.splice(answer, 0, word);
    return { word, choices, answer };
  });
}

const W = {
  title: { en: "Practice these words", es: "Practicar estas palabras" },
  ask: { en: "What does this mean?", es: "¿Qué quiere decir?" },
  yes: { en: "Yes! That is right.", es: "¡Sí! Correcto." },
  no: { en: "Not this one. Try again.", es: "Esta no. Intente otra vez." },
  next: { en: "Next word", es: "Siguiente palabra" },
  of: { en: "Word {n} of {m}", es: "Palabra {n} de {m}" },
  end: {
    en: "You practiced {m} school words. {k} right on the first try.",
    es: "Practicó {m} palabras de la escuela. {k} bien al primer intento.",
  },
  again: { en: "Practice again", es: "Practicar otra vez" },
  listen: { en: "Listen", es: "Escuchar" },
};
const w = (k, l) => pick(W[k], l);
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

/** Draw the round inside `host`. ctx: { canSpeakEn, speakEn }. l: content language. */
export function runQuiz(host, words, l, ctx) {
  const rounds = makeQuiz(words);
  if (!rounds.length) return;
  let at = 0;
  let firstTry = 0;
  let missed = false;
  const status = el("p.luma-quiz-status", { role: "status" });

  function end() {
    put(
      host,
      el("h4", {}, ico("trophy"), w("title", l)),
      el("p.luma-quiz-end", {
        text: w("end", l).replace("{m}", rounds.length).replace("{k}", firstTry),
      }),
      el(
        "button.luma-btn",
        { type: "button", on: { click: () => runQuiz(host, words, l, ctx) } },
        w("again", l),
      ),
    );
    host.querySelector("button")?.focus();
  }

  function draw() {
    const r = rounds[at];
    missed = false;
    status.textContent = "";
    const next = el(
      "button.luma-btn.luma-primary",
      {
        type: "button",
        hidden: true,
        on: { click: () => (++at < rounds.length ? draw() : end()) },
      },
      w("next", l),
    );
    const pickOne = (i) => (e) => {
      const b = e.currentTarget;
      if (i === r.answer) {
        if (!missed) firstTry++;
        b.classList.add("is-right");
        b.setAttribute("aria-pressed", "true");
        for (const x of host.querySelectorAll(".luma-quiz-choice")) x.disabled = true;
        status.textContent = w("yes", l);
        next.hidden = false;
        next.focus();
      } else {
        missed = true;
        b.classList.add("is-wrong");
        b.disabled = true;
        status.textContent = w("no", l);
      }
    };
    put(
      host,
      el("h4", {}, ico("book"), w("title", l)),
      el("p.luma-muted", {
        text: w("of", l)
          .replace("{n}", at + 1)
          .replace("{m}", rounds.length),
      }),
      el(
        "p.luma-quiz-word",
        {},
        el("strong", { lang: "en", text: r.word.en }),
        ctx.canSpeakEn
          ? el(
              "button.luma-tool",
              {
                type: "button",
                "aria-label": `${w("listen", l)}: ${r.word.en}`,
                on: { click: () => ctx.speakEn(r.word.en) },
              },
              ico("listen"),
              el("span", { text: w("listen", l) }),
            )
          : null,
      ),
      el("p", { text: w("ask", l) }),
      el(
        "ul.luma-quiz-choices",
        { role: "list" },
        ...r.choices.map((c, i) =>
          el(
            "li",
            {},
            el(
              "button.luma-quiz-choice",
              { type: "button", lang: l, "data-i": String(i), on: { click: pickOne(i) } },
              pick(c.note, l),
            ),
          ),
        ),
      ),
      status,
      next,
    );
    host.querySelector(".luma-quiz-choice")?.focus();
  }
  draw();
}
