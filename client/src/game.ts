// Backpack Crawls — catalog, recipes, enemies, and the rules that turn a
// packed backpack into a fighter. The pack is the character sheet: every
// number in a battle comes from what is in the grid and what it touches.

import { DEFAULT_PROFILE, type PlayerProfile } from "./profileCatalog";

export type { PlayerProfile } from "./profileCatalog";

export const COLS = 7;
export const MAX_RANK = 5;

export type ItemKind = "weapon" | "armor" | "trinket" | "supply";
export type ClassId = "knight" | "ranger" | "mage" | "alchemist";
export type DifficultyId = "cozy" | "classic" | "brutal";
export type GameMode = "dungeon" | "versus";

export interface Settings {
  battleSpeed: "normal" | "fast";
  reduceMotion: boolean;
  mergeHints: boolean;
  vibration: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  battleSpeed: "normal",
  reduceMotion: false,
  mergeHints: true,
  vibration: true,
};

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  w: number;
  h: number;
  price: number;
  sprite: string;
  palette: Record<string, string>;
  merged?: boolean;
  classId?: ClassId;
  dmg?: number;
  cooldown?: number; // seconds between swings
  poison?: number; // damage per second, stacked on hit
  block?: number; // shield at the start of each fight
  maxHp?: number;
  regen?: number; // hp per second
  crit?: number; // percent
  haste?: number; // percent faster swings
  heal?: number; // once per fight, when hurt
  weaken?: number; // enemy hits for this much less
  thorns?: number;
  gold?: number; // extra gold per win
  auraDmg?: number; // to weapons it touches
  auraPoison?: number;
  flavor: string;
}

const STEEL = { a: "#c7d2e8", b: "#8fa3c4", c: "#f2a541" };
const WOOD = { a: "#c98d54", b: "#9a6535", c: "#7ac74f" };

const SHARED_ITEMS: Record<string, ItemDef> = {
  wooden_sword: { id: "wooden_sword", name: "Wooden Sword", kind: "weapon", w: 1, h: 3, price: 5, sprite: "sword", palette: WOOD, dmg: 7, cooldown: 1.6, flavor: "Whittled with love. Splinters count as damage." },
  dagger: { id: "dagger", name: "Rusty Dagger", kind: "weapon", w: 1, h: 2, price: 4, sprite: "dagger", palette: { a: "#b08a6a", b: "#7d5a40", c: "#e05260" }, dmg: 4, cooldown: 0.9, crit: 8, flavor: "Fast, tetanus-adjacent." },
  short_bow: { id: "short_bow", name: "Short Bow", kind: "weapon", w: 2, h: 3, price: 7, sprite: "bow", palette: { a: "#7ac74f", b: "#4d7c33", c: "#f2a541" }, dmg: 7, cooldown: 1.2, flavor: "The arrows are in there somewhere." },
  hand_axe: { id: "hand_axe", name: "Hand Axe", kind: "weapon", w: 2, h: 3, price: 8, sprite: "axe", palette: STEEL, dmg: 14, cooldown: 2.2, flavor: "For firewood. And goblins." },
  bomb: { id: "bomb", name: "Round Bomb", kind: "weapon", w: 2, h: 2, price: 7, sprite: "bomb", palette: { a: "#4a4258", b: "#2e2838", c: "#f2a541" }, dmg: 18, cooldown: 4, flavor: "Somehow always another one in the pack." },
  poison_vial: { id: "poison_vial", name: "Poison Vial", kind: "weapon", w: 1, h: 2, price: 5, sprite: "vial", palette: { a: "#7ac74f", b: "#4d7c33", c: "#c6f29a" }, dmg: 0, cooldown: 2.4, poison: 3, flavor: "Do not drink. Again." },
  buckler: { id: "buckler", name: "Oak Buckler", kind: "armor", w: 2, h: 2, price: 5, sprite: "shield", palette: { a: "#a9743f", b: "#7a4a2b", c: "#c7d2e8" }, block: 13, flavor: "A very committed dinner plate." },
  leather_cap: { id: "leather_cap", name: "Leather Cap", kind: "armor", w: 1, h: 1, price: 3, sprite: "cap", palette: { a: "#a9743f", b: "#7a4a2b", c: "#f2a541" }, block: 6, flavor: "Fits in any corner." },
  swift_boots: { id: "swift_boots", name: "Swift Boots", kind: "armor", w: 2, h: 1, price: 5, sprite: "boots", palette: { a: "#5b7fa6", b: "#3c5a7d", c: "#f2a541" }, haste: 10, crit: 4, flavor: "Laces tied. Probably." },
  ruby: { id: "ruby", name: "Ruby", kind: "trinket", w: 1, h: 1, price: 6, sprite: "gem", palette: { a: "#e05260", b: "#9e2b3a", c: "#ffb3ba" }, auraDmg: 3, flavor: "Weapons it touches hit harder." },
  emerald: { id: "emerald", name: "Emerald", kind: "trinket", w: 1, h: 1, price: 6, sprite: "gem", palette: { a: "#3fae7a", b: "#22704d", c: "#a7f0cf" }, auraPoison: 2, flavor: "Weapons it touches turn venomous." },
  whetstone: { id: "whetstone", name: "Whetstone", kind: "trinket", w: 1, h: 1, price: 3, sprite: "stone", palette: { a: "#9a93ad", b: "#6d6484", c: "#f2a541" }, auraDmg: 2, flavor: "Shhhk. Shhhk. Sharper." },
  candle: { id: "candle", name: "Dungeon Candle", kind: "trinket", w: 1, h: 2, price: 4, sprite: "candle", palette: { a: "#f3e3c2", b: "#d9c39a", c: "#e05260" }, auraDmg: 2, flavor: "Lit. Inside the backpack. Fine." },
  clover: { id: "clover", name: "Lucky Clover", kind: "trinket", w: 1, h: 1, price: 5, sprite: "clover", palette: { a: "#57a84b", b: "#35702d", c: "#c6f29a" }, crit: 10, flavor: "Four leaves, zero doubts." },
  coin_purse: { id: "coin_purse", name: "Coin Purse", kind: "trinket", w: 2, h: 1, price: 5, sprite: "purse", palette: { a: "#8a5aa8", b: "#5f3a78", c: "#f2a541" }, gold: 3, flavor: "Jingles encouragingly after every win." },
  health_potion: { id: "health_potion", name: "Health Potion", kind: "supply", w: 1, h: 2, price: 5, sprite: "potion", palette: { a: "#e05260", b: "#9e2b3a", c: "#ffb3ba" }, heal: 20, flavor: "Cherry-ish. Refills itself between fights." },
  herbs: { id: "herbs", name: "Healing Herbs", kind: "supply", w: 1, h: 1, price: 3, sprite: "herb", palette: { a: "#57a84b", b: "#35702d", c: "#c6f29a" }, regen: 0.5, flavor: "Smells like a good decision." },
  mushroom: { id: "mushroom", name: "Sturdy Mushroom", kind: "supply", w: 1, h: 1, price: 3, sprite: "mushroom", palette: { a: "#d95550", b: "#a03636", c: "#fff7e6" }, maxHp: 9, flavor: "Grows back bigger. So do you." },
  garlic: { id: "garlic", name: "Brave Garlic", kind: "supply", w: 1, h: 1, price: 4, sprite: "garlic", palette: { a: "#e8dcc4", b: "#c2b096", c: "#57a84b" }, weaken: 2, flavor: "Everything down here hates the smell." },

  // ---- merged ----
  knights_blade: { id: "knights_blade", name: "Knight's Blade", kind: "weapon", w: 1, h: 3, price: 12, sprite: "sword", palette: STEEL, merged: true, dmg: 13, cooldown: 1.5, flavor: "The whetstone believed in it." },
  flamebrand: { id: "flamebrand", name: "Flamebrand", kind: "weapon", w: 1, h: 3, price: 14, sprite: "sword", palette: { a: "#f08a3c", b: "#c2512f", c: "#ffd166" }, merged: true, dmg: 12, cooldown: 1.4, poison: 2, flavor: "Warm to the touch. Hot to the goblin." },
  venom_fang: { id: "venom_fang", name: "Venom Fang", kind: "weapon", w: 1, h: 2, price: 12, sprite: "dagger", palette: { a: "#7ac74f", b: "#4d7c33", c: "#c6f29a" }, merged: true, dmg: 6, cooldown: 0.8, poison: 2, crit: 10, flavor: "It drips. On purpose now." },
  thornbow: { id: "thornbow", name: "Thornbow", kind: "weapon", w: 2, h: 3, price: 16, sprite: "bow", palette: { a: "#3fae7a", b: "#22704d", c: "#e05260" }, merged: true, dmg: 10, cooldown: 1.1, poison: 2, flavor: "Grown, not made." },
  magma_axe: { id: "magma_axe", name: "Magma Axe", kind: "weapon", w: 2, h: 3, price: 18, sprite: "axe", palette: { a: "#e0653a", b: "#93351f", c: "#ffd166" }, merged: true, dmg: 22, cooldown: 2.1, poison: 2, flavor: "Do not store near the candle. Or do." },
  firebomb: { id: "firebomb", name: "Firebomb", kind: "weapon", w: 2, h: 2, price: 16, sprite: "bomb", palette: { a: "#c2512f", b: "#7d2c1c", c: "#ffd166" }, merged: true, dmg: 34, cooldown: 3.6, flavor: "The candle finally got its wish." },
  ember_aegis: { id: "ember_aegis", name: "Ember Aegis", kind: "armor", w: 2, h: 2, price: 15, sprite: "shield", palette: { a: "#c2512f", b: "#7d2c1c", c: "#ffd166" }, merged: true, block: 26, thorns: 5, flavor: "Hitting it is a mistake you make once." },
  guardian_helm: { id: "guardian_helm", name: "Guardian Helm", kind: "armor", w: 2, h: 2, price: 13, sprite: "shield", palette: { a: "#8fa3c4", b: "#5b7fa6", c: "#7ac74f" }, merged: true, block: 22, maxHp: 10, flavor: "Cap plus buckler plus confidence." },
  scout_kit: { id: "scout_kit", name: "Scout Kit", kind: "armor", w: 2, h: 2, price: 12, sprite: "boots", palette: { a: "#3fae7a", b: "#22704d", c: "#f2a541" }, merged: true, block: 10, haste: 16, crit: 8, flavor: "Everything a sneaky crawler needs." },
  elixir: { id: "elixir", name: "Verdant Elixir", kind: "supply", w: 1, h: 2, price: 12, sprite: "potion", palette: { a: "#3fae7a", b: "#22704d", c: "#ffd166" }, merged: true, heal: 38, regen: 0.8, flavor: "Tastes like springtime and second chances." },
  hunters_stew: { id: "hunters_stew", name: "Hunter's Stew", kind: "supply", w: 2, h: 2, price: 11, sprite: "pot", palette: { a: "#4a4258", b: "#2e2838", c: "#e08a3c" }, merged: true, maxHp: 20, regen: 0.7, weaken: 2, flavor: "Still simmering. Do not ask how." },
  lucky_purse: { id: "lucky_purse", name: "Lucky Purse", kind: "trinket", w: 2, h: 1, price: 14, sprite: "purse", palette: { a: "#35702d", b: "#1f4a1a", c: "#ffd166" }, merged: true, crit: 15, gold: 7, flavor: "Fortune favors the well-packed." },
  ranger_bow: { id: "ranger_bow", name: "Ranger Bow", kind: "weapon", w: 2, h: 3, price: 16, sprite: "bow", palette: { a: "#5b7fa6", b: "#3c5a7d", c: "#ffd166" }, merged: true, dmg: 9, cooldown: 0.8, crit: 12, flavor: "Fast feet, faster arrows." },
};

