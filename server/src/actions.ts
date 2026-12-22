import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, inArray, lt, ne } from "drizzle-orm";
import * as schema from "./schema";

// Backpack Crawls is shared: the owner and everyone they share it with each
// keep their own crawler, and Versus matchmaking puts real crawlers on the
// same stage against each other before it ever reaches for a bot.
//
// The order of the arena, every time a pack locks in:
//   1. A live crawler already waiting on that stage.
//   2. A short wait, if another crawler is packing for that stage.
//   3. That crawler's pack, or the most recent player pack locked in for
//      the stage, when the timing misses.
//   4. A hand-packed bot, only when the stage is genuinely empty.
// A match preview never carries items or stats. The opponent snapshot is
// handed over by revealVersusOpponent when the battle actually starts.

const profileSchema = z.object({
  name: z.string().trim().min(1).max(24),
  motto: z.string().trim().max(80),
  iconId: z.string().min(1).max(40),
  frameId: z.string().min(1).max(40),
  bannerId: z.string().min(1).max(40),
  titleId: z.string().min(1).max(40),
  accentId: z.string().min(1).max(40),
  charmId: z.string().min(1).max(40),
  packDyeId: z.string().min(1).max(40),
});

const metaSchema = z.object({
  hp: z.number().int().min(0).max(20),
  gold: z.number().int().min(0).max(20),
  crit: z.number().int().min(0).max(20),
  bigPack: z.boolean(),
});

const snapshotSchema = z.object({
  profile: profileSchema,
  classId: z.enum(["knight", "ranger", "mage", "alchemist"]),
  items: z
    .array(
      z.object({
        uid: z.string().min(1).max(80),
        defId: z.string().min(1).max(60),
        tier: z.number().int().min(1).max(5),
        x: z.number().int().min(0).max(6),
        y: z.number().int().min(0).max(5),
        rot: z.boolean(),
      }),
    )
    .min(1)
    .max(42),
  meta: metaSchema,
  hearts: z.number().int().min(0).max(4),
  wins: z.number().int().min(0).max(10),
  losses: z.number().int().min(0).max(10),
});

type Snapshot = z.infer<typeof snapshotSchema>;
type Entry = typeof schema.versusEntries.$inferSelect;

const previewSchema = z.object({
  profile: profileSchema,
  classId: z.enum(["knight", "ranger", "mage", "alchemist"]),
  hearts: z.number(),
  wins: z.number(),
  losses: z.number(),
});

const matchResponse = z.object({
  entryId: z.string(),
  status: z.enum(["searching", "found"]),
  kind: z.enum(["live", "player", "bot"]).nullable(),
  seed: z.number().nullable(),
  slot: z.union([z.literal(0), z.literal(1)]).nullable(),
  sameStageCount: z.number(),
  opponent: previewSchema.nullable(),
});

const DEFAULT_PROFILE = {
  name: "Crawler",
  motto: "Packed, merged, and only slightly over the weight limit.",
  iconId: "backpack",
  frameId: "torch-gold",
  bannerId: "crescent-castle",
  titleId: "backpack-crawler",
  accentId: "torch",
  charmId: "clover",
  packDyeId: "trail-leather",
};

/** Who is playing, from the verified viewer — never from the page. */
function playerKey(ctx: Ctx): string {
  const viewer = ctx.viewer;
  if (viewer?.source === "peer") return `peer:${viewer.museId}`;
  if (!viewer || viewer.isOwner) return "owner";
  if (viewer.source === "local") return `local:${viewer.userId}`;
  return `share:${viewer.tokenId}`;
}

// ---- reading other crawlers' Versus runs out of their saves ----

const looseItem = z.object({
  uid: z.string(),
  defId: z.string(),
  tier: z.number(),
  x: z.number().nullable(),
  y: z.number().nullable(),
  rot: z.boolean(),
});
const looseRun = z.object({
  mode: z.string(),
  phase: z.string(),
  floor: z.number(),
  items: z.array(looseItem).default([]),
  classId: z.string(),
  runActive: z.boolean().default(false),
  versus: z
    .object({
      hearts: z.number().default(4),
      wins: z.number().default(0),
      losses: z.number().default(0),
    })
    .nullable()
    .optional(),
});
const looseState = looseRun.extend({
  profile: z
    .object({
      name: z.string().optional(),
      motto: z.string().optional(),
      iconId: z.string().optional(),
      frameId: z.string().optional(),
      bannerId: z.string().optional(),
      titleId: z.string().optional(),
      accentId: z.string().optional(),
      charmId: z.string().optional(),
      packDyeId: z.string().optional(),
    })
    .optional(),
  meta: z
    .object({
      hp: z.number().optional(),
      gold: z.number().optional(),
      crit: z.number().optional(),
      bigPack: z.boolean().optional(),
    })
    .optional(),
  inactiveRun: looseRun.nullable().optional(),
});

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, Math.round(value)));

