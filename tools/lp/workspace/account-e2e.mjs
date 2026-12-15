#!/usr/bin/env node
// The account page in a real browser against the preview API: off, signed in with the pretend provider, and failing.
// It renders the page itself, so it does not need the site to be built.   node tools/lp/workspace/account-e2e.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { frontHeaders } from "../../../functions/_lib/lp-front.js";
import { liveLanguages, loadRegistry, pickerEntries } from "../../lib/language-registry.mjs";
import { startServer } from "../server.mjs";
import { accountBody } from "../site/account-page.mjs";
import { page as shell } from "../site/layout.mjs";
import { makeT } from "../site/strategies.mjs";
import { workspaceApi } from "./preview-api.mjs";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const PATH = "/strategies/account/";
const json = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const strings = {
  ...json("i18n.json").strings,
  ...json("i18n/core.json").strings,
  ...json("i18n/strategies.json").strings,
  ...json("i18n/ss-acct.json").strings,
};
const { T } = makeT(strings);
const markup = shell({
  path: PATH,
  title: strings["ss.acct.title"].en,
  description: strings["ss.acct.lede"].en,
  noindex: true,
  noSignals: true,
  navKey: "tools",
  crumbs: [{ label: "Strategy Studio", href: "/strategies/" }],
  body: `<div class="wrap"><h1 data-i18n="ss.acct.title">${strings["ss.acct.title"].en}</h1></div>${accountBody(T)}`,
  styles: ["/lp/assets/strategies/studio.css", "/lp/assets/strategies/acct.css"],
  scripts: ["/lp/assets/strategies/pages/account.js"],
  assets: { profileCss: "0", css: "0", profile: "0", prefs: "0", site: "0" },
  i18n: strings,
  languages: pickerEntries(liveLanguages(loadRegistry(ROOT))),
});

const browser = await chromium.launch();
const problems = [];

async function open({ mode, width = 1280, lang = "en", api }) {
  const extra = api ?? workspaceApi({ mode });
  const { server, base } = await startServer({
    port: 0,
    async extraRoute(req, res, url) {
      if (url.pathname !== PATH) return extra(req, res, url);
      const headers = frontHeaders(
        PATH,
        new Headers({ "Content-Type": "text/html; charset=utf-8" }),
      );
      const policy = headers.get("content-security-policy") || "";
      headers.set("content-security-policy", policy.replace("; upgrade-insecure-requests", ""));
      res.writeHead(200, Object.fromEntries(headers));
      res.end(markup);
      return true;
    },
  });
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  const tab = await context.newPage();
  tab.on("pageerror", (e) => problems.push(`${mode} ${lang}: ${e.message}`));
  tab.on("console", (m) => {
    if (m.type() === "error" && !/status of (503|422)/.test(m.text()))
      problems.push(`${mode}: ${m.text()}`);
  });
  await tab.goto(`${base}${PATH}?lang=${lang}`);
  await tab.waitForFunction(() => !document.querySelector("[data-ss-loading]"));
  await tab.waitForLoadState("networkidle");
  return {
    tab,
    base,
    async check(label) {
      const { violations } = await new AxeBuilder({ page: tab }).include("main").analyze();
      for (const v of violations) problems.push(`${label}: axe ${v.id} ${v.nodes[0].html}`);
      const over = await tab.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (over > 0) problems.push(`${label}: ${over}px of sideways scroll at ${width}px`);
      const small = await tab.evaluate(() =>
        [...document.querySelectorAll("main button, main a.btn")]
          .filter((b) => b.getBoundingClientRect().height < 44)
          .map((b) => b.textContent),
      );
      if (small.length) problems.push(`${label}: small targets ${small}`);
      const text = await tab.locator("main").innerText();
      if (/ss\.acct\.|\{\w+\}|undefined|NaN/.test(text))
        problems.push(`${label}: raw text ${text}`);
      return text;
    },
    async close() {
      await context.close();
      server.closeAllConnections();
      server.close();
    },
  };
}

