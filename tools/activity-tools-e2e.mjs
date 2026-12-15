// My tools in a real browser: draw, look up words, take notes and record while a listening activity plays.
// Usage: node tools/activity-tools-e2e.mjs [--shots=<dir>]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startStudioServer } from "./lib/bcpss-studio-serve.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });

// Speech that behaves like the real single channel: it stays "speaking" until cancelled or ended by the test.
const SPEECH = () => {
  const s = { speaking: false, spoken: [], cancels: 0, cur: null };
  s.speak = (u) => {
    s.speaking = true;
    s.cur = u;
    s.spoken.push(u.text);
    setTimeout(() => u.onstart?.({}), 0);
  };
  s.cancel = () => {
    if (s.speaking) s.cancels++;
    s.speaking = false;
    const u = s.cur;
    s.cur = null;
    if (u) setTimeout(() => u.onerror?.({ error: "canceled" }), 0);
  };
  s.finish = () => {
    s.speaking = false;
    const u = s.cur;
    s.cur = null;
    u?.onend?.({});
  };
  Object.assign(s, {
    getVoices: () => [{ name: "Test", lang: "en-US", default: true, localService: true }],
    addEventListener() {},
    removeEventListener() {},
    pause() {},
    resume() {},
  });
  Object.defineProperty(window, "speechSynthesis", { value: s });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
    addEventListener(n, f) {
      this[`on${n}`] = f;
    }
  };
};

