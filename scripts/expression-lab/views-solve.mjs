// Views for equations on a balance and inequalities on a number line.

import { unsimplified } from "../../algebra-balance-scale/balance-model.js";
import * as BR from "../../algebra-balance-scale/rational.js";
import { choices, field, h, s } from "./dom.mjs";
import * as S from "./model-solve.mjs";

const L = (ctx, en, es) => (ctx.lang === "es" ? es : en);

// ── balance ─────────────────────────────────────────────────────────────────
function balanceSvg(leftText, rightText, tiltDir, ctx) {
  const angle = tiltDir * -8;
  const desc =
    tiltDir === 0
      ? L(
          ctx,
          `Balance is level: ${leftText} on the left, ${rightText} on the right.`,
          `La balanza está equilibrada: ${leftText} a la izquierda, ${rightText} a la derecha.`,
        )
      : L(
          ctx,
          `Balance tips: the ${tiltDir > 0 ? "left" : "right"} side is heavier. The sides are not equal.`,
          `La balanza se inclina: el lado ${tiltDir > 0 ? "izquierdo" : "derecho"} pesa más. Los lados no son iguales.`,
        );
  return h(
    "figure",
    { class: "xl-balance" },
    s(
      "svg",
      { viewBox: "0 0 320 150", role: "img", "aria-label": desc },
      s("polygon", { points: "160,60 145,140 175,140", class: "xl-stand" }),
      s(
        "g",
        { transform: `rotate(${angle} 160 60)`, class: "xl-beam-g" },
        s("rect", { x: 20, y: 56, width: 280, height: 8, rx: 4, class: "xl-beam" }),
        s("rect", { x: 10, y: 20, width: 110, height: 36, rx: 8, class: "xl-pan" }),
        s("rect", { x: 200, y: 20, width: 110, height: 36, rx: 8, class: "xl-pan" }),
        s("text", { x: 65, y: 44, "text-anchor": "middle", class: "xl-svg-label" }, leftText),
        s("text", { x: 255, y: 44, "text-anchor": "middle", class: "xl-svg-label" }, rightText),
      ),
    ),
    h("figcaption", { class: "xl-sub", text: desc }),
  );
}

