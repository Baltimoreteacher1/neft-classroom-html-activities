#!/usr/bin/env node
// "Bring my curriculum" in a real browser, with the synthetic fixtures:
//   node tools/lp/curriculum/curriculum-e2e.mjs [--base http://localhost:4810]
// The page must be built (tools/lp/build-site.mjs). Screenshots: reports/curriculum-e2e/. The activity list is the test
// catalog, so the results do not change when the site's own catalog does.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "../server.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../..");
const OUT = path.join(ROOT, "reports/curriculum-e2e");
const AXE = fs.readFileSync(path.join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const fx = (f) => path.join(HERE, "fixtures", f);
fs.mkdirSync(OUT, { recursive: true });

const at = process.argv.indexOf("--base");
const own = at < 0 ? await startServer({ port: 4841 }) : null;
const base = own?.base || process.argv[at + 1];
const PAGE = `${base}/strategies/curriculum/`;
let fails = 0;
const log = (name, ok, detail = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok || !detail ? "" : `: ${detail}`}`);
};
const browser = await chromium.launch();
const problems = [];

async function open(opts = {}, hash = "") {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    bypassCSP: true,
    ...opts,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    // The workspace API is a Pages Function; the static test server does not run it.
    if (m.type() === "error" && !/\/api\/workspace|404/.test(m.text() + m.location().url))
      problems.push(m.text());
  });
  await page.route("**/strategies/catalog.json*", (r) =>
    r.fulfill({ path: fx("catalog.json"), contentType: "application/json" }),
  );
  await page.goto(PAGE + hash);
  await page.waitForSelector("#cur-h, .cur-list");
  return page;
}
async function audit(page, name) {
  await page.evaluate(AXE);
  const bad = await page.evaluate(async () =>
    (
      await globalThis.axe.run(document.querySelector("main"), {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      })
    ).violations.map((v) => `${v.id} ${v.nodes[0].target}`),
  );
  log(`axe: ${name}`, !bad.length, bad.join(" | "));
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
}
const act = (page, name, id) =>
  page
    .locator(`[data-act="${name}"]${id ? `[data-id="${id}"]` : ""}`)
    .first()
    .click();
const stored = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("lp:workspace") || "{}"));
const lessons = (c) => c.units.flatMap((u) => u.lessons);

/* ---------- a file, from start to a mapped lesson ---------- */
const page = await open();
await audit(page, "1-start");
await page.setInputFiles("#cur-file", fx("grade6-scope.csv"));
await page.waitForSelector('[data-act="save-new"]');
log(
  "check page counts the lessons",
  /Units found: 3\. Lessons found: 8\./.test(await page.innerText("main")),
);
await audit(page, "2-check");
await act(page, "save-new");
await page.waitForSelector(".cur-lesson");
let cur = (await stored(page)).curricula[0];
log(
  "eight lessons are saved, without the file's text",
  lessons(cur).length === 8 && !("text" in cur.sources[0]),
);
log(
  "focus is on the new heading",
  await page.evaluate(() => document.activeElement.id === "cur-h"),
);
const ratio = lessons(cur).find((l) => /Equivalent/.test(l.facts.title.v));
await act(page, "open", ratio.id);
log(
  "a fact shows its row",
  /Row 3: “Use ratio tables/.test(await page.innerText(`[id="cur-l-${ratio.id}"]`)),
);
await page.fill(`[id="cur-${ratio.id}-dates"]`, "Sep 12");
await page.keyboard.press("Tab");
cur = (await stored(page)).curricula[0];
const dates = lessons(cur).find((l) => l.id === ratio.id).facts.dates;
log(
  "an edit is saved as the teacher's own",
  dates.v === "Sep 12" && dates.by === "teacher" && dates.file.v === "Sep 10-11",
);
await audit(page, "3-review");
await act(page, "down", ratio.id);
cur = (await stored(page)).curricula[0];
log(
  "move down changes the order and keeps the focus",
  cur.units[0].lessons[2].id === ratio.id &&
    (await page.evaluate(() => document.activeElement.dataset.act)) === "down",
);
await act(page, "up", ratio.id);
await act(page, "approve-all");
await page.click(`a[href="#map=${cur.id}"]`);
await page.waitForSelector('[data-act="build"]');
await act(page, "build");
await page.waitForSelector(".cur-dl");
cur = (await stored(page)).curricula[0];
log(
  "one unit is built first",
  cur.units[0].lessons.every((l) => l.map) && !cur.units[1].lessons.some((l) => l.map),
);
log(
  "the matching activity is suggested with its reason",
  /What matched: grade; words in both: [^.]*ratio/.test(await page.innerText("main")),
);
await audit(page, "4-map");
for (const box of await page.locator(".cur-pick").all()) await box.check();
await act(page, "build");
await page.waitForFunction(() =>
  /Already built: 4/.test(document.querySelector("#cur-message")?.textContent),
);
log(
  "the other units build and the first is left alone",
  lessons((await stored(page)).curricula[0]).every((l) => l.map),
);
await act(page, "edit-map", ratio.id);
await page.fill(`[id="cur-m-${ratio.id}-lang"]`, "My own words");
await page.selectOption(`[id="cur-m-${ratio.id}-domain"]`, "Writing");
const row = lessons((await stored(page)).curricula[0]).find((l) => l.id === ratio.id).map;
log(
  "a changed map field stays when another changes",
  row.lang === "My own words" && row.domain === "Writing",
);
const build = await page.getAttribute(
  `a[href$="${ratio.id}"][href^="/strategies/lesson/"]`,
  "href",
);
log(
  "Build a lesson points at this row",
  build === `/strategies/lesson/#new=map:${cur.id}.${ratio.id}`,
);
const find = await page.getAttribute(`a[href^="/strategies/find/"][href*="${ratio.id}"]`, "href");
log(
  "Find more carries ids, not lesson text",
  /grade=6&do=Writing&subject=math&lesson=cur-/.test(find) && !/Equivalent/i.test(find),
);

