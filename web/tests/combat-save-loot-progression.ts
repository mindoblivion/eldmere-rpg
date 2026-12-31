// Combat / save / loot / progression regression (2026-12-12).
// Added after an invalid-test audit found checks that could not fail
// (check(..., true), `|| true`, nonexistent item ids whose fallback price
// is 0). Every check here asserts an exact value, a boundary, or a sweep
// over the real data, and Math.random is stubbed wherever dice are rolled.
// Run with `npm run test:regression` (part of test:all).
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, addToInventory, countItem, addXp, changeZone,
  calcHitChance, calcMaxHit, playerAttackNpc, npcAttackPlayer,
  handlePlayerDeath, saveGameState, shopSellPrice, isBoundItem,
  createMarketOffer, pickupGroundItem, addToCollectionLog, type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { ITEMS, getItem } from "../src/data/items";
import {
  COMBAT_NPCS, COLLECTION_LOG_CATEGORIES, TREASURE_ALBUM_CATEGORIES,
  SKILLS, getXpForLevel, getLevelForXp,
} from "../src/data/gameConfig";
import { casketOddsText, openCasketItem, rollAndDropKillLoot, isUniqueItem, recordCollection } from "../src/lootEngine";
import { canEnterZone, deathReclaimFee, bossRecommendation } from "../src/progressionEngine";
import { startQuest, storyOnWave, STORY_QUESTS, storyComplete, questsForNpc, completeQuest, journalViewModel } from "../src/storyEngine";
import { deriveStats } from "../src/characterStats";
import { validateSaveText, SAVE_KEY } from "../src/saveSlots";

let failures = 0, total = 0;
function check(name: string, ok: boolean, detail = "") {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function fresh(): GameState {
  for (const k of Object.keys(store)) delete store[k];
  return createInitialState();
}
const realRandom = Math.random;
function stubSequence(vals: number[]) {
  let i = 0;
  Math.random = () => vals[Math.min(i++, vals.length - 1)];
}
function restoreRandom() { Math.random = realRandom; }

// ============================ COMBAT ============================

// Hit chance is clamped to [0.2, 0.95] at both extremes, not just typical.
{
  const s = fresh(); const p = s.player;
  p.skills.attack = { xp: 0, level: 99 };
  p.equipment.WEAPON = "granite_maul";
  const weak: any = { defenceLevel: 1, defBonus: 0 };
  check("hit chance caps at 0.95 vs a weak target", calcHitChance(p, weak) === 0.95, `${calcHitChance(p, weak)}`);
  p.skills.attack = { xp: 0, level: 1 };
  p.equipment.WEAPON = "bronze_dagger";
  const wall: any = { defenceLevel: 99, defBonus: 200 };
  check("hit chance floors at 0.2 vs a wall", calcHitChance(p, wall) === 0.2, `${calcHitChance(p, wall)}`);
  // Monotonic in target defence: each step up never helps the attacker.
  const chances = [0, 20, 40, 60, 80].map(d => calcHitChance(p, { defenceLevel: d, defBonus: 0 } as any));
  check("hit chance never rises as defence rises",
    chances.every((c, i) => i === 0 || c <= chances[i - 1]), chances.map(c => c.toFixed(3)).join(","));
}

// Max hit: floor of 1 unarmed at level 1, strictly rises with Strength.
{
  const s = fresh(); const p = s.player;
  p.skills.strength = { xp: 0, level: 1 };
  check("max hit floors at 1", calcMaxHit(p) >= 1, `${calcMaxHit(p)}`);
  const hits = [1, 20, 40, 60, 80, 99].map(lvl => {
    p.skills.strength = { xp: 0, level: lvl };
    return calcMaxHit(p);
  });
  check("max hit rises with Strength level",
    hits.every((h, i) => i === 0 || h >= hits[i - 1]) && hits[hits.length - 1] > hits[0],
    hits.join(","));
}

// A killing blow grants loot/XP once: attacking a corpse is a no-op.
{
  const s = fresh(); const p = s.player;
  p.equipment.WEAPON = "steel_scimitar";
  p.skills.strength = { xp: 0, level: 99 };
  const rat = s.entities.find(e => e.id === "tut_rat_1")!;
  rat.currentHp = 1; rat.maxHp = 100;
  stubSequence([0, 0.99]);
  playerAttackNpc(s, rat);
  restoreRandom();
  const xpAfterKill = p.skills.attack.xp + p.skills.strength.xp;
  const markersAfterKill = s.hitMarkers.length;
  stubSequence([0, 0.99]);
  playerAttackNpc(s, rat);
  restoreRandom();
  check("attacking a corpse grants no XP and no hitsplat",
    rat.isDead && p.skills.attack.xp + p.skills.strength.xp === xpAfterKill
    && s.hitMarkers.length === markersAfterKill);
}

// Boss phase 2 reads currentHp (Dec 12 tick fix): above half = no phase,
// at/below half = phase exactly once, reinforcements not re-summoned.
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7; p.combatLevel = 99;
  changeZone(s, "grimjaw_lair");
  const boss = s.entities.find(e => e.type === "boss_grimjaw")!;
  p.hp = p.maxHp = 200;
  p.tileX = boss.tileX; p.tileY = boss.tileY + 2;
  boss.currentHp = Math.floor(boss.maxHp * 0.51);
  gameTick(s);
  check("Grimjaw above half HP does not enrage", !(boss as any).phase2Triggered);
  boss.currentHp = Math.floor(boss.maxHp * 0.5);
  gameTick(s);
  const bruisers = s.entities.filter(e => e.type === "goblin_bruiser").length;
  check("Grimjaw at half HP enrages and summons 2 bruisers",
    (boss as any).phase2Triggered === true && bruisers === 2, `${bruisers} bruisers`);
  gameTick(s); gameTick(s);
  check("Grimjaw phase 2 summons only once",
    s.entities.filter(e => e.type === "goblin_bruiser").length === 2);
}

