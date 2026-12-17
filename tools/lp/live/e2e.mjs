#!/usr/bin/env node
// Live Class Mode in a real browser: one presenter and three students through all five kinds of question, on the real
// Workers runtime (harness.mjs). Run by hand before a ship: node tools/lp/live/e2e.mjs   SHOTS=<dir> saves pictures.
import assert from "node:assert/strict";
import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { startLive } from "./harness.mjs";

const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed++;
  console.log(`ok   ${what}`);
};
const items = [
  {
    id: "choice-1",
    kind: "choice",
    prompt: "Where does Amir put the seeds?",
    script: "Amir: I have the seeds. Lena: Put them in the deep hole, not on top of the soil.",
    options: [
      { id: "a", text: "On top of the soil" },
      { id: "b", text: "In the deep hole" },
      { id: "c", text: "Inside the watering can" },
    ],
    answer: "b",
    why: "Lena says to put the seeds in the deep hole.",
    notes: { a: "Lena says not on top of the soil." },
    domain: "Listening",
    level: "B",
    band: "3-5",
    skill: "Place words",
    href: "/access-practice-lab/listening/b?grades=3-5",
  },
  {
    id: "multi-1",
    kind: "multi",
    prompt: "Which two things does a plant need?",
    options: [
      { id: "a", text: "Water" },
      { id: "b", text: "A shoe" },
      { id: "c", text: "Light" },
      { id: "d", text: "A pencil" },
    ],
    answer: ["a", "c"],
    why: "A plant uses water and light to make its food.",
    domain: "Reading",
    level: "B",
    band: "3-5",
    skill: "Find details",
    href: "/access-practice-lab/reading/b?grades=3-5",
  },
  {
    id: "evidence-1",
    kind: "evidence",
    prompt: "Which sentence proves that the garden changed the neighborhood?",
    sentences: [
      { id: "s1", text: "Last spring, the lot on Oak Street was empty." },
      { id: "s2", text: "Students planted beans, corn and squash." },
      { id: "s3", text: "Now families meet there every Saturday to share food." },
      { id: "s4", text: "The fence is blue." },
    ],
    answer: ["s3"],
    why: "Families meet there now. That is the change.",
    domain: "Reading",
    level: "C",
    band: "3-5",
    skill: "Prove it with the text",
    href: "/access-practice-lab/reading/c?grades=3-5",
  },
  {
    id: "text-1",
    kind: "text",
    prompt: "How can people help a garden grow?",
    frames: ["People can help by ___.", "First, they ___."],
    domain: "Writing",
    level: "B",
    band: "3-5",
    skill: "Explain how",
    href: "/access-practice-lab/writing/b?grades=3-5",
  },
  {
    id: "speak-1",
    kind: "speak",
    prompt: "Tell the class about a place where you like to be outside.",
    frames: ["I like to be at ___ because ___."],
    domain: "Speaking",
    level: "B",
    band: "3-5",
    skill: "Describe a place",
    href: "/access-practice-lab/speaking/b?grades=3-5",
  },
];

const live = await startLive();
const { origin, cookie } = live;
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const errors = [];
const outside = [];
async function person(name, { width = 390, height = 844, ...more } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    permissions: ["microphone"],
    ...more,
  });
  const page = await context.newPage();
  // The import map for web-vitals exists only in the built site.
  page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(`${name}: ${e.message}`));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      // ERR_INTERNET_DISCONNECTED: the test itself takes one student offline for a moment (setOffline), so the browser logs it
      !/web-vitals|WebSocket|engage\.css|404|ERR_INTERNET_DISCONNECTED/.test(m.text()) &&
      errors.push(`${name}: ${m.text()}`),
  );
  page.on(
    "request",
    (r) => !r.url().startsWith(origin) && !/^(blob|data):/.test(r.url()) && outside.push(r.url()),
  );
  page.setDefaultTimeout(15_000);
  return page;
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};
async function clean(page, what) {
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    violations.map(
      (v) =>
        `${v.id}: ${v.nodes
          .slice(0, 3)
          .map((n) => `${n.target} ${n.any[0]?.message || ""}`)
          .join(" | ")}`,
    ),
    [],
    `axe: ${what}`,
  );
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(wide <= 0, `${what} scrolls sideways by ${wide}px`);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "main button, main select, main summary, main a.btn, main input:not([type=radio],[type=checkbox])",
      ),
    ]
      .filter((el) => el.checkVisibility() && el.getBoundingClientRect().height < 43.5)
      .map((el) => `${el.className || el.tagName} ${el.getBoundingClientRect().height}`),
  );
  assert.deepEqual(small, [], `44px: ${what}`);
  ok(true, `clean for axe, reflow and target size: ${what}`);
}

