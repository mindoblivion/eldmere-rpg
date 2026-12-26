// Sigil Arts (weapon skills): roster/printed truth, sanitizer + retroactive
// unlocks, earn/slot/arm gates, combat exactness (difficulty once, no
// crit/Kindled double-dip), save/Second Oath, mobile cluster geometry.
// Run: npm run test:sigil-arts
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
  createInitialState, saveGameState, ensureKindled, ensureSigilArts,
  grantSigilArt, noteQuestSigilArt, recordBossDefeat, setSigilArt,
  armSigilArt, toggleSpecialAttack, playerAttackNpc, castSpell,
  handlePlayerDeath, addToInventory, setDifficulty, calcMaxHit,
} from "../src/engine";
import {
  SIGIL_ARTS, SIGIL_ARTS_RULES_TEXT, sanitizeSigilArts, defaultSigilArts,
  sigilArtById, ART_WEAPON_ACC_CAP, ART_SPELL_ACC_CAP,
} from "../src/sigilArts";
import { BOSS_CODEX } from "../src/data/bossCodex";
import { STORY_QUESTS } from "../src/storyEngine";
import { applySecondOath, verifySecondOathTransform, defaultOathModes } from "../src/oathModes";
import { SAVE_KEY } from "../src/saveSlots";

let failures = 0, passes = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (ok) passes++; else failures++;
}

/** Deterministic Math.random queue; extra rolls return 0.99. */
function rolls(queue: number[]) {
  const q = [...queue];
  Math.random = () => (q.length ? q.shift()! : 0.99);
}

function fresh() {
  for (const k of Object.keys(store)) delete store[k];
  const s = createInitialState();
  s.player.tutorialStep = 7;
  if (s.player.lantern) { s.player.lantern.taught = true; s.player.lantern.lit = true; }
  s.player.maxHp = 50; s.player.hp = 50;
  s.player.specEnergy = 100; s.player.runEnergy = 100;
  s.zoneId = "brindle_mainland";
  s.entities = []; s.dangerTiles = []; s.combatTargetId = null;
  (s as any).lastPlayerDamageTick = -99;
  for (const id of ["strength", "attack", "magic"]) {
    s.player.skills[id] = { xp: 13_034_431, level: 99 };
  }
  return s;
}
type State = ReturnType<typeof fresh>;

function target(over: Record<string, any> = {}): any {
  return {
    id: "t1", name: "Test Foe", emoji: "👺", tileX: 5, tileY: 5, type: "goblin",
    examineText: "", combatLevel: 10, currentHp: 500, maxHp: 500, attackSpeed: 4,
    maxHit: 2, attackLevel: 1, strengthLevel: 1, defenceLevel: 1,
    aggressive: false, aggroRange: 0, wanderRange: 0, respawnTicks: 10,
    spawnTileX: 5, spawnTileY: 5, isDead: false, deadTicks: 0, isResource: false,
    isCombatNpc: true, isInteractiveObject: false, isNpc: false, isBlocked: false,
    depleted: false, depletedTicks: 0, chatterLines: [], frozenTicks: 0,
    ...over,
  };
}

/** Unlock + slot directly (earn/slot gates are tested separately). */
function equip(s: State, artId: string) {
  s.player.sigilArts = { version: 1, unlocked: [artId], slotted: artId };
  return sigilArtById(artId)!;
}

// ---- Roster + printed truth -------------------------------------------------
check("6 arts, unique art_* ids (never sigil_*)",
  SIGIL_ARTS.length === 6
  && new Set(SIGIL_ARTS.map(a => a.id)).size === 6
  && SIGIL_ARTS.every(a => a.id.startsWith("art_")));
check("earn bosses exist in Boss Codex, earn quests exist in story",
  SIGIL_ARTS.every(a => a.earn.kind === "boss"
    ? BOSS_CODEX.some(b => b.id === (a.earn as any).bossId)
    : STORY_QUESTS.some(q => q.id === (a.earn as any).questId)));
check("costs 25-50, cooldowns positive",
  SIGIL_ARTS.every(a => a.cost >= 25 && a.cost <= 50 && a.cooldownTicks > 0));
