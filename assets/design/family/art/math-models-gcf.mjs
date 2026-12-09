// Family Math Studio "gcf" model: the greatest common factor of two numbers, found two ways.
//
//   data: { a: 24, b: 36 }      two whole numbers from 2 to 200
//   data: { a: 42, b: 70, method: "list" }   factor pairs, then the factors in order, no prime factors
//
// Panel 1, "List the factors": every factor of a and of b as a chip; the factors both lists share are filled
// (same fill in both rows) and the greatest shared one is drawn with the answer ring. Caption: the shared list
// and the GCF.
// Panel 2, "Prime factors": each number as a row of prime circles; shared primes are filled and joined to their
// partner in the other row by a line; the result box multiplies the shared primes.
// Everything is computed from a and b here: the lesson supplies only the two numbers. Pure, deterministic, exact.

import { PAD, RADIUS, W, assertKeys, int, n1, need, text, textW, wrap } from "./math-kit.mjs";

const tr = (lang, en, es) => (lang === "es" ? es : en);

export function factorsOf(n) {
  const out = [];
  for (let k = 1; k <= n; k++) if (n % k === 0) out.push(k);
  return out;
}

export function primeFactorsOf(n) {
  const out = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    while (m % p === 0) {
      out.push(p);
      m /= p;
    }
  }
  if (m > 1) out.push(m);
  return out;
}

