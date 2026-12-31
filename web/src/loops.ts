// Crafting Ledger — the three production loops (PLAN.md Slice 0, 2026-12-28).
//
// Pure view-model module: it reads real game data (gameConfig recipes,
// items, zones, shop stock, SEED_HARVEST, drop tables) and the player's
// inventory + bank. It does not mutate its input and does no I/O.
//
// Every recipe card below is derived from data the game actually runs:
//  - Forge: SMELTING_CONFIG (furnace) + the anvil Bronze dagger (tick.ts).
//  - Grove: CRAFTING_RECIPES, FLETCHING_RECIPES and WORKBENCH_PLANK_RECIPES.
//  - Hearth: COOKING_CONFIG and HERBLORE_RECIPES.
// Ingredient sources are derived from the real ZONES entities and
// SHOP_INVENTORIES, never invented. If nothing can prove a source the card
// says "No known source".
import type { GameState } from "./engine";
import { SHOP_INVENTORIES, WORKBENCH_PLANK_RECIPES, SEED_HARVEST } from "./engine";
import {
  SMELTING_CONFIG, COOKING_CONFIG, CRAFTING_RECIPES, FLETCHING_RECIPES,
  HERBLORE_RECIPES, SMITHING_RECIPES, OFFERING_RECIPES, TOOL_YIELD_BONUS,
  RESOURCES, FISHING_SPOTS, COMBAT_NPCS, SKILLS, getXpForLevel,
} from "./data/gameConfig";
import { getItem } from "./data/items";
import { ZONES } from "./data/zones";
import { SKILL_GUIDE } from "./characterStats";
import { qualityOdds } from "./quality";

export type LoopId = "forge" | "grove" | "hearth";

export interface LedgerIngredient {
  itemId: string;
  name: string;
  qtyNeeded: number;
  /** Inventory + bank. */
  qtyOwned: number;
  short: boolean;
  /** Where the game lets you get this item, e.g. "Gather in Starter Isle". */
  source: string;
}

export interface LedgerRecipe {
  id: string;
  name: string;
  loopId: LoopId;
  skillId: string;
  skillName: string;
  reqLevel: number;
  currentLevel: number;
  locked: boolean;
  xp: number;
  output: { itemId: string; name: string; qty: number };
  inputs: LedgerIngredient[];
  /** Plain/Fine/Masterwork % at the current skill; null when quality does not apply. */
  quality: { plain: number; fine: number; masterwork: number } | null;
  note: string | null;
}

export interface LedgerSkill {
  skillId: string;
  skillName: string;
  level: number;
  /** XP still needed for the next level, or "MAX" at 99. */
  xpToNext: number | "MAX";
  /** Next recipe or node unlock above this level, or null when all are open. */
  nextUnlock: string | null;
  guide: string;
}

export interface LedgerLoop {
  id: LoopId;
  name: string;
  blurb: string;
  skills: LedgerSkill[];
  recipes: LedgerRecipe[];
}

export interface CraftingLedgerView {
  loops: LedgerLoop[];
  /** True: qtyOwned counts inventory + bank. */
  ownedIncludesBank: boolean;
}

interface RawRecipe {
  id: string;
  name: string;
  loopId: LoopId;
  skillId: string;
  skillName: string;
  reqLevel: number;
  xp: number;
  inputs: { itemId: string; qty: number }[];
  outputItemId: string;
  outputQty: number;
  /** Static note, or a function of the current skill level. */
  note?: string | ((level: number) => string | null);
}

const skillNameOf = (id: string): string => SKILLS.find(s => s.id === id)?.name ?? id;

// ---- Real recipes, straight from the data tables -------------------------