export function balanceView(p, ctx) {
  let e = S.toEquation(p);
  const v = p.v;
  const pic = h("div", {});
  const eqLine = h("p", { class: "xl-expr" });
  const history = h("ol", { class: "xl-history" });
  const paint = (
    tiltDir = 0,
    l = S.eqText(e, v).split(" = ")[0],
    r = S.eqText(e, v).split(" = ")[1],
  ) => {
    pic.replaceChildren(balanceSvg(l, r, tiltDir, ctx));
    eqLine.textContent = S.eqText(e, v);
  };
  paint();
  history.append(h("li", { text: S.eqText(e, v) }));

  if (p.kind === "test") {
    let verdictDone = false;
    const verdict = choices(
      L(ctx, `Is ${v} = ${p.guess} a solution?`, `¿Es ${v} = ${p.guess} una solución?`),
      [
        {
          value: "yes",
          label: L(ctx, "Yes, it makes the equation true", "Sí, hace verdadera la ecuación"),
        },
        { value: "no", label: L(ctx, "No, it makes it false", "No, la hace falsa") },
      ],
      () => {},
    );
    const tryF = field(L(ctx, "Try another value", "Prueba otro valor"), { numeric: true });
    tryF.wrap.hidden = true;
    return {
      el: h(
        "div",
        {},
        h("p", {
          class: "xl-ask",
          text: L(
            ctx,
            `Substitute ${p.guess} for ${v}. Is the equation true?`,
            `Sustituye ${v} por ${p.guess}. ¿La ecuación es verdadera?`,
          ),
        }),
        eqLine,
        pic,
        verdict.group,
        tryF.wrap,
      ),
      check() {
        if (!verdictDone) {
          if (!verdict.value())
            return { pending: true, note: L(ctx, "Choose yes or no.", "Elige sí o no.") };
          const truth = S.isSolution(p, p.guess);
          if ((verdict.value() === "yes") !== truth)
            return {
              ok: false,
              tag: truth ? null : "equation-answered-with-given-number",
              focus: verdict.buttons[0],
            };
          if (truth) return { ok: true };
          verdictDone = true;
          tryF.wrap.hidden = false;
          tryF.input.focus();
          return {
            progress: true,
            note: L(
              ctx,
              `Right: ${p.guess} is not a solution. Now find the value that is.`,
              `Correcto: ${p.guess} no es una solución. Ahora halla el valor que sí lo es.`,
            ),
          };
        }
        const val = tryF.input.value.trim();
        if (!/^\d+(\.\d+)?$/.test(val)) return { pending: true, note: "unreadable" };
        const truth = S.isSolution(p, val);
        const x = BR.parseUnsigned(val);
        const vals = [BR.add(BR.mul(e.l.a, x), e.l.b), BR.add(BR.mul(e.r.a, x), e.r.b)];
        const sides = vals.map(BR.fmt);
        paint(truth ? 0 : BR.cmp(vals[0], vals[1]), sides[0], sides[1]);
        if (truth) return { ok: true };
        return {
          ok: false,
          tag: null,
          note: L(
            ctx,
            `With ${v} = ${val}: ${sides[0]} and ${sides[1]} are not equal.`,
            `Con ${v} = ${val}: ${sides[0]} y ${sides[1]} no son iguales.`,
          ),
          focus: tryF.input,
        };
      },
    };
  }

  let move = null;
  const op = choices(
    L(ctx, "Operation for both sides", "Operación para los dos lados"),
    ["+", "−", "×", "÷"].map((value) => ({ value, label: value })),
    () => {},
  );
  const amt = field(L(ctx, "Amount", "Cantidad"), { numeric: true });
  const entry = h("div", { class: "xl-step", hidden: true });
  const unsimp = h("p", { class: "xl-written" });
  const lf = field(L(ctx, "Left side now", "Lado izquierdo ahora"));
  const rf = field(L(ctx, "Right side now", "Lado derecho ahora"));
  entry.append(unsimp, lf.wrap, rf.wrap);
  const moveBtn = h("button", {
    type: "button",
    class: "xl-btn",
    text: L(ctx, "Do it to both sides", "Hacerlo en los dos lados"),
  });
  let pendingMiss = null;
  moveBtn.addEventListener("click", () => {
    const res = S.readMove(e, op.value(), amt.input.value, v);
    if (!res.ok) {
      pendingMiss = {
        pending: true,
        note: L(
          ctx,
          "Choose an operation and a positive number.",
          "Elige una operación y un número positivo.",
        ),
      };
      return ctx.autoCheck();
    }
    if (res.warn) {
      pendingMiss = {
        ok: false,
        tag: res.warn,
        note: L(
          ctx,
          "That keeps the balance level, but it does not get the variable alone.",
          "Eso mantiene la balanza equilibrada, pero no deja sola a la variable.",
        ),
      };
      return ctx.autoCheck();
    }
    move = res.move;
    unsimp.textContent = `${unsimplified(e.l, move, v)} = ${unsimplified(e.r, move, v)}`;
    entry.hidden = false;
    lf.input.value = "";
    rf.input.value = "";
    lf.input.focus();
  });
  return {
    el: h(
      "div",
      {},
      h("p", {
        class: "xl-ask",
        text: L(
          ctx,
          "Get the variable alone. Every move happens on both sides.",
          "Deja sola a la variable. Cada paso se hace en los dos lados.",
        ),
      }),
      eqLine,
      pic,
      h("div", { class: "xl-move" }, op.group, amt.wrap, moveBtn),
      entry,
      history,
    ),
    check() {
      if (pendingMiss) {
        const m = pendingMiss;
        pendingMiss = null;
        return m;
      }
      if (!move)
        return {
          pending: true,
          note: L(
            ctx,
            "Choose a move for both sides first.",
            "Primero elige un paso para los dos lados.",
          ),
        };
      const res = S.checkSides(e, move, lf.input.value, rf.input.value, v, S.solution(p));
      if (res.reason === "unreadable") return { pending: true, note: "unreadable" };
      if (!res.ok) {
        if (res.tilt) paint(res.tilt, lf.input.value, rf.input.value);
        return { ...res, focus: lf.input };
      }
      e = res.eq;
      move = null;
      entry.hidden = true;
      history.append(h("li", { text: S.eqText(e, v) }));
      paint();
      if (res.solved) {
        const x = S.solution(p);
        const orig = S.toEquation(p);
        const lhs = BR.fmt(BR.add(BR.mul(orig.l.a, x), orig.l.b));
        history.append(
          h("li", {
            text: L(
              ctx,
              `Check: ${v} = ${BR.fmt(x)} gives ${lhs} = ${BR.fmt(orig.r.b)}. True.`,
              `Comprobación: ${v} = ${BR.fmt(x)} da ${lhs} = ${BR.fmt(orig.r.b)}. Verdadero.`,
            ),
          }),
        );
        return { ok: true };
      }
      return {
        progress: true,
        note: L(
          ctx,
          "Balanced. What is the next move?",
          "Equilibrada. ¿Cuál es el siguiente paso?",
        ),
      };
    },
  };
}

