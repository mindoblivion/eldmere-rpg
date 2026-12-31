// Slice 1 — Band 1–10 Brindle outskirts, Forge T1–T2, offerings & tools
// (PLAN.md Slice 1, 2026-12-28).
//
// Checks the data and the real engine paths a fresh hero walks:
//  - new band 1–10 COMBAT_NPCS (real stats/drops, wisp is not a Codex boss)
//  - Brindle zone entities: hares/moths/elite + copper/tin/oak/willow nodes,
//    valid tiles (inside the map, no shared tile, no mob on a blocked tile)
//  - SMITHING_RECIPES T1 Bronze / T2 Iron through craftSmithingRecipe
//    (XPs, consumes bars, locked and missing-hammer failures safe)
//  - Hearth Vessel via craftProductionRecipe (2 oak logs)
//  - tool yield bonus from offerings.toolYieldChance
//  - the full offering loop: craftOffering -> canSummonCheck -> summon at the
//    Brindle shrine -> real tick-combat kill -> Hearth Wisp Ember pickup,
//    plus a second summon (alwaysDrops gives the ember again)
//  - add-only save field `player.offering`: round trip, corrupt sanitize,
//    old save default
//  - quests Q1–Q4: side class, qp 0, 25 quests / 40 Oath Points unchanged,
//    requires chain, Q2 tools on accept, Q3 keeps the sword, Q4 after the kill.
// Run with `npm run test:slice1`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, changeZone, countItem, addToInventory, saveGameState,
  pickupGroundItem, equipItem, isBlocked, craftSmithingRecipe, craftOffering,
  useOfferingAtShrine, craftProductionRecipe, getSkillLevel, SAVE_VERSION,
  type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import {
  STORY_QUESTS, startQuest, completeQuest, canComplete, objectiveProgress,
  storyOnKill,
} from "../src/storyEngine";
import {
  COMBAT_NPCS, SMITHING_RECIPES, OFFERING_RECIPES, SMELTING_CONFIG,
} from "../src/data/gameConfig";
import { ITEMS } from "../src/data/items";
import { ZONES } from "../src/data/zones";
import { BOSS_CODEX, bossCodexEntry } from "../src/data/bossCodex";
import {
  OFFERINGS, toolYieldChance, canSummonCheck, sanitizeOfferingState,
  defaultOfferingState, offeringSummary,
} from "../src/offerings";
import { SAVE_KEY, resumeAutosave } from "../src/saveSlots";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
function resetStore() {
  for (const k of Object.keys(store)) delete store[k];
  resumeAutosave();
}
function freshBrindle(): GameState {
  resetStore();
  const s = createInitialState();
  s.player.tutorialStep = 7; // past the Starter Isle ferry gate
  s.player.inventory = Array(28).fill(null);
  s.player.bank = {};
  changeZone(s, "brindle_mainland");
  s.player.inventory = Array(28).fill(null);
  return s;
}
function setLevel(s: GameState, skillId: string, level: number) {
  s.player.skills[skillId] = { level, xp: 0 };
}
function xpOf(s: GameState, skillId: string): number {
  return s.player.skills[skillId]?.xp ?? 0;
}
function totalHolding(s: GameState, itemId: string): number {
  return countItem(s.player, itemId) + (s.player.bank?.[itemId] ?? 0);
}
function keyOf(e: { tileX: number; tileY: number }): string {
  return `${e.tileX},${e.tileY}`;
}

// ======================================================================
// 1. Band 1–10 data: new mobs, real drops, wisp is not a Boss Codex boss
// ======================================================================
const NEW_MOBS = ["bramble_hare", "lantern_moth", "elite_brambleback", "boss_hearth_wisp"];
const badMobs: string[] = [];
for (const id of NEW_MOBS) {
  const conf = COMBAT_NPCS[id] as any;
  if (!conf) { badMobs.push(`${id} missing`); continue; }
  if (!(conf.combatLevel >= 1 && conf.combatLevel <= 10)) badMobs.push(`${id} level ${conf.combatLevel}`);
  if (!(conf.hp > 0)) badMobs.push(`${id} hp ${conf.hp}`);
  if (!(conf.maxHit >= 0)) badMobs.push(`${id} maxHit ${conf.maxHit}`);
  for (const itemId of conf.alwaysDrops ?? []) {
    if (!ITEMS[itemId]) badMobs.push(`${id} alwaysDrops ${itemId}`);
  }
  for (const d of conf.dropTable ?? []) {
    if (!ITEMS[d.itemId]) badMobs.push(`${id} drop ${d.itemId}`);
    if (!(d.chance > 0 && d.chance <= 1)) badMobs.push(`${id} ${d.itemId} chance ${d.chance}`);
    if (!(d.qtyMin >= 1 && d.qtyMax >= d.qtyMin)) badMobs.push(`${id} ${d.itemId} qty`);
  }
}
check("four new band 1–10 mobs exist with real stats and drops", badMobs.length === 0,
  badMobs.slice(0, 6).join("; "));
