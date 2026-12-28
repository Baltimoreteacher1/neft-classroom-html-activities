// Questions for the games: any skill from the practice bank, with wrong choices that come from real slips
// (wrong operation, a place-value slip, a flipped fraction), each one proved wrong by the bank's own checker.
import { ALL_SKILLS, generateProblem, getSkill, validateAnswer } from "../../problem-bank.js";
import { choicesEs, questionEs } from "../../question-es.js";
import { L, fractionText, minus, shuffled } from "../kit.js";

const num = (text) => Number(String(text).replaceAll("−", "-").replaceAll(",", "").trim());
const places = (text) => (String(text).split(".")[1] || "").length;
const show = (value, digits) => minus(digits ? String(Number(value.toFixed(digits))) : String(Math.round(value)));

function numberSlips(item, grade) {
  const answer = num(item.displayAnswer);
  if (!Number.isFinite(answer)) return [];
  const digits = places(item.displayAnswer);
  const unit = digits ? 10 ** -digits : 1;
  const out = [];
  const pair = String(item.question).replaceAll("−", "-").match(/^\(?(-?[\d,.]+)\)?\s*([+×÷-])\s*\(?(-?[\d,.]+)\)?\s*=/);
  if (pair) {
    const [a, op, b] = [num(pair[1]), pair[2], num(pair[3])];
    if (op === "+") out.push(a - b, answer - 10, answer + 10);
    if (op === "-") out.push(a + b, answer + 10, answer - 10);
    if (op === "×") out.push(a * (b + 1), a * (b - 1), a + b);
    if (op === "÷") out.push(answer + 1, answer - 1, answer * 10);
  }
  if (digits) out.push(answer * 10, answer / 10);
  if (grade >= 6 && answer) out.push(-answer);
  out.push(answer + unit, answer - unit, answer + 2 * unit, answer - 2 * unit, answer - 3 * unit);
  if (Math.abs(answer) >= 20) out.push(answer + 10 * unit, answer - 10 * unit);
  return out
    .filter((v) => Number.isFinite(v) && (grade >= 6 || v >= 0))
    .map((v) => show(v, v === answer * 10 ? Math.max(0, digits - 1) : digits + (v === answer / 10 ? 1 : 0)));
}
function fractionSlips(text) {
  const m = String(text).replaceAll("−", "-").match(/^(-?)(?:(\d+) )?(\d+)(?:\/(\d+))?$/);
  if (!m) return [];
  const d = m[4] ? Number(m[4]) : 1;
  const n = (m[4] ? Number(m[3]) + Number(m[2] || 0) * d : Number(m[3])) * (m[1] ? -1 : 1);
  // An improper-fraction answer gets improper-fraction choices, so the form never gives it away.
  const form = m[4] && !m[2] && Math.abs(n) > d ? (a, b) => `${a < 0 ? "−" : ""}${Math.abs(a)}/${b}` : fractionText;
  const tries = d === 1 ? [[n + 1, 1], [2 * n + 1, 2], [n - 1, 1], [1, Math.abs(n) + 1], [n + 2, 1], [n - 2, 1]] : [[n + 1, d], [n - 1, d], [d, Math.abs(n)], [n, d + 1], [2 * n, d], [n + d, d], [2 * n + 1, 2 * d], [2 * n - 1, 2 * d], [n - d, d]];
  return tries.filter(([a, b]) => b > 0 && (n < 0 || a > 0)).map(([a, b]) => form(a, b));
}
function timeSlips(text) {
  const m = String(text).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return [];
  const clock = (total) => {
    const t = (total + 720) % 720;
    return `${Math.floor(t / 60) || 12}:${String(t % 60).padStart(2, "0")}`;
  };
  const at = (Number(m[1]) % 12) * 60 + Number(m[2]);
  return [at + 60, at - 60, at + 10, at - 10].map(clock);
}
function pointSlips(text) {
  const m = String(text).replaceAll("−", "-").match(/^\((-?[\d.]+), (-?[\d.]+)\)$/);
  if (!m) return [];
  const [x, y] = [Number(m[1]), Number(m[2])];
  const p = (a, b) => `(${minus(a || 0)}, ${minus(b || 0)})`;
  return [p(y, x), p(-x, y), p(x, -y), p(x + 1, y), p(x, y + 1)];
}
// Changes one number, sign or symbol in an expression, inequality or ordered list.
function shapeSlips(item) {
  const text = item.displayAnswer;
  if (item.kind === "order") {
    const parts = text.split(", ");
    const swap = (i, j) => { const c = [...parts]; [c[i], c[j]] = [c[j], c[i]]; return c.join(", "); };
    return parts.length < 3 ? [] : [swap(0, 1), swap(1, 2), [...parts].reverse().join(", ")];
  }
  if (item.kind === "inequality") {
    const flip = { "≥": ["≤", ">", "<"], "≤": ["≥", "<", ">"], ">": ["<", "≥", "≤"], "<": [">", "≤", "≥"] };
    const sign = text.match(/[≥≤<>]/)?.[0];
    return sign ? flip[sign].map((s) => text.replace(sign, s)) : [];
  }
  const numbers = [...text.matchAll(/\d+/g)];
  const bump = (at, by) => { const m = numbers.at(at); const v = Number(m[0]) + by; return v > 1 ? text.slice(0, m.index) + v + text.slice(m.index + m[0].length) : ""; };
  return numbers.length ? [bump(-1, 1), bump(0, 1), bump(-1, -1), bump(0, 2)].filter(Boolean) : [];
}

