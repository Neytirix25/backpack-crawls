// Backpack Crawls Versus — ten stages against rival backpacks.
//
// Real crawlers on the same stage come first (the queue lives in the server
// actions); this file holds the bots who fill an empty stage, and the battle
// itself. Every bot is a real packed kit, not a stat block. Each class has
// five hand-built archetypes, and each archetype is written once as a
// finished backpack plus the order it was assembled in: which stage each
// item arrived, when a recipe merge replaced it, and when duplicates ranked
// it up. Slicing that at a stage gives the kit that rival was actually
// carrying at that point in their run — 4 classes × 5 builds × 10 stages
// = 200 kits, all packed so their auras touch the weapons they are for.
// Nobody gets to look inside before the fight, person or bot.

import {
  CLASSES,
  MAX_RANK,
  def,
  packStats,
  profileForNewRun,
  rollShop,
  startingKit,
  statsForPack,
  type ClassId,
  type DifficultyId,
  type GameState,
  type ItemInstance,
  type PackStats,
  type VersusOpponent,
} from "./game";
import { cleanProfile, type PlayerProfile } from "./profileCatalog";

export const VERSUS_STAGES = 10;
export const VERSUS_HEARTS = 4;

export const VERSUS_DIFFICULTY: Record<
  DifficultyId,
  { name: string; hp: number; dmg: number; gold: number; blurb: string }
> = {
  cozy: { name: "Cozy", hp: 0.92, dmg: 0.91, gold: 0, blurb: "A friendly version of the kit — same ideas, softer numbers." },
  classic: { name: "Classic", hp: 1, dmg: 1, gold: 2, blurb: "The kit exactly as its owner packed it." },
  brutal: { name: "Brutal", hp: 1.07, dmg: 1.06, gold: 6, blurb: "The same kit, tuned meaner. Pays extra gold if you unzip it." },
};

interface KitSlot {
  item: string;
  x: number;
  y: number;
  at: number; // stage it joins the pack
  rot: boolean;
  merge?: [string, number]; // recipe result, and the stage it happens
  up: number[]; // stages where a duplicate ranks it up
}

const s = (
  item: string,
  x: number,
  y: number,
  at: number,
  opts: { rot?: boolean; m?: [string, number]; u?: number[] } = {},
): KitSlot => ({ item, x, y, at, rot: Boolean(opts.rot), merge: opts.m, up: opts.u ?? [] });

export interface VersusBuild {
  id: string;
  classId: ClassId;
  rival: string;
  name: string;
  tagline: string;
  slots: KitSlot[];
}

