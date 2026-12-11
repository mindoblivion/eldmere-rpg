// Loot & Affix Engine for Eldmere: The Ninth Oath
import type { GroundItem, ItemDefinition, InventoryItem } from "./types";
import type { GameState } from "./engine";
import { COMBAT_NPCS } from "./data/gameConfig";
import { getItem, ITEMS } from "./data/items";
import { addChat, addToInventory, removeFromInventory } from "./engine";
import { soundEngine } from "./audio";

export const AFFIX_PREFIXES = [
  { name: "Cinder-Infused", rarity: "UNCOMMON", mods: { attackPower: 3, fireResist: 0.10 } },
  { name: "Sylvan-Blest", rarity: "UNCOMMON", mods: { dodgeChance: 0.04, damageReduction: 0.02 } },
  { name: "Void-Touched", rarity: "RARE", mods: { critChance: 0.06, voidResist: 0.12 } },
  { name: "Iron-Forged", rarity: "COMMON", mods: { damageReduction: 0.03 } },
  { name: "Gilded", rarity: "RARE", mods: { critMultiplier: 0.25 } },
  { name: "Star-Woven", rarity: "LEGENDARY", mods: { attackPower: 5, critChance: 0.08, dodgeChance: 0.05 } },
];

export const AFFIX_SUFFIXES = [
  { name: "of the Vanguard", rarity: "UNCOMMON", mods: { attackPower: 2, damageReduction: 0.02 } },
  { name: "of the Silent Watch", rarity: "RARE", mods: { dodgeChance: 0.05, critChance: 0.04 } },
  { name: "of the Phoenix", rarity: "LEGENDARY", mods: { fireResist: 0.20, critMultiplier: 0.35 } },
  { name: "of the Crypt Warden", rarity: "RARE", mods: { voidResist: 0.15, damageReduction: 0.04 } },
  { name: "of the Ninth Oath", rarity: "MYTHIC", mods: { attackPower: 8, critChance: 0.10, critMultiplier: 0.40, damageReduction: 0.08 } },
];

export function isCasketItem(itemId: string): boolean {
  return itemId.includes("casket") || itemId.includes("chest_reward");
}

export function casketOddsText(casketItemId: string): { label: string; odds: string }[] {
  if (casketItemId.includes("master")) {
    return [
      { label: "Twisted Relic Bow / Elder Warhammer", odds: "1 in 12 (8.3%)" },
      { label: "Ancestral Robe Vestments", odds: "1 in 8 (12.5%)" },
      { label: "Draconic Visage of Cindervale", odds: "1 in 15 (6.7%)" },
      { label: "Blood Runes & Death Runes (x200)", odds: "1 in 2 (50.0%)" },
      { label: "Oathsworn Treasure Coins (100k - 250k)", odds: "Guaranteed (100%)" },
    ];
  }
  if (casketItemId.includes("hard")) {
    return [
      { label: "Dragon Scimitar / Platelegs", odds: "1 in 10 (10.0%)" },
      { label: "Trimmed Rune Armor Piece", odds: "1 in 6 (16.7%)" },
      { label: "Prayer Potions & Super Combat Stash", odds: "1 in 3 (33.3%)" },
      { label: "Gold Coins (25,000 - 75,000)", odds: "Guaranteed (100%)" },
    ];
  }
  // Default easy / medium
  return [
    { label: "Gilded / Trimmed Weaponry", odds: "1 in 15 (6.7%)" },
    { label: "Steel or Mithril Armor Piece", odds: "1 in 4 (25.0%)" },
    { label: "Elemental Runes & Feathers (x50)", odds: "1 in 2 (50.0%)" },
    { label: "Gold Coins (2,500 - 15,000)", odds: "Guaranteed (100%)" },
  ];
}

