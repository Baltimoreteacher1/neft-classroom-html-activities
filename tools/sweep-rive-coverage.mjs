#!/usr/bin/env node
// sweep:rive-coverage — what the Rive math companion REALLY does on every lesson surface, observed in Chromium.
// Not part of qa:loop (like sweep:math-notes): it opens ~200 pages. Its JSON is the only input
// scripts/rive/build-curriculum-inventory.mjs accepts for the word "integrated".
//
//   node tools/sweep-rive-coverage.mjs                 labs (46) + studios (72 x 2) + homework sample (24)
//   node tools/sweep-rive-coverage.mjs --homework=all  every homework page (166)
//   node tools/sweep-rive-coverage.mjs --only=2-6,6-1  only these lessons
//   node tools/sweep-rive-coverage.mjs --out=<file>    write JSON there (default: data/rive-coverage-sweep.json)
//
// For each page it records: did a Rive host mount, which asset, the canvas state, the coach prompt (after a deliberate
// wrong check on studios), the same page with ?rive=off, and whether the asset's declared topics (rive/<id>/contract.json)
// include the lesson's standard topic (data/ccss-standards.json). Pages are served from the source tree with the
// production URL shapes (/lessons/<id>/homework, no .html), because the boot code reads location.pathname.
// A sweep that observes zero pages exits 1: it verified nothing.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { UNIT4 } from "../scripts/generate-practice-studios.mjs";
import { goalType, settingsOf, targetSolutions } from "../scripts/lib/practice-studio-bench.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const only = (arg("only") || "").split(",").filter(Boolean);
const homeworkAll = arg("homework") === "all";
const outFile = resolve(ROOT, arg("out") || "data/rive-coverage-sweep.json");
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
  ".riv": "application/octet-stream",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const candidates = [path, `${path}.html`, `/public${path}`];
  const file = candidates
    .map((p) => resolve(ROOT, `.${p}`))
    .find((f) => f.startsWith(resolve(ROOT)) && existsSync(f) && statSync(f).isFile());
  if (!file) return void res.writeHead(404).end();
  res.writeHead(200, {
    "content-type": TYPES[extname(file)] || "application/octet-stream",
    "cache-control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

/* ---- what each lesson is about ------------------------------------------------------------------------------- */
const standards = read("data/ccss-standards.json").standards;
const lessonInfo = (id) => {
  const p = join(ROOT, `lessons/${id}/config.json`);
  if (!existsSync(p)) return { standard: null, topic: null };
  const c = JSON.parse(readFileSync(p, "utf8"));
  const std = Array.isArray(c.standard) ? c.standard[0] : c.standard;
  return { standard: std || null, topic: standards[std]?.topic || null };
};
const contractOf = (asset) => {
  const p = join(ROOT, `rive/${asset}/contract.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
};
const topicMatch = (asset, info) => {
  if (!asset) return null;
  const c = contractOf(asset);
  if (!c?.topics) return false;
  return c.topics.includes(info.topic) || (c.standards || []).includes(info.standard);
};
const benchOf = (id) => {
  const rel = /^4-/.test(id) ? `data/practice-studio-u4/${id}.json` : `data/practice-studio/${id}.json`;
  return existsSync(join(ROOT, rel)) ? read(rel).bench : null;
};
const want = (id) => !only.length || only.includes(id);

/* ---- page lists ---------------------------------------------------------------------------------------------- */
const labs = read("data/learning-labs.json").labs.filter((l) => l.lessons.some(want));
const studioIds = [];
for (const u of [2, 3, 4, 5, 6, 7, 8, 9])
  for (let n = 1; n <= 15; n++) if (benchOf(`${u}-${n}`) && want(`${u}-${n}`)) studioIds.push(`${u}-${n}`);
const studioUrl = (id, mode) => {
  if (/^4-/.test(id)) {
    const [, p, c] = UNIT4.find(([u]) => u === id);
    return `/math/unit-4/${mode === "practice" ? p : c}/`;
  }
  return `/math/practice-studio/${id}/${mode === "practice" ? "" : "challenge/"}`;
};
const allHomework = [];
for (const u of [2, 3, 4, 5, 6, 7, 8, 9])
  for (let n = 1; n <= 15; n++)
    for (const v of ["", "-part2", "-part3"])
      if (existsSync(join(ROOT, `lessons/${u}-${n}${v}/homework.html`))) allHomework.push(`${u}-${n}${v}`);
const homework = (homeworkAll ? allHomework : allHomework.filter((_, i) => i % Math.ceil(allHomework.length / 24) === 0)).filter((id) =>
  want(id.replace(/-part\d$/, "")),
);

/* ---- the probe ----------------------------------------------------------------------------------------------- */
// Reads the companion inside the document and inside every open shadow root (studios keep the model in one).
const PROBE = () => {
  const roots = [document];
  for (const el of document.querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
  for (const r of roots) {
    const host = r.querySelector("[data-rive-asset]");
    if (!host) continue;
    const stage = host.querySelector(".ewl-rive-math__stage") || host;
    return {
      asset: host.dataset.riveAsset,
      rive: stage.dataset.rive || null,
      reason: stage.dataset.riveReason || null,
      canvas: !!stage.querySelector("canvas"),
      prompt: host.querySelector(".ewl-rive-math__prompt")?.textContent?.trim() || "",
      fallbackVisible: (() => {
        const fb = host.querySelector(".ewl-rive-math__fallback");
        return !!fb && getComputedStyle(fb).display !== "none" && getComputedStyle(fb).visibility !== "hidden";
      })(),
    };
  }
  return null;
};

async function settle(page, ms = 1200) {
  await page.waitForTimeout(ms);
  // scroll any host into view so the IntersectionObserver lets the runtime load
  await page.evaluate(() => {
    const roots = [document];
    for (const el of document.querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
    for (const r of roots) r.querySelector("[data-rive-asset]")?.scrollIntoView({ block: "center" });
  });
  await page
    .waitForFunction(
      () => {
        const roots = [document];
        for (const el of document.querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
        return roots.some((r) => {
          const s = r.querySelector("[data-rive-asset] .ewl-rive-math__stage");
          return s && s.dataset.rive && s.dataset.rive !== "waiting";
        });
      },
      null,
      { timeout: 6000 },
    )
    .catch(() => {});
}

async function wrongCheck(page, item) {
  // a wrong setting through the real controls, then the page's own Check button
  const root = await page.evaluate((id) => {
    const rt = window.StudioRT?.api;
    if (rt?.sections) {
      for (const [s, sec] of rt.sections.entries()) {
        const index = sec.items.findIndex((it) => it.id === id);
        if (index >= 0) {
          rt.state.idx[s + 1] = index;
          rt.selectTab(s + 1);
          rt.render(s + 1);
          return `#stage-${s + 1}`;
        }
      }
    }
    document.getElementById("tab-4")?.click();
    const el = [...document.querySelectorAll("#u4-lab-host .lab-embed-item")].find((n) => n.querySelector(".lab-model"));
    if (el) el.setAttribute("data-sweep-root", "1");
    return el ? '[data-sweep-root="1"]' : null;
  }, item.id);
  if (!root) return { checked: false };
  await page
    .waitForFunction((r) => !!document.querySelector(`${r} .lab-model`)?.shadowRoot?.querySelector("[data-control]"), root, {
      timeout: 15000,
    })
    .catch(() => {});
  const goal = item.goal || {};
  const type = goalType(goal);
  let idx = 0;
  let value;
  if (type === "target") {
    const sols = targetSolutions(item.model, goal);
    idx = goal.free;
    value = settingsOf(item.model, goal.free).find((v) => !sols.includes(v) && v !== item.model.values[goal.free]);
  } else if (type === "match") {
    idx = Number(Object.keys(goal.match)[0]);
    value = settingsOf(item.model, idx).find((v) => v !== goal.match[idx] && v !== item.model.values[idx]);
  } else {
    idx = 1;
    value = settingsOf(item.model, 1).find((v) => v !== item.model.values[1]);
  }
  if (value === undefined) return { checked: false };
  await page.evaluate(
    ({ root, idx, value }) => {
      const input = document.querySelector(`${root} .lab-model`).shadowRoot.querySelector(`[data-control="${idx}"]`);
      input.value = String(value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    { root, idx, value },
  );
  const btn = page.locator(`${root} [data-check-lab]`);
  if (!(await btn.count())) return { checked: false };
  await btn.click().catch(() => {});
  await page.waitForTimeout(400);
  const feedback = (await page.locator(`${root} .item-fb`).innerText().catch(() => "")).trim();
  return { checked: true, feedback };
}

const { chromium } = await import("playwright");
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const rows = [];

async function visit(url, extra = async () => ({})) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(origin + url, { waitUntil: "load", timeout: 30000 });
    await settle(page);
    const more = await extra(page);
    await settle(page, 300);
    const seen = await page.evaluate(PROBE);
    const off = await ctx.newPage();
    const [path, hash = ""] = url.split("#");
    await off.goto(`${origin}${path}${path.includes("?") ? "&" : "?"}rive=off${hash ? `#${hash}` : ""}`, { waitUntil: "load", timeout: 30000 });
    await settle(off, 1200);
    if (more.reopen) await more.reopen(off);
    const offSeen = await off.evaluate(PROBE);
    await off.evaluate(() => localStorage.removeItem("rive:off")).catch(() => {});
    await off.close();
    return { seen, offSeen, errors, ...more };
  } finally {
    await ctx.close();
  }
}

