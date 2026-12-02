-- Anonymous activity signals for thelanguagepage.com (docs/language-page/privacy.md, "Activity counts").
-- Apply with:  npx wrangler d1 migrations apply neft-student-progress   (binding "DB").
-- Additive: two new tables, nothing existing is touched.
--
-- PRIVACY POSTURE
--   One row per (activity, event, step bucket, UTC day) with a running count. There is deliberately no
--   column that could name a person, a device, a session, a class or a moment: no ip, no user agent,
--   no cookie or token, no class code, no free text, no clock time. A row cannot be joined to another
--   row to rebuild one learner's visit, because nothing in it says which learner it came from.
--   tools/signals-privacy.test.mjs asserts this schema column by column.
--
--   activity_id  an id from the generated allow-list (functions/_lib/signals/allowlist.generated.js)
--   event        start | step | hint | complete | quit
--   step         progress bucket 0..9 (tenths of the way through the activity)
--   day          UTC date "YYYY-MM-DD"
--   n            how many times it happened
--
--   activity_signal_week holds the same counts rolled up by week (Monday, UTC) once a day row is older than
--   90 days; functions/_lib/privacy/retention.js moves them and deletes the day rows.

CREATE TABLE IF NOT EXISTS activity_signal (
  activity_id TEXT    NOT NULL,
  event       TEXT    NOT NULL CHECK (event IN ('start', 'step', 'hint', 'complete', 'quit')),
  step        INTEGER NOT NULL CHECK (step BETWEEN 0 AND 9),
  day         TEXT    NOT NULL,
  n           INTEGER NOT NULL DEFAULT 0 CHECK (n >= 0),
  PRIMARY KEY (activity_id, event, step, day)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_activity_signal_day ON activity_signal (day);

CREATE TABLE IF NOT EXISTS activity_signal_week (
  activity_id TEXT    NOT NULL,
  event       TEXT    NOT NULL CHECK (event IN ('start', 'step', 'hint', 'complete', 'quit')),
  step        INTEGER NOT NULL CHECK (step BETWEEN 0 AND 9),
  week        TEXT    NOT NULL,
  n           INTEGER NOT NULL DEFAULT 0 CHECK (n >= 0),
  PRIMARY KEY (activity_id, event, step, week)
) WITHOUT ROWID;
