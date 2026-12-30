// Roadmap foundation: a truthful, data-derived crafting ledger.
// It never invents a source location: zones are listed only when a live
// resource spawn or combat drop in that zone can produce the ingredient.
import { CRAFTING_RECIPES, FLETCHING_RECIPES, RESOURCES, COMBAT_NPCS, SKILLS } from "./data/gameConfig";
import { ZONES } from "./data/zones";
import { getItem, ITEMS } from "./data/items";

export const LEDGER_RECIPES = [...CRAFTING_RECIPES, ...FLETCHING_RECIPES];

export interface LedgerIngredient {
  itemId: string;
  itemName: string;
  required: number;
  sourceZones: string[];
  sourceNote: string;
}

export interface LedgerRecipe {
  id: string;
  name: string;
  skillName: string;
  requiredLevel: number;
  xp: number;
  outputName: string;
  outputQty: number;
  ingredients: LedgerIngredient[];
  unlocked: boolean;
  canCraft: boolean;
}

export function sourceZonesForIngredient(itemId: string, seen = new Set<string>()): string[] {
  if (seen.has(itemId)) return [];
  seen.add(itemId);
  const found = new Set<string>();
  for (const zone of Object.values(ZONES)) {
    for (const spawn of zone.entities) {
      const resource = RESOURCES[spawn.entityType];
      if (resource?.rewardedItem === itemId) found.add(zone.name);
      // Flax is a Farming harvest, not a resource-node drop. Its starter
      // seed grows in the existing herb patches, so surface those real zones.
      if (itemId === "flax" && spawn.entityType === "farming_herb_patch") found.add(zone.name);
      const npc = COMBAT_NPCS[spawn.entityType];
      if (npc && (
        npc.alwaysDrops.includes(itemId) ||
        npc.dropTable.some(drop => drop.itemId === itemId)
      )) found.add(zone.name);
    }
  }
  // Also include recipe-input sources, even when the output itself has a
  // direct spawn. Some materials can be gathered and crafted; hiding either
  // path would make the ledger incomplete. Each input gets its own path-local
  // visited set so one alternative recipe cannot suppress another's sources.
  for (const recipe of LEDGER_RECIPES) {
    if (recipe.outputItemId !== itemId) continue;
    for (const input of recipe.inputs) {
      for (const zoneName of sourceZonesForIngredient(input.itemId, new Set(seen))) found.add(zoneName);
    }
  }
  return [...found].sort((a, b) => a.localeCompare(b));
}

export function recipeLedger(
  inventory: Record<string, number>,
  skillLevels: Record<string, number>,
): LedgerRecipe[] {
  return LEDGER_RECIPES.map(recipe => {
    const skillLevel = skillLevels[recipe.skillName.toLowerCase()] ?? 1;
    const ingredients = recipe.inputs.map(input => {
      const sourceZones = sourceZonesForIngredient(input.itemId);
      return {
        itemId: input.itemId,
        itemName: getItem(input.itemId).name,
        required: input.qty,
        sourceZones,
        sourceNote: sourceZones.length ? sourceZones.join(", ") : "No zone source is indexed yet",
      };
    });
    const unlocked = skillLevel >= recipe.reqLevel;
    const canCraft = unlocked && ingredients.every(i => (inventory[i.itemId] ?? 0) >= i.required);
    return {
      id: recipe.id,
      name: recipe.name,
      skillName: recipe.skillName,
      requiredLevel: recipe.reqLevel,
      xp: recipe.xp,
      outputName: getItem(recipe.outputItemId).name,
      outputQty: recipe.outputQty,
      ingredients,
      unlocked,
      canCraft,
    };
  });
}

/** Data-integrity findings used by the roadmap regression test. */
export function auditRecipeLedger(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const recipe of LEDGER_RECIPES) {
    if (ids.has(recipe.id)) errors.push(`Duplicate recipe id: ${recipe.id}`);
    ids.add(recipe.id);
    if (!recipe.id || !recipe.name || !recipe.skillName) errors.push(`Incomplete recipe identity: ${recipe.id}`);
    if (!SKILLS.some(skill => skill.id === recipe.skillName.toLowerCase() || skill.name.toLowerCase() === recipe.skillName.toLowerCase())) errors.push(`Unknown recipe skill: ${recipe.id} (${recipe.skillName})`);
    if (!Number.isInteger(recipe.reqLevel) || recipe.reqLevel < 1 || recipe.reqLevel > 99) errors.push(`Invalid skill requirement: ${recipe.id}`);
    if (!Number.isFinite(recipe.xp) || recipe.xp <= 0) errors.push(`Invalid XP: ${recipe.id}`);
    if (!recipe.inputs.length || recipe.inputs.some(i => !Number.isInteger(i.qty) || i.qty < 1 || !ITEMS[i.itemId])) errors.push(`Invalid ingredients: ${recipe.id}`);
    if (!ITEMS[recipe.outputItemId] || !Number.isInteger(recipe.outputQty) || recipe.outputQty < 1) errors.push(`Invalid output: ${recipe.id}`);
  }
  return errors;
}
