// /strategies/account/ with two teachers in two browsers: sign in, sync a week to another computer, start a team, invite,
// share, use a shared week, sign out, delete. Laptop and narrow phone, English and Spanish, with axe on every state.
//   node tools/lp/workspace/account-e2e.mjs
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "playwright";
import { startAccountStaging } from "./staging.mjs";

const { server, base } = await startAccountStaging();
const off = await startAccountStaging({ overrides: { CONNECT_ENABLED: "0" } });
const PAGE = `${base}/strategies/account/`;
const shots = mkdtempSync(path.join(tmpdir(), "account-e2e-"));
const browser = await chromium.launch();
const problems = [];

/** One teacher at one computer. `sub` is the Google account the stand-in signs in. */
async function computer(sub, width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    extraHTTPHeaders: { "X-Test-Account": sub },
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("response", (r) => r.status() >= 500 && problems.push(`${r.status()} ${r.url()}`));
  return page;
}
async function check(page, name) {
  const { violations } = await new AxeBuilder({ page }).include("main").analyze();
  assert.deepEqual(
    violations.map((v) => `${v.id}: ${v.nodes[0].html}`),
    [],
    name,
  );
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(over <= 0, `${name} is ${over}px too wide`);
  const text = await page.locator("main").innerText();
  assert.doesNotMatch(
    text,
    /\bprice|subscri|billing|checkout|premium|quote|plan limit|\$|seat/i,
    name,
  );
  assert.doesNotMatch(text, /ss\.acct|undefined|\{\w+\}/, name);
  await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
}
const press = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
async function said(page, text) {
  await page.locator("[data-acct-status]", { hasText: text }).waitFor({ state: "attached" });
}
const signIn = async (page) => {
  await page.getByRole("checkbox", { name: /I am a teacher or another adult/ }).check();
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.getByRole("heading", { name: "My teams" }).waitFor();
};
const planWeek = (page) =>
  page.evaluate(() => {
    const plan = {
      id: "plan-e2e",
      title: "Secret title",
      weekOf: "2026-12-14",
      note: "Secret note",
      updated: new Date().toISOString(),
      items: [
        {
          id: "i1",
          kind: "strategy",
          ref: "jigsaw",
          day: 0,
          support: "frames",
          note: "Secret item note",
          done: false,
        },
        {
          id: "i2",
          kind: "pack",
          ref: "compost-system",
          day: 2,
          support: "pictures",
          note: "",
          done: false,
          rev: 2,
        },
      ],
    };
    localStorage.setItem(
      "lp:workspace",
      JSON.stringify({ schemaVersion: 1, plans: [plan], lastPlan: plan.id }),
    );
  });
const plansOn = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("lp:workspace") || "{}").plans || []);

