// The pictures and tips beside a Unit 4 question must not print its answer before it is solved.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = (slug) =>
  readFileSync(new URL(`../math/unit-4/${slug}/index.html`, import.meta.url), "utf8");
const between = (html, from, to) => {
  const start = html.indexOf(from);
  const end = html.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `found ${from}`);
  return html.slice(start, end);
};
const words = (svg) => svg.replace(/<text x="10" y="16".*?<\/text>/s, "").replace(/<[^>]*>/g, " ");
const has = (text, n) =>
  new RegExp(`(?<![\\d.,])${String(n).replace(".", "\\.")}(?![\\d%]|[.,]\\d)`).test(text);

test("4-4 tape models hide block values and the total until solved", () => {
  const src = between(page("4-4-practice-studio"), "const T1_MODELS", "function renderT1()");
  const { T1_MODELS, renderTapeSvg, tapeHint } = new Function(
    `${src}; return { T1_MODELS, renderTapeSvg, tapeHint };`,
  )();
  assert.equal(T1_MODELS.length, 8);
  for (const m of T1_MODELS) {
    const before = words(renderTapeSvg(m, false)) + tapeHint(m, false);
    assert.ok(!has(before, m.targetAnswer), `${m.id} shows ${m.targetAnswer}: ${before}`);
    assert.ok(
      has(words(renderTapeSvg(m, true)), m.targetAnswer),
      `${m.id} shows its answer once solved`,
    );
  }
});

test("4-3 challenge pictures and tips hide every accepted answer until solved", () => {
  const src = between(
    page("4-3-practice-studio-challenging"),
    "const T1_PROBLEMS",
    "function renderT1()",
  );
  const { T1_PROBLEMS, t1Picture } = new Function(`${src}; return { T1_PROBLEMS, t1Picture };`)();
  assert.equal(T1_PROBLEMS.length, 8);
  for (const p of T1_PROBLEMS) {
    const before = `${words(t1Picture(p, false))} ${p.start}`;
    for (const a of p.acceptable) assert.ok(!has(before, a), `${p.id} shows ${a}: ${before}`);
    assert.ok(!/[{}]/.test(t1Picture(p, true) + t1Picture(p, false)), `${p.id} leaves no markers`);
  }
});

test("4-2 meter waits at 0 until the task is solved", () => {
  const html = page("4-2-practice-studio");
  assert.match(html, /setT1Value\(state\.solved1\[task\.id\] \? task\.val : 0\)/);
  assert.doesNotMatch(html, /sliderVal \|\| 50/);
});
