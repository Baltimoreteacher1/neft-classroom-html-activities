#!/usr/bin/env node
// MSTAR stage and saved-work rules: how a typed number is read, how points are given, and that damaged saved work
// never stops a lesson from opening. Pure functions only; the clicks are in verify-math-studio-mstar-browser.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { freshState, loadState, STORE_PREFIX } from "../assets/math-studio/core.mjs";
import { isRight, pointsFor, tidyNumber } from "../assets/math-studio/mstar-rules.mjs";

const num = (answer, unit) => ({ kind: "num", answer, unit, points: 1 });

test("typed numbers are read the way students write them", () => {
  for (const [answer, typed, unit] of [
    [120.54, "$120.54"],
    [120.54, " $ 120.54 "],
    [1200, "1,200"],
    [0.75, "3 / 4"],
    [2.5, "2½"],
    [0.5, "½"],
    [-4, "– 4"],
    [-4, "−4"],
    [-4, "- 4"],
    [-4.5, "-$4.50"],
    [25, "25%", "%"],
  ])
    assert.ok(isRight(num(answer, unit), typed), `${typed} should be ${answer}`);
});

test("a wrong number stays wrong", () => {
  assert.equal(isRight(num(120.54), "$120.45"), false);
  assert.equal(isRight(num(-4), "4"), false);
  assert.equal(isRight(num(0.25), "25%"), false, "a percent is not a plain number");
  assert.equal(tidyNumber({}, undefined), "");
});

test("an answer the page showed earns no points", () => {
  assert.equal(pointsFor(num(3), { done: true, result: "revealed" }), 0);
  assert.equal(pointsFor(num(3), { done: true, result: "supported" }), 1);
});

const load = (extra) =>
  loadState(
    {
      getItem: (key) =>
        key === `${STORE_PREFIX}7-4` ? JSON.stringify({ ...freshState("7-4"), ...extra }) : null,
    },
    "7-4",
  );

test("damaged saved work falls back to fresh and keeps the rest", () => {
  const state = load({
    apply: { responses: { word: "my work" }, checks: null },
    mstar: { at: null, items: null },
    practice: { level: "challenge", items: null, current: null },
    reflect: "x",
    visited: "x",
  });
  assert.equal(state.apply.responses.word, "my work");
  assert.equal(state.practice.level, "challenge");
  assert.deepEqual(state.mstar, { at: {}, items: {} });
  assert.deepEqual(state.practice.items, {});
  assert.deepEqual(state.visited, []);
  assert.deepEqual(state.reflect.items, {});
});

test("good saved work is not changed", () => {
  const items = { "7-4-r1": { value: 2, tries: 1, done: true, result: "independent" } };
  const state = load({ mstar: { at: { regular: 1 }, items: { ...items, broken: null } } });
  assert.deepEqual(state.mstar, { at: { regular: 1 }, items });
});
