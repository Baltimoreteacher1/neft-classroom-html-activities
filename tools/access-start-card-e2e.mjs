#!/usr/bin/env node
/**
 * The student start card, driven in a real browser (access-teacher/classroom/):
 *   pick a grade and a language use -> the card names what the link opens, prints the web address and a QR whose
 *   modules, read back from the page's own SVG with the repo's independent decoder, spell that same address;
 *   change the kit and the card follows; hostile topic text is inert; Spanish lines appear only when asked and are
 *   marked draft; the print layout is exactly one Letter page of four cards (frames and words hidden), also in Spanish
 *   with a maximum-length topic. axe (serious/critical) and no horizontal scroll at 390 and 1280 px, the button is a
 *   44px target, and nothing is requested from any host but the page's own.
 * Serves the source tree; a missing browser is a SKIP locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";
import { decodeQr } from "./lib/qr-decode.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-start-card-e2e: SKIP: playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const { server, base } = process.env.BASE
  ? { server: null, base: process.env.BASE }
  : await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-start-card-e2e: SKIP: no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}

/** The page's QR SVG back into a module matrix: each path run is `M{c+4} {r+4}h{w}v1h-{w}z`. */
function matrixFromSvg(svg) {
  const total = Number(/viewBox="0 0 (\d+) /.exec(svg)[1]);
  const n = total - 8;
  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  for (const [, c, r, w] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
    for (let i = 0; i < Number(w); i++) m[Number(r) - 4][Number(c) - 4 + i] = true;
  return m;
}

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const foreign = [];
page.on("request", (r) => {
  if (!r.url().startsWith(base) && !r.url().startsWith("data:")) foreign.push(r.url());
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

const read = () =>
  page.evaluate(() => ({
    url: document.querySelector(".lc-start-url")?.textContent || "",
    title: document.querySelector(".lc-start-title")?.textContent || "",
    opens: document.querySelector(".lc-start-opens")?.textContent || "",
    svg: document.querySelector(".lc-start-qr svg")?.outerHTML || "",
    cards: document.querySelectorAll(".lc-start-card").length,
    es: document.querySelectorAll('#lcStartSheet [lang="es"]').length,
    html: document.querySelector("#lcStartSheet").innerHTML,
    note: document.querySelector("#lcStartNote").textContent,
  }));

await page.goto(`${base}/access-teacher/classroom/#kitStart`, { waitUntil: "networkidle" });
await page.waitForSelector(".lc-start-qr svg");

let s = await read();
ok(s.cards === 4, "the sheet holds four cards");
ok(
  s.url.startsWith(`${base}/access-practice-lab/`),
  `the card prints this site's own address (${s.url})`,
);
const link = await page.textContent("#lcLink");
ok(s.url === link, "the card address is the kit's own student link");
let decoded = "";
try {
  decoded = decodeQr(matrixFromSvg(s.svg));
} catch (e) {
  decoded = `ERR ${e.message}`;
}
ok(decoded === s.url, `the QR in the page decodes to the printed address (${decoded})`);
ok(
  /Speaking/.test(s.opens) && /Grade 6/i.test(s.opens),
  `the card names what the link opens (${s.opens})`,
);

// change the kit: grade 8, argue -> Writing
await page.selectOption("#lcGrade", "8");
await page.check('input[name="use"][value="argue"]');
s = await read();
ok(
  /skill=Writing/.test(s.url) && /pick=6-8/.test(s.url),
  "the card follows the grade and language use",
);
ok(decodeQr(matrixFromSvg(s.svg)) === s.url, "the new QR decodes to the new address");
ok(/Writing/.test(s.opens), "the card names Writing");

// early grade: picture-first, still decodes
await page.selectOption("#lcGrade", "K");
s = await read();
ok(
  /Picture-first/.test(s.opens) && /\/early\?/.test(s.url),
  "kindergarten opens picture-first practice",
);
ok(decodeQr(matrixFromSvg(s.svg)) === s.url, "the kindergarten QR decodes");
await page.selectOption("#lcGrade", "6");
await page.check('input[name="use"][value="explain"]');

// hostile topic text stays text
await page.fill(
  "#lcTopic",
  `<img src=x onerror="window.__pwned=1"><script>window.__pwned=2</script> Fractions`,
);
s = await read();
ok(!(await page.evaluate(() => window.__pwned)), "markup typed as a topic never runs");
ok(!s.html.includes("<img") && s.title.includes("<img"), "the topic is shown as text, not parsed");
await page.fill("#lcTopic", "x".repeat(400));
s = await read();
ok(s.title.length === 60, `a very long topic is capped (${s.title.length})`);
await page.fill("#lcTopic", "   ");
s = await read();
ok(s.title === "English practice", "a blank topic falls back to a plain title");
await page.fill("#lcTopic", "Weather and seasons");
s = await read();
ok(s.title === "Weather and seasons", "the teacher's topic is the card title");

// Spanish is optional and marked draft
ok(s.es === 0, "no Spanish lines until asked");
await page.check("#lcSpanish");
s = await read();
ok(s.es >= 4, "Spanish lines appear when asked");
ok(await page.isVisible("#lcSpanishNote"), "the Spanish draft notice is shown");
await page.uncheck("#lcSpanish");

// print: the button sets the print part; the print layout is one page of four cards
await page.evaluate(() => {
  window.__printed = "";
  window.print = () => {
    window.__printed = document.body.dataset.print || "";
  };
});
const btn = page.locator('[data-lc-print="start"]');
const box = await btn.boundingBox();
ok(box && box.height >= 44, `the print button is a 44px target (${box?.height}px)`);
await btn.click();
ok(
  (await page.evaluate(() => window.__printed)) === "start",
  "Print start cards prints the start part",
);
const pageCount = async () => {
  await page.emulateMedia({ media: "print" });
  // Measure at the printable width of Letter (7.5in = 720 CSS px), not at the screen's width.
  await page.setViewportSize({ width: 720, height: 960 });
  await page.evaluate(() => {
    document.body.dataset.print = "start";
  });
  const visible = await page.evaluate(() => ({
    cards: [...document.querySelectorAll(".lc-start-card")].filter((e) => e.offsetParent !== null)
      .length,
    frames: document.querySelector("#kitFrames").offsetParent !== null,
    words: document.querySelector("#kitWords").offsetParent !== null,
    over: [...document.querySelectorAll(".lc-start-card")].filter(
      (e) => e.scrollHeight > e.clientHeight + 1,
    ).length,
  }));
  const pdf = await page.pdf({ format: "Letter", preferCSSPageSize: true });
  await page.evaluate(() => {
    delete document.body.dataset.print;
  });
  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 1280, height: 900 });
  return { ...visible, pages: (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length };
};
let p = await pageCount();
ok(
  p.cards === 4 && !p.frames && !p.words,
  `print shows four cards and hides the frames and word cards (${JSON.stringify(p)})`,
);
ok(p.pages === 1, `the start sheet prints on exactly one page (${p.pages})`);
ok(p.over === 0, "no card's content overflows its box");
await page.check("#lcSpanish");
await page.fill("#lcTopic", "y".repeat(60));
p = await pageCount();
ok(
  p.cards === 2 && p.pages === 1 && p.over === 0,
  `Spanish with a maximum-length topic prints two full-width cards on one page, no overflow (${JSON.stringify(p)})`,
);
await page.uncheck("#lcSpanish");
await page.fill("#lcTopic", "Weather and seasons");

// a11y and layout at two widths
for (const width of [390, 1280]) {
  await page.setViewportSize({ width, height: 900 });
  const bad = (await new AxeBuilder({ page }).include("#kitStart").analyze()).violations.filter(
    (v) => ["serious", "critical"].includes(v.impact),
  );
  ok(
    bad.length === 0,
    `axe at ${width}px: serious/critical = ${bad.length}${bad.length ? ` (${bad.map((v) => v.id).join(", ")})` : ""}`,
  );
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!wide, `no horizontal scroll at ${width}px`);
}
// kill switch: with the flag off the section and its jump link are hidden and the rest of the kit still works
{
  const off = await context.newPage();
  await off.route("**/api/flags", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ flags: { student_start_card: false } }),
    }),
  );
  await off.goto(`${base}/access-teacher/classroom/#kitStart`, { waitUntil: "networkidle" });
  await off.waitForFunction(() => document.querySelector("#kitStart")?.hidden === true);
  ok(!(await off.isVisible("#kitStart")), "flag off: the start cards section is hidden");
  ok(!(await off.isVisible('a[href="#kitStart"]')), "flag off: its jump link is hidden");
  ok(await off.isVisible("#kitFrames"), "flag off: the sentence frames still show");
  await off.close();
}
ok(
  foreign.length === 0,
  `nothing requested from another host${foreign.length ? `: ${foreign.join(", ")}` : ""}`,
);
ok(errors.length === 0, `no page errors${errors.length ? `: ${errors.join("; ")}` : ""}`);

await browser.close();
server?.close();
if (failures.length) {
  console.error(`\naccess-start-card-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\naccess-start-card-e2e: all checks passed");
