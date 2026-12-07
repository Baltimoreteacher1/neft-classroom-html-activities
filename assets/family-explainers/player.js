// Family explainers: the step player and the "tap to try" widgets. Enhances the static HTML from ./render.mjs.
// Nothing is sent anywhere; the language choice and a saved routine stay in this browser (localStorage, guarded).
// Math comes from ./models.mjs; on a miss the learner gets a hint, never the answer.
import { EXPLAINERS, UI } from "./content.mjs";
import * as Mo from "./models.mjs";
import { bi } from "./render.mjs";

const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage blocked: the choice is simply not remembered */
    }
  },
};
const fill = (o, vars) => ({
  en: o.en.replace(/\{(\w+)\}/g, (_, k) => vars[k]),
  es: o.es.replace(/\{(\w+)\}/g, (_, k) => vars[k]),
});
const T = (en, es) => ({ en, es });
const btn = (attrs, label) => `<button type="button" class="fx-btn" ${attrs}>${label}</button>`;
const status = () => `<p class="fx-feedback" role="status" aria-live="polite"></p>`;
const say = (el, o, tone = "") => {
  const fb = el.querySelector(".fx-feedback");
  if (!fb) return;
  fb.innerHTML = o ? bi(o) : "";
  fb.dataset.tone = tone;
};

/** A typed-answer widget with a hint ladder and New problem. */
function answerWidget(el, { make, question, hints, seed = 1 }) {
  let s = seed;
  let misses = 0;
  let p = make(s);
  const draw = () => {
    el.innerHTML = `<div class="fx-q">${question(p)}</div>
      <label class="fx-answer">${bi(UI.yourAnswer)} <input type="text" inputmode="numeric" autocomplete="off" data-fx-input /></label>
      <div class="fx-row">${btn("data-fx-check", bi(UI.check))}${btn("data-fx-new", bi(UI.newProblem))}</div>${status()}`;
  };
  draw();
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-fx-new]")) {
      p = make(++s);
      misses = 0;
      draw();
      el.querySelector("[data-fx-input]").focus();
    } else if (e.target.closest("[data-fx-check]")) {
      const r = Mo.compare(el.querySelector("[data-fx-input]").value, p.answer);
      if (r === "right") return say(el, UI.right, "ok");
      if (r === "empty") return say(el, UI.empty);
      misses++;
      const h = hints[Math.min(misses, hints.length) - 1];
      say(
        el,
        { en: `${UI[r].en} ${UI.hint.en}: ${h.en}`, es: `${UI[r].es} ${UI.hint.es}: ${h.es}` },
        "miss",
      );
    }
  });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("[data-fx-input]"))
      el.querySelector("[data-fx-check]").click();
  });
}

