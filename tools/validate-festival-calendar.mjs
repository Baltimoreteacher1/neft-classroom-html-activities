#!/usr/bin/env node
// Gate for the Bridge City festival calendar and the "remember me?" content (milestone G5).
//   node tools/validate-festival-calendar.mjs
// F4: greetings are authored content. A greeting reaches the wall only with status "sourced", a source that has a title, a URL
// and a quote, and a review note that names that source. Anything else must say "needs-native-review" and stays hidden.
// It breaks a good calendar in every way it knows first, so a check that stopped working fails here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  activeOn,
  isShippable,
  nextOn,
  startIn,
  wallOf,
  withheldOf,
} from "../access-practice-lab/src/bridge-city/festivals.js";
import { PATH_BANDS } from "../access-practice-lab/src/bridge-city/model.js";
import { PROPS } from "../access-practice-lab/src/bridge-city/names.js";
import { checkEpisode } from "./city/check.mjs";
import { assertNonEmpty } from "./lib/non-empty.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = join(root, "access-practice-lab/content/city");
const json = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));

const isPair = (p) =>
  Array.isArray(p) && p.length === 2 && p.every((s) => typeof s === "string" && s.trim());
const digits = (s) => (String(s).match(/\d+/g) || []).sort().join(",");
const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** True when a #rrggbb color is violet, purple or indigo (hue 255-320 degrees with real saturation). */
function purple(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d || d / max < 0.15) return false;
  const h = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return (h + 360) % 360 >= 255 && (h + 360) % 360 <= 320;
}

