// Progression & grind design for Dungeon Quest.
//
// Design stance (Walter): NOT a super-easy game. A lengthy, classic
// grind-MMO-style climb — first levels come fast so the hook lands in the
// first hour, then the curve turns exponential and every level is earned.
// Level 92 is the halfway point to 99 in XP terms; that is intentional.
//
// This module is pure data + math. It does not mutate game state and is
// safe to import from UI, engine, or tests. The XP curve itself lives in
// data/gameConfig.ts (getXpForLevel / getLevelForXp) and is re-exported
// here under progression names so callers have one import site.
//
// Per-skill milestone text ("what unlocks at level X") lives in
// characterStats.ts as SKILL_UNLOCKS. MILESTONE_GATES below is the coarser
// ladder on top of it: the area / gear / quest / boss doors that pace the
// whole account, escalating from level 1 to 90+.

import { getLevelForXp, getXpForLevel } from "./data/gameConfig";

export const LEVEL_CAP = 99;
/** Total XP required for level 99 in any single skill. */
export const XP_FOR_99 = 13_034_431;

/** Cumulative XP required to reach `level` (1..99). Level 1 = 0 XP. */
export function xpForLevel(level: number): number {
  return getXpForLevel(Math.max(1, Math.min(LEVEL_CAP, Math.floor(level))));
}

/** Level (1..99) for a cumulative XP total. */
export function levelForXp(xp: number): number {
  return getLevelForXp(Math.max(0, xp));
}

/** XP still needed to reach the next level; 0 at the cap. */
export function xpToNext(xp: number): number {
  const level = levelForXp(xp);
  if (level >= LEVEL_CAP) return 0;
  return Math.max(0, xpForLevel(level + 1) - xp);
}

/** Fraction (0..1) of the way from the current level to the next. */
export function progressToNext(xp: number): number {
  const level = levelForXp(xp);
  if (level >= LEVEL_CAP) return 1;
  const span = xpForLevel(level + 1) - xpForLevel(level);
  return span <= 0 ? 1 : Math.min(1, Math.max(0, (xp - xpForLevel(level)) / span));
}

type SkillLike = number | { level: number } | { xp: number };

function skillLevelOf(value: SkillLike | undefined): number {
  if (value === undefined) return 1;
  if (typeof value === "number") return Math.max(1, Math.min(LEVEL_CAP, Math.floor(value)));
  if ("level" in value) return Math.max(1, Math.min(LEVEL_CAP, Math.floor(value.level)));
  return levelForXp(value.xp);
}

/**
 * Sum of all skill levels. Accepts the engine's skills record
 * ({ [skillId]: { xp, level } }) or a plain { [skillId]: level } map.
 * A fresh account totals 30 (20 skills at 1, Hitpoints at 10);
 * a maxed account totals 21 * 99 = 2079.
 */
export function totalLevel(skills: Record<string, SkillLike>): number {
  return Object.values(skills).reduce<number>((sum, s) => sum + skillLevelOf(s), 0);
}

/**
 * Pure combat-level formula, mirroring engine.recalcCombatLevel so UI and
 * tests can compute it without a PlayerState. Melee, Ranged, and Magic
 * compete; only the strongest style counts, on top of a defensive base.
 * A fresh account is combat level 3; a maxed account is 126.
 */
export function combatLevel(levels: Record<string, SkillLike>): number {
  const atk = skillLevelOf(levels.attack);
  const str = skillLevelOf(levels.strength);
  const def = skillLevelOf(levels.defence);
  const hp = skillLevelOf(levels.hitpoints);
  const pray = skillLevelOf(levels.prayer);
  const rng = skillLevelOf(levels.ranged);
  const mag = skillLevelOf(levels.magic);
  const base = 0.25 * (def + hp + Math.floor(pray / 2));
  const melee = 0.325 * (atk + str);
  const ranged = 0.325 * Math.floor(rng * 1.5);
  const magic = 0.325 * Math.floor(mag * 1.5);
  return Math.max(3, Math.floor(base + Math.max(melee, ranged, magic)));
}

/** Hours to go from one level to another at a sustained XP/hour rate. */
export function hoursToLevel(xpPerHour: number, fromLevel: number, toLevel: number): number {
  if (xpPerHour <= 0 || toLevel <= fromLevel) return 0;
  return (xpForLevel(toLevel) - xpForLevel(fromLevel)) / xpPerHour;
}

