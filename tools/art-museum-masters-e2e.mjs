// Meet the Artists (/access-practice-lab/art-museum/artists): browser journey through all five stations at Grades 3–5,
// the Kindergarten tap path, the gallery, axe (WCAG 2.2 AA, serious/critical), 390px reflow with reduced motion, and
// zero console errors. Serves the source tree, like tools/art-museum-e2e.mjs.
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn(
    "art-museum-masters-e2e: SKIP — playwright / @axe-core/playwright is not installed.",
  );
  process.exit(process.env.CI ? 1 : 0);
}
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
    file = join(REPO_ROOT, "public", p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (/^\/access-practice-lab\//.test(p) && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`art-museum-masters-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? "  ok  " : "  FAIL"} ${msg}`);
};

async function newPage(width = 390) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
    permissions: [],
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals|@engine\//.test(e.message) && errors.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/web-vitals|@engine\/|favicon|Failed to load resource/.test(m.text())
    )
      errors.push(m.text());
  });
  return { context, page, errors };
}
const settle = (page, sel = ".mw") =>
  page.waitForFunction(
    (s) => !document.querySelector("#app[aria-busy='true']") && document.querySelector(s),
    sel,
    { timeout: 15000 },
  );
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function axe(page, label) {
  const r = await new AxeBuilder({ page })
    .include(".mw")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    bad.length === 0,
    `${label}: no serious axe violations${bad.length ? ` (${bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join("; ")})` : ""}`,
  );
}
const url = (band, path = "", step = "") =>
  `${base}/access-practice-lab/art-museum/artists${path ? `/${path}` : ""}?grades=${encodeURIComponent(band)}${step ? `&step=${step}` : ""}`;

