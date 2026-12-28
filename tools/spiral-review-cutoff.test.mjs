// A "?upto=U-L" warm-up reviews what the district has taught before that lesson. Lesson numbers are
// not teaching order (Units 5 and 2 come near the end), so the cut has to follow the calendar.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { baseLessonId, taughtBefore } from "../shared/curriculum/instructional-sequence.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const bank = JSON.parse(read("spiral-review/bank.json"));
const calendar = {};
new Function("window", read("assets/pacing-unit-dates.generated.js"))(calendar);
const rows = calendar.__NT_PACING_DAYS;

const december = taughtBefore(rows, "7-5");
assert.ok(december.has("7-4") && december.has("6-15") && december.has("2-6"));
assert.ok(!december.has("7-5") && !december.has("5-1") && !december.has("2-1"));
const april = taughtBefore(rows, "5-4");
assert.ok(april.has("9-4") && april.has("8-7") && april.has("5-3") && !april.has("2-1"));
// A lesson the plan never lists sits right after the one before it in its unit.
assert.ok(taughtBefore(rows, "4-6").has("4-5") && !taughtBefore(rows, "4-6").has("6-3"));
assert.equal(taughtBefore(rows, "12-1"), null);

/** Every lesson the warm-up actually asks about, over `rounds` fresh sets of 20. */
async function asked(upto, rounds, choose) {
  const byStem = new Map();
  for (const q of bank.questions)
    byStem.set(q.stem, [...(byStem.get(q.stem) || []), baseLessonId(q.lessonId)]);
  const seen = [];
  for (let round = 0; round < rounds; round++) {
    const dom = new JSDOM(read("spiral-review/index.html"), {
      url: `https://eduwonderlab.com/spiral-review/?upto=${upto}&donow=1&count=20`,
      runScripts: "outside-only",
    });
    const { window } = dom;
    window.fetch = async (path) => ({
      ok: true,
      json: async () => JSON.parse(read(`spiral-review/${String(path).split("?")[0]}`)),
    });
    window.Element.prototype.scrollIntoView = () => {};
    window.__NT_PACING_DAYS = rows;
    window.NTTaughtBefore = taughtBefore;
    window.eval(read("spiral-review/app.js"));
    window.document.dispatchEvent(new window.Event("DOMContentLoaded"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const $ = (id) => window.document.getElementById(id);
    const pick = (id, value) => {
      $(id).value = value;
      $(id).dispatchEvent(new window.Event("change"));
    };
    if (choose) {
      if (choose.unit) pick("upto-select", choose.unit);
      pick("scope-select", choose.scope || "upto");
      if (choose.from) pick("range-from", choose.from);
      if (choose.to) pick("range-to", choose.to);
      if (choose.back) pick("scope-select", "upto");
      $("start-btn").click();
    }
    for (let i = 0; i < 20; i++) {
      const stem = $("stem")?.textContent;
      if (!byStem.has(stem)) break;
      seen.push(byStem.get(stem));
      window.document.querySelector("#choices .choice").click();
      $("next-btn").click();
    }
    window.close();
  }
  return seen;
}

for (const [upto, taught, mustReach] of [
  ["7-5", december, 3],
  ["5-4", april, 9],
]) {
  const seen = await asked(upto, 15);
  assert.ok(seen.length >= 200, `${upto}: only ${seen.length} questions were shown`);
  const untaught = seen.filter((lessons) => !lessons.some((id) => taught.has(id)));
  assert.deepEqual(untaught.slice(0, 5), [], `${upto}: ${untaught.length} untaught questions`);
  assert.ok(
    seen.some((lessons) => lessons.some((id) => id.startsWith(`${mustReach}-`))),
    `${upto}: never reached Unit ${mustReach}`,
  );
}

// So does choosing a range, or all units.
for (const [from, to] of [
  ["5", "5"],
  ["2", "5"],
]) {
  // Questions are drawn at random: two rounds of 2-5 held no Unit 5 question about 1 time in 66.
  const ranged = await asked("7-5", 8, { scope: "range", from, to });
  assert.ok(ranged.length >= 20, `range ${from}-${to}: only ${ranged.length} questions`);
  assert.ok(
    ranged.some((lessons) => lessons.some((id) => id.startsWith("5-"))),
    `range ${from}-${to} is still cut by the link`,
  );
}
const everything = await asked("7-5", 4, { scope: "all" });
assert.ok(
  everything.some((lessons) => lessons.some((id) => /^(8|9|10)-/.test(id))),
  "All units is still cut by the link",
);

// A detour through another scope and back keeps the link's lesson cut.
const returned = await asked("7-5", 4, { scope: "all", back: true });
assert.deepEqual(
  returned.filter((lessons) => !lessons.some((id) => december.has(id))).slice(0, 5),
  [],
  "untaught questions after returning to the link's scope",
);

// Choosing a unit afterwards replaces the lesson cut.
const chosen = await asked("7-5", 3, { unit: "3" });
assert.ok(chosen.length >= 30, `only ${chosen.length} questions after choosing a unit`);
assert.deepEqual(
  chosen.filter((lessons) => !lessons.some((id) => /^[123]-/.test(id))).slice(0, 5),
  [],
  "the chosen unit limit is ignored",
);

const page = read("spiral-review/index.html");
assert.ok(page.indexOf("pacing-unit-dates.generated.js") > 0 && page.indexOf("NTTaughtBefore") > 0);
assert.ok(page.indexOf("NTTaughtBefore") < page.indexOf('src="app.js"'), "calendar loads first");
console.log("spiral-review-cutoff: the warm-up only asks about lessons already taught.");
