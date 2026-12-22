import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import {
  CLASSES,
  classDef,
  def,
  packStats,
  type GameState,
  type RunSnapshot,
  type VersusOpponent,
  type VersusProgress,
} from "./game";
import { cleanProfile } from "./profileCatalog";
import { ProfileAvatar } from "./Profile";
import { PixelSprite } from "./sprites";
import { HpBar, ItemArt, tileStyle } from "./ui";
import {
  VERSUS_BUILDS,
  VERSUS_DIFFICULTY,
  VERSUS_HEARTS,
  VERSUS_STAGES,
  arenaStats,
  buildsForClass,
  opponentStats,
  startVersusSim,
  stepVersusSim,
  type VersusSim,
} from "./arena";

export function Hearts({ hearts }: { hearts: number }) {
  return (
    <span aria-label={`${hearts} of ${VERSUS_HEARTS} hearts`} role="img" className="tracking-[1px]">
      <span aria-hidden className="text-[#e05260]">{"♥".repeat(Math.max(0, hearts))}</span>
      <span aria-hidden className="opacity-30">{"♥".repeat(Math.max(0, VERSUS_HEARTS - hearts))}</span>
    </span>
  );
}

export function StagePips({ versus, stage }: { versus: VersusProgress; stage: number }) {
  return (
    <div
      className="flex gap-1"
      role="img"
      aria-label={`Stage ${stage} of ${VERSUS_STAGES}, ${versus.wins} won, ${versus.losses} lost`}
    >
      {Array.from({ length: VERSUS_STAGES }, (_, i) => {
        const n = i + 1;
        const past = versus.history.find((h) => h.stage === n);
        return (
          <span
            key={n}
            aria-hidden
            className={`flex h-6 flex-1 items-center justify-center rounded-lg text-[11px] font-black tabular-nums ${
              past
                ? past.won
                  ? "bg-[#57a84b] text-white"
                  : "bg-[#d94f4f] text-white"
                : n === stage
                  ? "bg-[var(--accent)] text-[var(--on-accent)] ring-2 ring-black/30"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
            }`}
          >
            {past ? (past.won ? "✓" : "✕") : n}
          </span>
        );
      })}
    </div>
  );
}