// ---- classes ----
// Every class finds 20 items of its own in shops and loot, plus 6 more that
// only exist as recipe merges. A run's pool is its class pool, full stop, so
// a Knight's pack never fills up with spellbooks.

export interface ClassDef {
  id: ClassId;
  name: string;
  sprite: string;
  palette: Record<string, string>;
  tagline: string;
  passiveName: string;
  passive: string;
  playstyle: string;
  kit: string[];
}

export const CLASSES: ClassDef[] = [
  {
    id: "knight", name: "Knight", sprite: "knight_hero",
    palette: { a: "#c7d2e8", b: "#5b6b8c", c: "#d94f4f" },
    tagline: "A wall with a sword and excellent posture.",
    passiveName: "Oathbound", passive: "+18 max health and +8 block every fight.",
    playstyle: "Heavy armor, big shields, thorns. Outlast everything, then hit it with a mace.",
    kit: ["Squire's Sword", "Kite Shield", "Field Tonic", "Oathstone", "Great Helm"],
  },
  {
    id: "ranger", name: "Ranger", sprite: "ranger_hero",
    palette: { a: "#3f7a4d", b: "#5d4a2f", c: "#f2a541" },
    tagline: "Fast feet, faster arrows, questionable traps.",
    passiveName: "Trailwise", passive: "Everything swings 10% faster, +8% critical chance.",
    playstyle: "Bows, traps and crits. Many small hits, several of them enormous.",
    kit: ["Longbow", "Trail Potion", "Ranger Hood", "Quiver", "Flint"],
  },
  {
    id: "mage", name: "Mage", sprite: "hero",
    palette: { a: "#6d5a9e", b: "#3c2f66", c: "#ffd166" },
    tagline: "The backpack is a spellbook. The spells are loose.",
    passiveName: "Spellweave", passive: "Adjacency auras are 50% stronger.",
    playstyle: "Wands and crystals that supercharge whatever they touch. Packing is the spell.",
    kit: ["Apprentice Wand", "Arcane Ward", "Mana Potion", "Mana Crystal", "Wizard Hat"],
  },
  {
    id: "alchemist", name: "Alchemist", sprite: "alchemist_hero",
    palette: { a: "#6d4525", b: "#e8dcc4", c: "#3fae7a" },
    tagline: "Everything in here is either medicine or a bomb.",
    passiveName: "Volatile Genius", passive: "Poison and potion healing are 40% stronger.",
    playstyle: "Acid, slimes and self-refilling elixirs. Melt the dungeon, sip something glowing.",
    kit: ["Acid Vial", "Cauldron Lid", "Healing Elixir", "Catalyst Stone", "Lab Goggles"],
  },
];

export const classDef = (id: ClassId | "crawler"): ClassDef | null =>
  CLASSES.find((c) => c.id === id) ?? null;

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  dungeon: string;
  desc: string;
  enemyHp: number;
  enemyDmg: number;
  gold: number;
  shards: number;
  restHeal: number;
  startGold: number;
  sprite: string;
  palette: Record<string, string>;
}

export const DIFFICULTIES: DifficultyDef[] = [
  {
    id: "cozy", name: "Cozy", dungeon: "The Cozy Cellar",
    desc: "Gentler monsters, warmer campfires, a little extra gold to start. For learning a class or chasing a Rank 5.",
    enemyHp: 0.82, enemyDmg: 0.8, gold: 1, shards: 0.8, restHeal: 0.5, startGold: 6,
    sprite: "campfire", palette: { c: "#f08a3c" },
  },
  {
    id: "classic", name: "Classic", dungeon: "The Classic Deep",
    desc: "The crawl as intended. Bosses every fifth floor, and the mimic is not sorry.",
    enemyHp: 1, enemyDmg: 1, gold: 1, shards: 1, restHeal: 0.4, startGold: 0,
    sprite: "door", palette: {},
  },
  {
    id: "brutal", name: "Brutal", dungeon: "The Brutal Abyss",
    desc: "Thicker monsters that hit like falling furniture — but they carry more gold, and finished runs pay far more shards.",
    enemyHp: 1.28, enemyDmg: 1.22, gold: 1.25, shards: 1.5, restHeal: 0.3, startGold: 0,
    sprite: "mimic", palette: {},
  },
];

export const difficultyDef = (id: DifficultyId): DifficultyDef =>
  DIFFICULTIES.find((d) => d.id === id) ?? (DIFFICULTIES[1] as DifficultyDef);

const CRIMSON = { a: "#c7d2e8", b: "#8fa3c4", c: "#d94f4f" };
const GOLD = { a: "#f2c063", b: "#c97a1e", c: "#d94f4f" };
const FOREST = { a: "#57a84b", b: "#35702d", c: "#f2a541" };
const BARK = { a: "#a9743f", b: "#6d4525", c: "#7ac74f" };
const ARCANE = { a: "#8a6fc9", b: "#5f4396", c: "#ffd166" };
const FROST = { a: "#9fd4e8", b: "#5b93b8", c: "#fff7e6" };
const EMBER = { a: "#f08a3c", b: "#c2512f", c: "#ffd166" };
const TOXIC = { a: "#7ac74f", b: "#3f7a2d", c: "#c6f29a" };
const ACID = { a: "#b8e04d", b: "#7a9e2d", c: "#e05260" };
const BRASS = { a: "#c98d54", b: "#8a5f30", c: "#3fae7a" };

function ci(
  classId: ClassId, id: string, name: string, kind: ItemKind, w: number, h: number, price: number,
  sprite: string, palette: Record<string, string>, stats: Partial<ItemDef>, flavor: string, merged = false,
): ItemDef {
  return { id, name, kind, w, h, price, sprite, palette, classId, ...(merged ? { merged: true } : {}), ...stats, flavor };
}

