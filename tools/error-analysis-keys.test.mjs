// Find-the-mistake items: the keyed step must be a step that is really wrong.
// Each block below is a defect that shipped. Indexes are 0-based, like `errorStep`.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

const lessons = new URL("../lessons/", import.meta.url);

function* walk(node, path, lesson) {
  if (Array.isArray(node)) {
    for (const [i, child] of node.entries()) yield* walk(child, `${path}[${i}]`, lesson);
    return;
  }
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node.workedExample) && Number.isInteger(node.errorStep))
    yield { lesson, path, item: node, work: node.workedExample.map((row) => String(row.work)) };
  for (const [key, child] of Object.entries(node)) yield* walk(child, `${path}.${key}`, lesson);
}

const items = readdirSync(fileURLToPath(lessons), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) => {
    let raw;
    try {
      raw = readFileSync(new URL(`${entry.name}/config.json`, lessons), "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
    return [...walk(JSON.parse(raw), "", entry.name)];
  });

const where = (found) => `${found.lesson}${found.path}`;
const holding = (text) => items.filter((found) => found.work.some((w) => w.includes(text)));

/** Every copy holding `marker` keys the row that holds `keyed`. */
function keyedRow(marker, keyed, copies) {
  const found = holding(marker);
  assert.equal(found.length, copies, `expected ${copies} copies of "${marker}"`);
  for (const copy of found) {
    assert.ok(
      copy.work[copy.item.errorStep].includes(keyed),
      `${where(copy)} keys "${copy.work[copy.item.errorStep]}", not "${keyed}"`,
    );
  }
}

test("the explanation blames the step the key names", () => {
  const wrong = [];
  for (const found of items) {
    const label = String(found.item.workedExample[found.item.errorStep]?.label ?? "");
    const keyed = /^Step (\d+)/.exec(label);
    if (!keyed) continue;
    const text = `${found.item.correctWork ?? ""} ${found.item.explanation ?? ""}`;
    const blamed = /Step (\d+) (?!is correct|was correct|is right|is fine)(?=\w)/.exec(text);
    if (blamed && blamed[1] !== keyed[1]) wrong.push(`${where(found)}: ${label} vs ${blamed[0]}`);
  }
  assert.deepEqual(wrong, []);
});

test("statistical-question items key the first false row, the reason before the decision", () => {
  const found = items.filter((f) =>
    /^This (IS|is NOT|is not) a statistical question\.$/i.test(
      String(f.item.workedExample[2]?.work ?? f.item.workedExample[1]?.work),
    ),
  );
  assert.equal(found.length, 12);
  for (const copy of found) {
    assert.equal(copy.item.errorStep, 1, where(copy));
    assert.match(copy.work[2], /statistical question\.$/, `${where(copy)} decision comes last`);
  }
});

test("trapezoid with a slanted side keys the substitution of the slant", () => {
  keyedRow("½ × (7 + 13) × 10", "½ × (7 + 13) × 10", 5);
});

test("3 1/3 ÷ 2/3 keys the row that drops the whole number", () => {
  keyedRow("3 1/3 × 3/2", "1/3 × 3/2 = 3/6", 4);
});

test("1/2 ÷ 1/4 shows a step that is really wrong", () => {
  keyedRow("= 1/8", "1/2 × 1/4", 2);
  assert.equal(holding("(1 ÷ 1) / (2 ÷ 4)").length, 0);
});

test("7.2 ÷ 0.45 scales the two numbers by different powers of ten", () => {
  keyedRow("72 ÷ 45 = 1.6", "7.2 × 10 = 72", 4);
});

test("cheese deals: the comparison is the wrong step", () => {
  keyedRow("5 ÷ $8.75", "Deal 1 is the better buy", 4);
});

test("the score histogram table matches its own data", () => {
  const found = holding("70–79: 3");
  assert.equal(found.length, 3);
  for (const copy of found) {
    const scores = copy.work[0].split(":")[1].split(",").map(Number);
    const counts = [50, 60, 70, 80].map(
      (lo) => scores.filter((s) => s >= lo && s < lo + 10).length,
    );
    counts.push(scores.filter((s) => s >= 90).length);
    assert.deepEqual(counts, [1, 2, 3, 4, 2], where(copy));
  }
});

test("the 25 mL per second question matches its keyed answer", () => {
  const raw = readFileSync(new URL("3-6-group2/config.json", lessons), "utf8");
  assert.doesNotMatch(raw, /in under 2 minutes|en menos de 2 minutos/i);
});
