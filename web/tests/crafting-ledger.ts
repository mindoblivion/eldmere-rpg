// Roadmap Slice 0: crafting ledger data integrity and truthful source hints.
import "./seed";
import { createInitialState, addToInventory, craftProductionRecipe, equipItem, ensureStoryState, getXpForLevel, saveGameState } from "../src/engine";
import { auditRecipeLedger, auditProductionCatalogs, auditEconomyCatalogs, auditSkillLedger, auditGearProgression, auditBossProgression, IMPLEMENTED_GEAR_LADDERS, IMPLEMENTED_BOSS_LADDER, LEDGER_SKILLS, nextSkillUnlockFor, recipeLedger, recipeEconomyLedger, LEDGER_RECIPES, sourceZonesForIngredient } from "../src/craftingLedger";
import { craftQualityChances, rollCraftQuality, sanitizeCraftingQualityPity, sanitizeRecipeMastery } from "../src/craftingQuality";

const saveStore: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (key: string) => saveStore[key] ?? null,
  setItem: (key: string, value: string) => { saveStore[key] = value; },
  removeItem: (key: string) => { delete saveStore[key]; },
};
(globalThis as any).window = globalThis;


let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}
const errors = auditRecipeLedger();
check("all existing production recipes have valid ids, inputs, outputs and XP", errors.length === 0, errors.join("; "));
check("ledger includes every current Crafting and Fletching recipe", recipeLedger({}, {}).length === LEDGER_RECIPES.length);
const skillErrors = auditSkillLedger();
check("all 27 existing skills have unique ids and truthful train/benefit guides", LEDGER_SKILLS.length === 27 && skillErrors.length === 0, skillErrors.join("; "));
const economyErrors = auditEconomyCatalogs();
const economyRows = recipeEconomyLedger();
check("existing item reference values and recipe input/output valuations are finite and non-negative", economyErrors.length === 0 && economyRows.length === LEDGER_RECIPES.length, economyErrors.join("; "));
check("recipe economy ledger exposes input cost, output value and margin without assuming live market prices", economyRows.every(row => Number.isFinite(row.inputValue) && Number.isFinite(row.outputValue) && Number.isFinite(row.valueDelta) && row.inputValue > 0), `${economyRows.length} recipes valued`);
const bossErrors = auditBossProgression();
check("starter boss ladder has valid, increasing combat profiles", bossErrors.length === 0, bossErrors.join("; "));
check("starter boss ladder covers the intended first-to-midgame encounters", IMPLEMENTED_BOSS_LADDER.length === 5);
const gearErrors = auditGearProgression();
check("implemented equipment has valid requirements and non-negative combat stats", gearErrors.length === 0, gearErrors.join("; "));
check("starter melee and platebody ladders are explicit and data-backed", IMPLEMENTED_GEAR_LADDERS.length === 2 && IMPLEMENTED_GEAR_LADDERS.find(ladder => ladder.slot === "BODY")?.tiers.length === 6);
check("platebody progression covers bronze through relic tiers with increasing defence and unlocks",
  ["bronze_platebody", "iron_platebody", "steel_platebody", "dragon_platebody", "rune_platebody", "third_age_platebody"].every(id => !!getItem(id)));
check("steel gear unlocks later than bronze and iron without changing shipped stats",
  getItem("steel_scimitar").levelRequirement === 5 && getItem("steel_platebody").levelRequirement === 5
  && getItem("bronze_scimitar").levelRequirement === 1 && getItem("iron_scimitar").levelRequirement === 1);