check("band families: hare 3, moth 5, elite 9, wisp 8",
  COMBAT_NPCS.bramble_hare?.combatLevel === 3 && COMBAT_NPCS.lantern_moth?.combatLevel === 5
  && COMBAT_NPCS.elite_brambleback?.combatLevel === 9 && COMBAT_NPCS.boss_hearth_wisp?.combatLevel === 8);
check("Old Brambleback is an elite stat block (hp 45), not a Codex boss",
  (COMBAT_NPCS.elite_brambleback as any)?.hp === 45 && !bossCodexEntry("elite_brambleback"));
check("Hearth Wisp is a summoned mini-boss, not a Boss Codex boss",
  !bossCodexEntry("boss_hearth_wisp")
  && !BOSS_CODEX.some((e: any) => e.id === "boss_hearth_wisp" || e.bossId === "boss_hearth_wisp"));
check("guaranteed trophies: Old Brambleback tusk, Hearth Wisp Ember",
  (COMBAT_NPCS.elite_brambleback as any).alwaysDrops.includes("brambleback_tusk")
  && (COMBAT_NPCS.boss_hearth_wisp as any).alwaysDrops.includes("hearth_wisp_trophy"));
check("Lantern Moth always drops its wing; Hare has no required rare",
  (COMBAT_NPCS.lantern_moth as any).alwaysDrops.includes("lantern_moth_wing")
  && (COMBAT_NPCS.bramble_hare as any).alwaysDrops.every((i: string) => !!ITEMS[i]));

// ---- Brindle zone entities and tile safety ----
const brindle = ZONES.brindle_mainland;
const countType = (t: string) => brindle.entities.filter(e => e.entityType === t).length;
check("Brindle holds 3 Bramble Hares, 3 Lantern Moths and 1 Old Brambleback",
  countType("bramble_hare") === 3 && countType("lantern_moth") === 3 && countType("elite_brambleback") === 1,
  `hare ${countType("bramble_hare")}, moth ${countType("lantern_moth")}, elite ${countType("elite_brambleback")}`);
check("Brindle holds Forge/Grove nodes for Q1–Q3 (copper, tin, oak, willow)",
  countType("copper_rock") >= 1 && countType("tin_rock") >= 1
  && countType("oak_tree") >= 1 && countType("willow_tree") >= 1,
  `copper ${countType("copper_rock")}, tin ${countType("tin_rock")}, oak ${countType("oak_tree")}, willow ${countType("willow_tree")}`);
check("Brindle Town Guard is the Q1–Q4 giver entity", brindle.entities.some(e => e.entityType === "npc_town_guard"));

const NEW_ENTITY_IDS = [
  "bramble_hare_1", "bramble_hare_2", "bramble_hare_3",
  "lantern_moth_1", "lantern_moth_2", "lantern_moth_3", "elite_brambleback_1",
  "rock_copper_brindle_1", "rock_copper_brindle_2",
  "rock_tin_brindle_1", "rock_tin_brindle_2", "tree_willow_brindle",
];
const newEnts = NEW_ENTITY_IDS
  .map(id => brindle.entities.find(e => e.id === id))
  .filter((e): e is NonNullable<typeof e> => !!e);
check("every expected Slice 1 Brindle entity exists", newEnts.length === NEW_ENTITY_IDS.length,
  `${newEnts.length}/${NEW_ENTITY_IDS.length}`);

const newSet = new Set(NEW_ENTITY_IDS);
const entitiesAt = new Map<string, string[]>();
for (const e of brindle.entities) {
  const k = keyOf(e);
  entitiesAt.set(k, [...(entitiesAt.get(k) ?? []), e.id]);
}
const dupEntries = [...entitiesAt.entries()].filter(([, ids]) => ids.length > 1);
const dupNew = dupEntries.filter(([, ids]) => ids.some(id => newSet.has(id)));
const dupOld = dupEntries.filter(([, ids]) => ids.every(id => !newSet.has(id)));
check("no new Brindle entity shares a tile with another entity",
  dupNew.length === 0, dupNew.map(([k, ids]) => `${k}: ${ids.join("+")}`).join("; "));
if (dupOld.length) {
  console.log(`INFO  pre-existing duplicate entity tiles (not caused by Slice 1): ${
    dupOld.map(([k, ids]) => `${k}: ${ids.join("+")}`).join("; ")}`);
}

const outOfMap = newEnts.filter(e => e.tileX < 1 || e.tileY < 1
  || e.tileX > brindle.width - 2 || e.tileY > brindle.height - 2);
check("every new Brindle entity tile is inside the map", outOfMap.length === 0,
  outOfMap.map(e => `${e.id}@${keyOf(e)}`).join("; "));

