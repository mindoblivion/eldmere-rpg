// First-hour arc probe: a fresh hero plays the real opening — tutorial,
// The Unlit Hearth, then The Toll-Taker's Bell — and must reach and defeat
// Snagtooth, the first boss, by stepping off his telegraphed Toll Slam
// tiles and eating real food (no HP resets). Also pins: objective direction
// at every step (tracker target resolves + a Walk-to-Goal path exists),
// Boss Codex + cottage trophy unlock, the printed reward granted exactly
// once, and old/existing heroes loading unforced. Seeded, so deterministic.
// Run with `npm run test:first-hour`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, countItem, equipItem, changeZone, findPath, isBlocked,
  eatBestFood, recordBossDefeat, setDisplayedTrophy, saveGameState,
  type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { talkTutorialNpc } from "../src/quests";
import {
  questsForNpc, startQuest, canComplete, completeQuest, activeObjective,
  rewardLine, questById, storyComplete, STORY_QUESTS,
  journalViewModel, trackQuest,
} from "../src/storyEngine";
import { BOSS_CODEX, bossCodexEntry } from "../src/data/bossCodex";
import { COMBAT_NPCS } from "../src/data/gameConfig";
import { ZONES } from "../src/data/zones";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
function freshState(): GameState {
  for (const key of Object.keys(store)) delete store[key];
  return createInitialState();
}

const ARC = "side_the_toll_takers_bell";
const s = freshState();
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
/** Walk-to-Goal, headless: path to the tracker target and walk it. */
function walkToGoal(max = 400): boolean {
  const objective = activeObjective(s);
  if (!objective?.targetEntityId) return false;
  const target = s.entities.find(e =>
    (e.id === objective.targetEntityId || e.type === objective.targetEntityId) && !e.isDead);
  if (!target) return false;
  s.path = findPath(s, p.tileX, p.tileY, target.tileX, target.tileY);
  if (s.path.length === 0
      && Math.max(Math.abs(p.tileX - target.tileX), Math.abs(p.tileY - target.tileY)) > 1) {
    return false;
  }
  let n = 0;
  while (s.path.length > 0 && n < max) { gameTick(s); n++; }
  return Math.max(Math.abs(p.tileX - target.tileX), Math.abs(p.tileY - target.tileY)) <= 1;
}
/** Fight honestly: eat real food, step off telegraphed tiles. */
let telegraphsSeen = 0;
let crossSeen = false;
function fight(id: string, max = 1200) {
  const start = s.entities.find(e => e.id === id);
  if (!start) return false;
  p.tileX = start.tileX; p.tileY = start.tileY + 1;
  s.path = []; s.skillingTargetId = null;
  let n = 0;
  while (n < max) {
    const npc = s.entities.find(e => e.id === id);
    if (!npc || npc.isDead) return true;
    if (p.hp <= 0) return false;
    eatBestFood(s, 0.6);
    const slam = s.dangerTiles.filter(d => d.label === "Toll Slam" && s.tick < d.explodeTick);
    if (slam.length > 0) {
      telegraphsSeen++;
      if (slam.length >= 5) crossSeen = true;
    }
    const danger = slam.find(d => d.x === p.tileX && d.y === p.tileY);
    if (danger) {
      const step = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: p.tileX + dx, y: p.tileY + dy }))
        .find(t => !isBlocked(s, t.x, t.y)
          && !s.dangerTiles.some(d => d.x === t.x && d.y === t.y && s.tick < d.explodeTick));
      if (step) { p.tileX = step.x; p.tileY = step.y; }
      s.path = [];
    }
    s.combatTargetId = id;
    gameTick(s); n++;
  }
  return false;
}

// ---- Tutorial (steps 0-7, ferry), as in the playthrough suite.
talkTutorialNpc(s, "npc_guide");
interact("tut_tree_1", () => countItem(p, "logs") > 0);
for (let attempt = 0; attempt < 20 && countItem(p, "shrimps") === 0; attempt++) {
  interact("tut_fish_spot", () => countItem(p, "raw_shrimp") + countItem(p, "raw_anchovies") > 0);
  interact("tut_cooking_range", () => countItem(p, "raw_shrimp") + countItem(p, "raw_anchovies") === 0, 60);
}
interact("tut_copper_rock", () => countItem(p, "copper_ore") > 0);
interact("tut_tin_rock", () => countItem(p, "tin_ore") > 0);
interact("tut_furnace", () => countItem(p, "bronze_bar") > 0);
interact("tut_anvil", () => countItem(p, "bronze_dagger") > 0);
const daggerSlot = p.inventory.findIndex(x => x?.itemId === "bronze_dagger");
if (daggerSlot >= 0) equipItem(s, daggerSlot);
talkTutorialNpc(s, "npc_combat_tutor");
check("tutorial rat falls", fight("tut_rat_1") && p.tutorialStep === 7);
check("ferry to the mainland", interact("tut_dock", () => s.zoneId === "brindle_mainland", 5));

