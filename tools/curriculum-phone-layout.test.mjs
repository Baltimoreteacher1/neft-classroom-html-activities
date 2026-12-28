#!/usr/bin/env node
// Phone layout of the readiness pages and the learning-lab shell. Units 1 and 10 keep their own layout in both.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const held = (unit) => unit === 1 || unit === 10;
const squash = (text) => text.replace(/\s+/g, " ").trim();

/* Readiness pages (generator output). */
const phoneCss = read("scripts/readiness/style-phone.css").trim();
const ids = readdirSync(join(ROOT, "scripts/readiness/data"))
  .filter((file) => /^\d+-\d+\.json$/.test(file))
  .map((file) => file.slice(0, -5));
let folded = 0;
for (const id of ids) {
  const page = read(`lessons/${id}/readiness/index.html`);
  if (held(Number(id.split("-")[0]))) {
    assert.ok(!page.includes(phoneCss), `${id}: a held unit must not get the phone header`);
    continue;
  }
  assert.ok(page.includes(phoneCss), `${id}: phone header styles are missing`);
  // What the phone header hides must still be readable in the "Why this matters" box.
  const { document } = new JSDOM(page).window;
  const hidden = document.querySelectorAll(".phero > p");
  assert.equal(hidden.length, 1, `${id}: only the one "why" paragraph may be hidden`);
  const why = document.querySelector(".why").cloneNode(true);
  why.querySelector("strong").remove();
  assert.equal(squash(why.textContent), squash(hidden[0].textContent), `${id}: "Why" box text`);
  folded++;
}
assert.equal(folded, ids.filter((id) => !/^(1|10)-/.test(id)).length);
assert.ok(folded > 60 && folded < ids.length, "both kinds of page were checked");

/* Learning-lab shell: the unit gate. */
const { PHONE_QUERY, createPhoneShell, foldsOnPhone } = await import(
  "../curriculum/learning-labs/shared/phone-shell.mjs"
);
const labs = readdirSync(join(ROOT, "curriculum/learning-labs"))
  .filter((dir) => existsSync(join(ROOT, "curriculum/learning-labs", dir, "content.json")))
  .map((dir) => JSON.parse(read(`curriculum/learning-labs/${dir}/content.json`)));
for (const lab of labs) assert.equal(foldsOnPhone(lab.unit), !held(lab.unit), lab.id);
assert.ok(labs.some((lab) => held(lab.unit)) && labs.some((lab) => !held(lab.unit)));

/* Learning-lab shell: what moves, and that a wider screen gets it all back. */
const markup = `<div class="page-shell"><nav class="crumbs"><a href="/curriculum/">Curriculum</a></nav><div class="micro-hud"><button id="scratchpad-toggle">Scratchpad</button></div><header class="lab-header"><div><h1>Lab</h1><ul class="lesson-chips"><li>6.1</li></ul></div></header><div class="toolbar"><select id="level"></select><button id="print">Print</button></div><nav class="tabs"></nav><main id="workspace"><section id="panel-brief"><figure></figure><aside><button data-start>Start with Learn</button></aside></section></main></div>`;
function lab(unit, phone) {
  const { window } = new JSDOM(`<body>${markup}</body>`);
  const listeners = [];
  const query = {
    matches: phone,
    addEventListener: (_type, listener) => listeners.push(listener),
  };
  window.matchMedia = (text) => {
    assert.equal(text, PHONE_QUERY);
    return query;
  };
  const shell = window.document.querySelector(".page-shell");
  const panel = window.document.getElementById("panel-brief");
  const phoneShell = createPhoneShell(window);
  phoneShell.mount(shell, unit);
  phoneShell.placeStart(panel);
  return {
    window,
    shell,
    panel,
    phoneShell,
    listeners,
    resize(next) {
      query.matches = next;
      for (const listener of listeners) listener();
    },
    // Comment markers are bookkeeping; they are not part of what a student sees.
    html: () => shell.outerHTML.replace(/<!--[\s\S]*?-->/g, ""),
  };
}
const original = new JSDOM(`<body>${markup}</body>`).window.document.body.innerHTML;

for (const unit of [1, 10])
  for (const phone of [true, false]) {
    const held = lab(unit, phone);
    held.phoneShell.warn("Browser save unavailable.");
    held.resize(!phone);
    assert.equal(held.window.document.body.innerHTML, original, `unit ${unit} is left alone`);
  }

const desktop = lab(6, false);
assert.equal(desktop.html(), original, "a wide screen keeps the original layout");

const phone = lab(6, true);
const tools = phone.shell.querySelector("details.lab-tools");
assert.ok(phone.shell.hasAttribute("data-phone-fold"));
assert.equal(tools.previousElementSibling.previousElementSibling.className, "lab-header");
assert.equal(tools.open, false);
for (const selector of [".crumbs", ".micro-hud", ".toolbar", ".lesson-chips"])
  assert.ok(tools.querySelector(selector), `${selector} is inside the disclosure`);
assert.equal(phone.panel.firstElementChild.dataset.start, "", "Start leads the Mission panel");

const warning = () => phone.shell.querySelector(".lab-tools-warn");
phone.phoneShell.warn("Browser save unavailable.");
assert.equal(warning().textContent, "Browser save unavailable.");
assert.equal(warning().closest("details"), null, "a save warning is never folded away");

tools.open = true;
phone.resize(false);
assert.equal(phone.html(), original, "rotating to a wide screen restores every part");
phone.resize(true);
assert.ok(phone.shell.querySelector("details.lab-tools").open, "the open state is kept");
assert.equal(warning().textContent, "Browser save unavailable.");

// Starting over rebuilds the shell; the resize listener is not stacked.
phone.phoneShell.mount(phone.shell, 6);
assert.equal(phone.listeners.length, 1);

/* Every new style rule is scoped to what only a folded lab has, and every lab page loads them. */
const css = read("curriculum/learning-labs/shared/phone-shell.css");
const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "");
let scoped = 0;
for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^{}]*\}/g))
  for (const selector of selectors.split(",").map((s) => s.trim())) {
    assert.match(selector, /data-phone-fold|\.lab-tools/, `unscoped rule: ${selector}`);
    scoped++;
  }
assert.ok(scoped > 8, "the phone rules are there");
for (const { id } of labs)
  assert.match(
    read(`curriculum/learning-labs/${id}/index.html`),
    /learning-labs\/shared\/phone-shell\.css\?v=/,
    `${id} loads the phone rules`,
  );

console.log(`Phone layout: ${folded} readiness pages and the lab shell gate check out.`);