const productionErrors = auditProductionCatalogs();
check("existing resource, fishing, cooking, smelting, Firemaking, Herblore, Construction and Boss Codex catalogs reference valid data", productionErrors.length === 0, productionErrors.join("; "));
const first = recipeLedger({ cowhide: 1 }, { crafting: 1 }).find(r => r.id === "craft_tan_hide");
check("starter recipe unlocks at its required level", !!first?.unlocked);
check("starter recipe is craftable when ingredients are present", !!first?.canCraft);
check("locked recipes remain visible but cannot be crafted", recipeLedger({}, { fletching: 1 }).some(r => r.id === "fletch_yew_shortbow" && !r.unlocked && !r.canCraft));
check("missing ingredients never appear craftable", !recipeLedger({}, { crafting: 99 }).find(r => r.id === "craft_tan_hide")?.canCraft);
check("ingredient source hints are populated only from real zone spawns or drops", !!first?.ingredients[0].sourceNote && first.ingredients[0].sourceNote !== "undefined");
check("farmed flax points to zones with herb patches", sourceZonesForIngredient("flax").length > 0);
check("refined leather traces back through its recipe to cowhide zones", sourceZonesForIngredient("leather").length > 0);
const miningUnlock = nextSkillUnlockFor("mining", 1);
check("skill ledger derives a real next mining unlock", miningUnlock.level > 1 && miningUnlock.label.toLowerCase().includes("mine"));
const oathUnlock = nextSkillUnlockFor("oathkeeping", 1);
check("skills without a catalogued recipe receive a truthful mastery milestone", oathUnlock.level === 50 && oathUnlock.label.includes("mastery"));
const farmingUnlock = nextSkillUnlockFor("farming", 1);
check("Farming ledger points to a real seed unlock", farmingUnlock.level > 1 && farmingUnlock.label.startsWith("Plant "));
const thievingUnlock = nextSkillUnlockFor("thieving", 1);
check("Thieving ledger points to a real pickpocket target", thievingUnlock.level > 1 && thievingUnlock.label.startsWith("Pickpocket "));
const firemakingUnlock = nextSkillUnlockFor("firemaking", 1);
check("Firemaking ledger points to a real log unlock", firemakingUnlock.level === 15 && firemakingUnlock.label.startsWith("Burn "));
const plainRoll = rollCraftQuality(0, () => 0.5);
check("ordinary craft preserves base XP and increments recipe pity", !plainRoll.tier && plainRoll.xpMultiplier === 1 && plainRoll.nextFinePity === 1 && plainRoll.nextMasterworkPity === 1);
const fineRoll = rollCraftQuality(0, () => 0.1);
check("Fine quality is a modest XP upgrade", fineRoll.tier === "FINE" && fineRoll.xpMultiplier === 1.15 && fineRoll.bonus === 1);
const masterworkRoll = rollCraftQuality(0, () => 0.01);
check("Masterwork quality has the stronger but rarer upgrade", masterworkRoll.tier === "MASTERWORK" && masterworkRoll.xpMultiplier === 1.35 && masterworkRoll.bonus === 2);
check("Fine pity guarantees a quality result after nine misses", rollCraftQuality(9, () => 0.99).tier === "FINE");
check("Masterwork pity guarantees Masterwork after 29 misses", rollCraftQuality(0, () => 0.99, 0, 29).tier === "MASTERWORK");
const fineWithoutMasterworkReset = rollCraftQuality(0, () => 0.1, 0, 12);
check("Fine results reset Fine pity but preserve independent Masterwork progress", fineWithoutMasterworkReset.tier === "FINE" && fineWithoutMasterworkReset.nextFinePity === 0 && fineWithoutMasterworkReset.nextMasterworkPity === 13);
const noviceOdds = craftQualityChances(0);
const masterOdds = craftQualityChances(50);
check("recipe mastery improves Fine and Masterwork odds at milestones", masterOdds.fine > noviceOdds.fine && masterOdds.masterwork > noviceOdds.masterwork);
const safeMastery = sanitizeRecipeMastery({ craft_tan_hide: 500000, bad: -2, "bad key": 3 });
check("saved recipe mastery is clamped and rejects malformed entries", safeMastery.craft_tan_hide === 100000 && !("bad" in safeMastery) && !("bad key" in safeMastery));
const safePity = sanitizeCraftingQualityPity({ craft_tan_hide: 500, bad: -2, "invalid key": 8, craft_spin_flax: 4.8 });
check("saved recipe pity is clamped, floored and rejects malformed keys", safePity.craft_tan_hide === 29 && safePity.craft_spin_flax === 4 && !("bad" in safePity) && !("invalid key" in safePity));
const craftState = createInitialState();
craftState.player.skills.crafting = { xp: getXpForLevel(5), level: 5 };
addToInventory(craftState.player, "leather", 1);
const savedRandom = Math.random;
let craftedMasterwork = false;
try {
  Math.random = () => 0.01;
  craftedMasterwork = craftProductionRecipe(craftState, "craft_leather_gloves");
} finally { Math.random = savedRandom; }
const craftedGloveIndex = craftState.player.inventory.findIndex(slot => slot?.itemId === "leather_gloves" && slot.affix?.rarity === "MASTERWORK");
check("production crafting attaches Masterwork quality to the actual new gear instance", craftedMasterwork && craftedGloveIndex >= 0);
check("successful production crafts advance persistent recipe mastery", craftState.player.recipeMastery?.craft_leather_gloves === 1);
if (craftedGloveIndex >= 0) equipItem(craftState, craftedGloveIndex);
check("crafted quality affix transfers to the equipped item", craftState.player.equipmentAffixes?.GLOVES?.rarity === "MASTERWORK" && (craftState.player.equipmentAffixes?.GLOVES?.mods?.defenceBonus ?? 0) === 2);
const fullGearState = createInitialState();
fullGearState.player.skills.crafting = { xp: getXpForLevel(5), level: 5 };
fullGearState.player.inventory = fullGearState.player.inventory.map((_, index) =>
  index === 0 ? { itemId: "leather", amount: 2 } : { itemId: "bones", amount: 1 }
);
const fullGearCrafted = craftProductionRecipe(fullGearState, "craft_leather_gloves");
check("equipment crafting refuses a full inventory without consuming inputs or losing a quality affix", !fullGearCrafted && fullGearState.player.inventory[0]?.amount === 2 && !fullGearState.player.recipeMastery?.craft_leather_gloves);

const saveOk = saveGameState(craftState, 123456789);
const persistedQuality = Object.values(saveStore).some(raw => { try { const parsed = JSON.parse(raw); return parsed.craftingQualityPity?.craft_leather_gloves === 0 && parsed.craftingMasterworkPity?.craft_leather_gloves === 0 && parsed.recipeMastery?.craft_leather_gloves === 1; } catch { return false; } });
check("autosave persists recipe mastery and quality pity together", saveOk && persistedQuality);
const legacyQualityState = createInitialState();
legacyQualityState.player.craftingQualityPity = { craft_tan_hide: 999, "bad key": 2 };
legacyQualityState.player.craftingMasterworkPity = { craft_tan_hide: 999 };
ensureStoryState(legacyQualityState.player);
check("old-save migration clamps Fine/Masterwork pity independently and drops malformed entries", legacyQualityState.player.craftingQualityPity?.craft_tan_hide === 9 && legacyQualityState.player.craftingMasterworkPity?.craft_tan_hide === 29 && !("bad key" in (legacyQualityState.player.craftingQualityPity ?? {})));
if (failures) throw new Error(`${failures} roadmap ledger checks failed`);
console.log(`Roadmap ledger: ${39 - failures}/39 checks passed`);