export function VersusIntro({
  game,
  run,
  onBack,
  onStart,
  onContinue,
}: {
  game: GameState;
  run: RunSnapshot | null;
  onBack: () => void;
  onStart: () => void;
  onContinue: () => void;
}) {
  const record = game.versusRecord;
  const runClass = run ? classDef(run.classId) : null;
  return (
    <main className="px-4 pb-6 pt-4">
      <div className="arena-floor relative overflow-hidden rounded-[28px] border-2 border-black/50 px-4 pb-4 pt-5 text-center shadow-[inset_0_0_60px_rgba(0,0,0,.5)]">
        <p className="relative text-[11px] font-bold uppercase tracking-[0.22em] text-[#f2c98a]">Ten stages · pack against pack</p>
        <h2 className="font-display relative pt-1 text-[38px] font-black leading-none text-[#f0e4c8] drop-shadow-[0_3px_0_rgba(0,0,0,.55)]">
          Versus
        </h2>
        <div className="relative flex items-end justify-center gap-2 pt-3" aria-hidden>
          {CLASSES.map((c, i) => (
            <div key={c.id} className={i % 2 ? "anim-bob" : ""} style={{ animationDelay: `${i * 0.35}s` }}>
              <PixelSprite name={c.sprite} palette={c.palette} className="h-28 w-[76px] drop-shadow-[0_6px_5px_rgba(0,0,0,.5)]" />
            </div>
          ))}
        </div>
        <p className="relative mx-auto max-w-[320px] pt-2 text-[13px] font-bold leading-snug text-[#e6dcf7] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)]">
          No monsters down here. Just other crawlers, and everything they managed to fit in a backpack.
        </p>
      </div>

      <div className="flex flex-col gap-2.5 pt-4 text-[13.5px] leading-snug">
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3">
          <strong>Real crawlers first.</strong> If another player is on your stage, the arena holds your place so
          you meet them live when you both lock in — and if your timing misses, you face their pack from that stage
          instead. The {VERSUS_BUILDS.length} hand-packed bots ({VERSUS_BUILDS.length * VERSUS_STAGES} kits,{" "}
          {buildsForClass("knight").length} builds a class) only fill a genuinely empty stage.
        </p>
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3">
          <strong>Bags stay zipped.</strong> Nobody is drawn while you shop, and a match shows you a name, a class
          and a banner — never items, stats, merges or synergies. Pack the best backpack you can, lock in, and find
          out what they brought when it starts swinging. You start every battle at full health, and the arena wards
          both packs so health, block and potions count for more than they do in the dungeon.
        </p>
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3">
          <strong>{VERSUS_HEARTS} hearts, {VERSUS_STAGES} stages.</strong> Losing cracks a heart but still pays gold
          and loot, because the arena would rather see a comeback than a quitter. Win the tenth stage and the ladder
          is yours — finished ladders pay shards, just like finished crawls.
        </p>
      </div>

      {record.runs > 0 && (
        <p className="pt-3 text-center text-[13px] font-semibold text-[var(--dim)]">
          {record.runs} {record.runs === 1 ? "ladder" : "ladders"} · best stage {record.bestStage} · {record.stageWins}{" "}
          stage {record.stageWins === 1 ? "win" : "wins"}
          {record.championships > 0 ? ` · ${record.championships}× champion` : ""}
        </p>
      )}

      <div className="flex flex-col gap-2.5 pt-4">
        {run && run.versus && (
          <button
            type="button"
            onClick={onContinue}
            className="min-h-14 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 text-lg font-black text-[var(--text)] shadow-[0_3px_0_rgba(0,0,0,.3)] active:translate-y-0.5"
          >
            {run.phase === "gameover" ? "See how the ladder ended" : "Continue the ladder"}
            <span className="block text-[12px] font-semibold text-[var(--dim)]">
              Stage {run.floor} of {VERSUS_STAGES} · {runClass?.name ?? "Crawler"} · {run.versus.wins}–{run.versus.losses} ·{" "}
              {run.versus.hearts} hearts
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onStart}
          className="min-h-16 w-full rounded-2xl bg-[var(--accent)] px-4 text-xl font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.4)] active:translate-y-1 active:shadow-none"
        >
          {run && run.phase !== "gameover" ? "Start a new ladder" : "Enter the arena"}
          <span className="block text-[12px] font-bold opacity-80">
            {run && run.phase !== "gameover" ? "Replaces the ladder above when you pick a class" : "Pick a class, meet stage 1"}
          </span>
        </button>
        <button
          type="button"
          onClick={onBack}
          className="min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold text-[var(--text)]"
        >
          ← Main menu
        </button>
      </div>
    </main>
  );
}

const PHASE_LABEL: Record<string, string> = {
  pack: "packing now",
  reward: "choosing loot",
  matchmaking: "in the arena",
  battle: "fighting this stage",
};

/** The stage before anyone is drawn: who else is here, and the promise that
 *  no backpack — yours or theirs — gets scouted. */
export function ArenaCard({ game }: { game: GameState }) {
  const lobby = useQuery({
    queryKey: ["versus-lobby", game.floor],
    queryFn: () => api.versusLobby({ stage: game.floor }),
  });
  const players = lobby.data?.players ?? [];
  return (
    <section
      aria-label={`Stage ${game.floor} arena`}
      className="overflow-hidden rounded-3xl border-2 border-[var(--border)] bg-[var(--surface)] shadow-[0_4px_0_rgba(0,0,0,.3)]"
    >
      <div className="flex items-center gap-3.5 px-3.5 py-3">
        <span className="arena-floor relative block h-24 w-20 shrink-0 overflow-hidden rounded-2xl border border-black/40 p-1.5">
          <PixelSprite name="backpack" className="h-full w-full" title="A rival backpack, zipped shut" />
          <span
            aria-hidden
            className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full border border-black/50 bg-[#1c1840] font-display text-[16px] font-black text-[#ffd166] shadow"
          >
            ?
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--dim)]">
            Stage {game.floor} rival
          </p>
          <h2 className="font-display text-[20px] font-black leading-tight">Not drawn yet</h2>
          <p className="pt-1 text-[12.5px] leading-snug text-[var(--dim)]">
            Matchmaking happens when you lock in, and bags stay zipped until the battle. A crawler on this stage
            comes before any bot.
          </p>
        </div>
      </div>
      <div className="border-t border-[var(--border)] bg-[var(--stone2)]/55 px-3.5 py-2.5">
        {players.length > 0 ? (
          <>
            <p className="text-[11px] font-black uppercase tracking-wide text-[#9be06e]">
              {players.length === 1 ? "Another crawler is on this stage" : `${players.length} other crawlers are on this stage`}
            </p>
            <div className="flex flex-col gap-2 pt-2">
              {players.map((player, i) => {
                const profile = cleanProfile(player.profile);
                return (
                  <div key={`${profile.name}-${i}`} className="flex items-center gap-2.5">
                    <ProfileAvatar profile={profile} className="h-11 w-11" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[13.5px] font-black">{profile.name}</span>
                      <span className="block text-[11.5px] text-[var(--dim)]">
                        {classDef(player.classId)?.name} · {PHASE_LABEL[player.phase] ?? "on this stage"} ·{" "}
                        {player.wins}–{player.losses}
                      </span>
                    </span>
                    <Hearts hearts={player.hearts} />
                  </div>
                );
              })}
            </div>
            <p className="pt-2 text-[11.5px] leading-snug text-[var(--dim)]">
              Lock in and the arena will do its best to put you against each other — live if you both queue, pack
              against pack if your timing misses.
            </p>
          </>
        ) : (
          <p className="text-[12px] leading-snug text-[var(--dim)]">
            {lobby.isLoading
              ? "Listening for other zippers on this stage…"
              : "No other crawler is on this stage right now. A player pack from the stage comes next, and a bot only if it is truly empty."}
          </p>
        )}
      </div>
    </section>
  );
}

