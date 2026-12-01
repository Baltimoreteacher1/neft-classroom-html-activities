// Interactive manipulatives for algebraic expressions and 2D geometry shapes.
// Kept in a companion file to keep small-group-manipulatives.js concise; mounted
// through manipulativeFor() and createBuildModel().
//
// Neutral start: tools never pre-load a problem's exact numbers or state an answer.
// Every control works with pointer, keyboard, and plain 44px+ buttons.

import { el, esc } from "./small-group-ui.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs = {}, parent = null) => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent?.appendChild(node);
  return node;
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const UNIT_WORD = /^(ft|in|cm|mm|km|mi|yd|oz|lb|lbs|kg|ml|l|gal|qt|pt|sq|cu|hr|hrs|min|sec|mph)$/i;
const hasVariable = (text) => {
  const tokens = String(text || "").match(/[a-z]+/gi) || [];
  return tokens.some((tok) => tok.length === 1 && !UNIT_WORD.test(tok));
};

/** True when a table or areaModel figure represents algebraic expressions. */
export function isAlgebraicFigure(fig) {
  if (!fig || typeof fig !== "object") return false;
  if (fig.kind === "areaModel") {
    return [...(fig.rows || []), ...(fig.cols || [])].some(hasVariable);
  }
  if (fig.kind === "table") {
    return (fig.headers || []).some(hasVariable);
  }
  return false;
}

function miniStepper(label, { min, max, value, onChange }) {
  const node = el("div", "sgm-step");
  const lab = el("span", "sgm-step-lab", esc(label));
  const minus = /** @type {HTMLButtonElement} */ (el("button", "sgm-btn", "−"));
  const plus = /** @type {HTMLButtonElement} */ (el("button", "sgm-btn", "+"));
  const out = el("output", "sgm-step-val", String(value));
  minus.type = plus.type = "button";
  minus.setAttribute("aria-label", `Fewer ${label}`);
  plus.setAttribute("aria-label", `More ${label}`);
  let v = value;
  const set = (next, silent) => {
    v = clamp(next, min, max);
    out.textContent = String(v);
    minus.disabled = v <= min;
    plus.disabled = v >= max;
    if (!silent) onChange?.(v);
  };
  minus.addEventListener("click", () => set(v - 1));
  plus.addEventListener("click", () => set(v + 1));
  node.append(lab, minus, out, plus);
  set(value, true);
  return { node, get: () => v, set };
}

const readoutEl = () => {
  const p = el("p", "sgm-read");
  p.setAttribute("aria-live", "polite");
  return p;
};

/**
 * Interactive Algebra Tiles & Properties Lab:
 *   1. Combine Like Terms — add x tiles & 1 tiles, group like terms, test x values
 *   2. Distributive Property — a(cx + b) interactive area model + tile rows
 *   3. Commutative & Associative — reorder & regroup terms with live x value check
 */
