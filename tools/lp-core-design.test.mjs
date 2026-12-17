// Fast half of validate:lp-core-design (no browser): the judge catches each regression class, the baseline is complete
// and healthy, and qa:fast routes every core surface to the gate. The browser half is proven by
// `node tools/validate-lp-core-design.mjs --prove` (each planted regression must fail the real gate).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scopeFor } from "../scripts/qa-run.mjs";
import { CORE_PAGES, CORE_PATHS, judge, LANGS, VIEWPORTS } from "./lib/lp-core-design.mjs";

const baseline = JSON.parse(
  readFileSync(new URL("../data/lp-core-design-baseline.json", import.meta.url), "utf8"),
);

// 1. The baseline covers every page x viewport x language and every path x viewport, and was recorded healthy.
for (const p of CORE_PAGES)
  for (const v of VIEWPORTS)
    for (const l of LANGS) {
      const m = baseline.pages[`${p.id}|${v.id}|${l}`];
      assert.ok(m && !m.error, `baseline missing or broken: ${p.id}|${v.id}|${l}`);
      if (v.id === "phone")
        assert.equal(m.overflow, 0, `baseline overflows at 390px: ${p.id}|${l}`);
      assert.equal(
        Object.values(m.login).filter((x) => x.firstScreen).length,
        2,
        `login bar not on first screen: ${p.id}|${v.id}|${l}`,
      );
    }
for (const p of CORE_PATHS)
  for (const v of VIEWPORTS)
    assert.ok(
      baseline.paths[`${p.id}|${v.id}`]?.reached,
      `baseline path unreached: ${p.id}|${v.id}`,
    );
const home = baseline.pages["home|desktop|en"];
for (const d of ["student", "family", "teacher", "esol"])
  assert.ok(home.doors[d]?.firstScreen, `home door ${d}`);
for (const n of ["esol", "classroom", "students", "families", "find", "help"])
  assert.ok(home.nav[n]?.visible, `nav ${n}`);

// 2. The baseline judged against itself is clean; each mutation of it is caught and named.
assert.deepEqual(judge(baseline, baseline), []);
const clone = () => structuredClone(baseline);
const mutations = {
  "home-door": (b) => {
    b.pages["home|desktop|en"].doors.teacher.visible = false;
  },
  "login-bar": (b) => {
    b.pages["classroom-kit|phone|es"].login["teacher-login"].firstScreen = false;
  },
  "main-nav": (b) => {
    b.pages["lesson-builder|desktop|bi"].nav.find.visible = false;
  },
  axe: (b) => {
    b.pages["bcpss-teachers|desktop|en"].axe.push({
      id: "button-name",
      impact: "critical",
      nodes: 1,
      help: "",
    });
  },
  "overflow-390": (b) => {
    b.pages["launch-studio|phone|en"].overflow = 80;
  },
  "teacher-path": (b) => {
    b.paths["teacher-lesson-kit-assign|desktop"].clicks += 2;
  },
  keyboard: (b) => {
    b.keyboard.desktop["login bar"].focusVisible = false;
  },
  "target-size": (b) => {
    b.pages["home|phone|en"].smallCore.push({ what: "nav esol", w: 20, h: 20 });
  },
};
for (const [rule, mutate] of Object.entries(mutations)) {
  const s = clone();
  mutate(s);
  const got = judge(s, baseline).map((f) => f.rule);
  assert.ok(got.includes(rule), `mutation ${rule} not caught (got ${JSON.stringify(got)})`);
}

// 3. qa:fast sends every core surface to the gate, additively.
for (const p of [
  "access-practice-lab/index.html",
  "access-practice-lab/ds.css",
  "access-practice-lab/home.css",
  "access-practice-lab/src/shell.js",
  "access-practice-lab/src/nav.js",
  "access-practice-lab/src/views/home-audience.js",
  "access-practice-lab/src/views/launch-studio.js",
  "access-teacher/classroom/index.html",
  "bcpss-teachers/index.html",
  "lp/connect/classroom/index.html",
  "functions/_lib/account-bar.js",
  "functions/_lib/language-page.js",
]) {
  const s = scopeFor([p]);
  assert.ok(
    !s || s.includes("validate:lp-core-design"),
    `${p} does not run validate:lp-core-design`,
  );
}
assert.ok(
  !(scopeFor(["access-practice-lab/src/views/wordlab.js"]) || []).includes(
    "validate:lp-core-design",
  ),
  "non-core lab view should not run the gate",
);
console.log(
  "lp-core-design: baseline complete, judge catches 8 regression classes, qa:fast routes core surfaces",
);
