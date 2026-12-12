// A link that only changes the query of the open Practice Lab page (skill, support level, grade chip) must redraw in
// place. It used to push a new page, which scrolled the learner back to the top after every tap.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(new URL("../access-practice-lab/src/main.js", import.meta.url), "utf8");

test("navigate() accepts keepScroll and renders in place", () => {
  assert.match(src, /export function navigate\(path, \{[^}]*keepScroll = false[^}]*\}/);
  assert.match(
    src,
    /if \(inPlace \|\| keepScroll\) return render\(\{ keepFocus: true, inPlace: true \}\)/,
  );
});

test("same-page query links keep the scroll position unless they opt out", () => {
  assert.match(src, /url\.pathname === location\.pathname && url\.search !== location\.search/);
  assert.match(src, /data-scroll-top/);
  assert.match(src, /sameView \? \{ keepScroll: true \} : \{\}/);
});
