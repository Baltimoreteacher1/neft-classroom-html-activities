-- Student accounts, classes, assignments and saved work (docs/language-page/accounts/README.md).
-- Additive. connect_adult, connect_session and connect_oauth are untouched, so the teacher sign-in that is already live
-- keeps working between this migration and the code that uses it.

-- An organization decides which students may be in its classes. 'synthetic' allows only made-up students.
CREATE TABLE connect_org (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  data_mode TEXT NOT NULL DEFAULT 'synthetic' CHECK(data_mode IN ('synthetic','authorized')),
  authorization_note TEXT NOT NULL DEFAULT '',
  authorized_at INTEGER,
  retention_days INTEGER NOT NULL DEFAULT 400 CHECK(retention_days BETWEEN 30 AND 1100),
  created_at INTEGER NOT NULL,
  archived_at INTEGER
);
CREATE TABLE connect_teacher_access (
  adult_id TEXT PRIMARY KEY REFERENCES connect_adult(id) ON DELETE CASCADE,
  org_id TEXT REFERENCES connect_org(id),
  status TEXT NOT NULL CHECK(status IN ('requested','approved','suspended')),
  label TEXT NOT NULL DEFAULT '',
  share_code TEXT NOT NULL UNIQUE,
  updated_at INTEGER NOT NULL
);
CREATE INDEX connect_teacher_access_status ON connect_teacher_access(status, updated_at);
-- A session that proved, at sign-in, that it belongs to a site owner.
CREATE TABLE connect_owner_session (
  session_id TEXT PRIMARY KEY REFERENCES connect_session(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

-- kind 'home': a family's own group. teacher_id then holds the family account and no teacher can open it.
ALTER TABLE connect_classroom ADD COLUMN kind TEXT NOT NULL DEFAULT 'class' CHECK(kind IN ('class','home'));
ALTER TABLE connect_classroom ADD COLUMN org_id TEXT REFERENCES connect_org(id);
ALTER TABLE connect_classroom ADD COLUMN section TEXT NOT NULL DEFAULT '';
CREATE TABLE connect_co_teacher (
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES connect_adult(id) ON DELETE CASCADE,
  added_at INTEGER NOT NULL,
  PRIMARY KEY(classroom_id, teacher_id)
);
CREATE INDEX connect_co_teacher_teacher ON connect_co_teacher(teacher_id);

ALTER TABLE connect_membership ADD COLUMN joined_at INTEGER NOT NULL DEFAULT 0;
CREATE TABLE connect_credential (
  learner_id TEXT PRIMARY KEY REFERENCES connect_learner(id) ON DELETE CASCADE,
  login_id TEXT NOT NULL UNIQUE,
  pin_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived')),
  updated_at INTEGER NOT NULL,
  last_active_at INTEGER
);
-- Wrong tries, counted by login name whether or not that name exists, so an answer never shows which names are real.
-- One row for each place the tries come from, and one with client_hash '' for the name as a whole.
CREATE TABLE connect_pin_guard (
  login_hash TEXT NOT NULL,
  client_hash TEXT NOT NULL,
  fails INTEGER NOT NULL,
  locked_until INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(login_hash, client_hash)
);
CREATE TABLE connect_class_code (
  code_hash TEXT PRIMARY KEY,
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id) ON DELETE CASCADE,
  remaining INTEGER NOT NULL CHECK(remaining >= 0),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX connect_class_code_class ON connect_class_code(classroom_id);
-- A request to join. Nothing else is created until a teacher says yes.
CREATE TABLE connect_join_request (
  id TEXT PRIMARY KEY,
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id) ON DELETE CASCADE,
  learner_id TEXT REFERENCES connect_learner(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  login_id TEXT UNIQUE,
  pin_hash TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX connect_join_request_class ON connect_join_request(classroom_id, created_at);
CREATE TABLE connect_group (
  id TEXT PRIMARY KEY,
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX connect_group_class ON connect_group(classroom_id);
CREATE TABLE connect_group_member (
  group_id TEXT NOT NULL REFERENCES connect_group(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES connect_learner(id) ON DELETE CASCADE,
  PRIMARY KEY(group_id, learner_id)
);

-- Saved work: one row for each thing the site saves in the browser. `previous` keeps the last text a merge replaced.
CREATE TABLE connect_work (
  learner_id TEXT NOT NULL REFERENCES connect_learner(id) ON DELETE CASCADE,
  item_key TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  value TEXT,
  previous TEXT,
  size INTEGER NOT NULL,
  mutation_id TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(learner_id, item_key)
);
CREATE INDEX connect_work_changes ON connect_work(learner_id, updated_at);
-- What the saved work shows for one activity, worked out on the server from connect_work.
CREATE TABLE connect_evidence (
  learner_id TEXT NOT NULL REFERENCES connect_learner(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL,
  domain TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  correct INTEGER,
  total INTEGER,
  completed_at INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(learner_id, activity_id)
);
CREATE INDEX connect_evidence_recent ON connect_evidence(learner_id, updated_at);

ALTER TABLE connect_assignment ADD COLUMN href TEXT NOT NULL DEFAULT '';
ALTER TABLE connect_assignment ADD COLUMN domain TEXT NOT NULL DEFAULT '';
ALTER TABLE connect_assignment ADD COLUMN instructions TEXT NOT NULL DEFAULT '';
ALTER TABLE connect_assignment ADD COLUMN support TEXT NOT NULL DEFAULT '' CHECK(support IN ('','more','some','independent'));
ALTER TABLE connect_assignment ADD COLUMN needs_submission INTEGER NOT NULL DEFAULT 1;
ALTER TABLE connect_assignment ADD COLUMN allow_resubmit INTEGER NOT NULL DEFAULT 1;
ALTER TABLE connect_assignment ADD COLUMN audience TEXT NOT NULL DEFAULT 'class' CHECK(audience IN ('class','selected'));
CREATE TABLE connect_assignment_recipient (
  assignment_id TEXT NOT NULL REFERENCES connect_assignment(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES connect_learner(id) ON DELETE CASCADE,
  PRIMARY KEY(assignment_id, learner_id)
);
CREATE INDEX connect_recipient_learner ON connect_assignment_recipient(learner_id);
CREATE TABLE connect_submission (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES connect_assignment(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES connect_learner(id) ON DELETE CASCADE,
  attempt INTEGER NOT NULL CHECK(attempt > 0),
  response TEXT NOT NULL,
  work TEXT NOT NULL,
  mutation_id TEXT NOT NULL,
  submitted_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','revise','reviewed')),
  UNIQUE(assignment_id, learner_id, attempt),
  UNIQUE(learner_id, mutation_id)
);
CREATE INDEX connect_submission_review ON connect_submission(assignment_id, status, submitted_at);
CREATE TABLE connect_feedback (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES connect_submission(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL,
  body TEXT NOT NULL,
  rubric TEXT NOT NULL DEFAULT '{}',
  decision TEXT NOT NULL CHECK(decision IN ('revise','reviewed')),
  created_at INTEGER NOT NULL,
  seen_at INTEGER
);
CREATE INDEX connect_feedback_submission ON connect_feedback(submission_id, created_at);

CREATE TABLE connect_consent (
  id TEXT PRIMARY KEY,
  adult_id TEXT NOT NULL,
  learner_id TEXT,
  kind TEXT NOT NULL CHECK(kind IN ('guardian','school')),
  version TEXT NOT NULL,
  granted_at INTEGER NOT NULL,
  withdrawn_at INTEGER
);
CREATE INDEX connect_consent_learner ON connect_consent(learner_id);
CREATE TABLE connect_flag (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
-- Who did what. Ids and fixed words only: never a name, an answer, a login name or a PIN.
CREATE TABLE connect_audit (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  actor_role TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  org_id TEXT
);
CREATE INDEX connect_audit_at ON connect_audit(at);
