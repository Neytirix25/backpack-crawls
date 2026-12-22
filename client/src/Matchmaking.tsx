import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { VERSUS_BUILDS, VERSUS_DIFFICULTY, VERSUS_STAGES, drawVersusOpponent, kitItems } from "./arena";
import { classDef, packStats, type GameState, type VersusMatch, type VersusOpponent } from "./game";
import { cleanProfile } from "./profileCatalog";
import { VersusBanner } from "./Profile";
import { PixelSprite } from "./sprites";
import { Hearts, StagePips } from "./Versus";

type MatchResult = ApiResponse<typeof api, "joinVersusQueue">;

export const MATCH_WAIT_MS = 30_000;

/** A server match as the game keeps it. Human previews arrive with no items
 *  at all; a bot is drawn here and its kit is left empty until the battle,
 *  so there is no bag on this screen to peek into either way. */
export function matchFromResult(game: GameState, result: MatchResult, startedAt = Date.now()): VersusMatch {
  const stage = game.floor;
  let opponent: VersusOpponent | null = null;
  if (result.status === "found" && result.kind === "bot") {
    const previous = game.versus?.history[game.versus.history.length - 1];
    const bot = drawVersusOpponent(stage, previous?.buildId || undefined);
    opponent = {
      ...bot,
      items: [],
      seed: result.seed ?? 1,
      slot: 0,
      entryId: result.entryId,
    };
  } else if (result.status === "found" && result.kind && result.opponent) {
    const profile = cleanProfile(result.opponent.profile);
    opponent = {
      kitId: result.entryId,
      stage,
      classId: result.opponent.classId,
      buildId: "",
      buildName: result.kind === "live" ? "Live crawler" : "Player pack",
      rivalName: profile.name,
      tagline: profile.motto,
      difficulty: "classic",
      items: [],
      kind: result.kind,
      profile,
      seed: result.seed ?? 1,
      slot: result.slot ?? 0,
      entryId: result.entryId,
      hearts: result.opponent.hearts,
      wins: result.opponent.wins,
      losses: result.opponent.losses,
    };
  }
  return {
    entryId: result.entryId,
    stage,
    status: result.status,
    kind: result.kind,
    opponent,
    sameStageCount: result.sameStageCount,
    startedAt,
  };
}

export function kindLabel(kind: VersusOpponent["kind"]): string {
  return kind === "live" ? "Live player" : kind === "player" ? "Player pack" : "Arena bot";
}

