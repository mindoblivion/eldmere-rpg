import React, { useState } from "react";

const EXACT: Record<string, string> = {
  coins: "progression-ui/gold_coin",
  bread: "resources/bread",
  logs: "resources/logs",
  oak_logs: "resources/logs",
  willow_logs: "resources/logs",
  yew_logs: "resources/logs",
  bronze_axe: "bows-swords-axes/wood_battle_axe",
  iron_axe: "bows-swords-axes/dark_battle_axe",
  steel_axe: "bows-swords-axes/silver_battle_axe",
  bronze_pickaxe: "resources/smithing_hammer",
  iron_pickaxe: "resources/smithing_hammer",
  steel_pickaxe: "resources/smithing_hammer",
  cooked_chicken: "resources/roasted_chicken",
  cooked_beef: "resources/roasted_chicken",
  cooked_rat_meat: "resources/roasted_chicken",
  shrimps: "resources/fish",
  trout: "resources/fish",
  salmon: "resources/fish",
  cooked_shark: "resources/fish",
  raw_shrimp: "resources/fish",
  raw_anchovies: "resources/fish",
  raw_trout: "resources/fish",
  raw_salmon: "resources/fish",
  health_potion: "magic-consumables/health_potion",
  mana_potion: "magic-consumables/mana_potion",
  stamina_potion: "magic-consumables/stamina_potion",
  super_combat_potion: "magic-consumables/health_potion",
  sword: "equipment-basics/sword",
  shield: "equipment-basics/shield",
  bow: "equipment-basics/bow",
  spear: "equipment-basics/spear",
  dagger: "equipment-basics/dagger",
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
  const category = base.includes("crossbow") || base.includes("mace") || base.includes("triple_dagger")
    ? "crossbows-maces-daggers"
    : base.includes("staff") || base.includes("wand") || base.includes("warhammer")
      ? "staves-warhammers"
      : base.includes("greatsword") || base.includes("shield") || base.includes("spear")
        ? "swords-shields-spears" : "bows-swords-axes";
  const prefix = tier === "wood" ? "wood" : tier;
  return `${category}/${prefix}_${base}`;
};

export const itemSpritePath = (itemId: string): string | undefined => {
  const id = itemId.toLowerCase();
  return EXACT[id] ? `/assets/items/${EXACT[id]}.webp`
    : WEAPON(id) ? `/assets/items/${WEAPON(id)}.webp`
    : undefined;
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
  return src && !failed ? <img src={src} alt="" aria-hidden="true" draggable={false}
    onError={() => setFailed(true)}
    style={{ width: size, height: size, objectFit: "contain", imageRendering: "auto", flexShrink: 0, ...style }} />
    : <span aria-hidden="true" style={{ fontSize: size * 0.72, lineHeight: 1, ...style }}>{fallback}</span>;
};
