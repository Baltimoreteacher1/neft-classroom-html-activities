#!/usr/bin/env node
// Gate for Bridge City hidden words (access-practice-lab/content/city/hidden-words.json, src/bridge-city/hidden-ui.js).
//   node tools/validate-hidden-words.mjs                    check the words, the side stories, the hosts and the proof below
//   node tools/validate-hidden-words.mjs --update-baseline  rewrite tools/city/hidden-words-baseline.json (only when a host activity was changed on purpose)
// The word hunt is decoration beside an activity. This gate proves it stayed that way: the JSON of every host activity hashes
// to the committed baseline, and the layer's code never loads an activity's content. It breaks good data in every way it knows
// first, so a check that stopped working fails here, and an empty sweep fails.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PATH_BANDS } from "../access-practice-lab/src/bridge-city/model.js";
import { CAST, PLACES, POSES, PROPS, TIMES } from "../access-practice-lab/src/bridge-city/names.js";
import { assertNonEmpty } from "./lib/non-empty.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const lab = join(root, "access-practice-lab");
const BASELINE = join(root, "tools/city/hidden-words-baseline.json");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const update = process.argv.includes("--update-baseline");

/** The same JSON always gives the same text: keys sorted at every level. */
const canon = (v) =>
  Array.isArray(v)
    ? `[${v.map(canon).join(",")}]`
    : v && typeof v === "object"
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${canon(v[k])}`)
          .join(",")}}`
      : JSON.stringify(v);
export const hashOf = (obj) => createHash("sha256").update(canon(obj)).digest("hex");

/** Every activity object (anything with a string `id` and a `type`) in the content folders, by id. */
function activities() {
  const found = new Map();
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      if (typeof v.id === "string" && typeof v.type === "string" && !found.has(v.id))
        found.set(v.id, v);
      Object.values(v).forEach(walk);
    }
  };
  for (const dir of ["gK", "g1", "g2-3", "g3-5", "g6-8"])
    for (const f of readdirSync(join(lab, "content", dir)).filter((x) => x.endsWith(".json")))
      walk(json(join(lab, "content", dir, f)));
  return found;
}
/** { band: { week: Set of activity ids } } from the episodes themselves. */
function episodeActivities() {
  const out = {};
  for (const band of PATH_BANDS) {
    out[band] = {};
    for (const season of [1, 2, 3]) {
      const dir = join(lab, "content/city/episodes", band, String(season));
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
        const ep = json(join(dir, f));
        (out[band][ep.week] ||= new Set()).add(ep.activity);
      }
    }
  }
  return out;
}

const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const pair = (p) =>
  Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === "string" && x.trim());
const has = (text, w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, "iu").test(text);

