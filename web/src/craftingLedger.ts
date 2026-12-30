// Roadmap foundation: a truthful, data-derived crafting ledger.
// It never invents a source location: zones are listed only when a live
// resource spawn or combat drop in that zone can produce the ingredient.
import { CRAFTING_RECIPES, FLETCHING_RECIPES, RESOURCES, COMBAT_NPCS, SKILLS, HERBLORE_RECIPES, FISHING_SPOTS, COOKING_CONFIG, SMELTING_CONFIG, FURNITURE_RECIPES, BRINDLE_AGILITY_OBSTACLES, SLAYER_BOUNTY_OPTIONS, THIEVING_TARGETS, FIREMAKING_LOGS } from "./data/gameConfig";
import { ZONES } from "./data/zones";
import { getItem, ITEMS } from "./data/items";
import { BOSS_CODEX } from "./data/bossCodex";
import { NEW_SKILLS, SKILL_GUIDE } from "./characterStats";

export const LEDGER_RECIPES = [...CRAFTING_RECIPES, ...FLETCHING_RECIPES];

export const LEDGER_SKILLS = [...SKILLS, ...NEW_SKILLS];

export function auditSkillLedger(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const skill of LEDGER_SKILLS) {
    if (!skill.id || !skill.name || !skill.iconEmoji) errors.push(`Incomplete skill definition: ${skill.id}`);
    if (ids.has(skill.id)) errors.push(`Duplicate skill id: ${skill.id}`);
    ids.add(skill.id);
    const guide = SKILL_GUIDE[skill.id];
    if (!guide || !guide.includes("Train:") || !guide.includes("Benefit:")) {
      errors.push(`Missing training/benefit guide: ${skill.id}`);
    }
  }
  if (LEDGER_SKILLS.length !== 27) errors.push(`Expected 27 existing skills, found ${LEDGER_SKILLS.length}`);
  return errors;
}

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

export interface RecipeEconomyRow {
  recipeId: string;
  skillName: string;
  inputValue: number;
  outputValue: number;
  valueDelta: number;
  valueMultiple: number;
}

/**
 * A transparent baseline using the existing item.value field. This is a
 * reference-price comparison, not a claim about live player-market prices.
 * It helps identify recipes that deserve a closer vendor/economy review.
 */
export function recipeEconomyLedger(): RecipeEconomyRow[] {
  return LEDGER_RECIPES.map(recipe => {
    const inputValue = recipe.inputs.reduce((sum, input) =>
      sum + getItem(input.itemId).value * input.qty, 0);
    const outputValue = getItem(recipe.outputItemId).value * recipe.outputQty;
    return {
      recipeId: recipe.id,
      skillName: recipe.skillName,
      inputValue,
      outputValue,
      valueDelta: outputValue - inputValue,
      valueMultiple: inputValue > 0 ? outputValue / inputValue : 0,
    };
  });
}

/** Checks the existing reference-value economy for malformed or suspicious data. */
export function auditEconomyCatalogs(): string[] {
  const errors: string[] = [];
  for (const item of Object.values(ITEMS)) {
    if (!Number.isFinite(item.value) || item.value < 0) {
      errors.push(`Invalid reference value: ${item.id}`);
    }
  }
  for (const row of recipeEconomyLedger()) {
    if (![row.inputValue, row.outputValue, row.valueDelta, row.valueMultiple].every(Number.isFinite)) {
      errors.push(`Non-finite recipe economy row: ${row.recipeId}`);
    }
    if (row.inputValue <= 0 || row.outputValue < 0) {
      errors.push(`Invalid recipe reference value: ${row.recipeId}`);
    }
  }
  return errors;
}

/**
 * Audits the currently implemented starter melee and plate-armor ladders.
 * This is intentionally a guard, not a rebalance: shipped values remain
 * untouched and missing tiers are reported as roadmap gaps rather than
 * silently filled with invented equipment.
 */
