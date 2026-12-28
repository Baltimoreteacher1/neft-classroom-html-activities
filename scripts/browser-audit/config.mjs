import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export const reportDir =
  process.env.AUDIT_REPORT_DIR || join(homedir(), "reports", "browser-audit");

export const sites = {
  eduwonderlab: { origin: "https://eduwonderlab.com", repo: resolve(".") },
  languagepage: {
    origin: "https://thelanguagepage.com",
    repo: join(homedir(), "thelanguagepage"),
  },
};

// Requests a render must never send: they can write production rows.
export const blockedInRender = ["*/api/*", "*telemetry*", "*/cdn-cgi/*"];

/** Public route for a built or authored HTML file path. */
export function routeForFile(file) {
  return `/${file.replace(/(^|\/)index\.html$/, "$1")}`;
}

function curriculumSeeds(repo) {
  const manifest = JSON.parse(readFileSync(join(repo, "data/curriculum-manifest.json"), "utf8"));
  const seeds = [{ path: "/curriculum/", type: "hub" }];
  for (const u of manifest.units) {
    for (const [type, path] of Object.entries(u.capstones || {})) {
      if (path) seeds.push({ path, type, unit: u.number });
    }
  }
  for (const l of manifest.lessons) {
    for (const [type, r] of Object.entries(l.resources || {})) {
      if (r.applicable && r.path) seeds.push({ path: r.path, type, unit: l.unit, lesson: l.id });
    }
  }
  return seeds;
}

// The Language Page publishes dist/. Every built page is a seed, so pages that
// nothing links to are still checked. Without a build the crawl starts at "/".
function builtSeeds(repo) {
  const dist = join(repo, "dist");
  const seeds = [{ path: "/", type: "home" }];
  if (!existsSync(dist)) return seeds;
  for (const file of readdirSync(dist, { recursive: true })) {
    if (file.endsWith(".html") && file !== "404.html") {
      seeds.push({ path: routeForFile(file), type: "built", optional: true });
    }
  }
  return seeds;
}

export function seedsFor(site, repo) {
  return site === "eduwonderlab" ? curriculumSeeds(repo) : builtSeeds(repo);
}