export const VERSUS_BUILDS: VersusBuild[] = [
  // ================= Knight =================
  {
    id: "knight-bulwark", classId: "knight", rival: "Ser Bramble", name: "The Bulwark",
    tagline: "Two shields, a banner, and absolutely no intention of moving.",
    slots: [
      s("tower_shield", 0, 0, 2, { m: ["fortress_kit", 7], u: [8, 10] }),
      s("kite_shield", 0, 3, 1, { u: [5, 9] }),
      s("squires_sword", 2, 0, 1, { m: ["oathblade", 5], u: [3, 7, 10] }),
      s("war_banner", 3, 0, 1, { u: [7] }),
      s("sun_lance", 4, 0, 2, { u: [5, 8, 10] }),
      s("plate_armor", 5, 0, 3, { m: ["lionheart_plate", 8], u: [10] }),
      s("field_tonic", 2, 3, 1, { m: ["grail_flask", 9], u: [6] }),
      s("great_helm", 3, 3, 1, { u: [6] }),
      s("lion_amulet", 3, 4, 1, { u: [8] }),
      s("throwing_axes", 4, 3, 1, { u: [4, 7, 10] }),
      s("knights_rations", 5, 3, 2, { u: [7] }),
      s("sabatons", 5, 4, 5, { u: [10] }),
    ],
  },
  {
    id: "knight-duelist", classId: "knight", rival: "Dame Wren", name: "Oathblade Duelist",
    tagline: "Every aura in the pack is parked against one very loved sword.",
    slots: [
      s("squires_sword", 0, 0, 1, { m: ["oathblade", 4], u: [3, 7, 10] }),
      s("throwing_axes", 0, 3, 1, { u: [4, 8, 10] }),
      s("ruby_signet", 1, 0, 1, { u: [8] }),
      s("oathstone", 1, 1, 1, { u: [6] }),
      s("great_helm", 1, 2, 1, { u: [7] }),
      s("field_tonic", 1, 3, 1, { m: ["grail_flask", 9], u: [6] }),
      s("headsman_axe", 2, 0, 2, { u: [6, 9] }),
      s("kite_shield", 2, 3, 1, { u: [6, 10] }),
      s("sun_lance", 4, 0, 3, { u: [7, 10] }),
      s("lion_amulet", 4, 3, 1, { u: [9] }),
      s("battle_bandages", 4, 4, 3, { u: [10] }),
      s("plate_armor", 5, 0, 5, { u: [8, 10] }),
      s("sabatons", 5, 3, 4, { u: [9] }),
      s("knights_rations", 5, 4, 5, { u: [9] }),
    ],
  },
  {
    id: "knight-banner", classId: "knight", rival: "Captain Marigold", name: "Banner Charge",
    tagline: "Five weapons and a flag. Defense was considered, then outvoted.",
    slots: [
      s("sun_lance", 0, 0, 2, { u: [7, 10] }),
      s("squires_sword", 1, 0, 1, { m: ["oathblade", 7], u: [3, 7, 10] }),
      s("war_spear", 2, 0, 1, { m: ["banner_lance", 4], u: [7, 10] }),
      s("dawn_mace", 4, 0, 3, { u: [7, 10] }),
      s("tower_shield", 5, 0, 5, { m: ["fortress_kit", 9] }),
      s("kite_shield", 0, 3, 1, { u: [6, 10] }),
      s("field_tonic", 2, 3, 1, { u: [5, 9] }),
      s("ruby_signet", 3, 3, 2, { u: [8] }),
      s("great_helm", 3, 4, 1, { u: [7] }),
      s("throwing_axes", 4, 3, 1, { u: [5, 9] }),
      s("knights_rations", 5, 3, 1, { u: [7] }),
      s("sabatons", 5, 4, 5, { u: [10] }),
    ],
  },
  {
    id: "knight-dawnbreaker", classId: "knight", rival: "Brother Anselm", name: "Dawnbreaker",
    tagline: "Holy water, a church bell of a mace, and hits that land softer than you planned.",
    slots: [
      s("headsman_axe", 0, 0, 2, { u: [7, 10] }),
      s("kite_shield", 0, 3, 1, { u: [6, 10] }),
      s("ruby_signet", 2, 0, 2, { u: [8] }),
      s("oathstone", 2, 1, 1, { u: [6] }),
      s("lion_amulet", 2, 2, 2, { u: [9] }),
      s("field_tonic", 2, 3, 1, { u: [6, 10] }),
      s("dawn_mace", 3, 0, 1, { m: ["dawnbreaker", 6], u: [3, 7, 10] }),
      s("throwing_axes", 3, 3, 1, { u: [5, 9] }),
      s("sun_lance", 4, 0, 3, { u: [8] }),
      s("holy_water", 4, 3, 3, { u: [8] }),
      s("plate_armor", 5, 0, 4, { m: ["lionheart_plate", 9] }),
      s("knights_rations", 5, 3, 1, { u: [7] }),
      s("sabatons", 5, 4, 6, { u: [10] }),
    ],
  },
  {
    id: "knight-grail", classId: "knight", rival: "Ser Poppy", name: "Grail Knight",
    tagline: "Snacks, bandages, two flasks. She intends to be here a while.",
    slots: [
      s("tower_shield", 0, 0, 2, { m: ["fortress_kit", 8], u: [10] }),
      s("knights_rations", 0, 3, 2, { u: [6, 10] }),
      s("sabatons", 0, 4, 5, { u: [9] }),
      s("squires_sword", 2, 0, 1, { m: ["oathblade", 7], u: [3, 7, 10] }),
      s("field_tonic", 2, 3, 1, { m: ["grail_flask", 5], u: [8] }),
      s("ruby_signet", 3, 0, 1, { u: [8] }),
      s("lion_amulet", 3, 1, 1, { u: [7] }),
      s("battle_bandages", 3, 2, 1, { u: [6, 10] }),
      s("holy_water", 3, 3, 2, { u: [8] }),
      s("sun_lance", 4, 0, 2, { u: [6, 9] }),
      s("throwing_axes", 4, 3, 1, { u: [5, 8, 10] }),
      s("plate_armor", 5, 0, 5, { m: ["lionheart_plate", 10] }),
      s("kite_shield", 5, 3, 1, { u: [5, 9] }),
    ],
  },

  // ================= Ranger =================
  {
    id: "ranger-stormbow", classId: "ranger", rival: "Lark Quickstep", name: "Stormbow",
    tagline: "A quiver against the bow, a lantern against the spear, weather incoming.",
    slots: [
      s("longbow", 0, 0, 1, { m: ["stormbow", 6], u: [4, 9] }),
      s("trail_boots", 0, 3, 3, { m: ["windrunner_boots", 8] }),
      s("smoked_fish", 0, 4, 2, { u: [7] }),
      s("quiver", 2, 0, 1, { u: [7] }),
      s("hunting_dagger", 2, 3, 1, { u: [6, 10] }),
      s("flint", 3, 0, 1, { u: [8] }),
      s("trail_lantern", 3, 1, 4, { u: [9] }),
      s("trail_potion", 3, 3, 1, { m: ["forest_elixir", 8], u: [5] }),
      s("boar_spear", 4, 0, 2, { u: [7, 10] }),
      s("throwing_knives", 4, 3, 1, { u: [6, 10] }),
      s("wild_berries", 4, 4, 5, { u: [10] }),
      s("bear_trap", 5, 0, 4, { u: [9] }),
      s("ranger_hood", 5, 2, 1, { u: [7] }),
      s("hawk_feather", 6, 2, 4, { u: [10] }),
      s("bark_buckler", 5, 3, 5, { u: [10] }),
    ],
  },
  {
    id: "ranger-venom", classId: "ranger", rival: "Fen Underbrush", name: "Venom Fang",
    tagline: "Thorns on both sides of an emerald. Everything in here drips.",
    slots: [
      s("thorn_arrows", 0, 0, 1, { u: [5, 9] }),
      s("hunting_dagger", 0, 2, 1, { m: ["fang_dagger", 5], u: [4, 8] }),
      s("throwing_knives", 0, 4, 2, { u: [7, 10] }),
      s("emerald_brooch", 1, 0, 2, { u: [7] }),
      s("flint", 1, 1, 1, { u: [8] }),
      s("ranger_hood", 1, 2, 1, { u: [7] }),
      s("trail_potion", 1, 3, 1, { m: ["forest_elixir", 9], u: [6] }),
      s("longbow", 2, 0, 1, { u: [4, 7, 10] }),
      s("antidote", 2, 3, 4, { u: [9] }),
      s("hawk_feather", 3, 3, 5, { u: [10] }),
      s("wild_berries", 3, 4, 3, { u: [8] }),
      s("quiver", 4, 0, 3, { u: [8] }),
      s("thorn_arrows", 4, 3, 6, { u: [10] }),
      s("bear_trap", 5, 0, 5, { u: [10] }),
      s("lucky_acorn", 5, 2, 4, { u: [10] }),
      s("throwing_knives", 6, 2, 7),
      s("forest_cloak", 5, 3, 4, { m: ["shadowleaf_garb", 10] }),
    ],
  },
  {
    id: "ranger-trapper", classId: "ranger", rival: "Sorrel Snap", name: "The Trapper",
    tagline: "Two bear traps and the patience of a fence post.",
    slots: [
      s("bear_trap", 0, 0, 2, { m: ["snapfire_trap", 6], u: [9] }),
      s("bark_buckler", 0, 2, 3, { u: [8] }),
      s("trail_boots", 0, 4, 4, { u: [9] }),
      s("flint", 2, 0, 1, { u: [7] }),
      s("hunting_dagger", 2, 1, 1, { u: [6, 10] }),
      s("ranger_hood", 2, 3, 1, { u: [7] }),
      s("wild_berries", 2, 4, 3, { u: [9] }),
      s("longbow", 3, 0, 1, { m: ["stormbow", 8], u: [4, 10] }),
      s("trail_potion", 3, 3, 1, { u: [6, 10] }),
      s("throwing_knives", 4, 3, 1, { u: [7, 10] }),
      s("hawk_feather", 4, 4, 5, { u: [10] }),
      s("quiver", 5, 0, 2, { u: [8] }),
      s("boar_spear", 6, 0, 3, { u: [7, 10] }),
      s("bear_trap", 5, 3, 5, { u: [8, 10] }),
    ],
  },
  {
    id: "ranger-shadowleaf", classId: "ranger", rival: "Juniper Vale", name: "Shadowleaf",
    tagline: "Crit stacked on crit. Several of these hits are going to be enormous.",
    slots: [
      s("forest_cloak", 0, 0, 2, { m: ["shadowleaf_garb", 6], u: [10] }),
      s("bark_buckler", 0, 2, 4, { u: [9] }),
      s("smoked_fish", 0, 4, 2, { u: [8] }),
      s("hawk_feather", 2, 0, 3, { u: [9] }),
      s("lucky_acorn", 2, 1, 4, { u: [10] }),
      s("ranger_hood", 2, 2, 1, { u: [7] }),
      s("trail_potion", 2, 3, 1, { m: ["forest_elixir", 8], u: [5] }),
      s("longbow", 3, 0, 1, { m: ["stormbow", 9], u: [4, 7] }),
      s("hunting_dagger", 3, 3, 1, { u: [6, 10] }),
      s("throwing_knives", 4, 3, 1, { u: [6, 10] }),
      s("wild_berries", 4, 4, 5, { u: [10] }),
      s("quiver", 5, 0, 1, { u: [8] }),
      s("boar_spear", 6, 0, 3, { u: [7, 10] }),
      s("thorn_arrows", 5, 3, 4, { u: [10] }),
      s("antidote", 6, 3, 6, { u: [10] }),
    ],
  },
  {
    id: "ranger-windrunner", classId: "ranger", rival: "Thistle Run", name: "Windrunner",
    tagline: "Two pairs of boots. The ground is a suggestion and so is your block.",
    slots: [
      s("longbow", 0, 0, 1, { m: ["stormbow", 8], u: [4, 10] }),
      s("trail_boots", 0, 3, 2, { m: ["windrunner_boots", 5], u: [9] }),
      s("smoked_fish", 0, 4, 4, { u: [9] }),
      s("quiver", 2, 0, 1, { u: [7] }),
      s("hunting_dagger", 2, 3, 1, { u: [6, 10] }),
      s("hawk_feather", 3, 0, 2, { u: [9] }),
      s("flint", 3, 1, 1, { u: [8] }),
      s("ranger_hood", 3, 2, 1, { u: [7] }),
      s("trail_potion", 3, 3, 1, { m: ["forest_elixir", 9], u: [6] }),
      s("boar_spear", 4, 0, 2, { u: [7, 10] }),
      s("throwing_knives", 4, 3, 2, { u: [7, 10] }),
      s("wild_berries", 4, 4, 5, { u: [10] }),
      s("forest_cloak", 5, 0, 3, { u: [10] }),
      s("thorn_arrows", 5, 2, 5, { u: [10] }),
      s("antidote", 6, 2, 6, { u: [10] }),
      s("trail_boots", 5, 4, 7),
    ],
  },

  // ================= Mage =================
  {
    id: "mage-archmage", classId: "mage", rival: "Magister Vesper", name: "The Archmage",
    tagline: "A crystal, a candle and a void shard, all leaning on one wand.",
    slots: [
      s("arcane_ward", 0, 0, 1, { u: [6, 10] }),
      s("spellbook", 0, 2, 3, { m: ["void_grimoire", 9], u: [7] }),
      s("moon_boots", 0, 4, 5, { u: [10] }),
      s("apprentice_wand", 2, 0, 1, { m: ["archmage_wand", 6], u: [5, 9] }),
      s("mana_crystal", 2, 2, 1, { u: [8] }),
      s("mana_potion", 2, 3, 1, { m: ["astral_elixir", 8], u: [5] }),
      s("void_shard", 3, 0, 3),
      s("ring_of_stars", 3, 1, 4),
      s("owl_amulet", 3, 2, 2, { u: [9] }),
      s("missile_scroll", 3, 3, 1, { u: [8] }),
      s("ember_staff", 4, 0, 3, { u: [8] }),
      s("spell_candle", 4, 3, 2),
      s("star_robe", 5, 0, 6, { m: ["archmage_regalia", 10] }),
      s("wizard_hat", 5, 3, 1, { u: [7] }),
    ],
  },
  {
    id: "mage-phoenix", classId: "mage", rival: "Cinder Ashworth", name: "Phoenix",
    tagline: "A staff that died once, a meteor for emergencies, cake for morale.",
    slots: [
      s("frost_orb", 0, 0, 2, { u: [8] }),
      s("arcane_ward", 0, 2, 1, { u: [6, 10] }),
      s("moon_boots", 0, 4, 5, { u: [10] }),
      s("spell_candle", 2, 0, 2),
      s("mana_crystal", 2, 2, 1, { u: [8] }),
      s("apprentice_wand", 2, 3, 1, { u: [7, 10] }),
      s("ember_staff", 3, 0, 1, { m: ["phoenix_staff", 6], u: [5, 9] }),
      s("missile_scroll", 3, 3, 4, { u: [9] }),
      s("ring_of_stars", 4, 0, 4),
      s("void_shard", 4, 1, 3),
      s("star_herbs", 4, 2, 1, { u: [7] }),
      s("mana_potion", 4, 3, 1, { m: ["astral_elixir", 9], u: [6] }),
      s("pocket_meteor", 5, 0, 4, { u: [9] }),
      s("enchanted_cake", 5, 2, 6, { u: [10] }),
      s("moon_mushroom", 5, 4, 2, { u: [8] }),
      s("runed_gloves", 6, 4, 5, { u: [10] }),
    ],
  },
  {
    id: "mage-void", classId: "mage", rival: "Nox Hollow", name: "Grimoire of the Void",
    tagline: "Chapter one: don't. She read it anyway, then packed the sequels.",
    slots: [
      s("arcane_ward", 0, 0, 1, { u: [6, 10] }),
      s("wizard_hat", 0, 2, 1, { u: [7] }),
      s("moon_boots", 0, 4, 4, { u: [10] }),
      s("spellbook", 2, 0, 1, { m: ["void_grimoire", 6], u: [5, 9] }),
      s("frost_orb", 2, 2, 3, { m: ["comet_orb", 10], u: [7] }),
      s("star_herbs", 2, 4, 3, { u: [9] }),
      s("moon_mushroom", 3, 4, 5, { u: [10] }),
      s("void_shard", 4, 0, 2),
      s("mana_crystal", 4, 1, 1, { u: [8] }),
      s("ember_staff", 4, 2, 3, { u: [9] }),
      s("apprentice_wand", 5, 0, 1, { m: ["archmage_wand", 8], u: [6] }),
      s("mana_potion", 6, 0, 1, { u: [6, 10] }),
      s("star_robe", 5, 2, 5, { u: [10] }),
    ],
  },
  {
    id: "mage-comet", classId: "mage", rival: "Lyra Starling", name: "Comet",
    tagline: "Frost first, questions later. Your hits arrive smaller than you sent them.",
    slots: [
      s("arcane_ward", 0, 0, 1, { u: [6, 10] }),
      s("spellbook", 0, 2, 3, { u: [8] }),
      s("moon_boots", 0, 4, 5, { u: [10] }),
      s("frost_orb", 2, 0, 1, { m: ["comet_orb", 6], u: [5, 9] }),
      s("missile_scroll", 2, 2, 2, { u: [7, 10] }),
      s("spell_candle", 3, 2, 3),
      s("star_herbs", 2, 4, 3, { u: [9] }),
      s("moon_mushroom", 3, 4, 4, { u: [10] }),
      s("mana_crystal", 4, 0, 1, { u: [8] }),
      s("ring_of_stars", 4, 1, 2),
      s("ember_staff", 4, 2, 4, { u: [9] }),
      s("apprentice_wand", 5, 0, 1, { u: [7, 10] }),
      s("mana_potion", 6, 0, 1, { m: ["astral_elixir", 9], u: [6] }),
      s("star_robe", 5, 2, 6, { m: ["archmage_regalia", 10] }),
    ],
  },
  {
    id: "mage-meteor", classId: "mage", rival: "Bibi Boomscroll", name: "Pocket Meteor",
    tagline: "Two meteors. In a backpack. Bibi has been asked about this before.",
    slots: [
      s("pocket_meteor", 0, 0, 2, { u: [6, 9] }),
      s("pocket_meteor", 0, 2, 5, { u: [8, 10] }),
      s("moon_boots", 0, 4, 5, { u: [10] }),
      s("mana_crystal", 2, 0, 1, { u: [7] }),
      s("spell_candle", 2, 1, 2, { u: [9] }),
      s("apprentice_wand", 2, 3, 1, { m: ["archmage_wand", 9], u: [5] }),
      s("ember_staff", 3, 0, 1, { m: ["phoenix_staff", 9], u: [5, 8] }),
      s("missile_scroll", 3, 3, 2, { u: [7, 10] }),
      s("void_shard", 4, 0, 4, { u: [10] }),
      s("owl_amulet", 4, 1, 5, { u: [10] }),
      s("runed_gloves", 4, 2, 3, { u: [9] }),
      s("mana_potion", 4, 3, 1, { u: [6, 10] }),
      s("arcane_ward", 5, 0, 1, { u: [7] }),
      s("wizard_hat", 5, 2, 1, { u: [8] }),
      s("moon_mushroom", 5, 4, 4, { u: [10] }),
      s("star_herbs", 6, 4, 5, { u: [10] }),
    ],
  },

  // ================= Alchemist =================
  {
    id: "alchemist-acid", classId: "alchemist", rival: "Dr. Verity Vial", name: "Royal Acid",
    tagline: "Dissolves crowns, mimics, and one very unlucky backpack per stage.",
    slots: [
      s("cauldron_lid", 0, 0, 1, { u: [6, 10] }),
      s("slime_jar", 0, 2, 3, { m: ["living_slime", 8], u: [6, 10] }),
      s("rubber_boots", 0, 4, 5, { u: [10] }),
      s("acid_vial", 2, 0, 1, { m: ["royal_acid", 6], u: [4, 7, 10] }),
      s("mutagen", 2, 2, 3, { u: [7, 10] }),
      s("glow_mushroom", 2, 4, 4, { u: [10] }),
      s("catalyst_stone", 3, 0, 1, { u: [7] }),
      s("emerald_flask", 3, 1, 3, { u: [9] }),
      s("lab_goggles", 3, 2, 1, { u: [7] }),
      s("healing_elixir", 3, 3, 1, { m: ["philosophers_draught", 9], u: [6] }),
      s("poison_dagger", 4, 0, 3, { m: ["basilisk_fang", 9], u: [6, 10] }),
      s("brass_lantern", 4, 2, 4, { u: [10] }),
      s("gas_mask", 4, 4, 6, { u: [10] }),
      s("lab_coat", 5, 0, 5, { m: ["hazard_suit", 8] }),
      s("recipe_book", 5, 3, 6, { u: [10] }),
    ],
  },
  {
    id: "alchemist-stormfire", classId: "alchemist", rival: "Pepper Flask", name: "Stormfire",
    tagline: "The weather report just says run. Pepper packed a second bomb anyway.",
    slots: [
      s("fire_flask", 0, 0, 2, { m: ["stormfire_bomb", 6], u: [8, 10] }),
      s("shock_bomb", 0, 2, 4, { u: [8, 10] }),
      s("rubber_boots", 0, 4, 5, { u: [10] }),
      s("brass_lantern", 2, 0, 3, { u: [9] }),
      s("catalyst_stone", 2, 2, 1, { u: [7] }),
      s("poison_dagger", 2, 3, 2, { u: [6, 10] }),
      s("acid_vial", 3, 0, 1, { u: [5, 8, 10] }),
      s("mutagen", 3, 2, 3, { u: [7, 10] }),
      s("glow_mushroom", 3, 4, 5, { u: [10] }),
      s("lab_goggles", 4, 0, 1, { u: [7] }),
      s("lucky_beaker", 4, 1, 4, { u: [10] }),
      s("gas_mask", 4, 2, 5, { u: [10] }),
      s("healing_elixir", 4, 3, 1, { u: [6, 10] }),
      s("cauldron_lid", 5, 0, 1, { u: [7] }),
      s("lab_coat", 5, 2, 6, { u: [10] }),
    ],
  },
  {
    id: "alchemist-slime", classId: "alchemist", rival: "Moss Tinker", name: "Living Slime",
    tagline: "Gerald has been promoted. Gerald has colleagues now.",
    slots: [
      s("cauldron_lid", 0, 0, 1, { u: [6, 10] }),
      s("monster_stew", 0, 2, 4, { u: [9] }),
      s("rubber_boots", 0, 4, 5, { u: [10] }),
      s("slime_jar", 2, 0, 1, { m: ["living_slime", 6], u: [8, 10] }),
      s("poison_dagger", 2, 2, 2, { u: [7, 10] }),
      s("mutagen", 3, 2, 3, { u: [9] }),
      s("glow_mushroom", 2, 4, 2, { u: [8] }),
      s("lab_goggles", 3, 4, 1, { u: [7] }),
      s("catalyst_stone", 4, 0, 1, { u: [7] }),
      s("emerald_flask", 4, 1, 3, { u: [9] }),
      s("acid_vial", 4, 2, 2, { u: [6, 10] }),
      s("gas_mask", 4, 4, 6, { u: [10] }),
      s("lab_coat", 5, 0, 6, { m: ["hazard_suit", 10] }),
      s("healing_elixir", 5, 3, 1, { u: [6, 10] }),
      s("regen_tonic", 6, 3, 5, { u: [10] }),
    ],
  },
  {
    id: "alchemist-hazard", classId: "alchemist", rival: "Doctor Brine", name: "Hazard Suit",
    tagline: "Rated for dungeons, labs, stew, and whatever you are about to do.",
    slots: [
      s("lab_coat", 0, 0, 2, { m: ["hazard_suit", 6], u: [10] }),
      s("cauldron_lid", 0, 3, 1, { u: [6, 10] }),
      s("acid_vial", 2, 0, 1, { m: ["royal_acid", 8], u: [5, 10] }),
      s("mutagen", 2, 2, 3, { u: [7, 10] }),
      s("glow_mushroom", 2, 4, 2, { u: [8] }),
      s("catalyst_stone", 3, 0, 1, { u: [7] }),
      s("lab_goggles", 3, 1, 1, { u: [7] }),
      s("healing_elixir", 3, 2, 1, { m: ["philosophers_draught", 7], u: [10] }),
      s("gas_mask", 3, 4, 3, { u: [9] }),
      s("poison_dagger", 4, 0, 3, { u: [6, 9] }),
      s("regen_tonic", 4, 2, 4, { u: [9] }),
      s("lucky_beaker", 4, 4, 5, { u: [10] }),
      s("monster_stew", 5, 0, 4, { u: [9] }),
      s("recipe_book", 5, 2, 6, { u: [10] }),
      s("rubber_boots", 5, 4, 5, { u: [10] }),
    ],
  },
  {
    id: "alchemist-basilisk", classId: "alchemist", rival: "Ivy Basilisk", name: "Basilisk Fang",
    tagline: "Two daggers, one emerald, and a strict no-touching policy.",
    slots: [
      s("cauldron_lid", 0, 0, 1, { u: [6, 10] }),
      s("fire_flask", 0, 2, 4, { u: [9] }),
      s("rubber_boots", 0, 4, 5, { u: [10] }),
      s("poison_dagger", 2, 0, 1, { m: ["basilisk_fang", 5], u: [4, 8, 10] }),
      s("mutagen", 2, 2, 2, { u: [8] }),
      s("glow_mushroom", 2, 4, 3, { u: [9] }),
      s("emerald_flask", 3, 0, 2, { u: [8] }),
      s("catalyst_stone", 3, 1, 1, { u: [7] }),
      s("lab_goggles", 3, 2, 1, { u: [7] }),
      s("healing_elixir", 3, 3, 1, { u: [6, 10] }),
      s("acid_vial", 4, 0, 2, { u: [6, 10] }),
      s("poison_dagger", 5, 0, 3, { u: [8] }),
      s("slime_jar", 4, 2, 6, { u: [10] }),
      s("lucky_beaker", 4, 4, 5, { u: [10] }),
      s("glow_mushroom", 5, 4, 7),
      s("brass_lantern", 6, 0, 3, { u: [9] }),
      s("gas_mask", 6, 2, 4, { u: [10] }),
      s("regen_tonic", 6, 3, 6, { u: [10] }),
    ],
  },
];

