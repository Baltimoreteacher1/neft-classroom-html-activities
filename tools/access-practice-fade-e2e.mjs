#!/usr/bin/env node
/**
 * The scaffold fade offer, driven in a real browser (ACCESS Practice Lab, Reading room, grades 6-8):
 *   a learner finishes three activities in a row without opening help -> the next-best-step card offers the next
 *   activity with help closed ("Next: help closed") beside "Next with help"; the offer is a link (mode=independent),
 *   never automatic; a miss or opened help means no offer; "Learn with help" is still on the activity page after
 *   following it. Nothing is stored beyond the room's own saved results, no student label appears, and nothing is
 *   requested from any host but the page's own. Serves the source tree; a missing browser is a SKIP locally, a FAIL in CI.
 */
import { readFileSync } from "node:fs";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-practice-fade-e2e: SKIP: playwright is not installed.");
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
  console.warn(`access-practice-fade-e2e: SKIP: no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}

// Level A of Reading: the first four activities that are plain multiple choice, with answers read from the content.
const reading = JSON.parse(
  readFileSync(
    new URL("../access-practice-lab/content/g6-8/Reading.json", import.meta.url),
    "utf8",
  ),
);
const items = reading.levels.A.activities
  .filter((a) => a.type === "multipleChoice" && a.answer && a.options?.length > 1)
  .slice(0, 4);
if (items.length < 4) {
  console.error("access-practice-fade-e2e: need four multiple-choice items in Reading level A");
  process.exit(1);
}
const wrongOf = (a) => a.options.find((o) => o.id !== a.answer).id;

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addInitScript(() => {
  if (!sessionStorage.getItem("seeded")) {
    localStorage.setItem(
      "accessPracticeLab:v1:prefs",
      JSON.stringify({ lang: "en", langChosen: true }),
    );
    sessionStorage.setItem("seeded", "1");
  }
});
const page = await context.newPage();
const foreign = [];
page.on("request", (r) => {
  const u = r.url();
  if (!u.startsWith(base) && !u.startsWith("data:") && !u.startsWith("blob:")) foreign.push(u);
});
const errors = [];
page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));

const open = async (a, query = "") => {
  await page.goto(`${base}/access-practice-lab/Reading/A/${a.id}?grades=6-8${query}`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector("article.activity .lf-rail", { state: "attached" });
  // the first visit opens the skill lesson; "Got it" closes it without opening any help
  if (
    await page
      .locator("[data-frame-ready]")
      .isVisible()
      .catch(() => false)
  )
    await page.click("[data-frame-ready]");
};
const answer = async (id) => {
  await page.locator(`label.choice:has([data-ans-choice][value="${id}"])`).click();
  await page.click("[data-check]");
  await page.waitForSelector(".feedback");
};
const nextCard = async () => ({
  title:
    (await page
      .locator("#lf-next-h")
      .textContent()
      .catch(() => "")) || "",
  hrefs: await page
    .locator("#lf-next a.btn")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href"))),
  text:
    (await page
      .locator("#lf-next")
      .textContent()
      .catch(() => "")) || "",
});

// 1. two help-free activities: the ordinary card, no offer
await open(items[0]);
await answer(items[0].answer);
let card = await nextCard();
ok(
  /Keep going/.test(card.title),
  `after one help-free activity the card is the ordinary one (${card.title})`,
);
await open(items[1]);
await answer(items[1].answer);
card = await nextCard();
ok(/Keep going/.test(card.title), `after two it is still the ordinary one (${card.title})`);

// 2. the third: the offer appears, as links, never automatically
await open(items[2]);
await answer(items[2].answer);
card = await nextCard();
ok(
  /help closed/i.test(card.title),
  `after three help-free activities the card offers help closed (${card.title})`,
);
ok(
  card.hrefs.length === 2 &&
    /mode=independent/.test(card.hrefs[0]) &&
    !/mode=independent/.test(card.hrefs[1]),
  `two real links: help closed, then with help (${card.hrefs.join(" | ")})`,
);
ok(/turn help back on/i.test(card.text), "the card says help can be turned back on");
ok(
  !/\b(level|score|proficien|great job|smart|advanced|gifted)\b/i.test(card.text),
  "the offer carries no label, level or score",
);
ok(
  page.url().includes(items[2].id),
  "nothing moved on its own: the learner is still on the same activity",
);

// 3. following it opens the next activity with help closed, and help is still one switch away
await page.click("#lf-next a.btn-primary");
await page.waitForSelector("article.activity .lf-rail", { state: "attached" });
ok(
  await page.locator('input[name="practiceMode"][value="independent"]').isChecked(),
  "the offer opens the next activity in Try independently",
);
await page.locator(".act-help > summary").click();
await page.locator('input[name="practiceMode"][value="supported"]').check();
ok(
  await page.locator('input[name="practiceMode"][value="supported"]').isChecked(),
  "Learn with help can be switched back on",
);

// 4. a miss ends it: the offer does not follow a hard activity
await open(items[3]);
await answer(wrongOf(items[3]));
await answer(items[3].answer).catch(() => {});
card = await nextCard();
ok(
  !/help closed/i.test(card.title),
  `after a miss the card is not the offer (${card.title || "none"})`,
);

// 4b. kill switch: with the flag off the third help-free activity shows the ordinary card
{
  const off = await context.newPage();
  await off.route("**/api/flags", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ flags: { scaffold_fade_signal: false } }),
    }),
  );
  const seen = [];
  for (const a of items.slice(0, 3)) {
    await off.goto(`${base}/access-practice-lab/Reading/A/${a.id}?grades=6-8`, {
      waitUntil: "networkidle",
    });
    await off.waitForSelector("article.activity .lf-rail", { state: "attached" });
    if (
      await off
        .locator("[data-frame-ready]")
        .isVisible()
        .catch(() => false)
    )
      await off.click("[data-frame-ready]");
    await off.locator(`label.choice:has([data-ans-choice][value="${a.answer}"])`).click();
    await off.click("[data-check]");
    await off.waitForSelector(".feedback");
    seen.push((await off.locator("#lf-next-h").textContent()) || "");
  }
  ok(
    !/help closed/i.test(seen.join("|")),
    `flag off: no offer after three help-free activities (${seen.join(" | ")})`,
  );
  await off.close();
}

// 5. results are the only thing stored: no fade key, no label
const keys = await page.evaluate(() =>
  // lp:my-level is the learner's own Starter / Core / Stretch choice. The fade itself must never store anything.
  Object.keys(localStorage).filter((k) => k !== "lp:my-level" && /fade|ready|level/i.test(k)),
);
ok(keys.length === 0, `no fade or label is stored (${keys.join(", ") || "none"})`);
ok(
  foreign.length === 0,
  `nothing requested from another host${foreign.length ? `: ${foreign.join(", ")}` : ""}`,
);
ok(errors.length === 0, `no page errors${errors.length ? `: ${errors.join("; ")}` : ""}`);

await browser.close();
server?.close();
if (failures.length) {
  console.error(`\naccess-practice-fade-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\naccess-practice-fade-e2e: all checks passed");
