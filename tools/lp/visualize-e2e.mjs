#!/usr/bin/env node
// "Visualize as you read", driven in a real browser the way a student uses it, at desktop, laptop, tablet and phone sizes.
//   node tools/lp/visualize-e2e.mjs        (SHOTS=/dir for screenshots)
// A missing browser is a SKIP (exit 3), never a pass.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startServer } from "./server.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(3);
}
const axe = readFileSync(
  new URL("../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const SHOTS = process.env.SHOTS || "";
let failed = 0;
const check = (name, ok, info = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  [${info}]` : ""}`);
};

const { server, base } = await startServer({ port: 4838 });
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  server.close();
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(3);
}

const PAGES = {
  "2-3": "/practice/grades-2-3/reading/the-quiet-drum/",
  "4-5": "/practice/grades-4-5/reading/colors-and-heat/",
  "6-8": "/practice/grades-6-8/reading/grandpa-and-the-signs/",
};
const SIZES = { desktop: [1440, 900], laptop: [1024, 768], tablet: [820, 1180], phone: [390, 844] };
const tf = (page, sel) => page.$eval(sel, (n) => n.getAttribute("transform"));

async function open(ctx, band, size) {
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource/.test(m.text()) &&
      errors.push(m.text()),
  );
  await page.setViewportSize({ width: SIZES[size][0], height: SIZES[size][1] });
  await page.goto(base + PAGES[band]);
  await page.waitForSelector(".viz-toggle");
  return { page, errors };
}

