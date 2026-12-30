// Proves one arithmetic fact such as "3/4 / (1/8) = 6" or "-7 < -5" with a small parser (no eval).
const FN = {
  sqrt: ([a]) => Math.sqrt(a),
  abs: ([a]) => Math.abs(a),
  min: (v) => Math.min(...v),
  max: (v) => Math.max(...v),
  mean: (v) => v.reduce((a, b) => a + b, 0) / v.length,
  median: (v) => {
    const s = [...v].sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  },
  gcd: (v) =>
    v.reduce((a, b) => {
      while (b) [a, b] = [b, a % b];
      return Math.abs(a);
    }),
  lcm: (v) => v.reduce((a, b) => Math.abs(a * b) / FN.gcd([a, b])),
};

export function value(source) {
  const tokens =
    String(source)
      .replace(/−/g, "-")
      .match(/\d+(?:\.\d+)?|\.\d+|[a-z]+|\S/g) || [];
  let i = 0;
  const take = (t) => (tokens[i] === t ? (i++, true) : false);
  const need = (t) => {
    if (!take(t)) throw new Error(`expected "${t}"`);
  };
  const sum = () => {
    let v = product();
    for (;;) {
      if (take("+")) v += product();
      else if (take("-")) v -= product();
      else return v;
    }
  };
  const product = () => {
    let v = unary();
    for (;;) {
      if (take("*")) v *= unary();
      else if (take("/")) v /= unary();
      else return v;
    }
  };
  const unary = () => (take("-") ? -unary() : power());
  const power = () => {
    const b = atom();
    return take("^") ? b ** unary() : b;
  };
  const atom = () => {
    const t = tokens[i++];
    if (t === "(") {
      const v = sum();
      need(")");
      return v;
    }
    if (/^[\d.]/.test(t || "")) return Number(t);
    if (Object.hasOwn(FN, t || "")) {
      need("(");
      const v = [sum()];
      while (take(",")) v.push(sum());
      need(")");
      return FN[t](v);
    }
    throw new Error(`cannot read "${t ?? "end"}"`);
  };
  const v = sum();
  if (i < tokens.length) throw new Error(`cannot read "${tokens[i]}"`);
  if (!Number.isFinite(v)) throw new Error("is not a number");
  return v;
}

/** null when the fact is true, otherwise why not. */
export function proves(fact) {
  const m = String(fact).match(/^([^=<>]+)([=<>])([^=<>]+)$/);
  if (!m) return "needs exactly one =, < or >";
  try {
    const a = value(m[1]),
      b = value(m[3]);
    const same = Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    const ok = m[2] === "=" ? same : !same && (m[2] === "<" ? a < b : a > b);
    return ok ? null : `is false (${a} and ${b})`;
  } catch (e) {
    return e.message;
  }
}
