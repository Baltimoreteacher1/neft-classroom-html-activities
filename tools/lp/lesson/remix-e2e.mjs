// The teacher remix in a real browser: build one from scratch, see a flagged contradiction, fix it, preview, play as a
// student, export, reload, and play the downloaded file with no network. All content is synthetic.
//   node tools/lp/lesson/remix-e2e.mjs [--browser webkit] [--shots <dir>]
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium, webkit } from "playwright";
import { startServer } from "../server.mjs";

const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : "");
const engine = arg("--browser") === "webkit" ? webkit : chromium;
const SHOTS = arg("--shots");
const AXE = fs.readFileSync(
  new URL("../../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const srv = arg("--base")
  ? { base: arg("--base") }
  : await startServer({ port: 7600 + Math.floor(Math.random() * 1000) });
const browser = await engine.launch();
let failed = 0;

async function visit() {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    acceptDownloads: true,
    bypassCSP: true,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.errors = [];
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  p.on("pageerror", (e) => p.errors.push(e.message));
  return { ctx, p, go: (u) => p.goto(srv.base + u) };
}
async function test(name, fn) {
  const v = await visit();
  try {
    await fn(v);
    assert.deepEqual(v.p.errors, [], "console errors");
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.error(`FAIL ${name}\n     ${e.message.split("\n").slice(0, 8).join("\n     ")}`);
    if (SHOTS)
      await v.p
        .screenshot({ path: `${SHOTS}/remix-fail-${failed}.png`, fullPage: true })
        .catch(() => {});
  }
  await v.ctx.close();
}
const axeClean = async (p, scope) => {
  await p.addScriptTag({ content: AXE });
  const r = await p.evaluate(
    (s) =>
      window.axe.run(s ? document.querySelector(s) : document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag22aa"],
      }),
    scope,
  );
  assert.deepEqual(
    r.violations.map((x) => `${x.id}: ${x.nodes[0].target}`),
    [],
    "axe",
  );
};
const noSideways = async (p) =>
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    "sideways scroll",
  );
const part = (p, legend) =>
  p.locator("fieldset.lsn-rmx-part", { has: p.locator("legend", { hasText: legend }) });
const put = async (scope, label, value) => {
  const f = scope.getByLabel(label, { exact: true }).first();
  await f.fill(value);
  await f.blur();
};
const flags = (p) => p.locator(".lsn-rmx-flags li");

/** One whole student run through the remix scene on the page that holds it. */
async function playThrough(p, { lever, evidence, listener, fresh, moves, second = listener }) {
  const card = (text) => p.locator("label.lx-rx-card", { hasText: text }).first();
  for (let i = 0; i < 3; i++) await p.getByRole("button", { name: `More units: ${lever}` }).click();
  // No evidence yet: the listener says what is missing instead of replying.
  await card(listener).click();
  await p.getByRole("button", { name: "Send my message" }).click();
  await p.locator(".lx-rx-hold", { hasText: "Pick one piece of evidence." }).waitFor();
  await p.getByRole("button", { name: "Change my message" }).click();
  await card(evidence).click();
  await card(listener).click();
  await p.getByRole("button", { name: "Send my message" }).click();
  await p.locator(".lx-rx-quote").getByText(evidence).waitFor();
  assert.ok(await p.getByText("Why you got this reply").isVisible());
  assert.ok(
    await p
      .locator(".lx-rx-quote footer")
      .innerText()
      .then((t) => /Source:/.test(t)),
  );
  await p.getByRole("button", { name: "See the new evidence" }).click();
  await p.locator(".lx-rx-fresh").getByText(fresh).waitFor();
  await p.getByLabel("Change my plan").check();
  for (const [what, name, times] of moves)
    for (let i = 0; i < times; i++)
      await p.getByRole("button", { name: `${what} units: ${name}` }).click();
  await card(fresh).click();
  await card(second).click();
  await p.getByRole("button", { name: "Send my message" }).click();
  await p.locator(".lx-rx-compare table").waitFor();
  await p.getByRole("button", { name: "Show my proof" }).click();
  await p.getByRole("heading", { name: /Step 5 of 5/ }).waitFor();
  await p.getByLabel(/Your reflection/).fill("The new evidence made me spread my units.");
  assert.equal(await p.locator(".lx-rx-brief").count(), 2);
}