export function auditGearProgression(): string[] {
  const errors: string[] = [];
  const equipment = Object.values(ITEMS).filter(item => !!item.slot);
  for (const item of equipment) {
    if (!Number.isInteger(item.levelRequirement ?? 1) || (item.levelRequirement ?? 1) < 1 || (item.levelRequirement ?? 1) > 99) {
      errors.push(`Invalid equipment level requirement: ${item.id}`);
    }
    if (item.skillRequirement && !SKILLS.some(skill =>
      skill.id === item.skillRequirement!.toLowerCase() || skill.name.toLowerCase() === item.skillRequirement!.toLowerCase()
    )) errors.push(`Unknown equipment skill requirement: ${item.id} (${item.skillRequirement})`);
    if (item.attackSpeedTicks !== undefined && (!Number.isInteger(item.attackSpeedTicks) || item.attackSpeedTicks < 1)) {
      errors.push(`Invalid equipment attack speed: ${item.id}`);
    }
    if (item.specialAttackCost !== undefined && (!Number.isFinite(item.specialAttackCost) || item.specialAttackCost < 0 || item.specialAttackCost > 100)) {
      errors.push(`Invalid special attack cost: ${item.id}`);
    }
    if (item.specialAttackCost !== undefined && (!item.specialAttackName || !item.specialAttackDescription)) {
      errors.push(`Incomplete special attack metadata: ${item.id}`);
    }
    for (const [stat, value] of Object.entries({
      attackBonus: item.attackBonus ?? 0,
      strengthBonus: item.strengthBonus ?? 0,
      defenceBonus: item.defenceBonus ?? 0,
      attackSlash: item.attackSlash ?? 0,
      attackStab: item.attackStab ?? 0,
      attackCrush: item.attackCrush ?? 0,
      attackRanged: item.attackRanged ?? 0,
      attackMagic: item.attackMagic ?? 0,
      defenceMelee: item.defenceMelee ?? 0,
      defenceRanged: item.defenceRanged ?? 0,
      defenceMagic: item.defenceMagic ?? 0,
    })) {
      if (!Number.isFinite(value) || value < 0) errors.push(`Invalid ${stat} on equipment: ${item.id}`);
    }
  }
  const ladders = [
    { label: "scimitar slash", ids: ["bronze_scimitar", "iron_scimitar", "steel_scimitar"], stat: "attackSlash" as const },
    { label: "scimitar strength", ids: ["bronze_scimitar", "iron_scimitar", "steel_scimitar"], stat: "strengthBonus" as const },
    // The existing body ladder is a genuine, data-backed progression from
    // starter bronze through steel, Cindersteel, rune and relic armour.
    { label: "platebody defence", ids: ["bronze_platebody", "iron_platebody", "steel_platebody", "dragon_platebody", "rune_platebody", "third_age_platebody"], stat: "defenceBonus" as const },
  ];
  for (const ladder of ladders) {
    const values = ladder.ids.map(id => getItem(id)[ladder.stat] ?? 0);
    if (ladder.ids.some(id => !ITEMS[id])) {
      errors.push(`Incomplete implemented gear ladder: ${ladder.label}`);
      continue;
    }
    for (let i = 1; i < values.length; i++) {
      if (values[i] <= values[i - 1]) errors.push(`Non-increasing ${ladder.label} ladder: ${ladder.ids[i - 1]} -> ${ladder.ids[i]}`);
    }
    const levels = ladder.ids.map(id => getItem(id).levelRequirement ?? 1);
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] < levels[i - 1]) errors.push(`Decreasing unlock level in ${ladder.label} ladder: ${ladder.ids[i - 1]} -> ${ladder.ids[i]}`);
    }
  }
  return errors;
}

export const IMPLEMENTED_GEAR_LADDERS = [
  { slot: "WEAPON", label: "Melee scimitars", tiers: ["bronze_scimitar", "iron_scimitar", "steel_scimitar"] },
  { slot: "BODY", label: "Platebody armour", tiers: ["bronze_platebody", "iron_platebody", "steel_platebody", "dragon_platebody", "rune_platebody", "third_age_platebody"] },
] as const;

