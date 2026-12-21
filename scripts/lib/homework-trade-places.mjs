/**
 * "Trade places": two short two-person activities at the finish of a family page, built only from
 * the lesson's own sidecar (`data/family-homework-notes/<id>.json`). Nothing here is invented.
 *
 *  1. Tip checker. A grown-up reads a tip (the lesson's `stuckTips.say` helpful prompts mixed with
 *     its `stuckTips.dontSay` unhelpful ones); the student decides whether it helps, then says why.
 *     The child becomes the coach and the grown-up needs no Grade 6 math.
 *  2. Fix the mistake. A student "answered" one of the wrong choices of a `basicPractice` problem;
 *     the student picks the reason that explains that mistake (the wrong choices' own feedback).
 *
 * Units 1 and 10 are left alone. Cards are answered in the page (homework-lab.practice.js); nothing
 * is stored or sent.
 */

import { act } from "./homework-actions.mjs";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const bi = (en, es) =>
  `<span class="lang-en">${esc(en)}</span><span class="lang-es" lang="es">${esc(es || en)}</span>`;

const MAX_TIPS = 4;
const MAX_FIXES = 2;
const SKIPPED_UNITS = /^(1|10)-/;

/** Stems with markup or math delimiters are not safe to show as plain text; leave those out. */
const plain = (s) => typeof s === "string" && s.trim() && !/[<>\\]|\$\$/.test(s);

/** Helpful and unhelpful tips alternate, unhelpful first, so the child cannot guess by position. */
export function tradeTips(notes) {
  const good = (notes?.stuckTips?.say || []).filter((t) => plain(t?.en));
  const bad = (notes?.stuckTips?.dontSay || []).filter((t) => plain(t?.en));
  const out = [];
  for (let i = 0; out.length < MAX_TIPS && (i < good.length || i < bad.length); i += 1) {
    if (bad[i]) out.push({ ...bad[i], helps: false });
    if (out.length < MAX_TIPS && good[i]) out.push({ ...good[i], helps: true });
  }
  return out;
}

/** Problems with a wrong choice whose feedback names the mistake, plus two other mistakes as decoys. */
export function tradeFixes(notes) {
  const out = [];
  const seen = new Set();
  for (const p of notes?.basicPractice || []) {
    if (out.length >= MAX_FIXES) break;
    if (p?.type !== "multiple-choice" || !plain(p.stem) || seen.has(p.stem)) continue;
    const wrongs = (p.choices || [])
      .map((choice, i) => ({
        i,
        choice,
        choiceEs: p.choicesEs?.[i] || choice,
        why: p.choiceFeedback?.[i],
        whyEs: p.choiceFeedbackEs?.[i] || p.choiceFeedback?.[i],
      }))
      .filter((w) => w.i !== p.correctIndex && plain(w.choice) && plain(w.why));
    if (wrongs.length < 2) continue;
    seen.add(p.stem);
    const picked = wrongs[0];
    const reasons = [picked, ...wrongs.slice(1, 3)].map((w, k) => ({ ...w, right: k === 0 }));
    /* Rotate so the true reason is not always first; the rotation is fixed per problem. */
    const turn = p.stem.length % reasons.length;
    out.push({
      stem: p.stem,
      stemEs: plain(p.stemEs) ? p.stemEs : p.stem,
      said: picked,
      answer: p.choices[p.correctIndex],
      answerEs: p.choicesEs?.[p.correctIndex] || p.choices[p.correctIndex],
      reasons: [...reasons.slice(turn), ...reasons.slice(0, turn)],
    });
  }
  return out;
}

const speak = (id) =>
  `<button type="button" class="hw-trade__listen" ${act("hwSpeakById", id)}><span aria-hidden="true">🔊</span> ${bi("Listen", "Escuchar")}</button>`;