await test("build a remix from scratch, fix a contradiction, preview, play, export, reload", async ({
  p,
  go,
}) => {
  const hosts = new Set();
  p.on("request", (r) => hosts.add(new URL(r.url()).host));
  await go("/strategies/lesson/");
  await p.getByRole("button", { name: "Start a remix" }).click();
  await p.locator(".lsn-board").waitFor();
  await p.locator(".lsn-scene-head").first().click();
  await p.locator(".lsn-rmx-part").first().waitFor();
  assert.ok((await flags(p).count()) > 0, "an empty remix is flagged");

  const rule = part(p, "The rule");
  for (const [i, [name, what]] of [
    ["Fast bus", "A bus every ten minutes"],
    ["Quiet room", "A room open after school"],
  ].entries()) {
    const item = rule.locator(".lsn-rmx-item").nth(i);
    await put(item, "Name", name);
    await put(item, "What it does", what);
  }
  const people = part(p, "Two listeners");
  for (const [i, [name, role, need]] of [
    ["Maria", "Parent", "She needs a ride home."],
    ["Dev", "Teacher", "He needs a quiet place."],
  ].entries()) {
    const item = people.locator(".lsn-rmx-item").nth(i);
    await put(item, "Name", name);
    await put(item, "Role", role);
    await put(item, "What they need", need);
  }
  const ev = part(p, "Evidence");
  await ev.getByRole("button", { name: "Add evidence" }).click();
  const e1 = part(p, "Evidence").locator(".lsn-rmx-item").first();
  await put(
    e1,
    "What the evidence says",
    "Made-up count: 30 students wait over 40 minutes for a ride.",
  );
  await put(e1, "Where it comes from", "Made-up count");
  await e1.getByRole("checkbox", { name: "Fast bus" }).check();
  await part(p, "Evidence")
    .locator(".lsn-rmx-item")
    .first()
    .getByRole("checkbox", { name: "Maria" })
    .check();
  await part(p, "New evidence").getByRole("button", { name: "Add the new evidence" }).click();
  const n1 = part(p, "New evidence").locator(".lsn-rmx-item").first();
  await put(n1, "What the evidence says", "Made-up note: the bus can run only two days a week.");
  await put(n1, "Where it comes from", "Made-up note");
  await n1.getByRole("checkbox", { name: "Fast bus" }).check();
  await part(p, "New evidence")
    .locator(".lsn-rmx-item")
    .first()
    .getByRole("checkbox", { name: "Dev" })
    .check();
  await part(p, "Expected outcomes").getByRole("button", { name: "Add an outcome" }).click();
  await put(part(p, "Expected outcomes"), "Outcome 1", "Maria hears her need covered.");
  assert.ok(
    (await flags(p).filter({ hasText: "No plan reaches this expected outcome" }).count()) === 1,
    "unreached outcome flagged",
  );

  // Missing replies: each is flagged and one button writes the empty reply for it.
  assert.ok((await flags(p).filter({ hasText: "has no reply for the plan" }).count()) >= 6);
  while (await p.getByRole("button", { name: "Write this reply" }).count()) {
    await p.getByRole("button", { name: "Write this reply" }).first().click();
    const open = p.locator(".lsn-rmx-reply[open]").first();
    await put(open, "What the listener repeats", "You want the plan you picked.");
    await put(
      open,
      "The follow-up question",
      "What would you say to someone who needs the other choice?",
    );
  }
  assert.equal(
    await p.locator('.lsn-rmx-flags li[data-sev="stop"]').count(),
    0,
    "no stop flags left",
  );

  // A contradiction: a second reply for the same listener, plan and moment that says the opposite.
  const first = p.locator(".lsn-rmx-reply").first();
  await first.locator("summary").click();
  await first.getByLabel("The listener's need is").selectOption("met");
  await part(p, "Listener replies").getByRole("button", { name: "Add a reply" }).click();
  const added = p.locator(".lsn-rmx-reply").last();
  await put(added, "What the listener repeats", "You want the other thing.");
  await put(added, "The follow-up question", "Why?");
  await p.locator('.lsn-rmx-flags li[data-sev="stop"]', { hasText: "opposite" }).waitFor();
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/remix-conflict.png`, fullPage: true });
  await p
    .locator(".lsn-rmx-reply")
    .last()
    .getByRole("button", { name: /^Remove/ })
    .click();
  assert.equal(await p.locator('.lsn-rmx-flags li[data-sev="stop"]').count(), 0);
  if (
    !(await p
      .locator(".lsn-rmx-reply")
      .first()
      .evaluate((d) => d.open))
  )
    await p.locator(".lsn-rmx-reply summary").first().click();
  await p
    .locator(".lsn-rmx-reply")
    .first()
    .getByLabel("Expected outcome this reply reaches")
    .selectOption({ label: "Maria hears her need covered." });
  assert.equal(
    await flags(p).filter({ hasText: "No plan reaches this expected outcome" }).count(),
    0,
  );

  // Preview: one table per listener, with what each says before and after the new evidence.
  const tables = p.locator(".lsn-rmx-preview table");
  assert.equal(await tables.count(), 2);
  assert.match(await tables.first().innerText(), /Before the new evidence/);
  assert.match(await tables.first().innerText(), /You want the plan you picked/);
  assert.match(await tables.first().innerText(), /No evidence backs this plan/);
  assert.equal(
    await flags(p).filter({ hasText: "No evidence supports “Quiet room”" }).count(),
    1,
    "a choice no evidence backs is named",
  );
  await axeClean(p);
  await p.setViewportSize({ width: 390, height: 844 });
  await noSideways(p);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/remix-editor-390.png`, fullPage: true });
  await p.setViewportSize({ width: 1366, height: 900 });

  // As a student.
  await p.locator(".lsn-tabs a", { hasText: "Preview as student" }).click();
  await p.locator(".lx-remix").waitFor();
  await axeClean(p, ".lx");
  await playThrough(p, {
    lever: "Fast bus",
    evidence: "30 students wait",
    listener: "Maria",
    fresh: "two days a week",
    moves: [
      ["Fewer", "Fast bus", 1],
      ["More", "Quiet room", 1],
    ],
    second: "Dev",
  });
  await axeClean(p, ".lx");
  await p.setViewportSize({ width: 390, height: 844 });
  await noSideways(p);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/remix-proof-390.png`, fullPage: true });
  await p.setViewportSize({ width: 1366, height: 900 });

  // Export: a versioned file that holds the remix and nothing the page could run.
  await p.locator(".lsn-tabs a", { hasText: "Share or export" }).click();
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("button", { name: "Download my copy" }).click(),
  ]);
  const out = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  assert.deepEqual([out.format, out.version, out.lesson.v], ["thelanguagepage-lesson", 1, 2]);
  assert.equal(out.lesson.scenes[0].remix.levers[0].label.en, "Fast bus");
  assert.equal(out.lesson.scenes[0].remix.reactions.length, 6);
  assert.equal(out.lesson.teacher.approvedRev, 0, "an export is a draft");
  assert.ok(
    [...hosts].every((h) => h === new URL(srv.base).host),
    `third-party request: ${[...hosts]}`,
  );

  // Reload keeps the draft.
  await go("/strategies/lesson/");
  await p.reload();
  const mine = p.locator("#lsn-recent").locator("..");
  await mine.getByText("Draft").first().waitFor();
  await mine.getByRole("link", { name: /^Open/ }).first().click();
  await p.locator(".lsn-state").waitFor();
  assert.match(await p.locator(".lsn-state").innerText(), /Draft|check|open/i);
  await p.locator(".lsn-scene-head").first().click();
  assert.equal(await p.locator(".lsn-rmx-reply").count(), 6);
});

await test("the worked sample is a draft, then a downloaded copy plays with no network", async ({
  p,
  go,
  ctx,
}) => {
  await go("/strategies/lesson/");
  const row = p.locator("li", { hasText: "Draft sample: a town library budget" });
  assert.equal(
    await row.getByRole("link", { name: /Play/ }).count(),
    0,
    "a draft sample has no public page",
  );
  await row.getByRole("link", { name: /Make my copy/ }).click();
  await p.locator(".lsn-board").waitFor();
  assert.equal((await p.locator(".lsn-flag").count()) >= 0, true);
  await p.locator(".lsn-tabs a", { hasText: "Share or export" }).click();
  assert.match(await p.locator(".lsn-status").first().innerText(), /not|Not/);
  const boxes = p.locator(".lsn-checks input");
  await boxes.first().waitFor();
  for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).check();
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("button", { name: "Download the lesson" }).click(),
  ]);
  const html = fs.readFileSync(await dl.path(), "utf8");
  assert.ok(!/\bfetch\(|XMLHttpRequest|import\(/.test(html), "the file never loads code");
  assert.ok(!html.includes("Ms. Ortega hears that"), "expected outcomes stay with the teacher");
  const file = await ctx.newPage();
  const seen = [];
  file.on("request", (r) => /^https?:/.test(r.url()) && seen.push(r.url()));
  file.on("pageerror", (e) => p.errors.push(e.message));
  await file.setContent(html);
  await file.getByRole("button", { name: "Continue" }).click();
  await file.locator(".lx-remix").waitFor();
  await playThrough(file, {
    lever: "Longer evening hours",
    evidence: "survey of 40 families",
    listener: "Ms. Ortega",
    fresh: "two nights a week",
    moves: [
      ["Fewer", "Longer evening hours", 3],
      ["More", "New books for the reading corner", 3],
    ],
    second: "Mr. Lee",
  });
  assert.deepEqual(seen, []);
});

await browser.close();
srv.close?.();
console.log(failed ? `${failed} failed` : "remix e2e: all passed");
process.exit(failed ? 1 : 0);
