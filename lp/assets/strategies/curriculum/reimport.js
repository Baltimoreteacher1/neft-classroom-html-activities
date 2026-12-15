// A newer version of a file against a saved map. Lessons are matched by identity, not by position or number; what a
// teacher typed is kept field by field; a lesson missing from the new file is marked, never deleted.
import { FIELDS, lessonKey, value } from "./facts.js";

const live = (c) => c.units.flatMap((u) => u.lessons.map((l) => ({ u, l })));

/** Pair each incoming lesson with a saved one: same id, else same name in another unit, else same objective. */
function pairs(old, incoming) {
  const left = new Map(live(old).map((x) => [x.l.id, x]));
  const found = new Map();
  const inc = live(incoming);
  const take = (n, test) => {
    if (found.has(n.l.id)) return;
    const hits = [...left.values()].filter(test);
    if (hits.length !== 1) return; // two candidates is a guess, so neither is used
    found.set(n.l.id, hits[0]);
    left.delete(hits[0].l.id);
  };
  for (const n of inc) take(n, (o) => o.l.id === n.l.id);
  const name = (l) => lessonKey(l.facts.title.file?.v ?? value(l, "title"));
  for (const n of inc) take(n, (o) => name(n.l) && name(o.l) === name(n.l));
  const aim = (l) => (l.facts.objective.file?.v ?? value(l, "objective")).toLowerCase();
  for (const n of inc) take(n, (o) => aim(n.l) && aim(o.l) === aim(n.l));
  return { found, left: [...left.values()] };
}

function fieldChanges(o, n) {
  const out = [];
  for (const f of FIELDS) {
    const was = o.facts[f];
    const before = was.by === "teacher" ? (was.file?.v ?? "") : was.v;
    const after = n.facts[f].v;
    if (before !== after) out.push({ field: f, from: was.v, to: after, kept: was.by === "teacher" });
  }
  return out;
}

/** Positions that are out of order after an update: the saved order of the lessons both versions share. */
function movedIds(old, pairsIn) {
  const oldAt = new Map(live(old).map((x, i) => [x.l.id, i]));
  const seq = pairsIn.map((p) => oldAt.get(p.id));
  // Longest run still in order stays put; the others moved.
  const best = seq.map(() => 1);
  const from = seq.map(() => -1);
  for (let i = 0; i < seq.length; i++)
    for (let j = 0; j < i; j++)
      if (seq[j] < seq[i] && best[j] + 1 > best[i]) {
        best[i] = best[j] + 1;
        from[i] = j;
      }
  const stay = new Set();
  for (let i = best.indexOf(Math.max(...best)); i >= 0; i = from[i]) stay.add(i);
  return new Set(pairsIn.filter((_, i) => !stay.has(i)).map((p) => p.id));
}

/**
 * {curriculumId, units: [{id, title, status, lessons: [{id, title, status, moved, fields}]}], counts}.
 * Lesson status: added | changed | removed | same. Lesson ids are the saved ids, so links keep working.
 */
export function diffCurriculum(old, incoming) {
  const { found, left } = pairs(old, incoming);
  const counts = { added: 0, changed: 0, removed: 0, same: 0, moved: 0 };
  const matched = live(incoming)
    .filter((n) => found.has(n.l.id))
    .map((n) => found.get(n.l.id).l);
  const moved = movedIds(old, matched);
  const units = incoming.units.map((u) => {
    const lessons = u.lessons.map((n) => {
      const o = found.get(n.id);
      if (!o) return { id: n.id, title: value(n, "title"), status: "added", moved: false, fields: [] };
      const fields = fieldChanges(o.l, n);
      return {
        id: o.l.id,
        from: n.id,
        title: value(n, "title"),
        status: fields.length || o.l.gone ? "changed" : "same",
        moved: moved.has(o.l.id) || o.u.id !== u.id,
        fields,
      };
    });
    return { id: u.id, title: u.title, known: old.units.some((x) => x.id === u.id), lessons };
  });
  for (const o of left) {
    if (o.l.gone) continue; // already marked by an earlier update
    let row = units.find((x) => x.id === o.u.id);
    if (!row) units.push((row = { id: o.u.id, title: o.u.title, known: true, lessons: [] }));
    row.lessons.push({ id: o.l.id, title: value(o.l, "title"), status: "removed", moved: false, fields: [] });
  }
  for (const u of units) {
    for (const l of u.lessons) {
      counts[l.status]++;
      if (l.moved) counts.moved++;
    }
    u.status = !u.known ? "added" : u.lessons.some((l) => l.status !== "same" || l.moved) ? "changed" : "same";
  }
  return { curriculumId: old.id, units, counts };
}

