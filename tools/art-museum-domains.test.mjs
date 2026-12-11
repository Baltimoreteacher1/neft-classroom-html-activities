#!/usr/bin/env node
// Art Museum four-domain path (access-practice-lab/src/art-museum/domains-model.js): Listen → Read → Say → Write.
import assert from "node:assert/strict";
import test from "node:test";
import {
  addWarm,
  cleanWarm,
  domainTotals,
  isRight,
  keyUseOf,
  listenItem,
  pathState,
  readItem,
  writingMeter,
} from "../access-practice-lab/src/art-museum/domains-model.js";
import { badgesFor } from "../access-practice-lab/src/art-museum/lab-model.js";
import {
  allTasks,
  cleanProgress,
  GRADE_BANDS,
  markTask,
} from "../access-practice-lab/src/art-museum/model.js";
import { xpOf } from "../access-practice-lab/src/art-museum/play-model.js";

test("every task in every band has a fair listening item", () => {
  for (const band of GRADE_BANDS) {
    for (const task of allTasks(band)) {
      const it = listenItem(band, task);
      assert.ok(it, `${band} ${task.id}`);
      assert.ok(it.script.en.length > 20, `${band} ${task.id}: a real description is spoken`);
      assert.ok(
        it.choices.some((c) => c.id === it.targetId),
        `${band} ${task.id}: the answer is a choice`,
      );
      assert.equal(
        new Set(it.choices.map((c) => c.id)).size,
        it.choices.length,
        "no duplicate choices",
      );
      assert.equal(it.choices.length, band === "K" || band === "1" ? 2 : 4);
      assert.deepEqual(listenItem(band, task), it, "deterministic");
    }
  }
});

test("every task has a reading cloze whose answer is in the passage and whose distractors are not", () => {
  for (const band of GRADE_BANDS) {
    for (const task of allTasks(band)) {
      const it = readItem(band, task);
      assert.equal(it.kind, "cloze", `${band} ${task.id}`);
      assert.equal(
        `${it.before}${it.answer}${it.after}`,
        it.full,
        "blank restores the authored text",
      );
      assert.equal(it.choices.length, 3);
      assert.equal(
        it.choices.filter((c) => isRight(it.answer, c)).length,
        1,
        `${band} ${task.id}: exactly one right choice`,
      );
      for (const c of it.choices.filter((x) => !isRight(it.answer, x)))
        assert.ok(
          !new RegExp(`(^|[^a-z])${c}([^a-z]|$)`, "i").test(it.full),
          `${band} ${task.id}: distractor "${c}" is not in the passage`,
        );
    }
  }
});

test("rooms rotate the blanked word so tasks do not repeat one item", () => {
  for (const band of GRADE_BANDS) {
    const answers = allTasks(band).map((t) => readItem(band, t).answer.toLowerCase());
    assert.ok(new Set(answers).size >= answers.length / 2, `${band}: ${answers.join(",")}`);
  }
});

test("warm-up storage is cleaned and the path reports all four domains", () => {
  const band = "6-8";
  const [t] = allTasks(band);
  assert.deepEqual(
    cleanWarm({ [t.id]: ["read", "listen", "dance"], nope: ["listen"] }, new Set([t.id])),
    { [t.id]: ["listen", "read"] },
  );
  let p = cleanProgress(band, { lab: { warm: { [t.id]: ["listen"], bogus: ["read"] } } });
  assert.deepEqual(p.lab.warm, { [t.id]: ["listen"] });
  const warm = addWarm(p.lab.warm, t.id, "read");
  assert.deepEqual(warm[t.id], ["listen", "read"]);
  assert.equal(addWarm(warm, t.id, "read"), warm, "adding twice changes nothing");
  p = markTask({ ...p, lab: { ...p.lab, warm } }, t.id, {
    spoke: true,
    wrote: true,
    text: "x",
    tier: 2,
  });
  assert.deepEqual(pathState(p, t.id), { listen: true, read: true, speak: true, write: true });
  assert.ok(badgesFor(band, p).find((b) => b.id === "four-ways").earned);
  assert.ok(!badgesFor(band, p).find((b) => b.id === "four-gallery").earned);
  assert.ok(xpOf(band, p) >= 10 + 30, "warm-ups add XP");
});

test("domain totals point to the weakest domain's first open task", () => {
  const band = "3-5";
  const tasks = allTasks(band);
  const empty = domainTotals(band, cleanProgress(band, {}));
  assert.equal(empty.next, "listen");
  assert.deepEqual(empty.listen.first, { roomId: "light-motion", index: 0 });
  assert.equal(empty.total, tasks.length);
  const warm = Object.fromEntries(tasks.map((t) => [t.id, ["listen", "read"]]));
  const p = cleanProgress(band, { lab: { warm } });
  const t = domainTotals(band, p);
  assert.equal(t.listen.count, tasks.length);
  assert.equal(t.listen.first, null);
  assert.equal(t.next, "speak");
});

test("key language uses follow WIDA 2020 and the writing meter counts art words", () => {
  const [describe, notice, , opinion, story] = allTasks("K");
  assert.equal(keyUseOf(describe).id, "inform");
  assert.equal(keyUseOf(notice).id, "explain");
  assert.equal(keyUseOf(opinion).id, "argue");
  assert.equal(keyUseOf(story).id, "narrate");
  const m = writingMeter("K", notice, 2, "I see a red barn and a cow");
  assert.equal(m.words, 8);
  assert.ok(m.used.includes("barn") && m.used.includes("cow"));
  assert.deepEqual(writingMeter("K", notice, 2, "").used, []);
});