/* ---------- a link back to one lesson ---------- */
const back = await page.context().newPage();
await back.goto(`${PAGE}#map=${cur.id}.${ratio.id}`);
await back.waitForSelector(".cur-dl");
log(
  "a row address opens that row with the focus on it",
  await back.evaluate((id) => document.activeElement.id === id, `map=${cur.id}.${ratio.id}`),
);
await back.close();

/* ---------- a newer file ---------- */
await page.goto(`${PAGE}#`);
await page.reload();
await page.setInputFiles("#cur-file", fx("grade6-scope-revised.csv"));
await page.waitForSelector('[data-act="to-diff"]');
await act(page, "to-diff");
await page.waitForSelector('[data-act="apply"]');
log(
  "the comparison is counted",
  /New: 1\. Changed: 1\. Not in the newer file: 1\. Same: 6\. Moved: 2\./.test(
    await page.innerText("main"),
  ),
);
await audit(page, "5-compare");
await act(page, "apply");
await page.waitForSelector(".cur-lesson");
let state = await stored(page);
const after = lessons(state.curricula[0]);
log(
  "updated in place, no second map, no repeated lesson",
  state.curricula.length === 1 && after.length === 9 && new Set(after.map((l) => l.id)).size === 9,
);
const again = after.find((l) => l.id === ratio.id);
log(
  "the teacher's date is kept and the changed row is marked",
  again.facts.dates.v === "Sep 12" && again.map.stale === true && !again.approved,
);

/* ---------- student information ---------- */
const priv = await open();
await priv.fill(
  "#cur-paste",
  "Lesson 1: Maps\nObjective: Read a map\nStudent: Marcus Bell\nContact kai@example.org\n<img src=x onerror=alert(1)>",
);
await act(priv, "read-text");
await priv.waitForSelector(".cur-finding");
log(
  "two findings block the next step",
  (await priv.locator(".cur-finding").count()) === 2 &&
    (await priv.locator('[data-act="save-new"]').count()) === 0,
);
await audit(priv, "6-privacy");
log("markup in a file is shown as text", (await priv.locator(".cur-read img").count()) === 0);
await priv.locator('[data-act="redact"]').first().click();
await priv.locator('[data-act="not-personal"]').first().click();
await act(priv, "save-new");
await priv.waitForSelector(".cur-lesson");
log(
  "a removed item is nowhere on the device",
  !(await priv.evaluate(() => JSON.stringify({ ...localStorage }))).match(/Marcus/),
);

