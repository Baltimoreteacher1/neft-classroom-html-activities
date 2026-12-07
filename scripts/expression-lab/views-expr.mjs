// Views for parts, evaluate, order of operations, distributive property and equivalence.
// Each view renders model state and returns { el, check } where check() reports
// { ok } | { ok:false, tag, note, focus } | { progress, note } | { pending, note }.
import { fmt } from "./common.mjs";
import { choices, field, h, reducedMotion, s } from "./dom.mjs";
import * as E from "./model-equiv.mjs";
import * as O from "./model-order.mjs";
import * as P from "./model-parts.mjs";
import { ASK, PROPERTY_NAMES, REASONS, ROLE } from "./strings.mjs";

const L = (ctx, en, es) => (ctx.lang === "es" ? es : en);

// ── parts ───────────────────────────────────────────────────────────────────
export function partsView(p, ctx) {
  const terms = P.parseTerms(p.expr);
  const isTerm = p.ask === "term";
  const units = isTerm
    ? terms.map((t, i) => ({
        id: i,
        text: `${i > 0 ? (t.sign < 0 ? "− " : "+ ") : t.sign < 0 ? "−" : ""}${t.implicit ? "" : t.coef}${t.v ?? ""}`,
      }))
    : P.pieces(terms);
  const picked = new Set();
  const row = h("div", {
    class: "xl-expr xl-pieces",
    role: "group",
    "aria-label": L(ctx, "Expression pieces", "Piezas de la expresión"),
  });
  for (const u of units) {
    const b = h("button", {
      type: "button",
      class: "xl-piece",
      "aria-pressed": "false",
      text: u.text,
    });
    b.addEventListener("click", () => {
      picked.has(u.id) ? picked.delete(u.id) : picked.add(u.id);
      b.setAttribute("aria-pressed", String(picked.has(u.id)));
    });
    row.append(b);
  }
  const structure = h("ul", { class: "xl-structure", hidden: true });
  return {
    el: h("div", {}, h("p", { class: "xl-ask", text: ASK[p.ask][ctx.lang] }), row, structure),
    check() {
      const res = P.checkParts(p, [...picked]);
      if (res.ok) {
        structure.hidden = false;
        structure.replaceChildren(
          ...P.pieces(terms)
            .filter((x) => x.role !== "operator")
            .map((x) =>
              h("li", { "data-role": x.role, text: `${x.text}: ${ROLE[x.role][ctx.lang]}` }),
            ),
        );
      }
      return res;
    },
  };
}

// ── evaluate ────────────────────────────────────────────────────────────────
export function evaluateView(p, ctx) {
  const expr = P.evaluateExpr(p);
  const line = h("p", { class: "xl-expr", "aria-live": "polite" });
  const varChip = h("span", { class: "xl-var", text: p.v });
  const [before, after] = expr.split(`${p.a}${p.v}`);
  line.append(before, `${p.a}`, varChip, after);
  let substituted = false;
  const written = h("p", { class: "xl-written", hidden: true });
  const sub = h("button", {
    type: "button",
    class: "xl-btn",
    text: L(ctx, `Substitute ${p.v} = ${p.value}`, `Sustituir ${p.v} = ${p.value}`),
    onclick: () => {
      substituted = true;
      varChip.textContent = ` × ${p.value}`;
      varChip.classList.add(reducedMotion() ? "xl-var--set" : "xl-var--drop");
      written.hidden = false;
      written.textContent = `${L(ctx, "Written", "Escrito")}: ${P.substituted(p)}`;
      sub.disabled = true;
      input.focus();
    },
  });
  const { wrap, input } = field(L(ctx, "Value of the expression", "Valor de la expresión"), {
    numeric: true,
  });
  return {
    el: h(
      "div",
      {},
      h("p", {
        class: "xl-ask",
        text: L(ctx, `Evaluate when ${p.v} = ${p.value}.`, `Evalúa cuando ${p.v} = ${p.value}.`),
      }),
      line,
      sub,
      written,
      wrap,
    ),
    check() {
      if (!substituted)
        return {
          pending: true,
          note: L(
            ctx,
            "First press Substitute to put the value in.",
            "Primero oprime Sustituir para poner el valor.",
          ),
        };
      const res = P.checkEvaluate(p, input.value, ctx.lang);
      return res.reason === "unreadable"
        ? { pending: true, note: "unreadable" }
        : { ...res, focus: input };
    },
  };
}

