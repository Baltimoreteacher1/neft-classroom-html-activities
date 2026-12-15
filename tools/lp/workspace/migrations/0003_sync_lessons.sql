-- Lesson outlines join plan outlines in the sync table. SQLite cannot change a CHECK, so the table is rebuilt with the
-- same columns and rows. Still ids, enums and short words only: see functions/_lib/workspace/sync-lesson.js.
CREATE TABLE workspace_sync_next (
  teacher_id TEXT NOT NULL REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('plan', 'prefs', 'lesson')),
  item_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  data TEXT NOT NULL CHECK(json_valid(data)),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(teacher_id, kind, item_id)
);
INSERT INTO workspace_sync_next SELECT teacher_id, kind, item_id, revision, data, updated_at FROM workspace_sync;
DROP TABLE workspace_sync;
ALTER TABLE workspace_sync_next RENAME TO workspace_sync;
