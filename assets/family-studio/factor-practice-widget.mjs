// Interactive Factor Tree & Factor Rainbow scratchpad for Stage 3 (Practice) problems.
// Replaces unhelpful static unit bars on GCF, common-factor, and prime-factorization problems
// with two hands-on tools the student can switch between:
//   - Factor Tree: tap composite circles to split into factor pairs, then tap matching primes.
//   - Factor Rainbow: test factors to build concentric factor-pair arcs; shared factors light up.
// Zero giveaway on load: trees start unsplit and rainbows start with only 1 × n.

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

// Repo-safe rainbow arc palette (no purple/violet).
const ARC_COLORS = ["#0d7a76", "#1d4ed8", "#0f7c4a", "#d4952a", "#c2410c", "#0369a1"];

function esc(s) {
  return String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}

function isEs() {
  if (typeof document === "undefined") return false;
  if (document.body?.classList?.contains("lang-mode-es")) return true;
  if (document.body?.classList?.contains("lang-mode-en")) return false;
  return document.documentElement?.lang === "es";
}

function tr(en, es) {
  return isEs() ? es : en;
}

function smallestPrime(n) {
  if (n % 2 === 0) return 2;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return i;
  return n;
}

function isPrime(n) {
  return n >= 2 && smallestPrime(n) === n;
}

function factorPairs(n) {
  const out = [];
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) out.push([i, n / i]);
  }
  return out;
}

function allFactorPairs(n) {
  const out = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) out.push([i, n / i]);
  }
  return out;
}

function inRange(n) {
  return Number.isInteger(n) && n >= 2 && n <= 144;
}

/**
 * Inspect an English practice problem stem and return a factor-tool spec, or null.
 * Returns `{ kind: "pair", a, b }` or `{ kind: "single", n }`.
 */
export function detectFactorPractice(stem) {
  const s = String(stem || "").replace(/\s+/g, " ").trim();
  if (!s) return null;

  // Exclude pure LCM / multiple stems unless they also explicitly ask for GCF / common factors
  if (/\b(?:LCM|least common multiple|lowest common multiple)\b/i.test(s) && !/\b(?:GCF|greatest common factor|common factor)\b/i.test(s)) {
    return null;
  }

  // 1. Explicit two-number GCF or common factors
  let m = s.match(/\b(?:GCF|greatest common factor|common factors?)(?: \(GCF\))? of (\d+) and (\d+)\b/i);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (inRange(a) && inRange(b) && a !== b) return { kind: "pair", a, b };
  }

  // 2. Prime-factorization lines with two numbers ("42 = 2 × 3 × 7 and 56 = 2 × 2 × 2 × 7 ... GCF")
  m = s.match(/\b(\d+)\s*=\s*\d+(?:\s*[×x*]\s*\d+)+\s+and\s+(\d+)\s*=\s*\d+(?:\s*[×x*]\s*\d+)+/i);
  if (m && /\b(?:GCF|greatest common factor|shared primes|common)\b/i.test(s)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (inRange(a) && inRange(b) && a !== b) return { kind: "pair", a, b };
  }

  // 3. Word problem: greatest number of identical groups/kits/trays/bags/teams/piles with nothing left over
  if (/\b(?:greatest|most|largest)\b/i.test(s) && /\b(?:identical|same number|equal)\b/i.test(s) && /\b(?:nothing left|none left|no .+ left|no one left)\b/i.test(s)) {
    const nums = [...s.matchAll(/\b(\d+)\b/g)].map((x) => Number(x[1])).filter(inRange);
    if (nums.length === 2 && nums[0] !== nums[1]) {
      return { kind: "pair", a: nums[0], b: nums[1] };
    }
  }

  // 4. Single-number prime factorization / factor tree
  m = s.match(/\b(?:prime factorization|factor tree) (?:of|for) (\d+)\b/i);
  if (m) {
    const n = Number(m[1]);
    if (inRange(n) && !isPrime(n)) return { kind: "single", n };
  }

  return null;
}

// ── Tree layout & SVG ────────────────────────────────────────────────────────

