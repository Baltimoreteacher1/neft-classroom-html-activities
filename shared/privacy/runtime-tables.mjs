// D1 tables that a request handler creates on first use (CREATE TABLE IF NOT EXISTS), not a migration, and that hold
// something about a class, a student, a family or an address. They are registered here so the privacy inventory
// annotates every column (shared/privacy/inventory-annotations/d1-runtime.js) and so the deletion plan has to decide
// what a delete does to each (functions/_lib/privacy/tables.js: DELETE_PLAN, ROSTER_PLAN or EXEMPT_RUNTIME).
//
// `file` is the one handler whose DDL is the reference. Other handlers that run the same CREATE (lesson_telemetry is
// created in four files, load_miss in two) must keep identical columns; tools/privacy-delete.test.mjs checks that.
//
// Runtime tables NOT registered yet (aggregates, teacher content, rooms, rate-limit counters):
// class_board, board_codes_guard, supports_guard, family_connections_*, family_canvas_meeting_sync, tour_*,
// class_boss_*, family_engagement, family_practice_open, forged_lessons, site_settings, pacing_*.
// They hold no student or family data per docs/audit/site-enhancements/B-endpoints-retention.md section 2.3.
export const RUNTIME_TABLES = Object.freeze([
  { table: "game_scores", file: "functions/api/scores/[[path]].js" },
  { table: "game_progress", file: "functions/api/scores/[[path]].js" },
  { table: "monster_saves", file: "functions/api/monster-save/[[path]].js" },
  { table: "lesson_telemetry", file: "functions/api/progress/[[path]].js" },
  { table: "family_signoff", file: "functions/api/progress/[[path]].js" },
  { table: "load_miss", file: "functions/api/progress/[[path]].js" },
  { table: "board_codes", file: "functions/api/board/[[path]].js" },
  { table: "supports_roster", file: "functions/api/supports/[[path]].js" },
  { table: "showcase_items", file: "functions/api/showcase.js" },
  { table: "family_meeting_scheduler_state", file: "functions/api/family-connections/scheduler-d1.js" },
  { table: "manip_points", file: "functions/api/manip-room/[[path]].js" },
]);