// ---------------------------------------------------------------------------
// Audited XP rates (see PROGRESSION.md for method). Tick = 600ms.
// "Theoretical" is the raw tick math; "realistic" applies banking,
// movement, depletion, and downtime. Processing skills (Cooking, Smithing,
// Herbalism, Crafting) are supply-bound: their per-action XP is high, but
// every action consumes gathered/bought inputs, so the gather rate — or
// the coin cost — is the real gate. They must never be fed by an unlimited
// cheap shop stock, or they become XP fountains.
// ---------------------------------------------------------------------------

export interface ActivityRate {
  id: string;
  name: string;
  skill: string;
  /** Level at which this activity becomes available / typical. */
  fromLevel: number;
  xpPerAction: number;
  theoreticalXpPerHour: number;
  realisticXpPerHour: number;
  notes: string;
}

export const ACTIVITY_XP_RATES: ActivityRate[] = [
  { id: "chop_tree", name: "Chop regular trees (logs)", skill: "woodcutting", fromLevel: 1, xpPerAction: 25, theoreticalXpPerHour: 9375, realisticXpPerHour: 6000, notes: "4-tick attempts, 25% success at level 1, tree depletes on every log." },
  { id: "chop_oak", name: "Chop oak trees (oak logs)", skill: "woodcutting", fromLevel: 15, xpPerAction: 37.5, theoreticalXpPerHour: 8438, realisticXpPerHour: 6500, notes: "15% success at 15, rising with level; 12% depletion." },
  { id: "chop_willow", name: "Chop willow trees (willow logs)", skill: "woodcutting", fromLevel: 30, xpPerAction: 67.5, theoreticalXpPerHour: 12150, realisticXpPerHour: 9000, notes: "Best current Woodcutting node. No higher tree exists yet — see PROGRESSION.md late-node gap." },
  { id: "mine_copper_tin", name: "Mine copper / tin ore", skill: "mining", fromLevel: 1, xpPerAction: 17.5, theoreticalXpPerHour: 10500, realisticXpPerHour: 7000, notes: "3-tick attempts, 30% success at level 1, rock depletes per ore." },
  { id: "mine_iron", name: "Mine iron ore", skill: "mining", fromLevel: 15, xpPerAction: 35, theoreticalXpPerHour: 14000, realisticXpPerHour: 10000, notes: "Best current Mining node; feeds Smithing and steel." },
  { id: "fish_net", name: "Net fishing (shrimp / anchovies)", skill: "fishing", fromLevel: 1, xpPerAction: 10, theoreticalXpPerHour: 10000, realisticXpPerHour: 6500, notes: "Banking a 28-slot inventory is the real limiter." },
  { id: "fish_fly", name: "Fly fishing (trout / salmon)", skill: "fishing", fromLevel: 20, xpPerAction: 60, theoreticalXpPerHour: 67500, realisticXpPerHour: 22000, notes: "No depletion; banking trips cap it. Strongest gather rate in game — watch it." },
  { id: "combat_early", name: "Melee vs chickens / goblins / cows", skill: "attack", fromLevel: 1, xpPerAction: 4, theoreticalXpPerHour: 6000, realisticXpPerHour: 4000, notes: "4 XP per damage to the trained style, +1.33 Hitpoints XP per damage. 5-HP prey = 20 style XP per kill." },
  { id: "combat_skeletons", name: "Melee vs crypt skeletons", skill: "attack", fromLevel: 20, xpPerAction: 4, theoreticalXpPerHour: 16000, realisticXpPerHour: 12000, notes: "25 HP = 100 style XP per kill, plus big bones for Prayer." },
  { id: "combat_bloodfiend", name: "Melee vs bloodfiends (Slayer)", skill: "attack", fromLevel: 50, xpPerAction: 4, theoreticalXpPerHour: 28000, realisticXpPerHour: 20000, notes: "120 HP = 480 style XP per kill; Slayer XP rides along on task." },
  { id: "cook_fish", name: "Cook trout / salmon", skill: "cooking", fromLevel: 15, xpPerAction: 80, theoreticalXpPerHour: 130000, realisticXpPerHour: 30000, notes: "Supply-bound: rate assumes fish already banked. Burn chance falls with level." },
  { id: "smith_bars", name: "Smelt + smith bronze/iron/steel", skill: "smithing", fromLevel: 1, xpPerAction: 12.5, theoreticalXpPerHour: 30000, realisticXpPerHour: 12000, notes: "Supply-bound by ore. Steel (30) needs 2 coal per bar — coal source is the choke point." },
  { id: "herbalism_brew", name: "Brew potions (Prayer → Super Combat)", skill: "herbalism", fromLevel: 38, xpPerAction: 125, theoreticalXpPerHour: 90000, realisticXpPerHour: 25000, notes: "Supply-bound by herbs (Farming / drops). Super Combat at 90 is 250 XP per brew." },
  { id: "agility_rooftops", name: "Brindle rooftop laps", skill: "agility", fromLevel: 1, xpPerAction: 175, theoreticalXpPerHour: 105000, realisticXpPerHour: 9000, notes: "175 XP per lap (4 obstacles + lap bonus). Obstacles are instant clicks with no cooldown — realistic rate assumes ~70s laps; a cooldown is REQUIRED or this is a fountain." },
  { id: "thieving_stalls", name: "Pickpocket / gem stall", skill: "thieving", fromLevel: 1, xpPerAction: 8, theoreticalXpPerHour: 304000, realisticXpPerHour: 12000, notes: "Gem stall is 160 XP at 75 with no cooldown in engine — realistic rate assumes a ~3s action lock. Without one this trivialises the skill." },
  { id: "prayer_bones", name: "Bury bones (big / dragon)", skill: "prayer", fromLevel: 1, xpPerAction: 72, theoreticalXpPerHour: 60000, realisticXpPerHour: 8000, notes: "Supply-bound by kills. Dragon bones (72 XP) come from Embermaw-tier prey; altar bonuses multiply, so bone supply is the gate." },
];

