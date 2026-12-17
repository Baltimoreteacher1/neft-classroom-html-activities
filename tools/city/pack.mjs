#!/usr/bin/env node
// Packs each written season of Bridge City into one file for the site: content/city/packs/<band>-s<season>.json, with the
// narration times beside each episode. The page reads only the packs; the authored episodes stay out of dist.
//   node tools/city/pack.mjs            write the packs
//   node tools/city/pack.mjs --check    fail when a pack is out of date
//   node tools/city/pack.mjs --spoken 4-5 1    print what narrate.py has to read aloud
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PATH_BANDS, spoken } from "../../access-practice-lab/src/bridge-city/model.js";

const city = fileURLToPath(new URL("../../access-practice-lab/content/city", import.meta.url));
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const episodes = (band, season) => {
  const dir = join(city, "episodes", band, String(season));
  return existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .map((f) => read(join(dir, f)))
    : [];
};
const args = process.argv.slice(2);
if (args[0] === "--spoken") {
  // Synchronous: a piped stdout holds 64 KB, and exiting before the rest is flushed cut the 6-8 list short.
  writeFileSync(
    1,
    JSON.stringify(
      episodes(args[1], args[2]).map((ep) => ({ id: ep.id, band: ep.band, spoken: spoken(ep) })),
    ),
  );
  process.exit(0);
}
const check = args.includes("--check");
const audio = join(city, "audio");
const clips = join(homedir(), ".cache/lp-bridge-city-clips");
if (!check && existsSync(clips)) joinClips();
mkdirSync(join(city, "packs"), { recursive: true });
let stale = 0;
const index = {};
const put = (file, data) => {
  const text = `${JSON.stringify(data)}\n`;
  const path = join(city, "packs", file);
  if (existsSync(path) && readFileSync(path, "utf8") === text) return;
  stale++;
  if (check)
    console.error(`FAIL  content/city/packs/${file} is out of date: node tools/city/pack.mjs`);
  else writeFileSync(path, text);
};
for (const band of PATH_BANDS) {
  index[band] = {};
  for (const season of [1, 2, 3]) {
    const eps = episodes(band, season);
    if (!eps.length) continue;
    const marksFile = join(city, "audio", `${band}-s${season}.json`);
    const marks = existsSync(marksFile) ? read(marksFile) : {};
    const voice = (id) => {
      const a = marks[id];
      if (!a) return undefined;
      return Object.fromEntries(
        Object.entries(a).map(([lang, v]) => [
          lang,
          {
            f: v.f,
            b: v.b,
            m: Object.fromEntries(Object.entries(v.m).map(([k, [s, e]]) => [k, [s, e]])),
          },
        ]),
      );
    };
    put(`${band}-s${season}.json`, {
      band,
      season,
      episodes: eps.map((ep) => ({ ...ep, audio: voice(ep.id) })),
    });
    // Enough to draw the Path, the week list and a learner's items without opening a season.
    for (const ep of eps)
      index[band][ep.id] = [ep.title[0], ep.title[1], ep.domain, ep.klu, ep.item, ep.activity];
  }
}
put("index.json", index);
if (check && stale) process.exit(1);
console.log(check ? "PASS  Bridge City packs are up to date" : `packs: ${stale} written`);

/**
 * Narration ships as one file a week and language, not one an episode: 96 files instead of 480 (Pages has a file limit).
 * The clips are constant-bitrate MP3 with no header, so an episode is a plain byte range of its week: `b: [from, to]`.
 * A clip that is not on this machine is cut from the week file already shipped.
 */
function joinClips() {
  mkdirSync(audio, { recursive: true });
  for (const band of PATH_BANDS)
    for (const season of [1, 2, 3]) {
      const load = (dir) => {
        const f = join(dir, `${band}-s${season}.json`);
        return existsSync(f) ? read(f) : {};
      };
      const now = load(clips);
      const old = load(audio);
      const files = {};
      const out = {};
      for (const id of [...new Set([...Object.keys(old), ...Object.keys(now)])].sort())
        for (const lang of ["en", "es"]) {
          const clip = now[id]?.[lang];
          const was = old[id]?.[lang];
          const fresh = clip && existsSync(join(clips, clip.f));
          if (!fresh && !was) continue;
          const bytes = fresh
            ? readFileSync(join(clips, clip.f))
            : readFileSync(join(audio, was.f)).subarray(...was.b);
          const week = Math.ceil(((season - 1) * 20 + Number(id.slice(-2))) / 5);
          const f = `${band}-w${String(week).padStart(2, "0")}-${lang}.mp3`;
          files[f] ||= [];
          const from = files[f].reduce((n, b) => n + b.length, 0);
          files[f].push(bytes);
          out[id] ||= {};
          out[id][lang] = { f, b: [from, from + bytes.length], m: (fresh ? clip : was).m };
        }
      for (const [f, parts] of Object.entries(files))
        writeFileSync(join(audio, f), Buffer.concat(parts));
      if (Object.keys(out).length)
        writeFileSync(join(audio, `${band}-s${season}.json`), `${JSON.stringify(out)}\n`);
    }
}
