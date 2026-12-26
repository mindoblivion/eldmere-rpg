// Lane B playfix regressions (B1-B13, Dec 26 2026 veteran-path QA).
// Each block pins the live behaviour the lane probes found broken, not
// just the pure-module descriptors the old suites pinned.
// Run: npm run test:lane-b
import { readFileSync } from "node:fs";
import { join } from "node:path";

const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, changeZone, isBlocked, countItem, addToInventory,
  restAtHearth, autoFillCottageMuseum, setCottageDisplay, setDisplayedTrophy,
  applyGloomVariants, damagePlayer, armParry, gainPoise, drinkOathFlask,
  ensureKindled, setDifficulty, addXp, xpGrantFor, formatXpGrant,
  playerAttackNpc, sanitizeSideways, type GameState, type WorldEntity,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { rollAndDropKillLoot } from "../src/lootEngine";
import {
  selectBossBarTarget, KINDLED_RULES_TEXT, DIFFICULTY_RULES_TEXT,
} from "../src/kindled";
import { sidewaysSummary, defaultSidewaysState } from "../src/sideways";
import { artMaxHit, sigilArtById } from "../src/sigilArts";
import { defaultHearthState } from "../src/hearth";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function fresh(): GameState {
  for (const k of Object.keys(store)) delete store[k];
  const s = createInitialState();
  s.player.tutorialStep = 7;
  if (s.player.lantern) { s.player.lantern.taught = true; s.player.lantern.lit = true; }
  if (s.player.sideways) s.player.sideways.taught = true;
  s.player.maxHp = 50; s.player.hp = 50;
  s.player.maxPrayer = 10; s.player.prayer = 10;
  return s;
}
const src = (f: string) => readFileSync(join(import.meta.dirname ?? ".", "..", "src", f), "utf8");

// ---- B1 hearth rest: real action, Comfort price, flask gate -------------
{
  const s = fresh();
  s.player.defeatedBosses = ["boss_snagtooth"];
  s.player.hearth = { ...defaultHearthState(), trophySlots: ["boss_snagtooth", null, null] };
  s.player.displayedTrophy = "boss_snagtooth";
  addToInventory(s.player, "coins", 100);
  s.player.hp = 7; s.player.prayer = 0; s.player.runEnergy = 5; s.player.oathFlaskCharges = 0;
  check("B1 hearth rest refused outside the cottage",
    restAtHearth(s) === false && s.player.hp === 7);
  s.zoneId = "hero_cottage";
  const coinsBefore = countItem(s.player, "coins");
  check("B1 hearth rest at Comfort 2 charges 10, restores HP/Radiance/run, no flask refill",
    restAtHearth(s) === true && s.player.hp === 50 && s.player.prayer === 10
    && s.player.runEnergy === 100 && countItem(s.player, "coins") === coinsBefore - 10
    && s.player.oathFlaskCharges === 0
    && s.chatLogs.some(c => c.message.includes("not refilled at this Comfort")));
  s.player.hp = 7;
  s.player.inventory = s.player.inventory.map(() => null);
  check("B1 hearth rest refused when short, nothing charged/restored",
    restAtHearth(s) === false && s.player.hp === 7);
  // Comfort 12: free + flask refill.
  s.player.defeatedBosses = ["boss_snagtooth", "boss_malakor", "boss_grimjaw"];
  s.player.deepening = { ...(s.player.deepening as any),
    remnantsOwned: ["remnant_snagtooth_clapper", "remnant_malakor_helm", "remnant_grimjaw_jaw"] } as any;
  s.player.treasureAlbum = { dragon_scimitar: 1, dragon_platelegs: 1, granite_maul: 1 };
  s.player.hearth = {
    version: 1,
    trophySlots: ["boss_snagtooth", "boss_malakor", "boss_grimjaw"],
    remnantSlots: ["remnant_snagtooth_clapper", "remnant_malakor_helm", "remnant_grimjaw_jaw"],
    albumSlots: ["dragon_scimitar", "dragon_platelegs", "granite_maul"],
  };
  s.player.oathFlaskCharges = 0;
  check("B1 hearth rest at Comfort 12 is free and refills the flask",
    restAtHearth(s) === true && s.player.hp === 50
    && (s.player.oathFlaskCharges ?? 0) > 0
    && s.chatLogs.some(c => c.message.includes("free")));
  // Bare Walls: no rest yet.
  const bare = fresh();
  bare.zoneId = "hero_cottage"; bare.player.hp = 7;
  check("B1 no hearth rest at Bare Walls (Comfort 0)",
    restAtHearth(bare) === false && bare.player.hp === 7);
}

