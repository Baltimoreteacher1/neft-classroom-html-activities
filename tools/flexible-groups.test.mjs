import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dominantTag,
  moveSeat,
  reasonForTag,
  stationCardsHtml,
  suggestGroups,
} from "../shared/bcpss/flexible-groups.mjs";
import registry from "../shared/flags/registry.js";

test("flag: bcpss_flexible_groups ships dark (default false)", () => {
  const flag = registry.flags.find((f) => f.key === "bcpss_flexible_groups");
  assert.ok(flag);
  assert.equal(flag.default, false);
});

test("dominantTag: the most frequent tag across an attempt's items wins", () => {
  const attempt = {
    items: [
      { tags: ["listening-rung:key-words"] },
      { tags: ["listening-rung:key-words"] },
      { tags: ["misconception:net-color"] },
    ],
  };
  assert.equal(dominantTag(attempt), "listening-rung:key-words");
});

test("dominantTag negative control: no items, or items with no tags, returns null (never invents)", () => {
  assert.equal(dominantTag({ items: [] }), null);
  assert.equal(dominantTag({ items: [{ tags: [] }, { tags: undefined }] }), null);
  assert.equal(dominantTag(undefined), null);
});

test("reasonForTag: real tag kinds get a readable, non-invented reason", () => {
  assert.match(reasonForTag("listening-rung:key-words"), /key words.*listening rung/i);
  assert.match(reasonForTag("misconception:net-color"), /misconception/i);
  assert.match(reasonForTag(null), /no tagged evidence/i);
});

test("suggestGroups: students sharing a dominant tag land in the same group", () => {
  const attempts = [
    { items: [{ tags: ["listening-rung:key-words"] }] }, // seat 1
    { items: [{ tags: ["listening-rung:key-words"] }] }, // seat 2
    { items: [{ tags: ["misconception:net-color"] }] }, // seat 3
  ];
  const groups = suggestGroups(attempts);
  assert.ok(groups.length >= 2);
  const group1 = groups.find((g) => g.seats.includes(1));
  assert.ok(group1.seats.includes(2), "seats 1 and 2 share a dominant tag and must share a group");
  assert.ok(!group1.seats.includes(3), "seat 3 has a different dominant tag");
});

test("suggestGroups: never produces more than 3 groups, merging the smallest in", () => {
  const attempts = Array.from({ length: 5 }, (_, i) => ({
    items: [{ tags: [`tag-${i}`] }], // 5 distinct tags -> 5 naive buckets
  }));
  const groups = suggestGroups(attempts);
  assert.ok(groups.length <= 3);
  const totalSeats = groups.reduce((sum, g) => sum + g.seats.length, 0);
  assert.equal(totalSeats, 5, "every seat must still be assigned somewhere after merging");
});

test("suggestGroups negative control: no attempts produces no groups, never invents students", () => {
  assert.deepEqual(suggestGroups([]), []);
  assert.deepEqual(suggestGroups(undefined), []);
});

test("suggestGroups: seats are numbered by paste order only, never a name or stored level", () => {
  const attempts = [{ items: [] }, { items: [] }];
  const groups = suggestGroups(attempts);
  const allSeats = groups.flatMap((g) => g.seats);
  assert.deepEqual(
    [...allSeats].sort((a, b) => a - b),
    [1, 2],
  );
  for (const g of groups) assert.ok(!("name" in g));
});

test("moveSeat: moves a seat from its current group into the target group", () => {
  const groups = [
    { reason: "a", seats: [1, 2] },
    { reason: "b", seats: [3] },
  ];
  const next = moveSeat(groups, 2, 1);
  assert.deepEqual(next[0].seats, [1]);
  assert.deepEqual(next[1].seats, [2, 3]);
});

test("moveSeat negative control: an invalid target index is a no-op", () => {
  const groups = [{ reason: "a", seats: [1] }];
  const next = moveSeat(groups, 1, 9);
  assert.deepEqual(next, groups);
});

test("stationCardsHtml: one card per group, seats shown, never a script or external request", () => {
  const html = stationCardsHtml([{ reason: "Needs the key-words rung", seats: [1, 3] }], "Unit 1");
  assert.match(html, /Station 1/);
  assert.match(html, /#1, #3/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /https?:\/\//);
});

test("stationCardsHtml: user-supplied reason text is escaped (XSS negative control)", () => {
  const html = stationCardsHtml([{ reason: "<img src=x onerror=alert(1)>", seats: [1] }], "Unit");
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test("stationCardsHtml: no groups prints a plain message, not an empty page", () => {
  const html = stationCardsHtml([], "Unit 1");
  assert.match(html, /No evidence has been added/);
});