export function algebraTileTool(fig, defaultMode = "combine") {
  const root = el("div", "sgm-tool sgm-alg");
  const startMode = defaultMode || (fig?.kind === "areaModel" ? "distributive" : "combine");

  const modeBar = el("div", "sgm-modes");
  modeBar.setAttribute("role", "tablist");
  modeBar.setAttribute("aria-label", "Algebra model mode");

  const modes = [
    ["combine", "Combine Like Terms"],
    ["distributive", "Distributive Property"],
    ["properties", "Commutative & Associative"],
  ];

  const panels = new Map();
  const modeBtns = new Map();

  // ── Mode 1: Combine Like Terms ─────────────────────────────────────────────
  const buildCombinePanel = () => {
    const pane = el("div", "sgm-pane");
    // Neutral starter: 2x + 3 + x + 2 (never copies a problem's exact numbers)
    let terms = [
      { kind: "x", count: 2 },
      { kind: "1", count: 3 },
      { kind: "x", count: 1 },
      { kind: "1", count: 2 },
    ];
    let grouped = false;
    let xVal = 2;

    const controls = el("div", "sgm-row");
    const addBtn = (label, cls, fn) => {
      const b = /** @type {HTMLButtonElement} */ (
        el("button", `btn ghost sgm-btn-wide ${cls}`, label)
      );
      b.type = "button";
      b.addEventListener("click", fn);
      return b;
    };

    const tray = el("div", "sgm-tile-tray");
    tray.setAttribute("role", "region");
    tray.setAttribute("aria-label", "Algebra tiles workspace");
    const read = readoutEl();

    const formatExpr = (list) => {
      const parts = list
        .filter((t) => t.count > 0)
        .map((t) => (t.kind === "x" ? (t.count === 1 ? "x" : `${t.count}x`) : String(t.count)));
      return parts.length ? parts.join(" + ") : "0";
    };

    const draw = () => {
      tray.replaceChildren();
      const totalX = terms.filter((t) => t.kind === "x").reduce((s, t) => s + t.count, 0);
      const total1 = terms.filter((t) => t.kind === "1").reduce((s, t) => s + t.count, 0);
      const display = grouped
        ? [
            ...(totalX ? [{ kind: "x", count: totalX }] : []),
            ...(total1 ? [{ kind: "1", count: total1 }] : []),
          ]
        : terms;

      if (!display.length) {
        tray.appendChild(el("p", "sgm-empty", "Tap + x or + 1 to place algebra tiles on the mat."));
      } else {
        display.forEach((group, idx) => {
          if (idx > 0) tray.appendChild(el("span", "sgm-plus", "+"));
          const cluster = el("div", `sgm-cluster is-${group.kind}${grouped ? " is-grouped" : ""}`);
          for (let i = 0; i < group.count; i++) {
            const tile = el("span", `sgm-alg-tile is-${group.kind}`, group.kind);
            tile.setAttribute("aria-hidden", "true");
            cluster.appendChild(tile);
          }
          cluster.appendChild(
            el(
              "span",
              "sgm-cluster-tag",
              group.kind === "x"
                ? group.count === 1
                  ? "x"
                  : `${group.count}x`
                : String(group.count),
            ),
          );
          tray.appendChild(cluster);
        });
      }

      const raw = formatExpr(terms);
      const simp = formatExpr([
        ...(totalX ? [{ kind: "x", count: totalX }] : []),
        ...(total1 ? [{ kind: "1", count: total1 }] : []),
      ]);
      const val = totalX * xVal + total1;
      read.textContent = grouped
        ? `Grouped like terms: ${raw} = ${simp}. When x = ${xVal}, both equal ${val}.`
        : `Expression: ${raw}. Tap "Group like terms" to combine x tiles with x tiles and 1 tiles with 1 tiles. (At x = ${xVal}, value = ${val}.)`;
    };

    const pushTile = (kind) => {
      grouped = false;
      const last = terms[terms.length - 1];
      if (last && last.kind === kind && last.count < 8) last.count++;
      else if (terms.length < 6) terms.push({ kind, count: 1 });
      draw();
    };
    const popTile = (kind) => {
      grouped = false;
      for (let i = terms.length - 1; i >= 0; i--) {
        if (terms[i].kind === kind) {
          terms[i].count--;
          if (terms[i].count <= 0) terms.splice(i, 1);
          break;
        }
      }
      draw();
    };

    const groupBtn = addBtn("✨ Group like terms", "sgm-accent-btn", () => {
      grouped = !grouped;
      groupBtn.textContent = grouped ? "↺ Ungroup terms" : "✨ Group like terms";
      draw();
    });
    const xStep = miniStepper("test x =", {
      min: 1,
      max: 6,
      value: xVal,
      onChange: (v) => {
        xVal = v;
        draw();
      },
    });
    controls.append(
      addBtn("+ x tile", "sgm-x-btn", () => pushTile("x")),
      addBtn("+ 1 tile", "sgm-one-btn", () => pushTile("1")),
      addBtn("− x", "", () => popTile("x")),
      addBtn("− 1", "", () => popTile("1")),
      groupBtn,
      xStep.node,
    );
    pane.append(controls, tray, read);
    draw();
    return pane;
  };

  // ── Mode 2: Distributive Property (Area Model + Tile Groups) ──────────────
  const buildDistributivePanel = () => {
    const pane = el("div", "sgm-pane");
    // Neutral starter: 2(x + 3)
    let a = 2;
    let c = 1;
    let b = 3;
    let expanded = true;

    const svgHost = el("div", "sgm-dist-stage");
    const read = readoutEl();

    const draw = () => {
      svgHost.replaceChildren();
      const W = 540;
      const H = 160;
      const x0 = 64;
      const y0 = 42;
      const totalW = 420;
      const leftW = Math.round(totalW * 0.52);
      const rightW = totalW - leftW;
      const boxH = 92;
      const s = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "sgm-svg", role: "img" });
      const innerLabel = `${c === 1 ? "x" : `${c}x`} + ${b}`;
      const axTerm = `${a * c}x`;
      const abTerm = String(a * b);
      s.setAttribute(
        "aria-label",
        `Distributive property area model for ${a}(${innerLabel}) equals ${axTerm} plus ${abTerm}`,
      );

      // Left factor label
      svgEl(
        "text",
        { x: x0 - 16, y: y0 + boxH / 2 + 7, class: "sgm-dist-factor", "text-anchor": "end" },
        s,
      ).textContent = String(a);
      // Top factor labels
      svgEl(
        "text",
        { x: x0 + leftW / 2, y: y0 - 12, class: "sgm-dist-factor", "text-anchor": "middle" },
        s,
      ).textContent = c === 1 ? "x" : `${c}x`;
      svgEl(
        "text",
        {
          x: x0 + leftW + rightW / 2,
          y: y0 - 12,
          class: "sgm-dist-factor",
          "text-anchor": "middle",
        },
        s,
      ).textContent = `+ ${b}`;

      // Partitioned rectangles
      svgEl("rect", { x: x0, y: y0, width: leftW, height: boxH, rx: 6, class: "sgm-dist-x" }, s);
      svgEl(
        "rect",
        {
          x: x0 + leftW + (expanded ? 12 : 0),
          y: y0,
          width: rightW - (expanded ? 12 : 0),
          height: boxH,
          rx: 6,
          class: "sgm-dist-one",
        },
        s,
      );

      // Row dividers showing `a` equal groups
      for (let i = 1; i < a; i++) {
        const ry = y0 + (boxH / a) * i;
        svgEl("line", { x1: x0, x2: x0 + leftW, y1: ry, y2: ry, class: "sgm-dist-row" }, s);
        svgEl(
          "line",
          {
            x1: x0 + leftW + (expanded ? 12 : 0),
            x2: x0 + totalW,
            y1: ry,
            y2: ry,
            class: "sgm-dist-row",
          },
          s,
        );
      }

      // Partial product labels inside each region
      svgEl(
        "text",
        {
          x: x0 + leftW / 2,
          y: y0 + boxH / 2 + 7,
          class: "sgm-dist-prod",
          "text-anchor": "middle",
        },
        s,
      ).textContent = expanded ? `${a} × ${c === 1 ? "x" : `${c}x`} = ${axTerm}` : axTerm;
      svgEl(
        "text",
        {
          x: x0 + leftW + (expanded ? 12 : 0) + (rightW - (expanded ? 12 : 0)) / 2,
          y: y0 + boxH / 2 + 7,
          class: "sgm-dist-prod",
          "text-anchor": "middle",
        },
        s,
      ).textContent = expanded ? `${a} × ${b} = ${abTerm}` : abTerm;

      svgHost.appendChild(s);
      read.textContent = expanded
        ? `Distribute ${a} to each term: ${a}(${innerLabel}) = ${a} × ${c === 1 ? "x" : `${c}x`} + ${a} × ${b} = ${axTerm} + ${abTerm}.`
        : `${a} equal groups of (${innerLabel}) combine into ${axTerm} + ${abTerm}.`;
    };

    const row = el("div", "sgm-row");
    const stepA = miniStepper("groups (a)", {
      min: 1,
      max: 6,
      value: a,
      onChange: (v) => {
        a = v;
        draw();
      },
    });
    const stepC = miniStepper("x per group", {
      min: 1,
      max: 4,
      value: c,
      onChange: (v) => {
        c = v;
        draw();
      },
    });
    const stepB = miniStepper("1s per group", {
      min: 1,
      max: 8,
      value: b,
      onChange: (v) => {
        b = v;
        draw();
      },
    });
    const splitBtn = /** @type {HTMLButtonElement} */ (
      el("button", "btn ghost sgm-btn-wide sgm-accent-btn", "Split into parts")
    );
    splitBtn.type = "button";
    splitBtn.addEventListener("click", () => {
      expanded = !expanded;
      splitBtn.textContent = expanded ? "Join as one rectangle" : "Split into parts";
      draw();
    });
    row.append(stepA.node, stepC.node, stepB.node, splitBtn);
    pane.append(row, svgHost, read);
    draw();
    return pane;
  };

  // ── Mode 3: Commutative & Associative Properties ───────────────────────────
  const buildPropertiesPanel = () => {
    const pane = el("div", "sgm-pane");
    let swapped = false;
    let regrouped = false;
    let xVal = 2;

    const board = el("div", "sgm-prop-board");
    const read = readoutEl();

    const draw = () => {
      board.replaceChildren();
      const commLeft = swapped ? "5" : "3x";
      const commRight = swapped ? "3x" : "5";
      const commVal = 3 * xVal + 5;

      const commCard = el("div", "sgm-prop-card");
      commCard.innerHTML =
        `<div class="sgm-prop-head"><b>Commutative Property</b> <span>Change the order</span></div>` +
        `<div class="sgm-prop-expr">` +
        `<span class="sgm-pill ${commLeft.includes("x") ? "is-x" : "is-one"}">${commLeft}</span>` +
        `<span class="sgm-plus">+</span>` +
        `<span class="sgm-pill ${commRight.includes("x") ? "is-x" : "is-one"}">${commRight}</span>` +
        `<span class="sgm-eq">= ${commVal} <small>(at x = ${xVal})</small></span>` +
        `</div>`;
      const swapBtn = /** @type {HTMLButtonElement} */ (
        el("button", "btn ghost sgm-btn-wide sgm-accent-btn", "⇄ Swap order")
      );
      swapBtn.type = "button";
      swapBtn.addEventListener("click", () => {
        swapped = !swapped;
        draw();
      });
      commCard.appendChild(swapBtn);

      const assocVal = 2 * xVal + 3 * xVal + 4;
      const assocCard = el("div", "sgm-prop-card");
      const assocHtml = regrouped
        ? `<span class="sgm-pill is-x">2x</span><span class="sgm-plus">+</span><span class="sgm-paren">(<span class="sgm-pill is-x">3x</span><span class="sgm-plus">+</span><span class="sgm-pill is-one">4</span>)</span>`
        : `<span class="sgm-paren">(<span class="sgm-pill is-x">2x</span><span class="sgm-plus">+</span><span class="sgm-pill is-x">3x</span>)</span><span class="sgm-plus">+</span><span class="sgm-pill is-one">4</span>`;
      assocCard.innerHTML =
        `<div class="sgm-prop-head"><b>Associative Property</b> <span>Change the grouping</span></div>` +
        `<div class="sgm-prop-expr">${assocHtml}<span class="sgm-eq">= ${assocVal} <small>(at x = ${xVal})</small></span></div>`;
      const regBtn = /** @type {HTMLButtonElement} */ (
        el("button", "btn ghost sgm-btn-wide sgm-accent-btn", "( ) Move parentheses")
      );
      regBtn.type = "button";
      regBtn.addEventListener("click", () => {
        regrouped = !regrouped;
        draw();
      });
      assocCard.appendChild(regBtn);

      board.append(commCard, assocCard);
      read.textContent = `At x = ${xVal}: Commutative (${commLeft} + ${commRight} = ${commVal}) keeps the same value when order changes; Associative (${regrouped ? "2x + (3x + 4)" : "(2x + 3x) + 4"} = ${assocVal}) keeps the same value when grouping changes.`;
    };

    const row = el("div", "sgm-row");
    const xStep = miniStepper("test x =", {
      min: 1,
      max: 6,
      value: xVal,
      onChange: (v) => {
        xVal = v;
        draw();
      },
    });
    row.appendChild(xStep.node);
    pane.append(row, board, read);
    draw();
    return pane;
  };

  panels.set("combine", buildCombinePanel());
  panels.set("distributive", buildDistributivePanel());
  panels.set("properties", buildPropertiesPanel());

  const selectMode = (id) => {
    for (const [k, btn] of modeBtns) {
      btn.setAttribute("aria-selected", String(k === id));
      btn.classList.toggle("is-active", k === id);
    }
    for (const [k, pane] of panels) pane.hidden = k !== id;
  };

  for (const [id, label] of modes) {
    const b = /** @type {HTMLButtonElement} */ (el("button", "sgm-mode-btn", esc(label)));
    b.type = "button";
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => selectMode(id));
    modeBtns.set(id, b);
    modeBar.appendChild(b);
  }

  root.appendChild(modeBar);
  for (const pane of panels.values()) root.appendChild(pane);
  selectMode(panels.has(startMode) ? startMode : "combine");
  return root;
}

