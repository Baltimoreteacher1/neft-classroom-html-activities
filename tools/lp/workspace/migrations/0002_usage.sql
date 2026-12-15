-- Monthly usage for metered teacher features (AI drafts, narration characters).
-- Keyed by Connect's random adult id, the quota, the month and the route. Counts only: no prompt, passage, output or name.
CREATE TABLE workspace_usage (
  teacher_id TEXT NOT NULL REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  quota TEXT NOT NULL CHECK(quota IN ('ai_drafts', 'narration_chars')),
  month TEXT NOT NULL CHECK(length(month) = 7 AND month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
  route TEXT NOT NULL CHECK(length(route) BETWEEN 1 AND 40),
  amount INTEGER NOT NULL CHECK(amount >= 0),
  PRIMARY KEY(teacher_id, quota, month, route)
);