const CLASS_ITEMS: ItemDef[] = [
  // ---- Knight: 20 to find ----
  ci("knight", "squires_sword", "Squire's Sword", "weapon", 1, 3, 5, "sword", CRIMSON, { dmg: 8, cooldown: 1.6 }, "Borrowed. The knight it belongs to is a skeleton now."),
  ci("knight", "war_spear", "War Spear", "weapon", 1, 3, 7, "spear", CRIMSON, { dmg: 11, cooldown: 1.9, crit: 5 }, "Reach is just armor you hold."),
  ci("knight", "dawn_mace", "Dawn Mace", "weapon", 1, 3, 7, "hammer", GOLD, { dmg: 12, cooldown: 2.1, weaken: 1 }, "Rings like a church bell. Once."),
  ci("knight", "headsman_axe", "Headsman's Axe", "weapon", 2, 3, 8, "axe", CRIMSON, { dmg: 17, cooldown: 2.3 }, "Retired from executions. Freelancing now."),
  ci("knight", "throwing_axes", "Throwing Axes", "weapon", 1, 2, 5, "axe", STEEL, { dmg: 5, cooldown: 0.9 }, "Somehow always another one in the pack."),
  ci("knight", "sun_lance", "Sun Lance", "weapon", 1, 3, 8, "spear", GOLD, { dmg: 10, cooldown: 1.6, thorns: 2 }, "Polished until the dungeon squints."),
  ci("knight", "tower_shield", "Tower Shield", "armor", 2, 3, 8, "shield", CRIMSON, { block: 26 }, "A door you carry. Knock knock."),
  ci("knight", "kite_shield", "Kite Shield", "armor", 2, 2, 5, "shield", STEEL, { block: 15 }, "Does not fly. Does not need to."),
  ci("knight", "plate_armor", "Plate Armor", "armor", 2, 3, 9, "armor", CRIMSON, { block: 18, maxHp: 14 }, "Fitted, fluted, and extremely loud."),
  ci("knight", "great_helm", "Great Helm", "armor", 1, 1, 4, "cap", STEEL, { block: 8, maxHp: 5 }, "Vision is a luxury. Not dying is not."),
  ci("knight", "sabatons", "Sabatons", "armor", 2, 1, 5, "boots", STEEL, { block: 7, haste: 5 }, "Pointy steel shoes. Fashion, allegedly."),
  ci("knight", "war_banner", "War Banner", "trinket", 1, 3, 7, "banner", { a: "#d94f4f", b: "#9e2b3a", c: "#ffd166" }, { auraDmg: 3, maxHp: 6 }, "Weapons it touches remember their oath."),
  ci("knight", "ruby_signet", "Ruby Signet", "trinket", 1, 1, 6, "ring", { a: "#e05260", b: "#9e2b3a", c: "#e05260" }, { auraDmg: 3, crit: 4 }, "Seals letters and fates."),
  ci("knight", "oathstone", "Oathstone", "trinket", 1, 1, 3, "stone", { a: "#9a93ad", b: "#6d6484", c: "#d94f4f" }, { auraDmg: 2 }, "Shhhk. Shhhk. Sworn sharper."),
  ci("knight", "lion_amulet", "Lion Amulet", "trinket", 1, 1, 6, "amulet", GOLD, { maxHp: 9, thorns: 2 }, "It roars so you don't have to."),
  ci("knight", "tithe_purse", "Tithe Purse", "trinket", 2, 1, 5, "purse", { a: "#d94f4f", b: "#9e2b3a", c: "#ffd166" }, { gold: 3, block: 4 }, "Ten percent to the order. The rest to you."),
  ci("knight", "field_tonic", "Field Tonic", "supply", 1, 2, 5, "potion", { a: "#e05260", b: "#9e2b3a", c: "#ffd166" }, { heal: 24 }, "Tastes like cherries and discipline."),
  ci("knight", "knights_rations", "Knight's Rations", "supply", 2, 1, 5, "pot", { a: "#4a4258", b: "#2e2838", c: "#e08a3c" }, { maxHp: 12, regen: 0.4 }, "Salt pork, hardtack, morale."),
  ci("knight", "battle_bandages", "Battle Bandages", "supply", 1, 1, 3, "herb", { a: "#e8dcc4", b: "#c2b096", c: "#d94f4f" }, { regen: 0.7 }, "Pre-rolled. Pre-blessed."),
  ci("knight", "holy_water", "Holy Water", "supply", 1, 2, 5, "vial", FROST, { heal: 16, weaken: 2 }, "Everything down here hates a bath."),
  // ---- Knight: 6 merges ----
  ci("knight", "oathblade", "Oathblade", "weapon", 1, 3, 13, "sword", GOLD, { dmg: 15, cooldown: 1.4, crit: 6 }, "The oathstone believed in it.", true),
  ci("knight", "banner_lance", "Banner Lance", "weapon", 2, 3, 18, "spear", { a: "#d94f4f", b: "#9e2b3a", c: "#ffd166" }, { dmg: 19, cooldown: 1.8, auraDmg: 2 }, "Charge, but make it ceremonial.", true),
  ci("knight", "fortress_kit", "Fortress Kit", "armor", 2, 3, 18, "shield", GOLD, { block: 44, maxHp: 12 }, "You are the castle now.", true),
  ci("knight", "lionheart_plate", "Lionheart Plate", "armor", 2, 3, 20, "armor", GOLD, { block: 30, maxHp: 20, thorns: 7 }, "Hitting it is a mistake you make once.", true),
  ci("knight", "dawnbreaker", "Dawnbreaker", "weapon", 1, 3, 18, "hammer", EMBER, { dmg: 20, cooldown: 2.0, weaken: 2, crit: 8 }, "Morning, delivered by hand.", true),
  ci("knight", "grail_flask", "Grail Flask", "supply", 1, 2, 15, "potion", GOLD, { heal: 55, regen: 0.8 }, "Not the Grail. Close enough to brag.", true),

  // ---- Ranger: 20 to find ----
  ci("ranger", "longbow", "Longbow", "weapon", 2, 3, 7, "bow", FOREST, { dmg: 8, cooldown: 1.3, crit: 6 }, "Taller than you. Most things are."),
  ci("ranger", "hunting_dagger", "Hunting Dagger", "weapon", 1, 2, 4, "dagger", BARK, { dmg: 5, cooldown: 0.8, crit: 10 }, "For skinning. And negotiations."),
  ci("ranger", "throwing_knives", "Throwing Knives", "weapon", 1, 1, 5, "dagger", STEEL, { dmg: 3, cooldown: 0.65, crit: 8 }, "A whole argument, thrown one point at a time."),
  ci("ranger", "boar_spear", "Boar Spear", "weapon", 1, 3, 7, "spear", BARK, { dmg: 11, cooldown: 1.8 }, "The boar had it coming."),
  ci("ranger", "bear_trap", "Bear Trap", "weapon", 2, 2, 7, "trap", { a: "#8fa3c4", b: "#5b6b8c", c: "#e05260" }, { dmg: 17, cooldown: 3.2, weaken: 1 }, "Set, baited, and deeply patient."),
  ci("ranger", "thorn_arrows", "Thorn Arrows", "weapon", 1, 2, 5, "arrow", TOXIC, { dmg: 2, cooldown: 1.0, poison: 2 }, "Grown angry, fletched angrier."),
  ci("ranger", "forest_cloak", "Forest Cloak", "armor", 2, 2, 6, "armor", FOREST, { block: 12, crit: 6 }, "Smells like pine and plausible deniability."),
  ci("ranger", "ranger_hood", "Ranger Hood", "armor", 1, 1, 4, "cap", FOREST, { block: 6, crit: 5 }, "Brooding included at no extra cost."),
  ci("ranger", "trail_boots", "Trail Boots", "armor", 2, 1, 6, "boots", BARK, { haste: 14, block: 4 }, "Broken in by a hundred miles of bad decisions."),
  ci("ranger", "bark_buckler", "Bark Buckler", "armor", 2, 2, 5, "shield", BARK, { block: 14, thorns: 2 }, "The tree volunteered. Probably."),
  ci("ranger", "quiver", "Quiver", "armor", 1, 3, 6, "arrow", { a: "#f2a541", b: "#c97a1e", c: "#e05260" }, { haste: 8, auraDmg: 2 }, "Weapons it touches never run dry."),
  ci("ranger", "hawk_feather", "Hawk Feather", "trinket", 1, 1, 5, "arrow", { a: "#c7d2e8", b: "#8fa3c4", c: "#f2a541" }, { crit: 12 }, "Aim, borrowed from something with better eyes."),
  ci("ranger", "emerald_brooch", "Emerald Brooch", "trinket", 1, 1, 6, "amulet", { a: "#3fae7a", b: "#22704d", c: "#a7f0cf" }, { auraPoison: 2 }, "Weapons it touches turn venomous."),
  ci("ranger", "flint", "Flint", "trinket", 1, 1, 3, "stone", { a: "#6d6484", b: "#46365f", c: "#f08a3c" }, { auraDmg: 2 }, "Sparks, on demand."),
  ci("ranger", "lucky_acorn", "Lucky Acorn", "trinket", 1, 1, 5, "mushroom", BARK, { crit: 8, gold: 2 }, "A whole oak of good fortune, pending."),
  ci("ranger", "trail_lantern", "Trail Lantern", "trinket", 1, 2, 5, "lantern", BRASS, { auraDmg: 2, crit: 5 }, "Lights the path and the target."),
  ci("ranger", "trail_potion", "Trail Potion", "supply", 1, 2, 5, "potion", { a: "#e05260", b: "#9e2b3a", c: "#7ac74f" }, { heal: 20, haste: 5 }, "Berry-red and faintly electric."),
  ci("ranger", "wild_berries", "Wild Berries", "supply", 1, 1, 3, "herb", { a: "#8a5aa8", b: "#5f3a78", c: "#7ac74f" }, { regen: 0.6, maxHp: 5 }, "Edible. You checked. Twice."),
  ci("ranger", "smoked_fish", "Smoked Fish", "supply", 2, 1, 4, "pot", { a: "#4a4258", b: "#2e2838", c: "#9fd4e8" }, { maxHp: 14 }, "The dungeon can smell you coming. Worth it."),
  ci("ranger", "antidote", "Antidote", "supply", 1, 2, 4, "vial", TOXIC, { heal: 14, regen: 0.5 }, "For the thorn arrows. Yours, mostly."),
  // ---- Ranger: 6 merges ----
  ci("ranger", "stormbow", "Stormbow", "weapon", 2, 3, 18, "bow", FROST, { dmg: 11, cooldown: 0.85, crit: 14 }, "Weather, with a draw weight.", true),
  ci("ranger", "fang_dagger", "Fang Dagger", "weapon", 1, 2, 14, "dagger", TOXIC, { dmg: 7, cooldown: 0.75, poison: 2, crit: 12 }, "It drips. On purpose now.", true),
  ci("ranger", "snapfire_trap", "Snapfire Trap", "weapon", 2, 2, 16, "trap", EMBER, { dmg: 28, cooldown: 3.0, weaken: 2 }, "Snap. Whoosh. Lesson learned.", true),
  ci("ranger", "shadowleaf_garb", "Shadowleaf Garb", "armor", 2, 2, 15, "armor", { a: "#2f5a3d", b: "#1c3a28", c: "#a7f0cf" }, { block: 22, crit: 14, haste: 6 }, "The forest, tailored.", true),
  ci("ranger", "windrunner_boots", "Windrunner Boots", "armor", 2, 1, 15, "boots", FROST, { haste: 24, crit: 10 }, "The ground is a suggestion.", true),
  ci("ranger", "forest_elixir", "Forest Elixir", "supply", 1, 2, 13, "potion", { a: "#3fae7a", b: "#22704d", c: "#ffd166" }, { heal: 40, regen: 0.8, haste: 6 }, "Springtime and second chances.", true),

  // ---- Mage: 20 to find ----
  ci("mage", "apprentice_wand", "Apprentice Wand", "weapon", 1, 2, 5, "staff", ARCANE, { dmg: 5, cooldown: 0.9 }, "Training wheels, but they shoot sparks."),
  ci("mage", "ember_staff", "Ember Staff", "weapon", 1, 3, 8, "staff", EMBER, { dmg: 11, cooldown: 1.6 }, "Warm to the touch. Hot to the goblin."),
  ci("mage", "frost_orb", "Frost Orb", "weapon", 2, 2, 7, "orb", FROST, { dmg: 8, cooldown: 1.4, weaken: 2 }, "A snowball with a grudge and a degree."),
  ci("mage", "spellbook", "Spellbook", "weapon", 2, 2, 8, "book", ARCANE, { dmg: 13, cooldown: 2.0 }, "It reads itself. Loudly."),
  ci("mage", "missile_scroll", "Missile Scroll", "weapon", 1, 2, 5, "scroll", ARCANE, { dmg: 6, cooldown: 1.1, crit: 6 }, "Never misses. Never shuts up about it."),
  ci("mage", "pocket_meteor", "Pocket Meteor", "weapon", 2, 2, 8, "bomb", EMBER, { dmg: 23, cooldown: 3.8 }, "Do not shake. Do not drop. Do not think about it."),
  ci("mage", "wizard_hat", "Wizard Hat", "armor", 2, 2, 5, "hat", ARCANE, { block: 8, crit: 6 }, "The point is load-bearing."),
  ci("mage", "star_robe", "Star Robe", "armor", 2, 3, 8, "armor", ARCANE, { block: 14, maxHp: 8, auraDmg: 2 }, "Weapons it touches borrow a constellation."),
  ci("mage", "moon_boots", "Moon Boots", "armor", 2, 1, 6, "boots", FROST, { haste: 12, block: 3 }, "One small step. Then a bigger one."),
  ci("mage", "arcane_ward", "Arcane Ward", "armor", 2, 2, 6, "shield", ARCANE, { block: 19 }, "A shield made of homework."),
  ci("mage", "runed_gloves", "Runed Gloves", "armor", 1, 1, 4, "cap", ARCANE, { haste: 7, crit: 4 }, "Jazz hands, weaponized."),
  ci("mage", "mana_crystal", "Mana Crystal", "trinket", 1, 1, 7, "gem", { a: "#7fb2e8", b: "#4d6fc9", c: "#cfe4ff" }, { auraDmg: 4 }, "Weapons it touches hum in a higher key."),
  ci("mage", "void_shard", "Void Shard", "trinket", 1, 1, 6, "gem", { a: "#46365f", b: "#241a2e", c: "#c2a3dd" }, { auraDmg: 2, crit: 8 }, "A piece of nowhere, kept somewhere."),
  ci("mage", "spell_candle", "Spell Candle", "trinket", 1, 2, 5, "candle", { a: "#c2a3dd", b: "#8a6fc9", c: "#ffd166" }, { auraDmg: 3 }, "Lit. Inside the backpack. On purpose."),
  ci("mage", "ring_of_stars", "Ring of Stars", "trinket", 1, 1, 6, "ring", { a: "#ffd166", b: "#c97a1e", c: "#ffd166" }, { crit: 10, auraDmg: 1 }, "Small orbit, big opinions."),
  ci("mage", "owl_amulet", "Owl Amulet", "trinket", 1, 1, 5, "amulet", BRASS, { haste: 8, crit: 5 }, "It knows. It won't say."),
  ci("mage", "mana_potion", "Mana Potion", "supply", 1, 2, 5, "potion", { a: "#4d6fc9", b: "#2f4396", c: "#cfe4ff" }, { heal: 18, haste: 6 }, "Blue raspberry, allegedly."),
  ci("mage", "moon_mushroom", "Moon Mushroom", "supply", 1, 1, 4, "mushroom", FROST, { maxHp: 10, regen: 0.4 }, "Glows gently. So do you, briefly."),
  ci("mage", "star_herbs", "Star Herbs", "supply", 1, 1, 3, "herb", ARCANE, { regen: 0.7 }, "Picked at midnight, for reasons."),
  ci("mage", "enchanted_cake", "Enchanted Cake", "supply", 2, 2, 6, "pot", { a: "#8a5aa8", b: "#5f3a78", c: "#ffb3d9" }, { maxHp: 16, heal: 18 }, "The cake is a spell. The spell is delicious."),
  // ---- Mage: 6 merges ----
  ci("mage", "archmage_wand", "Archmage Wand", "weapon", 1, 2, 16, "staff", { a: "#7fb2e8", b: "#4d6fc9", c: "#ffd166" }, { dmg: 10, cooldown: 0.8, crit: 10 }, "Graduation, with lightning.", true),
  ci("mage", "phoenix_staff", "Phoenix Staff", "weapon", 1, 3, 19, "staff", EMBER, { dmg: 18, cooldown: 1.5, regen: 0.5 }, "It died once. It got better.", true),
  ci("mage", "void_grimoire", "Grimoire of the Void", "weapon", 2, 2, 20, "book", { a: "#46365f", b: "#241a2e", c: "#c2a3dd" }, { dmg: 22, cooldown: 1.9, crit: 12 }, "Chapter one: don't.", true),
  ci("mage", "comet_orb", "Comet Orb", "weapon", 2, 2, 18, "orb", { a: "#9fd4e8", b: "#5b93b8", c: "#ffd166" }, { dmg: 14, cooldown: 1.2, weaken: 3, crit: 10 }, "A very small apocalypse, on a stand.", true),
  ci("mage", "archmage_regalia", "Archmage Regalia", "armor", 2, 3, 19, "armor", { a: "#5f4396", b: "#3c2f66", c: "#ffd166" }, { block: 26, maxHp: 14, auraDmg: 3, crit: 8 }, "Dress for the dungeon you want.", true),
  ci("mage", "astral_elixir", "Astral Elixir", "supply", 1, 2, 14, "potion", ARCANE, { heal: 42, haste: 10, regen: 0.6 }, "Tastes like stargazing.", true),

  // ---- Alchemist: 20 to find ----
  ci("alchemist", "acid_vial", "Acid Vial", "weapon", 1, 2, 5, "vial", ACID, { dmg: 2, cooldown: 2.2, poison: 4 }, "Do not drink. Again."),
  ci("alchemist", "fire_flask", "Fire Flask", "weapon", 2, 2, 7, "bomb", EMBER, { dmg: 14, cooldown: 2.8, poison: 1 }, "Shake well. Throw immediately."),
  ci("alchemist", "poison_dagger", "Poison Dagger", "weapon", 1, 2, 5, "dagger", TOXIC, { dmg: 5, cooldown: 0.9, poison: 1 }, "The blade is just the delivery system."),
  ci("alchemist", "slime_jar", "Slime Jar", "weapon", 2, 2, 6, "orb", TOXIC, { dmg: 4, cooldown: 1.5, poison: 2, weaken: 1 }, "His name is Gerald. He helps."),
  ci("alchemist", "shock_bomb", "Shock Bomb", "weapon", 2, 2, 8, "bomb", { a: "#4d6fc9", b: "#2f4396", c: "#ffd166" }, { dmg: 19, cooldown: 3.4, crit: 8 }, "Bottled thunderstorm, cork included."),
  ci("alchemist", "mutagen", "Mutagen Syringe", "weapon", 1, 2, 6, "vial", { a: "#c2a3dd", b: "#8a6fc9", c: "#7ac74f" }, { dmg: 7, cooldown: 1.3, regen: 0.4 }, "Side effects include winning."),
  ci("alchemist", "lab_coat", "Lab Coat", "armor", 2, 3, 6, "armor", { a: "#e8dcc4", b: "#c2b096", c: "#3fae7a" }, { block: 13, maxHp: 8 }, "Pockets within pockets. One is smoking."),
  ci("alchemist", "lab_goggles", "Lab Goggles", "armor", 1, 1, 4, "cap", BRASS, { block: 5, crit: 8 }, "Safety third. Style first."),
  ci("alchemist", "rubber_boots", "Rubber Boots", "armor", 2, 1, 5, "boots", TOXIC, { haste: 9, block: 6 }, "For spills, puddles, and slime floors."),
  ci("alchemist", "cauldron_lid", "Cauldron Lid", "armor", 2, 2, 6, "shield", { a: "#4a4258", b: "#2e2838", c: "#7ac74f" }, { block: 17, thorns: 3 }, "Still warm. Still hissing slightly."),
  ci("alchemist", "gas_mask", "Gas Mask", "armor", 1, 1, 5, "hat", { a: "#5d6b4d", b: "#3d4a33", c: "#c6f29a" }, { block: 8, weaken: 1 }, "Breathing is easier when it's filtered."),
  ci("alchemist", "catalyst_stone", "Catalyst Stone", "trinket", 1, 1, 6, "stone", ACID, { auraPoison: 2, auraDmg: 1 }, "Weapons it touches react faster."),
  ci("alchemist", "emerald_flask", "Emerald Flask", "trinket", 1, 1, 7, "gem", { a: "#3fae7a", b: "#22704d", c: "#a7f0cf" }, { auraPoison: 3 }, "Weapons it touches turn properly toxic."),
  ci("alchemist", "brass_lantern", "Brass Lantern", "trinket", 1, 2, 5, "lantern", BRASS, { auraDmg: 2, haste: 4 }, "Burns something you invented."),
  ci("alchemist", "recipe_book", "Recipe Book", "trinket", 2, 2, 6, "book", { a: "#3f7a4d", b: "#2f5a3d", c: "#c6f29a" }, { haste: 8, auraPoison: 1 }, "Half cookbook, half confession."),
  ci("alchemist", "lucky_beaker", "Lucky Beaker", "trinket", 1, 1, 5, "vial", FROST, { crit: 9, gold: 2 }, "Never cracked. Never will. Probably."),
  ci("alchemist", "healing_elixir", "Healing Elixir", "supply", 1, 2, 6, "potion", { a: "#e05260", b: "#9e2b3a", c: "#c6f29a" }, { heal: 28 }, "Cherry-ish. Refills itself between fights."),
  ci("alchemist", "regen_tonic", "Regen Tonic", "supply", 1, 2, 5, "potion", TOXIC, { heal: 14, regen: 0.8 }, "You can feel it knitting."),
  ci("alchemist", "glow_mushroom", "Glow Mushroom", "supply", 1, 1, 4, "mushroom", TOXIC, { maxHp: 11, regen: 0.3 }, "A snack and a nightlight."),
  ci("alchemist", "monster_stew", "Monster Stew", "supply", 2, 2, 6, "pot", { a: "#4a4258", b: "#2e2838", c: "#7ac74f" }, { maxHp: 18, weaken: 2 }, "Still simmering. Do not ask what it was."),
  // ---- Alchemist: 6 merges ----
  ci("alchemist", "royal_acid", "Royal Acid", "weapon", 1, 2, 16, "vial", { a: "#b8e04d", b: "#7a9e2d", c: "#ffd166" }, { dmg: 4, cooldown: 2.0, poison: 8 }, "Dissolves crowns. And mimics.", true),
  ci("alchemist", "stormfire_bomb", "Stormfire Bomb", "weapon", 2, 2, 20, "bomb", { a: "#c2512f", b: "#2f4396", c: "#ffd166" }, { dmg: 36, cooldown: 3.2, crit: 10, poison: 2 }, "The weather report just says run.", true),
  ci("alchemist", "living_slime", "Living Slime", "weapon", 2, 2, 15, "orb", ACID, { dmg: 7, cooldown: 1.3, poison: 3, weaken: 2, regen: 0.5 }, "Gerald, promoted.", true),
  ci("alchemist", "hazard_suit", "Hazard Suit", "armor", 2, 3, 17, "armor", { a: "#f2c063", b: "#c97a1e", c: "#3fae7a" }, { block: 28, maxHp: 14, weaken: 2 }, "Rated for dungeons, labs, and stew.", true),
  ci("alchemist", "philosophers_draught", "Philosopher's Draught", "supply", 1, 2, 17, "potion", GOLD, { heal: 60, regen: 1.0 }, "Not immortality. A generous sip of it.", true),
  ci("alchemist", "basilisk_fang", "Basilisk Fang", "weapon", 1, 2, 17, "dagger", ACID, { dmg: 8, cooldown: 0.85, poison: 3, crit: 10 }, "Looking at it is fine. Touching is not.", true),
];