interface SavedVersus {
  phase: string;
  floor: number;
  updatedAt: Date;
  snapshot: Snapshot;
}

function versusFromSave(row: typeof schema.playerSaves.$inferSelect): SavedVersus | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.state);
  } catch {
    return null;
  }
  const state = looseState.safeParse(parsed);
  if (!state.success) return null;
  const run =
    state.data.mode === "versus" && state.data.runActive
      ? state.data
      : state.data.inactiveRun?.mode === "versus" && state.data.inactiveRun.runActive
        ? state.data.inactiveRun
        : null;
  if (!run || !run.versus) return null;
  const profile = { ...DEFAULT_PROFILE, ...(state.data.profile ?? {}) };
  const snapshot = snapshotSchema.safeParse({
    profile: {
      ...profile,
      name: profile.name.trim().slice(0, 24) || DEFAULT_PROFILE.name,
      motto: profile.motto.trim().slice(0, 80),
    },
    classId: run.classId,
    items: run.items
      .filter((item) => item.x !== null && item.y !== null)
      .slice(0, 42)
      .map((item) => ({
        uid: item.uid.slice(0, 80),
        defId: item.defId.slice(0, 60),
        tier: clamp(item.tier, 1, 5),
        x: clamp(item.x ?? 0, 0, 6),
        y: clamp(item.y ?? 0, 0, 5),
        rot: item.rot,
      })),
    meta: {
      hp: clamp(state.data.meta?.hp ?? 0, 0, 20),
      gold: clamp(state.data.meta?.gold ?? 0, 0, 20),
      crit: clamp(state.data.meta?.crit ?? 0, 0, 20),
      bigPack: state.data.meta?.bigPack ?? false,
    },
    hearts: clamp(run.versus.hearts, 0, 4),
    wins: clamp(run.versus.wins, 0, 10),
    losses: clamp(run.versus.losses, 0, 10),
  });
  if (!snapshot.success) return null;
  return { phase: run.phase, floor: run.floor, updatedAt: row.updatedAt, snapshot: snapshot.data };
}