// NPC damage never heals the player and never drops HP below the death path.
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7;
  changeZone(s, "brindle_mainland");
  const gob = s.entities.find(e => e.id === "goblin_1")!;
  p.hp = p.maxHp = 50;
  stubSequence([0.5, 0.5, 0.5]);
  npcAttackPlayer(s, gob);
  restoreRandom();
  check("NPC hit deals bounded damage", p.hp <= 50 && p.hp >= 50 - (gob.maxHit ?? 10), `${p.hp}/50`);
}

// Death keeps exactly the 3 most valuable stacks (by stack value).
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7;
  changeZone(s, "brindle_mainland");
  p.inventory = [
    { itemId: "coins", amount: 1000 },          // value 1000
    { itemId: "cooked_shark", amount: 1 },      // value 1800
    { itemId: "steel_scimitar", amount: 1 },    // value > 1000
    { itemId: "logs", amount: 1 },              // value 10 -> gravestone
    { itemId: "bucket", amount: 1 },            // value 10 -> gravestone
    ...new Array(23).fill(null),
  ] as any;
  handlePlayerDeath(s);
  const kept = p.inventory.filter(Boolean).map(x => x!.itemId).sort();
  const grave = (p.gravestone?.items ?? []).map(i => i.itemId).sort();
  check("death keeps the 3 most valuable stacks",
    JSON.stringify(kept) === JSON.stringify(["coins", "cooked_shark", "steel_scimitar"]), kept.join(","));
  check("death gravestones the rest", JSON.stringify(grave) === JSON.stringify(["bucket", "logs"]), grave.join(","));
  check("death respawns at full HP on the mainland", p.hp === p.maxHp && s.zoneId === "brindle_mainland");
}

// ============================ SAVE ============================