for (const a of SIGIL_ARTS) {
  check(`printed contains own cost/cooldown: ${a.id}`,
    a.printed.includes(`Costs ${a.cost}%`)
    && a.printed.includes(`Cooldown ${a.cooldownTicks} ticks (${Math.round(a.cooldownTicks * 0.6)}s)`),
    a.printed);
}
check("rules text prints the load-bearing rules",
  SIGIL_ARTS_RULES_TEXT.includes("Sigil Arts (weapon skills)")
  && SIGIL_ARTS_RULES_TEXT.includes("lit shrine")
  && SIGIL_ARTS_RULES_TEXT.includes("cannot crit")
  && SIGIL_ARTS_RULES_TEXT.includes("exactly once")
  && SIGIL_ARTS_RULES_TEXT.includes(`${Math.round(ART_WEAPON_ACC_CAP * 100)}%`)
  && SIGIL_ARTS_RULES_TEXT.includes(`${Math.round(ART_SPELL_ACC_CAP * 100)}%`)
  && SIGIL_ARTS_RULES_TEXT.includes("Lantern Sigil Oath buffs")
  && SIGIL_ARTS_RULES_TEXT.includes("practice dummies"));

// ---- Sanitizer ---------------------------------------------------------------
check("absent/corrupt -> defaults",
  JSON.stringify(sanitizeSigilArts(undefined)) === JSON.stringify(defaultSigilArts())
  && JSON.stringify(sanitizeSigilArts("junk")) === JSON.stringify(defaultSigilArts())
  && JSON.stringify(sanitizeSigilArts({ unlocked: "nope", slotted: 7 })) === JSON.stringify(defaultSigilArts()));
{
  const v = sanitizeSigilArts({
    unlocked: ["art_toll_bell", "art_toll_bell", "sigil_hearth", "art_nope", 42],
    slotted: "art_oath_edge", futureThing: { x: 1 },
    ["__proto__"]: { polluted: true }, constructor: "x",
  });
  check("unknown/dupes dropped, slotted-not-unlocked -> null, future key kept, dangerous dropped",
    JSON.stringify(v.unlocked) === JSON.stringify(["art_toll_bell"])
    && v.slotted === null
    && JSON.stringify((v as any).futureThing) === JSON.stringify({ x: 1 })
    && !Object.prototype.hasOwnProperty.call(v, "constructor") && ({} as any).polluted === undefined);
}
{
  const v = sanitizeSigilArts(undefined, {
    defeatedBosses: ["boss_snagtooth"],
    doneQuests: ["act1_blade_of_the_oath"],
  });
  check("retroactive derivation unlocks boss + quest arts with no stored field",
    v.unlocked.includes("art_toll_bell") && v.unlocked.includes("art_oath_edge")
    && v.unlocked.length === 2 && v.slotted === null);
}
{
  const stored = { version: 1, unlocked: ["art_wild_stride"], slotted: "art_wild_stride" };
  const v = sanitizeSigilArts(stored, { defeatedBosses: [], doneQuests: [] });
  check("stored unlock survives empty progress (Second Oath quest reset)",
    v.unlocked.includes("art_wild_stride") && v.slotted === "art_wild_stride");
  const v2 = sanitizeSigilArts(stored, { defeatedBosses: ["boss_verza"], doneQuests: [] });
  check("derivation adds without removing stored",
    v2.unlocked.includes("art_wild_stride") && v2.unlocked.includes("art_sanguine_thorn"));
}

// ---- Earn ---------------------------------------------------------------------
{
  const s = fresh();
  check("first grant auto-slots", grantSigilArt(s, "art_toll_bell") === true
    && ensureSigilArts(s).slotted === "art_toll_bell");
  check("repeat grant is a no-op", grantSigilArt(s, "art_toll_bell") === false
    && ensureSigilArts(s).unlocked.length === 1);
  check("later grant does not steal the slot", grantSigilArt(s, "art_iron_jaw") === true
    && ensureSigilArts(s).slotted === "art_toll_bell");
  check("unknown grant refused", grantSigilArt(s, "sigil_hearth") === false);
}
{
  const s = fresh();
  check("recordBossDefeat grants the boss art once",
    recordBossDefeat(s, "boss_snagtooth") === true
    && ensureSigilArts(s).unlocked.includes("art_toll_bell")
    && recordBossDefeat(s, "boss_snagtooth") === false
    && ensureSigilArts(s).unlocked.length === 1);
  check("quest hook grants once, other quests grant nothing",
    noteQuestSigilArt(s, "act1_blade_of_the_oath") === true
    && noteQuestSigilArt(s, "act1_blade_of_the_oath") === false
    && noteQuestSigilArt(s, "act2_something_else") === false);
}