/* ---------- a gap becomes a draft ---------- */
const gap = await open();
await gap.setInputFiles("#cur-file", fx("grade2-scope.xlsx"));
await gap.waitForSelector('[data-act="save-new"]');
await act(gap, "save-new");
await gap.waitForSelector(".cur-lesson");
for (const box of await gap.locator("[data-approve]:enabled").all()) await box.check();
const g = (await stored(gap)).curricula[0];
log(
  "a lesson without an objective cannot be approved",
  (await gap.locator("[data-approve]:disabled").count()) === 1,
);
await gap.goto(`${PAGE}#map=${g.id}`);
await gap.waitForSelector(".cur-pick");
for (const box of await gap.locator(".cur-pick").all()) await box.check();
await act(gap, "build");
await gap.waitForSelector("#cur-message");
await gap.selectOption("#cur-unit", g.units[1].id);
const juggling = lessons(g).find((l) => /Juggling/.test(l.facts.title.v));
await act(gap, "draft", `${juggling.id}|reading`);
await gap.waitForSelector("#cur-blanks");
await audit(gap, "7-draft");
log(
  "print is off before the review",
  (await gap.getAttribute('[data-act="print"]', "aria-disabled")) === "true",
);
for (const el of await gap.locator("[data-what]").all()) await el.fill("Teacher words.");
await act(gap, "fill");
for (const el of await gap.locator("[data-check]").all()) await el.check();
await gap.evaluate(() => {
  globalThis.print = () => {
    globalThis.printed = document.querySelector("#cur-print").innerText;
  };
});
await gap.fill("#cur-key", "SECRET KEY");
await gap.keyboard.press("Tab");
await act(gap, "print");
const printed = await gap.evaluate(() => globalThis.printed || "");
log(
  "the printed student copy has the task and none of the teacher's part",
  /Choose your support/.test(printed) &&
    !/SECRET KEY|Scoring|three-scarf cascade in time/.test(printed),
  printed.slice(0, 200),
);
await act(gap, "builder");
await gap.waitForURL("**/tools/activity-builder/");
await gap.waitForFunction(() => /Juggling/.test(document.querySelector("#ab-title")?.value || ""));
log("the Activity Builder opens the draft", true);

/* ---------- files that are refused, small screens, Spanish, deleting ---------- */
const bad = await open({ viewport: { width: 320, height: 720 } });
await bad.setInputFiles("#cur-file", fx("scanned.pdf"));
await bad.waitForSelector("#cur-message");
log(
  "a scan is refused with another way to go on",
  /Paste the text/.test(await bad.innerText("#cur-message")),
);
await bad.setInputFiles("#cur-file", { name: "x.pptm", mimeType: "", buffer: Buffer.from("PK") });
await bad.waitForFunction(() => /macros/.test(document.querySelector("#cur-message")?.textContent));
log("a macro file is refused", true);
const wide = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
log("no sideways scroll at 320px: start", (await wide(bad)) <= 0);
await bad.evaluate((s) => localStorage.setItem("lp:workspace", JSON.stringify(s)), state);
for (const view of ["", `#review=${cur.id}`, `#map=${cur.id}`]) {
  await bad.goto(`${PAGE}${view}`);
  await bad.reload();
  await bad.waitForSelector("#cur-h");
  log(
    `no sideways scroll at 320px: ${view.split("=")[0] || "saved maps"}`,
    (await wide(bad)) <= 0,
    String(await wide(bad)),
  );
  const small = await bad.evaluate(() =>
    [
      ...document.querySelectorAll(
        ".cur-app .btn, .cur-app select, .cur-app input:not([type=checkbox]), .cur-app summary",
      ),
    ]
      .filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5)
      .map((x) => x.outerHTML.slice(0, 80)),
  );
  log(`targets are 44px: ${view.split("=")[0] || "saved maps"}`, !small.length, small.join(" | "));
}
await audit(bad, "8-map-320");
await bad.goto(`${PAGE}#`);
await bad.evaluate(() => {
  document.documentElement.setAttribute("data-ui-lang", "es");
  document.dispatchEvent(new CustomEvent("lp:lang"));
});
log("Spanish redraws the page", /Elija cómo empezar/.test(await bad.innerText("main")));
await act(bad, "ask-delete", "all");
await act(bad, "delete-all");
state = await stored(bad);
log(
  "delete everything imported empties maps and drafts",
  state.curricula.length === 0 && state.drafts.length === 0,
);

log("no console or page errors", !problems.length, problems.join(" | "));
await browser.close();
own?.server.close();
console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