const WIDGETS = {
  "ratio-scale"(el, c) {
    const rows = [1];
    const draw = () => {
      el.innerHTML = `<table class="fx-table"><thead><tr><th scope="col">${bi(c.labelA)}</th><th scope="col">${bi(c.labelB)}</th></tr></thead>
        <tbody>${rows
          .map((k) => Mo.scaleRow(c.a, c.b, k))
          .map((r) => `<tr><td>${r.a}</td><td>${r.b}</td></tr>`)
          .join("")}</tbody></table>
        <div class="fx-row">${[2, 3, 4, 5].map((k) => btn(`data-k="${k}" aria-pressed="${rows.includes(k)}"`, `× ${k}`)).join("")}</div>${status()}`;
    };
    draw();
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      const k = Number(b.dataset.k);
      if (!rows.includes(k)) rows.push(k);
      rows.sort((x, y) => x - y);
      draw();
      const r = Mo.scaleRow(c.a, c.b, k);
      el.querySelector(`[data-k="${k}"]`).focus();
      say(
        el,
        T(
          `${c.a} × ${k} = ${r.a} and ${c.b} × ${k} = ${r.b}. Same recipe, ${k} times as much.`,
          `${c.a} × ${k} = ${r.a} y ${c.b} × ${k} = ${r.b}. La misma receta, ${k} veces más.`,
        ),
        "ok",
      );
    });
  },
  "ratio-add"(el, c) {
    const r = Mo.addVersusMultiply(c.a, c.b, c.n);
    el.innerHTML = `<p class="fx-big">${c.a} : ${c.b}</p><div class="fx-row">${btn('data-op="add"', bi(T(`Add ${c.n} to both`, `Sumar ${c.n} a los dos`)))}${btn('data-op="times"', bi(T(`Multiply both by ${c.n}`, `Multiplicar los dos por ${c.n}`)))}</div>
      <ul class="fx-results" data-results></ul>`;
    const shown = new Set();
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-op]");
      if (!b || shown.has(b.dataset.op)) return;
      shown.add(b.dataset.op);
      const add = b.dataset.op === "add";
      const p = add ? r.added : r.times;
      const same = add ? r.addedSame : r.timesSame;
      el.querySelector("[data-results]").insertAdjacentHTML(
        "beforeend",
        `<li class="${same ? "is-same" : "is-diff"}"><strong>${p.a} : ${p.b}</strong> ${bi(same ? T("Same recipe: every part grew the same number of times.", "La misma receta: cada parte creció el mismo número de veces.") : T("Not the same recipe: the water part is now smaller compared with the rice.", "No es la misma receta: ahora hay menos agua comparada con el arroz."))}</li>`,
      );
    });
  },
  "ratio-missing"(el, c) {
    answerWidget(el, {
      make: Mo.ratioProblem,
      hints: c.hints,
      question: (p) =>
        `<table class="fx-table"><tbody><tr><td>${p.a}</td><td>${p.b}</td></tr><tr><td>${p.given}</td><td aria-label="missing / falta">?</td></tr></tbody></table>`,
    });
  },
  "fraction-split"(el, c) {
    let k = 1;
    const draw = () => {
      const f = Mo.splitPieces(c.n, c.d, k);
      const w = 100 / f.d;
      el.innerHTML = `<svg class="fx-bar" viewBox="0 0 100 16" aria-hidden="true" focusable="false">${Array.from({ length: f.d }, (_, i) => `<rect x="${i * w}" y="1" width="${w}" height="14" class="${i < f.n ? "fx-shade" : "fx-empty"}"/>`).join("")}</svg>
        <p class="fx-big">${c.n}/${c.d} = ${f.n}/${f.d}</p>
        <p>${bi(T(`${f.n} of ${f.d} equal pieces are shaded. The shaded part is the same size as before.`, `${f.n} de ${f.d} partes iguales están sombreadas. La parte sombreada tiene el mismo tamaño que antes.`))}</p>
        <div class="fx-row">${[1, 2, 3, 4].map((n) => btn(`data-split="${n}" aria-pressed="${n === k}"`, bi(T(n === 1 ? "Whole pieces" : `Cut each piece into ${n}`, n === 1 ? "Partes enteras" : `Cortar cada parte en ${n}`)))).join("")}</div>`;
    };
    draw();
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-split]");
      if (!b) return;
      k = Number(b.dataset.split);
      draw();
      el.querySelector(`[data-split="${k}"]`).focus();
    });
  },
  "fraction-check"(el, c) {
    let s = 1;
    let misses = 0;
    let p = Mo.fractionProblem(s);
    const draw = () => {
      el.innerHTML = `<p class="fx-big">${p.n}/${p.d} ${bi(T("and", "y"))} ${p.n2}/${p.d2}</p>
        <div class="fx-row">${btn('data-ans="yes"', bi(T("Same amount", "Misma cantidad")))}${btn('data-ans="no"', bi(T("Not the same", "No es igual")))}${btn("data-fx-new", bi(UI.newProblem))}</div>${status()}`;
    };
    draw();
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-fx-new]")) {
        p = Mo.fractionProblem(++s);
        misses = 0;
        draw();
        return el.querySelector('[data-ans="yes"]').focus();
      }
      const b = e.target.closest("[data-ans]");
      if (!b) return;
      if ((b.dataset.ans === "yes") === p.same) return say(el, UI.right, "ok");
      misses++;
      const h = c.hints[Math.min(misses, c.hints.length) - 1];
      say(
        el,
        { en: `Not yet. ${UI.hint.en}: ${h.en}`, es: `Todavía no. ${UI.hint.es}: ${h.es}` },
        "miss",
      );
    });
  },
  "variable-machine"(el, c) {
    el.innerHTML = `<div class="fx-row">${[1, 2, 3, 4, 5].map((n) => btn(`data-n="${n}"`, `n = ${n}`)).join("")}</div><p class="fx-big" data-out aria-live="polite">${c.m}n + ${c.b}</p>`;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-n]");
      if (!b) return;
      const n = Number(b.dataset.n);
      el.querySelectorAll("[data-n]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)),
      );
      el.querySelector("[data-out]").textContent =
        `${c.m} × ${n} + ${c.b} = ${Mo.evaluateRule(c, n)}`;
    });
  },
  "variable-try"(el, c) {
    answerWidget(el, {
      make: Mo.variableProblem,
      hints: c.hints,
      question: (p) =>
        `<p class="fx-big">${p.m}n + ${p.b}</p><p>${bi(T(`The box holds n = ${p.n}. What does the rule give?`, `La caja guarda n = ${p.n}. ¿Qué da la regla?`))}</p>`,
    });
  },
  "balance-moves"(el, c) {
    const start = { left: c.left, right: c.right };
    let st = { ...start, balanced: true, tilt: "level", solved: false };
    const moves = [
      {
        op: "sub",
        amount: c.left,
        side: "both",
        label: T(
          `Take ${c.left} blocks off both sides`,
          `Quitar ${c.left} bloques de los dos lados`,
        ),
      },
      {
        op: "sub",
        amount: c.left,
        side: "left",
        label: T(
          `Take ${c.left} blocks off the left side only`,
          `Quitar ${c.left} bloques solo del lado izquierdo`,
        ),
      },
      {
        op: "add",
        amount: 2,
        side: "both",
        label: T("Add 2 blocks to both sides", "Agregar 2 bloques a los dos lados"),
      },
    ];
    const draw = () => {
      const angle = st.tilt === "level" ? 0 : st.tilt === "left" ? -8 : 8;
      const eqText = `x${st.left > 0 ? ` + ${st.left}` : st.left < 0 ? ` − ${-st.left}` : ""} ${st.balanced ? "=" : "≠"} ${st.right}`;
      el.innerHTML = `<svg class="fx-scale" viewBox="0 0 100 50" aria-hidden="true" focusable="false"><polygon points="45,48 55,48 50,30" class="fx-post"/><g transform="rotate(${angle} 50 30)"><rect x="8" y="28" width="84" height="3" class="fx-beam"/><rect x="12" y="18" width="10" height="10" rx="2" class="fx-bag"/><text x="17" y="26" text-anchor="middle" class="fx-scale-t">x</text>${Array.from({ length: Math.max(0, Math.min(st.left, 6)) }, (_, i) => `<rect x="${24 + i * 4}" y="24" width="3.5" height="4" class="fx-block"/>`).join("")}${Array.from({ length: Math.max(0, Math.min(st.right, 12)) }, (_, i) => `<rect x="${60 + (i % 6) * 5}" y="${24 - Math.floor(i / 6) * 5}" width="4" height="4" class="fx-block"/>`).join("")}</g></svg>
        <p class="fx-big" data-eq>${eqText}</p>
        <p>${bi(st.balanced ? (st.solved ? T(`Level, and the bag is alone: x = ${st.right}.`, `Nivelada, y la bolsa está sola: x = ${st.right}.`) : T("The scale is level. Both sides still weigh the same.", "La balanza está nivelada. Los dos lados pesan lo mismo.")) : T(`The scale tips to the ${st.tilt}. The sides are no longer equal.`, `La balanza se inclina a la ${st.tilt === "left" ? "izquierda" : "derecha"}. Los lados ya no son iguales.`))}</p>
        <div class="fx-row fx-col">${moves.map((m, i) => btn(`data-move="${i}"`, bi(m.label))).join("")}${btn("data-reset", bi(T("Start over", "Empezar de nuevo")))}</div>`;
    };
    draw();
    el.addEventListener("click", (e) => {
      const m = e.target.closest("[data-move]");
      if (e.target.closest("[data-reset]"))
        st = { ...start, balanced: true, tilt: "level", solved: false };
      else if (m) st = Mo.applyMove(st.balanced ? st : start, moves[Number(m.dataset.move)]);
      else return;
      const sel = m ? `[data-move="${m.dataset.move}"]` : "[data-reset]";
      draw();
      el.querySelector(sel)?.focus();
    });
  },
  "balance-try"(el, c) {
    answerWidget(el, {
      make: Mo.balanceProblem,
      hints: c.hints,
      question: (p) => `<p class="fx-big">x + ${p.left} = ${p.right}</p>`,
    });
  },
  "regroup-walk"(el, c) {
    const r = Mo.addColumns(c.a, c.b);
    let at = 0;
    const word = {
      ones: T("Ones", "Unidades"),
      tens: T("Tens", "Decenas"),
      hundreds: T("Hundreds", "Centenas"),
    };
    const line = (s) =>
      s.carryOut
        ? T(
            `${word[s.place].en}: ${s.x} + ${s.y}${s.carryIn ? ` + ${s.carryIn} traded` : ""} = ${s.sum}. That is ${s.carryOut} ten${s.carryOut > 1 ? "s" : ""} and ${s.write} ${s.place}. Write ${s.write}, carry ${s.carryOut}.`,
            `${word[s.place].es}: ${s.x} + ${s.y}${s.carryIn ? ` + ${s.carryIn} cambiada` : ""} = ${s.sum}. Eso es ${s.carryOut} decena y ${s.write}. Escriban ${s.write} y lleven ${s.carryOut}.`,
          )
        : T(
            `${word[s.place].en}: ${s.x} + ${s.y}${s.carryIn ? ` + ${s.carryIn} traded` : ""} = ${s.sum}. Write ${s.write}.`,
            `${word[s.place].es}: ${s.x} + ${s.y}${s.carryIn ? ` + ${s.carryIn} cambiada` : ""} = ${s.sum}. Escriban ${s.write}.`,
          );
    const draw = () => {
      const done = r.steps.slice(0, at);
      const cols = r.steps.length;
      const digit = (n, k) => String(n).split("").reverse()[k] ?? "";
      const cell = (v) => `<td>${v}</td>`;
      const row = (fn) => Array.from({ length: cols }, (_, k) => cell(fn(cols - 1 - k))).join("");
      el.innerHTML = `<table class="fx-column" aria-hidden="true"><tbody>
        <tr class="fx-carry"><td></td>${row((k) => (k > 0 && done[k - 1]?.carryOut ? done[k - 1].carryOut : ""))}</tr>
        <tr><td></td>${row((k) => digit(c.a, k))}</tr>
        <tr><td>+</td>${row((k) => digit(c.b, k))}</tr>
        <tr class="fx-sum"><td></td>${row((k) => (done[k] ? done[k].write : ""))}</tr></tbody></table>
        <ol class="fx-lines">${done.map((s) => `<li>${bi(line(s))}</li>`).join("")}</ol>
        ${at < r.steps.length ? btn("data-next-col", bi(T(`Add the ${r.steps[at].place}`, `Sumar las ${word[r.steps[at].place].es.toLowerCase()}`))) : `<p class="fx-big">${c.a} + ${c.b} = ${r.total}</p>${btn("data-again", bi(T("Watch again", "Ver otra vez")))}`}`;
    };
    draw();
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-next-col]")) at++;
      else if (e.target.closest("[data-again]")) at = 0;
      else return;
      draw();
      el.querySelector("[data-next-col],[data-again]")?.focus();
    });
  },
  "regroup-try"(el, c) {
    answerWidget(el, {
      make: Mo.regroupProblem,
      hints: c.hints,
      question: (p) => `<p class="fx-big">${p.a} + ${p.b}</p>`,
    });
  },
  "routine-pick"(el, c) {
    const KEY = "fx:routine";
    let chosen = c.options.some((o) => o.id === store.get(KEY)) ? store.get(KEY) : null;
    const draw = (saved = false) => {
      const o = c.options.find((x) => x.id === chosen);
      el.innerHTML = `<div class="fx-row fx-col">${c.options.map((x) => btn(`data-opt="${x.id}" aria-pressed="${x.id === chosen}"`, bi(x.label))).join("")}</div>
        ${o ? `<div class="fx-card"><h3>${bi(o.label)}</h3><ol>${o.steps.map((s) => `<li>${bi(s)}</li>`).join("")}</ol>${btn("data-save", bi(T("Save as our routine", "Guardar como nuestra rutina")))}</div>` : ""}
        <p class="fx-feedback" role="status" aria-live="polite">${saved ? bi(T("Saved on this phone. It will be here next time.", "Guardado en este teléfono. Estará aquí la próxima vez.")) : ""}</p>`;
    };
    draw();
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-opt]");
      if (b) {
        chosen = b.dataset.opt;
        draw();
        return el.querySelector(`[data-opt="${chosen}"]`).focus();
      }
      if (e.target.closest("[data-save]")) {
        store.set(KEY, chosen);
        draw(true);
        el.querySelector("[data-save]").focus();
      }
    });
  },
  "skill-cycle"(el, c) {
    el.innerHTML = `<div class="fx-row fx-cycle">${c.skills.map((s, i) => `${btn(`data-skill="${s.id}"`, bi(s.label))}${i < c.skills.length - 1 ? '<span aria-hidden="true">→</span>' : '<span aria-hidden="true">↺</span>'}`).join("")}</div><p class="fx-card" data-gives aria-live="polite"></p>`;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-skill]");
      if (!b) return;
      el.querySelectorAll("[data-skill]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)),
      );
      el.querySelector("[data-gives]").innerHTML = bi(
        c.skills.find((s) => s.id === b.dataset.skill).gives,
      );
    });
  },
  "skill-sort"(el, c) {
    const skills = EXPLAINERS.find((x) => x.id === "four-skills").steps.find(
      (s) => s.try?.kind === "skill-cycle",
    ).try.skills;
    let i = 0;
    let misses = 0;
    const draw = () => {
      const it = c.items[i];
      el.innerHTML = it
        ? `<p class="fx-count">${bi(T(`Activity ${i + 1} of ${c.items.length}`, `Actividad ${i + 1} de ${c.items.length}`))}</p><p class="fx-big">${bi(it.text)}</p>
          <div class="fx-row">${skills.map((s) => btn(`data-pick="${s.id}"`, bi(s.label))).join("")}</div>${status()}`
        : `<p class="fx-big">${bi(T("All four sorted. Most days use more than one skill.", "Las cuatro están ordenadas. Casi todos los días se usa más de una habilidad."))}</p>${btn("data-again", bi(T("Try again", "Intentar otra vez")))}`;
    };
    draw();
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-again]")) {
        i = 0;
        draw();
        return el.querySelector("[data-pick]")?.focus();
      }
      const b = e.target.closest("[data-pick]");
      if (!b) return;
      if (b.dataset.pick === c.items[i].skill) {
        i++;
        misses = 0;
        draw();
        say(el, UI.right, "ok");
        return el.querySelector("[data-pick],[data-again]")?.focus();
      }
      misses++;
      const h = c.hints[Math.min(misses, c.hints.length) - 1];
      say(
        el,
        { en: `Not quite. ${UI.hint.en}: ${h.en}`, es: `Todavía no. ${UI.hint.es}: ${h.es}` },
        "miss",
      );
    });
  },
};