try {
  // ── the teacher opens a room ──
  const teacher = await person("teacher", { width: 1280, height: 720 });
  await teacher.context().addCookies([{ name: "local-connect", value: cookie, url: origin }]);
  await teacher.addInitScript(() =>
    localStorage.setItem("accessPracticeLab:v1:audience", "teacher"),
  );
  await teacher.goto(`${origin}/access-practice-lab/reading/b?grades=3-5&pilot=pilot-all`);
  await teacher.locator("[data-run-live]").click();
  await teacher.locator(".lv-items li").first().waitFor();
  ok(
    (await teacher.locator(".lv-items li").count()) > 2,
    "Run live on a skill room brings its questions",
  );
  await shot(teacher, "setup-1280");
  await clean(teacher, "setup at 1280");
  await teacher.setViewportSize({ width: 390, height: 844 });
  await shot(teacher, "setup-390");
  await clean(teacher, "setup at 390");
  await teacher.setViewportSize({ width: 1280, height: 720 });

  await teacher.evaluate(
    (list) =>
      sessionStorage.setItem(
        "accessPracticeLab:v1:liveDraft",
        JSON.stringify({ title: "Garden check", items: list }),
      ),
    items,
  );
  await teacher.goto(
    `${origin}/access-practice-lab/live-class?grades=3-5&from=draft&pilot=pilot-all`,
  );
  await teacher.locator(".lv-items li").nth(4).waitFor();
  await teacher.getByRole("radio", { name: /type a nickname/ }).check();
  await teacher.locator("[data-lv-open]").click();
  await teacher.locator(".lv-code").waitFor();
  const code = (await teacher.locator(".lv-code b").allTextContents()).join("");
  ok(/^[A-Z2-9]{6}$/.test(code), "the big screen shows a six character code");
  ok((await teacher.locator(".lv-teams").count()) === 0, "teams are off at the start");

  // ── three students: the QR link, the typed code, and the keyboard only ──
  const ana = await person("ana");
  const ben = await person("ben", { reducedMotion: "reduce" });
  const cam = await person("cam", { width: 1280, height: 800 });
  await ana.goto(`${origin}/live?code=${code}`);
  await ana.locator("#ljName").waitFor();
  await shot(ana, "student-name-390");
  await ana.locator("#ljName").fill("Ana Star");
  await ana.locator(".lj-go").click();
  await ana.locator(".lj-me").waitFor();
  await ben.goto(`${origin}/live`);
  await shot(ben, "student-code-390");
  await clean(ben, "join page at 390");
  await ben.locator("#ljCode").fill("ABCDEF");
  await ben.locator(".lj-go").click();
  ok(
    /can't find/.test(await ben.locator(".lj-error").textContent()),
    "a wrong code gets a plain message",
  );
  await ben.locator("#ljCode").fill(code.toLowerCase());
  await ben.locator(".lj-go").click();
  await ben.locator("#ljName").fill("Ben Sun");
  await ben.locator(".lj-go").click();
  await cam.goto(`${origin}/live`);
  await cam.locator("#ljCode").focus();
  await cam.keyboard.type(code);
  await cam.keyboard.press("Enter");
  await cam.locator("#ljName").waitFor();
  await cam.waitForFunction(() => document.activeElement?.id === "ljName");
  await cam.keyboard.type("Cam Moon");
  await cam.keyboard.press("Enter");
  await cam.locator(".lj-me").waitFor();
  await teacher.locator(".lv-name").nth(2).waitFor();
  ok(true, "three students join by QR link, typed code and keyboard");
  await shot(teacher, "lobby-1280");
  await shot(ana, "student-lobby-390");
  await clean(teacher, "lobby at 1280");
  await clean(ana, "student lobby at 390");
  await ana.locator('.lj [data-lang-mode="es"]').click();
  await ana.getByRole("heading", { name: "¡Ya estás dentro!" }).waitFor();
  ok(true, "the language switch keeps the student in the room");
  await ana.locator('.lj [data-lang-mode="en"]').click();
  await ana.locator(".lj-me").waitFor();

  const keyPick = async (page, downs, count = 1) => {
    await page.locator("[data-lj-pick]").first().waitFor();
    for (
      let i = 0;
      i < 12 && !(await page.evaluate(() => document.activeElement?.matches("[data-lj-pick]")));
      i++
    )
      await page.keyboard.press("Tab");
    if (count === 1) {
      await page.keyboard.press("Space");
      for (let i = 0; i < downs; i++) await page.keyboard.press("ArrowDown");
    }
  };

  // ── 1. choice, run by the keyboard ──
  await teacher.locator("h1").first().focus();
  await teacher.keyboard.press("Space");
  await ana.locator("[data-lj-pick]").first().waitFor();
  ok(
    !(await ana.content()).includes("deep hole, not on top"),
    "the listening script is not on a student's page before the reveal",
  );
  ok(
    (await teacher.locator(".lv-script").textContent()).includes("stay hidden"),
    "the script stays hidden on the big screen too",
  );
  await shot(ana, "student-choice-390");
  await clean(ana, "choice at 390");
  await ana.getByText("In the deep hole").click();
  await ana.locator("[data-lj-send]").click();
  await ana.getByRole("heading", { name: "Answer sent" }).waitFor();
  await ben.getByText("On top of the soil").click();
  await ben.locator("[data-lj-send]").click();
  await teacher.waitForFunction(
    () => document.querySelector("[data-answered]")?.textContent === "2",
  );
  await shot(teacher, "choice-open-1280");
  await shot(ana, "student-sent-390");
  ok((await teacher.locator(".lv-bar-n").count()) === 0, "no counts by answer before the reveal");
  await keyPick(cam, 1);
  await cam.keyboard.press("Tab");
  await cam.keyboard.press("Enter");
  await cam.getByRole("heading", { name: "Answer sent" }).waitFor();
  ok(true, "a student answers with the keyboard only");
  await teacher.waitForFunction(() => document.querySelector(".lv-sky.is-full"));
  ok(true, "the class picture is complete when everyone has answered");
  await teacher.keyboard.press("r");
  await teacher.locator(".lv-bar.is-key").waitFor();
  ok(
    (await teacher.locator(".lv-bar-n b").allTextContents()).join() === "1,2,0",
    "the chart shows the class counts",
  );
  const projected = await teacher.locator("[data-live-stage]").innerText();
  ok(
    !/Ana|Ben|Cam|point|score/i.test(projected),
    "the projected result has no names and no scores",
  );
  await shot(teacher, "choice-revealed-1280");
  await clean(teacher, "revealed chart at 1280");
  await ana.locator(".lj-result.is-right").waitFor();
  ok(
    (await ben.locator(".lj-result").textContent()).includes("not on top"),
    "a student who missed it sees why, kindly",
  );
  await shot(ana, "student-right-390");
  await shot(ben, "student-look-390");
  await clean(ben, "feedback at 390");

  // ── 2. multi, with teams and a timer turned on ──
  await teacher.locator('[data-stage="more"]').click();
  await shot(teacher, "options-1280");
  await clean(teacher, "options at 1280");
  await teacher.locator("[data-teams]").selectOption("2");
  await teacher.locator(".lv-teams li").nth(1).waitFor();
  ok(true, "the teacher can turn teams on");
  await teacher.locator(".lv-main").click();
  await teacher.locator("[data-timer-pick]").selectOption("30");
  await ana.locator(".lj-timer:not([hidden])").waitFor();
  await ana.getByText("Water", { exact: true }).click();
  ok(await ana.locator("[data-lj-send]").isDisabled(), "Send waits for both choices");
  await ana.getByText("Light", { exact: true }).click();
  await ana.locator("[data-lj-send]").click();
  await ben.getByText("Water", { exact: true }).click();
  await ben.getByText("A shoe").click();
  await ben.locator("[data-lj-send]").click();
  await shot(teacher, "multi-timer-1280");
  await ana.reload();
  await ana.getByRole("heading", { name: "Answer sent" }).waitFor();
  ok(
    (await ana.locator(".lj-chip").textContent()).includes("Ana Star"),
    "a reload comes back to the same name and answer",
  );
  await ana.context().setOffline(true);
  await teacher.locator('[data-stage="reveal"]').click();
  await teacher.locator(".lv-teams b").first().waitFor();
  await ana.context().setOffline(false);
  await ana.locator(".lj-result").waitFor();
  await shot(teacher, "multi-teams-1280");
  await clean(teacher, "teams at 1280");
  await teacher.locator('[data-stage="more"]').click();
  await teacher.locator("[data-teams]").selectOption("0");
  await teacher.locator(".lv-teams").waitFor({ state: "detached" });

  // ── 3. evidence ──
  await teacher.locator(".lv-main").click();
  await ana.getByText("Now families meet").click();
  await shot(ana, "student-evidence-390");
  await clean(ana, "evidence at 390");
  await ana.locator("[data-lj-send]").click();
  await ben.getByText("Students planted").click();
  await ben.locator("[data-lj-send]").click();
  await cam.getByText("Now families meet").click();
  await cam.locator("[data-lj-send]").click();
  await teacher.waitForFunction(
    () => document.querySelector("[data-answered]")?.textContent === "3",
  );
  await teacher.keyboard.press("r");
  await teacher.locator(".lv-legend").waitFor();
  ok(
    (await teacher.locator(".lv-heat-n").allInnerTexts()).map((t) => t[0]).join("") === "0120",
    "the heat map prints how many chose each sentence",
  );
  await shot(teacher, "evidence-heat-1280");
  await clean(teacher, "heat map at 1280");

  // ── 4. text ──
  await teacher.locator(".lv-main").click();
  await ana.locator("#ljText").fill("People can water the garden and share tools.");
  await shot(ana, "student-text-390");
  await clean(ana, "text at 390");
  await ana.locator("[data-lj-send]").click();
  await ben.locator("#ljText").fill("They can water plants, pull weeds and share work.");
  await ben.locator("[data-lj-send]").click();
  await cam.locator("#ljText").fill("People can plant seeds and water the soil. Shit.");
  await cam.locator("[data-lj-send]").click();
  await teacher.waitForFunction(
    () => document.querySelector("[data-answered]")?.textContent === "3",
  );
  await shot(teacher, "text-open-1280");
  await teacher.keyboard.press("r");
  await teacher.locator(".lv-cloud button").first().waitFor();
  const words = (await teacher.locator(".lv-cloud button").allTextContents()).map((w) =>
    w.toLowerCase(),
  );
  ok(
    words.includes("water") && !words.includes("shit"),
    "the cloud shows class words and drops blocked ones",
  );
  await shot(teacher, "cloud-1280");
  await clean(teacher, "word cloud at 1280");
  await teacher.locator('[data-hide-word="weeds"]').click();
  await teacher.locator('[data-hide-word="weeds"]').waitFor({ state: "detached" });
  ok(true, "the teacher can hide a word");

  // ── 5. speak ──
  await teacher.locator(".lv-main").click();
  for (const page of [ana, ben, cam]) {
    await page.locator("[data-lj-mic]").click();
    await page.locator(".lj-mic.is-on").waitFor();
    if (page === ana) await shot(ana, "student-recording-390");
    await page.waitForTimeout(1100);
    await page.locator("[data-lj-mic]").click();
    await page.locator("[data-lj-send]:enabled").waitFor();
    if (page === ana) await clean(ana, "speaking at 390");
    await page.locator("[data-lj-send]").click();
    await page.getByRole("heading", { name: "Answer sent" }).waitFor();
  }
  await teacher.locator(".lv-tile").nth(2).waitFor();
  await teacher.keyboard.press("r");
  await teacher.locator("[data-play]:enabled").first().click();
  await teacher.locator(".lv-tile.is-playing").waitFor();
  ok(
    !/Ana|Ben|Cam/.test(await teacher.locator("[data-live-stage]").innerText()),
    "the voice wall plays voices without names",
  );
  await shot(teacher, "voice-wall-1280");
  await clean(teacher, "voice wall at 1280");
  await teacher.locator('[data-stage="people"]').click();
  const dan = await person("dan");
  await dan.goto(`${origin}/live?code=${code}`);
  await dan.locator("#ljName").fill("Dan");
  await dan.locator(".lj-go").click();
  await teacher.locator("[data-remove]").nth(3).click();
  await dan.getByRole("heading", { name: "You left the room" }).waitFor();
  ok(true, "the teacher can remove a student");
  await teacher.locator(".lv-close").click();
  await teacher.setViewportSize({ width: 390, height: 844 });
  await shot(teacher, "stage-390");
  await clean(teacher, "stage at 390");
  await teacher.setViewportSize({ width: 1280, height: 720 });

  // ── the end ──
  await teacher.locator('.lv-main[data-stage="finish"]').click();
  await teacher.locator('[data-stage="end-yes"]').click();
  await teacher.locator(".lv-summary").waitFor();
  await teacher.locator(".lv-nexts a").first().waitFor();
  const summary = await teacher.locator(".lv-summary").innerText();
  ok(
    /67% right/.test(summary) && /On top of the soil/.test(summary) && !/Ana|Ben|Cam/.test(summary),
    "the summary has percent right and the most common miss, and no names",
  );
  await shot(teacher, "summary-1280");
  await teacher.locator(".lv-nexts a").last().scrollIntoViewIfNeeded();
  await shot(teacher, "summary-end-1280");
  await clean(teacher, "summary at 1280");
  await teacher.emulateMedia({ media: "print" });
  ok(
    !(await teacher.locator('[data-stage="print"]').isVisible()) &&
      (await teacher.locator(".lv-rows").isVisible()),
    "the summary prints without its buttons",
  );
  if (SHOTS) await teacher.pdf({ path: `${SHOTS}/summary.pdf` });
  await teacher.emulateMedia({ media: "screen" });
  await ana.getByRole("heading", { name: /Class is finished/ }).waitFor();
  await shot(ana, "student-end-390");
  await clean(ana, "end at 390");
  const late = await person("late");
  await late.goto(`${origin}/live?code=${code}`);
  await late.locator(".lj-error").waitFor();
  ok(true, "the code does nothing after the end");
  await teacher.reload();
  await teacher.locator(".lv-nothing").waitFor();
  ok(true, "the summary is gone after a reload");

  ok(outside.length === 0, `no request leaves the site ${outside.slice(0, 3)}`);
  assert.deepEqual(errors, []);
  console.log(`live e2e: ${passed} checks passed`);
} catch (error) {
  console.log("page errors:", errors);
  if (SHOTS)
    for (const [i, context] of browser.contexts().entries())
      await context
        .pages()[0]
        ?.screenshot({ path: `${SHOTS}/../fail-${i}.png` })
        .catch(() => {});
  throw error;
} finally {
  await browser.close();
  live.stop();
}

const shut = await startLive({ egress: false });
const again = await chromium.launch();
try {
  const page = await again.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => localStorage.setItem("accessPracticeLab:v1:audience", "teacher"));
  await page.goto(`${shut.origin}/access-practice-lab/live-class?grades=3-5&pilot=pilot-all`);
  await page.locator(".lv-closed").waitFor();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/closed-1280.png` });
  assert.ok(
    await page.locator("[data-lv-open]").isDisabled(),
    "Open is off while the site is closed",
  );
  console.log(
    `ok   with the switch off the page says so: ${await page.locator(".lv-closed h2").textContent()}`,
  );
} finally {
  await again.close();
  shut.stop();
}