/** Every problem with the data, as plain sentences. */
export function check(data, hostsByWeek, known = null) {
  const out = [];
  const bad = (m) => out.push(m);
  if (!Array.isArray(data.weeks) || data.weeks.length !== 12) return ["there must be 12 weeks"];
  data.weeks.forEach((w, i) => {
    const at = `week ${w.n}`;
    if (w.n !== i + 1) bad(`${at}: weeks must run 1 to 12 in order`);
    if (!Array.isArray(w.words) || w.words.length < 3 || w.words.length > 5)
      bad(`${at}: three to five words`);
    const props = (w.words || []).map((x) => x.prop);
    if (new Set(props).size !== props.length) bad(`${at}: a picture is used twice`);
    for (const x of w.words || []) {
      if (!PROPS.includes(x.prop)) bad(`${at}: "${x.prop}" is not a picture in names.js`);
      if (!pair(x.w) || !pair(x.clue))
        bad(`${at}: ${x.prop} needs w and clue in English and Spanish`);
      else {
        if (has(x.clue[0], x.w[0]) || has(x.clue[1], x.w[1]))
          bad(`${at}: the clue for ${x.prop} says the word`);
        if (x.w[0] !== x.prop) bad(`${at}: the English word of ${x.prop} must be its picture name`);
      }
    }
    const side = w.side;
    if (
      !side ||
      !pair(side.title) ||
      !Array.isArray(side.panels) ||
      side.panels.length < 3 ||
      side.panels.length > 4
    )
      bad(`${at}: a side story needs a title pair and 3 or 4 panels`);
    for (const [j, p] of (side?.panels || []).entries()) {
      const pa = `${at} panel ${j + 1}`;
      if (!PLACES.includes(p.at) || !TIMES.includes(p.time))
        bad(`${pa}: place or time is not in names.js`);
      if (
        !Array.isArray(p.cast) ||
        p.cast.length < 1 ||
        p.cast.length > 3 ||
        p.cast.some(([c, pose]) => !CAST.includes(c) || !POSES.includes(pose))
      )
        bad(`${pa}: cast is wrong`);
      if ((p.props || []).length > 3 || (p.props || []).some((x) => !PROPS.includes(x)))
        bad(`${pa}: props are wrong`);
      if (!pair(p.t) || !pair(p.alt)) bad(`${pa}: t and alt need English and Spanish`);
      else if (words(p.t[0]) > 14 || words(p.alt[0]) > 22) bad(`${pa}: too long for Grades K-1`);
      if (
        p.say &&
        (p.say.length !== 3 || !p.cast.some(([c]) => c === p.say[0]) || words(p.say[1]) > 10)
      )
        bad(`${pa}: say must be [speaker in the cast, English, Spanish]`);
    }
  });
  for (const band of PATH_BANDS)
    for (const w of data.weeks) {
      const h = data.hosts?.[band]?.[w.n];
      const want = (w.words || [])
        .map((x) => x.prop)
        .sort()
        .join();
      if (!h || Object.keys(h).sort().join() !== want)
        bad(`${band} week ${w.n}: hosts must name exactly the week's words`);
      else
        for (const [prop, id] of Object.entries(h)) {
          if (!hostsByWeek[band]?.[w.n]?.has(id))
            bad(
              `${band} week ${w.n}: ${prop} sits beside ${id}, which is not an activity of that week's episodes`,
            );
          if (known && !known.has(id))
            bad(`${band} week ${w.n}: ${id} is not an activity in the content`);
        }
    }
  return out;
}

/** Hosts whose JSON differs from the baseline, or are missing from it, or are in it without being a host. */
export function drift(data, acts, baseline) {
  const ids = new Set(
    Object.values(data.hosts).flatMap((b) => Object.values(b).flatMap((w) => Object.values(w))),
  );
  const out = [];
  for (const id of ids) {
    if (!acts.has(id)) out.push(`${id}: not found in the content`);
    else if (!baseline.hosts?.[id]) out.push(`${id}: missing from the baseline`);
    else if (baseline.hosts[id] !== hashOf(acts.get(id)))
      out.push(`${id}: the activity's JSON changed (a word hunt must never change an activity)`);
  }
  for (const id of Object.keys(baseline.hosts || {}))
    if (!ids.has(id)) out.push(`${id}: in the baseline but not a host any more`);
  return out;
}

const failures = [];
const fail = (list) => failures.push(...list);
const data = json(join(lab, "content/city/hidden-words.json"));
const eps = episodeActivities();
const acts = activities();
assertNonEmpty(
  "episode activities",
  Object.values(eps).flatMap((b) => Object.values(b)),
  "content/city/episodes",
);
assertNonEmpty("activity objects", [...acts.keys()], "content/{gK,g1,g2-3,g3-5,g6-8}", 500);
assertNonEmpty("hidden-word weeks", data.weeks, "content/city/hidden-words.json", 12);

// 1. self-test: good data passes, and every break is caught
const good = () => structuredClone(data);
if (check(good(), eps, new Set(acts.keys())).length)
  fail([
    "self-test: the committed data is refused by the checks it is held to",
    ...check(good(), eps, new Set(acts.keys())),
  ]);
