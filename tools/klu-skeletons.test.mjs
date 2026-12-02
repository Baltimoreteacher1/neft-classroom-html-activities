import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildKluSkeletons,
  KLUS,
  skeletonPrintableHtml,
  slotsFromSyntaxPattern,
} from "../shared/bcpss/klu-skeletons.mjs";
import registry from "../shared/flags/registry.js";

test("flag: bcpss_klu_skeletons is on by default (teacher-facing, additive, no student data)", () => {
  assert.equal(registry.flags.find((f) => f.key === "bcpss_klu_skeletons")?.default, true);
});

test("slotsFromSyntaxPattern: splits the unit's own real pattern into real slots, trimmed", () => {
  const slots = slotsFromSyntaxPattern(
    "Method/Choice + Justification ('works because', 'is valid since') + Mathematical/Logical Verification",
  );
  assert.deepEqual(slots, [
    "Method/Choice",
    "Justification ('works because', 'is valid since')",
    "Mathematical/Logical Verification",
  ]);
});

test("slotsFromSyntaxPattern negative control: missing/non-string pattern never invents slots", () => {
  assert.deepEqual(slotsFromSyntaxPattern(undefined), []);
  assert.deepEqual(slotsFromSyntaxPattern(null), []);
  assert.deepEqual(slotsFromSyntaxPattern(42), []);
  assert.deepEqual(slotsFromSyntaxPattern(""), []);
});

test("buildKluSkeletons: only the unit's own real wida_klu is taught, from its own syntax_pattern", () => {
  const connections = {
    wida_klu: "Argue",
    syntax_pattern: "Method/Choice + Justification + Verification",
  };
  const organizers = buildKluSkeletons(connections);
  assert.equal(organizers.length, KLUS.length);
  const argue = organizers.find((o) => o.klu === "Argue");
  assert.equal(argue.taught, true);
  assert.deepEqual(argue.slots, ["Method/Choice", "Justification", "Verification"]);
  assert.equal(argue.syntaxPattern, connections.syntax_pattern);
  for (const o of organizers.filter((o) => o.klu !== "Argue")) {
    assert.equal(o.taught, false, `${o.klu} must not be marked taught`);
    assert.deepEqual(o.slots, [], `${o.klu} must carry no invented slots`);
  }
});

test("buildKluSkeletons negative control: no connections data means nothing is taught, nothing invented", () => {
  const organizers = buildKluSkeletons(undefined);
  for (const o of organizers) {
    assert.equal(o.taught, false);
    assert.deepEqual(o.slots, []);
  }
});

test("skeletonPrintableHtml: a taught KLU prints its real slots as fill-in lines, no script/external request", () => {
  const organizer = { klu: "Argue", taught: true, slots: ["Method/Choice", "Justification"] };
  const html = skeletonPrintableHtml(organizer, "Unit 1");
  assert.match(html, /Method\/Choice/);
  assert.match(html, /Justification/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /https?:\/\//);
});

test("skeletonPrintableHtml: an untaught KLU says so plainly instead of printing invented slots", () => {
  const html = skeletonPrintableHtml({ klu: "Narrate", taught: false, slots: [] }, "Unit 1");
  assert.match(html, /does not teach/);
  assert.doesNotMatch(html, /<ol class="klu-slots">/);
});

test("skeletonPrintableHtml: a slot's own text is escaped (XSS negative control)", () => {
  const html = skeletonPrintableHtml(
    { klu: "Argue", taught: true, slots: ["<img src=x onerror=alert(1)>"] },
    "Unit",
  );
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});