// ---- B1 museum gate + manual slots + plinth desync -----------------------
{
  const s = fresh();
  s.player.defeatedBosses = ["boss_snagtooth", "boss_malakor", "boss_grimjaw"];
  s.zoneId = "deep_emberwilds";
  if (s.player.sideways) s.player.sideways.inGloom = true;
  check("B1 museum auto-fill refused in the Gloom / outside cottage",
    autoFillCottageMuseum(s) === false
    && (s.player.hearth?.trophySlots ?? []).every(x => x === null));
  check("B1 manual museum slot refused outside cottage",
    setCottageDisplay(s, "trophy", 0, "boss_snagtooth") === false);
  s.zoneId = "hero_cottage";
  check("B1 manual museum slot still refused in the Gloom at the cottage",
    setCottageDisplay(s, "trophy", 0, "boss_snagtooth") === false);
  if (s.player.sideways) s.player.sideways.inGloom = false;
  check("B1 manual museum slot works in the cottage (waking world)",
    setCottageDisplay(s, "trophy", 1, "boss_malakor") === true
    && s.player.hearth?.trophySlots[1] === "boss_malakor");
  check("B1 auto-fill works in the cottage",
    autoFillCottageMuseum(s) === true
    && s.player.hearth?.trophySlots[0] !== null
    && s.player.displayedTrophy === s.player.hearth?.trophySlots[0]);
  // Desync probe from the lane: plinth change must move slot 0 too.
  const before = [...(s.player.hearth?.trophySlots ?? [])];
  const other = before.find(id => id && id !== before[0])!;
  check("B1 setDisplayedTrophy syncs hearth.trophySlots[0] (no desync, no duplicate)",
    setDisplayedTrophy(s, other) === true
    && s.player.displayedTrophy === other
    && s.player.hearth?.trophySlots[0] === other
    && s.player.hearth?.trophySlots.filter(id => id === other).length === 1);
  check("B1 clearing the plinth clears slot 0",
    setDisplayedTrophy(s, null) === true
    && s.player.displayedTrophy === null
    && s.player.hearth?.trophySlots[0] === null);
  const dialogs = src("Dialogs.tsx");
  check("B1 UI wires hearth rest button, manual slot selects and deed greeting",
    dialogs.includes("restAtHearth(s)") && dialogs.includes("Hearth rest")
    && dialogs.includes("setCottageDisplay(s, slot.kind, slot.index")
    && dialogs.includes("hearthGreeting(entity.type"));
}

// ---- B2 boss bar: targeted/nearest, poise readable -----------------------
{
  const boss = (id: string, x: number, hp = 100): any => ({
    id, isBoss: true, isDead: false, currentHp: hp, maxHp: 100, tileX: x, tileY: 10,
  });
  const entities = [boss("chaos", 12), boss("venomara", 14, 40)];
  check("B2 boss bar shows the targeted boss, not the first in entity order",
    selectBossBarTarget(entities, "venomara", 10, 10)?.id === "venomara");
  check("B2 boss bar falls back to nearest damaged/nearby boss",
    selectBossBarTarget(entities, null, 10, 10)?.id === "chaos"
    && selectBossBarTarget([boss("far", 30), boss("near", 13)], null, 10, 10)?.id === "near"
    && selectBossBarTarget([boss("far", 30)], null, 10, 10) === undefined);
  const canvas = src("GameCanvas.tsx");
  check("B2 canvas uses the selector and raises the bar clear of the HUD belt",
    canvas.includes("selectBossBarTarget(state.entities, state.combatTargetId")
    && canvas.includes("H - (H <= 420 ? 196 : 214)"));
}

// ---- B3 Gloom aggro reads entity fields ----------------------------------
{
  const s = fresh();
  changeZone(s, "brindle_mainland");
  const cow = s.entities.find(e => e.type === "cow")!;
  check("B3 fixture: brindle has a passive cow", !!cow && cow.aggressive === false);
  // Find an open 3-tile row so the chase cannot be blocked by scenery.
  let spot: { x: number; y: number } | null = null;
  outer: for (let y = 2; y < s.zone.height - 2; y++) {
    for (let x = 2; x < s.zone.width - 4; x++) {
      if (!isBlocked(s, x, y) && !isBlocked(s, x + 1, y) && !isBlocked(s, x + 2, y)) {
        spot = { x, y }; break outer;
      }
    }
  }
  check("B3 fixture: open row found", spot !== null);
  s.player.tileX = spot!.x; s.player.tileY = spot!.y;
  cow.tileX = spot!.x + 2; cow.tileY = spot!.y;
  cow.spawnTileX = cow.tileX; cow.spawnTileY = cow.tileY;
  s.entities = [cow];
  s.path = []; s.combatTargetId = null; s.skillingTargetId = null;
  if (s.player.sideways) s.player.sideways.inGloom = true;
  applyGloomVariants(s);
  check("B3 gloom variant is aggressive/3 on the entity",
    cow.aggressive === true && cow.aggroRange === 3);
  const hpBefore = s.player.hp;
  for (let i = 0; i < 12; i++) gameTick(s);
  const d = Math.max(Math.abs(cow.tileX - s.player.tileX), Math.abs(cow.tileY - s.player.tileY));
  check("B3 gloom cow notices, chases and/or attacks from 2 tiles",
    d <= 1 || s.player.hp < hpBefore, `dist=${d} hp=${s.player.hp}/${hpBefore}`);
}

