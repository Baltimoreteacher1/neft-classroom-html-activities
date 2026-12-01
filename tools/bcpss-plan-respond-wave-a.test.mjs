// Part 2 Wave A features 3-5: Sub Plan Mode, Anchor Chart Builder, Exit Ticket Sorter (extended).
// All three ship dark (default false); every registry.flags.find(...).default check below proves that.
import assert from "node:assert/strict";
import { test } from "node:test";
import { anchor } from "../bcpss-teachers/companion/anchor-chart.js";
import { subplan } from "../bcpss-teachers/companion/sub-plan.js";
import { getUnitDetail } from "../functions/_lib/bcpss/db.js";
import {
  ANCHOR_CHART_FLAG_KEY,
  anchorChartEnabled,
  buildAnchorChart,
  MAX_STAGE,
} from "../shared/bcpss/anchor-chart.mjs";
import { ERROR_GROUPS, errorGroupCards } from "../shared/bcpss/exit-ticket-sorter.mjs";
import { buildSubPlan, SUB_PLAN_FLAG_KEY, subPlanEnabled } from "../shared/bcpss/sub-plan.mjs";
import registry from "../shared/flags/registry.js";

const { detail } = await getUnitDetail({}, "g6-math-u1");

test("all three flags ship dark (default false)", () => {
  for (const key of [
    SUB_PLAN_FLAG_KEY,
    ANCHOR_CHART_FLAG_KEY,
    "bcpss_exit_ticket_sorter_extended",
  ]) {
    const flag = registry.flags.find((f) => f.key === key);
    assert.ok(flag, `${key} not registered`);
    assert.equal(flag.default, false, key);
    assert.equal(flag.sendsStudentContent, false, key);
    assert.equal(flag.killSwitch, true, key);
  }
});

// ── Sub Plan Mode ────────────────────────────────────────────────────────────

test("buildSubPlan derives real minutes and activities from the unit's own lesson_arc, not invented timing", () => {
  const arc = detail.connections[0].lesson_arc;
  assert.ok(Array.isArray(arc) && arc.length, "fixture assumption: g6-math-u1 has a lesson_arc");
  const plan = buildSubPlan(detail);
  assert.equal(plan.steps.length, arc.length);
  for (const [i, step] of plan.steps.entries()) {
    assert.equal(step.phase, arc[i].phase);
    assert.equal(step.minutes, arc[i].minutes);
  }
  assert.equal(
    plan.totalMinutes,
    arc.reduce((n, p) => n + p.minutes, 0),
  );
  assert.ok(plan.question, "has the essential question");
  assert.ok(plan.earlyFinish.length > 10, "has a real early-finish line");
});

test("buildSubPlan: every step's script is a literal instruction, assuming no language-teaching judgment", () => {
  const plan = buildSubPlan(detail);
  for (const step of plan.steps) assert.match(step.say, /^Say:|^Put students|^Show each/);
});

test("subPlanEnabled: ships dark, override wins when passed (negative control for the default)", () => {
  assert.equal(subPlanEnabled(), false);
  assert.equal(subPlanEnabled(true), true);
  assert.equal(subPlanEnabled(false), false);
});

test("flag off: subplan view renders nothing (negative control)", () => {
  const st = { vs: {}, ctx: { detail } };
  assert.equal(subplan.render(st, detail, false), "");
});

test("flag on: subplan view renders real content naming the unit's question", () => {
  const st = { vs: {}, ctx: { detail } };
  const html = subplan.render(st, detail, true);
  assert.ok(html.includes(detail.studio.essential_question.slice(0, 15)));
});

// ── Anchor Chart Builder ─────────────────────────────────────────────────────

test("buildAnchorChart grows monotonically with stage, following lesson_arc phase order", () => {
  const sizes = [];
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    const chart = buildAnchorChart(detail, stage);
    sizes.push(chart.vocab.length + chart.connectors.length + chart.frames.length);
  }
  for (let i = 1; i < sizes.length; i++)
    assert.ok(sizes[i] >= sizes[i - 1], `stage ${i + 1} must not show less than stage ${i}`);
  assert.ok(
    sizes[sizes.length - 1] > sizes[0],
    "the full chart must show strictly more than stage 1",
  );
});

test("buildAnchorChart clamps out-of-range stages instead of throwing", () => {
  assert.equal(buildAnchorChart(detail, 0).stage, 1);
  assert.equal(buildAnchorChart(detail, 99).stage, MAX_STAGE);
  assert.equal(buildAnchorChart(detail, undefined).stage, MAX_STAGE);
});

test("anchorChartEnabled: ships dark, override wins when passed (negative control for the default)", () => {
  assert.equal(anchorChartEnabled(), false);
  assert.equal(anchorChartEnabled(true), true);
});

test("flag off: anchor chart view renders nothing (negative control)", () => {
  const st = { vs: {}, ctx: { detail } };
  assert.equal(anchor.render(st, detail, false), "");
});

test("flag on: anchor chart view's stepper can't go below day 1 or above day 4", () => {
  const st = { vs: {}, ctx: { detail } };
  anchor.act(st, "back", null, { detail }); // from the initial MAX_STAGE default
  for (let i = 0; i < 10; i++) anchor.act(st, "back", null, { detail });
  assert.equal(st.vs.anchor.stage, 1);
  for (let i = 0; i < 10; i++) anchor.act(st, "grow", null, { detail });
  assert.equal(st.vs.anchor.stage, MAX_STAGE);
});

// ── Exit Ticket Sorter, extended ─────────────────────────────────────────────

test("errorGroupCards: only groups with a counted ticket appear, each with a real redirect from the unit's own data", () => {
  const cards = errorGroupCards(detail.studio, { no_unit: 3, no_reason: 0, wrong_connector: 1 });
  assert.equal(cards.length, 2);
  assert.equal(cards[0].key, "no_unit");
  assert.equal(cards[0].count, 3);
  assert.equal(cards[0].redirect, detail.studio.misconception.redirect);
  assert.equal(cards[1].key, "wrong_connector");
  assert.deepEqual(cards[1].connectors, detail.studio.connectors);
});

test("errorGroupCards: zero counts everywhere means zero cards (negative control — never prints an empty card)", () => {
  const cards = errorGroupCards(detail.studio, { no_unit: 0, no_reason: 0, wrong_connector: 0 });
  assert.equal(cards.length, 0);
});

test("ERROR_GROUPS: three generic, teacher-observable categories, no per-unit authoring required", () => {
  assert.equal(ERROR_GROUPS.length, 3);
  for (const [key, label, hint] of ERROR_GROUPS) {
    assert.ok(key && label && hint);
  }
});
