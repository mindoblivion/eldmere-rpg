// Engine/combat regression suite (2026-12-11 swarm audit).
// Deterministic: Math.random is stubbed per check. Run via
// `npm run test:combat` (part of test:all).
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, addToInventory, removeFromInventory, countItem,
  equipItem, unequipItem, calcHitChance, calcMaxHit, playerAttackNpc,
  npcAttackPlayer, castSpell, handlePlayerDeath, reclaimGravestone,
  addXp, changeZone, pickpocketTarget, addHitsplat, findPath, addDangerTile,
  recalcCombatLevel, findPathBeside, equipTutorialDagger, sawPlankAtWorkbench, dropInventoryItem, pickupGroundItem,
  homeTeleport, consumeItem, type GameState,
} from "../src/engine";
import { gameTick } from "../src/tick";
import { deriveStats, getCottageBonuses, mitigateDamage, weakestDefenceStyle } from "../src/characterStats";
import { canEnterZone, deathReclaimFee } from "../src/progressionEngine";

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
  check("dodge splat says DODGED, not a plain 0",
    s.hitMarkers[s.hitMarkers.length - 1]?.label === "DODGED");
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

// ---- Malakor's Bone Spikes always threaten the hero's own tile.
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7; p.combatLevel = 99; // crypt gate is Combat 10+
  changeZone(s, "skeleton_crypt");
  const malakor = s.entities.find(e => e.type === "boss_malakor")!;
  p.hp = p.maxHp = 99;
  // Stand at ranged distance: the old pattern scattered around Malakor and
  // could never mark a hero standing away from him.
  p.tileX = malakor.tileX; p.tileY = malakor.tileY + 4;
  s.tick = 12; // next tick is a multiple of 13
  gameTick(s);
  check("Bone Spikes mark the hero's tile even at range",
    s.dangerTiles.some(d => d.label === "Bone Spikes" && d.x === p.tileX && d.y === p.tileY),
    s.dangerTiles.map(d => `${d.label}@${d.x},${d.y}`).join(" "));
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
  // Simultaneous splats on one tile fan out instead of stacking exactly.
  addHitsplat(s, 3, 4, 8);
  addHitsplat(s, 3, 4, 9);
  const trio = s.hitMarkers.slice(-3);
  check("simultaneous splats fan out to distinct offsets",
    new Set(trio.map(h => `${h.offsetX},${h.offsetY}`)).size === 3,
    trio.map(h => `${h.offsetX},${h.offsetY}`).join(" "));
  // Danger tiles remember their real wind-up length for the fill rate.
  s.tick = 20;
  addDangerTile(s, 6, 6, 22, 10, "Chaos Vortex", "Chaos Wisp");
  addDangerTile(s, 7, 7, 23, 10, "Toll Slam", "Snagtooth");
  check("danger tiles record 2- vs 3-tick wind-ups",
    s.dangerTiles.find(d => d.label === "Chaos Vortex")?.windupTicks === 2
    && s.dangerTiles.find(d => d.label === "Toll Slam")?.windupTicks === 3);
  // Weakness is the lowest defence bonus; ties are honestly unclear.
  check("weakness picks the lowest defence bonus",
    weakestDefenceStyle({ defBonus: 20, rangedDefBonus: 5, magicDefBonus: 30 }) === "ranged"
    && weakestDefenceStyle({ defBonus: 0, rangedDefBonus: 10, magicDefBonus: -5 }) === "magic"
    && weakestDefenceStyle({ defBonus: -2, rangedDefBonus: 10, magicDefBonus: 10 }) === "melee");
  check("tied defences claim no weakness",
    weakestDefenceStyle({ defBonus: 10, rangedDefBonus: 10, magicDefBonus: 10 }) === null
    && weakestDefenceStyle({ defBonus: 10 }) === null);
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