// ---- B4 Echo cap after difficulty ----------------------------------------
{
  const s = fresh();
  s.player.maxHp = 40; s.player.hp = 40;
  setDifficulty(s, "nightmare");
  const echo: any = { id: "echo", name: "Hollow Echo", isBoss: false, isDead: false,
    currentHp: 50, maxHp: 50, tileX: 1, tileY: 1, frozenTicks: 0, hollowEchoTier: 5 };
  const applied = damagePlayer(s, 10, echo);
  check("B4 Echo hit capped at quarter max HP after Nightmare x2",
    applied === 10 && s.player.hp === 30, `applied=${applied}`);
}

// ---- B5 shrine rest reachable in the Gloom (canvas) -----------------------
{
  const canvas = src("GameCanvas.tsx");
  check("B5 canvas lets shrine clicks/menu through in the Gloom",
    canvas.includes('en.type === "lantern_shrine"')
    && canvas.includes('clickedEntity.type !== "lantern_shrine"'));
  const dialogs = src("Dialogs.tsx");
  check("B5 shrine dialog says rest steps you out of the Gloom",
    dialogs.includes("Resting here steps you out of the Gloom"));
}

// ---- B6 coin loot multiplied once ----------------------------------------
{
  const s = fresh();
  setDifficulty(s, "nightmare");
  const realRandom = Math.random;
  // Roll sequence per drop: bones chance, coins chance, coins qty, ...
  // 0.99 fails every chance except a multiplied one; goblin coins chance
  // 0.6 must stay 0.6 on Nightmare (0.99 fails), bones 0.5 x2 = 1.0 passes.
  Math.random = () => 0.99;
  s.groundItems = [];
  rollAndDropKillLoot(s, "goblin", 5, 5);
  const kinds = s.groundItems.map(g => g.itemId);
  check("B6 Nightmare does not multiply coin drop chance (0.99 roll drops no coins)",
    !kinds.includes("coins") && kinds.includes("bones"), kinds.join(","));
  // 0.5 passes coins chance 0.6; qty roll 0.5 -> base 8, x2 = 16.
  const seq = [0.99, 0.5, 0.5];
  let i = 0;
  Math.random = () => seq[Math.min(i++, seq.length - 1)];
  s.groundItems = [];
  rollAndDropKillLoot(s, "goblin", 5, 5);
  Math.random = realRandom;
  const coins = s.groundItems.find(g => g.itemId === "coins");
  check("B6 coin quantity is multiplied once (base 8 -> 16 on Nightmare)",
    coins?.qty === 16, `qty=${coins?.qty}`);
  check("B6 printed difficulty text says coins multiply once",
    DIFFICULTY_RULES_TEXT.includes("coin drop quantity")
    && DIFFICULTY_RULES_TEXT.includes("multiplied once"));
}

// ---- B7 safe-zone countdown ----------------------------------------------
{
  const sw = { ...defaultSidewaysState(true), inGloom: true, gloomTicks: 160 };
  const safe = sidewaysSummary(sw, "brindle_mainland");
  check("B7 safe-zone summary has no Echo countdown",
    safe.includes("safe zone") && !safe.includes("next Hollow Echo in"), safe);
  check("B7 unsafe-zone summary still counts down",
    sidewaysSummary(sw, "deep_emberwilds").includes("next Hollow Echo in 90 ticks"));
  const hud = src("Hud.tsx");
  check("B7 HUD Step Back labels the safe zone and units the countdown",
    hud.includes("Step Back (safe zone") && hud.includes("ticks)`"));
}

// ---- B8 parry arm tick, rally cap + flask cooldown printed ---------------
{
  const s = fresh();
  check("B8 parry armed", armParry(s));
  const applied = damagePlayer(s, 10, null); // same tick as the tap
  check("B8 hit on the arm tick is parried", applied === 0 && s.player.hp === 50);
  check("B8 rules print rally cap and flask cooldown",
    KINDLED_RULES_TEXT.includes("capped at half your max HP")
    && KINDLED_RULES_TEXT.includes("3-tick cooldown between drinks")
    && KINDLED_RULES_TEXT.includes("tick you tap"));
  const s2 = fresh();
  s2.player.hp = 10; s2.player.oathFlaskCharges = 3;
  drinkOathFlask(s2);
  const hpAfterDrink = s2.player.hp;
  drinkOathFlask(s2);
  check("B8 flask cooldown refusal names the cooldown, spends nothing",
    s2.player.hp === hpAfterDrink && s2.player.oathFlaskCharges === 2
    && s2.chatLogs.some(c => c.message.includes("cooling down")));
}

