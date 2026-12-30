// Three things a family meets on a phone: named answer groups, large text, and a clear Check button.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import test, { after } from "node:test";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const MIME = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((request, response) => {
  let file = normalize(join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isDirectory())
    file = join(file, "index.html");
  if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", MIME[extname(file)] || "application/octet-stream");
  createReadStream(file).pipe(response);
});

let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  skipExit(`no browser: ${error.message.split("\n")[0]}`);
}
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

after(async () => {
  await browser.close();
  server.close();
});

async function open(lesson, { width = 375, text = 100 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 667 } });
  const page = await context.newPage();
  await page.goto(`${origin}/lessons/${lesson}/homework.html?start=problem`, { waitUntil: "load" });
  if (text !== 100) await page.addStyleTag({ content: `html { font-size: ${text}% }` });
  await page.locator("#problem_0 .problem-stem").waitFor();
  await page.waitForTimeout(3000);
  return page;
}

test("every set of answer choices is a group named by its question", async () => {
  const page = await open("2-1");
  const unnamed = await page.evaluate(() =>
    [...document.querySelectorAll("#hw_panel_check .mc-options")]
      .filter((group) => {
        const label = document.getElementById(group.getAttribute("aria-labelledby"));
        return !(
          group.getAttribute("role") === "radiogroup" &&
          label?.classList.contains("problem-stem") &&
          label.closest(".problem-section") === group.closest(".problem-section")
        );
      })
      .map((group) => group.closest(".problem-section").id),
  );
  assert.deepEqual(unnamed, []);
  await page.context().close();
});

/** Sideways scroll, and header controls drawn on top of each other. */
const layout = () => {
  const boxes = [...document.querySelectorAll(".hw-hero .fm-topbar :is(a, button)")]
    .filter((el) => el.checkVisibility())
    .map((el) => el.getBoundingClientRect());
  let overlaps = 0;
  for (let i = 0; i < boxes.length; i += 1)
    for (let j = i + 1; j < boxes.length; j += 1) {
      const [a, b] = [boxes[i], boxes[j]];
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (across > 2 && down > 2) overlaps += 1;
    }
  const root = document.documentElement;
  return {
    overflow: root.scrollWidth - root.clientWidth,
    overlaps,
    header: Math.round(
      document.querySelector(".hw-hero .fm-topbar").getBoundingClientRect().height,
    ),
  };
};

for (const width of [375, 320]) {
  test(`at 200% text and ${width}px nothing runs off the side or piles up`, async () => {
    const page = await open("2-1", { width, text: 200 });
    const { overflow, overlaps } = await page.evaluate(layout);
    assert.deepEqual({ overflow, overlaps }, { overflow: 0, overlaps: 0 });
    await page.context().close();
  });
}

test("at normal text size the header stays one row", async () => {
  const page = await open("2-1");
  const { header } = await page.evaluate(layout);
  assert.ok(header <= 70, `header is ${header}px tall`);
  await page.context().close();
});

test("after an answer on a phone, nothing sits on top of Check", async () => {
  const page = await open("2-1");
  const problem = page.locator("#problem_0");
  const wrong = await problem.locator(".mc-options").evaluate((group) => {
    const radios = [...group.querySelectorAll("input")];
    return radios.find((radio) => radio.value !== group.dataset.correct).value;
  });
  await problem.locator(`.mc-option-label:has(input[value="${wrong}"])`).click();
  const check = problem.locator('[data-act="checkProblem"]');
  await check.click();
  await page.waitForTimeout(600);
  // The bubble lets taps through, so a hit test cannot see it: compare the boxes themselves.
  const covered = await check.evaluate((button) => {
    window.scrollBy(0, button.getBoundingClientRect().bottom - window.innerHeight + 6);
    const r = button.getBoundingClientRect();
    return [...document.querySelectorAll("body *")]
      .filter((el) => getComputedStyle(el).position === "fixed" && el.checkVisibility())
      .filter((el) => {
        const box = el.getBoundingClientRect();
        const across = Math.min(r.right, box.right) - Math.max(r.left, box.left);
        const down = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top);
        return box.width < window.innerWidth && across > 2 && down > 2;
      })
      .map((el) => el.className.toString());
  });
  assert.deepEqual(covered, []);
  await page.context().close();
});

test("tapping the Studio Buddy on a phone still shows what it says, styled as a toast", async () => {
  const page = await open("2-1");
  // The home card holds the Buddy; on the question view it is off screen, so open it from the header.
  await page.locator(".hw-v4-chip").click();
  await page.locator(".hw-v4-stage:visible").first().click();
  const toast = page.locator(".hw-v4-bubble");
  await toast.waitFor({ state: "visible", timeout: 2000 });
  const look = await toast.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      parent: el.parentElement.tagName,
      position: style.position,
      painted: style.backgroundColor !== "rgba(0, 0, 0, 0)",
      said: el.textContent.trim().length > 0,
    };
  });
  assert.deepEqual(look, { parent: "BODY", position: "fixed", painted: true, said: true });
  await page.context().close();
});