// ---------------------------------------------------------------------------
// Milestone gates: the account-wide ladder. Requirements are the intended
// "you are ready" line, not necessarily hard locks — where the engine does
// not yet enforce a gate, the description says so and the gate is the
// design target for enforcement / UI signposting. Sorted by the highest
// requirement level, escalating 1 → 90+.
// ---------------------------------------------------------------------------

export type GateKind = "area" | "gear" | "quest" | "boss";

export interface MilestoneGate {
  id: string;
  kind: GateKind;
  name: string;
  requirements: { skill: string; level: number }[];
  description: string;
}

export const MILESTONE_GATES: MilestoneGate[] = [
  { id: "leave_starter_isle", kind: "area", name: "Sail to Brindle (Mainland)", requirements: [{ skill: "woodcutting", level: 1 }, { skill: "fishing", level: 1 }, { skill: "mining", level: 1 }], description: "Finish the Starter Isle tutorial: chop, fish, cook, mine, smelt, forge, and kill a giant rat. The first-hour hook — several skills leave level 1 before the ferry." },
  { id: "steel_gear", kind: "gear", name: "Steel weapons & armour", requirements: [{ skill: "attack", level: 5 }, { skill: "defence", level: 5 }], description: "First real gear tier (steel scimitar, steel plate). Earned in the first session or two; goblin country stops being scary." },
  { id: "oak_and_iron", kind: "area", name: "Oak trees & iron rocks", requirements: [{ skill: "woodcutting", level: 15 }, { skill: "mining", level: 15 }], description: "Second gather tier opens. Iron feeds Smithing; oak feeds Construction. The gather→craft loops start compounding here." },
  { id: "skeleton_crypt", kind: "area", name: "Restless Graveyard Crypt", requirements: [{ skill: "slayer", level: 10 }, { skill: "attack", level: 20 }, { skill: "hitpoints", level: 20 }], description: "Skeletons (combat 22) and Malakor below. Bring food; big bones start the Prayer grind. Soft gate today — signpost it, then enforce." },
  { id: "enchanted_shortbow", kind: "gear", name: "Enchanted Shortbow & fly fishing", requirements: [{ skill: "ranged", level: 20 }, { skill: "fishing", level: 20 }], description: "Ranged becomes a real style and trout/salmon open the fish→cook→combat food chain." },
  { id: "dragon_gear_quest", kind: "quest", name: "Embermaw's Fall (dragon gear unlock)", requirements: [{ skill: "defence", level: 25 }, { skill: "strength", level: 30 }], description: "Dragon weapons/armour are quest-locked in the engine, not just level-locked. The 18,650 Strength + Defence XP reward is a milestone jump, not a shortcut — it is ~2.5% of the road to 70." },
  { id: "willow_and_steel_bars", kind: "area", name: "Willow trees & steel bars", requirements: [{ skill: "woodcutting", level: 30 }, { skill: "smithing", level: 30 }], description: "Best current Woodcutting node; steel smelting (iron + 2 coal) makes Smithing self-sustaining if coal is sourced." },
  { id: "grimjaw_lair", kind: "boss", name: "Grimjaw, the Goblin Warlord", requirements: [{ skill: "attack", level: 35 }, { skill: "strength", level: 35 }, { skill: "defence", level: 30 }, { skill: "hitpoints", level: 35 }], description: "First true boss wall (combat 45, 160 HP, max hit 14). Intended as a multi-attempt fight with cooked food and Prayer, not a first-try formality." },
  { id: "rune_plate", kind: "gear", name: "Rune-metal plate armour", requirements: [{ skill: "defence", level: 40 }], description: "Mid-game armour tier (incl. Dawnlight/Wildheart/Duskfire variants). The Defence grind pays out in survivability for bossing." },
  { id: "bloodfiend_slayer", kind: "area", name: "Bloodfiend Slayer tasks", requirements: [{ skill: "slayer", level: 50 }, { skill: "attack", level: 50 }], description: "Bloodfiends (combat 76, 120 HP) become the combat/Slayer engine of the mid-game. Note: bounty table allows the task at Slayer 40 while the monster examine says 50 — pick 50 and align both." },
  { id: "dragon_pickaxe", kind: "gear", name: "Dragon Pickaxe", requirements: [{ skill: "mining", level: 60 }], description: "Best-in-slot Mining tool, dropped by Emberwilds bosses. Item currently checks a bare level 60 with no skill named — bind it to Mining." },
  { id: "embermaw_boss", kind: "boss", name: "Embermaw the Green Dragon", requirements: [{ skill: "attack", level: 60 }, { skill: "strength", level: 60 }, { skill: "defence", level: 50 }, { skill: "hitpoints", level: 60 }, { skill: "prayer", level: 43 }], description: "The dragon wall (combat 83, 320 HP, max hit 28). Dragonscale shield + protection prayers + a full inventory of food. Death here should cost you — see DEATH_PENALTY." },
  { id: "green_dhide_crafting", kind: "gear", name: "Green dragonhide body (Crafting)", requirements: [{ skill: "crafting", level: 63 }], description: "Crafting's first prestige product: 3 hides from Embermaw-tier dragons per body, 186 XP. Gather→craft→wear loop closes." },
  { id: "yew_fletching", kind: "gear", name: "Yew shortbows (Fletching)", requirements: [{ skill: "fletching", level: 65 }], description: "Fletching payoff tier (135 XP per bow). Needs a yew-log source at matching Woodcutting level — currently missing, add with late nodes." },
  { id: "gilded_altar", kind: "area", name: "Gilded altar (Hero's Cottage)", requirements: [{ skill: "construction", level: 75 }], description: "Construction's crown: +350% Prayer XP on bone offerings. Expensive to build, so Prayer speed is bought with a long Construction grind first." },
  { id: "raid_weapons", kind: "gear", name: "Chambers of the Deep weapons", requirements: [{ skill: "attack", level: 75 }, { skill: "ranged", level: 75 }], description: "Primordial Maul / Warpwood Bow tier. Raid drops gated behind a real Attack/Ranged grind, not just the drop roll." },
  { id: "black_dhide_crafting", kind: "gear", name: "Black dragonhide body (Crafting)", requirements: [{ skill: "crafting", level: 84 }], description: "Late Crafting prestige (258 XP per body). Hide supply from high-end dragons keeps it supply-bound." },
  { id: "ember_caves_magmaw", kind: "boss", name: "Magmaw the Titan (Ember Caves)", requirements: [{ skill: "attack", level: 85 }, { skill: "strength", level: 85 }, { skill: "defence", level: 80 }, { skill: "hitpoints", level: 85 }, { skill: "prayer", level: 70 }], description: "Ten-wave endurance boss (max hit 65). The Ember Cape is a cape of honour: most accounts will fail this many times. That is the point." },
  { id: "dark_beast_slayer", kind: "area", name: "Dark Beast Slayer tasks", requirements: [{ skill: "slayer", level: 90 }, { skill: "attack", level: 80 }], description: "Dark Beasts (combat 182, 220 HP, max hit 22) drop the Voidlash Whip. A 90-Slayer account has earned this room." },
  { id: "super_combat_brew", kind: "quest", name: "Super Combat potions (Herbalism)", requirements: [{ skill: "herbalism", level: 90 }], description: "Starwort-tier brewing (250 XP). The potion that makes endgame bossing sustainable, locked behind a near-max Herbalism grind and Farming supply." },
  { id: "deep_endgame", kind: "boss", name: "Chambers of the Deep / Theatre of Thorns / Deep Emberwilds", requirements: [{ skill: "attack", level: 90 }, { skill: "strength", level: 90 }, { skill: "defence", level: 90 }, { skill: "hitpoints", level: 90 }, { skill: "prayer", level: 75 }], description: "The true endgame: Ferron, Mossasaur, the Great Ulm, Verza Thorne, and the Emberwilds world bosses. Tuned for near-maxed combat stats, best gear, and Super Combat potions. Nobody walks in at 70s and clears." },
];

