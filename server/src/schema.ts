import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** The original single saved game, kept so the owner's pre-multiplayer
 *  crawl, ladder, shards and upgrades carry into their player save. */
export const gameSaves = sqliteTable("game_saves", {
  id: integer("id").primaryKey(),
  state: text("state").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** One save per crawler: the owner, and everyone the game is shared with.
 *  The key comes from the verified viewer in the action, never the page. */
export const playerSaves = sqliteTable("player_saves", {
  playerKey: text("player_key").primaryKey(),
  state: text("state").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** A locked-in Versus backpack for one stage. Waiting entries are the live
 *  queue; finished ones stay as the player-pack pool for that stage, so a
 *  crawler who arrives later still meets a person before a bot. The
 *  opponent snapshot is only handed over when the battle starts. */
export const versusEntries = sqliteTable("versus_entries", {
  id: text("id").primaryKey(),
  playerKey: text("player_key").notNull(),
  stage: integer("stage").notNull(),
  status: text("status", { enum: ["waiting", "matched", "fallback", "cancelled", "expired"] }).notNull(),
  snapshot: text("snapshot").notNull(),
  opponentEntryId: text("opponent_entry_id"),
  opponentSnapshot: text("opponent_snapshot"),
  kind: text("kind", { enum: ["live", "player", "bot"] }),
  seed: integer("seed"),
  slot: integer("slot"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
