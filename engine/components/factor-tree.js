// @ts-nocheck — not yet type-clean. This file is INSIDE the checkJs program
// (see tsconfig.json); the marker is the debt, and removing it is the unit of
// work. tools/typecheck-ratchet.test.mjs pins the count so it can only shrink.
//
// Pure SVG + DOM, no dependencies. Matches the static factorTreeSVG() palette so
// the live tool and the printed diagrams look like one family.
//
// Public API:
//   renderFactorTree(container, cfg) -> { destroy }
//     cfg.mode    : "single" (default) | "gcf" | "lcm"
//     cfg.start   : number pre-filled in the first input (default 60 / 24)
//     cfg.startB  : second number for gcf/lcm (default 36)
//     cfg.presets : quick-pick numbers or [a, b] pairs (default sensible per mode)
//     cfg.max     : largest allowed input (default 300, hard-capped 999)

import { labMode } from "./lab-strings-es.js";

const C = {
  navy: "#12355b",
  primeFill: "#e2f9f5",
  primeStroke: "#0d7a76",
  primeInk: "#095350",
  matchFill: "#dcfce7",
  matchStroke: "#0f7c4a",
  matchInk: "#0b5c37",
  compFill: "#fbf4e6",
  compStroke: "#d4952a",
  compInk: "#8a5800",
  selFill: "#dbeafe",
  selStroke: "#1d4ed8",
  selInk: "#1e3a8a",
  line: "#d7e2ed",
  ink: "#1a2b3c",
  muted: "#54677c",
  accent: "#1d4ed8",
};

const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
function sup(n) {
  return String(n)
    .split("")
    .map((d) => SUP[d] || d)
    .join("");
}

function esc(s) {
  return String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}

function isEs() {
  return labMode() === "es";
}

function tr(en, es) {
  return isEs() ? es : en;
}

function smallestPrimeFactor(n) {
  if (n % 2 === 0) return 2;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return i;
  return n; // n is prime
}

function isPrime(n) {
  return n >= 2 && smallestPrimeFactor(n) === n;
}

// All distinct non-trivial factor pairs [p, q] with 2 <= p <= q and p * q === n.
function factorPairs(n) {
  const out = [];
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) out.push([i, n / i]);
  }
  return out;
}

// Ordered list of prime factors with multiplicity, e.g. 60 -> [2,2,3,5].
function primeFactors(n) {
  const out = [];
  let m = n;
  while (m > 1) {
    const p = smallestPrimeFactor(m);
    out.push(p);
    m /= p;
  }
  return out;
}

// Map of prime -> exponent, e.g. 60 -> {2:2, 3:1, 5:1}.
function factorCounts(n) {
  const map = new Map();
  for (const p of primeFactors(n)) map.set(p, (map.get(p) || 0) + 1);
  return map;
}

// Build a complete binary factor tree by picking a balanced pair first (so 24 -> 4 × 6 feels natural).
function buildTree(n) {
  const p = smallestPrimeFactor(n);
  if (p === n) return { value: n, prime: true };
  return { value: n, prime: false, left: { value: p, prime: true }, right: buildTree(n / p) };
}

function buildBalancedTree(n) {
  if (isPrime(n)) return { value: n, prime: true };
  const pairs = factorPairs(n);
  const [p, q] = pairs[pairs.length - 1]; // most balanced pair, e.g. 24 -> 4 × 6, 36 -> 6 × 6
  return { value: n, prime: false, left: buildBalancedTree(p), right: buildBalancedTree(q) };
}

// Assign integer grid coordinates: leaves get consecutive x, parents sit above
// the midpoint of their children. Returns {nodes, cols, rows}.
function layout(root) {
  let leaf = 0;
  let maxDepth = 0;
  const nodes = [];
  (function walk(node, depth) {
    node.depth = depth;
    maxDepth = Math.max(maxDepth, depth);
    if (!node.left && !node.right) {
      node.gx = leaf++;
    } else {
      if (node.left) walk(node.left, depth + 1);
      if (node.right) walk(node.right, depth + 1);
      const xs = [node.left, node.right].filter(Boolean).map((c) => c.gx);
      node.gx = (Math.min(...xs) + Math.max(...xs)) / 2;
    }
    nodes.push(node);
  })(root, 0);
  return { nodes, cols: Math.max(1, leaf), rows: maxDepth + 1 };
}

// Render one static factor tree (used by single / lcm modes).
function treeSVG(n) {
  const tree = buildTree(n);
  const { nodes, cols, rows } = layout(tree);
  const GAPX = 56;
  const GAPY = 62;
  const R = 17;
  const PAD = 16;
  const W = Math.max(GAPX, (cols - 1) * GAPX) + PAD * 2 + R * 2;
  const H = (rows - 1) * GAPY + PAD * 2 + R * 2;
  const px = (gx) => PAD + R + gx * GAPX;
  const py = (depth) => PAD + R + depth * GAPY;

  const nodeDelay = (nd) => Math.round(nd.depth * 90 + nd.gx * 24);
  let lines = "";
  let circles = "";
  for (const node of nodes) {
    const x = px(node.gx);
    const y = py(node.depth);
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      const cx = px(child.gx);
      const cy = py(child.depth);
      lines += `<line x1="${x}" y1="${y + R}" x2="${cx}" y2="${cy - R}" stroke="${C.line}" stroke-width="2.5" class="ftlab-line-in" style="animation-delay:${nodeDelay(child) + 150}ms" />`;
    }
    const fill = node.prime ? C.primeFill : C.compFill;
    const stroke = node.prime ? C.primeStroke : C.compStroke;
    const ink = node.prime ? C.primeInk : C.compInk;
    const fontSize = node.value >= 100 ? 12 : 13;
    circles +=
      `<g class="ftlab-node-in" style="animation-delay:${nodeDelay(node)}ms"><circle cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" />` +
      `<text x="${x}" y="${y}" dy="4.5" font-family="Outfit, Segoe UI, sans-serif" font-weight="800" font-size="${fontSize}px" fill="${ink}" text-anchor="middle">${node.value}</text></g>`;
  }

  return (
    `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" ` +
    `aria-label="Factor tree for ${n}" style="max-width:100%; height:auto; display:block; margin:0 auto;">` +
    lines +
    circles +
    `</svg>`
  );
}

