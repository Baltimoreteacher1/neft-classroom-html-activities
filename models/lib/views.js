// Student experience for the Visual Model Builder (models/lib/views.js). Shared by the teacher preview and the
// student page /models/, so what the teacher previews is exactly what students get. All checking lives in the
// tested models; this file renders their state. Nothing is stored or sent: answers stay in the page.
import {
  applyMove,
  classifyMove,
  isolated,
  moveText,
  nextStep,
  parseMove,
  sideText,
} from "../../algebra-balance-scale/balance-model.js";
import * as R from "../../algebra-balance-scale/rational.js";
import { checkAnswer } from "./ratio-model.js";
import { equationSvg, esc, ratioSvg, vocabSvg } from "./render-svg.js";
import { checkSort, sortCards } from "./vocab-model.js";

/** Bilingual text as HTML for a language setting (en | es | both). Spanish is student register (tú). */
export function L(lang, en, es) {
  if (lang === "es") return `<span lang="es">${esc(es)}</span>`;
  if (lang === "both")
    return `<span>${esc(en)}</span> <span lang="es" class="vm-es">${esc(es)}</span>`;
  return esc(en);
}
const plain = (lang, en, es) => (lang === "es" ? es : lang === "both" ? `${en} / ${es}` : en);

function say(el, html, tone = "") {
  el.innerHTML = html;
  el.dataset.tone = tone;
}

// ── equation ──────────────────────────────────────────────────────────────
const OPS = ["+", "−", "×", "÷"];
const OP_NAMES = {
  "+": ["Add", "Suma"],
  "−": ["Subtract", "Resta"],
  "×": ["Multiply", "Multiplica"],
  "÷": ["Divide", "Divide"],
};
const MOVE_ERR = {
  op: ["Choose an operation first.", "Primero elige una operación."],
  amount: [
    "Type one number (or one x-term), like 3 or 2x.",
    "Escribe un número (o un término con x), como 3 o 2x.",
  ],
  variableScale: [
    "Multiply or divide by a number, not by x.",
    "Multiplica o divide entre un número, no entre x.",
  ],
  zero: [
    "Zero changes nothing. Try another amount.",
    "El cero no cambia nada. Prueba otra cantidad.",
  ],
  tooBig: [
    "Those numbers get too big. Undo and try another move.",
    "Los números son muy grandes. Deshaz y prueba otro paso.",
  ],
};
const COACH = {
  sameOp: [
    "Still balanced, but x is farther from alone. Undo the operation instead of repeating it.",
    "Sigue en equilibrio, pero x está más lejos de quedar sola. Deshaz la operación en vez de repetirla.",
  ],
  wrongFamily: [
    "Still balanced, but that kind of move does not undo what is acting on x. Try the opposite operation.",
    "Sigue en equilibrio, pero ese paso no deshace lo que actúa sobre x. Prueba la operación opuesta.",
  ],
};
const HINT1 = {
  cancelConst: [
    "Look at the number added to or taken from the x side. Undo it on both sides.",
    "Mira el número que se suma o se resta en el lado de x. Deshazlo en los dos lados.",
  ],
  cancelX: ["Get all the x's on one side first.", "Primero pon todas las x en un solo lado."],
  scale: [
    "x is being multiplied or divided. Undo that on both sides.",
    "x se está multiplicando o dividiendo. Deshaz eso en los dos lados.",
  ],
};