// ---- Hero's Cottage perks, Undead Combat Dummy & Pet Menagerie Cushion.
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7;
  changeZone(s, "hero_cottage");
  const dummy = s.entities.find(e => e.type === "poh_dummy")!;
  check("poh_dummy spawns with 120 HP instead of 1", !!dummy && dummy.maxHp === 120, `${dummy?.maxHp}`);
  p.specEnergy = 10;
  p.house.rooms[0].furniture.dummy = "combat_dummy";
  p.house.rooms[0].furniture.repair = "repair_stand";
  p.house.rooms[0].furniture.altar = "gilded_altar";
  p.house.rooms[0].furniture.pet_bed = "pet_bed_cushion";
  check("cottage bonuses detect built furniture", getCottageBonuses(p).builtCount === 4 && deriveStats(p).radianceRegen >= 3);
  p.gravestone = { items: [], zoneId: "brindle_mainland", deaths: 1, expiresAt: Date.now() + 60000 };
  check("repair stand halves gravestone reclaim fee", deathReclaimFee(p) === 125, `${deathReclaimFee(p)}`);
  stubRandom(0.1);
  playerAttackNpc(s, dummy);
  restoreRandom();
  check("poh_dummy survives hit and recharges spec to 100%", !dummy.isDead && dummy.currentHp === dummy.maxHp && p.specEnergy === 100, `spec=${p.specEnergy}`);
  const bed = s.entities.find(e => e.type === "poh_menagerie_bed")!;
  p.hp = 2; p.prayer = 0; p.runEnergy = 15;
  p.tileX = bed.tileX; p.tileY = bed.tileY;
  s.skillingTargetId = bed.id;
  gameTick(s);
  check("poh_menagerie_bed restores vitals and clears target", p.hp === p.maxHp && p.prayer === p.maxPrayer && p.runEnergy === 100 && s.skillingTargetId === null);

  // Workbench plank crafting & Volcano portal gating
  addToInventory(p, "logs", 1);
  check("sawPlankAtWorkbench requires built workbench", !sawPlankAtWorkbench(s, "logs") && countItem(p, "logs") === 1);
  p.house.rooms[0].furniture.workbench = "workbench";
  check("sawPlankAtWorkbench crafts wooden plank and trains Construction", sawPlankAtWorkbench(s, "logs") && countItem(p, "logs") === 0 && countItem(p, "plank_wood") === 1 && p.skills.construction.xp > 0);
  check("volcano portal respects Anti-Dragon Shield gate", !canEnterZone(s, "cindervale_isle").ok);
}

// ---- Drop item preserves affixes on pickup & blocks bound items.
{
  const s = fresh(); const p = s.player;
  const slotIdx = p.inventory.findIndex(x => x === null);
  p.inventory[slotIdx] = {
    itemId: "iron_scimitar",
    amount: 1,
    affix: { displayName: "Blazing Iron Scimitar", rarity: "RARE", mods: { attackPower: 5 } },
  } as any;
  check("dropInventoryItem drops affixed gear onto tile", dropInventoryItem(s, slotIdx) && !p.inventory[slotIdx] && s.groundItems.length === 1);
  pickupGroundItem(s, s.groundItems[0]);
  check("pickupGroundItem restores affix after drop", s.groundItems.length === 0 && s.player.inventory.some(x => x?.itemId === "iron_scimitar" && x.affix?.mods?.attackPower === 5));
  const coinIdx = p.inventory.findIndex(x => x?.itemId === "coins");
  check("bound currency cannot be dropped", coinIdx >= 0 && !dropInventoryItem(s, coinIdx) && countItem(p, "coins") === 100);
}

// ---- Auto-retaliate toggles idle counter-attack without interrupting walking.
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 7; p.combatLevel = 99;
  changeZone(s, "deep_emberwilds");
  const wisp = s.entities.find(e => e.id === "emberwilds_chaos_wisp")!;
  p.tileX = wisp.tileX; p.tileY = wisp.tileY + 1;
  p.hp = p.maxHp = 200;
  s.combatTargetId = null; s.skillingTargetId = null; s.path = [];
  p.autoRetaliate = true;
  stubRandom(0.5);
  for (let i = 0; i < 6 && !s.combatTargetId; i++) gameTick(s);
  restoreRandom();
  check("autoRetaliate ON acquires attacker when idle", s.combatTargetId === wisp.id);

  const t = fresh(); const tp = t.player;
  tp.tutorialStep = 7; tp.combatLevel = 99;
  changeZone(t, "deep_emberwilds");
  const tw = t.entities.find(e => e.id === "emberwilds_chaos_wisp")!;
  tp.tileX = tw.tileX; tp.tileY = tw.tileY + 1;
  tp.hp = tp.maxHp = 200;
  t.combatTargetId = null; tp.autoRetaliate = false;
  stubRandom(0.5);
  for (let i = 0; i < 6; i++) gameTick(t);
  restoreRandom();
  check("autoRetaliate OFF stays disengaged", t.combatTargetId === null);
}

