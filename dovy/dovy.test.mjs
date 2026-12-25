import assert from "node:assert/strict";
import { test } from "node:test";
import { BOOKS } from "./js/books/index.js";
import { buildErrors, lightOrder, mix, orderErrors, runRoute } from "./js/logic.js";
import { CHARACTERS } from "./js/art.js";
import { PROPS, SCENES, drawPanel } from "./js/scenes.js";

const pages = BOOKS.flatMap((b) => b.pages.map((p, n) => ({ ...p, at: `${b.id}/${n}` })));
const COLORS = /^[RBYGWN.]+$/;

test("seven books with unique ids, each with a brick puzzle and three or more others", () => {
  assert.equal(BOOKS.length, 7);
  assert.equal(new Set(BOOKS.map((b) => b.id)).size, 7);
  for (const b of BOOKS) {
    const need = b.pages.filter((p) => !["story", "choice"].includes(p.kind) && !p.optional);
    assert.ok(need.some((p) => p.kind === "build"), `${b.id} has no build`);
    assert.ok(need.length >= 4, `${b.id} has ${need.length} challenges`);
    const panels = b.pages.flatMap((p) => p.panels || []);
    assert.ok(panels.length >= 12, `${b.id} has ${panels.length} panels`);
  }
});

test("every panel draws with known scenes, characters and props", () => {
  for (const b of BOOKS) drawPanel(b.cover, "cover");
  for (const page of pages)
    for (const panel of page.panels || []) {
      assert.ok(SCENES[panel.bg], `${page.at}: scene ${panel.bg}`);
      for (const [who] of panel.actors || []) assert.ok(CHARACTERS[who], `${page.at}: ${who}`);
      for (const [who] of panel.say || []) assert.ok((panel.actors || []).some(([a]) => a === who), `${page.at}: ${who} speaks off panel`);
      for (const [name] of [...(panel.props || []), ...(panel.front || [])]) assert.ok(PROPS[name], `${page.at}: prop ${name}`);
      assert.doesNotMatch(drawPanel(panel, "x"), /undefined|NaN/, page.at);
    }
});

test("every challenge can be solved and has hints and a win message", () => {
  for (const p of pages.filter((q) => !["story", "choice"].includes(q.kind))) {
    assert.ok(p.hints?.length >= 2 && p.win && p.ask, p.at);
    if (p.kind === "route") {
      assert.ok(runRoute(p, p.solution).solved, `${p.at}: stored route fails`);
      for (const cell of [p.start, p.goal, ...p.items]) assert.ok(!p.walls.some((w) => String(w) === String(cell)), `${p.at}: blocked ${cell}`);
    }
    if (p.kind === "build") {
      assert.ok(p.blueprint.every((r) => r.length === p.blueprint[0].length && COLORS.test(r)), `${p.at}: ragged blueprint`);
      assert.deepEqual(buildErrors(p, p.blueprint.join("").split("")), []);
      if (p.mirror) for (const r of p.blueprint) assert.equal(r, [...r].reverse().join(""), `${p.at}: not a mirror`);
    }
    if (p.kind === "order") {
      assert.equal(new Set(p.steps).size, p.steps.length, p.at);
      assert.ok(mix(p.steps, p.steps.length).filter((s, i) => s === p.steps[i]).length <= 1, `${p.at}: starts mostly solved`);
      for (const alt of p.also || []) assert.deepEqual(orderErrors(p, alt), []);
      assert.deepEqual(orderErrors(p, p.steps), []);
    }
    if (p.kind === "pick") assert.ok(p.items.some((i) => i.ok) && p.items.every((i) => i.why), p.at);
    if (p.kind === "code") assert.ok(new Set(p.word).size <= 10, `${p.at}: not enough symbols`);
  }
});

test("hanukkah candles are lit newest (leftmost) first", () => {
  assert.deepEqual(lightOrder(4), [4, 3, 2, 1]);
});