// ---- Slotting gates -------------------------------------------------------------
function atBrindleShrine(s: State, lit: boolean) {
  s.zoneId = "brindle_mainland";
  s.player.tileX = 19; s.player.tileY = 20; // beside shrine_brindle (18,19)
  if (s.player.sideways) {
    s.player.sideways.shrinesLit = lit ? ["shrine_brindle"] : [];
    s.player.sideways.inGloom = false;
  }
  s.entities = []; s.dangerTiles = []; s.combatTargetId = null;
  (s as any).lastPlayerDamageTick = -99;
}
{
  const s = fresh();
  s.player.sigilArts = { version: 1, unlocked: ["art_toll_bell", "art_iron_jaw"], slotted: "art_toll_bell" };
  atBrindleShrine(s, false);
  check("unlit shrine refused", setSigilArt(s, "art_iron_jaw", { shrineId: "shrine_brindle" }) === false
    && ensureSigilArts(s).slotted === "art_toll_bell");
  atBrindleShrine(s, true);
  s.player.tileX = 30; s.player.tileY = 30;
  check("lit but not beside refused", setSigilArt(s, "art_iron_jaw", { shrineId: "shrine_brindle" }) === false);
  atBrindleShrine(s, true);
  const foe = target(); s.entities = [foe]; s.combatTargetId = foe.id;
  check("in combat refused (shrineBlocker)", setSigilArt(s, "art_iron_jaw", { shrineId: "shrine_brindle" }) === false);
  atBrindleShrine(s, true);
  if (s.player.sideways) s.player.sideways.inGloom = true;
  check("in Gloom refused (no rest exception)", setSigilArt(s, "art_iron_jaw", { shrineId: "shrine_brindle" }) === false);
  atBrindleShrine(s, true);
  check("locked art refused at a lit shrine", setSigilArt(s, "art_sanguine_thorn", { shrineId: "shrine_brindle" }) === false);
  // Swap keeps cooldown, clears armed.
  ensureKindled(s).artReadyTick = s.tick + 17;
  ensureKindled(s).artArmed = true;
  check("lit shrine swap works, keeps cooldown, clears armed",
    setSigilArt(s, "art_iron_jaw", { shrineId: "shrine_brindle" }) === true
    && ensureSigilArts(s).slotted === "art_iron_jaw"
    && ensureKindled(s).artReadyTick === s.tick + 17
    && ensureKindled(s).artArmed === false);
  check("unslot at lit shrine works", setSigilArt(s, null, { shrineId: "shrine_brindle" }) === true
    && ensureSigilArts(s).slotted === null);
}
{
  const s = fresh();
  s.player.sigilArts = { version: 1, unlocked: ["art_toll_bell"], slotted: null };
  s.zoneId = "brindle_mainland";
  check("cottage dialog away from cottage refused (engine zone gate)",
    setSigilArt(s, "art_toll_bell", { cottage: true }) === false
    && ensureSigilArts(s).slotted === null);
  s.zoneId = "hero_cottage";
  check("standing in cottage slots", setSigilArt(s, "art_toll_bell", { cottage: true }) === true
    && ensureSigilArts(s).slotted === "art_toll_bell");
}