// ---------------------------------------------------------------------------
// Grind loops: the repeatable gather → craft → combat chains that carry an
// account between gates. xpPerHourEstimate is the realistic sustained rate
// for the loop's headline skill(s), from ACTIVITY_XP_RATES.
// ---------------------------------------------------------------------------

export interface GrindLoop {
  id: string;
  name: string;
  steps: string[];
  skills: string[];
  xpPerHourEstimate: number;
  notes: string;
}

export const GRIND_LOOPS: GrindLoop[] = [
  { id: "bronze_to_steel_smith", name: "Ore → bars → gear (the smith's road)", steps: ["Mine copper + tin (level 1) or iron (15) at Brindle rocks", "Smelt bronze / iron / steel bars at the furnace (steel at Smithing 30, needs coal)", "Smith daggers and gear at the anvil, or sell bars on the Grand Market", "Spend profits on better pickaxes and food, then mine deeper"], skills: ["mining", "smithing"], xpPerHourEstimate: 10000, notes: "The tutorial loop grown up. Smithing XP is supply-bound by your own Mining, so the pair level together — neither can fountain without the other (or a coin sink buying ore)." },
  { id: "fish_cook_fight", name: "Fish → cook → fight (the food chain)", steps: ["Net shrimp/anchovies (Fishing 1), then fly-fish trout/salmon (20)", "Cook at a range (burn chance falls as Cooking rises)", "Eat the food through skeleton / bloodfiend combat grinds", "Bank bones for Prayer; sell surplus fish to fund gear"], skills: ["fishing", "cooking", "attack", "hitpoints"], xpPerHourEstimate: 18000, notes: "The account's circulatory system: Fishing feeds Cooking feeds combat. Fly fishing is the fastest gather rate in game — banking trips keep it honest." },
  { id: "timber_construction", name: "Timber → planks → cottage (the builder's road)", steps: ["Chop logs / oak (15) / willow (30)", "Saw planks and build furniture in the Hero's Cottage", "Climb to oak altar (Construction 45), then gilded altar (75)", "Offer bones at your own altar for multiplied Prayer XP"], skills: ["woodcutting", "construction", "prayer"], xpPerHourEstimate: 9000, notes: "Slow, expensive, prestigious. Construction is a coin-and-timber sink by design; the gilded altar converts that grind into Prayer speed." },
  { id: "bones_to_prayer", name: "Kill → bones → Prayer (the faithful road)", steps: ["Kill chickens/goblins (bones), skeletons (big bones), Embermaw (dragon bones, 72 XP)", "Bury bones, or offer them at an altar for bonus XP", "Unlock protection prayers (25/50) that make bossing survivable", "Spend Prayer points at Grimjaw / Embermaw / Magmaw"], skills: ["prayer", "attack", "slayer"], xpPerHourEstimate: 8000, notes: "Prayer has no gather node of its own — it is paced entirely by combat kills and Construction. That interlock is deliberate." },
  { id: "slayer_bounty_chain", name: "Slayer bounties (the hunter's road)", steps: ["Take tasks from Slayer Master Vannor: goblins → skeletons → bloodfiends (50) → bosses", "Earn Slayer XP per kill (1.5× monster HP) plus task-completion XP and points", "Combat style + Hitpoints XP ride along at 4 / 1.33 XP per damage", "Spend points and drops (runes, herbs, whip at 90) on the next tier"], skills: ["slayer", "attack", "strength", "defence", "hitpoints"], xpPerHourEstimate: 20000, notes: "The mid-to-late combat engine. Task variety stops any single monster being the whole game; boss tasks (Grimjaw 450, Embermaw 850, Magmaw 2,500 Slayer XP) are milestones, not farms." },
  { id: "herb_to_potion", name: "Herbs → potions → bossing (the alchemist's road)", steps: ["Grow herbs in Farming patches; loot grimy herbs from bloodfiends and tasks", "Clean Moonleaf (32) / Frogflax (38) / Starwort (85)", "Brew Prayer (38), Super Attack (45), Super Strength (55), Dawnlight (81), Super Combat (90)", "Drink potions to punch above your level at bosses; sell surplus"], skills: ["farming", "herbalism"], xpPerHourEstimate: 20000, notes: "Herbalism XP per brew is huge (87.5–250) but every brew eats a farmed/looted herb. Farming's growth timers are the rate limiter — never sell unlimited herbs in a shop." },
  { id: "hide_to_armour", name: "Dragonhide → armour (the tanner's road)", steps: ["Kill Embermaw-tier dragons for green dragonhide (black hide at the top end)", "Craft green dragonhide bodies (Crafting 63, 186 XP), black at 84 (258 XP)", "Wear or sell the bodies; Ranged accounts get their best armour from this loop", "Reinvest in food/potions for the next dragon trip"], skills: ["crafting", "ranged", "attack"], xpPerHourEstimate: 15000, notes: "Crafting prestige is paced by dangerous dragon kills, so the armour means something. Death risk on the dragon trip is part of the price." },
  { id: "rooftop_agility", name: "Rooftop laps → tokens (the runner's road)", steps: ["Run the Brindle rooftop course: wall, tightrope, vault, flagpole (175 XP/lap)", "Collect Rooftop Tokens for Featherstep gear from Wren", "Higher Agility = shortcuts, run-energy recovery, evasion"], skills: ["agility"], xpPerHourEstimate: 9000, notes: "REQUIRES an obstacle cooldown / lap timer in the engine: obstacles are instant teleports today, so click-speed alone could exceed 100k XP/hr. Cap it near the estimate." },
];