export const buildsForClass = (classId: ClassId): VersusBuild[] =>
  VERSUS_BUILDS.filter((b) => b.classId === classId);

/** The backpack a build was carrying at a stage of its run. */
export function kitItems(build: VersusBuild, stage: number): ItemInstance[] {
  return build.slots
    .filter((slot) => stage >= slot.at)
    .map((slot, i) => ({
      uid: `${build.id}-${stage}-${i}`,
      defId: slot.merge && stage >= slot.merge[1] ? slot.merge[0] : slot.item,
      tier: Math.min(MAX_RANK, 1 + slot.up.filter((u) => stage >= u).length),
      x: slot.x,
      y: slot.y,
      rot: slot.rot,
    }));
}

const BOT_MOTTOS = [
  "My zipper has seen things.",
  "Packed in the dark. Proud of it.",
  "Everything in here is load-bearing.",
  "I merged first and asked questions never.",
  "The arena knows my footsteps.",
  "Snacks are a strategy.",
  "Do not shake the backpack.",
  "I brought a second plan. It is also in the bag.",
  "Rank is just confidence with duplicates.",
  "The mimic and I have an understanding.",
];

const BOT_LOOKS: Record<ClassId, { icons: string[]; frames: string[]; banners: string[]; titles: string[]; accents: string[]; charms: string[]; dyes: string[] }> = {
  knight: {
    icons: ["knight", "shield", "oathblade", "banner", "golem"],
    frames: ["crimson-oath", "torch-gold", "moonlit-silver", "champion-laurel", "trail-leather"],
    banners: ["knight-crimson", "crescent-castle", "golden-champion", "moonlit-bridge", "deep-dungeon"],
    titles: ["arena-menace", "ladder-climber", "zipper-royalty", "boss-unzipper", "backpack-crawler"],
    accents: ["crimson", "torch", "moon", "torch", "crimson"],
    charms: ["ruby", "ring", "clover", "lantern", "garlic"],
    dyes: ["crimson-oath", "gilded", "trail-leather", "charcoal", "crimson-oath"],
  },
  ranger: {
    icons: ["ranger", "bat", "brute", "lantern", "backpack"],
    frames: ["emerald-vine", "trail-leather", "campfire-ember", "moonlit-silver", "frostglass"],
    banners: ["forest-trail", "campfire-cozy", "moonlit-bridge", "frost-peak", "deep-dungeon"],
    titles: ["cozy-camper", "dungeon-diver", "unknown-quantity", "ladder-climber", "loot-enthusiast"],
    accents: ["emerald", "lime", "torch", "frost", "emerald"],
    charms: ["acorn", "feather", "clover", "mushroom", "lantern"],
    dyes: ["moss", "trail-leather", "teal-ward", "charcoal", "moss"],
  },
  mage: {
    icons: ["mage", "orb", "grimoire", "crystal", "hat"],
    frames: ["arcane-violet", "void", "royal-amethyst", "frostglass", "moonlit-silver"],
    banners: ["arcane-stars", "void-grimoire", "crescent-castle", "frost-peak", "deep-dungeon"],
    titles: ["synergy-witch", "unknown-quantity", "rank-five-dreamer", "packing-perfectionist", "arena-menace"],
    accents: ["arcane", "frost", "rose", "moon", "arcane"],
    charms: ["crystal", "candle", "ring", "mushroom", "elixir"],
    dyes: ["plum", "midnight-indigo", "charcoal", "teal-ward", "plum"],
  },
  alchemist: {
    icons: ["alchemist", "gerald", "elixir", "slime", "mimic"],
    frames: ["emerald-vine", "campfire-ember", "mimic-teeth", "trail-leather", "torch-gold"],
    banners: ["alchemist-fumes", "mimic-hoard", "campfire-cozy", "deep-dungeon", "forest-trail"],
    titles: ["gerald-friend", "merge-goblin", "certified-hoarder", "mimic-survivor", "unknown-quantity"],
    accents: ["lime", "emerald", "torch", "rose", "lime"],
    charms: ["elixir", "mushroom", "garlic", "clover", "candle"],
    dyes: ["moss", "teal-ward", "trail-leather", "charcoal", "gilded"],
  },
};

