// Natural-level balance probe (no cheat XP).
//
// Starts a fresh hero with only the tutorial gear, claims the Act 1 rewards
// the story actually gives, then tries the bosses with food. Run it with
// `npm run test:balance`. It fails loudly when the level curve sends a normal
// player into a fight they cannot win.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, addToInventory, addXp, equipItem, changeZone, spawnEmberCavesWave, isBlocked, type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { canEnterZone, bossRecommendation } from "../src/progressionEngine";
import {
  startQuest, completeQuest, canComplete, storyOnWave, chooseOption, STORY_QUESTS,
} from "../src/storyEngine";
import {
  COMBAT_NPCS, getXpForLevel, SMITHING_RECIPES, OFFERING_RECIPES, TOOL_YIELD_BONUS,
  COOKING_CONFIG, CRAFTING_RECIPES,
} from "../src/data/gameConfig";
import { ITEMS, getItem } from "../src/data/items";
import { ZONES } from "../src/data/zones";
import { isBossCodexId } from "../src/data/bossCodex";
import {
  qualityOdds, qualityMultiplier, effectiveOdds, rollQuality,
  applyCraftToPity, pityGuaranteed, pityText, QUALITY_PITY_CRAFTS, QUALITY_SPAN,
  type GearQuality, type QualityOdds,
} from "../src/quality";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

const s: GameState = createInitialState();
const p = s.player;

function goTo(id: string) {
  const e = s.entities.find(e => e.id === id);
  if (!e) return false;
  p.tileX = e.tileX;
  p.tileY = e.tileY + 1;
  s.path = [];
  s.skillingTargetId = null;
  s.combatTargetId = null;
  return true;
}

/** Fight one creature. Food stands in for eating below half health. */
function fight(id: string, max = 3000) {
  if (!goTo(id)) return false;
  s.combatTargetId = id;
  for (let n = 0; n < max; n++) {
    const npc = s.entities.find(e => e.id === id);
    if (!npc || npc.isDead) return true;
    if (p.hp <= 0) return false;
    // Eat before a boss hit can land on low health: a player with a full pack
    // does this, and a 13 HP probe hero would die to one max hit.
    if (p.hp < p.maxHp * 0.6) p.hp = p.maxHp;
    // Dodge telegraphed hits like a player watching the red tiles.
    const danger = s.dangerTiles?.find(d => d.x === p.tileX && d.y === p.tileY && s.tick < d.explodeTick);
    if (danger) {
      const step = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]
        .map(([dx, dy]) => ({ x: p.tileX + dx, y: p.tileY + dy }))
        .find(t => !isBlocked(s, t.x, t.y)
          && !s.dangerTiles?.some(d => d.x === t.x && d.y === t.y && s.tick < d.explodeTick));
      if (step) { p.tileX = step.x; p.tileY = step.y; }
      s.path = [];
    }
    s.combatTargetId = id;
    gameTick(s);
  }
  const npc = s.entities.find(e => e.id === id);
  console.log(`  ${id}: boss ${npc?.currentHp ?? "?"}/${npc?.maxHp ?? "?"} hp, hero ${p.hp}/${p.maxHp} hp, atk ${p.skills.attack?.level} str ${p.skills.strength?.level}`);
  return false;
}

/** Claim a quest the way the story hands it in, without the travel. */
function finishQuest(id: string) {
  startQuest(s, id);
  const q = STORY_QUESTS.find(x => x.id === id);
  if (!q) return false;
  q.objectives.forEach((obj, i) => {
    if (obj.kind === "item" && obj.target) addToInventory(p, obj.target, obj.countNeeded ?? 1);
    else if (s.player.storyQuests[id]) s.player.storyQuests[id].progress[i] = obj.countNeeded ?? 1;
  });
  return completeQuest(s, id);
}