export function VersusBattle({
  game,
  opponent,
  onFinish,
}: {
  game: GameState;
  opponent: VersusOpponent;
  onFinish: (win: boolean) => void;
}) {
  const cls = classDef(game.classId);
  const rivalClass = classDef(opponent.classId);
  const ownSlot = opponent.slot ?? 0;
  const [sim, setSim] = useState<VersusSim>(() => {
    const own = { name: game.profile.name, you: true, stats: arenaStats(packStats(game), opponent.stage) };
    const rival = {
      name: opponent.rivalName,
      you: false,
      stats: arenaStats(opponentStats(opponent), opponent.stage),
    };
    const [a, b] = ownSlot === 0 ? [own, rival] : [rival, own];
    return startVersusSim(
      a,
      b,
      `${opponent.rivalName} the ${rivalClass?.name ?? "Crawler"} unzips at last.${opponent.profile.motto ? ` “${opponent.profile.motto}”` : ""}`,
      opponent.stage,
      opponent.seed ?? 1,
    );
  });
  const [fast, setFast] = useState(game.settings.battleSpeed === "fast");
  const fastRef = useRef(fast);
  fastRef.current = fast;

  useEffect(() => {
    const id = setInterval(() => {
      setSim((prev) => {
        if (prev.done) return prev;
        let next = prev;
        const ticks = fastRef.current ? 5 : 2;
        for (let i = 0; i < ticks; i++) next = stepVersusSim(next, 0.05);
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, []);

  const skip = () =>
    setSim((prev) => {
      let next = prev;
      let guard = 0;
      while (!next.done && guard < 6000) {
        next = stepVersusSim(next, 0.05);
        guard++;
      }
      return next;
    });

  const fxClass = (fx: { kind: string }, side: 0 | 1) =>
    fx.kind === "lunge" ? (side === 0 ? "anim-lunge" : "anim-lunge-l") : fx.kind === "hit" ? "anim-hit" : "";

  // You always stand on the left; the sim keeps its canonical sides so a
  // live battle is the same seeded fight on both phones.
  const sides = [
    {
      side: ownSlot,
      place: 0 as const,
      label: game.profile.name,
      detail: cls ? `You · ${cls.name}` : "You",
      profile: game.profile,
      sprite: cls?.sprite ?? "hero",
      palette: cls?.palette ?? { a: "#6d5a9e", b: "#2f7d7a", c: "#f2a541" },
      title: "You, a small crawler with a very full backpack",
      fallen: sim.done === "lose",
    },
    {
      side: (1 - ownSlot) as 0 | 1,
      place: 1 as const,
      label: opponent.rivalName,
      detail: `${opponent.kind === "live" ? "Live" : opponent.kind === "player" ? "Player" : VERSUS_DIFFICULTY[opponent.difficulty].name} · ${rivalClass?.name ?? "Crawler"}`,
      profile: opponent.profile,
      sprite: rivalClass?.sprite ?? "hero",
      palette: rivalClass?.palette ?? {},
      title: `${opponent.rivalName}, the ${rivalClass?.name ?? "rival"}`,
      fallen: sim.done === "win",
    },
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="arena-floor relative mx-3 mt-2 flex min-h-[300px] max-h-[500px] flex-1 flex-col overflow-hidden rounded-3xl border-2 border-black/50 shadow-[inset_0_0_60px_rgba(0,0,0,.5)]">
        <p className="relative pt-3 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-[#f2c98a]">
          Versus · Stage {opponent.stage} of {VERSUS_STAGES} ·{" "}
          {opponent.kind === "live" ? "Live player" : opponent.kind === "player" ? "Player pack" : `${VERSUS_DIFFICULTY[opponent.difficulty].name} bot`}
        </p>

        <div className="relative mt-auto flex items-end justify-between px-4 pb-4 pt-2">
          {sides.map((s) => (
            <div key={s.side} className="relative flex w-[42%] flex-col items-center">
              {sim.floats
                .filter((f) => f.side === s.side)
                .map((f) => (
                  <span
                    key={f.id}
                    className="anim-float pointer-events-none absolute -top-1 z-10 text-lg font-black drop-shadow-[0_2px_2px_rgba(0,0,0,.8)]"
                    style={{ color: f.color, left: `calc(50% + ${f.offset}px)` }}
                  >
                    {f.text}
                  </span>
                ))}
              <div key={`fx${s.side}-${sim.fx[s.side].n}`} className={fxClass(sim.fx[s.side], s.place)}>
                <div className={s.fallen ? "translate-y-3 rotate-6 opacity-50 grayscale" : "anim-bob"}>
                  <PixelSprite
                    name={s.sprite}
                    palette={s.palette}
                    className="h-40 w-40 drop-shadow-[0_8px_6px_rgba(0,0,0,.5)]"
                    title={s.title}
                  />
                </div>
              </div>
              <div className="mt-1 flex max-w-full items-center gap-1.5">
                <ProfileAvatar profile={s.profile} className="h-9 w-9" />
                <span className="min-w-0 leading-tight">
                  <span className="font-display block truncate text-[15px] font-bold text-[#f0e4c8] drop-shadow-[0_2px_2px_rgba(0,0,0,.9)]">
                    {s.label}
                  </span>
                  <span className="block truncate text-[10px] font-bold uppercase tracking-wide text-[#cbb8d9]">{s.detail}</span>
                </span>
              </div>
              <HpBar hp={sim.hp[s.side]} max={sim.fighters[s.side].stats.maxHp} block={sim.block[s.side]} tall />
              {sim.poison[s.side] > 0 && (
                <p className="mt-1 text-[11px] font-bold text-[#a7e08a]">☠ {Math.round(sim.poison[s.side] * 10) / 10} poison/s</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* both packs, charging */}
      <div className="flex flex-col gap-1.5 px-4 pt-2.5">
        {sides.map((s) => (
          <div key={s.side} className="flex items-center gap-2">
            <span className="w-20 shrink-0 text-[10px] font-black uppercase tracking-wide text-[var(--dim)]">
              {s.place === 0 ? "Your pack" : "Their pack"}
            </span>
            <div className="flex flex-wrap gap-1.5" aria-label={s.place === 0 ? "Your weapons" : `${opponent.rivalName}'s weapons`}>
              {sim.fighters[s.side].stats.weapons.map((w, i) => {
                const d = def(w.item);
                const ready = 1 - Math.max(0, (sim.timers[s.side][i] ?? 0) / w.cooldown);
                return (
                  <div key={w.item.uid} className="relative h-10 w-10 overflow-hidden rounded-lg" style={tileStyle(d)} title={d.name}>
                    <ItemArt d={d} tier={w.item.tier} />
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/35">
                      <div
                        className={`h-full ${s.place === 0 ? "bg-[#ffd166]" : "bg-[#e05260]"}`}
                        style={{ width: `${Math.min(100, ready * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {sim.fighters[s.side].stats.weapons.length === 0 && <p className="text-sm text-[var(--dim)]">No weapons packed. Bold.</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="min-h-[84px] px-4 pt-2.5" aria-live="polite">
        {sim.log.map((line, i) => (
          <p key={`${sim.seq}-${i}-${line}`} className={i === 0 ? "text-[15px] font-medium text-[var(--text)]" : "text-sm text-[var(--dim)]"}>
            {line}
          </p>
        ))}
      </div>

      <div className="flex gap-2 px-4 pb-4">
        {sim.done ? (
          <button
            type="button"
            onClick={() => onFinish(sim.done === "win")}
            className="anim-pop min-h-14 flex-1 rounded-2xl bg-[var(--accent)] px-4 text-lg font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
          >
            {sim.done === "win"
              ? opponent.stage >= VERSUS_STAGES
                ? "Champion — take the ladder"
                : `Stage ${opponent.stage} won — claim the loot`
              : "A heart cracks…"}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setFast((f) => !f)}
              aria-pressed={fast}
              className="min-h-12 flex-1 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold text-[var(--text)]"
            >
              {fast ? "Speed ×2.5" : "Speed ×1"}
            </button>
            <button
              type="button"
              onClick={skip}
              className="min-h-12 flex-1 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold text-[var(--text)]"
            >
              Skip fight
            </button>
          </>
        )}
      </div>
    </div>
  );
}
