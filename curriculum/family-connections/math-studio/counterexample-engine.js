// Exact, local polynomial comparison for the Family Math Studio.
// Supports one-letter variables, +, -, *, / by nonzero constants, powers 0–3,
// parentheses, and implicit multiplication such as 3x or 2(x + 1).
const gcd = (a, b) => b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b);
const rational = (n, d = 1n) => {
  if (d === 0n) throw new Error('Division by zero.');
  const sign = d < 0n ? -1n : 1n;
  const g = gcd(n, d) || 1n;
  return { n: sign * n / g, d: sign * d / g };
};
const addR = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const mulR = (a, b) => rational(a.n * b.n, a.d * b.d);
const divR = (a, b) => rational(a.n * b.d, a.d * b.n);
const negR = (a) => ({ n: -a.n, d: a.d });
const ZERO = rational(0n);
const ONE = rational(1n);

const clean = (p) => new Map([...p].filter(([, c]) => c.n !== 0n));
const constant = (c) => new Map([['', c]]);
const plus = (a, b) => {
  const out = new Map(a);
  for (const [m, c] of b) out.set(m, addR(out.get(m) || ZERO, c));
  return clean(out);
};
const scale = (p, c) => clean(new Map([...p].map(([m, x]) => [m, mulR(x, c)])));
const monomialProduct = (a, b) => {
  const powers = new Map();
  for (const m of [a, b]) for (const part of m.split('|').filter(Boolean)) {
    const [v, n] = part.split('^');
    powers.set(v, (powers.get(v) || 0) + Number(n || 1));
  }
  return [...powers].sort(([x], [y]) => x.localeCompare(y)).map(([v, n]) => `${v}^${n}`).join('|');
};
const times = (a, b) => {
  const out = new Map();
  for (const [ma, ca] of a) for (const [mb, cb] of b) {
    const m = monomialProduct(ma, mb);
    out.set(m, addR(out.get(m) || ZERO, mulR(ca, cb)));
  }
  return clean(out);
};

function tokenize(input) {
  const raw = input.replace(/[×·]/g, '*').replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!raw || raw.length > 160) throw new Error('Enter an expression with up to 160 characters.');
  const tokens = [];
  for (let i = 0; i < raw.length;) {
    const rest = raw.slice(i);
    const number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
    const word = rest.match(/^[a-z]+/i);
    const variable = word?.[0].length === 1 ? word : null;
    if (word && !variable) throw new Error('Use one-letter variable names, such as x or n.');
    if (number) { tokens.push({ type: 'number', value: number[0] }); i += number[0].length; }
    else if (variable) { tokens.push({ type: 'variable', value: variable[0].toLowerCase() }); i++; }
    else if ('+-*/^()'.includes(raw[i])) { tokens.push({ type: raw[i], value: raw[i++] }); }
    else throw new Error(`I can’t read “${raw[i]}”. Use numbers, one-letter variables, and + − × ÷ ( ) ^.`);
  }
  const out = [];
  for (const token of tokens) {
    const prev = out.at(-1);
    if (prev && (prev.type === 'number' || prev.type === 'variable' || prev.type === ')') && (token.type === 'variable' || token.type === '(')) out.push({ type: '*', value: '*' });
    out.push(token);
  }
  return out;
}