// Affixed gear survives save + load with mods intact (equipment + bag).
{
  const s = fresh();
  s.player.name = "Affix Keeper";
  s.player.equipment.WEAPON = "iron_scimitar";
  s.player.equipmentAffixes = { WEAPON: { displayName: "Blazing Iron Scimitar", rarity: "RARE", mods: { attackPower: 5 } } };
  const slot = s.player.inventory.findIndex(x => x === null);
  s.player.inventory[slot] = {
    itemId: "steel_scimitar", amount: 1,
    affix: { displayName: "Emberforged Steel Scimitar", rarity: "UNCOMMON", mods: { strengthBonus: 2 } },
  } as any;
  check("affix save writes", saveGameState(s));
  const r = createInitialState();
  check("equipped affix round-trips", r.player.equipmentAffixes?.WEAPON?.mods?.attackPower === 5
    && r.player.equipmentAffixes?.WEAPON?.displayName === "Blazing Iron Scimitar");
  check("bag affix round-trips",
    r.player.inventory.some(x => x?.itemId === "steel_scimitar" && (x as any).affix?.mods?.strengthBonus === 2));
}

// A save holding an item id this build does not know keeps it (forward
// compat), but a damaged affix record is dropped, not crashed on.
{
  const s = fresh();
  store[SAVE_KEY] = JSON.stringify({
    name: "Future Hero", zoneId: "brindle_mainland",
    skills: { attack: { xp: 100, level: 2 } },
    inventory: [{ itemId: "item_from_a_newer_build", amount: 3 }],
    equipment: { WEAPON: "bronze_dagger" },
    equipmentAffixes: { WEAPON: { displayName: 42, mods: "lots" }, BODY: null },
    bank: {},
  });
  const r = createInitialState();
  check("unknown item id is preserved on load", countItem(r.player, "item_from_a_newer_build") === 3);
  check("damaged affix records are dropped",
    !r.player.equipmentAffixes?.WEAPON && !r.player.equipmentAffixes?.BODY);
  void s;
}

// Strict import validation rejects each damaged shape with its own problem.
{
  const base = { name: "H", zoneId: "brindle_mainland", skills: {}, inventory: [] };
  check("strict validate accepts a minimal hero", validateSaveText(JSON.stringify(base), true).ok);
  check("strict validate rejects progress as a string",
    validateSaveText(JSON.stringify({ ...base, skills: "lots", inventory: "lots" }), true).ok === false);
  check("validate rejects a future save version",
    (validateSaveText(JSON.stringify({ ...base, saveVersion: 9999 })) as any).problem === "future-version");
  check("validate rejects a non-object", (validateSaveText("[1,2,3]") as any).problem === "not-a-save");
  check("validate rejects truncated JSON", (validateSaveText('{"name":"H","inv') as any).problem === "not-json");
}

// ============================ LOOT ============================

// Every id the game grants, pools, or logs must be a real registered item.
// (Regression: trimmed_rune_armor, dawnlight_brew_4, yew_logs and several
// collection-log ids fell back to the unknown-item placeholder.)
{
  const missing: string[] = [];
  const need = (id: string, where: string) => { if (!(id in ITEMS)) missing.push(`${id} (${where})`); };
  for (const c of COLLECTION_LOG_CATEGORIES) for (const id of c.items) need(id, `collection log ${c.id}`);
  for (const c of TREASURE_ALBUM_CATEGORIES) for (const id of c.items) need(id, `treasure album ${c.id}`);
  for (const [npcId, npc] of Object.entries(COMBAT_NPCS)) {
    for (const id of (npc as any).alwaysDrops ?? []) need(id, `alwaysDrops ${npcId}`);
    for (const d of (npc as any).dropTable ?? []) need(d.itemId, `dropTable ${npcId}`);
  }
  for (const id of ["yew_logs", "dawnlight_brew_4", "trimmed_rune_armor",
    "warbringer_godblade", "dawnlight_godblade"]) need(id, "granted/renamed id");
  check("every granted/pooled/logged item id is registered", missing.length === 0, missing.join(", "));
  check("dawnlight brew is actually drinkable", getItem("dawnlight_brew_4").isConsumable === true
    && (getItem("dawnlight_brew_4").healAmount ?? 0) > 0);
}

