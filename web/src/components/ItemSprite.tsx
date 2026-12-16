import React, { useEffect, useState } from "react";
import { ITEMS } from "../data/items";

const EXACT: Record<string, string> = {
  coins: "progression-ui/gold_coin",
  bread: "resources/bread",
  logs: "resources/logs", oak_logs: "resources/logs", willow_logs: "resources/logs", yew_logs: "resources/logs", magic_logs: "resources/logs",
  copper_ore: "resources/ore", tin_ore: "resources/ore", iron_ore: "resources/ore", coal_ore: "resources/ore",
  cooked_chicken: "resources/roasted_chicken", cooked_beef: "resources/roasted_chicken", cooked_rat_meat: "resources/roasted_chicken",
  shrimps: "resources/fish", trout: "resources/fish", salmon: "resources/fish", cooked_shark: "resources/fish",
  raw_shrimp: "resources/fish", raw_anchovies: "resources/fish", raw_trout: "resources/fish", raw_salmon: "resources/fish",
  health_potion: "magic-consumables/health_potion", prayer_potion_4: "magic-consumables/health_potion",
  mana_potion: "magic-consumables/mana_potion", stamina_potion: "magic-consumables/stamina_potion",
  super_combat_potion: "magic-consumables/stamina_potion",
  bronze_axe: "bows-swords-axes/wood_battle_axe", iron_axe: "bows-swords-axes/dark_battle_axe",
  steel_axe: "bows-swords-axes/silver_battle_axe",
  bronze_dagger: "equipment-basics/dagger", iron_dagger: "equipment-basics/dagger",
  bronze_sword: "bows-swords-axes/wood_sword", bronze_scimitar: "bows-swords-axes/wood_sword",
  iron_scimitar: "bows-swords-axes/dark_sword", steel_scimitar: "bows-swords-axes/silver_sword",
  dragon_dagger_p: "equipment-basics/dagger",
  unstrung_yew_bow: "equipment-basics/bow", yew_shortbow: "equipment-basics/bow",
  dragon_scimitar: "bows-swords-axes/infernal_sword", armadyl_godsword: "bows-swords-axes/gold_sword",
  ancient_godsword: "bows-swords-axes/infernal_sword", shortbow: "equipment-basics/bow",
  magic_shortbow: "bows-swords-axes/frost_bow", staff_basic: "staves-warhammers/wood_wand",
  granite_maul: "staves-warhammers/wood_warhammer",
  bronze_full_helm: "equipment-basics/helmet", iron_full_helm: "equipment-basics/helmet",
  steel_full_helm: "equipment-basics/helmet", bronze_platebody: "equipment-basics/chest_armor",
  iron_platebody: "equipment-basics/chest_armor", steel_platebody: "equipment-basics/chest_armor",
  bronze_kiteshield: "equipment-basics/shield", iron_kiteshield: "equipment-basics/shield",
  anti_dragon_shield: "equipment-basics/shield",
  ghostspeak_amulet: "equipment-basics/gem_amulet", gem_ring: "equipment-basics/gem_ring",
  golden_skull: "progression-ui/skull", wilderness_loot_key: "progression-ui/key",
  clue_scroll: "progression-ui/treasure_map", clue_scroll_easy: "progression-ui/treasure_map",
  clue_scroll_medium: "progression-ui/treasure_map", clue_scroll_hard: "progression-ui/treasure_map",
  clue_scroll_master: "progression-ui/treasure_map", map_piece_1: "progression-ui/treasure_map",
  map_piece_2: "progression-ui/treasure_map", map_piece_3: "progression-ui/treasure_map",
  reward_casket_easy: "progression-ui/treasure_chest", reward_casket_medium: "progression-ui/treasure_chest",
  reward_casket_hard: "progression-ui/treasure_chest", reward_casket_master: "progression-ui/treasure_chest",
  eldorath_mystery_box: "progression-ui/treasure_chest", slayer_gem: "progression-ui/blue_gem",
  dragonstone: "progression-ui/blue_gem", onyx: "progression-ui/blue_gem",
  pet_baby_dragon: "creatures/dragon", pet_goblin: "creatures/goblin",
  pet_skeleton: "creatures/armored_skeleton",
};
const TIER = (id: string) => id.startsWith("bronze_") ? "wood"
  : id.startsWith("iron_") ? "dark"
  : id.startsWith("steel_") ? "silver"
  : id.startsWith("frost_") ? "frost"
  : id.startsWith("gold_") ? "gold"
  : id.startsWith("infernal_") ? "infernal" : "";