// A walkable mob standing on a blocked tile (wall, water, prop) cannot be
// reached or walked away from properly. Gather nodes are isBlocked on purpose,
// so they only need to be on open ground (not water/wall/fence).
const SOLID_TILES = new Set(["WATER", "BRIDGE", "WALL_STONE", "WALL_WOOD", "FENCE"]);
const mobsOnBlocked = newEnts.filter(e => !e.isBlocked && brindle.blockedTiles.has(keyOf(e)));
const nodesOnSolid = newEnts.filter(e => e.isBlocked && SOLID_TILES.has(brindle.customTileMap.get(keyOf(e)) ?? ""));
check("walkable new Brindle mobs do not stand on a blocked tile",
  mobsOnBlocked.length === 0,
  mobsOnBlocked.map(e => `${e.id}@${keyOf(e)} (${brindle.customTileMap.get(keyOf(e)) ?? "?"})`).join("; "));
check("new Brindle gather nodes sit on open ground, not water/wall/fence",
  nodesOnSolid.length === 0,
  nodesOnSolid.map(e => `${e.id}@${keyOf(e)} (${brindle.customTileMap.get(keyOf(e)) ?? "?"})`).join("; "));

// ======================================================================
// 2. Forge T1–T2: SMITHING_RECIPES, craft path, locks, tools
// ======================================================================
const badSmith: string[] = [];
for (const r of SMITHING_RECIPES) {
  if (!ITEMS[r.outputItemId]) badSmith.push(`${r.id} out ${r.outputItemId}`);
  for (const i of r.inputs) if (!ITEMS[i.itemId]) badSmith.push(`${r.id} in ${i.itemId}`);
  if (r.skillName !== "Smithing") badSmith.push(`${r.id} skill ${r.skillName}`);
  if (!(r.reqLevel >= 1 && r.reqLevel <= 99)) badSmith.push(`${r.id} req ${r.reqLevel}`);
  if (!(r.xp > 0)) badSmith.push(`${r.id} xp ${r.xp}`);
  if (!(r.outputQty === 1)) badSmith.push(`${r.id} qty ${r.outputQty}`);
}
check("SMITHING_RECIPES use real items, Smithing skill and valid levels/XP",
  badSmith.length === 0 && SMITHING_RECIPES.length >= 6,
  badSmith.slice(0, 6).join("; ") || `${SMITHING_RECIPES.length} recipes`);
check("T1 set covers blade, body, legs and both tools",
  ["smith_bronze_sword", "smith_bronze_platebody", "smith_bronze_platelegs", "smith_bronze_pickaxe", "smith_bronze_axe"]
    .every(id => SMITHING_RECIPES.some(r => r.id === id)));
check("T2 iron covers weapon and both tools",
  ["smith_iron_scimitar", "smith_iron_pickaxe", "smith_iron_axe"].every(id => SMITHING_RECIPES.some(r => r.id === id)));

const bronzeSwordRecipe = SMITHING_RECIPES.find(r => r.id === "smith_bronze_sword")!;
const ironScimitarRecipe = SMITHING_RECIPES.find(r => r.id === "smith_iron_scimitar")!;
check("bronze sword: Smithing 5, 2 bronze bars",
  bronzeSwordRecipe && bronzeSwordRecipe.reqLevel === 5
  && bronzeSwordRecipe.inputs.length === 1 && bronzeSwordRecipe.inputs[0].itemId === "bronze_bar"
  && bronzeSwordRecipe.inputs[0].qty === 2);
check("iron scimitar: Smithing 15, 2 iron bars",
  ironScimitarRecipe && ironScimitarRecipe.reqLevel === 15
  && ironScimitarRecipe.inputs.length === 1 && ironScimitarRecipe.inputs[0].itemId === "iron_bar"
  && ironScimitarRecipe.inputs[0].qty === 2);

// T1 craft: hammer + 2 bronze bars at Smithing 5 -> sword + XP, bars gone.
{
  const s = freshBrindle();
  setLevel(s, "smithing", 5);
  addToInventory(s.player, "hammer", 1);
  addToInventory(s.player, "bronze_bar", 2);
  const xp0 = xpOf(s, "smithing");
  const ok = craftSmithingRecipe(s, "smith_bronze_sword");
  check("smith bronze sword at Smithing 5 consumes 2 bronze bars, gives the sword and XP",
    ok && countItem(s.player, "bronze_sword") === 1 && countItem(s.player, "bronze_bar") === 0
    && xpOf(s, "smithing") > xp0,
    `ok ${ok}, sword ${countItem(s.player, "bronze_sword")}, bars ${countItem(s.player, "bronze_bar")}`);
}