// Casket pools: every pool entry is reachable, guaranteed parts always pay,
// the casket is consumed, and printed odds match the pool size.
{
  const pools: Record<string, { pool: string[]; runes: string; runeQty: number; coinMin: number; coinMax: number }> = {
    reward_casket_master: {
      pool: ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "dragon_scimitar"],
      runes: "blood_rune", runeQty: 150, coinMin: 100_000, coinMax: 250_000,
    },
    reward_casket_hard: {
      pool: ["dragon_scimitar", "dragon_platelegs", "trimmed_rune_armor", "prayer_potion_4"],
      runes: "death_rune", runeQty: 50, coinMin: 25_000, coinMax: 75_000,
    },
    reward_casket_medium: {
      pool: ["graceful_gloves", "steel_platebody", "prayer_potion_4", "cooked_shark"],
      runes: "nature_rune", runeQty: 50, coinMin: 10_000, coinMax: 30_000,
    },
    reward_casket_easy: {
      pool: ["steel_scimitar", "iron_full_helm", "prayer_potion_4", "cooked_shark"],
      runes: "air_rune", runeQty: 100, coinMin: 2_500, coinMax: 12_500,
    },
  };
  for (const [casket, spec] of Object.entries(pools)) {
    const seen = new Set<string>();
    let guaranteedOk = true;
    for (let i = 0; i < spec.pool.length; i++) {
      const s = fresh();
      s.player.inventory = new Array(28).fill(null);
      addToInventory(s.player, casket, 1);
      // openCasketItem rolls: coins, then pool pick.
      stubSequence([0, (i + 0.5) / spec.pool.length]);
      openCasketItem(s, casket);
      restoreRandom();
      const got = spec.pool.find(id => countItem(s.player, id) > 0);
      if (got) seen.add(got);
      const coins = countItem(s.player, "coins");
      if (countItem(s.player, casket) !== 0
        || countItem(s.player, spec.runes) !== spec.runeQty
        || coins < spec.coinMin || coins > spec.coinMax) guaranteedOk = false;
    }
    check(`${casket}: every pool entry is reachable`, seen.size === spec.pool.length,
      [...seen].join(","));
    check(`${casket}: guaranteed runes/coins pay and casket is consumed`, guaranteedOk);
    const odds = casketOddsText(casket);
    check(`${casket}: printed pool odds match pool size`,
      odds[0].odds === `1 in ${spec.pool.length} (${(100 / spec.pool.length).toFixed(1)}%)`, odds[0].odds);
  }
}

// Collection log: a ground pickup credits the picked-up quantity (the old
// call passed the rarity string, poisoning the count to NaN/"0RARE" so the
// album never credited pickups), and malformed quantities credit nothing.
{
  const s = fresh();
  s.groundItems.push({
    id: "test_pickup", itemId: "dragon_bones", name: "Dragon bones",
    qty: 3, tileX: s.player.tileX, tileY: s.player.tileY, value: 2500,
    despawnTick: s.tick + 200, rarity: "RARE",
  } as any);
  pickupGroundItem(s, s.groundItems[s.groundItems.length - 1]);
  check("pickup credits collection log by quantity",
    s.player.treasureAlbum["dragon_bones"] === 3,
    `${s.player.treasureAlbum["dragon_bones"]}`);
  recordCollection(s, "dragon_bones", Number.NaN);
  recordCollection(s, "dragon_bones", "RARE" as any);
  addToCollectionLog(s, "dragon_bones", -2);
  check("malformed collection quantities credit nothing",
    s.player.treasureAlbum["dragon_bones"] === 3);
  const uniqueLogIds = new Set(COLLECTION_LOG_CATEGORIES.flatMap(c => c.items));
  check("collection categories hold 42 unique relics (pets listed twice)",
    uniqueLogIds.size === 42, `${uniqueLogIds.size}`);
}

