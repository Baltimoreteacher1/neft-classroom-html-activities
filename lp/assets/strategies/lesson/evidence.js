// What a class's completion codes show, and one suggested next step with its reason. Counts only: no percentages, no
// levels, no names. A code says which steps were finished and how, so that is all this says.
import { parseReceipt, RESULT } from "../../../../shared/assign-receipt/code.js";
import { lessonSetId } from "./engine.js";

/** {rows: [{id, first, support, finished, started, none}], used, other, bad, reached} for pasted codes, one per line. */
export function readCodes(lesson, pasted) {
  const setId = lessonSetId(lesson);
  const rows = lesson.scenes.map((s) => ({ id: s.id, first: 0, support: 0, finished: 0, started: 0, none: 0 }));
  const out = { rows, used: 0, other: 0, bad: 0, repeats: 0 };
  const seen = new Set();
  for (const line of String(pasted).split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean).slice(0, 200)) {
    const r = parseReceipt(line);
    if (!r.ok) { out.bad++; continue; }
    if (r.setId !== setId || r.results.length !== rows.length) { out.other++; continue; }
    // Two students can finish the same way and get the same code, so repeats are counted and reported, never dropped.
    const key = line.toUpperCase();
    if (seen.has(key)) out.repeats++;
    seen.add(key);
    out.used++;
    r.results.forEach((v, i) => {
      const k = { [RESULT.STRONG]: "first", [RESULT.ALMOST_THERE]: "support", [RESULT.FINISHED]: "finished", [RESULT.GETTING_STARTED]: "started" }[v] || "none";
      rows[i][k]++;
    });
  }
  return out;
}

/** {do: "reteach"|"practice"|"extend"|"look", scene, n, of, why} . The reason always names the count behind it. */
export function suggest(lesson, seen) {
  if (!seen.used) return null;
  const checked = lesson.scenes
    .filter((s) => ["model", "groups", "sort", "sequence", "apply"].includes(s.kind) && !s.open)
    .map((s) => ({ s, r: seen.rows.find((x) => x.id === s.id) }))
    .map((x) => ({ ...x, tried: x.r.first + x.r.support + x.r.started }));
  const last = checked.filter((x) => !x.s.side && x.tried).at(-1);
  if (!last) return { do: "look", scene: "", n: 0, of: seen.used };
  const { r, s, tried } = last;
  if (seen.used < 3) return { do: "look", scene: s.id, n: tried, of: seen.used };
  if (r.started * 3 >= tried) return { do: "reteach", scene: s.id, n: r.started, of: tried };
  if (r.support + r.started > r.first) return { do: "practice", scene: s.id, n: r.support + r.started, of: tried };
  return { do: "extend", scene: s.id, n: r.first, of: tried };
}
