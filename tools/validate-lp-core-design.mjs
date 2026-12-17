#!/usr/bin/env node
// validate:lp-core-design — the fundamental design of thelanguagepage.com, held in a real browser.
//
// Why it exists: on 2026-12-16 many sessions began building features on the site at once. Joel: "ensure that the other
// builds do not ruin the fundamental design of the site (the homepage, the usability/accessibility, etc... -- and the
// classroom teacher experience". What that means, and the judge, are in tools/lib/lp-core-design.mjs; the baseline it
// compares against is data/lp-core-design-baseline.json (recorded from origin/main; human summary in
// docs/language-page/core-design-baseline.md).
//
// Sweep: 7 core pages x 1366x768 and 390x844 x EN, ES, EN+ES, plus 7 click paths and a keyboard pass, served from the
// SOURCE tree by tools/lib/lp-core-serve.mjs (which answers like the production host, login bar included).
//
//   node tools/validate-lp-core-design.mjs                     gate (exit 0 pass, 1 fail, 3 skip: no browser)
//   node tools/validate-lp-core-design.mjs --base https://thelanguagepage.com   judge the live site instead
//   node tools/validate-lp-core-design.mjs --record            re-record the baseline (+ screenshots) on purpose
//   node tools/validate-lp-core-design.mjs --prove             plant each regression and prove the gate catches it
//   --root <checkout>   serve another checkout (a branch under review), read-only
//   --page home,bcpss-teachers  --viewport phone  --lang en  --shots <dir>  --json <file>  --plant <name>
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { launchBrowser } from "./lib/lesson-gate-kit.mjs";
import {
  CORE_PAGES,
  CORE_PATHS,
  DOORS,
  judge,
  LANGS,
  LOGIN_LINKS,
  MIN_TARGET,
  NAV_ITEMS,
  OPENERS,
  TAB_CAP,
  VIEWPORTS,
} from "./lib/lp-core-design.mjs";
import { startLpCoreServer } from "./lib/lp-core-serve.mjs";
import { exitSkipped } from "./lib/skip-exit.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASELINE = join(ROOT, "data/lp-core-design-baseline.json");
const SHOTS = join(ROOT, "docs/language-page/core-design-baseline");
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = (name) => args.includes(`--${name}`);
const pick = (all, v) => (v ? all.filter((x) => v.split(",").includes(x.id ?? x)) : all);

// ---------------------------------------------------------------- planted regressions (for --prove and the tests)
const PLANTS = {
  "login-bar": { rule: "login-bar", css: ".tlp-bar{display:none!important}" },
  // Removed by script, not hidden by CSS: the lab's nav rules sit in a cascade layer with !important, which beats an
  // unlayered !important, so a CSS plant would silently fail to hide it (found by --prove, 2026-12-16).
  "nav-item": {
    rule: "main-nav",
    js: `setInterval(()=>document.querySelectorAll('header a[href^="/access-teacher/?role=classroom"]').forEach((a)=>a.remove()),50)`,
  },
  "nav-broken": { rule: "main-nav", route: "**/access-practice-lab/site-guide*" },
  "home-door": {
    rule: "home-door",
    css: 'a[data-audience-door="teacher"]{display:none!important}',
  },
  overflow: {
    rule: "overflow-390",
    css: 'body::after{content:"";display:block;width:1200px;height:1px}',
  },
  axe: {
    rule: "axe",
    js: `document.addEventListener("DOMContentLoaded",()=>{const i=document.createElement("img");i.src="/x.png";i.className="planted";document.body.prepend(i)})`,
  },
  "teacher-path": {
    rule: "teacher-path",
    css: "button[data-uf-unit], .uf-unit-card{display:none!important}",
  },
  keyboard: {
    rule: "keyboard",
    css: "*:focus,*:focus-visible{outline:none!important;box-shadow:none!important;text-decoration:none!important}",
  },
  "small-target": {
    rule: "target-size",
    css: ".tlp-bar a{display:inline-block!important;height:14px!important;min-height:0!important;padding:0!important;overflow:hidden!important;line-height:1!important;font-size:10px!important}",
  },
};

