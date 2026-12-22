import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { OneScreen, useSpaceViewer } from "./sdk";
import { api } from "./api";
import { Battle } from "./Battle";
import { ClassSelect, DifficultySelect, MainMenu, QuitScreen, SettingsScreen } from "./Menu";
import {
COLS,
DEFAULT_SETTINGS,
EMPTY_VERSUS_RECORD,
ITEMS,
MAX_RANK,
UPGRADES,
activateRun,
availableMerges,
canPlace,
classDef,
difficultyDef,
def,
findSpot,
freshProfile,
makeDoors,
makeItem,
mergeResult,
newRun,
packStats,
recipesFor,
rollLoot,
rollShop,
rows,
runForMode,
size,
statLines,
tierMult,
touches,
type DifficultyId,
type Door,
type GameState,
type ItemDef,
type ItemInstance,
type RunSnapshot,
type VersusProgress,
} from "./game";
import { cleanProfile, packDye } from "./profileCatalog";
import { ProfileAvatar, ProfileScreen } from "./Profile";
import { PixelSprite } from "./sprites";
import { ArenaCard, Hearts, StagePips, VersusBattle, VersusIntro } from "./Versus";
import { MatchmakingScreen, kindLabel, matchFromResult } from "./Matchmaking";
import { VERSUS_BUILDS, VERSUS_DIFFICULTY, VERSUS_STAGES, botProfile, lockedSnapshot, newVersusRun } from "./arena";
import { Coin, Footprint, HpBar, ItemArt, Shard, Stars, tileStyle } from "./ui";

type Sheet = "shop" | "recipes" | "upgrades" | null;
type View = "menu" | "difficulty" | "class" | "versus" | "versusClass" | "profile" | "settings" | "quit" | "game";

interface Drag {
  uid: string;
  x: number;
  y: number;
  cellPx: number;
}

/** A ladder from an older save, brought under the new arena rules. The
 *  old game drew the next rival early and let you scout their whole bag;
 *  that rival is undrawn, because matchmaking now happens at lock-in. A
 *  battle already under way keeps its opponent, with a bot's profile. */
function cleanVersus(versus: VersusProgress | null | undefined, phase: GameState["phase"]): VersusProgress | null {
  if (!versus) return null;
  let opponent = phase === "battle" ? (versus.opponent ?? null) : null;
  if (opponent && !opponent.profile) {
    const build = VERSUS_BUILDS.find((item) => item.id === opponent?.buildId);
    opponent = {
      ...opponent,
      kind: "bot",
      profile: build ? botProfile(build) : cleanProfile({ name: opponent.rivalName }),
    };
  }
  return {
    ...versus,
    opponent,
    match: phase === "matchmaking" || phase === "battle" ? (versus.match ?? null) : null,
    history: versus.history ?? [],
  };
}

function cleanRun(run: RunSnapshot | null | undefined): RunSnapshot | null {
  if (!run) return null;
  return { ...run, versus: cleanVersus(run.versus, run.phase) };
}