// Render an interactive factor tree from a node array (used by GCF mode).
// Each node: { id, value, kids: [leftId, rightId] | null, prime }
function interactiveTreeSVG(side, treeNodes, opts) {
  const { selectedNode, matchedLeafIds, selectedLeafId, allTreesDone } = opts;

  // Build temporary tree object for layout()
  function toObj(id) {
    const nd = treeNodes[id];
    const obj = { id, value: nd.value, prime: nd.prime };
    if (nd.kids) {
      obj.left = toObj(nd.kids[0]);
      obj.right = toObj(nd.kids[1]);
    }
    return obj;
  }

  const rootObj = toObj(0);
  const { nodes, cols, rows } = layout(rootObj);
  const GAPX = 58;
  const GAPY = 64;
  const R = 19;
  const PAD = 18;
  const W = Math.max(120, Math.max(GAPX, (cols - 1) * GAPX) + PAD * 2 + R * 2);
  const H = (rows - 1) * GAPY + PAD * 2 + R * 2 + 6;
  const spanX = (cols - 1) * GAPX;
  const offsetX = (W - spanX) / 2;
  const px = (gx) => offsetX + gx * GAPX;
  const py = (depth) => PAD + R + depth * GAPY;

  let lines = "";
  let circles = "";
  for (const node of nodes) {
    const x = px(node.gx);
    const y = py(node.depth);
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      const cx = px(child.gx);
      const cy = py(child.depth);
      lines += `<line x1="${x}" y1="${y + R}" x2="${cx}" y2="${cy - R}" stroke="${C.line}" stroke-width="2.5" />`;
    }

    const isLeaf = !node.left && !node.right;
    const isTappableComposite = isLeaf && !node.prime;
    const isSelectedComposite =
      selectedNode && selectedNode.side === side && selectedNode.id === node.id;
    const isMatchedPrime = isLeaf && node.prime && matchedLeafIds.has(node.id);
    const isSelectedPrime = isLeaf && node.prime && selectedLeafId === node.id;
    const isTappablePrime = allTreesDone && isLeaf && node.prime && !isMatchedPrime;

    let fill = C.compFill;
    let stroke = C.compStroke;
    let ink = C.compInk;
    let dash = "";
    let sw = "2.5";

    if (isMatchedPrime) {
      fill = C.matchFill;
      stroke = C.matchStroke;
      ink = C.matchInk;
      sw = "3";
    } else if (isSelectedComposite || isSelectedPrime) {
      fill = C.selFill;
      stroke = C.selStroke;
      ink = C.selInk;
      sw = "3";
    } else if (node.prime) {
      fill = C.primeFill;
      stroke = C.primeStroke;
      ink = C.primeInk;
    } else if (isTappableComposite) {
      dash = ' stroke-dasharray="4 3"';
    }

    const fontSize = node.value >= 100 ? 12 : 14;
    const interactive = isTappableComposite || isTappablePrime;
    const dataAttr = isTappableComposite
      ? `data-split-side="${side}" data-split-id="${node.id}"`
      : isTappablePrime
        ? `data-leaf-side="${side}" data-leaf-id="${node.id}"`
        : "";
    const ariaLabel = isTappableComposite
      ? tr(`Split ${node.value}`, `Separar ${node.value}`)
      : isTappablePrime
        ? tr(`Match prime ${node.value}`, `Emparejar primo ${node.value}`)
        : `${node.value}`;
    const cls = interactive
      ? `ftlab-svg-btn${isSelectedComposite || isSelectedPrime ? " is-selected" : ""}`
      : "";
    const roleAttr = interactive
      ? ` role="button" tabindex="0" aria-label="${esc(ariaLabel)}" class="${cls}" ${dataAttr}`
      : "";

    const badge = isMatchedPrime
      ? `<circle cx="${x + R - 3}" cy="${y - R + 3}" r="7" fill="${C.matchStroke}" />` +
        `<text x="${x + R - 3}" y="${y - R + 6.5}" font-family="system-ui,sans-serif" font-weight="800" font-size="9px" fill="#fff" text-anchor="middle">✓</text>`
      : isTappableComposite
        ? `<text x="${x}" y="${y + R + 12}" font-family="Hanken Grotesk,system-ui,sans-serif" font-weight="700" font-size="10px" fill="${C.compInk}" text-anchor="middle">${esc(tr("tap", "toca"))}</text>`
        : "";

    circles +=
      `<g${roleAttr}>` +
      `<circle cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash} />` +
      `<text x="${x}" y="${y}" dy="5" font-family="Outfit, Segoe UI, sans-serif" font-weight="800" font-size="${fontSize}px" fill="${ink}" text-anchor="middle">${node.value}</text>` +
      badge +
      `</g>`;
  }

  return (
    `<svg viewBox="0 0 ${W} ${H + 8}" width="${W}" height="${H + 8}" role="img" ` +
    `aria-label="${esc(tr(`Factor tree for ${treeNodes[0].value}`, `Árbol de factores de ${treeNodes[0].value}`))}" ` +
    `style="max-width:100%; height:auto; display:block; margin:0 auto;">` +
    lines +
    circles +
    `</svg>`
  );
}

// "2 × 2 × 3 × 5" and "2² × 3 × 5" for a number (or "prime" note for primes).
function equations(n) {
  const factors = primeFactors(n);
  const expanded = factors.join(" × ");
  const counts = factorCounts(n);
  const exponent = [...counts.entries()]
    .map(([p, e]) => (e > 1 ? `${p}${sup(e)}` : `${p}`))
    .join(" × ");
  return { expanded, exponent, isPrime: factors.length === 1, factors, counts };
}

function makeFreshTree(n) {
  return [{ id: 0, value: n, kids: null, prime: isPrime(n) }];
}

function makeCompletedTree(n) {
  const nodes = [];
  function fill(obj) {
    const id = nodes.length;
    const entry = { id, value: obj.value, kids: null, prime: obj.prime };
    nodes.push(entry);
    if (obj.left && obj.right) {
      const lId = fill(obj.left);
      const rId = fill(obj.right);
      entry.kids = [lId, rId];
    }
    return id;
  }
  fill(buildBalancedTree(n));
  return nodes;
}

function leavesOf(nodes) {
  return nodes.filter((nd) => nd.kids === null);
}

function isTreeDone(nodes) {
  return leavesOf(nodes).every((nd) => nd.prime);
}

// Default friendly composite pairs with GCF > 1 for GCF mode.
const GCF_PRESETS = [
  [12, 18],
  [24, 36],
  [18, 30],
  [28, 42],
  [36, 54],
  [15, 25],
];

const RANDOM_GCF_PAIRS = [
  [12, 18],
  [16, 24],
  [18, 27],
  [18, 30],
  [20, 30],
  [24, 36],
  [24, 40],
  [28, 42],
  [30, 45],
  [32, 48],
  [36, 48],
  [36, 54],
  [40, 60],
  [42, 56],
  [45, 75],
  [48, 72],
  [14, 21],
  [15, 25],
  [21, 35],
  [8, 9],
];

