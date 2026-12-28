/** Pictures for the Math Fluency Lab, as HTML strings. Every one is decorative: the words beside it say the same thing. */
import { lcm, mixed, rawResult, simplify, solve } from "./lab-math.js";

const range = (n) => Array.from({ length: n }, (_, i) => i);
const pct = (x) => `${+(x * 100).toFixed(4)}%`;

export function makeFrac(t) {
  const frac = (n, d) => {
    const top = String(n).replace(/^-/, "−");
    return `<span class="frac" role="img" aria-label="${n === "?" ? t.what : top} ${t.over} ${d}"><span>${top}</span><span>${d}</span></span>`;
  };
  const rich = (text) => text.replace(/\{(\?|\d+)\/(\d+)\}/g, (_, n, d) => frac(n, d));
  const value = (x) => {
    const { n, d } = simplify(x);
    return (n < 0 ? "−" : "") + (d === 1 ? Math.abs(n) : frac(Math.abs(n), d));
  };
  return { frac, rich, value };
}

/** Segments are [class, length in units, label], split across as many wholes as needed. */
export function bar(segments, den, wholes = 1) {
  const cells = range(wholes).map(() => "");
  let at = 0;
  for (const [cls, len, label = ""] of segments) {
    let left = len;
    let text = label && `<b>${label}</b>`;
    while (left > 0) {
      const w = Math.floor(at / den);
      const start = at - w * den;
      const take = Math.min(left, den - start);
      cells[w] += `<i class="${cls}" style="left:${pct(start / den)};width:${pct(take / den)}">${text}</i>`;
      text = "";
      at += take;
      left -= take;
    }
  }
  const ticks = range(den - 1).map((i) => `<u style="left:${pct((i + 1) / den)}"></u>`).join("");
  return `<div class="bar" aria-hidden="true" style="grid-template-columns:repeat(${wholes},1fr)">${cells
    .map((c) => `<div class="whole">${c}${ticks}</div>`)
    .join("")}</div>`;
}

export function area(a, b) {
  const [w, h] = [a, b].map((x) => Math.max(1, Math.ceil(x.n / x.d)));
  const S = 120;
  const [aw, bh] = [(a.n / a.d) * S, (b.n / b.d) * S];
  const lines = [
    ...range(w * a.d - 1).map((i) => `M${((i + 1) * S) / a.d} 0V${h * S}`),
    ...range(h * b.d - 1).map((i) => `M0 ${((i + 1) * S) / b.d}H${w * S}`),
  ].join("");
  const wholes = range(w * h)
    .map((i) => `<rect x="${(i % w) * S}" y="${Math.floor(i / w) * S}" width="${S}" height="${S}"/>`)
    .join("");
  return `<svg class="area" viewBox="-2 -2 ${w * S + 4} ${h * S + 4}" aria-hidden="true">
    <defs><pattern id="st" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#f2c15b"/><rect width="3" height="8" fill="#d89a22"/></pattern></defs>
    <rect width="${w * S}" height="${h * S}" fill="#fff"/><rect width="${aw}" height="${h * S}" fill="#a9dedb"/><rect width="${w * S}" height="${bh}" fill="url(#st)" opacity=".75"/>
    <rect width="${aw}" height="${bh}" fill="#1fa6a2"/><path d="${lines}" stroke="#17324d" stroke-opacity=".55" fill="none"/>
    <g fill="none" stroke="#17324d" stroke-width="3">${wholes}</g></svg>`;
}

/** Units split into groups, numbered while there is room. */
export function groupsBar(an, bn, d, wholes) {
  const full = Math.floor(an / bn);
  const groups = range(full).map((i) => [`g${i % 2}`, bn, full <= 12 ? i + 1 : ""]);
  if (an % bn) groups.push([`g${full % 2}`, an % bn]);
  return bar(groups, d, wholes);
}

/** `hold` keeps at least that many wholes on screen, so the scale stays put while a bar is pulled. */
export function model(a, op, b, t, hold = 1) {
  const { rich } = makeFrac(t);
  const labelled = (text, picture) => `<div><p class="bar-label">${rich(text)}</p>${picture}</div>`;
  if (op === "×") return labelled(t.area, area(a, b));
  const d = lcm(a.d, b.d);
  const [an, bn] = [(a.n * d) / a.d, (b.n * d) / b.d];
  const wholes = Math.max(hold, Math.ceil((op === "+" ? an + bn : Math.max(an, bn)) / d));
  const both = labelled(t.barIs(a, an, d), bar([["a", an]], d, wholes)) + labelled(t.barIs(b, bn, d), bar([["b", bn]], d, wholes));
  if (op === "+") return both + labelled(t.together, bar([["a", an], ["b", bn]], d, wholes));
  if (op === "−")
    return both + (an >= bn
      ? labelled(t.left, bar([["a", an - bn], ["gone", bn]], d, wholes))
      : labelled(t.under, bar([["gone", an], ["left", bn - an]], d, wholes)));
  if (!bn) return both;
  const full = Math.floor(an / bn);
  const extra = an - full * bn;
  return both + labelled(extra ? t.groupsPart(bn, d, full, extra) : t.groupsFull(bn, d, full), groupsBar(an, bn, d, wholes));
}