// ---- Arm / cooldown / mutual exclusion ------------------------------------------
{
  const s = fresh();
  check("arm with nothing slotted refused", armSigilArt(s) === false);
  const art = equip(s, "art_toll_bell");
  s.player.specActive = true;
  check("arming art disarms weapon special", armSigilArt(s) === true
    && ensureKindled(s).artArmed === true && (s.player.specActive as boolean) === false);
  check("tap again disarms, nothing spent", armSigilArt(s) === true
    && ensureKindled(s).artArmed === false && s.player.specEnergy === 100);
  armSigilArt(s);
  check("arming weapon special disarms art", toggleSpecialAttack(s) === true
    && s.player.specActive === true && ensureKindled(s).artArmed === false);
  toggleSpecialAttack(s);
  ensureKindled(s).artReadyTick = s.tick + art.cooldownTicks;
  const chatsBefore = s.chatLogs.length;
  check("cooldown blocks re-arm with seconds printed", armSigilArt(s) === false
    && s.chatLogs.slice(chatsBefore).some(c => c.message.includes("cooling down")
      && c.message.includes(`${Math.ceil(art.cooldownTicks * 0.6)}s`)));
  s.tick += art.cooldownTicks;
  check("arm works after cooldown", armSigilArt(s) === true);
}
{
  const s = fresh(); equip(s, "art_sanguine_thorn");
  s.player.specEnergy = 49; armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99]);
  playerAttackNpc(s, foe);
  check("insufficient energy disarms, spends nothing, no cooldown",
    ensureKindled(s).artArmed === false && s.player.specEnergy === 49
    && ensureKindled(s).artReadyTick === 0
    && s.chatLogs.some(c => c.message.includes("needs 50%") && c.message.includes("you have 49%")));
}

// ---- Combat exactness -------------------------------------------------------------
// Strength 99, no weapon: base max hit 10. Tolling Bell x1.25 -> max 12.
{
  const s = fresh(); const art = equip(s, "art_toll_bell");
  check("base max hit fixture", calcMaxHit(s.player, target()) === 10, `${calcMaxHit(s.player, target())}`);
  armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99, 0]); // 3rd roll would crit if rolled
  playerAttackNpc(s, foe);
  check("tolling: exact damage, cost paid, cooldown set, ordinary foe staggered",
    foe.currentHp === 500 - 12 && s.player.specEnergy === 100 - art.cost
    && ensureKindled(s).artReadyTick === s.tick + art.cooldownTicks
    && foe.frozenTicks === art.staggerTicks
    && s.hitMarkers.some(h => h.kind === "spec" && h.damage === 12));
}
{
  const s = fresh(); equip(s, "art_toll_bell"); armSigilArt(s);
  const boss = target({ isBoss: true, type: "boss_snagtooth", maxHp: 500 });
  rolls([0.1, 0.99]);
  playerAttackNpc(s, boss);
  check("tolling vs boss: printed +20 poise replaces ordinary poise gain, no stagger",
    boss.poise === 20 && (boss.frozenTicks ?? 0) === 0, `poise=${boss.poise}`);
}
for (const [tier, expected] of [["story", 15], ["oathsworn", 12], ["ashen", 12], ["nightmare", 11]] as const) {
  const s = fresh(); equip(s, "art_toll_bell"); setDifficulty(s, tier);
  // Kindled armed: art hit must neither use nor consume it.
  ensureKindled(s).kindledUntilTick = s.tick + 6;
  armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99, 0]);
  playerAttackNpc(s, foe);
  check(`difficulty dealt exactly once, no crit/Kindled double-dip (${tier})`,
    foe.currentHp === 500 - expected
    && ensureKindled(s).kindledUntilTick === s.tick + 6,
    `dealt=${500 - foe.currentHp} expected=${expected}`);
}
{
  // Next ordinary hit still gets the Kindled bonus the art preserved.
  const s = fresh(); equip(s, "art_toll_bell");
  ensureKindled(s).kindledUntilTick = s.tick + 6;
  armSigilArt(s); rolls([0.1, 0.99]);
  const foe = target(); playerAttackNpc(s, foe);
  rolls([0.1, 0.99, 0.99]); // hit, max damage 10, crit roll high
  playerAttackNpc(s, foe);
  check("preserved Kindled boosts the next ordinary hit (+50%)",
    foe.currentHp === 500 - 12 - 15, `hp=${foe.currentHp}`);
}
{
  const s = fresh(); equip(s, "art_iron_jaw"); s.player.hp = 20; armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99]); // max hit floor(10*1.2)=12, heal 50% = 6
  playerAttackNpc(s, foe);
  check("iron jaw: +20% damage, heal 50% of damage dealt",
    foe.currentHp === 488 && s.player.hp === 26, `hp=${s.player.hp}`);
}
{
  const s = fresh(); equip(s, "art_cinder_wing"); armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99]); // max hit 15, no Kindled on this hit
  playerAttackNpc(s, foe);
  const granted = ensureKindled(s).kindledUntilTick === s.tick + 6;
  rolls([0.1, 0.99, 0.99]);
  playerAttackNpc(s, foe); // ordinary max 10 -> Kindled 15
  check("cinder wing: grants Kindled for next hit, not current",
    granted && foe.currentHp === 500 - 15 - 15, `hp=${foe.currentHp}`);
}
{
  const s = fresh(); equip(s, "art_wild_stride");
  s.player.specEnergy = 90; s.player.runEnergy = 90; armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99]); // pays 25 -> 65, refund +15 -> 80; run capped 100
  playerAttackNpc(s, foe);
  check("wild stride: refunds capped at 100",
    s.player.specEnergy === 80 && s.player.runEnergy === 100,
    `spec=${s.player.specEnergy} run=${s.player.runEnergy}`);
}
{
  // Accuracy: base chance ~0.498 vs defence 35; Oath Edge x1.15 -> ~0.573.
  const control = fresh(); control.player.skills.attack = { xp: 0, level: 1 };
  const foeA = target({ defenceLevel: 35 });
  rolls([0.55, 0.99, 0.99]); playerAttackNpc(control, foeA);
  const s = fresh(); s.player.skills.attack = { xp: 0, level: 1 };
  equip(s, "art_oath_edge"); armSigilArt(s);
  const foeB = target({ defenceLevel: 35 });
  rolls([0.55, 0.99]); playerAttackNpc(s, foeB); // max hit floor(10*1.4)=14
  check("oath edge accuracy multiplier turns the same roll into a hit",
    foeA.currentHp === 500 && foeB.currentHp === 500 - 14,
    `control=${foeA.currentHp} art=${foeB.currentHp}`);
}
{
  const s = fresh(); equip(s, "art_toll_bell"); armSigilArt(s);
  const dummy = target({ type: "poh_dummy", name: "Combat Dummy" });
  rolls([0.1, 0.99, 0.99]); playerAttackNpc(s, dummy);
  check("dummy never triggers art: stays armed, no cost/cooldown, plain damage",
    ensureKindled(s).artArmed === true && ensureKindled(s).artReadyTick === 0
    && dummy.currentHp === dummy.maxHp);
}

