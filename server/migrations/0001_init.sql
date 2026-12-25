CREATE TABLE groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  owner_id TEXT NOT NULL
);

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  nick TEXT NOT NULL,
  rank TEXT NOT NULL DEFAULT 'E',
  level INTEGER NOT NULL DEFAULT 1,
  joined_at INTEGER NOT NULL
);
CREATE INDEX members_group ON members (group_id);

CREATE TABLE scores (
  member_id TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  week TEXT NOT NULL,
  score INTEGER NOT NULL,
  beaten INTEGER NOT NULL,
  PRIMARY KEY (member_id, week)
) WITHOUT ROWID;