// ── order of operations ─────────────────────────────────────────────────────
export function orderView(p, ctx) {
  let tree = p.tree;
  let chosen = null;
  const exprEl = h("div", {
    class: "xl-expr xl-order",
    role: "group",
    "aria-label": L(ctx, "Choose the next operation", "Elige la siguiente operación"),
  });
  const history = h("ol", { class: "xl-history", "aria-label": L(ctx, "Your steps", "Tus pasos") });
  const stepBox = h("div", { class: "xl-step", hidden: true });
  const reason = choices(
    L(ctx, "Why can this go now?", "¿Por qué puede ir ahora?"),
    Object.keys(REASONS).map((value) => ({ value, label: REASONS[value][ctx.lang] })),
    () => {},
  );
  const { wrap, input } = field(L(ctx, "Value of this step", "Valor de este paso"), {
    numeric: true,
  });
  const stepLabel = h("p", { class: "xl-step-label" });
  stepBox.append(
    stepLabel,
    h("p", { class: "xl-sub", text: L(ctx, "Why can this go now?", "¿Por qué puede ir ahora?") }),
    reason.group,
    wrap,
  );
  let pendingMiss = null;

  function paint() {
    exprEl.replaceChildren();
    const toks = O.tokens(tree);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.kind === "num" && toks[i - 1]?.sup) continue;
      if (t.kind === "op") {
        const node = O.at(tree, t.path);
        const label = t.sup
          ? L(
              ctx,
              `power: ${node.l.n ?? "group"} to the ${node.r.n}`,
              `potencia: ${node.l.n ?? "grupo"} a la ${node.r.n}`,
            )
          : L(ctx, `operation ${t.text}`, `operación ${t.text}`);
        const b = h("button", {
          type: "button",
          class: `xl-op${t.sup ? " xl-op--pow" : ""}`,
          "aria-pressed": String(chosen === t.path),
          "aria-label": label,
          text: t.sup ? node.r.n : t.text,
        });
        b.addEventListener("click", () => pick(t.path));
        exprEl.append(b);
      } else
        exprEl.append(
          h("span", { class: t.kind === "paren" ? "xl-paren" : "xl-num", text: t.text }),
        );
    }
  }
  function pick(path) {
    const res = O.chooseOp(tree, path);
    chosen = res.ok ? path : null;
    paint();
    if (!res.ok) {
      stepBox.hidden = true;
      pendingMiss = {
        ok: false,
        tag: res.tag,
        note: L(ctx, "That operation cannot go yet.", "Esa operación todavía no puede ir."),
      };
      ctx.autoCheck();
      return;
    }
    pendingMiss = null;
    const node = O.at(tree, path);
    stepLabel.textContent = `${L(ctx, "Step", "Paso")}: ${O.text({ ...node, paren: false })}${O.expanded(tree, path) ? ` = ${O.expanded(tree, path)}` : ""}`;
    stepBox.hidden = false;
    input.value = "";
    reason.buttons[0].focus();
  }
  paint();
  history.append(h("li", { text: O.text(tree) }));
  return {
    el: h(
      "div",
      {},
      h("p", {
        class: "xl-ask",
        text: L(ctx, "Tap the operation that goes next.", "Toca la operación que va primero."),
      }),
      exprEl,
      stepBox,
      history,
    ),
    check() {
      if (pendingMiss) {
        const m = pendingMiss;
        pendingMiss = null;
        return m;
      }
      if (!chosen)
        return {
          pending: true,
          note: L(ctx, "Tap an operation first.", "Primero toca una operación."),
        };
      if (reason.value() !== O.reasonFor(tree, chosen))
        return {
          ok: false,
          tag: null,
          note: L(
            ctx,
            "Check your reason: which rule lets this operation go now?",
            "Revisa tu razón: ¿qué regla deja que esta operación vaya ahora?",
          ),
          focus: reason.buttons[0],
        };
      const res = O.checkStep(tree, chosen, input.value, ctx.lang);
      if (res.reason === "unreadable") return { pending: true, note: "unreadable" };
      if (!res.ok) return { ...res, focus: input };
      tree = res.tree;
      chosen = null;
      stepBox.hidden = true;
      history.append(h("li", { text: `= ${O.text(tree)}` }));
      paint();
      if (O.done(tree)) return { ok: true };
      exprEl.querySelector("button")?.focus();
      return {
        progress: true,
        note: L(ctx, "Good step. What goes next?", "Buen paso. ¿Qué sigue?"),
      };
    },
  };
}

