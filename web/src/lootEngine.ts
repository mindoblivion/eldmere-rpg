// Loot & Affix Engine for Eldmere: The Ninth Oath
import type { GroundItem, ItemDefinition, InventoryItem } from "./types";
import type { GameState } from "./engine";
import { COMBAT_NPCS } from "./data/gameConfig";
import { getItem, ITEMS } from "./data/items";
import { addChat, addToInventory, removeFromInventory } from "./engine";
import { soundEngine } from "./audio";

export function isCasketItem(itemId: string): boolean {
  return itemId.includes("casket") || itemId.includes("chest_reward");
}

export function casketOddsText(casketItemId: string): { label: string; odds: string }[] {
  // Printed odds must match openCasketItem exactly: one uniform pool pick,
  // plus the guaranteed coins/runes. No other rewards exist.
  if (casketItemId.includes("master")) {
    return [
      { label: "One of: Twisted Relic Bow, Elder Warhammer, Ancestral Robe Top, Ancestral Robe Bottom, Dragon Scimitar (each)", odds: "1 in 5 (20.0%)" },
      { label: "Blood Runes (x150)", odds: "Guaranteed (100%)" },
      { label: "Coins (100,000 - 250,000)", odds: "Guaranteed (100%)" },
    ];
  }
  if (casketItemId.includes("medium")) {
    return [
      { label: "One of: Graceful Gloves, Steel Platebody, Prayer Potion, Cooked Shark (each)", odds: "1 in 4 (25.0%)" },
      { label: "Wild Runes (x50)", odds: "Guaranteed (100%)" },
      { label: "Coins (10,000 - 30,000)", odds: "Guaranteed (100%)" },
    ];
  }
  if (casketItemId.includes("hard")) {
    return [
      { label: "One of: Dragon Scimitar, Dragon Platelegs, Trimmed Rune Armor, Prayer Potion (each)", odds: "1 in 4 (25.0%)" },
      { label: "Death Runes (x50)", odds: "Guaranteed (100%)" },
      { label: "Coins (25,000 - 75,000)", odds: "Guaranteed (100%)" },
    ];
  }
  return [
    { label: "One of: Steel Scimitar, Iron Full Helm, Prayer Potion, Cooked Shark (each)", odds: "1 in 4 (25.0%)" },
    { label: "Air Runes (x100)", odds: "Guaranteed (100%)" },
    { label: "Coins (2,500 - 12,500)", odds: "Guaranteed (100%)" },
  ];
}

function addRewardOrBank(player: GameState["player"], itemId: string, amount: number): "inventory" | "bank" {
  if (addToInventory(player, itemId, amount)) return "inventory";
  player.bank[itemId] = (player.bank[itemId] ?? 0) + amount;
  return "bank";
}

export function openCasketItem(state: GameState, casketItemId: string): void {
  const player = state.player;
  // Never mint rewards from a stale prompt, repeated click or direct call.
  // Inventory removal is the transaction gate: no casket, no payout.
  if (!isCasketItem(casketItemId) || !removeFromInventory(player, casketItemId, 1)) return;
  soundEngine.playLevelUpJingle();

  let coins = 5000;
  const rewards: string[] = [];
  const bankedOverflow: string[] = [];
  const grantReward = (itemId: string, amount: number) => {
    if (addRewardOrBank(player, itemId, amount) === "bank") {
      bankedOverflow.push(`${amount}x ${itemId}`);
    }
  };

  if (casketItemId.includes("master")) {
    coins = Math.floor(Math.random() * 150000) + 100000;
    const pool = ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "dragon_scimitar"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    grantReward("blood_rune", 150);
  } else if (casketItemId.includes("medium")) {
    coins = Math.floor(Math.random() * 20000) + 10000;
    const pool = ["graceful_gloves", "steel_platebody", "prayer_potion_4", "cooked_shark"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    grantReward("nature_rune", 50);
  } else if (casketItemId.includes("hard")) {
    coins = Math.floor(Math.random() * 50000) + 25000;
    const pool = ["dragon_scimitar", "dragon_platelegs", "trimmed_rune_armor", "prayer_potion_4"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    grantReward("death_rune", 50);
  } else {
    coins = Math.floor(Math.random() * 10000) + 2500;
    const pool = ["steel_scimitar", "iron_full_helm", "prayer_potion_4", "cooked_shark"];
    rewards.push(pool[Math.floor(Math.random() * pool.length)]);
    grantReward("air_rune", 100);
  }

  grantReward("coins", coins);
  for (const r of rewards) {
    grantReward(r, 1);
    recordCollection(state, r, 1);
    const item = getItem(r);
    addChat(state, `🎁 CASKET REWARD: ${item.iconEmoji} ${item.name} + ${coins} Coins!${bankedOverflow.length ? ` Banked overflow: ${bankedOverflow.join(", ")}.` : ""}`, "#00FF80");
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
  // A malformed qty (the old pickup call passed the rarity string) must
  // never poison the count into NaN or a string; credit nothing instead.
  const add = typeof qty === "number" && Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0;
  if (add === 0) return;
  const current = state.player.treasureAlbum[itemId];
  state.player.treasureAlbum[itemId] =
    (typeof current === "number" && Number.isFinite(current) && current > 0 ? Math.floor(current) : 0) + add;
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

