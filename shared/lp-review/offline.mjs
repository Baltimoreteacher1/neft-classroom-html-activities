// The offline review sheet: export the Spanish of one or more blocks as CSV, and validate the CSV a bilingual
// colleague sends back. Validation is row by row and strict; a block that fails is left out and named, never guessed.
// Browser safe: the page runs it on the file the reviewer picks, and the server re-checks every decision it receives.
import { MODEL_NAME_RE, REVIEWER_NAME_MAX } from "../content-schema/review-rules.js";
import { REVIEWER_ROLES } from "../content-schema/v2.mjs";
import { parseTable, toCsv } from "./csv-table.mjs";

export const SHEET_COLUMNS = Object.freeze([
  "block_id",
  "content_hash",
  "item",
  "english",
  "spanish",
  "flag",
  "suggested_spanish",
  "note",
  "reviewer_name",
  "reviewer_role",
]);
const GUARDED = new Set(["english", "spanish", "suggested_spanish", "note", "reviewer_name"]);
export const FLAGS = Object.freeze(["ok", "fix"]);

/** packs: [{ id, hash, pairs: [{p, en, es}] }] -> CSV text, one row per Spanish string. */
export function exportSheet(packs) {
  const rows = packs.flatMap((pack) =>
    pack.pairs.map((pair) => ({
      block_id: pack.id,
      content_hash: pack.hash,
      item: pair.p,
      english: pair.en,
      spanish: pair.es,
      flag: "",
      suggested_spanish: "",
      note: "",
      reviewer_name: "",
      reviewer_role: "",
    })),
  );
  return toCsv(SHEET_COLUMNS, rows, GUARDED);
}

const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1)}…`);

/**
 * csvText + the current registry entries + the packs for the blocks in the file -> { decisions, problems, blocks }.
 * `packs` is Map(id -> { hash, pairs }). Each problem: { block, line?, message }.
 */
export function validateSheet(csvText, entries, packs) {
  const problems = [];
  const decisions = [];
  const blocks = [];
  let rows;
  try {
    rows = parseTable(csvText, GUARDED);
  } catch {
    return { decisions, blocks, problems: [{ block: "", message: "The file could not be read as CSV." }] };
  }
  const header = rows.length ? Object.keys(rows[0]) : [];
  const missing = SHEET_COLUMNS.filter((c) => !header.includes(c));
  if (!rows.length || missing.length) {
    const why = !rows.length ? "The file has no rows." : `The file is missing these columns: ${missing.join(", ")}.`;
    return { decisions, blocks, problems: [{ block: "", message: why }] };
  }
  const byBlock = new Map();
  rows.forEach((r, i) => {
    const list = byBlock.get(r.block_id) || [];
    list.push({ ...r, line: i + 2 });
    byBlock.set(r.block_id, list);
  });
  const entryById = new Map(entries.map((e) => [e.id, e]));
  for (const [id, list] of byBlock) {
    const fail = (message, line) => problems.push({ block: id, line, message });
    const before = problems.length;
    const entry = entryById.get(id);
    const pack = packs.get(id);
    if (!entry || !pack) {
      fail("This block is not in the site's review list.");
      continue;
    }
    if (!entry.targets.some((t) => t.dimension === "translation" && t.lang === "es")) {
      fail("This block has no Spanish review.");
      continue;
    }
    const want = new Map(pack.pairs.map((p) => [p.p, p]));
    const seen = new Set();
    let fixes = 0;
    for (const r of list) {
      if (r.content_hash !== entry.hash)
        fail("The text changed since this sheet was exported. Export a new sheet.", r.line);
      const pair = want.get(r.item);
      if (!pair) fail(`Unknown item "${clip(r.item, 40)}".`, r.line);
      else if (seen.has(r.item)) fail(`Item "${clip(r.item, 40)}" appears twice.`, r.line);
      else {
        seen.add(r.item);
        if (r.spanish !== pair.es || r.english !== pair.en)
          fail("The English or Spanish column was edited. Put corrections in suggested_spanish.", r.line);
      }
      const flag = r.flag.trim().toLowerCase();
      if (!FLAGS.includes(flag)) fail('Mark every row "ok" or "fix".', r.line);
      else if (flag === "fix") {
        fixes += 1;
        if (!r.suggested_spanish.trim() && !r.note.trim())
          fail('A "fix" row needs suggested_spanish or a note.', r.line);
      }
    }
    for (const p of want.keys()) if (!seen.has(p)) fail(`Row missing for item "${clip(p, 40)}".`);
    const names = new Set(list.map((r) => r.reviewer_name.trim()));
    const roles = new Set(list.map((r) => r.reviewer_role.trim()));
    const name = [...names][0] || "";
    const role = [...roles][0] || "";
    if (names.size !== 1 || !name || name.length > REVIEWER_NAME_MAX)
      fail(`Every row needs the same reviewer_name (1 to ${REVIEWER_NAME_MAX} characters).`);
    else if (MODEL_NAME_RE.test(name)) fail("reviewer_name must be a person, not a model or tool.");
    if (roles.size !== 1 || !REVIEWER_ROLES.includes(role))
      fail(`Every row needs the same reviewer_role, one of: ${REVIEWER_ROLES.join(", ")}.`);
    blocks.push({ id, rows: list.length, fixes, ok: problems.length === before });
    if (problems.length > before) continue;
    decisions.push({
      blockId: id,
      dimension: "translation",
      lang: "es",
      state: fixes ? "needs_changes" : "reviewed",
      comment: fixes
        ? `${fixes} of ${list.length} lines need a fix; the lines and suggestions are in the returned sheet.`
        : `Read all ${list.length} lines in an offline sheet.`,
      contentHash: entry.hash,
      reviewer: { name, role, actor: "human" },
    });
  }
  return { decisions, blocks, problems };
}