// ---------------------------------------------------------------------------
// Death penalty design.
//
// Current engine behaviour (handlePlayerDeath): Starter Isle deaths are
// free; elsewhere you keep quest items + your 3 most valuable inventory
// stacks and lose the rest outright, respawning in Brindle Plaza. Equipped
// gear is not touched. That is already the right shape — harsh enough to
// make the Emberwilds and boss rooms tense, never account-ending.
//
// Design target (this config): keep that, but soften total loss into a
// recoverable gravestone so a death is a setback with a story, not a
// rage-quit. No XP loss, no level loss, ever — in a 400+-hour-per-99 game,
// deleting XP would delete weeks. The grind is the punishment enough; death
// taxes your gear, coins, and time.
// ---------------------------------------------------------------------------

export const DEATH_PENALTY = {
  /** Non-quest stacks kept on death (most valuable first), as in engine today. */
  keepItems: 3,
  /** Quest-critical items are always kept (engine QUEST_ITEMS). */
  keepQuestItems: true,
  /** Equipped gear is kept; only carried inventory is at risk. */
  keepEquipped: true,
  /** No XP or level loss. Ever. */
  xpLossPercent: 0,
  /** Unprotected stacks drop into a gravestone where you died. */
  gravestone: true,
  /** Minutes the gravestone lasts before unreclaimed items are lost. */
  gravestoneMinutes: 15,
  /** Reclaiming from the gravestone (or a death-coffer NPC) costs coins. */
  reclaimFee: {
    /** Flat base fee in coins. */
    baseCoins: 100,
    /** Extra coins per combat level — death scales with the account. */
    coinsPerCombatLevel: 25,
    /** Plus this fraction of the unprotected items' total value. */
    percentOfUnprotectedValue: 1,
    /** Cap so one bad death cannot bankrupt a mid-game account. */
    maxCoins: 250_000,
  },
  /** Starter Isle / tutorial deaths stay free (engine already does this). */
  tutorialDeathFree: true,
  description:
    "Die outside the tutorial and you wake in Brindle Plaza keeping quest items, equipped gear, and your 3 most valuable carried stacks. The rest waits in a gravestone where you fell for 15 minutes; reclaim it there free if you can fight back to it, or pay a scaling coin fee at a death-coffer to have it returned. Unreclaimed items are lost. No XP or levels are ever lost.",
} as const;