/** A bot's face in the arena: stable for that rival, and it gives away
 *  nothing about what they packed. */
export function botProfile(build: VersusBuild): PlayerProfile {
  const index = Math.max(0, buildsForClass(build.classId).findIndex((b) => b.id === build.id));
  const look = BOT_LOOKS[build.classId];
  const at = (items: string[]) => items[index % items.length] as string;
  const mottoIndex = [...build.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % BOT_MOTTOS.length;
  return cleanProfile({
    name: build.rival,
    motto: BOT_MOTTOS[mottoIndex],
    iconId: at(look.icons),
    frameId: at(look.frames),
    bannerId: at(look.banners),
    titleId: at(look.titles),
    accentId: at(look.accents),
    charmId: at(look.charms),
    packDyeId: at(look.dyes),
  });
}

export function opponentFromBuild(build: VersusBuild, stage: number, difficulty: DifficultyId): VersusOpponent {
  return {
    kitId: `${build.id}-stage-${stage}`,
    stage,
    classId: build.classId,
    buildId: build.id,
    buildName: build.name,
    rivalName: build.rival,
    tagline: build.tagline,
    difficulty,
    items: kitItems(build, stage),
    kind: "bot",
    profile: botProfile(build),
  };
}

const pickOne = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)] as T;

/** A stage's bot, when no crawler is on it: random class, random build of
 *  that class, random difficulty. Never the same build twice in a row. */
