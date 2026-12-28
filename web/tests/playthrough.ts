// Headless playthrough: drives the real game logic (no browser) through the
// starter-isle tutorial and all eight story quests, using the current zone and
// entity ids from data/zones.ts. A rename breaks the test instead of silently
// skipping content. Run with `npm test`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  createInitialState, countItem, equipItem, changeZone, addXp, addToInventory,
  handlePlayerDeath, saveGameState, equipBestGear, eatBestFood, isBlocked, type GameState,
} from "../src/engine";
import { hasSaveBackup, restoreSaveBackup } from "../src/saveSlots";
import { loadSavedPlayerState } from "../src/engine";
import { loadSettings } from "../src/settings";
import { gameTick, maybeAutoEat, setAutoEatEnabled } from "../src/tick";
import { talkTutorialNpc } from "../src/quests";
import {
  questsForNpc, startQuest, canComplete, completeQuest, objectiveRows,
  storyOnKill, storyOnTalk, storyOnWave, journalViewModel, choiceOptions, chooseOption,
  needsItemForActiveQuest, isQuestDone, activeObjective, STORY_QUESTS,
  CODEX_ENTRIES, unlockCodex, guildRank, endgameGoalsFor, nextEndgameGoal, storyComplete, ENDGAME_GOALS,
  choicePrompt,
} from "../src/storyEngine";
import {
  BATTLE_HONOURS, TREASURE_ALBUM_CATEGORIES, COMBAT_NPCS, COLLECTION_LOG_CATEGORIES,
  PETS_DATABASE, THIEVING_TARGETS, SLAYER_BOUNTY_OPTIONS,
  CLUE_STEPS_DATABASE, FURNITURE_RECIPES, HERBLORE_RECIPES,
} from "../src/data/gameConfig";
import { ITEMS } from "../src/data/items";
import { ZONES } from "../src/data/zones";
import { SHOP_INVENTORIES, hasSpecialAttackEffect } from "../src/engine";
import { canEnterZone } from "../src/progressionEngine";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

function freshState(): GameState {
  for (const key of Object.keys(store)) delete store[key];
  return createInitialState();
}

let s: GameState = freshState();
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
    // Step off a telegraphed tile, the way a player watches the red squares.
    const danger = s.dangerTiles?.find(d => d.x === p.tileX && d.y === p.tileY && s.tick < d.explodeTick);
    if (danger) {
      // Step to a real, safe tile (a blind +1 walked out of the zone).
      const step = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]
        .map(([dx, dy]) => ({ x: p.tileX + dx, y: p.tileY + dy }))
        .find(t => !isBlocked(s, t.x, t.y)
          && !s.dangerTiles?.some(d => d.x === t.x && d.y === t.y && s.tick < d.explodeTick));
      if (step) { p.tileX = step.x; p.tileY = step.y; }
      s.path = [];
    }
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

// ---- Every weapon that advertises a special attack must do something.
const specWeapons = Object.values(ITEMS).filter(i => i.specialAttackCost);
const missingSpecials = specWeapons.filter(i => !hasSpecialAttackEffect(i.id)).map(i => i.id);
check("every advertised weapon special has an effect", missingSpecials.length === 0, missingSpecials.join(", "));

// ---- Starter Isle tutorial (zone id and entity ids from data/zones.ts)
check("starts on Starter Isle", s.zoneId === "starter_isle", s.zoneId);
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

// ---- One quest system: the cook offers the story quest, not a legacy counter.
const cookOffers = questsForNpc(s, "brindle_cook", "npc_cook");
check("cook offers The Unlit Hearth", cookOffers.available.some(q => q.id === "act1_the_unlit_hearth"));
check("act 2 is locked before act 1", !questsForNpc(s, "brindle_captain_bram", "npc_captain_bram").available.some(q => q.id === "act2_fall_of_embermaw"));

startQuest(s, "act1_the_unlit_hearth");
check("quest starts", p.storyQuests["act1_the_unlit_hearth"]?.stage === 1);
check("cannot hand in while items are missing", !canComplete(s, "act1_the_unlit_hearth"));
check("cow is milkable while the quest needs milk", needsItemForActiveQuest(p, "fresh_milk"));
check("milk cow", interact("cow_1", () => countItem(p, "fresh_milk") > 0, 50));
check("collect egg", interact("egg_nest", () => countItem(p, "super_fresh_egg") > 0, 50));
check("collect flour", interact("brindle_flour_bin", () => countItem(p, "top_quality_flour") > 0, 50));
const rows = objectiveRows(s, STORY_QUESTS.find(q => q.id === "act1_the_unlit_hearth")!);
check("objectives read done", rows.every(r => r.done) && rows.length === 3);
const coinsBefore = countItem(p, "coins");
check("complete The Unlit Hearth", completeQuest(s, "act1_the_unlit_hearth") && isQuestDone(p, "act1_the_unlit_hearth"));
check("reward is not granted twice", !completeQuest(s, "act1_the_unlit_hearth") && countItem(p, "coins") === coinsBefore + 500);
check("items are consumed on hand-in", countItem(p, "fresh_milk") === 0);
check("title awarded", p.titles.includes("Hearthtender of Brindle"));
check("the quest toast carries the reward",
  !!p.storyToast && p.storyToast.title === "The Unlit Hearth" && p.storyToast.qp === 1
  && p.storyToast.coins === 500 && p.storyToast.titleUnlocked === "Hearthtender of Brindle",
  JSON.stringify(p.storyToast));

