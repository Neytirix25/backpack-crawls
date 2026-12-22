// Who a crawler is when other crawlers meet them: a name, a painted icon
// in a frame, a Versus banner, and the little choices around the edges.
// Everything here is cosmetic and everything is available — the arena
// should recognize you before it has any idea what you packed.

export interface PlayerProfile {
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

export const DEFAULT_PROFILE: PlayerProfile = {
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

export interface ProfileIcon {
  id: string;
  name: string;
  sprite: string;
  group: "Crawlers" | "Dungeon" | "Treasures";
}

export const PROFILE_ICONS: ProfileIcon[] = [
  { id: "knight", name: "Knight", sprite: "knight_hero", group: "Crawlers" },
  { id: "ranger", name: "Ranger", sprite: "ranger_hero", group: "Crawlers" },
  { id: "mage", name: "Mage", sprite: "hero", group: "Crawlers" },
  { id: "alchemist", name: "Alchemist", sprite: "alchemist_hero", group: "Crawlers" },
  { id: "backpack", name: "The Backpack", sprite: "backpack", group: "Crawlers" },
  { id: "campfire", name: "Campfire", sprite: "campfire", group: "Crawlers" },
  { id: "mimic", name: "Backpack Mimic", sprite: "mimic", group: "Dungeon" },
  { id: "goblin", name: "Loot Goblin", sprite: "goblin", group: "Dungeon" },
  { id: "skeleton", name: "Dusty Skeleton", sprite: "skeleton", group: "Dungeon" },
  { id: "slime", name: "Puddle Slime", sprite: "slime", group: "Dungeon" },
  { id: "bat", name: "Cave Bat", sprite: "bat", group: "Dungeon" },
  { id: "wraith", name: "Lantern Wraith", sprite: "wraith", group: "Dungeon" },
  { id: "golem", name: "Stone Golem", sprite: "golem", group: "Dungeon" },
  { id: "brute", name: "Mushroom Brute", sprite: "brute", group: "Dungeon" },
  { id: "chest", name: "Loot Chest", sprite: "chest", group: "Dungeon" },
  { id: "door", name: "Dungeon Door", sprite: "door", group: "Dungeon" },
  { id: "oathblade", name: "Oathblade", sprite: "sword_gold", group: "Treasures" },
  { id: "flamebrand", name: "Flamebrand", sprite: "sword_flame", group: "Treasures" },
  { id: "shield", name: "Golden Shield", sprite: "shield_gold", group: "Treasures" },
  { id: "banner", name: "War Banner", sprite: "banner", group: "Treasures" },
  { id: "crystal", name: "Mana Crystal", sprite: "gem_blue", group: "Treasures" },
  { id: "void", name: "Void Shard", sprite: "gem_dark", group: "Treasures" },
  { id: "grimoire", name: "Void Grimoire", sprite: "book_dark", group: "Treasures" },
  { id: "orb", name: "Comet Orb", sprite: "orb_blue", group: "Treasures" },
  { id: "elixir", name: "Golden Elixir", sprite: "potion_gold", group: "Treasures" },
  { id: "gerald", name: "Gerald the Slime", sprite: "slime_jar", group: "Treasures" },
  { id: "hat", name: "Wizard Hat", sprite: "hat_wizard", group: "Treasures" },
  { id: "lantern", name: "Trail Lantern", sprite: "lantern", group: "Treasures" },
];

export interface ProfileFrame {
  id: string;
  name: string;
  ring: string;
  inner: string;
  radius: string;
  ornament: string;
  ornamentColor: string;
}

export const PROFILE_FRAMES: ProfileFrame[] = [
  {
    id: "trail-leather", name: "Trail Leather",
    ring: "linear-gradient(145deg,#d29a5b,#7d4c26 48%,#4a2b12)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#4a3566,#241a42 68%)",
    radius: "28%", ornament: "◆", ornamentColor: "#f0c98a",
  },
  {
    id: "torch-gold", name: "Torch Gold",
    ring: "linear-gradient(145deg,#fff0bd,#f2a541 38%,#9a6414 72%,#ffd166)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#46539e,#1a1e49 72%)",
    radius: "28%", ornament: "✦", ornamentColor: "#ffe1a1",
  },
  {
    id: "moonlit-silver", name: "Moonlit Silver",
    ring: "linear-gradient(145deg,#ffffff,#a9cdec 42%,#5b6b8c 74%,#dbeafe)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 10%,#35507a,#14122e 74%)",
    radius: "50%", ornament: "☾", ornamentColor: "#dbeafe",
  },
  {
    id: "arcane-violet", name: "Arcane Violet",
    ring: "linear-gradient(145deg,#e9d5ff,#8a6fc9 42%,#3c2f66 76%,#c2a3dd)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#5f4396,#1d1438 74%)",
    radius: "24%", ornament: "✧", ornamentColor: "#e9d5ff",
  },
  {
    id: "emerald-vine", name: "Emerald Vine",
    ring: "linear-gradient(145deg,#c6f29a,#3fae7a 42%,#14532d 76%,#7ac74f)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#1f5a46,#0d2b26 74%)",
    radius: "34% 24% 34% 24%", ornament: "❧", ornamentColor: "#c6f29a",
  },
  {
    id: "crimson-oath", name: "Crimson Oath",
    ring: "linear-gradient(145deg,#ffd166,#d94f4f 38%,#6d1420 76%,#f2a541)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#5a2436,#24101f 74%)",
    radius: "20%", ornament: "♜", ornamentColor: "#ffd166",
  },
  {
    id: "frostglass", name: "Frostglass",
    ring: "linear-gradient(145deg,#ffffff,#9fd4e8 40%,#356a8c 76%,#cffafe)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 10%,#2c5a78,#10233d 76%)",
    radius: "26%", ornament: "❄", ornamentColor: "#cffafe",
  },
  {
    id: "campfire-ember", name: "Campfire Ember",
    ring: "linear-gradient(145deg,#ffe1a1,#f08a3c 40%,#7d2c1c 78%,#ffb36b)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 88%,#6d2d16,#24101f 72%)",
    radius: "30%", ornament: "✺", ornamentColor: "#ffe1a1",
  },
  {
    id: "mimic-teeth", name: "Mimic Teeth",
    ring: "repeating-linear-gradient(45deg,#f3e7c8 0 7px,#7d2c1c 7px 13px,#3a1420 13px 20px)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#5a2436,#160b18 76%)",
    radius: "18%", ornament: "▼", ornamentColor: "#f3e7c8",
  },
  {
    id: "void", name: "Void Grimoire",
    ring: "linear-gradient(145deg,#c2a3dd,#241a2e 42%,#090713 76%,#6b4396)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#31204d,#070512 76%)",
    radius: "22%", ornament: "◈", ornamentColor: "#c2a3dd",
  },
  {
    id: "royal-amethyst", name: "Royal Amethyst",
    ring: "linear-gradient(145deg,#fde68a,#a855f7 36%,#4c1d95 72%,#f2c063)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#4c2a78,#1b1038 76%)",
    radius: "28%", ornament: "♛", ornamentColor: "#fde68a",
  },
  {
    id: "champion-laurel", name: "Champion Laurel",
    ring: "linear-gradient(145deg,#fff7cc,#d9a521 34%,#3f7a2d 68%,#ffe98a)",
    inner: "radial-gradient(ellipse 120% 100% at 50% 12%,#315a3a,#14251f 76%)",
    radius: "50%", ornament: "♕", ornamentColor: "#fff0bd",
  },
];

export interface ProfileBanner {
  id: string;
  name: string;
  background: string;
  motif: string;
  position?: string;
}

const shade = (from: string, to = "rgba(13,11,34,.88)") =>
  `linear-gradient(90deg, ${from}, rgba(13,11,34,.48) 58%, ${to})`;

export const PROFILE_BANNERS: ProfileBanner[] = [
  {
    id: "crescent-castle", name: "Crescent Castle",
    background: `${shade("rgba(13,11,34,.78)")}, var(--scene-hero)`,
    motif: "backpack", position: "center 30%",
  },
  {
    id: "moonlit-bridge", name: "Moonlit Bridge",
    background: `${shade("rgba(13,11,34,.82)")}, var(--scene-arena)`,
    motif: "lantern", position: "center 36%",
  },
  {
    id: "deep-dungeon", name: "The Deep Dungeon",
    background: `${shade("rgba(9,7,24,.88)")}, var(--scene-bg)`,
    motif: "door", position: "center 18%",
  },
  {
    id: "knight-crimson", name: "Knight's Crimson",
    background: "linear-gradient(105deg,#2b0f1c,#7d1f2d 48%,#3a1420), repeating-linear-gradient(45deg,rgba(255,209,102,.14) 0 2px,transparent 2px 18px)",
    motif: "banner",
  },
  {
    id: "forest-trail", name: "Forest Trail",
    background: "radial-gradient(ellipse 80% 130% at 82% 0%,rgba(198,242,154,.38),transparent 52%), linear-gradient(105deg,#0d2b26,#1f5a3d 52%,#10251f)",
    motif: "ranger_hero",
  },
  {
    id: "arcane-stars", name: "Arcane Stars",
    background: "radial-gradient(circle at 78% 22%,rgba(255,209,102,.55) 0 2px,transparent 3px), radial-gradient(circle at 64% 68%,rgba(255,255,255,.7) 0 1.5px,transparent 3px), radial-gradient(circle at 90% 74%,rgba(194,163,221,.8) 0 2px,transparent 4px), linear-gradient(105deg,#160f33,#4c2a78 55%,#1b1038)",
    motif: "orb_blue",
  },
  {
    id: "alchemist-fumes", name: "Alchemist Fumes",
    background: "radial-gradient(ellipse 65% 120% at 84% 100%,rgba(122,199,79,.55),transparent 58%), radial-gradient(ellipse 45% 90% at 62% 0%,rgba(63,174,122,.35),transparent 60%), linear-gradient(105deg,#10251f,#24513a 52%,#17251c)",
    motif: "slime_jar",
  },
  {
    id: "golden-champion", name: "Golden Champion",
    background: "repeating-linear-gradient(115deg,rgba(255,240,189,.13) 0 3px,transparent 3px 22px), linear-gradient(105deg,#3a2405,#9a6414 50%,#4a2f05)",
    motif: "shield_gold",
  },
  {
    id: "void-grimoire", name: "Void Grimoire",
    background: "radial-gradient(ellipse 70% 120% at 85% 50%,rgba(138,111,201,.5),transparent 58%), linear-gradient(105deg,#070512,#241a2e 55%,#090713)",
    motif: "book_dark",
  },
  {
    id: "campfire-cozy", name: "Campfire Cozy",
    background: "radial-gradient(ellipse 65% 125% at 84% 100%,rgba(240,138,60,.68),transparent 58%), linear-gradient(105deg,#1c1230,#4a2430 55%,#2b160f)",
    motif: "campfire",
  },
  {
    id: "mimic-hoard", name: "Mimic Hoard",
    background: "radial-gradient(ellipse 70% 110% at 86% 100%,rgba(242,165,65,.55),transparent 56%), linear-gradient(105deg,#160b18,#4a2030 54%,#24101f)",
    motif: "mimic",
  },
  {
    id: "frost-peak", name: "Frost Peak",
    background: "radial-gradient(ellipse 75% 120% at 86% 0%,rgba(207,250,254,.55),transparent 56%), linear-gradient(105deg,#0d1d38,#245a78 54%,#10233d)",
    motif: "gem_blue",
  },
];

export const PROFILE_TITLES = [
  { id: "backpack-crawler", name: "Backpack Crawler" },
  { id: "merge-goblin", name: "Merge Goblin" },
  { id: "rank-five-dreamer", name: "Rank Five Dreamer" },
  { id: "packing-perfectionist", name: "Packing Perfectionist" },
  { id: "certified-hoarder", name: "Certified Hoarder" },
  { id: "dungeon-diver", name: "Dungeon Diver" },
  { id: "boss-unzipper", name: "Boss Unzipper" },
  { id: "mimic-survivor", name: "Mimic Survivor" },
  { id: "cozy-camper", name: "Cozy Camper" },
  { id: "arena-menace", name: "Arena Menace" },
  { id: "ladder-climber", name: "Ladder Climber" },
  { id: "loot-enthusiast", name: "Loot Enthusiast" },
  { id: "synergy-witch", name: "Synergy Witch" },
  { id: "gerald-friend", name: "Friend of Gerald" },
  { id: "zipper-royalty", name: "Zipper Royalty" },
  { id: "unknown-quantity", name: "Unknown Quantity" },
] as const;

export const PROFILE_ACCENTS = [
  { id: "torch", name: "Torch Gold", color: "#f2b15c" },
  { id: "moon", name: "Moon Silver", color: "#cfe4ff" },
  { id: "arcane", name: "Arcane Violet", color: "#c2a3dd" },
  { id: "emerald", name: "Emerald", color: "#7fe0b2" },
  { id: "crimson", name: "Crimson", color: "#ff9a8a" },
  { id: "frost", name: "Frost", color: "#9fd4e8" },
  { id: "rose", name: "Rose", color: "#ffb3d9" },
  { id: "lime", name: "Slime Lime", color: "#c6f29a" },
] as const;

export const PROFILE_CHARMS = [
  { id: "none", name: "No charm", sprite: "" },
  { id: "clover", name: "Lucky Clover", sprite: "clover" },
  { id: "ruby", name: "Ruby", sprite: "gem_red" },
  { id: "crystal", name: "Mana Crystal", sprite: "gem_blue" },
  { id: "acorn", name: "Lucky Acorn", sprite: "acorn" },
  { id: "feather", name: "Hawk Feather", sprite: "feather" },
  { id: "lantern", name: "Tiny Lantern", sprite: "lantern" },
  { id: "ring", name: "Star Ring", sprite: "ring_gold" },
  { id: "mushroom", name: "Moon Mushroom", sprite: "mushroom_blue" },
  { id: "candle", name: "Spell Candle", sprite: "candle_purple" },
  { id: "elixir", name: "Pocket Elixir", sprite: "potion_gold" },
  { id: "garlic", name: "Brave Garlic", sprite: "garlic" },
] as const;

export const PACK_DYES = [
  {
    id: "trail-leather", name: "Trail Leather",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #a8743d, #7d4c26 52%, #54300f)",
    strap: "#5d371e",
  },
  {
    id: "midnight-indigo", name: "Midnight Indigo",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #5a4a9e, #332b5e 52%, #1c1840)",
    strap: "#241a42",
  },
  {
    id: "moss", name: "Forest Moss",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #4d7c4d, #2f5a3d 52%, #183324)",
    strap: "#24402c",
  },
  {
    id: "crimson-oath", name: "Crimson Oath",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #a84a52, #6d2432 52%, #3f1420)",
    strap: "#4a1a26",
  },
  {
    id: "teal-ward", name: "Teal Ward",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #2c7a72, #1b474d 52%, #102d36)",
    strap: "#173a40",
  },
  {
    id: "plum", name: "Arcane Plum",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #7a4a96, #4c2a68 52%, #2c1842)",
    strap: "#38204f",
  },
  {
    id: "charcoal", name: "Dungeon Charcoal",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #5a5470, #373147 52%, #1e1a2c)",
    strap: "#292437",
  },
  {
    id: "gilded", name: "Gilded Champion",
    background: "radial-gradient(ellipse 120% 90% at 50% 0%, #d9a521, #9a6414 52%, #5f3c08)",
    strap: "#6b4210",
  },
] as const;

const byId = <T extends { id: string }>(items: readonly T[], id: string, fallback: T): T =>
  items.find((item) => item.id === id) ?? fallback;

export const profileIcon = (profile: PlayerProfile) =>
  byId(PROFILE_ICONS, profile.iconId, PROFILE_ICONS[4] as ProfileIcon);
export const profileFrame = (profile: PlayerProfile) =>
  byId(PROFILE_FRAMES, profile.frameId, PROFILE_FRAMES[1] as ProfileFrame);
export const profileBanner = (profile: PlayerProfile) =>
  byId(PROFILE_BANNERS, profile.bannerId, PROFILE_BANNERS[0] as ProfileBanner);
export const profileTitle = (profile: PlayerProfile) =>
  byId(PROFILE_TITLES, profile.titleId, PROFILE_TITLES[0]);
export const profileAccent = (profile: PlayerProfile) =>
  byId(PROFILE_ACCENTS, profile.accentId, PROFILE_ACCENTS[0]);
export const profileCharm = (profile: PlayerProfile) =>
  byId(PROFILE_CHARMS, profile.charmId, PROFILE_CHARMS[1]);
export const packDye = (profile: PlayerProfile) =>
  byId(PACK_DYES, profile.packDyeId, PACK_DYES[0]);

/** A profile from a save or another player, with every choice made safe. */
export function cleanProfile(value: Partial<PlayerProfile> | null | undefined): PlayerProfile {
  const merged = { ...DEFAULT_PROFILE, ...(value ?? {}) };
  return {
    ...merged,
    name: merged.name.trim().slice(0, 24) || DEFAULT_PROFILE.name,
    motto: merged.motto.trim().slice(0, 80),
    iconId: profileIcon(merged).id,
    frameId: profileFrame(merged).id,
    bannerId: profileBanner(merged).id,
    titleId: profileTitle(merged).id,
    accentId: profileAccent(merged).id,
    charmId: profileCharm(merged).id,
    packDyeId: packDye(merged).id,
  };
}
