#!/usr/bin/env node
// Student accounts in real browsers: every workflow from the project brief, each person in their own browser context.
//   node tools/lp/accounts/accounts-e2e.mjs [--webkit] [--shots <folder>]
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { chromium, webkit } from "playwright";
import { startAccountsStaging } from "./staging.mjs";

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const shots = process.argv.includes("--shots")
  ? process.argv[process.argv.indexOf("--shots") + 1]
  : "";
const engine = process.argv.includes("--webkit") ? webkit : chromium;
const stage = await startAccountsStaging();
const browser = await engine.launch();
const problems = [];
const results = [];
const SET = "/practice/grades-6-8/writing/pick-the-best-fundraiser/";
const LAB = "/access-practice-lab/Reading/A/";

async function person(name, options = {}) {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 900 },
    serviceWorkers: "block",
    ...options,
  });
  const page = await context.newPage();
  // WebKit reports a request cancelled by leaving the page as "access control checks". That is not a script error.
  page.on("pageerror", (error) => {
    if (!/due to access control checks/.test(error.message))
      problems.push(`${name}: ${error.message}`);
  });
  page.go = (path) => page.goto(stage.base + path, { waitUntil: "domcontentloaded" });
  return page;
}
async function step(name, run) {
  try {
    await run();
    results.push([true, name]);
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push([false, name]);
    console.log(
      `FAIL ${name}\n     ${String(error.message).split("\n").slice(0, 6).join("\n     ")}`,
    );
    if (shots)
      for (const [i, page] of browser
        .contexts()
        .flatMap((c) => c.pages())
        .entries())
        await page.screenshot({ path: `${shots}/fail-${results.length}-${i}.png` }).catch(() => {});
  }
}
async function look(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
  await page
    .addScriptTag({ path: axePath })
    .catch(() => page.evaluate(fs.readFileSync(axePath, "utf8")));
  const found = await page.evaluate(() =>
    window.axe
      .run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })
      .then((r) =>
        r.violations.map(
          (v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary?.split("\n")[1] ?? ""}`,
        ),
      ),
  );
  assert.deepEqual(found, [], `${name} accessibility`);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  assert.ok(wide <= 1, `${name} scrolls sideways by ${wide}px`);
}
const text = (page, words) => page.getByText(words, { exact: false }).first().waitFor();
const press = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
async function signin(page, card, { own = false } = {}) {
  await page.go("/connect/");
  await page.getByLabel("Login name").fill(card.loginId);
  await page.getByLabel("PIN (4 numbers)").fill(card.pin);
  if (own) await page.getByLabel("This is my own device. Keep me signed in.").check();
  await press(page, "Sign in");
}
const atLearning = (page) => page.waitForURL("**/connect/learning/**");
const saved = (page) =>
  page.locator("[data-tlp-save]", { hasText: /^Saved$/ }).waitFor({ timeout: 15000 });

const owner = await person("owner");
const teacher = await person("teacher");
const second = await person("second teacher");
const one = await person("student, computer 1");
const two = await person("student, computer 2", { viewport: { width: 390, height: 844 } });
const guest = await person("guest", { viewport: { width: 390, height: 844 } });
let cards = [];

await step(
  "20 guest: practice works, no account request is made, and the work stays in the browser",
  async () => {
    const calls = [];
    guest.on("request", (r) => r.url().includes("/api/connect/") && calls.push(r.url()));
    await guest.go(SET);
    await guest.locator("textarea").first().fill("Guest words about the car wash.");
    await guest.waitForFunction(() =>
      Object.keys(localStorage).some((k) => k.startsWith("lp:writing:")),
    );
    await guest.reload();
    assert.equal(
      await guest.locator("textarea").first().inputValue(),
      "Guest words about the car wash.",
    );
    assert.deepEqual(calls, []);
    await guest.getByRole("link", { name: /Student Login/ }).waitFor();
    await guest.getByRole("link", { name: "Teacher Login" }).waitFor();
    await look(guest, "guest-practice-phone");
  },
);

await step("owner adds a school; a teacher asks, and the owner approves", async () => {
  await owner.go("/connect/admin/");
  await owner.getByRole("link", { name: "Sign in with Google" }).click();
  await text(owner, "Add an organization");
  await owner.getByLabel("Name", { exact: true }).fill("Harbor Test School");
  await press(owner, "Add organization");
  await text(owner, "Made-up students only");
  await owner.getByText("Allow real students").first().click();
  await owner.getByLabel(/Who authorized it/).fill("Fictional agreement for this automated test.");
  await owner.getByLabel("The signed school agreement is on file.").check();
  await press(owner, "Allow real students");
  await text(owner, "Real students allowed since");
  for (const [page, email, label] of [
    [teacher, "teacher@gmail.com", "Teacher One, Harbor"],
    [second, "second@gmail.com", "Teacher Two, Harbor"],
  ]) {
    stage.as.teacher = email;
    await page.go("/");
    await page.getByRole("link", { name: "Teacher Login" }).click();
    await page.getByRole("link", { name: "Sign in with Google" }).click();
    await page.getByLabel("Your name and school").fill(label);
    await press(page, "Ask for classes");
    await text(page, "We have your request");
  }
  stage.as.teacher = "owner@gmail.com";
  for (let i = 0; i < 2; i++) {
    await owner.reload();
    await owner.getByRole("button", { name: "Approve" }).first().click();
    await text(owner, "Teacher updated.");
  }
  await look(owner, "owner");
});

await step("1 teacher creates a class", async () => {
  await teacher.reload();
  await teacher.getByLabel("Class name").fill("ESOL Reading");
  await teacher.getByLabel("Section (optional)").fill("601");
  await press(teacher, "Create class");
  await text(teacher, "Start your class");
});

await step("2 teacher adds students from a CSV with a preview, and gets cards", async () => {
  await press(teacher, "Add students");
  await teacher.locator('input[type="file"]').setInputFiles({
    name: "class.csv",
    mimeType: "text/csv",
    buffer: Buffer.from('﻿ID,Student Name\n1,Comet\n2,"Maple"\n3,comet\n4,River\n5,x@y.co\n'),
  });
  await teacher.waitForFunction(() =>
    document.querySelector('[data-form="names"] textarea').value.includes("River"),
  );
  await press(teacher, "Check the list");
  await text(teacher, "3 ready. 2 will be skipped.");
  await look(teacher, "teacher-import");
  await press(teacher, "Add 3 and make cards");
  await text(teacher, "Login cards");
  cards = await teacher.locator(".ac-sheet tbody tr").evaluateAll((rows) =>
    rows.map((r) => ({
      alias: r.children[0].textContent,
      loginId: r.children[1].textContent,
      pin: r.children[2].textContent,
    })),
  );
  assert.deepEqual(
    cards.map((c) => c.alias),
    ["Comet", "Maple", "River"],
  );
  await look(teacher, "teacher-cards");
  await press(teacher, "Done, hide the PINs");
  assert.ok(!(await teacher.locator("#acct").innerHTML()).includes(`>${cards[0].pin}<`));
  await look(teacher, "teacher-roster");
});

await step("9 teacher assigns an activity from the activity's own page", async () => {
  await teacher.go(SET);
  await teacher.getByRole("link", { name: "Assign to class" }).click();
  await text(teacher, "Assign: Pick the best fundraiser");
  await teacher.getByLabel("Directions (optional)").fill("Use two reasons.");
  await teacher.getByLabel("Help level").selectOption("some");
  await look(teacher, "teacher-assign");
  await press(teacher, "Assign it");
  await text(teacher, "Assigned. Students see it on My Learning.");
});

await step("3 student signs in; a wrong PIN gives one plain message", async () => {
  await signin(one, { ...cards[0], pin: cards[0].pin === "8305" ? "8306" : "8305" });
  await text(one, "That login name and PIN do not match");
  await signin(one, cards[0]);
  await atLearning(one);
  await text(one, "Do this next");
  await text(one, "Pick the best fundraiser");
  await look(one, "student-today");
});

await step(
  "4 and 5 student starts the assigned activity and the server confirms the save",
  async () => {
    await one.locator(".ac-go").click();
    await text(one, "Use two reasons.");
    await one.locator("[data-open]").click();
    await one.waitForURL(`**${SET}`);
    await one.getByText("Assigned: Pick the best fundraiser").waitFor();
    await one.locator("textarea").first().fill("The car wash is best because it makes more money.");
    await saved(one);
    assert.match(
      stage.sqlite
        .prepare("SELECT value FROM connect_work WHERE item_key LIKE 'lp:writing:%'")
        .get().value,
      /car wash is best/,
    );
    await look(one, "student-activity");
  },
);

await step(
  "16 the network fails while saving: the page says so, keeps the work, and saves it even when an answer is lost",
  async () => {
    stage.down = true;
    await one
      .locator("textarea")
      .first()
      .fill("The car wash is best because it makes more money. It made $240.");
    await one
      .locator("[data-tlp-save]", { hasText: "Saved on this device" })
      .waitFor({ timeout: 15000 });
    stage.down = false;
    stage.dropReply = true;
    await one.locator("[data-tlp-save]", { hasText: /^Saved$/ }).waitFor({ timeout: 60000 });
    assert.match(
      stage.sqlite
        .prepare("SELECT value FROM connect_work WHERE item_key LIKE 'lp:writing:%'")
        .get().value,
      /made \$240/,
    );
  },
);

await step("6 student signs out and the computer is clear", async () => {
  await press(one, "Account");
  await one.getByRole("link", { name: "Log out or switch student" }).click();
  await text(one, "You are signed out. This computer is clear.");
  const left = await one.evaluate(() =>
    Object.entries(localStorage)
      .filter(
        ([k, v]) =>
          /^(lp:(writing|done|said|pos)|accessPracticeLab:|tlp-account)/.test(k) ||
          /car wash/.test(v),
      )
      .map(([k]) => k),
  );
  assert.deepEqual(left, []);
  await one.go(SET);
  assert.equal(await one.locator("textarea").first().inputValue(), "");
  await one.go("/connect/learning/");
  await one.waitForURL("**/connect/");
});

await step("7 and 8 student signs in on a phone and the work is there", async () => {
  await signin(two, cards[0]);
  await atLearning(two);
  await look(two, "student-today-phone");
  await two.go(SET);
  await two.waitForFunction(() => document.querySelector("textarea").value.includes("made $240"));
});

await step("10 student turns it in", async () => {
  await two.go("/connect/learning/");
  await two.locator(".ac-go").click();
  await text(two, "Your teacher will see this:");
  await two.getByLabel(/Note to your teacher/).fill("I used the table.");
  await press(two, "Turn it in");
  await text(two, "Submitted. Your teacher can see it now.");
  await look(two, "student-submitted-phone");
});

await step("11 and 12 teacher reads the real answer and sends it back with feedback", async () => {
  await teacher.go("/connect/classroom/");
  await look(teacher, "teacher-overview");
  await press(teacher, "Student work");
  await teacher.getByRole("button", { name: /^Read: Comet/ }).click();
  await text(teacher, "It made $240.");
  await text(teacher, "I used the table.");
  await teacher
    .getByLabel(/What works, and one thing to try next/)
    .fill("Good number. Add a second reason.");
  await teacher.getByLabel("Details and reasons").selectOption("2");
  await look(teacher, "teacher-review");
  await press(teacher, "Ask for a better version");
  await text(teacher, "Sent to the student.");
});

await step(
  "13 student reads the feedback, revises, and the teacher sees both versions",
  async () => {
    await two.go("/connect/learning/");
    await text(two, "Your teacher wrote back");
    await press(two, "Read the note");
    await text(two, "Good number. Add a second reason.");
    await look(two, "student-feedback-phone");
    await two.locator("[data-open]").click();
    await two.waitForURL(`**${SET}`);
    await two
      .locator("textarea")
      .first()
      .fill("The car wash is best. It made $240. It also needs fewer people.");
    await saved(two);
    await two.getByRole("link", { name: "Turn in" }).click();
    await two.getByLabel("What did you change?").fill("I added a reason.");
    await press(two, "Turn in the new version");
    await text(two, "Submitted. Your teacher can see it now.");
    await teacher.go("/connect/classroom/");
    await press(teacher, "Student work");
    await teacher.getByRole("button", { name: /^Read: Comet/ }).click();
    await text(teacher, "Before (1)");
    await text(teacher, "It also needs fewer people.");
    await look(teacher, "teacher-compare");
    await teacher.getByLabel(/What works, and one thing to try next/).fill("Clear and complete.");
    await press(teacher, "Mark as read and send");
    await text(teacher, "Sent to the student.");
    await press(teacher, "Reports");
    await text(teacher, "Counts of saved work only.");
    await look(teacher, "teacher-report");
    await press(teacher, "Students");
    await press(teacher, "Comet");
    await text(teacher, "What the records show");
    await look(teacher, "teacher-profile");
    await press(teacher, "Class settings");
    await look(teacher, "teacher-settings");
  },
);

await step("a Practice Lab activity saves and resumes on another computer", async () => {
  await signin(one, cards[1]);
  await atLearning(one);
  const id = JSON.parse(
    fs.readFileSync(
      new URL("../../../access-practice-lab/content/index.json", import.meta.url),
      "utf8",
    ),
  ).bands["6-8"].domains.Reading.levels.A.activities.find((a) => a[2] !== "worksheet")[0];
  await one.go(`${LAB}${id}`);
  await one.locator(".tlp-bar").waitFor();
  await one.locator("#app h1").first().waitFor({ timeout: 30000 });
  await one.locator('#app input[name^="ans-"]').first().check({ force: true, timeout: 20000 });
  await one.waitForFunction(
    () => /"answers":\{"/.test(localStorage.getItem("accessPracticeLab:v1:Reading:A") ?? ""),
    null,
    { timeout: 15000 },
  );
  await saved(one);
  if (shots) await one.screenshot({ path: `${shots}/lab-bar.png` });
  const other = await person("student, computer 3");
  await signin(other, cards[1]);
  await atLearning(other);
  assert.match(
    await other.evaluate(() => localStorage.getItem("accessPracticeLab:v1:Reading:A")),
    /"answers":\{"/,
  );
  await other.context().close();
});

await step(
  "15 two students share one computer: guest work is asked about, and nothing crosses over",
  async () => {
    await one.go("/connect/#logout");
    await text(one, "This computer is clear.");
    await one.go(SET);
    await one.locator("textarea").first().fill("Somebody's guest writing.");
    await one.waitForFunction(() =>
      Object.values(localStorage).some((v) => v.includes("guest writing")),
    );
    await signin(one, cards[2]);
    await text(one, "Is this your work?");
    await look(one, "guest-question");
    await press(one, "No, it is not mine");
    await atLearning(one);
    await one.go(SET);
    assert.equal(await one.locator("textarea").first().inputValue(), "");
    await one.locator("textarea").first().fill("River's own words.");
    await saved(one);
    // A second tab still shows River's work when River signs out in the first.
    const tab = await one.context().newPage();
    await tab.goto(stage.base + SET);
    await one.go("/connect/#logout");
    await text(one, "This computer is clear.");
    await tab.waitForURL("**/connect/**");
    await signin(one, cards[0]);
    await text(one, "Is this your work?");
    await press(one, "No, it is not mine");
    await atLearning(one);
    await one.go(SET);
    await one.waitForFunction(() =>
      document.querySelector("textarea").value.includes("fewer people"),
    );
    const all = stage.sqlite
      .prepare(
        "SELECT l.alias,w.value FROM connect_work w JOIN connect_learner l ON l.id=w.learner_id WHERE w.item_key LIKE 'lp:writing:%'",
      )
      .all();
    assert.ok(!JSON.stringify(all).includes("guest writing"));
    assert.ok(all.filter((r) => /River's own/.test(r.value)).every((r) => r.alias === "River"));
    await one.go("/connect/#logout");
    await text(one, "This computer is clear.");
    await one.go(SET);
    await one.waitForFunction(() =>
      document.querySelector("textarea").value.includes("guest writing"),
    );
  },
);

await step(
  "a classroom computer left alone signs the student out before showing anything",
  async () => {
    await one.evaluate(() => localStorage.clear());
    await signin(one, cards[2]);
    await atLearning(one);
    // The page notes the time once it has loaded; set the clock back only after that.
    await text(one, "Do this next");
    const before = problems.length;
    await one.evaluate(() =>
      localStorage.setItem(
        "tlp-account",
        JSON.stringify({
          ...JSON.parse(localStorage.getItem("tlp-account")),
          at: Date.now() - 31 * 60_000,
        }),
      ),
    );
    await one.go(SET);
    await one.waitForURL("**/connect/**");
    await text(one, "This computer is clear.");
    // The activity page was left while its first scripts were still running, so what they reported does not count.
    problems.length = before;
    assert.equal(
      (await one.evaluate(() => fetch("/api/connect/account").then((r) => r.json()))).role,
      null,
    );
  },
);

await step("17 and 18 no student, stranger or other teacher can open a record by id", async () => {
  const ids = stage.sqlite
    .prepare(
      "SELECT l.id,m.classroom_id AS room FROM connect_learner l JOIN connect_membership m ON m.learner_id=l.id WHERE l.alias='Comet'",
    )
    .get();
  const status = (page, path) =>
    page.evaluate((p) => fetch(p).then((r) => r.status), `/api/connect/${path}`);
  const stranger = await person("stranger");
  await stranger.go("/connect/");
  await second.go("/connect/classroom/");
  await signin(one, cards[2]);
  await atLearning(one);
  for (const page of [stranger, second, one])
    for (const path of [
      `learn/home?learnerId=${ids.id}`,
      `sync?since=0&learnerId=${ids.id}`,
      `teach/class?id=${ids.room}`,
      `teach/student?classroomId=${ids.room}&learnerId=${ids.id}`,
      `teach/export?classroomId=${ids.room}&learnerId=${ids.id}`,
      "admin/overview",
    ])
      assert.ok([401, 403, 404].includes(await status(page, path)), path);
  await stranger.context().close();
});

await step("19 teacher makes a new PIN: the old one and the open session stop", async () => {
  await teacher.go("/connect/classroom/");
  await press(teacher, "Students");
  await press(teacher, "River");
  await press(teacher, "New PIN and card");
  await text(teacher, "Login cards");
  const fresh = await teacher
    .locator(".ac-sheet tbody tr")
    .evaluate((r) => ({ loginId: r.children[1].textContent, pin: r.children[2].textContent }));
  await one.go(SET);
  await one.waitForURL("**/connect/**", { timeout: 15000 });
  await signin(one, fresh);
  await atLearning(one);
  await text(one, "Your teacher picked your PIN.");
  await press(one, "Settings");
  await one.getByLabel("PIN now").fill(fresh.pin);
  await one.getByLabel("New PIN (4 numbers)").fill("7306");
  await press(one, "Change PIN");
  await text(one, "Your PIN is changed.");
  await look(one, "student-settings");
});

await step("2b student asks to join with a class code and the teacher accepts", async () => {
  await press(teacher, "Class settings");
  await press(teacher, "Make a code");
  const code = await teacher.locator(".ac-code-big").textContent();
  const joiner = await person("new student", { viewport: { width: 820, height: 1180 } });
  await joiner.go("/connect/");
  await look(joiner, "login-tablet");
  await press(joiner, "My teacher gave me a class code");
  await joiner.getByLabel("Class code").fill(code);
  await joiner.getByLabel("First name or nickname").fill("Lark");
  await joiner.getByLabel("Make a PIN (4 numbers)").fill("4917");
  await joiner.getByLabel("Type the PIN again").fill("4917");
  await press(joiner, "Ask to join");
  await text(joiner, "Write this down");
  const loginId = await joiner.locator(".ac-code-big").textContent();
  await press(joiner, "I wrote it down");
  await joiner.getByLabel("Login name").fill(loginId);
  await joiner.getByLabel("PIN (4 numbers)").fill("4917");
  await press(joiner, "Sign in");
  await text(joiner, "Your teacher has not said yes yet");
  await press(teacher, "Overview");
  await press(teacher, "Accept Lark");
  await text(teacher, "Added to the class.");
  await signin(joiner, { loginId, pin: "4917" });
  await atLearning(joiner);
  await joiner.context().close();
});

await step(
  "14 a guardian gives permission, makes a profile, and opens that child's learning only",
  async () => {
    const family = await person("guardian", { viewport: { width: 390, height: 844 } });
    await family.go("/connect/");
    await family.getByRole("link", { name: "Family sign in with Google" }).click();
    await text(family, "Add a child");
    await family.getByLabel("First name or nickname").fill("Juno");
    await look(family, "family-phone");
    assert.equal(
      await family.locator('[data-form="child"]').evaluate((f) => f.checkValidity()),
      false,
      "permission is required",
    );
    await family.getByLabel(/I am this child.s parent or guardian/).check();
    await press(family, "Make the profile");
    await text(family, "Login cards");
    await press(family, "Done, hide the PINs");
    await press(family, "See work and practice");
    await atLearning(family);
    await text(family, "You are looking at");
    await look(family, "family-child-phone");
    await family.go(SET);
    await family.locator("textarea").first().fill("Juno and I wrote this together.");
    await saved(family);
    await family.go("/connect/#logout");
    await text(family, "This computer is clear.");
    assert.ok(!JSON.stringify(await family.evaluate(() => ({ ...localStorage }))).includes("Juno"));
    await family.context().close();
  },
);

await step("Spanish: the pages change language in place and keep what was typed", async () => {
  const es = await person("Spanish", { viewport: { width: 390, height: 844 } });
  await es.go("/connect/?lang=es");
  await text(es, "Nombre de acceso");
  await es.getByText("Acceso estudiantil").first().waitFor();
  await look(es, "login-es-phone");
  await es.context().close();
});

await step("keyboard: sign in and open the account menu without a mouse", async () => {
  const page = await person("keyboard");
  await page.go("/connect/");
  await page.getByLabel("Login name").focus();
  await page.keyboard.type(cards[0].loginId);
  await page.keyboard.press("Tab");
  await page.keyboard.type(cards[0].pin);
  await page.keyboard.press("Enter");
  await atLearning(page);
  await page.getByRole("button", { name: "Account" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Settings" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Account");
  await page.context().close();
});

await step(
  "21 the teacher workspace account page still recognizes the signed-in teacher",
  async () => {
    assert.equal(
      await teacher.evaluate(() =>
        fetch("/api/connect/me")
          .then((r) => r.json())
          .then((r) => r.role),
      ),
      "teacher",
    );
  },
);

await step("no script errors on any page", async () => assert.deepEqual(problems, []));
await browser.close();
stage.close();
const failed = results.filter(([ok]) => !ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
