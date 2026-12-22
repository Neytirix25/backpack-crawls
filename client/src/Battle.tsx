import { useEffect, useMemo, useRef, useState } from "react";
import { classDef, def, packStats, type Encounter, type GameState, type PackStats } from "./game";
import { ProfileAvatar } from "./Profile";
import { PixelSprite } from "./sprites";
import { HpBar, ItemArt, tileStyle } from "./ui";

interface Float {
  id: number;
  side: "hero" | "enemy";
  text: string;
  color: string;
  offset: number;
}

interface Sim {
  t: number;
  heroHp: number;
  block: number;
  enemyHp: number;
  poison: number;
  timers: number[];
  enemyTimer: number;
  heals: number[];
  log: string[];
  floats: Float[];
  heroFx: { kind: string; n: number };
  enemyFx: { kind: string; n: number };
  done: "win" | "lose" | null;
  seq: number;
}

function startSim(game: GameState, stats: PackStats, enc: Encounter): Sim {
  return {
    t: 0,
    heroHp: Math.min(game.hp, stats.maxHp),
    block: stats.block,
    enemyHp: enc.hp,
    poison: 0,
    timers: stats.weapons.map((_, i) => 0.45 + i * 0.18),
    enemyTimer: 1.3,
    heals: [...stats.heals],
    log: [`${enc.name} blocks the way. ${enc.quip}`],
    floats: [],
    heroFx: { kind: "", n: 0 },
    enemyFx: { kind: "", n: 0 },
    done: null,
    seq: 0,
  };
}

function addFloat(sim: Sim, side: Float["side"], text: string, color: string) {
  sim.seq += 1;
  sim.floats = [...sim.floats.slice(-7), { id: sim.seq, side, text, color, offset: (Math.random() - 0.5) * 56 }];
}

function say(sim: Sim, line: string) {
  sim.log = [line, ...sim.log].slice(0, 5);
}

function step(sim: Sim, stats: PackStats, enc: Encounter, dt: number): Sim {
  if (sim.done) return sim;
  const s: Sim = { ...sim, timers: [...sim.timers], heals: [...sim.heals] };
  s.t += dt;

  if (s.poison > 0) s.enemyHp -= s.poison * dt;
  if (stats.regen > 0) s.heroHp = Math.min(stats.maxHp, s.heroHp + stats.regen * dt);

  stats.weapons.forEach((w, i) => {
    s.timers[i] = (s.timers[i] ?? 0) - dt;
    if ((s.timers[i] ?? 0) > 0 || s.enemyHp <= 0) return;
    s.timers[i] = w.cooldown;
    const name = def(w.item).name;
    s.heroFx = { kind: "lunge", n: s.heroFx.n + 1 };
    s.enemyFx = { kind: "hit", n: s.enemyFx.n + 1 };
    if (w.poison > 0) s.poison = Math.min(30, s.poison + w.poison);
    if (w.dmg > 0) {
      const crit = Math.random() * 100 < stats.crit;
      const amount = Math.max(1, Math.round(w.dmg * (0.88 + Math.random() * 0.24) * (crit ? 1.9 : 1)));
      s.enemyHp -= amount;
      addFloat(s, "enemy", crit ? `${amount}!` : `${amount}`, crit ? "#ffd166" : "#fff7e6");
      say(s, crit ? `${name} crits for ${amount}!` : `${name} hits for ${amount}.`);
    } else if (w.poison > 0) {
      addFloat(s, "enemy", `+${w.poison} poison`, "#a7e08a");
      say(s, `${name} splashes poison everywhere.`);
    }
  });

  if (s.enemyHp > 0) {
    s.enemyTimer -= dt;
    if (s.enemyTimer <= 0) {
      s.enemyTimer = enc.interval;
      const enrage = s.t > 35 ? 1 + (s.t - 35) * 0.06 : 1;
      const raw = Math.max(1, Math.round((enc.dmg - stats.weaken) * (0.88 + Math.random() * 0.24) * enrage));
      const absorbed = Math.min(s.block, raw);
      s.block -= absorbed;
      const through = raw - absorbed;
      s.heroHp -= through;
      s.enemyFx = { kind: "lunge", n: s.enemyFx.n + 1 };
      s.heroFx = { kind: "hit", n: s.heroFx.n + 1 };
      addFloat(s, "hero", through > 0 ? `-${through}` : "blocked", through > 0 ? "#ff9a8a" : "#a9cdec");
      say(s, through > 0 ? `${enc.name} hits you for ${through}${absorbed ? ` (${absorbed} blocked)` : ""}.` : `Your pack absorbs the whole hit.`);
      if (stats.thorns > 0) {
        s.enemyHp -= stats.thorns;
        addFloat(s, "enemy", `${stats.thorns} embers`, "#f2a541");
      }
    }
  }

  const heal = s.heals[0];
  if (heal !== undefined && s.heroHp > 0 && s.heroHp < stats.maxHp * 0.55) {
    s.heals.shift();
    s.heroHp = Math.min(stats.maxHp, s.heroHp + heal);
    addFloat(s, "hero", `+${heal}`, "#9be06e");
    say(s, `A potion pops itself open. +${heal} health.`);
  }

  if (s.enemyHp <= 0) {
    s.done = "win";
    say(s, `${enc.name} comes apart like an overstuffed zipper.`);
  } else if (s.heroHp <= 0) {
    s.done = "lose";
    say(s, "The dungeon keeps your backpack. This time.");
  }
  return s;
}

