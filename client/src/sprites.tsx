// Painted pixel art, in the style of the moonlit-castle example Nicole
// picked: large, lush fantasy pixel art with fine pixels, jewel tones and
// warm torchlight. Three sprite sheets (heroes and monsters, arms and
// armor, potions and trinkets) live in ./assets; each entry below is one
// sprite's rectangle on its sheet. Items that share a shape get their own
// painted variant — a wooden sword, a flamebrand and an oathblade are three
// different paintings — chosen from the item's palette.

import { useId } from "react";
import arms from "./assets/arms.webp";
import characters from "./assets/characters.webp";
import goods from "./assets/goods.webp";

const SHEETS: Record<string, { src: string; w: number; h: number }> = {
  characters: { src: characters, w: 2048, h: 2048 },
  arms: { src: arms, w: 1728, h: 2304 },
  goods: { src: goods, w: 1728, h: 2304 },
};

type Rect = [string, number, number, number, number];

const ART: Record<string, Rect> = {
  acorn: ["goods", 601, 896, 246, 252],
  alchemist_hero: ["characters", 1631, 54, 322, 511],
  amulet_gold: ["arms", 895, 2038, 211, 266],
  amulet_green: ["arms", 1175, 2064, 233, 225],
  amulet_owl: ["arms", 1472, 2038, 204, 265],
  armor_cream: ["arms", 1172, 1463, 237, 286],
  armor_gold: ["arms", 313, 1464, 245, 274],
  armor_green: ["arms", 591, 1463, 274, 286],
  armor_purple: ["arms", 894, 1458, 230, 291],
  armor_steel: ["arms", 30, 1463, 239, 280],
  armor_yellow: ["arms", 1454, 1447, 237, 302],
  arrow_thorn: ["arms", 885, 1759, 227, 284],
  axe_magma: ["arms", 1476, 311, 222, 297],
  axe_steel: ["arms", 1198, 313, 200, 294],
  backpack: ["characters", 1556, 1579, 446, 437],
  bandages: ["goods", 1190, 606, 223, 262],
  banner: ["arms", 42, 1742, 205, 304],
  bat: ["characters", 507, 634, 516, 324],
  bomb_blue: ["arms", 1476, 911, 207, 251],
  bomb_dark: ["arms", 909, 912, 207, 252],
  bomb_fire: ["arms", 1184, 907, 209, 261],
  book_dark: ["goods", 1430, 1738, 268, 279],
  book_green: ["goods", 20, 2025, 251, 254],
  book_purple: ["goods", 1143, 1747, 305, 258],
  boots_blue: ["goods", 306, 1460, 257, 251],
  boots_brown: ["goods", 873, 1480, 237, 232],
  boots_green: ["goods", 1155, 1474, 230, 240],
  boots_steel: ["goods", 595, 1470, 227, 245],
  bow_blue: ["arms", 900, 299, 212, 309],
  bow_thorn: ["arms", 638, 301, 179, 310],
  bow_wood: ["arms", 324, 300, 224, 312],
  brute: ["characters", 38, 1071, 439, 449],
  cake: ["goods", 885, 1739, 223, 263],
  campfire: ["characters", 1062, 1603, 421, 417],
  candle_cream: ["goods", 77, 591, 150, 277],
  candle_purple: ["goods", 333, 582, 196, 285],
  cap_brown: ["goods", 585, 1201, 262, 224],
  chest: ["characters", 33, 1618, 458, 389],
  clover: ["goods", 1167, 894, 237, 253],
  dagger_green: ["arms", 36, 309, 214, 303],
  dagger_rusty: ["arms", 1506, 2, 136, 306],
  dagger_steel: ["arms", 1245, 2, 97, 305],
  door: ["characters", 570, 1560, 394, 460],
  feather: ["arms", 1474, 1772, 204, 261],
  garlic: ["goods", 903, 892, 191, 256],
  gas_mask: ["goods", 1142, 2029, 253, 254],
  gem_blue: ["goods", 609, 18, 224, 262],
  gem_dark: ["goods", 903, 27, 205, 253],
  gem_green: ["goods", 315, 28, 234, 248],
  gem_red: ["goods", 34, 28, 236, 248],
  gloves_purple: ["goods", 22, 1470, 260, 241],
  goblin: ["characters", 1073, 607, 413, 407],
  goggles: ["goods", 1429, 1234, 269, 176],
  golem: ["characters", 1548, 1051, 470, 486],
  hammer_ember: ["arms", 1479, 595, 208, 316],
  hammer_gold: ["arms", 1213, 608, 160, 303],
  hat_wizard: ["goods", 846, 2028, 285, 244],
  helm_steel: ["goods", 894, 1159, 246, 290],
  herb_green: ["goods", 592, 598, 251, 270],
  herb_purple: ["goods", 882, 604, 261, 258],
  hero: ["characters", 1050, 34, 423, 535],
  hood_green: ["goods", 1152, 1182, 268, 274],
  knight_hero: ["characters", 77, 27, 368, 550],
  lantern: ["arms", 644, 2039, 154, 256],
  mimic: ["characters", 1040, 1072, 465, 454],
  mushroom_blue: ["goods", 39, 895, 222, 255],
  mushroom_green: ["goods", 313, 893, 243, 257],
  mushroom_red: ["goods", 1456, 608, 227, 259],
  orb_blue: ["goods", 320, 2029, 218, 252],
  pot_green: ["goods", 595, 1733, 248, 270],
  pot_stew: ["goods", 301, 1715, 254, 276],
  potion_blue: ["goods", 48, 303, 206, 265],
  potion_gold: ["goods", 593, 294, 252, 283],
  potion_green: ["goods", 1472, 28, 194, 254],
  potion_purple: ["goods", 330, 304, 203, 265],
  potion_red: ["goods", 1189, 27, 195, 255],
  purse_green: ["goods", 28, 1179, 252, 257],
  purse_purple: ["goods", 1438, 888, 259, 273],
  purse_red: ["goods", 308, 1183, 251, 253],
  quiver: ["arms", 1177, 1765, 217, 271],
  ranger_hero: ["characters", 571, 43, 401, 524],
  ring_gold: ["arms", 320, 2048, 223, 235],
  ring_red: ["arms", 51, 2062, 188, 221],
  scroll: ["goods", 1416, 2022, 282, 267],
  shield_dark: ["arms", 1464, 1192, 226, 253],
  shield_gold: ["arms", 899, 1182, 212, 268],
  shield_purple: ["arms", 1184, 1144, 210, 306],
  shield_red: ["arms", 617, 1191, 207, 259],
  shield_steel: ["arms", 334, 1185, 202, 265],
  shield_wood: ["arms", 34, 1202, 225, 231],
  skeleton: ["characters", 1599, 596, 355, 427],
  slime: ["characters", 73, 672, 359, 281],
  slime_jar: ["goods", 611, 2028, 202, 249],
  spear_gold: ["arms", 362, 590, 167, 322],
  spear_red: ["arms", 626, 589, 213, 323],
  spear_steel: ["arms", 104, 594, 100, 313],
  spear_wood: ["arms", 926, 601, 136, 310],
  staff_blue: ["arms", 627, 905, 188, 289],
  staff_ember: ["arms", 339, 904, 207, 289],
  staff_purple: ["arms", 46, 910, 188, 284],
  stone_gray: ["goods", 1458, 1481, 226, 219],
  stone_green: ["goods", 50, 1753, 200, 231],
  sword_flame: ["arms", 648, 0, 150, 309],
  sword_gold: ["arms", 931, 0, 160, 312],
  sword_steel: ["arms", 366, 0, 133, 308],
  sword_wood: ["arms", 83, 0, 122, 309],
  trap_fire: ["arms", 598, 1769, 236, 241],
  trap_steel: ["arms", 308, 1792, 248, 213],
  vial_blue: ["goods", 1234, 301, 99, 275],
  vial_green: ["goods", 954, 310, 102, 266],
  vial_purple: ["goods", 1487, 309, 206, 277],
  wraith: ["characters", 542, 1056, 454, 458],
};