// ---------------------------------------------------------------- self-tests of the judge (no browser)
function selfTest() {
  const page = (o = {}) => ({
    doors: { teacher: { visible: true, firstScreen: true } },
    login: { "teacher-login": { firstScreen: true } },
    nav: {
      help: { visible: false, inMenu: true, status: 200, href: "/x" },
      esol: { visible: true, status: 200 },
    },
    axe: [],
    overflow: 0,
    smallCore: [],
    ...o,
  });
  const base = {
    pages: { "home|phone|en": page() },
    paths: { "p|desktop": { reached: true, clicks: 2 } },
    keyboard: { desktop: { "login bar": { reachedAt: 3, focusVisible: true } } },
  };
  const cases = [
    [
      "clean",
      { pages: { "home|phone|en": page() }, paths: { "p|desktop": { reached: true, clicks: 2 } } },
      null,
    ],
    [
      "door hidden",
      { pages: { "home|phone|en": page({ doors: { teacher: { visible: false } } }) } },
      "home-door",
    ],
    [
      "door below fold",
      {
        pages: {
          "home|phone|en": page({ doors: { teacher: { visible: true, firstScreen: false } } }),
        },
      },
      "home-door",
    ],
    ["login gone", { pages: { "home|phone|en": page({ login: {} }) } }, "login-bar"],
    [
      "nav gone",
      {
        pages: {
          "home|phone|en": page({ nav: { help: { inMenu: true, status: 200 }, esol: {} } }),
        },
      },
      "main-nav",
    ],
    [
      "nav out of menu",
      {
        pages: {
          "home|phone|en": page({ nav: { esol: { visible: true, status: 200 }, help: {} } }),
        },
      },
      "main-nav",
    ],
    [
      "nav 404",
      {
        pages: {
          "home|phone|en": page({
            nav: { help: { inMenu: true, status: 404 }, esol: { visible: true, status: 200 } },
          }),
        },
      },
      "main-nav",
    ],
    [
      "new axe",
      {
        pages: {
          "home|phone|en": page({
            axe: [{ id: "image-alt", impact: "critical", nodes: 1, help: "h" }],
          }),
        },
      },
      "axe",
    ],
    ["overflow", { pages: { "home|phone|en": page({ overflow: 300 }) } }, "overflow-390"],
    [
      "small control",
      { pages: { "home|phone|en": page({ smallCore: [{ what: "x", w: 10, h: 10 }] }) } },
      "target-size",
    ],
    ["more clicks", { paths: { "p|desktop": { reached: true, clicks: 3 } } }, "teacher-path"],
    ["unreached", { paths: { "p|desktop": { reached: false, why: "gone" } } }, "teacher-path"],
    [
      "no focus ring",
      { keyboard: { desktop: { "login bar": { reachedAt: 3, focusVisible: false } } } },
      "keyboard",
    ],
    ["tab unreachable", { keyboard: { desktop: { "login bar": {} } } }, "keyboard"],
    ["load error", { pages: { "home|phone|en": { error: "boom" } } }, "page-load"],
  ];
  let bad = 0;
  for (const [name, sweep, want] of cases) {
    const got = judge(sweep, base).map((f) => f.rule);
    const ok = want ? got.includes(want) : got.length === 0;
    if (!ok) {
      bad++;
      console.error(
        `SELF-TEST FAIL: ${name}: wanted ${want || "no findings"}, got ${JSON.stringify(got)}`,
      );
    }
  }
  // The baseline must not absolve a NEW issue of the same rule on another page.
  const other = judge(
    {
      pages: { "x|phone|en": page({ axe: [{ id: "a", impact: "serious", nodes: 1, help: "" }] }) },
    },
    {
      pages: { "x|phone|en": page() },
    },
  );
  if (!other.length) bad++;
  if (bad) {
    console.error(
      `validate:lp-core-design: ${bad} self-test(s) failed; the judge cannot be trusted.`,
    );
    process.exit(1);
  }
  console.log(`self-tests: ${cases.length + 1} judge cases passed`);
}

