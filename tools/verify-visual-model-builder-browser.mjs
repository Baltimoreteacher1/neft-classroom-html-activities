#!/usr/bin/env node
// Visual Model Builder in Chromium: configure -> preview -> wrong move/answer -> feedback -> revise -> solve,
// student links opened in a fresh context (no teacher session) at 390px with reduced motion, PNG/SVG/Word
// exports, the Future Language deep link with ?tier=, keyboard paths and axe. A missing browser is a SKIP.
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
  ".wasm": "application/wasm",
  ".riv": "application/octet-stream",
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
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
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
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
let AxeBuilder = null;
async function axe(page, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe (${label}): no serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}:${v.nodes[0]?.target}`).join(", "),
  );
}
const noScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const feedback = (page, sel = "#mb-stage [data-fb]") => page.locator(sel).first();
async function key(page, locator, text) {
  await locator.focus();
  if (text !== undefined) await page.keyboard.type(text);
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify:visual-model-builder-browser (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    console.log(
      `SKIP verify:visual-model-builder-browser (no browser: ${err.message.split("\n")[0]})`,
    );
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const errors = [];
  const watch = (page, label) => {
    page.on(
      "pageerror",
      (e) => !/"web-vitals"/.test(e.message) && errors.push(`${label}: ${e.message}`),
    );
    page.on(
      "console",
      (m) =>
        m.type() === "error" &&
        !/favicon|404|"web-vitals"/.test(m.text()) &&
        errors.push(`${label}: ${m.text()}`),
    );
  };
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      acceptDownloads: true,
    });
    const page = await ctx.newPage();
    watch(page, "builder");
    await page.goto(`${base}/teacher-tools/model-builder/`);
    await page.locator("#mb-stage svg").first().waitFor();
    check(
      "builder opens with an equation balance preview",
      await page
        .locator("#mb-stage .vm-pic svg title")
        .first()
        .textContent()
        .then((t) => t.includes("3x + 4 = 19")),
    );

    // equation: invalid -> clear message -> valid
    const eqInput = page.locator('[data-form="eq"] input[name="text"]');
    await eqInput.fill("3x + 4");
    await page.waitForTimeout(450);
    check(
      "an equation with no = is refused with a clear message",
      (await page.locator("#mb-error").textContent()).includes("one equals sign"),
    );
    check("the field is marked invalid", (await eqInput.getAttribute("aria-invalid")) === "true");
    await eqInput.fill("x^2 = 9");
    await page.waitForTimeout(450);
    check(
      "a non-linear equation is refused",
      (await page.locator("#mb-error").textContent()).includes("first power"),
    );
    await eqInput.fill("2x + 5 = 17");
    await page.waitForTimeout(450);
    check(
      "a valid equation clears the error and redraws",
      (await page.locator("#mb-error").textContent()) === "" &&
        (await page.locator("#mb-stage [data-eqline]").textContent()).includes("2x + 5 = 17"),
    );

    // preview: keyboard-only solve with a misstep and an undo
    const stage = page.locator("#mb-stage");
    const amount = stage.locator("[data-amount]");
    await stage.locator('[data-op="+"]').focus();
    await page.keyboard.press("Enter");
    await key(page, amount, "5");
    await page.keyboard.press("Enter");
    check(
      "a repeating move stays balanced but is coached",
      (await feedback(page).getAttribute("data-tone")) === "warn" &&
        (await feedback(page).textContent()).includes("farther from alone"),
    );
    check(
      "the coach never states the solution",
      !(await feedback(page).textContent()).includes("6"),
    );
    await stage.locator("[data-undo]").focus();
    await page.keyboard.press("Enter");
    await stage.locator("[data-hint]").click();
    await stage.locator("[data-hint]").click();
    check(
      "the second hint names the next move, not the answer",
      (await feedback(page).textContent()).includes("− 5") &&
        !(await feedback(page).textContent()).includes("= 6"),
    );
    await stage.locator('[data-op="−"]').focus();
    await page.keyboard.press("Space");
    await key(page, amount, "5");
    await page.keyboard.press("Enter");
    await stage.locator('[data-op="÷"]').click();
    await amount.fill("2");
    await stage.locator("[data-apply]").click();
    const solvedText = await feedback(page).textContent();
    check(
      "solving step by step isolates x",
      solvedText.includes("x = 6") && (await feedback(page).getAttribute("data-tone")) === "good",
      solvedText,
    );

    // exports
    const dl = async (act) => {
      const [d] = await Promise.all([
        page.waitForEvent("download"),
        page.locator(`[data-act="${act}"]`).click(),
      ]);
      const path = await d.path();
      return { name: d.suggestedFilename(), bytes: (await import("node:fs")).readFileSync(path) };
    };
    const png = await dl("png");
    check(
      "PNG export is a real image",
      png.bytes.subarray(1, 4).toString() === "PNG" && png.bytes.length > 4000,
      `${png.name} ${png.bytes.length} bytes`,
    );
    const svg = await dl("svg");
    check(
      "SVG export is the static picture",
      svg.bytes.toString().startsWith("<svg") && svg.bytes.toString().includes("2x + 5 = 17"),
      svg.name,
    );
    const docx = await dl("docx");
    const dtext = docx.bytes.toString("latin1");
    check(
      "Word export holds the picture and the directions",
      dtext.startsWith("PK") &&
        dtext.includes("word/media/image1.png") &&
        dtext.includes("Do the same thing to both sides"),
      `${docx.name} ${docx.bytes.length} bytes`,
    );

    // student link in a fresh context (no teacher session)
    const eqLink = await page.locator("#mb-link").inputValue();
    check(
      "the student link is not a teacher path",
      new URL(eqLink).pathname === "/models/" && !/teacher/.test(eqLink),
    );
    await axe(page, "builder, equation");

    const sctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const sp = await sctx.newPage();
    watch(sp, "student-eq");
    await sp.goto(eqLink);
    await sp.locator("#vm-stage svg").first().waitFor();
    check(
      "student page opens the equation in a fresh context",
      (await sp.locator("#vm-title").textContent()).includes("Solve on the balance"),
    );
    const sAmount = sp.locator("[data-amount]");
    await sp.locator('[data-op="−"]').focus();
    await sp.keyboard.press("Enter");
    await sAmount.focus();
    await sp.keyboard.type("9");
    await sp.keyboard.press("Enter");
    check(
      "student: a move the equation cannot use is still balanced and coached, never answered",
      !(await sp.locator("[data-fb]").textContent()).includes("x = 6"),
    );
    await sp.locator("[data-reset]").click();
    for (const [op, n] of [
      ["−", "5"],
      ["÷", "2"],
    ]) {
      await sp.locator(`[data-op="${op}"]`).focus();
      await sp.keyboard.press("Enter");
      await sAmount.focus();
      await sp.keyboard.type(n);
      await sp.keyboard.press("Enter");
    }
    check(
      "student solves it by keyboard at 390px",
      (await sp.locator("[data-fb]").textContent()).includes("x = 6"),
    );
    check("student page: no horizontal scroll at 390px", await noScroll(sp));
    check(
      "student page: nothing animates under reduced motion",
      (await sp.evaluate(() => document.getAnimations().length)) === 0,
    );
    await axe(sp, "student equation 390px");

    // ratio
    await page.locator('[data-tab="ratio"]').click();
    const rf = page.locator('[data-form="ratio"]');
    check(
      "one screen per configurator: only the ratio form shows",
      (await page.locator("[data-form]:visible").count()) === 1,
    );
    await rf.locator('[name="bu"]').fill("Cups of Flour");
    await page.waitForTimeout(450);
    check(
      "ratio: two units with the same name are refused",
      (await page.locator("#mb-error").textContent()).includes("different names"),
    );
    await rf.locator('[name="bu"]').fill("cups of sugar");
    await rf.locator('input[value="tape"]').check();
    await page.waitForTimeout(450);
    check(
      "ratio: tape diagram preview draws",
      (await page.locator("#mb-stage svg desc").first().textContent()).startsWith("Tape diagram"),
    );
    const ans = page.locator("#mb-stage [data-answer]");
    await ans.fill("5");
    await page.locator("#mb-stage [data-check]").click();
    check(
      "ratio: a wrong answer gets revise feedback",
      (await feedback(page).getAttribute("data-tone")) === "warn",
    );
    await ans.fill("11");
    await page.locator("#mb-stage [data-check]").click();
    check(
      "ratio: adding instead of multiplying is named",
      (await feedback(page).textContent()).includes("added the same amount"),
    );
    check(
      "ratio: a miss does not reveal the answer",
      !(await page.locator("#mb-stage svg").first().innerHTML()).includes(">8<") &&
        !(await feedback(page).textContent()).includes("8"),
    );
    await ans.fill("8");
    await ans.press("Enter");
    check(
      "ratio: the right answer is confirmed and revealed",
      (await feedback(page).getAttribute("data-tone")) === "good",
      await feedback(page).textContent(),
    );
    await page.locator("#mb-stage [data-next]").click();
    const newQ = await page.locator("#mb-stage [data-qlabel]").textContent();
    check("ratio: New problem asks a new question", newQ.includes("15 cups of flour"), newQ);
    await rf.locator('input[value="dnl"]').check();
    await page.waitForTimeout(450);
    const ratioLink = await page.locator("#mb-link").inputValue();
    await axe(page, "builder, ratio");
    const rp = await sctx.newPage();
    watch(rp, "student-ratio");
    await rp.goto(ratioLink);
    await rp.locator("#vm-stage svg").first().waitFor();
    check(
      "student ratio link opens the double number line",
      (await rp.locator("#vm-stage svg desc").first().textContent()).startsWith(
        "Double number line",
      ),
    );
    check("student ratio: no horizontal scroll at 390px", await noScroll(rp));
    await axe(rp, "student ratio 390px");

    // vocabulary
    await page.locator('[data-tab="vocab"]').click();
    await page
      .locator('[data-form="vocab"] select option[value="ratio"]')
      .waitFor({ state: "attached" });
    await page.locator(".mb-lang select").selectOption("both");
    await page.waitForTimeout(400);
    await page.locator("#mb-stage .vm-sort li").first().waitFor();
    const items = page.locator("#mb-stage .vm-sort li");
    const first = items.nth(0);
    const firstText = await first.locator("p").first().textContent();
    const data = JSON.parse(
      (await import("node:fs")).readFileSync(join(ROOT, "data/ewl/pocket-reference.json"), "utf8"),
    );
    const entry = data.entries.find((e) => e.id === "ratio");
    const isExample = firstText.trim() === entry.example.trim();
    await first.locator(`[data-choice="${isExample ? "non" : "example"}"]`).click();
    check(
      "vocab: a wrong sort points back to the meaning",
      (await first.locator(".vm-feedback").getAttribute("data-tone")) === "warn",
    );
    await first.locator(`[data-choice="${isExample ? "example" : "non"}"]`).click();
    check(
      "vocab: the right sort is confirmed",
      (await first.locator(".vm-feedback").getAttribute("data-tone")) === "good",
    );
    check(
      "vocab: picture and Spanish shown",
      (await page.locator("#mb-stage .vm-pic > svg").count()) === 1 &&
        (await page.locator("#mb-stage .vm-pic").textContent()).includes(entry.termEs),
    );
    const vpng = await dl("png");
    check(
      "vocab: PNG export with the picture works",
      vpng.bytes.subarray(1, 4).toString() === "PNG" && vpng.bytes.length > 4000,
      `${vpng.bytes.length} bytes`,
    );
    const vocabLink = await page.locator("#mb-link").inputValue();
    await axe(page, "builder, vocabulary");
    const vp = await sctx.newPage();
    watch(vp, "student-vocab");
    await vp.goto(vocabLink);
    await vp.locator("#vm-stage .vm-sort").waitFor();
    check(
      "student vocabulary link opens the word study",
      (await vp.locator("#vm-stage").textContent()).includes(entry.term),
    );
    check("student vocabulary: no horizontal scroll at 390px", await noScroll(vp));
    await axe(vp, "student vocabulary 390px");

    // language scenario
    await page.locator('[data-tab="lang"]').click();
    const lf = page.locator('[data-form="lang"]');
    await lf.locator('input[value="Argue"]').check();
    await lf.locator('input[value="frames"]').check();
    await page.waitForTimeout(450);
    const langLink = await page.locator("#mb-link").inputValue();
    check(
      "language: link targets the mission with band and tier",
      /\/access-practice-lab\/future-language\/[a-z]+\/[a-z0-9-]+\?grades=6-8&tier=1$/.test(
        langLink,
      ),
      langLink,
    );
    await axe(page, "builder, language");
    const lp = await sctx.newPage();
    watch(lp, "student-mission");
    await lp.goto(langLink);
    const tier1 = lp.locator('[data-fl-tier="1"]');
    // The mission opens on Look; the supports are inside the answer step, under "Help with words and sentences".
    await tier1.waitFor({ state: "attached", timeout: 20000 });
    await lp.locator(".fl-nextstep .fl-primary-btn:visible").first().click();
    // Outer fold first, then the level panel inside it.
    const folds = lp.locator('details:not([open]):has([data-fl-tier="1"]) > summary');
    while (!(await tier1.isVisible()) && (await folds.count())) await folds.first().click();
    await tier1.waitFor({ timeout: 5000 });
    check(
      "the mission opens with sentence frames selected",
      (await tier1.getAttribute("aria-pressed")) === "true",
    );
    await lp.locator('[data-fl-tier="3"]').click();
    await lp
      .locator('[data-fl-tier="3"][aria-pressed="true"]')
      .waitFor({ timeout: 5000 })
      .then(() => check("the learner can still change the tier", true))
      .catch(() => check("the learner can still change the tier", false));

    // invalid link + builder at 390px
    const bad = await sctx.newPage();
    await bad.goto(`${base}/models/?m=garbage!!`);
    check(
      "a broken link shows a friendly message",
      (await bad.locator("#vm-title").textContent()).includes("not complete"),
    );
    const narrow = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const np = await narrow.newPage();
    watch(np, "builder-390");
    await np.goto(`${base}/teacher-tools/model-builder/`);
    await np.locator("#mb-stage svg").first().waitFor();
    check("builder: no horizontal scroll at 390px", await noScroll(np));
    const focusRing = await np.evaluate(() => {
      const b = document.querySelector('[data-tab="ratio"]');
      b.focus({ focusVisible: true });
      return getComputedStyle(b).outlineWidth;
    });
    check("builder: visible 3px focus ring", focusRing === "3px", focusRing);
    check("no console or page errors", errors.length === 0, errors.slice(0, 5).join(" | "));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(
    `verify:visual-model-builder-browser: ${results.length - failed.length}/${results.length} passed`,
  );
  process.exit(failed.length ? 1 : 0);
}
main();
