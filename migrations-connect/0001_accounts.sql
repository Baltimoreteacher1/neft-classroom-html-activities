CREATE TABLE connect_adult (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK(role IN ('teacher', 'family')),
  google_sub TEXT NOT NULL,
  email_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(role, google_sub)
);
CREATE TABLE connect_classroom (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES connect_adult(id),
  name TEXT NOT NULL,
  grade_band TEXT NOT NULL CHECK(grade_band IN ('K-2','3-5','6-8','9-12','adult')),
  created_at INTEGER NOT NULL,
  archived_at INTEGER
);
CREATE INDEX connect_classroom_teacher ON connect_classroom(teacher_id, archived_at);
CREATE TABLE connect_learner (
  id TEXT PRIMARY KEY,
  alias TEXT NOT NULL,
  home_classroom_id TEXT NOT NULL REFERENCES connect_classroom(id),
  created_at INTEGER NOT NULL,
  preferences TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE connect_membership (
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id),
  learner_id TEXT NOT NULL REFERENCES connect_learner(id),
  PRIMARY KEY(classroom_id, learner_id)
);
CREATE INDEX connect_membership_learner ON connect_membership(learner_id, classroom_id);
CREATE TABLE connect_family_link (
  classroom_id TEXT NOT NULL,
  family_id TEXT NOT NULL REFERENCES connect_adult(id),
  learner_id TEXT NOT NULL,
  PRIMARY KEY(classroom_id, family_id, learner_id),
  FOREIGN KEY(classroom_id, learner_id) REFERENCES connect_membership(classroom_id, learner_id) ON DELETE CASCADE
);
CREATE INDEX connect_family_caregiver ON connect_family_link(family_id, learner_id);
CREATE TABLE connect_session (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK(role IN ('teacher', 'student', 'family')),
  subject_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX connect_session_subject ON connect_session(role, subject_id);
CREATE INDEX connect_session_expiry ON connect_session(expires_at);
CREATE TABLE connect_oauth (
  state_hash TEXT PRIMARY KEY,
  browser_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('teacher', 'family')),
  verifier TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX connect_oauth_expiry ON connect_oauth(expires_at);
CREATE TABLE connect_invite (
  code_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('student', 'classroom', 'family')),
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id),
  learner_id TEXT,
  email_hash TEXT,
  remaining INTEGER NOT NULL CHECK(remaining >= 0),
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  last_claim TEXT,
  CHECK((kind = 'classroom' AND learner_id IS NULL AND email_hash IS NULL) OR
        (kind = 'student' AND learner_id IS NOT NULL AND email_hash IS NULL) OR
        (kind = 'family' AND learner_id IS NOT NULL AND email_hash IS NOT NULL)),
  FOREIGN KEY(classroom_id, learner_id) REFERENCES connect_membership(classroom_id, learner_id) ON DELETE CASCADE
);
CREATE INDEX connect_invite_class ON connect_invite(classroom_id, kind, learner_id);
CREATE INDEX connect_invite_expiry ON connect_invite(expires_at);
CREATE TABLE connect_rate (
  bucket TEXT NOT NULL,
  window INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY(bucket, window)
);
CREATE INDEX connect_rate_expiry ON connect_rate(window);
CREATE TABLE connect_assignment (
  id TEXT PRIMARY KEY,
  classroom_id TEXT NOT NULL REFERENCES connect_classroom(id),
  activity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  due_at INTEGER,
  created_at INTEGER NOT NULL,
  archived_at INTEGER
);
CREATE INDEX connect_assignment_class ON connect_assignment(classroom_id, archived_at);
