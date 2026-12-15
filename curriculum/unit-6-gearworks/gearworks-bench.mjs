/**
 * Gearworks Holo-Bench, 2D SPARK-6 Bot Avatar, and Quick Math Symbol Chips.
 *
 * Pure UI helper module for /curriculum/unit-6-gearworks/. Gives 6th-grade students
 * hands-on manipulatives for Powers, Algebra Tiles, and GCF/LCM Gears without ever
 * leaking the current problem's secret answer.
 */

import { BOT_PAINTS } from "./gearworks-model.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** Builds an inline SVG portrait of SPARK-6 wearing the student's equipped cosmetics. */
export function renderBotAvatarSVG(cosmetics = {}, mood = "idle") {
  const paint = BOT_PAINTS.find((p) => p.id === cosmetics.paint) || BOT_PAINTS[0];
  const topper = cosmetics.topper || "antenna";
  const trail = cosmetics.trail || "none";

  const svg = svgEl("svg", {
    viewBox: "0 0 64 64",
    "aria-hidden": "true",
    focusable: "false",
    class: `bot-svg mood-${mood}`,
  });

  if (trail === "rings") {
    svg.append(
      svgEl("circle", {
        cx: 32,
        cy: 36,
        r: 27,
        fill: "none",
        stroke: paint.accent,
        "stroke-width": 1.8,
        "stroke-dasharray": "5 4",
        opacity: "0.65",
      }),
    );
  } else if (trail === "sparks") {
    for (const [cx, cy, r] of [
      [10, 24, 2.3],
      [54, 22, 2.1],
      [12, 48, 1.8],
      [52, 47, 2.4],
    ]) {
      svg.append(svgEl("circle", { cx, cy, r, fill: paint.accent, opacity: "0.85" }));
    }
  }

  // Treads
  svg.append(
    svgEl("rect", { x: 11, y: 42, width: 8, height: 15, rx: 3, fill: "#101c32", stroke: "#52748d", "stroke-width": 1.5 }),
    svgEl("rect", { x: 45, y: 42, width: 8, height: 15, rx: 3, fill: "#101c32", stroke: "#52748d", "stroke-width": 1.5 }),
  );

  // Chassis & Head
  svg.append(
    svgEl("rect", { x: 18, y: 38, width: 28, height: 16, rx: 5, fill: paint.body, stroke: "#081521", "stroke-width": 1.8 }),
    svgEl("rect", { x: 18, y: 43, width: 28, height: 4, fill: paint.accent }),
    svgEl("rect", { x: 16, y: 18, width: 32, height: 22, rx: 7, fill: paint.body, stroke: "#081521", "stroke-width": 1.8 }),
    svgEl("rect", { x: 20, y: 22, width: 24, height: 12, rx: 4, fill: paint.visor }),
  );

  // Eyes by mood
  if (mood === "happy") {
    svg.append(
      svgEl("path", { d: "M24 29q3-4 6 0", fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round" }),
      svgEl("path", { d: "M34 29q3-4 6 0", fill: "none", stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round" }),
    );
  } else if (mood === "zap") {
    svg.append(
      svgEl("path", { d: "M24 25l5 5m0-5l-5 5", stroke: "#ffcb49", "stroke-width": 2.2, "stroke-linecap": "round" }),
      svgEl("path", { d: "M35 25l5 5m0-5l-5 5", stroke: "#ffcb49", "stroke-width": 2.2, "stroke-linecap": "round" }),
    );
  } else {
    svg.append(
      svgEl("circle", { cx: 27, cy: 28, r: 2.6, fill: "#ffffff" }),
      svgEl("circle", { cx: 37, cy: 28, r: 2.6, fill: "#ffffff" }),
    );
  }

  // Topper
  if (topper === "rotor") {
    svg.append(
      svgEl("rect", { x: 30, y: 11, width: 4, height: 7, fill: "#52748d" }),
      svgEl("rect", { x: 17, y: 9, width: 30, height: 3.5, rx: 1.7, fill: paint.accent }),
    );
  } else if (topper === "crown") {
    svg.append(
      svgEl("polygon", {
        points: "20,18 22,8 28,14 32,6 36,14 42,8 44,18",
        fill: paint.accent,
        stroke: "#081521",
        "stroke-width": 1.4,
      }),
    );
  } else if (topper === "coil") {
    svg.append(
      svgEl("rect", { x: 29, y: 8, width: 6, height: 10, rx: 2, fill: "#52748d" }),
      svgEl("rect", { x: 21, y: 10, width: 22, height: 3, rx: 1.5, fill: paint.accent }),
      svgEl("rect", { x: 24, y: 14, width: 16, height: 2.5, rx: 1.2, fill: "#ffffff" }),
    );
  } else {
    svg.append(
      svgEl("rect", { x: 38, y: 9, width: 3, height: 9, fill: "#7bc7c2" }),
      svgEl("circle", { cx: 39.5, cy: 8, r: 4, fill: paint.accent }),
    );
  }

  return svg;
}

/** Quick symbol chips for expression inputs on Chromebooks & touch devices. */
export function buildSymbolPad(inputs, getLang, onTap) {
  const eligible = inputs.filter(({ field }) => field.type !== "select" && field.numeric === undefined);
  if (!eligible.length) return null;

  let activeInput = eligible[0].input;
  for (const { input } of eligible) {
    input.addEventListener("focus", () => {
      activeInput = input;
    });
  }

  const bar = document.createElement("div");
  bar.className = "symbol-pad";
  bar.setAttribute("role", "group");
  const updateAria = () => {
    bar.setAttribute(
      "aria-label",
      getLang() === "es" ? "Teclas rápidas de símbolos matemáticos" : "Quick math symbol keys",
    );
  };
  updateAria();

  const caption = document.createElement("span");
  caption.className = "symbol-pad-label";
  caption.textContent = getLang() === "es" ? "Teclas rápidas:" : "Quick keys:";
  bar.append(caption);

  const tokens = [
    { label: "x", insert: "x" },
    { label: "k", insert: "k" },
    { label: "b", insert: "b" },
    { label: "t", insert: "t" },
    { label: "²", insert: "²", en: "Square (exponent 2)", es: "Al cuadrado (exponente 2)" },
    { label: "³", insert: "³", en: "Cube (exponent 3)", es: "Al cubo (exponente 3)" },
    { label: "^", insert: "^", en: "Exponent sign", es: "Signo de exponente" },
    { label: "·", insert: "·", en: "Times", es: "Por" },
    { label: "+", insert: "+" },
    { label: "−", insert: "-" },
    { label: "(", insert: "(" },
    { label: ")", insert: ")" },
    { label: "½", insert: "1/2" },
    { label: "⌫", insert: "", back: true, en: "Delete one character", es: "Borrar un carácter" },
  ];

  for (const tok of tokens) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sym-chip";
    btn.textContent = tok.label;
    btn.setAttribute(
      "aria-label",
      tok.en ? (getLang() === "es" ? tok.es : tok.en) : getLang() === "es" ? `Insertar ${tok.label}` : `Insert ${tok.label}`,
    );
    btn.addEventListener("click", () => {
      if (!activeInput || activeInput.disabled) return;
      const start = activeInput.selectionStart ?? activeInput.value.length;
      const end = activeInput.selectionEnd ?? activeInput.value.length;
      const val = activeInput.value;
      const from = tok.back && start === end ? Math.max(0, start - 1) : start;
      activeInput.value = val.slice(0, from) + tok.insert + val.slice(end);
      const caret = from + tok.insert.length;
      activeInput.focus();
      try {
        activeInput.setSelectionRange(caret, caret);
      } catch {
        /* non-text input fallback */
      }
      activeInput.dispatchEvent(new Event("input", { bubbles: true }));
      onTap?.();
    });
    bar.append(btn);
  }

  return bar;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a, b) {
  return (a * b) / gcd(a, b);
}

/**
 * Bench settings whose readout would state the answer to a machine question. The picture stays,
 * so students can still build and count; the result shows once that question is solved.
 */
const MACHINE_POWERS = [
  ["core-evaluate-2-6", 4, 4],
  ["core-equivalent-3-5", 2, 5],
  ["core-power-meaning", 5, 3],
  ["reactor-compare-powers", 4, 3],
  ["reactor-compare-powers", 3, 4],
];
const MACHINE_TILES = [["line-distribute-four", 4, 3, 2]];

/**
 * Interactive Holo-Bench manipulative mounted in the console side rail.
 * Modes: "core" (Powers), "line" (Algebra Tiles), "gears" (GCF Crates & LCM Gears).
 */
export function createHoloBench(root, { getLang, onTinker, onPreview, isUnsolved = () => false } = {}) {
  const bench = {
    tab: "core",
    // Power Lab state
    base: 2,
    exp: 4,
    // Tile Press state
    groups: 3,
    xCoef: 2,
    constTerm: 3,
    distributed: false,
    xVal: 2,
    // Gear & Crate Lab state
    gearSub: "gcf",
    packA: 12,
    packB: 18,
    crates: 4,
    teethA: 6,
    teethB: 8,
    step: 12,
  };

  const SUP = ["⁰", "¹", "²", "³", "⁴", "⁵"];

  function markTinkered() {
    onTinker?.();
    render();
    emitPreview();
  }

  function emitPreview() {
    if (!onPreview) return;
    if (bench.tab === "core") {
      const b = bench.base;
      const e = bench.exp;
      const maxVal = Math.max(1, b ** e);
      const values = { shown: e };
      for (let i = 1; i <= 5; i += 1) {
        values[`h${i}`] = i <= e ? Math.min(1, b ** i / maxVal) : 0;
      }
      values.productH = Math.min(1, (b * e) / maxVal);
      onPreview("core", values, { base: b, exp: e });
    } else if (bench.tab === "line") {
      onPreview("line", {
        groups: bench.groups,
        xScale: Math.min(1, bench.xCoef / 4),
        unitScale: Math.min(1, bench.constTerm / 6),
        distributed: bench.distributed,
      });
    } else if (bench.tab === "gears") {
      if (bench.gearSub === "lcm") {
        const m = lcm(bench.teethA, bench.teethB);
        const span = Math.max(1, Math.min(180, m));
        onPreview("gears", {
          mode: "lcm",
          stepA: bench.teethA / span,
          stepB: bench.teethB / span,
          meet: m / span,
        });
      } else {
        const g = gcd(bench.packA, bench.packB);
        const span = Math.max(bench.packA, bench.packB, 1);
        onPreview("gears", {
          mode: "gcf",
          lenA: bench.packA / span,
          lenB: bench.packB / span,
          blockFrac: g / span,
        });
      }
    }
  }

  function makeStepControl(labelText, valueText, onMinus, onPlus, disableMinus, disablePlus) {
    const wrap = document.createElement("div");
    wrap.className = "hb-stepper";
    const lbl = document.createElement("span");
    lbl.className = "hb-label";
    lbl.textContent = labelText;
    const row = document.createElement("div");
    row.className = "hb-step-row";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "hb-btn";
    minus.textContent = "−";
    minus.disabled = Boolean(disableMinus);
    minus.setAttribute("aria-label", `${labelText} −`);
    minus.addEventListener("click", onMinus);
    const val = document.createElement("strong");
    val.className = "hb-val";
    val.textContent = valueText;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "hb-btn";
    plus.textContent = "+";
    plus.disabled = Boolean(disablePlus);
    plus.setAttribute("aria-label", `${labelText} +`);
    plus.addEventListener("click", onPlus);
    row.append(minus, val, plus);
    wrap.append(lbl, row);
    return wrap;
  }

  function renderPowerLab(stage, es) {
    const controls = document.createElement("div");
    controls.className = "hb-controls";
    const bases = [2, 3, 4, 5, 6];
    const bIdx = Math.max(0, bases.indexOf(bench.base));
    controls.append(
      makeStepControl(
        es ? "Base" : "Base",
        String(bench.base),
        () => {
          bench.base = bases[Math.max(0, bIdx - 1)];
          markTinkered();
        },
        () => {
          bench.base = bases[Math.min(bases.length - 1, bIdx + 1)];
          markTinkered();
        },
        bIdx <= 0,
        bIdx >= bases.length - 1,
      ),
      makeStepControl(
        es ? "Exponente" : "Exponent",
        String(bench.exp),
        () => {
          bench.exp = Math.max(1, bench.exp - 1);
          markTinkered();
        },
        () => {
          bench.exp = Math.min(5, bench.exp + 1);
          markTinkered();
        },
        bench.exp <= 1,
        bench.exp >= 5,
      ),
    );

    const powerVal = bench.base ** bench.exp;
    const trapVal = bench.base * bench.exp;
    const maxH = Math.max(powerVal, trapVal, 1);

    const svg = svgEl("svg", { viewBox: "0 0 260 124", class: "hb-svg", "aria-hidden": "true" });
    svg.append(svgEl("line", { x1: 12, y1: 102, x2: 248, y2: 102, stroke: "#7bc7c2", "stroke-width": 1.5, opacity: "0.5" }));

    for (let i = 1; i <= bench.exp; i += 1) {
      const v = bench.base ** i;
      const h = Math.max(8, Math.round((v / maxH) * 82));
      const x = 16 + (i - 1) * 36;
      svg.append(
        svgEl("rect", {
          x,
          y: 102 - h,
          width: 26,
          height: h,
          rx: 4,
          fill: i === bench.exp ? "#f2c15b" : "#1fa6a2",
          opacity: i === bench.exp ? "1" : String(0.45 + i * 0.1),
        }),
      );
      const t = svgEl("text", { x: x + 13, y: 116, "text-anchor": "middle", fill: "#f7f4ec", "font-size": 10, "font-weight": 700 });
      t.textContent = `${bench.base}${SUP[i]}`;
      svg.append(t);
    }

    // Misconception comparison bar (base × exponent)
    const th = Math.max(6, Math.round((trapVal / maxH) * 82));
    svg.append(
      svgEl("rect", {
        x: 206,
        y: 102 - th,
        width: 30,
        height: th,
        rx: 4,
        fill: "none",
        stroke: "#f4845f",
        "stroke-width": 2,
        "stroke-dasharray": "4 3",
      }),
    );
    const trapLbl = svgEl("text", { x: 221, y: 116, "text-anchor": "middle", fill: "#ffb49a", "font-size": 9.5, "font-weight": 700 });
    trapLbl.textContent = `${bench.base}×${bench.exp}`;
    svg.append(trapLbl);

    const readout = document.createElement("p");
    readout.className = "hb-readout";
    readout.setAttribute("aria-live", "polite");
    const chain = Array.from({ length: bench.exp }, () => bench.base).join(" · ");
    // At 2² and at any exponent of 1 the two values match, so "Not b × e" would be false.
    const same = powerVal === trapVal;
    const contrast = es
      ? same
        ? `Aquí ${bench.base} × ${bench.exp} también da ${trapVal}. Prueba otro exponente.`
        : `¡No ${bench.base} × ${bench.exp} = ${trapVal}!`
      : same
        ? `Here ${bench.base} × ${bench.exp} also gives ${trapVal}. Try another exponent.`
        : `Not ${bench.base} × ${bench.exp} = ${trapVal}!`;
    const onMachine = MACHINE_POWERS.some(
      ([id, base, exp]) => base === bench.base && exp === bench.exp && isUnsolved(id),
    );
    readout.textContent = onMachine
      ? es
        ? `${bench.base}${SUP[bench.exp]} = ?  Esta está en una máquina. Resuélvela allí primero.`
        : `${bench.base}${SUP[bench.exp]} = ?  This one is on a machine. Work it out there first.`
      : `${bench.base}${SUP[bench.exp]} = ${chain} = ${powerVal}  (${contrast})`;

    stage.append(controls, svg, readout);
  }

  function renderTileLab(stage, es) {
    const controls = document.createElement("div");
    controls.className = "hb-controls";
    controls.append(
      makeStepControl(
        es ? "Grupos" : "Groups",
        String(bench.groups),
        () => {
          bench.groups = Math.max(1, bench.groups - 1);
          markTinkered();
        },
        () => {
          bench.groups = Math.min(4, bench.groups + 1);
          markTinkered();
        },
        bench.groups <= 1,
        bench.groups >= 4,
      ),
      makeStepControl(
        "x",
        `${bench.xCoef}x`,
        () => {
          bench.xCoef = Math.max(1, bench.xCoef - 1);
          markTinkered();
        },
        () => {
          bench.xCoef = Math.min(3, bench.xCoef + 1);
          markTinkered();
        },
        bench.xCoef <= 1,
        bench.xCoef >= 3,
      ),
      makeStepControl(
        es ? "Unidades" : "Ones",
        `+${bench.constTerm}`,
        () => {
          bench.constTerm = Math.max(1, bench.constTerm - 1);
          markTinkered();
        },
        () => {
          bench.constTerm = Math.min(4, bench.constTerm + 1);
          markTinkered();
        },
        bench.constTerm <= 1,
        bench.constTerm >= 4,
      ),
    );

    const subRow = document.createElement("div");
    subRow.className = "hb-subrow";
    const distBtn = document.createElement("button");
    distBtn.type = "button";
    distBtn.className = "hb-toggle";
    distBtn.setAttribute("aria-pressed", String(bench.distributed));
    distBtn.textContent = bench.distributed
      ? es
        ? "✓ Distribuido"
        : "✓ Distributed"
      : es
        ? "Distribuir fichas"
        : "Distribute tiles";
    distBtn.addEventListener("click", () => {
      bench.distributed = !bench.distributed;
      markTinkered();
    });

    const xSliderWrap = document.createElement("label");
    xSliderWrap.className = "hb-slider";
    const xCap = document.createElement("span");
    xCap.textContent = `x = ${bench.xVal}`;
    const xInput = document.createElement("input");
    xInput.type = "range";
    xInput.min = "0";
    xInput.max = "6";
    xInput.value = String(bench.xVal);
    xInput.setAttribute("aria-label", es ? "Probar valor de x" : "Test value of x");
    xInput.addEventListener("input", () => {
      bench.xVal = Number(xInput.value);
      markTinkered();
    });
    xSliderWrap.append(xCap, xInput);
    subRow.append(distBtn, xSliderWrap);

    const svg = svgEl("svg", { viewBox: "0 0 260 108", class: "hb-svg", "aria-hidden": "true" });
    for (let g = 0; g < bench.groups; g += 1) {
      const y = 8 + g * 24;
      if (!bench.distributed) {
        svg.append(
          svgEl("rect", {
            x: 8,
            y: y - 2,
            width: 244,
            height: 20,
            rx: 5,
            fill: "rgba(247,244,236,0.05)",
            stroke: "rgba(123,199,194,0.35)",
            "stroke-width": 1,
          }),
        );
      }
      let cursorX = 14;
      for (let xi = 0; xi < bench.xCoef; xi += 1) {
        svg.append(svgEl("rect", { x: cursorX, y, width: 38, height: 16, rx: 3, fill: "#1fa6a2" }));
        const lbl = svgEl("text", { x: cursorX + 19, y: y + 12, "text-anchor": "middle", fill: "#081521", "font-size": 10, "font-weight": 800 });
        lbl.textContent = "x";
        svg.append(lbl);
        cursorX += 42;
      }
      if (bench.distributed) cursorX = 152;
      else cursorX += 6;
      for (let ci = 0; ci < bench.constTerm; ci += 1) {
        svg.append(svgEl("rect", { x: cursorX, y, width: 18, height: 16, rx: 3, fill: "#f2c15b" }));
        const lbl = svgEl("text", { x: cursorX + 9, y: y + 12, "text-anchor": "middle", fill: "#081521", "font-size": 9.5, "font-weight": 800 });
        lbl.textContent = "1";
        svg.append(lbl);
        cursorX += 21;
      }
    }

    const totalX = bench.groups * bench.xCoef;
    const totalC = bench.groups * bench.constTerm;
    const evaluated = totalX * bench.xVal + totalC;
    const readout = document.createElement("p");
    readout.className = "hb-readout";
    readout.setAttribute("aria-live", "polite");
    const onMachine = MACHINE_TILES.some(
      ([id, groups, x, c]) =>
        groups === bench.groups && x === bench.xCoef && c === bench.constTerm && isUnsolved(id),
    );
    const expression = `${bench.groups}(${bench.xCoef}x + ${bench.constTerm})`;
    readout.textContent = onMachine
      ? es
        ? `${expression} = ?  Esta está en una máquina. Cuenta las fichas.`
        : `${expression} = ?  This one is on a machine. Count the tiles.`
      : es
        ? `${expression} = ${totalX}x + ${totalC} · Con x = ${bench.xVal} → ${evaluated}`
        : `${expression} = ${totalX}x + ${totalC} · At x = ${bench.xVal} → ${evaluated}`;

    stage.append(controls, subRow, svg, readout);
  }

  function renderGearLab(stage, es) {
    const modeBar = document.createElement("div");
    modeBar.className = "hb-subtabs";
    for (const [id, labelEn, labelEs] of [
      ["gcf", "Crate Splitter (GCF)", "Cajas (MCD)"],
      ["lcm", "Gear Sync (LCM)", "Engranajes (mcm)"],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hb-subtab";
      b.setAttribute("aria-pressed", String(bench.gearSub === id));
      b.textContent = es ? labelEs : labelEn;
      b.addEventListener("click", () => {
        bench.gearSub = id;
        markTinkered();
      });
      modeBar.append(b);
    }
    stage.append(modeBar);

    if (bench.gearSub === "gcf") {
      const pairs = [
        [12, 18],
        [16, 24],
        [20, 30],
      ];
      const pairBar = document.createElement("div");
      pairBar.className = "hb-subrow";
      for (const [pa, pb] of pairs) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "hb-chip";
        chip.setAttribute("aria-pressed", String(bench.packA === pa && bench.packB === pb));
        chip.textContent = `${pa} & ${pb}`;
        chip.addEventListener("click", () => {
          bench.packA = pa;
          bench.packB = pb;
          bench.crates = Math.min(bench.crates, pa);
          markTinkered();
        });
        pairBar.append(chip);
      }

      const maxCrates = Math.min(18, bench.packA);
      const controls = document.createElement("div");
      controls.className = "hb-controls";
      controls.append(
        makeStepControl(
          es ? "Probar cajas" : "Test crates",
          String(bench.crates),
          () => {
            bench.crates = Math.max(1, bench.crates - 1);
            markTinkered();
          },
          () => {
            bench.crates = Math.min(maxCrates, bench.crates + 1);
            markTinkered();
          },
          bench.crates <= 1,
          bench.crates >= maxCrates,
        ),
      );

      const remA = bench.packA % bench.crates;
      const remB = bench.packB % bench.crates;
      const even = remA === 0 && remB === 0;
      const trueGcf = gcd(bench.packA, bench.packB);

      const svg = svgEl("svg", { viewBox: "0 0 260 88", class: "hb-svg", "aria-hidden": "true" });
      const maxSpan = Math.max(bench.packA, bench.packB);
      for (const [idx, total, rem, y] of [
        [0, bench.packA, remA, 16],
        [1, bench.packB, remB, 50],
      ]) {
        const fullW = Math.round((total / maxSpan) * 210);
        const usedW = Math.round(((total - rem) / maxSpan) * 210);
        svg.append(svgEl("rect", { x: 36, y, width: fullW, height: 20, rx: 4, fill: "rgba(244,132,95,0.35)" }));
        svg.append(
          svgEl("rect", {
            x: 36,
            y,
            width: usedW,
            height: 20,
            rx: 4,
            fill: even ? (bench.crates === trueGcf ? "#f2c15b" : "#1fa6a2") : "#52748d",
          }),
        );
        const segW = usedW / bench.crates;
        for (let s = 1; s < bench.crates && segW >= 5; s += 1) {
          svg.append(svgEl("line", { x1: 36 + s * segW, y1: y, x2: 36 + s * segW, y2: y + 20, stroke: "#081521", "stroke-width": 1.2 }));
        }
        const lbl = svgEl("text", { x: 8, y: y + 14, fill: "#f7f4ec", "font-size": 11, "font-weight": 800 });
        lbl.textContent = String(total);
        svg.append(lbl);
        void idx;
      }

      const readout = document.createElement("p");
      readout.className = "hb-readout";
      readout.setAttribute("aria-live", "polite");
      if (even && bench.crates === trueGcf) {
        readout.textContent = es
          ? `★ ¡MCD hallado! ${bench.crates} cajas iguales (${bench.packA / bench.crates} y ${bench.packB / bench.crates} por caja, sobran 0).`
          : `★ GCF match! ${bench.crates} equal crates (${bench.packA / bench.crates} and ${bench.packB / bench.crates} per crate, 0 left over).`;
      } else if (even) {
        readout.textContent = es
          ? `${bench.crates} divide ambos (sobran 0). ¿Puedes probar un número MAYOR de cajas?`
          : `${bench.crates} divides both (0 left over). Can you test an even GREATER crate count?`;
      } else {
        readout.textContent = es
          ? `Con ${bench.crates} cajas: sobran ${remA} y ${remB}. Prueba otro divisor.`
          : `With ${bench.crates} crates: ${remA} and ${remB} left over. Try another factor.`;
      }

      stage.append(pairBar, controls, svg, readout);
      return;
    }

    // LCM Gear Sync sub-mode
    const gearPairs = [
      [4, 6],
      [6, 8],
      [6, 9],
    ];
    const pairBar = document.createElement("div");
    pairBar.className = "hb-subrow";
    for (const [ga, gb] of gearPairs) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "hb-chip";
      chip.setAttribute("aria-pressed", String(bench.teethA === ga && bench.teethB === gb));
      chip.textContent = `${ga}t × ${gb}t`;
      chip.addEventListener("click", () => {
        bench.teethA = ga;
        bench.teethB = gb;
        bench.step = ga;
        markTinkered();
      });
      pairBar.append(chip);
    }

    const meet = lcm(bench.teethA, bench.teethB);
    const maxStep = meet * 2;
    const controls = document.createElement("div");
    controls.className = "hb-controls";
    controls.append(
      makeStepControl(
        es ? "Girar dientes" : "Crank teeth",
        String(bench.step),
        () => {
          bench.step = Math.max(0, bench.step - 1);
          markTinkered();
        },
        () => {
          bench.step = Math.min(maxStep, bench.step + 1);
          markTinkered();
        },
        bench.step <= 0,
        bench.step >= maxStep,
      ),
    );
    const jumpBtn = document.createElement("button");
    jumpBtn.type = "button";
    jumpBtn.className = "hb-toggle";
    jumpBtn.textContent = es ? `+${bench.teethA} dientes` : `+${bench.teethA} teeth`;
    jumpBtn.addEventListener("click", () => {
      bench.step = bench.step + bench.teethA > maxStep ? 0 : bench.step + bench.teethA;
      markTinkered();
    });
    controls.append(jumpBtn);

    const synced = bench.step > 0 && bench.step % bench.teethA === 0 && bench.step % bench.teethB === 0;
    const angleA = (bench.step / bench.teethA) * 360;
    const angleB = -(bench.step / bench.teethB) * 360;

    const svg = svgEl("svg", { viewBox: "0 0 260 100", class: "hb-svg", "aria-hidden": "true" });
    const gA = svgEl("g", { transform: `translate(94 50) rotate(${angleA.toFixed(1)})` });
    gA.append(
      svgEl("circle", { cx: 0, cy: 0, r: 28, fill: "#142a3d", stroke: "#1fa6a2", "stroke-width": 3 }),
      svgEl("circle", { cx: 28, cy: 0, r: 5.5, fill: "#f2c15b" }),
    );
    const gB = svgEl("g", { transform: `translate(166 50) rotate(${angleB.toFixed(1)})` });
    gB.append(
      svgEl("circle", { cx: 0, cy: 0, r: 36, fill: "#142a3d", stroke: "#7bc7c2", "stroke-width": 3 }),
      svgEl("circle", { cx: -36, cy: 0, r: 5.5, fill: "#f2c15b" }),
    );
    svg.append(
      gA,
      gB,
      svgEl("line", {
        x1: 126,
        y1: 10,
        x2: 126,
        y2: 90,
        stroke: synced ? "#f2c15b" : "rgba(247,244,236,0.25)",
        "stroke-width": synced ? 3 : 1.5,
        "stroke-dasharray": synced ? "none" : "4 3",
      }),
    );

    const readout = document.createElement("p");
    readout.className = "hb-readout";
    readout.setAttribute("aria-live", "polite");
    if (synced && bench.step === meet) {
      readout.textContent = es
        ? `⚡ ¡SINCRONÍA mcm en ${bench.step}! (${bench.step / bench.teethA} vueltas de ${bench.teethA}, ${bench.step / bench.teethB} vueltas de ${bench.teethB}).`
        : `⚡ LCM SYNC at ${bench.step}! (${bench.step / bench.teethA} turns of ${bench.teethA}, ${bench.step / bench.teethB} turns of ${bench.teethB}).`;
    } else if (synced) {
      readout.textContent = es
        ? `¡Alineados en ${bench.step}! (El primer encuentro fue en mcm = ${meet}).`
        : `Aligned at ${bench.step}! (First meeting was LCM = ${meet}).`;
    } else {
      const hitA = bench.step > 0 && bench.step % bench.teethA === 0;
      const hitB = bench.step > 0 && bench.step % bench.teethB === 0;
      readout.textContent = es
        ? `Paso ${bench.step} · Rueda ${bench.teethA}: ${hitA ? "✓ marca" : "girando"} · Rueda ${bench.teethB}: ${hitB ? "✓ marca" : "girando"}`
        : `Step ${bench.step} · ${bench.teethA}t gear: ${hitA ? "✓ mark" : "turning"} · ${bench.teethB}t gear: ${hitB ? "✓ mark" : "turning"}`;
    }

    stage.append(pairBar, controls, svg, readout);
  }

  function render() {
    if (!root) return;
    const es = getLang() === "es";
    root.textContent = "";

    const tabBar = document.createElement("div");
    tabBar.className = "hb-tabs";
    tabBar.setAttribute("role", "group");
    tabBar.setAttribute("aria-label", es ? "Herramientas del Holo-Banco" : "Holo-Bench tools");
    for (const [id, en, sp] of [
      ["core", "⚡ Powers", "⚡ Potencias"],
      ["line", "🧱 Tiles", "🧱 Fichas"],
      ["gears", "⚙️ Gears", "⚙️ Engranajes"],
    ]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hb-tab";
      btn.setAttribute("aria-pressed", String(bench.tab === id));
      btn.textContent = es ? sp : en;
      btn.addEventListener("click", () => {
        bench.tab = id;
        markTinkered();
      });
      tabBar.append(btn);
    }

    const stage = document.createElement("div");
    stage.className = "hb-stage";
    if (bench.tab === "core") renderPowerLab(stage, es);
    else if (bench.tab === "line") renderTileLab(stage, es);
    else renderGearLab(stage, es);

    root.append(tabBar, stage);
  }

  render();

  return {
    setStationMode(stationId) {
      if (stationId === "core" || stationId === "line" || stationId === "gears") {
        bench.tab = stationId;
      }
      render();
    },
    refresh() {
      render();
    },
  };
}