// Kill loot: chance-1 drops always land, chance-0 never, always-drops land,
// and the riddle scroll respects its 8% roll.
{
  const npcId = Object.keys(COMBAT_NPCS).find(id => {
    const n: any = COMBAT_NPCS[id];
    return (n.alwaysDrops?.length ?? 0) > 0 && (n.dropTable?.length ?? 0) > 0;
  })!;
  const npc: any = COMBAT_NPCS[npcId];
  const s = fresh();
  s.groundItems = [];
  stubSequence([0.999]); // every drop roll fails except chance-1; scroll roll fails
  rollAndDropKillLoot(s, npcId, 5, 5);
  restoreRandom();
  const dropped = s.groundItems.map(g => g.itemId);
  check("always-drops land even on failed rolls",
    npc.alwaysDrops.every((id: string) => dropped.includes(id)), dropped.join(","));
  check("no riddle scroll on a failed 8% roll", !dropped.some(id => id.startsWith("clue_scroll")));
  const s2 = fresh();
  s2.groundItems = [];
  stubSequence([0]); // every roll succeeds, qty rolls at minimum
  rollAndDropKillLoot(s2, npcId, 5, 5);
  restoreRandom();
  const dropped2 = s2.groundItems.map(g => g.itemId);
  check("every drop-table entry lands on a passed roll",
    npc.dropTable.every((d: any) => dropped2.includes(d.itemId)), dropped2.join(","));
  check("riddle scroll lands on a passed 8% roll", dropped2.some(id => id.startsWith("clue_scroll")));
  check("ground loot despawns 200 ticks out",
    s2.groundItems.every(g => g.despawnTick === s2.tick + 200));
}

// Shop/market economy sweep over the whole item table.
{
  const s = fresh();
  const overCap = Object.keys(ITEMS).filter(id => shopSellPrice(s, id) > 100_000 * 1.35);
  check("no item sells above the cap (with max gold bonus)", overCap.length === 0, overCap.join(","));
  const sellable = Object.keys(ITEMS).filter(id => shopSellPrice(s, id) > 0);
  check("sellable items exist and are never bound/unique",
    sellable.length > 50 && sellable.every(id => !isBoundItem(id) && !isUniqueItem(id)),
    `${sellable.length} sellable`);
  const dearest = sellable.sort((a, b) => shopSellPrice(s, b) - shopSellPrice(s, a))[0];
  check("dearest sellable item is dragon_dagger_p at 72,000",
    dearest === "dragon_dagger_p" && shopSellPrice(s, dearest) === 72_000,
    `${dearest} ${shopSellPrice(s, dearest)}`);
  // Market band boundaries: buy at exactly value works, one below fails;
  // sell at exactly shop price works, one above fails.
  const s2 = fresh();
  addToInventory(s2.player, "coins", 100_000);
  const breadValue = getItem("bread").value;
  check("market buy one coin below value is refused",
    !createMarketOffer(s2, "bread", breadValue - 1, 1, true));
  check("market buy at exactly value works",
    createMarketOffer(s2, "bread", breadValue, 1, true));
  const sellPrice = shopSellPrice(s2, "bread");
  check("market sell one coin above shop price is refused",
    !createMarketOffer(s2, "bread", sellPrice + 1, 1, false));
}

// ============================ PROGRESSION ============================

// XP table: strictly increasing, level boundaries exact, cap at 99.
{
  const table = Array.from({ length: 99 }, (_, i) => getXpForLevel(i + 1));
  check("XP table strictly increases to 99",
    table.every((xp, i) => i === 0 || xp > table[i - 1]));
  check("level boundaries are exact",
    [2, 10, 50, 99].every(lvl => getLevelForXp(getXpForLevel(lvl)) === lvl
      && getLevelForXp(getXpForLevel(lvl) - 1) === lvl - 1));
  check("XP beyond 99 stays level 99", getLevelForXp(getXpForLevel(99) * 10) === 99);
  const s = fresh();
  addXp(s.player, "attack", getXpForLevel(50));
  check("addXp levels to exactly 50 on the boundary", s.player.skills.attack.level === 50,
    `level ${s.player.skills.attack.level}`);
  addXp(s.player, "attack", Number.POSITIVE_INFINITY);
  check("infinite XP grant is ignored", s.player.skills.attack.level === 50
    && Number.isFinite(s.player.skills.attack.xp));
}

