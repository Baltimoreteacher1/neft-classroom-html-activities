#!/usr/bin/env node
// Story Explorer (/access-practice-lab/book-studio/explore) driven in Chromium the way a learner drives it:
// shelf → K-2 book (tap a word, the picture acts it out and the caption says it) → story order by keyboard only
// (wrong → hint, revise → solved → mix again) → 3-5 motivation (wrong evidence → hint, right evidence → frame →
// feedback) and cause → effect → 6-8 shadow lab (slider, wrong side → hint, right) → reduced motion → 390px → axe.
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
//   node tools/verify-book-explore-browser.mjs
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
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
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
};
function serve() {
  const locate = (p) => {
    for (const f of [join(ROOT, p), join(ROOT, p, "index.html"), join(ROOT, "public", p)])
      if (existsSync(f) && statSync(f).isFile()) return f;
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      return join(ROOT, "access-practice-lab/index.html");
    return null;
  };
  const server = http.createServer((req, res) => {
    const file = locate(decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((r) =>
    server.listen(0, "127.0.0.1", () =>
      r({ server, base: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
async function axe(page, label) {
  const AxeBuilder = (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include("[data-bk-root]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}: 0 serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}:${v.nodes[0]?.target}`).join(", "),
  );
}
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {}
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.log(`SKIP verify-book-explore-browser: no browser (${e.message.split("\n")[0]})`);
  process.exit(process.env.CI ? 1 : 3);
}
const { server, base } = await serve();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const go = async (path) => {
    await page.goto(`${base}/access-practice-lab/${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-bk-root]:not([aria-busy])", { timeout: 20000 });
  };

  // Shelf
  await go("book-studio/explore");
  const cards = await page.locator(".bkx-book-card").count();
  check("shelf lists the three explorer books", cards === 3, `${cards}`);
  await go("book-studio");
  check(
    "Book Studio home links to Explore a story",
    (await page.locator('a[href$="/book-studio/explore"]').count()) > 0,
  );

  // K-2: vocabulary word acts out
  await go("book-studio/explore/sam-red-hat");
  await page.click('[data-go="1"]');
  await page.click('[data-go="1"]'); // page 3: "A big dog ran to the mat."
  await page.click(".bkx-word");
  await page.waitForTimeout(100);
  const acting = await page
    .locator('.bkx-stage:not(.is-thumb) [data-actor="dog"].bkx-m-run')
    .count();
  const said = await page.locator("[data-bkx-say]").textContent();
  check("tap 'ran': the dog runs and the caption says it", acting === 1 && /runs/.test(said), said);
  // explore spots by keyboard
  await page.focus('.bkx-spot[data-spot="x-p3|0"]');
  await page.keyboard.press("Enter");
  check(
    "scene exploration counts found spots",
    /Found 1 of 3/.test(await page.locator(".bkx-count").textContent()),
  );

  // K-2: story order, keyboard only
  for (let i = 0; i < 4; i++) await page.click('[data-go="1"]');
  check(
    "After reading shows the sequence activity",
    (await page.locator('[data-order="seq"] li').count()) === 4,
  );
  await page.focus('[data-check-order="seq"]');
  await page.keyboard.press("Enter");
  const miss = await page.locator('[data-act-fb="seq"]').textContent();
  check(
    "wrong order → count + hint, no answer",
    /in the right place/.test(miss) && /Hint/.test(miss),
    miss,
  );
  const target = ["s1", "s2", "s3", "s4"];
  for (let pos = 0; pos < target.length; pos++) {
    for (let guard = 0; guard < 6; guard++) {
      const order = await page.$$eval('[data-order="seq"] li', (els) =>
        els.map((e) => e.dataset.item),
      );
      const at = order.indexOf(target[pos]);
      if (at === pos) break;
      await page.focus(`[data-move="${target[pos]}"][data-delta="-1"]`);
      await page.keyboard.press("Enter");
    }
  }
  await page.focus('[data-check-order="seq"]');
  await page.keyboard.press("Enter");
  check(
    "revised by keyboard → solved",
    /every step is in order/i.test(await page.locator('[data-act-fb="seq"]').textContent()),
  );
  await page.click('[data-reshuffle="seq"]');
  const after = await page.$$eval('[data-order="seq"] li', (els) => els.map((e) => e.dataset.item));
  check("mix again gives a new, unsolved order", after.join() !== target.join(), after.join());
  await axe(page, "K-2 after reading");

  // 3-5: motivation with evidence, frame, cause → effect
  await go("book-studio/explore/extra-chair");
  for (let i = 0; i < 6; i++) await page.click('[data-go="1"]');
  await page.click('[data-evidence="c5"]');
  const fb1 = await page.locator('[data-act-fb="why-ana"]').textContent();
  check("wrong evidence → hint", /does not show why/.test(fb1) && /Hint/.test(fb1), fb1);
  await page.click('[data-evidence="c4"]');
  await page.fill("#bkx-f-why-ana", "She moved it.");
  await page.click('[data-check-frame="why-ana"]');
  check(
    "short sentence → ask for more",
    /Add more/.test(await page.locator('[data-frame-fb="why-ana"]').textContent()),
  );
  await page.fill(
    "#bkx-f-why-ana",
    "Ana moved her bag because all the chairs were full and the new learner needed a place.",
  );
  await page.click('[data-check-frame="why-ana"]');
  check(
    "reason + text word → finished",
    /Finished/.test(await page.locator('[data-act-fb="why-ana"]').textContent()),
  );
  // cause: wrong first, then right
  await page.click('[data-pick-cause="k1"]');
  await page.click('[data-pick-effect="k2"]');
  await page.click('[data-pick-cause="k2"]');
  await page.click('[data-pick-effect="k1"]');
  await page.click('[data-pick-cause="k3"]');
  await page.click('[data-pick-effect="k3"]');
  await page.click('[data-check-links="cause-chair"]');
  check(
    "wrong links → count + hint",
    /1 of 3 links/.test(await page.locator('[data-act-fb="cause-chair"]').textContent()),
  );
  await page.click('[data-pick-cause="k1"]');
  await page.click('[data-pick-effect="k1"]');
  await page.click('[data-pick-cause="k2"]');
  await page.click('[data-pick-effect="k2"]');
  await page.click('[data-check-links="cause-chair"]');
  check(
    "revised links → solved",
    /Each cause leads/.test(await page.locator('[data-act-fb="cause-chair"]').textContent()),
  );
  await axe(page, "3-5 after reading");

  // 6-8: shadow lab
  await go("book-studio/explore/shadow-moves");
  for (let i = 0; i < 7; i++) await page.click('[data-go="1"]');
  const slider = page.locator('[data-light="shadow-lab"]');
  await slider.focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
  const read = await page.locator('[data-shadow-read="shadow-lab"]').textContent();
  check(
    "arrow keys move the light and the text says where the shadow is",
    /shadow falls to the right/.test(read),
    read,
  );
  await page.click('[data-shadow-answer="left"]');
  check(
    "wrong side → hint",
    /Hint/.test(await page.locator('[data-act-fb="shadow-lab"]').textContent()),
  );
  await page.click('[data-shadow-answer="right"]');
  await page.click('[data-shadow-answer="left"]');
  await page.click('[data-shadow-answer="under"]');
  check(
    "all three questions → explain frame",
    (await page.locator("#bkx-f-shadow-lab").count()) === 1,
  );
  await axe(page, "6-8 after reading");
  // progress survives reload
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-bk-root]:not([aria-busy])");
  check(
    "reload resumes on the same step",
    /After reading/.test(await page.locator(".bkx-band").first().textContent()),
  );

  // Spanish surface: Spanish support under English text
  await page.evaluate(() => {
    const k = "accessPracticeLab:v1:prefs";
    try {
      const p = JSON.parse(localStorage.getItem(k) || "{}");
      localStorage.setItem(k, JSON.stringify({ ...p, lang: "es" }));
    } catch {}
  });

  // Reduced motion + 390px
  const rm = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const p2 = await rm.newPage();
  p2.on("pageerror", (e) => errors.push(e.message));
  await p2.goto(`${base}/access-practice-lab/book-studio/explore/sam-red-hat`, {
    waitUntil: "domcontentloaded",
  });
  await p2.waitForSelector("[data-bk-root]:not([aria-busy])");
  if (/After reading/.test(await p2.locator(".bkx-band").first().textContent()))
    await p2.click('[data-go="-1"]');
  await p2.evaluate(() => localStorage.clear());
  await p2.reload({ waitUntil: "domcontentloaded" });
  await p2.waitForSelector("[data-bk-root]:not([aria-busy])");
  await p2.click(".bkx-word");
  await p2.waitForTimeout(150); // the caption is written on the next frame
  const anim = await p2.evaluate(
    () =>
      getComputedStyle(document.querySelector('.bkx-stage:not(.is-thumb) [data-actor="hat"]'))
        .animationName,
  );
  const outlined = await p2.locator('[data-actor="hat"].is-acting').count();
  check(
    "reduced motion: no animation, actor outlined, caption kept",
    anim === "none" &&
      outlined === 1 &&
      /red hat/.test(await p2.locator("[data-bkx-say]").textContent()),
    `${anim} ${outlined} ${await p2.locator("[data-bkx-say]").textContent()}`,
  );
  check("390px: no horizontal scroll (page)", await noOverflow(p2));
  for (let i = 0; i < 6; i++) await p2.click('[data-go="1"]');
  check("390px: no horizontal scroll (after reading)", await noOverflow(p2));
  const small = await p2.$$eval(".bkx-reader button:not([disabled])", (els) =>
    els
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.height < 43.5 || r.width < 43.5);
      })
      .map((e) => e.textContent.trim().slice(0, 20)),
  );
  check("390px: targets at least 44px", small.length === 0, small.join(" | "));
  const real = errors.filter((m) => !/web-vitals/.test(m)); // build-time import, resolved by Vite only
  check("no page errors", real.length === 0, real.join(" | "));
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(
  `${failed ? "FAIL" : "PASS"} verify-book-explore-browser: ${results.length - failed}/${results.length}`,
);
process.exit(failed ? 1 : 0);