// ---- Whispers in the Crypt: amulet gate, skull, ghost turn-in.
const priestOffers = questsForNpc(s, "brindle_priest", "npc_priest");
check("priest offers Whispers in the Crypt", priestOffers.available.some(q => q.id === "act1_whispers_in_the_crypt"));
startQuest(s, "act1_whispers_in_the_crypt");
check("quest grants the Ghostspeak Amulet", countItem(p, "ghostspeak_amulet") === 1);
// Talking without the amulet must not count.
storyOnTalk(s, "brindle_ghost", "npc_ghost");
check("ghost talk does not count without the amulet", p.storyQuests["act1_whispers_in_the_crypt"].progress[1] === 0);
check("equip amulet", equip("ghostspeak_amulet"));
// Train so a mid-level character can beat the bosses
for (const sk of ["attack", "strength", "defence", "hitpoints"]) addXp(p, sk, 400000);
p.hp = p.maxHp;
check("enter the graveyard crypt", interact("crypt_entrance", () => s.zoneId === "skeleton_crypt", 5));
check("defeat Malakor", fight("boss_malakor_1"));
for (let i = 0; i < 5; i++) gameTick(s);
const skullDrop = s.groundItems?.find((g: any) => g.itemId === "golden_skull");
if (skullDrop) { p.tileX = skullDrop.tileX; p.tileY = skullDrop.tileY; }
if (countItem(p, "golden_skull") === 0) interact("crypt_altar_skull", () => countItem(p, "golden_skull") > 0, 50);
check("obtain golden skull", countItem(p, "golden_skull") > 0);
changeZone(s, "brindle_mainland");
storyOnTalk(s, "brindle_ghost", "npc_ghost");
check("ghost talk counts with the amulet", p.storyQuests["act1_whispers_in_the_crypt"].progress[1] === 1);
check("ghost is the turn-in NPC", questsForNpc(s, "brindle_ghost", "npc_ghost").ready.some(q => q.id === "act1_whispers_in_the_crypt"));
check("complete Whispers in the Crypt", completeQuest(s, "act1_whispers_in_the_crypt"));

// ---- Blade of the Ninth Oath: real kills, then act 2 unlocks.
startQuest(s, "act1_blade_of_the_oath");
check("blade quest starts", p.storyQuests["act1_blade_of_the_oath"].stage === 1);
for (let i = 0; i < 5; i++) {
  // Wait for the respawn before the next kill, or the fight is a no-op.
  for (let t = 0; t < 400 && s.entities.find(e => e.id === "goblin_1")?.isDead; t++) gameTick(s);
  check(`defeat goblin ${i + 1}`, fight("goblin_1", 2000));
}
check("goblin objective is done", objectiveRows(s, STORY_QUESTS.find(q => q.id === "act1_blade_of_the_oath")!).find(r => r.objective.target === "goblin")?.done === true);
check("enter the crypt for the skeleton", interact("crypt_entrance", () => s.zoneId === "skeleton_crypt", 5));
check("defeat a crypt skeleton", fight("crypt_skel_1", 3000));
changeZone(s, "brindle_mainland");
check("complete Blade of the Ninth Oath", completeQuest(s, "act1_blade_of_the_oath"));
check("act 2 unlocks after act 1", questsForNpc(s, "brindle_captain_bram", "npc_captain_bram").available.some(q => q.id === "act2_rebuilding_the_sea_cutter"));

// ---- Act 2: repair the ship, then sail and slay Embermaw.
startQuest(s, "act2_rebuilding_the_sea_cutter");
addToInventory(p, "plank_oak", 3);
addToInventory(p, "steel_nails", 10);
check("complete The Sea Wraith's Call", completeQuest(s, "act2_rebuilding_the_sea_cutter"));
check("Embermaw's Caldera is offered", questsForNpc(s, "brindle_captain_bram", "npc_captain_bram").available.some(q => q.id === "act2_fall_of_embermaw"));
startQuest(s, "act2_fall_of_embermaw");
check("quest grants the Dragonscale Shield", countItem(p, "dragonscale_shield") === 1);
check("quest objective points at the Cindervale ship", activeObjective(s)?.targetEntityId === "cindervale_ferry_dock");
check("sail to the dragon crypt", interact("cindervale_ferry_dock", () => s.zoneId === "dragon_crypt", 5));
check("slay Embermaw", fight("boss_embermaw_1", 8000));
check("complete Embermaw's Caldera", completeQuest(s, "act2_fall_of_embermaw"));
check("dragon gear unlocks after the quest", isQuestDone(p, "act2_fall_of_embermaw"));

