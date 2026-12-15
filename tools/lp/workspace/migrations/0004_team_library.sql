-- School team library: lesson outlines and curriculum scopes shared within one school, by grade team.
-- Content is the same allowlisted outline shape as sync (ids, enums, screened words). Who added and who approved are
-- random member ids, never names. A row lives and dies with its school.
CREATE TABLE workspace_org_item (
  org_id TEXT NOT NULL REFERENCES workspace_org(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('lesson', 'scope')),
  item_id TEXT NOT NULL,
  grade TEXT NOT NULL CHECK(grade IN ('K','1','2','3','4','5','6','7','8','9','10','11','12')),
  data TEXT NOT NULL CHECK(json_valid(data) AND length(data) <= 8192),
  added_by TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  approved_by TEXT,
  approved_at INTEGER,
  PRIMARY KEY(org_id, kind, item_id)
);
CREATE INDEX workspace_org_item_grade ON workspace_org_item(org_id, grade, kind);
