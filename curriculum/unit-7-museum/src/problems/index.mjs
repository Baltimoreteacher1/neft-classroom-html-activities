// Everything the museum asks, by gallery: practice order, signature challenges, hidden finds, vault locks
// and the Daily Request. Each call is a pure function of its seed.
import { q } from "../math/rational.mjs";
import { rng } from "../math/rng.mjs";
import { GALLERIES } from "../data/museum.mjs";
import { dot, m, plane, pt, ptTraps, samePt, A } from "./kit.mjs";
import l1 from "./l1.mjs";
import l2 from "./l2.mjs";
import l3 from "./l3.mjs";
import l4 from "./l4.mjs";
import l5, { pointTraps } from "./l5.mjs";
import l6 from "./l6.mjs";
import l7, { wingPlan } from "./l7.mjs";
import l8 from "./l8.mjs";
import l9 from "./l9.mjs";

export const LESSONS = { "7-1": l1, "7-2": l2, "7-3": l3, "7-4": l4, "7-5": l5, "7-6": l6, "7-7": l7, "7-8": l8, "7-9": l9 };
const STORY_EVERY = 4;

export function makeItem(lesson, gen, level, seed) {
  return { id: `${lesson}/${gen}/${seed}`, ...LESSONS[lesson][gen](rng(`${lesson}/${gen}/${level}/${seed}`), level) };
}

/** The generator for practice item `n`: a seeded rotation, so no two neighbours share a problem type. */
export function practiceGen(lesson, seed, n) {
  const names = Object.keys(LESSONS[lesson]);
  return rng(`order/${seed}/${lesson}`).shuffle(names)[n % names.length];
}

/** Practice item `n` for a gallery. `retry` names the generator to repeat with fresh numbers after a miss. */
export function practiceItem(lesson, seed, n, { level = 2, retry = null, stories = [] } = {}) {
  if (!retry && stories.length && n % STORY_EVERY === STORY_EVERY - 1) {
    const s = stories[(Math.floor(n / STORY_EVERY) + (rng(seed).int(0, 6))) % stories.length];
    return { ...s, id: `${lesson}/story/${s.story}` };
  }
  const gen = retry && LESSONS[lesson][retry] ? retry : practiceGen(lesson, seed, n);
  return makeItem(lesson, gen, level, `${seed}-${n}`);
}

// Five-star figures with half-unit coordinates, one in each region of the sky.
const FIGURES = [
  { id: "ship", stars: [[-8, 2], [-5, -3], [4, -3], [7, 2], [-1, 7]] },
  { id: "kite", stars: [[0, 9], [5, 3], [0, -7], [-5, 3], [3, -8]] },
  { id: "crown", stars: [[-7, -4], [-8, 5], [-1, 1], [6, 5], [7, -5]] },
];
function constellation(seed) {
  const r = rng(`sky/${seed}`);
  const fig = r.pick(FIGURES);
  const mirror = r.pick([-1, 1]);
  const stars = fig.stars.map(([x, y]) => [q(mirror * x, 2), q(y, 2)]);
  return stars.map((p, i) => {
    const before = stars.slice(0, i);
    const base = (points) => plane(5, { snap: q(1, 2), points: points.map((s) => dot(s, "star")), segs: points.slice(1).map((s, k) => ({ a: points[k], b: s, kind: "sky" })) });
    const round = [...before, p];
    const full = base(round);
    if (i === stars.length - 1) full.segs.push({ a: p, b: stars[0], kind: "sky" });
    return {
      id: `7-5/star/${seed}/${i}`, lesson: "7-5", gen: "star", level: 2, type: "plot", fallback: "check", prompt: m("l5.star", { n: i + 1, p: pt(p) }), help: m("l5.plot.help"), answer: p,
      traps: p[0][0] && p[1][0] ? pointTraps(p) : ptTraps(p, [[[p[1], p[0]], "axis-mix"]]), why: m("l5.star.why"), show: base(before), reveal: full, verify: samePt(A(p[0]), A(p[1]), p),
    };
  });
}

const CHALLENGES = {
  "7-1": [["opposite", 2], ["chain", 2], ["chain", 3]],
  "7-2": [["place", 2], ["place", 3], ["opposite", 3], ["error", 2]],
  "7-3": [["farther", 2], ["debt", 2], ["claims", 2]],
  "7-4": [["order", 3], ["context", 2]],
  "7-5": "constellation",
  "7-6": [["route", 2], ["route", 2], ["compare", 2]],
  "7-7": ["wing", ["perimeter", 2], ["composite", 2]],
  "7-8": [["clue", 2], ["clue", 2], ["plot", 3]],
  "7-9": [["plot", 2], ["plot", 3], ["double", 2]],
};
export const challengeLength = (lesson) => (CHALLENGES[lesson] === "constellation" ? 5 : CHALLENGES[lesson].length);

/** Round `i` of a signature challenge. `attempt` gives fresh numbers after a miss; stars stay put, because the figure is the map. */
export function challengeItem(lesson, seed, i, attempt = 0) {
  const plan = CHALLENGES[lesson];
  if (plan === "constellation") return constellation(seed)[i];
  const round = plan[i];
  if (round === "wing") return { id: `7-7/design/${seed}-${attempt}`, ...wingPlan(rng(`wing/${seed}/${attempt}`), 2) };
  return makeItem(lesson, round[0], round[1], `ch-${seed}-${i}-${attempt}`);
}

/** The three optional stretch problems that guard a gallery's hidden artifacts. */
export function findItem(lesson, seed, i, attempt = 0) {
  const names = rng(`finds/${seed}/${lesson}`).shuffle(Object.keys(LESSONS[lesson]).filter((n) => n !== "zero"));
  return makeItem(lesson, names[i], 3, `find-${seed}-${i}-${attempt}`);
}

/** Vault lock `i`, one lock for each gallery. */
export function vaultItem(seed, i, attempt = 0) {
  const lesson = GALLERIES[i].id;
  const names = Object.keys(LESSONS[lesson]).filter((n) => n !== "zero");
  return makeItem(lesson, rng(`vault/${seed}/${i}/${attempt}`).pick(names), 2, `vault-${seed}-${i}-${attempt}`);
}
export const VAULT_LOCKS = GALLERIES.length;

export const DAILY_COUNT = 5;
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The same five problems for everyone who opens the museum on the same date. */
export function dailyItems(day) {
  const r = rng(`daily/${day}`);
  return r.sample(GALLERIES.map((g) => g.id), DAILY_COUNT).map((lesson, i) => {
    const names = Object.keys(LESSONS[lesson]).filter((n) => n !== "zero");
    return makeItem(lesson, r.pick(names), i < 2 ? 2 : 3, `daily-${day}-${i}`);
  });
}