// ---------------------------------------------------------------- in-page measurement
const MEASURE = ({ nav, doors, login, min }) => {
  const re = (s) => new RegExp(s);
  const vh = innerHeight;
  const vis = (e) => {
    if (!e?.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const first = (e) => {
    const r = e.getBoundingClientRect();
    return vis(e) && r.top + scrollY < vh && r.bottom + scrollY > 0;
  };
  const href = (a) => a.getAttribute("href") || "";
  const anchors = [...document.querySelectorAll("a[href]")];
  const desc = (e) =>
    `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""}${typeof e.className === "string" && e.className.trim() ? `.${e.className.trim().split(/\s+/).slice(0, 2).join(".")}` : ""}`;
  const out = {
    lang: document.documentElement.lang,
    h1: !!document.querySelector("h1"),
    doors: {},
    login: {},
    nav: {},
    smallCore: [],
  };
  const small = (e, what) => {
    const r = e.getBoundingClientRect();
    if (vis(e) && (r.width < min || r.height < min))
      out.smallCore.push({ what, w: Math.round(r.width), h: Math.round(r.height) });
  };
  for (const d of doors) {
    const all = anchors.filter(
      (a) => re(d.href).test(href(a)) && a.closest("main") && !a.closest("nav, footer, details"),
    );
    const a = all.find(vis) || all[0];
    if (!a) continue;
    out.doors[d.id] = { visible: vis(a), firstScreen: first(a) };
    small(a, `door ${d.id}`);
  }
  const bar = document.querySelector(".tlp-bar");
  for (const l of login) {
    const a = bar && [...bar.querySelectorAll("a[href]")].find((x) => re(l.href).test(href(x)));
    out.login[l.id] = { present: !!a, visible: !!a && vis(a), firstScreen: !!a && first(a) };
    if (a) small(a, `login ${l.id}`);
  }
  for (const n of nav) {
    const inHeader = anchors.filter(
      (a) => re(n.href).test(href(a)) && a.closest("header") && !a.closest("main, footer"),
    );
    const top = inHeader.filter((a) => !a.closest("details"));
    const menu = inHeader.filter((a) => a.closest("details"));
    const shown = top.find(vis);
    if (!top.length && !menu.length) continue;
    out.nav[n.id] = {
      visible: !!shown,
      inMenu: menu.length > 0,
      href: href(shown || top[0] || menu[0]),
    };
    if (shown) small(shown, `nav ${n.id}`);
  }
  for (const b of document.querySelectorAll("button[data-lang-mode]"))
    small(b, `language ${b.dataset.langMode}`);
  out.overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
  if (out.overflow > 1) {
    let widest = null;
    for (const e of document.body.querySelectorAll("*")) {
      const r = e.getBoundingClientRect();
      if (r.right > innerWidth + 1 && vis(e) && (!widest || r.right > widest.r))
        widest = { r: r.right, d: desc(e) };
    }
    out.overflowBy = widest?.d;
  }
  // House 44px target: REPORTED only (count of visible controls under 44x44).
  out.under44 = [
    ...document.querySelectorAll("a[href], button, input, select, summary, [role=button]"),
  ].filter((e) => {
    if (!vis(e) || e.closest("p, li p")) return false;
    const r = e.getBoundingClientRect();
    return r.width < 44 || r.height < 44;
  }).length;
  return out;
};

async function settle(page) {
  await page.waitForSelector("h1", { state: "visible", timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function axe(page) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      help: v.help,
      sample: v.nodes[0]?.target?.join(" "),
    }));
}

async function newContext(browser, vp, plant) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const p = PLANTS[plant];
  if (p?.css)
    await ctx.addInitScript((css) => {
      const add = () => {
        const s = document.createElement("style");
        s.textContent = css;
        (document.head || document.documentElement).append(s);
      };
      document.readyState === "loading"
        ? document.addEventListener("DOMContentLoaded", add)
        : add();
    }, p.css);
  if (p?.js) await ctx.addInitScript(p.js);
  if (p?.route) await ctx.route(p.route, (r) => r.fulfill({ status: 404, body: "planted" }));
  return ctx;
}