// ── distributive property ───────────────────────────────────────────────────
function areaSvg(p, ctx, known) {
  const W = 320;
  const Hh = 120;
  const leftLen = p.kind === "numeric" ? p.b : p.kind === "factor" ? 6 : 6;
  const rightLen = p.kind === "numeric" ? p.c : p.kind === "factor" ? 4 : 3;
  const lw = Math.round((W - 40) * (leftLen / (leftLen + rightLen)));
  const width = p.kind === "factor" ? "?" : String(p.a);
  const lens =
    p.kind === "factor" ? ["?", "?"] : [String(p.kind === "numeric" ? p.b : p.v), String(p.c)];
  const areas = known;
  return s(
    "svg",
    {
      viewBox: `0 0 ${W} ${Hh + 40}`,
      class: "xl-area",
      role: "img",
      "aria-label": L(
        ctx,
        `Area model: width ${width}, lengths ${lens.join(" and ")}`,
        `Modelo de área: ancho ${width}, largos ${lens.join(" y ")}`,
      ),
    },
    s("rect", { x: 30, y: 24, width: lw, height: Hh, class: "xl-area-a" }),
    s("rect", { x: 30 + lw, y: 24, width: W - 40 - lw, height: Hh, class: "xl-area-b" }),
    s("text", { x: 16, y: 24 + Hh / 2, class: "xl-svg-label", "text-anchor": "middle" }, width),
    s("text", { x: 30 + lw / 2, y: 16, class: "xl-svg-label", "text-anchor": "middle" }, lens[0]),
    s(
      "text",
      { x: 30 + lw + (W - 40 - lw) / 2, y: 16, class: "xl-svg-label", "text-anchor": "middle" },
      lens[1],
    ),
    s(
      "text",
      { x: 30 + lw / 2, y: 24 + Hh / 2 + 6, class: "xl-svg-area", "text-anchor": "middle" },
      areas[0],
    ),
    s(
      "text",
      {
        x: 30 + lw + (W - 40 - lw) / 2,
        y: 24 + Hh / 2 + 6,
        class: "xl-svg-area",
        "text-anchor": "middle",
      },
      areas[1],
    ),
  );
}

function tilesSvg(p, ctx) {
  const rows = p.kind === "factor" ? p.g : p.a;
  const xs = p.kind === "factor" ? p.m : 1;
  const ones = p.kind === "factor" ? p.n : p.c;
  const cell = 18;
  const width = 20 + xs * 64 + ones * (cell + 4);
  const kids = [];
  for (let r = 0; r < rows; r++) {
    const y = 6 + r * (cell + 6);
    for (let i = 0; i < xs; i++)
      kids.push(
        s("rect", { x: 6 + i * 64, y, width: 58, height: cell, rx: 3, class: "xl-tile-x" }),
      );
    for (let i = 0; i < ones; i++)
      kids.push(
        s("rect", {
          x: 12 + xs * 64 + i * (cell + 4),
          y,
          width: cell,
          height: cell,
          rx: 3,
          class: "xl-tile-1",
        }),
      );
  }
  return s(
    "svg",
    {
      viewBox: `0 0 ${width} ${12 + rows * (cell + 6)}`,
      class: "xl-tiles",
      role: "img",
      "aria-label": L(
        ctx,
        `Algebra tiles: ${rows} rows, each with ${xs} ${p.v}-tile${xs > 1 ? "s" : ""} and ${ones} unit tiles`,
        `Fichas algebraicas: ${rows} filas, cada una con ${xs} ficha(s) ${p.v} y ${ones} fichas de unidad`,
      ),
    },
    kids,
  );
}