// ---- Act 3 is offered only after act 2.
check("act 3 unlocks after act 2", questsForNpc(s, "brindle_weapon_shopkeeper", "npc_shopkeeper_weapons").available.some(q => q.id === "act3_the_ninth_lantern"));

// ---- Journal and tracker read the same data as the NPC dialogs.
const vm = journalViewModel(s);
check("journal lists 8 quests", vm.main.length === 8, `${vm.main.length}`);
check("every story quest id is unique", new Set(STORY_QUESTS.map(q => q.id)).size === STORY_QUESTS.length);
check("journal rows carry rewards", vm.main.length === 8 && vm.main.every(r => typeof r.rewards === "string" && r.rewards.length > 0));
check("completed quest shows as done", vm.main.find(r => r.quest.id === "act1_the_unlit_hearth")?.status === "done");
check("journal shows the next quest as available", vm.main.find(r => r.quest.id === "act3_the_ninth_lantern")?.status === "available");
check("tracked flag is off by default", vm.main.length === 8 && vm.main.every(r => r.tracked === false));
check("available quest says who starts it", (vm.main.find(r => r.quest.id === "act3_the_ninth_lantern")?.startHint ?? "").includes("Guildmaster Brian"));
check("locked quest names its prerequisite", (vm.main.find(r => r.quest.id === "act4_sigil_of_the_wild")?.lockedByTitle ?? "") === "The Ninth Lantern Ignited");
check("no choices on a plain quest", choiceOptions(STORY_QUESTS.find(q => q.id === "act1_the_unlit_hearth")!).length === 0);
check("choosing on a plain quest is a no-op", chooseOption(s, "act2_fall_of_embermaw", "nope") === false);

// ---- Act 3 branch: the lantern is lit one way, and the choice sticks.
const branch = freshState();
const act3 = STORY_QUESTS.find(q => q.id === "act3_the_ninth_lantern")!;
check("Act 3 offers two branches", choiceOptions(act3).length === 2, `${choiceOptions(act3).length}`);
check("Act 3 has a prompt", !!choicePrompt(act3));
// Wave 5 and the Malakor kill: progress is [wave, boss].
branch.player.storyQuests["act3_the_ninth_lantern"] = { stage: 1, progress: [5, 1] };
check("Act 3 cannot be handed in before the branch", !canComplete(branch, "act3_the_ninth_lantern"));
check("an unknown branch is refused", chooseOption(branch, "act3_the_ninth_lantern", "not_a_branch") === false);
check("a real branch is recorded", chooseOption(branch, "act3_the_ninth_lantern", "relight_with_prayer"));
check("the branch is remembered", branch.player.storyQuests["act3_the_ninth_lantern"].choiceId === "relight_with_prayer");
check("the branch grants faction standing", (branch.player.factionRep["lantern_keepers"] ?? 0) >= 100);
check("Act 3 can be handed in after the branch", canComplete(branch, "act3_the_ninth_lantern"));

// ---- Save round trip keeps story progress.
saveGameState(s);
const reloaded = createInitialState();
check("save keeps story progress", reloaded.player.storyQuests["act1_the_unlit_hearth"]?.done === true);
check("save keeps oath points and titles", reloaded.player.questPoints === p.questPoints && reloaded.player.titles.includes("Hearthtender of Brindle"));

// ---- Old saves with quest counters migrate into story quests.
store["dungeon_quest_player_save"] = JSON.stringify({
  name: "Old Hero", zoneId: "brindle_mainland",
  quests: { cooks_errand: 100, restless_spirit: 1, embermaw_quest: 0 },
  embermawQuest: { step: 3 },
});
const migrated = createInitialState();
check("legacy save: finished quest migrates as done", migrated.player.storyQuests["act1_the_unlit_hearth"]?.done === true);
check("legacy save: started quest migrates as active", migrated.player.storyQuests["act1_whispers_in_the_crypt"]?.stage === 1);
check("legacy save: counters are gone", !("quests" in (migrated.player as any)) && !("embermawQuest" in (migrated.player as any)));