try {
  const closed = await (await browser.newContext()).newPage();
  await closed.goto(`${off.base}/strategies/account/`);
  await closed.getByText("Teacher sign-in is not available right now.").waitFor();

  for (const width of [1280, 320]) {
    const [one, two, home] = [`1${width}`, `2${width}`, `1${width}`];
    const a = await computer(one, width);
    await a.goto(PAGE);
    await a.getByRole("heading", { name: "Sign in as a teacher" }).waitFor();
    await check(a, `signed-out-${width}`);
    await a.getByRole("button", { name: "Sign in with Google" }).click();
    assert.equal(a.url(), PAGE, "the question about being an adult comes first");
    await planWeek(a);
    await signIn(a);
    assert.equal(a.url(), PAGE);
    const bodies = [];
    a.on("request", (r) => r.method() === "POST" && bodies.push(r.postData() || ""));
    await press(a, "Sync my weeks");
    await said(a, "Saved to your account: 1. Brought to this device: 0.");

    // The same teacher at home: the week arrives, without the words that stay behind.
    const h = await computer(home, width);
    await h.goto(PAGE);
    await signIn(h);
    await press(h, "Sync my weeks");
    await said(h, "Brought to this device: 1.");
    const [got] = await plansOn(h);
    assert.deepEqual(
      got.items.map((i) => [i.ref, i.day, i.support]),
      [
        ["jigsaw", 0, "frames"],
        ["compost-system", 2, "pictures"],
      ],
    );
    assert.equal(JSON.stringify(got).includes("Secret"), false);
    await h.goto(`${base}/strategies/week/`);
    await h.getByRole("link", { name: "Where did the pile go?" }).first().waitFor();

    // A team, an invitation opened by someone who is not signed in yet, and a shared week.
    await a.getByLabel("Team name").fill("Grade 4 team");
    await press(a, "Start a team");
    await a.getByRole("heading", { name: "Grade 4 team" }).waitFor();
    await press(a, "Make an invitation link");
    const link = await a.getByLabel("Invitation link", { exact: true }).inputValue();
    await check(a, `team-${width}`);
    await a.getByLabel("Grade", { exact: true }).selectOption("4");
    await press(a, "Share with the team");
    await said(a, "The week is shared with your team.");
    assert.ok(bodies.length > 3 && !bodies.join().includes("Secret"), "nothing private was sent");

    // An invitation can be taken back, and the one in hand still works.
    await press(a, "Make an invitation link");
    await a.getByText("Open invitations: 2").waitFor();
    await a.getByRole("button", { name: "Cancel invitation" }).last().click();
    await said(a, "The invitation is canceled.");
    // A week can be taken out of the account.
    await a.getByText("See what is in my account").click();
    await check(a, `saved-${width}`);
    await a.getByRole("button", { name: /Remove from my account/ }).click();
    await said(a, "Removed from your account.");
    await press(a, "Sync my weeks");
    await said(a, "Saved to your account: 1.");

    const b = await computer(two, width);
    await b.goto(link);
    await b.getByText("You have a team invitation.").waitFor();
    assert.equal(new URL(b.url()).hash, "", "the code leaves the address bar");
    await signIn(b);
    await press(b, "Join team");
    await said(b, "You joined the team.");
    await b.getByText("Where did the pile go?").waitFor();
    assert.equal(await b.getByRole("button", { name: "Make an invitation link" }).count(), 0);
    assert.equal(await b.getByRole("button", { name: "Stop sharing" }).count(), 0);
    await press(b, "Add to my weeks");
    await said(b, "Added to your weeks");
    assert.equal((await plansOn(b))[0].items.length, 2);
    await check(b, `member-${width}`);

    // A used invitation, the last-lead rule, and questions that start on their safe answer.
    const c = await computer(`3${width}`, width);
    await c.goto(link);
    await signIn(c);
    await press(c, "Join team");
    await said(c, "This invitation does not work.");
    await press(a, "Delete my account");
    assert.equal(await a.evaluate(() => document.activeElement.textContent.trim()), "Cancel");
    await check(a, `question-${width}`);
    await press(a, "Yes, delete my account");
    await said(a, "You are the only lead");
    await a.getByText("Members: 2").click();
    await press(a, "Make a team lead");
    await a.locator('[data-act="confirm-yes"]').click();
    await said(a, "The member is now a team lead.");
    await press(a, "Delete my account");
    await press(a, "Yes, delete my account");
    await said(a, "Your account was deleted.");
    await a.getByRole("heading", { name: "Sign in as a teacher" }).waitFor();
    assert.equal((await plansOn(a)).length, 1, "plans on the device stay");

    await b.goto(`${PAGE}?lang=es`);
    await b.getByRole("heading", { name: "Mis equipos" }).waitFor();
    await check(b, `es-${width}`);
    await b.getByRole("button", { name: "Cerrar sesión" }).click();
    await b.getByRole("heading", { name: "Iniciar sesión como docente" }).waitFor();

    // Another teacher on the same computer is asked before this device's weeks go to their account.
    await b.evaluate(() => localStorage.setItem("lp:synced-account", "someone-else"));
    await b.goto(`${PAGE}?lang=en`);
    await signIn(b);
    await press(b, "Sync my weeks");
    await b.getByText("were last synced with a different account").waitFor();
    await press(b, "Cancel");

    // Two tabs, one computer: the older tab shows a teacher who has since been replaced.
    const stale = await b.context().newPage();
    await stale.goto(`${PAGE}?lang=en`);
    await stale.getByRole("heading", { name: "My teams" }).waitFor();
    await press(b, "Sign out");
    await said(b, "You are signed out.");
    await b.context().setExtraHTTPHeaders({ "X-Test-Account": `4${width}` });
    await signIn(b);
    await press(stale, "Delete my account");
    await press(stale, "Yes, delete my account");
    await said(stale, "The signed-in account changed in another tab");
    await b.reload();
    await b.getByRole("heading", { name: "My teams" }).waitFor();

    // Connect sends teachers here, and offers no classroom.
    await c.goto(`${base}/connect/`);
    await c.getByRole("link", { name: "My account and teams" }).waitFor();
    assert.equal(await c.getByText("Create classroom").count(), 0);
    await check(c, `connect-${width}`);
  }
  assert.deepEqual(problems, []);
  console.log(`account-e2e: PASS (${shots})`);
} finally {
  await browser.close();
  for (const s of [server, off.server]) {
    s.closeAllConnections();
    s.close();
  }
}
