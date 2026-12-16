import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";
import { accountBarHtml } from "../../../functions/_lib/account-bar.js";
import { brandLabHtml } from "../../../functions/_lib/language-page.js";

const read = (file) => fs.readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8");
const count = (html) => html.split("data-tlp-bar").length - 1;

test("the bar's version and the activity registry are current", () => {
  for (const script of ["stamp", "build-registry"])
    execFileSync("node", [`tools/lp/accounts/${script}.mjs`, "--check"], {
      cwd: new URL("../../..", import.meta.url),
      stdio: "pipe",
    });
});

test("every kind of page on this host gets one bar, with working plain links", () => {
  for (const [file, pathname] of [
    ["lp/index.html", "/"],
    ["lp/connect/index.html", "/connect/"],
    ["access-practice-lab/index.html", "/access-practice-lab/speak"],
    ["access-teacher/index.html", "/access-teacher/"],
    ["math/fluency-lab/index.html", "/math/fluency-lab/"],
    ["learning-studios/index.html", "/learning-studios/"],
    ["bcpss-teachers/index.html", "/bcpss-teachers/"],
  ]) {
    const html = brandLabHtml(read(file), pathname);
    assert.equal(count(html), 1, file);
    assert.match(html, /<a class="tlp-bar-student" href="\/connect\/"/);
    assert.match(html, /<a class="tlp-bar-teacher" href="\/connect\/classroom\/"/);
    assert.equal(html.split("/shared/accounts/bar.js").length - 1, 1, file);
  }
});

test("apps that draw the whole page get the script only; the projector tour gets nothing", () => {
  const app = accountBarHtml(
    "<html><head></head><body><div></div></body></html>",
    "/language-adventures/x/",
  );
  assert.equal(count(app), 0);
  assert.match(app, /accounts\/bar\.js/);
  assert.ok(
    !accountBarHtml("<html><head></head><body></body></html>", "/tour/").includes("accounts"),
  );
});

test("eduwonderlab.com pages are stored without the bar", () => {
  for (const file of ["index.html", "access-practice-lab/index.html", "access-teacher/index.html"])
    assert.equal(count(read(file)), 0, file);
});

test("account pages hold no personal data and are kept out of search", () => {
  for (const page of ["", "learning/", "family/", "classroom/", "admin/"]) {
    assert.match(read(`lp/connect/${page}index.html`), /<meta name="robots" content="noindex">/);
    assert.ok(!read("lp/assets/search-index.json").includes(`"/connect/${page}"`));
  }
});