export const ITEMS: Record<string, ItemDef> = {
  ...SHARED_ITEMS,
  ...Object.fromEntries(CLASS_ITEMS.map((i) => [i.id, i])),
};

export const classItemCount = (id: ClassId) => CLASS_ITEMS.filter((i) => i.classId === id).length;

export interface Recipe {
  a: string;
  b: string;
  result: string;
}

export const RECIPES: Recipe[] = [
  { a: "wooden_sword", b: "whetstone", result: "knights_blade" },
  { a: "wooden_sword", b: "ruby", result: "flamebrand" },
  { a: "dagger", b: "poison_vial", result: "venom_fang" },
  { a: "short_bow", b: "emerald", result: "thornbow" },
  { a: "short_bow", b: "swift_boots", result: "ranger_bow" },
  { a: "hand_axe", b: "ruby", result: "magma_axe" },
  { a: "bomb", b: "candle", result: "firebomb" },
  { a: "buckler", b: "ruby", result: "ember_aegis" },
  { a: "buckler", b: "leather_cap", result: "guardian_helm" },
  { a: "leather_cap", b: "swift_boots", result: "scout_kit" },
  { a: "health_potion", b: "herbs", result: "elixir" },
  { a: "mushroom", b: "garlic", result: "hunters_stew" },
  { a: "clover", b: "coin_purse", result: "lucky_purse" },
  // Knight
  { a: "squires_sword", b: "oathstone", result: "oathblade" },
  { a: "war_spear", b: "war_banner", result: "banner_lance" },
  { a: "tower_shield", b: "great_helm", result: "fortress_kit" },
  { a: "plate_armor", b: "lion_amulet", result: "lionheart_plate" },
  { a: "dawn_mace", b: "ruby_signet", result: "dawnbreaker" },
  { a: "field_tonic", b: "holy_water", result: "grail_flask" },
  // Ranger
  { a: "longbow", b: "quiver", result: "stormbow" },
  { a: "hunting_dagger", b: "emerald_brooch", result: "fang_dagger" },
  { a: "bear_trap", b: "flint", result: "snapfire_trap" },
  { a: "forest_cloak", b: "ranger_hood", result: "shadowleaf_garb" },
  { a: "trail_boots", b: "hawk_feather", result: "windrunner_boots" },
  { a: "wild_berries", b: "trail_potion", result: "forest_elixir" },
  // Mage
  { a: "apprentice_wand", b: "mana_crystal", result: "archmage_wand" },
  { a: "ember_staff", b: "spell_candle", result: "phoenix_staff" },
  { a: "spellbook", b: "void_shard", result: "void_grimoire" },
  { a: "frost_orb", b: "ring_of_stars", result: "comet_orb" },
  { a: "wizard_hat", b: "star_robe", result: "archmage_regalia" },
  { a: "mana_potion", b: "moon_mushroom", result: "astral_elixir" },
  // Alchemist
  { a: "acid_vial", b: "catalyst_stone", result: "royal_acid" },
  { a: "fire_flask", b: "shock_bomb", result: "stormfire_bomb" },
  { a: "slime_jar", b: "glow_mushroom", result: "living_slime" },
  { a: "lab_coat", b: "gas_mask", result: "hazard_suit" },
  { a: "healing_elixir", b: "regen_tonic", result: "philosophers_draught" },
  { a: "poison_dagger", b: "emerald_flask", result: "basilisk_fang" },
];