// ---- Home Teleport & Super Battle Potion boost timer.
{
  const s = fresh(); const p = s.player;
  check("homeTeleport respects tutorial gate", !homeTeleport(s));
  p.tutorialStep = 7;
  changeZone(s, "hero_cottage");
  check("homeTeleport returns player to Brindle Mainland", homeTeleport(s) && s.zoneId === "brindle_mainland");
  check("homeTeleport enforces cooldown", !homeTeleport(s));
  addToInventory(p, "super_combat_potion", 1);
  const potIdx = p.inventory.findIndex(x => x?.itemId === "super_combat_potion");
  consumeItem(s, potIdx);
  check("combat potion activates timed combatBoost", !!p.combatBoost && p.combatBoost.expiresTick > s.tick);
  s.tick = p.combatBoost!.expiresTick;
  gameTick(s);
  check("combatBoost expires cleanly after duration", p.combatBoost === null);
}


// ---- Playfix lane A: Walk targets beside NPCs, tutorial equip, Combat Lv.
{
  const s = fresh(); mainland(s);
  const cook = s.entities.find(e => e.id === "brindle_cook")!;
  s.player.tileX = cook.tileX + 6; s.player.tileY = cook.tileY;
  const path = findPathBeside(s, s.player.tileX, s.player.tileY, cook.tileX, cook.tileY);
  const last = path[path.length - 1];
  check("Walk-to-Goal ends beside the cook, not on his tile",
    path.length > 0 && Math.max(Math.abs(last.x - cook.tileX), Math.abs(last.y - cook.tileY)) === 1,
    JSON.stringify(last));
  check("Walk while on the NPC tile is an immediate act (empty path)",
    findPathBeside(s, cook.tileX, cook.tileY, cook.tileX, cook.tileY).length === 0);
  check("Walk while beside the NPC is an immediate act (empty path)",
    findPathBeside(s, cook.tileX + 1, cook.tileY, cook.tileX, cook.tileY).length === 0);
}
{
  const s = fresh(); const p = s.player;
  p.tutorialStep = 5;
  addToInventory(p, "bronze_dagger", 1);
  addToInventory(p, "bronze_scimitar", 1);
  const scim = p.inventory.findIndex(x => x?.itemId === "bronze_scimitar");
  equipItem(s, scim);
  check("tutorial Walk equips the Bronze Dagger at step 5",
    equipTutorialDagger(s) && p.equipment.WEAPON === "bronze_dagger"
    && countItem(p, "bronze_scimitar") === 1);
  check("tutorial equip is idempotent once worn", !equipTutorialDagger(s));
  // Step 6: fill an empty hand, never override a deliberate weapon.
  delete p.equipment.WEAPON;
  p.tutorialStep = 6;
  addToInventory(p, "bronze_dagger", 1);
  check("tutorial Walk arms an empty hand at step 6",
    equipTutorialDagger(s) && p.equipment.WEAPON === "bronze_dagger");
  p.tutorialStep = 4;
  delete p.equipment.WEAPON;
  addToInventory(p, "bronze_dagger", 1);
  check("tutorial equip does not fire before the equip step", !equipTutorialDagger(s));
}
{
  // Class bonus (attack/ranged/magic 3) makes a fresh hero Combat Lv 4;
  // recalc on entry keeps spawn/Welcome-Back/reload in agreement.
  const s = fresh(); const p = s.player;
  p.skills["attack"].level = 3; p.skills["attack"].xp = 175;
  recalcCombatLevel(p);
  check("fresh class-bonus hero is Combat Lv 4 after recalc", p.combatLevel === 4, `${p.combatLevel}`);
}

console.log(failures === 0 ? "\nAll engine/combat checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