// ── inequalities ────────────────────────────────────────────────────────────
function numberLine(p, g, ctx) {
  const lo = p.k - 6;
  const xAt = (n) => 20 + ((n - lo) / 12) * 300;
  const ticks = [];
  for (let n = lo; n <= p.k + 6; n++) {
    ticks.push(s("line", { x1: xAt(n), x2: xAt(n), y1: 52, y2: 64, class: "xl-tick" }));
    ticks.push(
      s("text", { x: xAt(n), y: 82, "text-anchor": "middle", class: "xl-svg-small" }, String(n)),
    );
  }
  const cx = xAt(g.at);
  const end = g.dir === "right" ? 330 : 10;
  const desc = L(
    ctx,
    `Number line: ${g.closed ? "closed" : "open"} circle at ${g.at}, shaded to the ${g.dir}.`,
    `Recta numérica: círculo ${g.closed ? "cerrado" : "abierto"} en ${g.at}, sombreado hacia la ${g.dir === "right" ? "derecha" : "izquierda"}.`,
  );
  return h(
    "figure",
    { class: "xl-line" },
    s(
      "svg",
      { viewBox: "0 0 340 92", role: "img", "aria-label": desc },
      s("line", { x1: 10, x2: 330, y1: 58, y2: 58, class: "xl-axis" }),
      ticks,
      s("line", { x1: cx, x2: end, y1: 58, y2: 58, class: "xl-ray" }),
      s("polygon", {
        points: g.dir === "right" ? "330,58 320,52 320,64" : "10,58 20,52 20,64",
        class: "xl-ray-head",
      }),
      s("circle", { cx, cy: 58, r: 8, class: g.closed ? "xl-dot xl-dot--closed" : "xl-dot" }),
    ),
    h("figcaption", { class: "xl-sub", text: desc }),
  );
}