function layoutTree(root) {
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

function renderTreeSvg(side, treeNodes, opts) {
  const { selectedNode, matchedLeafIds, selectedLeafId, matchingActive } = opts;
  function toObj(id) {
    const nd = treeNodes[id];
    const obj = { id, value: nd.value, prime: nd.prime };
    if (nd.kids) {
      obj.left = toObj(nd.kids[0]);
      obj.right = toObj(nd.kids[1]);
    }
    return obj;
  }
  const { nodes, cols, rows } = layoutTree(toObj(0));
  const GAPX = 50;
  const GAPY = 56;
  const R = 17;
  const PAD = 16;
  const W = Math.max(108, Math.max(GAPX, (cols - 1) * GAPX) + PAD * 2 + R * 2);
  const H = (rows - 1) * GAPY + PAD * 2 + R * 2 + 12;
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
      lines += `<line x1="${x}" y1="${y + R}" x2="${px(child.gx)}" y2="${py(child.depth) - R}" stroke="${C.line}" stroke-width="2.5" />`;
    }
    const isLeaf = !node.left && !node.right;
    const isTapComp = isLeaf && !node.prime;
    const isSelComp = selectedNode && selectedNode.side === side && selectedNode.id === node.id;
    const isMatched = isLeaf && node.prime && matchedLeafIds.has(node.id);
    const isSelPrime = isLeaf && node.prime && selectedLeafId === node.id;
    const isTapPrime = matchingActive && isLeaf && node.prime && !isMatched;

    let fill = C.compFill;
    let stroke = C.compStroke;
    let ink = C.compInk;
    let dash = "";
    let sw = "2.5";

    if (isMatched) {
      fill = C.matchFill;
      stroke = C.matchStroke;
      ink = C.matchInk;
      sw = "3";
    } else if (isSelComp || isSelPrime) {
      fill = C.selFill;
      stroke = C.selStroke;
      ink = C.selInk;
      sw = "3";
    } else if (node.prime) {
      fill = C.primeFill;
      stroke = C.primeStroke;
      ink = C.primeInk;
    } else if (isTapComp) {
      dash = ' stroke-dasharray="4 3"';
    }

    const interactive = isTapComp || isTapPrime;
    const dataAttr = isTapComp
      ? `data-fp-split-side="${side}" data-fp-split-id="${node.id}"`
      : isTapPrime
        ? `data-fp-leaf-side="${side}" data-fp-leaf-id="${node.id}"`
        : "";
    const aria = isTapComp
      ? tr(`Split ${node.value}`, `Separar ${node.value}`)
      : isTapPrime
        ? tr(`Match prime ${node.value}`, `Emparejar primo ${node.value}`)
        : `${node.value}`;
    const roleAttr = interactive
      ? ` role="button" tabindex="0" aria-label="${esc(aria)}" class="fpf-svg-btn" ${dataAttr}`
      : "";
    const badge = isMatched
      ? `<circle cx="${x + R - 3}" cy="${y - R + 3}" r="6.5" fill="${C.matchStroke}" /><text x="${x + R - 3}" y="${y - R + 6}" font-family="system-ui,sans-serif" font-weight="800" font-size="8.5px" fill="#fff" text-anchor="middle">✓</text>`
      : isTapComp
        ? `<text x="${x}" y="${y + R + 11}" font-family="Hanken Grotesk,system-ui,sans-serif" font-weight="700" font-size="9.5px" fill="${C.compInk}" text-anchor="middle">${esc(tr("tap", "toca"))}</text>`
        : "";
    const fs = node.value >= 100 ? 11.5 : 13;
    circles +=
      `<g${roleAttr}><circle cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash} />` +
      `<text x="${x}" y="${y}" dy="4.5" font-family="Outfit,Segoe UI,sans-serif" font-weight="800" font-size="${fs}px" fill="${ink}" text-anchor="middle">${node.value}</text>${badge}</g>`;
  }

  return (
    `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" ` +
    `aria-label="${esc(tr(`Factor tree for ${treeNodes[0].value}`, `Árbol de factores de ${treeNodes[0].value}`))}" ` +
    `style="max-width:100%;height:auto;display:block;margin:0 auto;">${lines}${circles}</svg>`
  );
}

// ── Factor Rainbow SVG ───────────────────────────────────────────────────────