const safeWrong = (item, text) => {
  try {
    return text && !validateAnswer(text, item) && !validateAnswer(String(text).replaceAll("−", "-"), item);
  } catch {
    return false;
  }
};

const formOf = (text) => (/\d \d+\/\d+/.test(text) ? "mixed" : text.includes("/") ? "fraction" : "plain");
export function valueOf(text) {
  const m = String(text).replaceAll("−", "-").replaceAll(",", "").match(/^(-?)(?:(\d+) )?(\d+(?:\.\d+)?)(?:\/(\d+))?$/);
  return m ? (m[1] ? -1 : 1) * (Number(m[2] || 0) + Number(m[3]) / Number(m[4] || 1)) : null;
}
// Picks wrong numbers from both sides of the answer, so "take the smallest" never works, and keeps at least
// one in the answer's own form, so a lone fraction or mixed number never points at itself.
function fair(right, wrong, need, rng) {
  const at = valueOf(right);
  if (at === null || wrong.some((w) => valueOf(w) === null)) return wrong.slice(0, need);
  const below = wrong.filter((w) => valueOf(w) < at);
  const above = wrong.filter((w) => valueOf(w) >= at);
  const low = Math.max(need - above.length, Math.min(below.length, Math.floor(rng() * (need + 1))));
  const out = [...below.slice(0, low), ...above.slice(0, need - low)];
  const form = formOf(right);
  if (!out.some((w) => formOf(w) === form)) {
    const spare = wrong.filter((w) => formOf(w) === form && !out.includes(w));
    const match = spare.find((w) => out.some((o) => valueOf(o) < at === valueOf(w) < at)) ?? spare[0];
    if (match !== undefined) {
      const slot = out.findIndex((o) => valueOf(o) < at === valueOf(match) < at);
      out[slot < 0 ? out.length - 1 : slot] = match;
    }
  }
  return out;
}

// Up to `count` choices with exactly one right answer, or null when the item cannot give fair wrong ones.
export function choicesFor(item, grade, rng = Math.random, count = 3) {
  const right = minus(item.displayAnswer);
  const pool = item.choices
    ? shuffled(item.choices, rng)
    : item.kind === "number"
      ? numberSlips(item, grade)
      : item.kind === "fraction"
        ? fractionSlips(item.displayAnswer)
        : ["order", "inequality", "expression"].includes(item.kind)
          ? shapeSlips(item)
          : [...timeSlips(item.displayAnswer), ...pointSlips(item.displayAnswer), ...fractionSlips(item.displayAnswer)];
  const wrong = [];
  for (const text of pool.map(minus)) if (text !== right && !wrong.includes(text) && safeWrong(item, text)) wrong.push(text);
  if (!wrong.length || (!item.choices && wrong.length < count - 1)) return null;
  // Symbols and yes/no read best in the order the bank gives them.
  const keep = [right, ...(item.choices ? wrong.slice(0, count - 1) : fair(right, wrong, count - 1, rng))];
  const order = item.choices ? item.choices.map(minus).filter((c) => keep.includes(c)) : shuffled(keep, rng);
  const spanish = item.choices ? choicesEs(item) : null;
  return order.map((text) => {
    const at = item.choices ? item.choices.map(minus).indexOf(text) : -1;
    return { text: spanish && at > -1 ? L(text, spanish[at]) : L(text, text), right: text === right };
  });
}

// Kindergarten counting items show dots; the picture carries the question, so it travels with it.
function pictureOf(item) {
  const m = item.model;
  if (m?.type === "dotpattern") return { dots: m.dots };
  if (m?.type === "counters" && m.kind === "countSet") return { count: m.shown };
  return null;
}

export function askFrom(skill, rng = Math.random) {
  for (let i = 0; i < 24; i += 1) {
    const item = generateProblem(skill, rng);
    const choices = choicesFor(item, skill.grade, rng);
    if (!choices) continue;
    return { skill, item, choices, picture: pictureOf(item), text: L(minus(item.question), minus(questionEs(item) || item.question)), unit: item.unit || "" };
  }
  return null;
}
export const checkTyped = (value, item) => validateAnswer(value, item);
export const skillOf = (grade, id) => ALL_SKILLS.find((s) => s.grade === grade && s.id === id) || null;
export const skillsIn = (grade) => ALL_SKILLS.filter((s) => s.grade === grade);

// Deals questions for one game. A missed question comes back a few turns later with fresh numbers from the same
// skill, so the game ends with the learner getting it.
export function createDeck({ grade, skills, rng = Math.random, ask = askFrom }) {
  const pool = (skills?.length ? skills : skillsIn(grade)).map((s) => (s.config ? s : getSkill(s.grade, s.id)));
  const comeback = [];
  const seen = [];
  let turn = 0;
  let order = shuffled(pool, rng);
  return {
    next() {
      turn += 1;
      const due = comeback.findIndex((c) => c.at <= turn);
      const back = due > -1 ? comeback.splice(due, 1)[0] : null;
      for (let i = 0; i < 40; i += 1) {
        if (!order.length) order = shuffled(pool, rng);
        const q = ask(back ? back.skill : order.pop(), rng);
        if (!q || (seen.includes(q.item.question) && i < 30)) continue;
        seen.push(q.item.question);
        if (seen.length > 12) seen.shift();
        return { ...q, comeback: Boolean(back) };
      }
      throw new Error("No question could be made for this practice choice");
    },
    missed(q) {
      if (!comeback.some((c) => c.skill === q.skill)) comeback.push({ skill: q.skill, at: turn + 3 });
    },
    get waiting() { return comeback.length; },
  };
}
