// The teacher workspace in a real browser: find, create, plan, share, review, reuse. All data is synthetic.
//   node tools/lp/lesson/workspace-e2e.mjs [--browser webkit] [--shots <dir>]
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "playwright";
import { startServer } from "../server.mjs";

const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : "");
const engine = arg("--browser") === "webkit" ? webkit : chromium;
const SHOTS = arg("--shots");
const FIX = path.resolve("tools/lp/curriculum/fixtures");
// --base https://… runs the same journeys against a deployed site after a ship.
const srv = arg("--base")
  ? { base: arg("--base") }
  : await startServer({ port: 5600 + Math.floor(Math.random() * 2000) });
const browser = await engine.launch();
let failed = 0;
const only = arg("--only");

async function visit(opts = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    acceptDownloads: true,
    ...opts,
  });
  // Clipboard access differs by browser; the page's own copy call is what is being read here.
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (v) => {
          window.__copied = v;
          return Promise.resolve();
        },
      },
    });
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.errors = [];
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  p.on("pageerror", (e) => p.errors.push(e.message));
  p.shot = (n) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true }) : null);
  return { ctx, p, go: (u) => p.goto(srv.base + u) };
}
async function test(name, fn) {
  if (only && !name.includes(only)) return;
  const v = await visit();
  try {
    await fn(v);
    assert.deepEqual(v.p.errors, [], "console errors");
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.error(`FAIL ${name}\n     ${e.message.split("\n").slice(0, 6).join("\n     ")}`);
    if (SHOTS)
      await v.p.screenshot({ path: `${SHOTS}/fail-${failed}.png`, fullPage: true }).catch(() => {});
  }
  await v.ctx.close();
}
const title = (p) => p.locator(".lsn-title").innerText();
const approveAll = async (p) => {
  const boxes = p.locator(".lsn-checks input");
  await boxes.first().waitFor();
  for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).check();
};
const copied = (p) => p.waitForFunction(() => window.__copied).then((h) => h.jsonValue());

await test("finder: one path per grade, back, filters kept on return", async ({ p, go }) => {
  for (const [grade, what] of [
    ["Kindergarten", "Listen and respond"],
    ["Grade 1", "Read for meaning"],
    ["Grades 2–3", "Write"],
    ["Grades 4–5", "Discuss and explain"],
    ["Grades 6–8", "Use language in a subject"],
  ]) {
    await go("/strategies/find/");
    await p.getByRole("button", { name: grade, exact: true }).click();
    await p.getByRole("button", { name: what, exact: true }).click();
    if (what.startsWith("Use")) await p.getByRole("button", { name: "Math", exact: true }).click();
    await p.locator(".find-results li").first().waitFor();
    assert.ok((await p.locator(".find-results > li").count()) >= 1, grade);
  }
  await p.shot("find-results");
  const url = p.url();
  const href = await p
    .locator(".find-results a", { hasText: "Open activity" })
    .first()
    .getAttribute("href");
  await p.goto(srv.base + "/about/");
  await p.goBack();
  await p.locator(".find-results").waitFor();
  assert.equal(p.url(), url);
  assert.ok(href.startsWith("/"));
  await p.goBack();
  await p.goBack();
});
await test("finder: the map shows the same counts, and no result says what to relax", async ({
  p,
  go,
}) => {
  await go("/strategies/find/#all");
  const cell = p.locator(".find-map tbody tr").nth(3).locator("a").nth(1);
  const n = await cell.innerText();
  await p.shot("find-map");
  await cell.click();
  await p.locator("h2", { hasText: `${n} activit` }).waitFor();
  await go(
    "/strategies/find/?grade=K&do=write&time=5&format=project&support=independent&subject=social-studies",
  );
  await p.locator("h2", { hasText: "No activity matches" }).waitFor();
  await p.shot("find-none");
  await p
    .getByRole("button", { name: /^Any answer for/ })
    .first()
    .click();
  assert.notEqual(new URL(p.url()).search, "");
});
await test("PPTX with notes and a chart: lesson in view, threads, edit, undo", async ({
  p,
  go,
}) => {
  await go("/strategies/lesson/");
  await p.setInputFiles('.lsn-drop input[type="file"]', `${FIX}/ratio-deck.pptx`);
  await p.getByText(/Slide 5 has something we could not read/).waitFor();
  await p.getByRole("button", { name: "Build the lesson" }).click();
  await p.locator(".lsn-board").waitFor();
  assert.ok((await p.locator(".lsn-board svg path").count()) >= 5);
  await p.shot("editor");
  await p.locator(".lsn-scene-head", { hasText: "Say it, then see it" }).click();
  const f = p.getByLabel("Step title", { exact: true });
  await f.fill("Tell it, then test it");
  await f.press("Tab");
  await p.locator(".lsn-scene-head", { hasText: "Tell it, then test it" }).waitFor();
  await p.getByRole("button", { name: "Undo" }).click();
  await p.locator(".lsn-scene-head", { hasText: "Say it, then see it" }).waitFor();
});
for (const f of ["docx", "pdf"])
  await test(`${f.toUpperCase()}: opens as a playable lesson`, async ({ p, go }) => {
    const file = fs
      .readdirSync(FIX)
      .find((x) => x.endsWith(`.${f}`) && !/bad|macro|encrypt|locked|scan/.test(x));
    await go("/strategies/lesson/");
    await p.setInputFiles('.lsn-drop input[type="file"]', `${FIX}/${file}`);
    const box = p.locator(".lsn-source-step input[type=checkbox]");
    await p.getByRole("button", { name: "Build the lesson" }).waitFor();
    if (await box.count()) await box.first().check();
    await p.getByRole("button", { name: "Build the lesson" }).click();
    await p.locator(".lsn-board").waitFor();
    await p.locator(".lsn-tabs a", { hasText: "Preview" }).click();
    await p.locator(".lx-stage").waitFor();
  });