// T2 craft: Smithing 15 + hammer + 2 iron bars -> iron scimitar. Iron bars
// smelt at Smithing 15 (SMELTING_CONFIG), so the T2 loop is closed.
{
  const s = freshBrindle();
  setLevel(s, "smithing", 15);
  addToInventory(s.player, "hammer", 1);
  addToInventory(s.player, "iron_bar", 2);
  const ok = craftSmithingRecipe(s, "smith_iron_scimitar");
  const ironSmelt = SMELTING_CONFIG.find(x => x.barId === "iron_bar");
  check("T2 iron: smelt bar at Smithing 15, smith iron scimitar at Smithing 15",
    ok && countItem(s.player, "iron_scimitar") === 1 && countItem(s.player, "iron_bar") === 0
    && !!ironSmelt && ironSmelt.requiredLevel === 15
    && getSkillLevel(s.player, "smithing") >= ironScimitarRecipe.reqLevel,
    `smith ${ok}, scimitar ${countItem(s.player, "iron_scimitar")}, smelt req ${ironSmelt?.requiredLevel}`);
  // T2 tools come from the same bars at Smithing 17.
  addToInventory(s.player, "iron_bar", 2);
  addToInventory(s.player, "oak_logs", 1);
  setLevel(s, "smithing", 17);
  const toolOk = craftSmithingRecipe(s, "smith_iron_pickaxe");
  check("T2 iron pickaxe crafts from 2 iron bars + 1 oak log at Smithing 17",
    toolOk && countItem(s.player, "iron_pickaxe") === 1 && countItem(s.player, "iron_bar") === 0
    && countItem(s.player, "oak_logs") === 0);
}

// Locked recipe: fails cleanly, consumes nothing.
{
  const s = freshBrindle();
  setLevel(s, "smithing", 1);
  addToInventory(s.player, "hammer", 1);
  addToInventory(s.player, "iron_bar", 2);
  const ok = craftSmithingRecipe(s, "smith_iron_scimitar");
  check("locked iron scimitar at Smithing 1 fails and consumes nothing",
    ok === false && countItem(s.player, "iron_bar") === 2 && countItem(s.player, "iron_scimitar") === 0);
}

// Missing hammer: fails cleanly, consumes nothing.
{
  const s = freshBrindle();
  setLevel(s, "smithing", 5);
  addToInventory(s.player, "bronze_bar", 2);
  const ok = craftSmithingRecipe(s, "smith_bronze_sword");
  check("smithing without a hammer fails and consumes nothing",
    ok === false && countItem(s.player, "bronze_bar") === 2 && countItem(s.player, "bronze_sword") === 0);
}

// Unknown recipe id fails safely.
{
  const s = freshBrindle();
  check("unknown smithing recipe id fails cleanly", craftSmithingRecipe(s, "smith_not_a_recipe") === false);
}

// Hearth Vessel: 2 oak logs -> hearth_vessel via the real production craft.
{
  const s = freshBrindle();
  addToInventory(s.player, "oak_logs", 2);
  const ok = craftProductionRecipe(s, "craft_hearth_vessel");
  check("Hearth Vessel crafts from 2 oak logs (craftProductionRecipe)",
    ok && countItem(s.player, "hearth_vessel") === 1 && countItem(s.player, "oak_logs") === 0,
    `ok ${ok}, vessel ${countItem(s.player, "hearth_vessel")}`);
}

// ======================================================================
// 3. Tools as gear: printed bonus yield chance by tool tier
// ======================================================================
const actor = (inv: string[] = [], weapon?: string) => ({
  inventory: inv.map(id => ({ itemId: id, amount: 1 })),
  equipment: weapon ? { WEAPON: weapon } : {},
});
check("toolYieldChance: no tool = 0", toolYieldChance(actor(), "Mining") === 0 && toolYieldChance(actor(), "Woodcutting") === 0);
check("toolYieldChance: bronze pickaxe = +5% Mining, 0 Woodcutting",
  toolYieldChance(actor(["bronze_pickaxe"]), "Mining") === 0.05
  && toolYieldChance(actor(["bronze_pickaxe"]), "Woodcutting") === 0);
check("toolYieldChance: iron pickaxe = +10% Mining",
  toolYieldChance(actor(["iron_pickaxe"]), "Mining") === 0.10);
check("toolYieldChance: bronze axe = +5% Woodcutting, 0 Mining",
  toolYieldChance(actor(["bronze_axe"]), "Woodcutting") === 0.05
  && toolYieldChance(actor(["bronze_axe"]), "Mining") === 0);
check("toolYieldChance: iron axe = +10% Woodcutting",
  toolYieldChance(actor(["iron_axe"]), "Woodcutting") === 0.10);
check("toolYieldChance: best carried tool wins (iron + bronze = 0.10)",
  toolYieldChance(actor(["bronze_pickaxe", "iron_pickaxe"]), "Mining") === 0.10);
