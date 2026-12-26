// Loot & Affix Engine for Eldmere: The Ninth Oath
import type { GroundItem } from "./types";
import type { GameState } from "./engine";
import { COMBAT_NPCS } from "./data/gameConfig";
import { getItem, ITEMS } from "./data/items";
import { addChat, addToInventory, removeFromInventory } from "./engine";
import { soundEngine } from "./audio";
import { difficultyFor } from "./kindled";
import { scaledCoinQty } from "./oathModes";

export function isCasketItem(itemId: string): boolean {
  return itemId.includes("casket") || itemId.includes("chest_reward");
}

/**
 * One table drives both the printed odds and the roll, so they cannot
 * drift: pool names come from the item registry, coin ranges are the
 * exact inclusive bounds of floor(random * span) + min.
 */
const CASKET_TABLES: Record<string, {
  pool: string[]; runeId: string; runeQty: number; coinMin: number; coinSpan: number;
}> = {
  master: {
    pool: ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "dragon_scimitar"],
    runeId: "blood_rune", runeQty: 150, coinMin: 100_000, coinSpan: 150_000,
  },
  medium: {
    pool: ["graceful_gloves", "steel_platebody", "prayer_potion_4", "cooked_shark"],
    runeId: "nature_rune", runeQty: 50, coinMin: 10_000, coinSpan: 20_000,
  },
  hard: {
    pool: ["dragon_scimitar", "dragon_platelegs", "trimmed_rune_armor", "prayer_potion_4"],
    runeId: "death_rune", runeQty: 50, coinMin: 25_000, coinSpan: 50_000,
  },
  easy: {
    pool: ["steel_scimitar", "iron_full_helm", "prayer_potion_4", "cooked_shark"],
    runeId: "air_rune", runeQty: 100, coinMin: 2_500, coinSpan: 10_000,
  },
};

function casketTable(casketItemId: string) {
  if (casketItemId.includes("master")) return CASKET_TABLES.master;
  if (casketItemId.includes("medium")) return CASKET_TABLES.medium;
  if (casketItemId.includes("hard")) return CASKET_TABLES.hard;
  return CASKET_TABLES.easy;
}

export function casketOddsText(casketItemId: string): { label: string; odds: string }[] {
  const table = casketTable(casketItemId);
  const n = table.pool.length;
  const names = table.pool.map(id => getItem(id).name).join(", ");
  return [
    { label: `One of: ${names} (each)`, odds: `1 in ${n} (${(100 / n).toFixed(1)}%)` },
    { label: `${getItem(table.runeId).name} (x${table.runeQty})`, odds: "Guaranteed (100%)" },
    {
      label: `Coins (${table.coinMin.toLocaleString("en-US")} - ${(table.coinMin + table.coinSpan - 1).toLocaleString("en-US")})`,
      odds: "Guaranteed (100%)",
    },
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

  const table = casketTable(casketItemId);
  const coins = Math.floor(Math.random() * table.coinSpan) + table.coinMin;
  const rewards: string[] = [table.pool[Math.floor(Math.random() * table.pool.length)]];
  const bankedOverflow: string[] = [];
  const grantReward = (itemId: string, amount: number) => {
    if (addRewardOrBank(player, itemId, amount) === "bank") {
      bankedOverflow.push(`${amount}x ${itemId}`);
    }
  };
  grantReward(table.runeId, table.runeQty);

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

  // 2. Roll drop table. Difficulty loot multiplies exactly once (B6):
  // non-coin drops get chance x loot; coin drops keep their printed
  // chance and get quantity x loot instead (chance x qty was x3.3 on
  // Nightmare, not the printed x2).
  for (const drop of config.dropTable) {
    const chanceMult = drop.itemId === "coins" ? 1 : difficultyFor(state.player.difficulty).loot;
    if (Math.random() <= Math.min(1, drop.chance * chanceMult)) {
      let qty = Math.floor(Math.random() * (drop.qtyMax - drop.qtyMin + 1)) + drop.qtyMin;
      if (drop.itemId === "coins") qty = scaledCoinQty(Math.ceil(qty * difficultyFor(state.player.difficulty).loot), state.player.oathModes?.cycle ?? 0);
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

export function dropItemOnGround(state: GameState, itemId: string, qty: number, tileX: number, tileY: number): void {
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