/** Pair equal primes across two sorted lists, left to right: [[i, j], ...] (never crossing). */
export function sharedPrimePairs(pa, pb) {
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < pa.length && j < pb.length) {
    if (pa[i] === pb[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (pa[i] < pb[j]) i++;
    else j++;
  }
  return pairs;
}

const CHIP_H = 32;
const PER_ROW = 9;

/** Factor chips in rows of at most PER_ROW; returns { svg, h }. */
function chipRows(list, shared, gcf, y) {
  const slot = (W - 2 * PAD) / PER_ROW;
  const widest = Math.max(...list.map((v) => textW(v, 16)));
  const cw = Math.min(slot - 4, Math.max(30, widest + 6));
  const out = [];
  list.forEach((v, k) => {
    const row = Math.floor(k / PER_ROW);
    const col = k % PER_ROW;
    const cx = PAD + slot * col + slot / 2;
    const top = y + row * (CHIP_H + 6);
    const cls = v === gcf ? "m-a" : shared.has(v) ? "m-p" : "m-g";
    out.push(`<rect class="${cls}" x="${n1(cx - cw / 2)}" y="${n1(top)}" width="${n1(cw)}" height="${CHIP_H}" rx="${RADIUS}"/>`);
    if (v === gcf) {
      out.push(`<rect class="m-ok" x="${n1(cx - cw / 2 - 3)}" y="${n1(top - 3)}" width="${n1(cw + 6)}" height="${CHIP_H + 6}" rx="${RADIUS + 2}"/>`);
    }
    out.push(text(cx, top + 22, String(v), { cls: "m-t m-n" }));
  });
  const rows = Math.ceil(list.length / PER_ROW);
  return { svg: out.join(""), h: rows * CHIP_H + (rows - 1) * 6 };
}

/** Factor pairs of n as [small, large] with small <= large: 12 -> [[1,12],[2,6],[3,4]]. */
export function factorPairsOf(n) {
  return factorsOf(n)
    .filter((k) => k * k <= n)
    .map((k) => [k, n / k]);
}

export function renderGcf(d, { lang }) {
  assertKeys(d, ["a", "b", "method"], 'model "gcf" data');
  if (d && d.method !== undefined && d.method !== "list") {
    throw new Error('model "gcf" data: method must be "list" when given');
  }
  const listOnly = d?.method === "list";
  need(d, "gcf", "a", "b");
  const a = int(d, "gcf", "a", 2, 200);
  const b = int(d, "gcf", "b", 2, 200);
  const fa = factorsOf(a);
  const fb = factorsOf(b);
  const sharedList = fa.filter((v) => fb.includes(v));
  const shared = new Set(sharedList);
  const gcf = sharedList[sharedList.length - 1];
  const pa = primeFactorsOf(a);
  const pb = primeFactorsOf(b);
  const pairs = sharedPrimePairs(pa, pb);
  const sharedPrimes = pairs.map(([i]) => pa[i]);
  const GCF = tr(lang, "GCF", "MCD");
  const out = [];
  let y = 4;

  // ---- panel 1: list the factors
  const heading = listOnly
    ? tr(lang, "Factor pairs, then the factors in order", "Parejas de factores y luego los factores en orden")
    : tr(lang, "1. List the factors", "1. Lista los factores");
  out.push(text(PAD, y + 16, heading, { anchor: "start", cls: "m-t m-n" }));
  y += 30;
  for (const [n, list] of [
    [a, fa],
    [b, fb],
  ]) {
    if (listOnly) {
      const pairsLine = factorPairsOf(n).map(([x, z]) => `${x} × ${z}`).join("   ");
      out.push(text(PAD, y + 14, tr(lang, `Factor pairs of ${n}`, `Parejas de factores de ${n}`), { anchor: "start" }));
      y += 22;
      for (const line of wrap(pairsLine, 34)) {
        out.push(text(PAD, y + 14, line, { anchor: "start", cls: "m-t m-n" }));
        y += 22;
      }
      y += 4;
    }
    out.push(text(PAD, y + 14, listOnly ? tr(lang, `Factors of ${n}, in order`, `Factores de ${n}, en orden`) : tr(lang, `Factors of ${n}`, `Factores de ${n}`), { anchor: "start" }));
    y += 22;
    const rows = chipRows(list, shared, gcf, y);
    out.push(rows.svg);
    y += rows.h + 10;
  }
  const caption = tr(
    lang,
    `Shared: ${sharedList.join(", ")} → ${GCF} ${gcf}`,
    `Compartidos: ${sharedList.join(", ")} → ${GCF} ${gcf}`,
  );
  for (const line of wrap(caption, 40)) {
    out.push(text(W / 2, y + 16, line, { cls: "m-t m-n" }));
    y += 22;
  }
  y += 8;
  if (listOnly) {
    const descList = tr(
      lang,
      `Find the GCF of ${a} and ${b} with factor pairs. Factor pairs of ${a}: ${factorPairsOf(a).map(([x, z]) => `${x} × ${z}`).join(", ")}. In order, the factors of ${a} are ${fa.join(", ")}. Factor pairs of ${b}: ${factorPairsOf(b).map(([x, z]) => `${x} × ${z}`).join(", ")}. In order, the factors of ${b} are ${fb.join(", ")}. Shared factors: ${sharedList.join(", ")}. The greatest is ${gcf}, so the GCF is ${gcf}.`,
      `Halla el MCD de ${a} y ${b} con parejas de factores. Parejas de factores de ${a}: ${factorPairsOf(a).map(([x, z]) => `${x} × ${z}`).join(", ")}. En orden, los factores de ${a} son ${fa.join(", ")}. Parejas de factores de ${b}: ${factorPairsOf(b).map(([x, z]) => `${x} × ${z}`).join(", ")}. En orden, los factores de ${b} son ${fb.join(", ")}. Factores compartidos: ${sharedList.join(", ")}. El mayor es ${gcf}, así que el MCD es ${gcf}.`,
    );
    return { h: y, body: out.join(""), desc: descList };
  }
  out.push(`<path class="m-gr" d="M${PAD} ${y}H${W - PAD}"/>`);
  y += 10;

  // ---- panel 2: prime factors
  out.push(text(PAD, y + 16, tr(lang, "2. Prime factors", "2. Factores primos"), { anchor: "start", cls: "m-t m-n" }));
  y += 30;
  const count = Math.max(pa.length, pb.length);
  const pillW = Math.max(32, ...[...pa, ...pb].map((p) => textW(p, 16) + 8));
  const inlineAvail = W - 2 * PAD - 48;
  const inline = count * (pillW + 16) <= inlineAvail;
  const x0 = inline ? PAD + 48 : PAD;
  const avail = inline ? inlineAvail : W - 2 * PAD;
  const step = Math.min(pillW + 22, avail / count);
  const cxOf = (i) => x0 + step * i + step / 2;
  const sharedA = new Set(pairs.map(([i]) => i));
  const sharedB = new Set(pairs.map(([, j]) => j));
  const rowGap = 46;
  const rowY = [];
  const drawRow = (n, primes, isShared) => {
    if (!inline) {
      out.push(text(PAD, y + 14, `${n} =`, { anchor: "start", cls: "m-t m-n" }));
      y += 22;
    }
    const top = y;
    if (inline) out.push(text(PAD, top + 22, `${n} =`, { anchor: "start", cls: "m-t m-n" }));
    primes.forEach((p, i) => {
      const cx = cxOf(i);
      out.push(`<rect class="${isShared.has(i) ? "m-p" : "m-g"}" x="${n1(cx - pillW / 2)}" y="${n1(top)}" width="${n1(pillW)}" height="${CHIP_H}" rx="${CHIP_H / 2}"/>`);
      out.push(text(cx, top + 22, String(p), { cls: "m-t m-n" }));
      if (i < primes.length - 1) out.push(text(cx + step / 2, top + 22, "×", { cls: "m-t m-n" }));
    });
    rowY.push(top);
    y += CHIP_H;
  };
  drawRow(a, pa, sharedA);
  y += rowGap;
  drawRow(b, pb, sharedB);
  for (const [i, j] of pairs) {
    out.push(`<path class="m-ln" d="M${n1(cxOf(i))} ${n1(rowY[0] + CHIP_H + 3)}L${n1(cxOf(j))} ${n1(rowY[1] - (inline ? 3 : 25))}"/>`);
  }
  y += 14;
  const result = sharedPrimes.length
    ? `${sharedPrimes.join(" × ")} = ${gcf}`
    : tr(lang, "No shared primes", "Ningún primo compartido");
  const head = sharedPrimes.length ? tr(lang, "Shared primes:", "Primos compartidos:") : "";
  const lines = (textW(`${head} ${result}`, 16) > W - 2 * PAD - 16 ? [head, result] : [`${head} ${result}`.trim()]).filter(Boolean);
  lines.push(tr(lang, `Both ways: ${GCF} = ${gcf}`, `De las dos maneras: ${GCF} = ${gcf}`));
  const boxH = 14 + lines.length * 24;
  out.push(`<rect class="m-a" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="${boxH}" rx="${RADIUS}"/>`);
  lines.forEach((line, k) => out.push(text(W / 2, y + 26 + k * 24, line, { cls: "m-t m-n" })));
  y += boxH + 8;

  const desc = tr(
    lang,
    `Two ways to find the GCF of ${a} and ${b}. Way 1, list the factors. Factors of ${a}: ${fa.join(", ")}. Factors of ${b}: ${fb.join(", ")}. Shared factors: ${sharedList.join(", ")}. The greatest is ${gcf}. Way 2, prime factors: ${a} = ${pa.join(" × ")} and ${b} = ${pb.join(" × ")}. ${sharedPrimes.length ? `Shared primes: ${sharedPrimes.join(", ")}. ${result}.` : "They share no prime, so the GCF is 1."} Both ways give a GCF of ${gcf}.`,
    `Dos maneras de hallar el MCD de ${a} y ${b}. Manera 1, la lista de factores. Factores de ${a}: ${fa.join(", ")}. Factores de ${b}: ${fb.join(", ")}. Factores compartidos: ${sharedList.join(", ")}. El mayor es ${gcf}. Manera 2, factores primos: ${a} = ${pa.join(" × ")} y ${b} = ${pb.join(" × ")}. ${sharedPrimes.length ? `Primos compartidos: ${sharedPrimes.join(", ")}. ${result}.` : "No comparten ningún primo, así que el MCD es 1."} Las dos maneras dan un MCD de ${gcf}.`,
  );
  return { h: y, body: out.join(""), desc };
}
