#!/usr/bin/env node
/**
 * bcpss-twr-button.test.mjs — every BCPSS unit entry to the Writing Lab has a TWR button that lands on the first
 * Writing Revolution sentence strategy (step "bbs"): the unit Studio tab, the Language Studio Writing Lab section,
 * and the Writing Lab overview itself.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const app = read("bcpss-teachers/writing-lab/wl-app.js");
const tab = read("bcpss-teachers/studio-tab.js");
const home = read("bcpss-teachers/language-studio/studio-home.js");

t("each button's accessible name starts with its visible text", () => {
  for (const src of [app, tab, home])
    assert.match(src, /aria-label"?[:=]\s*["`]?TWR sentence strategies: /);
});
t("the TWR landing step exists in the Writing Lab path", () => {
  assert.match(app, /const TWR_STEP = "bbs";/);
  assert.match(app, /key: "bbs",\s*\n\s*title: "Because · But · So"/);
});
t("the Writing Lab overview has a TWR button that goes to that step", () => {
  assert.match(app, /data-twr-button/);
  assert.match(app, /onclick: \(\) => go\(TWR_STEP\)/);
});
t("the unit Studio tab links the TWR button to the step", () => {
  assert.match(tab, /data-twr-button href="\$\{href\}&amp;step=bbs"/);
  assert.match(tab, /TWR sentence strategies/);
});
t("the Language Studio Writing Lab section links the TWR button to the step", () => {
  assert.match(home, /"data-twr-button": ""/);
  assert.match(home, /href: `\$\{href\}&step=bbs`/);
});

console.log(`bcpss-twr-button: ${passed} checks passed.`);