// ---- Direction after the ferry: the hearth first, the arc locked behind it.
check("tracker points at the Head Cook first",
  activeObjective(s)?.questId === "act1_the_unlit_hearth"
  && activeObjective(s)?.targetEntityId === "brindle_cook",
  activeObjective(s)?.text ?? "null");
check("the arc is not offered before the hearth",
  !questsForNpc(s, "brindle_town_guard", "npc_town_guard").available.some(q => q.id === ARC));

startQuest(s, "act1_the_unlit_hearth");
interact("cow_1", () => countItem(p, "fresh_milk") > 0, 50);
interact("egg_nest", () => countItem(p, "super_fresh_egg") > 0, 50);
interact("brindle_flour_bin", () => countItem(p, "top_quality_flour") > 0, 50);
check("The Unlit Hearth completes", completeQuest(s, "act1_the_unlit_hearth"));

// ---- The arc is next, with the reward printed in full before accepting.
const arc = questById(ARC)!;
const printed = rewardLine(arc);
check("tracker points at the Town Guard for the arc",
  activeObjective(s)?.questId === ARC
  && activeObjective(s)?.targetEntityId === "brindle_town_guard",
  activeObjective(s)?.text ?? "null");
check("the Town Guard offers the arc",
  questsForNpc(s, "brindle_town_guard", "npc_town_guard").available.some(q => q.id === ARC));
check("printed reward is complete and true",
  printed.includes("1000 coins") && printed.includes("1500 strength XP")
  && printed.includes("1000 defence XP") && printed.includes("Iron scimitar")
  && printed.includes('title "Tollbreaker"')
  && printed.includes("Boss Codex: Snagtooth, the Toll-Taker")
  && printed.includes('cottage trophy "Snagtooth\'s Toll Bell"')
  && printed.includes("1 Oath Points"),
  printed);
check("Walk-to-Goal reaches the Town Guard", walkToGoal());
startQuest(s, ARC);

// ---- Step 1: three goblin scouts.
check("step 1 tracker targets goblins",
  activeObjective(s)?.targetEntityId === "goblin"
  && (activeObjective(s)?.needed ?? 0) === 3,
  activeObjective(s)?.text ?? "null");
check("Walk-to-Goal path reaches a goblin scout", walkToGoal());
const breadBefore = countItem(p, "bread");
let goblinsDown = 0;
for (const id of ["goblin_1", "goblin_2", "goblin_1"]) {
  for (let t = 0; t < 400 && s.entities.find(e => e.id === id)?.isDead; t++) gameTick(s);
  if (fight(id)) goblinsDown++;
}
check("three goblin scouts defeated", goblinsDown === 3
  && (p.storyQuests[ARC]?.progress[0] ?? 0) >= 3,
  `progress ${p.storyQuests[ARC]?.progress[0]}, hp ${p.hp}/${p.maxHp}`);

// ---- Step 2: Snagtooth, with telegraphs to dodge.
check("step 2 tracker targets Snagtooth",
  activeObjective(s)?.targetEntityId === "boss_snagtooth",
  activeObjective(s)?.text ?? "null");
check("Walk-to-Goal reaches Snagtooth", walkToGoal());
const bossStartTick = s.tick;
const bossDown = fight("boss_snagtooth_1", 900);
const bossTicks = s.tick - bossStartTick;
check("fresh hero defeats Snagtooth", bossDown && p.hp > 0,
  `${bossTicks} ticks (${(bossTicks * 0.6).toFixed(0)}s), hp ${p.hp}/${p.maxHp}, bread ${breadBefore}->${countItem(p, "bread")}`);
check("the Toll Slam telegraph was shown and dodged", telegraphsSeen > 0, `${telegraphsSeen} wind-ups seen`);
check("the half-health cross telegraph was shown", crossSeen);
check("boss objective is done", (p.storyQuests[ARC]?.progress[1] ?? 0) >= 1);

// ---- Codex + trophy unlock on the kill, exactly once.
check("Boss Codex unlocked for Snagtooth",
  (p.defeatedBosses ?? []).includes("boss_snagtooth")
  && (p.codexUnlocked ?? []).includes("boss:boss_snagtooth"));
check("a repeat defeat does not re-unlock", recordBossDefeat(s, "boss_snagtooth") === false
  && (p.defeatedBosses ?? []).filter(id => id === "boss_snagtooth").length === 1);
check("an undefeated boss's trophy cannot be displayed",
  setDisplayedTrophy(s, "boss_malakor") === false && p.displayedTrophy === null);
