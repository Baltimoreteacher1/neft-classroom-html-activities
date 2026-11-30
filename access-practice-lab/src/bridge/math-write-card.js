// Math -> Writing handoff, math side: "Write about the math". One seeded problem a learner can answer and check, then
// links to the writing moves that honestly apply to it (math-write-facts.js movesFor). The links carry ids and the short
// answer only (math-write.js). Used on a Math Literacy Studio skill page and under its learn/play activities; the Studio's
// Fluency Lab player builds its finish-screen links with math-write-links.js. Nothing is stored or sent.
import { generate } from "../mls/families.js";
import { textLevelOf } from "../mls/lang.js";
import { renderVisual } from "../mls/visuals.js";
import { html, icon, raw, toHtml } from "../util.js";
import { ANSWER_RE, buildHandoff } from "./math-write.js";
import { factsFromMls } from "./math-write-facts.js";
import { moveLinks } from "./math-write-links.js";

const BAND_OF_SUPPORT = { more: "1-2", standard: "3-4", extension: "5-6" };
const cards = new Map();
const numParam = (v, lo, hi, fallback) =>
  /^\d{1,10}$/.test(String(v)) && Number(v) >= lo && Number(v) <= hi ? Number(v) : fallback;

const linksHTML = (links) =>
  html`${links.map((l, i) => html`<a class="btn ${i ? "" : "btn-primary"}" href="${l.href}" data-mw-move="${l.move}">${icon("writing")} ${l.label}</a> `)}`;

/**
 * The card for one skill. `opts`: from ("skill" | "learn:<engine>" | "play:<game>"), support, lang, and the seed/level/ctx
 * read from the page's own URL so "Back to the math" returns to this exact problem.
 */
export function writeCardHTML(skill, opts = {}) {
  const support = ["more", "standard", "extension"].includes(opts.support)
    ? opts.support
    : "standard";
  const seed = numParam(opts.seed, 1, 0xffffffff, 1);
  const level = numParam(opts.level, 1, 3, 2);
  const ctx =
    /^[a-z]{1,16}$/.test(opts.ctx || "") && skill.contexts?.includes(opts.ctx) ? opts.ctx : "";
  const base = {
    src: "mls",
    skill: skill.id,
    seed,
    level,
    ctx,
    support,
    lang: ["en", "es", "bi"].includes(opts.lang) ? opts.lang : "en",
    from: opts.from || "skill",
  };
  if (!buildHandoff({ ...base, move: "explain" })) return "";
  let problem;
  try {
    problem = generate(skill.familyId, skill.params, {
      seed,
      level,
      ctx: ctx || skill.contexts?.[0] || "store",
    });
  } catch {
    return "";
  }
  const facts = factsFromMls(skill, buildHandoff({ ...base, move: "explain" }), () => false);
  const key = `${skill.id}:${seed}:${level}`;
  cards.set(key, { skill, problem, base, facts });
  const tl = textLevelOf(BAND_OF_SUPPORT[support]);
  let pic = "";
  try {
    pic = problem.visual ? renderVisual(problem.visual).svg : "";
  } catch {
    pic = "";
  }
  const next = new URL(typeof location === "undefined" ? "http://x/" : location.href);
  next.searchParams.set("seed", String((seed % 0xffffffff) + 1));
  next.hash = "ml-write";
  return html`<section
    class="panel ml-write"
    id="ml-write"
    data-mw-card="${key}"
    aria-labelledby="mlWriteH"
  >
    <h2 id="mlWriteH">${icon("writing")} Write about the math</h2>
    <p class="fine">
      Solve this problem, then explain it in writing. The problem and your answer go with you to the
      writing page, so you do not type them again. Nothing leaves this device.
    </p>
    <div class="ml-write-problem">
      ${pic ? html`<div class="ml-write-pic">${raw(pic)}</div>` : ""}
      <p>${problem.stem?.[tl] || ""}</p>
      <p><strong>${problem.ask?.[tl] || ""}</strong></p>
    </div>
    <form class="ml-write-check" data-mw-check novalidate>
      <label for="mlWriteAnswer">Your answer</label>
      <span class="ml-write-row"
        ><input
          id="mlWriteAnswer"
          name="answer"
          type="text"
          maxlength="24"
          autocomplete="off"
          spellcheck="false"
        />
        <button class="btn small" type="submit">Check</button></span
      >
      <p class="ml-fb" role="status" aria-live="polite" data-mw-fb></p>
    </form>
    <p class="ml-write-moves" data-mw-moves>${linksHTML(moveLinks(facts, base, base.lang))}</p>
    <p class="fine">
      You can write before you answer. A wrong answer gets a hint, never the answer.
      <a href="${next.pathname + next.search + next.hash}">Try a different problem</a>
    </p>
  </section>`;
}

async function check(form) {
  const card = cards.get(form.closest("[data-mw-card]")?.dataset.mwCard);
  if (!card) return;
  const fb = form.querySelector("[data-mw-fb]");
  const value = String(form.elements.answer?.value || "").trim();
  const moves = form.closest("[data-mw-card]").querySelector("[data-mw-moves]");
  if (!value) {
    fb.textContent = "Type an answer first, or go straight to writing.";
    return;
  }
  const { checkTyped } = await import("../mls/engines-b.js");
  const ok = checkTyped(card.problem, value);
  const carried = ANSWER_RE.test(value);
  fb.textContent = ok
    ? "Correct. Now explain how you know."
    : `Not yet. Hint: ${card.problem.hints?.conceptual || "Read the question again and look at each number."} You can try again, or write about what you tried.`;
  if (!carried)
    fb.textContent +=
      " Your answer has characters the writing page cannot carry, so type it in your writing.";
  const base = carried ? { ...card.base, answer: value } : card.base;
  const facts = {
    ...card.facts,
    answer: carried ? { text: value, checked: ok ? "correct" : "not-yet" } : null,
  };
  if (moves) moves.innerHTML = toHtml(linksHTML(moveLinks(facts, base, base.lang)));
}

/** Wire every card on the page (idempotent). */
export function mountWriteCards(root = document) {
  for (const form of root.querySelectorAll("[data-mw-check]")) {
    if (form.dataset.wired) continue;
    form.dataset.wired = "1";
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      check(form);
    });
  }
}