/** The recipes a run can actually make: its class's, or the original set for a pre-class save. */
export const recipesFor = (classId: ClassId | "crawler"): Recipe[] =>
  RECIPES.filter((r) => (ITEMS[r.result]?.classId ?? "crawler") === classId);

export const poolFor = (classId: ClassId | "crawler"): string[] =>
  Object.values(ITEMS)
    .filter((i) => !i.merged && (i.classId ?? "crawler") === classId)
    .map((i) => i.id);

export interface ItemInstance {
  uid: string;
  defId: string;
  tier: number; // rank 1..5, from merging duplicates
  x: number | null; // null = in the stash
  y: number | null;
  rot: boolean;
}

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  palette: Record<string, string>;
  hp: number;
  dmg: number;
  interval: number;
  quip: string;
  boss?: boolean;
}

export const ENEMIES: EnemyDef[] = [
  { id: "slime", name: "Puddle Slime", sprite: "slime", palette: { a: "#7ac74f", b: "#4d7c33", c: "#c6f29a" }, hp: 27, dmg: 5, interval: 2.1, quip: "It blorps menacingly." },
  { id: "bat", name: "Cave Bat", sprite: "bat", palette: { a: "#6d5a8f", b: "#46365f", c: "#e05260" }, hp: 22, dmg: 4, interval: 1.3, quip: "All flutter, no plan." },
  { id: "goblin", name: "Loot Goblin", sprite: "goblin", palette: { a: "#57a84b", b: "#7a4a2b", c: "#f2a541" }, hp: 34, dmg: 6, interval: 1.8, quip: "It wants your backpack specifically." },
  { id: "skeleton", name: "Dusty Skeleton", sprite: "skeleton", palette: {}, hp: 38, dmg: 7, interval: 2, quip: "Retired crawler. Still bitter." },
  { id: "brute", name: "Mushroom Brute", sprite: "brute", palette: { a: "#d95550", b: "#a03636", c: "#fff7e6" }, hp: 52, dmg: 9, interval: 2.6, quip: "A fun guy, allegedly." },
  { id: "wraith", name: "Lantern Wraith", sprite: "wraith", palette: { a: "#7fb2c9", b: "#4d7a94", c: "#ffd166" }, hp: 42, dmg: 8, interval: 1.6, quip: "Cold hands. No hands." },
];