for (const band of Object.keys(PAGES)) {
  for (const size of Object.keys(SIZES)) {
    const ctx = await browser.newContext({
      hasTouch: size === "phone" || size === "tablet",
      bypassCSP: true,
    });
    const { page, errors } = await open(ctx, band, size);
    const tag = `${band} ${size}`;
    const full = band === "2-3" && size !== "tablet"; // the full behaviour run: one page per size class, the rest are layout checks
    check(
      `${tag}: companion starts closed, passage and questions present`,
      (await page.$("#main .passage")) &&
        (await page.getAttribute(".viz-toggle", "aria-expanded")) === "false",
    );
    await page.click(".viz-toggle");
    await page.waitForSelector(".viz-board");
    const def = await page.$eval(".viz [data-mode][aria-pressed=true]", (n) => n.dataset.mode);
    check(
      `${tag}: default mode follows the grade band`,
      def === (band === "6-8" ? "draw" : "pick"),
      def,
    );
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`${tag}: no horizontal overflow`, over <= 1, String(over));
    if (size === "laptop") {
      const r = await page.evaluate(() => {
        const s = document.querySelector(".source").getBoundingClientRect();
        const v = document.querySelector(".viz").getBoundingClientRect();
        return { sr: s.right, vl: v.left };
      });
      check(
        `${tag}: open panel sits beside the passage, not over it`,
        r.sr <= r.vl + 1,
        JSON.stringify(r),
      );
    }
    if (size === "tablet" || size === "phone") {
      const r = await page.evaluate(() => {
        const v = document.querySelector(".viz").getBoundingClientRect();
        return {
          top: v.top,
          h: innerHeight,
          pad: parseFloat(getComputedStyle(document.body).paddingBottom),
        };
      });
      check(
        `${tag}: open dock leaves room for the passage above it`,
        r.top >= r.h * 0.4 && r.pad >= r.h - r.top - 2,
        JSON.stringify(r),
      );
    }
    if (size === "desktop") {
      const cols = await page.$eval(
        ".practice-shell",
        (n) => getComputedStyle(n).gridTemplateColumns.split(" ").length,
      );
      check(`${tag}: panel opens beside the passage as a third column`, cols === 3, String(cols));
    }
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `viz-${band}-${size}.png`) });

    if (full) {
      // pick pictures
      await page.click('.viz [data-mode="pick"]');
      const cards = await page.$$("[data-card]");
      await cards[0].click();
      await cards[1].click();
      check(`${tag}: picking adds picture cards`, (await page.$$(".viz-item")).length === 2);
      check(
        `${tag}: picked card shows pressed`,
        (await cards[0].getAttribute("aria-pressed")) === "true",
      );
      // drag with the pointer
      const item = await page.$(".viz-item");
      const before = await item.getAttribute("transform");
      const box = await item.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 6 });
      await page.mouse.up();
      check(
        `${tag}: a card can be dragged`,
        (await (await page.$(".viz-item")).getAttribute("transform")) !== before,
      );
      // keyboard move + page shortcuts stay out
      const first = await page.$(".viz-item");
      await first.focus();
      const t0 = await first.getAttribute("transform");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      check(
        `${tag}: arrow keys move the focused card`,
        (await (await page.$(".viz-item")).getAttribute("transform")) !== t0,
      );
      const pressedBefore = await page.$$eval(".choice[aria-pressed=true]", (n) => n.length);
      for (const k of ["1", "2", "a", "b"]) await page.keyboard.press(k);
      check(
        `${tag}: 1-4 and A-D inside the panel do not answer a question`,
        (await page.$$eval(".choice[aria-pressed=true]", (n) => n.length)) === pressedBefore,
      );
      // story map: slot select is the no-drag way to arrange
      await page.click('.viz [data-mode="map"]');
      check(
        `${tag}: story map shows a template`,
        (await page.$$eval(".viz-board rect[stroke-dasharray]", (n) => n.length)) >= 2,
      );
      await (await page.$(".viz-item")).focus(); // cards can overlap after dragging, so select by keyboard
      await page.keyboard.press("Enter");
      await page.selectOption("[data-move-slot]", "2");
      await page.click("details.viz-describe summary");
      const sum = await page.$eval("[data-summary]", (n) => n.textContent);
      check(
        `${tag}: Move to puts the card in a map box (text description agrees)`,
        /End:/.test(sum) || /Final/.test(sum),
        sum.slice(0, 90),
      );
      // link to a sentence
      const opts = await page.$$eval("[data-link] option", (n) => n.length);
      await page.selectOption("[data-link]", { index: 1 });
      check(
        `${tag}: a card links to a passage sentence`,
        opts > 3 && (await page.$$eval(".viz-item circle", (n) => n.length)) >= 1,
      );
      await page.click("[data-show-text]");
      check(
        `${tag}: Show it in the text highlights the sentence`,
        (await page.$$(".sentence.viz-hl")).length === 1,
      );
      // draw, label, undo/redo, erase
      await page.click('.viz [data-mode="draw"]');
      await page.click('[data-tool="pen"]');
      await (await page.$(".viz-board")).scrollIntoViewIfNeeded();
      const b = await (await page.$(".viz-board")).boundingBox();
      await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.8);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.85, { steps: 10 });
      await page.mouse.up();
      check(`${tag}: pen draws a line`, (await page.$$(".viz-stroke")).length === 1);
      await page.fill("[data-label-form] input", "wind");
      await page.click("[data-label-form] button");
      check(
        `${tag}: a typed label is added`,
        /wind/.test(await page.$eval(".viz-board", (n) => n.textContent)),
      );
      const n0 = (await page.$$(".viz-item")).length;
      await page.click('[data-shape="arrow"]');
      check(
        `${tag}: a shape can be added without drawing`,
        (await page.$$(".viz-item")).length === n0 + 1,
      );
      await page.click("[data-undo]");
      check(
        `${tag}: undo removes the last change`,
        (await page.$$(".viz-stroke")).length === 1 && (await page.$$(".viz-item")).length === n0,
      );
      await page.click("[data-redo]");
      check(`${tag}: redo brings it back`, (await page.$$(".viz-item")).length === n0 + 1);
      await page.click('[data-tool="erase"]');
      await (await page.$(".viz-board")).scrollIntoViewIfNeeded();
      const b2 = await (await page.$(".viz-board")).boundingBox();
      await page.mouse.move(b2.x + b2.width * 0.2, b2.y + b2.height * 0.8);
      await page.mouse.down();
      await page.mouse.move(b2.x + b2.width * 0.72, b2.y + b2.height * 0.85, { steps: 14 });
      await page.mouse.up();
      const left = await page.$$eval(".viz-stroke", (n) => n.length);
      const info = await page.evaluate(() => ({
        tool: document.querySelector(".viz-board").dataset.tool,
        items: document.querySelectorAll(".viz-item").length,
      }));
      check(
        `${tag}: eraser removes the line`,
        left === 0,
        `${left} left, ${JSON.stringify(info)}, board ${JSON.stringify(b2)}`,
      );
      // save / resume
      await page.waitForTimeout(450);
      const n1 = (await page.$$(".viz-item")).length;
      await page.reload();
      await page.waitForSelector(".viz-board");
      check(
        `${tag}: work and open panel resume after a reload`,
        (await page.$$(".viz-item")).length === n1 && n1 > 0,
        String(n1),
      );
      // clear needs a confirmation
      await page.click("[data-clear]");
      await page.click("[data-clear-no]");
      check(`${tag}: Keep my work keeps everything`, (await page.$$(".viz-item")).length === n1);
      await page.click("[data-clear]");
      await page.click("[data-clear-yes]");
      check(`${tag}: Yes, clear it empties the board`, (await page.$$(".viz-item")).length === 0);
      await page.click("[data-undo]");
      check(`${tag}: a cleared board can be undone`, (await page.$$(".viz-item")).length === n1);
      // scored questions still work
      await page.click(".viz-toggle");
      const choice = await page.$(".choice:visible");
      await choice.click();
      const fb = await page
        .$eval(".q-card .feedback:not([hidden])", (n) => n.textContent.trim().length > 0)
        .catch(() => false);
      check(`${tag}: a scored question still gives feedback`, fb);
      // axe on the open panel
      await page.click(".viz-toggle");
      await page.addScriptTag({ content: axe });
      const v = await page.evaluate(async () =>
        (await axe.run(".viz", { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map(
          (x) => `${x.id}:${x.nodes.length}`,
        ),
      );
      check(`${tag}: axe finds nothing in the panel`, v.length === 0, v.join(","));
    }
    check(`${tag}: no console errors`, errors.length === 0, errors.join(" | ").slice(0, 200));
    await ctx.close();
  }
}
// ---- the WIDA Reading page: several passages, dock layout, its own scoring ----
const http = await import("node:http");
const fsm = await import("node:fs");
const pathm = await import("node:path");
const ROOT = pathm.resolve(new URL("../..", import.meta.url).pathname);
const TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const wsrv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = pathm.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fsm.existsSync(f) || !fsm.statSync(f).isFile()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[pathm.extname(f)] || "application/octet-stream" });
  res.end(fsm.readFileSync(f));
});
await new Promise((r) => wsrv.listen(4840, r));
for (const size of ["desktop", "tablet", "phone"]) {
  const ctx = await browser.newContext({ hasTouch: size !== "desktop", bypassCSP: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource|web-vitals/.test(m.text()) &&
      errors.push(m.text()),
  );
  page.removeAllListeners("pageerror");
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  await page.setViewportSize({ width: SIZES[size][0], height: SIZES[size][1] });
  await page.goto("http://localhost:4840/wida-access/reading/");
  const tag = `wida ${size}`;
  await page.waitForSelector(".viz-toggle");
  await page.click(".viz-toggle");
  await page.click('.viz [data-mode="pick"]');
  const nCards = await page.$$eval("[data-card]", (n) => n.length);
  check(`${tag}: panel opens with the first passage's pictures`, nCards === 6, String(nCards));
  await (await page.$("[data-card]")).click();
  check(`${tag}: a picture is added`, (await page.$$(".viz-item")).length === 1);
  const dock = await page.evaluate(() => getComputedStyle(document.querySelector(".viz")).position);
  check(`${tag}: panel docks under the page (nothing resized)`, dock === "fixed", dock);
  await page.click("#setPicker button:nth-child(4)");
  await page.waitForTimeout(100);
  await page.click('.viz [data-mode="pick"]');
  const cardsNow = await page.$$eval("[data-card] span:last-child", (n) =>
    n.map((x) => x.textContent).join("|"),
  );
  check(
    `${tag}: choosing another passage swaps in that passage's pictures`,
    /Maya|race|coach/i.test(cardsNow) && (await page.$$(".viz-item")).length === 0,
    cardsNow.slice(0, 80),
  );
  await page.click("#setPicker button:nth-child(1)");
  await page.waitForTimeout(100);
  check(
    `${tag}: going back restores the first passage's work`,
    (await page.$$(".viz-item")).length === 1,
  );
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector(".viz-board");
  check(`${tag}: work resumes after a reload`, (await page.$$(".viz-item")).length === 1);
  const count = () =>
    page.$$eval(
      ".opt.selected, .opt[aria-pressed=true], .opt.correct, .opt.wrong, .opt.right",
      (n) => n.length,
    );
  const before = await count();
  await (await page.$(".viz-item")).focus();
  for (const k of ["1", "2", "a", "b", "c"]) await page.keyboard.press(k);
  check(`${tag}: keys typed in the panel do not answer a question`, before === (await count()));
  await page.click(".viz-toggle");
  await (await page.$(".opt")).click();
  check(
    `${tag}: a scored question still gives feedback`,
    await page.$eval("#fb", (n) => n.textContent.trim().length > 0),
  );
  await page.click(".viz-toggle");
  await page.addScriptTag({ content: axe });
  const v = await page.evaluate(async () =>
    (await axe.run(".viz", { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map(
      (x) => `${x.id}:${x.nodes.length}`,
    ),
  );
  check(`${tag}: axe finds nothing in the panel`, v.length === 0, v.join(","));
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(`${tag}: no horizontal overflow`, over <= 1, String(over));
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `viz-wida-${size}.png`) });
  check(`${tag}: no console errors`, errors.length === 0, errors.join(" | ").slice(0, 200));
  await ctx.close();
}
wsrv.close();
await browser.close();
server.close();
console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
