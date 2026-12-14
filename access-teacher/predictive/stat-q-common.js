// Shared helpers for the Statistical lab's question analyses (formatting, assumption entries, normality check).
// Pure; no DOM, storage or network.
import { ranks } from "./lab-stats.js";
import { shapiroWilk, skewKurtosis, smallNote } from "./stat-tests.js";

export const SEED = 20261213;
export const f = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
export const pText = (p) => (p < 0.001 ? "p < 0.001" : `p = ${f(p, 3)}`);
export const range = (ci, d = 2) => (ci ? `${f(ci[0], d)} to ${f(ci[1], d)}` : "not available");
export const unitOf = (measure) => (measure === "level" ? "levels" : "scale points");
export const A = (name, status, text) => ({ name, status, text });
export const NOT_CAUSE =
  "It does not show why scores changed or differ (teaching, maturation, test conditions, who was tested and measurement error all feed in), and it says nothing about any one student. MSTAR is never predicted here.";
export const SMALL = (n) => smallNote(n);
export const evidence = (p) =>
  p < 0.05
    ? "unusual enough that chance alone is a weak explanation"
    : "not unusual enough to rule out chance";

export const normalityCheck = (values, label) => {
  const sw = shapiroWilk(values);
  const sk = skewKurtosis(values);
  if (!sw.ok)
    return { pass: false, a: A(`Bell-shaped ${label}`, "caution", `Not checked: ${sw.reason}`) };
  const tail = sk.skew == null ? "" : ` Skew ${f(sk.skew)}, excess kurtosis ${f(sk.kurt)}.`;
  const pass = sw.p >= 0.05;
  const small =
    values.length < 8
      ? " With fewer than 8 values this check has little power, so a pass is weak reassurance."
      : "";
  return {
    pass: pass && values.length >= 8,
    a: A(
      `Bell-shaped ${label}`,
      pass && !small ? "pass" : "caution",
      `Shapiro-Wilk W = ${f(sw.W, 3)}, ${pText(sw.p)}.${tail}${small}`,
    ),
  };
};

export const signRank = (d) => {
  const nz = d.filter((v) => v !== 0);
  if (!nz.length) return NaN;
  const r = ranks(nz.map(Math.abs));
  const plus = nz.reduce((s, v, i) => s + (v > 0 ? r[i] : 0), 0);
  const tot = (nz.length * (nz.length + 1)) / 2;
  return (2 * plus - tot) / tot;
};
export const meanOf = (v) => v.reduce((s, x) => s + x, 0) / v.length;
export const rbTwo = (rows) => {
  const a = rows.filter((r) => r.g === 0).map((r) => r.v);
  const b = rows.filter((r) => r.g === 1).map((r) => r.v);
  if (!a.length || !b.length) return NaN;
  return (
    (a.reduce((s, x) => s + b.reduce((t, y) => t + (x > y ? 1 : x === y ? 0.5 : 0), 0), 0) * 2) /
      (a.length * b.length) -
    1
  );
};