export function drawVersusOpponent(stage: number, previousBuildId?: string): VersusOpponent {
  const cls = pickOne(CLASSES);
  let build = pickOne(buildsForClass(cls.id));
  if (build.id === previousBuildId) {
    build = pickOne(buildsForClass(cls.id).filter((b) => b.id !== previousBuildId));
  }
  const roll = Math.random();
  const difficulty: DifficultyId = roll < 0.3 ? "cozy" : roll < 0.75 ? "classic" : "brutal";
  return opponentFromBuild(build, stage, difficulty);
}

/** A rival kit's fighting numbers, with its difficulty folded in. */
export function opponentStats(opponent: VersusOpponent): PackStats {
  const base = statsForPack(opponent.items, opponent.classId, opponent.meta);
  const diff = VERSUS_DIFFICULTY[opponent.difficulty];
  if (diff.hp === 1 && diff.dmg === 1) return base;
  const weapons = base.weapons.map((w) => ({
    ...w,
    dmg: w.dmg ? Math.max(1, Math.round(w.dmg * diff.dmg)) : 0,
    poison: Math.round(w.poison * diff.dmg * 10) / 10,
  }));
  return {
    ...base,
    maxHp: Math.round(base.maxHp * diff.hp),
    block: Math.round(base.block * diff.hp),
    regen: Math.round(base.regen * diff.hp * 10) / 10,
    thorns: Math.round(base.thorns * diff.dmg),
    heals: base.heals.map((h) => Math.round(h * diff.hp)),
    weapons,
    dps: Math.round(weapons.reduce((a, w) => a + w.dmg / w.cooldown + w.poison * 0.7, 0) * 10) / 10,
  };
}