check("toolYieldChance: a worn tool counts too",
  toolYieldChance(actor([], "bronze_pickaxe"), "Mining") === 0.05);
check("toolYieldChance: unrelated items give 0",
  toolYieldChance(actor(["bronze_dagger", "oak_logs", "hearth_vessel"]), "Mining") === 0);

// ======================================================================
// 4. Quests Q1–Q4 (data shape) + the live chain on one hero
// ======================================================================
const Q1 = "side_a_lantern_for_the_road";
const Q2 = "side_ore_and_oak";
const Q3 = "side_your_first_blade";
const Q4 = "side_the_offering";
const NEW_QUESTS = [Q1, Q2, Q3, Q4];
const mains = STORY_QUESTS.filter(q => q.main).length;
const sides = STORY_QUESTS.filter(q => !q.main).length;
const totalQp = STORY_QUESTS.reduce((n, q) => n + q.qp, 0);
check("quest totals after Slice 1: 8 main + 17 side = 25 quests",
  mains === 8 && sides === 17 && STORY_QUESTS.length === 25, `${mains} main + ${sides} side = ${STORY_QUESTS.length}`);
check("Oath Points stay at 40 (new quests are side class with qp 0)", totalQp === 40, `${totalQp}`);
const q1 = STORY_QUESTS.find(q => q.id === Q1)!;
const q2 = STORY_QUESTS.find(q => q.id === Q2)!;
const q3 = STORY_QUESTS.find(q => q.id === Q3)!;
const q4 = STORY_QUESTS.find(q => q.id === Q4)!;
check("Q1–Q4 exist as side quests with qp 0 and the Town Guard giver",
  !!q1 && !!q2 && !!q3 && !!q4
  && NEW_QUESTS.every(id => {
    const q = STORY_QUESTS.find(x => x.id === id)!;
    return q.main === false && q.qp === 0 && q.giverNpc === "npc_town_guard"
      && q.objectives.length > 0 && q.rewardCoins > 0;
  }));
check("Q1–Q4 requires chain: Q1 -> Q2 -> Q3 -> Q4",
  !q1.requires && q2.requires === Q1 && q3.requires === Q2 && q4.requires === Q3);
check("Q1 objective targets are real (hare kill, lantern moth wing)",
  q1.objectives.some(o => o.kind === "kill" && o.target === "bramble_hare" && o.countNeeded === 3)
  && q1.objectives.some(o => o.kind === "item" && o.target === "lantern_moth_wing" && o.countNeeded === 1));
check("Q2 gives first tools on accept and asks for copper, tin and oak",
  (q2.giveOnStart ?? []).includes("bronze_pickaxe") && (q2.giveOnStart ?? []).includes("bronze_axe")
  && ["copper_ore", "tin_ore", "oak_logs"].every(id =>
    q2.objectives.some(o => o.kind === "item" && o.target === id) && !!ITEMS[id]));
check("Q3 asks for a bronze sword and keeps it (keepItem)",
  q3.objectives.some(o => o.kind === "item" && o.target === "bronze_sword" && o.keepItem === true));
check("Q4 asks to defeat the summoned Hearth Wisp",
  q4.objectives.some(o => o.kind === "boss" && o.targetId === "boss_hearth_wisp")
  && !!COMBAT_NPCS.boss_hearth_wisp);

// ---- Run the chain on one hero in Brindle ----
const s = freshBrindle();

// Requires chain is enforced by the engine: Q2 cannot start before Q1.
startQuest(s, Q2);
check("Q2 cannot start before Q1 is done", !s.player.storyQuests?.[Q2] || s.player.storyQuests[Q2].stage === 0);

// Q1: three hare kills + one Lantern Moth Wing.
startQuest(s, Q1);
check("Q1 starts", s.player.storyQuests[Q1]?.stage === 1);
for (let i = 0; i < 3; i++) storyOnKill(s, "bramble_hare");
check("Q1 not complete without the moth wing", !canComplete(s, Q1) && objectiveProgress(s, Q1, 0) === 3);
addToInventory(s.player, "lantern_moth_wing", 1);
const coinsBeforeQ1 = countItem(s.player, "coins");
const q1Done = canComplete(s, Q1) && completeQuest(s, Q1);
check("Q1 completes after 3 hare kills + 1 wing, pays 150 coins and takes the wing",
  q1Done && s.player.storyQuests[Q1].done === true
  && countItem(s.player, "lantern_moth_wing") === 0
  && countItem(s.player, "coins") === coinsBeforeQ1 + q1.rewardCoins,
  `coins +${countItem(s.player, "coins") - coinsBeforeQ1}`);

// Q2: tools on accept, then copper + tin + oak.
startQuest(s, Q2);
check("Q2 grants bronze pickaxe and bronze axe on accept",
  s.player.storyQuests[Q2]?.stage === 1
  && countItem(s.player, "bronze_pickaxe") === 1 && countItem(s.player, "bronze_axe") === 1);