export function renderFactorTree(container, cfg = {}) {
  const mode = ["single", "gcf", "lcm"].includes(cfg.mode) ? cfg.mode : "single";
  const MAX = Math.min(999, Math.max(12, cfg.max || 300));
  const two = mode !== "single";

  const defaults = { single: 60, gcf: 24, lcm: 4 };
  let a = clamp(cfg.start || defaults[mode]);
  let b = clamp(cfg.startB || (mode === "gcf" ? 36 : 6));

  function clamp(v) {
    v = Math.floor(Number(v) || 0);
    return Math.max(2, Math.min(MAX, v));
  }

  injectStyles();

  const root = document.createElement("div");
  root.className = "ftlab";
  container.appendChild(root);

  // ── GCF Interactive 3-Step Mode ────────────────────────────────────────────
  if (mode === "gcf") {
    return mountInteractiveGcf(root, { a, b, MAX, clamp, cfg });
  }

  // ── Single & LCM Modes (unchanged contract) ────────────────────────────────
  const presets =
    Array.isArray(cfg.presets) && cfg.presets.length
      ? cfg.presets.map(clamp)
      : mode === "single"
        ? [12, 24, 36, 48, 72, 100]
        : [];

  const title = mode === "lcm" ? "Factor Tree Lab · Least Common Multiple" : "Factor Tree Lab";
  const hint =
    mode === "single"
      ? "Type a number, then build its tree. Keep splitting until every end number is a prime."
      : "Build both trees, then combine the primes (highest power of each) to find the LCM.";

  root.innerHTML =
    `<div class="ftlab-head"><span class="ftlab-title">${esc(title)}</span></div>` +
    `<p class="ftlab-hint">${esc(hint)}</p>` +
    `<div class="ftlab-controls">${inputHTML("A", a)}${two ? inputHTML("B", b) : ""}` +
    `<button type="button" class="ftlab-go">Build ${two ? "trees" : "tree"} →</button>` +
    `<button type="button" class="ftlab-rand" title="Try a random number">🎲 Random</button></div>` +
    (presets.length
      ? `<div class="ftlab-presets" role="group" aria-label="Quick-pick numbers">` +
        presets
          .map((p) => `<button type="button" class="ftlab-chip" data-n="${p}">${p}</button>`)
          .join("") +
        `</div>`
      : "") +
    `<div class="ftlab-stage"></div>` +
    `<div class="ftlab-result" aria-live="polite"></div>`;

  const inA = root.querySelector('[data-inp="A"]');
  const inB = two ? root.querySelector('[data-inp="B"]') : null;
  const stage = root.querySelector(".ftlab-stage");
  const result = root.querySelector(".ftlab-result");

  function inputHTML(id, val) {
    const label = two ? (id === "A" ? "First number" : "Second number") : "Your number";
    return (
      `<label class="ftlab-field"><span>${label}</span>` +
      `<input type="number" inputmode="numeric" min="2" max="${MAX}" value="${val}" data-inp="${id}" aria-label="${label} (2 to ${MAX})" /></label>`
    );
  }

  function readInputs() {
    a = clamp(inA.value);
    inA.value = a;
    if (inB) {
      b = clamp(inB.value);
      inB.value = b;
    }
  }

  function build() {
    readInputs();
    if (mode === "single") buildSingle();
    else buildLcmPair();
  }

  function buildSingle() {
    const eq = equations(a);
    stage.innerHTML = `<div class="ftlab-tree">${treeSVG(a)}</div>`;
    result.innerHTML = eq.isPrime
      ? `<div class="ftlab-eqn"><strong>${a}</strong> is already a <span class="ftlab-tag is-prime">prime number</span> — it can't be broken down any further.</div>`
      : `<div class="ftlab-eqn"><span class="ftlab-eqn-line"><strong>${a}</strong> = ${eq.expanded}</span>` +
        `<span class="ftlab-eqn-line ftlab-eqn-exp">= ${eq.exponent}</span></div>` +
        `<div class="ftlab-legend"><span class="ftlab-key is-comp">amber = still composite</span>` +
        `<span class="ftlab-key is-prime">teal = prime (a leaf)</span></div>`;
  }

  function buildLcmPair() {
    const eqA = equations(a);
    const eqB = equations(b);
    stage.innerHTML =
      `<div class="ftlab-pair">` +
      `<div class="ftlab-col"><div class="ftlab-col-label">${a}</div><div class="ftlab-tree">${treeSVG(a)}</div>` +
      `<div class="ftlab-col-eqn">${a} = ${eqA.exponent}</div></div>` +
      `<div class="ftlab-col"><div class="ftlab-col-label">${b}</div><div class="ftlab-tree">${treeSVG(b)}</div>` +
      `<div class="ftlab-col-eqn">${b} = ${eqB.exponent}</div></div>` +
      `</div>`;
    result.innerHTML = lcmPanel(a, b, eqA, eqB);
  }

  root.querySelector(".ftlab-go").addEventListener("click", build);
  root.querySelector(".ftlab-rand").addEventListener("click", () => {
    inA.value = 2 + Math.floor(rand() * (Math.min(MAX, 100) - 1));
    if (inB) inB.value = 2 + Math.floor(rand() * (Math.min(MAX, 100) - 1));
    build();
  });
  root.querySelectorAll(".ftlab-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      inA.value = chip.dataset.n;
      build();
    });
  });
  [inA, inB].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        build();
      }
    });
  });

  build();

  return {
    destroy() {
      root.remove();
    },
  };
}