export function MatchmakingScreen({
  game,
  onChange,
}: {
  game: GameState;
  onChange: (game: GameState) => void;
}) {
  const versus = game.versus;
  const match = versus?.match ?? null;
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const fallbackStarted = useRef(false);

  const status = useQuery({
    queryKey: ["versus-match", match?.entryId ?? "none"],
    queryFn: () => api.versusMatchStatus({ entryId: match?.entryId as string }),
    enabled: match?.status === "searching",
  });

  useEffect(() => {
    if (!status.data || !versus || !match || match.status !== "searching") return;
    if (status.data.status === "found" || status.data.sameStageCount !== match.sameStageCount) {
      onChange({
        ...game,
        versus: { ...versus, match: matchFromResult(game, status.data, match.startedAt) },
      });
    }
    // The query is refetched when another crawler changes the arena; this
    // only folds that answer into the save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.data]);

  useEffect(() => {
    if (match?.status !== "searching") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [match?.status]);

  async function fallback() {
    if (!versus || !match || fallbackStarted.current) return;
    fallbackStarted.current = true;
    setBusy("fallback");
    setError("");
    try {
      const result = await api.fallbackVersusMatch({ entryId: match.entryId });
      onChange({ ...game, versus: { ...versus, match: matchFromResult(game, result, match.startedAt) } });
    } catch (cause) {
      fallbackStarted.current = false;
      setError(cause instanceof Error ? cause.message : "The arena lost your place in line. Try again.");
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    if (match?.status === "searching" && now - match.startedAt >= MATCH_WAIT_MS) void fallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, match?.status]);

  if (!versus || !match) {
    return (
      <main className="px-4 pb-6 pt-6 text-center">
        <PixelSprite name="backpack" className="mx-auto h-28 w-28" title="A backpack, zipped shut" />
        <h2 className="font-display pt-2 text-2xl font-black">The arena line moved without you</h2>
        <p className="mx-auto max-w-[320px] pt-1 text-sm text-[var(--dim)]">
          Your pack is exactly as you left it. Head back and lock in when you are ready.
        </p>
        <button
          type="button"
          onClick={() => onChange({ ...game, phase: "pack" })}
          className="mt-5 min-h-13 w-full rounded-2xl bg-[var(--accent)] px-4 py-3 font-black text-[var(--on-accent)]"
        >
          Back to packing
        </button>
      </main>
    );
  }

  const cls = classDef(game.classId);
  const secondsLeft = Math.max(0, Math.ceil((MATCH_WAIT_MS - (now - match.startedAt)) / 1000));
  const opponent = match.opponent;
  const rivalClass = opponent ? classDef(opponent.classId) : null;

  async function cancel() {
    if (!versus || !match) return;
    setBusy("cancel");
    setError("");
    try {
      await api.cancelVersusQueue({ entryId: match.entryId });
      onChange({ ...game, phase: "pack", versus: { ...versus, match: null, opponent: null } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The queue would not let go just now. Try again.");
      setBusy("");
    }
  }

  async function startBattle() {
    if (!versus || !match || !opponent) return;
    setBusy("battle");
    setError("");
    try {
      let full = opponent;
      if (opponent.kind === "bot") {
        const build = VERSUS_BUILDS.find((item) => item.id === opponent.buildId);
        if (!build) throw new Error("That bot wandered off. Lock in again and the arena will find another.");
        full = { ...opponent, items: kitItems(build, opponent.stage) };
      } else {
        const { snapshot } = await api.revealVersusOpponent({ entryId: match.entryId });
        if (!snapshot) throw new Error("Your rival's backpack could not be brought into the arena. Try again.");
        full = {
          ...opponent,
          classId: snapshot.classId,
          profile: cleanProfile(snapshot.profile),
          rivalName: cleanProfile(snapshot.profile).name,
          items: snapshot.items,
          meta: snapshot.meta,
          hearts: snapshot.hearts,
          wins: snapshot.wins,
          losses: snapshot.losses,
        };
      }
      onChange({
        ...game,
        phase: "battle",
        hp: packStats(game).maxHp,
        versus: { ...versus, opponent: full },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The battle could not start just now. Try again.");
      setBusy("");
    }
  }

  return (
    <main className="px-4 pb-7 pt-3">
      <StagePips versus={versus} stage={game.floor} />
      <p className="pt-3 text-center text-[11px] font-black uppercase tracking-[0.2em] text-[#f2c98a]">
        Versus · Stage {game.floor} of {VERSUS_STAGES}
      </p>

      {match.status === "searching" ? (
        <>
          <h2 className="font-display pt-1 text-center text-[28px] font-black leading-tight">
            Looking for a crawler
          </h2>
          <p className="mx-auto max-w-[340px] pb-4 pt-1 text-center text-sm leading-snug text-[var(--dim)]">
            {match.sameStageCount > 0
              ? `${match.sameStageCount === 1 ? "Another crawler is" : `${match.sameStageCount} other crawlers are`} on stage ${game.floor}. The arena is holding your place so you meet a person, not a bot.`
              : "Your pack is locked in. If a crawler reaches this stage, they come before any bot."}
          </p>

          <VersusBanner
            profile={game.profile}
            compact
            subtitle={`${cls?.name ?? "Crawler"} · ${versus.wins}–${versus.losses}`}
            chip={
              <span className="rounded-full bg-[#57a84b] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                Locked in
              </span>
            }
          />

          <div className="arena-floor relative mt-3 overflow-hidden rounded-[28px] border-2 border-black/50 px-4 pb-5 pt-4 text-center shadow-[inset_0_0_55px_rgba(0,0,0,.5)]">
            <div className="anim-bob mx-auto w-32">
              <PixelSprite name="backpack" className="w-full drop-shadow-[0_10px_8px_rgba(0,0,0,.55)]" title="A rival backpack, still zipped shut" />
            </div>
            <p className="font-display pt-1 text-[22px] font-black text-[#f0e4c8] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)]">
              {secondsLeft > 0 ? `Holding the arena · ${secondsLeft}s` : "Bringing in the best match…"}
            </p>
            <div className="mx-auto mt-3 h-2.5 max-w-[300px] overflow-hidden rounded-full border border-black/50 bg-black/50" aria-hidden>
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#f2a541] to-[#ffd166] transition-[width] duration-500"
                style={{ width: `${Math.min(100, ((now - match.startedAt) / MATCH_WAIT_MS) * 100)}%` }}
              />
            </div>
            <p className="mx-auto max-w-[320px] pt-3 text-[12.5px] font-bold leading-snug text-[#e6dcf7] drop-shadow-[0_2px_3px_rgba(0,0,0,.95)]">
              Live crawler first, then a player pack from this stage. A bot only fills a genuinely empty stage —
              and every bag stays zipped until the fight.
            </p>
          </div>

          {error && (
            <p role="alert" className="pt-3 text-center text-[13px] font-bold text-[#ff9a8a]">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void fallback()}
            className="mt-4 min-h-13 w-full rounded-2xl bg-[var(--accent)] px-4 py-3 font-black text-[var(--on-accent)] shadow-[0_4px_0_rgba(0,0,0,.35)] disabled:opacity-50"
          >
            {busy === "fallback" ? "Finding your match…" : "Don't wait — match me now"}
            <span className="block text-[11.5px] font-bold opacity-80">Still a player pack before a bot</span>
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void cancel()}
            className="mt-2.5 min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold disabled:opacity-50"
          >
            {busy === "cancel" ? "Leaving the queue…" : "← Keep packing instead"}
          </button>
        </>
      ) : opponent ? (
        <>
          <h2 className="font-display pt-1 text-center text-[28px] font-black leading-tight">
            {opponent.kind === "live"
              ? "A live crawler locked in"
              : opponent.kind === "player"
                ? "A player pack takes the stage"
                : "The stage was empty — a bot steps in"}
          </h2>
          <p className="mx-auto max-w-[340px] pb-4 pt-1 text-center text-sm leading-snug text-[var(--dim)]">
            You get their name, class and banner. What they packed is the battle's business.
          </p>

          <VersusBanner
            profile={game.profile}
            compact
            subtitle={`${cls?.name ?? "Crawler"} · ${versus.wins}–${versus.losses}`}
            chip={
              <span className="rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#e6dcf7]">
                You
              </span>
            }
          />

          <div className="relative z-10 mx-auto -my-1 flex h-12 w-12 items-center justify-center rounded-full border-2 border-black/55 bg-gradient-to-b from-[#ffd166] to-[#c97a1e] font-display text-[17px] font-black text-[#4a2f05] shadow-lg">
            VS
          </div>

          <VersusBanner
            profile={opponent.profile}
            subtitle={
              opponent.kind === "bot"
                ? `${VERSUS_DIFFICULTY[opponent.difficulty].name} ${rivalClass?.name ?? "Crawler"} · hand-packed arena bot`
                : `${rivalClass?.name ?? "Crawler"} · ${opponent.wins ?? 0}–${opponent.losses ?? 0} on this ladder`
            }
            chip={
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white ${
                  opponent.kind === "live" ? "bg-[#57a84b]" : opponent.kind === "player" ? "bg-[#6b4396]" : "bg-[#5b6b8c]"
                }`}
              >
                {kindLabel(opponent.kind)}
              </span>
            }
          >
            {opponent.kind !== "bot" && opponent.hearts !== undefined && (
              <p className="pt-1 text-[13px] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)]">
                <Hearts hearts={opponent.hearts} />
              </p>
            )}
          </VersusBanner>

          <div className="mt-3 flex items-center gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <PixelSprite name="backpack" className="h-16 w-16 shrink-0" title="Their backpack, zipped shut" />
            <div className="min-w-0">
              <p className="font-display font-black leading-tight">Backpack zipped shut</p>
              <p className="text-[12.5px] leading-snug text-[var(--dim)]">
                No items, stats, merges or synergies to scout. The first time either of you sees the other's pack
                is when it starts swinging.
              </p>
            </div>
          </div>

          {error && (
            <p role="alert" className="pt-3 text-center text-[13px] font-bold text-[#ff9a8a]">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void startBattle()}
            className="mt-4 min-h-16 w-full rounded-2xl bg-[var(--accent)] px-4 text-xl font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.4)] active:translate-y-1 active:shadow-none disabled:opacity-50"
          >
            {busy === "battle" ? "Unzipping both packs…" : "Start the battle ⚔"}
            <span className="block text-[12px] font-bold opacity-80">
              Stage {game.floor} · {kindLabel(opponent.kind).toLowerCase()} · no scouting, just packing
            </span>
          </button>
        </>
      ) : (
        <p className="pt-6 text-center text-sm text-[var(--dim)]">The arena is bringing your rival in…</p>
      )}
    </main>
  );
}