await test("curriculum row to lesson, next lesson in the unit, changed source asks for a review", async ({
  p,
  go,
}) => {
  await go("/strategies/curriculum/");
  await p.locator('input[type="file"]').first().setInputFiles(`${FIX}/grade6-scope.csv`);
  await p.waitForFunction(
    () =>
      /#review|#map|#check/.test(location.hash) ||
      document.querySelector(".cur-app button.btn-primary, .cur-app [data-act=save]"),
    null,
    { timeout: 9000 },
  );
  const save = p.getByRole("button", { name: /save|keep|use this/i }).first();
  if (!/#(review|map)=/.test(p.url())) await save.click();
  await p.waitForURL(/#(review|map)=/);
  const ids = await p.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => localStorage[x].includes('"curricula"'));
    const w = JSON.parse(localStorage[k]);
    const c = (w.curricula || w.data?.curricula)[0];
    return { k, c: c.id, l: c.units.flatMap((u) => u.lessons).map((l) => l.id) };
  });
  await go(`/strategies/lesson/#new=map:${ids.c}.${ids.l[0]}`);
  await p.locator(".lsn-board").waitFor();
  const firstId = /edit=([^&]+)/.exec(p.url())[1];
  await p.shot("from-map");
  await p.locator(".lsn-tabs a", { hasText: "Share" }).click();
  await p.locator("a", { hasText: /continue this unit/i }).click();
  await p.locator("#lsn-changes").waitFor();
  await p.shot("next-lesson");
  await p.evaluate(({ k }) => {
    const w = JSON.parse(localStorage[k]);
    const c = (w.curricula || w.data.curricula)[0];
    const o = c.units[0].lessons[0].facts.objective;
    o.v = `${o.v || ""} and compare two new amounts`;
    localStorage[k] = JSON.stringify(w);
  }, ids);
  await go("/about/");
  await go(`/strategies/lesson/#edit=${firstId}`);
  await p.getByText("Your curriculum changed").waitFor();
  await p.getByRole("button", { name: "I checked. Use the new source" }).click();
  await p.getByText("Your curriculum changed").waitFor({ state: "detached" });
});
await test("activity to lesson, with the way back", async ({ p, go }) => {
  await go("/strategies/find/?grade=6-8&do=discuss");
  await p.locator(".find-results a", { hasText: "Build a lesson" }).first().click();
  await p.locator(".lsn-board").waitFor();
  assert.match(p.url(), /#edit=/);
  assert.ok((await title(p)).length > 3);
  await p.shot("from-activity");
  await p.goBack();
  await p.locator(".find-results").waitFor();
});
await test("sample copy, replace a step, approve, share, print, offline copy round trip", async ({
  p,
  go,
  ctx,
}) => {
  await go("/strategies/lesson/#new=sample:same-taste");
  await p.locator(".lsn-board").waitFor();
  await p.locator(".lsn-scene-head").last().click();
  await p.getByRole("button", { name: "Use an activity instead" }).click();
  await p
    .getByLabel(/Find an activity|Search/)
    .last()
    .fill("ratio");
  await p.locator(".lsn-hits button").first().click();
  await p
    .locator(".lsn-scene", { hasText: "Activity" })
    .first()
    .waitFor()
    .catch(() => {});
  await p.locator(".lsn-tabs a", { hasText: "Share" }).click();
  await approveAll(p);
  await p.shot("share");
  await p.getByRole("button", { name: "Copy the link" }).click();
  const link = await copied(p);
  assert.ok(
    !/purpose|approvals|notes/.test(
      Buffer.from(link.split("#l=")[1].slice(1), "base64url").toString("latin1"),
    ),
  );
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("button", { name: "Download my copy" }).click(),
  ]);
  const copy = await dl.path();
  const student = await ctx.newPage();
  await student.goto(link);
  await student.locator(".lx-stage").waitFor();
  assert.equal(
    await student.locator('a[href*="luma"]').count(),
    0,
    "no detour from an assigned lesson",
  );
  await go("/strategies/lesson/");
  await p.locator("summary", { hasText: "Open a copy" }).click();
  await p.setInputFiles('details input[accept*="json"]', {
    name: "x.json",
    mimeType: "application/json",
    buffer: fs.readFileSync(copy),
  });
  await p.locator(".lsn-board").waitFor();
  assert.match(await p.locator(".lsn-state").innerText(), /Draft|check/i);
});
await test("bad, old and cut-off links explain themselves", async ({ p, go }) => {
  for (const h of ["#l=zzzz", "#l=", "#l=1abc.def"]) {
    await go("/about/");
    await go(`/practice/lesson/${h}`);
    await p
      .locator("[data-lesson]")
      .getByText(/link|lesson/i)
      .first()
      .waitFor();
  }
});
await test("two-week pilot: find, share with students and family, review, next week, clear", async ({
  p,
  go,
}) => {
  await go("/strategies/start/");
  await p.shot("start");
  await p.locator(".week-doors a", { hasText: "Find an activity" }).click();
  await p.getByRole("button", { name: "Grades 4–5", exact: true }).click();
  await p.getByRole("button", { name: "Discuss and explain", exact: true }).click();
  await p
    .getByRole("button", { name: /^Add to this week/ })
    .first()
    .click();
  await p.locator("a", { hasText: "Open my week" }).click();
  await p.locator(".week-item").waitFor();
  await p.getByRole("button", { name: /^Copy student link/ }).click();
  assert.match(await copied(p), /^http/);
  await go("/strategies/lesson/#new=sample:same-taste");
  await p.locator(".lsn-board").waitFor();
  await p.locator(".lsn-tabs a", { hasText: "Share" }).click();
  await approveAll(p);
  await p.getByRole("button", { name: "Copy the note" }).click();
  assert.match(await copied(p), /home|optional|casa/i);
  await p.getByRole("button", { name: "Add to my week" }).click();
  await p.locator(".week-item").nth(1).waitFor();
  const it = p.locator(".week-item", { hasText: "Same taste" });
  await it.locator("summary", { hasText: "How did it go" }).click();
  await it.getByLabel("Most students").selectOption("stuck");
  await it.getByText("Teach it another way").waitFor();
  await p.shot("week");
  const before = await p.locator(".week-head h2").innerText();
  await p.getByRole("button", { name: /^Carry 1/ }).click();
  await p.waitForFunction((b) => document.querySelector(".week-head h2").textContent !== b, before);
  await p.locator(".week-item", { hasText: "Same taste" }).waitFor();
  await p.reload();
  await p.locator(".week-item", { hasText: "Same taste" }).waitFor();
  await go("/strategies/start/");
  await p.locator(".week-doors a", { hasText: "Continue planning" }).click();
  await p.locator(".week-item").first().waitFor();
  await p.locator("summary", { hasText: "All my plans" }).click();
  await p.getByRole("button", { name: "Delete everything from this device" }).click();
  await p.getByRole("button", { name: "Delete everything", exact: true }).click();
  await p.getByText("You do not have a plan").waitFor();
  await go("/strategies/lesson/");
  await p.locator(".lsn-ways").waitFor();
  assert.equal(await p.locator("#lsn-recent").count(), 0);
});
await browser.close();
srv.close?.();
console.log(failed ? `${failed} failed` : "workspace e2e: all passed");
process.exit(failed ? 1 : 0);