export function Battle({
  game,
  encounter,
  onFinish,
}: {
  game: GameState;
  encounter: Encounter;
  onFinish: (win: boolean, heroHp: number) => void;
}) {
  const stats = useMemo(() => packStats(game), [game]);
  const [sim, setSim] = useState<Sim>(() => startSim(game, stats, encounter));
  const [fast, setFast] = useState(game.settings.battleSpeed === "fast");
  const cls = classDef(game.classId);
  const fastRef = useRef(fast);
  fastRef.current = fast;

  useEffect(() => {
    const id = setInterval(() => {
      setSim((prev) => {
        if (prev.done) return prev;
        let next = prev;
        const ticks = fastRef.current ? 5 : 2;
        for (let i = 0; i < ticks; i++) next = step(next, stats, encounter, 0.05);
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [stats, encounter]);

  const skip = () =>
    setSim((prev) => {
      let next = prev;
      let guard = 0;
      while (!next.done && guard < 4000) {
        next = step(next, stats, encounter, 0.05);
        guard++;
      }
      return next;
    });

  const fxClass = (fx: { kind: string }, side: "hero" | "enemy") =>
    fx.kind === "lunge" ? (side === "hero" ? "anim-lunge" : "anim-lunge-l") : fx.kind === "hit" ? "anim-hit" : "";

  return (
    <div className="flex h-full flex-col">
      <div className="arena-floor relative mx-3 mt-2 flex min-h-[400px] max-h-[520px] flex-1 flex-col overflow-hidden rounded-3xl border-2 border-black/50 shadow-[inset_0_0_60px_rgba(0,0,0,.5)]">
        <p className="relative pt-3 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-[#f2c98a]">
          Floor {game.floor}
          {encounter.boss ? " · Boss" : encounter.elite ? " · Elite" : ""}
        </p>

        <div className="relative mt-auto flex items-end justify-between px-4 pb-4 pt-2">
          <div className="relative flex w-[42%] flex-col items-center">
            {sim.floats
              .filter((f) => f.side === "hero")
              .map((f) => (
                <span
                  key={f.id}
                  className="anim-float pointer-events-none absolute -top-1 z-10 text-lg font-black drop-shadow-[0_2px_2px_rgba(0,0,0,.8)]"
                  style={{ color: f.color, left: `calc(50% + ${f.offset}px)` }}
                >
                  {f.text}
                </span>
              ))}
            <div key={`h${sim.heroFx.n}`} className={fxClass(sim.heroFx, "hero")}>
              <div className={sim.done === "lose" ? "rotate-[-8deg] opacity-60 grayscale" : "anim-bob"}>
                <PixelSprite
                  name={cls?.sprite ?? "hero"}
                  palette={cls?.palette ?? { a: "#6d5a9e", b: "#2f7d7a", c: "#f2a541" }}
                  className="h-44 w-44 drop-shadow-[0_8px_6px_rgba(0,0,0,.5)]"
                  title="You, a small crawler with a very full backpack"
                />
              </div>
            </div>
            <div className="mt-1 flex max-w-full items-center gap-1.5">
              <ProfileAvatar profile={game.profile} className="h-9 w-9" />
              <span className="min-w-0 leading-tight">
                <span className="font-display block truncate text-[15px] font-bold text-[#f0e4c8] drop-shadow-[0_2px_2px_rgba(0,0,0,.9)]">
                  {game.profile.name}
                </span>
                <span className="block truncate text-[10px] font-bold uppercase tracking-wide text-[#cbb8d9]">
                  You{cls ? ` · ${cls.name}` : ""}
                </span>
              </span>
            </div>
            <HpBar hp={sim.heroHp} max={stats.maxHp} block={sim.block} tall />
          </div>

          <div className="relative flex w-[42%] flex-col items-center">
            {sim.floats
              .filter((f) => f.side === "enemy")
              .map((f) => (
                <span
                  key={f.id}
                  className="anim-float pointer-events-none absolute -top-1 z-10 text-lg font-black drop-shadow-[0_2px_2px_rgba(0,0,0,.8)]"
                  style={{ color: f.color, left: `calc(50% + ${f.offset}px)` }}
                >
                  {f.text}
                </span>
              ))}
            <div key={`e${sim.enemyFx.n}`} className={fxClass(sim.enemyFx, "enemy")}>
              <div className={sim.done === "win" ? "translate-y-3 rotate-6 opacity-40 grayscale" : "anim-bob"}>
                <PixelSprite
                  name={encounter.sprite}
                  palette={encounter.palette}
                  className={`${encounter.boss ? "h-52 w-52" : "h-44 w-44"} drop-shadow-[0_8px_6px_rgba(0,0,0,.5)]`}
                  title={encounter.name}
                />
              </div>
            </div>
            <p className="font-display mt-1 max-w-full truncate text-[15px] font-bold text-[#f0e4c8]">{encounter.name}</p>
            <HpBar hp={sim.enemyHp} max={encounter.hp} tall />
            {sim.poison > 0 && (
              <p className="mt-1 text-[11px] font-bold text-[#a7e08a]">☠ {Math.round(sim.poison * 10) / 10} poison/s</p>
            )}
          </div>
        </div>
      </div>

      {/* weapons charging */}
      <div className="flex flex-wrap items-center gap-2 px-4 pt-3" aria-label="Your weapons">
        {stats.weapons.map((w, i) => {
          const d = def(w.item);
          const ready = 1 - Math.max(0, (sim.timers[i] ?? 0) / w.cooldown);
          return (
            <div key={w.item.uid} className="relative h-12 w-12 overflow-hidden rounded-xl" style={tileStyle(d)} title={d.name}>
              <ItemArt d={d} tier={w.item.tier} />
              <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/35">
                <div className="h-full bg-[#ffd166]" style={{ width: `${Math.min(100, ready * 100)}%` }} />
              </div>
            </div>
          );
        })}
        {stats.weapons.length === 0 && <p className="text-sm text-[var(--dim)]">No weapons packed. Bold.</p>}
      </div>

      <div className="min-h-[92px] px-4 pt-3" aria-live="polite">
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
            onClick={() => onFinish(sim.done === "win", Math.max(0, Math.round(sim.heroHp)))}
            className="anim-pop min-h-14 flex-1 rounded-2xl bg-[var(--accent)] px-4 text-lg font-black text-[var(--on-accent)] shadow-[0_5px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
          >
            {sim.done === "win" ? "Victory — grab the loot" : "You were unzipped…"}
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
