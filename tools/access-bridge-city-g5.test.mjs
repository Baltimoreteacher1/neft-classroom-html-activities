// Unit tests for Bridge City G5: festival dates, the greeting wall, "moved up" detection, sound motifs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { MOTIFS, motifFor, playMotif } from "../access-practice-lab/src/bridge-city/craft.js";
import {
  activeOn,
  addDays,
  isShippable,
  movedUpFrom,
  nextOn,
  shownWindow,
  startIn,
  wallOf,
  withheldOf,
} from "../access-practice-lab/src/bridge-city/festivals.js";

const cal = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../access-practice-lab/content/city/festivals.json", import.meta.url)),
    "utf8",
  ),
);
const f = (id) => cal.festivals.find((x) => x.id === id);

test("a fixed rule and an nth-weekday rule give the documented days", () => {
  assert.equal(startIn(f("dia-de-muertos"), 2026), "2026-11-01");
  assert.equal(startIn(f("kwanzaa"), 2026), "2026-12-26");
  assert.equal(startIn(f("thanksgiving"), 2026), "2026-11-26"); // fourth Thursday
  assert.equal(startIn(f("thanksgiving"), 2027), "2027-11-25");
  assert.equal(startIn(f("thanksgiving"), 2028), "2028-11-23");
});
test("a table gives its own rows and nothing outside them", () => {
  assert.equal(startIn(f("lunar-new-year"), 2027), "2027-02-06");
  assert.equal(startIn(f("lunar-new-year"), 2028), "2028-01-26");
  assert.equal(startIn(f("lunar-new-year"), 2031), "");
});
test("Kwanzaa still shows on January 1 of the next year, and a festival shows before and just after its days", () => {
  assert.deepEqual(
    activeOn(cal, "2027-01-01").map((x) => [x.id, x.phase]),
    [["kwanzaa", "now"]],
  );
  assert.equal(activeOn(cal, "2026-12-23")[0]?.phase, "soon"); // three days before Dec 26
  assert.equal(activeOn(cal, "2027-01-02")[0]?.phase, "just");
  assert.equal(activeOn(cal, "2027-04-20").length, 0);
});
test("Hanukkah runs eight days from its table date", () => {
  assert.equal(activeOn(cal, "2026-12-11").find((x) => x.id === "hanukkah")?.phase, "now");
  assert.equal(addDays("2026-12-04", 7), "2026-12-11");
});
test("nextOn and shownWindow never run out inside the years the tables cover", () => {
  assert.deepEqual(nextOn(cal, "2026-12-17"), { id: "kwanzaa", start: "2026-12-26" });
  for (const x of cal.festivals)
    assert.ok(shownWindow(x, "2027-06-20"), `${x.id} keeps a date to show`);
});
test("only a sourced greeting with a review note that names its source reaches the wall", () => {
  const ok = {
    text: "a",
    status: "sourced",
    source: { title: "T", quote: "q" },
    review: "Checked against T.",
  };
  assert.ok(isShippable(ok));
  assert.ok(!isShippable({ ...ok, review: "Checked it." }));
  assert.ok(!isShippable({ ...ok, source: { title: "T" } }));
  assert.ok(!isShippable({ ...ok, status: "needs-native-review" }));
  for (const x of cal.festivals) for (const g of wallOf(x)) assert.equal(g.status, "sourced");
  assert.ok(withheldOf(cal).length >= 1, "something is withheld, and it is listed");
  assert.ok(withheldOf(cal).every((h) => h.status === "needs-native-review"));
});
test("moved up needs finished work in a lower band, none in this one, and an unseen story", () => {
  const done = { "s1-01": { t: "x" } };
  const city = { bands: { "4-5": { start: "2026-10-01", done } } };
  assert.equal(movedUpFrom(city, "6-8"), "4-5");
  assert.equal(movedUpFrom({ bands: { "2-3": { done }, "4-5": { done } } }, "6-8"), "4-5"); // the highest lower band
  assert.equal(movedUpFrom(city, "6-8", { "remember:6-8": true }), "");
  assert.equal(movedUpFrom({ bands: { "4-5": { done }, "6-8": { done } } }, "6-8"), "");
  assert.equal(movedUpFrom({ bands: { "6-8": { done } } }, "4-5"), ""); // going down is not moving up
  assert.equal(movedUpFrom({ bands: { "4-5": { start: "2026-10-01", done: {} } } }, "6-8"), ""); // a start with no work
  assert.equal(movedUpFrom(city, "k-1"), "");
  assert.equal(movedUpFrom({ bands: {} }, "6-8"), "");
});
test("each district has its own motif, and sound off plays nothing and makes no audio context", () => {
  const keys = Object.keys(MOTIFS);
  assert.deepEqual(keys.sort(), ["Listening", "Reading", "Speaking", "Writing"]);
  assert.equal(new Set(keys.map((k) => JSON.stringify(MOTIFS[k].notes))).size, 4);
  for (const k of keys) {
    assert.equal(motifFor(k, false), null);
    assert.equal(motifFor(k, undefined), null);
    assert.ok(
      motifFor(k, true).notes.every(([hz, at, len]) => hz > 100 && hz < 2000 && len < 1 && at < 1),
    );
  }
  let made = 0;
  globalThis.window = {
    AudioContext: class {
      constructor() {
        made++;
      }
    },
  };
  assert.equal(playMotif("Listening", false), false);
  assert.equal(made, 0);
  delete globalThis.window;
});
