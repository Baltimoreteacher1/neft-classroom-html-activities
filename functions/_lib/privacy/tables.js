// Single source of truth for what "delete this class" and "delete this student alias" remove.
//
// Every D1 table created by migrations/ appears exactly once, either in DELETE_PLAN (rows are removed)
// or in EXEMPT (a written reason why a class or student delete does not touch it).
// tools/privacy-delete.test.mjs derives the table list from the migrations and fails when a table is in
// neither, so a table added later breaks the build until someone decides what a delete does to it.
//
// Parameters: ?1 is the class code, ?2 the student id (student scope only). DELETE_PLAN is ordered
// children first, so the batch is safe even if a database enforces foreign keys.
//
// `student: null` means the table holds nothing that belongs to one student, so a student delete leaves it.
//
// An entry's `class` / `student` is a WHERE string (rows are deleted) or { where, set } (rows are updated:
// the identifying part is blanked and the row stays, which is what to do when the link to the student is a
// typed name that could also match someone else's row). `optional: true` marks a table that handlers create
// on first use instead of a migration: it may not exist yet, and then there is nothing to delete.
//
// Two namespaces: DELETE_PLAN is keyed by a class platform code (class_platform_class.code); ROSTER_PLAN by a
// roster join code (class_roster.code), which the Save/Resume engine sends as student_progress.class_code.
// The two code spaces are separate, so each has its own endpoint and credential.
//
// How rows are linked when the table has no class column. A student typing a name into Save/Resume leaves
// the same typed name + period label (student_name, section) on student_progress, lesson_telemetry,
// family_signoff and (for rosters) class_roster, and the same save code on student_progress and game_scores /
// game_progress. Those pairs and codes, read from the rows being deleted, are the link; nothing else is guessed.

const CLASS_ROOMS = "SELECT room_id FROM class_platform_room WHERE code = ?1";
const CLASS_TAKES = "SELECT take_id FROM class_platform_take WHERE code = ?1";
const CLASS_BOOKS = "SELECT book_id FROM class_platform_book WHERE code = ?1";
const OWNED_BOOKS = "SELECT book_id FROM class_platform_book WHERE code = ?1 AND owner_id = ?2";
const CLASS_ACTIVITIES = "SELECT activity_id FROM class_platform_activity WHERE code = ?1";
const BY_CODE = "code = ?1";
const BY_CODE_STUDENT = "code = ?1 AND student_id = ?2";

// student_progress rows of the scope being deleted, as the source of save codes and typed name + section pairs.
const SP_CLASS = "student_progress WHERE class_code = ?1";
const SP_STUDENT = "student_progress WHERE class_code = ?1 AND student_id = ?2";
const savesIn = (sp) =>
  `save_code <> '' AND save_code IN (SELECT save_code FROM ${sp} AND save_code IS NOT NULL)`;
const namesIn = (...sources) =>
  `student_name <> '' AND (student_name, section) IN (${sources.join(" UNION ")})`;
const spNames = (sp) => `SELECT student_name, section FROM ${sp} AND student_name <> ''`;
const rosterNames = (where) =>
  `SELECT student_name, section FROM class_roster WHERE ${where} AND student_name <> ''`;
const BLANK_NAME = "student_name = ''";
const PAIRING_HAS_STUDENT =
  "code = ?1 AND json_valid(groups_json) AND EXISTS (SELECT 1 FROM json_each(groups_json) g, json_each(g.value) m WHERE m.value = ?2)";
// Remove one id from every group and drop groups left with fewer than two members (groups hold 2 or 3).
const PAIRING_WITHOUT_STUDENT = `groups_json = COALESCE((SELECT json_group_array(json(kept)) FROM (SELECT (SELECT json_group_array(m.value) FROM json_each(g.value) m WHERE m.value <> ?2) AS kept FROM json_each(class_platform_pairing.groups_json) g) WHERE json_array_length(kept) >= 2), '[]')`;