export function newVersusRun(before: GameState, classId: ClassId): GameState {
  const prev = profileForNewRun(before, "versus");
  const game: GameState = {
    ...prev,
    phase: "pack",
    floor: 1,
    gold: 12 + prev.meta.gold * 5,
    items: startingKit(classId),
    shop: rollShop(1, classId),
    doors: [],
    encounter: null,
    reward: null,
    lastShards: 0,
    classId,
    difficulty: "classic",
    runActive: true,
    mode: "versus",
    versus: {
      hearts: VERSUS_HEARTS,
      wins: 0,
      losses: 0,
      // Nobody is drawn yet. Matchmaking happens when the pack locks in,
      // so a crawler who reaches the stage while you shop can still be
      // the one you meet.
      opponent: null,
      match: null,
      history: [],
      outcome: null,
    },
    versusRecord: { ...prev.versusRecord, runs: prev.versusRecord.runs + 1 },
  };
  game.hp = packStats(game).maxHp;
  return game;
}

/** The backpack a crawler locks into the queue: packed things only, their
 *  profile, and the permanent upgrades their pack fights with. */
export function lockedSnapshot(game: GameState) {
  if (game.classId === "crawler" || !game.versus) return null;
  return {
    profile: cleanProfile(game.profile),
    classId: game.classId,
    items: game.items.flatMap((item) =>
      item.x === null || item.y === null
        ? []
        : [{ uid: item.uid, defId: item.defId, tier: item.tier, x: item.x, y: item.y, rot: item.rot }],
    ),
    meta: game.meta,
    hearts: game.versus.hearts,
    wins: game.versus.wins,
    losses: game.versus.losses,
  };
}

