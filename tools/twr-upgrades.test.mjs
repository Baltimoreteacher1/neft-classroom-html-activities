// TWR upgrades (2026-12-10): the classroom unit finder's TWR card link, the hub's subject lens and teacher bar, the
// writing-journey medallion, My Sentence Book, and the player's word bank, writing mirror and first-try streak.
// Real views in JSDOM, real content files.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const win = new JSDOM(
  "<main id='app'></main><div id='labLive'></div><div id='labToast' hidden></div>",
  { url: "https://lab.test/access-practice-lab/twr?grades=6-8&subject=Science&from=teacher" },
).window;
for (const key of [
  "window",
  "document",
  "localStorage",
  "location",
  "history",
  "navigator",
  "HTMLElement",
  "Node",
  "Event",
])
  Object.defineProperty(globalThis, key, { value: win[key], configurable: true, writable: true });
globalThis.CSS = { escape: (s) => String(s) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.innerHeight = 800;
globalThis.fetch = async (url) => ({
  ok: true,
  json: async () =>
    JSON.parse(await readFile(new URL(String(url).replace(/^\//, ""), ROOT), "utf8")),
});

const { twrBand, twrUrl } = await import("../access-teacher/classroom/units.js");
const view = await import("../access-practice-lab/src/views/twr.js");
const { toHtml } = await import("../access-practice-lab/src/util.js");
const X = await import("../access-practice-lab/src/twr/hub-extras.js");
const W = await import("../access-practice-lab/src/twr/write-tools.js");
const M = await import("../access-practice-lab/src/twr/model.js");

const app = document.getElementById("app");
const ctx = {
  band: "6-8",
  prefs: { lang: "en" },
  route: { view: "twr", id: "", setId: "" },
  setPrefs() {},
  rerender: () => draw(),
};
async function draw() {
  const out = await view.render(ctx);
  app.innerHTML = toHtml(out.html);
  return out;
}
const setUrl = (q) => history.replaceState(null, "", `/access-practice-lab/twr${q}`);

test("classroom grades map to the TWR picker bands and the link carries subject and teacher view", () => {
  assert.deepEqual(["K", "1", "2", "3", "4", "5", "6", "7", "8"].map(twrBand), [
    "K",
    "1",
    "2-3",
    "2-3",
    "4-5",
    "4-5",
    "6-8",
    "6-8",
    "6-8",
  ]);
  assert.equal(
    twrUrl("7", "Social Studies"),
    "/access-practice-lab/twr?grades=6-8&subject=Social+Studies&from=teacher",
  );
  assert.equal(twrUrl("K", "Nope"), "/access-practice-lab/twr?grades=K&from=teacher");
});

test("the hub opens on the subject's sets, in learning order, with the teacher bar", async () => {
  setUrl("?grades=6-8&subject=Science&from=teacher");
  localStorage.clear();
  await draw();
  const lane = [...app.querySelectorAll(".twr-lane-card a")];
  assert.ok(lane.length >= 6, `science lane has sets (${lane.length})`);
  for (const a of lane) assert.match(a.getAttribute("href"), /subject=Science&from=teacher/);
  assert.match(
    lane[0].getAttribute("href"),
    /\/twr\/sentence-sense\//,
    "lane starts at the first stage",
  );
  assert.ok(app.querySelector(".twr-teacher [data-twr-copy]"), "teacher bar has copy link");
  assert.doesNotMatch(
    app.querySelector("[data-twr-copy]").dataset.twrCopy,
    /from=teacher/,
    "student link has no teacher bar",
  );
  assert.equal(app.querySelector(".twr-subject.is-on")?.textContent.trim(), "Science");
  assert.match(
    app.querySelector("#twrStartH + p strong")?.textContent || "",
    /\S/,
    "start card names the science set",
  );
  assert.ok(app.querySelector('[data-progress-rive="twr"] svg'), "journey medallion SVG fallback");
});

test("students without the lens see no teacher bar and no lane; an empty subject says so", async () => {
  setUrl("?grades=6-8");
  await draw();
  assert.equal(app.querySelector(".twr-teacher"), null);
  assert.equal(app.querySelector(".twr-lane"), null);
  ctx.band = "K";
  setUrl("?grades=K&subject=Math");
  await draw();
  assert.ok(app.querySelector(".twr-lane-empty"), "K has no math sets: friendly note");
  ctx.band = "6-8";
});

test("finished writing appears in My Sentence Book, newest first, and the medallion counts it", async () => {
  localStorage.clear();
  const a = "g68-because-but-so-1";
  const b = "g68-expand-2";
  M.saveState(a, {
    step: 3,
    done: true,
    answers: { write: "Older sentence because reasons." },
    title: "Built to Sway",
    titleEs: "x",
  });
  await new Promise((r) => setTimeout(r, 5));
  M.saveState(b, { step: 3, done: true, answers: { write: "Newest sentence here." } });
  M.saveState("g68-combine-1", { step: 2, done: false, answers: { write: "Not finished." } });
  const book = X.sentenceBook("6-8");
  assert.deepEqual(
    book.map((p) => p.id),
    [b, a],
  );
  assert.equal(X.journeyView("6-8").done, 2);
  assert.equal(X.journeyView("6-8").level, 1, "both sets are in Build sentences");
  setUrl("?grades=6-8");
  await draw();
  assert.equal(app.querySelectorAll(".twr-book-page").length, 2);
  assert.match(app.querySelector(".twr-book-page").textContent, /Newest sentence/);
});

test("word bank, mirror and streak", () => {
  const w = {
    checks: [{ any: ["because"] }, { any: ["but", "however"] }, { any: ["so"] }, { min: 5 }],
  };
  assert.deepEqual(W.wordBank(w), ["because", "but", "however", "so"]);
  assert.deepEqual(W.wordBank({ say: true, checks: w.checks }), []);
  const parts = W.mirrorParts(w, "Bus is late because snow, so we wait. Business!");
  assert.deepEqual(
    parts.filter((p) => p.hit).map((p) => p.text),
    ["because", "so"],
    "whole words only",
  );
  assert.equal(
    parts.map((p) => p.text).join(""),
    "Bus is late because snow, so we wait. Business!",
  );
  assert.deepEqual(W.mirrorParts(w, "  "), []);
  const st = {
    checked: { i0: { ok: true }, i1: { ok: true }, i2: { ok: true } },
    tries: { i0: 1 },
  };
  assert.equal(W.firstTryStreak(st, 2), 2);
  assert.equal(W.firstTryStreak(st, 0), 0);
});

test("the word bank inserts at the caret and the finish step saves the set title for the book", async () => {
  localStorage.clear();
  setUrl("?grades=6-8");
  ctx.route = { view: "twr", id: "because-but-so", setId: "g68-because-but-so-1" };
  M.saveState("g68-because-but-so-1", {
    step: 2,
    i: 99,
    answers: {},
    checked: {},
    tries: {},
    done: false,
  });
  await draw();
  // This set opens on the three-lane builder; the word bank lives in the one-box view, one tap away.
  view.onClick({ target: app.querySelector('[data-prep-act="lanes-off"]') }, ctx);
  await new Promise((r) => setTimeout(r, 0));
  const ta = app.querySelector("#twrWrite");
  ta.value = "Cities adopt codes";
  ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener("input", (e) => view.onInput(e, ctx));
  const chip = app.querySelector('[data-prep-act="word"][data-word="because"]');
  assert.ok(chip, "because chip");
  view.onClick({ target: chip }, ctx);
  assert.equal(ta.value, "Cities adopt codes because ");
  assert.equal(app.querySelector("[data-twr-mirror] mark")?.textContent, "because");
  ta.value = "Cities adopt codes because quakes hit, but some ignore them, so buildings fall.";
  view.onInput({ target: ta }, ctx);
  view.onClick({ target: app.querySelector('.prep-steps-nav [data-prep-act="next"]') }, ctx);
  await new Promise((r) => setTimeout(r, 0));
  const st = M.loadState("g68-because-but-so-1");
  assert.equal(st.done, true);
  assert.equal(st.title, "Built to Sway");
  assert.ok(app.querySelector(".twr-book-note a[href*='#twr-book']"));
  view.unmount();
  ctx.route = { view: "twr", id: "", setId: "" };
});
