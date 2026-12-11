// Engine/combat regression suite (2026-12-11 swarm audit).
// Deterministic: Math.random is stubbed per check. NOT in the gate yet: 35 of
// 42 checks fail against the shipped engine (see RELEASE.md, "Suites not in
// the gate"). Repair the checks before you add this file to CI.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import {
  createInitialState, addToInventory, removeFromInventory, countItem,
  equipItem, unequipItem, calcHitChance, calcMaxHit, playerAttackNpc,
  npcAttackPlayer, castSpell, handlePlayerDeath, reclaimGravestone,
  addXp, changeZone, pickpocketTarget, addHitsplat, findPath, addDangerTile,
  recalcCombatLevel, type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { deriveStats, mitigateDamage } from "../src/characterStats";
import { canEnterZone } from "../src/progressionEngine";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function fresh(): GameState {
  for (const k of Object.keys(store)) delete store[k];
  return createInitialState();
}
function mainland(s: GameState) {
  s.player.tutorialStep = 7;
  changeZone(s, "brindle_mainland");
}
const realRandom = Math.random;
function stubRandom(v: number) { Math.random = () => v; }
function stubSequence(vals: number[]) {
  let i = 0;
  Math.random = () => vals[Math.min(i++, vals.length - 1)];
}
function restoreRandom() { Math.random = realRandom; }

// ---- Inventory stacks: eating one must not delete the stack.
{
  const s = fresh(); const p = s.player;
  check("starter bread is a 5-stack", countItem(p, "bread") === 5);
  removeFromInventory(p, "bread", 1);
  check("removing 1 bread leaves 4", countItem(p, "bread") === 4, `${countItem(p, "bread")}`);
  check("15 sharks fit as 15 slots", addToInventory(p, "cooked_shark", 15)
    && p.inventory.filter(x => x?.itemId === "cooked_shark").length === 15);
  removeFromInventory(p, "cooked_shark", 1);
  check("eating 1 shark leaves 14", countItem(p, "cooked_shark") === 14);
  check("failed removal removes nothing", !removeFromInventory(p, "coins", 999999) && countItem(p, "coins") === 100);
  const t = fresh();
  t.player.inventory = t.player.inventory.map((x, i) => i < 27 ? { itemId: "logs", amount: 1 } : null);
  check("non-stackable add is all-or-nothing", !addToInventory(t.player, "cooked_shark", 5)
    && countItem(t.player, "cooked_shark") === 0);
}

// ---- Equipping ammo conserves the stack.
{
  const s = fresh(); const p = s.player;
  addToInventory(p, "bronze_arrow", 50);
  equipItem(s, p.inventory.findIndex(x => x?.itemId === "bronze_arrow"));
  check("equipping arrows takes one, keeps 49", p.equipment.AMMO === "bronze_arrow" && countItem(p, "bronze_arrow") === 49);
  unequipItem(s, "AMMO");
  check("unequipping arrows merges back to 50", countItem(p, "bronze_arrow") === 50);
}

// ---- Accuracy: best style, no double count, NPC defence bonus counts.
{
  const s = fresh(); const p = s.player;
  p.skills.attack = { xp: 0, level: 50 };
  const target: any = { defenceLevel: 40, defBonus: 20, rangedDefBonus: 20, magicDefBonus: 0 };
  p.equipment.WEAPON = "steel_scimitar"; // attackBonus 15 == attackSlash 15
  const scim = calcHitChance(p, target);
  check("scimitar accuracy is not double-counted", Math.abs(scim - 0.645) < 1e-9, `${scim}`);
  p.equipment.WEAPON = "granite_maul"; // attackCrush 55 only
  check("crush weapon accuracy counts", calcHitChance(p, target) > scim + 0.1, `${calcHitChance(p, target)}`);
  const noDef: any = { defenceLevel: 40, defBonus: 0 };
  check("NPC defence bonus lowers hit chance", calcHitChance(p, target) < calcHitChance(p, noDef));
}