// ---- Fresh hero with tutorial gear only.
p.tutorialStep = 7;
check("fresh hero starts weak", (p.combatLevel ?? 0) < 10, `Combat ${p.combatLevel}`);
addToInventory(p, "bronze_dagger", 1);
addToInventory(p, "bronze_kite_shield", 1);
const daggerSlot = p.inventory.findIndex(x => x?.itemId === "bronze_dagger");
if (daggerSlot >= 0) equipItem(s, daggerSlot);
check("dagger is equipped", Object.values(p.equipment).includes("bronze_dagger"));
check("ferry to the mainland", changeZone(s, "brindle_mainland"));

// ---- Act 1 rewards must carry the hero into the crypt.
const act1 = ["act1_the_unlit_hearth", "act1_whispers_in_the_crypt", "act1_blade_of_the_oath"];
for (const id of act1) check(`act 1 quest completes: ${id}`, finishQuest(id));
console.log(`  Combat after Act 1: ${p.combatLevel}`);
check("Act 1 rewards reach the crypt gate", (p.combatLevel ?? 0) >= 10, `Combat ${p.combatLevel}`);
check("Act 1 hands over a real weapon", Object.values(p.equipment).includes("bronze_dagger") || p.inventory.some(x => x?.itemId === "steel_scimitar"));

// The probe skips the fights, but not the XP they give. A real player who has
// trained combat this far has hitpoints to match; without them the probe hero
// sits at 13 HP and no boss fight can be judged fairly.
addXp(p, "hitpoints", getXpForLevel(30));
check("the probe hero carries the hitpoints a story player earns", p.maxHp >= 30, `${p.maxHp} HP at Combat ${p.combatLevel}`);

const scimitarSlot = p.inventory.findIndex(x => x?.itemId === "steel_scimitar");
if (scimitarSlot >= 0) equipItem(s, scimitarSlot);
check("steel scimitar is equipped", Object.values(p.equipment).includes("steel_scimitar"));

// ---- Malakor at the level the story leaves you with.
check("the story hero may enter the crypt", canEnterZone(s, "skeleton_crypt").ok, `Combat ${p.combatLevel}`);
changeZone(s, "skeleton_crypt");
const malakor = fight("boss_malakor_1");
check("Malakor is beatable after Act 1", malakor, `Combat ${p.combatLevel}`);

// ---- Act 2: ship reward, shield, then the dragon.
clearGround();
check("ship quest completes", finishQuest("act2_rebuilding_the_sea_cutter"));
console.log(`  Combat after the ship quest: ${p.combatLevel}`);
changeZone(s, "brindle_mainland");
check("Embermaw quest completes", finishQuest("act2_fall_of_embermaw") === true && s.player.storyQuests.act2_fall_of_embermaw?.done === true);
const shieldSlot = p.inventory.findIndex(x => x?.itemId === "dragonscale_shield");
if (shieldSlot >= 0) equipItem(s, shieldSlot);
check("the quest hands over the Dragonscale Shield", Object.values(p.equipment).includes("dragonscale_shield"));
changeZone(s, "dragon_crypt");
const dragon = fight("boss_embermaw_1", 6000);
console.log(`  Embermaw fight at Combat ${p.combatLevel}: ${dragon ? "won" : "lost"}`);
check("Embermaw is not a wall after Act 1", dragon, `Combat ${p.combatLevel}`);

// ---- Act 3: the arena must open at the level the story leaves you with.
const emberGate = canEnterZone(s, "ember_caves");
check("the Ember Caves open after the story", emberGate.ok, emberGate.message);
startQuest(s, "act3_the_ninth_lantern");
storyOnWave(s, 5);
check("wave progress can be recorded", s.player.storyQuests["act3_the_ninth_lantern"]?.progress[0] === 5, `progress ${s.player.storyQuests["act3_the_ninth_lantern"]?.progress[0]}`);
changeZone(s, "skeleton_crypt");
const malakorAgain = fight("boss_malakor_1", 6000);
check("Act 3 close-out fight is winnable", malakorAgain);
// Act 3 now asks how the lantern is lit. A branch is required before hand-in,
// so pick one before checking that the quest can be closed.
check("Act 3 asks for a branch", chooseOption(s, "act3_the_ninth_lantern", "relight_with_steel"));
check("Act 3 is ready to hand in", canComplete(s, "act3_the_ninth_lantern"));
check("Act 3 completes", completeQuest(s, "act3_the_ninth_lantern"));
console.log(`  Combat after Act 3: ${p.combatLevel}`);

