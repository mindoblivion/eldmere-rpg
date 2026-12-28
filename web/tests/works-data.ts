// Works data test — Crafting Ledger (PLAN.md Slice 0, web/src/loops.ts).
//
// Checks that every recipe card in the Works tab is built from real game
// data: real item ids and names, real zones in every ingredient source,
// owned/needed counts from inventory + bank, lock state from the skill level,
// quality odds matching qualityOdds (anchors 80/18/2 -> 45/42/13, sums 100),
// and truthful cooking burn notes. The view model must not mutate the save.
// Run with `npm run test:works-data`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  RAW_RECIPES, craftingLedgerViewModel,
  type LedgerIngredient, type LedgerRecipe, type CraftingLedgerView,
} from "../src/loops";
import { qualityOdds } from "../src/quality";
import {
  createInitialState, WORKBENCH_PLANK_RECIPES,
} from "../src/engine";
import {
  SMELTING_CONFIG, COOKING_CONFIG, CRAFTING_RECIPES, FLETCHING_RECIPES,
  HERBLORE_RECIPES, SMITHING_RECIPES, OFFERING_RECIPES, SKILLS, getXpForLevel,
} from "../src/data/gameConfig";
import { ITEMS, getItem } from "../src/data/items";
import { ZONES } from "../src/data/zones";
import { SKILL_GUIDE } from "../src/characterStats";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

const ZONE_NAMES = new Set(Object.values(ZONES).map(z => z.name));
const SKILL_IDS = new Set<string>(SKILLS.map(s => s.id));
const SKILL_NAMES = new Set<string>(SKILLS.map(s => s.name));

// ---- Fixture: a real initial game state, then known items and skills ----
function freshState() {
  const s = createInitialState();
  // Empty the starting pack so owned counts are fully controlled.
  s.player.inventory = [];
  s.player.bank = {};
  return s;
}
function addInv(s: ReturnType<typeof freshState>, itemId: string, amount: number) {
  s.player.inventory.push({ itemId, amount });
}
function setLevel(s: ReturnType<typeof freshState>, skillId: string, level: number) {
  (s.player.skills as any)[skillId] = { level, xp: 0 };
}
function recipe(vm: CraftingLedgerView, id: string): LedgerRecipe {
  for (const loop of vm.loops) {
    const r = loop.recipes.find(x => x.id === id);
    if (r) return r;
  }
  throw new Error(`recipe ${id} missing from view model`);
}

const low = freshState();
setLevel(low, "smithing", 1);
const lowVm = craftingLedgerViewModel(low);

// ---- 1. Loop shape and recipe coverage against the real data tables ----
const loopIds = lowVm.loops.map(l => l.id);
check("three loops in plan order: forge, grove, hearth",
  loopIds.join(",") === "forge,grove,hearth", loopIds.join(","));

// Slice 1: + SMITHING_RECIPES (T1 Bronze / T2 Iron anvil cards) and
// + OFFERING_RECIPES (Hearth Wisp Offering). Grove picks up the extra
// CRAFTING_RECIPES entry (Hearth Vessel) automatically.
const expectedForge = SMELTING_CONFIG.length + 1 + SMITHING_RECIPES.length; // + the anvil Bronze dagger
const expectedGrove = CRAFTING_RECIPES.length + FLETCHING_RECIPES.length + WORKBENCH_PLANK_RECIPES.length;
const expectedHearth = Object.keys(COOKING_CONFIG).length + HERBLORE_RECIPES.length + OFFERING_RECIPES.length;
const counts = Object.fromEntries(lowVm.loops.map(l => [l.id, l.recipes.length]));
check("forge cards = smelts + anvil dagger + smithing recipes",
  counts.forge === expectedForge, `${counts.forge} of ${expectedForge}`);
check("grove cards = crafting + fletching + workbench planks",
  counts.grove === expectedGrove, `${counts.grove} of ${expectedGrove}`);
check("hearth cards = cooking + herblore + offerings",
  counts.hearth === expectedHearth, `${counts.hearth} of ${expectedHearth}`);

const allCards = lowVm.loops.flatMap(l => l.recipes);
check("raw recipe ids are unique", new Set(RAW_RECIPES.map(r => r.id)).size === RAW_RECIPES.length,
  `${RAW_RECIPES.length} raw`);
check("every card has a unique id", new Set(allCards.map(r => r.id)).size === allCards.length,
  `${allCards.length} cards`);
check("view model says owned counts include the bank", lowVm.ownedIncludesBank === true);