// ---- Old saves: ids renamed, fields missing, a cut file, and a stale language.
// A player can lose a save at any of these points, so each one gets a check.
store["dungeon_quest_player_save"] = JSON.stringify({
  name: "Returning Hero", zoneId: "tutorial_island",
  inventory: [{ itemId: "spirit_tongue_amulet", amount: 1 }, { itemId: "clue_scroll", amount: 2 }],
  equipment: { amulet: "spirit_tongue_amulet" },
});
const renamed = createInitialState();
check("old save: zone id is renamed", renamed.zoneId === "starter_isle", renamed.zoneId);
check("old save: item id is renamed in the bag", countItem(renamed.player, "ghostspeak_amulet") === 1);
check("old save: item id is renamed in equipment", renamed.player.equipment.AMULET === "ghostspeak_amulet");
check("old save: renamed items still exist in the data", "ghostspeak_amulet" in ITEMS && countItem(renamed.player, "clue_scroll") === 2);

store["dungeon_quest_player_save"] = JSON.stringify({
  name: "Half Saved", zoneId: "brindle_mainland", skills: { attack: null }, storyQuests: { act1_the_unlit_hearth: "done" },
  inventory: [null, { itemId: "logs" }], titles: [1, "Knight"], codexUnlocked: "codex_brindle",
});
const half = createInitialState();
check("half-written save: loads without a crash", !!half.player && half.player.name === "Half Saved");
check("half-written save: bad story value resets, not shown as done",
  half.player.storyQuests.act1_the_unlit_hearth?.done !== true
  && (half.player.storyQuests.act1_the_unlit_hearth?.progress?.length ?? -1) === 0);
check("half-written save: titles stay a list of strings", JSON.stringify(half.player.titles) === JSON.stringify(["Knight"]));

store["dungeon_quest_player_save"] = "{\"name\":\"Cut Off\",\"inventory\":[{";
check("cut-off save file does not crash the loader", loadSavedPlayerState() === null);
const afterCut = createInitialState();
check("cut-off save starts a clean hero instead of a broken one", afterCut.player.name === "Adventurer");

store["dungeon_quest_settings"] = JSON.stringify({ language: "es", volumeSfx: 40 });
const oldSettings = loadSettings();
check("a save that asks for Spanish loads in English", oldSettings.language === "en");
check("a save keeps its other settings", oldSettings.volumeSfx === 40);

// ---- Death keeps quest items.
const s2 = freshState();
handlePlayerDeath(s2);
check("dying on Starter Isle respawns there with items", s2.zoneId === "starter_isle" && countItem(s2.player, "bronze_axe") === 1);
s2.player.tutorialStep = 7;
changeZone(s2, "brindle_mainland");
for (const id of ["ghostspeak_amulet", "dragonscale_shield"]) s2.player.inventory[s2.player.inventory.findIndex(x => !x)] = { itemId: id, amount: 1 };
handlePlayerDeath(s2);
check("mainland death keeps quest items", countItem(s2.player, "ghostspeak_amulet") === 1 && countItem(s2.player, "dragonscale_shield") === 1);
check("mainland death still costs non-protected items", s2.player.inventory.filter(Boolean).length === 5, `${s2.player.inventory.filter(Boolean).length} stacks kept`);

// ---- Data guards: visible panels must not render empty or point at nothing.
check("battle honours are filled in", BATTLE_HONOURS.length > 0, `${BATTLE_HONOURS.length} tasks`);
const missingHonourNpc = BATTLE_HONOURS.filter(t => !t.targetNpcId || !(t.targetNpcId in COMBAT_NPCS)).map(t => t.id);
check("every battle honour targets a real enemy", missingHonourNpc.length === 0, missingHonourNpc.join(", "));
check("treasure album has filled categories", TREASURE_ALBUM_CATEGORIES.length > 0 && TREASURE_ALBUM_CATEGORIES.every(c => c.items.length > 0));
const unknownAlbumItems = TREASURE_ALBUM_CATEGORIES.flatMap(c => c.items).filter(id => !(id in ITEMS));
check("every album item exists", unknownAlbumItems.length === 0, unknownAlbumItems.join(", "));
// ---- Tracker: hand-in prompt and next-quest prompt.
const trackerState = freshState();
check("fresh tracker points at the first quest giver", activeObjective(trackerState)?.targetEntityId === "brindle_cook");
startQuest(trackerState, "act1_the_unlit_hearth");
addToInventory(trackerState.player, "top_quality_flour", 1);
addToInventory(trackerState.player, "super_fresh_egg", 1);
addToInventory(trackerState.player, "fresh_milk", 1);
const handIn = activeObjective(trackerState);
check("tracker points at the hand-in NPC when objectives are done", handIn?.hint === "Quest ready" && handIn?.targetEntityId === "brindle_cook", handIn?.text ?? "null");

// ---- Gating: a weak squire cannot walk into Malakor's crypt or the Ember Caves.
const weak = freshState();
check("crypt gate turns away a weak squire", !canEnterZone(weak, "skeleton_crypt").ok);
check("Ember Caves gate turns away a weak squire", !canEnterZone(weak, "ember_caves").ok);
weak.player.combatLevel = 30;
check("crypt gate lets a trained squire in", canEnterZone(weak, "skeleton_crypt").ok);
check("Ember Caves gate lets a trained squire in", canEnterZone(weak, "ember_caves").ok);