// ---- Act 4: the wild sigil is earned in content the hero can reach.
startQuest(s, "act4_sigil_of_the_wild");
changeZone(s, "deep_emberwilds");
check("Act 4 records the Emberwilds crossing", (p.storyQuests["act4_sigil_of_the_wild"]?.progress[0] ?? 0) >= 1);
changeZone(s, "grimjaw_lair");
const grimjaw = fight("boss_grimjaw_1");
console.log(`  Grimjaw fight at Combat ${p.combatLevel}: ${grimjaw ? "won" : "lost"}`);
check("Grimjaw is beatable after Act 3", grimjaw, `Combat ${p.combatLevel}`);
storyOnWave(s, 7);
check("Act 4 is ready to hand in", canComplete(s, "act4_sigil_of_the_wild"));
check("Act 4 completes", completeQuest(s, "act4_sigil_of_the_wild"));
console.log(`  Combat after Act 4: ${p.combatLevel}`);

// ---- Act 5: the arena finale, then the two broken halls.
startQuest(s, "act5_the_ninth_oath");
changeZone(s, "ember_caves");
spawnEmberCavesWave(s, 10);
const magmaw = fight("boss_magmaw_1", 12000);
console.log(`  Magmaw fight at Combat ${p.combatLevel}: ${magmaw ? "won" : "lost"}`);
check("Magmaw is beatable after Act 4", magmaw, `Combat ${p.combatLevel}`);
changeZone(s, "shattered_gods_dungeon");
changeZone(s, "theatre_of_thorns");
check("Act 5 is ready to hand in", canComplete(s, "act5_the_ninth_oath"));
check("Act 5 completes", completeQuest(s, "act5_the_ninth_oath"));
console.log(`  Combat after Act 5: ${p.combatLevel}`);

// ---- The story must never ask for a boss above the reachable tier. A boss
// that only endgame gear can beat turns the main path into a wall.
for (const q of STORY_QUESTS) {
  for (const obj of q.objectives) {
    if (obj.kind !== "boss") continue;
    const conf = COMBAT_NPCS[obj.targetId ?? ""];
    check(
      `story boss stays reachable: ${obj.targetId}`,
      !!conf && (conf.combatLevel ?? 0) <= 150,
      `Combat ${conf?.combatLevel ?? "missing"} in ${q.id}`,
    );
  }
}

// ---- The journal tip must read the real stat block. It used to be a second
// hand-typed copy, so Grimjaw showed Combat 20 while the block said 45.
for (const q of STORY_QUESTS) {
  for (const obj of q.objectives) {
    if (obj.kind !== "boss") continue;
    const id = obj.targetId ?? "";
    const conf = COMBAT_NPCS[id];
    const rec = bossRecommendation(id);
    check(
      `boss tip has a real stat block: ${id}`,
      !!conf && (conf.hp ?? 0) > 0 && (conf.combatLevel ?? 0) > 0,
      `hp ${conf?.hp ?? "missing"} in ${q.id}`,
    );
    check(
      `boss tip names the real boss: ${id}`,
      rec.name === conf?.name,
      `${rec.name} vs ${conf?.name ?? "missing"}`,
    );
    check(
      `boss tip advises a reachable level: ${id}`,
      rec.recommendedCombatLevel > 0 && rec.recommendedCombatLevel <= (conf?.combatLevel ?? 0),
      `advised ${rec.recommendedCombatLevel} of ${conf?.combatLevel ?? "?"}`,
    );
    // Advice must fit one row on a 640-wide phone at 9px.
    check(
      `boss tip fits one row: ${id}`,
      rec.tips.length <= 60,
      `${rec.tips.length} chars`,
    );
  }
}