function mountEquation(root, model) {
  const { lang, v } = model;
  let history = [model.eq];
  let op = "";
  let hint = 0;
  root.innerHTML = `<div class="vm-pic" data-pic></div>
    <p class="vm-eqline" data-eqline aria-live="polite"></p>
    <div class="vm-controls" role="group" aria-label="${esc(plain(lang, "Do the same thing to both sides", "Haz lo mismo en los dos lados"))}">
      <div class="vm-ops">${OPS.map((o) => `<button type="button" class="tt-btn vm-op" data-op="${o}" aria-pressed="false" aria-label="${esc(plain(lang, ...OP_NAMES[o]))}">${o}</button>`).join("")}</div>
      <label class="vm-amount">${L(lang, "Amount", "Cantidad")} <input class="tt-field" data-amount inputmode="text" autocomplete="off" maxlength="12"></label>
      <button type="button" class="tt-btn is-primary" data-apply>${L(lang, "Do it to both sides", "Hazlo en los dos lados")}</button>
    </div>
    <div class="vm-row"><button type="button" class="tt-btn" data-hint>${L(lang, "Hint", "Pista")}</button>
      <button type="button" class="tt-btn" data-undo>${L(lang, "Undo", "Deshacer")}</button>
      <button type="button" class="tt-btn is-quiet" data-reset>${L(lang, "Start over", "Empezar de nuevo")}</button></div>
    <p class="vm-feedback" data-fb role="status" aria-live="polite"></p>
    <ol class="vm-steps" data-steps aria-label="${esc(plain(lang, "Your steps", "Tus pasos"))}"></ol>`;
  const $ = (s) => root.querySelector(s);
  const fb = $("[data-fb]");
  const amount = $("[data-amount]");
  const draw = () => {
    const eq = history[history.length - 1];
    $("[data-pic]").innerHTML = equationSvg(
      { eq, v },
      { heading: plain(lang, "Solve on the balance", "Resuelve en la balanza") },
    );
    $("[data-eqline]").textContent = `${plain(lang, "Now", "Ahora")}: ${eqTextOf(eq)}`;
    $("[data-steps]").innerHTML = history.map((e) => `<li>${esc(eqTextOf(e))}</li>`).join("");
    $("[data-undo]").disabled = history.length < 2;
    const done = isolated(eq);
    $("[data-apply]").disabled = Boolean(done);
    if (done) {
      say(
        fb,
        L(
          lang,
          `${v} is alone: ${v} = ${R.fmt(done.value)}. Check it: put ${R.fmt(done.value)} back into the first equation.`,
          `${v} quedó sola: ${v} = ${R.fmt(done.value)}. Compruébalo: pon ${R.fmt(done.value)} en la primera ecuación.`,
        ),
        "good",
      );
    }
  };
  const eqTextOf = (e) => `${sideTxt(e.l)} = ${sideTxt(e.r)}`;
  const sideTxt = (s) => sideText(s, v);
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.op) {
      op = b.dataset.op;
      root
        .querySelectorAll("[data-op]")
        .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      amount.focus();
    } else if ("apply" in b.dataset) apply();
    else if ("hint" in b.dataset) {
      const step = nextStep(history[history.length - 1]);
      if (!step.move) return;
      hint = Math.min(hint + 1, 2);
      const h1 = HINT1[step.kind] || HINT1.cancelConst;
      say(
        fb,
        hint === 1
          ? L(lang, ...h1)
          : L(
              lang,
              `Try ${moveText(step.move, v)} on both sides.`,
              `Prueba ${moveText(step.move, v)} en los dos lados.`,
            ),
        "hint",
      );
    } else if ("undo" in b.dataset && history.length > 1) {
      history = history.slice(0, -1);
      say(fb, "");
      draw();
    } else if ("reset" in b.dataset) {
      history = [model.eq];
      hint = 0;
      say(fb, "");
      draw();
    }
  });
  amount.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      apply();
    }
  });
  function apply() {
    const cur = history[history.length - 1];
    const parsed = parseMove(op, amount.value, v);
    if (!parsed.ok) return say(fb, L(lang, ...MOVE_ERR[parsed.reason]), "warn");
    const result = applyMove(cur, parsed.move);
    if (!result.ok) return say(fb, L(lang, ...MOVE_ERR.tooBig), "warn");
    const kind = classifyMove(cur, parsed.move);
    history = [...history, result.eq];
    hint = 0;
    amount.value = "";
    say(
      fb,
      kind === "ok"
        ? L(
            lang,
            `You did ${moveText(parsed.move, v)} to both sides. Still balanced.`,
            `Hiciste ${moveText(parsed.move, v)} en los dos lados. Sigue en equilibrio.`,
          )
        : L(lang, ...COACH[kind]),
      kind === "ok" ? "" : "warn",
    );
    draw();
  }
  draw();
}


