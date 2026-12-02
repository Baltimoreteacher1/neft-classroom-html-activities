import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adoptGoal,
  growthAcrossUnits,
  languageGoalsPortfolioEnabled,
  portfolioFor,
  portfolioPrintHtml,
  recordDraft,
} from "../shared/bcpss/language-portfolio.mjs";
import { recordRung } from "../shared/bcpss/retell-ladder.mjs";

function fakeStore() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
}

test("flag: bcpss_language_goals_portfolio ships dark (default false), override wins when passed", () => {
  assert.equal(languageGoalsPortfolioEnabled(), false);
  assert.equal(languageGoalsPortfolioEnabled(true), true);
  assert.equal(languageGoalsPortfolioEnabled(false), false);
});

test("adoptGoal: stores the unit's real language can_do goal, never an invented one", () => {
  const store = fakeStore();
  const canDo = { content: "I can find the volume.", language: "I can explain with because." };
  adoptGoal("g6-math-u1", canDo, store);
  assert.equal(portfolioFor("g6-math-u1", store).goal, "I can explain with because.");
});

test("adoptGoal negative control: no language field, or no unitId, adopts nothing", () => {
  const store = fakeStore();
  assert.equal(adoptGoal("g6-math-u1", { content: "x" }, store), null);
  assert.equal(adoptGoal(null, { language: "x" }, store), null);
  assert.equal(portfolioFor("g6-math-u1", store).goal, null);
});

test("recordDraft: stores the student's own text verbatim for both fields", () => {
  const store = fakeStore();
  recordDraft("g6-math-u1", "bestSentence", "I decomposed the net into six rectangles.", store);
  recordDraft(
    "g6-math-u1",
    "revisedDraft",
    "I decomposed the net into six rectangles because each face is flat.",
    store,
  );
  const p = portfolioFor("g6-math-u1", store);
  assert.equal(p.bestSentence, "I decomposed the net into six rectangles.");
  assert.ok(p.revisedDraft.includes("because"));
});

test("portfolioFor: recording count and highest rung come LIVE from Retell Ladder's own storage, never duplicated", () => {
  const store = fakeStore();
  recordRung("g6-math-u1", "listen-1", 0, store);
  recordRung("g6-math-u1", "listen-2", 2, store);
  const p = portfolioFor("g6-math-u1", store);
  assert.equal(p.recordingCount, 2);
  assert.equal(p.highestRung, "add_reason");
});

test("growthAcrossUnits: only units with an adopted goal appear, oldest first", () => {
  const store = fakeStore();
  adoptGoal("g6-math-u2", { language: "later goal" }, store);
  adoptGoal("g6-math-u1", { language: "earlier goal" }, store);
  // Force a deterministic order since both might adopt in the same millisecond in a fast test.
  const all = JSON.parse(store.getItem("bcpss:language-portfolio:v1"));
  all["g6-math-u1"].adoptedAt = 1;
  all["g6-math-u2"].adoptedAt = 2;
  store.setItem("bcpss:language-portfolio:v1", JSON.stringify(all));
  const rows = growthAcrossUnits(store);
  assert.deepEqual(
    rows.map((r) => r.unitId),
    ["g6-math-u1", "g6-math-u2"],
  );
});

test("portfolioPrintHtml: renders one real page naming the real unit title and goal, placeholders when empty", () => {
  const html = portfolioPrintHtml("Unit 1: Area, Surface Area & Volume", {
    goal: "I can explain my strategy with because, so, and if…then.",
    bestSentence: "",
    revisedDraft: "",
    recordingCount: 0,
    highestRung: null,
  });
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(html.includes("Unit 1: Area, Surface Area &amp; Volume"));
  assert.ok(html.includes("if…then"));
  assert.ok(html.includes("none yet"));
});
