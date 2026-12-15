-- Teacher Workspace membership records. A separate database (binding WORKSPACE_DB) from Connect.
-- teacher_id is Connect's random adult id: no name, email address or student record is stored here.
CREATE TABLE workspace_account (
  teacher_id TEXT PRIMARY KEY,
  customer_id TEXT UNIQUE,
  created_at INTEGER NOT NULL
);
CREATE TABLE workspace_subscription (
  teacher_id TEXT PRIMARY KEY REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  subscription_id TEXT NOT NULL UNIQUE,
  plan_id TEXT,
  status TEXT NOT NULL,
  period_start INTEGER NOT NULL,
  period_end INTEGER NOT NULL,
  cancel_at INTEGER,
  -- When this state was asked for. An answer to an older question never replaces a newer one.
  synced_at INTEGER NOT NULL
);
-- Full refunds, kept apart from the subscription so they may arrive in any order.
CREATE TABLE workspace_refund (
  teacher_id TEXT PRIMARY KEY REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  charged_at INTEGER NOT NULL
);
-- What arrived and what happened to it. Never the payload, an amount or a person's details.
CREATE TABLE workspace_billing_event (
  event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  processed_at INTEGER,
  outcome TEXT NOT NULL CHECK(outcome IN ('received', 'applied', 'unmatched'))
);
CREATE INDEX workspace_billing_event_outcome ON workspace_billing_event(outcome, received_at);
CREATE TABLE workspace_sync (
  teacher_id TEXT NOT NULL REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('plan', 'prefs')),
  item_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  data TEXT NOT NULL CHECK(json_valid(data)),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(teacher_id, kind, item_id)
);
CREATE TABLE workspace_org (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  seat_limit INTEGER NOT NULL CHECK(seat_limit > 0),
  created_at INTEGER NOT NULL
);
CREATE TABLE workspace_org_member (
  org_id TEXT NOT NULL REFERENCES workspace_org(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  member_id TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK(role IN ('owner', 'teacher')),
  joined_at INTEGER NOT NULL,
  PRIMARY KEY(org_id, teacher_id)
);
CREATE INDEX workspace_org_member_teacher ON workspace_org_member(teacher_id);
CREATE TABLE workspace_org_seat (
  org_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  assigned_at INTEGER NOT NULL,
  PRIMARY KEY(org_id, teacher_id),
  FOREIGN KEY(org_id, teacher_id)
    REFERENCES workspace_org_member(org_id, teacher_id) ON DELETE CASCADE
);
CREATE TABLE workspace_org_invite (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  org_id TEXT NOT NULL REFERENCES workspace_org(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('owner', 'teacher')),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  used_at INTEGER,
  -- Set by the one accept that won, so its member and seat rows follow from that claim only.
  claim TEXT UNIQUE
);
CREATE INDEX workspace_org_invite_org ON workspace_org_invite(org_id, expires_at);
CREATE TABLE workspace_org_pack (
  org_id TEXT NOT NULL REFERENCES workspace_org(id) ON DELETE CASCADE,
  pack_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  added_at INTEGER NOT NULL,
  PRIMARY KEY(org_id, pack_id)
);
CREATE TABLE workspace_grant (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES workspace_account(teacher_id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK(source IN ('staff')),
  plan_id TEXT NOT NULL,
  granted_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX workspace_grant_teacher ON workspace_grant(teacher_id, expires_at);
-- Every staff action. No foreign key: the record outlives the account it is about.
CREATE TABLE workspace_audit (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL CHECK(action IN ('grant', 'revoke')),
  grant_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  logged_at INTEGER NOT NULL
);
CREATE TABLE workspace_rate (
  bucket TEXT NOT NULL,
  window INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY(bucket, window)
);