const server = await startStudioServer(ROOT);
const browser = await chromium.launch();
let failed = 0;
const step = async (name, fn) => {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (err) {
    failed++;
    console.log(
      `FAIL ${name}\n     ${String(err.message).split("\n").slice(0, 8).join("\n     ")}`,
    );
  }
};
const axe = async (page, where) => {
  await page.addScriptTag({ path: AXE });
  const v = await page.evaluate(async () =>
    (
      await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })
    ).violations.map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 120)}`),
  );
  assert.deepEqual(v, [], where);
};
const fits = async (page, where) => {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  assert.ok(over <= 1, `${where}: ${over}px of sideways scroll`);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll(".at-bar button,.at-drawer button,.at-levels button")]
      .map((b) => [b.textContent, b.getBoundingClientRect()])
      .filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5))
      .map(([t]) => t),
  );
  assert.deepEqual(small, [], `${where}: small buttons`);
};

const UNIT = "g4-ela-u1";
const detail = await (await fetch(`${server.origin}/api/bcpss/units/${UNIT}`)).json();
const acts = detail.detail?.studio?.activities || detail.studio?.activities || [];
const listenAt = acts.findIndex((a) => a.kind === "dictogloss") + 1;
assert.ok(listenAt > 0, `${UNIT} has a dictogloss`);

for (const [w, h] of [
  [1366, 768],
  [768, 1024],
  [360, 740],
]) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  await context.addInitScript(SPEECH);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(e.message));
  const shot = (n) => shots && page.screenshot({ path: `${shots}/${n}-${w}.png` });
  const tab = (id) => page.locator(`.at-drawer [data-tool="${id}"]`);
  await page.goto(
    `${server.origin}/bcpss-teachers/language-studio/?unit=${UNIT}&level=l1_2&a=${listenAt}`,
  );

  await step(`${w}: nothing is open at first, and the three levels show`, async () => {
    await page.locator(".at-bar").waitFor();
    assert.equal(await page.locator(".at-drawer").isVisible(), false);
    assert.equal(await page.locator("#stLevel button").count(), 3);
    await fits(page, "closed");
    await shot("closed");
  });
  await step(
    `${w}: the story keeps playing while the student draws, labels, looks up a word and takes notes`,
    async () => {
      await page.locator(".ow-listen button").first().click();
      await page.waitForFunction(() => window.speechSynthesis.speaking);
      const before = await page.evaluate(() => window.speechSynthesis.cancels);
      await page.locator('.at-bar [data-tool="draw"]').click();
      const pad = page.locator(".at-drawer .at-canvas");
      await pad.scrollIntoViewIfNeeded();
      const box = await pad.boundingBox();
      await page.mouse.move(box.x + 40, box.y + 40);
      await page.mouse.down();
      for (let i = 1; i <= 12; i++)
        await page.mouse.move(box.x + 40 + i * 8, box.y + 40 + Math.sin(i) * 20);
      await page.mouse.up();
      assert.equal(await page.locator(".at-drawer .at-paper path").count(), 1);
      await page.locator(".at-drawer .at-more summary").click();
      await page.locator(".at-drawer .at-more .at-btn").first().click();
      const label = page.locator(".at-drawer .at-label").first();
      const left = await label.evaluate((n) => n.style.left);
      await label.focus();
      await page.keyboard.press("ArrowRight");
      assert.notEqual(await label.evaluate((n) => n.style.left), left, "arrow keys move a label");
      await shot("draw");
      await tab("words").click();
      await page.locator(".at-words button").first().click();
      const note = (await page.locator(".at-drawer .at-note").allInnerTexts()).join(" ");
      assert.match(note, /still playing/);
      await page.locator(".at-words button").nth(1).click();
      await shot("words");
      await tab("notes").click();
      const area = page.locator(".at-notes textarea");
      assert.ok((await area.inputValue()).length > 1, "a word went to the notes");
      await area.fill("storm, boat, help");
      await shot("notes");
      await fits(page, "open");
      assert.equal(
        await page.evaluate(() => window.speechSynthesis.cancels),
        before,
        "a tool cut the story off",
      );
      assert.equal(await page.evaluate(() => window.speechSynthesis.speaking), true);
    },
  );
  await step(`${w}: accessible while open`, () => axe(page, "open panel"));
  await step(`${w}: Escape closes the panel, focus returns, notes reach the Jot step`, async () => {
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => window.speechSynthesis.speaking && window.speechSynthesis.finish());
      await page.waitForTimeout(80);
    }
    await page.locator(".at-notes textarea").focus();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".at-drawer").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.where), "bar");
    await page.getByRole("button", { name: /Next: Jot/ }).click();
    assert.equal(
      await page.getByRole("textbox", { name: "My notes" }).inputValue(),
      "storm, boat, help",
    );
  });
  await step(`${w}: work is still there after a reload`, async () => {
    await page.reload();
    await page.locator('.at-bar [data-tool="draw"]').click();
    assert.equal(await page.locator(".at-drawer .at-paper path").count(), 1);
    assert.equal(await page.locator(".at-drawer .at-label").count(), 1);
  });
  await step(`${w}: the level choice is remembered`, async () => {
    await page.getByRole("button", { name: "Close my tools" }).click();
    await page.locator("#stLevel button").last().click();
    assert.equal(await page.evaluate(() => localStorage.getItem("lp:my-level")), "l5_6");
  });

  await page.goto(
    `${server.origin}/bcpss-teachers/studio/play/#a=g1-science-plant-needs-sort&mode=student`,
  );
  await step(`${w}: a Teacher Studio activity has three levels and the tools`, async () => {
    await page.locator(".at-bar").waitFor();
    assert.equal(await page.locator("[data-my-level]").count(), 3);
    assert.equal(await page.locator('[data-my-level="l5_6"]').getAttribute("aria-pressed"), "true");
    await page.locator('[data-my-level="l1_2"]').click();
    assert.equal(await page.locator('[data-my-level="l1_2"]').getAttribute("aria-pressed"), "true");
    await fits(page, "teacher studio");
    await shot("studio-play");
    await axe(page, "teacher studio");
  });
  await step(`${w}: no page errors`, async () => assert.deepEqual(errors, []));
  await context.close();
}
await browser.close();
await server.close();
console.log(failed ? `${failed} failed` : "activity tools: all checks passed");
process.exit(failed ? 1 : 0);