check("Snagtooth's Toll Bell can be displayed in the cottage",
  setDisplayedTrophy(s, "boss_snagtooth") === true && p.displayedTrophy === "boss_snagtooth");

// ---- Step 3: visit the cottage, then hand in.
check("step 3 tracker targets the House Portal",
  activeObjective(s)?.targetEntityId === "house_portal_mainland",
  activeObjective(s)?.text ?? "null");
check("Walk-to-Goal reaches the House Portal", walkToGoal());
check("entering the cottage completes the visit step",
  interact("house_portal_mainland", () => s.zoneId === "hero_cottage", 5)
  && (p.storyQuests[ARC]?.progress[2] ?? 0) >= 1);
const handIn = activeObjective(s);
check("tracker points back to the Town Guard with the way out named",
  handIn?.hint.includes("south portal") === true
  && handIn?.targetEntityId === "brindle_town_guard",
  `${handIn?.text} / ${handIn?.hint}`);
check("cottage exit returns to Brindle",
  interact("poh_exit_portal", () => s.zoneId === "brindle_mainland", 5));
check("the arc is ready to hand in at the Town Guard",
  canComplete(s, ARC)
  && questsForNpc(s, "brindle_town_guard", "npc_town_guard").ready.some(q => q.id === ARC));
check("Walk-to-Goal reaches the hand-in", walkToGoal());

const coinsBefore = countItem(p, "coins");
const qpBefore = p.questPoints ?? 0;
const strXpBefore = p.skills.strength.xp;
const defXpBefore = p.skills.defence.xp;
const scimitarsBefore = countItem(p, "iron_scimitar");
check("hand-in pays the printed reward",
  completeQuest(s, ARC) === true
  && countItem(p, "coins") === coinsBefore + 1000
  && (p.questPoints ?? 0) === qpBefore + 1
  && p.skills.strength.xp >= strXpBefore + 1500
  && p.skills.defence.xp >= defXpBefore + 1000
  && countItem(p, "iron_scimitar") === scimitarsBefore + 1
  && p.titles.includes("Tollbreaker"),
  `coins ${coinsBefore}->${countItem(p, "coins")}, OP ${qpBefore}->${p.questPoints}`);
check("the reward is granted only once",
  completeQuest(s, ARC) === false && countItem(p, "coins") === coinsBefore + 1000);
check("tracker moves on to the next story quest after the arc",
  activeObjective(s)?.questId === "act1_whispers_in_the_crypt",
  activeObjective(s)?.text ?? "null");

// ---- Save round trip keeps codex, trophy and quest.
saveGameState(s);
const reloaded = createInitialState();
check("save keeps the arc, codex unlock and displayed trophy",
  reloaded.player.storyQuests[ARC]?.done === true
  && (reloaded.player.defeatedBosses ?? []).includes("boss_snagtooth")
  && reloaded.player.displayedTrophy === "boss_snagtooth");

// ---- Telegraph rules, isolated: wind-up, dodge, cap, no passer-by ambush.
{
  const t = freshState();
  t.player.tutorialStep = 7;
  changeZone(t, "brindle_mainland");
  const boss = t.entities.find(e => e.id === "boss_snagtooth_1")!;
  boss.attackSpeed = 999; // isolate the telegraph from melee
  t.player.tileX = boss.tileX; t.player.tileY = boss.tileY + 1;
  t.combatTargetId = boss.id;
  t.tick = 9;
  gameTick(t); // tick 10: wind-up
  const slam = t.dangerTiles.filter(d => d.label === "Toll Slam");
  check("wind-up paints the hero's tile, landing in 3 ticks",
    slam.length === 1 && slam[0].x === t.player.tileX && slam[0].y === t.player.tileY
    && slam[0].explodeTick === 13,
    JSON.stringify(slam));
  const hpBefore = t.player.hp;
  t.player.tileX += 1; t.player.tileY += 1; // step off, diagonally
  for (let i = 0; i < 4; i++) gameTick(t);
  check("stepping off the red tile avoids the slam (rally may heal)", t.player.hp >= hpBefore,
    `${hpBefore}->${t.player.hp}`);
  // Standing in it hurts, but the telegraph cap keeps it survivable.
  t.player.tileX = boss.tileX; t.player.tileY = boss.tileY + 1;
  t.player.hp = t.player.maxHp;
  t.tick = 19;
  gameTick(t);
  for (let i = 0; i < 4; i++) gameTick(t);
  check("standing in the slam hurts but never one-shots a fresh hero",
    t.player.hp < t.player.maxHp && t.player.hp > 0
    && t.player.maxHp - t.player.hp <= Math.max(3, Math.floor(t.player.maxHp * 0.45)),
    `hp ${t.player.hp}/${t.player.maxHp}`);
  // A passer-by who never picked the fight is not telegraphed at.
  const u = freshState();
  u.player.tutorialStep = 7;
  changeZone(u, "brindle_mainland");
  const ub = u.entities.find(e => e.id === "boss_snagtooth_1")!;
  u.player.tileX = ub.tileX + 5; u.player.tileY = ub.tileY;
  u.combatTargetId = null;
  u.tick = 9;
  gameTick(u);
  check("passers-by on the south road are not ambushed",
    !u.dangerTiles.some(d => d.label === "Toll Slam") && ub.aggressive === false);
}