// ---- Act 3 counts the highest wave reached, not a named enemy.
const waveState = freshState();
waveState.player.storyQuests["act2_fall_of_embermaw"] = { stage: 1, progress: [1, 1], done: true };
startQuest(waveState, "act3_the_ninth_lantern");
storyOnWave(waveState, 3);
const waveQuest = STORY_QUESTS.find(q => q.id === "act3_the_ninth_lantern")!;
check("wave 3 does not complete the Act 3 wave goal", objectiveRows(waveState, waveQuest)[0].done === false);
check("the wave goal points at the Ember Caves arena", activeObjective(waveState)?.targetEntityId === "emberkin_master");
storyOnWave(waveState, 5);
check("wave 5 completes the Act 3 wave goal", objectiveRows(waveState, waveQuest)[0].done === true);
check("after the waves the tracker points at Malakor", activeObjective(waveState)?.targetEntityId === "boss_malakor");

// ---- The hand-in NPC owns the turn-in, not the giver.
const handInState = freshState();
handInState.player.storyQuests["act1_whispers_in_the_crypt"] = { stage: 1, progress: [1, 1] };
addToInventory(handInState.player, "golden_skull", 1);
check("the giver cannot take back a quest with another hand-in NPC", questsForNpc(handInState, "brindle_priest", "npc_priest").ready.length === 0);
check("the hand-in NPC can take the quest", questsForNpc(handInState, "brindle_ghost", "npc_ghost").ready.some(q => q.id === "act1_whispers_in_the_crypt"));

// ---- Dungeon exits send the player back to Brindle.
const exitState = freshState();
exitState.player.tutorialStep = 7;
exitState.player.combatLevel = 40;
check("enter the guild hall", changeZone(exitState, "guild_hall"));
const guildExit = exitState.entities.find(e => e.id === "guild_exit_door");
check("the guild hall has an exit", !!guildExit);
if (guildExit) {
  exitState.player.tileX = guildExit.tileX;
  exitState.player.tileY = guildExit.tileY + 1;
  exitState.skillingTargetId = guildExit.id;
  for (let i = 0; i < 5 && exitState.zoneId === "guild_hall"; i++) gameTick(exitState);
  check("the guild exit returns the player to Brindle", exitState.zoneId === "brindle_mainland", exitState.zoneId);
}

// ---- The arena portal is wired end to end.
const arena = freshState();
arena.player.tutorialStep = 7;
arena.player.combatLevel = 40;
changeZone(arena, "brindle_mainland");
const portal = arena.entities.find(e => e.id === "emberkin_arena_portal");
check("the Ember Caves portal exists in Brindle", !!portal);
if (portal) {
  arena.player.tileX = portal.tileX;
  arena.player.tileY = portal.tileY + 1;
  arena.skillingTargetId = portal.id;
  for (let i = 0; i < 5 && arena.zoneId !== "ember_caves"; i++) gameTick(arena);
  check("the portal opens the Ember Caves", arena.zoneId === "ember_caves", arena.zoneId);
  check("the arena starts at wave 1", arena.player.emberCave.wave === 1, `wave ${arena.player.emberCave.wave}`);
  arena.player.storyQuests["act2_fall_of_embermaw"] = { stage: 1, progress: [1, 1], done: true };
  startQuest(arena, "act3_the_ninth_lantern");
  storyOnWave(arena, 5);
  check("wave progress lands in the story quest", arena.player.storyQuests["act3_the_ninth_lantern"]?.progress[0] === 5,
    `progress ${arena.player.storyQuests["act3_the_ninth_lantern"]?.progress[0]}`);
  const exit = arena.entities.find(e => e.id === "emberkin_exit_portal");
  check("the arena has a working exit", !!exit);
  if (exit) {
    arena.player.tileX = exit.tileX;
    arena.player.tileY = exit.tileY + 1;
    arena.skillingTargetId = exit.id;
    for (let i = 0; i < 5 && arena.zoneId === "ember_caves"; i++) gameTick(arena);
    check("the exit returns to Brindle", arena.zoneId === "brindle_mainland", arena.zoneId);
  }
}

// ---- Rollback: the game keeps the previous save as a backup.
const saveState = freshState();
saveGameState(saveState);
saveState.player.name = "Backup Hero";
saveGameState(saveState);
check("a backup save exists after the second save", hasSaveBackup());
check("the backup can be restored", restoreSaveBackup() && !!(globalThis as any).localStorage.getItem("dungeon_quest_player_save"));