/** The arena wards both backpacks. Dungeon damage grows far faster than
 *  dungeon health — monsters get thicker to compensate, and in Versus the
 *  wards do that job instead, stronger every stage, so a late fight is a
 *  fight and not a blink. Health, block, regeneration and potions all
 *  count for more; damage is exactly what you packed. */
export function arenaStats(stats: PackStats, stage: number): PackStats {
  const ward = 2.2 + stage * 0.32;
  return {
    ...stats,
    maxHp: Math.round(stats.maxHp * ward),
    block: Math.round(stats.block * ward),
    regen: Math.round(stats.regen * ward * 10) / 10,
    heals: stats.heals.map((h) => Math.round(h * ward)),
  };
}

// ---- pack against pack ----
// The dungeon's battle rules, pointed at each other: every packed weapon
// swings on its own cooldown, block soaks first, poison stacks, potions
// pop when their owner is hurt, and after half a minute the arena torches
// flare so somebody eventually unzips. Two rules bend for the arena,
// because a backpack swings many more times than a slime does: weaken can
// shave at most half a hit, and thorns answer at most once a second.

export interface VersusFighter {
  name: string;
  you: boolean;
  stats: PackStats;
}

export interface VersusFloat {
  id: number;
  side: 0 | 1;
  text: string;
  color: string;
  offset: number;
}

export interface VersusSim {
  fighters: [VersusFighter, VersusFighter];
  t: number;
  hp: [number, number];
  block: [number, number];
  poison: [number, number];
  timers: [number[], number[]];
  thornsReady: [number, number];
  poisonCap: number;
  heals: [number[], number[]];
  log: string[];
  floats: VersusFloat[];
  fx: [{ kind: string; n: number }, { kind: string; n: number }];
  done: "win" | "lose" | null;
  seq: number;
  rng: number;
}

/** Sides are canonical, not "you first": in a live match both clients hand
 *  over the same two fighters in the same order with the same seed, so they
 *  watch the same fight and agree on who won. */
export function startVersusSim(a: VersusFighter, b: VersusFighter, opening: string, stage = 1, seed = 1): VersusSim {
  return {
    fighters: [a, b],
    t: 0,
    hp: [a.stats.maxHp, b.stats.maxHp],
    block: [a.stats.block, b.stats.block],
    poison: [0, 0],
    timers: [
      a.stats.weapons.map((_, i) => 0.45 + i * 0.18),
      b.stats.weapons.map((_, i) => 0.6 + i * 0.18),
    ],
    thornsReady: [0, 0],
    poisonCap: 24 + stage * 3,
    heals: [[...a.stats.heals], [...b.stats.heals]],
    log: [opening],
    floats: [],
    fx: [{ kind: "", n: 0 }, { kind: "", n: 0 }],
    done: null,
    seq: 0,
    rng: seed >>> 0 || 1,
  };
}