function buildRawRecipes(): RawRecipe[] {
  const out: RawRecipe[] = [];

  // Forge — furnace smelting.
  for (const s of SMELTING_CONFIG) {
    out.push({
      id: `smelt_${s.barId}`, name: `Smelt ${getItem(s.barId).name}`,
      loopId: "forge", skillId: "smithing", skillName: "Smithing",
      reqLevel: s.requiredLevel, xp: s.xp, inputs: s.ores,
      outputItemId: s.barId, outputQty: 1, note: "Furnace",
    });
  }
  // Forge — the only anvil recipe the tick loop runs (tick.ts): 1 bronze bar + a hammer.
  out.push({
    id: "forge_bronze_dagger", name: "Bronze dagger",
    loopId: "forge", skillId: "smithing", skillName: "Smithing",
    reqLevel: 1, xp: 12.5, inputs: [{ itemId: "bronze_bar", qty: 1 }],
    outputItemId: "bronze_dagger", outputQty: 1, note: "Anvil (needs a hammer)",
  });
  // Forge — anvil recipes (SMITHING_RECIPES): T1 Bronze and T2 Iron.
  for (const r of SMITHING_RECIPES) {
    const tool = TOOL_YIELD_BONUS[r.outputItemId];
    const bonusNote = tool
      ? ` · +${Math.round(tool.bonus * 100)}% bonus ${tool.skillName === "Mining" ? "ore" : "log"} per gather`
      : "";
    out.push({
      id: r.id, name: r.name, loopId: "forge", skillId: "smithing", skillName: "Smithing",
      reqLevel: r.reqLevel, xp: r.xp, inputs: r.inputs,
      outputItemId: r.outputItemId, outputQty: r.outputQty,
      note: `Anvil (needs a hammer)${bonusNote}`,
    });
  }

  // Grove — Crafting + Fletching production recipes.
  for (const r of CRAFTING_RECIPES) {
    out.push({
      id: r.id, name: r.name, loopId: "grove", skillId: "crafting", skillName: "Crafting",
      reqLevel: r.reqLevel, xp: r.xp, inputs: r.inputs,
      outputItemId: r.outputItemId, outputQty: r.outputQty,
    });
  }
  for (const r of FLETCHING_RECIPES) {
    out.push({
      id: r.id, name: r.name, loopId: "grove", skillId: "fletching", skillName: "Fletching",
      reqLevel: r.reqLevel, xp: r.xp, inputs: r.inputs,
      outputItemId: r.outputItemId, outputQty: r.outputQty,
    });
  }
  // Grove — sawing planks at the cottage workbench (Construction).
  for (const r of WORKBENCH_PLANK_RECIPES) {
    out.push({
      id: `saw_${r.plankId}`, name: `Saw ${getItem(r.plankId).name}`,
      loopId: "grove", skillId: "construction", skillName: "Construction",
      reqLevel: r.levelReq, xp: r.xp, inputs: [{ itemId: r.logId, qty: 1 }],
      outputItemId: r.plankId, outputQty: 1, note: "Cottage workbench (needs the Workshop workbench built)",
    });
  }

  // Hearth — cooking. Burn chance is the same formula tick.ts runs.
  for (const c of Object.values(COOKING_CONFIG)) {
    out.push({
      id: `cook_${c.rawId}`, name: `Cook ${getItem(c.rawId).name}`,
      loopId: "hearth", skillId: "cooking", skillName: "Cooking",
      reqLevel: c.requiredLevel, xp: c.xp, inputs: [{ itemId: c.rawId, qty: 1 }],
      outputItemId: c.cookedId, outputQty: 1,
      note: (lvl) => {
        // tick.ts only cooks at or above the required level, and the chance
        // never goes above 50%: use the first level that can cook it.
        const eff = Math.max(lvl, c.requiredLevel);
        const chance = Math.max(0.05, 0.5 - (eff - c.requiredLevel) * 0.03);
        return `Burn chance ${Math.round(chance * 100)}% at Cooking ${eff}`;
      },
    });
  }
  // Hearth — cleaning and brewing (Herblore).
  for (const r of HERBLORE_RECIPES) {
    const inputs = [{ itemId: r.herbId, qty: 1 }];
    if (r.secondaryId) inputs.push({ itemId: r.secondaryId, qty: 1 });
    out.push({
      id: r.id, name: r.secondaryId ? r.name : `Clean ${getItem(r.herbId).name}`,
      loopId: "hearth", skillId: "herblore", skillName: "Herblore",
      reqLevel: r.levelReq, xp: r.xp, inputs,
      outputItemId: r.resultId, outputQty: 1,
    });
  }
  // Hearth — offering recipes: a cooked meal + a gathered trophy + a vessel.
  for (const r of OFFERING_RECIPES) {
    out.push({
      id: r.id, name: r.name, loopId: "hearth", skillId: "cooking", skillName: "Cooking",
      reqLevel: r.reqLevel, xp: r.xp, inputs: r.inputs,
      outputItemId: r.outputItemId, outputQty: r.outputQty,
      note: "Offering — use beside the Brindle plaza shrine",
    });
  }
  return out;
}

export const RAW_RECIPES: RawRecipe[] = buildRawRecipes();

// ---- Ingredient source index (from real zone / shop / drop data) ---------

interface DropSource { always: Set<string>; chance: Set<string>; zones: Set<string> }

function addTo(map: Map<string, Set<string>>, itemId: string, value: string): void {
  let set = map.get(itemId);
  if (!set) { set = new Set<string>(); map.set(itemId, set); }
  set.add(value);
}