export function distributeView(p, ctx) {
  const factor = p.kind === "factor";
  const known = factor
    ? [`${p.g * p.m === 1 ? "" : p.g * p.m}${p.v}`, String(p.g * p.n)]
    : ["?", "?"];
  const pic = h("div", { class: "xl-pic" }, areaSvg(p, ctx, known));
  const f1 = field(
    factor
      ? L(ctx, "Width: the greatest common factor", "Ancho: el máximo común divisor")
      : L(ctx, "Area of the left part", "Área de la parte izquierda"),
    { numeric: factor },
  );
  const f2 = factor ? null : field(L(ctx, "Area of the right part", "Área de la parte derecha"));
  const f3 = field(
    factor
      ? L(ctx, "Factored expression", "Expresión factorizada")
      : p.kind === "numeric"
        ? L(ctx, "Total area", "Área total")
        : L(ctx, "Expanded expression", "Expresión desarrollada"),
    { numeric: p.kind === "numeric" },
  );
  let tilesOn = false;
  const tilesBtn =
    p.kind !== "numeric" && !ctx.family
      ? h("button", {
          type: "button",
          class: "xl-btn xl-ghost",
          "aria-pressed": "false",
          text: L(ctx, "Show algebra tiles", "Mostrar fichas algebraicas"),
          onclick: () => {
            tilesOn = !tilesOn;
            tilesBtn.setAttribute("aria-pressed", String(tilesOn));
            pic.replaceChildren(tilesOn ? tilesSvg(p, ctx) : areaSvg(p, ctx, known));
          },
        })
      : null;
  const ask = factor
    ? L(
        ctx,
        `Factor ${E.distributeExpr(p)}. Find the width, then write it as width × (length).`,
        `Factoriza ${E.distributeExpr(p)}. Halla el ancho y escríbelo como ancho × (largo).`,
      )
    : L(
        ctx,
        `Use the area model for ${E.distributeExpr(p)}.`,
        `Usa el modelo de área para ${E.distributeExpr(p)}.`,
      );
  const fields = { area1: f1.input, area2: f2?.input, final: f3.input };
  return {
    el: h(
      "div",
      {},
      h("p", { class: "xl-ask", text: ask }),
      pic,
      tilesBtn,
      f1.wrap,
      f2?.wrap,
      f3.wrap,
    ),
    check() {
      const res = E.checkDistribute(
        p,
        { area1: f1.input.value, area2: f2?.input.value ?? "", final: f3.input.value },
        ctx.lang,
      );
      if (!res.ok) return { ...res, focus: fields[res.field] };
      if (!factor) pic.replaceChildren(areaSvg(p, ctx, [f1.input.value, f2.input.value]));
      return res;
    },
  };
}

