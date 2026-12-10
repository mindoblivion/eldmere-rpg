// Loot integration: kill drops (boss/rare tables, scrolls, affixed gear),
// rarity beam/chat/sound cues, collection log, casket opening with printed
// odds. Data + rolls live in loot.ts (sibling-owned). Earned loot only —
// caskets come from riddle scrolls, never purchase; odds printed truthfully.
//
// Affixed items: the rolled instance {displayName, rarity, mods} rides on
// the ground item, then the inventory slot, then player.equipmentAffixes
// while worn (counted by engine.getEquipmentBonus). All plain JSON, so
// saves/export/import preserve it exactly.

import type { GameState } from "./engine";
import { addChat, addToInventory, addToCollectionLog, countItem } from "./engine";
import { getItem, ITEMS } from "./data/items";
import { soundEngine } from "./audio";
import {
  RARITY_TIERS, NEW_LOOT_ITEMS, UNIQUE_DROPS, CASKETS,
  rollKillLoot, openCasket as rollCasket, casketOdds as lootCasketOdds,
  formatChance, type LootDrop, type CasketTierId, type RarityId,
} from "./loot";

export type { LootDrop };

/** Register sibling loot items into the item registry (idempotent). */
export function registerLootItems(): number {
  let added = 0;
  for (const [id, def] of Object.entries(NEW_LOOT_ITEMS)) {
    if (!ITEMS[id]) { ITEMS[id] = def; added++; }
  }
  return added;
}

const RARITY_RANK: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5,
};
export const rarityRank = (rarity?: string) => RARITY_RANK[(rarity ?? "").toLowerCase()] ?? 0;

export const isUniqueItem = (itemId: string) => UNIQUE_DROPS.some(u => u.itemId === itemId);

export function rarityInfo(rarity?: string) {
  const tier = RARITY_TIERS[(rarity ?? "common") as RarityId] ?? RARITY_TIERS.common;
  return { label: tier.label, color: tier.color, beam: tier.beam, soundCueId: tier.soundCueId };
}

function announceDrop(state: GameState, drop: LootDrop) {
  const def = getItem(drop.itemId);
  const info = rarityInfo(drop.rarity);
  const name = drop.affix?.displayName ?? def.name;
  if (def.isPet) addChat(state, `🐾 UNBELIEVABLE LUCK! You unlocked ${def.name}!`, "#FF33FF");
  if (drop.chase || isUniqueItem(drop.itemId)) {
    addChat(state, `🌟 UNIQUE DROP: ${name} (${info.label})!`, info.color);
  } else if (drop.source === "rare-table") {
    addChat(state, `✨ Rare drop table: ${drop.quantity}x ${name} (${info.label})!`, info.color);
  } else if (drop.source === "scroll") {
    addChat(state, `📜 Riddle scroll drop: ${def.name}! Finish the trail to earn a reward casket.`, "#FFD700");
  } else if (drop.affix && rarityRank(drop.rarity) >= 2) {
    addChat(state, `✨ ${name} (${info.label}) dropped!`, info.color);
  } else {
    return;
  }
  try {
    if (rarityRank(drop.rarity) >= 3 || drop.chase) soundEngine.playQuestCompleteFanfare();
    else soundEngine.playLevelUpJingle();
  } catch { /* audio optional headless */ }
}

/**
 * Roll all kill loot (always drops + table + rare table + scroll + affixes)
 * and drop it on the ground. This REPLACES the legacy drop roll in
 * engine.handleNpcDeath — rollKillLoot already includes it.
 * `rng` is injectable for seeded tests.
 */
export function rollAndDropKillLoot(
  state: GameState, npcType: string, tileX: number, tileY: number,
  rng: () => number = Math.random,
): LootDrop[] {
  registerLootItems();
  let drops: LootDrop[] = [];
  try { drops = rollKillLoot(npcType, rng); } catch { drops = []; }
  for (const drop of drops) {
    const def = getItem(drop.itemId);
    state.groundItems.push({
      id: `${drop.itemId}_${Date.now()}_${Math.random()}`,
      itemId: drop.itemId,
      name: drop.affix?.displayName ?? def.name,
      qty: drop.quantity,
      tileX, tileY,
      value: def.value,
      despawnTick: 300,
      rarity: drop.rarity,
      affix: drop.affix
        ? { displayName: drop.affix.displayName, rarity: drop.affix.rarity, mods: drop.affix.mods }
        : undefined,
    } as any);
    announceDrop(state, drop);
  }
  return drops;
}

/** Collection-log update on acquiring a unique/rare item (pickup, casket). */
export function recordCollection(state: GameState, itemId: string, rarity?: string) {
  const tier = getItem(itemId).tier;
  if (isUniqueItem(itemId) || rarityRank(rarity) >= 2 || tier === "LEGENDARY" || tier === "MYTHIC") {
    addToCollectionLog(state, itemId, 1);
  }
}

// ------------------------------------------------------------------ caskets

export function casketTierForItem(itemId: string): CasketTierId | null {
  const def = Object.values(CASKETS).find(c => c.casketItemId === itemId);
  return def?.id ?? null;
}
export const isCasketItem = (itemId: string) => casketTierForItem(itemId) !== null;

/** Printed odds rows for the casket dialog, exactly as rolled. */
export function casketOddsText(itemId: string): { label: string; odds: string }[] {
  const tier = casketTierForItem(itemId);
  if (!tier) return [];
  const def = CASKETS[tier];
  const rows = lootCasketOdds(tier).map(o => ({
    label: `${o.name}${o.chase ? " 🌟" : ""}`,
    odds: `${formatChance(o.perRoll)} per roll · ${formatChance(o.perCasket)} per casket`,
  }));
  rows.unshift({
    label: `Guaranteed coins (${def.guaranteedCoins[0].toLocaleString()}–${def.guaranteedCoins[1].toLocaleString()}) + ${def.rolls} reward rolls`,
    odds: "Always (100%)",
  });
  return rows;
}

/** Open an earned casket (UI prints casketOddsText first). Returns drops. */
export function openCasketItem(
  state: GameState, itemId: string, rng: () => number = Math.random,
): LootDrop[] {
  registerLootItems();
  const tier = casketTierForItem(itemId);
  if (!tier || countItem(state.player, itemId) < 1) return [];
  const slot = state.player.inventory.find(s => s?.itemId === itemId);
  if (slot) { slot.amount--; if (slot.amount <= 0) state.player.inventory[state.player.inventory.indexOf(slot)] = null; }
  const drops = rollCasket(tier, rng);
  for (const drop of drops) {
    if (!addToInventory(state.player, drop.itemId, drop.quantity)) {
      state.player.bank[drop.itemId] = (state.player.bank[drop.itemId] ?? 0) + drop.quantity;
      addChat(state, `🎒 Inventory full — ${getItem(drop.itemId).name} sent to your bank.`, "#FF9800");
    }
    recordCollection(state, drop.itemId, drop.rarity);
    const info = rarityInfo(drop.rarity);
    addChat(state, `🎁 Casket: ${drop.quantity}x ${getItem(drop.itemId).name}${drop.chase ? " 🌟 UNIQUE" : ""} (${info.label})`, info.color);
  }
  try { soundEngine.playQuestCompleteFanfare(); } catch { /* audio optional */ }
  return drops;
}
