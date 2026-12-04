#!/usr/bin/env node
/**
 * lp-teacher-tools.test.mjs — the general teacher tools on thelanguagepage.com.
 *
 * Pins: (1) the catalog is the fixed list of general tools: no NeftOS, no classroom-ready group, no math tools, and
 * nothing that links off thelanguagepage.com; (2) only catalog tools are served on the lab host, every other
 * /teacher-tools/ path still goes to the legacy host (LAB_HOST_OPEN would make a served teacher page public);
 * (3) the Teacher Hub has the tab and the script that renders it; (4) the bridge script is added to served tools only.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { brandLabHtml, languagePageRoute, TOOL_BRIDGE_VERSION } from "./_lib/language-page.js";
import {
  LP_TOOL_SLUGS,
  TASK_STARTERS,
  TEACHER_TOOLS,
  TOOL_GROUPS,
  isLpToolPath,
} from "../access-teacher/tools-catalog.js";

let passed = 0;
const t = async (name, fn) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const at = (u) => languagePageRoute(new URL(u));

const EXCLUDED_TITLES = [
  "NeftOS Command Center",
  "Math Section",
  "ESOL Section",
  "Math Workbench",
  "Blood on the River",
];
const EXCLUDED_PATHS = [
  "/teacher-tools/neftos-command-center/",
  "/math/",
  "/esol/",
  "/curriculum/math-workbench/",
  "/blood-on-the-river/",
];

// Grade 6 math tools Joel asked to remove (2026-12-03): tied to Reveal Math lessons, MCAP/MSDE math standards, the
// Math Workbench or math practice evidence. They are not listed or served here.
const GRADE6_MATH_SLUGS = [
  "do-now-generator", "lesson-materials", "activity-guides", "class-board", "class-pulse", "growth-tracker",
  "data-studio", "standards-heatmap", "curriculum-dashboard", "workbench-impact", "mastery", "misconception-heatmap",
  "small-group-rotation", "tomorrow-groups", "evidence-groups", "intervention-radar", "insight-brief", "post-forms",
  "standards-shift-studio", "tiered-differentiation-builder", "sub-plans", "resource-finder", "family-engagement",
  "parent-updates", "gradebook", "family-connections", "canvas-console",
];

// The catalog, pinned: every tool is general (no subject-specific content) and served on thelanguagepage.com.
const CATALOG_SLUGS = [
  "lesson-plan-generator", "playlist-builder", "live-snapshot", "launch", "room-timer", "group-maker",
  "sentence-frames", "forecast-engine", "class-dashboard", "participation", "intervention-log", "plc-data-prep",
  "parent-contact-log", "unit-plan-builder",
];

// Tools that keep class or student records on another site. They are not offered on The Language Page.
const RECORD_KEEPING_SLUGS = ["study-pack", "response-grader", "class-roster", "learning-supports-manager"];

await t("the catalog is the fixed list of general tools", () => {
  assert.deepEqual(TEACHER_TOOLS.map((x) => x.slug).sort(), [...CATALOG_SLUGS].sort());
  assert.equal(new Set(TEACHER_TOOLS.map((x) => x.slug)).size, TEACHER_TOOLS.length, "duplicate slug");
  for (const slug of RECORD_KEEPING_SLUGS) assert.ok(!isLpToolPath(`/teacher-tools/${slug}/`), slug);
  for (const x of TEACHER_TOOLS) assert.equal(x.path, `/teacher-tools/${x.slug}/`, x.slug);
});

await t("the tab, the catalog and the bridge never name or link to another site", () => {
  const code = ["../access-teacher/tools-directory.js", "../access-teacher/tools-catalog.js", "../assets/lp-tool-bridge.js"]
    .map(read)
    .join("\n")
    .replace(/\/\/.*$/gm, "");
  assert.ok(!/eduwonderlab/i.test(code), "no eduwonderlab link or wording");
  assert.ok(!/\.home\b|\bhome:|EDU_ORIGIN|eduHref|toolHref/.test(code), "no per-tool home or origin switch");
});

await t("no listed tool is about math", () => {
  const listed = JSON.stringify(TEACHER_TOOLS) + JSON.stringify(TASK_STARTERS) + JSON.stringify(TOOL_GROUPS);
  assert.ok(!/\bmath(ematics)?\b|\bgrade 6\b|\breveal\b|\bmcap\b|\bmsde\b/i.test(listed));
});

await t("excluded tools never appear in the catalog, the routes or the tab", () => {
  for (const title of EXCLUDED_TITLES)
    assert.ok(!TEACHER_TOOLS.some((x) => x.title.includes(title)), title);
  for (const path of EXCLUDED_PATHS) {
    assert.ok(!TEACHER_TOOLS.some((x) => x.path === path), path);
    assert.ok(!isLpToolPath(path), path);
  }
  const tab = read("../access-teacher/tools-directory.js") + read("../access-teacher/tools-catalog.js");
  assert.ok(!/NeftOS Command Center|Browse classroom-ready/.test(tab.replace(/\/\/.*$/gm, "")));
});

await t("no Grade 6 math tool is listed or served", () => {
  for (const slug of GRADE6_MATH_SLUGS) {
    assert.ok(!TEACHER_TOOLS.some((x) => x.slug === slug), slug);
    assert.ok(!isLpToolPath(`/teacher-tools/${slug}/`), slug);
    const r = at(`https://thelanguagepage.com/teacher-tools/${slug}/`);
    assert.equal(r.kind === "serve", false, slug);
  }
});

await t("every tool has a known group and a blurb", () => {
  const groups = new Set(TOOL_GROUPS.map((g) => g.id));
  for (const x of TEACHER_TOOLS) {
    assert.ok(groups.has(x.group), x.slug);
    assert.ok(x.blurb.length > 20 && x.title.length > 3, x.slug);
  }
});

// Optional "import class data" buttons that call a teacher-key API. The API is not mounted on this host, so the
// button reports its own error and the tool keeps working with typed or pasted data. Any other API call in a
// served tool must be added here on purpose (and the route reviewed), never by accident.
const OPTIONAL_API = {
  "intervention-log": ["/api/progress/struggles"],
  "plc-data-prep": ["/api/progress/grades"],
  participation: ["/api/roster/get"],
};

/** Every shipped script and page in a tool folder (the tools are split into modules), without vendored code and tests. */
const toolSources = (slug) => {
  const dir = new URL(`../teacher-tools/${slug}/`, import.meta.url);
  const out = [];
  const walk = (d, rel = "") => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (e.name !== "vendor") walk(new URL(`${e.name}/`, d), `${rel}${e.name}/`);
      } else if (/\.(html|js|mjs)$/.test(e.name) && !/\.test\.mjs$/.test(e.name)) out.push(`${rel}${e.name}`);
    }
  };
  walk(dir);
  return out.map((f) => ({ f, text: readFileSync(new URL(f, dir), "utf8") }));
};