/** Coin fee to reclaim unprotected items without returning to the gravestone. */
export function deathReclaimFee(combatLvl: number, unprotectedValue: number): number {
  const f = DEATH_PENALTY.reclaimFee;
  const raw =
    f.baseCoins +
    f.coinsPerCombatLevel * Math.max(0, combatLvl) +
    (f.percentOfUnprotectedValue / 100) * Math.max(0, unprotectedValue);
  return Math.min(f.maxCoins, Math.floor(raw));
}

// ---------------------------------------------------------------------------
// Boss tuning intent. recommendedCombatLevel / recommendedHp are the
// "prepared, first-kill-plausible" line: below it the boss should usually
// win; at it, food + potions + prayer make it a real fight; well above it,
// farming is earned. Bosses must stay hard — a boss you out-level is a
// reward, a boss you face on-level is a wall.
// ---------------------------------------------------------------------------

export interface BossTuning {
  bossId: string;
  recommendedCombatLevel: number;
  recommendedHp: number;
  notes: string;
}

export const BOSS_TUNING: BossTuning[] = [
  { bossId: "boss_malakor", recommendedCombatLevel: 35, recommendedHp: 35, notes: "Crypt guardian (combat 35, 180 HP, max hit 10). First boss most accounts meet; teaches food discipline. Golden Skull quest ties it to Prayer." },
  { bossId: "boss_grimjaw", recommendedCombatLevel: 45, recommendedHp: 40, notes: "Goblin Warlord (combat 45, 160 HP, max hit 14). Steel gear + trout/salmon + protection prayer. Granite Maul drop keeps him farmed." },
  { bossId: "boss_embermaw", recommendedCombatLevel: 70, recommendedHp: 60, notes: "Green dragon (combat 83, 320 HP, max hit 28). Dragonscale shield mandatory in spirit; dragonfire should punish anyone who skips it. Gateway to dragon gear." },
  { bossId: "boss_chaos_wisp", recommendedCombatLevel: 95, recommendedHp: 80, notes: "Emberwilds world boss (combat 305, 250 HP, max hit 28, magic). Death here also risks the gravestone run back through the Emberwilds." },
  { bossId: "boss_venomara", recommendedCombatLevel: 100, recommendedHp: 85, notes: "Spider Queen (combat 464, 350 HP, max hit 50). Poison + magic; bring antipoison-equivalent and prayer. Not a solo formality." },
  { bossId: "boss_ursalor", recommendedCombatLevel: 100, recommendedHp: 85, notes: "Elder Bear (combat 470, 380 HP, max hit 55, melee). Seismic slams should force movement; standing still and trading blows must lose." },
  { bossId: "boss_magmaw", recommendedCombatLevel: 110, recommendedHp: 90, notes: "Ember Caves titan (combat 702, 500 HP, max hit 65) at the end of 10 waves. The Ember Cape exam: prayer switching, food management, endurance. Expect many failed attempts." },
  { bossId: "boss_mutadile", recommendedCombatLevel: 105, recommendedHp: 88, notes: "Chambers of the Deep (combat 580, 400 HP, max hit 32, ranged). Tree-of-Life healing mechanic must be played, not out-DPSed at low stats." },
  { bossId: "boss_tekton", recommendedCombatLevel: 110, recommendedHp: 90, notes: "Obsidian Smith (combat 650, 450 HP, max hit 38). High defence (90) makes accuracy gear/potions matter; a pure Strength build should struggle." },
  { bossId: "boss_ulm", recommendedCombatLevel: 115, recommendedHp: 95, notes: "The Great Ulm (combat 1043, 800 HP, max hit 55, magic). The current final exam. Near-maxed combat stats, best gear, Super Combat potions — and still losable." },
];
