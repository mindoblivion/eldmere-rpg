// Standalone assertions for characterStats (derived stats + expanded skills).
// Run like the playthrough:
//   npx esbuild tests/stats.ts --bundle --platform=node --format=esm \
//     --outfile=/tmp/stats.mjs && node /tmp/stats.mjs
import { SKILLS, getXpForLevel } from "../src/data/gameConfig";
import {
  NEW_SKILLS,
  SKILL_CATEGORIES,
  SKILL_UNLOCKS,
  applyCrit,
  deriveStats,
  mitigateDamage,
  skillProgress,
  type DerivedStats,
} from "../src/characterStats";

let failures = 0;
let total = 0;
function check(name: string, ok: boolean, detail = "") {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
const approx = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

const noBonus = () => 0;
const fresh = deriveStats({ skills: {} }, noBonus);
const allIds = [...SKILLS, ...NEW_SKILLS].map((s) => s.id);
const maxedSkills = Object.fromEntries(allIds.map((id) => [id, { xp: getXpForLevel(99), level: 99 }]));
const maxed = deriveStats({ skills: maxedSkills }, noBonus);
const geared = deriveStats(
  { skills: {} },
  (key) =>
    ({
      attackBonus: 10, attackSlash: 5, attackCrush: 2, attackStab: 3,
      attackRanged: 7, rangedStrengthBonus: 9, attackMagic: 6,
      magicDamageBonusPercent: 4, defenceMelee: 20, defenceBonus: 15,
      defenceRanged: 12, defenceMagic: 8, strengthBonus: 7, prayerBonus: 10,
    })[key] ?? 0,
);

// ---- Defaults for a brand-new / empty player
check("default maxHp is Hitpoints default 10", fresh.maxHp === 10, `${fresh.maxHp}`);
check("default maxPrayer is 1", fresh.maxPrayer === 1);
check("default ratings are level 1", fresh.attackRating === 1 && fresh.rangedRating === 1 && fresh.magicRating === 1 && fresh.defenceRating === 1);
check("default strengthBonus is 0", fresh.strengthBonus === 0);
check("default vitality derives from Hitpoints 10", fresh.attributes.vitality === 6, `${fresh.attributes.vitality}`);
check("other default attributes are 1",
  [fresh.attributes.might, fresh.attributes.dexterity, fresh.attributes.intellect,
   fresh.attributes.spirit, fresh.attributes.charisma, fresh.attributes.luck].every((v) => v === 1));
check("default critChance is 2.3%", approx(fresh.critChance, 0.023), `${fresh.critChance}`);
check("default critMultiplier is ~1.50", approx(fresh.critMultiplier, 1.504), `${fresh.critMultiplier}`);
check("default accuracy/evasion sane", approx(fresh.accuracy, 0.553) && approx(fresh.evasion, 0.023));
check("default damageReduction is 0.25%", approx(fresh.damageReduction, 0.0025));
check("default resistances small and positive",
  approx(fresh.resistances.fire, 0.003) && approx(fresh.resistances.poison, 0.004) &&
  approx(fresh.resistances.holy, 0.004));
check("default carryBonus 0, regen positive", fresh.carryBonus === 0 && approx(fresh.regenPerTick, 0.0165));

// ---- Robustness: garbage / missing data never throws or NaNs
const garbage = deriveStats(
  { skills: { attack: { xp: NaN, level: NaN }, strength: { xp: -50, level: 0 } } },
  () => NaN,
);
check("garbage skills/bonuses fall back to defaults",
  garbage.attackRating === 1 && garbage.attributes.might === 1 && Number.isFinite(garbage.critChance));
const throwing = deriveStats({ skills: {} }, () => { throw new Error("boom"); });
check("throwing equipBonus is swallowed", throwing.defenceRating === 1 && throwing.maxHp === 10);
const xpOnly = deriveStats({ skills: { attack: { xp: getXpForLevel(50), level: 1 } } }, noBonus);
check("level is derived from XP when level field lags", xpOnly.attackRating === 50, `${xpOnly.attackRating}`);
const levelOnly = deriveStats({ skills: { attack: { xp: 0, level: 50 } } }, noBonus);
check("level field is honoured when XP is 0", levelOnly.attackRating === 50);
const overCap = deriveStats({ skills: { attack: { xp: 999999999, level: 500 } } }, noBonus);
check("levels clamp at 99", overCap.attackRating === 99 && overCap.attributes.might <= 99);

// ---- Equipment bonuses flow through, without double-counting defence
check("attackRating = level + attackBonus + best style", geared.attackRating === 16, `${geared.attackRating}`);
check("defenceRating uses best defence bonus, not the sum", geared.defenceRating === 21, `${geared.defenceRating}`);
check("rangedRating includes ranged strength/2", geared.rangedRating === 12, `${geared.rangedRating}`);
check("magicRating includes magic damage %", geared.magicRating === 11, `${geared.magicRating}`);
check("strengthBonus includes equipment", geared.strengthBonus === 7);
check("prayer bonus raises regen", geared.regenPerTick > fresh.regenPerTick);
check("magic defence equipment raises fire resistance", geared.resistances.fire > fresh.resistances.fire);

// ---- Caps at max level / absurd equipment
check("maxed maxHp/maxPrayer are 99", maxed.maxHp === 99 && maxed.maxPrayer === 99);
check("maxed attributes are 99", Object.values(maxed.attributes).every((v) => v === 99));
check("critChance capped at 35%", maxed.critChance <= 0.35, `${maxed.critChance}`);
check("critMultiplier capped at 2", maxed.critMultiplier <= 2, `${maxed.critMultiplier}`);
check("evasion capped at 40%", maxed.evasion <= 0.4, `${maxed.evasion}`);
check("move/xp/gold bonuses within caps",
  maxed.moveSpeedBonus <= 0.25 && maxed.xpBonus <= 0.25 && maxed.goldBonus <= 0.35,
  `${maxed.moveSpeedBonus}/${maxed.xpBonus}/${maxed.goldBonus}`);
check("maxed carryBonus is 13 slots", maxed.carryBonus === 13, `${maxed.carryBonus}`);
const absurd = deriveStats({ skills: maxedSkills }, () => 100000);
check("resistances capped at 75% with absurd gear",
  Object.values(absurd.resistances).every((v) => v <= 0.75),
  JSON.stringify(absurd.resistances));
check("damageReduction capped at 60% with absurd gear", absurd.damageReduction === 0.6);
check("accuracy capped at 95% with absurd gear", absurd.accuracy === 0.95);
check("stats grow with levels (crit/DR/regen)",
  maxed.critChance > fresh.critChance && maxed.damageReduction > fresh.damageReduction &&
  maxed.regenPerTick > fresh.regenPerTick);

// ---- applyCrit
check("roll below critChance crits for multiplier damage",
  (() => { const r = applyCrit(10, fresh, 0); return r.crit && r.damage === 15; })());
check("roll above critChance does not crit",
  (() => { const r = applyCrit(10, fresh, 0.99); return !r.crit && r.damage === 10; })());
check("zero damage never crits", (() => { const r = applyCrit(0, fresh, 0); return !r.crit && r.damage === 0; })());
check("crit on 1 damage deals at least 2", applyCrit(1, fresh, 0).damage === 2);
const inflated: DerivedStats = { ...fresh, critChance: 0.9, critMultiplier: 1.5 };
check("hand-built critChance is clamped to 35% in applyCrit",
  !applyCrit(10, inflated, 0.4).crit && applyCrit(10, inflated, 0.3).crit);

// ---- mitigateDamage
check("untyped mitigation applies damage reduction", mitigateDamage(100, fresh) === 100);
check("typed mitigation also applies resistance", mitigateDamage(100, fresh, "poison") === 99);
check("damage type is case-insensitive", mitigateDamage(100, fresh, "POISON") === 99);
check("unknown damage type behaves as untyped",
  mitigateDamage(100, fresh, "banana") === mitigateDamage(100, fresh));
const tank: DerivedStats = {
  ...fresh, damageReduction: 0.6,
  resistances: { fire: 0.75, frost: 0, poison: 0, shadow: 0, holy: 0 },
};
check("reduction and resistance stack multiplicatively", mitigateDamage(100, tank, "fire") === 10);
check("positive hits always chip for at least 1", mitigateDamage(1, tank, "fire") === 1);
check("zero/negative incoming stays 0", mitigateDamage(0, tank) === 0 && mitigateDamage(-5, tank) === 0);

// ---- New skills: unique, non-duplicating, well-formed
check("exactly 6 new skills", NEW_SKILLS.length === 6, NEW_SKILLS.map((s) => s.id).join(","));
check("new skill ids are unique", new Set(NEW_SKILLS.map((s) => s.id)).size === NEW_SKILLS.length);
check("new skills do not duplicate existing 21",
  NEW_SKILLS.every((s) => !SKILLS.some((e) => e.id === s.id)));
check("new skills have valid categories and descriptions",
  NEW_SKILLS.every((s) =>
    ["combat", "gathering", "crafting", "social"].includes(s.category) &&
    s.description.length > 10 && s.defaultLevel === 1 && s.defaultXp === 0));
check("new skill unlocks are sorted ascending",
  NEW_SKILLS.every((s) => s.unlocks.every((u, i) => i === 0 || u.level > s.unlocks[i - 1].level)));

// ---- Unlocks + categories cover every skill
check("SKILL_UNLOCKS covers all 27 skills",
  allIds.every((id) => Array.isArray(SKILL_UNLOCKS[id])) && Object.keys(SKILL_UNLOCKS).length === 27,
  `${Object.keys(SKILL_UNLOCKS).length} entries`);
check("every skill has >=3 sorted unlocks in 2..99 with text",
  allIds.every((id) => {
    const u = SKILL_UNLOCKS[id];
    return u.length >= 3 &&
      u.every((x, i) => x.level >= 2 && x.level <= 99 && x.text.length > 0 &&
        (i === 0 || x.level > u[i - 1].level));
  }));
check("SKILL_CATEGORIES covers all 27 skills",
  allIds.every((id) => ["combat", "gathering", "crafting", "social"].includes(SKILL_CATEGORIES[id])));
check("all four categories are populated",
  ["combat", "gathering", "crafting", "social"].every((c) =>
    allIds.some((id) => SKILL_CATEGORIES[id] === c)));

// ---- skillProgress math
const p0 = skillProgress(0);
check("0 XP is level 1, next at 83, progress 0",
  p0.level === 1 && p0.nextLevelXp === 83 && p0.progress01 === 0, JSON.stringify(p0));
check("83 XP is exactly level 2", skillProgress(83).level === 2 && skillProgress(83).progress01 === 0);
check("1154 XP is level 10 (Hitpoints default)", skillProgress(1154).level === 10);
const pMid = skillProgress(128);
check("mid-level progress is fractional", pMid.level === 2 && approx(pMid.progress01, 45 / 91, 1e-9),
  `${pMid.progress01}`);
const p99 = skillProgress(getXpForLevel(99));
check("level 99 progress is complete",
  p99.level === 99 && p99.progress01 === 1 && p99.nextLevelXp === getXpForLevel(99));
check("negative/NaN XP is safe", skillProgress(-100).level === 1 && skillProgress(NaN).progress01 === 0);

console.log(failures === 0 ? `\nAll ${total} stats checks passed.` : `\n${failures}/${total} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