function renderRainbowSvg(n, foundPairs, sharedSet) {
  // Build sorted list of discovered factors
  const nums = [];
  for (const [p, q] of foundPairs) {
    nums.push(p);
    if (q !== p) nums.push(q);
  }
  nums.sort((x, y) => x - y);

  const count = nums.length;
  const stepX = Math.max(34, Math.min(48, 280 / Math.max(2, count)));
  const padX = 24;
  const W = Math.max(180, (count - 1) * stepX + padX * 2);
  const maxArcH = Math.min(92, 24 + foundPairs.length * 16);
  const baseY = maxArcH + 24;
  const H = baseY + 30;
  const xOf = (val) => padX + nums.indexOf(val) * stepX;

  let arcs = "";
  const sortedPairs = [...foundPairs].sort((a, b) => a[0] - b[0]);
  sortedPairs.forEach(([p, q], idx) => {
    const color = ARC_COLORS[idx % ARC_COLORS.length];
    const x1 = xOf(p);
    const x2 = xOf(q);
    const midX = (x1 + x2) / 2;
    const span = Math.max(22, x2 - x1);
    const arcH = p === q ? 26 : Math.min(maxArcH, 20 + span * 0.38);
    if (p === q) {
      arcs += `<path d="M${x1 - 8} ${baseY - 14} C${x1 - 14} ${baseY - 14 - arcH}, ${x1 + 14} ${baseY - 14 - arcH}, ${x1 + 8} ${baseY - 14}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" />`;
    } else {
      arcs += `<path d="M${x1} ${baseY - 14} Q${midX} ${baseY - 14 - arcH * 1.45} ${x2} ${baseY - 14}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" />`;
    }
  });

  let nodes = "";
  for (const val of nums) {
    const x = xOf(val);
    const isShared = sharedSet && sharedSet.has(val);
    const fill = isShared ? C.matchFill : "#fff";
    const stroke = isShared ? C.matchStroke : C.navy;
    const ink = isShared ? C.matchInk : C.navy;
    nodes +=
      `<circle cx="${x}" cy="${baseY}" r="14" fill="${fill}" stroke="${stroke}" stroke-width="${isShared ? 2.8 : 2}" />` +
      `<text x="${x}" y="${baseY}" dy="4.5" font-family="Outfit,Segoe UI,sans-serif" font-weight="800" font-size="${val >= 100 ? 10.5 : 12.5}px" fill="${ink}" text-anchor="middle">${val}</text>`;
  }

  return (
    `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" ` +
    `aria-label="${esc(tr(`Factor rainbow for ${n}`, `Arcoíris de factores de ${n}`))}" ` +
    `style="max-width:100%;height:auto;display:block;margin:0 auto;">${arcs}${nodes}</svg>`
  );
}

// ── Widget mount ─────────────────────────────────────────────────────────────

