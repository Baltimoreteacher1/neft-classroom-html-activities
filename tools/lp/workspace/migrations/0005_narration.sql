-- Narrate my text: which account made which cached recording, so only that account and its team can play it.
-- The hash is a keyed digest of voice, model, settings, language and text; the text itself is never stored here.
CREATE TABLE workspace_narration (
  teacher_id TEXT NOT NULL REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  hash TEXT NOT NULL CHECK(length(hash) = 43),
  locale TEXT NOT NULL CHECK(locale IN ('en', 'es')),
  chars INTEGER NOT NULL CHECK(chars > 0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(teacher_id, hash)
);
-- Playback looks a recording up by hash first.
CREATE INDEX workspace_narration_hash ON workspace_narration(hash);
