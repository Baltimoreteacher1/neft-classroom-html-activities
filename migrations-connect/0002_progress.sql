CREATE TABLE connect_progress (
  classroom_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  activity_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  schema_version INTEGER NOT NULL CHECK(schema_version > 0),
  state TEXT NOT NULL,
  milestone TEXT NOT NULL,
  step INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  last_mutation TEXT NOT NULL,
  PRIMARY KEY(classroom_id,learner_id,activity_id),
  FOREIGN KEY(classroom_id,learner_id)
    REFERENCES connect_membership(classroom_id,learner_id) ON DELETE CASCADE
);
CREATE INDEX connect_progress_reporting ON connect_progress(classroom_id,updated_at DESC);
CREATE TABLE connect_progress_receipt (
  classroom_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  activity_id TEXT NOT NULL,
  mutation_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  PRIMARY KEY(classroom_id,learner_id,activity_id,mutation_id),
  FOREIGN KEY(classroom_id,learner_id,activity_id)
    REFERENCES connect_progress(classroom_id,learner_id,activity_id) ON DELETE CASCADE
);