/** Which painting an item gets, from its sprite shape and palette. */
function variant(name: string, palette?: Record<string, string>): string {
  const a = palette?.a ?? "";
  const c = palette?.c ?? "";
  const pick = (table: Record<string, string>, fallback: string) => table[a] ?? fallback;
  switch (name) {
    case "sword":
      return pick({ "#c98d54": "sword_wood", "#f08a3c": "sword_flame", "#f2c063": "sword_gold" }, "sword_steel");
    case "dagger":
      return pick({ "#7ac74f": "dagger_green", "#b8e04d": "dagger_green", "#c7d2e8": "dagger_steel" }, "dagger_rusty");
    case "bow":
      return pick({ "#3fae7a": "bow_thorn", "#5b7fa6": "bow_blue", "#9fd4e8": "bow_blue" }, "bow_wood");
    case "axe":
      return a === "#e0653a" ? "axe_magma" : "axe_steel";
    case "spear":
      return pick({ "#f2c063": "spear_gold", "#d94f4f": "spear_red", "#a9743f": "spear_wood" }, "spear_steel");
    case "hammer":
      return a === "#f08a3c" ? "hammer_ember" : "hammer_gold";
    case "staff":
      return pick({ "#f08a3c": "staff_ember", "#7fb2e8": "staff_blue" }, "staff_purple");
    case "bomb":
      return pick({ "#4a4258": "bomb_dark", "#4d6fc9": "bomb_blue" }, "bomb_fire");
    case "shield":
      return pick(
        { "#a9743f": "shield_wood", "#c2512f": "shield_red", "#f2c063": "shield_gold", "#8a6fc9": "shield_purple", "#4a4258": "shield_dark" },
        "shield_steel",
      );
    case "armor":
      if (a === "#f2c063") return c === "#3fae7a" ? "armor_yellow" : "armor_gold";
      return pick({ "#c7d2e8": "armor_steel", "#e8dcc4": "armor_cream", "#57a84b": "armor_green", "#2f5a3d": "armor_green" }, "armor_purple");
    case "trap":
      return a === "#f08a3c" ? "trap_fire" : "trap_steel";
    case "arrow":
      return pick({ "#f2a541": "quiver", "#c7d2e8": "feather" }, "arrow_thorn");
    case "ring":
      return a === "#e05260" ? "ring_red" : "ring_gold";
    case "amulet":
      return pick({ "#3fae7a": "amulet_green", "#c98d54": "amulet_owl" }, "amulet_gold");
    case "gem":
      return pick({ "#e05260": "gem_red", "#3fae7a": "gem_green", "#7fb2e8": "gem_blue" }, "gem_dark");
    case "potion":
      return pick(
        { "#e05260": "potion_red", "#4d6fc9": "potion_blue", "#8a6fc9": "potion_purple", "#f2c063": "potion_gold" },
        "potion_green",
      );
    case "vial":
      return pick({ "#9fd4e8": "vial_blue", "#c2a3dd": "vial_purple" }, "vial_green");
    case "candle":
      return a === "#c2a3dd" ? "candle_purple" : "candle_cream";
    case "herb":
      return pick({ "#e8dcc4": "bandages", "#57a84b": "herb_green" }, "herb_purple");
    case "mushroom":
      return pick({ "#d95550": "mushroom_red", "#9fd4e8": "mushroom_blue", "#a9743f": "acorn" }, "mushroom_green");
    case "purse":
      return pick({ "#35702d": "purse_green", "#d94f4f": "purse_red" }, "purse_purple");
    case "cap":
      return pick({ "#c7d2e8": "helm_steel", "#57a84b": "hood_green", "#c98d54": "goggles", "#8a6fc9": "gloves_purple" }, "cap_brown");
    case "boots":
      return pick({ "#c7d2e8": "boots_steel", "#a9743f": "boots_brown", "#3fae7a": "boots_green", "#7ac74f": "boots_green" }, "boots_blue");
    case "stone":
      return a === "#b8e04d" ? "stone_green" : "stone_gray";
    case "pot":
      if (a === "#8a5aa8") return "cake";
      return c === "#7ac74f" ? "pot_green" : "pot_stew";
    case "book":
      return pick({ "#46365f": "book_dark", "#3f7a4d": "book_green" }, "book_purple");
    case "orb":
      return a === "#7ac74f" || a === "#b8e04d" ? "slime_jar" : "orb_blue";
    case "hat":
      return a === "#5d6b4d" ? "gas_mask" : "hat_wizard";
    default:
      return name;
  }
}

export function PixelSprite({
  name,
  palette,
  className,
  title,
}: {
  name: string;
  palette?: Record<string, string>;
  className?: string;
  title?: string;
}) {
  const rect = ART[variant(name, palette)] ?? (ART.gem_blue as Rect);
  const [sheet, x, y, w, h] = rect;
  const img = SHEETS[sheet] as { src: string; w: number; h: number };
  // Clipped to this sprite's rectangle: when the box's shape differs from
  // the sprite's, "meet" letterboxing would otherwise reveal the
  // neighbouring sprites on the sheet.
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      viewBox={`${x} ${y} ${w} ${h}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <clipPath id={clip}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <image href={img.src} x={0} y={0} width={img.w} height={img.h} clipPath={`url(#${clip})`} />
    </svg>
  );
}