export const DELETE_PLAN = Object.freeze([
  {
    table: "class_platform_take_reply",
    class: `take_id IN (${CLASS_TAKES})`,
    student: `(student_id = ?2 AND take_id IN (${CLASS_TAKES})) OR take_id IN (SELECT take_id FROM class_platform_take WHERE code = ?1 AND student_id = ?2)`,
  },
  { table: "class_platform_take", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_scene", class: BY_CODE, student: BY_CODE_STUDENT },
  {
    table: "class_platform_pairing",
    class: BY_CODE,
    student: { where: PAIRING_HAS_STUDENT, set: PAIRING_WITHOUT_STUDENT },
  },
  { table: "class_platform_bevent", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_bwork", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_bassign", class: BY_CODE, student: null },
  { table: "class_platform_aevent", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_astatus", class: BY_CODE, student: BY_CODE_STUDENT },
  {
    table: "class_platform_book_item",
    class: `book_id IN (${CLASS_BOOKS})`,
    student: `book_id IN (${OWNED_BOOKS})`,
  },
  {
    table: "class_platform_book_member",
    class: `book_id IN (${CLASS_BOOKS})`,
    student: `(student_id = ?2 AND book_id IN (${CLASS_BOOKS})) OR book_id IN (${OWNED_BOOKS})`,
  },
  {
    table: "class_platform_book_media",
    class: `book_id IN (${CLASS_BOOKS})`,
    student: `book_id IN (${OWNED_BOOKS})`,
  },
  { table: "class_platform_book", class: BY_CODE, student: "code = ?1 AND owner_id = ?2" },
  { table: "class_platform_book_space", class: BY_CODE, student: null },
  { table: "class_platform_teacher_library", class: BY_CODE, student: null },
  {
    table: "class_platform_activity_stat",
    class: `activity_id IN (${CLASS_ACTIVITIES})`,
    student: null,
  },
  { table: "class_platform_activity_rev", class: BY_CODE, student: null },
  { table: "class_platform_activity", class: BY_CODE, student: null },
  { table: "class_platform_experience", class: BY_CODE, student: null },
  { table: "class_platform_caption", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_caption_room", class: BY_CODE, student: null },
  {
    table: "class_platform_response",
    class: `room_id IN (${CLASS_ROOMS})`,
    student: `student_id = ?2 AND room_id IN (${CLASS_ROOMS})`,
  },
  { table: "class_platform_room", class: BY_CODE, student: null },
  { table: "class_platform_audio", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_work", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_review", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_doc", class: BY_CODE, student: BY_CODE_STUDENT },
  // Linked through the student_progress rows below, so these run BEFORE student_progress is deleted.
  { table: "game_scores", optional: true, class: savesIn(SP_CLASS), student: savesIn(SP_STUDENT) },
  {
    table: "game_progress",
    optional: true,
    class: savesIn(SP_CLASS),
    student: savesIn(SP_STUDENT),
  },
  {
    table: "lesson_telemetry",
    optional: true,
    class: { where: namesIn(spNames(SP_CLASS)), set: BLANK_NAME },
    student: { where: namesIn(spNames(SP_STUDENT)), set: BLANK_NAME },
  },
  {
    table: "family_signoff",
    optional: true,
    class: namesIn(spNames(SP_CLASS)),
    student: namesIn(spNames(SP_STUDENT)),
  },
  {
    table: "student_progress",
    class: "class_code = ?1",
    student: "class_code = ?1 AND student_id = ?2",
  },
  {
    table: "formative_score",
    class: "class_code = ?1",
    student: "class_code = ?1 AND student_id = ?2",
  },
  { table: "formative_error", class: "class_code = ?1", student: null },
  { table: "class_platform_student", class: BY_CODE, student: BY_CODE_STUDENT },
  { table: "class_platform_class", class: BY_CODE, student: null },
]);

/**
 * Delete a roster (its join code in ?1) or one roster student (their name slug in ?2). Roster student ids are
 * slugs of the typed name ("jane-d"), not the opaque class platform ids.
 */
const ROSTER_STUDENT_PROGRESS = "student_progress WHERE class_code = ?1";
const ROSTER_ONE = "student_progress WHERE class_code = ?1 AND student_id = ?2";
export const ROSTER_PLAN = Object.freeze([
  {
    table: "game_scores",
    optional: true,
    class: savesIn(ROSTER_STUDENT_PROGRESS),
    student: savesIn(ROSTER_ONE),
  },
  {
    table: "game_progress",
    optional: true,
    class: savesIn(ROSTER_STUDENT_PROGRESS),
    student: savesIn(ROSTER_ONE),
  },
  {
    table: "lesson_telemetry",
    optional: true,
    class: {
      where: namesIn(spNames(ROSTER_STUDENT_PROGRESS), rosterNames("code = ?1")),
      set: BLANK_NAME,
    },
    student: {
      where: namesIn(spNames(ROSTER_ONE), rosterNames("code = ?1 AND student_id = ?2")),
      set: BLANK_NAME,
    },
  },
  {
    table: "family_signoff",
    optional: true,
    class: namesIn(spNames(ROSTER_STUDENT_PROGRESS), rosterNames("code = ?1")),
    student: namesIn(spNames(ROSTER_ONE), rosterNames("code = ?1 AND student_id = ?2")),
  },
  {
    table: "insight_signal",
    class: namesIn(rosterNames("code = ?1")),
    student: namesIn(rosterNames("code = ?1 AND student_id = ?2")),
  },
  {
    table: "student_progress",
    class: "class_code = ?1",
    student: "class_code = ?1 AND student_id = ?2",
  },
  { table: "class_roster", class: BY_CODE, student: "code = ?1 AND student_id = ?2" },
]);

/** Every plan, for the coverage tests. */
export const PLANS = Object.freeze({ class: DELETE_PLAN, roster: ROSTER_PLAN });

/** Tables a class or student delete does not touch, each with the reason. */
export const EXEMPT = Object.freeze({
  privacy_deletion_receipt:
    "The receipt table itself: append-only proof of deletions, holds no student content.",
  class_platform_guard:
    "Rate-limit counters keyed by an opaque bucket string; no content, and every row expires within the hour.",
  class_roster_guard: "Per-IP read counter for roster codes; no class or student reference.",
  class_data_class:
    "Class Investigation class under its own code namespace; removed by POST /api/class-data/purge (teacher key). Not covered by receipts.",
  class_data_investigation: "Same namespace and purge route as class_data_class.",
  class_data_entry:
    "Anonymous numeric contributions under the Class Investigation code; same purge route as class_data_class.",
  sg_room: "Small-group live room under its own room code; expires on its own, holds no alias.",
  sg_room_commit: "Seat answers of a small-group room; expire with the room, no alias.",
  plan_doc: "Teacher lesson-plan metadata; no class or student reference.",
  plan_note: "Teacher plan notes; no class or student reference.",
  osamr_board: "Shared board keyed by board id, not a class or student.",
  usage_signal: "Aggregate page-view counts; no person.",
  client_error: "Aggregate script-error counts; no person.",
  web_vital: "Aggregate performance samples; no person.",
  bcpss_shared_plans: "Teacher-shared plan notes per unit and tier; no class or student reference.",
  bcpss_unit_telemetry: "Aggregate event counts per unit; no person.",
  review_event:
    "Append-only log of staff decisions on lesson and unit content (migration 0022); no class, student or alias. The table refuses UPDATE and DELETE.",
  review_state:
    "Projection of review_event: latest review state per content block; no class or student reference.",
  content_release:
    "Immutable content release manifests (block id to content hash); no person, never deleted.",
  release_pointer: "Single row naming the current content release; no class or student reference.",
  activity_signal:
    "Anonymous activity counters (activity, event, progress bucket, UTC day); no class, student, alias, address or device. Rolled up to weekly rows after 90 days.",
  activity_signal_week: "Weekly roll-up of activity_signal; same shape, no person.",
});

/**
 * Tables that handlers create on first use (no migration) and that the privacy inventory registers
 * (shared/privacy/runtime-tables.mjs). Each is in DELETE_PLAN / ROSTER_PLAN (optional) or listed here with the reason
 * a class or student delete leaves it. Where the reason is "cannot be linked", no key in the row ties it to a class
 * or student, and the privacy page must not claim otherwise.
 */
export const EXEMPT_RUNTIME = Object.freeze({
  monster_saves:
    "Monster Math save-code game state: no class code, name or student id in the row, so it cannot be linked to a class or a student. A student clears it by clearing their save code on their own device; no server route deletes it.",
  load_miss:
    "Per-IP five-minute miss counters for save-code lookups: an IP address, no content. Pruned by the progress endpoint's own DELETE on every write; never tied to a class or student.",
  board_codes:
    "Teacher's board locker: a typed student label and a save code under the teacher's own board id, which is not a class or roster code. Cannot be linked to a class; the teacher removes entries with DELETE /api/board/codes (teacher key).",
  supports_roster:
    "IEP and WIDA records keyed by period section and initials. Initials do not match the roster's name slug and the section is a free label, so a roster delete cannot find them reliably. The teacher removes them with DELETE /api/supports/roster (teacher key).",
  showcase_items:
    "Student showcase submissions with an optional first name and last initial and the teacher's approval state. No class code. Removing one is the teacher's DELETE /api/showcase, which is a soft delete today (state='removed'), so the row stays until a hard delete is built.",
  family_meeting_scheduler_state:
    "One JSON row of the family meeting scheduler: guardian names, emails, a student first name and notes in requests[]. No class code and no per-student key, so no delete route can find one family. Needs an owner decision (docs/DECISIONS-NEEDED.md).",
  manip_points:
    "Live manipulative room points: a room id, a two-letter author tag and a colour. Expire after six hours when a later write prunes them. No class or student link.",
});

/** One scope's statements as data: [{ table, optional, where, set?, binds }], used by delete, dry-run and tests. */
export function scopeClauses(scope) {
  const student = scope.type === "student";
  const plan = scope.namespace === "roster" ? ROSTER_PLAN : DELETE_PLAN;
  const binds = student ? [scope.code, scope.studentId] : [scope.code];
  return plan.flatMap((entry) => {
    const rule = student ? entry.student : entry.class;
    if (!rule) return [];
    const { where, set } = typeof rule === "string" ? { where: rule } : rule;
    return [{ table: entry.table, optional: !!entry.optional, where, set, binds }];
  });
}
