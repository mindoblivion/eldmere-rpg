// Loot-table view model — truthful printed drop odds (Slice 0, 2026-12-28).
//
// Pure module: no React, DOM, engine or I/O. The source of truth is
// COMBAT_NPCS (data/gameConfig.ts) and item names from data/items.ts.
//
// Rules printed to the player:
//  * Every NPC with a drop table or always-drops is listed, bosses included,
//    sorted by combat level then name.
//  * `rows` mirror `dropTable` one-to-one: same entries, same order, the
//    chance is only multiplied by 100 and rounded to 2 decimals (0.2 -> 20,
//    0.005 -> 0.5). Nothing is dropped, merged or re-rolled.
//  * `alwaysDrops` are resolved to names in their given order.
//  * There are NO pity counters in the game data yet. This view never adds
//    or implies one; pity arrives with saved state in a later slice.
//  * An unknown item id falls back to the raw id and the list keeps going.

import { COMBAT_NPCS } from "./data/gameConfig";
import { ITEMS } from "./data/items";

export interface DropRow {
  itemId: string;
  itemName: string;
  qtyMin: number;
  qtyMax: number;
  chancePct: number;
  isRare: boolean;
}

export interface DropTableEntry {
  npcId: string;
  name: string;
  combatLevel: number;
  isBoss: boolean;
  alwaysDrops: { itemId: string; itemName: string }[];
  rows: DropRow[];
}

/** Item name from the game item registry; an unknown id stays raw. */
function itemName(id: string): string {
  const def = ITEMS[id];
  return def ? def.name : id;
}

/** Plain printed percentage: 20 -> "20%", 0.5 -> "0.5%", 11.11 -> "11.11%". */
export function dropChanceLabel(chancePct: number): string {
  const rounded = Math.round(chancePct * 100) / 100;
  return `${rounded}%`;
}

/** Quantity label: 1/1 -> "1", 1/3 -> "1–3". */
export function dropQtyLabel(qtyMin: number, qtyMax: number): string {
  return qtyMin === qtyMax ? `${qtyMin}` : `${qtyMin}–${qtyMax}`;
}

/** Every NPC in COMBAT_NPCS with at least one drop row or always-drop. */
export function dropTables(): DropTableEntry[] {
  const out: DropTableEntry[] = [];
  for (const npc of Object.values(COMBAT_NPCS)) {
    const always = Array.isArray(npc.alwaysDrops) ? npc.alwaysDrops : [];
    const table = Array.isArray(npc.dropTable) ? npc.dropTable : [];
    if (always.length === 0 && table.length === 0) continue;
    out.push({
      npcId: npc.id,
      name: npc.name,
      combatLevel: npc.combatLevel,
      isBoss: !!npc.isBoss,
      alwaysDrops: always.map((itemId) => ({ itemId, itemName: itemName(itemId) })),
      rows: table.map((entry) => ({
        itemId: entry.itemId,
        itemName: itemName(entry.itemId),
        qtyMin: entry.qtyMin,
        qtyMax: entry.qtyMax,
        chancePct: Math.round(entry.chance * 10000) / 100,
        isRare: !!entry.isRare,
      })),
    });
  }
  out.sort((a, b) => a.combatLevel - b.combatLevel || a.name.localeCompare(b.name));
  return out;
}
