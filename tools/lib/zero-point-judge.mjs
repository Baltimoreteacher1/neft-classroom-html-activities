// Exact-fraction judge for the statements tools/lib/zero-point-solver.mjs writes. It shares no code with the museum.
const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a);
const fr = (n, d = 1n) => {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return [n / g, d / g];
};
export function evaluate(src) {
  const t = src.match(/\d+\.\d+|\d+|Abs|[-+*/()]/g);
  if (t.join("") !== src.replace(/\s/g, "")) throw new Error(`cannot read ${src}`);
  let i = 0;
  const sum = () => {
    let a = product();
    while (t[i] === "+" || t[i] === "-") {
      const s = t[i++] === "+" ? 1n : -1n;
      const b = product();
      a = fr(a[0] * b[1] + s * b[0] * a[1], a[1] * b[1]);
    }
    return a;
  };
  const product = () => {
    let a = unary();
    while (t[i] === "*" || t[i] === "/") {
      const times = t[i++] === "*";
      const b = unary();
      a = times ? fr(a[0] * b[0], a[1] * b[1]) : fr(a[0] * b[1], a[1] * b[0]);
    }
    return a;
  };
  const unary = () => {
    if (t[i] === "-") {
      i++;
      const a = unary();
      return [-a[0], a[1]];
    }
    const tok = t[i++];
    if (tok === "Abs") {
      const a = unary();
      return a[0] < 0n ? [-a[0], a[1]] : a;
    }
    if (tok === "(") {
      const a = sum();
      if (t[i++] !== ")") throw new Error(`unbalanced ${src}`);
      return a;
    }
    const [w, d = ""] = tok.split(".");
    return fr(BigInt(w + d), 10n ** BigInt(d.length));
  };
  const out = sum();
  if (i !== t.length) throw new Error(`left over in ${src}`);
  return out;
}
function holds({ a, op, b }) {
  const [x, y] = [evaluate(a), evaluate(b)];
  const d = x[0] * y[1] - y[0] * x[1];
  return { "==": d === 0n, "!=": d !== 0n, "<": d < 0n, ">": d > 0n }[op];
}
const one = (s) =>
  s.some ? s.some.some(judge) : s.every ? s.every.every(judge) === s.truth : holds(s) === s.truth;
export const judge = (s) => one(s);