async function setLang(page, lang) {
  const b = page.locator(`button[data-lang-mode="${lang}"]`).first();
  if (!(await b.count()) || !(await b.isVisible())) return;
  if ((await b.getAttribute("aria-pressed")) === "true") return;
  await b.click();
  await page.waitForTimeout(800);
}

async function sweepPages(browser, base, { pages, vps, langs, plant, shots }) {
  const out = {};
  for (const vp of vps)
    for (const lang of langs) {
      const ctx = await newContext(browser, vp, plant);
      const page = await ctx.newPage();
      for (const pg of pages) {
        const k = `${pg.id}|${vp.id}|${lang}`;
        try {
          const res = await page.goto(base + pg.path, { waitUntil: "load", timeout: 30_000 });
          if (!res || res.status() >= 400) throw new Error(`HTTP ${res?.status()} for ${pg.path}`);
          await settle(page);
          if (lang !== "en") {
            await setLang(page, lang);
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          const m = await page.evaluate(MEASURE, {
            nav: NAV_ITEMS.map((n) => ({ id: n.id, href: n.href.source })),
            doors: pg.id === "home" ? DOORS.map((d) => ({ id: d.id, href: d.href.source })) : [],
            login: LOGIN_LINKS.map((l) => ({ id: l.id, href: l.href.source })),
            min: MIN_TARGET,
          });
          // Does each nav destination still answer? Asked from the page, so a planted 404 route is seen too.
          for (const n of Object.values(m.nav))
            n.status = await page.evaluate(
              (h) =>
                fetch(h, { method: "GET", credentials: "same-origin" }).then(
                  (r) => r.status,
                  () => 0,
                ),
              n.href,
            );
          m.axe = await axe(page);
          out[k] = m;
          if (shots) {
            mkdirSync(shots, { recursive: true });
            await page.screenshot({
              path: join(shots, `${pg.id}-${vp.id}-${lang}.jpg`),
              type: "jpeg",
              quality: 60,
            });
          }
        } catch (e) {
          out[k] = { error: String(e.message || e).split("\n")[0] };
        }
      }
      await ctx.close();
    }
  return out;
}

async function walkPath(browser, base, path, vp, plant) {
  const ctx = await newContext(browser, vp, plant);
  const page = await ctx.newPage();
  let clicks = 0;
  const visibleOf = async (sels) => {
    for (const s of sels) {
      const all = page.locator(s);
      const n = await all.count();
      for (let i = 0; i < n; i++) if (await all.nth(i).isVisible()) return all.nth(i);
    }
    return null;
  };
  try {
    await page.goto(`${base}/`, { waitUntil: "load", timeout: 30_000 });
    await settle(page);
    for (const [i, step] of path.steps.entries()) {
      let el = await visibleOf(step);
      // Open menus one at a time (each open is a click) until the step's target shows or no closed menu is left.
      for (let tries = 0; !el && tries < 6; tries++) {
        const o = await visibleOf(OPENERS);
        if (!o) break;
        await o.click();
        clicks++;
        await page.waitForTimeout(300);
        el = await visibleOf(step);
      }
      if (!el)
        return {
          reached: false,
          clicks,
          why: `step ${i + 1} (${step[0]}) not found on ${new URL(page.url()).pathname}`,
        };
      await el.scrollIntoViewIfNeeded();
      await el.click();
      clicks++;
      await page.waitForLoadState("load");
      await page.waitForTimeout(900);
    }
    const goal = page.locator(path.goal).first();
    await goal.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
    const reached = await goal.isVisible().catch(() => false);
    const url = new URL(page.url());
    return {
      reached,
      clicks,
      url: url.pathname + url.search,
      why: reached ? undefined : `goal ${path.goal} not visible on ${url.pathname}`,
    };
  } catch (e) {
    return { reached: false, clicks, why: String(e.message || e).split("\n")[0] };
  } finally {
    await ctx.close();
  }
}

async function keyboardPass(browser, base, vp, plant) {
  const ctx = await newContext(browser, vp, plant);
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "load" });
  await settle(page);
  const want = {
    "login bar": ".tlp-bar a",
    "main nav":
      "header a[href^='/access-teacher/?role='], header a[href^='/access-practice-lab/students']",
    "role door": 'main a[href^="/access-practice-lab/students"], main a[href^="/access-teacher/"]',
  };
  const out = Object.fromEntries(Object.keys(want).map((k) => [k, {}]));
  for (let i = 1; i <= TAB_CAP; i++) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate((w) => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      const s = getComputedStyle(a);
      const ring =
        (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) ||
        (s.boxShadow && s.boxShadow !== "none");
      return { which: Object.keys(w).filter((k) => a.matches(w[k])), ring };
    }, want);
    for (const w of hit?.which || [])
      if (out[w].reachedAt == null) out[w] = { reachedAt: i, focusVisible: !!hit.ring };
    if (Object.values(out).every((o) => o.reachedAt != null)) break;
  }
  await ctx.close();
  return out;
}