// Zone gates at their exact boundaries.
{
  const s = fresh();
  s.player.tutorialStep = 7;
  changeZone(s, "brindle_mainland");
  s.player.combatLevel = 9;
  check("crypt gate refuses Combat 9", !canEnterZone(s, "skeleton_crypt").ok);
  s.player.combatLevel = 10;
  check("crypt gate admits Combat 10 with a warning", canEnterZone(s, "skeleton_crypt").ok
    && /Warning/.test(canEnterZone(s, "skeleton_crypt").message));
  s.player.combatLevel = 18;
  check("crypt gate is silent at Combat 18", canEnterZone(s, "skeleton_crypt").message === "");
  s.player.combatLevel = 19;
  check("Ember Caves gate refuses Combat 19", !canEnterZone(s, "ember_caves").ok);
  s.player.combatLevel = 20;
  check("Ember Caves gate admits Combat 20", canEnterZone(s, "ember_caves").ok);
  // Cindervale: shield in the bag counts, not only equipped.
  s.player.equipment.SHIELD = undefined as any;
  check("Cindervale refuses without a dragon shield", !canEnterZone(s, "cindervale_isle").ok);
  addToInventory(s.player, "anti_dragon_shield", 1);
  check("Cindervale admits with a shield in the bag", canEnterZone(s, "cindervale_isle").ok);
}

// Death reclaim fee: scales with deaths, caps at 4, discounts stack once each.
{
  const s = fresh(); const p = s.player;
  const feeFor = (deaths: number) => {
    p.gravestone = { items: [], zoneId: "brindle_mainland", deaths, expiresAt: Date.now() + 60_000 };
    return deathReclaimFee(p);
  };
  check("reclaim fee scales 250/death and caps at 4 deaths",
    feeFor(1) === 250 && feeFor(2) === 500 && feeFor(4) === 1000 && feeFor(9) === 1000,
    [1, 2, 4, 9].map(feeFor).join(","));
  p.activeTitle = "Grandmaster of Eldmere";
  check("Grandmaster title halves the fee", feeFor(2) === 250, `${feeFor(2)}`);
}

// Wave progress is monotonic and a finished quest cannot be re-progressed.
{
  const s = fresh();
  s.player.storyQuests["act2_fall_of_embermaw"] = { stage: 1, progress: [1, 1], done: true };
  startQuest(s, "act3_the_ninth_lantern");
  storyOnWave(s, 5);
  storyOnWave(s, 3);
  check("wave progress never regresses",
    s.player.storyQuests["act3_the_ninth_lantern"]?.progress[0] === 5);
  s.player.storyQuests["act3_the_ninth_lantern"] = { stage: 1, progress: [5, 1], done: true };
  storyOnWave(s, 9);
  check("a done quest takes no further wave progress",
    s.player.storyQuests["act3_the_ninth_lantern"]?.progress[0] === 5);
  const s2 = fresh();
  storyOnWave(s2, 5);
  check("wave progress with no active quest is a no-op",
    s2.player.storyQuests["act3_the_ninth_lantern"] === undefined);
}

// Boss advice: advised level never exceeds the boss's own combat level,
// and an unknown boss gets the generic fallback, not a crash.
{
  const bad = Object.keys(COMBAT_NPCS).filter(id => {
    const block: any = COMBAT_NPCS[id];
    return block.isBoss && bossRecommendation(id).recommendedCombatLevel > (block.combatLevel ?? 1);
  });
  check("boss advice never exceeds the boss combat level", bad.length === 0, bad.join(","));
  const unknown = bossRecommendation("boss_not_a_real_boss");
  check("unknown boss advice falls back", unknown.name === "Warden of Eldmere"
    && unknown.recommendedCombatLevel === 15);
}