/** Mulberry32, carried in the sim so a seeded fight is the same fight on
 *  both phones. */
function nextRandom(sim: VersusSim): number {
  sim.rng = (sim.rng + 0x6d2b79f5) >>> 0;
  let t = sim.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function addFloat(sim: VersusSim, side: 0 | 1, text: string, color: string) {
  sim.seq += 1;
  sim.floats = [...sim.floats.slice(-9), { id: sim.seq, side, text, color, offset: (nextRandom(sim) - 0.5) * 56 }];
}

function say(sim: VersusSim, line: string) {
  sim.log = [line, ...sim.log].slice(0, 5);
}

export function stepVersusSim(sim: VersusSim, dt: number): VersusSim {
  if (sim.done) return sim;
  const s: VersusSim = {
    ...sim,
    hp: [...sim.hp] as [number, number],
    block: [...sim.block] as [number, number],
    poison: [...sim.poison] as [number, number],
    timers: [[...sim.timers[0]], [...sim.timers[1]]],
    thornsReady: [...sim.thornsReady] as [number, number],
    heals: [[...sim.heals[0]], [...sim.heals[1]]],
    fx: [{ ...sim.fx[0] }, { ...sim.fx[1] }],
  };
  s.t += dt;
  const fatigue = s.t > 30 ? 1 + (s.t - 30) * 0.08 : 1;

  ([0, 1] as const).forEach((i) => {
    if (s.poison[i] > 0) s.hp[i] -= s.poison[i] * dt * fatigue;
    const stats = s.fighters[i].stats;
    if (stats.regen > 0 && s.hp[i] > 0) s.hp[i] = Math.min(stats.maxHp, s.hp[i] + stats.regen * dt);
  });

  ([0, 1] as const).forEach((atk) => {
    const defSide = (1 - atk) as 0 | 1;
    const attacker = s.fighters[atk];
    const defender = s.fighters[defSide];
    attacker.stats.weapons.forEach((w, i) => {
      s.timers[atk][i] = (s.timers[atk][i] ?? 0) - dt;
      if ((s.timers[atk][i] ?? 0) > 0 || s.hp[atk] <= 0 || s.hp[defSide] <= 0) return;
      s.timers[atk][i] = w.cooldown;
      const name = def(w.item).name;
      s.fx[atk] = { kind: "lunge", n: s.fx[atk].n + 1 };
      s.fx[defSide] = { kind: "hit", n: s.fx[defSide].n + 1 };
      if (w.poison > 0) s.poison[defSide] = Math.min(s.poisonCap, s.poison[defSide] + w.poison);
      if (w.dmg > 0) {
        const crit = nextRandom(s) * 100 < Math.min(100, attacker.stats.crit);
        const raw = Math.round(w.dmg * (0.88 + nextRandom(s) * 0.24) * (crit ? 1.9 : 1) * fatigue);
        const amount = Math.max(Math.ceil(raw / 2), raw - defender.stats.weaken, 1);
        const absorbed = Math.min(s.block[defSide], amount);
        s.block[defSide] -= absorbed;
        const through = amount - absorbed;
        s.hp[defSide] -= through;
        addFloat(
          s,
          defSide,
          through > 0 ? (crit ? `${through}!` : `${through}`) : "blocked",
          through === 0 ? "#a9cdec" : crit ? "#ffd166" : defender.you ? "#ff9a8a" : "#fff7e6",
        );
        say(
          s,
          attacker.you
            ? `Your ${name} ${crit ? "crits" : "hits"} ${defender.name} for ${amount}${absorbed ? ` (${absorbed} blocked)` : ""}.`
            : `${attacker.name}'s ${name} ${crit ? "crits" : "hits"} you for ${amount}${absorbed ? ` (${absorbed} blocked)` : ""}.`,
        );
        if (defender.stats.thorns > 0 && s.t >= s.thornsReady[defSide]) {
          s.thornsReady[defSide] = s.t + 0.9;
          s.hp[atk] -= defender.stats.thorns;
          addFloat(s, atk, `${defender.stats.thorns} thorns`, "#f2a541");
        }
      } else if (w.poison > 0) {
        addFloat(s, defSide, `+${w.poison} poison`, "#a7e08a");
        say(s, attacker.you ? `Your ${name} splashes poison everywhere.` : `${attacker.name}'s ${name} splashes poison everywhere.`);
      }
    });
  });

  ([0, 1] as const).forEach((i) => {
    const heal = s.heals[i][0];
    const fighter = s.fighters[i];
    if (heal !== undefined && s.hp[i] > 0 && s.hp[i] < fighter.stats.maxHp * 0.55) {
      s.heals[i].shift();
      s.hp[i] = Math.min(fighter.stats.maxHp, s.hp[i] + heal);
      addFloat(s, i, `+${heal}`, "#9be06e");
      say(s, fighter.you ? `A potion pops itself open. +${heal} health.` : `${fighter.name}'s potion pops itself open. +${heal} health.`);
    }
  });

  if (s.hp[0] <= 0 || s.hp[1] <= 0) {
    const you = s.fighters[0].you ? 0 : 1;
    const rival = (1 - you) as 0 | 1;
    s.done = s.hp[rival] <= 0 && (s.hp[you] > 0 || s.hp[you] >= s.hp[rival]) ? "win" : "lose";
    say(
      s,
      s.done === "win"
        ? `${s.fighters[rival].name}'s backpack comes apart like an overstuffed zipper.`
        : `${s.fighters[rival].name} keeps the stage. Your pack needs a minute and a bandage.`,
    );
  }
  return s;
}