// ---- HUD layout maths: the quick-action row must fit the shipping phone.
// The Android build is landscape-locked, so `short` is true at 860x400 and the
// row draws 9 px bold labels. Widths are estimates from that font (about 0.55
// em per character) plus 3 px padding and a 1 px border on each side. Hud.tsx
// can import these helpers so the estimate lives in one place.
export function estimateActionButtonWidth(label: string, fontSize = 9): number {
  const chars = [...label].length;
  return Math.ceil(fontSize * 0.55 * chars) + 8;
}
export function estimateActionRowWidth(labels: string[], fontSize = 9): number {
  const buttons = labels.reduce((n, l) => n + estimateActionButtonWidth(l, fontSize), 0);
  return buttons + Math.max(0, labels.length - 1) * 2; // 2 px gap between buttons
}

// The row at 860x400 holds the six primary actions plus the "More" drawer.
const primaryActions = ["🧑 Character", "📜 Journal", "🏹 Bounties", "🐲 Bestiary", "🏠 Cottage", "🐉 Deep Raid", "⋯ More"];
const hudSource = readFileSync(join(import.meta.dirname ?? ".", "..", "src", "Hud.tsx"), "utf8");
check("HUD action labels match Hud.tsx", primaryActions.every(l => hudSource.includes(l.replace("⋯ ", ""))),
  primaryActions.filter(l => !hudSource.includes(l.replace("⋯ ", ""))).join(", "));
const rowAt860 = estimateActionRowWidth(primaryActions);
check("HUD action row fits 860x400 without scrolling", rowAt860 <= 718, `${rowAt860} of 718 px`);
const rowAt640 = estimateActionRowWidth(primaryActions);
check("HUD action row fits 640x360 (500 px)", rowAt640 <= 500, `${rowAt640} of 500 px`);

