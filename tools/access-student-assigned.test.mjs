#!/usr/bin/env node
/**
 * access-student-assigned.test.mjs — the "From your teacher" panel and strip (views/students-assigned.js): a student
 * who has not joined gets one class-code box; a joined student sees released, unfinished work first, each linked
 * straight to its activity; an assigned activity leads to the next one; anything else shows no strip.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};
// Content files are read from disk; there is no server here.
const { readFile } = await import("node:fs/promises");
globalThis.fetch = async (url) => {
  const path = String(url)
    .replace(/^.*?\/access-practice-lab\//, "access-practice-lab/")
    .split("?")[0];
  try {
    const body = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
  } catch {
    return new Response("", { status: 404 });
  }
};

const { makeI18n } = await import("../access-practice-lab/src/i18n.js");
const { assignedHTML, assignedStripHTML } = await import(
  "../access-practice-lab/src/views/students-assigned.js"
);
const { toHtml } = await import("../access-practice-lab/src/util.js");

const I = makeI18n("en", "en");
const dom = (html) => new JSDOM(`<!doctype html><body>${toHtml(html)}</body>`).window.document;
const lab = "/access-practice-lab";
const LIST = [
  {
    id: "g35-r-b-lemonade",
    title: "The Lemonade Stand",
    path: `${lab}/Reading/B/g35-r-b-lemonade?grades=3-5`,
    due: "2099-02-01",
  },
  {
    id: "g35-r-b-city-rain",
    title: "City Rain",
    path: `${lab}/Reading/B/g35-r-b-city-rain?grades=3-5`,
    due: "2099-01-01",
  },
];

test("not joined: one class-code box that opens My class, and no strip", async () => {
  store.clear();
  const page = dom(await assignedHTML(I));
  const form = page.querySelector("form");
  assert.equal(form.getAttribute("action"), `${lab}/class`);
  assert.equal(form.getAttribute("method"), "get");
  assert.ok(form.querySelector('input[name="join"][required]'));
  assert.equal(assignedStripHTML(I, "g35-r-b-lemonade"), "");
});

test("joined: unfinished work, earliest due first, each linked to its activity", async () => {
  store.clear();
  store.set(
    "accessPracticeLabClass:v1:link",
    JSON.stringify({
      code: "ABC234",
      studentId: "s0123456789",
      studentKey: "KEY23456",
      alias: "Reader 7",
      title: "Room 12",
    }),
  );
  store.set(
    "accessPracticeLabClass:v1:assignments",
    JSON.stringify({ code: "ABC234", list: LIST }),
  );
  const page = dom(await assignedHTML(I));
  const links = [...page.querySelectorAll("[data-student-assigned-item]")];
  assert.deepEqual(
    links.map((a) => a.getAttribute("href")),
    [LIST[1].path, LIST[0].path],
  );
  assert.equal(page.querySelector("form"), null, "no code box once joined");

  const strip = dom(assignedStripHTML(I, "g35-r-b-lemonade"));
  assert.match(strip.body.textContent, /0 of 2 done/);
  assert.equal(
    strip.querySelector("[data-assigned-next]"),
    null,
    "stay on this one until it is done",
  );
  assert.equal(
    assignedStripHTML(I, "something-else"),
    "",
    "only assigned activities carry the strip",
  );
  assert.equal(
    dom(assignedStripHTML(I)).querySelector("[data-assigned-next]").getAttribute("href"),
    LIST[1].path,
  );
});
