#!/usr/bin/env node
// Gate for the Bridge City episodes (access-practice-lab/CITY-CONTENT.md).
//   node tools/validate-city-episodes.mjs                        every band; one that is on for everyone must be complete
//   node tools/validate-city-episodes.mjs --ready 4-5            hold a band to the complete standard before it is turned on
//   node tools/validate-city-episodes.mjs --band 4-5 --partial   one band while it is being written
// It breaks a good episode in every way it knows first, so a check that stopped working fails here.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BAND_MAP, PATH_BANDS, spoken } from "../access-practice-lab/src/bridge-city/model.js";
import { isEnabled } from "../shared/flags/index.js";
import { checkBand, checkEpisode } from "./city/check.mjs";
import { BREAKS, goodEpisode } from "./city/fixture.mjs";
import { assertNonEmpty } from "./lib/non-empty.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const city = join(root, "access-practice-lab/content/city");
const args = process.argv.slice(2);
const only = args.includes("--band") ? args[args.indexOf("--band") + 1] : "";
const ready = args.includes("--ready") ? args[args.indexOf("--ready") + 1] : "";
const partial = args.includes("--partial");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const MAX_DIST = 19000; // Joel 2026-12-17: "full permission to reduce the number of files overall (to keep it under 20,000 limit)"; 19,000 leaves headroom under the host limit

// 1. self-test
const road0 = { weeks: [{ n: 1, taskType: "Narrate", activities: ["a1"] }] };
const clean = checkEpisode(goodEpisode(), { road: road0 });
if (clean.length) fail(["self-test: the good episode is refused", ...clean]);
for (const [name, broke, want] of BREAKS) {
  const ep = goodEpisode();
  broke(ep);
  if (!checkEpisode(ep, { road: road0 }).some((m) => want.test(m)))
    fail([`self-test: does not catch ${name}`]);
}

// 2. the episodes
const road = json(join(root, "access-practice-lab/content/road.json"));
const errors = [];
let total = 0;
const bands = PATH_BANDS.filter((b) => !only || b === only);
for (const band of bands) {
  const eps = [];
  for (const season of [1, 2, 3]) {
    const dir = join(city, "episodes", band, String(season));
    for (const f of existsSync(dir)
      ? readdirSync(dir)
          .filter((x) => x.endsWith(".json"))
          .sort()
      : []) {
      const where = `${band}/${season}/${f}`;
      try {
        const ep = json(join(dir, f));
        if (
          ep.band !== band ||
          ep.season !== season ||
          String(ep.n).padStart(2, "0") !== f.slice(0, 2)
        )
          errors.push(`${where}: band, season or n does not match the file`);
        const draft = join(city, "road", `${band}.json`);
        const spine =
          band === "4-5" ? road["3-5"] : road[band] || (existsSync(draft) ? json(draft) : null);
        if (!spine) errors.push(`${where}: no Road spine for ${band}`);
        for (const m of checkEpisode(ep, { road: spine })) errors.push(`${where}: ${m}`);
        eps.push(ep);
      } catch (e) {
        errors.push(`${where}: ${e.message}`);
      }
    }
  }
  if (!eps.length && !only) continue; // a band that is not written yet is reported below, never passed
  total += eps.length;
  // On for everyone (or about to be): all 60 episodes, each one narrated in both languages.
  const full =
    !partial && (ready === band || isEnabled(BAND_MAP[band].flag, { env: "production" }));
  errors.push(...checkBand(band, eps, { full }));
  if (full) errors.push(...narration(band, eps));
  console.log(`  ${band}: ${eps.length} episodes${full ? ", complete and narrated" : ""}`);
}
const missing = bands.filter((b) => !existsSync(join(city, "episodes", b, "1", "01.json")));
assertNonEmpty(
  "Bridge City episodes",
  { length: total },
  "access-practice-lab/content/city/episodes/<band>/<season>/<nn>.json",
);

// 3. the file budget, when there is a build to count
const dist = join(root, "dist");
if (existsSync(dist) && !partial) {
  const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((d) =>
    d.isFile(),
  ).length;
  if (files > MAX_DIST)
    errors.push(`dist has ${files} files, over the Bridge City limit of ${MAX_DIST}`);
  else console.log(`  dist: ${files} of ${MAX_DIST} files`);
}
if (errors.length) fail(errors);
console.log(
  `PASS  ${total} Bridge City episodes${missing.length ? ` (not written yet: ${missing.join(", ")})` : ""}`,
);

function narration(band, eps) {
  const out = [];
  for (const season of [1, 2, 3]) {
    const list = eps.filter((e) => e.season === season);
    if (!list.length) continue;
    const file = join(city, "audio", `${band}-s${season}.json`);
    if (!existsSync(file)) {
      out.push(`${band} season ${season}: no narration`);
      continue;
    }
    const marks = json(file);
    for (const ep of list)
      for (const [i, lang] of ["en", "es"].entries()) {
        const a = marks[ep.id]?.[lang];
        const f = a && join(city, "audio", a.f);
        if (!a?.b || !existsSync(f) || a.b[1] - a.b[0] < 2000 || statSync(f).size < a.b[1]) {
          out.push(`${band} ${ep.id}: no ${lang} narration file`);
          continue;
        }
        for (const s of spoken(ep)) {
          if (s.only && s.only !== lang) continue;
          const m = a.m[s.key];
          if (!m || m[1] <= m[0] || m[2] !== hash(s.text[i]))
            out.push(
              `${band} ${ep.id}: the ${lang} narration of "${s.key}" is missing or out of date`,
            );
        }
      }
  }
  return out;
}
/** Same 32-bit hash as tools/city/narrate.py, so edited text without a new recording fails. */
function hash(s) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h;
}
function fail(list) {
  for (const m of list.slice(0, 80)) console.error(`FAIL  ${m}`);
  if (list.length > 80) console.error(`… and ${list.length - 80} more`);
  process.exit(1);
}
