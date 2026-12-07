// Headless playthrough: drives the real game logic (no browser) through the
// tutorial and all three mainland quests to prove each one can be finished.
// Run with `npm test`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import { createInitialState, countItem, equipItem, changeZone, addXp, handlePlayerDeath, type GameState } from "../src/engine";
import { gameTick } from "../src/tick";
import {
  talkTutorialNpc, startCooksAssistant, completeCooksAssistant, wantsToMilkCow,
  startRestlessGhost, completeRestlessGhost, startDragonSlayer, completeDragonSlayer, mainlandObjective,
} from "../src/quests";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

const s: GameState = createInitialState();
const p = s.player;

function goTo(id: string) {
  const e = s.entities.find(e => e.id === id);
  if (!e) throw new Error(`entity ${id} missing in ${s.zoneId}`);
  p.tileX = e.tileX; p.tileY = e.tileY + 1;
  s.path = []; s.skillingTargetId = null; s.combatTargetId = null;
}
function interact(id: string, done: () => boolean, max = 900) {
  goTo(id);
  let n = 0;
  while (!done() && n < max) { if (!s.skillingTargetId) s.skillingTargetId = id; gameTick(s); n++; }
  return done();
}
function fight(id: string, max = 4000) {
  goTo(id);
  s.combatTargetId = id;
  let n = 0;
  while (n < max) {
    const npc = s.entities.find(e => e.id === id);
    if (!npc || npc.isDead) return true;
    if (p.hp < p.maxHp * 0.5) p.hp = p.maxHp; // stand-in for eating food
    s.combatTargetId = id;
    gameTick(s); n++;
  }
  return false;
}
function equip(itemId: string) {
  const i = p.inventory.findIndex(x => x?.itemId === itemId);
  if (i >= 0) equipItem(s, i);
  return Object.values(p.equipment).includes(itemId);
}

// ---- Tutorial Island
check("starts on Tutorial Island", s.zoneId === "tutorial_island");
talkTutorialNpc(s, "npc_guide");
check("guide starts tutorial", p.tutorialStep === 1);
check("chop logs", interact("tut_tree_1", () => countItem(p, "logs") > 0) && p.tutorialStep === 2);
talkTutorialNpc(s, "npc_fishing_tutor");
check("fishing tutor does not skip cooking", p.tutorialStep === 2);
// Low Cooking burns often, so keep fishing and cooking like a player would.
let caught = false;
for (let attempt = 0; attempt < 20 && countItem(p, "shrimps") === 0; attempt++) {
  caught = interact("tut_fish_spot", () => countItem(p, "raw_shrimp") + countItem(p, "raw_anchovies") > 0) || caught;
  interact("tut_cooking_range", () => countItem(p, "raw_shrimp") + countItem(p, "raw_anchovies") === 0, 60);
}
check("catch shrimps", caught);
check("cook shrimps", countItem(p, "shrimps") > 0 && p.tutorialStep === 3);
check("mine copper", interact("tut_copper_rock", () => countItem(p, "copper_ore") > 0));
check("mine tin", interact("tut_tin_rock", () => countItem(p, "tin_ore") > 0));
check("smelt bronze", interact("tut_furnace", () => countItem(p, "bronze_bar") > 0) && p.tutorialStep === 4);
check("forge dagger", interact("tut_anvil", () => countItem(p, "bronze_dagger") > 0) && p.tutorialStep === 5);
check("equip dagger", equip("bronze_dagger"));
talkTutorialNpc(s, "npc_combat_tutor");
check("combat instructor accepts at step 5", p.tutorialStep === 6);
check("defeat giant rat", fight("tut_rat_1") && p.tutorialStep === 7);
check("ferry to mainland", interact("tut_dock", () => s.zoneId === "brindle_mainland", 5));