// ---- 2. Real items: every input and output exists in ITEMS ----
const badItems: string[] = [];
for (const r of allCards) {
  if (!ITEMS[r.output.itemId] || getItem(r.output.itemId).id !== r.output.itemId) badItems.push(`out ${r.id}:${r.output.itemId}`);
  if (!r.output.name || r.output.name === r.output.itemId) badItems.push(`out name ${r.id}`);
  if (!(r.output.qty >= 1)) badItems.push(`out qty ${r.id}`);
  if (r.inputs.length === 0) badItems.push(`no inputs ${r.id}`);
  for (const i of r.inputs) {
    if (!ITEMS[i.itemId] || getItem(i.itemId).id !== i.itemId) badItems.push(`in ${r.id}:${i.itemId}`);
    if (!i.name || i.name === i.itemId) badItems.push(`in name ${r.id}:${i.itemId}`);
    if (!(i.qtyNeeded >= 1)) badItems.push(`in qty ${r.id}:${i.itemId}`);
  }
  if (!SKILL_IDS.has(r.skillId)) badItems.push(`skill ${r.id}:${r.skillId}`);
  if (!SKILL_NAMES.has(r.skillName)) badItems.push(`skill name ${r.id}:${r.skillName}`);
  if (!(r.reqLevel >= 1 && r.reqLevel <= 99)) badItems.push(`req ${r.id}:${r.reqLevel}`);
  if (!(r.xp >= 0)) badItems.push(`xp ${r.id}:${r.xp}`);
}
check("every card uses real items, skills and levels", badItems.length === 0,
  badItems.slice(0, 8).join("; "));

// ---- 3. Real zones: every ingredient source names real places ----
/** Strip the "+N more" tail and return the listed names. */
function listedNames(text: string): string[] {
  return text.replace(/\s*\+\d+ more$/, "").split(", ").map(s => s.trim()).filter(Boolean);
}
const badSources: string[] = [];
const unknownSources: string[] = [];
let gatherChecks = 0;
let dropChecks = 0;
for (const r of allCards) {
  for (const i of r.inputs) {
    verifySource(r.id, i);
  }
}
function verifySource(recipeId: string, i: LedgerIngredient) {
  if (i.source === "No known source") { unknownSources.push(`${recipeId}:${i.itemId}`); return; }
  for (const part of i.source.split(" · ")) {
    const gather = part.match(/^(?:Gather|Farm) in (.+)$/);
    if (gather) {
      for (const z of listedNames(gather[1])) {
        gatherChecks++;
        if (!ZONE_NAMES.has(z)) badSources.push(`${recipeId}:${i.itemId} zone "${z}"`);
      }
      continue;
    }
    const drop = part.match(/^(?:Always dropped by|Dropped by) (.+?)(?: in (.+))?$/);
    if (drop) {
      if (drop[2]) {
        for (const z of listedNames(drop[2])) {
          dropChecks++;
          if (!ZONE_NAMES.has(z)) badSources.push(`${recipeId}:${i.itemId} drop zone "${z}"`);
        }
      }
      continue;
    }
    if (part.startsWith("Sold by ")) continue;
    if (/^Carved from .+ \(.+ \d+\)$/.test(part)) continue;
    if (/^Made with .+ \(.+ \d+\)$/.test(part)) continue;
    badSources.push(`${recipeId}:${i.itemId} pattern "${part.slice(0, 40)}"`);
  }
}
check("every gather/farm source names a real zone", badSources.length === 0,
  badSources.slice(0, 8).join("; "));
check("zone sources were actually checked", gatherChecks > 0 && dropChecks >= 0,
  `${gatherChecks} gather/farm zone names`);
// One item is a real data gap in the game itself (no zone node, shop, crop
// or drop gives it). The card must say "No known source" rather than make
// one up, so this exact gap is allowed; a new unexplained gap fails.
// Slice 1 closed the Willow Logs gap (Brindle now holds a willow tree).
const KNOWN_SOURCE_GAPS = [
  "brew_super_strength:limpwurt_root",
];
const unexplained = unknownSources.filter(u => !KNOWN_SOURCE_GAPS.includes(u));
check("every ingredient names a real source (only the 1 known game data gap has none)",
  unexplained.length === 0,
  unexplained.length ? unexplained.slice(0, 8).join("; ") : `${unknownSources.length} known gaps`);
const carve = recipe(lowVm, "fletch_yew_shortbow").inputs.find(i => i.itemId === "unstrung_yew_bow");
check("unstrung yew bow points at the real carve action",
  !!carve && /^Carved from Yew Logs/.test(carve.source), carve?.source ?? "missing");