export function App() {
  const viewer = useSpaceViewer();
  const load = useQuery({ queryKey: ["game"], queryFn: () => api.loadGame({}) });
  const [game, setGame] = useState<GameState | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [notice, setNotice] = useState("");
  const [drag, setDrag] = useState<Drag | null>(null);
  const [popUid, setPopUid] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [view, setView] = useState<View>("menu");
  const [pendingDifficulty, setPendingDifficulty] = useState<DifficultyId>("classic");
  const [profileFrom, setProfileFrom] = useState<"menu" | "game">("menu");
  const [queueBusy, setQueueBusy] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<{ uid: string; x: number; y: number } | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useMutation({
    mutationFn: (state: string) => api.saveGame({ state }),
    onError: () => flash("Couldn't save your run just now — keep playing and it will retry."),
  });
  const saveMutate = save.mutate;

  function flash(text: string) {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 3400);
  }

  useEffect(() => {
    if (game || !load.data) return;
    let restored: GameState | null = null;
    if (load.data.state) {
      try {
        const parsed = JSON.parse(load.data.state) as GameState;
        if (parsed.version === 1 && Array.isArray(parsed.items)) {
          // Runs saved before classes existed keep their pack, floor and
          // shards as a plain Crawler on Classic; runs saved before Versus
          // are simply a dungeon crawl with no ladder parked beside it.
          restored = {
            ...parsed,
            classId: parsed.classId ?? "crawler",
            difficulty: parsed.difficulty ?? "classic",
            settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
            runActive: parsed.runActive ?? true,
            mode: parsed.mode ?? "dungeon",
            versus: cleanVersus(parsed.versus, parsed.phase),
            inactiveRun: cleanRun(parsed.inactiveRun),
            versusRecord: { ...EMPTY_VERSUS_RECORD, ...parsed.versusRecord },
            profile: cleanProfile(parsed.profile),
          };
        }
      } catch {
        restored = null;
      }
    }
    setGame(restored ?? freshProfile());
  }, [game, load.data]);

  useEffect(() => {
    if (!game) return;
    const id = setTimeout(() => saveMutate(JSON.stringify(game)), 350);
    return () => clearTimeout(id);
  }, [game, saveMutate]);

  const stats = useMemo(() => (game ? packStats(game) : null), [game]);
  const merges = useMemo(() => (game ? availableMerges(game) : []), [game]);

  if (viewer?.you.role === "view") {
    return (
      <OneScreen maxWidth="32rem" className="stone-wall">
        <OneScreen.Fill>
          <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
            <PixelSprite name="backpack" className="h-32 w-32" title="A backpack, zipped shut" />
            <p className="font-display text-2xl font-black text-[var(--text)]">This backpack is view-only</p>
            <p className="max-w-[320px] text-sm leading-snug text-[var(--dim)]">
              You can admire the castle, but crawling, packing and Versus need use access from the crawler who
              shared the game.
            </p>
          </div>
        </OneScreen.Fill>
      </OneScreen>
    );
  }

  if (load.error && !game) {
    return (
      <OneScreen maxWidth="32rem" className="stone-wall">
        <OneScreen.Fill>
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <PixelSprite name="mimic" className="h-28 w-28" />
            <p className="font-display text-xl font-bold text-[var(--text)]">Your backpack won't open.</p>
            <p className="text-sm text-[var(--dim)]">The saved run couldn't be loaded.</p>
            <button type="button" onClick={() => load.refetch()} className="min-h-12 rounded-2xl bg-[var(--accent)] px-6 font-black text-[var(--on-accent)]">
              Try the zipper again
            </button>
          </div>
        </OneScreen.Fill>
      </OneScreen>
    );
  }

  if (!game || !stats) {
    return (
      <OneScreen maxWidth="32rem" className="stone-wall">
        <OneScreen.Fill>
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <div className="anim-bob">
              <PixelSprite name="hero" palette={{ a: "#6d5a9e", b: "#2f7d7a", c: "#f2a541" }} className="h-28 w-28" />
            </div>
            <p className="font-display text-lg font-bold text-[var(--text)]">Packing your backpack…</p>
          </div>
        </OneScreen.Fill>
      </OneScreen>
    );
  }

  const selected = game.items.find((i) => i.uid === selectedUid) ?? null;
  const rowCount = rows(game);
  const packed = game.items.filter((i) => i.x !== null);
  const stash = game.items.filter((i) => i.x === null);

  // ---------- pack actions ----------

  const replaceItem = (item: ItemInstance, extra: Partial<GameState> = {}) =>
    setGame({ ...game, ...extra, items: game.items.map((i) => (i.uid === item.uid ? item : i)) });

  function place(item: ItemInstance, x: number, y: number, rot = item.rot) {
    if (!canPlace(game as GameState, item, x, y, rot)) {
      flash(`${def(item).name} doesn't fit there. Rotate it, or make room.`);
      return false;
    }
    replaceItem({ ...item, x, y, rot });
    return true;
  }

  function doMerge(a: ItemInstance, b: ItemInstance) {
    const result = mergeResult(a, b);
    if (!result) return;
    const fresh = makeItem(result.defId, null, null, result.tier);
    const without: GameState = { ...game as GameState, items: (game as GameState).items.filter((i) => i.uid !== a.uid && i.uid !== b.uid) };
    // Keep it where the bigger ingredient lived, if it fits.
    const anchors = [a, b].filter((i) => i.x !== null);
    let placed: ItemInstance = fresh;
    for (const anchor of anchors) {
      if (anchor.x !== null && anchor.y !== null && canPlace(without, fresh, anchor.x, anchor.y, anchor.rot)) {
        placed = { ...fresh, x: anchor.x, y: anchor.y, rot: anchor.rot };
        break;
      }
    }
    if (placed.x === null && anchors.length > 0) {
      const spot = findSpot(without, fresh);
      if (spot) placed = { ...fresh, ...spot };
    }
    const discovered = result.recipe && !without.discovered.includes(result.defId)
      ? [...without.discovered, result.defId]
      : without.discovered;
    setGame({ ...without, items: [...without.items, placed], discovered });
    setSelectedUid(placed.uid);
    setPopUid(placed.uid);
    setSheet(null);
    flash(
      result.recipe
        ? `✦ ${def(a).name} + ${def(b).name} became ${ITEMS[result.defId]?.name}!`
        : result.tier >= MAX_RANK
          ? `✦ RANK ${MAX_RANK}! Your ${def(a).name} is as merged as matter allows.`
          : `✦ Two ${def(a).name}s merged into a Rank ${result.tier} one!`,
    );
    if ((game as GameState).settings.vibration) navigator.vibrate?.(result.tier >= MAX_RANK ? [40, 60, 40] : 30);
  }

  function sell(item: ItemInstance) {
    const value = Math.max(1, Math.floor((def(item).price * tierMult(item.tier)) / 2));
    setGame({ ...game as GameState, gold: (game as GameState).gold + value, items: (game as GameState).items.filter((i) => i.uid !== item.uid) });
    setSelectedUid(null);
    flash(`Sold ${def(item).name} for ${value} gold.`);
  }

  // ---------- drag and drop ----------

  function dropInfo(item: ItemInstance, clientX: number, clientY: number) {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const cell = rect.width / COLS;
    const { w, h } = size(item);
    const x = Math.round((clientX - (w * cell) / 2 - rect.left) / cell);
    const y = Math.round((clientY - (h * cell) / 2 - rect.top) / cell);
    const cellX = Math.floor((clientX - rect.left) / cell);
    const cellY = Math.floor((clientY - rect.top) / cell);
    const inside = clientX >= rect.left - 8 && clientX <= rect.right + 8 && clientY >= rect.top - 8 && clientY <= rect.bottom + 8;
    const under = (game as GameState).items.find(
      (i) => i.uid !== item.uid && i.x !== null && i.y !== null && cellX >= i.x && cellY >= i.y && cellX < i.x + size(i).w && cellY < i.y + size(i).h,
    );
    return { x, y, inside, below: clientY > rect.bottom + 8, mergeWith: under && mergeResult(item, under) ? under : null, ok: canPlace(game as GameState, item, x, y) };
  }

  const itemPointer = (item: ItemInstance) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      pressRef.current = { uid: item.uid, x: e.clientX, y: e.clientY };
      setSelectedUid(item.uid);
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const press = pressRef.current;
      if (!press || press.uid !== item.uid) return;
      if (!drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8) return;
      const rect = gridRef.current?.getBoundingClientRect();
      setDrag({ uid: item.uid, x: e.clientX, y: e.clientY, cellPx: rect ? rect.width / COLS : 46 });
    },
    onPointerUp: (e: ReactPointerEvent) => {
      pressRef.current = null;
      if (!drag || drag.uid !== item.uid) return;
      setDrag(null);
      const info = dropInfo(item, e.clientX, e.clientY);
      if (!info) return;
      if (info.mergeWith) return doMerge(item, info.mergeWith);
      if (info.inside) {
        if (info.ok) place(item, info.x, info.y);
        else flash(`${def(item).name} doesn't fit there. Drop it on a matching item to merge, or rotate it.`);
      } else if (info.below && item.x !== null) {
        replaceItem({ ...item, x: null, y: null });
      }
    },
    onPointerCancel: () => {
      pressRef.current = null;
      setDrag(null);
    },
  });

  const dragItem = drag ? game.items.find((i) => i.uid === drag.uid) : null;
  const dragInfo = drag && dragItem ? dropInfo(dragItem, drag.x, drag.y) : null;

  // ---------- run flow ----------

  function descend() {
    const g = game as GameState;
    if ((stats as NonNullable<typeof stats>).dps <= 0) {
      flash(g.mode === "versus" ? "Pack at least one weapon first — your rival definitely has." : "Pack at least one weapon first — the dungeon is not a picnic.");
      return;
    }
    setSelectedUid(null);
    if (g.mode === "versus") {
      void lockIn(g);
      return;
    }
    setGame({ ...g, phase: "doors", doors: g.doors.length ? g.doors : makeDoors(g.floor, g.difficulty) });
  }

  /** Lock the pack in and let the arena match it: a live crawler on this
   *  stage first, then a player pack, and a bot only if the stage is empty. */
  async function lockIn(g: GameState) {
    if (!g.versus || queueBusy) return;
    const snapshot = lockedSnapshot(g);
    if (!snapshot || snapshot.items.length === 0) {
      flash("Pack something first — an empty backpack is just a hat with straps.");
      return;
    }
    setQueueBusy(true);
    try {
      const result = await api.joinVersusQueue({ stage: g.floor, snapshot });
      setGame({
        ...g,
        phase: "matchmaking",
        versus: { ...g.versus, opponent: null, match: matchFromResult(g, result) },
      });
    } catch (cause) {
      flash(cause instanceof Error ? cause.message : "The arena could not take your entry just now. Try again.");
    } finally {
      setQueueBusy(false);
    }
  }

  function chooseDoor(door: Door) {
    const g = game as GameState;
    if (door.encounter) {
      setGame({ ...g, phase: "battle", encounter: door.encounter });
    } else if (door.kind === "rest") {
      const healed = Math.min((stats as NonNullable<typeof stats>).maxHp, Math.round(g.hp + (stats as NonNullable<typeof stats>).maxHp * difficultyDef(g.difficulty).restHeal));
      setGame({ ...g, phase: "pack", hp: healed, floor: g.floor + 1, doors: [], shop: rollShop(g.floor + 1, g.classId), bestFloor: Math.max(g.bestFloor, g.floor) });
      flash(`A quiet campfire. You heal to ${healed} and move deeper.`);
    } else {
      const gold = Math.round((10 + g.floor * 2) * difficultyDef(g.difficulty).gold);
      setGame({
        ...g, phase: "reward", gold: g.gold + gold, floor: g.floor + 1, doors: [], shop: rollShop(g.floor + 1, g.classId),
        bestFloor: Math.max(g.bestFloor, g.floor),
        reward: { title: "A forgotten stash", subtitle: "Whoever packed this had excellent taste.", gold, choices: rollLoot(3, g.classId) },
      });
    }
  }

  function finishBattle(win: boolean, heroHp: number) {
    const g = game as GameState;
    const enc = g.encounter;
    if (!enc) return;
    if (win) {
      const gold = enc.gold + (stats as NonNullable<typeof stats>).goldBonus;
      setGame({
        ...g, phase: "reward", hp: Math.max(1, heroHp), gold: g.gold + gold, floor: g.floor + 1,
        doors: [], encounter: null, shop: rollShop(g.floor + 1, g.classId), bestFloor: Math.max(g.bestFloor, g.floor),
        reward: {
          title: enc.boss ? `${enc.name}, unpacked!` : `Floor ${g.floor} cleared`,
          subtitle: enc.elite ? "Elite loot. Pick one thing for the pack." : "Pick one thing for the pack.",
          gold, choices: rollLoot(enc.elite || enc.boss ? 4 : 3, g.classId),
        },
      });
    } else {
      const earned = Math.max(1, Math.round((g.floor - 1 + Math.floor((g.floor - 1) / 5) * 3) * difficultyDef(g.difficulty).shards));
      setGame({ ...g, phase: "gameover", hp: 0, encounter: null, doors: [], shards: g.shards + earned, lastShards: earned, bestFloor: Math.max(g.bestFloor, g.floor - 1) });
    }
  }

  function finishVersusBattle(win: boolean) {
    const g = game as GameState;
    const v = g.versus;
    const opp = v?.opponent;
    if (!v || !opp) return;
    const stage = g.floor;
    const hearts = win ? v.hearts : v.hearts - 1;
    const wins = v.wins + (win ? 1 : 0);
    const losses = v.losses + (win ? 0 : 1);
    const history = [
      ...v.history,
      {
        stage,
        rivalName: opp.rivalName,
        classId: opp.classId,
        buildName: opp.buildName,
        difficulty: opp.difficulty,
        won: win,
        kind: opp.kind,
        profile: opp.profile,
        buildId: opp.buildId,
      },
    ];
    const record = {
      ...g.versusRecord,
      bestStage: Math.max(g.versusRecord.bestStage, stage),
      stageWins: g.versusRecord.stageWins + (win ? 1 : 0),
    };
    if (hearts <= 0 || stage >= VERSUS_STAGES) {
      const outcome = hearts <= 0 ? ("eliminated" as const) : win ? ("champion" as const) : ("finalist" as const);
      const earned = Math.max(1, wins + Math.floor(stage / 2) + (outcome === "champion" ? 6 : outcome === "finalist" ? 3 : 0));
      setGame({
        ...g, phase: "gameover", shards: g.shards + earned, lastShards: earned,
        versus: { ...v, hearts: Math.max(0, hearts), wins, losses, history, outcome, opponent: null, match: null },
        versusRecord: { ...record, championships: record.championships + (outcome === "champion" ? 1 : 0) },
      });
      return;
    }
    // The arena pays either way — more for a win, more for a meaner bot, and
    // a little extra for facing a person. Nobody is drawn for the next
    // stage yet: shopping is for the best pack you can make, not a counter
    // to a bag you were allowed to inspect.
    const gold =
      8 + stage + VERSUS_DIFFICULTY[opp.difficulty].gold + (opp.kind === "bot" ? 0 : 3) + (win ? 3 : 0) +
      (stats as NonNullable<typeof stats>).goldBonus;
    setGame({
      ...g, phase: "reward", hp: (stats as NonNullable<typeof stats>).maxHp, gold: g.gold + gold,
      floor: stage + 1, shop: rollShop(stage + 1, g.classId),
      versus: { ...v, hearts, wins, losses, history, opponent: null, match: null },
      versusRecord: record,
      reward: {
        title: win ? `Stage ${stage} won` : `Stage ${stage} lost`,
        subtitle: win
          ? `${opp.rivalName} zips up what's left and nods. Pick one thing for the pack.`
          : `${opp.rivalName} keeps the stage and a heart cracks — but the arena pays for the lesson. Pick one thing.`,
        gold, choices: rollLoot(win && opp.difficulty === "brutal" ? 4 : 3, g.classId),
      },
    });
  }

  function takeReward(defId: string | null) {
    const g = game as GameState;
    if (defId) {
      const item = makeItem(defId);
      setGame({ ...g, phase: "pack", reward: null, items: [...g.items, item] });
      setSelectedUid(item.uid);
      flash(`${ITEMS[defId]?.name} is in your stash — drag it into the pack.`);
    } else {
      setGame({ ...g, phase: "pack", reward: null, gold: g.gold + 5 });
    }
  }

  function buyUpgrade(id: "hp" | "gold" | "crit", cost: number) {
    const g = game as GameState;
    if (g.shards < cost) return;
    setGame({
      ...g, shards: g.shards - cost, meta: { ...g.meta, [id]: g.meta[id] + 1 },
      hp: id === "hp" && g.phase !== "gameover" ? g.hp + 12 : g.hp,
    });
  }

  const readyMerge = merges[0];
  const dye = packDye(game.profile);
  const cls = classDef(game.classId);
  const inVersus = game.mode === "versus" && game.versus !== null;
  const continueRun = (mode: "dungeon" | "versus") => {
    const next = activateRun(game, mode);
    if (!next) return;
    setGame(next);
    setSelectedUid(null);
    setSheet(null);
    setView("game");
  };
  const motionClass = game.settings.reduceMotion ? "reduce-motion" : "";

  if (view !== "game") {
    return (
      <OneScreen maxWidth="32rem" className={`stone-wall relative overflow-hidden text-[var(--text)] ${motionClass}`}>
        <OneScreen.Fill scroll>
          {view === "menu" && (
            <MainMenu
              game={game}
              dungeonRun={runForMode(game, "dungeon")}
              versusRun={runForMode(game, "versus")}
              onPlay={() => setView("difficulty")}
              onVersus={() => setView("versus")}
              onContinue={continueRun}
              onProfile={() => { setProfileFrom("menu"); setView("profile"); }}
              onSettings={() => setView("settings")}
              onQuit={() => setView("quit")}
            />
          )}
          {view === "difficulty" && (
            <DifficultySelect
              dungeonRun={runForMode(game, "dungeon")}
              onBack={() => setView("menu")}
              onPick={(id) => { setPendingDifficulty(id); setView("class"); }}
            />
          )}
          {view === "class" && (
            <ClassSelect
              difficulty={pendingDifficulty}
              onBack={() => setView("difficulty")}
              onPick={(id) => {
                setGame(newRun(game, id, pendingDifficulty));
                setSelectedUid(null);
                setSheet(null);
                setView("game");
                flash(`The ${classDef(id)?.name} shoulders a fresh backpack. ${difficultyDef(pendingDifficulty).dungeon} awaits.`);
              }}
            />
          )}
          {view === "versus" && (
            <VersusIntro
              game={game}
              run={runForMode(game, "versus")}
              onBack={() => setView("menu")}
              onStart={() => setView("versusClass")}
              onContinue={() => continueRun("versus")}
            />
          )}
          {view === "versusClass" && (
            <ClassSelect
              versus
              onBack={() => setView("versus")}
              onPick={(id) => {
                const next = newVersusRun(game, id);
                setGame(next);
                setSelectedUid(null);
                setSheet(null);
                setView("game");
                flash("Stage 1. Pack well — your rival is not drawn until you lock in, and a crawler on the stage comes before any bot.");
              }}
            />
          )}
          {view === "profile" && (
            <ProfileScreen
              game={game}
              onBack={() => setView(profileFrom)}
              onChange={(profile) => setGame({ ...game, profile: cleanProfile(profile) })}
            />
          )}
          {view === "settings" && (
            <SettingsScreen
              game={game}
              onBack={() => setView("menu")}
              onChange={(settings) => setGame({ ...game, settings })}
              onReset={() => { setGame(freshProfile(game.settings, game.profile)); setSelectedUid(null); setSheet(null); setView("menu"); flash("A brand-new backpack, empty as the day it was stitched."); }}
            />
          )}
          {view === "quit" && <QuitScreen game={game} onReturn={() => setView("menu")} />}
        </OneScreen.Fill>
        {notice && (
          <p role="status" className="anim-sheet pointer-events-none absolute inset-x-4 top-3 z-40 mx-auto max-w-[360px] rounded-2xl bg-[#241a2e]/95 px-4 py-2.5 text-center text-[13.5px] font-semibold text-[#f0e4c8] shadow-xl">
            {notice}
          </p>
        )}
      </OneScreen>
    );
  }

  return (
    <OneScreen maxWidth="32rem" className={`stone-wall relative overflow-hidden text-[var(--text)] ${motionClass}`}>
      {game.phase !== "battle" && game.phase !== "matchmaking" && (
        <header className="flex items-center gap-2.5 px-3.5 pb-1 pt-2.5">
          <button
            type="button"
            onClick={() => { setSheet(null); setSelectedUid(null); setProfileFrom("game"); setView("profile"); }}
            aria-label={`Your profile, ${game.profile.name}`}
            className="shrink-0 active:translate-y-0.5"
          >
            <ProfileAvatar profile={game.profile} className="h-12 w-12" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] font-black leading-tight">
              {inVersus && game.versus ? (
                <>
                  Stage {game.floor}
                  <span className="text-[12px] font-semibold text-[var(--dim)]"> of {VERSUS_STAGES} · {cls?.name ?? "Crawler"} · </span>
                  <Hearts hearts={game.versus.hearts} />
                  <span className="text-[12px] font-semibold text-[var(--dim)]"> · {game.versus.wins}–{game.versus.losses}</span>
                </>
              ) : (
                <>
                  Floor {game.floor}
                  {game.floor % 5 === 0 && game.phase === "pack" ? <span className="text-[#e05260]"> · boss below</span> : ""}
                  <span className="text-[12px] font-semibold text-[var(--dim)]">
                    {" "}· {cls?.name ?? "Crawler"} · {difficultyDef(game.difficulty).name}
                    {game.bestFloor > 0 ? ` · best ${game.bestFloor}` : ""}
                  </span>
                </>
              )}
            </p>
            <HpBar hp={inVersus ? stats.maxHp : Math.min(game.hp, stats.maxHp)} max={stats.maxHp} />
          </div>
          <span className="rounded-full border border-black/25 bg-[var(--surface)] px-2.5 py-1 text-sm">
            <Coin n={game.gold} />
          </span>
          <button
            type="button"
            onClick={() => setSheet("upgrades")}
            aria-label={`Permanent upgrades, ${game.shards} shards`}
            className="rounded-full border border-black/25 bg-[var(--surface)] px-2.5 py-1 text-sm"
          >
            <Shard n={game.shards} />
          </button>
          <button
            type="button"
            onClick={() => { setSheet(null); setSelectedUid(null); setView("menu"); }}
            aria-label="Main menu"
            className="min-h-10 rounded-full border border-black/25 bg-[var(--surface)] px-3 text-sm font-black"
          >
            ☰
          </button>
        </header>
      )}

      <OneScreen.Fill scroll={game.phase !== "battle"}>
        {game.phase === "pack" && (
          <main className="px-3.5 pb-4">
            {inVersus && game.versus && (
              <div className="flex flex-col gap-2.5 pb-3 pt-1">
                <StagePips versus={game.versus} stage={game.floor} />
                <ArenaCard game={game} />
              </div>
            )}
            {!game.seenHint && (
              <div className="mb-2.5 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[13.5px] leading-snug">
                <p className="flex-1">
                  Your backpack <em>is</em> your character. <strong>Drag</strong> things in, park gems next to weapons for synergies, and{" "}
                  <strong>drop matching pairs on each other to merge</strong> them into something better.
                </p>
                <button type="button" aria-label="Dismiss hint" onClick={() => setGame({ ...game, seenHint: true })} className="-mr-1 px-2 text-lg leading-none text-[var(--dim)]">
                  ×
                </button>
              </div>
            )}

            {readyMerge && game.settings.mergeHints && (
              <button
                type="button"
                onClick={() => setSelectedUid(readyMerge.a.uid)}
                className="mb-2.5 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-[#9a6414] bg-gradient-to-r from-[#ffe1a1] to-[#f2c063] px-3 py-1.5 text-[13.5px] font-bold text-[#4a2f05] shadow-[0_3px_0_rgba(0,0,0,.3)] active:translate-y-0.5"
              >
                ✦ Merge ready: {def(readyMerge.a).name} + {def(readyMerge.b).name} → {ITEMS[readyMerge.defId]?.name}
                {readyMerge.tier > 1 ? ` · Rank ${readyMerge.tier}` : ""}
                {merges.length > 1 ? <span className="opacity-70">(+{merges.length - 1} more)</span> : ""}
              </button>
            )}

            {/* ---- the backpack ---- */}
            <section aria-label="Your backpack" className="relative mt-3">
              <div aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rounded-t-full border-[7px] border-b-0" style={{ borderColor: dye.strap }} />
              <div className="leather relative rounded-[30px] p-3 pt-4" style={{ background: dye.background }}>
                <div aria-hidden className="pointer-events-none absolute inset-1.5 rounded-[25px] stitch" />
                <div ref={gridRef} className="relative" style={{ aspectRatio: `${COLS} / ${rowCount}` }}>
                  <div className="grid h-full gap-[3px]" style={{ gridTemplateColumns: `repeat(${COLS},1fr)`, gridTemplateRows: `repeat(${rowCount},1fr)` }}>
                    {Array.from({ length: COLS * rowCount }, (_, i) => {
                      const x = i % COLS;
                      const y = Math.floor(i / COLS);
                      const inFootprint =
                        dragItem && dragInfo?.inside &&
                        x >= dragInfo.x && y >= dragInfo.y && x < dragInfo.x + size(dragItem).w && y < dragInfo.y + size(dragItem).h;
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-label={`Backpack square column ${x + 1}, row ${y + 1}`}
                          className={`pack-cell min-h-0 ${inFootprint ? (dragInfo?.ok || dragInfo?.mergeWith ? "drop-ok" : "drop-bad") : ""}`}
                          onClick={() => {
                            if (selected) place(selected, x, y);
                          }}
                        />
                      );
                    })}
                  </div>
                  {packed.map((item) => {
                    const d = def(item);
                    const { w, h } = size(item);
                    const isMergeTarget = dragInfo?.mergeWith?.uid === item.uid;
                    const synergy = selected && selected.uid !== item.uid && touches(selected, item);
                    return (
                      <button
                        key={item.uid}
                        type="button"
                        aria-label={`${d.name}${item.tier > 1 ? `, rank ${item.tier} of ${MAX_RANK}` : ""}, packed`}
                        aria-pressed={selectedUid === item.uid}
                        {...itemPointer(item)}
                        className={`item-tile absolute rounded-[10px] ${popUid === item.uid ? "anim-pop" : ""} ${drag?.uid === item.uid ? "opacity-30" : ""}`}
                        style={{
                          ...tileStyle(d),
                          left: `calc(${((item.x ?? 0) / COLS) * 100}% + 2px)`,
                          top: `calc(${((item.y ?? 0) / rowCount) * 100}% + 2px)`,
                          width: `calc(${(w / COLS) * 100}% - 4px)`,
                          height: `calc(${(h / rowCount) * 100}% - 4px)`,
                          outline: isMergeTarget ? "3px solid #7ac74f" : selectedUid === item.uid ? "3px solid #ffd166" : synergy ? "2px dashed rgba(255,209,102,.85)" : undefined,
                          outlineOffset: 1,
                          zIndex: selectedUid === item.uid ? 5 : 2,
                        }}
                      >
                        <ItemArt d={d} tier={item.tier} rot={item.rot} />
                      </button>
                    );
                  })}
                </div>
              </div>
              <div aria-hidden className="mx-auto mt-1 flex w-2/3 justify-between">
                {[0, 1].map((i) => (
                  <span key={i} className="h-3.5 w-9 rounded-b-lg shadow-inner" style={{ background: dye.strap }} />
                ))}
              </div>
            </section>

            <p className="pt-2 text-center text-[13px] font-semibold tabular-nums text-[var(--dim)]">
              <span className="text-[var(--text)]">{stats.dps} damage/s</span> · {stats.block} block · {stats.crit}% crit
              {stats.haste ? ` · ${stats.haste}% faster` : ""}
              {stats.regen ? ` · +${stats.regen}/s regen` : ""} ·{" "}
              <span className={stats.synergies ? "text-[#f2b15c]" : ""}>
                {stats.synergies} {stats.synergies === 1 ? "synergy" : "synergies"}
              </span>
            </p>

            {cls && (
              <p className="pt-1 text-center text-[11.5px] font-semibold text-[var(--dim)]">
                {cls.passiveName}: {cls.passive}
              </p>
            )}

            {/* ---- stash ---- */}
            <section aria-label="Stash" className="pt-3">
              <h2 className="font-display text-[15px] font-black">
                Stash <span className="text-[12px] font-semibold text-[var(--dim)]">— drag things up into the pack; only packed things fight</span>
              </h2>
              {stash.length === 0 ? (
                <p className="py-3 text-sm text-[var(--dim)]">Everything's packed. The shop below has more.</p>
              ) : (
                <div className="flex flex-wrap gap-2 pt-2">
                  {stash.map((item) => {
                    const d = def(item);
                    return (
                      <button
                        key={item.uid}
                        type="button"
                        aria-label={`${d.name}${item.tier > 1 ? `, rank ${item.tier} of ${MAX_RANK}` : ""}, in stash`}
                        aria-pressed={selectedUid === item.uid}
                        {...itemPointer(item)}
                        className={`item-tile flex w-[76px] flex-col items-center rounded-2xl px-1 pb-1.5 pt-1 ${popUid === item.uid ? "anim-pop" : ""} ${drag?.uid === item.uid ? "opacity-30" : ""}`}
                        style={{ ...tileStyle(d), outline: selectedUid === item.uid ? "3px solid #ffd166" : undefined, outlineOffset: 1 }}
                      >
                        <span className="block h-12 w-12">
                          <ItemArt d={d} tier={item.tier} />
                        </span>
                        <span className="flex min-h-[26px] w-full items-start justify-center text-center text-[10.5px] font-bold leading-[1.15] text-[#2b1f3a]">{d.name}</span>
                        <Footprint w={size(item).w} h={size(item).h} />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </main>
        )}

        {game.phase === "doors" && (
          <main className="px-4 pb-6 pt-2">
            <h2 className="font-display text-center text-2xl font-black">
              {game.doors[0]?.kind === "boss" ? "Something big is breathing down there" : `Floor ${game.floor}: pick a door`}
            </h2>
            <p className="pb-4 pt-1 text-center text-sm text-[var(--dim)]">
              {game.doors[0]?.kind === "boss" ? "Boss floor. Your pack is as ready as it's going to get — or go repack." : "Every door goes deeper. Some pay better."}
            </p>
            <div className="flex flex-col gap-3">
              {game.doors.map((door) => (
                <button
                  key={door.id}
                  type="button"
                  onClick={() => chooseDoor(door)}
                  className={`flex items-center gap-3.5 rounded-3xl border-2 p-3.5 text-left shadow-[0_4px_0_rgba(0,0,0,.3)] active:translate-y-1 active:shadow-none ${
                    door.kind === "boss"
                      ? "border-[#9e2b3a] bg-gradient-to-r from-[#4a2030] to-[#33203e] text-[#f0e4c8]"
                      : door.kind === "elite"
                        ? "border-[#9a6414] bg-[var(--surface)]"
                        : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <span className="relative h-24 w-20 shrink-0">
                    <PixelSprite name="door" className="absolute inset-0 h-full w-full opacity-90" />
                    <span className="absolute inset-x-2 bottom-1 top-5">
                      {door.encounter ? (
                        <PixelSprite name={door.encounter.sprite} palette={door.encounter.palette} className="h-full w-full" />
                      ) : door.kind === "rest" ? (
                        <PixelSprite name="campfire" palette={{ c: "#f08a3c" }} className="h-full w-full" />
                      ) : (
                        <PixelSprite name="chest" className="h-full w-full" />
                      )}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block text-lg font-black leading-tight">
                      {door.label}
                      {door.kind === "elite" ? <span className="ml-2 rounded-full bg-[#f2a541] px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-wider text-[#4a2f05]">Elite</span> : ""}
                    </span>
                    <span className={`block text-[13px] ${door.kind === "boss" ? "text-[#cbb8d9]" : "text-[var(--dim)]"}`}>{door.desc}</span>
                    {door.encounter && (
                      <span className="block pt-1 text-[13px] font-bold tabular-nums">
                        {door.encounter.hp} health · hits for {door.encounter.dmg} · <Coin n={door.encounter.gold} />
                      </span>
                    )}
                  </span>
                  <span aria-hidden className="text-xl opacity-50">›</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setGame({ ...game, phase: "pack" })} className="mt-4 min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold">
              ← Repack first
            </button>
          </main>
        )}

        {game.phase === "matchmaking" && inVersus && (
          <MatchmakingScreen game={game} onChange={setGame} />
        )}

        {game.phase === "battle" &&
          (inVersus && game.versus?.opponent ? (
            <VersusBattle key={game.versus.opponent.kitId} game={game} opponent={game.versus.opponent} onFinish={finishVersusBattle} />
          ) : game.encounter ? (
            <Battle game={game} encounter={game.encounter} onFinish={finishBattle} />
          ) : null)}

        {game.phase === "reward" && game.reward && (
          <main className="px-4 pb-6 pt-2 text-center">
            <div className="anim-bob mx-auto w-28">
              <PixelSprite name="chest" className="w-full" title="Loot chest" />
            </div>
            <h2 className="font-display pt-1 text-2xl font-black">{game.reward.title}</h2>
            <p className="text-sm text-[var(--dim)]">{game.reward.subtitle}</p>
            <p className="pb-3 pt-1.5 text-base">
              +<Coin n={game.reward.gold} />
              {inVersus && (
                <span className="block pt-1.5 text-[13px] font-bold text-[var(--dim)]">
                  Stage {game.floor} is waiting — rival not drawn until you lock in, bag zipped either way.
                </span>
              )}
            </p>
            <div className="flex flex-col gap-2.5 text-left">
              {game.reward.choices.map((id) => {
                const d = ITEMS[id];
                return d ? <ItemCard key={id} d={d} actionLabel={`Take the ${d.name}`} action="Take" onAction={() => takeReward(id)} game={game} /> : null;
              })}
            </div>
            <button type="button" onClick={() => takeReward(null)} className="mt-3 min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold">
              Skip it all for +5 gold
            </button>
          </main>
        )}

        {game.phase === "gameover" && inVersus && game.versus && (
          <main className="px-4 pb-6 pt-3">
            <div className="text-center">
              <div className="arena-floor mx-auto block h-32 w-28 overflow-hidden rounded-3xl border-2 border-black/50 p-1.5">
                <PixelSprite
                  name={cls?.sprite ?? "hero"}
                  palette={cls?.palette}
                  className="h-full w-full"
                  title={game.versus.outcome === "champion" ? "You, champion of the ladder" : "You, zipping up after the ladder"}
                />
              </div>
              <h2 className="font-display pt-2 text-[26px] font-black leading-tight">
                {game.versus.outcome === "champion"
                  ? "Champion of the ladder"
                  : game.versus.outcome === "finalist"
                    ? "One stage from the crown"
                    : `Unzipped on stage ${game.floor}`}
              </h2>
              <p className="mx-auto max-w-[320px] pt-1 text-sm leading-snug text-[var(--dim)]">
                {game.versus.outcome === "champion"
                  ? "Ten stages, ten random backpacks, one still zipped. Yours."
                  : game.versus.outcome === "finalist"
                    ? "You climbed the whole ladder and the last rival kept the crown. The arena remembers finalists."
                    : "The ladder ends, the crawler doesn't. Every rival up there lost hearts learning the same lessons."}{" "}
                {game.versus.wins}–{game.versus.losses} · <Hearts hearts={game.versus.hearts} /> · you carried out{" "}
                <Shard n={game.lastShards} className="text-[var(--text)]" /> shards
              </p>
            </div>
            <div className="pt-4">
              <StagePips versus={game.versus} stage={game.floor} />
            </div>
            <h3 className="font-display pb-2 pt-4 text-lg font-black">The ladder you drew</h3>
            <div className="flex flex-col gap-1.5">
              {game.versus.history.map((h) => (
                <div key={h.stage} className="flex items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                  <span
                    aria-hidden
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] font-black text-white ${h.won ? "bg-[#57a84b]" : "bg-[#d94f4f]"}`}
                  >
                    {h.won ? "✓" : "✕"}
                  </span>
                  {h.profile ? (
                    <ProfileAvatar profile={cleanProfile(h.profile)} className="h-11 w-11" />
                  ) : (
                    <PixelSprite name={classDef(h.classId)?.sprite ?? "hero"} palette={classDef(h.classId)?.palette} className="h-9 w-9 shrink-0" />
                  )}
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[13.5px] font-bold">
                      Stage {h.stage} · {h.rivalName}
                    </span>
                    <span className="block text-[11.5px] text-[var(--dim)]">
                      {h.kind ? kindLabel(h.kind) : "Rival"} ·{" "}
                      {h.kind === "bot" || !h.kind ? `${VERSUS_DIFFICULTY[h.difficulty].name} ` : ""}
                      {classDef(h.classId)?.name}
                      {h.kind === "bot" ? ` · ${h.buildName}` : ""} · {h.won ? "won" : "lost"}
                    </span>
                  </span>
                </div>
              ))}
            </div>
            <h3 className="font-display pb-2 pt-5 text-lg font-black">Spend shards, come back stronger</h3>
            <UpgradeList game={game} onBuy={buyUpgrade} onBigPack={() => setGame({ ...game, shards: game.shards - 14, meta: { ...game.meta, bigPack: true } })} />
            <button
              type="button"
              onClick={() => { setSelectedUid(null); setView("versusClass"); }}
              className="mt-5 min-h-14 w-full rounded-2xl bg-[var(--accent)] text-lg font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
            >
              Climb a new ladder
              <span className="block text-[12px] font-bold opacity-80">A fresh class, ten fresh draws</span>
            </button>
            <button
              type="button"
              onClick={() => setView("menu")}
              className="mt-2.5 min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold"
            >
              Main menu
            </button>
          </main>
        )}

        {game.phase === "gameover" && !inVersus && (
          <main className="px-4 pb-6 pt-3">
            <div className="text-center">
              <PixelSprite name="mimic" className="mx-auto h-28 w-28" title="The dungeon, keeping your backpack" />
              <h2 className="font-display pt-1 text-[26px] font-black leading-tight">Unzipped on floor {game.floor}</h2>
              <p className="mx-auto max-w-[300px] pt-1 text-sm text-[var(--dim)]">
                The run ends, the crawler doesn't. You carried out <Shard n={game.lastShards} className="text-[var(--text)]" /> shards
                {game.bestFloor ? ` · best floor ${game.bestFloor}` : ""} · run {game.runs}
              </p>
            </div>
            <h3 className="font-display pb-2 pt-5 text-lg font-black">Spend shards, come back stronger</h3>
            <UpgradeList game={game} onBuy={buyUpgrade} onBigPack={() => setGame({ ...game, shards: game.shards - 14, meta: { ...game.meta, bigPack: true } })} />
            <button
              type="button"
              onClick={() => { setSelectedUid(null); setView("difficulty"); }}
              className="mt-5 min-h-14 w-full rounded-2xl bg-[var(--accent)] text-lg font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
            >
              Pack a new backpack
              <span className="block text-[12px] font-bold opacity-80">Pick a dungeon and a class</span>
            </button>
            <button
              type="button"
              onClick={() => setView("menu")}
              className="mt-2.5 min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold"
            >
              Main menu
            </button>
          </main>
        )}
      </OneScreen.Fill>

      {game.phase === "pack" && (
        <nav className="flex gap-2 px-3.5 pb-3.5 pt-1.5" aria-label="Game actions">
          <button type="button" onClick={() => setSheet("shop")} className="flex min-h-14 flex-1 flex-col items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-black leading-none shadow-[0_3px_0_rgba(0,0,0,.3)] active:translate-y-0.5">
            Shop
            <span className="pt-1 text-[11px] font-semibold text-[var(--dim)]"><Coin n={game.gold} /></span>
          </button>
          <button type="button" onClick={() => setSheet("recipes")} className="flex min-h-14 flex-1 flex-col items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-black leading-none shadow-[0_3px_0_rgba(0,0,0,.3)] active:translate-y-0.5">
            Merges
            <span className="pt-1 text-[11px] font-semibold text-[var(--dim)]">{recipesFor(game.classId).filter((r) => game.discovered.includes(r.result)).length}/{recipesFor(game.classId).length} found</span>
          </button>
          <button
            type="button"
            onClick={descend}
            disabled={queueBusy}
            className="min-h-14 flex-[1.5] rounded-2xl bg-[var(--accent)] px-2 text-[17px] font-black leading-tight text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.4)] active:translate-y-1 active:shadow-none disabled:opacity-60"
          >
            {inVersus ? (queueBusy ? "Locking in…" : "Find rival ⚔") : "Descend ↓"}
            <span className="block text-[11px] font-bold opacity-80">
              {inVersus
                ? `stage ${game.floor} · real crawlers first`
                : `floor ${game.floor}${game.floor % 5 === 0 ? " · boss" : ""}`}
            </span>
          </button>
        </nav>
      )}

      {/* ---- selected item ---- */}
      {selected && game.phase === "pack" && !sheet && !drag && (
        <SelectedPanel
          key={selected.uid}
          game={game}
          item={selected}
          onClose={() => setSelectedUid(null)}
          onMerge={doMerge}
          onSell={() => sell(selected)}
          onRotate={() => {
            const rot = !selected.rot;
            if (selected.x !== null && selected.y !== null) {
              if (canPlace(game, selected, selected.x, selected.y, rot)) replaceItem({ ...selected, rot });
              else {
                const spot = findSpot(game, { ...selected, rot });
                if (spot) replaceItem({ ...selected, ...spot, rot });
                else flash("No room to rotate it in the pack. Stash it first, or make space.");
              }
            } else replaceItem({ ...selected, rot });
          }}
          onPackToggle={() => {
            if (selected.x !== null) replaceItem({ ...selected, x: null, y: null });
            else {
              const spot = findSpot(game, selected);
              if (spot) replaceItem({ ...selected, ...spot });
              else flash("The pack is full. Merge something, sell something, or shuffle.");
            }
          }}
        />
      )}

      {/* ---- sheets ---- */}
      {sheet && (
        <div className="absolute inset-0 z-30 flex items-end bg-black/55" role="dialog" aria-modal="true" aria-label={sheet === "shop" ? "Shop" : sheet === "recipes" ? "Merge recipes" : "Permanent upgrades"}>
          <button type="button" aria-label="Close panel" className="absolute inset-0 h-full w-full cursor-default" onClick={() => setSheet(null)} />
          <div className="anim-sheet relative max-h-[88%] w-full overflow-y-auto rounded-t-[26px] border-t-4 border-[#5d371e] bg-[var(--surface)] px-4 pb-6 pt-3 shadow-2xl">
            <div className="flex items-center justify-between pb-1">
              <h2 className="font-display text-[22px] font-black">
                {sheet === "shop" ? "The goblin's shop" : sheet === "recipes" ? "Merge recipes" : "Permanent upgrades"}
              </h2>
              <button type="button" aria-label="Close" onClick={() => setSheet(null)} className="min-h-10 min-w-10 rounded-full bg-[var(--surface2)] text-xl font-bold">
                ×
              </button>
            </div>

            {sheet === "shop" && (
              <>
                <p className="pb-3 text-[13px] text-[var(--dim)]">
                  “No refunds. Some exchanges. Fine, refunds.” {cls ? `${cls.name} gear only, fresh` : "Fresh stock"} every {inVersus ? "stage" : "floor"}. You have <Coin n={game.gold} className="text-[var(--text)]" />.
                </p>
                <div className="flex flex-col gap-2.5">
                  {game.shop.map((id, i) => {
                    const d = id ? ITEMS[id] : null;
                    if (!d) return <p key={i} className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-3 text-sm text-[var(--dim)]">Sold. The goblin looks smug.</p>;
                    return (
                      <ItemCard
                        key={`${i}-${id}`}
                        d={d}
                        game={game}
                        actionLabel={`Buy ${d.name} for ${d.price} gold`}
                        action={<Coin n={d.price} />}
                        disabled={game.gold < d.price}
                        onAction={() => {
                          const item = makeItem(d.id);
                          setGame({ ...game, gold: game.gold - d.price, items: [...game.items, item], shop: game.shop.map((s, j) => (j === i ? null : s)) });
                          flash(`${d.name} is in your stash.`);
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex gap-2 pt-3.5">
                  <button
                    type="button"
                    disabled={game.gold < 2}
                    onClick={() => setGame({ ...game, gold: game.gold - 2, shop: rollShop(game.floor, game.classId) })}
                    className="min-h-12 flex-1 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface2)] font-bold disabled:opacity-40"
                  >
                    New stock · 2 gold
                  </button>
                  {!inVersus && (
                    <button
                      type="button"
                      disabled={game.gold < 4 || game.hp >= stats.maxHp}
                      onClick={() => setGame({ ...game, gold: game.gold - 4, hp: Math.min(stats.maxHp, game.hp + 20) })}
                      className="min-h-12 flex-1 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface2)] font-bold disabled:opacity-40"
                    >
                      Bandage +20 · 4 gold
                    </button>
                  )}
                </div>
              </>
            )}

            {sheet === "recipes" && (
              <>
                <p className="pb-3 text-[13px] leading-snug text-[var(--dim)]">
                  Drop one ingredient on the other — or tap Merge here. Two of the <em>same</em> thing also merge into the next Rank — all the way to Rank {MAX_RANK}, where one item does the work of a whole backpack. Recipe merges keep the higher Rank of their ingredients.
                </p>
                {merges.length > 0 && (
                  <>
                    <h3 className="font-display pb-1.5 font-black text-[#f2b15c]">Ready to merge right now</h3>
                    <div className="flex flex-col gap-2 pb-4">
                      {merges.map((m) => (
                        <div key={`${m.a.uid}-${m.b.uid}`} className="flex items-center gap-1.5 rounded-2xl border-2 border-[#9a6414] bg-[#ffe9bd] p-2.5 text-[#4a2f05]">
                          <MiniTile d={def(m.a)} tier={m.a.tier} />
                          <span aria-hidden className="font-black">+</span>
                          <MiniTile d={def(m.b)} tier={m.b.tier} />
                          <span aria-hidden className="font-black">→</span>
                          {ITEMS[m.defId] && <MiniTile d={ITEMS[m.defId] as ItemDef} tier={m.tier} />}
                          <span className="min-w-0 flex-1 text-[13px] font-bold leading-tight">
                            {ITEMS[m.defId]?.name}
                            {m.tier > 1 ? ` · Rank ${m.tier}` : ""}
                          </span>
                          <button type="button" onClick={() => doMerge(m.a, m.b)} aria-label={`Merge ${def(m.a).name} and ${def(m.b).name} into ${ITEMS[m.defId]?.name}`} className="min-h-11 shrink-0 rounded-xl bg-[#c97a1e] px-3.5 font-black text-white shadow-[0_3px_0_rgba(0,0,0,.3)]">
                            Merge
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <h3 className="font-display pb-1.5 font-black">All recipes</h3>
                <div className="flex flex-col gap-1.5">
                  {recipesFor(game.classId).map((r) => {
                    const a = ITEMS[r.a];
                    const b = ITEMS[r.b];
                    const out = ITEMS[r.result];
                    if (!a || !b || !out) return null;
                    const have = (id: string) => game.items.some((i) => i.defId === id);
                    return (
                      <div key={r.result} className={`flex items-center gap-2 rounded-2xl p-2 ${game.discovered.includes(r.result) ? "bg-[var(--surface2)]" : ""}`}>
                        <span className={have(r.a) ? "" : "opacity-45"}><MiniTile d={a} /></span>
                        <span aria-hidden className="text-[var(--dim)]">+</span>
                        <span className={have(r.b) ? "" : "opacity-45"}><MiniTile d={b} /></span>
                        <span aria-hidden className="text-[var(--dim)]">→</span>
                        <MiniTile d={out} />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block text-[13.5px] font-bold">
                            {out.name} {game.discovered.includes(r.result) ? <span className="text-[#57a84b]">✓</span> : ""}
                          </span>
                          <span className="block text-[11.5px] leading-snug text-[var(--dim)]">{a.name} + {b.name} · {statLines(out)[0]}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {sheet === "upgrades" && (
              <>
                <p className="pb-3 text-[13px] text-[var(--dim)]">
                  Shards come from finished crawls and Versus ladders — deeper floors, bosses and stage wins pay more. You have <Shard n={game.shards} className="text-[var(--text)]" />.
                </p>
                <UpgradeList game={game} onBuy={buyUpgrade} onBigPack={() => setGame({ ...game, shards: game.shards - 14, meta: { ...game.meta, bigPack: true } })} />
                <div className="pt-5">
                  {confirmAbandon ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => { setSheet(null); setSelectedUid(null); setConfirmAbandon(false); setView(inVersus ? "versusClass" : "difficulty"); }}
                        className="min-h-12 flex-1 rounded-2xl bg-[#d94f4f] font-black text-white"
                      >
                        Yes, choose anew
                      </button>
                      <button type="button" onClick={() => setConfirmAbandon(false)} className="min-h-12 flex-1 rounded-2xl border-2 border-[var(--border)] font-bold">
                        {inVersus ? "Keep climbing" : "Keep crawling"}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmAbandon(true)} className="min-h-11 w-full text-sm font-semibold text-[var(--dim)] underline underline-offset-4">
                      {inVersus ? "Start a new ladder — pick a class" : "Start a new run — pick a dungeon and class"}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* drag ghost */}
      {drag && dragItem && (
        <div
          className="pointer-events-none fixed z-50 rounded-[10px]"
          style={{
            ...tileStyle(def(dragItem)),
            left: drag.x - (size(dragItem).w * drag.cellPx) / 2,
            top: drag.y - (size(dragItem).h * drag.cellPx) / 2,
            width: size(dragItem).w * drag.cellPx,
            height: size(dragItem).h * drag.cellPx,
            outline: dragInfo?.mergeWith ? "3px solid #7ac74f" : "2px solid #ffd166",
            transform: "scale(1.06) rotate(-2deg)",
          }}
        >
          <ItemArt d={def(dragItem)} tier={dragItem.tier} rot={dragItem.rot} />
          {dragInfo?.mergeWith && (
            <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#57a84b] px-2.5 py-0.5 text-[12px] font-black text-white shadow">
              ✦ Merge!
            </span>
          )}
        </div>
      )}

      {notice && (
        <p role="status" className="anim-sheet pointer-events-none absolute inset-x-4 top-3 z-40 mx-auto max-w-[360px] rounded-2xl bg-[#241a2e]/95 px-4 py-2.5 text-center text-[13.5px] font-semibold text-[#f0e4c8] shadow-xl">
          {notice}
        </p>
      )}
    </OneScreen>
  );
}

function MiniTile({ d, tier = 1 }: { d: ItemDef; tier?: number }) {
  return (
    <span className="block h-10 w-10 shrink-0 rounded-[9px]" style={tileStyle(d)} title={d.name}>
      <ItemArt d={d} tier={tier} />
    </span>
  );
}

function mergeHint(game: GameState, d: ItemDef): string | null {
  const probe = makeItem(d.id);
  for (const item of game.items) {
    const m = mergeResult(probe, item);
    if (m) return m.recipe ? `Merges with your ${def(item).name} → ${ITEMS[m.defId]?.name}` : `You own one — merge for a Rank ${m.tier} version`;
  }
  return null;
}

function ItemCard({
  d,
  game,
  action,
  actionLabel,
  onAction,
  disabled,
}: {
  d: ItemDef;
  game: GameState;
  action: ReactNode;
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
}) {
  const hint = game.settings.mergeHints ? mergeHint(game, d) : null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-[0_2px_0_rgba(0,0,0,.18)]">
      <span className="block h-16 w-16 shrink-0 rounded-2xl" style={tileStyle(d)}>
        <ItemArt d={d} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-display flex items-center gap-2 font-black leading-tight">
          {d.name} <Footprint w={d.w} h={d.h} />
        </span>
        <span className="block text-[12.5px] leading-snug text-[var(--dim)]">{statLines(d).join(" · ")}</span>
        {hint && <span className="block pt-0.5 text-[12px] font-bold text-[#f2b15c]">✦ {hint}</span>}
      </span>
      <button
        type="button"
        aria-label={actionLabel}
        disabled={disabled}
        onClick={onAction}
        className="min-h-12 shrink-0 rounded-xl bg-[var(--accent)] px-3.5 font-black text-[var(--on-accent)] shadow-[0_3px_0_rgba(0,0,0,.35)] active:translate-y-0.5 disabled:opacity-35"
      >
        {action}
      </button>
    </div>
  );
}

function UpgradeList({
  game,
  onBuy,
  onBigPack,
}: {
  game: GameState;
  onBuy: (id: "hp" | "gold" | "crit", cost: number) => void;
  onBigPack: () => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {UPGRADES.map((u) => {
        const level = game.meta[u.id];
        const cost = u.base + level * 2;
        const maxed = level >= u.max;
        return (
          <div key={u.id} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <span className="min-w-0 flex-1">
              <span className="font-display block font-black leading-tight">
                {u.name} <span className="text-[12px] text-[var(--dim)]">{"●".repeat(level)}{"○".repeat(u.max - level)}</span>
              </span>
              <span className="block text-[12.5px] text-[var(--dim)]">{u.desc}</span>
            </span>
            <button
              type="button"
              disabled={maxed || game.shards < cost}
              onClick={() => onBuy(u.id, cost)}
              aria-label={maxed ? `${u.name} is maxed` : `Buy ${u.name} for ${cost} shards`}
              className="min-h-11 shrink-0 rounded-xl bg-[#3c6a7d] px-3.5 font-black text-white shadow-[0_3px_0_rgba(0,0,0,.35)] disabled:opacity-35"
            >
              {maxed ? "Max" : <Shard n={cost} />}
            </button>
          </div>
        );
      })}
      <div className="flex items-center gap-3 rounded-2xl border-2 border-[#9a6414] bg-[var(--surface)] p-3">
        <span className="min-w-0 flex-1">
          <span className="font-display block font-black leading-tight">A Bigger Backpack</span>
          <span className="block text-[12.5px] text-[var(--dim)]">A whole extra row of squares. Forever. The dream.</span>
        </span>
        <button
          type="button"
          disabled={game.meta.bigPack || game.shards < 14}
          onClick={onBigPack}
          aria-label={game.meta.bigPack ? "Bigger backpack owned" : "Buy a bigger backpack for 14 shards"}
          className="min-h-11 shrink-0 rounded-xl bg-[#3c6a7d] px-3.5 font-black text-white shadow-[0_3px_0_rgba(0,0,0,.35)] disabled:opacity-35"
        >
          {game.meta.bigPack ? "Owned" : <Shard n={14} />}
        </button>
      </div>
    </div>
  );
}

function SelectedPanel({
  game,
  item,
  onClose,
  onMerge,
  onSell,
  onRotate,
  onPackToggle,
}: {
  game: GameState;
  item: ItemInstance;
  onClose: () => void;
  onMerge: (a: ItemInstance, b: ItemInstance) => void;
  onSell: () => void;
  onRotate: () => void;
  onPackToggle: () => void;
}) {
  const d = def(item);
  const partners = game.items
    .filter((i) => i.uid !== item.uid)
    .map((i) => ({ other: i, result: mergeResult(item, i) }))
    .filter((p) => p.result !== null)
    .filter((p, i, arr) => arr.findIndex((q) => q.other.defId === p.other.defId) === i);
  const neighbors = item.x !== null ? game.items.filter((i) => i.uid !== item.uid && touches(item, i)) : [];
  const sellValue = Math.max(1, Math.floor((d.price * tierMult(item.tier)) / 2));

  return (
    <div className="anim-sheet absolute inset-x-3 bottom-3 z-20 rounded-[22px] border-2 border-[#5d371e] bg-[var(--surface)] p-3.5 shadow-2xl" role="dialog" aria-label={`${d.name} details`}>
      <div className="flex items-start gap-3">
        <span className="block h-16 w-16 shrink-0 rounded-2xl" style={tileStyle(d)}>
          <ItemArt d={d} tier={item.tier} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display flex items-center gap-2 text-lg font-black leading-tight">
            {d.name} <Stars tier={item.tier} className="text-sm" /> <Footprint w={size(item).w} h={size(item).h} />
          </p>
          <p className="text-[12px] font-black leading-snug text-[#f2b15c]">
            Rank {item.tier} of {MAX_RANK}
            {item.tier >= MAX_RANK ? " — fully merged!" : " — merge a duplicate to rank it up"}
          </p>
          <p className="text-[13px] font-semibold leading-snug">{statLines(d, item.tier).join(" · ")}</p>
          <p className="text-[12.5px] italic leading-snug text-[var(--dim)]">{d.flavor}</p>
          {neighbors.length > 0 && (
            <p className="pt-0.5 text-[12px] font-bold text-[#f2b15c]">Touching: {neighbors.map((n) => def(n).name).join(", ")}</p>
          )}
          {item.x === null && <p className="pt-0.5 text-[12px] text-[var(--dim)]">Tap a square in the pack to place it, or drag it up.</p>}
        </div>
        <button type="button" aria-label="Close item details" onClick={onClose} className="-mr-1 -mt-1 min-h-10 min-w-10 rounded-full bg-[var(--surface2)] text-xl font-bold">
          ×
        </button>
      </div>

      {partners.map(({ other, result }) =>
        result ? (
          <button
            key={other.uid}
            type="button"
            onClick={() => onMerge(item, other)}
            className="mt-2.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#9a6414] bg-gradient-to-r from-[#ffe1a1] to-[#f2c063] px-3 font-black text-[#4a2f05] shadow-[0_3px_0_rgba(0,0,0,.3)] active:translate-y-0.5"
          >
            ✦ Merge with {def(other).name} → {ITEMS[result.defId]?.name}
            {result.tier > 1 ? ` · Rank ${result.tier}` : ""}
          </button>
        ) : null,
      )}

      <div className="flex gap-2 pt-2.5">
        <button type="button" onClick={onPackToggle} className="min-h-12 flex-[1.3] rounded-xl bg-[var(--accent)] font-black text-[var(--on-accent)] shadow-[0_3px_0_rgba(0,0,0,.35)]">
          {item.x !== null ? "To stash" : "Pack it"}
        </button>
        <button type="button" onClick={onRotate} aria-label={`Rotate ${d.name}`} className="min-h-12 flex-1 rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] font-bold">
          ⟳ Rotate
        </button>
        <button type="button" onClick={onSell} aria-label={`Sell ${d.name} for ${sellValue} gold`} className="min-h-12 flex-1 rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] font-bold">
          Sell <Coin n={sellValue} />
        </button>
      </div>
    </div>
  );
}