// ---- Existing heroes: old saves load, nothing is forced or blocked.
{
  store["dungeon_quest_player_save"] = JSON.stringify({
    name: "Old Hero", zoneId: "brindle_mainland", tutorialStep: 7,
    storyQuests: { act1_the_unlit_hearth: { stage: 1, progress: [1, 1, 1], done: true } },
    questPoints: 1,
    // No defeatedBosses / displayedTrophy: the save predates the codex.
  });
  const old = createInitialState();
  check("old save without codex fields loads with empty codex",
    Array.isArray(old.player.defeatedBosses) && old.player.defeatedBosses.length === 0
    && old.player.displayedTrophy === null);
  check("old hero is pointed at the arc, not forced into it",
    activeObjective(old)?.questId === ARC
    && !old.player.storyQuests[ARC]);
  // Mid-story hero with an active quest keeps that objective.
  old.player.storyQuests["act1_blade_of_the_oath"] = { stage: 1, progress: [5, 1], done: true };
  old.player.storyQuests["act2_rebuilding_the_sea_cutter"] = { stage: 1, progress: [0, 0] };
  check("an active quest still outranks the arc offer",
    activeObjective(old)?.questId === "act2_rebuilding_the_sea_cutter",
    activeObjective(old)?.text ?? "null");
  // Story completion never waits on the side arc.
  for (const q of STORY_QUESTS.filter(q => q.main)) {
    old.player.storyQuests[q.id] = { stage: 1, progress: [], done: true };
  }
  check("story completes without the first-hour arc", storyComplete(old.player) === true);
}

// ---- Journal/HUD next-step consistency + tracked-pin lifecycle.
{
  const j = freshState();
  j.player.tutorialStep = 7;
  changeZone(j, "brindle_mainland");
  startQuest(j, "act1_the_unlit_hearth");
  trackQuest(j, "act1_the_unlit_hearth");
  const rowOf = () => [...journalViewModel(j).main, ...journalViewModel(j).side]
    .find(r => r.quest.id === "act1_the_unlit_hearth")!;
  let row = rowOf();
  check("journal active row names the same next step as the HUD banner",
    row.status === "active" && row.nextStep === activeObjective(j)?.text,
    `${row.nextStep} vs ${activeObjective(j)?.text}`);
  check("exactly one objective is marked next",
    row.objectives.filter(o => o.isNext).length === 1
    && row.objectives.find(o => o.isNext)?.objective.text === row.nextStep);
  check("tracked pin shows while the quest is active", row.tracked === true);
  // Hand in the ingredients: ready row must name the hand-in NPC.
  for (const item of ["top_quality_flour", "super_fresh_egg", "fresh_milk"]) {
    j.player.inventory[j.player.inventory.findIndex(x => !x)] = { itemId: item, amount: 1 };
  }
  row = rowOf();
  check("journal ready row names who takes the hand-in",
    row.status === "ready" && row.nextStep === 'Return to Head Cook to hand in "The Unlit Hearth"'
    && row.nextStep === activeObjective(j)?.text,
    `${row.status}: ${row.nextStep}`);
  check("ready row has no objective left marked next",
    row.objectives.every(o => !o.isNext));
  check("completing clears the tracked pin",
    completeQuest(j, "act1_the_unlit_hearth") === true
    && j.player.storyTrackedQuestId === null
    && rowOf().tracked === false);
}

// ---- Catalogue shape: 13 codex bosses, Snagtooth the gentlest, all real.
check("Boss Codex lists 13 bosses", BOSS_CODEX.length === 13, `${BOSS_CODEX.length}`);
check("Snagtooth is the lowest-level codex boss",
  bossCodexEntry("boss_snagtooth")?.combatLevel === 12
  && BOSS_CODEX.every(b => b.combatLevel >= 12));
const spawnTypes = new Set(Object.values(ZONES).flatMap(z => z.entities.map(e => e.entityType)));
check("every codex boss has a stat block and a spawn",
  BOSS_CODEX.every(b => COMBAT_NPCS[b.id]?.isBoss && spawnTypes.has(b.id)),
  BOSS_CODEX.filter(b => !COMBAT_NPCS[b.id]?.isBoss || !spawnTypes.has(b.id)).map(b => b.id).join(","));

console.log(failures === 0 ? "\nFirst-hour arc checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