const tasks = [];
for (const lab of labs) tasks.push(async () => {
  const r = await visit(`${lab.href}#investigate`);
  for (const lesson of lab.lessons.filter(want)) {
    const info = lessonInfo(lesson);
    rows.push({
      surface: "lab",
      lesson,
      url: lab.href,
      kindMode: `${lab.model}:${lab.mode}`,
      ...info,
      asset: r.seen?.asset || null,
      rive: r.seen?.rive || null,
      canvas: !!r.seen?.canvas,
      prompt: r.seen?.prompt || "",
      offRive: r.offSeen?.rive || null,
      topicMatch: topicMatch(r.seen?.asset, info),
    });
  }
  process.stdout.write(".");
});

for (const id of studioIds) {
  const bench = benchOf(id);
  for (const mode of ["practice", "challenge"]) tasks.push(async () => {
    const url = studioUrl(id, mode);
    const item = { id: bench.id || "lab-bench", ...bench };
    // the studio item id is assigned by the runtime; find the first lab item on the page instead
    const r = await visit(url, async (page) => {
      const first = await page.evaluate(() => {
        const rt = window.StudioRT?.api;
        if (rt?.sections) for (const sec of rt.sections) for (const it of sec.items) if (/^lab-/.test(it.id || "")) return it;
        const d = document.getElementById("u4-lab-data");
        return d ? JSON.parse(d.textContent).items.find((it) => it.model) : null;
      });
      if (!first) return { checked: false };
      const res = await wrongCheck(page, first);
      return {
        ...res,
        reopen: async (off) => {
          await wrongCheck(off, first).catch(() => {});
          await settle(off, 300);
        },
      };
    });
    const info = lessonInfo(id);
    rows.push({
      surface: `studio-${mode}`,
      lesson: id,
      url,
      kindMode: `${item.model?.kind}:${item.model?.mode}`,
      ...info,
      asset: r.seen?.asset || null,
      rive: r.seen?.rive || null,
      canvas: !!r.seen?.canvas,
      checked: !!r.checked,
      prompt: r.seen?.prompt || "",
      feedback: (r.feedback || "").slice(0, 240),
      offRive: r.offSeen?.rive || null,
      offFallbackVisible: r.offSeen ? r.offSeen.fallbackVisible : null,
      topicMatch: topicMatch(r.seen?.asset, info),
      errors: r.errors.slice(0, 3),
    });
    process.stdout.write(".");
  });
}

