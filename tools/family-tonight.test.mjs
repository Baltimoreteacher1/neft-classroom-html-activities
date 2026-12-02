import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pickPlan } from "../access-practice-lab/src/family/today.js";
import { tonightModel } from "../access-practice-lab/src/family/tonight.js";

const card = (n) => ({
  id: `c${n}`,
  q: [`Question ${n}?`, `Pregunta ${n}?`],
  starter: [`Start ${n} ___`, `Inicio ${n} ___`],
  words: [],
});
const table = {
  bands: { "3-5": { Explain: [1, 2, 3, 4, 5, 6].map(card) }, K: { Describe: [card(9)] } },
};
const row = (id, minutes) => ({ id, title: `Title ${id}`, minutes, domain: "Reading", level: "A" });
const activities = [row("long1", 12), row("s1", 4), row("s2", 5), row("s3", 3), row("long2", 9)];
const esGuide = { s1: { skill: "Habilidad s1" }, s2: { directions: "Instrucciones s2" } };
const day = new Date(2026, 11, 2, 18);

test("the card is deterministic for a date and band, and changes with the date", () => {
  const a = tonightModel("3-5", day, { table, activities, esGuide });
  assert.deepEqual(tonightModel("3-5", day, { table, activities, esGuide }), a);
  const other = new Set(
    [3, 4, 5, 6, 7, 8].map(
      (d) => tonightModel("3-5", new Date(2026, 11, d), { table, activities, esGuide }).talk.q[0],
    ),
  );
  assert.ok(other.size > 1, "a different night gives a different prompt");
});

test("it is the same pick Today at home makes for the date", () => {
  const m = tonightModel("3-5", day, { table, activities, esGuide });
  const plan = pickPlan("3-5", day, { table, activities });
  assert.equal(m.activity.title, plan.activity.title);
  assert.deepEqual(m.talk.q, plan.talk.q);
});

test("one activity of five minutes or less, one talk prompt with a sentence start, both languages", () => {
  for (let d = 1; d <= 28; d++) {
    const m = tonightModel("3-5", new Date(2026, 11, d), { table, activities, esGuide });
    assert.ok(m.activity.minutes <= 5, `day ${d}: ${m.activity.minutes} min`);
    assert.equal(m.talk.q.length, 2);
    assert.ok(m.talk.starter[0] && m.talk.starter[1]);
    assert.match(m.activity.href, /^\/.*\/Reading\/A\/s\d\?grades=3-5$/);
  }
});

test("Spanish activity title comes only from the existing guide, else it is empty", () => {
  const titles = new Set();
  for (let d = 1; d <= 28; d++)
    titles.add(
      JSON.stringify(
        tonightModel("3-5", new Date(2026, 11, d), { table, activities, esGuide }).activity,
      ),
    );
  const all = [...titles].map((t) => JSON.parse(t));
  assert.ok(all.some((a) => a.titleEs === "Habilidad s1"));
  assert.ok(all.some((a) => a.titleEs === "Instrucciones s2"));
  assert.ok(
    all.some((a) => a.titleEs === ""),
    "an activity with no authored Spanish carries none",
  );
});

test("with no long-enough short activities it falls back to the band's list", () => {
  const long = [row("l1", 10), row("l2", 12)];
  const m = tonightModel("3-5", day, { table, activities: long, esGuide });
  assert.ok(m.activity);
});

test("a missing Talk Table or activity list leaves out only that part; nothing at all gives null", () => {
  assert.equal(tonightModel("3-5", day, { table: null, activities: [], esGuide }), null);
  const noTalk = tonightModel("3-5", day, { table: null, activities, esGuide });
  assert.equal(noTalk.talk, null);
  assert.ok(noTalk.activity);
  const noAct = tonightModel("3-5", day, { table, activities: [], esGuide });
  assert.equal(noAct.activity, null);
  assert.ok(noAct.talk);
});

test("an unknown band uses the 3-5 cards, like Today at home", () => {
  assert.ok(tonightModel("9-9", day, { table, activities, esGuide }).talk);
});

test("it reads the real Talk Table: every band yields a prompt with both languages", () => {
  const real = JSON.parse(
    readFileSync(
      new URL("../access-practice-lab/content/talk-table.json", import.meta.url),
      "utf8",
    ),
  );
  for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
    const m = tonightModel(band, day, { table: real, activities, esGuide });
    assert.ok(m.talk.q[0] && m.talk.q[1], band);
    assert.ok(m.talk.starter[0] && m.talk.starter[1], band);
  }
});