const BREAKS = [
  ["two words in a week", (d) => d.weeks[0].words.splice(2), /three to five/],
  ["a picture that does not exist", (d) => (d.weeks[1].words[0].prop = "unicorn"), /not a picture/],
  [
    "a clue that says the word",
    (d) => (d.weeks[2].words[0].clue[0] = "It is a boat."),
    /says the word/,
  ],
  [
    "a missing Spanish clue",
    (d) => (d.weeks[3].words[0].clue = ["Only English."]),
    /English and Spanish/,
  ],
  [
    "a side story with a made-up place",
    (d) => (d.weeks[4].side.panels[0].at = "moon"),
    /place or time/,
  ],
  [
    "a speaker who is not in the cast",
    (d) => (d.weeks[5].side.panels[0].say = ["okafor", "Hi.", "Hola."]),
    /say must be/,
  ],
  [
    "a host outside the week",
    (d) => (d.hosts["4-5"][1].umbrella = "g35-w-a-not-this-week"),
    /not an activity of that week/,
  ],
  ["a missing host", (d) => delete d.hosts["2-3"][3].boat, /hosts must name exactly/],
  ["a side story with 2 panels", (d) => d.weeks[7].side.panels.splice(2), /3 or 4 panels/],
];
for (const [name, brk, want] of BREAKS) {
  const d = good();
  brk(d);
  if (!check(d, eps, new Set(acts.keys())).some((m) => want.test(m)))
    fail([`self-test: does not catch ${name}`]);
}

// 2. the real data
fail(check(data, eps, new Set(acts.keys())));

// 3. no activity JSON changed: the hash of every host activity against the committed baseline
const hashes = Object.fromEntries(
  [
    ...new Set(
      Object.values(data.hosts).flatMap((b) => Object.values(b).flatMap((w) => Object.values(w))),
    ),
  ]
    .sort()
    .map((id) => [id, acts.has(id) ? hashOf(acts.get(id)) : ""]),
);
if (update) {
  writeFileSync(
    BASELINE,
    `${JSON.stringify({ $comment: "SHA-256 of each host activity's canonical JSON (tools/validate-hidden-words.mjs). The word hunt must never change an activity. Rewrite only with --update-baseline when a host activity was changed on purpose.", hosts: hashes }, null, 1)}\n`,
  );
  console.log(`validate-hidden-words: baseline rewritten (${Object.keys(hashes).length} hosts)`);
  process.exit(0);
}
const baseline = json(BASELINE);
assertNonEmpty(
  "baseline hosts",
  Object.keys(baseline.hosts || {}),
  "tools/city/hidden-words-baseline.json",
  20,
);
const mutated = new Map(acts);
const host0 = Object.keys(hashes)[0];
mutated.set(host0, { ...acts.get(host0), prompt: "changed" });
if (!drift(data, mutated, baseline).some((m) => /changed/.test(m)))
  fail(["self-test: a changed host activity is not noticed"]);
fail(drift(data, acts, baseline));

// 4. the layer's code never loads, writes or sends activity content
for (const f of ["hidden-ui.js", "first-visit.js", "moments.js"]) {
  const src = readFileSync(join(lab, "src/bridge-city", f), "utf8");
  for (const [re, what] of [
    [/\b(loadDomain|findActivity|loadShared)\b/, "loads activity content"],
    [/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/, "makes a request"],
    [/content\/g(K|1|2-3|3-5|6-8)\b/, "names an activity content file"],
  ])
    if (re.test(src)) failures.push(`${f}: ${what}`);
}
const probe = "const x = loadDomain(1); fetch('/a');";
if (!/\b(loadDomain|findActivity|loadShared)\b/.test(probe) || !/\bfetch\s*\(/.test(probe))
  failures.push("self-test: the code checks do not match");

if (failures.length) {
  console.error(`validate-hidden-words: ${failures.length} problem(s)\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(
  `validate-hidden-words: ok (${data.weeks.length} weeks, ${data.weeks.reduce((n, w) => n + w.words.length, 0)} words, ${Object.keys(hashes).length} host activities unchanged, ${BREAKS.length} breaks caught)`,
);