const WEAPON = (id: string) => {
  const tier = TIER(id);
  if (!tier) return "";
  const base = id.replace(/^(bronze|iron|steel|frost|gold|infernal)_/, "");
  // Only synthesize paths for actual weapon families. Many non-weapon IDs
  // share tier prefixes (ore, bars, armor pieces, nails, leaves); treating
  // those as weapons creates requests for files that cannot exist.
  const namedWeapon = /(crossbow|mace|triple_dagger|staff|wand|warhammer|greatsword|shield|spear|bow|sword|dagger)/.test(base);
  const namedAxe = /(^|_)axe($|_)/.test(base);
  if (!namedWeapon && !namedAxe) return "";
  const category = base.includes("crossbow") || base.includes("mace") || base.includes("triple_dagger")
    ? "crossbows-maces-daggers"
    : base.includes("staff") || base.includes("wand") || base.includes("warhammer")
      ? "staves-warhammers"
      : base.includes("greatsword") || base.includes("shield") || base.includes("spear")
        ? "swords-shields-spears" : "bows-swords-axes";
  return `${category}/${tier}_${base}`;
};
const GENERIC_WEAPON = (id: string): string => {
  if (id.includes("dagger")) return "equipment-basics/dagger";
  if (id.includes("bow") && !id.includes("string")) return "equipment-basics/bow";
  if (/(scimitar|sword|godblade|rapier|blade)/.test(id)) return "bows-swords-axes/silver_sword";
  if (/(staff|wand)/.test(id)) return "staves-warhammers/wood_wand";
  if (/(maul|warhammer)/.test(id)) return "staves-warhammers/wood_warhammer";
  return "";
};
const CREATURES = new Set(["goblin", "orc", "armored_skeleton", "dragon", "slime", "spider", "demon", "hooded_warlock", "zombie", "troll", "wolf", "bat"]);
const CREATURE_ALIASES: Record<string, string> = {
  skeleton: "armored_skeleton",
  cave_bat: "bat",
  boss_grimjaw: "goblin",
  boss_malakor: "armored_skeleton",
};
const PROGRESSION = new Set(["health", "leaf", "star", "blue_gem", "key", "treasure_map", "treasure_chest", "skull", "crown", "settings_gear", "quest_alert"]);
const SLOT_SPRITES: Record<string, string> = {
  HEAD: "equipment-basics/helmet",
  BODY: "equipment-basics/chest_armor",
  SHIELD: "equipment-basics/shield",
  AMULET: "equipment-basics/gem_amulet",
  RING: "equipment-basics/gem_ring",
};

export const itemSpritePath = (itemId: string): string | undefined => {
  const id = itemId.toLowerCase();
  const item = ITEMS[id];
  const slotPath = item?.slot ? SLOT_SPRITES[item.slot] : "";
  const genericWeapon = item?.slot === "WEAPON" ? GENERIC_WEAPON(id) : "";
  const path = EXACT[id] ?? (WEAPON(id) || genericWeapon || slotPath || (CREATURES.has(id) ? `creatures/${id}` : "") || (PROGRESSION.has(id) ? `progression-ui/${id}` : ""));
  return path ? `/assets/items/${path}.webp` : undefined;
};
export const creatureSpritePath = (creatureId: string): string | undefined => {
  const id = creatureId.toLowerCase();
  const key = CREATURE_ALIASES[id] ?? id;
  return CREATURES.has(key) ? `/assets/items/creatures/${key}.webp` : undefined;
};
export const armorPreviewPath = (setId: string): string | undefined => {
  const aliases: Record<string, string> = { bronze: "bronze_knight", iron: "dark_iron_knight", steel: "silver_knight", frost: "frost_knight", gold: "gold_knight", infernal: "infernal_knight" };
  const key = aliases[setId.toLowerCase()] ?? setId.toLowerCase();
  return ["bronze_knight", "dark_iron_knight", "silver_knight", "frost_knight", "gold_knight", "infernal_knight"].includes(key)
    ? `/assets/items/armor-sets/${key}.webp` : undefined;
};

interface ItemSpriteProps {
  itemId: string;
  fallback?: string;
  size?: number;
  style?: React.CSSProperties;
}
export const ItemSprite: React.FC<ItemSpriteProps> = ({ itemId, fallback = "❓", size = 28, style }) => {
  const src = itemSpritePath(itemId);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed ? <img src={src} alt="" aria-hidden="true" draggable={false}
    onError={() => setFailed(true)}
    style={{ width: size, height: size, objectFit: "contain", imageRendering: "auto", flexShrink: 0, ...style }} />
    : <span aria-hidden="true" style={{ fontSize: size * 0.72, lineHeight: 1, ...style }}>{fallback}</span>;
};

interface ArmorPreviewProps {
  setId: string;
  size?: number;
  fallback?: string;
}
export const ArmorPreview: React.FC<ArmorPreviewProps> = ({ setId, size = 68, fallback = "🛡️" }) => {
  const src = armorPreviewPath(setId);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed
    ? <img src={src} alt={`${setId} armor set preview`} draggable={false}
        onError={() => setFailed(true)}
        style={{ width: size, height: size, objectFit: "contain", flexShrink: 0, imageRendering: "auto" }} />
    : <span role="img" aria-label="Armor preview unavailable" style={{ width: size, height: size, display: "grid", placeItems: "center", fontSize: size * 0.48 }}>{fallback}</span>;
};
