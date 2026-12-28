import assert from "node:assert/strict";
import { ALL_SKILLS } from "./problem-bank.js";
import { sanitizeTutor, skillKey } from "./tutor-engine.js";
import { buildTableKit, KIT_GROUPS, printableTableKit, renderTableKit } from "./table-kit.js";

const NOW = Date.UTC(2026, 0, 20);
const skill = ALL_SKILLS.find((item) => item.grade === 6);
const key = skillKey(skill);
const answers = (flags) => flags.map((correct, n) => ({ correct, independent: true, level: 1, at: NOW - (flags.length - n) * 1000 }));
const learner = (id, record, mistakes = []) => ({
  id,
  label: `Learner ${id + 1}`,
  tutor: sanitizeTutor({ version: 2, records: record ? { [key]: record } : {}, mistakes }),
});

// Zero evidence: zero groups, and the page says why.
const none = buildTableKit([0, 1, 2, 3].map((id) => learner(id)), { grade: 6, now: NOW });
assert.deepEqual([none.groups.length, none.withEvidence, none.thin], [0, 0, []]);
assert.match(renderTableKit(none), /No practice is saved/);
assert.doesNotMatch(renderTableKit(none), /data-kit-print|data-kit-group/);
assert.equal(printableTableKit(none, []), "");

// One answer each is not enough to group anyone, and is labelled as such.
const thin = buildTableKit([0, 1].map((id) => learner(id, { recent: answers([false]) })), { grade: 6, now: NOW });
assert.equal(thin.groups.length, 0);
assert.deepEqual(thin.thin, ["Learner 1", "Learner 2"]);
assert.match(renderTableKit(thin), /Not enough evidence yet/);

// Qualifying evidence: only the learners who have it are members, and each shows their own counts.
const due = { recent: answers([true, true, true, false]), dueAt: NOW - 1000, interval: 1 };
const kit = buildTableKit([learner(0, due), learner(1, due), learner(2)], { grade: 6, now: NOW });
assert.ok(kit.groups.length >= 1 && kit.groups.length <= KIT_GROUPS);
const review = kit.groups.find((group) => group.basis === "review");
assert.deepEqual(review.members.map((member) => member.label), ["Learner 1", "Learner 2"]);
assert.match(review.members[0].evidence, /^3 of 4 independent answers correct; 0 with help$/);
const html = renderTableKit(kit);
assert.doesNotMatch(html, /Learner 3/);
assert.match(html, /Observed:/);

// The printout carries the teacher's edits and only the learners left ticked.
const index = kit.groups.indexOf(review);
const sheet = printableTableKit(kit, [{ index, learners: ["Learner 2"], launch: "<b>mine</b>", ask: "Why?", check: "One." }]);
assert.match(sheet, /Learner 2/);
assert.doesNotMatch(sheet, /Learner 1|<b>mine/);
assert.match(sheet, /&lt;b&gt;mine/);
assert.equal(printableTableKit(kit, [{ index, learners: [] }]), "");

// Another grade's evidence never fills this grade's groups.
assert.equal(buildTableKit([learner(0, due), learner(1, due)], { grade: 3, now: NOW }).groups.length, 0);

console.log("table-kit: ok");
