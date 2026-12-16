// /strategies/downloads/ in a real browser: every bundle as Word and as a print sheet, laptop and narrow phone, EN and ES.
//   node tools/lp/workspace/downloads-e2e.mjs [--base https://thelanguagepage.com]
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "playwright";
import { startServer } from "../server.mjs";

const at = process.argv.indexOf("--base");
const { server, base } =
  at > 0 ? { server: null, base: process.argv[at + 1] } : await startServer({ port: 0 });
const shots = mkdtempSync(path.join(tmpdir(), "downloads-e2e-"));
const browser = await chromium.launch();

async function axe(page, name) {
  const { violations } = await new AxeBuilder({ page }).include("main").analyze();
  assert.deepEqual(
    violations.map((v) => `${v.id}: ${v.nodes[0].html}`),
    [],
    name,
  );
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(over <= 0, `${name} is ${over}px too wide`);
  await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
}

try {
  for (const width of [1280, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", (e) => problems.push(e.message));
    const posts = [];
    page.on("request", (r) => r.method() !== "GET" && posts.push(r.url()));
    const word = async (kind) => {
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        page.locator(`[data-focus="bundle-${kind}-docx"]`).click(),
      ]);
      assert.equal(readFileSync(await file.path(), "latin1").slice(0, 2), "PK");
      return file.suggestedFilename();
    };

    // With no plan the page says so and points at the planner; the link from there comes back here.
    await page.goto(`${base}/strategies/downloads/`);
    await page.getByText("There are no week plans in this browser yet.").waitFor();
    assert.doesNotMatch(
      await page.locator("main").innerText(),
      /premium|subscri|checkout|\$|sign in/i,
    );
    await page.goto(`${base}/strategies/week/`);
    await page.locator(".ss-app .btn-primary").first().click();
    await page.getByRole("link", { name: "Download week packet" }).click();
    await page.locator("#bun-week").waitFor();
    await axe(page, `cards-${width}`);

    assert.match(await word("week"), /^week-packet-\d{4}-\d{2}-\d{2}\.docx$/);
    await page.getByRole("checkbox", { name: "Grades 2–3" }).check();
    assert.equal(await word("conf"), "conference-kit-2-3.docx");
    assert.equal(await page.getByRole("checkbox", { name: "Grades 2–3" }).isChecked(), true);
    await page.locator("#bun-lang").selectOption("es");
    assert.equal(await word("letters"), "family-letters-es.docx");

    for (const kind of ["week", "conf", "letters"]) {
      await page.locator(`[data-focus="bundle-${kind}-pdf"]`).click();
      await page.locator("#bun-sheet-h").waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.id), "bun-sheet-h");
      await axe(page, `sheet-${kind}-${width}`);
      if (width === 1280) await page.pdf({ path: path.join(shots, `${kind}.pdf`) });
      await page.locator('[data-act="sheet-close"]').click();
      assert.equal(
        await page.evaluate(() => document.activeElement.dataset.focus),
        `bundle-${kind}-pdf`,
      );
    }
    await page.goto(`${base}/strategies/downloads/?lang=es`);
    await page.getByRole("heading", { name: "Paquete semanal" }).waitFor();
    await axe(page, `es-${width}`);
    assert.deepEqual(problems, []);
    assert.deepEqual(
      posts.filter((u) => new URL(u).pathname.startsWith("/api/workspace")),
      [],
    );
    await context.close();
  }
  console.log(`downloads-e2e: PASS (${shots})`);
} finally {
  await browser.close();
  server?.closeAllConnections();
  server?.close();
}
