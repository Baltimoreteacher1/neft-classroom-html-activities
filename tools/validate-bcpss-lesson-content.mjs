// Every BCPSS unit teaches its real curriculum sequence: one lesson per curriculum-map row, each with a written record.
//   node tools/validate-bcpss-lesson-content.mjs [unitId ...]
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { CURRICULUM_MAP } from "../db/seeds/bcpss/v2/curriculum-map.mjs";
import { CONTENT_LOADERS } from "../db/seeds/bcpss/v2/lesson-content.mjs";
import { checkRecord, checkUnitRecords } from "../db/seeds/bcpss/v2/lesson-record-checks.mjs";
import { AUTHORED_LOADERS } from "../db/seeds/bcpss/v2/lessons-authored.mjs";
import { loadStudio } from "../functions/_lib/bcpss/studio.js";

const only = process.argv.slice(2);
const problems = [];
const add = (m) => problems.push(m);
let rows = 0;
let handWritten = 0;
for (const unit of BCPSS_UNITS) {
  if (only.length && !only.includes(unit.id)) continue;
  const map = CURRICULUM_MAP[unit.id];
  if (!map?.lessons.length) {
    add(`${unit.id}: no curriculum rows`);
    continue;
  }
  rows += map.lessons.length;
  const authored = AUTHORED_LOADERS[unit.id]
    ? new Set((await AUTHORED_LOADERS[unit.id]()).default.lessons.map((l) => l.id))
    : new Set();
  // Reading the file by name (not through the loader list) lets a writer check a unit before it is registered.
  const records = await import(`../db/seeds/bcpss/v2/lesson-content/${unit.id}.mjs`).then(
    (m) => m.default,
    (e) => {
      if (authored.size < map.lessons.length)
        add(`${unit.id}: cannot load its lesson records (${e.message})`);
      return null;
    },
  );
  if (!only.length && records && !CONTENT_LOADERS[unit.id])
    add(`${unit.id}: not listed in lesson-content.mjs`);
  if (records && records.length !== map.lessons.length) {
    add(`${unit.id}: ${records.length} records for ${map.lessons.length} curriculum rows`);
    continue;
  }
  const studio = await loadStudio(unit.id);
  map.lessons.forEach((row, i) => {
    const id = `${unit.id}-l${String(i + 1).padStart(2, "0")}`;
    const record = records?.[i];
    if (authored.has(id)) {
      handWritten += 1;
      if (record) add(`${id}: has both a hand-written lesson and a record`);
    } else if (!record) add(`${id}: no record for ${row.ref}`);
    else checkRecord(record, { row, map, studio, unit }, add);
  });
  if (records) checkUnitRecords(records, unit.id, add);
}
console.log(
  `${rows} curriculum rows, ${handWritten} hand-written lessons, ${problems.length} problems`,
);
for (const p of problems.slice(0, 60)) console.log(` - ${p}`);
process.exit(problems.length ? 1 : 0);