// ---- Max hit: affix attackPower and Cinder sigil are real.
{
  const s = fresh(); const p = s.player;
  p.skills.strength = { xp: 0, level: 99 };
  p.equipment.WEAPON = "steel_scimitar";
  const base = calcMaxHit(p);
  p.equipmentAffixes = { WEAPON: { displayName: "x", rarity: "RARE", mods: { attackPower: 8 } } };
  check("affix attackPower raises max hit", calcMaxHit(p) > base, `${base} -> ${calcMaxHit(p)}`);
  p.equipmentAffixes = {};
  p.activeSigils = ["sigil_cinder"];
  check("Cinder sigil raises max hit", calcMaxHit(p) > base, `${base} -> ${calcMaxHit(p)}`);
}

// ---- Ranged training trains Ranged.
{
  const s = fresh(); const p = s.player;
  p.equipment.WEAPON = "shortbow";
  const rat = s.entities.find(e => e.id === "tut_rat_1")!;
  rat.currentHp = rat.maxHp = 100;
  stubRandom(0.5);
  playerAttackNpc(s, rat);
  restoreRandom();
  check("bow damage trains Ranged, not Attack", (p.skills.ranged?.xp ?? 0) > 0 && (p.skills.attack?.xp ?? 0) === 0,
    `ranged ${p.skills.ranged?.xp} attack ${p.skills.attack?.xp}`);
}

// ---- Special attack: one activation, one spec; no corpse hits/overkill XP.
{
  const s = fresh(); const p = s.player;
  p.equipment.WEAPON = "dragon_dagger_p";
  p.specActive = true; p.specEnergy = 100;
  const rat = s.entities.find(e => e.id === "tut_rat_1")!;
  rat.currentHp = rat.maxHp = 100;
  stubRandom(0.99);
  playerAttackNpc(s, rat);
  restoreRandom();
  check("spec is consumed by one attack", (p.specActive as boolean) === false && p.specEnergy === 75, `${p.specEnergy}`);

  const t = fresh(); const tp = t.player;
  tp.skills.strength = { xp: 0, level: 99 };
  tp.equipment.WEAPON = "dragon_dagger_p";
  tp.specActive = true; tp.specEnergy = 100;
  const trat = t.entities.find(e => e.id === "tut_rat_1")!;
  trat.currentHp = 1; trat.maxHp = 100;
  stubSequence([0, 0.99, 0.99, 0, 0.99, 0.99]);
  playerAttackNpc(t, trat);
  restoreRandom();
  check("multi-hit stops at death (one marker)", trat.isDead && t.hitMarkers.length === 1, `${t.hitMarkers.length}`);
}

// ---- Spells splash; freeze is capped on bosses and cannot refresh.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  addToInventory(p, "water_rune", 30); addToInventory(p, "death_rune", 20); addToInventory(p, "blood_rune", 10);
  const gob = s.entities.find(e => e.id === "goblin_1")!;
  gob.currentHp = gob.maxHp = 100; gob.isBoss = true;
  stubRandom(0.99);
  castSpell(s, "glacial_barrage", gob);
  restoreRandom();
  check("splashed barrage deals no damage and does not freeze",
    gob.currentHp === 100 && !(gob.frozenTicks && gob.frozenTicks > 0));
  stubSequence([0, 0, 0.99]);
  castSpell(s, "glacial_barrage", gob);
  restoreRandom();
  check("boss freeze is capped at 3 ticks", gob.frozenTicks === 3, `${gob.frozenTicks}`);
  gob.frozenTicks = 1;
  stubSequence([0, 0, 0.99]);
  castSpell(s, "glacial_barrage", gob);
  restoreRandom();
  check("freeze does not refresh while frozen", gob.frozenTicks === 1, `${gob.frozenTicks}`);
}

// ---- Dodge is wired (dodgeChance), and trains Wardcraft.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  p.skills.defence = { xp: 0, level: 99 };
  p.equipmentAffixes = { BODY: { displayName: "x", rarity: "RARE", mods: { dodgeChance: 0.5 } } };
  const gob = s.entities.find(e => e.id === "goblin_1")!;
  const hp = p.hp;
  stubRandom(0);
  npcAttackPlayer(s, gob);
  restoreRandom();
  check("dodge avoids the blow", p.hp === hp);
  check("dodging trains Wardcraft", (p.skills.wardcraft?.xp ?? 0) > 0);
}