async function sweep(browser, base, o) {
  const pages = await sweepPages(browser, base, o);
  const paths = {};
  const keyboard = {};
  if (!o.noPaths) {
    for (const vp of o.vps) {
      for (const p of o.paths)
        paths[`${p.id}|${vp.id}`] = await walkPath(browser, base, p, vp, o.plant);
      keyboard[vp.id] = await keyboardPass(browser, base, vp, o.plant);
    }
  }
  return { pages, paths, keyboard };
}

function report(findings) {
  if (!findings.length) return;
  const by = {};
  for (const f of findings) (by[f.rule] ||= []).push(f);
  for (const [rule, list] of Object.entries(by)) {
    console.error(`\n  ${rule} (${list.length})`);
    for (const f of list.slice(0, 25)) console.error(`    ${f.where}: ${f.detail}`);
    if (list.length > 25) console.error(`    … ${list.length - 25} more`);
  }
}

// ---------------------------------------------------------------- --prove: each planted regression must fail the gate
async function prove() {
  const runs = [
    ["login-bar", ["--page", "home", "--viewport", "phone", "--lang", "en", "--no-paths"]],
    ["nav-item", ["--page", "home", "--viewport", "desktop", "--lang", "es", "--no-paths"]],
    ["nav-broken", ["--page", "home", "--viewport", "desktop", "--lang", "en", "--no-paths"]],
    ["home-door", ["--page", "home", "--viewport", "desktop", "--lang", "bi", "--no-paths"]],
    ["overflow", ["--page", "classroom-kit", "--viewport", "phone", "--lang", "en", "--no-paths"]],
    ["axe", ["--page", "launch-studio", "--viewport", "desktop", "--lang", "en", "--no-paths"]],
    [
      "teacher-path",
      [
        "--page",
        "home",
        "--viewport",
        "desktop",
        "--lang",
        "en",
        "--path",
        "teacher-lesson-kit-assign",
      ],
    ],
    [
      "keyboard",
      ["--page", "home", "--viewport", "desktop", "--lang", "en", "--path", "teacher-sign-in"],
    ],
    [
      "small-target",
      ["--page", "bcpss-teachers", "--viewport", "phone", "--lang", "en", "--no-paths"],
    ],
  ];
  const me = fileURLToPath(import.meta.url);
  const run = (a) =>
    new Promise((ok) =>
      execFile(process.execPath, [me, ...a], { maxBuffer: 1 << 24 }, (err, stdout, stderr) =>
        ok({ code: err ? err.code : 0, out: stdout + stderr }),
      ),
    );
  let bad = 0;
  const clean = await run([
    "--page",
    "home",
    "--viewport",
    "desktop",
    "--lang",
    "en",
    "--path",
    "teacher-sign-in",
    "--no-selftest",
  ]);
  console.log(`  clean control: exit ${clean.code} ${clean.code === 0 ? "ok" : "UNEXPECTED"}`);
  if (clean.code !== 0) {
    bad++;
    console.log(clean.out.slice(-1500));
  }
  for (const [plant, a] of runs) {
    const r = await run([...a, "--plant", plant, "--no-selftest"]);
    const named = r.out.includes(`  ${PLANTS[plant].rule} (`);
    const ok = r.code === 1 && named;
    if (!ok) bad++;
    console.log(
      `  planted ${plant}: exit ${r.code}, names "${PLANTS[plant].rule}": ${named} ${ok ? "ok" : "NOT CAUGHT"}`,
    );
    if (!ok) console.log(r.out.slice(-1500));
  }
  console.log(
    bad
      ? `--prove: ${bad} planted regression(s) not caught`
      : "--prove: every planted regression was caught",
  );
  process.exit(bad ? 1 : 0);
}