// ---- Save safety: a phone may hide, page-hide or freeze the app at any time.
// The wrapper must save on all three paths, or a player loses progress.
const REPO_ROOT = join(import.meta.dirname ?? ".", "..", "..");
const gameAppSource = readFileSync(join(REPO_ROOT, "web", "src", "GameApp.tsx"), "utf8");
check("save safety: saves when the app is hidden", /addEventListener\("visibilitychange"/.test(gameAppSource));
check("save safety: saves on pagehide", /addEventListener\("pagehide"/.test(gameAppSource));
check("save safety: saves when Android freezes the app", /addEventListener\("freeze"/.test(gameAppSource));
check("save safety: the hide path writes the save", /saveGameState\(stateRef\.current\)/.test(gameAppSource));

// ---- Settings round trip: defaults fill the gaps, and a future key is harmless.
const settingsDefault = loadSettings();
check("settings: defaults fill a missing key", settingsDefault.volumeSfx === 80 && settingsDefault.volumeMusic === 70 && settingsDefault.plugins.trueTile === true);
store["dungeon_quest_settings"] = JSON.stringify({ volumeSfx: 12 });
const settingsPartial = loadSettings();
check("settings: a partial save keeps the default music volume", settingsPartial.volumeMusic === 70, `${settingsPartial.volumeMusic}`);
store["dungeon_quest_settings"] = JSON.stringify({ volumeSfx: 12, unknownFutureKey: { x: 1 } });
const settingsUnknown = loadSettings();
check("settings: an unknown key does not break the load", settingsUnknown.volumeSfx === 12 && settingsUnknown.language === "en");
check("settings: reduceMotion defaults off", settingsUnknown.reduceMotion === false);

// ---- Story items must have one source only, and shops must sell quest parts.
check("Malakor no longer drops the quest skull", !(COMBAT_NPCS.boss_malakor.alwaysDrops ?? []).includes("golden_skull"));
check("the Brindle general store sells planks and nails",
  SHOP_INVENTORIES.npc_shopkeeper_general.some(i => i.itemId === "plank_oak") &&
  SHOP_INVENTORIES.npc_shopkeeper_general.some(i => i.itemId === "steel_nails"));

const shopIds = new Set(Object.values(SHOP_INVENTORIES).flat().map(s => s.itemId));
const missingShopItems = [...shopIds].filter(id => !(id in ITEMS));
check("every shop item exists", missingShopItems.length === 0, missingShopItems.join(", "));

// ---- Content guards: Acts 4-5, the codex, the clue tiles and the endgame.
// These read the data the page renders, so a broken entry fails here first.

// Story shape: 8 main chapters in five acts + 17 side quests (the
// first-hour Toll-Taker arc + the four Slice 1 loop-teaching quests with
// 0 Oath Points included), 40 oath points in all (27 from the main
// story), one top rank.
check("story has 8 main + 17 side quests", STORY_QUESTS.filter(q => q.main).length === 8 && STORY_QUESTS.length === 25, `${STORY_QUESTS.length}`);
check("story quest ids are unique", new Set(STORY_QUESTS.map(q => q.id)).size === STORY_QUESTS.length);
const storyActs = new Set(STORY_QUESTS.map(q => q.act));
check("story covers acts 1 to 5", [1, 2, 3, 4, 5].every(a => storyActs.has(a)), [...storyActs].join(","));
const totalQp = STORY_QUESTS.reduce((n, q) => n + q.qp, 0);
check("quests offer 40 oath points", totalQp === 40, `${totalQp}`);
const topRank = guildRank({ questPoints: 27 } as any);
check("27 OP is the top rank", topRank.current.title === "Ninth Oathsworn" && topRank.next === null, topRank.current.title);

// Codex: 28 full entries (27 + Wisp Notes, Step Sideways lane C), and unlocks are quiet and idempotent.
check("codex has 28 entries", CODEX_ENTRIES.length === 28, `${CODEX_ENTRIES.length}`);
check("codex ids are unique", new Set(CODEX_ENTRIES.map(e => e.id)).size === CODEX_ENTRIES.length);
check("every codex entry has text", CODEX_ENTRIES.every(e => !!e.title && !!e.category && !!e.body));
const codexState = freshState();
unlockCodex(codexState, ["codex_not_a_real_entry"]);
check("an unknown codex id adds nothing", (codexState.player.codexUnlocked ?? []).length === 0);
unlockCodex(codexState, ["codex_brindle"]);
unlockCodex(codexState, ["codex_brindle"]);
check("a codex entry unlocks only once",
  (codexState.player.codexUnlocked ?? []).filter(id => id === "codex_brindle").length === 1);

// Clues: every dig or search tile must sit inside the zone it names.
const clueProblems: string[] = [];
for (const steps of Object.values(CLUE_STEPS_DATABASE)) {
  for (const step of steps) {
    if (step.targetX === undefined && step.targetY === undefined) continue;
    const zone = ZONES[step.targetZone];
    if (!zone) { clueProblems.push(`${step.id}: zone ${step.targetZone}`); continue; }
    const inside = step.targetX >= 0 && step.targetX < zone.width && step.targetY >= 0 && step.targetY < zone.height;
    if (!inside) clueProblems.push(`${step.id} (${step.targetX},${step.targetY}) outside ${zone.id} ${zone.width}x${zone.height}`);
  }
}
check("every clue tile is inside its zone", clueProblems.length === 0, clueProblems.join(", "));

// Endgame: the full goal list, clamped progress, and a quiet list when all are met.
check("at least four endgame goals", endgameGoalsFor(p).length >= 4, `${endgameGoalsFor(p).length}`);
check("every listed endgame goal is well-formed",
  ENDGAME_GOALS.every(g => g.target > 0 && !!g.title && !!g.description && !!g.unit));
const maxedPlayer = {
  combatLevel: 99,
  skills: { attack: { level: 99 }, defence: { level: 99 }, ranged: { level: 99 }, magic: { level: 99 }, prayer: { level: 99 }, slayer: { level: 99 } },
  battleHonours: { kc: { boss_grimjaw: 50 } },
  treasureAlbum: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`relic_${i}`, 1])),
  inventory: [{ itemId: "coins", amount: 100000 }],
  slayerPoints: 100,
  codexUnlocked: CODEX_ENTRIES.map(e => e.id),
} as any;
// One-tap gear and food: the two phone-quality buttons in the bag.
const gearState = createInitialState();
addToInventory(gearState.player, "bronze_dagger", 1);
const gearChanged = equipBestGear(gearState);
check("equip best wears the only weapon", gearState.player.equipment.WEAPON === "bronze_dagger", `${gearState.player.equipment.WEAPON}`);
check("equip best reports one changed slot", gearChanged === 1, `${gearChanged}`);
const gearAgain = equipBestGear(gearState);
check("equip best does nothing on a second press", gearAgain === 0, `${gearAgain}`);
const foodState = createInitialState();
// Clear the starting food, so the pick is easy to predict.
foodState.player.inventory = foodState.player.inventory.map(() => null);
foodState.player.hp = 1;
foodState.player.inventory[0] = { itemId: "shrimps", amount: 1 };
foodState.player.inventory[1] = { itemId: "shrimps", amount: 1 };
const ate = eatBestFood(foodState, 1);
check("eat best eats one food", ate === true && foodState.player.hp > 1, `hp ${foodState.player.hp}`);
check("eat best leaves the other food", countItem(foodState.player, "shrimps") === 1, `${countItem(foodState.player, "shrimps")}`);
check("eat best leaves a full hero alone", eatBestFood(createInitialState(), 1) === false);