// Skill roster shape the listing claims: 24 listed + 3 oath skills.
{
  const s = fresh();
  const roster = Object.keys(s.player.skills);
  check("roster is 24 listed skills + 3 oath skills",
    SKILLS.length === 24 && roster.length === 27
    && SKILLS.every(def => roster.includes(def.id)),
    roster.join(","));
  const questIds = STORY_QUESTS.map(q => q.id);
  check("every quest prerequisite is a real quest",
    STORY_QUESTS.every(q => !q.requires || questIds.includes(q.requires)));
}

// Content added 2026-12-18/19: 12 side quests + Endurance/Hunting/Lore as real
// roster skills (they trained hidden before; XP was dropped on reload).
{
  const s = fresh();
  const main = STORY_QUESTS.filter(q => q.main);
  const side = STORY_QUESTS.filter(q => !q.main);
  // Slice 1 (PLAN.md): four loop-teaching side quests carry 0 Oath Points on
  // purpose, so the 40-point total and the story endings do not move.
  const LOOP_QUESTS = new Set([
    "side_a_lantern_for_the_road", "side_ore_and_oak", "side_your_first_blade", "side_the_offering",
  ]);
  check("8 main quests + 17 side quests", main.length === 8 && side.length === 17,
    `${main.length}+${side.length}`);
  check("every side quest has a giver, objectives and rewards (loop quests carry qp 0)",
    side.every(q => q.giverNpc && q.objectives.length > 0 && q.rewardCoins > 0
      && q.qp === (LOOP_QUESTS.has(q.id) ? 0 : 1)));
  check("side quest kill targets are real combat NPCs",
    side.flatMap(q => q.objectives).filter(o => o.kind === "kill")
      .every(o => !!COMBAT_NPCS[o.target ?? ""]));
  check("side quest item targets are real items",
    side.flatMap(q => q.objectives).filter(o => o.kind === "item")
      .every(o => !!ITEMS[o.target ?? ""]));
  const vm = journalViewModel(s);
  check("journal lists side quests separately", vm.main.length === 8 && vm.side.length === 17);
  // Story completion waits on main quests only, not side quests.
  for (const q of main) s.player.storyQuests[q.id] = { stage: 1, progress: [], done: true };
  check("story complete without side quests", storyComplete(s.player) === true);
  // A side quest can be started from its giver and handed in.
  const s2 = fresh();
  s2.player.storyQuests["act1_blade_of_the_oath"] = { stage: 1, progress: [], done: true };
  check("Town Guard offers Roads of Brindle",
    questsForNpc(s2, "brindle_town_guard", "npc_town_guard").available
      .some(q => q.id === "side_roads_of_brindle"));
  startQuest(s2, "side_roads_of_brindle");
  s2.player.storyQuests["side_roads_of_brindle"].progress = [8];
  const qpBefore = s2.player.questPoints ?? 0;
  check("side quest hands in for OP + title",
    completeQuest(s2, "side_roads_of_brindle") === true
    && (s2.player.questPoints ?? 0) === qpBefore + 1
    && s2.player.titles.includes("Roadwarden"));
  // Promoted skills: XP persists in roster and benefits are real.
  const s3 = fresh();
  addXp(s3.player, "endurance", 5000);
  addXp(s3.player, "hunting", 5000);
  addXp(s3.player, "lore", 5000);
  check("promoted skills level from XP",
    s3.player.skills.endurance.level > 1 && s3.player.skills.hunting.level > 1
    && s3.player.skills.lore.level > 1);
  const base = deriveStats(fresh().player);
  const trained = deriveStats(s3.player);
  check("endurance/hunting/lore benefits are real",
    trained.damageReduction > base.damageReduction
    && trained.critChance > base.critChance
    && trained.xpBonus > 0 && trained.xpBonus <= 0.25,
    `${trained.damageReduction} ${trained.critChance} ${trained.xpBonus}`);
}

console.log(`\n${total - failures}/${total} checks passed`);
process.exit(failures > 0 ? 1 : 0);