/** Every rule for the calendar. Returns a list of problems. */
export function checkCalendar(cal, episodes) {
  const bad = [];
  const say = (m) => bad.push(m);
  const pair = (p, where) => {
    if (!isPair(p)) return say(`${where}: needs ["English", "Español"]`);
    if (digits(p[0]) !== digits(p[1]))
      say(`${where}: the numbers differ between English and Spanish`);
  };
  const ids = new Set();
  for (const f of cal.festivals || []) {
    const at = `festival ${f.id}`;
    if (!/^[a-z][a-z-]+$/.test(f.id || "") || ids.has(f.id))
      say(`${at}: id is missing or repeated`);
    ids.add(f.id);
    pair(f.name, `${at} name`);
    pair(f.about, `${at} about`);
    if (!f.review || f.review.length < 30) say(`${at}: needs a written review note`);
    if (!Array.isArray(f.sources) || !f.sources.length) say(`${at}: needs a cited source`);
    for (const s of f.sources || [])
      if (!s.title || !/^https:\/\//.test(s.url || "") || !s.quote || !ISO.test(s.checked || ""))
        say(`${at}: a source needs a title, an https URL, a quote and the day it was checked`);
    // dates: a documented rule or an authored table, covering this and the next school year
    const r = f.rule || {};
    if (!["fixed", "nth", "table"].includes(r.kind)) say(`${at}: rule kind "${r.kind}"`);
    if (r.kind === "table")
      for (const [y, d] of Object.entries(r.years || {}))
        if (!ISO.test(d) || !d.startsWith(y)) say(`${at}: table row ${y} is not a date in ${y}`);
    for (const day of ["2026-12-17", "2027-12-17"])
      if (!startIn(f, Number(day.slice(0, 4))) && !startIn(f, Number(day.slice(0, 4)) + 1))
        say(`${at}: no date after ${day}`);
    if (!(f.days >= 1 && f.days <= 8)) say(`${at}: days`);
    // decoration: art-kit props only, no purple
    const props = f.decor?.props || [];
    if (props.length < 2 || props.length > 4 || props.some((p) => !PROPS.includes(p)))
      say(`${at}: decoration needs 2-4 props from the art kit`);
    const bunting = f.decor?.bunting || [];
    if (bunting.length < 2 || bunting.some((c) => !/^#[0-9a-f]{6}$/i.test(c) || purple(c)))
      say(`${at}: bunting colors must be hex and never purple, violet or indigo`);
    // greetings (F4)
    for (const g of f.greetings || []) {
      const w = `${at} greeting "${g.text}"`;
      if (!g.text || !g.lang) say(`${w}: needs text and a language code`);
      pair(g.meaning, `${w} meaning`);
      if (g.status === "sourced") {
        if (!isShippable(g))
          say(`${w}: sourced, but missing a source quote or a review note that names the source`);
        if (!/^https:\/\//.test(g.source?.url || "") || !ISO.test(g.source?.checked || ""))
          say(`${w}: the source needs an https URL and a check date`);
      } else if (g.status !== "needs-native-review") say(`${w}: status "${g.status}"`);
      else if (isShippable(g)) say(`${w}: needs-native-review must not look shippable`);
    }
    for (const g of wallOf(f))
      if (!isShippable(g)) say(`${w2(f, g)}: on the wall without a source`);
    const ep = episodes.festivals?.[f.id];
    if (!ep) say(`${at}: no episode`);
    else
      for (const m of checkEpisode({ season: 1, n: 1, week: 1, ...ep }, { standalone: true }))
        say(`${at} episode: ${m}`);
  }
  return bad;
}
const w2 = (f, g) => `festival ${f.id} greeting "${g.text}"`;

export function checkRemember(rem) {
  const bad = [];
  for (const band of PATH_BANDS.slice(1)) {
    const ep = rem.episodes?.[band];
    if (!ep || ep.band !== band) bad.push(`remember ${band}: no episode`);
    else
      for (const m of checkEpisode({ season: 1, n: 1, week: 1, ...ep }, { standalone: true }))
        bad.push(`remember ${band}: ${m}`);
  }
  for (const band of PATH_BANDS)
    if (!isPair(rem.cast?.bands?.[band]?.job) || !isPair(rem.cast?.bands?.[band]?.age))
      bad.push(`cast: band ${band} needs an age and a job`);
  for (const who of ["amara", "mateo", "linh", "yusuf", "nia"]) {
    const f = rem.cast?.friends?.[who];
    if (!f || !isPair(f.trait) || !isPair(f.k1))
      bad.push(`cast: ${who} needs a trait and a first-story line`);
  }
  return bad;
}

// 1. self-test: break a good calendar in every way we know
const calendar = json("festivals.json");
const episodes = { festivals: json("festival-episodes.json") };
const remember = json("remember.json");
const clone = () => JSON.parse(JSON.stringify(calendar));
const first = (c) => c.festivals.find((f) => f.greetings.some(isShippable));
const BREAKS = [
  [
    "a greeting with no source",
    (c) => delete first(c).greetings.find(isShippable).source,
    /missing a source quote/,
  ],
  [
    "a review note that does not name the source",
    (c) => (first(c).greetings.find(isShippable).review = "Looks fine to me, checked it myself"),
    /missing a source quote/,
  ],
  [
    "an unknown status",
    (c) => (first(c).greetings[0].status = "probably-fine"),
    /status "probably-fine"/,
  ],
  ["a festival with no source", (c) => (c.festivals[0].sources = []), /needs a cited source/],
  ["a festival with no review note", (c) => (c.festivals[0].review = ""), /written review note/],
  ["a purple bunting color", (c) => (c.festivals[0].decor.bunting[0] = "#6B3FA0"), /never purple/],
  ["an English-only about", (c) => (c.festivals[0].about = ["Only English"]), /needs \["English"/],
  [
    "a table that stops too soon",
    (c) => (c.festivals.find((f) => f.rule.kind === "table").rule.years = { 2026: "2026-03-20" }),
    /no date after/,
  ],
];
const clean = checkCalendar(calendar, episodes);
if (clean.length) fail(["self-test: the real calendar is refused", ...clean]);
for (const [name, broke, want] of BREAKS) {
  const c = clone();
  broke(c);
  if (!checkCalendar(c, episodes).some((m) => want.test(m)))
    fail([`self-test: does not catch ${name}`]);
}
// a withheld greeting must never reach the wall
const held = clone();
const target = first(held);
target.greetings.push({
  text: "x",
  lang: "xx",
  meaning: ["a", "a"],
  status: "needs-native-review",
  review: "n",
});
if (wallOf(target).some((g) => g.text === "x"))
  fail(["self-test: a needs-native-review greeting reached the wall"]);

// 2. the real content
const errors = [...clean, ...checkRemember(remember)];
const total = calendar.festivals.length;
assertNonEmpty("festivals", { length: total }, "access-practice-lab/content/city/festivals.json");
assertNonEmpty(
  "shipped greetings",
  { length: calendar.festivals.flatMap(wallOf).length },
  "sourced greetings",
);
// every festival must show up on some day of the next two years, and the rule must give the date it names
for (const f of calendar.festivals) {
  const start = nextOn({ festivals: [f] }, "2026-12-17")?.start;
  if (!start || activeOn({ festivals: [f] }, start).length !== 1)
    errors.push(`festival ${f.id}: not active on its own start day`);
}
if (errors.length) fail(errors);
const held2 = withheldOf(calendar);
console.log(
  `PASS  ${total} festivals, ${calendar.festivals.flatMap(wallOf).length} greetings on the wall, ${held2.length} withheld (${held2.map((h) => `${h.festival}:${h.text}`).join(", ")})`,
);

function fail(list) {
  for (const m of list.slice(0, 60)) console.error(`FAIL  ${m}`);
  process.exit(1);
}