// ── ratio ─────────────────────────────────────────────────────────────────
function mountRatio(root, model) {
  const { lang } = model;
  const base = model.ratio;
  let c = { ...base };
  let hint = 0;
  let solved = false;
  root.innerHTML = `<div class="vm-pic" data-pic></div>
    <div class="vm-controls"><label class="vm-amount" data-qlabel></label>
      <button type="button" class="tt-btn is-primary" data-check>${L(lang, "Check", "Revisar")}</button>
      <button type="button" class="tt-btn" data-hint>${L(lang, "Hint", "Pista")}</button>
      <button type="button" class="tt-btn" data-next hidden>${L(lang, "New problem", "Nuevo problema")}</button></div>
    <p class="vm-feedback" data-fb role="status" aria-live="polite"></p>`;
  const $ = (s) => root.querySelector(s);
  const fb = $("[data-fb]");
  const draw = () => {
    $("[data-pic]").innerHTML = ratioSvg(c, { reveal: solved });
    $("[data-qlabel]").innerHTML =
      `${L(lang, `If there are ${c.a * c.k} ${c.au}, how many ${c.bu}?`, `Si hay ${c.a * c.k} ${c.au}, ¿cuántos ${c.bu} hay?`)} <input class="tt-field" data-answer inputmode="decimal" autocomplete="off" maxlength="10">`;
    $("[data-next]").hidden = !solved;
    $("[data-check]").disabled = solved;
    const input = $("[data-answer]");
    input.disabled = solved;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        check();
      }
    });
  };
  function check() {
    const res = checkAnswer(c, $("[data-answer]").value);
    if (res.ok) {
      solved = true;
      draw();
      say(
        fb,
        L(
          lang,
          `Yes. ${c.a * c.k} ${c.au} goes with ${c.b * c.k} ${c.bu}: both amounts were multiplied by ${c.k}.`,
          `Sí. ${c.a * c.k} ${c.au} va con ${c.b * c.k} ${c.bu}: las dos cantidades se multiplicaron por ${c.k}.`,
        ),
        "good",
      );
      $("[data-next]").focus();
      return;
    }
    if (res.reason === "unreadable")
      return say(fb, L(lang, "Type a number, like 12.", "Escribe un número, como 12."), "warn");
    if (res.reason === "added")
      return say(
        fb,
        L(
          lang,
          "It looks like you added the same amount to both. In a ratio, both amounts are multiplied by the same number.",
          "Parece que sumaste la misma cantidad a las dos. En una razón, las dos cantidades se multiplican por el mismo número.",
        ),
        "warn",
      );
    say(
      fb,
      L(
        lang,
        "Not yet. Look at the picture: what was the first amount multiplied by? Try again.",
        "Todavía no. Mira el dibujo: ¿por cuánto se multiplicó la primera cantidad? Inténtalo otra vez.",
      ),
      "warn",
    );
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("check" in b.dataset) check();
    else if ("hint" in b.dataset) {
      hint = Math.min(hint + 1, 2);
      say(
        fb,
        hint === 1
          ? L(
              lang,
              `What do you multiply ${c.a} by to get ${c.a * c.k}?`,
              `¿Por cuánto multiplicas ${c.a} para obtener ${c.a * c.k}?`,
            )
          : L(
              lang,
              `Multiply ${c.b} by that same number.`,
              `Multiplica ${c.b} por ese mismo número.`,
            ),
        "hint",
      );
    } else if ("next" in b.dataset) {
      c = { ...c, k: c.k >= 10 ? 2 : c.k + 1 };
      solved = false;
      hint = 0;
      say(fb, "");
      draw();
      $("[data-answer]").focus();
    }
  });
  draw();
}