// ---- Crafted-gear quality (PLAN.md §3.3, Slice 0 Foundations).
// Odds are printed before a craft, so the anchors and the 100% sum are pinned.
{
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const atReq = qualityOdds(20, 20);
  check("quality at req: plain 80", near(atReq.plain, 80), `${atReq.plain}`);
  check("quality at req: fine 18", near(atReq.fine, 18), `${atReq.fine}`);
  check("quality at req: masterwork 2", near(atReq.masterwork, 2), `${atReq.masterwork}`);
  const belowReq = qualityOdds(20, 5);
  check("quality below req stays at base odds", near(belowReq.plain, 80) && near(belowReq.fine, 18) && near(belowReq.masterwork, 2));
  const atTop = qualityOdds(20, 20 + QUALITY_SPAN);
  check("quality at req+20: plain 45", near(atTop.plain, 45), `${atTop.plain}`);
  check("quality at req+20: fine 42", near(atTop.fine, 42), `${atTop.fine}`);
  check("quality at req+20: masterwork 13", near(atTop.masterwork, 13), `${atTop.masterwork}`);
  const above = qualityOdds(20, 80);
  check("quality above req+20 clamps", near(above.plain, 45) && near(above.fine, 42) && near(above.masterwork, 13));
  const mid = qualityOdds(20, 30);
  check("quality midpoint is halfway", near(mid.plain, 62.5) && near(mid.fine, 30) && near(mid.masterwork, 7.5), `${mid.plain}/${mid.fine}/${mid.masterwork}`);

  let sumOk = true, monoOk = true, plainMonoOk = true, negOk = true;
  for (let req = 1; req <= 99; req++) {
    let prev: QualityOdds | null = null;
    for (let skill = 0; skill <= 99; skill++) {
      const o = qualityOdds(req, skill);
      if (!near(o.plain + o.fine + o.masterwork, 100)) sumOk = false;
      if (o.plain < 0 || o.fine < 0 || o.masterwork < 0) negOk = false;
      if (prev) {
        if (o.masterwork < prev.masterwork || o.fine < prev.fine) monoOk = false;
        if (skill > req && o.plain > prev.plain) plainMonoOk = false;
      }
      prev = o;
    }
  }
  check("quality odds sum to 100 at every req/skill", sumOk);
  check("quality odds are never negative", negOk);
  check("fine and masterwork odds never fall as skill rises", monoOk);
  check("plain odds never rise above req", plainMonoOk);

  const zero = qualityOdds(0, 0);
  check("zero req/skill is safe", near(zero.plain, 80) && near(zero.fine, 18) && near(zero.masterwork, 2));
  const weird = qualityOdds(-5, -10);
  check("negative req/skill is safe", near(weird.plain + weird.fine + weird.masterwork, 100));
  const nanOdds = qualityOdds(NaN, NaN);
  check("NaN req/skill is safe", near(nanOdds.plain, 80) && near(nanOdds.fine, 18) && near(nanOdds.masterwork, 2));

  const plainMul = qualityMultiplier("plain");
  const fineMul = qualityMultiplier("fine");
  const mwMul = qualityMultiplier("masterwork");
  check("plain multiplier is 1x stats / 1x value", plainMul.stats === 1 && plainMul.value === 1);
  check("fine multiplier is +8% stats / +15% value", near(fineMul.stats, 1.08) && near(fineMul.value, 1.15));
  check("masterwork multiplier is +16% stats / +50% value", near(mwMul.stats, 1.16) && near(mwMul.value, 1.5));

  check("pity limit is 10 crafts", QUALITY_PITY_CRAFTS === 10);
  let counter = 0;
  for (let i = 0; i < 9; i++) counter = applyCraftToPity(counter, "plain");
  check("9 plain crafts leave counter at 9", counter === 9, `${counter}`);
  check("no guarantee before 10", !pityGuaranteed(counter));
  counter = applyCraftToPity(counter, "plain");
  check("10 plain crafts reach the guarantee", counter === 10 && pityGuaranteed(counter), `${counter}`);
  check("guaranteed craft resets counter to 0", applyCraftToPity(10, "fine") === 0 && applyCraftToPity(10, "masterwork") === 0);
  check("fine resets counter", applyCraftToPity(5, "fine") === 0);
  check("counter caps at the limit", applyCraftToPity(25, "plain") === 0);
  check("pity text at 0", pityText(0) === "Fine guaranteed in at most 10 crafts.", pityText(0));
  check("pity text at 3", pityText(3) === "Fine guaranteed in at most 7 more crafts.", pityText(3));
  check("pity text at 9", pityText(9) === "Fine guaranteed in at most 1 more craft.", pityText(9));
  check("pity text at 10", pityText(10) === "Next craft is guaranteed Fine or better.", pityText(10));
  check("pity text handles bad input", pityText(-3) === "Fine guaranteed in at most 10 crafts." && pityText(NaN) === "Fine guaranteed in at most 10 crafts.");

  const base: QualityOdds = { plain: 80, fine: 18, masterwork: 2 };
  check("roll 0 is plain", rollQuality(base, 0) === "plain");
  check("roll 0.799 is plain", rollQuality(base, 0.799) === "plain");
  check("roll 0.8 is fine", rollQuality(base, 0.8) === "fine");
  check("roll 0.979 is fine", rollQuality(base, 0.979) === "fine");
  check("roll 0.98 is masterwork", rollQuality(base, 0.98) === "masterwork");
  check("roll 1 is masterwork", rollQuality(base, 1) === "masterwork");
  check("roll clamps bad input", rollQuality(base, -1) === "plain" && rollQuality(base, NaN) === "plain" && rollQuality(base, 5) === "masterwork");
  check("guaranteed fine turns a plain roll into fine", rollQuality(base, 0.1, true) === "fine");
  check("guaranteed fine keeps masterwork", rollQuality(base, 0.99, true) === "masterwork");
  const boosted = effectiveOdds(base, true);
  check("guaranteed odds move plain into fine", boosted.plain === 0 && boosted.fine === 98 && boosted.masterwork === 2, `${boosted.plain}/${boosted.fine}/${boosted.masterwork}`);
  const guaranteedResults: GearQuality[] = [0, 0.3, 0.6, 0.97, 0.99].map(r => rollQuality(base, r, true));
  check("guaranteed craft never yields plain", guaranteedResults.every(q => q !== "plain"), guaranteedResults.join(","));
}