// ── equivalent expressions ──────────────────────────────────────────────────
export function equivalentView(p, ctx) {
  if (p.kind === "simplify") {
    const f = field(L(ctx, "Simplest form", "Forma más simple"));
    return {
      el: h(
        "div",
        {},
        h("p", {
          class: "xl-ask",
          text: L(
            ctx,
            "Combine like terms. Write the simplest equivalent expression.",
            "Combina términos semejantes. Escribe la expresión equivalente más simple.",
          ),
        }),
        h("p", { class: "xl-expr", text: p.target }),
        f.wrap,
      ),
      check: () => {
        const res = E.checkSimplify(p, f.input.value);
        return res.reason === "unreadable"
          ? { pending: true, note: "unreadable" }
          : { ...res, focus: f.input };
      },
    };
  }
  if (p.kind === "property") {
    const [l, r] = p.statement.split("=");
    const pickProp = choices(
      L(ctx, "Which property?", "¿Qué propiedad?"),
      E.PROPERTIES.map((value) => ({ value, label: PROPERTY_NAMES[value][ctx.lang] })),
      () => {},
    );
    const evidence = h("p", {
      class: "xl-sub",
      text: L(
        ctx,
        `Both sides are equal: ${l.trim()} and ${r.trim()} have the same value.`,
        `Los dos lados son iguales: ${l.trim()} y ${r.trim()} tienen el mismo valor.`,
      ),
    });
    return {
      el: h(
        "div",
        {},
        h("p", {
          class: "xl-ask",
          text: L(
            ctx,
            "Which property makes these equal?",
            "¿Qué propiedad hace que sean iguales?",
          ),
        }),
        h("p", { class: "xl-expr", text: p.statement }),
        evidence,
        pickProp.group,
      ),
      check: () =>
        pickProp.value()
          ? { ...E.checkProperty(p, pickProp.value()), focus: pickProp.buttons[0] }
          : { pending: true, note: L(ctx, "Choose a property.", "Elige una propiedad.") },
    };
  }
  const verdicts = {};
  let testedAt = null;
  const cards = p.cards.map((card, i) => {
    const c = choices(
      card.text,
      [
        { value: "yes", label: L(ctx, "Equivalent", "Equivalente") },
        { value: "no", label: L(ctx, "Not equivalent", "No equivalente") },
      ],
      (v) => {
        verdicts[i] = v === "yes";
      },
    );
    return h(
      "div",
      { class: "xl-card" },
      h("p", { class: "xl-card-expr", text: card.text }),
      c.group,
    );
  });
  const tv = field(L(ctx, "Test a value", "Prueba un valor"), {
    numeric: true,
    attrs: { value: "2" },
  });
  const table = h("table", { class: "xl-table", hidden: true });
  const testBtn = h("button", {
    type: "button",
    class: "xl-btn xl-ghost",
    text: L(ctx, "Test it", "Probar"),
    onclick: () => {
      const x = Number.parseInt(tv.input.value, 10);
      if (!Number.isFinite(x) || Math.abs(x) > 99) return;
      testedAt = x;
      const tp = E.testPoint(p, x);
      table.hidden = false;
      table.replaceChildren(
        h("caption", {
          text: L(ctx, `Values when ${tp.v} = ${x}`, `Valores cuando ${tp.v} = ${x}`),
        }),
        h("tr", {}, h("th", { scope: "row", text: p.target }), h("td", { text: fmt(tp.target) })),
        ...p.cards.map((card, i) =>
          h(
            "tr",
            {},
            h("th", { scope: "row", text: card.text }),
            h("td", { text: fmt(tp.cards[i]) }),
          ),
        ),
      );
    },
  });
  return {
    el: h(
      "div",
      {},
      h("p", {
        class: "xl-ask",
        text: L(
          ctx,
          "Which cards are equivalent to this expression?",
          "¿Qué tarjetas son equivalentes a esta expresión?",
        ),
      }),
      h("p", { class: "xl-expr", text: p.target }),
      h("div", { class: "xl-tester" }, tv.wrap, testBtn),
      table,
      h("div", { class: "xl-cards" }, cards),
    ),
    check() {
      const res = E.checkSort(p, verdicts, testedAt);
      if (res.reason === "unanswered")
        return {
          pending: true,
          note: L(ctx, "Mark every card first.", "Primero marca cada tarjeta."),
        };
      if (res.ok) return res;
      const card = p.cards[res.card];
      const note = L(
        ctx,
        `Look again at card ${res.card + 1}: ${card.text}.`,
        `Vuelve a mirar la tarjeta ${res.card + 1}: ${card.text}.`,
      );
      let evidence = null;
      if (res.point) {
        const [[v, val]] = Object.entries(res.point);
        const x = Number(val.n) / Number(val.d);
        const tp = E.testPoint(p, x);
        evidence = L(
          ctx,
          `When ${v} = ${x}, it gives ${fmt(tp.cards[res.card])} but ${p.target} gives ${fmt(tp.target)}.`,
          `Cuando ${v} = ${x}, da ${fmt(tp.cards[res.card])} pero ${p.target} da ${fmt(tp.target)}.`,
        );
      }
      return { ...res, note, evidence, focus: cards[res.card].querySelector("button") };
    },
  };
}
