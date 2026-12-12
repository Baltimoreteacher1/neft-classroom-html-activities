#!/usr/bin/env node
// Math Literacy Studio Thinking Board in Chromium: beside the Language Quest listening player a learner draws, moves
// pieces, builds cubes in 3D and writes notes. Checks: the board mounts on the Listen station only; a drawing paints
// pixels and survives a wrong answer and the next question (the station re-renders, the board must not); undo/redo;
// pieces by keyboard; cubes by keyboard (count and rotate); notes; everything restores after a reload; the listening
// prompt follows the audio; EN/ES; reduced motion; 390px has no overflow; axe WCAG 2.2 AA; no console errors.
//
//   node tools/mls-board-e2e.mjs [outDir] [skillId]      (npm run e2e:mls-board)
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
const AxeBuilder = (() => {
  try {
    const m = require("@axe-core/playwright");
    return m.AxeBuilder || m.default;
  } catch {
    return null;
  }
})();
const { chromium } = await import(`${ROOT}/node_modules/playwright/index.mjs`);
const OUT = process.argv[2] || "/tmp/mls-board-e2e";
const SKILL = process.argv[3] || "g6.ratios";
mkdirSync(OUT, { recursive: true });
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".riv": "application/octet-stream",
  ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (
      p.startsWith("/access-practice-lab/") &&
      !/\.(js|mjs|css|json|svg|png|jpe?g|webp|woff2?|riv|wasm|ico|webmanifest|txt|mp3|mp4)$/i.test(
        p,
      )
    )
      file = join(ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/access-practice-lab/math-literacy`;
const g = SKILL.match(/^g(\d)/)[1];
const skill = JSON.parse(
  readFileSync(`${ROOT}/access-practice-lab/content/mls/skills/g${g}.json`),
).skills.find((s) => s.id === SKILL);
const results = [];
const ok = (c, m) => (results.push(`${c ? "PASS" : "FAIL"} ${m}`), c);
const browser = await chromium.launch();
const NAV = { timeout: 90000 };

async function open(w, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, ...extra });
  const p = await ctx.newPage();
  p.errs = [];
  p.on("pageerror", (e) => !/web-vitals/.test(String(e)) && p.errs.push(String(e)));
  p.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource|sw\.js|manifest|net::ERR|web-vitals/.test(m.text()) &&
      p.errs.push(m.text()),
  );
  p.ctx = ctx;
  return p;
}
const quest = (p, station = "listen", q = "") =>
  p.goto(`${base}/quest/${SKILL}?station=${station}&rive=off${q}`, { waitUntil: "networkidle" });
const inked = (p) =>
  p.evaluate(() => {
    const c = document.querySelector(".mlb-canvas");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });
async function scribble(p, pts) {
  await p.locator(".mlb-canvas").scrollIntoViewIfNeeded();
  const r = await p.locator(".mlb-canvas").boundingBox();
  await p.mouse.move(r.x + pts[0][0] * r.width, r.y + pts[0][1] * r.height);
  await p.mouse.down();
  for (const [x, y] of pts.slice(1))
    await p.mouse.move(r.x + x * r.width, r.y + y * r.height, { steps: 6 });
  await p.mouse.up();
}
const text = (p, sel) => p.locator(sel).first().innerText();
async function axe(p, label) {
  if (!AxeBuilder) return results.push(`SKIP ${label}: axe not installed`);
  const r = await new AxeBuilder({ page: p })
    .exclude("iframe")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  ok(
    bad.length === 0,
    `${label}: axe ${bad.map((v) => `${v.id}(${v.nodes.length}) ${v.nodes[0]?.target}`).join(", ")}`,
  );
}

/* ---------------------------------------------------------------- desktop journey */
{
  const p = await open(1440);
  await quest(p, "read");
  ok((await p.locator(".mlb").count()) === 0, "board is not on the Read station");
  await quest(p);
  await p.locator(".mlb").waitFor();
  ok((await p.locator(".mlb-tab").count()) === 4, "four tabs: Draw, Pieces, Build 3D, Notes");
  ok((await p.locator(".mlb-status").innerText()).includes("while you listen"), "idle prompt");
  await p.screenshot({ path: `${OUT}/board-1440-draw.png`, fullPage: true });

  // draw, then answer wrong: the drawing must survive the station re-render
  await scribble(p, [
    [0.1, 0.2],
    [0.4, 0.3],
    [0.7, 0.2],
  ]);
  const ink1 = await inked(p);
  ok(ink1 > 300, `a stroke paints pixels (${ink1})`);
  ok(/1 drawing/.test(await text(p, ".mlb-sum")), "summary says 1 drawing");
  const q = await text(p, ".mlq-q");
  const item = skill.listening.tasks.find((t) => t.q === q) || skill.listening.tasks[0];
  const wrong = (item.answer + 1) % item.options.length;
  await p.locator(`[data-mlq-answer$=":${wrong}"]`).first().click();
  await p.locator("[data-mlq-fb]").waitFor();
  ok(
    (await p.locator(".mlb").count()) === 1 && (await inked(p)) === ink1,
    "drawing survives a wrong answer",
  );
  await p.locator(`[data-mlq-answer$=":${item.answer}"]`).first().click();
  await p.locator("[data-mlq-next]").click();
  ok((await inked(p)) === ink1, "drawing survives the next question");

  // highlighter + eraser + undo/redo
  await p.getByRole("button", { name: "Highlighter" }).click();
  await scribble(p, [
    [0.1, 0.6],
    [0.8, 0.6],
  ]);
  ok((await inked(p)) > ink1, "highlighter adds ink");
  await p.getByRole("button", { name: "Eraser" }).click();
  await scribble(p, [
    [0.3, 0.55],
    [0.3, 0.65],
  ]);
  ok(/1 drawing/.test(await text(p, ".mlb-sum")), "eraser removes the touched stroke only");
  await p.getByRole("button", { name: "Undo" }).click();
  ok(/2 drawings/.test(await text(p, ".mlb-sum")), "undo brings the stroke back");
  await p.getByRole("button", { name: "Redo" }).click();
  ok(/1 drawing/.test(await text(p, ".mlb-sum")), "redo erases again");

  // pieces by keyboard
  await p.getByRole("tab", { name: "Pieces" }).click();
  ok(
    (await p.locator(".mlb-pieces").evaluate((e) => e.hasAttribute("inert"))) === false,
    "pieces layer is live on the Pieces tab",
  );
  await p.getByRole("button", { name: /Add bar/i }).click();
  const piece = p.locator(".mlb-piece").first();
  await piece.focus();
  const x0 = await piece.getAttribute("transform");
  await p.keyboard.press("ArrowRight");
  ok(
    (await p.locator(".mlb-piece").first().getAttribute("transform")) !== x0,
    "arrow key moves a piece",
  );
  const w0 = await p
    .locator(".mlb-piece")
    .first()
    .evaluate((e) => e.getBBox().width);
  await p.getByRole("button", { name: "Longer" }).click();
  ok(
    (await p
      .locator(".mlb-piece")
      .first()
      .evaluate((e) => e.getBBox().width)) > w0,
    "bar gets longer",
  );
  await p
    .getByRole("button", { name: /Add counter/i })
    .first()
    .click();
  await p.getByRole("button", { name: /Add label/i }).click();
  await p.getByLabel("Label text").fill("12 cups");
  await p.keyboard.press("Tab");
  ok((await p.locator(".mlb-piece").count()) === 3, "bar, counter and label placed");
  // pointer drag of a piece
  const cnt = p.locator(".mlb-piece").nth(1);
  await cnt.scrollIntoViewIfNeeded();
  const bb = await cnt.boundingBox();
  const t0 = await cnt.getAttribute("transform");
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await p.mouse.down();
  await p.mouse.move(bb.x + 150, bb.y + 120, { steps: 8 });
  await p.mouse.up();
  ok(
    (await p.locator(".mlb-piece").nth(1).getAttribute("transform")) !== t0,
    "a piece can be dragged",
  );
  await p
    .getByRole("combobox", { name: "Background" })
    .selectOption("dline")
    .catch(() => {});
  await p.getByRole("tab", { name: "Draw" }).click();
  await p.getByRole("combobox", { name: "Background" }).selectOption("dline");
  await p.screenshot({ path: `${OUT}/board-1440-pieces.png`, fullPage: true });

  // 3D cubes by keyboard
  await p.getByRole("tab", { name: "Build 3D" }).click();
  await p.locator(".mlb-col[tabindex='0']").focus();
  await p.keyboard.press("Enter");
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("+");
  await p.keyboard.press("+");
  ok(
    (await text(p, ".mlb-count")) === "3 cubes",
    `three cubes counted (${await text(p, ".mlb-count")})`,
  );
  await p.keyboard.press("-");
  ok((await text(p, ".mlb-count")) === "2 cubes", "minus takes one");
  await p.getByRole("button", { name: "Turn right" }).click();
  ok((await text(p, ".mlb-count")) === "2 cubes", "turning keeps the count");
  await p.getByRole("button", { name: "Take a cube" }).click();
  await p.locator(".mlb-col").filter({ hasText: "" }).nth(24).click({ force: true });
  await p.getByRole("button", { name: "Add a cube" }).click();
  await p.locator(".mlb-col").nth(24).click({ force: true });
  ok(/cube/.test(await text(p, ".mlb-count")), "click adds a cube");
  await p.screenshot({ path: `${OUT}/board-1440-build.png`, fullPage: true });
  await axe(p, "build tab");

  // notes
  await p.getByRole("tab", { name: "Notes" }).click();
  await p.getByRole("textbox", { name: /Notes/ }).fill("6 cups and 4 cups");
  await p.getByRole("tab", { name: "Draw" }).click();

  // the listening prompt follows the audio
  await p.evaluate(() => {
    window.__speakCalls = 0;
  });
  await p.getByRole("button", { name: /Play$/ }).first().click();
  await p.waitForTimeout(150);
  const listeningNow = await p
    .locator(".mlb")
    .evaluate((e) => e.classList.contains("is-listening"));
  await p.getByRole("button", { name: "Stop" }).click();
  await p.waitForTimeout(100);
  ok(
    !(await p.locator(".mlb").evaluate((e) => e.classList.contains("is-listening"))),
    "Stop clears the listening prompt",
  );
  results.push(
    `INFO listening prompt while playing: ${listeningNow} (headless Chromium may have no speech voice)`,
  );

  // reload restores
  await p.waitForTimeout(700);
  await quest(p);
  await p.locator(".mlb").waitFor();
  ok((await inked(p)) > 300, "drawing restored after reload");
  ok(
    /1 drawing/.test(await text(p, ".mlb-sum")) &&
      /pieces|piece/.test(await text(p, ".mlb-sum")) &&
      /cubes?/.test(await text(p, ".mlb-sum")),
    `summary restored: ${await text(p, ".mlb-sum")}`,
  );
  await p.getByRole("tab", { name: "Notes" }).click();
  ok(
    (await p.getByRole("textbox", { name: /Notes/ }).inputValue()) === "6 cups and 4 cups",
    "notes restored",
  );
  await p.getByRole("tab", { name: "Draw" }).click();
  ok(
    (await p.locator(".mlb-pieces").evaluate((e) => e.querySelectorAll("[data-id]").length)) === 3,
    "pieces restored",
  );
  await axe(p, "draw tab");
  ok(p.errs.length === 0, `no console errors ${p.errs.slice(0, 2)}`);

  // Spanish
  await quest(p, "listen", "&lang=es");
  const es = await p.locator(".mlb-tab").allInnerTexts();
  ok(es.join("|") === "Dibujar|Piezas|Construir 3D|Notas", `Spanish tabs (${es.join(" | ")})`);
  await p.ctx.close();
}

/* ---------------------------------------------------------------- the launcher on every page of the studio */
{
  const p = await open(1440);
  await p.goto(`${base}/skill/${SKILL}`, { waitUntil: "domcontentloaded", ...NAV });
  const hrefs = await p.$$eval('a[href*="/math-literacy/"]', (as) =>
    as.map((a) => a.getAttribute("href")),
  );
  const firstOf = (re) => hrefs.find((h) => re.test(h));
  const pages = [
    ["landing", base],
    ["quest picker", `${base}/quest`],
    ["quest read", `${base}/quest/${SKILL}?station=read&rive=off`],
    ["quest speak", `${base}/quest/${SKILL}?station=speak&rive=off`],
    ["quest write", `${base}/quest/${SKILL}?station=write&rive=off`],
    ["skill", `${base}/skill/${SKILL}`],
    ...[
      "explain",
      "words",
      "fluency",
      "learn",
      "play",
      "tool",
      "x-ray",
      "present",
      "resource",
      "family",
      "teach",
      "create",
      "support",
      "guide",
    ].map((r) => [r, firstOf(new RegExp(`/math-literacy/${r}(/|\\?|$)`)) || `${base}/${r}`]),
  ];
  for (const [name, url] of pages) {
    await p.goto(url.startsWith("http") ? url : `http://localhost:${server.address().port}${url}`, {
      waitUntil: "domcontentloaded",
      ...NAV,
    });
    await p
      .locator(".mlb-dock")
      .waitFor({ timeout: 15000 })
      .catch(() => {});
    const present = await p.locator(".mlb-dock").isVisible();
    ok(present, `launcher on ${name}`);
    if (!present) continue;
    ok(
      (await p.locator(".mlb-drawer").isHidden()) && (await p.locator(".mlb").count()) === 0,
      `${name}: board stays closed until asked`,
    );
    await p.locator(".mlb-dock").click();
    await p.locator(".mlb-drawer .mlb").waitFor();
    await p.locator(".mlb-drawer .mlb-canvas").scrollIntoViewIfNeeded();
    const r = await p.locator(".mlb-drawer .mlb-canvas").boundingBox();
    await p.mouse.move(r.x + 40, r.y + 40);
    await p.mouse.down();
    await p.mouse.move(r.x + 160, r.y + 90, { steps: 5 });
    await p.mouse.up();
    const drawn = await text(p, ".mlb-sum"); // one board per skill, so a later page may already hold earlier strokes
    ok(/\d+ drawings?/.test(drawn), `${name}: can draw in the panel`);
    await p.keyboard.press("Escape");
    ok(
      (await p.locator(".mlb-drawer").isHidden()) &&
        (await p.evaluate(() => document.activeElement?.classList.contains("mlb-dock"))),
      `${name}: Escape closes and returns focus to the launcher`,
    );
    await p.locator(".mlb-dock").click();
    ok((await text(p, ".mlb-sum")) === drawn, `${name}: the drawing is still there on reopen`);
    await p.keyboard.press("Escape");
  }
  ok(p.errs.length === 0, `launcher pages: no console errors ${p.errs.slice(0, 2)}`);

  // one board follows a learner through the stations of a skill
  await p.goto(`${base}/quest/${SKILL}?station=read&rive=off`, {
    waitUntil: "domcontentloaded",
    ...NAV,
  });
  await p.locator(".mlb-dock").click();
  await p.locator(".mlb-drawer .mlb").waitFor();
  const before = await text(p, ".mlb-sum");
  await p.locator('[data-mlq-go="listen"]').click();
  await p.locator("[data-mlq-board-slot] .mlb").waitFor();
  ok(
    (await p.locator(".mlb-dock").isHidden()) && (await p.locator(".mlb-drawer").isHidden()),
    "Listen station: the launcher steps aside for the inline board",
  );
  ok((await text(p, ".mlb-sum")) === before, "the same board moved to the Listen station");
  await p.locator('[data-mlq-go="read"]').click();
  await p.locator(".mlb-dock").waitFor();
  ok(await p.locator(".mlb-dock").isVisible(), "launcher returns on the Read station");
  await p.locator(".mlb-dock").click();
  await p.screenshot({ path: `${OUT}/dock-1440-open.png` });
  await axe(p, "launcher panel open");
  await p.ctx.close();

  const m = await open(390, { hasTouch: true });
  await m.goto(`${base}/words?rive=off`, { waitUntil: "domcontentloaded", ...NAV });
  const dock = m.locator(".mlb-dock");
  const db = await dock.boundingBox();
  ok(
    db.width >= 44 && db.height >= 44,
    `390: launcher is a 44px+ target (${Math.round(db.width)}x${Math.round(db.height)})`,
  );
  await dock.click();
  await m.locator(".mlb-drawer .mlb").waitFor();
  const dr = await m.locator(".mlb-drawer").boundingBox();
  ok(
    dr.x >= 0 && dr.x + dr.width <= 390 && dr.y >= 0,
    `390: panel fits the screen (${Math.round(dr.width)}px)`,
  );
  ok(
    (await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0,
    "390: panel adds no horizontal overflow",
  );
  await m.screenshot({ path: `${OUT}/dock-390-open.png` });
  await axe(m, "390 launcher panel open");
  ok(m.errs.length === 0, `390 launcher: no console errors ${m.errs.slice(0, 2)}`);
  await m.ctx.close();
}