/**
 * Audits the implemented early-to-midgame boss teaching ladder. Late-game
 * raid and wilderness bosses remain separate encounters, not forced into this
 * starter progression sequence.
 */
export const IMPLEMENTED_BOSS_LADDER = [
  "boss_snagtooth",
  "boss_malakor",
  "boss_grimjaw",
  "boss_elvarg",
  "boss_tztok_jad",
] as const;

export function auditBossProgression(): string[] {
  const errors: string[] = [];
  const bosses = IMPLEMENTED_BOSS_LADDER.map(id => COMBAT_NPCS[id]);
  for (let i = 0; i < IMPLEMENTED_BOSS_LADDER.length; i++) {
    const id = IMPLEMENTED_BOSS_LADDER[i];
    const boss = bosses[i];
    if (!boss || !boss.isBoss) {
      errors.push(`Missing boss progression entry: ${id}`);
      continue;
    }
    if (!Number.isInteger(boss.combatLevel) || boss.combatLevel < 1
      || !Number.isInteger(boss.hp) || boss.hp < 1
      || !Number.isInteger(boss.maxHit) || boss.maxHit < 0) {
      errors.push(`Invalid boss combat profile: ${id}`);
    }
    if (i > 0 && bosses[i - 1]) {
      const previous = bosses[i - 1];
      if (boss.combatLevel <= previous.combatLevel || boss.hp <= previous.hp || boss.maxHit <= previous.maxHit) {
        errors.push(`Non-increasing starter boss difficulty: ${IMPLEMENTED_BOSS_LADDER[i - 1]} -> ${id}`);
      }
    }
  }
  return errors;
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


/**
 * Audits the other production systems that already exist in game data.
 * This deliberately validates existing catalogs only; it does not pretend
 * that every skill has a complete recipe catalogue yet.
 */
export function auditProductionCatalogs(): string[] {
  const errors: string[] = [];
  const hasItem = (id: string) => Boolean(ITEMS[id]);
  const hasSkill = (name: string) => SKILLS.some(skill =>
    skill.id === name.toLowerCase() || skill.name.toLowerCase() === name.toLowerCase()
  );
  const validLevel = (level: number) => Number.isInteger(level) && level >= 1 && level <= 99;
  const validXp = (xp: number) => Number.isFinite(xp) && xp > 0;

  for (const log of FIREMAKING_LOGS) {
    if (!hasItem(log.itemId)) errors.push(`Unknown Firemaking log: ${log.itemId}`);
    if (!validLevel(log.levelReq) || !validXp(log.xp)) errors.push(`Invalid Firemaking progression: ${log.itemId}`);
  }

  for (const [id, resource] of Object.entries(RESOURCES)) {
    if (!hasSkill(resource.skillName)) errors.push(`Unknown resource skill: ${id} (${resource.skillName})`);
    if (!validLevel(resource.requiredLevel)) errors.push(`Invalid resource level: ${id}`);
    if (!validXp(resource.xpAwarded)) errors.push(`Invalid resource XP: ${id}`);
    if (!hasItem(resource.rewardedItem)) errors.push(`Unknown resource reward: ${id} (${resource.rewardedItem})`);
  }

  for (const [id, spot] of Object.entries(FISHING_SPOTS)) {
    if (!hasSkill(spot.skillName)) errors.push(`Unknown fishing skill: ${id} (${spot.skillName})`);
    if (!hasItem(spot.toolRequired)) errors.push(`Unknown fishing tool: ${id} (${spot.toolRequired})`);
    if (!validLevel(spot.requiredLevel)) errors.push(`Invalid fishing level: ${id}`);
    if (!spot.catches.length) errors.push(`Fishing spot has no catches: ${id}`);
    for (const catchEntry of spot.catches) {
      if (!hasItem(catchEntry.itemId)) errors.push(`Unknown fishing catch: ${id} (${catchEntry.itemId})`);
      if (!validLevel(catchEntry.level) || !validXp(catchEntry.xp)) errors.push(`Invalid fishing catch progression: ${id} (${catchEntry.itemId})`);
      if (!Number.isFinite(catchEntry.chance) || catchEntry.chance < 0 || catchEntry.chance > 1) errors.push(`Invalid fishing catch chance: ${id} (${catchEntry.itemId})`);
    }
  }

  for (const [id, recipe] of Object.entries(COOKING_CONFIG)) {
    if (recipe.rawId !== id) errors.push(`Cooking key/raw item mismatch: ${id}`);
    for (const itemId of [recipe.rawId, recipe.cookedId, recipe.burntId]) {
      if (!hasItem(itemId)) errors.push(`Unknown cooking item: ${id} (${itemId})`);
    }
    if (!validLevel(recipe.requiredLevel) || !validXp(recipe.xp)) errors.push(`Invalid cooking progression: ${id}`);
    if (!Number.isFinite(recipe.burnChance) || recipe.burnChance < 0 || recipe.burnChance > 1) errors.push(`Invalid cooking burn chance: ${id}`);
  }

  for (const recipe of SMELTING_CONFIG) {
    if (!hasItem(recipe.barId)) errors.push(`Unknown smelting output: ${recipe.barId}`);
    if (!validLevel(recipe.requiredLevel) || !validXp(recipe.xp)) errors.push(`Invalid smelting progression: ${recipe.barId}`);
    if (!recipe.ores.length || recipe.ores.some(ore => !hasItem(ore.itemId) || !Number.isInteger(ore.qty) || ore.qty < 1)) {
      errors.push(`Invalid smelting inputs: ${recipe.barId}`);
    }
  }

  for (const recipe of HERBLORE_RECIPES) {
    for (const itemId of [recipe.herbId, recipe.resultId, ...(recipe.secondaryId ? [recipe.secondaryId] : [])]) {
      if (!hasItem(itemId)) errors.push(`Unknown Herblore item: ${recipe.id} (${itemId})`);
    }
    if (!validLevel(recipe.levelReq) || !validXp(recipe.xp)) errors.push(`Invalid Herblore progression: ${recipe.id}`);
  }

  for (const recipe of FURNITURE_RECIPES) {
    if (!validLevel(recipe.levelReq) || !validXp(recipe.xp)) errors.push(`Invalid Construction progression: ${recipe.id}`);
    if (!recipe.materials.length || recipe.materials.some(material => !hasItem(material.itemId) || !Number.isInteger(material.qty) || material.qty < 1)) {
      errors.push(`Invalid Construction materials: ${recipe.id}`);
    }
  }

  for (const boss of BOSS_CODEX) {
    const npc = COMBAT_NPCS[boss.id];
    if (!npc) {
      errors.push(`Boss Codex entry has no combat/drop definition: ${boss.id}`);
      continue;
    }
    for (const itemId of npc.alwaysDrops) {
      if (!hasItem(itemId)) errors.push(`Unknown guaranteed boss drop: ${boss.id} (${itemId})`);
    }
    for (const drop of npc.dropTable) {
      if (!hasItem(drop.itemId)) errors.push(`Unknown boss drop: ${boss.id} (${drop.itemId})`);
      if (!Number.isInteger(drop.qtyMin) || !Number.isInteger(drop.qtyMax) || drop.qtyMin < 1 || drop.qtyMax < drop.qtyMin) {
        errors.push(`Invalid boss drop quantity: ${boss.id} (${drop.itemId})`);
      }
      if (!Number.isFinite(drop.chance) || drop.chance < 0 || drop.chance > 1) {
        errors.push(`Invalid boss drop chance: ${boss.id} (${drop.itemId})`);
      }
    }
  }

  return errors;
}


export interface SkillUnlockHint {
  level: number;
  label: string;
}

/**
 * Returns the nearest real, data-backed unlock above the current level.
 * If no catalogued unlock exists for a skill, show its next mastery
 * milestone rather than fabricating a recipe or training location.
 */
export function nextSkillUnlockFor(skillId: string, currentLevel: number): SkillUnlockHint {
  const candidates: SkillUnlockHint[] = [];
  const add = (level: number, label: string) => {
    if (Number.isInteger(level) && level > currentLevel && level <= 99) {
      candidates.push({ level, label });
    }
  };
  const zonesForSpawnType = (entityType: string) =>
    Object.values(ZONES)
      .filter(zone => zone.entities.some(spawn => spawn.entityType === entityType))
      .map(zone => zone.name)
      .sort((a, b) => a.localeCompare(b));

  for (const [entityType, resource] of Object.entries(RESOURCES)) {
    if (resource.skillName.toLowerCase() !== skillId.toLowerCase()) continue;
    const zones = zonesForSpawnType(entityType);
    const location = zones.length ? zones.join(", ") : "zone not indexed";
    add(resource.requiredLevel, `${resource.actionName} ${getItem(resource.rewardedItem).name} — ${location}`);
  }

  for (const spot of Object.values(FISHING_SPOTS)) {
    if (spot.skillName.toLowerCase() !== skillId.toLowerCase()) continue;
    const zones = zonesForSpawnType(spot.id);
    for (const catchEntry of spot.catches) {
      const location = zones.length ? zones.join(", ") : "fishing spot";
      add(catchEntry.level, `Catch ${getItem(catchEntry.itemId).name} — ${location}`);
    }
  }

  for (const recipe of LEDGER_RECIPES) {
    if (recipe.skillName.toLowerCase() === skillId.toLowerCase()) {
      add(recipe.reqLevel, `Craft ${recipe.name} at the Artisan Workshop`);
    }
  }
  if (skillId.toLowerCase() === "herblore") {
    for (const recipe of HERBLORE_RECIPES) add(recipe.levelReq, `Make ${recipe.name} at the Herbalism Lab`);
  }
  if (skillId.toLowerCase() === "cooking") {
    for (const recipe of Object.values(COOKING_CONFIG)) {
      add(recipe.requiredLevel, `Cook ${getItem(recipe.cookedId).name} at a range`);
    }
  }
  if (skillId.toLowerCase() === "smithing") {
    for (const recipe of SMELTING_CONFIG) add(recipe.requiredLevel, `Smelt ${getItem(recipe.barId).name} at a furnace`);
  }
  if (skillId.toLowerCase() === "construction") {
    for (const recipe of FURNITURE_RECIPES) add(recipe.levelReq, `Build ${recipe.name} in your cottage`);
  }
  if (skillId.toLowerCase() === "agility") {
    for (const obstacle of BRINDLE_AGILITY_OBSTACLES) add(obstacle.levelReq, `Rooftop course: ${obstacle.name}`);
  }
  if (skillId.toLowerCase() === "slayer") {
    for (const task of SLAYER_BOUNTY_OPTIONS) add(task.minLevel, `Beastwarden task: ${task.monsterName}`);
  }
  if (skillId.toLowerCase() === "thieving") {
    for (const target of THIEVING_TARGETS) add(target.reqLevel, `Pickpocket ${target.name}`);
  }
  if (skillId.toLowerCase() === "firemaking") {
    for (const log of FIREMAKING_LOGS) add(log.levelReq, `Burn ${getItem(log.itemId).name} with a tinderbox`);
  }
  if (skillId.toLowerCase() === "farming") {
    for (const item of Object.values(ITEMS)) {
      if (item.isSeed && item.levelRequirement) add(item.levelRequirement, `Plant ${item.name} in a herb patch`);
    }
  }
  for (const item of Object.values(ITEMS)) {
    if (item.skillRequirement?.toLowerCase() === skillId.toLowerCase() && item.levelRequirement) {
      add(item.levelRequirement, `Equip ${item.name}`);
    }
  }

  candidates.sort((a, b) => a.level - b.level || a.label.localeCompare(b.label));
  if (candidates.length) return candidates[0];
  for (const milestone of [50, 75, 99]) {
    if (milestone > currentLevel) return { level: milestone, label: milestone === 99 ? "Level 99 skill capstone" : `Level ${milestone} mastery milestone` };
  }
  return { level: 99, label: "Skill cap reached" };
}
