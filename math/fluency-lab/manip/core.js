// Shared helpers for the Grades 1-4 manipulative models. Pure: no DOM, no storage, no clock.
// A model is plain data in, plain data out, so the same model drives the SVG view, the page and the unit tests.
//
// Model contract (every *.model.js export follows it):
//   id, skills[level-1], levels, grades           identity and the Fluency Lab skill each level files evidence under
//   generate(rng, level) -> params                 a new problem from a seeded random source
//   init(params) -> state                          the starting manipulative state
//   act(params, state, action) -> state            one move ({type:"move",from,to} | {type:"slide",id,value} |
//                                                  {type:"toggle",id} | {type:"field",key,value} | {type:<action id>})
//   actions(params, state, t) -> [{id,label,disabled}]   buttons the view shows (keyboard and tap path)
//   scene(params, state, t) -> {w,h,items}         what to draw (zones, tokens, sliders, toggles, shapes)
//   prompt(params, t), fields(params, t)           the question and the answer boxes
//   solve(params) -> answer                        the correct answer object (used by the page's tests only)
//   check(params, state, answer, t) -> {ok, code, message}   marks an answer; a miss names the likely misconception
//   hints(params, t) -> [3 strings]                a hint ladder that never states the answer
//   explain(params, state, t) -> string            a text description of what the drawing shows right now
//   frame(params, t) -> {stem, bank}               the sentence frame for the explain step

// English formatter with the same {name} placeholder rule as ../i18n.js t(); the page passes the real t().
export const en = (text, vars = null) =>
  vars
    ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
    : text;

// Mulberry32: small, fast and identical in every browser and in Node, so a saved seed rebuilds the same problem.
export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// A typed answer as a whole number, or NaN. Accepts surrounding spaces only; "3.0", "3e0" and "" are refused.
export const wholeNumber = (value) => {
  const text = String(value ?? "").trim();
  return /^\d{1,7}$/.test(text) ? Number(text) : Number.NaN;
};

export const ok = () => ({ ok: true, code: null, message: "" });
export const miss = (code, message) => ({ ok: false, code, message });
// The answer box was empty or not a whole number.
export const unreadable = (t) =>
  miss("unreadable", t("Type a whole number in each answer box, then check."));

// Place value of a whole number.
export const digits = (n) => ({
  h: Math.floor(n / 100) % 10,
  t: Math.floor(n / 10) % 10,
  o: n % 10,
});

// Scene primitives ----------------------------------------------------------------------------------------------
export const zone = (id, x, y, w, h, label, extra = {}) => ({
  kind: "zone",
  id,
  x,
  y,
  w,
  h,
  label,
  ...extra,
});
export const token = (zoneId, x, y, extra = {}) => ({
  kind: "token",
  zone: zoneId,
  x,
  y,
  r: 13,
  shape: "circle",
  tone: "a",
  ...extra,
});
export const cell = (x, y, w, h, extra = {}) => ({ kind: "cell", x, y, w, h, ...extra });
export const label = (x, y, text, extra = {}) => ({
  kind: "text",
  x,
  y,
  text: String(text),
  size: 15,
  anchor: "middle",
  ...extra,
});
export const line = (x1, y1, x2, y2, extra = {}) => ({ kind: "line", x1, y1, x2, y2, ...extra });

// Lay out `count` tokens in a grid inside a box, row by row. Returns token primitives for one zone.
export function grid(zoneId, count, { x, y, cols, gap = 32, ...extra }) {
  return Array.from({ length: count }, (_, i) =>
    token(zoneId, x + (i % cols) * gap, y + Math.floor(i / cols) * gap, extra),
  );
}