export const BOSSES: EnemyDef[] = [
  { id: "mimic", name: "The Backpack Mimic", sprite: "mimic", palette: {}, hp: 88, dmg: 10, interval: 1.9, quip: "It has been packed with teeth.", boss: true },
  { id: "golem", name: "Stone Golem", sprite: "golem", palette: { a: "#8d86a3", b: "#5f5775", c: "#7ac74f" }, hp: 105, dmg: 13, interval: 2.4, quip: "The dungeon, standing up.", boss: true },
];

export interface Encounter {
  enemyId: string;
  name: string;
  sprite: string;
  palette: Record<string, string>;
  quip: string;
  hp: number;
  dmg: number;
  interval: number;
  elite: boolean;
  boss: boolean;
  gold: number;
}

export interface Door {
  id: string;
  kind: "fight" | "elite" | "rest" | "treasure" | "boss";
  label: string;
  desc: string;
  encounter?: Encounter;
}

export interface Reward {
  title: string;
  subtitle: string;
  gold: number;
  choices: string[];
}

export interface Meta {
  hp: number;
  gold: number;
  crit: number;
  bigPack: boolean;
}

// ---- Versus ----
// A rival is a whole packed backpack, not a stat block. Real crawlers on
// the same stage come first — live when both lock in, as a player pack
// when their timing misses — and the hand-packed bot kits in arena.ts only
// fill an empty stage. Either way the bag stays zipped until the battle:
// a match preview carries a profile and a class, never items or stats.

export type VersusKind = "live" | "player" | "bot";

export interface VersusOpponent {
  kitId: string;
  stage: number;
  classId: ClassId;
  buildId: string;
  buildName: string;
  rivalName: string;
  tagline: string;
  difficulty: DifficultyId;
  /** Empty until the battle starts. The bag is not scoutable. */
  items: ItemInstance[];
  kind: VersusKind;
  profile: PlayerProfile;
  meta?: Meta;
  seed?: number;
  /** This player's canonical side of a live battle, so both clients
   *  simulate the same seeded fight and agree on who won. */
  slot?: 0 | 1;
  entryId?: string;
  hearts?: number;
  wins?: number;
  losses?: number;
}

export interface VersusMatch {
  entryId: string;
  stage: number;
  status: "searching" | "found";
  kind: VersusKind | null;
  opponent: VersusOpponent | null;
  sameStageCount: number;
  startedAt: number;
}

export interface VersusHistoryEntry {
  stage: number;
  rivalName: string;
  classId: ClassId;
  buildName: string;
  difficulty: DifficultyId;
  won: boolean;
  kind?: VersusKind;
  profile?: PlayerProfile;
  buildId?: string;
}

export interface VersusProgress {
  hearts: number;
  wins: number;
  losses: number;
  opponent: VersusOpponent | null;
  match: VersusMatch | null;
  history: VersusHistoryEntry[];
  outcome: "champion" | "finalist" | "eliminated" | null;
}

export interface VersusRecord {
  runs: number;
  bestStage: number;
  championships: number;
  stageWins: number;
}

export const EMPTY_VERSUS_RECORD: VersusRecord = { runs: 0, bestStage: 0, championships: 0, stageWins: 0 };

/** Everything that belongs to one run, so a dungeon crawl and a Versus
 *  ladder can sit side by side in one save without eating each other. */
export interface RunSnapshot {
  mode: GameMode;
  phase: GameState["phase"];
  floor: number;
  hp: number;
  gold: number;
  items: ItemInstance[];
  shop: (string | null)[];
  doors: Door[];
  encounter: Encounter | null;
  reward: Reward | null;
  lastShards: number;
  classId: ClassId | "crawler";
  difficulty: DifficultyId;
  runActive: boolean;
  versus: VersusProgress | null;
}

export interface GameState {
  version: 1;
  phase: "pack" | "doors" | "matchmaking" | "battle" | "reward" | "gameover";
  floor: number;
  hp: number;
  gold: number;
  items: ItemInstance[];
  shop: (string | null)[];
  doors: Door[];
  encounter: Encounter | null;
  reward: Reward | null;
  shards: number;
  meta: Meta;
  bestFloor: number;
  runs: number;
  discovered: string[];
  lastShards: number;
  seenHint: boolean;
  classId: ClassId | "crawler"; // "crawler" = a run saved before classes existed
  difficulty: DifficultyId;
  settings: Settings;
  runActive: boolean;
  mode: GameMode; // which run the fields above describe right now
  versus: VersusProgress | null;
  inactiveRun: RunSnapshot | null; // the other mode's run, parked
  versusRecord: VersusRecord;
  profile: PlayerProfile;
}