// ---- Dragonfire honours the anti-dragon shield too.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  p.equipment.SHIELD = "anti_dragon_shield";
  const dragon: any = { type: "boss_embermaw", name: "Embermaw", maxHit: 20, attackLevel: 55, tileX: p.tileX, tileY: p.tileY };
  const hp = p.hp;
  stubRandom(0.5);
  npcAttackPlayer(s, dragon);
  restoreRandom();
  check("anti-dragon shield blunts dragonfire", hp - p.hp <= 2, `lost ${hp - p.hp}`);
}

// ---- Lethal danger tile is a death, not a 0-HP zombie.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  p.hp = 2; p.maxHp = 10;
  s.dangerTiles = [{ id: "d1", x: p.tileX, y: p.tileY, explodeTick: s.tick + 1, damage: 50, label: "Ground Slam", sourceNpcName: "Grimjaw" } as any];
  gameTick(s);
  check("lethal telegraph respawns at full HP", p.hp === p.maxHp && s.zoneId === "brindle_mainland", `${p.hp}/${p.maxHp}`);
}

// ---- Overlapping telegraphs detonate once.
{
  const s = fresh();
  addDangerTile(s, 5, 5, 10, 20, "Lava Vent", "Magmaw");
  addDangerTile(s, 5, 5, 10, 20, "Lava Vent", "Magmaw");
  addDangerTile(s, 5, 5, 11, 20, "Lava Vent", "Magmaw");
  check("duplicate danger tile same tick is deduped", s.dangerTiles.length === 2, `${s.dangerTiles.length}`);
}

// ---- Movement never steps into a blocked tile; unreachable = no path.
{
  const s = fresh(); const p = s.player;
  p.tileX = 1; p.tileY = 1;
  s.path = [{ x: 0, y: 1 }, { x: 0, y: 2 }];
  gameTick(s);
  check("blocked step is refused", p.tileX === 1 && p.tileY === 1 && s.path.length === 0);
  check("unreachable goal returns no path", findPath(s, p.tileX, p.tileY, 99, 99).length === 0);
}

// ---- Non-aggressive creatures retaliate; ranged creatures shoot.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  const gob = s.entities.find(e => e.id === "goblin_1")!;
  gob.currentHp = gob.maxHp = 500;
  p.tileX = gob.tileX; p.tileY = gob.tileY + 1;
  s.combatTargetId = gob.id;
  const hp = p.hp;
  stubRandom(0.5);
  for (let i = 0; i < 12 && p.hp === hp; i++) { s.combatTargetId = gob.id; gameTick(s); }
  restoreRandom();
  check("attacked goblin fights back", p.hp < hp, `${hp} -> ${p.hp}`);

  const t = fresh(); const tp = t.player;
  mainland(t);
  const tg = t.entities.find(e => e.id === "goblin_1")!;
  tg.currentHp = tg.maxHp = 500;
  (tg as any).attackStyle = "RANGED";
  tp.tileX = tg.tileX; tp.tileY = tg.tileY + 3;
  t.combatTargetId = tg.id;
  const thp = tp.hp;
  stubRandom(0.5);
  for (let i = 0; i < 6 && tp.hp === thp; i++) { t.combatTargetId = tg.id; gameTick(t); }
  restoreRandom();
  check("ranged creature attacks from distance", tp.hp < thp, `${thp} -> ${tp.hp}`);
}

// ---- Alias-id bosses still telegraph.
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7; p.combatLevel = 99;
  changeZone(s, "deep_emberwilds");
  const wisp = s.entities.find(e => e.id === "emberwilds_chaos_wisp")!;
  p.hp = p.maxHp = 99; // its melee (maxHit 28) must not kill the probe mid-tick
  p.tileX = wisp.tileX; p.tileY = wisp.tileY + 2;
  s.tick = 8; // next tick is a multiple of 9
  gameTick(s);
  check("Chaos Wisp (alias id) telegraphs Chaos Vortex",
    s.dangerTiles.some(d => d.label === "Chaos Vortex"), `${s.zoneId} tick${s.tick} hp${p.hp} p${p.tileX},${p.tileY} w${wisp.tileX},${wisp.tileY} dead${wisp.isDead} frozen${wisp.frozenTicks} ` + s.dangerTiles.map(d => d.label).join(","));
}

