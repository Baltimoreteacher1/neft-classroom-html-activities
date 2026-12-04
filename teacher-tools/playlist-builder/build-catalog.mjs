#!/usr/bin/env node
/**
 * Playlist Builder catalog generator (read-only on its sources). Writes catalog.json next to this file.
 *
 * Language-first catalog, no Grade 6 math / Reveal Math content:
 *   1. Practice sets: tools/lp/data/practice/<cluster>/<domain>.json (live on thelanguagepage.com).
 *      Grade 6-8 sets whose content area is Math are left out.
 *   2. Content + Language lessons for ELA, science and social studies: tools/lp/data/content/<area>/*.json.
 *      The math area is left out.
 *   3. Older ESOL / WIDA activity folders (eduwonderlab.com), minus redirect stubs, math tools and Noam/Hebrew pages.
 *
 * Item shape: { id, title, kind, href, site, skill?, grade? (band 2-3 | 4-5 | 6-8), gradeLevel?, minutes?, topic?, use?,
 *   summary?, levels? }
 *   site "lp" lives on thelanguagepage.com, "edu" on eduwonderlab.com; the page resolves href against that origin.
 *   levels is true when the set has items written for WIDA 1-2, 3-4 and 5 in that order.
 *
 * Run from anywhere:  node teacher-tools/playlist-builder/build-catalog.mjs
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..", "..");
const CLUSTERS = { "grades-2-3": "2-3", "grades-4-5": "4-5", "grades-6-8": "6-8" };
const SKILLS = ["listening", "reading", "speaking", "writing"];
const CONTENT_AREAS = ["ela", "science", "social-studies"];
const AREA_LABEL = { ela: "Language Arts", science: "Science", "social-studies": "Social Studies" };
/** Grade level of a content lesson -> the ACCESS cluster band the practice sets use. */
const bandOf = (grade) => (grade <= 3 ? "2-3" : grade <= 5 ? "4-5" : "6-8");

const readJson = (rel) => JSON.parse(readFileSync(join(REPO, rel), "utf8"));
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
const subdirs = (rel) =>
  existsSync(join(REPO, rel))
    ? readdirSync(join(REPO, rel), { withFileTypes: true })
        .filter((d) => d.isDirectory() && !/^[_.]/.test(d.name))
        .map((d) => d.name)
        .sort(natural)
    : [];

function practiceSets() {
  const items = [];
  for (const [cluster, grade] of Object.entries(CLUSTERS)) {
    for (const skill of SKILLS) {
      const file = `tools/lp/data/practice/${cluster}/${skill}.json`;
      if (!existsSync(join(REPO, file))) continue;
      for (const set of readJson(file).sets) {
        if (cluster === "grades-6-8" && set.contentArea === "Math") continue;
        items.push({
          id: `lp-${set.id}`,
          title: set.title,
          kind: "Practice set",
          href: `/practice/${cluster}/${skill}/${set.slug}/`,
          site: "lp",
          skill,
          grade,
          minutes: set.minutes,
          topic: set.contentArea,
          use: set.klu,
          summary: set.summary,
          levels: true,
        });
      }
    }
  }
  return items;
}

function contentLessons() {
  const items = [];
  for (const area of CONTENT_AREAS) {
    const dir = `tools/lp/data/content/${area}`;
    if (!existsSync(join(REPO, dir))) continue;
    for (const f of readdirSync(join(REPO, dir)).filter((n) => n.endsWith(".json")).sort(natural)) {
      const u = readJson(`${dir}/${f}`);
      items.push({
        id: `lp-content-${area}-${u.grade}-${u.slug}`,
        title: u.title,
        kind: "Content lesson",
        href: `/content/${area}/grade-${u.grade}/${u.slug}/`,
        site: "lp",
        grade: bandOf(Number(u.grade)),
        gradeLevel: `Grade ${u.grade}`,
        topic: AREA_LABEL[area],
        use: u.klu,
        summary: u.summary,
      });
    }
  }
  return items;
}

const SKIP_LEGACY = /^(moved|redirecting)|\bmath\b|noam|hebrew/i;
const LEGACY_TITLE_NOISE = /\s*[|·—-]\s*(Neft (Teacher|Hub)|Educational Publishing Suite).*$/i;

function legacyTitle(rel, fallback) {
  const path = join(REPO, rel, "index.html");
  const m = existsSync(path) && readFileSync(path, "utf8").match(/<title>([\s\S]*?)<\/title>/i);
  const raw = m ? m[1].replace(/&amp;/g, "&").replace(/&mdash;/g, "-").trim() : "";
  return raw.replace(LEGACY_TITLE_NOISE, "").trim() || fallback;
}

function legacyActivities() {
  const items = [];
  for (const [dir, prefix, kind] of [
    ["wida-access", "wida", "WIDA ACCESS activity"],
    ["esol-reading-writing", "esol", "ESOL activity"],
  ]) {
    for (const id of subdirs(dir)) {
      if (!existsSync(join(REPO, dir, id, "index.html"))) continue;
      const title = legacyTitle(`${dir}/${id}`, id.replace(/-/g, " "));
      if (SKIP_LEGACY.test(title) || SKIP_LEGACY.test(id)) continue;
      items.push({ id: `${prefix}-${id}`, title, kind, href: `/${dir}/${id}/`, site: "edu" });
    }
  }
  return items;
}

const items = [...practiceSets(), ...contentLessons(), ...legacyActivities()];
const ids = new Set(items.map((i) => i.id));
if (ids.size !== items.length) throw new Error("Duplicate catalog ids");
const catalog = { generatedAt: new Date().toISOString(), brand: "Neft Teacher", total: items.length, items };
writeFileSync(join(HERE, "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`catalog.json: ${items.length} items`);
