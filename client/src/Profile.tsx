import { useState, type ReactNode } from "react";
import { PROFILE_FIELDS } from "./sdk";
import { classDef, type GameState } from "./game";
import {
  PACK_DYES,
  PROFILE_ACCENTS,
  PROFILE_BANNERS,
  PROFILE_CHARMS,
  PROFILE_FRAMES,
  PROFILE_ICONS,
  PROFILE_TITLES,
  packDye,
  profileAccent,
  profileBanner,
  profileCharm,
  profileFrame,
  profileIcon,
  profileTitle,
  type PlayerProfile,
} from "./profileCatalog";
import { PixelSprite } from "./sprites";
import { Shard } from "./ui";


/** A painted icon in its frame, charm and all. Size comes from className. */
export function ProfileAvatar({
  profile,
  className = "h-16 w-16",
  title,
}: {
  profile: PlayerProfile;
  className?: string;
  title?: string;
}) {
  const frame = profileFrame(profile);
  const icon = profileIcon(profile);
  const charm = profileCharm(profile);
  return (
    <span
      className={`relative block shrink-0 ${className}`}
      style={{
        background: frame.ring,
        borderRadius: frame.radius,
        boxShadow: "0 5px 12px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.55), inset 0 -2px 5px rgba(0,0,0,.35)",
      }}
    >
      <span
        className="absolute block overflow-hidden"
        style={{
          inset: "6.5%",
          background: frame.inner,
          borderRadius: frame.radius,
          boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,.55), inset 0 -10px 18px rgba(0,0,0,.35)",
        }}
      >
        <PixelSprite
          name={icon.sprite}
          className="h-full w-full p-[4%] drop-shadow-[0_4px_4px_rgba(0,0,0,.5)]"
          title={title}
        />
      </span>
      <span
        aria-hidden
        className="absolute -top-1.5 left-1/2 flex h-5 min-w-5 -translate-x-1/2 items-center justify-center rounded-full border border-black/50 bg-[#1c1840] px-1 text-[11px] font-black leading-none shadow"
        style={{ color: frame.ornamentColor }}
      >
        {frame.ornament}
      </span>
      {charm.sprite && (
        <span
          aria-hidden
          className="absolute -bottom-1 -right-1 block h-[34%] w-[34%] rounded-full border border-black/50 bg-[#241a42]/95 p-[2%] shadow-lg"
        >
          <PixelSprite name={charm.sprite} className="h-full w-full" />
        </span>
      )}
    </span>
  );
}

