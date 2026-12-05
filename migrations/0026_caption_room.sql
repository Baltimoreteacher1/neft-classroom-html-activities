-- 0026_caption_room.sql — live captions (functions/_lib/class-platform/captions.js).
--
-- Ephemeral by design: caption and reply rows expire 90 seconds after they are written, are never returned
-- after that, and are deleted on every write and read. The room row holds no speech: status, a sequence
-- counter and the teacher's pinned glossary (unit terms from authored data).
--
-- The Pages Function creates these lazily (CREATE TABLE IF NOT EXISTS), so applying this migration is
-- optional and idempotent. It is the schema of record; functions/api/class/captions.test.mjs fails if the
-- two differ. Never apply with --remote without Joel.

CREATE TABLE IF NOT EXISTS class_platform_caption_room (
    code TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'live',
    seq INTEGER NOT NULL DEFAULT 0,
    glossary_json TEXT NOT NULL DEFAULT '[]',
    version INTEGER NOT NULL DEFAULT 1,
    opened_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

CREATE TABLE IF NOT EXISTS class_platform_caption (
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
  );

CREATE INDEX IF NOT EXISTS class_platform_caption_expires ON class_platform_caption (expires_at);
