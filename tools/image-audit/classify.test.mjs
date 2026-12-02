import assert from "node:assert/strict";
import { test } from "node:test";
import { altContainsText, classifyImage, keywordsFrom, visibleText } from "./classify.mjs";

const line = (t, c = 99, y = 0.1, x = 0.1) => ({ t, c, k: "LINE", y, x });
const base = { status: "audit", width: 400, height: 300, paths: ["a.png"], hash: "h".repeat(64) };
const find = (text = [], moderation = [], labels = []) => ({
  text: { items: text },
  moderation: { items: moderation },
  labels: { items: labels },
});
const ref = (alt, extra = {}) => ({
  page: "p.html",
  alt,
  role: null,
  ariaHidden: false,
  cls: "",
  inControl: false,
  controlHasText: false,
  figure: false,
  ...extra,
});

test("visible text keeps reading order and drops photo credits and weak lines", () => {
  const v = visibleText([
    line("Order Form", 99, 0.1),
    line("Total due", 99, 0.5),
    line("Getty Images", 99, 0.9),
    line("noise", 60, 0.3),
  ]);
  assert.equal(v.text, "Order Form Total due");
  assert.ok(v.meaningful);
});

test("a single short token is not meaningful text", () => {
  assert.equal(visibleText([line("5")]).meaningful, false);
  assert.equal(visibleText([line("Unit 2")]).meaningful, false);
});

test("alt containment ignores case, punctuation and order", () => {
  assert.ok(altContainsText("Poster: Family Math Studio, unit 2", "Unit 2 Family Math Studio"));
  assert.equal(altContainsText("A colorful poster", "Unit 2 Family Math Studio"), false);
});

test("empty alt on an image of text needs alt and is an exact fix only at 98%+", () => {
  const text = [
    line("Crossing the Atlantic October 1607", 99.5),
    line("A dark foul smelling place", 98.5, 0.3),
  ];
  const c = classifyImage({ ...base, refs: [ref("")] }, find(text));
  assert.equal(c.action, "needs-alt");
  assert.ok(c.codes.includes("alt-empty-with-text"));
  assert.ok(c.exactFix);
  const weak = classifyImage(
    { ...base, refs: [ref("")] },
    find([line("Crossing the Atlantic October 1607", 95)]),
  );
  assert.equal(weak.exactFix, false);
});

test("alt without the visible text is a mismatch; an alt that carries it is fine", () => {
  const text = [line("Order Form Oak City Middle School", 99)];
  assert.equal(
    classifyImage({ ...base, refs: [ref("A form")] }, find(text)).action,
    "alt-mismatch",
  );
  assert.equal(
    classifyImage({ ...base, refs: [ref("Order Form for Oak City Middle School")] }, find(text))
      .action,
    "ok",
  );
});

test("moderation outranks everything and an exact fix is refused when flagged", () => {
  const c = classifyImage(
    { ...base, refs: [ref("")] },
    find([line("Some long visible sentence here", 99)], [{ n: "Violence", parent: "", c: 71 }]),
  );
  assert.equal(c.action, "moderation-flag");
  assert.equal(c.exactFix, false);
});

test("decorative small image with empty alt is decorative-ok; large informative one needs alt", () => {
  assert.equal(
    classifyImage({ ...base, width: 64 + 40, height: 100, refs: [ref("")] }, find()).action,
    "decorative-ok",
  );
  assert.equal(
    classifyImage({ ...base, refs: [ref("", { ariaHidden: true })] }, find()).action,
    "decorative-ok",
  );
  const big = classifyImage(
    { ...base, refs: [ref("")] },
    find([], [], [{ n: "Bridge", c: 90, parents: [] }]),
  );
  assert.equal(big.action, "needs-alt");
  assert.deepEqual(big.keywords, ["Bridge"]);
});

test("a linked image with no alt and no link text needs a name", () => {
  const c = classifyImage(
    { ...base, width: 120, height: 120, refs: [ref("", { inControl: true })] },
    find(),
  );
  assert.equal(c.action, "needs-alt");
  assert.ok(c.codes.includes("functional-image-no-name"));
});

test("images no page references are unreferenced; skipped statuses stay skipped", () => {
  assert.equal(classifyImage({ ...base, refs: [] }, find()).action, "unreferenced");
  assert.equal(
    classifyImage({ ...base, status: "possible-photo", refs: [] }, null).action,
    "skipped-possible-photo",
  );
  assert.equal(classifyImage({ ...base, refs: [] }, null).action, "not-audited");
});

test("keywords drop generic labels when specific ones exist", () => {
  const kw = keywordsFrom([
    { n: "Person", c: 99 },
    { n: "Boat", c: 95 },
    { n: "River", c: 90 },
    { n: "Canoe", c: 80 },
    { n: "Art", c: 99 },
  ]);
  assert.deepEqual(kw, ["Boat", "River", "Canoe"]);
});
