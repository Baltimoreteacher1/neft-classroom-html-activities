/** Math Fluency Lab in Chromium: every operation by mouse and by keyboard, step-by-step help, pen, saved work, Spanish, phone, axe. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { REPO_ROOT } from "../tools/lib/curriculum-source.mjs";
import { skipExit } from "../tools/lib/skip-exit.mjs";

let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch (error) {
  process.exit(skipExit(`Chromium did not start: ${error.message.split("\n")[0]}`, "npx playwright install chromium"));
}
const axe = createRequire(import.meta.url).resolve("axe-core");
const server = await createServer({ root: REPO_ROOT, logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}/math-fluency-lab/`;
const KEY = "math-fluency-lab:v1";
const f = (n, d) => ({ n, d });
const saved = (a, op, b, extra = {}) => ({
  lang: "en", a: f(3, 4), b: f(1, 6), op: "+",
  practice: { kind: op, level: 1, queue: [{ a, op, b }, { a: b, op, b: a }], log: [], missed: [], misses: 0, done: false },
  ...extra,
});
const errors = [];
async function open(hash, state, { width = 1366, height = 768, calm = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: calm ? "reduce" : "no-preference" });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Only the first load is seeded: a reload must find what the page saved itself.
  await page.addInitScript(([key, value]) => {
    if (sessionStorage.seeded) return;
    sessionStorage.seeded = "1";
    if (value) localStorage.setItem(key, JSON.stringify(value));
  }, [KEY, state]);
  await page.goto(`${base}#${hash}`, { waitUntil: "load" });
  await page.waitForSelector("#practice-stage .board", { state: "attached" });
  return page;
}
const S = "#practice-stage";
const status = (page) => page.locator(`${S} .stage-say`).innerText();
const cut = (page, who, times) => page.locator(`${S} [data-cut=${who}][data-by="1"]`).click({ clickCount: 1 }).then(() => (times > 1 ? cut(page, who, times - 1) : null));
async function drag(page, from, to) {
  const [x, y] = [await page.locator(from).boundingBox(), await page.locator(to).boundingBox()];
  await page.mouse.move(x.x + 12, x.y + x.height / 2);
  await page.mouse.down();
  await page.mouse.move(x.x + 30, x.y + x.height / 2 + 30, { steps: 3 });
  await page.mouse.move(y.x + 40, y.y + y.height / 2, { steps: 6 });
  await page.mouse.up();
}
async function answer(page, n, d) {
  await page.fill("#ans-n", String(n));
  await page.fill("#ans-d", String(d));
  await page.click("#check");
}
async function a11y(page, name) {
  await page.waitForTimeout(700); // let the entrance fade finish, or axe reads half-faded colors
  await page.addScriptTag({ path: axe });
  const bad = await page.evaluate(async () => (await window.axe.run(document.querySelector("main"), { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary}`));
  assert.deepEqual(bad, [], name);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: no sideways scroll`);
}

const journeys = {
  async "add by mouse, wrong then right, reload"() {
    const page = await open("practice", saved(f(3, 4), "+", f(5, 6)));
    assert.match(await status(page), /different sizes/);
    // The whole workspace fits on a Chromebook screen.
    const say = await page.locator(`${S} .stage-say`).boundingBox();
    assert.ok(say.y + say.height <= 768);
    await answer(page, 8, 10);
    assert.match(await page.locator("#say").innerText(), /Not yet/);
    await cut(page, "a", 2);
    await cut(page, "b", 1);
    assert.equal(await page.locator(`${S} .srow.match`).count(), 2);
    await drag(page, `${S} button.block.a`, `${S} .tray`);
    await drag(page, `${S} button.block.b`, `${S} .tray`);
    assert.equal(await page.locator(`${S} .pieces .block`).count(), 2);
    assert.match(await status(page), /Count the colored pieces/);
    await page.waitForTimeout(700);
    // The two amounts really are 3/4 and 5/6 long, end to end.
    const [track, a, b] = await page.evaluate((s) => [".tray", ".pieces .a", ".pieces .b"].map((q) => document.querySelector(`${s} ${q}`).getBoundingClientRect()).map((r) => [r.left, r.width]), S);
    assert.ok(Math.abs(a[1] / track[1] - 3 / 8) < 0.01 && Math.abs(b[1] / track[1] - 5 / 12) < 0.01 && Math.abs(a[0] + a[1] - b[0]) < 1.5);
    await page.reload();
    await page.waitForSelector(`${S} .pieces .block`);
    assert.equal(await page.locator(`${S} .pieces .block`).count(), 2, "work on the picture comes back");
    await answer(page, 19, 12);
    assert.match(await page.locator("#say").innerText(), /Correct|Yes|right/i);
    assert.ok(await page.locator("#next").isVisible());
    await a11y(page, "practice solved");
    await page.click("#next");
    assert.equal(await page.locator(`${S} .pieces .block`).count(), 0, "the next problem starts clean");
  },
  async "subtract and divide by keyboard"() {
    const page = await open("practice", saved(f(3, 4), "−", f(1, 6)));
    const press = async (sel, key = "Enter") => {
      await page.focus(sel);
      await page.keyboard.press(key);
    };
    await press(`${S} button.block.b`);
    assert.match(await status(page), /first/i);
    await press(`${S} button.block.a`);
    await press(`${S} button.block.b`, "Space");
    assert.equal(await page.locator(`${S} .pieces .gone`).count(), 1);
    await page.locator('input[name=kind][value="÷"]').focus();
    const two = await open("practice", saved(f(5, 6), "÷", f(1, 3)));
    for (let i = 0; i < 3; i += 1) {
      await two.focus(`${S} [data-do=group]`);
      await two.keyboard.press("Enter");
    }
    assert.equal(await two.locator(`${S} .grp:not(.ghost)`).count(), 2);
    assert.equal(await two.locator(`${S} .grp.ghost`).count(), 1);
    await cut(two, "b", 1);
    assert.match(await status(two), /How much of it is filled/);
    await answer(two, 5, 2);
    assert.ok(await two.locator("#next").isVisible());
  },
  async "multiply by mouse and by arrow keys"() {
    const page = await open("practice", saved(f(2, 3), "×", f(3, 4)));
    await page.focus(".handle.cols");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.focus(".handle.rows");
    for (let i = 0; i < 3; i += 1) await page.keyboard.press("ArrowDown");
    assert.match(await status(page), /matches the problem/);
    await page.click(`${S} [data-do=reset]`);
    const r = await page.locator(`${S} .frames rect`).boundingBox();
    await page.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.6);
    assert.match(await status(page), /matches the problem/);
    await a11y(page, "multiply");
  },
  async "every step of help, for every operation"() {
    for (const [a, op, b, steps] of [[f(3, 4), "+", f(5, 6), 5], [f(3, 4), "−", f(1, 6), 5], [f(2, 3), "×", f(3, 4), 3], [f(3, 4), "÷", f(1, 3), 6]]) {
      const page = await open("practice", saved(a, op, b), { calm: true });
      await page.click("#practice-open");
      const walk = page.locator("#practice-walk");
      assert.equal(await walk.locator(".rail li").count(), steps, op);
      const input = await walk.locator(".row input").boundingBox();
      const tray = await page.locator(`${S} .board`).boundingBox();
      assert.ok(input.y > 64 && input.y + input.height < 768 && tray.y > 0 && tray.y + tray.height < 768, `${op}: question and picture are both on screen`);
      await walk.locator("input").fill("999");
      await page.keyboard.press("Enter");
      assert.match(await walk.locator(".walk-hint").innerText(), /Not yet\. .{8,}/);
      if (op === "+") {
        // Matching the bars answers the first question.
        await cut(page, "a", 2);
        await cut(page, "b", 1);
        await walk.locator('.rail [data-step="1"][aria-current]').waitFor();
        await a11y(page, "help");
      }
      while (await walk.locator("[data-do=show]").count()) await walk.locator("[data-do=show]").click();
      assert.equal(await walk.locator('.rail [aria-current]').getAttribute("data-step"), String(steps - 1));
      assert.ok((await walk.locator(".work li").count()) >= (op === "×" ? 3 : 2));
      await walk.locator("[data-do=back]").click();
      assert.equal(await walk.locator('.rail [aria-current]').getAttribute("data-step"), String(steps - 2));
      await walk.locator("[data-do=close]").click();
      assert.equal(await page.evaluate(() => document.activeElement.id), "practice-open");
      await page.context().close();
    }
  },
  async "pen, eraser, undo, full screen"() {
    const page = await open("practice", saved(f(1, 2), "+", f(1, 3)));
    const inked = () => page.evaluate(() => {
      const c = document.getElementById("ink");
      return c.getContext("2d").getImageData(0, 0, c.width, c.height).data.some((v) => v);
    });
    const stroke = async () => {
      const r = await page.locator("#ink").boundingBox();
      await page.mouse.move(r.x + 200, r.y + 60);
      await page.mouse.down();
      await page.mouse.move(r.x + 320, r.y + 120, { steps: 5 });
      await page.mouse.up();
    };
    await page.locator(".toolbar label", { hasText: "Pen" }).click();
    await stroke();
    assert.ok(await inked());
    await page.click("#ink-undo");
    assert.ok(!(await inked()));
    await stroke();
    await page.click("#ink-clear");
    assert.ok(!(await inked()));
    await page.locator(".toolbar label", { hasText: "Move" }).click();
    await page.click("#bigger");
    await drag(page, `${S} button.block.a`, `${S} .tray`);
    assert.equal(await page.locator(`${S} .pieces .block`).count(), 1);
    await page.keyboard.press("Escape");
    assert.ok(await page.locator(".top").isVisible());
  },
  async "a shaky tap, and pen marks that stay put"() {
    const page = await open("practice", saved(f(2, 3), "×", f(3, 4)));
    const r = await page.locator(`${S} .frames rect`).boundingBox();
    const [x, y] = [r.x + r.width * 0.36, r.y + r.height * 0.53];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 1, y + 1);
    await page.mouse.up();
    assert.match(await status(page), /matches the problem/);

    const two = await open("practice", saved(f(3, 4), "+", f(5, 6)), { calm: true });
    // How far the ink is from the middle of the answer bar, in shares of the bar.
    const off = () => two.evaluate((s) => {
      const c = document.getElementById("ink");
      const { width, height, data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
      const rows = [];
      for (let i = 3; i < data.length; i += 4) if (data[i]) rows.push(Math.floor(i / 4 / width));
      const box = c.getBoundingClientRect();
      const bar = document.querySelector(`${s} .tray`).getBoundingClientRect();
      const mid = box.top + ((rows.reduce((a, b) => a + b, 0) / rows.length) * box.height) / height;
      return Math.abs(mid - (bar.top + bar.height / 2)) / bar.height;
    }, S);
    await two.locator(".toolbar label", { hasText: "Pen" }).click();
    const bar = await two.locator(`${S} .tray`).boundingBox();
    await two.mouse.move(bar.x + 40, bar.y + bar.height / 2);
    await two.mouse.down();
    await two.mouse.move(bar.x + 160, bar.y + bar.height / 2, { steps: 4 });
    await two.mouse.up();
    assert.ok((await off()) < 0.1);
    await answer(two, 8, 10);
    await two.waitForTimeout(200);
    assert.ok(await two.locator(`${S} .guess`).isHidden() || (await off()) < 0.1, "after a wrong answer");
    await two.click("#bigger");
    await two.waitForTimeout(300);
    assert.ok((await off()) < 0.1, "in full screen");
    await two.focus("#ink-undo");
    await two.keyboard.press("Enter");
    assert.equal(await two.evaluate(() => document.activeElement.name), "tool");
  },
  async "help still counts after a skip, and full screen ends with the set"() {
    const page = await open("practice", saved(f(1, 2), "+", f(1, 4)));
    await page.click("#practice-open");
    await page.click("#practice-walk [data-do=close]");
    await page.click("#skip-one");
    await page.reload();
    await page.waitForSelector(`${S} .board`);
    await page.click("#bigger");
    for (let i = 0; i < 2; i += 1) {
      await answer(page, 3, 4);
      await page.click("#next");
    }
    assert.match(await page.locator("#results-title").innerText(), /1 of 2/);
    assert.ok(await page.locator(".top").isVisible());
  },
  async "a resume code brings everything back"() {
    const page = await open("practice", saved(f(3, 4), "+", f(5, 6)));
    await page.click("#practice-open");
    await page.click("#practice-walk [data-do=close]");
    await page.click("#skip-one");
    await cut(page, "a", 1);
    await page.click(`${S} button.block.a`);
    await page.fill("#ans-n", "7");
    const panel = () => page.locator(".nsr-launcher-label").click();
    await panel();
    await page.fill("#nsr-name", "Test T.");
    await page.click("#nsr-start");
    const code = await page.locator("#nsr-code").innerText();
    await page.click("#nsr-savebtn");
    await page.waitForTimeout(300);
    await page.click("#nsr-switch");
    await page.click("#nsr-close");
    // Another student's set and pen marks are on the screen when the code is typed.
    await page.locator("label", { has: page.locator('input[name=kind][value="×"]') }).click();
    await page.locator(".toolbar label", { hasText: "Pen" }).click();
    const r = await page.locator("#ink").boundingBox();
    await page.mouse.move(r.x + 60, r.y + 60);
    await page.mouse.down();
    await page.mouse.move(r.x + 160, r.y + 90, { steps: 4 });
    await page.mouse.up();
    assert.ok(await page.locator("#ink-undo").isEnabled());
    await panel();
    await page.fill("#nsr-code-in", code);
    await page.click("#nsr-continue");
    await page.waitForSelector(`${S} .pieces .a`);
    assert.ok(await page.locator("#ink-undo").isDisabled(), "old pen marks are gone");
    assert.equal(await page.locator(`${S} [data-row=a] output`).innerText(), "2");
    assert.equal(await page.inputValue("#ans-n"), "7");
    await page.click("#nsr-close");
    for (let i = 0; i < 2; i += 1) {
      await answer(page, 19, 12);
      await page.click("#next");
    }
    assert.match(await page.locator("#results-title").innerText(), /1 of 2/);
  },
  async "playing the steps never pulls the student back"() {
    const page = await open("practice", saved(f(3, 4), "+", f(5, 6)));
    await page.click("#practice-open");
    await page.click("#practice-walk [data-do=play]");
    await page.click("#ans-n");
    await page.keyboard.type("1");
    await page.waitForTimeout(5600);
    await page.keyboard.type("9");
    assert.equal(await page.inputValue("#ans-n"), "19");
    const step = () => page.locator("#practice-walk .rail [aria-current]").getAttribute("data-step");
    const at = await step();
    await page.click("#practice-walk [data-do=play]");
    assert.equal(await step(), String(Number(at) + 1));
    await page.click('.top nav a[href="#words"]');
    await page.waitForTimeout(5600);
    assert.equal(await step(), String(Number(at) + 1), "stops on another tab");
  },
  async "work saved by the old page still opens"() {
    const old = saved(f(1, 2), "+", f(1, 4), { a: f(5, 6), op: "×", goal: 2 });
    old.practice.log = [1];
    const page = await open("practice", old);
    assert.match(await page.locator("#count").innerText(), /2 of 2/);
    assert.equal((await page.locator("#question").innerText()).replace(/\s/g, "").slice(0, 2), "14");
    const broken = saved(f(1, 2), "+", f(1, 4));
    broken.practice.work = { ka: "<b>", groups: 9 };
    const two = await open("practice", broken);
    assert.match(await status(two), /different sizes/);
  },
  async "wall quest, Picture It, ratios"() {
    const page = await open("equal", null);
    await page.click("#quest");
    await page.click('#wall [data-n="2"][data-d="4"]');
    await a11y(page, "wall");
    await page.click("#lang");
    assert.match(await page.locator("#wall-why").innerText(), /Encontraste 1 de/);
    await page.click("#lang");
    await page.goto(`${base}#explore`);
    await page.waitForSelector("#model .bar");
    const bar = await page.locator("#model .bar").first().boundingBox();
    const before = await page.locator("#a-n").innerText();
    await page.mouse.move(bar.x + bar.width * 0.74, bar.y + bar.height / 2);
    await page.mouse.down();
    await page.mouse.move(bar.x + bar.width * 0.26, bar.y + bar.height / 2, { steps: 6 });
    await page.mouse.up();
    assert.notEqual(await page.locator("#a-n").innerText(), before);
    // Pulling past 1 whole changes the scale once. After that the bar follows the hand again.
    const end = () => page.locator("#model .bar").first().locator("i").last().boundingBox().then((r) => r.x + r.width);
    await page.mouse.move((await end()) - 4, bar.y + bar.height / 2);
    await page.mouse.down();
    const start = (await end()) - 4;
    await page.mouse.move(start + bar.width, bar.y + bar.height / 2, { steps: 20 });
    await page.waitForTimeout(400);
    const [n1, e1] = [Number(await page.locator("#a-n").innerText()), await end()];
    await page.mouse.move(start + bar.width - bar.width / 4, bar.y + bar.height / 2, { steps: 5 });
    await page.waitForTimeout(400);
    const [n2, e2] = [Number(await page.locator("#a-n").innerText()), await end()];
    await page.mouse.up();
    assert.ok(n1 > n2 && Math.abs(e1 - e2 - bar.width / 4) < bar.width / 6, `pull: ${n1} to ${n2}, ${e1} to ${e2}`);
    await a11y(page, "explore");
    await page.click("#explore-open");
    await page.waitForSelector("#explore-walk .rail");
    await a11y(page, "explore help");
    await page.goto(`${base}#ratios`);
    await page.click("#batch-more");
    await page.click("#batch-more");
    assert.equal(await page.locator("#batches .group").count(), 3);
    assert.equal(await page.locator(".graph .ghost").count(), 1);
    await a11y(page, "ratios");
    await page.click("#ratio-open");
    await page.waitForSelector("#ratio-walk .walk-picture .group");
    await a11y(page, "ratio help");
  },
  async "a clean set earns a star and offers the next level"() {
    const queue = Array.from({ length: 8 }, () => ({ a: f(1, 4), op: "+", b: f(1, 4) }));
    const practice = { kind: "+", level: 1, queue, log: [1, 1, 1, 1, 1, 1, 1], missed: [], misses: 0, done: false };
    const page = await open("practice", saved(f(1, 4), "+", f(1, 4), { practice }));
    await answer(page, 1, 2);
    await page.click("#next");
    assert.equal(await page.locator("#results-star").isVisible(), true);
    assert.equal(await page.locator("[name=level][value='1']").getAttribute("aria-label"), "Easy, star earned");
    await a11y(page, "star results");
    await page.click("#level-up");
    assert.equal(await page.locator("[name=level][value='2']").isChecked(), true);
    await page.waitForTimeout(600);
    await page.reload();
    await page.waitForSelector("#practice-stage .board", { state: "attached" });
    assert.equal(await page.locator("label[data-star]").count(), 1, "the star is still there after a reload");
    assert.match(await page.locator("footer a").innerText(), /More math practice/);
  },
  async "a star is kept without Finish and leaves with the student"() {
    const queue = Array.from({ length: 8 }, () => ({ a: f(1, 4), op: "+", b: f(1, 4) }));
    const practice = { kind: "+", level: 1, queue, log: [1, 1, 1, 1, 1, 1, 1], missed: [], misses: 0, done: false };
    // Both ways of leaving a session in the Save / Resume panel.
    for (const button of ["#nsr-switch-student", "#nsr-switch"]) {
      const page = await open("practice", saved(f(1, 4), "+", f(1, 4), { practice }));
      page.on("dialog", (d) => d.accept());
      await page.click("#nsr-launcher");
      await page.fill("#nsr-name", "Test A");
      await page.locator("#nsr-start").evaluate((el) => el.click());
      await answer(page, 1, 2);
      assert.equal(await page.locator("label[data-star]").count(), 1, "earned on the eighth answer");
      await page.locator(button).evaluate((el) => el.click());
      assert.equal(await page.locator("label[data-star]").count(), 0, button);
      assert.equal(await page.locator("#ans-n").inputValue(), "", button);
      await page.reload();
      await page.waitForSelector("#practice-stage .board", { state: "attached" });
      assert.equal(await page.locator("label[data-star]").count(), 0, `${button}: still gone after a reload`);
    }
  },
  async "missed problems come back with a picture, and each place can be read aloud"() {
    const queue = Array.from({ length: 8 }, () => ({ a: f(1, 4), op: "+", b: f(1, 2) }));
    const practice = { kind: "+", level: 1, queue, log: [1, 1, 1, 1, 1, 1, 1], missed: [queue[0]], misses: 0, done: false };
    for (const [lang, over, why] of [["en", " over ", "See why"], ["es", " sobre ", "Ver por qué"]]) {
      const page = await open("practice", saved(f(1, 4), "+", f(1, 2), { lang, practice }));
      await page.evaluate(() => {
        window.said = [];
        speechSynthesis.speak = (u) => window.said.push(u.text);
      });
      await page.click("[data-read*='#question']");
      assert.ok((await page.evaluate(() => window.said.at(-1))).includes(`1${over}4`), "the problem is read as fractions");
      await answer(page, 3, 4);
      await page.click("#next");
      assert.equal(await page.locator("#results-list summary .more-why").innerText(), why);
      assert.ok(await page.locator("#results-list details[open] .model .bar").count(), "the finished picture is there");
      await a11y(page, `${lang} review`);
      await page.click("[data-read*='#results-title']");
      assert.ok((await page.evaluate(() => window.said.at(-1))).includes(`3${over}4`), "the reason is read too");
      for (const [hash, read] of [["ratios", "#story"], ["explore", "#goal-text"]]) {
        await page.goto(`${base}#${hash}`);
        await page.click(`[data-read*='${read}']`);
        assert.ok((await page.evaluate(() => window.said.at(-1))).length > 30, `${hash} is read`);
      }
    }
  },
  async "floating buttons never cover the work on a laptop"() {
    const page = await open("explore", null, { width: 1366, height: 768 });
    await page.waitForSelector("#nsr-launcher");
    const covered = await page.evaluate(
      () => document.querySelector("#nsr-root").getBoundingClientRect().top < document.querySelector("main").getBoundingClientRect().bottom - 1,
    );
    assert.equal(covered, false);
  },
  async "Spanish on a phone"() {
    const page = await open("practice", saved(f(3, 4), "÷", f(1, 3), { lang: "es" }), { width: 390, height: 844, calm: true });
    assert.equal(await page.evaluate(() => document.documentElement.lang), "es");
    await a11y(page, "phone practice");
    await page.click("#practice-open");
    assert.ok((await status(page)).length > 10, "the picture's message is still there for a screen reader");
    const [stage, title] = [await page.locator(`${S} .track`).first().boundingBox(), await page.locator("#practice-walk h2").boundingBox()];
    assert.ok(stage.y >= 0 && title.y > stage.y + stage.height && title.y < 600, "picture and step are both in sight");
    for (const tab of ["ratios", "explore", "equal", "words"]) {
      await page.goto(`${base}#${tab}`);
      await a11y(page, `phone ${tab}`);
    }
  },
};

const only = process.argv[2];
try {
  const names = Object.keys(journeys).filter((n) => !only || n.includes(only));
  const results = await Promise.allSettled(names.map((n) => journeys[n]()));
  const failed = results.flatMap((r, i) => (r.status === "rejected" ? [`✗ ${names[i]}\n${r.reason?.stack || r.reason}`] : []));
  if (failed.length) console.error(failed.join("\n\n"));
  assert.deepEqual([...new Set(errors)], [], "no page errors");
  assert.equal(failed.length, 0, `${failed.length} of ${names.length} journeys failed`);
  console.log(`math-fluency-lab browser: ${names.length} journeys passed`);
} finally {
  await browser.close();
  await server.close();
}
