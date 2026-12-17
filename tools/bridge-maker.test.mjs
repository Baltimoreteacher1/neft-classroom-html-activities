// Episode Maker: the .bridge rules, the analysis feedback, the independent record and the device-only storage. Runs the page's own modules.
import assert from "node:assert/strict";
import test from "node:test";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  key: (i) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
};
const B = await import("../access-practice-lab/src/bridge-city/bridge-file.js");
const L = await import("../access-practice-lab/src/bridge-city/maker-labels.js");
const St = await import("../access-practice-lab/src/bridge-city/maker-store.js");
const { loadLedger } = await import("../access-practice-lab/src/lang/ledger.js");
const { loadCity } = await import("../access-practice-lab/src/bridge-city/state.js");
const { goodFile, goodFiles, maliciousFiles } = await import("./city/bridge-fixtures.mjs");
const { default: registry } = await import("../shared/flags/registry.js");

test("good files open and every malicious file is refused", () => {
  for (const f of goodFiles()) assert.equal(B.parseFile(JSON.stringify(f)).ok, true, f.title);
  const bad = maliciousFiles();
  assert.ok(bad.length >= 40);
  for (const [name, text] of bad) assert.equal(B.parseFile(text).ok, false, name);
});
test("a saved file opens again with the same words, and unknown keys never survive", () => {
  const r = B.parseFile(JSON.stringify(goodFile()));
  assert.deepEqual(B.parseFile(B.toFileText(r.episode)).episode, r.episode);
  assert.deepEqual(Object.keys(r.episode), [
    "bridge",
    "kind",
    "band",
    "title",
    "by",
    "klu",
    "made",
    "open",
    "ask",
    "need",
    "strong",
    "weak",
  ]);
});
test("the size cap is checked before the text is read", () => {
  assert.equal(B.parseFile("x".repeat(B.MAX_BYTES + 1)).code, "size");
});
test("the Maker is for the bands that type: k-1 is refused", () => {
  assert.deepEqual([...B.MAKER_BANDS], ["2-3", "4-5", "6-8"]);
  assert.equal(B.parseFile(JSON.stringify(goodFile({ band: "k-1" }))).ok, false);
});
test("a draft in storage is made safe to edit and a blank draft is not yet whole", () => {
  const fixed = B.fixDraft({
    title: "  A   title ",
    open: [{ at: "nowhere", cast: [["villain", "x"]], t: "hi" }],
    strong: 5,
  });
  assert.equal(fixed.title, "A title");
  assert.equal(fixed.open[0].at, "plaza");
  assert.ok(fixed.open.length >= 2 && fixed.strong.panels.length >= 1);
  assert.ok(B.problems(B.tidied(B.blankEpisode())).length > 0);
});
test("the answer goes the way the words go: waits, strong, weak", () => {
  const ep = goodFile();
  assert.equal(B.answerPath(ep, "Hi"), "hint");
  assert.equal(B.answerPath(ep, "Please give me bread today"), "strong");
  assert.equal(B.answerPath(ep, "Give me bread now"), "weak");
});
test("every art name has a label in both languages and the picture words match the choices", () => {
  assert.deepEqual(L.missingLabels(), []);
  const p = goodFile().open[0];
  assert.match(L.altOf(p, 0), /market/);
  assert.match(L.altOf(p, 1), /mercado/);
});
test("feedback: On my own shows no sentence starters, With help may", () => {
  const f = (made) => B.feedbackOf(goodFile({ made }));
  assert.equal(f("alone").stage, "independent");
  assert.ok(f("alone").moves.every((m) => m.frame === ""));
  assert.equal(f("help").stage, "supported");
  assert.equal(f("alone").moves.length <= 2, true);
});
test("On my own is recorded as independent, With help as supported, counts only, and the Path does not move", () => {
  mem.clear();
  const before = JSON.stringify(loadCity());
  const alone = St.recordMade({ id: "d1", recorded: false, ep: goodFile({ made: "alone" }) });
  const helped = St.recordMade({ id: "d2", recorded: false, ep: goodFile({ made: "help" }) });
  assert.equal(alone.recorded && helped.recorded, true);
  const entries = loadLedger().entries.filter((e) => e.task.startsWith("maker:"));
  assert.deepEqual(
    entries.map((e) => e.stage),
    ["independent", "supported"],
  );
  assert.ok(!JSON.stringify(entries).includes("Amara"), "no sentence reaches the ledger");
  assert.equal(
    JSON.stringify(loadCity()),
    before,
    "no episode is marked done and no word is added",
  );
});
test("the shelf holds files from this device, re-checks them on the way out and has a cap", () => {
  mem.clear();
  const ep = B.parseFile(JSON.stringify(goodFile())).episode;
  for (let i = 0; i < St.MAX_SHELF; i++) assert.equal(St.addToShelf(ep).ok, true);
  assert.equal(St.addToShelf(ep).code, "full");
  mem.set(
    St.SHELF_KEY,
    JSON.stringify({ v: 1, items: [{ id: "x", ep: { ...ep, title: "<script>" } }] }),
  );
  assert.equal(St.loadShelf().length, 0, "a hand-edited shelf cannot put markup on the projector");
});
test("the flag is a kill switch (off by default in the registry), sends nothing and needs the Path", () => {
  const f = registry.flags.find((x) => x.key === "memorable_episode_maker");
  assert.ok(f);
  assert.equal(f.default, false);
  assert.equal(f.killSwitch, true);
  assert.equal(f.sendsStudentContent, false);
  assert.deepEqual(f.requires, ["season_path"]);
  assert.equal(f.environments.production, true); // on for everyone since 2026-12-17 (Joel: "I want them all live"); the kill switch is this flag
});