try {
  // Lobby door.
  {
    const { context, page, errors } = await newPage();
    await page.goto(`${base}/access-practice-lab/art-museum?grades=3-5`);
    await settle(page, ".am-artists-door");
    check(
      (await page.locator(".am-artists-door").count()) === 1,
      "lobby: Meet the Artists door is shown",
    );
    await page.click(".am-artists-door");
    await settle(page, ".mta-gallery");
    check((await page.locator(".mta-tile").count()) === 48, "gallery: 48 artworks");
    check(
      (await page.locator("[data-mta-tags]:visible").count()) === 8,
      "gallery: opens with eight artworks, not all 48",
    );
    await page.click(".mta-kinds > summary");
    await page.click('[data-mta-filter="photo"]');
    check(
      (await page.locator("[data-mta-tags]:visible").count()) === 1,
      "gallery: Photos filter shows one artwork",
    );
    await page.click('[data-mta-filter=""]');
    await page.locator("[data-mta-quiz-pick]").first().click();
    check(
      (await page.locator("[data-mta-quiz-next]").count()) === 1,
      "gallery: Whose voice? gives feedback and a next button",
    );
    check(await noOverflow(page), "gallery: no sideways scroll at 390px");
    await axe(page, "gallery");
    check(
      errors.length === 0,
      `gallery: no console errors${errors.length ? ` (${errors.join(" | ")})` : ""}`,
    );
    await context.close();
  }
  // Grades 3–5, all five stations on The Great Wave.
  {
    const { context, page, errors } = await newPage();
    await page.goto(url("3-5", "hokusai-wave"));
    await settle(page, ".mta-work");
    check(
      (await page.locator(".mta-stage.is-faded").count()) === 1,
      "brush: the artwork starts faded",
    );
    const loaded = await page
      .locator(".mta-base")
      .evaluate((img) => img.complete && img.naturalWidth > 0);
    check(loaded, "brush: the real artwork image loads");
    await page.fill("[data-mta-brush-text]", "I see a giant wave and three small boats.");
    await page.click("[data-mta-brush]");
    check(
      (await page.locator(".mta-spot").count()) === 2,
      "brush: two named details are painted back",
    );
    await page.click("[data-mta-hint]");
    check(
      (await page.locator(".mta-ring").count()) === 1,
      "brush: the hint rings a spot on the artwork",
    );
    await page.fill("[data-mta-brush-text]", "Far away there is a mountain with snow.");
    await page.click("[data-mta-brush]");
    check(
      (await page.locator(".mta-stage.is-faded").count()) === 0,
      "brush: three details restore the whole artwork",
    );
    await axe(page, "brush");

    await page.goto(url("3-5", "hokusai-wave", "wake"));
    await settle(page, ".mta-pin");
    await page.locator(".mta-pin").first().click();
    check(
      (await page.locator("[data-mta-bubble]:not([hidden])").count()) === 1,
      "wake: a speech bubble appears on the artwork",
    );
    await page.fill("[data-mta-reply-text]", "I think you are beautiful and a little scary");
    await page.click("[data-mta-reply]");
    check((await page.locator(".mta-says-back").count()) === 1, "wake: the character answers back");
    await axe(page, "wake");

    await page.goto(url("3-5", "hokusai-wave", "ask"));
    await settle(page, "[data-mta-q]");
    for (const q of ["Who are you?", "How did you make it?", "Why did you make it?"]) {
      await page.fill("[data-mta-q]", q);
      await page.press("[data-mta-q]", "Enter");
    }
    const chat = await page.locator(".mta-msg.is-artist").allTextContents();
    check(
      chat.some((t) => /woodblock/i.test(t)),
      "ask: the artist explains the woodblock print",
    );
    check(
      (await page.locator(".mta-topics li.is-on").count()) === 3,
      "ask: three topics are starred",
    );
    await page.fill("[data-mta-q]", "I like your wave.");
    await page.press("[data-mta-q]", "Enter");
    check(
      (await page.locator(".mta-msg.is-artist").last().textContent()).includes("not a question"),
      "ask: a statement gets a request for a question",
    );
    check(
      (await page.locator('.mta-step.is-done[href*="step=ask"]').count()) === 1,
      "ask: the station is marked done",
    );
    await axe(page, "ask");

    await page.goto(url("3-5", "hokusai-wave", "become"));
    await settle(page, "[data-mta-become-text]");
    await page.fill("[data-mta-become-text]", "He is a person from somewhere.");
    await page.click("[data-mta-become]");
    check(
      (await page.locator(".mta-feedback").textContent()).includes("Use I or my"),
      "become: third person gets a first-person tip",
    );
    const answers = [
      "I am Hokusai, an artist from Japan, and I lived in Edo city.",
      "I drew it, then carvers cut wooden blocks and printers made many copies.",
      "I made it because I wanted to show Mount Fuji from many places and how strong nature is.",
    ];
    for (const a of answers) {
      await page.fill("[data-mta-become-text]", a);
      await page.click("[data-mta-become]");
      await page.waitForTimeout(50);
    }
    check(
      (await page.locator(".mta-qdot.is-done").count()) === 3,
      "become: all three visitor questions answered",
    );
    await axe(page, "become");

    await page.goto(url("3-5", "hokusai-wave", "card"));
    await settle(page, "[data-mta-card-text]");
    await page.check('[data-mta-spot][value="school"]');
    await page.fill(
      "[data-mta-card-text]",
      "I would hang it in our school hallway because everyone could see how strong the wave is.",
    );
    await page.click("[data-mta-card]");
    check((await page.locator(".mta-card").count()) === 1, "card: a Studio card is minted");
    check(await noOverflow(page), "work: no sideways scroll at 390px");
    await page.goto(url("3-5"));
    await settle(page, ".mta-wall");
    check(
      (await page.locator(".mta-wall .mta-card").count()) === 1,
      "gallery: the card hangs on the Studio Wall",
    );
    check(
      errors.length === 0,
      `3-5 path: no console errors${errors.length ? ` (${errors.join(" | ")})` : ""}`,
    );
    await context.close();
  }
  // Kindergarten: tap paths, no typing needed.
  {
    const { context, page, errors } = await newPage();
    await page.goto(url("K", "monet-bridge"));
    await settle(page, "[data-mta-brush-word]");
    check(
      (await page.locator("[data-mta-brush-text]").count()) === 0,
      "K brush: word chips instead of a writing box",
    );
    for (const i of [0, 1, 2]) await page.locator("[data-mta-brush-word]").nth(i).click();
    check(
      (await page.locator(".mta-stage.is-faded").count()) === 0,
      "K brush: three taps restore the artwork",
    );
    await page.goto(url("K", "monet-bridge", "ask"));
    await settle(page, "[data-mta-askcard]");
    for (const i of [0, 3, 4]) await page.locator("[data-mta-askcard]").nth(i).click();
    check(
      (await page.locator(".mta-topics li.is-on").count()) === 3,
      "K ask: question cards count as questions",
    );
    await page.goto(url("K", "monet-bridge", "become"));
    await settle(page, ".mta-choice");
    await page.locator('.mta-choice[data-mta-pick="1"]').click();
    check(
      (await page.locator(".mta-qdot.is-done").count()) === 1,
      "K become: picking the artist's line answers the visitor",
    );
    await axe(page, "K become");
    check(
      errors.length === 0,
      `K path: no console errors${errors.length ? ` (${errors.join(" | ")})` : ""}`,
    );
    await context.close();
  }
  // Desktop layout: stage and panel side by side.
  {
    const { context, page } = await newPage(1280);
    await page.goto(url("6-8", "vangogh-starry", "wake"));
    await settle(page, ".mta-pin");
    const [a, b] = await Promise.all([
      page.locator(".mta-stage").boundingBox(),
      page.locator(".mta-panel").boundingBox(),
    ]);
    check(a && b && a.x + a.width <= b.x + 1, "desktop: artwork and station panel side by side");
    await page.screenshot({ path: process.env.MW_SHOT || "/tmp/mta-desktop.png" });
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(`\nart-museum-masters-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\nart-museum-masters-e2e: all checks passed");