export function normalizePolynomial(expression) {
  const tokens = tokenize(expression);
  let i = 0;
  const peek = () => tokens[i]?.type;
  const take = () => tokens[i++];
  const primary = () => {
    const token = take();
    if (!token) throw new Error('Finish the expression.');
    if (token.type === 'number') {
      const [whole, decimal = ''] = token.value.split('.');
      const den = 10n ** BigInt(decimal.length);
      return constant(rational(BigInt((whole || '0') + decimal), den));
    }
    if (token.type === 'variable') return new Map([[`${token.value}^1`, ONE]]);
    if (token.type === '(') {
      const value = sum();
      if (take()?.type !== ')') throw new Error('Add a closing parenthesis.');
      return value;
    }
    throw new Error('Add a number, variable, or parenthesized expression.');
  };
  const power = () => {
    let value = primary();
    if (peek() === '^') {
      take();
      let sign = 1;
      if (peek() === '-') { take(); sign = -1; }
      const exponent = take();
      if (sign < 0 || exponent?.type !== 'number' || !/^\d+$/.test(exponent.value) || Number(exponent.value) > 3) throw new Error('Use a whole-number exponent from 0 to 3.');
      const n = Number(exponent.value);
      if (n === 0) return constant(ONE);
      const original = value;
      for (let k = 1; k < n; k++) value = times(value, original);
    }
    return value;
  };
  const unary = () => peek() === '-' ? (take(), scale(unary(), negR(ONE))) : peek() === '+' ? (take(), unary()) : power();
  const product = () => {
    let value = unary();
    while (peek() === '*' || peek() === '/') {
      const op = take().type;
      const rhs = unary();
      if (op === '*') value = times(value, rhs);
      else {
        const divisor = rhs.get('');
        if (rhs.size !== 1 || !divisor || divisor.n === 0n) throw new Error('Divide only by a nonzero number.');
        value = scale(value, divR(ONE, divisor));
      }
    }
    return value;
  };
  const sum = () => {
    let value = product();
    while (peek() === '+' || peek() === '-') {
      const op = take().type;
      const rhs = product();
      value = plus(value, op === '-' ? scale(rhs, negR(ONE)) : rhs);
    }
    return value;
  };
  const result = sum();
  if (i !== tokens.length) throw new Error('Check the operators and parentheses.');
  if ([...result.keys()].some((m) => m.split('|').some((part) => Number(part.split('^')[1]) > 3))) throw new Error('Keep each variable’s exponent at 3 or less.');
  return result;
}

const equal = (a, b) => a.size === b.size && [...a].every(([m, c]) => b.has(m) && c.n === b.get(m).n && c.d === b.get(m).d);
const evaluate = (poly, variable, value) => {
  let total = 0;
  for (const [monomial, coefficient] of poly) {
    let term = Number(coefficient.n) / Number(coefficient.d);
    for (const part of monomial.split('|').filter(Boolean)) {
      const [name, power] = part.split('^');
      if (name !== variable) throw new Error('Use the same variable in both expressions.');
      term *= value ** Number(power);
    }
    total += term;
  }
  return total;
};

export function compareExpressions(student, target) {
  const left = normalizePolynomial(student);
  const right = normalizePolynomial(target);
  const vars = new Set([...left.keys(), ...right.keys()].flatMap((m) => m.split('|').filter(Boolean).map((part) => part.split('^')[0])));
  if (vars.size > 1) throw new Error('Use one variable in each pair of expressions.');
  const variable = [...vars][0] || 'x';
  if (equal(left, right)) return { equivalent: true, variable };
  for (const value of [-3, -2, -1, 0, 1, 2, 3, 4]) {
    const a = evaluate(left, variable, value);
    const b = evaluate(right, variable, value);
    if (Math.abs(a - b) > 1e-9) return { equivalent: false, variable, value, studentValue: a, targetValue: b };
  }
  // Distinct polynomials of degree at most three cannot agree at eight distinct inputs.
  throw new Error('The expressions could not be compared. Check the variable and try again.');
}

/** Check a sequence of equivalent-expression steps, stopping at the first break. */
export function checkExpressionSteps(input) {
  if (typeof input !== 'string' || input.length > 1200) throw new Error('Enter up to 1,200 characters of work.');
  const lines = input.split(/\r?\n/).map((line) => line.trim());
  if (lines.length < 2) throw new Error('Enter at least two lines of work.');
  if (lines.length > 12) throw new Error('Use up to 12 lines at a time.');
  if (lines.some((line) => !line)) throw new Error('Remove blank lines so each step can be checked.');
  normalizePolynomial(lines[0]);
  for (let i = 1; i < lines.length; i++) {
    const result = compareExpressions(lines[i - 1], lines[i]);
    if (!result.equivalent) {
      return {
        equivalent: false,
        line: i + 1,
        previousLine: lines[i - 1],
        currentLine: lines[i],
        variable: result.variable,
        value: result.value,
        previousValue: result.studentValue,
        currentValue: result.targetValue,
      };
    }
  }
  return { equivalent: true, checkedLines: lines.length };
}