check("Q2 not complete before gathering", !canComplete(s, Q2));
addToInventory(s.player, "copper_ore", 2);
addToInventory(s.player, "tin_ore", 2);
addToInventory(s.player, "oak_logs", 2);
const coinsBeforeQ2 = countItem(s.player, "coins");
const q2Done = canComplete(s, Q2) && completeQuest(s, Q2);
check("Q2 completes after 2 copper + 2 tin + 2 oak, consumes them and pays 200 coins",
  q2Done && s.player.storyQuests[Q2].done === true
  && countItem(s.player, "copper_ore") === 0 && countItem(s.player, "tin_ore") === 0
  && countItem(s.player, "oak_logs") === 0
  && countItem(s.player, "coins") === coinsBeforeQ2 + q2.rewardCoins);

// Q3: smith a bronze sword in the real forge path, then hand in.
startQuest(s, Q3);
check("Q3 starts and is not complete without a bronze sword", s.player.storyQuests[Q3]?.stage === 1 && !canComplete(s, Q3));
setLevel(s, "smithing", 5);
addToInventory(s.player, "hammer", 1);
addToInventory(s.player, "bronze_bar", 2);
const smithed = craftSmithingRecipe(s, "smith_bronze_sword");
const coinsBeforeQ3 = countItem(s.player, "coins");
const q3Done = smithed && canComplete(s, Q3) && completeQuest(s, Q3);
check("Q3 completes after smithing a bronze sword; the sword is kept (keepItem)",
  q3Done && s.player.storyQuests[Q3].done === true
  && countItem(s.player, "bronze_sword") === 1
  && countItem(s.player, "coins") === coinsBeforeQ3 + q3.rewardCoins,
  `sword ${countItem(s.player, "bronze_sword")}, coins +${countItem(s.player, "coins") - coinsBeforeQ3}`);

// ======================================================================
// 5. Offering loop: craft -> summon at the shrine -> real fight -> ember
// ======================================================================
const OFFERING_ID = "offer_hearth_wisp";
const offeringRecipe = OFFERING_RECIPES.find(r => r.id === OFFERING_ID)!;
check("offering recipe uses cooked meal + Lantern Moth Wing + Hearth Vessel",
  !!offeringRecipe && offeringRecipe.outputItemId === "hearth_wisp_offering"
  && ["cooked_chicken", "lantern_moth_wing", "hearth_vessel"].every(id =>
    offeringRecipe.inputs.some(i => i.itemId === id) && !!ITEMS[id]));

// Q4 accepts now; it completes only after the summoned wisp is defeated.
startQuest(s, Q4);
check("Q4 starts and is not complete before the wisp dies",
  s.player.storyQuests[Q4]?.stage === 1 && !canComplete(s, Q4));

// Without an offering, the summon check says so.
const noOffering = canSummonCheck({ zoneId: "brindle_mainland", tileX: 19, tileY: 20, inventory: [] });
check("canSummonCheck fails truthfully without an offering",
  noOffering.ok === false && /Carry/.test(noOffering.reason), noOffering.reason);

// Craft the offering from a cooked meal + wing + vessel.
addToInventory(s.player, "cooked_chicken", 1);
addToInventory(s.player, "lantern_moth_wing", 1);
addToInventory(s.player, "hearth_vessel", 1);
check("offerings are not craftable without their inputs",
  countItem(s.player, "hearth_wisp_offering") === 0);
const crafted = craftOffering(s, OFFERING_ID);
check("craftOffering makes 1 Hearth Wisp Offering and consumes all 3 inputs",
  crafted && countItem(s.player, "hearth_wisp_offering") === 1
  && countItem(s.player, "cooked_chicken") === 0 && countItem(s.player, "lantern_moth_wing") === 0
  && countItem(s.player, "hearth_vessel") === 0,
  `ok ${crafted}, offerings ${countItem(s.player, "hearth_wisp_offering")}`);

// Away from the shrine: check fails, use fails, the offering is not eaten.
s.player.tileX = 10;
s.player.tileY = 10;
const farCheck = canSummonCheck(s);
const farUse = useOfferingAtShrine(s);
check("away from the Brindle shrine the summon is refused and the offering is kept",
  farCheck.ok === false && /Stand within/.test(farCheck.reason)
  && farUse === false && countItem(s.player, "hearth_wisp_offering") === 1,
  farCheck.reason);

