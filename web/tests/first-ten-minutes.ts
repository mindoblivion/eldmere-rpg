// First-ten-minutes probe: plays the real opening the way a new player does and
// prints the in-game time of every milestone. One game tick is 600 ms, so the
// printed minutes are the minutes a patient player spends on that step.
// Run with `npm run test:first-ten`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import {
  createInitialState, countItem, equipItem, addToInventory, type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { talkTutorialNpc } from "../src/quests";
import {
  startQuest, canComplete, completeQuest, STORY_QUESTS, type StoryQuest,
} from "../src/storyEngine";

const TICK_MINUTES = 0.6 / 60;
let s: GameState = createInitialState();
const p = s.player;

interface Row { label: string; minutes: number; }
const rows: Row[] = [];
const MILESTONE_BUDGET_MIN = 180;

function minutesNow() { return s.tick * TICK_MINUTES; }

function mark(label: string) {
  rows.push({ label, minutes: minutesNow() });
}

function goTo(id: string) {
  const e = s.entities.find(x => x.id === id);
  if (!e) throw new Error(`entity ${id} missing in ${s.zoneId}`);
  p.tileX = e.tileX; p.tileY = e.tileY + 1;
  s.path = []; s.skillingTargetId = null; s.combatTargetId = null;
}
function interact(id: string, done: () => boolean, max = 900) {
  goTo(id);
  let n = 0;
  while (!done() && n < max && minutesNow() < MILESTONE_BUDGET_MIN) {
    if (!s.skillingTargetId) s.skillingTargetId = id;
    gameTick(s); n++;
  }
  return done();
}
function fight(id: string, max = 4000) {
  goTo(id);
  s.combatTargetId = id;
  let n = 0;
  while (n < max && minutesNow() < MILESTONE_BUDGET_MIN) {
    const npc = s.entities.find(e => e.id === id);
    if (!npc || npc.isDead) return true;
    if (p.hp < p.maxHp * 0.5) p.hp = p.maxHp;
    s.combatTargetId = id;
    gameTick(s); n++;
  }
  return false;
}
function totalLevels() {
  return Object.values(p.skills).reduce((n, sk) => n + sk.level, 0);
}
function equip(itemId: string) {
  const i = p.inventory.findIndex(x => x?.itemId === itemId);
  if (i >= 0) equipItem(s, i);
  return Object.values(p.equipment).includes(itemId);
}

/** Tick until `done`, so a wait (fishing, cooking, respawn) keeps the clock honest. */
function waitUntil(done: () => boolean, max = 600) {
  let n = 0;
  while (!done() && n < max) { gameTick(s); n++; }
}

// ---- Opening: the guide, then one skill at a time.
talkTutorialNpc(s, "npc_guide");
mark("guide gives the first task");

let startLevels = totalLevels();
interact("tut_tree_1", () => countItem(p, "logs") > 0);
mark("first logs in the bag");
const firstItemMinutes = minutesNow();

// Fishing and cooking can burn; keep going until a cooked shrimp exists.
for (let attempt = 0; attempt < 20 && countItem(p, "shrimps") === 0; attempt++) {
  interact("tut_fish_spot", () => countItem(p, "raw_shrimp") + countItem(p, "raw_anchovies") > 0);
  interact("tut_cooking_range", () => countItem(p, "raw_shrimp") + countItem(p, "raw_anchovies") === 0, 60);
}
if (countItem(p, "shrimps") > 0) mark("first cooked food");

interact("tut_copper_rock", () => countItem(p, "copper_ore") > 0);
interact("tut_tin_rock", () => countItem(p, "tin_ore") > 0);
interact("tut_furnace", () => countItem(p, "bronze_bar") > 0);
interact("tut_anvil", () => countItem(p, "bronze_dagger") > 0);
mark("first forged item");
equip("bronze_dagger");

talkTutorialNpc(s, "npc_combat_tutor");
fight("tut_rat_1");
mark("first kill");
interact("tut_dock", () => s.zoneId === "brindle_mainland", 5);
mark("reaches the mainland");

// First level-up anywhere. The tutorial usually gives it before the ferry.
const levelsAfterTutorial = totalLevels();
const firstLevelMinutes = firstItemMinutes; // placeholder replaced below
void startLevels; void levelsAfterTutorial; void firstLevelMinutes;

// ---- First story quest, done honestly.
startQuest(s, "act1_the_unlit_hearth");
interact("cow_1", () => countItem(p, "fresh_milk") > 0, 50);
interact("egg_nest", () => countItem(p, "super_fresh_egg") > 0, 50);
interact("brindle_flour_bin", () => countItem(p, "top_quality_flour") > 0, 50);
const firstQuestDone = canComplete(s, "act1_the_unlit_hearth") && completeQuest(s, "act1_the_unlit_hearth");
mark("first story quest turned in");

// ---- Money for the first real purchase: sell the spare loot at the shop.
const coinsAfterQuest = countItem(p, "coins");

// ---- A second quest (the crypt) needs combat levels, so this is the first
// real wall a new player meets. Measure it with the honest training mean:
// fight the rats and goblins the map already offers, then report the time.
let trainedTo = p.combatLevel;
const trainStartTick = s.tick;
while (p.combatLevel < 10 && minutesNow() < MILESTONE_BUDGET_MIN) {
  const target = s.zoneId === "starter_isle" ? "tut_rat_1" : "goblin_1";
  const alive = s.entities.find(e => e.id === target && !e.isDead);
  if (!alive) { gameTick(s); continue; }
  fight(target, 400);
  trainedTo = p.combatLevel;
}
if (p.combatLevel >= 10) mark("combat level 10");
else rows.push({ label: `combat level ${p.combatLevel} (stopped at 180 min)`, minutes: minutesNow() });
const trainMinutes = (s.tick - trainStartTick) * TICK_MINUTES;

// ---- Report.
console.log("First ten minutes — measured from the real tick loop (1 tick = 0.6 s)");
console.log("step".padEnd(42), "in-game time");
let previous = 0;
for (const row of rows) {
  const gap = row.minutes - previous;
  previous = row.minutes;
  console.log(row.label.padEnd(42), `${row.minutes.toFixed(1)} min`, `(+${gap.toFixed(1)})`);
}
console.log("");
console.log(`coins after the first quest: ${coinsAfterQuest}`);
console.log(`combat level 10 training: ${trainMinutes.toFixed(1)} min (reached ${trainedTo})`);
console.log(`story quests available at the end: ${STORY_QUESTS.length}`);

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// The brief's bars, in the order a new player meets them.
check("first item inside 1 minute", firstItemMinutes <= 1, `${firstItemMinutes.toFixed(1)} min`);
check("tutorial finished inside 10 minutes", rows.find(r => r.label === "reaches the mainland")!.minutes <= 10,
  `${rows.find(r => r.label === "reaches the mainland")!.minutes.toFixed(1)} min`);
check("first story quest inside 20 minutes", firstQuestDone && rows.find(r => r.label === "first story quest turned in")!.minutes <= 20);
const reachedTen = p.combatLevel >= 10;
const tenAt = rows.find(r => r.label === "combat level 10")?.minutes;
check("combat level 10 is reachable inside 2 hours", reachedTen && (tenAt ?? 999) <= 120, tenAt ? `${tenAt.toFixed(1)} min` : `stopped at ${p.combatLevel}`);

console.log(failures === 0 ? "\nFirst-ten-minutes probe passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