// ---- Cook's Assistant
startCooksAssistant(s);
check("cook quest started", p.quests.cooks_assistant === 1);
check("objective points at an ingredient", mainlandObjective(p)?.targetEntityId === "brindle_flour_bin");
check("cow is milkable during quest", wantsToMilkCow(p));
check("milk cow", interact("cow_1", () => countItem(p, "fresh_milk") > 0, 50));
check("collect egg", interact("egg_nest", () => countItem(p, "super_fresh_egg") > 0, 50));
check("collect flour", interact("brindle_flour_bin", () => countItem(p, "top_quality_flour") > 0, 50));
const coinsBefore = countItem(p, "coins");
check("complete Cook's Assistant", completeCooksAssistant(s) && p.quests.cooks_assistant === 100);
check("reward is not granted twice", !completeCooksAssistant(s) && countItem(p, "coins") === coinsBefore + 500);

// ---- The Restless Ghost
startRestlessGhost(s);
check("ghost quest started with amulet", p.quests.restless_ghost === 1 && countItem(p, "ghostspeak_amulet") === 1);
// lose the amulet: the priest must replace it
const slot = p.inventory.findIndex(x => x?.itemId === "ghostspeak_amulet");
p.inventory[slot] = null;
startRestlessGhost(s);
check("priest replaces a lost amulet", countItem(p, "ghostspeak_amulet") === 1);
check("equip amulet", equip("ghostspeak_amulet"));
// Train so a mid-level character can beat the bosses
for (const sk of ["attack", "strength", "defence", "hitpoints"]) addXp(p, sk, 400000);
p.hp = p.maxHp;
check("enter crypt", interact("crypt_entrance", () => s.zoneId === "skeleton_crypt", 5));
check("defeat Malakor", fight("boss_malakor_1"));
for (let i = 0; i < 5; i++) gameTick(s);
const skullDrop = s.groundItems?.find((g: any) => g.itemId === "golden_skull");
if (skullDrop) { p.tileX = skullDrop.tileX; p.tileY = skullDrop.tileY; }
if (countItem(p, "golden_skull") === 0) interact("crypt_altar_skull", () => countItem(p, "golden_skull") > 0, 50);
check("obtain golden skull", countItem(p, "golden_skull") > 0);
changeZone(s, "brindle_mainland");
check("objective points at the ghost", mainlandObjective(p)?.targetEntityId === "brindle_ghost");
check("complete Restless Ghost", completeRestlessGhost(s) && p.quests.restless_ghost === 100);

// ---- Dragon Slayer
startDragonSlayer(s);
check("dragon quest started with shield", p.quests.dragon_slayer === 1 && countItem(p, "anti_dragon_shield") === 1);
check("equip anti-dragon shield", equip("anti_dragon_shield"));
check("sail to Crandor", interact("crandor_ferry_dock", () => s.zoneId === "dragon_crypt", 5));
check("slay Elvarg", fight("boss_elvarg_1", 8000) && p.quests.dragon_slayer === 2);
changeZone(s, "brindle_mainland");
check("complete Dragon Slayer", completeDragonSlayer(s) && p.quests.dragon_slayer === 100);
// ---- Death keeps quest items
const s2: GameState = createInitialState();
handlePlayerDeath(s2);
check("dying on Tutorial Island respawns on the island with items", s2.zoneId === "tutorial_island" && countItem(s2.player, "bronze_axe") === 1);
changeZone(s2, "brindle_mainland");
s2.player.quests.tutorial_island = 100;
for (const id of ["ghostspeak_amulet", "anti_dragon_shield"]) s2.player.inventory[s2.player.inventory.findIndex(x => !x)] = { itemId: id, amount: 1 };
handlePlayerDeath(s2);
check("mainland death keeps quest items", countItem(s2.player, "ghostspeak_amulet") === 1 && countItem(s2.player, "anti_dragon_shield") === 1);
check("mainland death still costs non-protected items", s2.player.inventory.filter(Boolean).length === 5, `${s2.player.inventory.filter(Boolean).length} stacks kept`);

check("quest points total 4", p.questPoints === 4, `got ${p.questPoints}`);

console.log(failures === 0 ? "\nAll playthrough checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
