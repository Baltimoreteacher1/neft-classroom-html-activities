// Every published lesson pack in a real browser: catalog, teacher page, notes, Word file, week plan, student page, print
// and projector view, on a laptop and a narrow phone.
//   node tools/lp/packs/packs-e2e.mjs [--base https://thelanguagepage.com]
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "playwright";
import { handlePackNotes } from "../../../functions/_lib/workspace/pack-notes.js";
import { startServer } from "../server.mjs";
import { loadPacks } from "./load.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const packs = loadPacks(ROOT);
const at = process.argv.indexOf("--base");
const { server, base } =
  at > 0
    ? { server: null, base: process.argv[at + 1] }
    : await startServer({
        port: 0,
        // The published notes, answered as production answers them.
        async extraRoute(req, res, url) {
          if (url.pathname !== "/api/workspace/pack-notes") return false;
          let text = "";
          for await (const part of req) text += part;
          const { status, body } = await handlePackNotes({ body: JSON.parse(text) });
          res.writeHead(status, { "Content-Type": "application/json" });
          res.end(JSON.stringify(body));
          return true;
        },
      });
const shots = mkdtempSync(path.join(tmpdir(), "packs-e2e-"));
const browser = await chromium.launch();
// What a browser's print window uses when nobody changes it.
const margin = { top: "0.4in", bottom: "0.4in", left: "0.4in", right: "0.4in" };

async function check(page, name) {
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
  assert.ok(packs.length, "no pack is published");
  for (const width of [1280, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", (e) => problems.push(`${page.url()} ${e.message}`));
    await page.goto(`${base}/strategies/packs/`);
    await page.locator("[data-pk-filters]").waitFor();
    assert.equal(await page.locator("[data-pack]:visible").count(), packs.length);
    assert.doesNotMatch(await page.locator("main").innerText(), /draft|premium|beta|price/i);
    await page.locator("#pk-subject").selectOption("math");
    assert.equal(
      await page.locator("[data-pack]:visible").count(),
      packs.filter((p) => p.subject === "math").length,
    );
    await check(page, `catalog-${width}`);

    for (const p of packs) {
      await page.goto(`${base}/strategies/packs/${p.id}/`);
      await page.locator("[data-pk-add]").click();
      await page.getByText("Added to your week.").waitFor();
      await page.locator("[data-pk-notes]").click();
      await page.locator("#pk-notes table").first().waitFor();
      const notes = await page.locator("#pk-notes").innerText();
      for (const a of p.teacher.answerKey) assert.ok(notes.includes(a.a), `${p.id}: ${a.q}`);
      await check(page, `${p.id}-teacher-${width}`);
      if (width === 1280) {
        const [file] = await Promise.all([
          page.waitForEvent("download"),
          page.locator("[data-pk-docx]").click(),
        ]);
        assert.equal(readFileSync(await file.path(), "latin1").slice(0, 2), "PK");
        await file.saveAs(path.join(shots, `${p.id}.docx`));
      }

      await page.goto(`${base}/practice/packs/${p.id}/`);
      await page.locator(".pk-choose").waitFor();
      const student = await page.locator("main").innerText();
      for (const a of p.teacher.answerKey) assert.ok(!student.includes(a.a), `${p.id}: ${a.q}`);
      await check(page, `${p.id}-student-${width}`);
      await page.getByRole("radio", { name: "On my own" }).check();
      assert.equal(await page.locator(".pk-block-frames:visible").count(), 0);
      await page.getByRole("radio", { name: "All kinds of help" }).check();
      if (width === 1280)
        await page.pdf({ path: path.join(shots, `${p.id}.pdf`), format: "Letter", margin });
      await page.locator("[data-pk-project]").click();
      await page.locator("[data-pk-next]").click();
      assert.equal(await page.locator(".pk-now").count(), 1);
      await page.locator("[data-pk-exit]").click();
    }
    await page.goto(`${base}/strategies/week/`);
    await page
      .locator(`a[href^="/strategies/packs/${packs.at(-1).id}/"]`)
      .first()
      .waitFor();
    assert.deepEqual(problems, []);
    await context.close();
  }
  console.log(`packs-e2e: PASS, ${packs.length} packs (${shots})`);
} finally {
  await browser.close();
  server?.closeAllConnections();
  server?.close();
}