function buildSourceIndex(): {
  gather: Map<string, Set<string>>;
  farm: Map<string, Set<string>>;
  shop: Map<string, Set<string>>;
  drop: Map<string, DropSource>;
} {
  const gather = new Map<string, Set<string>>();
  const farm = new Map<string, Set<string>>();
  const shop = new Map<string, Set<string>>();
  const drop = new Map<string, DropSource>();

  const zones = Object.values(ZONES);
  const herbPatchZones = new Set<string>();
  const treePatchZones = new Set<string>();
  const npcZone = new Map<string, string>();
  const npcName = new Map<string, string>();

  for (const zone of zones) {
    for (const e of zone.entities) {
      const res = RESOURCES[e.entityType];
      if (res) addTo(gather, res.rewardedItem, zone.name);
      const fish = FISHING_SPOTS[e.entityType];
      if (fish) for (const c of fish.catches) addTo(gather, c.itemId, zone.name);
      if (e.entityType === "farming_herb_patch") herbPatchZones.add(zone.name);
      if (e.entityType === "farming_tree_patch") treePatchZones.add(zone.name);
      if (!npcZone.has(e.entityType)) { npcZone.set(e.entityType, zone.name); npcName.set(e.entityType, e.name); }
    }
  }

  // Farmed crops (SEED_HARVEST): only zones that really hold that patch type.
  for (const crop of Object.values(SEED_HARVEST)) {
    const patchZones = crop.patchType === "TREE" ? treePatchZones : herbPatchZones;
    for (const name of patchZones) addTo(farm, crop.harvestItemId, name);
  }

  // Shop stock: label with the shop NPC's name and zone (fallback: the shop id).
  for (const [shopId, stock] of Object.entries(SHOP_INVENTORIES)) {
    const label = npcZone.has(shopId)
      ? `${npcName.get(shopId)} in ${npcZone.get(shopId)}`
      : shopId;
    for (const s of stock) addTo(shop, s.itemId, label);
  }

  // Monster drops: dropTable (chance) and alwaysDrops (guaranteed).
  const addDrop = (itemId: string, npc: string, zone: string | undefined, always: boolean) => {
    let entry = drop.get(itemId);
    if (!entry) { entry = { always: new Set(), chance: new Set(), zones: new Set() }; drop.set(itemId, entry); }
    (always ? entry.always : entry.chance).add(npc);
    if (zone) entry.zones.add(zone);
  };
  for (const [npcId, cfg] of Object.entries(COMBAT_NPCS)) {
    const z = npcZone.get(npcId);
    for (const itemId of cfg.alwaysDrops) addDrop(itemId, cfg.name, z, true);
    for (const d of cfg.dropTable) addDrop(d.itemId, cfg.name, z, false);
  }
  return { gather, farm, shop, drop };
}

const SOURCES = buildSourceIndex();

/** itemId -> the first recipe that makes it (so byproducts point at their recipe). */
const MADE_BY = new Map<string, RawRecipe>();
for (const r of RAW_RECIPES) {
  if (!MADE_BY.has(r.outputItemId)) MADE_BY.set(r.outputItemId, r);
}

function joinLimited(values: Set<string>, max: number): string {
  const list = [...values];
  const shown = list.slice(0, max).join(", ");
  return list.length > max ? `${shown} +${list.length - max} more` : shown;
}

function sourceText(itemId: string): string {
  const parts: string[] = [];
  const made = MADE_BY.get(itemId);
  // One-off actions the engine runs outside the recipe tables.
  if (itemId === "unstrung_yew_bow") parts.push("Carved from Yew Logs with a knife (Fletching 60)");
  const g = SOURCES.gather.get(itemId);
  const f = SOURCES.farm.get(itemId);
  const s = SOURCES.shop.get(itemId);
  const d = SOURCES.drop.get(itemId);
  if (g) parts.push(`Gather in ${joinLimited(g, 3)}`);
  if (f) parts.push(`Farm in ${joinLimited(f, 2)}`);
  if (s) parts.push(`Sold by ${joinLimited(s, 2)}`);
  if (d && d.always.size > 0) parts.push(`Always dropped by ${joinLimited(d.always, 2)}${d.zones.size ? ` in ${joinLimited(d.zones, 1)}` : ""}`);
  if (d && d.chance.size > 0) parts.push(`Dropped by ${joinLimited(d.chance, 2)}${d.zones.size ? ` in ${joinLimited(d.zones, 1)}` : ""}`);
  if (parts.length === 0 && made) parts.push(`Made with ${made.name} (${made.skillName} ${made.reqLevel})`);
  return parts.length ? parts.join(" · ") : "No known source";
}