for (const id of homework) tasks.push(async () => {
  const url = `/lessons/${id}/homework`;
  const r = await visit(url, async (page) => {
    // open Try Together the way a family does, then the "See it move" card
    await page.locator('[data-tab="explore"]').first().click().catch(() => {});
    await page.waitForTimeout(800);
    await page.locator("#hw_motion summary").first().click().catch(() => {});
    await page.waitForTimeout(800);
    const motion = await page.evaluate(() => {
      const m = document.getElementById("hw_motion");
      return m ? { key: m.getAttribute("data-k"), hidden: m.hidden, figure: !!m.querySelector("svg") } : null;
    });
    const engineLoaded = await page.evaluate(() =>
      performance.getEntriesByType("resource").some((e) => e.name.includes("rive-math-engine")),
    );
    return { motion, engineLoaded };
  });
  const info = lessonInfo(id.replace(/-part\d$/, ""));
  rows.push({
    surface: "homework",
    lesson: id,
    url,
    kindMode: r.motion?.key || null,
    ...info,
    asset: r.seen?.asset || null,
    rive: r.seen?.rive || null,
    canvas: !!r.seen?.canvas,
    prompt: r.seen?.prompt || "",
    motionFigure: !!r.motion?.figure,
    engineLoaded: !!r.engineLoaded,
    offRive: r.offSeen?.rive || null,
    topicMatch: topicMatch(r.seen?.asset, info),
  });
  process.stdout.write(".");
});

const POOL = Number(arg("pool") || 6);
let next = 0;
await Promise.all(
  Array.from({ length: POOL }, async () => {
    while (next < tasks.length) {
      const t = tasks[next++];
      try {
        await t();
      } catch (e) {
        process.stdout.write("x");
        console.error(`\n${e.message.split("\n")[0]}`);
      }
    }
  }),
);
rows.sort((a, b) => a.surface.localeCompare(b.surface) || a.lesson.localeCompare(b.lesson, "en", { numeric: true }));
await browser.close();
server.close();
console.log("");

const by = (s) => rows.filter((r) => r.surface.startsWith(s));
const summary = {
  sweptAt: new Date().toISOString(),
  pages: rows.length,
  surfaces: Object.fromEntries(
    ["lab", "studio", "homework"].map((s) => {
      const list = by(s);
      return [
        s,
        {
          rows: list.length,
          mounted: list.filter((r) => r.asset).length,
          canvas: list.filter((r) => r.canvas).length,
          topicMatched: list.filter((r) => r.topicMatch === true).length,
          wrongTopic: list.filter((r) => r.topicMatch === false).length,
        },
      ];
    }),
  ),
};
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify({ summary, rows }, null, 2)}\n`);
console.log(JSON.stringify(summary, null, 2));
console.log(`wrote ${outFile}`);
if (!rows.length) {
  console.error("FAIL sweep:rive-coverage: observed zero pages");
  process.exit(1);
}