/**
 * Interactive Shape Area & Decomposition Explorer for Unit 5 geometry lessons.
 * Lets students adjust base & height, toggle a 1-unit grid, and compare
 * rectangle, parallelogram, and triangle areas visually.
 */
export function shapeAreaTool() {
  const root = el("div", "sgm-tool sgm-shape");
  let kind = "triangle";
  let base = 6;
  let height = 4;
  let showGrid = true;

  const modeBar = el("div", "sgm-modes");
  const modeBtns = new Map();
  const stage = el("div", "sgm-shape-stage");
  const read = readoutEl();

  const draw = () => {
    stage.replaceChildren();
    const cell = 32;
    const padX = 56;
    const padY = 34;
    const skew = kind === "parallelogram" ? cell : 0;
    const W = Math.max(360, padX * 2 + base * cell + skew);
    const H = padY * 2 + height * cell + 20;
    const s = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "sgm-svg", role: "img" });
    const x0 = padX;
    const y0 = padY;
    const bw = base * cell;
    const bh = height * cell;

    // Optional 1-unit square grid
    if (showGrid) {
      for (let i = 0; i <= base + (skew ? 1 : 0); i++) {
        svgEl(
          "line",
          { x1: x0 + i * cell, x2: x0 + i * cell, y1: y0, y2: y0 + bh, class: "sgm-grid-line" },
          s,
        );
      }
      for (let j = 0; j <= height; j++) {
        svgEl(
          "line",
          {
            x1: x0,
            x2: x0 + bw + skew,
            y1: y0 + j * cell,
            y2: y0 + j * cell,
            class: "sgm-grid-line",
          },
          s,
        );
      }
    }

    // Bounding rectangle (dashed for triangle so ½ b × h is visually obvious)
    if (kind === "triangle") {
      svgEl("rect", { x: x0, y: y0, width: bw, height: bh, class: "sgm-shape-ghost" }, s);
    }

    let pts = "";
    if (kind === "rectangle") {
      pts = `${x0},${y0} ${x0 + bw},${y0} ${x0 + bw},${y0 + bh} ${x0},${y0 + bh}`;
    } else if (kind === "parallelogram") {
      pts = `${x0 + skew},${y0} ${x0 + skew + bw},${y0} ${x0 + bw},${y0 + bh} ${x0},${y0 + bh}`;
    } else {
      pts = `${x0 + bw * 0.35},${y0} ${x0 + bw},${y0 + bh} ${x0},${y0 + bh}`;
    }
    svgEl("polygon", { points: pts, class: "sgm-shape-poly" }, s);

    // Height dashed guide
    const hx = kind === "triangle" ? x0 + bw * 0.35 : kind === "parallelogram" ? x0 + skew : x0;
    svgEl("line", { x1: hx, x2: hx, y1: y0, y2: y0 + bh, class: "sgm-shape-h" }, s);

    // Labels
    svgEl(
      "text",
      { x: x0 + bw / 2, y: y0 + bh + 26, class: "sgm-dist-factor", "text-anchor": "middle" },
      s,
    ).textContent = `base = ${base}`;
    svgEl(
      "text",
      { x: x0 - 10, y: y0 + bh / 2 + 5, class: "sgm-dist-factor", "text-anchor": "end" },
      s,
    ).textContent = `h = ${height}`;

    const area = kind === "triangle" ? (base * height) / 2 : base * height;
    s.setAttribute(
      "aria-label",
      `${kind} with base ${base}, height ${height}, area ${area} square units`,
    );
    stage.appendChild(s);

    const formula =
      kind === "triangle"
        ? `Triangle area = ½ × ${base} × ${height} = ${area} square units (half of the ${base} × ${height} rectangle).`
        : kind === "parallelogram"
          ? `Parallelogram area = ${base} × ${height} = ${area} square units (same area as a ${base} × ${height} rectangle).`
          : `Rectangle area = ${base} × ${height} = ${area} square units.`;
    read.textContent = formula;
  };

  for (const [id, label] of [
    ["rectangle", "Rectangle"],
    ["parallelogram", "Parallelogram"],
    ["triangle", "Triangle"],
  ]) {
    const b = /** @type {HTMLButtonElement} */ (el("button", "sgm-mode-btn", label));
    b.type = "button";
    b.addEventListener("click", () => {
      kind = id;
      for (const [k, btn] of modeBtns) btn.classList.toggle("is-active", k === id);
      draw();
    });
    modeBtns.set(id, b);
    modeBar.appendChild(b);
  }
  modeBtns.get(kind).classList.add("is-active");

  const row = el("div", "sgm-row");
  const bStep = miniStepper("base", {
    min: 2,
    max: 12,
    value: base,
    onChange: (v) => {
      base = v;
      draw();
    },
  });
  const hStep = miniStepper("height", {
    min: 2,
    max: 8,
    value: height,
    onChange: (v) => {
      height = v;
      draw();
    },
  });
  const gridBtn = /** @type {HTMLButtonElement} */ (
    el("button", "btn ghost sgm-btn-wide", "Hide unit grid")
  );
  gridBtn.type = "button";
  gridBtn.addEventListener("click", () => {
    showGrid = !showGrid;
    gridBtn.textContent = showGrid ? "Hide unit grid" : "Show unit grid";
    draw();
  });
  row.append(bStep.node, hStep.node, gridBtn);
  root.append(modeBar, row, stage, read);
  draw();
  return root;
}