// ---- B9 poise grace gates parry; art refusal reason ----------------------
{
  const s = fresh();
  const boss: any = { id: "b", name: "B", isBoss: true, isDead: false,
    currentHp: 100, maxHp: 100, tileX: 1, tileY: 1, frozenTicks: 0 };
  gainPoise(s, boss, 100); // break: kneel + grace
  check("B9 fixture: boss broke and is in grace",
    boss.poiseBreaks === 1 && (boss.poiseGraceUntilTick ?? 0) > s.tick);
  boss.frozenTicks = 0; // kneel over, grace still running
  const parryGain = gainPoise(s, boss, 44, true);
  check("B9 parry poise cannot force a second break during grace",
    parryGain === false && boss.poiseBreaks === 1 && (boss.poise ?? 0) === 0);
  // Full parry path during grace also gains nothing.
  armParry(s);
  damagePlayer(s, 10, boss, "slam");
  check("B9 parried hit during grace gains no poise",
    boss.poiseBreaks === 1 && (boss.poise ?? 0) === 0);
}

// ---- B10 wisp heal ledger (sanitizer side; read side in sideways-wisps) --
{
  const legacy = sanitizeSideways(
    { taught: true, wispsRead: ["wisp_starter_grove"] }, true);
  check("B10 legacy save: read notes' heals stay spent (no retro farm)",
    legacy.wispsHealed.join() === "wisp_starter_grove");
  const pending = sanitizeSideways(
    { taught: true, wispsRead: ["wisp_starter_grove"], wispsHealed: [] }, true);
  check("B10 pending heal survives sanitize",
    pending.wispsRead.length === 1 && pending.wispsHealed.length === 0);
}

// ---- B11 bonus coins on a full bag ---------------------------------------
{
  const s = fresh();
  changeZone(s, "brindle_mainland");
  const cow = s.entities.find(e => e.type === "cow")!;
  s.player.tileX = cow.tileX; s.player.tileY = cow.tileY;
  if (s.player.sideways) s.player.sideways.inGloom = true;
  applyGloomVariants(s);
  cow.currentHp = 1;
  // Full 28-slot bag, no coin stack.
  s.player.inventory = Array.from({ length: 28 }, () => ({ itemId: "bread", amount: 1 }));
  s.groundItems = [];
  const realRandom = Math.random;
  Math.random = () => 0.5; // hit lands (chance > 0.5), damage >= 1
  for (let i = 0; i < 10 && !cow.isDead; i++) playerAttackNpc(s, cow);
  Math.random = realRandom;
  const groundCoins = s.groundItems.filter(g => g.itemId === "coins");
  check("B11 gloom bonus coins drop on the ground when the bag is full",
    cow.isDead && groundCoins.some(g => g.qty >= 5)
    && s.chatLogs.some(c => c.message.includes("bag is full")),
    `dead=${cow.isDead} ground=${JSON.stringify(groundCoins.map(g => g.qty))}`);
}

// ---- B12 sigil min bonus ---------------------------------------------------
{
  const bell = sigilArtById("art_toll_bell")!;
  const edge = sigilArtById("art_oath_edge")!;
  check("B12 damage arts add at least +1 max hit at base 1",
    artMaxHit(1, bell) === 2 && artMaxHit(1, edge) === 2
    && artMaxHit(10, bell) === 12 && artMaxHit(0, bell) === 0);
  check("B12 printed art text promises the +1 floor",
    bell.printed.includes("at least +1 max hit"));
}

// ---- B13 XP chat prints granted XP ---------------------------------------
{
  const s = fresh();
  setDifficulty(s, "nightmare");
  const before = s.player.skills.attack.xp;
  const granted = addXp(s.player, "attack", 100);
  check("B13 addXp returns the granted amount (Nightmare x2 + Lore)",
    granted >= 200 && Math.abs((s.player.skills.attack.xp - before) - granted) < 1e-9
    && xpGrantFor(s.player, 100) === granted
    && formatXpGrant(granted) === String(Math.round(granted * 100) / 100),
    `granted=${granted}`);
  const engine = src("engine.ts");
  check("B13 no engine chat line prints a base XP amount",
    !/\(\+\$\{(recipe|def|obs|target|xpGain|bonusXp|secret)\.[a-zA-Z]*[xX]p/.test(engine)
    && !engine.includes("(+75 Fletching XP)"));
}

console.log(failures === 0 ? "\nALL LANE-B PLAYFIX TESTS PASSED" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