// ---- Death keeps the most valuable STACKS; expired stones stay lost.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  p.inventory = [
    { itemId: "coins", amount: 50000 }, { itemId: "bronze_dagger", amount: 1 },
    { itemId: "logs", amount: 1 }, { itemId: "hammer", amount: 1 },
    { itemId: "bucket", amount: 1 }, ...new Array(23).fill(null),
  ] as any;
  handlePlayerDeath(s);
  check("death keeps the coin stack", countItem(p, "coins") === 50000);
  check("gravestone holds the rest", (p.gravestone?.items.length ?? 0) === 2);

  const t = fresh(); const tp = t.player;
  mainland(t);
  tp.gravestone = { items: [{ itemId: "dragon_scimitar", amount: 1 }], zoneId: "brindle_mainland", deaths: 1, expiresAt: Date.now() - 1000 };
  tp.inventory = [
    { itemId: "logs", amount: 1 }, { itemId: "hammer", amount: 1 },
    { itemId: "bucket", amount: 1 }, { itemId: "pot", amount: 1 },
    { itemId: "tinderbox", amount: 1 }, ...new Array(23).fill(null),
  ] as any;
  handlePlayerDeath(t);
  check("expired gravestone items are not resurrected",
    !(tp.gravestone?.items.some(i => i.itemId === "dragon_scimitar") ?? false));

  const r = fresh(); const rp = r.player;
  mainland(r);
  rp.inventory = new Array(28).fill(null);
  rp.gravestone = { items: [{ itemId: "cooked_shark", amount: 3 }], zoneId: "brindle_mainland", deaths: 1, expiresAt: Date.now() + 60000 };
  reclaimGravestone(r);
  check("reclaim splits non-stackables into slots",
    rp.inventory.filter(x => x?.itemId === "cooked_shark").length === 3);
}

// ---- XP guard, derived stats, mitigation floor, hitsplat order.
{
  const s = fresh(); const p = s.player;
  addXp(p, "attack", Number.NaN); addXp(p, "attack", -500);
  check("bad XP cannot poison a skill", p.skills.attack.xp === 0 && p.skills.attack.level === 1);
  p.skills.prayer = { xp: 0, level: 99 };
  check("radiance regen uses the higher of Prayer/Oathkeeping", deriveStats(p).radianceRegen === 5);
  p.equipment.BODY = "bronze_platebody"; // defenceBonus 15 == defenceMelee 15
  check("armor defense is not double-counted", deriveStats(p).armorDefense === 18, `${deriveStats(p).armorDefense}`);
  const stats: any = { damageReduction: 0.7, resistances: { fire: 0, void: 0, cold: 0 } };
  check("mitigation can reduce a 1 to 0", mitigateDamage(1, stats) === 0);
  addHitsplat(s, 3, 4, 7);
  const m = s.hitMarkers[s.hitMarkers.length - 1];
  check("hitsplat lands on its tile with its damage", m.tileX === 3 && m.tileY === 4 && m.damage === 7);
}

// ---- Pickpocket failure can kill (and respawns properly).
{
  const s = fresh(); const p = s.player;
  mainland(s);
  p.hp = 1;
  stubRandom(0.99);
  pickpocketTarget(s, "man");
  restoreRandom();
  check("lethal pickpocket failure respawns at full HP", p.hp === p.maxHp, `${p.hp}/${p.maxHp}`);
}

// ---- Tutorial side doors are shut; advisory gates still evaluate.
{
  const s = fresh();
  check("house teleport cannot skip the tutorial", !canEnterZone(s, "hero_cottage").ok);
  s.player.combatLevel = 30;
  check("crypt gate still evaluates from Starter Isle", canEnterZone(s, "skeleton_crypt").ok);
}

// ---- Sigil upkeep trains Oathkeeping.
{
  const s = fresh(); const p = s.player;
  mainland(s);
  p.activeSigils = ["sigil_cinder"];
  p.prayer = p.maxPrayer = 10;
  s.tick = 5;
  gameTick(s);
  check("sigil upkeep trains Oathkeeping", (p.skills.oathkeeping?.xp ?? 0) > 0);
  recalcCombatLevel(p);
}

console.log(failures === 0 ? "\nAll engine/combat checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
