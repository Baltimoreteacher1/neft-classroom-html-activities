// Turns the LaTeX a MathLive <math-field> produces into the plain one-line text
// the Step Lab's reader (engine/core/step-diagnosis-engine.js) already
// understands: "3/4 ÷ 1/8", "2 1/2", "x^2", "3x + 6 = 18", "x ≥ 3".
//
// The answer checker is the single source of truth for what a line means. This
// module never evaluates anything; it only spells MathLive's output the way a
// student would have typed it, so grading, saved work and diagnosis see the same
// text whether the student used the math field or the plain input.
//
// Pure function, no DOM, no dependencies. Anything it cannot spell (a root, a
// Greek letter) is passed through with its backslash intact, so the checker
// rejects the line with its normal "symbol" message instead of guessing.

const REL = { "\\le": "≤", "\\leq": "≤", "\\ge": "≥", "\\geq": "≥", "\\ne": "≠", "\\neq": "≠" };
const BIN = { "\\times": "×", "\\cdot": "×", "\\div": "÷", "\\ast": "×" };
const DROP = new Set([
  "\\left",
  "\\right",
  "\\,",
  "\\;",
  "\\:",
  "\\!",
  "\\ ",
  "\\displaystyle",
  "\\textstyle",
  "\\lparen",
  "\\rparen",
]);
const FRAC = new Set(["\\frac", "\\dfrac", "\\tfrac"]);
const SPACED = new Set(["=", "<", ">", "≤", "≥", "≠", "×", "÷", "+", "-"]);

// --- LaTeX -> small tree ----------------------------------------------------
// Node: { t: "s", v } text | { t: "f", n: [...], d: [...] } fraction | { t: "p", e: [...] } power

function readGroup(src, at) {
  // src[at] === "{" -> returns [innerText, indexAfterClosingBrace]
  let depth = 0;
  for (let i = at; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return [src.slice(at + 1, i), i + 1];
  }
  return [src.slice(at + 1), src.length];
}

function readArg(src, at) {
  // One TeX argument: {...} or a single character (\frac12, x^2).
  let i = at;
  while (src[i] === " ") i++;
  if (src[i] === "{") return readGroup(src, i);
  return [src[i] ?? "", Math.min(src.length, i + 1)];
}

function parse(src) {
  const out = [];
  let i = 0;
  const text = (v) => {
    if (v) out.push({ t: "s", v });
  };
  while (i < src.length) {
    const c = src[i];
    if (c === "\\") {
      const m = /^\\([a-zA-Z]+|.)/.exec(src.slice(i));
      const cmd = m ? `\\${m[1]}` : "\\";
      i += cmd.length;
      if (FRAC.has(cmd)) {
        const [n, a] = readArg(src, i);
        const [d, b] = readArg(src, a);
        out.push({ t: "f", n: parse(n), d: parse(d) });
        i = b;
      } else if (DROP.has(cmd)) {
        if (cmd === "\\ ") text(" ");
      } else if (REL[cmd]) text(REL[cmd]);
      else if (BIN[cmd]) text(BIN[cmd]);
      else if (cmd === "\\placeholder") {
        // An empty box the student has not filled: contributes nothing.
        if (src[i] === "[") i = src.indexOf("]", i) + 1 || src.length;
        if (src[i] === "{") i = readGroup(src, i)[1];
      } else if (cmd === "\\%") text("%");
      else text(cmd); // unknown command: keep the backslash so the checker refuses it
    } else if (c === "^") {
      const [e, next] = readArg(src, i + 1);
      out.push({ t: "p", e: parse(e) });
      i = next;
    } else if (c === "{") {
      const [inner, next] = readGroup(src, i);
      out.push(...parse(inner));
      i = next;
    } else if (c === "}" || c === "~") {
      i++;
      if (c === "~") text(" ");
    } else {
      text(c === "−" ? "-" : c);
      i++;
    }
  }
  return out;
}

// --- tree -> checker text -----------------------------------------------------

function flat(nodes) {
  return render(nodes).replace(/\s+/g, " ").trim();
}

const isPlain = (s) => /^-?[0-9.]+$|^[a-zA-Z]$/.test(s);
const isInt = (s) => /^[0-9]+$/.test(s);

function render(nodes) {
  const parts = [];
  nodes.forEach((n, idx) => {
    if (n.t === "s") {
      parts.push(n.v);
      return;
    }
    if (n.t === "p") {
      const e = flat(n.e);
      parts.push(isPlain(e) ? `^${e}` : `^(${e})`);
      return;
    }
    const num = flat(n.n);
    const den = flat(n.d);
    const prev = parts.length ? parts[parts.length - 1] : "";
    // 2\frac{1}{2} is the mixed number "2 1/2" (the reader's own spelling).
    if (isInt(num) && isInt(den) && /[0-9]$/.test(prev) && !/[.]$/.test(prev)) {
      parts.push(` ${num}/${den}`);
      return;
    }
    const wrap = (s) => (isPlain(s) ? s : `(${s})`);
    const body = `${wrap(num)}/${wrap(den)}`;
    const before = lastSignificant(parts);
    const after = firstSignificant(nodes.slice(idx + 1));
    const safe = (ch) => ch === "" || "+-=<>≤≥≠÷(".includes(ch) || ch === ")";
    parts.push(safe(before) && safe(after) && before !== ")" && after !== "(" ? body : `(${body})`);
  });
  return tidy(parts.join(""));
}

function lastSignificant(parts) {
  const s = parts.join("").trimEnd();
  return s ? s[s.length - 1] : "";
}

function firstSignificant(nodes) {
  for (const n of nodes) {
    if (n.t === "s") {
      const s = n.v.trimStart();
      if (s) return s[0];
    } else return n.t === "p" ? "^" : "(";
  }
  return "";
}

// Space binary operators the way the lesson text shows them; keep a leading minus tight.
function tidy(s) {
  let out = "";
  for (const ch of s) {
    if (SPACED.has(ch)) {
      const operandBefore = /[0-9a-zA-Z)²]\s*$/.test(out);
      if (ch === "-" && !operandBefore) out += "-";
      else if (ch === "+" && !operandBefore) out += "+";
      else out = `${out.trimEnd()} ${ch} `;
    } else out += ch;
  }
  return out.replace(/ {2,}/g, " ").trim();
}

/** @param {string} latex  the value of mathField.getValue("latex") */
export function latexToLine(latex) {
  return flat(parse(String(latex ?? "")));
}