function tipCard(tip, n) {
  const id = `hw_trade_tip${n}`;
  const yes = tip.helps ? "help" : "no";
  return `
      <li class="hw-trade__card" data-trade-card data-answer="${yes}">
        <p class="hw-trade__say" id="${id}">${bi(tip.en, tip.es)}</p>
        ${speak(id)}
        <div class="hw-trade__row" role="group" aria-label="${esc("Does this tip help? / ¿Ayuda esta pista?")}">
          <button type="button" data-trade-pick="help" aria-pressed="false">👍 ${bi("It helps", "Ayuda")}</button>
          <button type="button" data-trade-pick="no" aria-pressed="false">🛑 ${bi("It doesn't help", "No ayuda")}</button>
        </div>
        <p class="hw-trade__out" role="status" aria-live="polite" data-ok hidden>${
          tip.helps
            ? bi(
                "Yes. A good tip asks a question and lets the thinker find the answer. Say what you would ask next.",
                "Sí. Una buena pista hace una pregunta y deja que la persona encuentre la respuesta. Digan qué preguntarían después.",
              )
            : bi(
                "Yes. This tip gives a rule or the answer and skips the thinking. Say a question you could ask instead.",
                "Sí. Esta pista da una regla o la respuesta y se salta el razonamiento. Digan una pregunta que podrían hacer en su lugar.",
              )
        }</p>
        <p class="hw-trade__out" role="status" aria-live="polite" data-miss hidden>${bi(
          "Not quite. Read it again out loud. Does it help someone think, or does it do the thinking for them?",
          "Todavía no. Léanla otra vez en voz alta. ¿Ayuda a pensar o piensa por la persona?",
        )}</p>
      </li>`;
}

function fixCard(fix, n) {
  const id = `hw_trade_fix${n}`;
  return `
      <li class="hw-trade__card" data-trade-fix>
        <p class="hw-trade__say" id="${id}">${bi(fix.stem, fix.stemEs)}</p>
        <p class="hw-trade__said"><strong>${bi("A student answered:", "Un estudiante respondió:")}</strong> ${bi(fix.said.choice, fix.said.choiceEs)}</p>
        <p class="hw-trade__q" id="${id}_q">${bi("Which reason explains this mistake?", "¿Qué razón explica este error?")}</p>
        <div class="hw-trade__col" role="group" aria-labelledby="${id}_q">
          ${fix.reasons
            .map(
              (r) =>
                `<button type="button" data-trade-reason="${r.right ? "1" : "0"}" aria-pressed="false">${bi(r.why, r.whyEs)}</button>`,
            )
            .join("")}
        </div>
        <p class="hw-trade__out" role="status" aria-live="polite" data-ok hidden>${bi("Yes, that is the mistake. The correct answer is", "Sí, ese es el error. La respuesta correcta es")} <strong>${bi(fix.answer, fix.answerEs)}</strong>. ${bi("Tell a grown-up how to avoid it.", "Cuéntele a un adulto cómo evitarlo.")}</p>
        <p class="hw-trade__out" role="status" aria-live="polite" data-miss hidden>${bi(
          "That reason fits a different answer. Look at what the student answered and try again.",
          "Esa razón corresponde a otra respuesta. Miren lo que respondió el estudiante e intenten otra vez.",
        )}</p>
      </li>`;
}

/** The finish-page section, or "" for Units 1 and 10 and for a lesson with nothing to build from. */
export function renderTradePlaces(config) {
  if (SKIPPED_UNITS.test(config?.lessonId || "")) return "";
  const notes = config?.familyNotes || {};
  const tips = tradeTips(notes);
  const fixes = tradeFixes(notes);
  if (!tips.length && !fixes.length) return "";
  return `
    <section class="mission-block hw-trade" id="hw_trade" aria-labelledby="hw_trade_title" data-no-vocab>
      <h2 class="hw-trade__title" id="hw_trade_title"><span aria-hidden="true">🔄</span> ${bi("Trade places: you are the coach", "Cambien de lugar: ustedes son el entrenador")}</h2>
      <p class="hw-trade__intro">${bi(
        "Now the student checks the grown-up's thinking. No Grade 6 math needed. Just read the card out loud.",
        "Ahora el estudiante revisa el razonamiento del adulto. No se necesita saber matemáticas de sexto grado. Solo lean la tarjeta en voz alta.",
      )}</p>
      ${
        tips.length
          ? `<h3 class="hw-trade__h">${bi("Grown-up: read each tip. Student: does it help?", "Adulto: lea cada pista. Estudiante: ¿ayuda?")}</h3>
      <ol class="hw-trade__list">${tips.map((t, i) => tipCard(t, i + 1)).join("")}
      </ol>`
          : ""
      }
      ${
        fixes.length
          ? `<h3 class="hw-trade__h">${bi("Fix the mistake", "Corrijan el error")}</h3>
      <ol class="hw-trade__list">${fixes.map((f, i) => fixCard(f, i + 1)).join("")}
      </ol>`
          : ""
      }
    </section>`;
}