function setLang(root, lang) {
  root.dataset.fxLang = lang;
  root
    .querySelectorAll("[data-fx-setlang]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fxSetlang === lang)));
  store.set("fx:lang", lang);
}

function player(section) {
  const steps = [...section.querySelectorAll("[data-fx-step]")];
  let at = 0;
  section.classList.add("is-player");
  section.insertAdjacentHTML(
    "beforeend",
    `<div class="fx-nav"><p class="fx-count" aria-live="polite" data-fx-count></p><div class="fx-row">${btn("data-fx-go='-1'", `← ${bi(UI.back)}`)}${btn("data-fx-go='1' class='fx-btn fx-primary'", `${bi(UI.next)} →`)}</div></div>`,
  );
  const show = (focus) => {
    steps.forEach((s, i) => {
      s.hidden = i !== at;
    });
    section.querySelector("[data-fx-count]").innerHTML = bi(
      fill(UI.step, { n: at + 1, total: steps.length }),
    );
    section.querySelector("[data-fx-go='-1']").disabled = at === 0;
    section.querySelector("[data-fx-go='1']").disabled = at === steps.length - 1;
    if (focus) {
      steps[at].tabIndex = -1;
      steps[at].focus();
    }
  };
  section.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fx-go]");
    if (!b || b.closest(".fx-explainer") !== section) return;
    at = Math.max(0, Math.min(steps.length - 1, at + Number(b.dataset.fxGo)));
    show(true);
  });
  show(false);
}

export function mountExplainers(root = document.querySelector("[data-fx-root]")) {
  if (!root || root.dataset.fxMounted) return;
  root.dataset.fxMounted = "1";
  const saved = store.get("fx:lang");
  setLang(
    root,
    ["en", "es", "both"].includes(saved)
      ? saved
      : document.documentElement.lang === "es"
        ? "es"
        : "en",
  );
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fx-setlang]");
    if (b) setLang(root, b.dataset.fxSetlang);
  });
  for (const el of root.querySelectorAll("[data-fx-try]")) {
    const [id, i] = el.dataset.fxAt.split(":");
    const config = EXPLAINERS.find((x) => x.id === id)?.steps[Number(i)]?.try;
    const widget = WIDGETS[el.dataset.fxTry];
    if (config && widget) widget(el, config);
  }
  root.querySelectorAll("[data-fx-explainer]").forEach(player);
}

export const WIDGET_KINDS = Object.keys(WIDGETS);
if (typeof document !== "undefined") mountExplainers();
