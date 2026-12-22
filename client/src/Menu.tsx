import { useState, type ReactNode } from "react";
import { useSpaceViewer } from "./sdk";
import {
  CLASSES,
  DIFFICULTIES,
  MAX_RANK,
  classDef,
  classItemCount,
  difficultyDef,
  type ClassId,
  type DifficultyId,
  type GameMode,
  type GameState,
  type RunSnapshot,
  type Settings,
} from "./game";
import { VERSUS_STAGES } from "./arena";
import { VersusBanner } from "./Profile";
import { PixelSprite } from "./sprites";
import { Shard } from "./ui";

function MenuButton({
  children,
  onClick,
  primary = false,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={
        primary
          ? "min-h-16 w-full rounded-2xl bg-[var(--accent)] px-4 text-xl font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.4)] active:translate-y-1 active:shadow-none"
          : "min-h-14 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 text-lg font-black text-[var(--text)] shadow-[0_3px_0_rgba(0,0,0,.3)] active:translate-y-0.5"
      }
    >
      {children}
    </button>
  );
}

function BackButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 min-h-12 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold text-[var(--text)]"
    >
      {children}
    </button>
  );
}

export function MainMenu({
  game,
  dungeonRun,
  versusRun,
  onPlay,
  onVersus,
  onContinue,
  onProfile,
  onSettings,
  onQuit,
}: {
  game: GameState;
  dungeonRun: RunSnapshot | null;
  versusRun: RunSnapshot | null;
  onPlay: () => void;
  onVersus: () => void;
  onContinue: (mode: GameMode) => void;
  onProfile: () => void;
  onSettings: () => void;
  onQuit: () => void;
}) {
  const viewer = useSpaceViewer();
  const here = viewer?.present.length ?? 0;
  const cls = dungeonRun ? classDef(dungeonRun.classId) : null;
  const diff = difficultyDef(dungeonRun?.difficulty ?? "classic");
  const versusClass = versusRun ? classDef(versusRun.classId) : null;
  return (
    <main className="flex min-h-full flex-col px-4 pb-6 pt-5">
      <div className="scene-hero relative overflow-hidden rounded-[28px] border-2 border-black/50 px-4 pb-4 pt-5 text-center shadow-[inset_0_0_60px_rgba(0,0,0,.5)]">
        <h1 className="font-display relative text-[38px] font-black leading-[1.02] text-[#f0e4c8] drop-shadow-[0_3px_0_rgba(0,0,0,.55)]">
          Backpack
          <span className="block text-[#f2a541]">Crawls</span>
        </h1>
        <p className="relative pt-1.5 text-[13px] font-bold text-[#e6dcf7] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)]">
          Your backpack is your character. Pack well, merge boldly.
        </p>
        <div className="relative flex items-end justify-center gap-1 pt-3" aria-hidden>
          {CLASSES.map((c, i) => (
            <div key={c.id} className={i % 2 ? "anim-bob" : ""} style={{ animationDelay: `${i * 0.35}s` }}>
              <PixelSprite name={c.sprite} palette={c.palette} className="h-28 w-[76px] drop-shadow-[0_6px_5px_rgba(0,0,0,.5)]" />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onProfile}
        aria-label={`Your profile, ${game.profile.name}. Customize your icon, frame and Versus banner`}
        className="mt-4 block w-full text-left active:translate-y-0.5"
      >
        <VersusBanner
          profile={game.profile}
          compact
          subtitle="Icon · frame · banner · title · charm — tap to customize ›"
          chip={
            here > 1 ? (
              <span className="rounded-full bg-[#57a84b] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                {here} crawlers here
              </span>
            ) : undefined
          }
        />
      </button>

      <div className="flex flex-col gap-2.5 pt-4">
        {dungeonRun && (
          <MenuButton onClick={() => onContinue("dungeon")}>
            {dungeonRun.phase === "gameover" ? "Spend your shards" : "Continue"}
            <span className="block text-[12px] font-semibold text-[var(--dim)]">
              {dungeonRun.phase === "gameover"
                ? `Run ended on floor ${dungeonRun.floor} · ${game.shards} shards waiting`
                : `Floor ${dungeonRun.floor} · ${cls?.name ?? "Crawler"} · ${diff.name} · ${Math.max(0, dungeonRun.hp)} health`}
            </span>
          </MenuButton>
        )}
        {versusRun && versusRun.versus && (
          <MenuButton onClick={() => onContinue("versus")}>
            {versusRun.phase === "gameover" ? "See how the ladder ended" : "Continue Versus"}
            <span className="block text-[12px] font-semibold text-[var(--dim)]">
              Stage {versusRun.floor} of {VERSUS_STAGES} · {versusClass?.name ?? "Crawler"} · {versusRun.versus.wins}–
              {versusRun.versus.losses} · {versusRun.versus.hearts} hearts
              {versusRun.phase === "matchmaking" ? " · in the arena" : versusRun.phase !== "gameover" ? " · rival not drawn yet" : ""}
            </span>
          </MenuButton>
        )}
        <MenuButton primary onClick={onPlay} label={dungeonRun ? "Play a new run" : "Play"}>
          Play
          <span className="block text-[12px] font-bold opacity-80">The dungeon crawl — pick a dungeon, then a class</span>
        </MenuButton>
        <MenuButton onClick={onVersus}>
          Versus
          <span className="block text-[12px] font-semibold text-[var(--dim)]">
            {VERSUS_STAGES} stages against rival backpacks — real crawlers first, bags zipped
          </span>
        </MenuButton>
        <MenuButton onClick={onProfile}>
          Profile
          <span className="block text-[12px] font-semibold text-[var(--dim)]">
            Name, icons, frames, Versus banners, titles, charms and pack dye
          </span>
        </MenuButton>
        <MenuButton onClick={onSettings}>Settings</MenuButton>
        <MenuButton onClick={onQuit}>Quit</MenuButton>
      </div>

      {(game.runs > 0 || game.shards > 0) && (
        <p className="pt-4 text-center text-[13px] font-semibold text-[var(--dim)]">
          <Shard n={game.shards} className="text-[var(--text)]" /> shards
          {game.bestFloor > 0 ? ` · best floor ${game.bestFloor}` : ""} · {game.runs} {game.runs === 1 ? "run" : "runs"}
          {game.versusRecord.bestStage > 0 ? ` · Versus stage ${game.versusRecord.bestStage}` : ""}
          {game.versusRecord.championships > 0 ? ` · ${game.versusRecord.championships}× champion` : ""} · merges up to
          Rank {MAX_RANK}
        </p>
      )}
    </main>
  );
}

export function DifficultySelect({
  dungeonRun,
  onPick,
  onBack,
}: {
  dungeonRun: RunSnapshot | null;
  onPick: (id: DifficultyId) => void;
  onBack: () => void;
}) {
  const cls = dungeonRun ? classDef(dungeonRun.classId) : null;
  return (
    <main className="px-4 pb-6 pt-4">
      <h2 className="font-display text-center text-[26px] font-black leading-tight">Which dungeon?</h2>
      <p className="pb-4 pt-1 text-center text-sm text-[var(--dim)]">
        Difficulty first — then you choose who goes down there.
      </p>
      {dungeonRun && dungeonRun.phase !== "gameover" && (
        <p className="mb-3 rounded-2xl border border-[#9a6414] bg-[#ffe9bd] px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-[#4a2f05]">
          You have a crawl going — floor {dungeonRun.floor}, {cls?.name ?? "Crawler"}. It stays safe until you pick a
          class; starting the new run replaces it. A Versus ladder, if you have one, is untouched.
        </p>
      )}
      <div className="flex flex-col gap-3">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onPick(d.id)}
            aria-label={`${d.name} difficulty, ${d.dungeon}`}
            className={`flex items-center gap-3.5 rounded-3xl border-2 p-3.5 text-left shadow-[0_4px_0_rgba(0,0,0,.3)] active:translate-y-1 active:shadow-none ${
              d.id === "brutal"
                ? "border-[#9e2b3a] bg-gradient-to-r from-[#4a2030] to-[#33203e] text-[#f0e4c8]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            <span className="block h-24 w-20 shrink-0">
              <PixelSprite name={d.sprite} palette={d.palette} className="h-full w-full" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block text-xl font-black leading-tight">
                {d.name}
                <span className={`block text-[13px] font-bold ${d.id === "brutal" ? "text-[#f2c98a]" : "text-[#f2b15c]"}`}>{d.dungeon}</span>
              </span>
              <span className={`block pt-0.5 text-[13px] leading-snug ${d.id === "brutal" ? "text-[#cbb8d9]" : "text-[var(--dim)]"}`}>{d.desc}</span>
              <span className="block pt-1.5 text-[12px] font-bold tabular-nums leading-snug">
                Monsters {Math.round(d.enemyHp * 100)}% health · {Math.round(d.enemyDmg * 100)}% damage
                <br />
                {Math.round(d.gold * 100)}% gold · {Math.round(d.shards * 100)}% shards · campfires heal {Math.round(d.restHeal * 100)}%
                {d.startGold ? ` · +${d.startGold} starting gold` : ""}
              </span>
            </span>
            <span aria-hidden className="text-xl opacity-50">›</span>
          </button>
        ))}
      </div>
      <BackButton onClick={onBack}>← Main menu</BackButton>
    </main>
  );
}

export function ClassSelect({
  difficulty = "classic",
  versus = false,
  onPick,
  onBack,
}: {
  difficulty?: DifficultyId;
  versus?: boolean;
  onPick: (id: ClassId) => void;
  onBack: () => void;
}) {
  const diff = difficultyDef(difficulty);
  return (
    <main className="px-4 pb-6 pt-4">
      <h2 className="font-display text-center text-[26px] font-black leading-tight">
        {versus ? "Who's entering the arena?" : "Who's going down?"}
      </h2>
      <p className="pb-4 pt-1 text-center text-sm text-[var(--dim)]">
        {versus
          ? `${VERSUS_STAGES} stages, real crawlers on your stage before any bot, and no peeking into bags. Each class packs only its own gear — and every item can merge up to Rank ${MAX_RANK}.`
          : `${diff.dungeon} · ${diff.name}. Each class packs only its own gear — and every item can merge up to Rank ${MAX_RANK}.`}
      </p>
      <div className="flex flex-col gap-3.5">
        {CLASSES.map((c) => (
          <section
            key={c.id}
            aria-label={`${c.name} class`}
            className="overflow-hidden rounded-3xl border-2 border-[var(--border)] bg-[var(--surface)] shadow-[0_4px_0_rgba(0,0,0,.25)]"
          >
            <div className="flex items-center gap-3 px-3.5 pt-3">
              <span className="arena-floor block h-28 w-24 shrink-0 overflow-hidden rounded-2xl border border-black/40 p-1.5">
                <PixelSprite name={c.sprite} palette={c.palette} className="h-full w-full" title={`The ${c.name}`} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-[22px] font-black leading-tight">{c.name}</h3>
                <p className="text-[13px] italic leading-snug text-[var(--dim)]">{c.tagline}</p>
                <p className="pt-1.5 text-[12.5px] font-bold leading-snug text-[#f2b15c]">
                  {classItemCount(c.id)} class items · 20 to find + 6 merges
                </p>
              </div>
            </div>
            <div className="px-3.5 pt-2 text-[13.5px] leading-snug">
              <p>
                <strong>{c.passiveName}:</strong> {c.passive}
              </p>
              <p className="pt-1 text-[var(--dim)]">{c.playstyle}</p>
              <p className="pt-1.5 text-[12.5px] text-[var(--dim)]">
                <span className="font-bold text-[var(--text)]">Starts with:</span> {c.kit.join(", ")}
              </p>
            </div>
            <div className="p-3.5 pt-3">
              <button
                type="button"
                onClick={() => onPick(c.id)}
                aria-label={versus ? `Choose the ${c.name} and enter the arena` : `Choose the ${c.name} and start the run`}
                className="min-h-13 w-full rounded-2xl bg-[var(--accent)] px-4 py-3 text-[17px] font-black text-[var(--on-accent)] shadow-[0_4px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
              >
                {versus ? `Enter as the ${c.name}` : `Crawl as the ${c.name}`}
              </button>
            </div>
          </section>
        ))}
      </div>
      <BackButton onClick={onBack}>{versus ? "← Versus" : "← Change dungeon"}</BackButton>
    </main>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-display font-black leading-tight">{label}</p>
        <p className="text-[12.5px] leading-snug text-[var(--dim)]">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-9 w-16 shrink-0 rounded-full border-2 transition-colors ${
          checked ? "border-[#35702d] bg-[#57a84b]" : "border-[var(--border)] bg-[var(--surface2)]"
        }`}
      >
        <span
          aria-hidden
          className="absolute top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#fff7e6] shadow"
          style={{ left: checked ? "calc(100% - 30px)" : "4px" }}
        />
        <span className="sr-only">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}

export function SettingsScreen({
  game,
  onChange,
  onBack,
  onReset,
}: {
  game: GameState;
  onChange: (s: Settings) => void;
  onBack: () => void;
  onReset: () => void;
}) {
  const s = game.settings;
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <main className="px-4 pb-6 pt-4">
      <h2 className="font-display text-center text-[26px] font-black leading-tight">Settings</h2>
      <p className="pb-4 pt-1 text-center text-sm text-[var(--dim)]">Saved with your game, on every device you open it.</p>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <p className="font-display font-black leading-tight">Battle speed</p>
        <p className="text-[12.5px] leading-snug text-[var(--dim)]">How fights start. You can still change it mid-battle.</p>
        <div className="flex gap-2 pt-2.5" role="group" aria-label="Battle speed">
          {(
            [
              ["normal", "Normal ×1"],
              ["fast", "Fast ×2.5"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={s.battleSpeed === id}
              onClick={() => onChange({ ...s, battleSpeed: id })}
              className={`min-h-12 flex-1 rounded-xl font-black ${
                s.battleSpeed === id
                  ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_3px_0_rgba(0,0,0,.35)]"
                  : "border-2 border-[var(--border)] bg-[var(--surface2)] text-[var(--text)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 pt-2.5">
        <ToggleRow
          label="Merge hints"
          desc="The golden “merge ready” banner and shop notes about pairs you own."
          checked={s.mergeHints}
          onChange={(v) => onChange({ ...s, mergeHints: v })}
        />
        <ToggleRow
          label="Reduce motion"
          desc="Stops bobbing, lunging and floating damage numbers."
          checked={s.reduceMotion}
          onChange={(v) => onChange({ ...s, reduceMotion: v })}
        />
        <ToggleRow
          label="Vibration"
          desc="A little buzz when a merge lands, on phones that support it."
          checked={s.vibration}
          onChange={(v) => onChange({ ...s, vibration: v })}
        />
      </div>

      <BackButton onClick={onBack}>← Main menu</BackButton>

      <div className="pt-6">
        {confirmReset ? (
          <div className="rounded-2xl border-2 border-[#9e2b3a] bg-[var(--surface)] p-3.5">
            <p className="text-[13.5px] font-semibold leading-snug">
              Erase everything — the current crawl and Versus ladder, shards, permanent upgrades, best floor, Versus record and discovered merges? Settings and your profile stay.
            </p>
            <div className="flex gap-2 pt-3">
              <button type="button" onClick={onReset} className="min-h-12 flex-1 rounded-2xl bg-[#d94f4f] font-black text-white">
                Yes, erase it all
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-12 flex-1 rounded-2xl border-2 border-[var(--border)] font-bold"
              >
                Keep my game
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-11 w-full text-sm font-semibold text-[var(--dim)] underline underline-offset-4"
          >
            Reset all progress
          </button>
        )}
      </div>
    </main>
  );
}

export function QuitScreen({ game, onReturn }: { game: GameState; onReturn: () => void }) {
  const cls = classDef(game.classId);
  return (
    <main className="flex min-h-full flex-col items-center justify-center px-6 pb-8 text-center">
      <PixelSprite name="backpack" className="h-36 w-36 drop-shadow-[0_10px_8px_rgba(0,0,0,.55)]" title="A backpack, zipped shut and waiting" />
      <h2 className="font-display pt-3 text-[28px] font-black leading-tight">Backpack zipped shut</h2>
      <p className="max-w-[320px] pt-1.5 text-sm leading-snug text-[var(--dim)]">
        {game.runActive && game.phase !== "gameover"
          ? game.mode === "versus"
            ? `Your ${cls?.name ?? "Crawler"} is saved on stage ${game.floor} of the ladder, exactly as you packed them. The rival will wait. Rivals are very patient.`
            : `Your ${cls?.name ?? "Crawler"} is saved on floor ${game.floor}, exactly as you packed them. The dungeon will wait. It is very patient.`
          : "Everything is saved. The dungeon will wait. It is very patient."}
      </p>
      <p className="pt-2 text-[13px] text-[var(--dim)]">You can close the game now — or unzip it again:</p>
      <div className="w-full max-w-[320px] pt-4">
        <MenuButton primary onClick={onReturn}>
          Return to main menu
        </MenuButton>
      </div>
    </main>
  );
}