/** Lessons whose content differs after the update, for anything built from them. A field the teacher kept is left out. */
export function changedLessons(diff, unitIds = diff.units.map((u) => u.id)) {
  return diff.units
    .filter((u) => unitIds.includes(u.id))
    .flatMap((u) => u.lessons)
    .map((l) => ({
      curriculumId: diff.curriculumId,
      lessonId: l.id,
      fields: l.status === "removed" ? ["removed"] : l.fields.filter((f) => !f.kept).map((f) => f.field),
    }))
    .filter((x) => x.fields.length);
}

function mergeLesson(old, inc) {
  const facts = {};
  let changed = false;
  for (const f of FIELDS) {
    const was = old.facts[f];
    const now = inc.facts[f];
    if (was.by === "teacher") facts[f] = { ...was, file: { v: now.v, src: now.src } };
    else {
      facts[f] = { ...now, note: was.note };
      changed ||= was.v !== now.v;
    }
  }
  const { gone, ...rest } = old;
  return {
    ...rest,
    facts,
    approved: changed ? false : old.approved,
    map: changed && old.map ? { ...old.map, stale: true } : old.map,
  };
}

/**
 * The saved map with the chosen units updated. Units not chosen stay as they are, except for a lesson
 * that the new file moved into a chosen unit: it moves too, so no lesson is listed twice.
 */
export function applyUpdate(old, incoming, unitIds, source, now) {
  const { found } = pairs(old, incoming);
  const diff = diffCurriculum(old, incoming);
  const chosen = new Set(unitIds);
  const next = structuredClone(old);
  const taken = new Set(); // saved lessons that now live in an updated unit
  const fresh = new Map();
  for (const u of incoming.units) {
    if (!chosen.has(u.id)) continue;
    const lessons = u.lessons.map((n) => {
      const o = found.get(n.id);
      if (!o) return structuredClone(n);
      taken.add(o.l.id);
      return mergeLesson(structuredClone(o.l), n);
    });
    fresh.set(u.id, { id: u.id, title: u.title, lessons });
  }
  const gone = new Set(
    diff.units
      .filter((u) => chosen.has(u.id))
      .flatMap((u) => u.lessons.filter((l) => l.status === "removed").map((l) => l.id)),
  );
  next.units = next.units.map((u) => {
    const rest = u.lessons
      .filter((l) => !taken.has(l.id))
      .map((l) => (gone.has(l.id) ? { ...l, gone: source.id } : l));
    const f = fresh.get(u.id);
    fresh.delete(u.id);
    return f ? { ...u, title: f.title, lessons: [...f.lessons, ...rest] } : { ...u, lessons: rest };
  });
  next.units.push(...fresh.values());
  next.units = next.units.filter((u) => u.lessons.length);
  // Units follow the new file's order; the ones it does not have stay after them.
  const at = (id) => {
    const i = incoming.units.findIndex((u) => u.id === id);
    return i < 0 ? incoming.units.length : i;
  };
  next.units.sort((a, b) => at(a.id) - at(b.id));
  next.sources = [...next.sources.filter((s) => s.id !== source.id), source];
  next.updated = now;
  return next;
}
