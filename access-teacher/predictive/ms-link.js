// Data sources, step 2: join the people in a source to the students on the roster. Pure and deterministic.
// Order of trust: the teacher's own decision, then an exact ID, then an exact normalized name that is the same for
// exactly one student. Anything less sure (a first name only, an initial, a one-letter typo, an ID whose name
// disagrees, two people matching one student) is listed for review and is NOT linked until the teacher accepts
// it. Nothing is merged silently.
import { nameKey } from "./cd-core.js";
import { rowId, rowName } from "./ms-profile.js";

/** Name as a comparable key: accents and punctuation removed, "Last, First" turned into "first last". */
export function normName(raw) {
  let t = String(raw ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
  if (/^[^,]+,[^,]+$/.test(t)) t = t.split(",").reverse().join(" ");
  return nameKey(t.replace(/[.'’`"]/g, "").replace(/[-_,;]/g, " "));
}
const tokens = (k) => k.split(" ").filter(Boolean);
const idKey = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/^0+(?=\d)/, "");

function editDistanceAtMost1(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
}
/** Is `source` plausibly the same person as `roster`? "exact", "part" (first name or initials), "typo", or null. */
export function nameRelation(source, roster) {
  if (!source || !roster) return null;
  if (source === roster) return "exact";
  const st = tokens(source);
  const rt = tokens(roster);
  const [small, big] = st.length <= rt.length ? [st, rt] : [rt, st];
  const initialOk = (t, others) =>
    others.some(
      (o) => o === t || (t.length === 1 && o.startsWith(t)) || (o.length === 1 && t.startsWith(o)),
    );
  if (
    small.length < big.length &&
    small.every((t) => t.length >= 1 && initialOk(t, big)) &&
    small.some((t) => t.length >= 2 && big.includes(t))
  )
    return "part";
  if (
    st.length === rt.length &&
    st.every((t) =>
      rt.some(
        (o) =>
          o === t || (t.length === 1 && o.startsWith(t)) || (o.length === 1 && t.startsWith(o)),
      ),
    ) &&
    st.join() !== rt.join() &&
    st.some((t) => t.length >= 2 && rt.includes(t))
  )
    return "part";
  if (source.length >= 5 && editDistanceAtMost1(source, roster)) return "typo";
  return null;
}

const ID_FIELDS = ["id", "studentId", "sid", "externalId", "localId"];

/**
 * Link one source to the roster.
 * `source`: { rows, roles, links } where links = { [key]: studentId | "skip" } holds the teacher's decisions.
 * `roster`: [{ id, name, ... }]. Returns { entries[], summary, rowStudent: Map(rowIndex -> studentId) }.
 */
export function linkSource(source, roster) {
  const rows = source.rows || [];
  const roles = source.roles || {};
  const links = source.links || {};
  const byId = new Map();
  const byName = new Map();
  const add = (map, k, st) => {
    if (!k) return;
    if (!map.has(k)) map.set(k, []);
    if (!map.get(k).includes(st)) map.get(k).push(st);
  };
  for (const st of roster) {
    for (const f of ID_FIELDS) if (st[f] != null && st[f] !== "") add(byId, idKey(st[f]), st);
    add(byName, normName(st.name), st);
  }
  const rosterById = new Map(roster.map((st) => [st.id, st]));
  const named = (st) => st?.name || "";

  // One entry per person in the file: the ID when the row has one, otherwise the normalized name.
  const groups = new Map();
  let unidentified = 0;
  rows.forEach((row, i) => {
    const id = rowId(row, roles);
    const name = rowName(row, roles);
    const nk = normName(name);
    const key = id ? `id:${idKey(id)}` : nk ? `name:${nk}` : "";
    if (!key) {
      unidentified++;
      return;
    }
    if (!groups.has(key))
      groups.set(key, { key, id, name, nameKey: nk, rows: [], names: new Set() });
    const g = groups.get(key);
    g.rows.push(i);
    if (name) g.names.add(name);
    if (!g.name && name) g.name = name;
  });

  const entries = [...groups.values()].map((g) => {
    const e = {
      key: g.key,
      id: g.id,
      name: g.name,
      label: g.name || g.id,
      rows: g.rows,
      status: "unmatched",
      studentId: null,
      candidates: [],
      via: null,
      note: "",
    };
    const decision = links[g.key];
    if (decision === "skip")
      return {
        ...e,
        status: "skipped",
        via: "teacher",
        note: "You chose to leave this person out.",
      };
    if (decision && rosterById.has(decision))
      return {
        ...e,
        status: "matched",
        studentId: decision,
        via: "teacher",
        note: "You linked this person.",
      };
    // Names in one file that differ only by case or spacing already share a key; different spellings for the same ID are surfaced.
    const idStudents = g.id ? byId.get(idKey(g.id)) || [] : [];
    if (idStudents.length === 1) {
      const st = idStudents[0];
      const rel = g.nameKey ? nameRelation(g.nameKey, normName(named(st))) : "exact";
      if (!rel)
        return {
          ...e,
          status: "conflict",
          candidates: [{ studentId: st.id, name: named(st), reason: "same ID, different name" }],
          note: `The ID matches ${named(st)}, but the file says "${g.name}".`,
        };
      return { ...e, status: "matched", studentId: st.id, via: "id", note: "Exact ID match." };
    }
    if (idStudents.length > 1)
      return {
        ...e,
        status: "ambiguous",
        candidates: idStudents.map((st) => ({
          studentId: st.id,
          name: named(st),
          reason: "same ID",
        })),
        note: "This ID belongs to more than one student on the roster.",
      };
    if (!g.nameKey) return { ...e, note: "The ID is not on the roster and the row has no name." };
    const exact = byName.get(g.nameKey) || [];
    if (exact.length === 1)
      return {
        ...e,
        status: "matched",
        studentId: exact[0].id,
        via: "name",
        note: "Exact name match.",
      };
    if (exact.length > 1)
      return {
        ...e,
        status: "ambiguous",
        candidates: exact.map((st) => ({ studentId: st.id, name: named(st), reason: "same name" })),
        note: "More than one student on the roster has this name.",
      };
    const near = [];
    for (const st of roster) {
      const rel = nameRelation(g.nameKey, normName(named(st)));
      if (rel)
        near.push({
          studentId: st.id,
          name: named(st),
          reason: rel === "typo" ? "one letter different" : "partial name",
        });
    }
    if (near.length)
      return {
        ...e,
        status: "possible",
        candidates: near,
        note:
          near.length === 1
            ? `Looks like ${near[0].name} (${near[0].reason}). Confirm to link.`
            : "Several students could be this person.",
      };
    return { ...e, note: "No student on the roster matches." };
  });

  // Never merge two different people into one student without a decision.
  const taken = new Map();
  for (const e of entries)
    if (e.status === "matched" && e.via !== "teacher")
      (taken.get(e.studentId) || taken.set(e.studentId, []).get(e.studentId)).push(e);
  for (const [sid, list] of taken) {
    const teacherHas = entries.some((e) => e.studentId === sid && e.via === "teacher");
    if (list.length > 1 || teacherHas) {
      for (const e of list) {
        e.status = "ambiguous";
        e.candidates = [
          { studentId: sid, name: named(rosterById.get(sid)), reason: "two entries in the file" },
        ];
        e.note = `Another entry in this file also matches ${named(rosterById.get(sid))}. Decide which one is right.`;
        e.studentId = null;
        e.via = null;
      }
    }
  }

  const rowStudent = new Map();
  for (const e of entries)
    if (e.status === "matched") for (const i of e.rows) rowStudent.set(i, e.studentId);
  const count = (s) => entries.filter((e) => e.status === s).length;
  const linked = count("matched");
  const linkedStudents = new Set(
    entries.filter((e) => e.status === "matched").map((e) => e.studentId),
  );
  const summary = {
    people: entries.length,
    matched: linked,
    possible: count("possible"),
    ambiguous: count("ambiguous"),
    conflict: count("conflict"),
    unmatched: count("unmatched"),
    skipped: count("skipped"),
    needsReview: count("possible") + count("ambiguous") + count("conflict"),
    rate: entries.length ? linked / entries.length : null,
    rosterSize: roster.length,
    rosterLinked: linkedStudents.size,
    rosterCoverage: roster.length ? linkedStudents.size / roster.length : null,
    unidentifiedRows: unidentified,
  };
  return { entries, summary, rowStudent };
}

/** The teacher's decision for one person: a roster student id, or "skip", or null to undo a decision. Returns new links. */
export function resolveEntry(links, key, decision) {
  const next = { ...(links || {}) };
  if (decision == null) delete next[key];
  else next[key] = decision;
  return next;
}
/** Accept every "possible" or "conflict" entry that has exactly one suggestion. Returns { links, count }. */
export function acceptSuggested(links, entries) {
  let next = { ...(links || {}) };
  let count = 0;
  for (const e of entries) {
    if ((e.status === "possible" || e.status === "conflict") && e.candidates.length === 1) {
      next = resolveEntry(next, e.key, e.candidates[0].studentId);
      count++;
    }
  }
  return { links: next, count };
}
/** Roster students with no row in this source. */
export const rosterWithoutData = (linked, roster) => {
  const have = new Set(
    linked.entries.filter((e) => e.status === "matched").map((e) => e.studentId),
  );
  return roster.filter((st) => !have.has(st.id));
};