export function openCasketItem(state: GameState, casketItemId: string): void {
  const player = state.player;
  removeFromInventory(player, casketItemId, 1);
  soundEngine.playLevelUpJingle();

  let coins = 5000;
  const rewards: string[] = [];

  if (casketItemId.includes("master")) {
    coins = Math.floor(Math.random() * 150000) + 100000;
    const pool = ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "dragon_scimitar"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    addToInventory(player, "blood_rune", 150);
  } else if (casketItemId.includes("hard")) {
    coins = Math.floor(Math.random() * 50000) + 25000;
    const pool = ["dragon_scimitar", "dragon_platelegs", "trimmed_rune_armor", "prayer_potion_4"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    addToInventory(player, "death_rune", 50);
  } else {
    coins = Math.floor(Math.random() * 10000) + 2500;
    const pool = ["steel_scimitar", "iron_full_helm", "prayer_potion_4", "cooked_shark"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    addToInventory(player, "air_rune", 100);
  }

  addToInventory(player, "coins", coins);
  for (const r of rewards) {
    addToInventory(player, r, 1);
    recordCollection(state, r, 1);
    const item = getItem(r);
    addChat(state, `🎁 CASKET REWARD: ${item.iconEmoji} ${item.name} + ${coins} Coins!`, "#00FF80");
  }
}

export function rollAndDropKillLoot(state: GameState, npcType: string, tileX: number, tileY: number): void {
  const config = COMBAT_NPCS[npcType];
  if (!config) return;

  // 1. Guaranteed always-drops (e.g. bones, meat)
  for (const itemId of config.alwaysDrops) {
    dropItemOnGround(state, itemId, 1, tileX, tileY);
  }

  // 2. Roll drop table
  for (const drop of config.dropTable) {
    if (Math.random() <= drop.chance) {
      const qty = Math.floor(Math.random() * (drop.qtyMax - drop.qtyMin + 1)) + drop.qtyMin;
      dropItemOnGround(state, drop.itemId, qty, tileX, tileY);

      if (drop.isRare) {
        soundEngine.playLevelUpJingle();
        const item = getItem(drop.itemId);
        addChat(state, `✨ RARE DROP: ${config.name} dropped ${item.iconEmoji} ${item.name}!`, "#FFD700");
      }
    }
  }

  // 3. Rare chance to drop Riddle Scroll
  if (Math.random() < 0.08) {
    const scrollId = config.combatLevel > 40 ? "clue_scroll_hard" : "clue_scroll";
    dropItemOnGround(state, scrollId, 1, tileX, tileY);
    addChat(state, `📜 A mysterious riddle scroll fluttered to the ground!`, "#00E5FF");
  }
}

function dropItemOnGround(state: GameState, itemId: string, qty: number, tileX: number, tileY: number): void {
  const item = getItem(itemId);
  const groundItem: GroundItem = {
    id: `ground_${Date.now()}_${Math.random()}`,
    itemId,
    name: item.name,
    qty,
    tileX,
    tileY,
    value: item.value,
    despawnTick: state.tick + 200,
  };
  state.groundItems.push(groundItem);
}

export function recordCollection(state: GameState, itemId: string, qty: number): void {
  if (!state.player.treasureAlbum) state.player.treasureAlbum = {};
  const current = state.player.treasureAlbum[itemId] ?? 0;
  state.player.treasureAlbum[itemId] = current + qty;
}

export function registerLootItems(): void {
  // Ensure custom Eldmere specific items exist in ITEMS dictionary
  if (!ITEMS["oath_sigil_hearth"]) {
    ITEMS["oath_sigil_hearth"] = {
      id: "oath_sigil_hearth",
      name: "Lantern Sigil of the Hearth",
      examine: "An ancient lantern sigil radiating comforting warmth.",
      tier: "RARE",
      value: 1200,
      iconEmoji: "🕯️",
    };
  }
}

export function isUniqueItem(itemId: string): boolean {
  const item = getItem(itemId);
  return item.tier === "RARE" || item.tier === "LEGENDARY" || item.tier === "MYTHIC";
}

export function rollLoot() {
  return [];
}