export function snapshotRun(game: GameState): RunSnapshot {
  const { mode, phase, floor, hp, gold, items, shop, doors, encounter, reward, lastShards, classId, difficulty, runActive, versus } = game;
  return { mode, phase, floor, hp, gold, items, shop, doors, encounter, reward, lastShards, classId, difficulty, runActive, versus };
}

/** The saved run for a mode, wherever it is parked, or null if there is none. */
export function runForMode(game: GameState, mode: GameMode): RunSnapshot | null {
  if (game.mode === mode) return game.runActive ? snapshotRun(game) : null;
  return game.inactiveRun?.mode === mode && game.inactiveRun.runActive ? game.inactiveRun : null;
}

/** Bring a mode's parked run to the front, parking the current one. */
export function activateRun(game: GameState, mode: GameMode): GameState | null {
  if (game.mode === mode) return game.runActive ? game : null;
  const parked = game.inactiveRun;
  if (!parked || parked.mode !== mode || !parked.runActive) return null;
  return { ...game, ...parked, inactiveRun: game.runActive ? snapshotRun(game) : null };
}

/** The profile as a brand-new run of this mode should inherit it: the other
 *  mode's run stays parked, this mode's old run is the one being replaced. */
export function profileForNewRun(game: GameState, mode: GameMode): GameState {
  if (game.mode === mode) return game;
  return { ...game, inactiveRun: game.runActive ? snapshotRun(game) : null };
}

let uidCounter = 0;
export function uid(): string {
  uidCounter += 1;
  return `i${Date.now().toString(36)}${uidCounter}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function makeItem(defId: string, x: number | null = null, y: number | null = null, tier = 1): ItemInstance {
  return { uid: uid(), defId, tier, x, y, rot: false };
}

export function def(item: ItemInstance): ItemDef {
  return ITEMS[item.defId] ?? (ITEMS.wooden_sword as ItemDef);
}

export function size(item: ItemInstance): { w: number; h: number } {
  const d = def(item);
  return item.rot ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

export function rows(game: GameState): number {
  return game.meta.bigPack ? 6 : 5;
}

export const tierMult = (tier: number) => 1 + (tier - 1) * 0.75;
export const scaled = (value: number | undefined, tier: number) =>
  value === undefined ? 0 : Math.round(value * tierMult(tier) * 10) / 10;

export function cellsOf(item: ItemInstance): { x: number; y: number }[] {
  if (item.x === null || item.y === null) return [];
  const { w, h } = size(item);
  const out: { x: number; y: number }[] = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push({ x: item.x + dx, y: item.y + dy });
  return out;
}

export function canPlace(game: GameState, item: ItemInstance, x: number, y: number, rot = item.rot): boolean {
  const d = def(item);
  const w = rot ? d.h : d.w;
  const h = rot ? d.w : d.h;
  if (x < 0 || y < 0 || x + w > COLS || y + h > rows(game)) return false;
  const taken = new Set<string>();
  for (const other of game.items) {
    if (other.uid === item.uid) continue;
    for (const c of cellsOf(other)) taken.add(`${c.x},${c.y}`);
  }
  for (let dy = 0; dy < h; dy++)
    for (let dx = 0; dx < w; dx++) if (taken.has(`${x + dx},${y + dy}`)) return false;
  return true;
}

export function findSpot(game: GameState, item: ItemInstance): { x: number; y: number; rot: boolean } | null {
  for (const rot of [item.rot, !item.rot]) {
    for (let y = 0; y < rows(game); y++)
      for (let x = 0; x < COLS; x++) if (canPlace(game, item, x, y, rot)) return { x, y, rot };
  }
  return null;
}

export function touches(a: ItemInstance, b: ItemInstance): boolean {
  const bc = new Set(cellsOf(b).map((c) => `${c.x},${c.y}`));
  return cellsOf(a).some(
    (c) => bc.has(`${c.x + 1},${c.y}`) || bc.has(`${c.x - 1},${c.y}`) || bc.has(`${c.x},${c.y + 1}`) || bc.has(`${c.x},${c.y - 1}`),
  );
}

export interface WeaponStats {
  item: ItemInstance;
  dmg: number;
  poison: number;
  cooldown: number;
  auraFrom: string[];
}

export interface PackStats {
  maxHp: number;
  block: number;
  crit: number;
  haste: number;
  regen: number;
  weaken: number;
  thorns: number;
  goldBonus: number;
  heals: number[];
  weapons: WeaponStats[];
  synergies: number;
  dps: number;
}

export const NO_META: Meta = { hp: 0, gold: 0, crit: 0, bigPack: false };

/** What a packed backpack fights like — yours, or a Versus rival's. */
export function statsForPack(items: ItemInstance[], cls: ClassId | "crawler", meta: Meta = NO_META): PackStats {
  const packed = items.filter((i) => i.x !== null);
  const sum = (pick: (d: ItemDef) => number | undefined) =>
    packed.reduce((acc, i) => acc + scaled(pick(def(i)), i.tier), 0);
  const haste = sum((d) => d.haste) + (cls === "ranger" ? 10 : 0);
  const auraMult = cls === "mage" ? 1.5 : 1; // Spellweave
  const poisonMult = cls === "alchemist" ? 1.4 : 1; // Volatile Genius
  let synergies = 0;
  const weapons: WeaponStats[] = [];
  for (const item of packed) {
    const d = def(item);
    if (d.cooldown === undefined) continue;
    let dmg = scaled(d.dmg, item.tier);
    let poison = scaled(d.poison, item.tier);
    const auraFrom: string[] = [];
    for (const other of packed) {
      if (other.uid === item.uid) continue;
      const od = def(other);
      if (!od.auraDmg && !od.auraPoison) continue;
      if (!touches(item, other)) continue;
      synergies += 1;
      auraFrom.push(od.name);
      dmg += scaled(od.auraDmg, other.tier) * auraMult;
      poison += scaled(od.auraPoison, other.tier) * auraMult;
    }
    weapons.push({
      item,
      dmg: Math.round(dmg),
      poison: Math.round(poison * poisonMult * 10) / 10,
      cooldown: Math.max(0.35, d.cooldown / (1 + haste / 100)),
      auraFrom,
    });
  }
  return {
    maxHp: Math.round(62 + meta.hp * 12 + sum((d) => d.maxHp) + (cls === "knight" ? 18 : 0)),
    block: Math.round(sum((d) => d.block) + (cls === "knight" ? 8 : 0)),
    crit: Math.round(5 + meta.crit * 5 + sum((d) => d.crit) + (cls === "ranger" ? 8 : 0)),
    haste: Math.round(haste),
    regen: Math.round(sum((d) => d.regen) * 10) / 10,
    weaken: Math.round(sum((d) => d.weaken)),
    thorns: Math.round(sum((d) => d.thorns)),
    goldBonus: Math.round(sum((d) => d.gold)),
    heals: packed.filter((i) => def(i).heal).map((i) => Math.round(scaled(def(i).heal, i.tier) * poisonMult)),
    weapons,
    synergies,
    dps: Math.round(weapons.reduce((a, w) => a + w.dmg / w.cooldown + w.poison * 0.7, 0) * 10) / 10,
  };
}

export function packStats(game: GameState): PackStats {
  return statsForPack(game.items, game.classId, game.meta);
}

/** What merging these two would make, if anything. */
export function mergeResult(a: ItemInstance, b: ItemInstance): { defId: string; tier: number; recipe: boolean } | null {
  const recipe = RECIPES.find(
    (r) => (r.a === a.defId && r.b === b.defId) || (r.a === b.defId && r.b === a.defId),
  );
  if (recipe) return { defId: recipe.result, tier: Math.max(a.tier, b.tier), recipe: true };
  if (a.defId === b.defId && Math.max(a.tier, b.tier) < MAX_RANK)
    return { defId: a.defId, tier: Math.max(a.tier, b.tier) + 1, recipe: false };
  return null;
}

export function availableMerges(game: GameState): { a: ItemInstance; b: ItemInstance; defId: string; tier: number; recipe: boolean }[] {
  const out: { a: ItemInstance; b: ItemInstance; defId: string; tier: number; recipe: boolean }[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < game.items.length; i++) {
    for (let j = i + 1; j < game.items.length; j++) {
      const a = game.items[i];
      const b = game.items[j];
      if (!a || !b) continue;
      const m = mergeResult(a, b);
      if (!m) continue;
      const key = `${[a.defId, b.defId].sort().join("+")}->${m.defId}${m.tier}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ a, b, ...m });
    }
  }
  return out.sort((x, y) => Number(y.recipe) - Number(x.recipe));
}

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)] as T;