function graphControls(p, ctx, onChange) {
  const g = { at: p.k - 3, closed: false, dir: "right" };
  const atOut = h("output", { class: "xl-out", text: String(g.at), "aria-live": "polite" });
  const step = (d) => {
    g.at = Math.max(p.k - 6, Math.min(p.k + 6, g.at + d));
    atOut.textContent = String(g.at);
    onChange(g);
  };
  const circle = choices(
    L(ctx, "Circle", "Círculo"),
    [
      { value: "open", label: L(ctx, "Open circle", "Círculo abierto") },
      { value: "closed", label: L(ctx, "Closed circle", "Círculo cerrado") },
    ],
    (val) => {
      g.closed = val === "closed";
      onChange(g);
    },
    "open",
  );
  const dir = choices(
    L(ctx, "Shade", "Sombrear"),
    [
      { value: "left", label: L(ctx, "Shade left", "Sombrear a la izquierda") },
      { value: "right", label: L(ctx, "Shade right", "Sombrear a la derecha") },
    ],
    (val) => {
      g.dir = val;
      onChange(g);
    },
    "right",
  );
  const el = h(
    "div",
    { class: "xl-graph-controls" },
    h(
      "div",
      {
        class: "xl-stepper",
        role: "group",
        "aria-label": L(ctx, "Boundary point", "Punto límite"),
      },
      h("span", { class: "xl-sub", text: L(ctx, "Boundary", "Límite") }),
      h("button", {
        type: "button",
        class: "xl-chip",
        "aria-label": L(ctx, "Move boundary left", "Mover el límite a la izquierda"),
        text: "−",
        onclick: () => step(-1),
      }),
      atOut,
      h("button", {
        type: "button",
        class: "xl-chip",
        "aria-label": L(ctx, "Move boundary right", "Mover el límite a la derecha"),
        text: "+",
        onclick: () => step(1),
      }),
    ),
    circle.group,
    dir.group,
  );
  return { el, g };
}

export function inequalityView(p, ctx) {
  if (p.kind === "write") {
    const ph = S.PHRASES[p.op][p.phrase ?? 0];
    const sym = choices(
      L(ctx, "Symbol", "Símbolo"),
      Object.keys(S.SYMBOL).map((value) => ({ value, label: S.SYMBOL[value] })),
      () => {},
    );
    return {
      el: h(
        "div",
        {},
        h("p", {
          class: "xl-ask",
          text: L(
            ctx,
            `Write an inequality: ${p.v} is ${ph.en} ${p.k}.`,
            `Escribe una desigualdad: ${p.v} es ${ph.es} ${p.k}.`,
          ),
        }),
        h("p", { class: "xl-expr", text: `${p.v}  ?  ${p.k}` }),
        sym.group,
      ),
      check: () =>
        sym.value()
          ? { ...S.checkSymbol(p, sym.value()), focus: sym.buttons[0] }
          : { pending: true, note: L(ctx, "Choose a symbol.", "Elige un símbolo.") },
    };
  }
  const pic = h("div", {});
  let graphStage = p.kind === "graph";
  const controls = graphControls(p, ctx, (g) => pic.replaceChildren(numberLine(p, g, ctx)));
  pic.replaceChildren(numberLine(p, controls.g, ctx));
  const graphBox = h("div", { hidden: !graphStage }, pic, controls.el);
  const solveF = field(
    L(ctx, "Solved inequality (use >, <, >=, <=)", "Desigualdad resuelta (usa >, <, >=, <=)"),
  );
  const solveBox =
    p.kind === "solve"
      ? h("div", {}, h("p", { class: "xl-expr", text: S.solveText(p) }), solveF.wrap)
      : null;
  const ask =
    p.kind === "graph"
      ? L(
          ctx,
          `Graph ${S.answerText(p)} on the number line.`,
          `Representa ${S.answerText(p)} en la recta numérica.`,
        )
      : L(
          ctx,
          "Solve the inequality, then graph the solution.",
          "Resuelve la desigualdad y luego representa la solución.",
        );
  return {
    el: h(
      "div",
      {},
      h("p", { class: "xl-ask", text: ask }),
      p.kind === "graph" ? h("p", { class: "xl-expr", text: S.answerText(p) }) : null,
      solveBox,
      graphBox,
    ),
    check() {
      if (!graphStage) {
        const res = S.checkSolved(p, solveF.input.value);
        if (res.reason === "unreadable") return { pending: true, note: "unreadable" };
        if (!res.ok) return { ...res, focus: solveF.input };
        graphStage = true;
        graphBox.hidden = false;
        controls.el.querySelector("button")?.focus();
        return {
          progress: true,
          note: L(
            ctx,
            `Solved: ${S.answerText(p)}. Now graph it.`,
            `Resuelta: ${S.answerText(p)}. Ahora represéntala.`,
          ),
        };
      }
      return { ...S.checkGraph(p, controls.g), focus: controls.el.querySelector("button") };
    },
  };
}