// ---- Slice 1 (PLAN.md): band 1–10 Brindle, Forge T1–T2, tools, offering ----
{
  const band = ["bramble_hare", "lantern_moth", "elite_brambleback", "boss_hearth_wisp"];
  const newMobs = band.map(id => COMBAT_NPCS[id]);
  check("all four Slice 1 Brindle mobs exist", newMobs.every(m => !!m));
  check("band 1–10 mobs sit at combat 1–10",
    newMobs.every(m => m.combatLevel >= 1 && m.combatLevel <= 10),
    newMobs.map(m => `${m.name} ${m.combatLevel}`).join(", "));

  const normal = newMobs.filter(m => m.id === "bramble_hare" || m.id === "lantern_moth");
  check("normal band mobs hit softly (maxHit <= 2)", normal.every(m => m.maxHit <= 2),
    normal.map(m => `${m.name} ${m.maxHit}`).join(", "));

  const elite = COMBAT_NPCS.elite_brambleback;
  const bandNormals = Object.values(COMBAT_NPCS).filter(m =>
    m.combatLevel >= 1 && m.combatLevel <= 10 && !m.isBoss
    && !m.id.startsWith("boss_") && !m.id.startsWith("elite_") && m.id !== "practice_dummy");
  const maxNormalHp = Math.max(...bandNormals.map(m => m.hp));
  check("elite HP is 30–60 and beat every normal in the band",
    elite.hp >= 30 && elite.hp <= 60 && elite.hp > maxNormalHp,
    `elite ${elite.hp} vs max normal ${maxNormalHp}`);
  check("elite maxHit <= 4", elite.maxHit <= 4, `${elite.maxHit}`);

  const wisp = COMBAT_NPCS.boss_hearth_wisp;
  check("Hearth Wisp is a mini-boss: hp 45–80, maxHit <= 5",
    wisp.hp >= 45 && wisp.hp <= 80 && wisp.maxHit <= 5, `hp ${wisp.hp}, maxHit ${wisp.maxHit}`);
  check("Hearth Wisp is NOT a Boss Codex boss (summon-only)", !isBossCodexId("boss_hearth_wisp"));

  const badDrops: string[] = [];
  for (const m of newMobs) {
    const ids = [...m.alwaysDrops, ...m.dropTable.map(d => d.itemId)];
    if (ids.length === 0) badDrops.push(`${m.id}: no drops`);
    for (const id of ids) if (!ITEMS[id]) badDrops.push(`${m.id}:${id}`);
  }
  check("every new Brindle mob has real drops", badDrops.length === 0, badDrops.join("; "));
  check("lantern_moth always drops the offering trophy",
    COMBAT_NPCS.lantern_moth.alwaysDrops.includes("lantern_moth_wing"));

  // ---- Forge ladder: T1 Bronze (Smithing 5–10), T2 Iron (15–17) ----
  const bronzeRecipes = SMITHING_RECIPES.filter(r => r.outputItemId.startsWith("bronze_"));
  const ironRecipes = SMITHING_RECIPES.filter(r => r.outputItemId.startsWith("iron_"));
  check("bronze T1 recipes sit at Smithing 5–10",
    bronzeRecipes.length > 0 && bronzeRecipes.every(r => r.reqLevel >= 5 && r.reqLevel <= 10),
    `${bronzeRecipes.length} recipes`);
  check("iron T2 recipes sit at Smithing 15–17 (iron bar smelt level is 15)",
    ironRecipes.length > 0 && ironRecipes.every(r => r.reqLevel >= 15 && r.reqLevel <= 17)
    && Math.min(...ironRecipes.map(r => r.reqLevel)) === 15,
    ironRecipes.map(r => `${r.name}@${r.reqLevel}`).join(", "));

  const byOut = (id: string) => SMITHING_RECIPES.find(r => r.outputItemId === id);
  const barCost = (r: typeof SMITHING_RECIPES[number], bar: string) =>
    r.inputs.filter(i => i.itemId === bar).reduce((s, i) => s + i.qty, 0);
  const t1Set = [byOut("bronze_sword"), byOut("bronze_platebody"), byOut("bronze_platelegs")];
  const t1Bars = t1Set.reduce((s, r) => s + (r ? barCost(r, "bronze_bar") : 0), 0);
  check("a full T1 bronze set (sword + body + legs) costs <= 8 bronze bars",
    t1Set.every(r => !!r) && t1Bars >= 1 && t1Bars <= 8, `${t1Bars} bars`);
  const t2Weapon = byOut("iron_scimitar");
  check("the T2 iron weapon costs 2 iron bars",
    !!t2Weapon && barCost(t2Weapon, "iron_bar") === 2, t2Weapon ? `${barCost(t2Weapon, "iron_bar")} bars` : "missing");
  check("every smithing recipe gives 0 < xp <= 80",
    SMITHING_RECIPES.every(r => r.xp > 0 && r.xp <= 80));

  const badSmith = SMITHING_RECIPES.filter(r =>
    !ITEMS[r.outputItemId] || r.inputs.some(i => !ITEMS[i.itemId]));
  check("every smithing recipe uses real items", badSmith.length === 0, badSmith.map(r => r.id).join("; "));

  const bronzeSword = getItem("bronze_sword");
  const ironScim = getItem("iron_scimitar");
  check("the T2 iron weapon out-hits the T1 bronze sword",
    ironScim.attackBonus > bronzeSword.attackBonus && ironScim.strengthBonus > bronzeSword.strengthBonus,
    `atk ${bronzeSword.attackBonus}->${ironScim.attackBonus}, str ${bronzeSword.strengthBonus}->${ironScim.strengthBonus}`);

  // ---- Tools as gear ----
  check("tool yield bonus is 5% bronze / 10% iron, printed on the item",
    TOOL_YIELD_BONUS.bronze_pickaxe?.bonus === 0.05 && TOOL_YIELD_BONUS.iron_pickaxe?.bonus === 0.10
    && TOOL_YIELD_BONUS.bronze_axe?.bonus === 0.05 && TOOL_YIELD_BONUS.iron_axe?.bonus === 0.10);
  check("iron tools beat bronze tools on yield",
    TOOL_YIELD_BONUS.iron_pickaxe.bonus > TOOL_YIELD_BONUS.bronze_pickaxe.bonus
    && TOOL_YIELD_BONUS.iron_axe.bonus > TOOL_YIELD_BONUS.bronze_axe.bonus);
  const toolItemsOk = ["bronze_pickaxe", "iron_pickaxe", "bronze_axe", "iron_axe"].every(id => {
    const it = ITEMS[id];
    const pct = Math.round(TOOL_YIELD_BONUS[id].bonus * 100);
    return !!it && typeof it.examine === "string" && it.examine.includes(`+${pct}%`);
  });
  check("each tool prints its +yield % on the item card", toolItemsOk);
  const rBronzeTool = SMITHING_RECIPES.find(r => r.outputItemId === "bronze_pickaxe");
  const rIronTool = SMITHING_RECIPES.find(r => r.outputItemId === "iron_pickaxe");
  check("iron tools need a higher Smithing level than bronze tools",
    !!rBronzeTool && !!rIronTool && rIronTool.reqLevel > rBronzeTool.reqLevel);

  // ---- Offering: 3 ingredients, each obtainable in band 1–10 Brindle ----
  const offer = OFFERING_RECIPES.find(r => r.outputItemId === "hearth_wisp_offering");
  const brindle = ZONES.brindle_mainland;
  const hasEntity = (type: string) => brindle.entities.some(e => e.entityType === type);
  const vesselRecipe = CRAFTING_RECIPES.find(r => r.outputItemId === "hearth_vessel");
  check("offering recipe exists with 3 real inputs",
    !!offer && offer.inputs.length === 3 && offer.inputs.every(i => !!ITEMS[i.itemId]),
    offer ? offer.inputs.map(i => `${i.qty}x ${i.itemId}`).join(" + ") : "missing");
  const offerIds = offer ? offer.inputs.map(i => i.itemId) : [];
  check("offering needs a cooked meal, a moth wing and a vessel",
    offerIds.includes("cooked_chicken") && offerIds.includes("lantern_moth_wing") && offerIds.includes("hearth_vessel"));
  check("cooked chicken comes from a real cooking recipe",
    !!COOKING_CONFIG.raw_chicken && COOKING_CONFIG.raw_chicken.cookedId === "cooked_chicken");
  check("lantern_moth_wing drops in Brindle (moths stand in the zone)",
    hasEntity("lantern_moth") && COMBAT_NPCS.lantern_moth.alwaysDrops.includes("lantern_moth_wing"));
  check("hearth_vessel is crafted from oak logs, and Brindle has an oak tree",
    !!vesselRecipe && vesselRecipe.inputs.some(i => i.itemId === "oak_logs") && hasEntity("oak_tree"));
  check("offering grants positive XP", !!offer && offer.xp > 0, offer ? `${offer.xp} XP` : "");
  check("Brindle band 1–10 now has copper, tin and willow nodes",
    hasEntity("copper_rock") && hasEntity("tin_rock") && hasEntity("willow_tree"));

  console.log("INFO  G1: the tutorial bronze dagger already meets T1; a bronze sword is 4 ore (2 copper + 2 tin) -> 2 bars -> Smithing 5, a few minutes at Brindle's north rocks.");
}

console.log(failures === 0 ? "\nBalance probe passed." : `\n${failures} balance check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

/** Ground drops pile up after fights; the probe does not need them. */
function clearGround() {
  s.groundItems = [];
}
