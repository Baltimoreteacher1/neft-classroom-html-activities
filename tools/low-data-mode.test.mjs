// Low-data mode (lp/assets/a11y-profile.js lowData, a11y-lowdata.js, a11y-profile.css, a11y-panel.js): the stored
// choice, the device's data-saver default, what the script does to media and decorative pictures, and that the
// "I'm a student / family / teacher" door pictures are never hidden. Browser behavior: tools/low-data-e2e.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const PROFILE = read("lp/assets/a11y-profile.js");
const LOWDATA = read("lp/assets/a11y-lowdata.js");
const CSS = read("lp/assets/a11y-profile.css");
const PANEL = read("lp/assets/a11y-panel.js");

function boot({ storage = {}, saveData = false, html = "<body></body>", withScript = false } = {}) {
  const dom = new JSDOM(`<!doctype html><html lang="en"><head></head>${html}</html>`, {
    runScripts: "outside-only",
    url: "https://thelanguagepage.com/",
  });
  const { window } = dom;
  for (const [k, v] of Object.entries(storage)) window.localStorage.setItem(k, v);
  Object.defineProperty(window.navigator, "connection", {
    value: { saveData, addEventListener() {} },
    configurable: true,
  });
  window.matchMedia = () => ({ matches: false });
  window.eval(PROFILE);
  if (withScript) window.eval(LOWDATA);
  return { window, A: window.lpA11y, root: window.document.documentElement };
}

test("default: off, nothing stored, nothing applied", () => {
  const { A, root, window } = boot();
  assert.equal(A.get().lowData, false);
  assert.equal(A.resolved().lowData, false);
  assert.equal(root.hasAttribute("data-a11y-lowdata"), false);
  assert.equal(window.localStorage.getItem("lp:a11y"), null);
});

test("set stores it in the one profile key and applies the attribute; reset clears it", () => {
  const { A, root, window } = boot();
  A.set({ lowData: true });
  assert.equal(root.hasAttribute("data-a11y-lowdata"), true);
  assert.equal(JSON.parse(window.localStorage.getItem("lp:a11y")).lowData, true);
  assert.deepEqual(Object.keys(window.localStorage).sort(), ["lp:a11y"]);
  A.reset();
  assert.equal(root.hasAttribute("data-a11y-lowdata"), false);
  assert.equal(window.localStorage.getItem("lp:a11y"), null);
});

test("the device's data-saver request turns it on until the person chooses", () => {
  const { A, root } = boot({ saveData: true });
  assert.equal(A.get().lowData, false, "nothing stored");
  assert.equal(A.resolved().lowData, true);
  assert.equal(root.hasAttribute("data-a11y-lowdata"), true);
  A.set({ lowData: false });
  assert.equal(A.resolved().lowData, false, "an explicit choice beats the device");
  assert.equal(root.hasAttribute("data-a11y-lowdata"), false);
  A.reset();
  assert.equal(A.resolved().lowData, true, "reset follows the device again");
});

test("bad values are refused and never stored", () => {
  const { A, window } = boot();
  for (const bad of ["yes", 1, null, "true", {}, []]) A.set({ lowData: bad });
  assert.equal(A.get().lowData, false);
  assert.equal(window.localStorage.getItem("lp:a11y"), null);
  const corrupt = boot({ storage: { "lp:a11y": '{"v":1,"lowData":"banana"}' } });
  assert.equal(corrupt.A.get().lowData, false);
});

test("a browser with no connection API just stays off", () => {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    runScripts: "outside-only",
  });
  dom.window.matchMedia = () => ({ matches: false });
  dom.window.eval(PROFILE);
  assert.equal(dom.window.lpA11y.resolved().lowData, false);
});

const PAGE = `<body>
  <section class="at-hero"><div class="at-hero-scene"><img id="hero" src="/hero.svg" alt=""></div></section>
  <ul class="at-doors"><li class="at-door"><span class="at-door-art"><img id="door" src="/door.svg" alt="" loading="lazy"></span></li></ul>
  <img id="meaning" src="/chart.svg" alt="Bar chart of words learned">
  <audio id="clip" src="/a.mp3" preload="auto" autoplay></audio>
  <video id="vid" src="/v.mp4" autoplay></video>
</body>`;

test("script: audio and video load only on play; decorative pictures are held; door and meaningful pictures are not", () => {
  const { A, window } = boot({ html: PAGE, withScript: true });
  A.set({ lowData: true });
  const d = window.document;
  assert.equal(d.getElementById("clip").getAttribute("preload"), "none");
  assert.equal(d.getElementById("clip").hasAttribute("autoplay"), false);
  assert.equal(d.getElementById("vid").getAttribute("preload"), "none");
  assert.equal(
    d.getElementById("hero").hasAttribute("src"),
    false,
    "decorative hero request dropped",
  );
  assert.equal(d.getElementById("hero").getAttribute("data-lowdata-src"), "/hero.svg");
  assert.equal(
    d.getElementById("door").getAttribute("src"),
    "/door.svg",
    "I-am door picture untouched",
  );
  assert.equal(d.getElementById("meaning").getAttribute("src"), "/chart.svg");
});

test("script: media added later is covered, and switching it off restores everything", async () => {
  const { A, window } = boot({ html: PAGE, withScript: true });
  A.set({ lowData: true });
  const d = window.document;
  const late = d.createElement("audio");
  late.setAttribute("src", "/late.mp3");
  late.setAttribute("preload", "metadata");
  d.body.append(late);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(late.getAttribute("preload"), "none");
  A.set({ lowData: false });
  assert.equal(late.getAttribute("preload"), "metadata");
  assert.equal(d.getElementById("clip").getAttribute("preload"), "auto");
  assert.equal(d.getElementById("hero").getAttribute("src"), "/hero.svg");
  assert.equal(d.querySelector("[data-lowdata-src], [data-lowdata-preload]"), null);
});

test("css: motion off and decorative art replaced, but the door pictures are not in any hiding rule", () => {
  assert.match(CSS, /:root\[data-a11y-lowdata\] \*/);
  const rules = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  const block = rules.slice(
    rules.indexOf(":root[data-a11y-lowdata] :where"),
    rules.indexOf(':root[data-a11y-theme="dark"]'),
  );
  assert.match(block, /\.at-hero-scene/);
  assert.doesNotMatch(block, /at-door|aud-student|at-doors/, "the I-am cards must stay visible");
  assert.match(block, /display: none !important/);
});

test("script and css keep the same list of decorative containers", () => {
  const js = /var DECOR = "([^"]+)"/.exec(LOWDATA)[1];
  const parts = js
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p !== "[data-decor]");
  for (const sel of parts) assert.ok(CSS.includes(sel), `${sel} is in the stylesheet`);
});

test("panel: the switch, both languages, a live announcement, no network call, classic script", () => {
  for (const key of ["lowData", "lowDataHint", "lowDataDevice", "lowDataOn", "lowDataOff"]) {
    const m = new RegExp(`${key}: \\[\\s*"([^"]+)",\\s*"([^"]+)"`).exec(PANEL);
    assert.ok(m && m[1] !== m[2], key);
  }
  assert.match(PANEL, /sw\(\s*"lowData"/);
  assert.match(PANEL, /low_data_mode/);
  assert.doesNotMatch(
    PANEL + LOWDATA,
    /fetch\(|XMLHttpRequest|sendBeacon|localStorage|setItem/,
    "no network or storage of its own",
  );
});
