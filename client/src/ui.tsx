import type { CSSProperties } from "react";
import type { ItemDef } from "./game";
import { PixelSprite } from "./sprites";

// Deep jewel tiles, like the night in the painting, so the torchlit item
// art glows against them. Kind still reads at a glance: indigo weapons,
// teal armor, violet trinkets, ember supplies.
export const KIND_BG: Record<string, string> = {
  weapon: "radial-gradient(ellipse 130% 110% at 50% 18%,#46539e,#272c63 58%,#1a1e49)",
  armor: "radial-gradient(ellipse 130% 110% at 50% 18%,#2c6e66,#1b474d 58%,#12333d)",
  trinket: "radial-gradient(ellipse 130% 110% at 50% 18%,#6b4396,#42286b 58%,#2c1a4f)",
  supply: "radial-gradient(ellipse 130% 110% at 50% 18%,#8a5a2b,#5f3c1c 58%,#422812)",
};

export function tileStyle(d: ItemDef): CSSProperties {
  return d.merged
    ? {
        background: "radial-gradient(ellipse 130% 110% at 50% 15%,#ffe1a1,#e8a94e 52%,#9a6414)",
        border: "2px solid #6b4210",
        boxShadow: "inset 0 0 0 2px rgba(255,240,200,.75), 0 3px 6px rgba(0,0,0,.35)",
      }
    : {
        background: KIND_BG[d.kind],
        border: "2px solid rgba(13,11,34,.85)",
        boxShadow: "inset 0 0 0 1.5px rgba(255,225,161,.38), 0 3px 6px rgba(0,0,0,.4)",
      };
}

export function Stars({ tier, className = "" }: { tier: number; className?: string }) {
  if (tier < 2) return null;
  return (
    <span
      className={`pointer-events-none rounded-full border border-[#6b4210] px-1.5 py-0.5 font-black leading-none ${
        tier >= 5 ? "bg-gradient-to-r from-[#c2a3dd] to-[#ffd166] text-[#241a2e]" : "bg-[#ffd166] text-[#6b4210]"
      } ${className}`}
      aria-hidden
    >
      R{tier}
    </span>
  );
}

export function ItemArt({
  d,
  tier = 1,
  rot = false,
  className = "h-full w-full",
}: {
  d: ItemDef;
  tier?: number;
  rot?: boolean;
  className?: string;
}) {
  // A rotated item lies sideways in its squares, so the painting stays
  // large instead of shrinking upright into a wide slot.
  const sideways = rot && d.w !== d.h;
  return (
    <span className="relative block h-full w-full overflow-hidden">
      {sideways ? (
        <span
          className="absolute left-1/2 top-1/2 block"
          style={{
            width: `${(d.w / d.h) * 100}%`,
            height: `${(d.h / d.w) * 100}%`,
            transform: "translate(-50%, -50%) rotate(90deg)",
          }}
        >
          <PixelSprite name={d.sprite} palette={d.palette} className="h-full w-full p-[3%]" />
        </span>
      ) : (
        <PixelSprite name={d.sprite} palette={d.palette} className={`${className} p-[3%]`} />
      )}
      <Stars tier={tier} className="absolute right-0.5 top-0.5 text-[11px] drop-shadow-[0_1px_0_rgba(255,240,200,.9)]" />
    </span>
  );
}

export function Footprint({ w, h }: { w: number; h: number }) {
  return (
    <span
      className="inline-grid gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${w},7px)` }}
      aria-label={`${w} by ${h} squares`}
      role="img"
    >
      {Array.from({ length: w * h }, (_, i) => (
        <span key={i} className="h-[7px] w-[7px] rounded-[2px] bg-[var(--accent)] opacity-80" />
      ))}
    </span>
  );
}

export function Coin({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold tabular-nums ${className}`}>
      <span
        aria-hidden
        className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-[#9a6414]"
        style={{ background: "radial-gradient(circle at 35% 30%,#ffe1a1,#f2a541 60%,#c97a1e)" }}
      />
      {n}
      <span className="sr-only">gold</span>
    </span>
  );
}

export function Shard({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${className}`}>
      <span aria-hidden className="text-[15px] leading-none text-[#8fd8e8]">◆</span>
      {n}
      <span className="sr-only">shards</span>
    </span>
  );
}

export function HpBar({ hp, max, block = 0, tall = false }: { hp: number; max: number; block?: number; tall?: boolean }) {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100));
  const blockPct = Math.max(0, Math.min(100 - pct, (block / Math.max(1, max)) * 100));
  return (
    <div
      className={`relative w-full overflow-hidden rounded-full border border-black/50 bg-black/45 ${tall ? "h-5" : "h-3.5"}`}
      role="img"
      aria-label={`${Math.max(0, Math.ceil(hp))} of ${max} health${block ? `, ${Math.ceil(block)} block` : ""}`}
    >
      <div
        className="h-full transition-[width] duration-200"
        style={{
          width: `${pct}%`,
          background: pct > 30 ? "linear-gradient(180deg,#9be06e,#57a84b)" : "linear-gradient(180deg,#f08a7a,#d94f4f)",
        }}
      />
      {block > 0 && (
        <div className="absolute top-0 h-full bg-[#8fb8dd]" style={{ left: `${pct}%`, width: `${blockPct}%` }} />
      )}
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold leading-none text-white drop-shadow-[0_1px_1px_rgba(0,0,0,.8)]">
        {Math.max(0, Math.ceil(hp))} / {max}
        {block > 0 ? `  +${Math.ceil(block)}` : ""}
      </span>
    </div>
  );
}