export function mountFactorPractice(host, spec) {
  injectStyles();
  const isPair = spec.kind === "pair";
  const nums = isPair ? [spec.a, spec.b] : [spec.n];

  function freshState() {
    const trees = nums.map((n) => [{ id: 0, value: n, kids: null, prime: isPrime(n) }]);
    const firstComp = trees.findIndex((nodes) => !nodes[0].prime);
    return {
      tab: "tree", // "tree" | "rainbow"
      trees,
      selectedNode: firstComp >= 0 ? { side: firstComp, id: 0 } : null,
      matches: [], // [{ prime, id0, id1 }]
      pendingLeaf: null, // { side, id, value }
      // Rainbow state: each number starts with only [1, n]
      rainbows: nums.map((n) => [[1, n]]),
      activeRainbow: 0,
      feedback: "",
      feedbackTone: "info",
    };
  }

  let st = freshState();
  const root = document.createElement("div");
  root.className = "fpf-box";
  host.appendChild(root);

  const leavesOf = (nodes) => nodes.filter((nd) => nd.kids === null);
  const treeDone = (nodes) => leavesOf(nodes).every((nd) => nd.prime);
  const allTreesDone = () => st.trees.every(treeDone);

  function matchedSets() {
    return [new Set(st.matches.map((m) => m.id0)), new Set(st.matches.map((m) => m.id1))];
  }

  function remainingPairs() {
    if (!isPair || !allTreesDone()) return [];
    const [s0, s1] = matchedSets();
    const u0 = leavesOf(st.trees[0]).filter((nd) => !s0.has(nd.id));
    const u1 = leavesOf(st.trees[1]).filter((nd) => !s1.has(nd.id));
    const used1 = new Set();
    const out = [];
    for (const a of u0) {
      const b = u1.find((nd) => nd.value === a.value && !used1.has(nd.id));
      if (b) {
        used1.add(b.id);
        out.push({ prime: a.value, id0: a.id, id1: b.id });
      }
    }
    return out;
  }

  function nextComposite() {
    for (let side = 0; side < st.trees.length; side++) {
      const nd = leavesOf(st.trees[side]).find((x) => !x.prime);
      if (nd) return { side, id: nd.id };
    }
    return null;
  }

  function splitNode(side, id, p, q) {
    const nodes = st.trees[side];
    const nd = nodes[id];
    if (!nd || nd.prime || nd.kids !== null || p * q !== nd.value) return;
    const l = nodes.length;
    const r = nodes.length + 1;
    nd.kids = [l, r];
    nodes.push({ id: l, value: p, kids: null, prime: isPrime(p) });
    nodes.push({ id: r, value: q, kids: null, prime: isPrime(q) });
    st.selectedNode = nextComposite();
    if (allTreesDone()) {
      st.feedback = isPair
        ? remainingPairs().length
          ? tr(
              "Both trees are all primes! Tap matching primes in both trees to circle them.",
              "¡Los dos árboles son todo primos! Toca los primos iguales en los dos árboles para encerrarlos.",
            )
          : tr(
              "No primes appear in both trees — their only common factor is 1.",
              "Ningún primo aparece en los dos árboles: su único factor común es 1.",
            )
        : tr("Every leaf is prime! Read the teal circles to write the prime factorization.", "¡Todas las hojas son primos! Lee los círculos verde azulado para escribir la factorización prima.");
      st.feedbackTone = "ok";
    } else {
      st.feedback = "";
    }
    render();
  }

  function tapPrime(side, id) {
    if (!isPair || !allTreesDone()) return;
    const sets = matchedSets();
    if (sets[side].has(id)) return;
    const nd = st.trees[side][id];
    if (!nd || !nd.prime) return;

    if (st.pendingLeaf && st.pendingLeaf.side === side && st.pendingLeaf.id === id) {
      st.pendingLeaf = null;
      st.feedback = "";
      render();
      return;
    }

    const other = 1 - side;
    if (!st.pendingLeaf || st.pendingLeaf.side === side) {
      const hasPartner = leavesOf(st.trees[other]).some(
        (x) => x.prime && !sets[other].has(x.id) && x.value === nd.value,
      );
      if (!hasPartner) {
        st.pendingLeaf = null;
        st.feedback = tr(
          `${nums[other]} has no unmatched ${nd.value} left — this ${nd.value} is left over.`,
          `A ${nums[other]} no le queda ningún ${nd.value} sin emparejar; este ${nd.value} sobra.`,
        );
        st.feedbackTone = "nudge";
        render();
        return;
      }
      st.pendingLeaf = { side, id, value: nd.value };
      st.feedback = tr(
        `Picked ${nd.value}. Now tap a ${nd.value} in ${nums[other]} to match them!`,
        `Elegiste ${nd.value}. ¡Ahora toca un ${nd.value} en ${nums[other]}!`,
      );
      st.feedbackTone = "info";
      render();
      return;
    }

    if (st.pendingLeaf.value === nd.value) {
      const pair =
        side === 1
          ? { prime: nd.value, id0: st.pendingLeaf.id, id1: id }
          : { prime: nd.value, id0: id, id1: st.pendingLeaf.id };
      st.matches.push(pair);
      st.pendingLeaf = null;
      st.feedback =
        remainingPairs().length === 0
          ? tr(
              "All shared primes matched! Multiply the shared primes to find the GCF.",
              "¡Todos los primos compartidos están emparejados! Multiplícalos para hallar el MCD.",
            )
          : tr(
              `Matched ${nd.value}! Look for any other prime in both trees.`,
              `¡Emparejaste el ${nd.value}! Busca otro primo en los dos árboles.`,
            );
      st.feedbackTone = "ok";
      render();
    } else {
      st.feedback = tr(
        `${st.pendingLeaf.value} and ${nd.value} don't match. Tap a ${st.pendingLeaf.value} in ${nums[side]}.`,
        `${st.pendingLeaf.value} y ${nd.value} no coinciden. Toca un ${st.pendingLeaf.value} en ${nums[side]}.`,
      );
      st.feedbackTone = "nudge";
      render();
    }
  }

  function testRainbowFactor(side, k) {
    const n = nums[side];
    if (!Number.isInteger(k) || k < 2 || k >= n) return;
    const rem = n % k;
    if (rem !== 0) {
      st.feedback = tr(
        `${k} does not divide ${n} evenly (${rem} left over). Try another number.`,
        `${k} no divide a ${n} exacto (sobran ${rem}). Prueba otro número.`,
      );
      st.feedbackTone = "nudge";
      render();
      return;
    }
    const p = Math.min(k, n / k);
    const q = Math.max(k, n / k);
    const list = st.rainbows[side];
    if (list.some(([a]) => a === p)) {
      st.feedback = tr(
        `${p} × ${q} is already on the rainbow for ${n}!`,
        `¡${p} × ${q} ya está en el arcoíris de ${n}!`,
      );
      st.feedbackTone = "info";
      render();
      return;
    }
    list.push([p, q]);
    const totalPairs = allFactorPairs(n).length;
    st.feedback =
      list.length >= totalPairs
        ? tr(
            `Yes! ${p} × ${q} = ${n}. You found every factor pair of ${n}!`,
            `¡Sí! ${p} × ${q} = ${n}. ¡Encontraste todas las parejas de factores de ${n}!`,
          )
        : tr(
            `Yes! ${p} × ${q} = ${n}. Keep testing to find the rest.`,
            `¡Sí! ${p} × ${q} = ${n}. Sigue probando para hallar los demás.`,
          );
    st.feedbackTone = "ok";
    render();
  }

  function renderTreeTab() {
    const done = allTreesDone();
    const sets = isPair ? matchedSets() : [new Set()];
    const matchingActive = isPair && done && remainingPairs().length > 0;

    let picker = "";
    if (!done && st.selectedNode) {
      const target = st.trees[st.selectedNode.side][st.selectedNode.id];
      if (target && !target.prime && target.kids === null) {
        const pairs = factorPairs(target.value);
        picker =
          `<div class="fpf-picker"><span class="fpf-picker-lbl">${esc(tr(`Split ${target.value}:`, `Separa ${target.value}:`))}</span>` +
          `<div class="fpf-picker-btns">${pairs.map(([p, q]) => `<button type="button" class="fpf-pair-btn" data-fp-p="${p}" data-fp-q="${q}">${p} × ${q}</button>`).join("")}</div></div>`;
      }
    }

    const cols = st.trees
      .map((nodes, side) => {
        const svg = renderTreeSvg(side, nodes, {
          selectedNode: st.selectedNode,
          matchedLeafIds: sets[side],
          selectedLeafId: st.pendingLeaf?.side === side ? st.pendingLeaf.id : null,
          matchingActive,
        });
        let primesRow = "";
        if (done) {
          const leaves = leavesOf(nodes)
            .slice()
            .sort((x, y) => x.value - y.value);
          const pills = leaves
            .map((nd) => {
              const isMatched = sets[side].has(nd.id);
              const isSel = st.pendingLeaf?.side === side && st.pendingLeaf.id === nd.id;
              const cls = `fpf-pill${isMatched ? " is-matched" : isSel ? " is-selected" : ""}`;
              const disabled = !matchingActive || isMatched ? " disabled" : "";
              return `<button type="button" class="${cls}" data-fp-pill-side="${side}" data-fp-pill-id="${nd.id}"${disabled}>${nd.value}${isMatched ? " ✓" : ""}</button>`;
            })
            .join(`<span class="fpf-times" aria-hidden="true">×</span>`);
          primesRow = `<div class="fpf-primes-row"><span class="fpf-eq">${nums[side]} =</span>${pills}</div>`;
        }
        return `<div class="fpf-col"><div class="fpf-col-num">${nums[side]}</div>${svg}${primesRow}</div>`;
      })
      .join("");

    let tray = "";
    if (isPair && done) {
      const shared = st.matches.map((m) => m.prime);
      tray =
        `<div class="fpf-tray"><span class="fpf-tray-lbl">${esc(tr("Shared primes:", "Primos compartidos:"))}</span>` +
        `<div class="fpf-tray-pills">${
          shared.length
            ? shared.map((p) => `<span class="fpf-tray-pill">${p}</span>`).join(`<span class="fpf-times">×</span>`)
            : `<span class="fpf-tray-empty">${esc(
                remainingPairs().length
                  ? tr("Tap matching primes above", "Toca los primos iguales arriba")
                  : tr("None (only 1)", "Ninguno (solo 1)"),
              )}</span>`
        }</div></div>`;
    }

    const hint = !done
      ? tr("Tap any amber circle to split it into two factors.", "Toca cualquier círculo ámbar para separarlo en dos factores.")
      : isPair && remainingPairs().length
        ? tr("Tap a prime in each tree to match shared primes.", "Toca un primo en cada árbol para emparejar los compartidos.")
        : isPair
          ? tr("Multiply your shared primes to find the GCF!", "¡Multiplica los primos compartidos para hallar el MCD!")
          : tr("Every leaf is prime!", "¡Todas las hojas son primos!");

    return `<p class="fpf-hint">${esc(hint)}</p>${picker}<div class="fpf-grid${isPair ? " is-pair" : ""}">${cols}</div>${tray}`;
  }

  function renderRainbowTab() {
    // Compute shared discovered factors across both rainbows
    let shared = null;
    if (isPair) {
      const f0 = new Set(st.rainbows[0].flat());
      const f1 = new Set(st.rainbows[1].flat());
      shared = new Set([...f0].filter((x) => f1.has(x)));
    }

    const cards = nums
      .map((n, side) => {
        const found = st.rainbows[side];
        const total = allFactorPairs(n).length;
        const done = found.length >= total;
        const maxTry = Math.floor(Math.sqrt(n));
        const tried = new Set(found.map(([p]) => p));
        const quickNums = [];
        for (let k = 2; k <= Math.min(maxTry, 12); k++) quickNums.push(k);
        const testBtns = done
          ? `<span class="fpf-done-tag">✓ ${esc(tr(`All ${total} factor pairs found`, `Las ${total} parejas encontradas`))}</span>`
          : `<div class="fpf-test-row"><span class="fpf-test-lbl">${esc(tr(`Test a factor of ${n}:`, `Prueba un factor de ${n}:`))}</span>` +
            quickNums
              .map((k) => {
                const already = tried.has(k);
                return `<button type="button" class="fpf-num-btn${already ? " is-found" : ""}" data-fp-rb-side="${side}" data-fp-rb-k="${k}"${already ? " disabled" : ""}>${k}</button>`;
              })
              .join("") +
            `</div>`;
        return (
          `<div class="fpf-rb-card">` +
          `<div class="fpf-rb-head"><strong>${esc(tr(`Factors of ${n}`, `Factores de ${n}`))}</strong>` +
          `<span class="fpf-rb-count">${found.length}/${total} ${esc(tr("pairs", "parejas"))}</span></div>` +
          renderRainbowSvg(n, found, shared) +
          testBtns +
          `</div>`
        );
      })
      .join("");

    const sharedBar =
      isPair && shared
        ? `<div class="fpf-tray"><span class="fpf-tray-lbl">${esc(tr("Shared factors found so far:", "Factores compartidos hasta ahora:"))}</span>` +
          `<div class="fpf-tray-pills">${[...shared]
            .sort((a, b) => a - b)
            .map((v) => `<span class="fpf-tray-pill">${v}</span>`)
            .join("")}</div></div>`
        : "";

    const hint = isPair
      ? tr(
          "Tap numbers to test factor pairs for each rainbow. Shared factors turn green!",
          "Toca números para probar parejas de factores en cada arcoíris. ¡Los factores compartidos se ponen verdes!",
        )
      : tr(
          "Tap numbers to find every factor pair and build the rainbow.",
          "Toca números para hallar cada pareja de factores y armar el arcoíris.",
        );

    return `<p class="fpf-hint">${esc(hint)}</p><div class="fpf-rb-stack">${cards}</div>${sharedBar}`;
  }

  function render() {
    const fb = st.feedback
      ? `<p class="fpf-fb is-${st.feedbackTone}" role="status">${esc(st.feedback)}</p>`
      : "";
    root.innerHTML =
      `<div class="fpf-head">` +
      `<div class="fpf-tabs" role="tablist" aria-label="${esc(tr("Choose a visual tool", "Elige una herramienta visual"))}">` +
      `<button type="button" role="tab" class="fpf-tab${st.tab === "tree" ? " is-active" : ""}" aria-selected="${st.tab === "tree"}" data-fp-tab="tree">🌳 ${esc(tr("Factor Tree", "Árbol de factores"))}</button>` +
      `<button type="button" role="tab" class="fpf-tab${st.tab === "rainbow" ? " is-active" : ""}" aria-selected="${st.tab === "rainbow"}" data-fp-tab="rainbow">🌈 ${esc(tr("Factor Rainbow", "Arcoíris de factores"))}</button>` +
      `</div>` +
      `<button type="button" class="fpf-reset" data-fp-reset>↺ ${esc(tr("Reset", "Reiniciar"))}</button>` +
      `</div>` +
      fb +
      (st.tab === "tree" ? renderTreeTab() : renderRainbowTab());

    wire();
  }

  function wire() {
    root.querySelectorAll("[data-fp-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        st.tab = b.dataset.fpTab;
        st.feedback = "";
        render();
      });
    });
    root.querySelector("[data-fp-reset]")?.addEventListener("click", () => {
      const keepTab = st.tab;
      st = freshState();
      st.tab = keepTab;
      render();
    });
    root.querySelectorAll("[data-fp-split-side]").forEach((el) => {
      const go = () => {
        st.selectedNode = { side: Number(el.dataset.fpSplitSide), id: Number(el.dataset.fpSplitId) };
        st.feedback = "";
        render();
      };
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    });
    root.querySelectorAll("[data-fp-p]").forEach((b) => {
      b.addEventListener("click", () => {
        if (!st.selectedNode) return;
        splitNode(st.selectedNode.side, st.selectedNode.id, Number(b.dataset.fpP), Number(b.dataset.fpQ));
      });
    });
    root.querySelectorAll("[data-fp-leaf-side]").forEach((el) => {
      const go = () => tapPrime(Number(el.dataset.fpLeafSide), Number(el.dataset.fpLeafId));
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    });
    root.querySelectorAll("[data-fp-pill-side]").forEach((b) => {
      b.addEventListener("click", () => tapPrime(Number(b.dataset.fpPillSide), Number(b.dataset.fpPillId)));
    });
    root.querySelectorAll("[data-fp-rb-side]").forEach((b) => {
      b.addEventListener("click", () => testRainbowFactor(Number(b.dataset.fpRbSide), Number(b.dataset.fpRbK)));
    });
  }

  let obs = null;
  let lastEs = isEs();
  if (typeof MutationObserver !== "undefined" && document.body) {
    obs = new MutationObserver(() => {
      const now = isEs();
      if (now !== lastEs) {
        lastEs = now;
        render();
      }
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  render();

  return {
    destroy() {
      obs?.disconnect();
      root.remove();
    },
  };
}

let styled = false;
function injectStyles() {
  if (styled || document.getElementById("fpf-styles")) {
    styled = true;
    return;
  }
  styled = true;
  const s = document.createElement("style");
  s.id = "fpf-styles";
  s.textContent = `
  .fpf-box{margin:12px 0;padding:12px 14px;background:#f8fbff;border:1.5px solid ${C.line};border-radius:14px;font-family:"Hanken Grotesk",system-ui,sans-serif;color:${C.ink};}
  .fpf-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;}
  .fpf-tabs{display:inline-flex;gap:6px;flex-wrap:wrap;}
  .fpf-tab{min-height:38px;padding:6px 13px;font-size:.86rem;font-weight:700;color:${C.navy};background:#fff;border:1.5px solid ${C.line};border-radius:999px;cursor:pointer;}
  .fpf-tab.is-active{background:${C.navy};color:#fff;border-color:${C.navy};}
  .fpf-reset{min-height:36px;padding:5px 11px;font-size:.8rem;font-weight:600;color:${C.muted};background:#fff;border:1px solid ${C.line};border-radius:999px;cursor:pointer;}
  .fpf-hint{margin:4px 0 8px;font-size:.86rem;font-weight:600;color:${C.navy};line-height:1.4;}
  .fpf-fb{margin:6px 0;padding:7px 11px;border-radius:9px;font-size:.86rem;font-weight:600;}
  .fpf-fb.is-info{background:#eef4ff;color:${C.navy};border:1px solid #bfd7ff;}
  .fpf-fb.is-ok{background:${C.matchFill};color:${C.matchInk};border:1px solid #86efac;}
  .fpf-fb.is-nudge{background:${C.compFill};color:${C.compInk};border:1px solid ${C.compStroke};}
  .fpf-picker{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0;padding:8px 12px;background:${C.compFill};border:1.5px solid ${C.compStroke};border-radius:10px;}
  .fpf-picker-lbl{font-size:.86rem;font-weight:700;color:${C.compInk};}
  .fpf-picker-btns{display:flex;flex-wrap:wrap;gap:6px;}
  .fpf-pair-btn{min-height:38px;padding:5px 13px;font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:.94rem;color:${C.navy};background:#fff;border:2px solid ${C.compStroke};border-radius:9px;cursor:pointer;}
  .fpf-grid{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;}
  .fpf-col{flex:1 1 200px;min-width:170px;background:#fff;border:1px solid ${C.line};border-radius:11px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;}
  .fpf-col-num{font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:1rem;color:${C.navy};}
  .fpf-svg-btn{cursor:pointer;}
  .fpf-primes-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;margin-top:4px;}
  .fpf-eq{font-weight:700;font-size:.88rem;color:${C.navy};}
  .fpf-times{font-weight:700;color:${C.muted};font-size:.85rem;}
  .fpf-pill{min-width:34px;min-height:34px;padding:2px 8px;font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:.9rem;border-radius:999px;border:2px solid ${C.primeStroke};background:${C.primeFill};color:${C.primeInk};cursor:pointer;}
  .fpf-pill.is-selected{background:${C.selFill};border-color:${C.selStroke};color:${C.selInk};}
  .fpf-pill.is-matched{background:${C.matchFill};border-color:${C.matchStroke};color:${C.matchInk};cursor:default;}
  .fpf-tray{margin-top:10px;padding:9px 12px;background:#fff;border:1.5px solid ${C.line};border-radius:10px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;}
  .fpf-tray-lbl{font-weight:700;font-size:.86rem;color:${C.navy};}
  .fpf-tray-pills{display:flex;flex-wrap:wrap;align-items:center;gap:5px;}
  .fpf-tray-pill{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;padding:0 8px;border-radius:999px;background:${C.matchFill};border:2px solid ${C.matchStroke};color:${C.matchInk};font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:.92rem;}
  .fpf-tray-empty{font-size:.84rem;color:${C.muted};}
  .fpf-rb-stack{display:flex;flex-direction:column;gap:10px;}
  .fpf-rb-card{background:#fff;border:1px solid ${C.line};border-radius:11px;padding:10px;}
  .fpf-rb-head{display:flex;justify-content:space-between;align-items:center;font-size:.88rem;color:${C.navy};margin-bottom:4px;}
  .fpf-rb-count{font-size:.78rem;font-weight:700;color:${C.muted};}
  .fpf-test-row{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:8px;padding-top:8px;border-top:1px solid ${C.line};}
  .fpf-test-lbl{font-size:.8rem;font-weight:700;color:${C.muted};margin-right:2px;}
  .fpf-num-btn{min-width:36px;min-height:36px;padding:2px 8px;font-family:"Outfit",system-ui,sans-serif;font-weight:800;font-size:.88rem;color:${C.navy};background:#f4f8ff;border:1.5px solid ${C.line};border-radius:8px;cursor:pointer;}
  .fpf-num-btn:hover:not(:disabled){background:#e2ecff;border-color:${C.accent};}
  .fpf-num-btn.is-found{background:${C.matchFill};border-color:${C.matchStroke};color:${C.matchInk};cursor:default;}
  .fpf-done-tag{display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;background:${C.matchFill};color:${C.matchInk};font-size:.8rem;font-weight:700;}
  .fpf-tab:focus-visible,.fpf-reset:focus-visible,.fpf-pair-btn:focus-visible,.fpf-pill:focus-visible,.fpf-num-btn:focus-visible{outline:3px solid ${C.accent};outline-offset:2px;}
  `;
  document.head.appendChild(s);
}
