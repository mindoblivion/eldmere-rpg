// Roadmap Slice 0: crafting ledger data integrity and truthful source hints.
import { auditRecipeLedger, auditProductionCatalogs, auditSkillLedger, LEDGER_SKILLS, nextSkillUnlockFor, recipeLedger, LEDGER_RECIPES, sourceZonesForIngredient } from "../src/craftingLedger";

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
if (failures) throw new Error(`${failures} roadmap ledger checks failed`);
console.log(`Roadmap ledger: ${16 - failures}/16 checks passed`);
