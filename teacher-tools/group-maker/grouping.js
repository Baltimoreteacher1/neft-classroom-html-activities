// Group & Seating Maker grouping logic (teacher-tools/group-maker/grouping.js): pure, seeded, no DOM or storage.
// Students are { id, name, wida (0-6, 0 = unknown), lang, note }. Constraints and locks use student ids.

export const STRATEGIES = [
  { id: "mixed", label: "Mixed WIDA levels", note: "Each group gets a spread of levels." },
  { id: "same", label: "Same WIDA level", note: "Students with close levels work together." },
  {
    id: "lang",
    label: "Shared home language",
    note: "Pairs students who share a language, a lower level with a higher one.",
  },
  { id: "random", label: "Random", note: "No sorting. Constraints and locks still apply." },
];

const HARD = 1000;
const RESTARTS = 8;
const STEPS = 1500;

export function mulberry32(seed) {
  let a = Number(seed) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const normLang = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase();

/** Number of groups for a target size. Sizes differ by at most one, so 7 students in pairs make 2, 2, 3. */
export function groupCount(n, size) {
  const s = Math.max(1, Number(size) || 2);
  return Math.max(1, Math.min(n, Math.ceil(n / s - 0.5)));
}

/** Group capacities that add up to n, differ by at most one, and make room for locked students. */
export function capacities(n, k, lockedPerGroup) {
  const caps = Array.from({ length: k }, (_, g) => lockedPerGroup[g] || 0);
  let left = n - caps.reduce((a, b) => a + b, 0);
  while (left-- > 0) {
    let low = 0;
    for (let g = 1; g < k; g++) if (caps[g] < caps[low]) low = g;
    caps[low]++;
  }
  return caps;
}

function validPairs(pairs, ids) {
  const seen = new Set();
  const out = [];
  for (const p of pairs || []) {
    const [a, b] = p || [];
    if (!ids.has(a) || !ids.has(b) || a === b) continue;
    const key = [a, b].sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([a, b]);
  }
  return out;
}

function levelOf(s, fallback) {
  return s.wida >= 1 ? s.wida : fallback;
}

function costFn(students, strategy, apart, together) {
  const known = students.filter((s) => s.wida >= 1);
  const mean = known.length ? known.reduce((a, s) => a + s.wida, 0) / known.length : 3;
  const idx = new Map(students.map((s, i) => [s.id, i]));
  const lvl = students.map((s) => levelOf(s, mean));
  const lang = students.map((s) => normLang(s.lang));
  const mixedCost = (groups) => {
    let c = 0;
    for (const g of groups) {
      if (!g.length) continue;
      const m = g.reduce((a, i) => a + lvl[i], 0) / g.length;
      c += g.length * (m - mean) ** 2;
    }
    return c;
  };
  const strategyCost = (groups) => {
    if (strategy === "mixed") return mixedCost(groups);
    if (strategy === "same") {
      let c = 0;
      for (const g of groups) {
        const m = g.reduce((a, i) => a + lvl[i], 0) / (g.length || 1);
        for (const i of g) c += (lvl[i] - m) ** 2;
      }
      return c;
    }
    if (strategy === "lang") {
      let c = 0.3 * mixedCost(groups);
      for (const g of groups) {
        for (let x = 0; x < g.length; x++) {
          for (let y = x + 1; y < g.length; y++) {
            const a = g[x];
            const b = g[y];
            if (!lang[a] || lang[a] !== lang[b]) continue;
            c -= 3;
            if (Math.min(lvl[a], lvl[b]) <= 2 && Math.abs(lvl[a] - lvl[b]) >= 2) c -= 2;
          }
        }
      }
      return c;
    }
    return 0;
  };
  const pairIdx = (pairs) => pairs.map(([a, b]) => [idx.get(a), idx.get(b)]);
  const A = pairIdx(apart);
  const T = pairIdx(together);
  return (groupOf, groups) => {
    let c = strategyCost(groups);
    for (const [a, b] of A) if (groupOf[a] === groupOf[b]) c += HARD;
    for (const [a, b] of T) if (groupOf[a] !== groupOf[b]) c += HARD;
    return c;
  };
}

function initial(students, caps, lockedGroup, together, rnd) {
  const groupOf = new Array(students.length).fill(-1);
  const free = [...caps];
  const idx = new Map(students.map((s, i) => [s.id, i]));
  for (const [id, g] of lockedGroup) {
    groupOf[idx.get(id)] = g;
    free[g]--;
  }
  // Keep-together pairs go in side by side where there is room; the search repairs the rest.
  for (const [a, b] of shuffle(together, rnd)) {
    const [i, j] = [idx.get(a), idx.get(b)];
    const unplaced = [i, j].filter((x) => groupOf[x] < 0);
    if (unplaced.length === 2) {
      const open = caps.map((_, g) => g).filter((g) => free[g] >= 2);
      if (open.length) {
        const g = open[Math.floor(rnd() * open.length)];
        groupOf[i] = groupOf[j] = g;
        free[g] -= 2;
      }
    } else if (unplaced.length === 1) {
      const g = groupOf[unplaced[0] === i ? j : i];
      if (g >= 0 && free[g] > 0) {
        groupOf[unplaced[0]] = g;
        free[g]--;
      }
    }
  }
  const slots = [];
  free.forEach((n, g) => {
    for (let x = 0; x < n; x++) slots.push(g);
  });
  const rest = shuffle(slots, rnd);
  for (let i = 0; i < groupOf.length; i++) if (groupOf[i] < 0) groupOf[i] = rest.pop();
  return groupOf;
}

const toGroups = (groupOf, k) => {
  const groups = Array.from({ length: k }, () => []);
  groupOf.forEach((g, i) => groups[g].push(i));
  return groups;
};

/** What is wrong with an arrangement. groups is an array of arrays of student ids. */
export function checkGroups({
  students,
  groups,
  keepApart = [],
  keepTogether = [],
  strategy = "random",
}) {
  const name = new Map(students.map((s) => [s.id, s.name]));
  const where = new Map();
  groups.forEach((g, gi) => {
    for (const id of g) where.set(id, gi);
  });
  const ids = new Set(students.map((s) => s.id));
  const violations = [];
  for (const [a, b] of validPairs(keepApart, ids)) {
    if (where.get(a) === where.get(b)) {
      violations.push({
        type: "apart",
        ids: [a, b],
        message: `${name.get(a)} and ${name.get(b)} are in the same group but should be kept apart.`,
      });
    }
  }
  for (const [a, b] of validPairs(keepTogether, ids)) {
    if (where.get(a) !== where.get(b)) {
      violations.push({
        type: "together",
        ids: [a, b],
        message: `${name.get(a)} and ${name.get(b)} are in different groups but should be together.`,
      });
    }
  }
  const notes = [];
  if (strategy === "lang") {
    const byId = new Map(students.map((s) => [s.id, s]));
    for (const g of groups) {
      for (const id of g) {
        const lang = normLang(byId.get(id)?.lang);
        if (lang && !g.some((o) => o !== id && normLang(byId.get(o)?.lang) === lang)) {
          notes.push({
            type: "language",
            ids: [id],
            message: `${name.get(id)} has no one in the group who shares ${byId.get(id).lang}.`,
          });
        }
      }
    }
    const blanks = students.filter((s) => !normLang(s.lang)).length;
    if (blanks)
      notes.push({
        type: "language-blank",
        ids: [],
        message: `${blanks} student${blanks === 1 ? " has" : "s have"} no home language listed, so they were grouped without language in mind.`,
      });
  }
  return { violations, notes };
}

/**
 * Makes groups. Returns { groups: [[id]], violations, notes, k }.
 * opts: students, strategy, size (target group size) or count (number of groups), seed, keepApart [[id,id]],
 * keepTogether [[id,id]], locks { id: groupIndex }. Locked students never move; constraints that cannot all be
 * met are reported in violations, never dropped silently.
 */
export function makeGroups({
  students,
  strategy = "mixed",
  size = 2,
  count = 0,
  seed = 1,
  keepApart = [],
  keepTogether = [],
  locks = {},
}) {
  const n = students.length;
  if (!n) return { groups: [], violations: [], notes: [], k: 0 };
  const k = count > 0 ? Math.min(n, Math.floor(count)) : groupCount(n, size);
  const ids = new Set(students.map((s) => s.id));
  const apart = validPairs(keepApart, ids);
  const together = validPairs(keepTogether, ids);
  const lockedGroup = new Map();
  for (const [id, g] of Object.entries(locks))
    if (ids.has(id) && Number.isInteger(g) && g >= 0 && g < k) lockedGroup.set(id, g);
  const lockedPer = [];
  for (const g of lockedGroup.values()) lockedPer[g] = (lockedPer[g] || 0) + 1;
  const caps = capacities(n, k, lockedPer);
  const cost = costFn(students, strategy, apart, together);
  const movable = students.map((s, i) => i).filter((i) => !lockedGroup.has(students[i].id));
  const rnd = mulberry32(seed);

  let best = null;
  for (let r = 0; r < RESTARTS; r++) {
    const groupOf = initial(students, caps, lockedGroup, together, rnd);
    let c = cost(groupOf, toGroups(groupOf, k));
    for (let step = 0; step < STEPS && movable.length > 1; step++) {
      const a = movable[Math.floor(rnd() * movable.length)];
      const b = movable[Math.floor(rnd() * movable.length)];
      if (groupOf[a] === groupOf[b]) continue;
      [groupOf[a], groupOf[b]] = [groupOf[b], groupOf[a]];
      const next = cost(groupOf, toGroups(groupOf, k));
      if (next <= c) c = next;
      else [groupOf[a], groupOf[b]] = [groupOf[b], groupOf[a]];
    }
    if (!best || c < best.c) best = { c, groupOf: [...groupOf] };
    if (strategy === "random" && c < HARD) break;
  }
  const groups = toGroups(best.groupOf, k).map((g) => g.map((i) => students[i].id));
  return {
    groups,
    k,
    ...checkGroups({ students, groups, keepApart: apart, keepTogether: together, strategy }),
  };
}

/** Moves one student to another group (manual move). Returns a new groups array. */
export function moveStudent(groups, id, to) {
  if (!groups[to]) return groups;
  return groups.map((g, gi) =>
    gi === to ? [...g.filter((x) => x !== id), id] : g.filter((x) => x !== id),
  );
}

/** Fits a saved arrangement to today's student list. Returns { groups, missing, added }. */
export function reconcile(groups, studentIds) {
  const have = new Set(studentIds);
  const seen = new Set();
  const missing = [];
  const kept = groups.map((g) =>
    g.filter((id) => {
      if (!have.has(id)) {
        missing.push(id);
        return false;
      }
      seen.add(id);
      return true;
    }),
  );
  const added = studentIds.filter((id) => !seen.has(id));
  for (const id of added) {
    let low = 0;
    kept.forEach((g, gi) => {
      if (g.length < kept[low].length) low = gi;
    });
    kept[low]?.push(id);
  }
  return { groups: kept, missing, added };
}