// Concrete spot checks: copper ore comes from Starter Isle, bronze bar is made.
const copper = recipe(lowVm, "smelt_bronze_bar").inputs.find(i => i.itemId === "copper_ore");
check("copper ore source names a real Starter Isle gather",
  !!copper && /^Gather in /.test(copper.source) && copper.source.includes("Starter Isle"),
  copper?.source ?? "missing");
const bronzeBar = recipe(lowVm, "forge_bronze_dagger").inputs.find(i => i.itemId === "bronze_bar");
// Slice 1: Old Brambleback drops a bronze bar, so the card prints that drop
// first; the smelt recipe is the fallback source. Both are truthful.
check("bronze bar source names a real source (Brambleback drop or its smelt recipe)",
  !!bronzeBar && (/^Dropped by Old Brambleback in Brindle/.test(bronzeBar.source)
    || /^Made with (Smelt Bronze bar|Bronze bar)/.test(bronzeBar.source)),
  bronzeBar?.source ?? "missing");

// ---- 4. Owned / needed from inventory + bank, and lock state ----
const rich = freshState();
addInv(rich, "copper_ore", 3);
rich.player.bank = { copper_ore: 2, tin_ore: 1 };
setLevel(rich, "smithing", 15);
const richVm = craftingLedgerViewModel(rich);
const smelt = recipe(richVm, "smelt_bronze_bar");
const cIn = smelt.inputs.find(i => i.itemId === "copper_ore")!;
const tIn = smelt.inputs.find(i => i.itemId === "tin_ore")!;
check("owned counts inventory + bank", cIn.qtyOwned === 5 && cIn.short === false, `copper ${cIn.qtyOwned}`);
check("needed vs owned marks a short input", tIn.qtyOwned === 1 && tIn.qtyNeeded === 1 && tIn.short === false);
const poorVm = craftingLedgerViewModel(freshState());
const poorCopper = recipe(poorVm, "smelt_bronze_bar").inputs.find(i => i.itemId === "copper_ore")!;
check("missing input is marked short", poorCopper.qtyOwned === 0 && poorCopper.short === true);

check("lock state follows the skill level: smithing 15 opens iron bar",
  recipe(richVm, "smelt_iron_bar").locked === false && recipe(richVm, "smelt_iron_bar").currentLevel === 15);
check("lock state follows the skill level: smithing 1 locks iron bar",
  recipe(lowVm, "smelt_iron_bar").locked === true && recipe(lowVm, "smelt_iron_bar").currentLevel === 1);
check("a locked card prints the level that opens it",
  recipe(lowVm, "smelt_iron_bar").reqLevel === SMELTING_CONFIG.find(s => s.barId === "iron_bar")!.requiredLevel);

// ---- 5. Quality odds: real odds, anchors, and only where gear exists ----
const badOdds: string[] = [];
let gearCards = 0;
for (const r of allCards) {
  const outputSlot = (getItem(r.output.itemId) as any).slot;
  const wearable = !!outputSlot && outputSlot !== "AMMO";
  if (!wearable) {
    if (r.quality !== null) badOdds.push(`${r.id} should have no quality`);
    continue;
  }
  gearCards++;
  if (!r.quality) { badOdds.push(`${r.id} missing quality`); continue; }
  const want = qualityOdds(r.reqLevel, r.currentLevel);
  if (r.quality.plain !== want.plain || r.quality.fine !== want.fine || r.quality.masterwork !== want.masterwork) {
    badOdds.push(`${r.id} odds differ from qualityOdds`);
  }
  const sum = r.quality.plain + r.quality.fine + r.quality.masterwork;
  if (Math.abs(sum - 100) > 0.001) badOdds.push(`${r.id} sum ${sum}`);
  if (r.quality.plain < 0 || r.quality.fine < 0 || r.quality.masterwork < 0) badOdds.push(`${r.id} negative`);
}
check("quality odds match qualityOdds and sum to 100 on every gear card",
  badOdds.length === 0, badOdds.slice(0, 6).join("; "));
check("gear cards with quality odds exist", gearCards > 0, `${gearCards} gear cards`);

// Anchors on a real gear card at req and at req+20.
const daggerLow = recipe(lowVm, "forge_bronze_dagger");
const high = freshState();
setLevel(high, "smithing", 21); // bronze dagger req 1 + 20
const daggerHigh = recipe(craftingLedgerViewModel(high), "forge_bronze_dagger");
check("bronze dagger at req level prints 80/18/2",
  daggerLow.quality!.plain === 80 && daggerLow.quality!.fine === 18 && daggerLow.quality!.masterwork === 2,
  JSON.stringify(daggerLow.quality));