export function rollShop(floor: number, classId: ClassId | "crawler" = "crawler"): (string | null)[] {
  // Deeper floors lean toward the pricier half of the class catalog.
  const pool = poolFor(classId).flatMap((id) => {
    const price = ITEMS[id]?.price ?? 4;
    return floor >= 4 && price >= 6 ? [id, id] : [id];
  });
  return [pick(pool), pick(pool), pick(pool), pick(pool)];
}

export function rollLoot(n = 3, classId: ClassId | "crawler" = "crawler"): string[] {
  const pool = poolFor(classId);
  const out: string[] = [];
  while (out.length < Math.min(n, pool.length)) {
    const id = pick(pool);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

function makeEncounter(enemy: EnemyDef, floor: number, elite: boolean, difficulty: DifficultyId = "classic"): Encounter {
  const diff = difficultyDef(difficulty);
  const f = floor - 1;
  const hp = Math.round((enemy.hp + f * 9 + f * f * 1.3) * (elite ? 1.5 : 1) * diff.enemyHp);
  const dmg = Math.max(1, Math.round((enemy.dmg + f * 0.9) * (elite ? 1.25 : 1) * diff.enemyDmg));
  return {
    enemyId: enemy.id,
    name: elite ? `Elite ${enemy.name}` : enemy.name,
    sprite: enemy.sprite,
    palette: enemy.palette,
    quip: enemy.quip,
    hp,
    dmg,
    interval: enemy.interval,
    elite,
    boss: Boolean(enemy.boss),
    gold: Math.round((8 + floor * 1.5 + Math.random() * 4) * (elite ? 1.8 : enemy.boss ? 2.4 : 1) * diff.gold),
  };
}

export function makeDoors(floor: number, difficulty: DifficultyId = "classic"): Door[] {
  if (floor % 5 === 0) {
    const boss = BOSSES[(floor / 5 - 1) % BOSSES.length] ?? (BOSSES[0] as EnemyDef);
    const enc = makeEncounter(boss, floor, false, difficulty);
    return [{ id: uid(), kind: "boss", label: boss.name, desc: boss.quip, encounter: enc }];
  }
  const pool = floor <= 2 ? ENEMIES.slice(0, 3) : floor <= 4 ? ENEMIES.slice(0, 5) : ENEMIES;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const doors: Door[] = shuffled.slice(0, 2).map((e) => ({
    id: uid(),
    kind: "fight" as const,
    label: e.name,
    desc: e.quip,
    encounter: makeEncounter(e, floor, false, difficulty),
  }));
  const special = Math.random();
  if (floor >= 2 && special < 0.38) {
    const e = shuffled[2] ?? (ENEMIES[0] as EnemyDef);
    doors.push({ id: uid(), kind: "elite", label: `Elite ${e.name}`, desc: "Meaner. Richer. Better loot.", encounter: makeEncounter(e, floor, true, difficulty) });
  } else if (special < 0.7) {
    doors.push({ id: uid(), kind: "rest", label: "Campfire Nook", desc: `Catch your breath and heal ${Math.round(difficultyDef(difficulty).restHeal * 100)}% of your health.` });
  } else {
    doors.push({ id: uid(), kind: "treasure", label: "Forgotten Stash", desc: "Someone else's backpack. They won't mind." });
  }
  return doors.sort(() => Math.random() - 0.5);
}

const STARTING_KITS: Record<ClassId | "crawler", () => ItemInstance[]> = {
  crawler: () => [makeItem("wooden_sword", 1, 1), makeItem("buckler", 3, 1), makeItem("health_potion", 5, 1), makeItem("whetstone"), makeItem("ruby")],
  knight: () => [makeItem("squires_sword", 1, 1), makeItem("kite_shield", 3, 1), makeItem("field_tonic", 5, 1), makeItem("oathstone"), makeItem("great_helm")],
  ranger: () => [makeItem("longbow", 1, 1), makeItem("ranger_hood", 4, 1), makeItem("trail_potion", 5, 1), makeItem("quiver"), makeItem("flint")],
  mage: () => [makeItem("apprentice_wand", 1, 1), makeItem("arcane_ward", 3, 1), makeItem("mana_potion", 5, 1), makeItem("mana_crystal"), makeItem("wizard_hat")],
  alchemist: () => [makeItem("acid_vial", 1, 1), makeItem("cauldron_lid", 3, 1), makeItem("healing_elixir", 5, 1), makeItem("catalyst_stone"), makeItem("lab_goggles")],
};

export const startingKit = (classId: ClassId | "crawler"): ItemInstance[] => STARTING_KITS[classId]();

export function newRun(before?: GameState, classId: ClassId | "crawler" = "crawler", difficulty: DifficultyId = "classic"): GameState {
  const prev = before ? profileForNewRun(before, "dungeon") : undefined;
  const meta: Meta = prev?.meta ?? { hp: 0, gold: 0, crit: 0, bigPack: false };
  const game: GameState = {
    version: 1,
    phase: "pack",
    floor: 1,
    hp: 62 + meta.hp * 12,
    gold: 12 + meta.gold * 5 + difficultyDef(difficulty).startGold,
    items: STARTING_KITS[classId](),
    shop: rollShop(1, classId),
    doors: [],
    encounter: null,
    reward: null,
    shards: prev?.shards ?? 0,
    meta,
    bestFloor: prev?.bestFloor ?? 0,
    runs: (prev?.runs ?? 0) + 1,
    discovered: prev?.discovered ?? [],
    lastShards: 0,
    seenHint: prev?.seenHint ?? false,
    classId,
    difficulty,
    settings: prev?.settings ?? DEFAULT_SETTINGS,
    runActive: true,
    mode: "dungeon",
    versus: null,
    inactiveRun: prev?.inactiveRun ?? null,
    versusRecord: prev?.versusRecord ?? EMPTY_VERSUS_RECORD,
    profile: prev?.profile ?? DEFAULT_PROFILE,
  };
  game.hp = packStats(game).maxHp;
  return game;
}

/** A profile with no run yet: the main menu is where a first crawl begins. */
export function freshProfile(settings: Settings = DEFAULT_SETTINGS, profile: PlayerProfile = DEFAULT_PROFILE): GameState {
  return {
    version: 1, phase: "pack", floor: 1, hp: 62, gold: 0, items: [], shop: [], doors: [],
    encounter: null, reward: null, shards: 0,
    meta: { hp: 0, gold: 0, crit: 0, bigPack: false },
    bestFloor: 0, runs: 0, discovered: [], lastShards: 0, seenHint: false,
    classId: "crawler", difficulty: "classic", settings, runActive: false,
    mode: "dungeon", versus: null, inactiveRun: null, versusRecord: EMPTY_VERSUS_RECORD, profile,
  };
}

export function statLines(d: ItemDef, tier = 1): string[] {
  const lines: string[] = [];
  const n = (v: number | undefined) => Math.round(scaled(v, tier) * 10) / 10;
  if (d.cooldown !== undefined) {
    if (d.dmg) lines.push(`${n(d.dmg)} damage every ${d.cooldown}s`);
    if (d.poison) lines.push(`+${n(d.poison)} poison per hit${d.dmg ? "" : ` every ${d.cooldown}s`}`);
  }
  if (d.auraDmg) lines.push(`Weapons it touches: +${n(d.auraDmg)} damage`);
  if (d.auraPoison) lines.push(`Weapons it touches: +${n(d.auraPoison)} poison`);
  if (d.block) lines.push(`${n(d.block)} block each fight`);
  if (d.maxHp) lines.push(`+${n(d.maxHp)} max health`);
  if (d.heal) lines.push(`Heals ${n(d.heal)} when you're hurt, once a fight`);
  if (d.regen) lines.push(`Regenerate ${n(d.regen)} health/s`);
  if (d.crit) lines.push(`+${n(d.crit)}% critical chance`);
  if (d.haste) lines.push(`Everything swings ${n(d.haste)}% faster`);
  if (d.weaken) lines.push(`Enemies hit for ${n(d.weaken)} less`);
  if (d.thorns) lines.push(`Attackers take ${n(d.thorns)} damage`);
  if (d.gold) lines.push(`+${n(d.gold)} gold per win`);
  return lines;
}

export const UPGRADES = [
  { id: "hp" as const, name: "Sturdy Straps", desc: "+12 max health, every run", base: 3, max: 6 },
  { id: "gold" as const, name: "Deep Pockets", desc: "+5 starting gold, every run", base: 3, max: 6 },
  { id: "crit" as const, name: "Lucky Lining", desc: "+5% critical chance, every run", base: 4, max: 4 },
];
