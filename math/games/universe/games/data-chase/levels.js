// The Data Chase — the town and its cases. No DOM.
//
// Each level is one street with sources on it and desks where a story is built.
// The values are dealt (deal.js); where people stand is fixed here.

import { makeBody } from "../../runtime/physics.js";
import { deal } from "./deal.js";

export const FLOOR = 520;
/** Box plots and IQR tapes share one number line, 0 to BOX_MAX. */
export const BOX_MAX = 40;
const S = (x, who, y = FLOOR) => ({ x, who, y });
const ledge = (x, y, w) => ({ x, y, w, h: 16, kind: "ledge", oneWay: 1 });

export const LEVELS = [
  {
    id: "the-tip",
    lesson: "2-1",
    len: 2640,
    ledges: [ledge(900, 430, 180), ledge(1500, 430, 160)],
    sources: [380, 520, 660, 980, 1160, 1300, 1560, 1720, 1860, 2000].map((x) => S(x, "student", x === 980 || x === 1560 ? 430 : FLOOR)),
    sets: ["cards", "class"],
    desks: [
      { x: 180, kind: "sort", set: "cards" },
      { x: 2240, kind: "hist", set: "class" },
    ],
  },
  {
    id: "the-outlier",
    lesson: "2-10",
    len: 2640,
    ledges: [ledge(1620, 420, 200)],
    sources: [...[360, 500, 640, 800, 960, 1120, 1280, 1440].map((x) => S(x, "worker")), S(1700, "driver", 420)],
    sets: ["work", "tips"],
    desks: [
      { x: 1980, kind: "headline", set: "work" },
      { x: 2380, kind: "mean", set: "tips" },
    ],
  },
  {
    id: "two-districts",
    lesson: "2-4",
    len: 3200,
    ledges: [ledge(700, 430, 160), ledge(1700, 430, 160)],
    sources: [
      ...[300, 420, 540, 760, 900, 1020, 1140, 1260, 1380].map((x) => S(x, "north", x === 760 ? 430 : FLOOR)),
      ...[1500, 1620, 1760, 1900, 2020, 2140, 2260, 2380, 2500].map((x) => S(x, "south", x === 1760 ? 430 : FLOOR)),
    ],
    sets: ["north", "south", "front"],
    desks: [
      { x: 2620, kind: "boxplot", set: "north" },
      { x: 2760, kind: "boxplot", set: "south" },
      { x: 2900, kind: "compare", set: "front" },
    ],
  },
  {
    id: "steady-shots",
    lesson: "2-9",
    len: 2200,
    ledges: [ledge(760, 430, 170)],
    sources: [360, 560, 840, 1040, 1240].map((x) => S(x, "player", x === 840 ? 430 : FLOOR)),
    sets: ["games", "rival", "target"],
    desks: [
      { x: 1520, kind: "beam", set: "games" },
      { x: 1760, kind: "ribbons", set: "rival" },
      { x: 2000, kind: "build", set: "target" },
    ],
  },
];

/** The values each source on the street holds, in the order the sources stand. */
export function streetValues(w) {
  const L = LEVELS[w.level];
  if (L.id === "two-districts") return [...w.data.north, ...w.data.south];
  return w.data[{ "the-tip": "class", "the-outlier": "work", "steady-shots": "games" }[L.id]];
}

export function createWorld(index, seed, deals = {}) {
  const L = LEVELS[index];
  const solids = [{ x: 0, y: FLOOR, w: L.len + 200, h: 200, kind: "floor" }, ...L.ledges.map((l) => ({ ...l }))];
  const sources = L.sources.map((s, i) => ({ ...s, id: i, got: 0, phase: i * 37 }));
  const w = {
    rng: seed >>> 0 || 1,
    seed: seed >>> 0 || 1,
    tick: 0,
    level: index,
    w: L.len + 200,
    h: 620,
    p: makeBody(80, FLOOR - 40),
    solids,
    deals: Object.fromEntries(L.sets.map((set) => [set, deals[set] || 0])),
    data: {},
    // In level 1 nobody is on the street until a question that data can answer is chosen.
    sources: index === 0 ? [] : sources,
    trail: index === 0 ? sources : null,
    desks: L.desks.map((d, i) => ({ ...d, id: i, done: 0, answer: null, miss: null, tries: 0 })),
    done: 0,
  };
  for (const set of L.sets) w.data[set] = deal(w.seed, index, set, w.deals[set]);
  return w;
}

/** What has been collected, one entry per source asked. */
export function notebook(w) {
  const values = streetValues(w);
  return w.sources.filter((s) => s.got).map((s) => ({ v: values[s.id], who: s.who }));
}

/** The data set a desk works on. */
export const dataFor = (w, d) => w.data[d.set];