/** The banner other crawlers meet in Versus: who you are, never what you packed. */
export function VersusBanner({
  profile,
  subtitle,
  chip,
  compact = false,
  children,
}: {
  profile: PlayerProfile;
  subtitle?: string;
  chip?: ReactNode;
  compact?: boolean;
  children?: ReactNode;
}) {
  const banner = profileBanner(profile);
  const accent = profileAccent(profile);
  return (
    <div
      className="relative overflow-hidden rounded-[24px] border-2 border-black/55 text-left shadow-[0_5px_0_rgba(0,0,0,.3),inset_0_0_45px_rgba(0,0,0,.35)]"
      style={{
        backgroundImage: banner.background,
        backgroundSize: "cover",
        backgroundPosition: banner.position ?? "center",
      }}
    >
      <div aria-hidden className="pointer-events-none absolute -right-3 top-1/2 h-[135%] w-32 -translate-y-1/2 opacity-45">
        <PixelSprite name={banner.motif} className="h-full w-full drop-shadow-[0_8px_8px_rgba(0,0,0,.55)]" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, transparent, ${accent.color}, transparent)` }}
      />
      <div className={`relative flex items-center gap-3.5 ${compact ? "px-3.5 py-3" : "px-4 py-4"}`}>
        <ProfileAvatar profile={profile} className={compact ? "h-16 w-16" : "h-[88px] w-[88px]"} />
        <div className="min-w-0 flex-1 pr-10">
          <p
            className={`font-display truncate font-black leading-tight text-[#fff3d6] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)] ${
              compact ? "text-[20px]" : "text-[26px]"
            }`}
          >
            {profile.name}
          </p>
          <p className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span
              className="rounded-full border border-black/40 bg-black/45 px-2 py-0.5 text-[11px] font-black uppercase tracking-wide"
              style={{ color: accent.color }}
            >
              {profileTitle(profile).name}
            </span>
            {chip}
          </p>
          {subtitle && (
            <p className="pt-1 text-[12.5px] font-bold leading-snug text-[#e6dcf7] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)]">
              {subtitle}
            </p>
          )}
          {!compact && profile.motto && (
            <p className="pt-1 text-[13px] italic leading-snug text-[#e6dcf7] drop-shadow-[0_2px_3px_rgba(0,0,0,.95)]">
              “{profile.motto}”
            </p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

type Tab = "icons" | "frames" | "banners" | "titles" | "style";

const TABS: { id: Tab; name: string }[] = [
  { id: "icons", name: "Icons" },
  { id: "frames", name: "Frames" },
  { id: "banners", name: "Banners" },
  { id: "titles", name: "Titles" },
  { id: "style", name: "Style" },
];

function Choice({
  label,
  selected,
  onClick,
  children,
  className = "",
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className={`relative rounded-2xl border-2 p-2 text-center transition-colors ${
        selected
          ? "border-[#ffd166] bg-[#4a3566] shadow-[0_0_0_2px_rgba(255,209,102,.35),0_4px_0_rgba(0,0,0,.3)]"
          : "border-[var(--border)] bg-[var(--surface)]"
      } ${className}`}
    >
      {selected && (
        <span
          aria-hidden
          className="absolute -right-1.5 -top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-black/40 bg-[#ffd166] text-[13px] font-black text-[#4a2f05] shadow"
        >
          ✓
        </span>
      )}
      {children}
    </button>
  );
}

function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="pb-2 pt-5">
      <h3 className="font-display text-lg font-black leading-tight">{children}</h3>
      {hint && <p className="text-[12.5px] leading-snug text-[var(--dim)]">{hint}</p>}
    </div>
  );
}

export function ProfileScreen({
  game,
  onBack,
  onChange,
}: {
  game: GameState;
  onBack: () => void;
  onChange: (profile: PlayerProfile) => void;
}) {
  const profile = game.profile;
  const [tab, setTab] = useState<Tab>("icons");
  const [name, setName] = useState(profile.name);
  const [motto, setMotto] = useState(profile.motto);
  const [nameError, setNameError] = useState("");
  const [saved, setSaved] = useState(false);
  const cls = classDef(game.classId);
  const record = game.versusRecord;
  const dye = packDye(profile);

  const choose = (patch: Partial<PlayerProfile>) => {
    setSaved(false);
    onChange({ ...profile, ...patch });
  };

  const saveWords = () => {
    if (!name.trim()) {
      setNameError("Your crawler needs a name — even a mysterious one.");
      return;
    }
    setNameError("");
    onChange({ ...profile, name: name.trim(), motto: motto.trim() });
    setName(name.trim());
    setMotto(motto.trim());
    setSaved(true);
  };

  const stats: { label: string; value: ReactNode }[] = [
    { label: "Best floor", value: game.bestFloor || "—" },
    { label: "Crawls", value: game.runs },
    { label: "Merges found", value: game.discovered.length },
    { label: "Versus stage", value: record.bestStage ? `${record.bestStage} / 10` : "—" },
    { label: "Stage wins", value: record.stageWins },
    { label: "Championships", value: record.championships },
  ];

  return (
    <main className="px-4 pb-7 pt-3">
      <div className="flex items-center gap-3 pb-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to main menu"
          className="min-h-11 min-w-11 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] text-lg font-black"
        >
          ←
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[26px] font-black leading-tight">Your crawler</h2>
          <p className="text-[12.5px] leading-snug text-[var(--dim)]">
            This is who the dungeon — and every Versus rival — meets.
          </p>
        </div>
        <span className="rounded-full border border-black/25 bg-[var(--surface)] px-2.5 py-1 text-sm">
          <Shard n={game.shards} />
        </span>
      </div>

      <VersusBanner
        profile={profile}
        subtitle={[
          cls ? `Currently crawling as the ${cls.name}` : "No class chosen yet",
          record.championships > 0 ? `${record.championships}× ladder champion` : "",
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      <div className="grid grid-cols-3 gap-2 pt-3" aria-label="Your record">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-center">
            <p className="font-display text-[19px] font-black leading-none tabular-nums">{stat.value}</p>
            <p className="pt-1 text-[10.5px] font-bold uppercase tracking-wide text-[var(--dim)]">{stat.label}</p>
          </div>
        ))}
      </div>

      <SectionTitle hint="Your name and battle cry travel with your Versus banner.">Name &amp; motto</SectionTitle>
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <label htmlFor="profile-name" className="text-[12px] font-black uppercase tracking-wide text-[var(--dim)]">
          Crawler name
        </label>
        <input
          {...PROFILE_FIELDS.name}
          id="profile-name"
          aria-label="Crawler name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError("");
            setSaved(false);
          }}
          className="mt-1 min-h-12 w-full rounded-xl border-2 border-[var(--border)] bg-[var(--stone2)] px-3 text-[17px] font-bold text-[var(--text)] outline-none focus:border-[#ffd166]"
          autoComplete="off"
        />
        {nameError && (
          <p role="alert" className="pt-1.5 text-[12.5px] font-bold text-[#ff9a8a]">
            {nameError}
          </p>
        )}
        <label htmlFor="profile-motto" className="block pt-3 text-[12px] font-black uppercase tracking-wide text-[var(--dim)]">
          Motto / battle cry
        </label>
        <input
          {...PROFILE_FIELDS.motto}
          id="profile-motto"
          aria-label="Motto or battle cry"
          value={motto}
          onChange={(event) => {
            setMotto(event.target.value);
            setSaved(false);
          }}
          placeholder="Packed, merged, dangerous."
          className="mt-1 min-h-12 w-full rounded-xl border-2 border-[var(--border)] bg-[var(--stone2)] px-3 text-[15px] font-semibold text-[var(--text)] outline-none focus:border-[#ffd166]"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={saveWords}
          className="mt-3 min-h-12 w-full rounded-2xl bg-[var(--accent)] font-black text-[var(--on-accent)] shadow-[0_4px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
        >
          {saved ? "Saved to your banner ✓" : "Save name & motto"}
        </button>
      </div>

      <div className="flex gap-1.5 pt-5" role="tablist" aria-label="Customization">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-11 flex-1 rounded-xl px-1 text-[13px] font-black ${
              tab === item.id
                ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_3px_0_rgba(0,0,0,.35)]"
                : "border-2 border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {tab === "icons" &&
        (["Crawlers", "Dungeon", "Treasures"] as const).map((group) => (
          <section key={group} aria-label={`${group} profile icons`}>
            <SectionTitle>{group}</SectionTitle>
            <div className="grid grid-cols-4 gap-2">
              {PROFILE_ICONS.filter((icon) => icon.group === group).map((icon) => (
                <Choice
                  key={icon.id}
                  label={`Profile icon ${icon.name}`}
                  selected={profile.iconId === icon.id}
                  onClick={() => choose({ iconId: icon.id })}
                >
                  <ProfileAvatar profile={{ ...profile, iconId: icon.id, charmId: "none" }} className="mx-auto h-14 w-14" />
                  <span className="block min-h-[28px] pt-1.5 text-[10.5px] font-bold leading-[1.15] text-[var(--dim)]">
                    {icon.name}
                  </span>
                </Choice>
              ))}
            </div>
          </section>
        ))}

      {tab === "frames" && (
        <section aria-label="Profile frames">
          <SectionTitle hint="Leather, moonlight, mimic teeth — the frame is half the introduction.">
            Profile frames
          </SectionTitle>
          <div className="grid grid-cols-3 gap-2.5">
            {PROFILE_FRAMES.map((frame) => (
              <Choice
                key={frame.id}
                label={`Profile frame ${frame.name}`}
                selected={profile.frameId === frame.id}
                onClick={() => choose({ frameId: frame.id })}
              >
                <ProfileAvatar profile={{ ...profile, frameId: frame.id }} className="mx-auto h-[74px] w-[74px]" />
                <span className="block min-h-[30px] pt-2 text-[11.5px] font-bold leading-[1.15]">{frame.name}</span>
              </Choice>
            ))}
          </div>
        </section>
      )}

      {tab === "banners" && (
        <section aria-label="Versus banners">
          <SectionTitle hint="Shown when a rival meets you in the arena. Your backpack stays zipped behind it.">
            Versus banners
          </SectionTitle>
          <div className="flex flex-col gap-3">
            {PROFILE_BANNERS.map((banner) => (
              <Choice
                key={banner.id}
                label={`Versus banner ${banner.name}`}
                selected={profile.bannerId === banner.id}
                onClick={() => choose({ bannerId: banner.id })}
                className="!p-1.5"
              >
                <VersusBanner profile={{ ...profile, bannerId: banner.id }} compact subtitle={banner.name} />
              </Choice>
            ))}
          </div>
        </section>
      )}

      {tab === "titles" && (
        <section aria-label="Titles">
          <SectionTitle hint="The little line under your name that does all the bragging.">Titles</SectionTitle>
          <div className="grid grid-cols-2 gap-2.5">
            {PROFILE_TITLES.map((title) => (
              <Choice
                key={title.id}
                label={`Title ${title.name}`}
                selected={profile.titleId === title.id}
                onClick={() => choose({ titleId: title.id })}
                className="min-h-[58px]"
              >
                <span
                  className="font-display flex min-h-[40px] items-center justify-center px-1 text-[15px] font-black leading-tight"
                  style={{ color: profile.titleId === title.id ? profileAccent(profile).color : undefined }}
                >
                  {title.name}
                </span>
              </Choice>
            ))}
          </div>
        </section>
      )}

      {tab === "style" && (
        <>
          <section aria-label="Accent colors">
            <SectionTitle hint="Your title, banner trim and arena glow.">Accent color</SectionTitle>
            <div className="grid grid-cols-4 gap-2.5">
              {PROFILE_ACCENTS.map((accent) => (
                <Choice
                  key={accent.id}
                  label={`Accent color ${accent.name}`}
                  selected={profile.accentId === accent.id}
                  onClick={() => choose({ accentId: accent.id })}
                >
                  <span
                    aria-hidden
                    className="mx-auto block h-11 w-11 rounded-full border-2 border-black/50 shadow-inner"
                    style={{ background: `radial-gradient(circle at 35% 28%, #ffffff, ${accent.color} 42%, #241a42 115%)` }}
                  />
                  <span className="block min-h-[28px] pt-1.5 text-[10.5px] font-bold leading-[1.15] text-[var(--dim)]">
                    {accent.name}
                  </span>
                </Choice>
              ))}
            </div>
          </section>

          <section aria-label="Backpack charms">
            <SectionTitle hint="A little luck clipped to the corner of your icon.">Backpack charm</SectionTitle>
            <div className="grid grid-cols-4 gap-2.5">
              {PROFILE_CHARMS.map((charm) => (
                <Choice
                  key={charm.id}
                  label={`Backpack charm ${charm.name}`}
                  selected={profile.charmId === charm.id}
                  onClick={() => choose({ charmId: charm.id })}
                >
                  {charm.sprite ? (
                    <PixelSprite name={charm.sprite} className="mx-auto h-12 w-12" />
                  ) : (
                    <span aria-hidden className="flex h-12 items-center justify-center text-xl text-[var(--dim)]">
                      —
                    </span>
                  )}
                  <span className="block min-h-[28px] pt-1 text-[10.5px] font-bold leading-[1.15] text-[var(--dim)]">
                    {charm.name}
                  </span>
                </Choice>
              ))}
            </div>
          </section>

          <section aria-label="Backpack dyes">
            <SectionTitle hint={`Your actual backpack, everywhere you pack it. Right now: ${dye.name}.`}>
              Backpack dye
            </SectionTitle>
            <div className="grid grid-cols-2 gap-2.5">
              {PACK_DYES.map((item) => (
                <Choice
                  key={item.id}
                  label={`Backpack dye ${item.name}`}
                  selected={profile.packDyeId === item.id}
                  onClick={() => choose({ packDyeId: item.id })}
                >
                  <span
                    aria-hidden
                    className="relative mx-auto block h-[74px] w-full overflow-hidden rounded-[20px] shadow-inner"
                    style={{ background: item.background }}
                  >
                    <span className="absolute inset-1.5 rounded-[16px] stitch" />
                    <span className="absolute inset-x-4 top-3 grid grid-cols-4 gap-1">
                      {Array.from({ length: 8 }, (_, i) => (
                        <span key={i} className="pack-cell h-5" />
                      ))}
                    </span>
                    <span
                      className="absolute -top-1 left-1/2 h-5 w-16 -translate-x-1/2 rounded-t-full border-[6px] border-b-0"
                      style={{ borderColor: item.strap }}
                    />
                  </span>
                  <span className="block pt-2 text-[12.5px] font-black leading-tight">{item.name}</span>
                </Choice>
              ))}
            </div>
          </section>
        </>
      )}

      <button
        type="button"
        onClick={onBack}
        className="mt-7 min-h-13 w-full rounded-2xl bg-[var(--accent)] px-4 py-3 text-[17px] font-black text-[var(--on-accent)] shadow-[0_4px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none"
      >
        Looking dangerous — back to the menu
      </button>
    </main>
  );
}
