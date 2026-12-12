// First-ten-minutes probe: plays the real opening the way a new player does and
// prints the in-game time of every milestone, then keeps playing for one hour
// and prints every upgrade. One game tick is 600 ms, so the printed minutes are
// the minutes a patient player spends on that step.
// Run with `npm run test:first-ten`.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, countItem, equipItem, type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { talkTutorialNpc } from "../src/quests";
import { startQuest, canComplete, completeQuest } from "../src/storyEngine";

const TICK_MINUTES = 0.6 / 60;
// Default run is one hour. Set ELDMERE_PROBE_MINUTES=240 to look for the next
// level wall past combat 20 without slowing the normal check.
const HOUR = Math.max(60, Number(process.env.ELDMERE_PROBE_MINUTES) || 60);
let s: GameState = createInitialState();
const p = s.player;

interface Row { label: string; minutes: number; }
const rows: Row[] = [];

function minutesNow() { return s.tick * TICK_MINUTES; }
function mark(label: string) { rows.push({ label, minutes: minutesNow() }); }

function goTo(id: string) {
  const e = s.entities.find(x => x.id === id);
  if (!e) throw new Error(`entity ${id} missing in ${s.zoneId}`);
  p.tileX = e.tileX; p.tileY = e.tileY + 1;
  s.path = []; s.skillingTargetId = null; s.combatTargetId = null;
}
function interact(id: string, done: () => boolean, max = 900) {
  goTo(id);
  let n = 0;
  while (!done() && n < max && minutesNow() < HOUR) {
    if (!s.skillingTargetId) s.skillingTargetId = id;
    gameTick(s); n++;
  }
  return done();
}
function fight(id: string, max = 400) {
  goTo(id);
  s.combatTargetId = id;
  let n = 0;
  while (n < max && minutesNow() < HOUR) {
    const npc = s.entities.find(e => e.id === id);
    if (!npc || npc.isDead) return true;
    if (p.hp < p.maxHp * 0.5) p.hp = p.maxHp;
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

// ---- Opening: the guide, then one skill at a time.
talkTutorialNpc(s, "npc_guide");
mark("guide gives the first task");

interact("tut_tree_1", () => countItem(p, "logs") > 0);
mark("first logs in the bag");
const firstItemMinutes = minutesNow();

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

// ---- First story quest, done honestly.
startQuest(s, "act1_the_unlit_hearth");
interact("cow_1", () => countItem(p, "fresh_milk") > 0, 50);
interact("egg_nest", () => countItem(p, "super_fresh_egg") > 0, 50);
interact("brindle_flour_bin", () => countItem(p, "top_quality_flour") > 0, 50);
const firstQuestDone = canComplete(s, "act1_the_unlit_hearth") && completeQuest(s, "act1_the_unlit_hearth");
mark("first story quest turned in");

// ---- The first hour: train on what the map already offers and log every
// upgrade, so a gap in the reward ladder shows up as a number.
const upgrades: Row[] = [];
const seenLevels = new Map<string, number>();
for (const [id, sk] of Object.entries(p.skills)) seenLevels.set(id, sk.level);
const seenItems = new Set(p.inventory.filter(Boolean).map(i => i!.itemId));
let lastCombat = p.combatLevel;

function recordUpgrades() {
  for (const [id, sk] of Object.entries(p.skills)) {
    const prev = seenLevels.get(id) ?? 1;
    if (sk.level > prev) {
      seenLevels.set(id, sk.level);
      upgrades.push({ label: `${id} ${sk.level}`, minutes: minutesNow() });
    }
  }
  for (const it of p.inventory) {
    if (it && !seenItems.has(it.itemId)) {
      seenItems.add(it.itemId);
      upgrades.push({ label: `item: ${it.itemId}`, minutes: minutesNow() });
    }
  }
  if (p.combatLevel > lastCombat) {
    lastCombat = p.combatLevel;
    upgrades.push({ label: `combat level ${p.combatLevel}`, minutes: minutesNow() });
  }
}

while (minutesNow() < HOUR) {
  const target = s.zoneId === "starter_isle" ? "tut_rat_1" : "goblin_1";
  const alive = s.entities.find(e => e.id === target && !e.isDead);
  if (!alive) { gameTick(s); continue; }
  fight(target, 400);
  recordUpgrades();
}
recordUpgrades();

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
console.log(`Upgrade ladder, first hour (${upgrades.length} upgrades)`);
let prevUp = 0;
let biggestGap = 0;
let biggestGapAt = 0;
for (const up of upgrades) {
  const gap = up.minutes - prevUp;
  if (gap > biggestGap) { biggestGap = gap; biggestGapAt = up.minutes; }
  prevUp = up.minutes;
  console.log(up.label.padEnd(28), `${up.minutes.toFixed(1)} min`, `(+${gap.toFixed(1)})`);
}
const tailGap = HOUR - prevUp;
if (tailGap > biggestGap) { biggestGap = tailGap; biggestGapAt = HOUR; }

// ---- The next wall. The combat 9->10 gap was the first; look for the one
// after it. A long run (ELDMERE_PROBE_MINUTES=240) reaches combat 20 and up.
const combatRows = upgrades.filter(u => u.label.startsWith("combat level "));
const levelOf = (label: string) => Number(label.split(" ").pop());
const wall: { level: number; gap: number }[] = [];
for (let i = 1; i < combatRows.length; i++) {
  const from = levelOf(combatRows[i - 1].label);
  const to = levelOf(combatRows[i].label);
  if (from >= 20 && to <= 60) {
    wall.push({ level: to, gap: combatRows[i].minutes - combatRows[i - 1].minutes });
  }
}
if (wall.length > 0) {
  console.log("");
  console.log("Combat 20-60 level gaps");
  wall.forEach(w => console.log(`  level ${w.level}`.padEnd(28), `${w.gap.toFixed(1)} min`));
}

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// The brief's bars, in the order a new player meets them.
check("first item inside 1 minute", firstItemMinutes <= 1, `${firstItemMinutes.toFixed(1)} min`);
const mainland = rows.find(r => r.label === "reaches the mainland")!.minutes;
check("tutorial finished inside 10 minutes", mainland <= 10, `${mainland.toFixed(1)} min`);
const questAt = rows.find(r => r.label === "first story quest turned in")!.minutes;
check("first story quest inside 20 minutes", firstQuestDone && questAt <= 20, `${questAt.toFixed(1)} min`);
check("the first hour gives at least 8 upgrades", upgrades.length >= 8, `${upgrades.length}`);
check("no upgrade gap longer than 12 minutes", biggestGap <= 12,
  `worst gap ${biggestGap.toFixed(1)} min ending at ${biggestGapAt.toFixed(1)}`);
const wallWorst = wall.reduce((m, w) => Math.max(m, w.gap), 0);
if (wall.length === 0) {
  console.log("INFO  combat 20-60 gap not reached in this probe window (use test:first-ten:long)");
} else {
  check("no combat 20-60 level gap longer than 30 minutes", wallWorst <= 30,
    `worst ${wallWorst.toFixed(1)} min`);
}

console.log(failures === 0 ? "\nFirst-ten-minutes probe passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
