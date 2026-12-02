// The home heading ships inside the shell so it paints before the lab's modules load. Pins: it is the same heading
// the app renders, and only an English visit to plain home shows it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const shell = readFileSync(new URL("index.html", LAB), "utf8");
const { audienceHeadHTML, audienceHTML } = await import(new URL("src/views/home-audience.js", LAB));
const { makeI18n } = await import(new URL("src/i18n.js", LAB));
const { toHtml } = await import(new URL("src/util.js", LAB));

const squash = (s) => s.replace(/>\s+/g, ">").replace(/\s+</g, "<").trim();
const English = makeI18n("en", "en");

test("the shell heading is exactly what the app renders", () => {
  const template = shell.match(
    /<template id="labHomeHead"><section class="lpa">([\s\S]*?)<\/section><\/template>/,
  );
  assert.ok(template, "run node tools/sync-access-shell.mjs");
  assert.equal(squash(template[1]), squash(toHtml(audienceHeadHTML(English))));
  assert.ok(squash(toHtml(audienceHTML(English, {}))).includes(squash(template[1])));
});

const headScript = [...shell.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map((m) => m[1])
  .find((code) => code.includes("lab-home-first") && code.includes("localStorage"));

function classesFor({ pathname = "/access-practice-lab/", search = "", hash = "", prefs = null }) {
  const classes = [];
  runInNewContext(headScript, {
    localStorage: { getItem: (k) => (k === "accessPracticeLab:v1:prefs" ? prefs : null) },
    location: { pathname, search, hash },
    document: { documentElement: { dataset: {}, classList: { add: (c) => classes.push(c) } } },
  });
  return classes;
}

test("a first or English visit to plain home shows the heading", () => {
  assert.ok(classesFor({}).includes("lab-home-first"));
  assert.ok(classesFor({ pathname: "/" }).includes("lab-home-first"));
  assert.ok(classesFor({ pathname: "/access-practice-lab" }).includes("lab-home-first"));
  assert.ok(classesFor({ prefs: '{"lang":"en","langChosen":true}' }).includes("lab-home-first"));
});

test("Spanish, bilingual, deep links and query or hash links keep the plain loading screen", () => {
  for (const visit of [
    { prefs: '{"lang":"es"}' },
    { prefs: '{"lang":"bi"}' },
    { prefs: "not json" },
    { pathname: "/access-practice-lab/students" },
    { search: "?grades=6-8" },
    { search: "?lang=es" },
    { hash: "#x" },
  ])
    assert.ok(!classesFor(visit).includes("lab-home-first"), JSON.stringify(visit));
});