/** With bundle_exports: a Word file that is a real .docx, and a print sheet that replaces the page and comes back. */
async function bundleChecks(p, width) {
  const { tab } = p;
  await tab.getByRole("heading", { name: "Bundled downloads" }).waitFor();
  await tab.getByText("There are no week plans in this browser yet.").waitFor();
  await tab.getByRole("checkbox", { name: "Grades 2–3" }).check();
  const conf = tab.getByRole("group", { name: "Conference kit set" });
  const [file] = await Promise.all([
    tab.waitForEvent("download"),
    conf.getByRole("button", { name: "Word (.docx)" }).click(),
  ]);
  assert.equal(file.suggestedFilename(), "conference-kit-2-3.docx");
  assert.equal(
    readFileSync(await file.path())
      .subarray(0, 2)
      .toString(),
    "PK",
  );
  // The choice survives the redraw after the download.
  assert.equal(await tab.getByRole("checkbox", { name: "Grades 2–3" }).isChecked(), true);
  const letters = tab.getByRole("group", { name: "Family letter set" });
  await letters.getByLabel("Language").selectOption("es");
  await letters.getByRole("button", { name: "PDF (print)" }).click();
  await tab.getByRole("heading", { name: /Family letters/ }).waitFor();
  assert.equal(await tab.evaluate(() => document.activeElement.id), "acct-sheet-h");
  assert.equal((await tab.locator('.acct-sheet [lang="es"]').count()) > 10, true);
  const sheet = await p.check(`sheet ${width}`);
  assert.doesNotMatch(sheet, /Test mode|Bundled downloads/);
  await tab.getByRole("button", { name: "Close" }).click();
  await tab.getByRole("heading", { name: "Bundled downloads" }).waitFor();
}

/** Narration: student-looking text is refused in words; a passage gives private audio; the browser voice is free. */
async function narrationChecks(p, width) {
  const { tab } = p;
  await tab.getByRole("heading", { name: "Narrate your text" }).waitFor();
  const box = tab.getByRole("textbox", { name: "Passage" });
  await box.fill("Student: Maria Gomez read it.");
  await tab.getByRole("button", { name: "Make audio" }).click();
  await tab
    .getByText(/looks like it names or identifies a student/)
    .first()
    .waitFor();
  assert.equal(await tab.locator("audio").count(), 0);
  await box.fill("The garden opened in June. Volunteers planted six rows of beans.");
  await tab.getByRole("button", { name: "Make audio" }).click();
  await tab.locator("audio").waitFor();
  const src = await tab.locator("audio").getAttribute("src");
  const played = await tab.evaluate(async (u) => {
    const r = await fetch(u);
    return [r.status, r.headers.get("Content-Type")];
  }, src);
  assert.deepEqual(played, [200, "audio/mpeg"]);
  // The passage survived the redraw, and the page says the audio is private.
  assert.match(await box.inputValue(), /six rows of beans/);
  await p.check(`narration ${width}`);
  let calls = 0;
  const count = (r) => {
    if (r.url().includes("/api/workspace/narrate")) calls += 1;
  };
  tab.on("request", count);
  await tab.getByRole("button", { name: "Use your browser's voice instead" }).click();
  await tab.waitForTimeout(200);
  tab.off("request", count);
  assert.equal(calls, 0, "the browser voice never calls the server");
}