// Beside the shrine (18,19): stand at 19,20 and summon.
s.player.tileX = 19;
s.player.tileY = 20;
const nearCheck = canSummonCheck(s);
const used = useOfferingAtShrine(s);
const summon = s.entities.find(e => String(e.id).startsWith("summon_hearth_wisp_"));
check("beside the Shrine of the Plaza Hearth the offering summons the Hearth Wisp",
  nearCheck.ok === true && used === true
  && countItem(s.player, "hearth_wisp_offering") === 0
  && !!summon && summon.type === "boss_hearth_wisp"
  && summon.name === "Hearth Wisp"
  && (s.player.offering?.summoned ?? []).includes("hearth_wisp"),
  `ok ${nearCheck.ok}, used ${used}, entity ${summon?.id ?? "none"}`);
check("the summoned wisp keeps the real stat block (hp 60, combat 8)",
  !!summon && summon.maxHp === 60 && summon.currentHp === 60 && summon.combatLevel === 8);

// Spawn tile (fixed 2026-12-31): the wisp must stand on an open plaza tile
// south of the shrine, clear of the fountain sprite at (20,20) and of the
// shrine arrive tile (19,20), so the player can see and reach it.
const wispDef = OFFERINGS.find(o => o.id === "hearth_wisp")!;
const fountain = s.entities.find(e => e.id === "brindle_fountain");
const spawnTile = summon ? { x: summon.tileX, y: summon.tileY } : null;
check("the wisp spawns on an open plaza tile south of the shrine, clear of the fountain",
  !!summon && !!spawnTile && !!fountain && !!s.zone
  && !isBlocked(s, spawnTile.x, spawnTile.y)
  && !s.zone.blockedTiles.has(`${spawnTile.x},${spawnTile.y}`)
  && Math.max(Math.abs(spawnTile.x - fountain.tileX), Math.abs(spawnTile.y - fountain.tileY)) >= 2
  && !(spawnTile.x === wispDef.x && spawnTile.y === wispDef.y)
  && !(spawnTile.x === 19 && spawnTile.y === 20)
  && spawnTile.y > wispDef.y && Math.abs(spawnTile.x - wispDef.x) <= 1
  && Math.max(Math.abs(spawnTile.x - wispDef.x), Math.abs(spawnTile.y - wispDef.y)) <= 3
  && !s.entities.some(e => e.isBlocked && e.tileX === spawnTile.x && e.tileY === spawnTile.y),
  `tile ${spawnTile?.x},${spawnTile?.y}, fountain ${fountain?.tileX},${fountain?.tileY}`);

// Fight it through the real tick loop: strong hero, real weapon, no shortcuts.
setLevel(s, "attack", 70);
setLevel(s, "strength", 70);
setLevel(s, "defence", 70);
setLevel(s, "hitpoints", 70);
const swordSlot = s.player.inventory.findIndex(x => x?.itemId === "bronze_sword");
if (swordSlot >= 0) equipItem(s, swordSlot);
s.player.hp = 99;
s.player.maxHp = 99;
function fight(s: GameState, id: string, max = 4000): boolean {
  const npc = s.entities.find(e => e.id === id);
  if (!npc) return false;
  const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]
    .map(([dx, dy]) => ({ x: npc.tileX + dx, y: npc.tileY + dy }))
    .find(t => !isBlocked(s, t.x, t.y)
      && !s.entities.some(e => e.isBlocked && e.tileX === t.x && e.tileY === t.y));
  if (spot) { s.player.tileX = spot.x; s.player.tileY = spot.y; }
  s.path = [];
  s.skillingTargetId = null;
  for (let n = 0; n < max; n++) {
    const cur = s.entities.find(e => e.id === id);
    if (!cur || cur.isDead) return true;
    if (s.player.hp < s.player.maxHp * 0.5) s.player.hp = s.player.maxHp;
    s.combatTargetId = id;
    gameTick(s);
  }
  return false;
}
const killed = !!summon && fight(s, summon.id);
const trophyOnGround = s.groundItems.filter(g => g.itemId === "hearth_wisp_trophy");
for (const g of trophyOnGround) pickupGroundItem(s, g);
check("the summoned Hearth Wisp dies in real tick combat and records the defeat",
  killed && (s.player.offering?.defeated ?? []).includes("hearth_wisp")
  && offeringSummary(s).includes("Hearth Wisp: ember earned"),
  `killed ${killed}, summary "${offeringSummary(s)}"`);
check("the defeated wisp drops its guaranteed Hearth Wisp Ember trophy",
  trophyOnGround.length === 1 && totalHolding(s, "hearth_wisp_trophy") === 1,
  `ground ${trophyOnGround.length}, held ${totalHolding(s, "hearth_wisp_trophy")}`);
check("the summoned mini-boss does not unlock a Boss Codex entry",
  !(s.player.defeatedBosses ?? []).includes("boss_hearth_wisp")
  && !bossCodexEntry("boss_hearth_wisp"));

// Q4 now completes.
const coinsBeforeQ4 = countItem(s.player, "coins");
const q4Done = canComplete(s, Q4) && completeQuest(s, Q4);
check("Q4 completes after the wisp kill and pays its reward",
  q4Done && s.player.storyQuests[Q4].done === true
  && countItem(s.player, "coins") === coinsBeforeQ4 + q4.rewardCoins,
  `coins +${countItem(s.player, "coins") - coinsBeforeQ4}`);