/** Other crawlers whose Versus ladder is on this stage right now. */
async function sameStagePlayers(ctx: Ctx, selfKey: string, stage: number): Promise<SavedVersus[]> {
  const rows = await ctx.db<typeof schema>().select().from(schema.playerSaves);
  return rows
    .filter((row) => row.playerKey !== selfKey)
    .flatMap((row) => {
      const run = versusFromSave(row);
      return run && run.floor === stage && ["pack", "reward", "matchmaking", "battle"].includes(run.phase)
        ? [run]
        : [];
    })
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

// ---- the queue ----

const newSeed = () => Math.floor(Math.random() * 2_147_483_646) + 1;

async function getEntry(ctx: Ctx, id: string): Promise<Entry | null> {
  const [row] = await ctx
    .db<typeof schema>()
    .select()
    .from(schema.versusEntries)
    .where(eq(schema.versusEntries.id, id));
  return row ?? null;
}

async function waitingOpponent(ctx: Ctx, entry: Entry): Promise<Entry | null> {
  const [row] = await ctx
    .db<typeof schema>()
    .select()
    .from(schema.versusEntries)
    .where(
      and(
        eq(schema.versusEntries.stage, entry.stage),
        eq(schema.versusEntries.status, "waiting"),
        ne(schema.versusEntries.playerKey, entry.playerKey),
      ),
    )
    .orderBy(asc(schema.versusEntries.createdAt))
    .limit(1);
  return row ?? null;
}

/** Pair two waiting crawlers. The earlier pack takes side 0, and both
 *  clients get the same seed, so the seeded battle agrees on the winner. */
async function matchLive(ctx: Ctx, entry: Entry, other: Entry): Promise<Entry | null> {
  const db = ctx.db<typeof schema>();
  const seed = newSeed();
  const entryFirst = entry.createdAt.getTime() <= other.createdAt.getTime();
  const claimed = await db
    .update(schema.versusEntries)
    .set({
      status: "matched",
      kind: "live",
      opponentEntryId: entry.id,
      opponentSnapshot: entry.snapshot,
      seed,
      slot: entryFirst ? 1 : 0,
      updatedAt: new Date(),
    })
    .where(and(eq(schema.versusEntries.id, other.id), eq(schema.versusEntries.status, "waiting")))
    .returning();
  if (claimed.length === 0) return null;
  const [mine] = await db
    .update(schema.versusEntries)
    .set({
      status: "matched",
      kind: "live",
      opponentEntryId: other.id,
      opponentSnapshot: other.snapshot,
      seed,
      slot: entryFirst ? 0 : 1,
      updatedAt: new Date(),
    })
    .where(eq(schema.versusEntries.id, entry.id))
    .returning();
  return mine ?? entry;
}

/** No live crawler locked in: a player pack from this stage if there is
 *  one, and a bot only when the stage is genuinely empty. */
async function fallback(ctx: Ctx, entry: Entry): Promise<Entry> {
  if (entry.status === "matched" || entry.status === "fallback") return entry;
  const waiting = await waitingOpponent(ctx, entry);
  if (waiting) {
    const live = await matchLive(ctx, entry, waiting);
    if (live) return live;
  }
  const db = ctx.db<typeof schema>();
  const current = await sameStagePlayers(ctx, entry.playerKey, entry.stage);
  // Someone packing for the stage first, then someone already fighting it.
  const here =
    current.find((run) => run.phase === "pack" || run.phase === "reward") ?? current[0];
  let opponentSnapshot: string | null = here ? JSON.stringify(here.snapshot) : null;
  let opponentEntryId: string | null = null;
  if (!opponentSnapshot) {
    const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const [recent] = await db
      .select()
      .from(schema.versusEntries)
      .where(
        and(
          eq(schema.versusEntries.stage, entry.stage),
          ne(schema.versusEntries.playerKey, entry.playerKey),
          inArray(schema.versusEntries.status, ["matched", "fallback", "expired"]),
          gt(schema.versusEntries.createdAt, since),
        ),
      )
      .orderBy(desc(schema.versusEntries.createdAt))
      .limit(1);
    if (recent) {
      opponentSnapshot = recent.snapshot;
      opponentEntryId = recent.id;
    }
  }
  const [mine] = await db
    .update(schema.versusEntries)
    .set({
      status: "fallback",
      kind: opponentSnapshot ? "player" : "bot",
      opponentEntryId,
      opponentSnapshot,
      seed: newSeed(),
      slot: 0,
      updatedAt: new Date(),
    })
    .where(eq(schema.versusEntries.id, entry.id))
    .returning();
  return mine ?? entry;
}

function matchResult(entry: Entry, sameStageCount: number): z.infer<typeof matchResponse> {
  const found = entry.status === "matched" || entry.status === "fallback";
  let opponent: z.infer<typeof previewSchema> | null = null;
  if (found && entry.opponentSnapshot) {
    const snapshot = snapshotSchema.safeParse(JSON.parse(entry.opponentSnapshot));
    if (snapshot.success) {
      const { profile, classId, hearts, wins, losses } = snapshot.data;
      opponent = { profile, classId, hearts, wins, losses };
    }
  }
  return {
    entryId: entry.id,
    status: found ? "found" : "searching",
    kind: found ? entry.kind : null,
    seed: found ? entry.seed : null,
    slot: entry.slot === 1 ? 1 : entry.slot === 0 ? 0 : null,
    sameStageCount,
    opponent,
  };
}

async function ownEntry(ctx: Ctx, entryId: string): Promise<Entry> {
  const entry = await getEntry(ctx, entryId);
  if (!entry || entry.playerKey !== playerKey(ctx)) {
    throw new Error("That arena entry is not yours, or it has already been swept up.");
  }
  return entry;
}

export const Actions = {
  loadGame: defineAction({
    description:
      "Loads this crawler's saved Backpack Crawls game (profile, current runs and permanent upgrades) as JSON, or null when they have not played yet.",
    request: z.object({}),
    response: z.object({ state: z.string().nullable() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const key = playerKey(ctx);
      const [row] = await db.select().from(schema.playerSaves).where(eq(schema.playerSaves.playerKey, key));
      if (row) return { state: row.state };
      // The owner's crawl from before the game had more than one crawler.
      if (key === "owner") {
        const [legacy] = await db.select().from(schema.gameSaves).where(eq(schema.gameSaves.id, 1));
        return { state: legacy?.state ?? null };
      }
      return { state: null };
    },
  }),

  saveGame: defineAction({
    description: "Saves this crawler's Backpack Crawls game state JSON so their runs continue where they left off.",
    request: z.object({ state: z.string().min(2).max(200_000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      // Refuse anything that is not a JSON object, so a bad write can never
      // replace a good save with something the client cannot load.
      const parsed: unknown = JSON.parse(args.state);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        throw new Error("That save data was not a game state.");
      }
      const key = playerKey(ctx);
      await ctx
        .db<typeof schema>()
        .insert(schema.playerSaves)
        .values({ playerKey: key, state: args.state, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.playerSaves.playerKey,
          set: { state: args.state, updatedAt: new Date() },
        });
      // Another crawler reaching your stage should show up in your arena.
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  versusLobby: defineAction({
    description:
      "Lists the other crawlers whose Versus ladder is on a stage right now, with their profiles but never their backpacks.",
    request: z.object({ stage: z.number().int().min(1).max(10) }),
    response: z.object({
      players: z.array(previewSchema.extend({ phase: z.string() })),
    }),
    async handler(ctx, args) {
      const players = await sameStagePlayers(ctx, playerKey(ctx), args.stage);
      return {
        players: players.slice(0, 8).map((run) => ({
          profile: run.snapshot.profile,
          classId: run.snapshot.classId,
          hearts: run.snapshot.hearts,
          wins: run.snapshot.wins,
          losses: run.snapshot.losses,
          phase: run.phase,
        })),
      };
    },
  }),

  joinVersusQueue: defineAction({
    description:
      "Locks this crawler's packed backpack in for a Versus stage and matches them with a real crawler on that stage before any bot.",
    request: z.object({
      stage: z.number().int().min(1).max(10),
      snapshot: snapshotSchema,
    }),
    response: matchResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const key = playerKey(ctx);
      // A queue entry whose crawler closed the game should not hold a stage.
      await db
        .update(schema.versusEntries)
        .set({ status: "expired", updatedAt: new Date() })
        .where(
          and(
            eq(schema.versusEntries.status, "waiting"),
            lt(schema.versusEntries.createdAt, new Date(Date.now() - 90_000)),
          ),
        );
      await db
        .update(schema.versusEntries)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(and(eq(schema.versusEntries.playerKey, key), eq(schema.versusEntries.status, "waiting")));

      const [inserted] = await db
        .insert(schema.versusEntries)
        .values({
          id: crypto.randomUUID(),
          playerKey: key,
          stage: args.stage,
          status: "waiting",
          snapshot: JSON.stringify(args.snapshot),
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      if (!inserted) throw new Error("The arena could not take your entry just now.");
      let entry = inserted;

      const waiting = await waitingOpponent(ctx, entry);
      if (waiting) {
        entry = (await matchLive(ctx, entry, waiting)) ?? entry;
      }
      const here = await sameStagePlayers(ctx, key, args.stage);
      if (entry.status === "waiting" && !here.some((run) => run.phase === "pack" || run.phase === "reward")) {
        // Nobody is packing for this stage, so there is no one to wait for:
        // a player pack if the stage has one, otherwise a bot.
        entry = await fallback(ctx, entry);
      }
      ctx.invalidateQueries();
      return matchResult(entry, here.length);
    },
  }),

  versusMatchStatus: defineAction({
    description: "Reports whether a waiting Versus entry has been matched, without revealing the opponent's backpack.",
    request: z.object({ entryId: z.string().min(1).max(80) }),
    response: matchResponse,
    async handler(ctx, args) {
      const entry = await ownEntry(ctx, args.entryId);
      const here = await sameStagePlayers(ctx, entry.playerKey, entry.stage);
      return matchResult(entry, here.length);
    },
  }),

  fallbackVersusMatch: defineAction({
    description:
      "Ends the wait for a Versus entry: a live crawler if one just locked in, else a player pack from the stage, else a bot.",
    request: z.object({ entryId: z.string().min(1).max(80) }),
    response: matchResponse,
    async handler(ctx, args) {
      const entry = await fallback(ctx, await ownEntry(ctx, args.entryId));
      const here = await sameStagePlayers(ctx, entry.playerKey, entry.stage);
      ctx.invalidateQueries();
      return matchResult(entry, here.length);
    },
  }),

  cancelVersusQueue: defineAction({
    description: "Takes a waiting Versus entry back out of the arena queue so the crawler can keep packing.",
    request: z.object({ entryId: z.string().min(1).max(80) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const entry = await ownEntry(ctx, args.entryId);
      if (entry.status === "waiting" || entry.status === "expired") {
        await ctx
          .db<typeof schema>()
          .update(schema.versusEntries)
          .set({ status: "cancelled", updatedAt: new Date() })
          .where(eq(schema.versusEntries.id, entry.id));
        ctx.invalidateQueries();
      }
      return { ok: true };
    },
  }),

  revealVersusOpponent: defineAction({
    description:
      "Hands over the matched opponent's packed backpack at the moment the battle starts, and not before.",
    request: z.object({ entryId: z.string().min(1).max(80) }),
    response: z.object({ snapshot: snapshotSchema.nullable() }),
    async handler(ctx, args) {
      const entry = await ownEntry(ctx, args.entryId);
      if (!entry.opponentSnapshot || (entry.status !== "matched" && entry.status !== "fallback")) {
        return { snapshot: null };
      }
      const snapshot = snapshotSchema.safeParse(JSON.parse(entry.opponentSnapshot));
      return { snapshot: snapshot.success ? snapshot.data : null };
    },
  }),
} satisfies ActionsModule;
