/* =============================================================================
 * Schema for live captions (functions/_lib/class-platform/captions.js).
 * Schema of record: migrations/0026_caption_room.sql; the endpoint also creates these lazily
 * (store.js ensureSchema), and functions/api/class/captions.test.mjs fails if the two differ.
 *
 * EPHEMERAL BY DESIGN: every caption and reply row carries expires_at (written time + CAPTION_LIMITS.ttlMs),
 * is never returned after it, and is deleted on every write and read. The room row holds no speech: only the
 * status, the sequence counter and the teacher's pinned glossary (unit terms from authored data).
 * ========================================================================== */

export const CAPTION_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS class_platform_caption_room (
    code TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'live',
    seq INTEGER NOT NULL DEFAULT 0,
    glossary_json TEXT NOT NULL DEFAULT '[]',
    version INTEGER NOT NULL DEFAULT 1,
    opened_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS class_platform_caption (
    code TEXT NOT NULL,
    seq INTEGER NOT NULL,
    kind TEXT NOT NULL,
    seg_id TEXT NOT NULL,
    student_id TEXT NOT NULL DEFAULT '',
    text TEXT NOT NULL,
    original TEXT NOT NULL DEFAULT '',
    lang TEXT NOT NULL DEFAULT 'en',
    meta_json TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    PRIMARY KEY (code, seq),
    UNIQUE (code, kind, seg_id)
  )`,
  `CREATE INDEX IF NOT EXISTS class_platform_caption_expires ON class_platform_caption (expires_at)`,
];

export const captionPruneStatements = (db, now, goneClassesSql) => [
  db
    .prepare(
      `DELETE FROM class_platform_caption WHERE expires_at <= ? OR code IN (${goneClassesSql})`,
    )
    .bind(now, now),
  db
    .prepare(
      `DELETE FROM class_platform_caption_room WHERE expires_at <= ? OR code IN (${goneClassesSql})`,
    )
    .bind(now, now),
];
