import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const js = await readFile(new URL("./studio.js", import.meta.url), "utf8");

test("Math Studio exposes labeled bilingual controls and a no-JavaScript learning fallback", () => {
  for (const id of ["counter-student", "counter-target", "counter-check", "counter-result", "counter-keypad"])
    assert.match(html, new RegExp(`id="${id}"`));
  for (const key of ["counterTitle", "counterLead", "yourExpression", "targetExpression", "counterCheck", "counterNote"])
    assert.match(html, new RegExp(`data-i="${key}"`));
  assert.match(html, /<noscript>[\s\S]*?3x \+ 2x and 5x are equivalent[\s\S]*?3x \+ 2x y 5x son equivalentes/);
  for (const id of ["step-lines", "step-check", "step-result", "step-keypad"]) assert.match(html, new RegExp(`id="${id}"`));
  for (const key of ["stepTitle", "stepLead", "stepLabel", "stepCheck", "stepNote"])
    assert.match(html, new RegExp(`data-i="${key}"`));
  assert.match(html, /<noscript>[\s\S]*?line 3 breaks the chain[\s\S]*?la línea 3 rompe la cadena/);
});

test("the Studio checks with the one canonical algebra engine, in the page language, with no second engine", () => {
  assert.match(js, /from '\.\.\/\.\.\/\.\.\/engine\/core\/algebra\/index\.js'/);
  assert.doesNotMatch(js, /counterexample-engine/);
  assert.match(js, /lang:state\.lang/);
  assert.match(js, /decimalComma:state\.lang==='es'/);
});

test("the checker never sends anything off the device and never scores", () => {
  const section = js.slice(js.indexOf("const checkOpts"), js.indexOf("let lastField"));
  assert.doesNotMatch(section, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|score|grade/i);
});

test("the keypad has every symbol a grade 6-8 expression or equation needs", () => {
  const keys = js.match(/const KEYS=\[(.*?)\];/s)[1];
  for (const symbol of ["'x'", "'+'", "'−'", "'×'", "'÷'", "'('", "')'", "'^'", "'='", "'<'", "'>'", "'%'"])
    assert.ok(keys.includes(symbol), symbol);
});
