import assert from "node:assert/strict";
import test from "node:test";
import {
  areaMistake, blueprintDeal, GRID, parseNumber, pitcherDeal, pitcherMistake, pitcherOrder, shapeMistake, TABLE_MAX, TABLE_MIN,
  vaultDeal, vaultMistake, wrongSlots,
} from "./deals.mjs";

const tables = Array.from({ length: TABLE_MAX - TABLE_MIN + 1 }, (_, i) => TABLE_MIN + i);

test("a table number deals the same rounds on both phones", () => {
  for (const n of tables)
    for (const deal of [vaultDeal, pitcherDeal, blueprintDeal]) assert.deepEqual(deal(n), deal(n));
});

test("vault: every value agrees with the printed expression, and mistakes differ from the answer", () => {
  for (const n of tables)
    for (const r of vaultDeal(n)) {
      const p = r.parts;
      const text =
        r.kind === "power" ? `${p.base}**${p.exponent}`
        : r.kind === "order" ? `${p.base}**${p.exponent}+${p.factor}*(${p.first}-${p.second})`
        : `${p.coefficient}*${p.x}+${p.constant}`;
      assert.equal(Function(`return ${text}`)(), r.value, `table ${n}: ${text}`);
      assert.ok(r.value > 0 && r.value <= 1300);
      assert.equal(vaultMistake(r, r.value), "");
      assert.deepEqual(wrongSlots(r, p), []);
      assert.deepEqual(r.tokens.filter((t) => t.slot).map((t) => t.slot).sort(), Object.keys(p).sort());
      if (r.kind === "power") assert.equal(vaultMistake(r, p.base * p.exponent), "multiplied");
      if (r.kind !== "evaluate") assert.ok(!["6^4", "5^2", "2^2"].includes(`${p.base}^${p.exponent}`));
    }
});

test("pitcher: goals are whole batches, orders fit one answer, practice ratios are never dealt", () => {
  for (const n of tables) {
    const rounds = pitcherDeal(n);
    assert.equal(new Set(rounds.map((r) => `${r.mix}:${r.milk}`)).size, 3, "three different recipes");
    for (const r of rounds) {
      assert.equal(r.goalMix * r.milk, r.goalMilk * r.mix);
      assert.equal(pitcherMistake(r, r.goalMix, r.goalMilk), "");
      assert.ok(!["2:3", "3:5", "1:4"].includes(`${r.mix}:${r.milk}`));
      assert.ok(r.goalMix <= 24 && r.goalMilk <= 24);
      assert.equal(pitcherMistake(r, r.mix, r.milk), "amount");
      assert.equal(pitcherMistake(r, r.mix + 7, r.milk + 7), "added");
      assert.notEqual(pitcherMistake(r, r.goalMix + 1, r.goalMilk), "");
      if (r.ask === "total") assert.equal(pitcherOrder(r), r.batches * (r.mix + r.milk));
    }
  }
});

test("blueprint: whole areas, triangles fit the grid, slanted sides are true lengths", () => {
  for (const n of tables)
    for (const r of blueprintDeal(n)) {
      assert.ok(Number.isInteger(r.area), `table ${n}: ${JSON.stringify(r)}`);
      assert.equal(r.area * 2, r.base * r.height);
      assert.ok(r.base <= GRID.w && r.height <= GRID.h && r.top >= 0 && r.top <= r.base);
      assert.ok(!["10x6", "12x7", "5x8", "9x4"].includes(`${r.base}x${r.height}`));
      assert.equal(shapeMistake(r, r.base, r.height), "");
      assert.equal(areaMistake(r, r.area), "");
      assert.equal(areaMistake(r, r.base * r.height), "noHalf");
      if (r.slant) {
        assert.equal(r.top ** 2 + r.height ** 2, r.slant ** 2);
        assert.equal(new Set([r.base, r.height, r.slant]).size, 3, "three different numbers on the card");
        if (r.slant <= GRID.h) assert.equal(shapeMistake(r, r.base, r.slant), "slant");
      }
    }
});

test("a typed number keeps its decimal comma", () => {
  assert.equal(parseNumber("2,5"), 2.5);
  assert.equal(parseNumber("1,000"), 1000);
  assert.equal(parseNumber("12.5"), 12.5);
  for (const bad of ["", "2,5,1", "a", "1.2.3", "-4"]) assert.equal(parseNumber(bad), null);
});