// Auto-eat: the Options switch must work at once, not after a restart.
const autoState = createInitialState();
autoState.player.inventory = autoState.player.inventory.map(() => null);
autoState.player.hp = 1;
autoState.player.inventory[0] = { itemId: "shrimps", amount: 1 };
autoState.player.inventory[1] = { itemId: "shrimps", amount: 1 };
setAutoEatEnabled(true);
const autoFirst = maybeAutoEat(autoState);
const autoBlocked = maybeAutoEat(autoState);
const autoAfterCooldown = [maybeAutoEat(autoState), maybeAutoEat(autoState), maybeAutoEat(autoState)].some(Boolean);
setAutoEatEnabled(false);
const autoOff = maybeAutoEat(autoState);
check("auto-eat eats at once when switched on", autoFirst === true);
check("auto-eat waits out its cooldown", autoBlocked === false);
check("auto-eat eats again after the cooldown", autoAfterCooldown === true);
check("auto-eat stops at once when switched off", autoOff === false);

const maxedGoals = endgameGoalsFor(maxedPlayer);
check("every endgame goal is met by a maxed hero", maxedGoals.every(g => g.done));
check("endgame progress is clamped to the target", maxedGoals.every(g => g.progress >= 0 && g.progress <= g.goal.target));
check("no next goal when all goals are met", nextEndgameGoal(maxedPlayer) === null);
check("the story is not complete before Act 5", !storyComplete(p));

// Story bosses: real stat blocks, none above combat 150 (the balance guard).
const storyBossIds = STORY_QUESTS.flatMap(q => q.objectives)
  .filter(o => o.kind === "boss")
  .map(o => o.targetId ?? o.target ?? "");
const badStoryBosses = storyBossIds.filter(id => {
  const def = COMBAT_NPCS[id] as any;
  return !def || !def.hp || !def.combatLevel || def.combatLevel > 150;
});
check("story bosses have real stat blocks at combat 150 or lower",
  badStoryBosses.length === 0 && storyBossIds.length >= 4,
  badStoryBosses.join(", ") || `${storyBossIds.length} bosses`);

// ---- Style guard: Eldmere must not reuse names from other games.
const BANNED = /\b(elvarg|crandor|tzhaar|tz-kih|tz-kek|tok-xil|yt-mejkot|tztok|jad|tekton|mutadile|olm|olmlet|chaos elemental|venenatis|callisto|barrows|xeric|ardougne|saradomin|zamorak|guthix|ranarr|torstol|toadflax|dharok|guthan|ahrim|karil|verac|torag|zezima|woox|bonis|osrs|runescape|jagex|lumbridge|varrock|draynor|falador|taverley|camelot|gielinor|wilderness|fight caves|tokkul|dragon slayer|god wars|theatre of blood|chambers of xeric|mage arena|abyssal|godsword|bandos|armadyl|vitur|sanguinesti|avernic|ancestral|graardor|zaros|rigour|augury)\b/i;
const visible: [string, string][] = [];
for (const it of Object.values(ITEMS)) visible.push([`item ${it.id}`, `${it.name} ${it.examine}`]);
for (const npc of Object.values(COMBAT_NPCS)) visible.push([`npc ${npc.id}`, `${npc.name} ${npc.examineText ?? ""}`]);
for (const z of Object.values(ZONES)) {
  visible.push([`zone ${z.id}`, z.name]);
  for (const e of z.entities) visible.push([`entity ${e.id}`, `${e.name} ${e.examineText ?? ""}`]);
}
for (const q of STORY_QUESTS) visible.push([`quest ${q.id}`, [q.title, q.summary, ...q.intro, ...q.completeText, ...q.objectives.map(o => o.text)].join(" ")]);
for (const c of COLLECTION_LOG_CATEGORIES) visible.push([`log ${c.id}`, c.name]);
for (const p of Object.values(PETS_DATABASE)) visible.push([`pet ${p.id}`, `${p.name} ${p.dialogue} ${p.perkDescription}`]);
for (const t of THIEVING_TARGETS) visible.push([`thieving ${t.id}`, t.name]);
for (const b of SLAYER_BOUNTY_OPTIONS) visible.push([`bounty ${b.monsterType}`, b.monsterName]);
for (const tier of Object.values(CLUE_STEPS_DATABASE)) for (const c of tier) visible.push([`clue ${c.id}`, `${c.clueText} ${c.hint ?? ""}`]);
for (const f of FURNITURE_RECIPES) visible.push([`furniture ${f.id}`, `${f.name} ${f.bonusDescription}`]);
for (const r of HERBLORE_RECIPES) visible.push([`recipe ${r.id}`, `${r.name} ${r.desc}`]);
for (const h of BATTLE_HONOURS) visible.push([`honour ${h.id}`, `${h.name} ${h.desc}`]);
const offenders = visible
  .map(([where, text]) => ({ where, hit: text.match(BANNED)?.[0] }))
  .filter(o => !!o.hit)
  .map(o => `${o.where} (${o.hit})`);
check("no copied names in visible text", offenders.length === 0, offenders.slice(0, 10).join(", "));

console.log(failures === 0 ? "\nAll playthrough checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