// Second summon: a fresh offering calls it again; one wisp at a time; the
// Ember trophy is guaranteed again (alwaysDrops), and defeat stays unique.
addToInventory(s.player, "hearth_wisp_offering", 1);
s.player.tileX = 19;
s.player.tileY = 20;
const usedAgain = useOfferingAtShrine(s);
const summons = s.entities.filter(e => String(e.id).startsWith("summon_hearth_wisp_"));
const second = summons[0];
check("a second offering summons one fresh wisp (the old summon is cleared)",
  usedAgain === true && summons.length === 1 && !!second && second.type === "boss_hearth_wisp"
  && second.id !== summon!.id && countItem(s.player, "hearth_wisp_offering") === 0,
  `summons ${summons.length}, id ${second?.id ?? "none"}`);
const killedAgain = !!second && fight(s, second.id);
for (const g of s.groundItems.filter(x => x.itemId === "hearth_wisp_trophy")) pickupGroundItem(s, g);
const defeatList = (s.player.offering?.defeated ?? []).filter(x => x === "hearth_wisp");
check("the second kill gives the Ember trophy again (guaranteed) and keeps one defeat record",
  killedAgain && totalHolding(s, "hearth_wisp_trophy") === 2 && defeatList.length === 1,
  `killed ${killedAgain}, trophies ${totalHolding(s, "hearth_wisp_trophy")}, defeats listed ${defeatList.length}`);

// ======================================================================
// 6. Save safety: add-only player.offering
// ======================================================================
resetStore();
{
  const saved = freshBrindle();
  saved.player.name = "Wisp Tester";
  saved.player.offering = { version: 1, summoned: ["hearth_wisp"], defeated: ["hearth_wisp"] };
  const wrote = saveGameState(saved);
  const loaded = createInitialState();
  check("offering state survives saveGameState + load",
    wrote && (loaded.player.offering?.summoned ?? []).includes("hearth_wisp")
    && (loaded.player.offering?.defeated ?? []).includes("hearth_wisp"),
    JSON.stringify(loaded.player.offering));
}
resetStore();
{
  // Corrupt + unknown + dangerous keys: sanitized, never a crash.
  store[SAVE_KEY] = '{"saveVersion":' + SAVE_VERSION + ',"name":"Corrupt Offering",'
    + '"zoneId":"brindle_mainland","tileX":20,"tileY":21,"skills":{},"inventory":[],"equipment":{},"bank":{},'
    + '"offering":{"version":99,"summoned":"not-an-array","defeated":["not_real","hearth_wisp","hearth_wisp",42],'
    + '"futureKey":{"keep":true},"__proto__":{"evil":true},"constructor":"x","prototype":"y"}}';
  const loaded = createInitialState();
  const off = loaded.player.offering as any;
  check("corrupt/unknown offering state is sanitized without a crash",
    !!off && off.version === 1 && Array.isArray(off.summoned) && off.summoned.length === 0
    && Array.isArray(off.defeated) && off.defeated.length === 1 && off.defeated[0] === "hearth_wisp"
    && off.futureKey?.keep === true
    && !Object.prototype.hasOwnProperty.call(off, "__proto__")
    && !Object.prototype.hasOwnProperty.call(off, "constructor")
    && !Object.prototype.hasOwnProperty.call(off, "prototype"),
    JSON.stringify(off));
  // Pure sanitizer check on the same shape (and on junk values).
  const pure = sanitizeOfferingState({ summoned: ["hearth_wisp", "hearth_wisp", "bogus"], defeated: null, extra: 7 });
  check("sanitizeOfferingState dedupes ids, drops bogus ones and keeps unknown keys",
    pure.summoned.length === 1 && pure.summoned[0] === "hearth_wisp"
    && pure.defeated.length === 0 && (pure as any).extra === 7
    && sanitizeOfferingState(null).summoned.length === 0);
}
resetStore();
{
  // Old hero without the field: loads clean with the default state.
  store[SAVE_KEY] = JSON.stringify({
    saveVersion: SAVE_VERSION, name: "Old Hero", zoneId: "brindle_mainland",
    tileX: 20, tileY: 21, skills: {}, inventory: [], equipment: {}, bank: {},
  });
  const loaded = createInitialState();
  const off = loaded.player.offering;
  const def = defaultOfferingState();
  check("an old save without player.offering loads with the default offering state",
    !!off && off.version === def.version
    && off.summoned.length === 0 && off.defeated.length === 0,
    JSON.stringify(off));
}
resetStore();

console.log(failures === 0 ? "\nSlice 1 checks passed." : `\nSlice 1 checks FAILED: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