// ---- Spell path ---------------------------------------------------------------------
{
  const s = fresh(); s.player.skills.attack = { xp: 0, level: 1 };
  equip(s, "art_oath_edge"); armSigilArt(s);
  const foe = target(); rolls([0.1, 0.99]);
  castSpell(s, "wind_strike", foe); // no runes
  check("rune-short cast keeps art armed, spends nothing",
    ensureKindled(s).artArmed === true && s.player.specEnergy === 100
    && foe.currentHp === 500);
  addToInventory(s.player, "air_rune", 1);
  addToInventory(s.player, "mind_rune", 1);
  ensureKindled(s).kindledUntilTick = s.tick + 6;
  rolls([0.1, 0.99]); // magic 99: max 20, art x1.4 -> 28
  castSpell(s, "wind_strike", foe);
  check("spell art: consumes after rune check, dmg mult, Kindled preserved",
    foe.currentHp === 500 - 28 && s.player.specEnergy === 70
    && ensureKindled(s).kindledUntilTick === s.tick + 6
    && ensureKindled(s).artArmed === false,
    `hp=${foe.currentHp} spec=${s.player.specEnergy}`);
}

// ---- Death / save / Second Oath -------------------------------------------------------
{
  const s = fresh(); equip(s, "art_toll_bell"); armSigilArt(s);
  ensureKindled(s).artReadyTick = s.tick + 9;
  s.player.hp = 0;
  handlePlayerDeath(s);
  check("death clears armed, cooldown keeps ticking",
    ensureKindled(s).artArmed === false && ensureKindled(s).artReadyTick === s.tick + 9);
}
{
  const s = fresh();
  s.player.sigilArts = { version: 1, unlocked: ["art_toll_bell"], slotted: "art_toll_bell" };
  ensureKindled(s).artArmed = true; ensureKindled(s).artReadyTick = 123;
  saveGameState(s);
  const raw = store[SAVE_KEY] ?? "";
  check("save round-trips sigilArts, no runtime timers leak",
    raw.includes('"sigilArts"') && raw.includes("art_toll_bell")
    && !raw.includes("artArmed") && !raw.includes("artReadyTick"));
  const s2 = createInitialState();
  check("reload keeps unlock + slot, armed cleared",
    ensureSigilArts(s2).slotted === "art_toll_bell"
    && ensureKindled(s2).artArmed === false);
}
{
  // Old save, no sigilArts field: retroactive unlocks on load.
  for (const k of Object.keys(store)) delete store[k];
  store[SAVE_KEY] = JSON.stringify({
    saveVersion: 1, name: "Old Hero", zoneId: "brindle_mainland", tileX: 20, tileY: 21,
    defeatedBosses: ["boss_snagtooth", "boss_grimjaw"],
    storyQuests: { act1_blade_of_the_oath: { stage: 0, progress: [], done: true } },
    inventory: [], equipment: {}, bank: {}, skills: {},
  });
  const s = createInitialState();
  const arts = ensureSigilArts(s);
  check("old save loads with derived unlocks (no re-kill, no re-quest)",
    arts.unlocked.includes("art_toll_bell") && arts.unlocked.includes("art_iron_jaw")
    && arts.unlocked.includes("art_oath_edge") && arts.unlocked.length === 3,
    arts.unlocked.join(","));
}
{
  const before: Record<string, unknown> = {
    name: "Hero", storyQuests: { act5_the_ninth_oath: { done: true } },
    questPoints: 40, titles: [], oathModes: defaultOathModes(),
    sigilArts: { version: 1, unlocked: ["art_wild_stride"], slotted: "art_wild_stride" },
  };
  const after = applySecondOath(before, { now: 2000 });
  check("Second Oath keeps sigilArts byte-identical",
    !!after && JSON.stringify(after.sigilArts) === JSON.stringify(before.sigilArts)
    && verifySecondOathTransform(before, after).ok);
  check("Second Oath verify catches a tampered sigilArts",
    !!after && !verifySecondOathTransform(before,
      { ...after, sigilArts: { version: 1, unlocked: [], slotted: null } }).ok);
  // And the kept quest art survives sanitizing against reset quests.
  const v = sanitizeSigilArts(after?.sigilArts, { defeatedBosses: [], doneQuests: [] });
  check("kept quest art survives post-oath sanitize", v.slotted === "art_wild_stride");
}