await t("every catalog tool folder exists, and its only server calls (in any of its files) are the listed optional imports", () => {
  for (const slug of LP_TOOL_SLUGS) {
    assert.ok(read(`../teacher-tools/${slug}/index.html`).length > 500, slug);
    for (const { f, text } of toolSources(slug)) {
      const calls = [...text.matchAll(/["'`](\/api\/[a-zA-Z0-9/_-]+)/g)].map((m) => m[1]);
      for (const call of calls) assert.ok((OPTIONAL_API[slug] || []).includes(call), `${slug}/${f} calls ${call}`);
    }
  }
});

await t("only catalog tools are served on the lab host; everything else still goes to the legacy host", () => {
  for (const slug of LP_TOOL_SLUGS) {
    assert.equal(at(`https://thelanguagepage.com/teacher-tools/${slug}/`).kind, "serve", slug);
    assert.equal(at(`https://thelanguagepage.com/teacher-tools/${slug}/app.js`).kind, "serve", slug);
  }
  assert.equal(at("https://thelanguagepage.com/teacher-tools/assets/Unit-Plan-Template.xlsx").kind, "serve");
  for (const path of [
    "/teacher-tools/",
    "/teacher-tools/neftos-command-center/",
    "/teacher-tools/owner-dashboard/",
    "/teacher-tools/canvas-grades/",
    "/teacher-tools/assets/eduwonderlab-canvas-deploy.plugin",
    "/teacher-tools/launch-evil/",
    "/teacher-tools/gradebook/",
    "/teacher-tools/intervention-radar/",
  ]) {
    const r = at(`https://thelanguagepage.com${path}`);
    assert.equal(r.kind, "redirect", path);
    assert.equal(r.location, `https://eduwonderlab.com${path}`, path);
  }
});

await t("the bridge is added to served tool pages only, once, and is version-stamped by content", () => {
  const page = "<html><head><title>x</title></head><body><main>hi</main></body></html>";
  const served = brandLabHtml(page, "/teacher-tools/launch/");
  assert.match(served, /<script type="module" src="\/assets\/lp-tool-bridge\.js\?v=[0-9a-f]{8}"><\/script>\s*<\/body>/);
  assert.equal(brandLabHtml(served, "/teacher-tools/launch/"), served, "added twice");
  assert.equal((served.match(/lp-tool-bridge/g) || []).length, 1);
  const hash = createHash("sha256").update(read("../assets/lp-tool-bridge.js")).digest("hex").slice(0, 8);
  assert.equal(TOOL_BRIDGE_VERSION, hash, "assets/lp-tool-bridge.js changed: update TOOL_BRIDGE_VERSION");
});

await t("the Teacher Hub has the Teacher tools tab next to My workspace, wired to the directory", () => {
  const index = read("../access-teacher/index.html");
  const ws = index.indexOf('id="tab-workspace"');
  const tools = index.indexOf('id="tab-tools"');
  assert.ok(ws > 0 && tools > ws, "tab order");
  assert.match(index, /id="view-tools"[^>]*role="tabpanel"/);
  assert.match(index, /import\("\/access-teacher\/tools-directory\.js"\)/);
  assert.match(read("../access-teacher/teacher-navigation.js"), /"workspace", "tools"\]/);
});

console.log(`lp-teacher-tools: ${passed} checks passed.`);