// ── Interactive 3-Step GCF Factor Tree Lab ───────────────────────────────────
function mountInteractiveGcf(root, { a: initA, b: initB, MAX, clamp, cfg }) {
  const presets =
    Array.isArray(cfg.presets) && cfg.presets.length && Array.isArray(cfg.presets[0])
      ? cfg.presets.map(([x, y]) => [clamp(x), clamp(y)])
      : GCF_PRESETS;

  let st = createState(initA, initB);

  function createState(a, b) {
    const treeA = makeFreshTree(a);
    const treeB = makeFreshTree(b);
    const doneA = isTreeDone(treeA);
    const doneB = isTreeDone(treeB);
    return {
      a,
      b,
      treeA,
      treeB,
      // Step 1 selection: { side: "A"|"B", id: number } | null
      selectedNode: !doneA ? { side: "A", id: 0 } : !doneB ? { side: "B", id: 0 } : null,
      // Step 2 matching: array of { prime, idA, idB }
      matches: [],
      // Currently selected prime leaf awaiting a partner in the other tree
      pendingLeaf: null, // { side: "A"|"B", id: number, value: number } | null
      // Step 3 multiply check
      gcfSolved: false,
      gcfInput: "",
      feedback: "",
      feedbackTone: "info", // "info" | "ok" | "nudge"
    };
  }

  function matchedSets() {
    const setA = new Set(st.matches.map((m) => m.idA));
    const setB = new Set(st.matches.map((m) => m.idB));
    return { setA, setB };
  }

  function remainingPairs() {
    if (!isTreeDone(st.treeA) || !isTreeDone(st.treeB)) return [];
    const { setA, setB } = matchedSets();
    const unA = leavesOf(st.treeA).filter((nd) => !setA.has(nd.id));
    const unB = leavesOf(st.treeB).filter((nd) => !setB.has(nd.id));
    const usedB = new Set();
    const pairs = [];
    for (const la of unA) {
      const lb = unB.find((nd) => nd.value === la.value && !usedB.has(nd.id));
      if (lb) {
        usedB.add(lb.id);
        pairs.push({ prime: la.value, idA: la.id, idB: lb.id });
      }
    }
    return pairs;
  }

  function currentStep() {
    const treesDone = isTreeDone(st.treeA) && isTreeDone(st.treeB);
    if (!treesDone) return 1;
    if (remainingPairs().length > 0) return 2;
    return 3;
  }

  function computeGcf() {
    return st.matches.reduce((acc, m) => acc * m.prime, 1);
  }

  function pickNextComposite() {
    const nextA = leavesOf(st.treeA).find((nd) => !nd.prime);
    if (nextA) return { side: "A", id: nextA.id };
    const nextB = leavesOf(st.treeB).find((nd) => !nd.prime);
    if (nextB) return { side: "B", id: nextB.id };
    return null;
  }

  function splitNode(side, id, p, q) {
    const nodes = side === "A" ? st.treeA : st.treeB;
    const nd = nodes[id];
    if (!nd || nd.prime || nd.kids !== null || p * q !== nd.value) return;
    const leftId = nodes.length;
    const rightId = nodes.length + 1;
    nd.kids = [leftId, rightId];
    nodes.push({ id: leftId, value: p, kids: null, prime: isPrime(p) });
    nodes.push({ id: rightId, value: q, kids: null, prime: isPrime(q) });
    st.selectedNode = pickNextComposite();
    st.feedback = "";
    st.feedbackTone = "info";
    if (isTreeDone(st.treeA) && isTreeDone(st.treeB)) {
      if (remainingPairs().length === 0) {
        st.gcfSolved = true;
      } else {
        st.feedback = tr(
          "Both trees are done! Now tap matching primes in both trees to pair them up.",
          "¡Los dos árboles están listos! Ahora toca los primos iguales en los dos árboles para emparejarlos.",
        );
        st.feedbackTone = "ok";
      }
    }
    render();
  }

  function autoSplitAll() {
    if (!isTreeDone(st.treeA)) st.treeA = makeCompletedTree(st.a);
    if (!isTreeDone(st.treeB)) st.treeB = makeCompletedTree(st.b);
    st.selectedNode = null;
    if (remainingPairs().length === 0) {
      st.gcfSolved = true;
      st.feedback = "";
    } else {
      st.feedback = tr(
        "Trees built! Now tap a prime in one tree and the same prime in the other tree.",
        "¡Árboles listos! Ahora toca un primo en un árbol y el mismo primo en el otro.",
      );
      st.feedbackTone = "ok";
    }
    render();
  }

  function matchNextPair() {
    if (!isTreeDone(st.treeA) || !isTreeDone(st.treeB)) {
      autoSplitAll();
      return;
    }
    const rem = remainingPairs();
    if (!rem.length) return;
    const pair = rem[0];
    st.matches.push(pair);
    st.pendingLeaf = null;
    if (remainingPairs().length === 0) {
      if (st.matches.length <= 1) st.gcfSolved = true;
      st.feedback = tr(
        `Matched ${pair.prime}! Every shared prime is paired. Now multiply them to find the GCF.`,
        `¡Emparejaste el ${pair.prime}! Todos los primos compartidos están listos. Ahora multiplícalos para hallar el MCD.`,
      );
      st.feedbackTone = "ok";
    } else {
      st.feedback = tr(
        `Matched a shared ${pair.prime}! Keep looking for more primes in both trees.`,
        `¡Emparejaste un ${pair.prime} compartido! Sigue buscando más primos en los dos árboles.`,
      );
      st.feedbackTone = "ok";
    }
    render();
  }

  function tapPrimeLeaf(side, id) {
    if (currentStep() !== 2) return;
    const { setA, setB } = matchedSets();
    if (side === "A" && setA.has(id)) return;
    if (side === "B" && setB.has(id)) return;
    const nodes = side === "A" ? st.treeA : st.treeB;
    const nd = nodes[id];
    if (!nd || !nd.prime) return;

    // Deselect if tapping the same pill again
    if (st.pendingLeaf && st.pendingLeaf.side === side && st.pendingLeaf.id === id) {
      st.pendingLeaf = null;
      st.feedback = "";
      render();
      return;
    }

    // If no pending leaf yet, or tapping on the same side, check if partner exists in other tree
    if (!st.pendingLeaf || st.pendingLeaf.side === side) {
      const otherNodes = side === "A" ? st.treeB : st.treeA;
      const otherMatched = side === "A" ? setB : setA;
      const otherNum = side === "A" ? st.b : st.a;
      const hasPartner = leavesOf(otherNodes).some(
        (x) => x.prime && !otherMatched.has(x.id) && x.value === nd.value,
      );
      if (!hasPartner) {
        st.pendingLeaf = null;
        st.feedback = tr(
          `${otherNum} has no unmatched ${nd.value} left — so this ${nd.value} is left over.`,
          `A ${otherNum} no le queda ningún ${nd.value} sin emparejar, así que este ${nd.value} sobra.`,
        );
        st.feedbackTone = "nudge";
        render();
        return;
      }
      st.pendingLeaf = { side, id, value: nd.value };
      st.feedback = tr(
        `Picked ${nd.value}. Now tap a ${nd.value} in ${otherNum} to match them!`,
        `Elegiste ${nd.value}. ¡Ahora toca un ${nd.value} en ${otherNum} para emparejarlos!`,
      );
      st.feedbackTone = "info";
      render();
      return;
    }

    // Tapped on the opposite side: check if values match!
    if (st.pendingLeaf.value === nd.value) {
      const pair =
        side === "B"
          ? { prime: nd.value, idA: st.pendingLeaf.id, idB: id }
          : { prime: nd.value, idA: id, idB: st.pendingLeaf.id };
      st.matches.push(pair);
      st.pendingLeaf = null;
      if (remainingPairs().length === 0) {
        if (st.matches.length <= 1) st.gcfSolved = true;
        st.feedback = tr(
          `Nice! You matched all shared primes (${st.matches.map((m) => m.prime).join(", ")}).`,
          `¡Bien! Emparejaste todos los primos compartidos (${st.matches.map((m) => m.prime).join(", ")}).`,
        );
        st.feedbackTone = "ok";
      } else {
        st.feedback = tr(
          `Match! Both trees share a ${nd.value}. Find the next shared prime.`,
          `¡Pareja! Los dos árboles comparten un ${nd.value}. Busca el siguiente primo compartido.`,
        );
        st.feedbackTone = "ok";
      }
      render();
    } else {
      st.feedback = tr(
        `${st.pendingLeaf.value} and ${nd.value} are different primes. Tap a ${st.pendingLeaf.value} in the other tree.`,
        `${st.pendingLeaf.value} y ${nd.value} son primos distintos. Toca un ${st.pendingLeaf.value} en el otro árbol.`,
      );
      st.feedbackTone = "nudge";
      render();
    }
  }

  function checkGcfAnswer(raw) {
    const val = Math.floor(Number(String(raw).trim()));
    const gcf = computeGcf();
    st.gcfInput = String(raw).trim();
    if (val === gcf) {
      st.gcfSolved = true;
      st.feedback = tr(
        `Correct! ${st.matches.map((m) => m.prime).join(" × ")} = ${gcf}.`,
        `¡Correcto! ${st.matches.map((m) => m.prime).join(" × ")} = ${gcf}.`,
      );
      st.feedbackTone = "ok";
    } else {
      const primes = st.matches.map((m) => m.prime);
      const firstTwo =
        primes.length >= 2 ? `${primes[0]} × ${primes[1]} = ${primes[0] * primes[1]}` : "";
      st.feedback = firstTwo
        ? tr(
            `Not quite. Try one step at a time: ${firstTwo}${primes.length > 2 ? ", then multiply by the rest." : "."}`,
            `Todavía no. Intenta paso a paso: ${firstTwo}${primes.length > 2 ? " y luego multiplica por el resto." : "."}`,
          )
        : tr(
            "Try multiplying the shared primes again.",
            "Intenta multiplicar los primos compartidos otra vez.",
          );
      st.feedbackTone = "nudge";
    }
    render();
  }

  function resetPair(newA, newB) {
    st = createState(clamp(newA), clamp(newB));
    render();
  }

  function renderPrimeRow(side, num, nodes, matchedSet) {
    const leaves = leavesOf(nodes)
      .slice()
      .sort((x, y) => x.value - y.value);
    const step = currentStep();
    const pills = leaves
      .map((nd) => {
        const isMatched = matchedSet.has(nd.id);
        const isPending =
          st.pendingLeaf && st.pendingLeaf.side === side && st.pendingLeaf.id === nd.id;
        const isLeftover = step === 3 && !isMatched;
        const cls =
          "ftlab-pill" +
          (isMatched
            ? " is-matched"
            : isPending
              ? " is-selected"
              : isLeftover
                ? " is-leftover"
                : "");
        const disabled = step !== 2 || isMatched ? " disabled" : "";
        const aria = isMatched
          ? tr(`${nd.value}, matched`, `${nd.value}, emparejado`)
          : tr(`Pick prime ${nd.value} from ${num}`, `Elegir primo ${nd.value} de ${num}`);
        return `<button type="button" class="${cls}" data-pill-side="${side}" data-pill-id="${nd.id}" aria-pressed="${isPending ? "true" : "false"}" aria-label="${esc(aria)}"${disabled}>${nd.value}${isMatched ? " ✓" : ""}</button>`;
      })
      .join(`<span class="ftlab-times" aria-hidden="true">×</span>`);
    return `<div class="ftlab-primes-row"><span class="ftlab-primes-eq">${num} =</span>${pills}</div>`;
  }

  function render() {
    const step = currentStep();
    const treesDone = isTreeDone(st.treeA) && isTreeDone(st.treeB);
    const { setA, setB } = matchedSets();
    const gcf = computeGcf();

    // 1. Header + 3-Step Guide Strip
    const stepsHtml = [
      { n: 1, en: "Split into primes", es: "Separar en primos" },
      { n: 2, en: "Match shared primes", es: "Emparejar primos" },
      { n: 3, en: "Multiply = GCF", es: "Multiplicar = MCD" },
    ]
      .map((s) => {
        const done = step > s.n || (s.n === 3 && st.gcfSolved);
        const active = step === s.n && !done;
        return (
          `<div class="ftlab-step${active ? " is-active" : ""}${done ? " is-done" : ""}">` +
          `<span class="ftlab-step-num">${done ? "✓" : s.n}</span>` +
          `<span class="ftlab-step-lbl">${esc(tr(s.en, s.es))}</span></div>`
        );
      })
      .join("");

    // 2. Presets + Number Controls
    const presetsHtml = presets
      .map(([pa, pb]) => {
        const active = pa === st.a && pb === st.b;
        return `<button type="button" class="ftlab-chip${active ? " is-active" : ""}" data-pair="${pa},${pb}" aria-pressed="${active ? "true" : "false"}">${pa} &amp; ${pb}</button>`;
      })
      .join("");

    // 3. Step Action Banner (clear 1-sentence instruction + quick helper button)
    let instruction = "";
    let helperBtn = "";
    if (step === 1) {
      instruction = tr(
        "Step 1: Tap any amber circle to split it into two factors. Stop when every circle is teal (prime).",
        "Paso 1: Toca cualquier círculo ámbar para separarlo en dos factores. Para cuando todos sean verde azulado (primos).",
      );
      helperBtn = `<button type="button" class="ftlab-helper" data-act="auto-split">⚡ ${esc(tr("Auto-split trees", "Armar árboles"))}</button>`;
    } else if (step === 2) {
      instruction = tr(
        `Step 2: Tap a prime in ${st.a} and the SAME prime in ${st.b} to pair them up.`,
        `Paso 2: Toca un primo de ${st.a} y el MISMO primo de ${st.b} para emparejarlos.`,
      );
      helperBtn = `<button type="button" class="ftlab-helper" data-act="match-next">👉 ${esc(tr("Match next pair", "Emparejar siguiente"))}</button>`;
    } else if (!st.gcfSolved) {
      instruction = tr(
        "Step 3: Multiply the shared primes together to get the GCF!",
        "Paso 3: ¡Multiplica los primos compartidos para hallar el MCD!",
      );
    } else {
      instruction = tr(
        `Done! The GCF of ${st.a} and ${st.b} is ${gcf}.`,
        `¡Listo! El MCD de ${st.a} y ${st.b} es ${gcf}.`,
      );
    }

    // 4. Inline Factor Pair Picker (Step 1)
    let pickerHtml = "";
    if (step === 1 && st.selectedNode) {
      const targetNodes = st.selectedNode.side === "A" ? st.treeA : st.treeB;
      const target = targetNodes[st.selectedNode.id];
      if (target && !target.prime && target.kids === null) {
        const pairs = factorPairs(target.value);
        pickerHtml =
          `<div class="ftlab-picker" role="group" aria-label="${esc(tr(`Split ${target.value}`, `Separar ${target.value}`))}">` +
          `<span class="ftlab-picker-lbl">${esc(tr(`Split ${target.value} into two factors:`, `Separa ${target.value} en dos factores:`))}</span>` +
          `<div class="ftlab-picker-btns">` +
          pairs
            .map(
              ([p, q]) =>
                `<button type="button" class="ftlab-pair-btn" data-pick-p="${p}" data-pick-q="${q}">${p} × ${q}</button>`,
            )
            .join("") +
          `</div></div>`;
      }
    }

    // 5. Trees Stage
    const treeASvg = interactiveTreeSVG("A", st.treeA, {
      selectedNode: st.selectedNode,
      matchedLeafIds: setA,
      selectedLeafId: st.pendingLeaf?.side === "A" ? st.pendingLeaf.id : null,
      allTreesDone: treesDone,
    });
    const treeBSvg = interactiveTreeSVG("B", st.treeB, {
      selectedNode: st.selectedNode,
      matchedLeafIds: setB,
      selectedLeafId: st.pendingLeaf?.side === "B" ? st.pendingLeaf.id : null,
      allTreesDone: treesDone,
    });

    const rowA = treesDone
      ? renderPrimeRow("A", st.a, st.treeA, setA)
      : `<div class="ftlab-col-status">${esc(isTreeDone(st.treeA) ? tr("All primes ✓", "Todos primos ✓") : tr("Keep splitting…", "Sigue separando…"))}</div>`;
    const rowB = treesDone
      ? renderPrimeRow("B", st.b, st.treeB, setB)
      : `<div class="ftlab-col-status">${esc(isTreeDone(st.treeB) ? tr("All primes ✓", "Todos primos ✓") : tr("Keep splitting…", "Sigue separando…"))}</div>`;

    // 6. Shared Primes Tray & Step 3 Result Card
    let trayHtml = "";
    if (treesDone) {
      const sharedPrimes = st.matches.map((m) => m.prime);
      const remCount = remainingPairs().length;
      const trayPills = sharedPrimes.length
        ? sharedPrimes
            .map((p) => `<span class="ftlab-tray-pill">${p}</span>`)
            .join(`<span class="ftlab-times" aria-hidden="true">×</span>`)
        : `<span class="ftlab-tray-empty">${esc(
            remCount > 0
              ? tr("Tap matching primes above…", "Toca los primos iguales arriba…")
              : tr("No shared primes → GCF is 1", "No comparten primos → el MCD es 1"),
          )}</span>`;

      let step3Html = "";
      if (step === 3) {
        if (!st.gcfSolved && sharedPrimes.length >= 2) {
          step3Html =
            `<div class="ftlab-multiply-ask">` +
            `<label class="ftlab-mul-label" for="ftlab-gcf-ans">${esc(tr("What is", "¿Cuánto es"))} <strong>${sharedPrimes.join(" × ")}</strong>?</label>` +
            `<div class="ftlab-mul-row">` +
            `<input id="ftlab-gcf-ans" type="number" inputmode="numeric" class="ftlab-mul-input" value="${esc(st.gcfInput)}" placeholder="?" aria-label="${esc(tr("Enter the GCF", "Escribe el MCD"))}" />` +
            `<button type="button" class="ftlab-go" data-act="check-gcf">${esc(tr("Check", "Comprobar"))}</button>` +
            `<button type="button" class="ftlab-helper" data-act="reveal-gcf">${esc(tr("Show answer", "Ver respuesta"))}</button>` +
            `</div></div>`;
        } else {
          const mulLine =
            sharedPrimes.length >= 2
              ? `${sharedPrimes.join(" × ")} = <strong>${gcf}</strong>`
              : sharedPrimes.length === 1
                ? tr(
                    `Only shared prime: <strong>${gcf}</strong>`,
                    `Único primo compartido: <strong>${gcf}</strong>`,
                  )
                : tr(
                    "No shared primes, so the only common factor is <strong>1</strong>.",
                    "No comparten primos, así que el único factor común es <strong>1</strong>.",
                  );
          const checkLine = tr(
            `Check: ${st.a} ÷ ${gcf} = <strong>${st.a / gcf}</strong> and ${st.b} ÷ ${gcf} = <strong>${st.b / gcf}</strong> — nothing left over!`,
            `Comprueba: ${st.a} ÷ ${gcf} = <strong>${st.a / gcf}</strong> y ${st.b} ÷ ${gcf} = <strong>${st.b / gcf}</strong> — ¡no sobra nada!`,
          );
          const leftA = leavesOf(st.treeA)
            .filter((nd) => !setA.has(nd.id))
            .map((nd) => nd.value);
          const leftB = leavesOf(st.treeB)
            .filter((nd) => !setB.has(nd.id))
            .map((nd) => nd.value);
          const leftoverNote =
            leftA.length || leftB.length
              ? `<p class="ftlab-leftover-note">${esc(
                  tr(
                    `Notice: the leftover primes multiply to ${leftA.length ? leftA.join(" × ") : "1"} (= ${st.a / gcf}) and ${leftB.length ? leftB.join(" × ") : "1"} (= ${st.b / gcf})!`,
                    `Fíjate: los primos que sobraron dan ${leftA.length ? leftA.join(" × ") : "1"} (= ${st.a / gcf}) y ${leftB.length ? leftB.join(" × ") : "1"} (= ${st.b / gcf}).`,
                  ),
                )}</p>`
              : "";
          step3Html =
            `<div class="ftlab-celebrate">` +
            `<div class="ftlab-answer">${esc(tr("GCF", "MCD"))}(${st.a}, ${st.b}) = ${gcf}</div>` +
            `<p class="ftlab-explain">${mulLine}</p>` +
            `<p class="ftlab-check-line">✓ ${checkLine}</p>` +
            leftoverNote +
            `</div>`;
        }
      }

      trayHtml =
        `<div class="ftlab-tray">` +
        `<div class="ftlab-tray-head"><span class="ftlab-tray-title">${esc(tr("Shared primes", "Primos compartidos"))}</span>` +
        `<div class="ftlab-tray-pills">${trayPills}</div></div>` +
        step3Html +
        `</div>`;
    }

    const fbHtml = st.feedback
      ? `<p class="ftlab-feedback is-${st.feedbackTone}" role="status">${esc(st.feedback)}</p>`
      : `<p class="ftlab-feedback" role="status" hidden></p>`;

    root.innerHTML =
      `<div class="ftlab-head">` +
      `<span class="ftlab-title">${esc(tr("Factor Tree GCF Lab", "Laboratorio del MCD con árboles de factores"))}</span>` +
      `<button type="button" class="ftlab-reset-btn" data-act="reset">↺ ${esc(tr("Start over", "Empezar de nuevo"))}</button>` +
      `</div>` +
      `<div class="ftlab-steps" aria-label="${esc(tr("3 steps to find the GCF", "3 pasos para hallar el MCD"))}">${stepsHtml}</div>` +
      `<div class="ftlab-controls">` +
      `<label class="ftlab-field"><span>${esc(tr("First number", "Primer número"))}</span>` +
      `<input type="number" inputmode="numeric" min="2" max="${MAX}" value="${st.a}" data-inp="A" aria-label="${esc(tr("First number", "Primer número"))} (2–${MAX})" /></label>` +
      `<label class="ftlab-field"><span>${esc(tr("Second number", "Segundo número"))}</span>` +
      `<input type="number" inputmode="numeric" min="2" max="${MAX}" value="${st.b}" data-inp="B" aria-label="${esc(tr("Second number", "Segundo número"))} (2–${MAX})" /></label>` +
      `<button type="button" class="ftlab-go" data-act="set-nums">${esc(tr("Use numbers", "Usar números"))}</button>` +
      `<button type="button" class="ftlab-rand" data-act="random" title="${esc(tr("Try a random pair", "Probar otra pareja"))}">🎲 ${esc(tr("New pair", "Otra pareja"))}</button>` +
      `</div>` +
      `<div class="ftlab-presets" role="group" aria-label="${esc(tr("Quick-pick pairs", "Parejas rápidas"))}">${presetsHtml}</div>` +
      `<div class="ftlab-guide-bar"><p class="ftlab-guide-text">${esc(instruction)}</p>${helperBtn}</div>` +
      pickerHtml +
      fbHtml +
      `<div class="ftlab-stage"><div class="ftlab-pair">` +
      `<div class="ftlab-col"><div class="ftlab-col-label">${st.a}</div><div class="ftlab-tree">${treeASvg}</div>${rowA}</div>` +
      `<div class="ftlab-col"><div class="ftlab-col-label">${st.b}</div><div class="ftlab-tree">${treeBSvg}</div>${rowB}</div>` +
      `</div>` +
      `<div class="ftlab-legend">` +
      `<span class="ftlab-key is-comp">${esc(tr("amber = tap to split", "ámbar = toca para separar"))}</span>` +
      `<span class="ftlab-key is-prime">${esc(tr("teal = prime", "verde azulado = primo"))}</span>` +
      `<span class="ftlab-key is-match">${esc(tr("green = shared prime", "verde = primo compartido"))}</span>` +
      `</div></div>` +
      `<div class="ftlab-result" aria-live="polite">${trayHtml}</div>`;

    wireEvents();
  }

  function wireEvents() {
    const inA = root.querySelector('[data-inp="A"]');
    const inB = root.querySelector('[data-inp="B"]');
    const applyInputs = () => resetPair(inA.value, inB.value);

    root.querySelector('[data-act="set-nums"]')?.addEventListener("click", applyInputs);
    root
      .querySelector('[data-act="reset"]')
      ?.addEventListener("click", () => resetPair(st.a, st.b));
    root.querySelector('[data-act="auto-split"]')?.addEventListener("click", autoSplitAll);
    root.querySelector('[data-act="match-next"]')?.addEventListener("click", matchNextPair);
    root.querySelector('[data-act="random"]')?.addEventListener("click", () => {
      const others = RANDOM_GCF_PAIRS.filter(([x, y]) => x !== st.a || y !== st.b);
      const [na, nb] = others[Math.floor(rand() * others.length)] || [12, 18];
      resetPair(na, nb);
    });

    [inA, inB].forEach((inp) => {
      inp?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyInputs();
        }
      });
    });

    root.querySelectorAll("[data-pair]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [pa, pb] = btn.dataset.pair.split(",").map(Number);
        resetPair(pa, pb);
      });
    });

    // Step 1: clicking an amber composite circle in SVG
    root.querySelectorAll("[data-split-side]").forEach((el) => {
      const activate = () => {
        st.selectedNode = { side: el.dataset.splitSide, id: Number(el.dataset.splitId) };
        st.feedback = "";
        render();
      };
      el.addEventListener("click", activate);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });

    // Step 1: picking a factor pair from the inline picker
    root.querySelectorAll("[data-pick-p]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!st.selectedNode) return;
        splitNode(
          st.selectedNode.side,
          st.selectedNode.id,
          Number(btn.dataset.pickP),
          Number(btn.dataset.pickQ),
        );
      });
    });

    // Step 2: tapping prime circles in SVG or prime pills below trees
    root.querySelectorAll("[data-leaf-side]").forEach((el) => {
      const activate = () => tapPrimeLeaf(el.dataset.leafSide, Number(el.dataset.leafId));
      el.addEventListener("click", activate);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });
    root.querySelectorAll("[data-pill-side]").forEach((btn) => {
      btn.addEventListener("click", () =>
        tapPrimeLeaf(btn.dataset.pillSide, Number(btn.dataset.pillId)),
      );
    });

    // Step 3: checking or revealing GCF product
    const gcfInp = root.querySelector("#ftlab-gcf-ans");
    root.querySelector('[data-act="check-gcf"]')?.addEventListener("click", () => {
      checkGcfAnswer(gcfInp?.value ?? "");
    });
    gcfInp?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        checkGcfAnswer(gcfInp.value);
      }
    });
    root.querySelector('[data-act="reveal-gcf"]')?.addEventListener("click", () => {
      st.gcfSolved = true;
      st.feedback = "";
      render();
    });
  }

  // Re-render automatically if the user toggles English / Español on the page
  let langObs = null;
  let lastLang = labMode();
  if (typeof MutationObserver !== "undefined" && document.body) {
    langObs = new MutationObserver(() => {
      const now = labMode();
      if (now !== lastLang) {
        lastLang = now;
        render();
      }
    });
    langObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    if (document.documentElement) {
      langObs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
  }

  render();

  return {
    destroy() {
      langObs?.disconnect();
      root.remove();
    },
  };
}

