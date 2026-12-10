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

import {
  createInitialState, countItem, equipItem, changeZone, addXp, handlePlayerDeath,
  addToInventory, saveGameState, loadSavedPlayerState, ensureStoryState,
  applyPlayerCrit, mitigatePlayerDamage, playerDerivedStats, equipmentBonusAccessor,
  doAgilityObstacle, pickpocketTarget, reclaimGravestone, pickupGroundItem, type GameState,
} from "../src/engine";
import {
  availableQuests, startQuest, canComplete, completeQuest, chooseOption, choiceOptions,
  storyOnKill, storyOnTalk, storyOnVisit, journalViewModel, storyTrackerObjective,
  acceptBounty, completeBounty, restAtInn, guildRank, reputationTier, worldFlavor,
  allStoryQuests, objectiveProgress,
} from "../src/storyEngine";
import { deriveStats, NEW_SKILLS } from "../src/characterStats";
import { canEnterZone, checkGate, bossRecommendation } from "../src/progressionEngine";
import { rollAndDropKillLoot, casketOddsText, openCasketItem, isCasketItem } from "../src/lootEngine";
import { createSeededRng } from "../src/loot";
import { getXpForLevel, getLevelForXp, RESOURCES, FISHING_SPOTS, SLAYER_BOUNTY_OPTIONS } from "../src/data/gameConfig";
import { gameTick } from "../src/tick";
import {
  talkTutorialNpc, startCooksErrand, completeCooksErrand, wantsToMilkCow,
  startRestlessSpirit, completeRestlessSpirit, startEmbermawQuest, completeEmbermawQuest, mainlandObjective,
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

// ---- Starter Isle
check("starts on Starter Isle", s.zoneId === "starter_isle");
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

// ---- The Cook's Errand
startCooksErrand(s);
check("cook quest started", p.quests.cooks_errand === 1);
check("objective points at an ingredient", mainlandObjective(p)?.targetEntityId === "brindle_flour_bin");
check("cow is milkable during quest", wantsToMilkCow(p));
check("milk cow", interact("cow_1", () => countItem(p, "fresh_milk") > 0, 50));
check("collect egg", interact("egg_nest", () => countItem(p, "super_fresh_egg") > 0, 50));
check("collect flour", interact("brindle_flour_bin", () => countItem(p, "top_quality_flour") > 0, 50));
const coinsBefore = countItem(p, "coins");
check("complete The Cook's Errand", completeCooksErrand(s) && p.quests.cooks_errand === 100);
check("reward is not granted twice", !completeCooksErrand(s) && countItem(p, "coins") === coinsBefore + 500);

// ---- The Restless Spirit
startRestlessSpirit(s);
check("ghost quest started with amulet", p.quests.restless_spirit === 1 && countItem(p, "spirit_tongue_amulet") === 1);
// lose the amulet: the priest must replace it
const slot = p.inventory.findIndex(x => x?.itemId === "spirit_tongue_amulet");
p.inventory[slot] = null;
startRestlessSpirit(s);
check("priest replaces a lost amulet", countItem(p, "spirit_tongue_amulet") === 1);
check("equip amulet", equip("spirit_tongue_amulet"));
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
check("complete Restless Spirit", completeRestlessSpirit(s) && p.quests.restless_spirit === 100);

// ---- Embermaw's Fall
startEmbermawQuest(s);
check("dragon quest started with shield", p.quests.embermaw_quest === 1 && countItem(p, "dragonscale_shield") === 1);
check("equip dragonscale shield", equip("dragonscale_shield"));
check("sail to Cindervale", interact("cindervale_ferry_dock", () => s.zoneId === "dragon_crypt", 5));
check("slay Embermaw", fight("boss_embermaw_1", 8000) && p.quests.embermaw_quest === 2);
changeZone(s, "brindle_mainland");
check("complete Embermaw's Fall", completeEmbermawQuest(s) && p.quests.embermaw_quest === 100);
// ---- Death keeps quest items
const s2: GameState = createInitialState();
handlePlayerDeath(s2);
check("dying on Starter Isle respawns on the island with items", s2.zoneId === "starter_isle" && countItem(s2.player, "bronze_axe") === 1);
changeZone(s2, "brindle_mainland");
s2.player.quests.starter_isle = 100;
for (const id of ["spirit_tongue_amulet", "dragonscale_shield"]) s2.player.inventory[s2.player.inventory.findIndex(x => !x)] = { itemId: id, amount: 1 };
handlePlayerDeath(s2);
check("mainland death keeps quest items", countItem(s2.player, "spirit_tongue_amulet") === 1 && countItem(s2.player, "dragonscale_shield") === 1);
check("mainland death still costs non-protected items", s2.player.inventory.filter(Boolean).length === 5, `${s2.player.inventory.filter(Boolean).length} stacks kept`);

check("quest points total 4", p.questPoints === 4, `got ${p.questPoints}`);


// ---- Story engine: full chain headless completion via engine API
{
  const ss = createInitialState();
  const sp = ss.player;
  sp.quests.cooks_errand = 100; // story_01 prereq is the legacy quest
  check("story quest available after legacy prereq", availableQuests(ss).some(q => q.id === "story_01_hearth_gone_cold"));
  let completed = 0;
  for (const quest of allStoryQuests()) {
    if (quest.prereqQuestId && !sp.storyQuests[quest.prereqQuestId]?.done && (sp.quests[quest.prereqQuestId] ?? 0) < 100) {
      sp.quests[quest.prereqQuestId] = 100; // side quests may gate on later story beats
    }
    if (!startQuest(ss, quest.id)) { check(`start ${quest.id}`, false); continue; }
    sp.inventory = sp.inventory.map(x => x?.itemId === "coins" ? x : null);
    for (const o of quest.objectives) {
      const n = o.count ?? 1;
      if (o.kind === "talk") for (let i = 0; i < n; i++) storyOnTalk(ss, o.targetId);
      else if (o.kind === "kill" || o.kind === "boss") for (let i = 0; i < n; i++) storyOnKill(ss, o.targetId);
      else if (o.kind === "visit") storyOnVisit(ss, o.targetId);
      else if (o.kind === "collect") addToInventory(sp, o.targetId, n);
      else if (o.kind === "skill") addXp(sp, o.targetId, getXpForLevel(n));
    }
    const opts = choiceOptions(quest);
    if (opts.length > 0) check(`choice recorded ${quest.id}`, chooseOption(ss, quest.id, opts[0].id) && !chooseOption(ss, quest.id, opts[0].id));
    const qpBefore = sp.questPoints;
    const ok = canComplete(ss, quest.id) && completeQuest(ss, quest.id);
    check(`complete ${quest.id}`, ok, objectiveProgress(ss, quest).filter(o => !o.done).map(o => o.objective.text).join("; "));
    if (ok) completed++;
    check(`rewards once ${quest.id}`, !completeQuest(ss, quest.id) && sp.questPoints === qpBefore + (quest.rewards.questPoints ?? 0));
  }
  check("all story quests completable", completed === allStoryQuests().length, `${completed}/${allStoryQuests().length}`);
  check("codex unlocked by story", sp.codexUnlocked.length > 0, `${sp.codexUnlocked.length} entries`);
  check("faction rep applied", Object.values(sp.factionRep).some(v => v !== 0));
  check("guild rank derived from QP", guildRank(sp).current !== null, `QP ${sp.questPoints}`);
  const vm = journalViewModel(ss);
  check("journal view-model", vm.main.length > 0 && vm.side.length > 0 && vm.codex.length > 0 && vm.factions.length === 5);
  check("reputation tiers", reputationTier(0) === "Neutral" && reputationTier(500) === "Revered" && reputationTier(-100) === "Hostile");
  check("world flavor cosmetic", typeof worldFlavor(ss).label === "string" && worldFlavor(ss).label.length > 0);
}

// ---- Bounties + inn rest + tracker
{
  const bs = createInitialState();
  bs.player.quests.cooks_errand = 100;
  startQuest(bs, "story_01_hearth_gone_cold");
  check("tracker shows story objective", (storyTrackerObjective(bs)?.text ?? "").includes("Hearth"));
  check("bounty accept", acceptBounty(bs, "bounty_goblin_scum") && !acceptBounty(bs, "bounty_goblin_scum"));
  for (let i = 0; i < 10; i++) storyOnKill(bs, "goblin");
  const coinsBefore = countItem(bs.player, "coins");
  check("bounty claim pays once", completeBounty(bs, "bounty_goblin_scum") && countItem(bs.player, "coins") === coinsBefore + 500 && !completeBounty(bs, "bounty_goblin_scum"));
  check("bounty repeatable", acceptBounty(bs, "bounty_goblin_scum"));
  bs.player.hp = 1; bs.player.prayer = 0;
  const coins2 = countItem(bs.player, "coins");
  check("inn rest heals for coins", restAtInn(bs) && bs.player.hp === bs.player.maxHp && countItem(bs.player, "coins") === coins2 - 15);
  check("inn rest refuses when rested", !restAtInn(bs));
}

// ---- Save migration: old save shape gains story state + new skills
{
  const oldSave = {
    name: "Oldtimer", tileX: 20, tileY: 21, hp: 10, maxHp: 10, prayer: 1, maxPrayer: 1,
    skills: { attack: { xp: 1154, level: 10 }, cooking: { xp: 500, level: 5 } },
    inventory: [{ itemId: "coins", amount: 777 }], equipment: {}, bank: {},
    zoneId: "brindle_mainland", tutorialStep: 8,
    quests: { cooks_errand: 100 }, questPoints: 1,
  };
  localStorage.setItem("dungeon_quest_player_save", JSON.stringify(oldSave));
  const ms = createInitialState();
  check("old save loads", ms.player.name === "Oldtimer" && countItem(ms.player, "coins") === 777);
  check("old save gains story state", !!ms.player.storyQuests && !!ms.player.factionRep && Array.isArray(ms.player.titles) && Array.isArray(ms.player.codexUnlocked) && !!ms.player.bounties);
  check("old save gains new skills at lvl 1", NEW_SKILLS.every(sk => ms.player.skills[sk.id]?.level === 1), NEW_SKILLS.map(sk => sk.id).join(","));
  check("old save keeps existing skills", ms.player.skills.attack.level === 10 && ms.player.skills.cooking.xp === 500);
  ms.player.storyQuests["story_01_hearth_gone_cold"] = { stage: 1, progress: [5, 0, 0] };
  ms.player.factionRep["emberkin"] = 40;
  saveGameState(ms);
  const roundTrip = loadSavedPlayerState() as any;
  check("export/import preserves story state", roundTrip.storyQuests["story_01_hearth_gone_cold"].stage === 1 && roundTrip.factionRep.emberkin === 40);
  localStorage.removeItem("dungeon_quest_player_save");
  const junk: any = { skills: {}, storyQuests: "nope", titles: [42, "Real Title"] };
  ensureStoryState(junk);
  check("ensureStoryState sanitizes junk", typeof junk.storyQuests === "object" && junk.titles.length === 1 && junk.skills.endurance.level === 1);
}

// ---- Character stats in combat + new-skill XP
{
  const cs = createInitialState();
  const stats = deriveStats(cs.player, equipmentBonusAccessor(cs.player));
  check("deriveStats shape", stats.critChance > 0 && stats.critMultiplier >= 1.5 && stats.attributes.might >= 1 && stats.resistances.fire >= 0);
  const crit = applyPlayerCrit(cs.player, 100, 0); // roll 0 always crits (chance > 0)
  check("crit deterministic roll", crit.crit && crit.damage > 100, `${crit.damage}`);
  const noCrit = applyPlayerCrit(cs.player, 100, 0.999);
  check("no-crit deterministic roll", !noCrit.crit && noCrit.damage === 100);
  addXp(cs.player, "endurance", getXpForLevel(50));
  addXp(cs.player, "defence", getXpForLevel(50));
  const mitigated = mitigatePlayerDamage(cs.player, 100);
  check("mitigation reduces damage", mitigated < 100 && mitigated >= 1, `${mitigated}`);
  check("fire resistance mitigates dragonfire", mitigatePlayerDamage(cs.player, 100, "fire") <= 100);
  check("new skill xp/level", cs.player.skills.endurance.level === 50);
  check("derived stats reflect training", playerDerivedStats(cs.player).damageReduction > stats.damageReduction);
}

// ---- Progression: gates, death penalty, XP curve
{
  const gs = createInitialState();
  gs.player.quests.starter_isle = 100;
  check("gate blocks grimjaw den", !canEnterZone(gs, "grimjaw_lair").ok && canEnterZone(gs, "grimjaw_lair").message.includes("requires"));
  check("blocked zone change is a no-op", changeZone(gs, "grimjaw_lair") === false && gs.zoneId !== "grimjaw_lair");
  check("skeleton crypt signposted, not blocked", canEnterZone(gs, "skeleton_crypt").ok && canEnterZone(gs, "skeleton_crypt").message.includes("requires"));
  for (const [skill, lvl] of [["attack", 35], ["strength", 35], ["defence", 30], ["hitpoints", 35]] as const) {
    addXp(gs.player, skill, getXpForLevel(lvl));
  }
  check("gate allows when requirements met", checkGate(gs, "grimjaw_lair").ok && changeZone(gs, "grimjaw_lair") === true && gs.zoneId === "grimjaw_lair");
  check("boss recommendation printed", (bossRecommendation("boss_grimjaw") ?? "").includes("45"));
  check("xp curve 99 cap", getXpForLevel(99) === 13034431 && getLevelForXp(999999999) === 99);
  const half = getXpForLevel(92) / getXpForLevel(99);
  check("lvl92 is about half of 99 xp", half > 0.45 && half < 0.55, half.toFixed(3));
  addXp(gs.player, "attack", 999999999);
  check("addXp caps at 99", gs.player.skills.attack.level === 99);
  // death: quest items never lost, rest to gravestone, reclaim for fee
  changeZone(gs, "brindle_mainland");
  gs.player.inventory = new Array(28).fill(null);
  addToInventory(gs.player, "spirit_tongue_amulet", 1);
  addToInventory(gs.player, "coins", 100000);
  addToInventory(gs.player, "dragon_scimitar", 1);
  addToInventory(gs.player, "bread", 5);
  addToInventory(gs.player, "logs", 5);
  addToInventory(gs.player, "trout", 5);
  addToInventory(gs.player, "salmon", 5);
  handlePlayerDeath(gs);
  check("death keeps quest item", countItem(gs.player, "spirit_tongue_amulet") === 1);
  check("death creates gravestone", !!gs.player.gravestone && gs.player.gravestone.items.length > 0);
  const graveCount = gs.player.gravestone!.items.length;
  check("gravestone reclaim", reclaimGravestone(gs) && gs.player.gravestone === null, `${graveCount} stacks`);
  check("reclaimed items back", countItem(gs.player, "bread") + countItem(gs.player, "logs") + countItem(gs.player, "trout") + countItem(gs.player, "salmon") > 0);
}

// ---- XP fountain cooldowns + late-tier nodes + slayer unlock
{
  const as = createInitialState();
  check("agility obstacle works", doAgilityObstacle(as, "brindle_roof_1"));
  check("agility cooldown blocks instant repeat", !doAgilityObstacle(as, "brindle_roof_2"));
  as.tick += 25;
  check("agility cooldown expires", doAgilityObstacle(as, "brindle_roof_2"));
  pickpocketTarget(as, "man");
  const xpAfterFirst = as.player.skills.thieving.xp;
  pickpocketTarget(as, "man");
  check("pickpocket cooldown blocks instant repeat", as.player.skills.thieving.xp === xpAfterFirst);
  check("yew node WC60", RESOURCES.yew_tree?.requiredLevel === 60 && RESOURCES.yew_tree.rewardedItem === "yew_logs");
  check("coal node Mining30", RESOURCES.coal_rock?.requiredLevel === 30 && RESOURCES.coal_rock.rewardedItem === "coal_ore");
  check("harpoon fishing spot", !!FISHING_SPOTS.harpoon_spot && FISHING_SPOTS.harpoon_spot.catches.some(c => c.itemId === "raw_shark"));
  check("bloodfiend slayer unlock 50", SLAYER_BOUNTY_OPTIONS.find(o => o.monsterType === "bloodfiend")?.minLevel === 50);
}

// ---- Loot: seeded boss drop, collection log, casket odds + open, affix instance
{
  const ls = createInitialState();
  const drops = rollAndDropKillLoot(ls, "boss_grimjaw", 5, 5, () => 0); // rng 0: every chance roll hits
  check("seeded boss drop includes unique", drops.some(d => d.itemId === "grimjaw_warbrand" && d.chase));
  check("boss loot on ground", ls.groundItems.some(g => g.itemId === "grimjaw_warbrand"));
  const unique = ls.groundItems.find(g => g.itemId === "grimjaw_warbrand")!;
  ls.player.tileX = unique.tileX; ls.player.tileY = unique.tileY;
  pickupGroundItem(ls, unique);
  check("collection log updates on unique", (ls.player.treasureAlbum["grimjaw_warbrand"] ?? 0) >= 1);
  const seeded = rollAndDropKillLoot(ls, "boss_malakor", 5, 5, createSeededRng(42));
  check("seeded rng deterministic", JSON.stringify(seeded) === JSON.stringify(rollAndDropKillLoot(createInitialState(), "boss_malakor", 5, 5, createSeededRng(42))));
  check("casket recognised", isCasketItem("reward_casket_easy"));
  const odds = casketOddsText("reward_casket_easy");
  check("casket odds printed", odds.length > 3 && odds.some(o => o.odds.includes("%")), odds[1]?.odds);
  addToInventory(ls.player, "reward_casket_easy", 1);
  const casketDrops = openCasketItem(ls, "reward_casket_easy", createSeededRng(7));
  check("casket opens and is consumed", casketDrops.length > 0 && countItem(ls.player, "reward_casket_easy") === 0);
  check("casket cannot open unowned", openCasketItem(ls, "reward_casket_easy").length === 0);
  // affix instance survives pickup -> equip -> bonus
  const affixDrop = rollAndDropKillLoot(ls, "goblin", 5, 5, () => 0).find(d => d.affix);
  if (affixDrop) {
    const ground = ls.groundItems.find(g => g.itemId === affixDrop.itemId && (g as any).affix)!;
    pickupGroundItem(ls, ground);
    const idx = ls.player.inventory.findIndex(x => x?.itemId === affixDrop.itemId && (x as any).affix);
    check("affix instance on inventory slot", idx >= 0);
    if (idx >= 0 && equipItem(ls, idx) !== undefined) {
      check("affix instance worn", Object.values(ls.player.equipmentAffixes ?? {}).length > 0);
    }
  } else {
    check("affix drop rolled with rng 0", false);
  }
}

console.log(failures === 0 ? "\nAll playthrough checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