// ── vocabulary ────────────────────────────────────────────────────────────
let iconsReady;
/** Loads the Pocket Reference picture set (classic scripts) once; resolves false when unavailable. */
export function loadIcons() {
  if (globalThis.EWL?.Reference?.icon) return Promise.resolve(true);
  iconsReady ||= ["ui", "reference-icons"].reduce(
    (p, name) =>
      p.then(
        (ok) =>
          ok &&
          new Promise((done) => {
            const s = Object.assign(document.createElement("script"), {
              src: `/assets/ewl/${name}.js`,
            });
            s.onload = () => done(true);
            s.onerror = () => done(false);
            document.head.append(s);
          }),
      ),
    Promise.resolve(true),
  );
  return iconsReady.then((ok) => ok && Boolean(globalThis.EWL?.Reference?.icon));
}
export const iconMarkup = (key) => {
  try {
    return globalThis.EWL?.Reference?.icon ? globalThis.EWL.Reference.icon(key).outerHTML : "";
  } catch {
    return "";
  }
};

async function mountVocab(root, model, entry) {
  const { lang } = model;
  await loadIcons();
  const cards = sortCards(entry);
  root.innerHTML = `<div class="vm-pic" data-pic>${vocabSvg(entry, { lang, iconSvg: iconMarkup(entry.icon), cards: false })}</div>
    ${entry.visual ? `<p class="tt-note">${esc(entry.visual)}</p>` : ""}
    <h3 class="vm-h">${L(lang, "Example or non-example?", "¿Ejemplo o no es ejemplo?")}</h3>
    <ul class="vm-sort">${cards
      .map(
        (card, i) => `<li data-card="${i}"><p>${esc(card.text)}</p>
        <div class="vm-row" role="group" aria-label="${esc(card.text)}"><button type="button" class="tt-btn" data-choice="example">${L(lang, "Example", "Ejemplo")}</button>
        <button type="button" class="tt-btn" data-choice="non">${L(lang, "Non-example", "No es ejemplo")}</button></div>
        <p class="vm-feedback" role="status" aria-live="polite"></p></li>`,
      )
      .join("")}</ul>
    <h3 class="vm-h">${L(lang, "Say it in a sentence", "Dilo en una oración")}</h3>
    <label class="tt-label">${L(lang, entry.frame.en, entry.frame.es)}<textarea class="tt-field" data-sentence rows="2" maxlength="240"></textarea></label>
    <div class="vm-row"><button type="button" class="tt-btn" data-show>${L(lang, "Show my sentence", "Mostrar mi oración")}</button></div>
    <p class="vm-sentence" data-shown aria-live="polite"></p>`;
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.choice) {
      const li = b.closest("[data-card]");
      const card = cards[Number(li.dataset.card)];
      const out = li.querySelector(".vm-feedback");
      if (checkSort(card, b.dataset.choice)) {
        li.dataset.done = "true";
        say(
          out,
          card.kind === "example"
            ? L(lang, `Yes. This shows ${entry.term}.`, `Sí. Esto muestra ${entry.termEs}.`)
            : L(
                lang,
                `Yes. This does not show ${entry.term}.`,
                `Sí. Esto no muestra ${entry.termEs}.`,
              ),
          "good",
        );
      } else {
        say(
          out,
          L(
            lang,
            `Look again. Read the meaning: ${entry.definition}`,
            `Mira otra vez. Lee el significado: ${entry.definitionEs}`,
          ),
          "warn",
        );
      }
    } else if ("show" in b.dataset) {
      root.querySelector("[data-shown]").textContent = root
        .querySelector("[data-sentence]")
        .value.trim();
    }
  });
}

/** Mounts the student experience for a validated model. `entry` is the vocabulary entry for kind "vocab". */
export async function mountModel(root, model, { entry } = {}) {
  root.classList.add("vm-stage");
  if (model.kind === "eq") mountEquation(root, model);
  else if (model.kind === "ratio") mountRatio(root, model);
  else await mountVocab(root, model, entry);
}