export const ALGEBRA_SHAPE_CSS = `
.sgm-modes{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.sgm-mode-btn{min-height:44px;padding:8px 14px;border:2px solid var(--sg-line);border-radius:999px;background:#fff;color:var(--sg-deep,#0b2540);font-weight:700;font-size:14px;cursor:pointer}
.sgm-mode-btn.is-active{background:var(--sg-deep,#0b2540);border-color:var(--sg-deep,#0b2540);color:#fff}
.sgm-mode-btn:focus-visible{outline:3px solid #1f5fd6;outline-offset:2px}
.sgm-pane[hidden]{display:none!important}
.sgm-x-btn{border-color:#0f7a77!important;color:#0b5e5c!important}
.sgm-one-btn{border-color:#b87614!important;color:#7a4d09!important}
.sgm-accent-btn{border-color:#1f5fd6!important;color:#12355b!important;font-weight:800}
.sgm-tile-tray{display:flex;flex-wrap:wrap;align-items:center;gap:10px;min-height:84px;padding:14px;margin:8px 0;border:2px dashed var(--sg-line);border-radius:12px;background:#fff}
.sgm-cluster{display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px;padding:8px 10px;border-radius:10px;background:#f4f8fc;border:1.5px solid var(--sg-line)}
.sgm-cluster.is-grouped{border-width:2.5px;border-color:#1f5fd6;background:#eef5ff}
.sgm-alg-tile{display:inline-grid;place-items:center;font-weight:800;border-radius:6px;user-select:none}
.sgm-alg-tile.is-x{width:46px;height:28px;background:#1fa6a2;color:#fff;border:2px solid #0b5e5c;font-style:italic}
.sgm-alg-tile.is-1{width:28px;height:28px;background:#e5a63f;color:#0b2540;border:2px solid #9a6710}
.sgm-cluster-tag{margin-left:4px;font-weight:800;font-size:15px;color:var(--sg-deep,#0b2540)}
.sgm-plus,.sgm-eq{font-weight:800;font-size:19px;color:var(--sg-deep,#0b2540)}
.sgm-eq small{font-weight:600;font-size:13px;color:var(--sg-muted)}
.sgm-empty{margin:0;color:var(--sg-muted);font-weight:600}
.sgm-dist-stage,.sgm-shape-stage{margin:8px 0;padding:10px;background:#fff;border:1.5px solid var(--sg-line);border-radius:12px}
.sgm-dist-factor{font:800 18px var(--sg-body,system-ui);fill:var(--sg-deep,#0b2540)}
.sgm-dist-prod{font:800 17px var(--sg-body,system-ui);fill:var(--sg-deep,#0b2540)}
.sgm-dist-x{fill:#d7f2f0;stroke:#0f7a77;stroke-width:2.5}
.sgm-dist-one{fill:#fdf0d5;stroke:#b87614;stroke-width:2.5}
.sgm-dist-row{stroke:rgba(11,37,64,.28);stroke-width:1.5;stroke-dasharray:5 4}
.sgm-prop-board{display:grid;gap:12px;margin:8px 0}
@media (min-width:720px){.sgm-prop-board{grid-template-columns:1fr 1fr}}
.sgm-prop-card{display:grid;gap:10px;padding:14px;border:1.5px solid var(--sg-line);border-radius:12px;background:#fff}
.sgm-prop-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;color:var(--sg-deep,#0b2540)}
.sgm-prop-head span{font-size:13px;color:var(--sg-muted);font-weight:600}
.sgm-prop-expr{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:46px}
.sgm-pill{display:inline-flex;align-items:center;justify-content:center;padding:6px 12px;border-radius:8px;font-weight:800;font-size:17px}
.sgm-pill.is-x{background:#d7f2f0;color:#0b5e5c;border:2px solid #0f7a77}
.sgm-pill.is-one{background:#fdf0d5;color:#7a4d09;border:2px solid #b87614}
.sgm-paren{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:10px;border:2.5px solid #1f5fd6;background:#eef5ff;font-weight:800;font-size:19px;color:#12355b}
.sgm-shape-ghost{fill:none;stroke:#1f5fd6;stroke-width:2;stroke-dasharray:6 4}
.sgm-shape-poly{fill:rgba(31,166,162,.24);stroke:#0b2540;stroke-width:2.5;stroke-linejoin:round}
.sgm-shape-h{stroke:#c85a3a;stroke-width:2.5;stroke-dasharray:5 4}
`;
