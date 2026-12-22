// Browser-only replacement for the Muse server actions in
// server/src/actions.ts. GitHub Pages can't run a server, so:
//   - the save lives in this browser's localStorage;
//   - Versus has no other crawlers to find, so every lock-in goes straight
//     to a hand-packed arena bot, exactly what the server did when nobody
//     else was on the stage.
// The function names, arguments and answers match the old actions, so the
// screens are unchanged.

type ClassId = "knight" | "ranger" | "mage" | "alchemist";

interface Profile {
  name: string;
  motto: string;
  iconId: string;
  frameId: string;
  bannerId: string;
  titleId: string;
  accentId: string;
  charmId: string;
  packDyeId: string;
}

export interface VersusSnapshot {
  profile: Profile;
  classId: ClassId;
  items: { uid: string; defId: string; tier: number; x: number; y: number; rot: boolean }[];
  meta: { hp: number; gold: number; crit: number; bigPack: boolean };
  hearts: number;
  wins: number;
  losses: number;
}

interface Preview {
  profile: Profile;
  classId: ClassId;
  hearts: number;
  wins: number;
  losses: number;
}

export interface MatchResponse {
  entryId: string;
  status: "searching" | "found";
  kind: "live" | "player" | "bot" | null;
  seed: number | null;
  slot: 0 | 1 | null;
  sameStageCount: number;
  opponent: Preview | null;
}

const SAVE_KEY = "backpack-crawls:save";
const ENTRIES_KEY = "backpack-crawls:versus-entries";

const newSeed = () => Math.floor(Math.random() * 2_147_483_646) + 1;
const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

interface LocalEntry {
  id: string;
  stage: number;
  status: "fallback" | "cancelled";
  seed: number;
}

function readEntries(): LocalEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(ENTRIES_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? (parsed as LocalEntry[]) : [];
  } catch {
    return [];
  }
}

function writeEntries(entries: LocalEntry[]) {
  // Only the last few matter: a match in progress and its neighbours.
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries.slice(-20)));
}

function ownEntry(entryId: string): LocalEntry {
  const entry = readEntries().find((item) => item.id === entryId);
  if (!entry) throw new Error("That arena entry is not yours, or it has already been swept up.");
  return entry;
}

function botMatch(entry: LocalEntry): MatchResponse {
  return {
    entryId: entry.id,
    status: "found",
    kind: "bot",
    seed: entry.seed,
    slot: 0,
    sameStageCount: 0,
    opponent: null,
  };
}

export const api = {
  async loadGame(_args: Record<string, never>): Promise<{ state: string | null }> {
    return { state: localStorage.getItem(SAVE_KEY) };
  },

  async saveGame(args: { state: string }): Promise<{ ok: boolean }> {
    // Refuse anything that is not a JSON object, so a bad write can never
    // replace a good save with something the game cannot load.
    const parsed: unknown = JSON.parse(args.state);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("That save data was not a game state.");
    }
    localStorage.setItem(SAVE_KEY, args.state);
    return { ok: true };
  },

  async versusLobby(_args: { stage: number }): Promise<{ players: (Preview & { phase: string })[] }> {
    return { players: [] };
  },

  async joinVersusQueue(args: { stage: number; snapshot: VersusSnapshot }): Promise<MatchResponse> {
    if (!args.snapshot.items.length) throw new Error("The arena could not take your entry just now.");
    const entry: LocalEntry = { id: newId(), stage: args.stage, status: "fallback", seed: newSeed() };
    writeEntries([...readEntries().filter((item) => item.status !== "cancelled"), entry]);
    return botMatch(entry);
  },

  async versusMatchStatus(args: { entryId: string }): Promise<MatchResponse> {
    return botMatch(ownEntry(args.entryId));
  },

  async fallbackVersusMatch(args: { entryId: string }): Promise<MatchResponse> {
    return botMatch(ownEntry(args.entryId));
  },

  async cancelVersusQueue(args: { entryId: string }): Promise<{ ok: boolean }> {
    writeEntries(readEntries().map((item) => (item.id === args.entryId ? { ...item, status: "cancelled" } : item)));
    return { ok: true };
  },

  async revealVersusOpponent(_args: { entryId: string }): Promise<{ snapshot: VersusSnapshot | null }> {
    // Bots carry their own kit; there is never a player pack to hand over.
    return { snapshot: null };
  },
};

type Api = typeof api;
export type ApiRequest<_A extends Api, K extends keyof Api> = Parameters<Api[K]>[0];
export type ApiResponse<_A extends Api, K extends keyof Api> = Awaited<ReturnType<Api[K]>>;
