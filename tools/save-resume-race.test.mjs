// A loaded record is drawn a moment after it is found. A save in that moment used to replace the record with
// whatever was still on the screen: on a shared Chromebook, the previous student's work.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const engine = readFileSync(
  new URL("../shared/save-resume/save-resume-engine.js", import.meta.url),
  "utf8",
);
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

/** The engine on a page where Ana saved her work and Ben's is now on the screen. */
async function sharedDevice(t) {
  const { window } = new JSDOM("<!doctype html><title>Page</title><main><h1>Page</h1></main>", {
    url: "https://eduwonderlab.com/activity/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  t.after(() => window.close());
  window.scrollTo = () => {};
  window.console.log = () => {};
  window.eval(engine);
  const nsr = window.NeftSaveResume;
  const page = { work: "ana", nsr, window };
  nsr.registerStateProvider(() => ({ work: page.work }));
  nsr.registerStateRestorer((s) => {
    if (s) page.work = s.work;
  });
  nsr.init({ backend: "localStorage", activityId: "activity" });
  await settle();
  page.code = nsr.startNew("Student A", "");
  await nsr.save("manual");
  nsr.reset();
  page.work = "ben";
  page.stored = () =>
    Object.values({ ...window.localStorage })
      .filter((v) => v.includes('"saveCode"'))
      .map((v) => JSON.parse(v))
      .find((r) => r.saveCode === page.code).state.custom.p0.work;
  return page;
}

test("an autosave right after a code is typed keeps the saved work", async (t) => {
  const page = await sharedDevice(t);
  assert.equal((await page.nsr.resumeWithCode(page.code)).ok, true);
  await page.nsr.save("auto");
  assert.equal(page.stored(), "ana");
  await settle();
  assert.equal(page.work, "ana");
});

test("a record that never stored its own progress keeps the progress it had", async (t) => {
  const page = await sharedDevice(t);
  const [key, text] = Object.entries({ ...page.window.localStorage }).find(
    ([, v]) => v.includes('"saveCode"') && v.includes(page.code),
  );
  page.window.localStorage.setItem(
    key,
    JSON.stringify({ ...JSON.parse(text), state: {}, progressPercent: 40 }),
  );
  await page.nsr.resumeWithCode(page.code);
  await page.nsr.save("auto");
  assert.equal(JSON.parse(page.window.localStorage.getItem(key)).progressPercent, 40);
});

test("leaving the page right after a code is typed keeps the saved work", async (t) => {
  const page = await sharedDevice(t);
  await page.nsr.resumeWithCode(page.code);
  page.window.dispatchEvent(new page.window.Event("beforeunload"));
  assert.equal(page.stored(), "ana");
});

test("once the work is drawn, new work saves again", async (t) => {
  const page = await sharedDevice(t);
  await page.nsr.resumeWithCode(page.code);
  await settle();
  page.work = "ana, one more answer";
  await page.nsr.save("auto");
  assert.equal(page.stored(), "ana, one more answer");
});

test("a new session started before the work is drawn is left alone", async (t) => {
  const page = await sharedDevice(t);
  await page.nsr.resumeWithCode(page.code);
  page.nsr.startNew("Student B", "");
  await settle();
  assert.equal(page.work, "ben");
  await page.nsr.save("auto");
  assert.equal(page.stored(), "ana");
});