try {
  // Off: the free statement and nothing about paying, on a laptop and on a narrow phone.
  for (const [width, lang] of [
    [1280, "en"],
    [320, "en"],
  ]) {
    const p = await open({ mode: "off", width, lang });
    const text = await p.check(`off ${width}`);
    assert.match(text, /free/i);
    assert.doesNotMatch(text, /checkout|subscription|payment|trial|price|\$|test mode/i);
    assert.equal(await p.tab.locator("main button").count(), 0);
    await p.close();
  }

  // Signed in with the pretend provider: check out, see access, then delete what was saved.
  for (const width of [1280, 320]) {
    const p = await open({ mode: "fake", width });
    const { tab } = p;
    const before = await p.check(`fake ${width}`);
    assert.match(before, /Test mode[\s\S]*No test subscription/);
    // No plan yet, so no bundle_exports: the bundled downloads are not on the page at all.
    assert.doesNotMatch(before, /Bundled downloads|Narrate your text/);
    await tab.getByRole("button", { name: "Start a test checkout" }).click();
    await tab.getByRole("link", { name: "Cancel" }).click();
    await tab.getByText("No test subscription.").waitFor();
    await tab.getByRole("button", { name: "Start a test checkout" }).click();
    await tab.getByRole("button", { name: "Finish the pretend checkout" }).click();
    await tab.getByText(/Active\. Renews on/).waitFor();
    assert.equal(await tab.getByRole("button", { name: "Start a test checkout" }).count(), 0);
    await p.check(`paid ${width}`);
    await bundleChecks(p, width);
    await narrationChecks(p, width);

    const saved = await tab.evaluate(async () => {
      const plan = { id: "plan-1", weekOf: "2026-12-14", items: [] };
      const response = await fetch("/api/workspace/sync/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, baseRevision: 0 }),
      });
      return response.status;
    });
    assert.equal(saved, 200);
    await tab.getByRole("button", { name: "Check the status again" }).click();
    await tab.getByText("Plan outlines saved: 1").waitFor();
    const [file] = await Promise.all([
      tab.waitForEvent("download"),
      tab.getByRole("button", { name: "Download a copy" }).click(),
    ]);
    assert.equal(JSON.parse(readFileSync(await file.path(), "utf8")).plans.length, 1);
    // Keyboard only: the question takes focus on its safe answer, and the heading takes it afterwards.
    await tab.getByRole("button", { name: "Delete from my account" }).focus();
    await tab.keyboard.press("Enter");
    const focused = () => tab.evaluate(() => document.activeElement.textContent.trim());
    assert.equal(await focused(), "Keep them");
    await p.check(`confirm ${width}`);
    await tab.keyboard.press("Enter");
    assert.equal(await focused(), "Delete from my account");
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("Shift+Tab");
    await tab.keyboard.press("Enter");
    await tab.getByText("Plan outlines saved: 0").waitFor();
    assert.equal(await focused(), "Saved to your account");
    const covered = await tab.evaluate(() => {
      const header = document.querySelector("header").getBoundingClientRect();
      return document.activeElement.getBoundingClientRect().top < header.bottom;
    });
    assert.equal(covered, false, "the focused heading sits under the site header");
    assert.equal(
      await tab.locator("[data-acct-status]").textContent(),
      "Deleted from your account.",
    );
    if (process.argv[2])
      await tab.screenshot({ path: `${process.argv[2]}/account-${width}.png`, fullPage: true });
    await p.close();
  }

  const es = await open({ mode: "fake", lang: "es" });
  assert.match(await es.check("fake es"), /Modo de prueba[\s\S]*Sin suscripción de prueba/);
  await es.close();

  // The server answers 503: say so, keep the free statement, offer no checkout.
  const down = await open({
    mode: "failing",
    async api(_req, res, url) {
      if (!url.pathname.startsWith("/api/workspace/")) return false;
      const config = url.pathname.endsWith("/config");
      res.writeHead(config ? 200 : 503, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify(config ? { account: true, billing: true } : { ok: false, error: "x" }),
      );
      return true;
    },
  });
  const text = await down.check("failing");
  assert.match(text, /The workspace is free[\s\S]*could not load your account details/);
  assert.doesNotMatch(text, /checkout|subscription/i);
  await down.tab.getByRole("button", { name: "Try again" }).click();
  await down.tab.waitForLoadState("networkidle");
  await down.close();
  assert.deepEqual(problems, []);
  console.log("account page: all browser checks passed");
} finally {
  await browser.close();
}
