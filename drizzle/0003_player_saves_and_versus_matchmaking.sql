CREATE TABLE player_saves (
  player_key TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE versus_entries (
  id TEXT PRIMARY KEY,
  player_key TEXT NOT NULL,
  stage INTEGER NOT NULL,
  status TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  opponent_entry_id TEXT,
  opponent_snapshot TEXT,
  kind TEXT,
  seed INTEGER,
  slot INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX versus_entries_stage_status ON versus_entries (stage, status, created_at);