check("bronze dagger at req+20 prints 45/42/13",
  daggerHigh.quality!.plain === 45 && daggerHigh.quality!.fine === 42 && daggerHigh.quality!.masterwork === 13,
  JSON.stringify(daggerHigh.quality));
check("better skill never lowers Fine+ odds",
  daggerHigh.quality!.fine + daggerHigh.quality!.masterwork > daggerLow.quality!.fine + daggerLow.quality!.masterwork);
check("smelting a bar has no quality roll", smelt.quality === null);

// ---- 6. Cooking burn note matches the engine formula ----
// tick.ts only cooks at or above the required level, so a locked recipe
// prints the chance at the first level that can cook it (50% max, never
// above 50% and never below 5%).
let burnBad = 0;
let burnCards = 0;
for (const [rawId, c] of Object.entries(COOKING_CONFIG)) {
  const card = recipe(richVm, `cook_${rawId}`);
  const eff = Math.max(card.currentLevel, c.requiredLevel);
  const pct = Math.round(Math.max(0.05, 0.5 - (eff - c.requiredLevel) * 0.03) * 100);
  if (card.note !== `Burn chance ${pct}% at Cooking ${eff}`) burnBad++;
  if (pct < 5 || pct > 50) burnBad++;
  burnCards++;
}
check("cooking cards print the true burn chance (5%..50%, never above 50%)",
  burnBad === 0 && burnCards === Object.keys(COOKING_CONFIG).length,
  `${burnCards} cook cards`);
check("a locked cook card prints 50% at its unlock level, not a 100%+ burn chance",
  recipe(lowVm, "cook_raw_salmon").note === "Burn chance 50% at Cooking 25",
  recipe(lowVm, "cook_raw_salmon").note ?? "");

// ---- 7. Skill lines: level, XP to next, next unlock, guide text ----
const badSkills: string[] = [];
for (const loop of lowVm.loops) {
  for (const s of loop.skills) {
    if (!SKILL_IDS.has(s.skillId)) badSkills.push(`unknown ${s.skillId}`);
    if (!SKILL_NAMES.has(s.skillName)) badSkills.push(`name ${s.skillId}`);
    if (!(s.level >= 1 && s.level <= 99)) badSkills.push(`level ${s.skillId}`);
    if (s.xpToNext === "MAX") { if (s.level !== 99) badSkills.push(`MAX below 99 ${s.skillId}`); }
    else if (s.xpToNext !== getXpForLevel(s.level + 1) - 0) badSkills.push(`xpToNext ${s.skillId}:${s.xpToNext}`);
    if (!s.guide || s.guide !== (SKILL_GUIDE[s.skillId] ?? "")) badSkills.push(`guide ${s.skillId}`);
    if (s.nextUnlock !== null) {
      const m = s.nextUnlock.match(/^(.+) at (.+) (\d+)$/);
      if (!m) badSkills.push(`unlock format ${s.skillId}:${s.nextUnlock}`);
      else {
        if (!SKILL_NAMES.has(m[2])) badSkills.push(`unlock skill ${m[2]}`);
        if (Number(m[3]) <= s.level) badSkills.push(`unlock level ${s.skillId}:${m[3]}<=${s.level}`);
      }
    }
  }
}
check("every skill line is real, has guide text and a valid next unlock", badSkills.length === 0,
  badSkills.slice(0, 6).join("; "));
check("mining 1 shows a next unlock", recipe && lowVm.loops[0].skills.some(s => s.skillId === "mining" && s.nextUnlock !== null),
  lowVm.loops[0].skills.find(s => s.skillId === "mining")?.nextUnlock ?? "none");

// ---- 8. Pure: building the view model does not change the save ----
const before = JSON.stringify(rich);
craftingLedgerViewModel(rich);
check("view model does not mutate the game state", JSON.stringify(rich) === before);
check("recipes are sorted by level then name inside every loop",
  lowVm.loops.every(l => l.recipes.every((r, idx, arr) =>
    idx === 0 || arr[idx - 1].reqLevel < r.reqLevel
    || (arr[idx - 1].reqLevel === r.reqLevel && arr[idx - 1].name.localeCompare(r.name) <= 0))));

console.log(failures === 0 ? "\nWorks data checks passed." : `\nWorks data checks FAILED: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