/** Rows of small squares: teal for the first amount, gold stripes for the second. */
export const chips = (n, cls) => `<div class="chips">${`<span class="key ${cls}"></span>`.repeat(n)}</div>`;
export const chipGroups = (a, b, k) =>
  `<div class="groups" aria-hidden="true">${`<div class="group">${chips(a, "a")}${chips(b, "b")}</div>`.repeat(k)}</div>`;

/** Number line with the operation drawn as jumps. a × b is a of b, so × starts from b. For ÷ the line shows the jumps, since the answer counts them. */
export function numberLine(a, op, b, t) {
  const { rich, value } = makeFrac(t);
  const from = op === "×" ? b : a;
  const [x, y] = [from.n / from.d, b.n / b.d];
  const ans = solve(a, op, b);
  const end = ans && op !== "÷" ? ans.n / ans.d : x;
  const lo = Math.min(0, Math.floor(end));
  const hi = Math.max(1, Math.ceil(Math.max(x, end)));
  const at = (v) => (v - lo) / (hi - lo);
  const W = 1000;
  const arc = (from, to, cls = "") => {
    const [p, q] = [at(from) * W, at(to) * W];
    return `<path class="${cls}" d="M${p} 100Q${(p + q) / 2} ${100 - Math.min(170, 60 + Math.abs(q - p) / 3)} ${q} 100"/>`;
  };
  let arcs = "";
  if (op === "+" || op === "−") arcs = y ? arc(x, end) : "";
  else if (op === "×") arcs = (x ? arc(0, x, "faint") : "") + (end ? arc(0, end) : "");
  else if (y) {
    const full = Math.floor((a.n * b.d) / (a.d * b.n));
    arcs = range(full).map((i) => arc(i * y, (i + 1) * y)).join("");
    if (full * y < x - 1e-9) arcs += arc(full * y, x, "faint");
  }
  const minor = op === "×" ? a.d * b.d : lcm(a.d, b.d);
  const ticks = (hi - lo) * minor <= 80 ? range((hi - lo) * minor + 1).map((i) => `<u style="left:${pct(i / ((hi - lo) * minor))}"></u>`).join("") : "";
  const wholes = range(hi - lo + 1)
    .map((i) => `<span class="n" style="left:${pct(i / (hi - lo))}">${lo + i < 0 ? `−${-(lo + i)}` : lo + i}</span>`)
    .join("");
  const mark = (v, cls, html) => `<span class="m ${cls}" style="left:${pct(at(v))}">${html}</span>`;
  const caption = { "+": t.lineAdd, "−": t.lineSub, "×": a.n >= a.d ? t.lineMulMore : t.lineMul, "÷": t.lineDiv }[op](a, b);
  const answer = ans && op !== "÷" ? mark(end, "ans", value(ans)) : "";
  const tail = op === "÷" && ans ? ` ${rich(mixed(rawResult(a, op, b)))}` : "";
  return `<div><p class="bar-label">${rich(caption)}${tail && ` <strong>${t.answer}:${tail}</strong>`}</p><div class="line" aria-hidden="true">
    <svg viewBox="0 0 ${W} 100" preserveAspectRatio="none">${arcs}</svg><div class="axis">${ticks}${wholes}${mark(x, "", rich(`{${from.n}/${from.d}}`))}${answer}</div></div></div>`;
}

/** Graph of a ratio table: every finished column is a point; the line appears when all are done. */
export function graph(points, max, done, [xName, yName], label, ghost) {
  const [L, T, W, H] = [46, 12, 300, 210];
  const nice = (m) => [1, 2, 5, 10, 20].find((s) => m / s <= 6) || 25;
  const [sx, sy] = max.map(nice);
  const [mx, my] = [Math.ceil(max[0] / sx) * sx, Math.ceil(max[1] / sy) * sy];
  const [px, py] = [(v) => L + (v / mx) * W, (v) => T + H - (v / my) * H];
  const grid =
    range(mx / sx + 1).map((i) => `<path d="M${px(i * sx)} ${T}v${H}"/><text x="${px(i * sx)}" y="${T + H + 20}" text-anchor="middle">${i * sx}</text>`).join("") +
    range(my / sy + 1).map((i) => `<path d="M${L} ${py(i * sy)}h${W}"/><text x="${L - 8}" y="${py(i * sy) + 5}" text-anchor="end">${i * sy}</text>`).join("");
  const last = points[points.length - 1];
  const ray = done ? `<path class="ray" d="M${px(0)} ${py(0)}L${px(last[0])} ${py(last[1])}"/>` : "";
  const now = ghost ? `<circle class="ghost" cx="${px(ghost[0])}" cy="${py(ghost[1])}" r="11"/>` : "";
  return `<svg class="graph" viewBox="0 0 360 272" role="img" aria-label="${label}"><g class="grid">${grid}</g>${ray}${now}${points
    .map(([x, y]) => `<circle cx="${px(x)}" cy="${py(y)}" r="7"/>`)
    .join("")}<text class="name" x="${L + W / 2}" y="266" text-anchor="middle">${xName}</text></svg><p class="y-name" aria-hidden="true">↑ ${yName}</p>`;
}
