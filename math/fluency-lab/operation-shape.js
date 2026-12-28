// What a picture or worked card may assume about a problem. It is drawn only when the whole problem is one operation
// on two numbers and, for whole numbers, that operation gives the graded answer. Otherwise the caller shows its
// general card. Matching a piece of a longer problem is how 39 − 9 × 4 came to be explained as 9 × 4 = 36.
const STATED = {
  add: "+",
  sub: "-",
  mul: "×",
  div: "÷",
  Addition: "+",
  Subtraction: "-",
  Multiplication: "×",
  Division: "÷",
};
const APPLY = { "+": (a, b) => a + b, "-": (a, b) => a - b, "×": (a, b) => a * b };

const textOf = (item) =>
  String(item?.expr || item?.question || "")
    .replaceAll(",", "")
    .replaceAll("−", "-")
    .trim();
const bare = (text) =>
  text
    .replace(/^what is\s+/i, "")
    .replace(/\s*=\s*[?□]\s*$/, "")
    .replace(/\s*\?$/, "")
    .trim();
const opName = (symbol) => (symbol === "*" ? "×" : symbol);

function keyOf(item) {
  const text = String(item?.answers?.[0] ?? item?.displayAnswer ?? "")
    .replaceAll(",", "")
    .replaceAll("−", "-")
    .trim();
  return /^-?\d+$/.test(text) ? Number(text) : null;
}

function givesKey(item, a, op, b) {
  const key = keyOf(item);
  if (key === null) return false;
  if (op !== "÷") return APPLY[op](a, b) === key;
  if (!b) return false;
  if (a % b === 0) return a / b === key;
  // With something left over, the key is the quotient or the remainder, and the problem says which.
  return /remainder|quotient/i.test(textOf(item)) && (key === Math.floor(a / b) || key === a % b);
}

// { a, op, b } for a whole-number problem, or null. `signed` also accepts negative numbers.
export function wholeOperation(item, { signed = false } = {}) {
  const number = signed ? "\\(?(-?\\d+)\\)?" : "(\\d+)";
  const whole = bare(textOf(item)).match(new RegExp(`^${number}\\s*([+\\-×*÷])\\s*${number}$`));
  let a;
  let op;
  let b;
  if (whole) {
    [a, op, b] = [Number(whole[1]), opName(whole[2]), Number(whole[3])];
  } else {
    // A story names its operation through the skill, and must hold exactly two whole numbers.
    op = STATED[item?.skill?.op] || STATED[item?.skill?.strand];
    const numbers = textOf(item).match(/\d+(?:\.\d+)?/g) || [];
    if (!op || numbers.length !== 2 || numbers.some((n) => n.includes("."))) return null;
    [a, b] = numbers.map(Number);
  }
  return givesKey(item, a, op, b) ? { a, op, b } : null;
}

// { a, b, op, c, d } when the whole problem is two positive fractions, or a fraction and a whole number (no d).
export function wholeFraction(item) {
  const match = bare(textOf(item)).match(/^(\d+)\/(\d+)\s*([+\-×*÷])\s*(\d+)(?:\/(\d+))?$/);
  if (!match) return null;
  const [a, b, c] = [match[1], match[2], match[4]].map(Number);
  const d = match[5] === undefined ? undefined : Number(match[5]);
  if (!b || d === 0) return null;
  return { a, b, op: opName(match[3]), c, d };
}

// { coeff, constant, rightTotal } for ax + b = c in the range the balance widget can draw, or null.
export function balanceEquation(item) {
  const match = textOf(item).match(/^(\d*)x\s*\+\s*(\d+)\s*=\s*(\d+)(?!\d|\.\d|\s*[x/+-])/);
  if (!match) return null;
  const [coeff, constant, rightTotal] = [Number(match[1] || 1), Number(match[2]), Number(match[3])];
  const drawable = coeff >= 1 && coeff <= 10 && constant <= 25 && rightTotal <= 60;
  return drawable && rightTotal > constant && (rightTotal - constant) % coeff === 0
    ? { coeff, constant, rightTotal }
    : null;
}