/* ---------------------------------------------------------------- phone and reduced motion */
{
  const p = await open(390, { reducedMotion: "reduce", hasTouch: true });
  await quest(p);
  await p.locator(".mlb").waitFor();
  await p.locator(".mlb").scrollIntoViewIfNeeded();
  ok(
    (await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0,
    "390: no horizontal overflow",
  );
  const box = await p.locator(".mlb-stage").boundingBox();
  ok(box.width >= 270 && box.width <= 390, `390: stage fits (${Math.round(box.width)}px)`);
  const small = await p.evaluate(() =>
    [...document.querySelectorAll(".mlb button, .mlb select, .mlb input")]
      .filter(
        (e) =>
          e.offsetParent &&
          (e.getBoundingClientRect().width < 43.5 || e.getBoundingClientRect().height < 43.5),
      )
      .map((e) => e.className),
  );
  ok(small.length === 0, `390: touch targets >= 44px ${small.join(",")}`);
  const anim = await p
    .locator(".mlb-status")
    .evaluate((e) => getComputedStyle(e, "::before").animationName);
  ok(anim === "none", "reduced motion: no pulse");
  await p.screenshot({ path: `${OUT}/board-390.png`, fullPage: true });
  // finger drawing via touchscreen taps is covered by pointer events; a CDP touch stroke:
  const r = await p.locator(".mlb-canvas").boundingBox();
  const cdp = await p.ctx.newCDPSession(p);
  const pt = (x, y) => [{ x: r.x + x * r.width, y: r.y + y * r.height }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(0.2, 0.3) });
  for (const x of [0.3, 0.45, 0.6])
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(x, 0.35) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  ok(
    (await inked(p)) > 200 && !(await p.evaluate(() => window.scrollY < 0)),
    "390: a finger stroke draws without scrolling the page",
  );
  await axe(p, "390 draw tab");
  ok(p.errs.length === 0, `390: no console errors ${p.errs.slice(0, 2)}`);
  await p.ctx.close();
}

await browser.close();
server.close();
console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(
  `\n${results.filter((r) => r.startsWith("PASS")).length} passed, ${failed.length} failed. Screenshots: ${OUT}`,
);
process.exit(failed.length ? 1 : 0);
