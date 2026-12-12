CREATE TABLE connect_voice_profile (
  teacher_id TEXT PRIMARY KEY REFERENCES connect_adult(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL UNIQUE,
  provider_id TEXT UNIQUE,
  consent_at INTEGER NOT NULL,
  consent_version INTEGER NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending', 'active', 'paused', 'revoked', 'deleted')),
  languages TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(languages)),
  classrooms TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(classrooms)),
  updated_at INTEGER NOT NULL
);

CREATE TABLE connect_voice_event (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES connect_adult(id) ON DELETE CASCADE,
  consent_version INTEGER NOT NULL,
  event TEXT NOT NULL CHECK (event IN ('consented', 'withdrawn', 'deleted')),
  logged_at INTEGER NOT NULL
);

CREATE TABLE connect_voice_preview (
  profile_id TEXT NOT NULL REFERENCES connect_voice_profile(profile_id) ON UPDATE CASCADE ON DELETE CASCADE,
  locale TEXT NOT NULL CHECK(locale IN ('en','es')),
  PRIMARY KEY (profile_id, locale)
);

CREATE TABLE connect_voice_budget (
  reservation_id TEXT PRIMARY KEY,
  object_key TEXT NOT NULL,
  teacher_id TEXT NOT NULL REFERENCES connect_adult(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  characters INTEGER NOT NULL CHECK (characters > 0),
  created_at INTEGER NOT NULL
);

CREATE INDEX connect_voice_budget_month_teacher ON connect_voice_budget(month,teacher_id);
CREATE INDEX connect_voice_budget_object ON connect_voice_budget(object_key,created_at);