function rand() {
  // eslint-disable-next-line no-restricted-globals
  return Math.random();
}

function lcmPanel(a, b, eqA, eqB) {
  const parts = [];
  const factors = [];
  const seen = new Set([...eqA.counts.keys(), ...eqB.counts.keys()]);
  let lcm = 1;
  for (const p of [...seen].sort((x, y) => x - y)) {
    const e = Math.max(eqA.counts.get(p) || 0, eqB.counts.get(p) || 0);
    parts.push(e > 1 ? `${p}${sup(e)}` : `${p}`);
    for (let i = 0; i < e; i++) factors.push(p);
    lcm *= Math.pow(p, e);
  }
  const body = `Take the <strong>highest power</strong> of every prime that appears in either tree: ${parts.join(" × ")} = ${factors.join(" × ")} = <strong>${lcm}</strong>.`;
  return `<div class="ftlab-eqn"><span class="ftlab-answer">LCM(${a}, ${b}) = ${lcm}</span></div><p class="ftlab-explain">${body}</p>`;
}

let stylesInjected = false;
function injectStyles() {
  if (stylesInjected || document.getElementById("ftlab-styles")) {
    stylesInjected = true;
    return;
  }
  stylesInjected = true;
  const s = document.createElement("style");
  s.id = "ftlab-styles";
  s.textContent = `
  .ftlab{max-width:680px;margin:0 auto;background:#fff;border:1px solid ${C.line};border-radius:16px;padding:16px 16px 18px;box-shadow:0 2px 12px rgba(12,27,42,.08);font-family:"Hanken Grotesk",system-ui,sans-serif;color:${C.ink};}
  .ftlab-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}
  .ftlab-title{font-family:"Outfit",system-ui,sans-serif;font-weight:700;color:${C.navy};font-size:1.08rem;}
  .ftlab-reset-btn{padding:6px 12px;min-height:36px;font-size:.82rem;font-weight:600;color:${C.navy};background:#f4f8ff;border:1px solid ${C.line};border-radius:999px;cursor:pointer;}
  .ftlab-reset-btn:hover{background:#e2ecff;}
  .ftlab-hint{margin:4px 0 12px;color:${C.muted};font-size:.9rem;line-height:1.4;}
  .ftlab-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0;}
  .ftlab-step{display:flex;align-items:center;gap:7px;padding:8px 10px;border-radius:10px;background:#f4f7fb;border:1.5px solid ${C.line};font-size:.82rem;font-weight:600;color:${C.muted};}
  .ftlab-step-num{width:22px;height:22px;flex:0 0 22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:.78rem;background:#e2e8f0;color:${C.navy};}
  .ftlab-step.is-active{background:#eef4ff;border-color:${C.accent};color:${C.navy};}
  .ftlab-step.is-active .ftlab-step-num{background:${C.accent};color:#fff;}
  .ftlab-step.is-done{background:${C.matchFill};border-color:${C.matchStroke};color:${C.matchInk};}
  .ftlab-step.is-done .ftlab-step-num{background:${C.matchStroke};color:#fff;}
  .ftlab-controls{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;}
  .ftlab-field{display:flex;flex-direction:column;gap:3px;font-size:.72rem;font-weight:600;color:${C.muted};text-transform:uppercase;letter-spacing:.03em;}
  .ftlab-field input{width:92px;min-height:44px;padding:8px 10px;font-size:1.08rem;font-weight:700;color:${C.ink};border:2px solid ${C.line};border-radius:10px;background:#fbfcfe;text-transform:none;letter-spacing:normal;}
  .ftlab-field input:focus-visible,.ftlab-mul-input:focus-visible{outline:3px solid ${C.accent};outline-offset:1px;border-color:${C.accent};}
  .ftlab-go{min-height:44px;padding:9px 16px;font-size:.92rem;font-weight:700;color:#fff;background:linear-gradient(135deg,#17324D,#0e8a7d);border:0;border-radius:10px;cursor:pointer;}
  .ftlab-go:hover{filter:brightness(1.08);}
  .ftlab-rand{min-height:44px;padding:9px 12px;font-size:.86rem;font-weight:600;color:${C.navy};background:#eef4ff;border:1px solid ${C.line};border-radius:10px;cursor:pointer;}
  .ftlab-helper{min-height:40px;padding:7px 14px;font-size:.86rem;font-weight:700;color:${C.navy};background:#fff;border:2px solid ${C.accent};border-radius:10px;cursor:pointer;white-space:nowrap;}
  .ftlab-helper:hover{background:#eef4ff;}
  .ftlab-go:focus-visible,.ftlab-rand:focus-visible,.ftlab-chip:focus-visible,.ftlab-helper:focus-visible,.ftlab-pair-btn:focus-visible,.ftlab-pill:focus-visible,.ftlab-reset-btn:focus-visible{outline:3px solid ${C.accent};outline-offset:2px;}
  .ftlab-presets{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;}
  .ftlab-chip{min-height:36px;padding:5px 12px;font-size:.86rem;font-weight:700;color:${C.navy};background:#f4f8ff;border:1.5px solid ${C.line};border-radius:999px;cursor:pointer;}
  .ftlab-chip:hover{background:#e2ecff;border-color:${C.accent};}
  .ftlab-chip.is-active{background:${C.navy};color:#fff;border-color:${C.navy};}
  .ftlab-guide-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:12px 0 8px;padding:10px 14px;background:#f0f7ff;border:1.5px solid #bfd7ff;border-radius:12px;}
  .ftlab-guide-text{margin:0;font-size:.92rem;font-weight:600;color:${C.navy};line-height:1.4;flex:1 1 240px;}
  .ftlab-picker{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:8px 0;padding:10px 14px;background:${C.compFill};border:2px solid ${C.compStroke};border-radius:12px;}
  .ftlab-picker-lbl{font-weight:700;font-size:.92rem;color:${C.compInk};}
  .ftlab-picker-btns{display:flex;flex-wrap:wrap;gap:8px;}
  .ftlab-pair-btn{min-height:44px;padding:8px 16px;font-family:"Outfit",system-ui,sans-serif;font-size:1rem;font-weight:800;color:${C.navy};background:#fff;border:2px solid ${C.compStroke};border-radius:10px;cursor:pointer;}
  .ftlab-pair-btn:hover{background:#fff8eb;transform:translateY(-1px);}
  .ftlab-feedback{margin:8px 0;padding:9px 13px;border-radius:10px;font-size:.9rem;font-weight:600;line-height:1.4;}
  .ftlab-feedback.is-info{background:#eef4ff;color:${C.navy};border:1px solid #bfd7ff;}
  .ftlab-feedback.is-ok{background:${C.matchFill};color:${C.matchInk};border:1px solid #86efac;}
  .ftlab-feedback.is-nudge{background:${C.compFill};color:${C.compInk};border:1px solid ${C.compStroke};}
  .ftlab-stage{margin:10px 0 4px;padding:12px;background:#f8fbff;border:1px solid ${C.line};border-radius:14px;overflow-x:auto;}
  .ftlab-tree{display:flex;justify-content:center;width:100%;}
  .ftlab-svg-btn{cursor:pointer;}
  .ftlab-svg-btn:focus-visible circle{stroke:${C.accent};stroke-width:3.5;}
  .ftlab-pair{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;}
  .ftlab-col{flex:1 1 240px;min-width:210px;display:flex;flex-direction:column;align-items:center;gap:6px;background:#fff;border:1px solid ${C.line};border-radius:12px;padding:10px;}
  .ftlab-col-label{font-family:"Outfit",system-ui,sans-serif;font-weight:800;color:${C.navy};font-size:1.12rem;}
  .ftlab-col-eqn{font-weight:600;color:${C.compInk};font-size:.95rem;}
  .ftlab-col-status{font-size:.82rem;font-weight:600;color:${C.muted};}
  .ftlab-primes-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;margin-top:4px;}
  .ftlab-primes-eq{font-family:"Outfit",system-ui,sans-serif;font-weight:700;color:${C.navy};font-size:.95rem;margin-right:2px;}
  .ftlab-times{font-weight:700;color:${C.muted};font-size:.9rem;}
  .ftlab-pill{min-width:40px;min-height:40px;padding:4px 10px;font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:.98rem;border-radius:999px;border:2px solid ${C.primeStroke};background:${C.primeFill};color:${C.primeInk};cursor:pointer;}
  .ftlab-pill:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 2px 6px rgba(13,122,118,.2);}
  .ftlab-pill.is-selected{background:${C.selFill};border-color:${C.selStroke};color:${C.selInk};box-shadow:0 0 0 3px rgba(29,78,216,.2);}
  .ftlab-pill.is-matched{background:${C.matchFill};border-color:${C.matchStroke};color:${C.matchInk};cursor:default;}
  .ftlab-pill.is-leftover{opacity:.55;cursor:default;}
  .ftlab-tray{margin-top:12px;padding:14px;background:#f8fbff;border:2px solid ${C.line};border-radius:14px;}
  .ftlab-tray-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;}
  .ftlab-tray-title{font-family:"Outfit",system-ui,sans-serif;font-weight:700;font-size:.95rem;color:${C.navy};}
  .ftlab-tray-pills{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;}
  .ftlab-tray-pill{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 10px;border-radius:999px;background:${C.matchFill};border:2px solid ${C.matchStroke};color:${C.matchInk};font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:1rem;}
  .ftlab-tray-empty{font-size:.88rem;color:${C.muted};font-weight:600;}
  .ftlab-multiply-ask{margin-top:12px;padding-top:12px;border-top:1px solid ${C.line};display:flex;flex-direction:column;align-items:center;gap:8px;}
  .ftlab-mul-label{font-size:1rem;color:${C.navy};}
  .ftlab-mul-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;}
  .ftlab-mul-input{width:96px;min-height:44px;padding:8px 10px;font-size:1.15rem;font-weight:800;text-align:center;color:${C.navy};border:2px solid ${C.accent};border-radius:10px;background:#fff;}
  .ftlab-celebrate{margin-top:12px;padding:12px 14px;background:${C.matchFill};border:2px solid ${C.matchStroke};border-radius:12px;text-align:center;}
  .ftlab-check-line{margin:6px 0 0;font-size:.92rem;font-weight:600;color:${C.matchInk};}
  .ftlab-leftover-note{margin:6px 0 0;font-size:.84rem;color:${C.ink};}
  .ftlab-result{margin-top:12px;text-align:center;}
  .ftlab-eqn{display:flex;flex-direction:column;gap:2px;align-items:center;}
  .ftlab-eqn-line{font-family:"Outfit",system-ui,sans-serif;font-weight:700;font-size:1.15rem;color:${C.navy};}
  .ftlab-eqn-exp{color:${C.primeStroke};font-size:1.05rem;}
  .ftlab-answer{font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:1.35rem;color:${C.matchInk};}
  .ftlab-explain{margin:6px auto 0;max-width:520px;color:${C.ink};font-size:.94rem;line-height:1.5;}
  .ftlab-legend{display:flex;flex-wrap:wrap;gap:10px 16px;justify-content:center;margin-top:10px;font-size:.82rem;color:${C.muted};}
  .ftlab-key{display:inline-flex;align-items:center;gap:5px;}
  .ftlab-key::before{content:"";width:12px;height:12px;border-radius:50%;border:2px solid;}
  .ftlab-key.is-comp::before{background:${C.compFill};border-color:${C.compStroke};}
  .ftlab-key.is-prime::before{background:${C.primeFill};border-color:${C.primeStroke};}
  .ftlab-key.is-match::before{background:${C.matchFill};border-color:${C.matchStroke};}
  .ftlab-tag{font-weight:700;padding:1px 8px;border-radius:999px;}
  .ftlab-tag.is-prime{background:${C.primeFill};color:${C.primeInk};}
  .ftlab-tree svg .ftlab-node-in{transform-box:fill-box;transform-origin:center;animation:ftlab-node-in .5s cubic-bezier(.34,1.56,.64,1) backwards;}
  @keyframes ftlab-node-in{from{transform:translateY(-12px) scale(.3);opacity:0;}to{transform:translateY(0) scale(1);opacity:1;}}
  .ftlab-tree svg .ftlab-line-in{animation:ftlab-line-in .3s ease backwards;}
  @keyframes ftlab-line-in{from{opacity:0;}to{opacity:1;}}
  @media (prefers-reduced-motion:reduce){.ftlab-tree svg .ftlab-node-in,.ftlab-tree svg .ftlab-line-in{animation:none;}.ftlab-pair-btn:hover,.ftlab-pill:hover:not(:disabled){transform:none;}}
  @media (max-width:520px){.ftlab-steps{grid-template-columns:1fr;}.ftlab-field input{width:80px;}}
  `;
  document.head.appendChild(s);
}

export default renderFactorTree;
