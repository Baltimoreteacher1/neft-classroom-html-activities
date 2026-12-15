import assert from "node:assert/strict";
import test from "node:test";
import {
  battleDamage,
  battleQuestion,
  createBattle,
  GUARDIANS,
  MAX_SHIELDS,
  resolveTurn,
} from "../curriculum/unit-6-gearworks/gearworks-battle.mjs";
import { gradeProblem } from "../curriculum/unit-6-gearworks/gearworks-model.mjs";

test("damage grows with the streak and every third hit is a MEGA BLAST", () => {
  assert.deepEqual(battleDamage(1), { amount: 10, mega: false });
  assert.deepEqual(battleDamage(2), { amount: 15, mega: false });
  assert.deepEqual(battleDamage(3), { amount: 40, mega: true });
  assert.equal(battleDamage(10).amount, 25);
});

test("a perfect run beats every guardian, and the boss needs the most hits", () => {
  const hitsToWin = GUARDIANS.map((_, sector) => {
    const b = createBattle(sector);
    let hits = 0;
    while (!b.over) {
      resolveTurn(b, true);
      hits += 1;
    }
    return hits;
  });
  for (const n of hitsToWin) assert.ok(n >= 3 && n <= 6, `hits to win: ${hitsToWin}`);
  assert.equal(Math.max(...hitsToWin), hitsToWin[3]);
});

test("misses cost shields, reset the streak, and a reboot refills shields without healing the guardian", () => {
  const b = createBattle(0);
  resolveTurn(b, true);
  const hpAfterHit = b.hp;
  resolveTurn(b, false);
  assert.equal(b.streak, 0);
  assert.equal(b.shields, MAX_SHIELDS - 1);
  resolveTurn(b, false);
  const r = resolveTurn(b, false);
  assert.equal(r.reboot, true);
  assert.equal(b.shields, MAX_SHIELDS);
  assert.equal(b.hp, hpAfterHit);
  assert.equal(b.reboots, 1);
});

test("every battle question is gradable and its own answer key grades correct", () => {
  for (const [sector] of GUARDIANS.entries()) {
    const b = createBattle(sector, 3);
    for (let round = 0; round < 12; round += 1) {
      b.round = round;
      const p = battleQuestion(b);
      assert.ok(["choice", "entry"].includes(p.type), `${p.id} type ${p.type}`);
      const response =
        p.type === "choice"
          ? { choice: p.answer }
          : {
              fields: Object.fromEntries(
                p.fields.map((f) => [f.key, f.accept?.[0] ?? String(f.numeric)]),
              ),
            };
      assert.equal(gradeProblem(p, response).correct, true, p.id);
    }
  }
});

test("the reactor guardian mixes every Unit 6 topic", () => {
  assert.deepEqual([...GUARDIANS[3].topics].sort(), ["expressions", "gcf", "lcm", "powers"]);
});