// ---------------------------------------------------------------- main
if (!flag("no-selftest")) selfTest();
if (flag("prove")) await prove();
const browser = await launchBrowser();
if (!browser) exitSkipped("no Chromium available", "Set PW_CHROMIUM_PATH to a system Chromium");
const live = opt("base");
const server = live ? null : await startLpCoreServer({ root: opt("root") });
const base = (live || server.base).replace(/\/$/, "");
const record = flag("record");
const o = {
  pages: pick(CORE_PAGES, opt("page")),
  vps: pick(VIEWPORTS, opt("viewport")),
  langs: opt("lang") ? opt("lang").split(",") : LANGS,
  paths: pick(CORE_PATHS, opt("path")),
  noPaths: flag("no-paths"),
  plant: opt("plant"),
  shots: opt("shots") || (record ? SHOTS : undefined),
};
const t0 = Date.now();
let result;
try {
  result = await sweep(browser, base, o);
} finally {
  await browser.close();
  await server?.close();
}
if (opt("json")) writeFileSync(opt("json"), `${JSON.stringify(result, null, 1)}\n`);
const secs = ((Date.now() - t0) / 1000).toFixed(0);
if (record) {
  mkdirSync(dirname(BASELINE), { recursive: true });
  const unreached = Object.entries(result.paths).filter(([, p]) => !p.reached);
  const errors = Object.entries(result.pages).filter(([, p]) => p.error);
  if (unreached.length || errors.length) {
    console.error(
      "Refusing to record a baseline in which a core page fails to load or a path is unreachable:",
    );
    for (const [k, v] of [...errors, ...unreached]) console.error(`  ${k}: ${v.error || v.why}`);
    process.exit(1);
  }
  writeFileSync(
    BASELINE,
    `${JSON.stringify({ recordedFrom: base, recordedAt: new Date().toISOString().slice(0, 10), ...result }, null, 1)}\n`,
  );
  console.log(
    `recorded ${Object.keys(result.pages).length} page states, ${Object.keys(result.paths).length} paths -> ${BASELINE} (${secs}s)`,
  );
  process.exit(0);
}
const baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
const swept = Object.keys(result.pages).length;
if (!swept) {
  console.error("validate:lp-core-design: swept zero page states; nothing was verified.");
  process.exit(1);
}
const findings = judge(result, baseline);
const loadErrors = Object.entries(result.pages).filter(([, p]) => p.error).length;
console.log(
  `validate:lp-core-design: ${swept} page states, ${Object.keys(result.paths).length} click paths, ${Object.keys(result.keyboard).length} keyboard passes against ${base} (${secs}s)`,
);
if (findings.length || loadErrors) {
  report(findings);
  console.error(
    `\nFAIL validate:lp-core-design: ${findings.length} finding(s). The core design of thelanguagepage.com changed. If the change is intended, agree it with Joel, then re-record with --record in the same commit and say why.`,
  );
  process.exit(1);
}
console.log("PASS validate:lp-core-design");