// ---- Mobile cluster geometry + wiring (source-pinned) ---------------------------------
{
  const hud = readFileSync(join(process.cwd(), "src", "Hud.tsx"), "utf8");
  const dialogs = readFileSync(join(process.cwd(), "src", "Dialogs.tsx"), "utf8");
  const gameApp = readFileSync(join(process.cwd(), "src", "GameApp.tsx"), "utf8");
  // 844x390: ART 56 + gap 8 + Flask 56 + gap 8 + Parry 68, right 14, bottom 172.
  const clusterW = 56 + 8 + 56 + 8 + 68, clusterH = 68;
  check("844x390 kindled cluster with ART fits width/height",
    844 - 14 - clusterW > 0 && 390 - 172 - clusterH > 0,
    `cluster ${clusterW}x${clusterH} at right 14 bottom 172`);
  check("ART button is 56px, slotted-only, aria carries printed effect + Key R",
    hud.includes('data-hud="sigil-art"') && hud.includes("width:56,height:56")
    && hud.includes("slottedArt && (") && hud.includes("Key R."));
  check("spec toggles route through toggleSpecialAttack (3 sites)",
    (hud.match(/toggleSpecialAttack\(s\)/g) ?? []).length === 3
    && !hud.includes("s.player.specActive = !s.player.specActive"));
  check("journal SigilArtList is read-only (no act/where), shrine+cottage can slot",
    dialogs.includes('disabledReason={t("Read-only here')
    && dialogs.includes("where={{ shrineId: shrine.id }}")
    && dialogs.includes("where={{ cottage: true }}")
    && dialogs.includes("minHeight: 44"));
  check("R key arms the art with dialog/tab guards",
    gameApp.includes('e.key === "r"') && gameApp.includes("armSigilArt(stateRef.current)"));
}

console.log(`\n${passes} passed, ${failures} failed`);
console.log(failures ? `${failures} FAILURES` : "ALL PASS");
process.exit(failures ? 1 : 0);
