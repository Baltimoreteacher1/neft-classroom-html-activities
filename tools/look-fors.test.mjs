import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLookFors } from "../shared/bcpss/look-fors.mjs";

const REAL_CONNECTIONS = {
  syntax_pattern: "To find X, I [action] because [reason].",
  move_name: "Justify a Solution or Strategy",
  common_language_misconception: {
    misconception_pattern:
      "Students say 'the answer is 62' and stop, without naming what was measured or giving a reason.",
    teacher_redirect:
      "Ask 'Sixty-two what, and how do you know?' until they answer with a unit and a because-clause.",
  },
};

test("buildLookFors: real unit data produces listenFor, two look-fors, and the real redirect", () => {
  const built = buildLookFors(REAL_CONNECTIONS);
  assert.equal(
    built.listenFor,
    REAL_CONNECTIONS.common_language_misconception.misconception_pattern,
  );
  assert.equal(built.redirect, REAL_CONNECTIONS.common_language_misconception.teacher_redirect);
  assert.equal(built.lookFors.length, 2);
  assert.ok(built.lookFors[0].includes(REAL_CONNECTIONS.syntax_pattern));
  assert.ok(built.lookFors[1].toLowerCase().includes("justify a solution"));
});

test("buildLookFors negative control: a unit with neither field returns null, never invented content", () => {
  assert.equal(buildLookFors({}), null);
  assert.equal(buildLookFors(null), null);
  assert.equal(buildLookFors(undefined), null);
});

test("buildLookFors: a unit with only a misconception (no syntax_pattern/move_name) still returns listenFor/redirect with zero look-fors", () => {
  const built = buildLookFors({
    common_language_misconception: REAL_CONNECTIONS.common_language_misconception,
  });
  assert.ok(built);
  assert.equal(built.lookFors.length, 0);
  assert.equal(
    built.listenFor,
    REAL_CONNECTIONS.common_language_misconception.misconception_pattern,
  );
});

test("buildLookFors: a unit with only syntax_pattern (no misconception) returns empty listenFor/redirect but real look-fors", () => {
  const built = buildLookFors({ syntax_pattern: REAL_CONNECTIONS.syntax_pattern });
  assert.ok(built);
  assert.equal(built.listenFor, "");
  assert.equal(built.redirect, "");
  assert.equal(built.lookFors.length, 1);
});