// ---- Next unlock per skill ------------------------------------------------

interface UnlockCandidate { level: number; label: string }

function nextUnlockFor(skillId: string, level: number): string | null {
  const candidates: UnlockCandidate[] = [];
  for (const r of RAW_RECIPES) {
    if (r.skillId === skillId && r.reqLevel > level) candidates.push({ level: r.reqLevel, label: `${r.name} (recipe)` });
  }
  for (const res of Object.values(RESOURCES)) {
    if (res.skillName.toLowerCase() === skillId && res.requiredLevel > level) {
      candidates.push({ level: res.requiredLevel, label: `${getItem(res.rewardedItem).name} node` });
    }
  }
  for (const spot of Object.values(FISHING_SPOTS)) {
    if (spot.skillName.toLowerCase() !== skillId) continue;
    for (const c of spot.catches) {
      if (c.level > level) candidates.push({ level: c.level, label: `${getItem(c.itemId).name} catch` });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.level - b.level || a.label.localeCompare(b.label));
  const first = candidates[0];
  return `${first.label} at ${skillNameOf(skillId)} ${first.level}`;
}

// ---- View model -----------------------------------------------------------

const LOOP_DEFS: { id: LoopId; name: string; blurb: string; skills: string[] }[] = [
  {
    id: "forge", name: "Forge",
    blurb: "Mine ore, smelt bars at a furnace and hammer gear at an anvil.",
    skills: ["mining", "smithing"],
  },
  {
    id: "grove", name: "Grove",
    blurb: "Chop trees for logs, tan hides, spin flax and saw planks into gear.",
    skills: ["woodcutting", "crafting", "fletching", "construction"],
  },
  {
    id: "hearth", name: "Hearth",
    blurb: "Catch fish, cook meals on a range and brew potions.",
    skills: ["fishing", "cooking", "herblore"],
  },
];

function ownedCount(state: GameState, itemId: string): number {
  let count = 0;
  for (const slot of state.player.inventory) {
    if (slot && slot.itemId === itemId) count += slot.amount;
  }
  count += state.player.bank?.[itemId] ?? 0;
  return count;
}

/** Build the Crafting Ledger view: three loops, skill lines and recipe cards. */
export function craftingLedgerViewModel(state: GameState): CraftingLedgerView {
  const skills = state.player.skills ?? {};
  const levelOf = (id: string) => skills[id]?.level ?? 1;

  const loops: LedgerLoop[] = LOOP_DEFS.map(def => {
    const skillRows: LedgerSkill[] = def.skills.map(skillId => {
      const level = levelOf(skillId);
      const xp = skills[skillId]?.xp ?? 0;
      return {
        skillId,
        skillName: skillNameOf(skillId),
        level,
        xpToNext: level >= 99 ? "MAX" : Math.max(0, getXpForLevel(level + 1) - xp),
        nextUnlock: nextUnlockFor(skillId, level),
        guide: SKILL_GUIDE[skillId] ?? "",
      };
    });

    const recipes: LedgerRecipe[] = RAW_RECIPES
      .filter(r => r.loopId === def.id)
      .map(r => {
        const currentLevel = levelOf(r.skillId);
        const output = getItem(r.outputItemId);
        const inputs: LedgerIngredient[] = r.inputs.map(i => {
          const owned = ownedCount(state, i.itemId);
          return {
            itemId: i.itemId,
            name: getItem(i.itemId).name,
            qtyNeeded: i.qty,
            qtyOwned: owned,
            short: owned < i.qty,
            source: sourceText(i.itemId),
          };
        });
        return {
          id: r.id,
          name: r.name,
          loopId: r.loopId,
          skillId: r.skillId,
          skillName: r.skillName,
          reqLevel: r.reqLevel,
          currentLevel,
          locked: currentLevel < r.reqLevel,
          xp: r.xp,
          output: { itemId: r.outputItemId, name: output.name, qty: r.outputQty },
          inputs,
          // Quality applies to crafted gear only (worn items, not ammo).
          quality: output.slot && output.slot !== "AMMO" ? qualityOdds(r.reqLevel, currentLevel) : null,
          note: typeof r.note === "function" ? r.note(currentLevel) : r.note ?? null,
        };
      })
      .sort((a, b) => a.reqLevel - b.reqLevel || a.name.localeCompare(b.name));

    return { id: def.id, name: def.name, blurb: def.blurb, skills: skillRows, recipes };
  });

  return { loops, ownedIncludesBank: true };
}
