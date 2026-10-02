import type { ItemDefinition, EquipmentSlot, ItemTier } from "../types";

function item(
  id: string, name: string, examine: string, tier: ItemTier, value: number,
  opts: Partial<ItemDefinition> = {}
): ItemDefinition {
  return { id, name, examine, tier, value, iconEmoji: opts.iconEmoji ?? "❓", ...opts };
}

export const ITEMS: Record<string, ItemDefinition> = {};

function register(def: ItemDefinition) {
  ITEMS[def.id] = def;
}

// Currencies
register(item("coins", "Coins", "Lovely money!", "COMMON", 1, { isStackable: true, iconEmoji: "🪙" }));
register(item("blood_money", "Bounty Tokens", "A dark currency from slaying bosses.", "RARE", 150000, { isStackable: true, iconEmoji: "🪙" }));

// Runes
register(item("air_rune", "Air rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "💨" }));
register(item("mind_rune", "Mind rune", "Used for basic combat magic.", "COMMON", 3, { isStackable: true, iconEmoji: "🧠" }));
register(item("water_rune", "Water rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "💧" }));
register(item("earth_rune", "Earth rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "🪨" }));
register(item("fire_rune", "Fire rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "🔥" }));
register(item("chaos_rune", "Chaos rune", "Used for medium-level combat magic.", "UNCOMMON", 100, { isStackable: true, iconEmoji: "🌀" }));
register(item("nature_rune", "Nature rune", "Used for alchemy and transmutation.", "UNCOMMON", 180, { isStackable: true, iconEmoji: "🌿" }));
register(item("law_rune", "Law rune", "Used for teleportation magic.", "UNCOMMON", 200, { isStackable: true, iconEmoji: "⚖️" }));

// Bones
register(item("bones", "Bones", "Bones are for burying.", "COMMON", 10, { prayerXp: 4.5, iconEmoji: "🦴" }));
register(item("big_bones", "Big bones", "Bones are for burying.", "COMMON", 120, { prayerXp: 15.0, iconEmoji: "🦴" }));
register(item("bat_bones", "Bat bones", "Bones from a bat.", "COMMON", 35, { prayerXp: 5.3, iconEmoji: "🦴" }));
register(item("dragon_bones", "Dragon bones", "Bones of a dragon.", "RARE", 2500, { prayerXp: 72.0, iconEmoji: "🦴" }));

// Food - Raw
register(item("raw_chicken", "Raw chicken", "I should cook this before eating it.", "COMMON", 30, { iconEmoji: "🍗" }));
register(item("raw_beef", "Raw beef", "I should cook this before eating it.", "COMMON", 35, { iconEmoji: "🥩" }));
register(item("raw_rat_meat", "Raw rat meat", "A piece of raw meat from a rat.", "COMMON", 5, { iconEmoji: "🍖" }));
register(item("raw_shrimp", "Raw Shrimps", "Freshly caught raw shrimps.", "COMMON", 12, { iconEmoji: "🦐" }));
register(item("raw_anchovies", "Raw Anchovies", "Freshly caught raw anchovies.", "COMMON", 25, { iconEmoji: "🐟" }));
register(item("raw_trout", "Raw Trout", "Freshly caught raw trout.", "COMMON", 50, { iconEmoji: "🐟" }));
register(item("raw_salmon", "Raw Salmon", "Freshly caught raw salmon.", "COMMON", 85, { iconEmoji: "🐟" }));

// Food - Cooked
register(item("cooked_chicken", "Cooked chicken", "A piece of nicely cooked chicken.", "COMMON", 60, { isConsumable: true, healAmount: 3, iconEmoji: "🍗" }));
register(item("cooked_beef", "Cooked meat", "A nicely cooked piece of beef.", "COMMON", 60, { isConsumable: true, healAmount: 3, iconEmoji: "🥩" }));
register(item("cooked_rat_meat", "Cooked meat", "A piece of cooked meat.", "COMMON", 20, { isConsumable: true, healAmount: 3, iconEmoji: "🍖" }));
register(item("shrimps", "Shrimps", "Some cooked shrimps.", "COMMON", 15, { isConsumable: true, healAmount: 3, iconEmoji: "🦐" }));
register(item("trout", "Trout", "Some cooked trout.", "COMMON", 60, { isConsumable: true, healAmount: 7, iconEmoji: "🐟" }));
register(item("salmon", "Salmon", "Some cooked salmon.", "COMMON", 100, { isConsumable: true, healAmount: 9, iconEmoji: "🐟" }));
register(item("cooked_shark", "Shark", "Freshly cooked shark. Restores 20 Hitpoints.", "COMMON", 1800, { isConsumable: true, healAmount: 20, iconEmoji: "🦈" }));
register(item("bread", "Bread", "Freshly baked bread.", "COMMON", 12, { isConsumable: true, healAmount: 5, iconEmoji: "🍞" }));
register(item("burnt_fish", "Burnt Fish", "Some burnt fish.", "COMMON", 0, { iconEmoji: "🐟" }));

// Potions
register(item("prayer_potion_4", "Prayer potion(4)", "Restores prayer points.", "UNCOMMON", 8000, { isConsumable: true, prayerRestore: 30, iconEmoji: "🧪" }));
register(item("super_combat_potion", "Super Battle Potion (4)", "Boosts combat stats.", "RARE", 24000, { isConsumable: true, boostStat: "COMBAT", iconEmoji: "⚗️" }));

// Materials
register(item("feathers", "Feather", "Stackable feathers for fly fishing.", "COMMON", 5, { isStackable: true, iconEmoji: "🪶" }));
register(item("cowhide", "Cowhide", "The hide of a cow.", "COMMON", 150, { iconEmoji: "📜" }));
register(item("leather", "Leather", "Tanned leather hide.", "COMMON", 20, { iconEmoji: "📜" }));
register(item("logs", "Logs", "A bundle of standard logs.", "COMMON", 10, { iconEmoji: "🪵" }));
register(item("oak_logs", "Oak Logs", "Logs cut from an oak tree.", "COMMON", 40, { iconEmoji: "🪵" }));
register(item("willow_logs", "Willow Logs", "Logs cut from a willow tree.", "COMMON", 80, { iconEmoji: "🪵" }));
register(item("copper_ore", "Copper Ore", "A chunk of unrefined copper ore.", "COMMON", 15, { iconEmoji: "🪨" }));
register(item("tin_ore", "Tin Ore", "A chunk of unrefined tin ore.", "COMMON", 15, { iconEmoji: "🪨" }));
register(item("iron_ore", "Iron Ore", "A chunk of unrefined iron ore.", "COMMON", 45, { iconEmoji: "🪨" }));
register(item("coal_ore", "Coal", "A lump of coal.", "COMMON", 120, { iconEmoji: "🪨" }));
register(item("bronze_bar", "Bronze bar", "A bar of smelted bronze.", "COMMON", 30, { iconEmoji: "🥉" }));
register(item("iron_bar", "Iron bar", "A bar of smelted iron.", "COMMON", 80, { iconEmoji: "⚪" }));
register(item("steel_bar", "Steel bar", "A bar of smelted steel.", "COMMON", 250, { iconEmoji: "🔩" }));
register(item("flax", "Flax", "Freshly picked flax fibers.", "COMMON", 15, { iconEmoji: "🌾" }));
register(item("bowstring", "Bowstring", "A strong spun bowstring.", "COMMON", 40, { iconEmoji: "🧶" }));
register(item("tinderbox", "Tinderbox", "Used to light fires.", "COMMON", 50, { iconEmoji: "🔥" }));
register(item("hammer", "Hammer", "A hammer for smithing.", "COMMON", 10, { iconEmoji: "🔨" }));
register(item("knife", "Knife", "A sharp knife for fletching.", "COMMON", 10, { iconEmoji: "🔪" }));

// Tools
register(item("bronze_axe", "Bronze axe", "A basic woodcutting axe.", "COMMON", 100, { slot: "WEAPON", attackBonus: 3, strengthBonus: 3, levelRequirement: 1, iconEmoji: "🪓" }));
register(item("iron_axe", "Iron axe", "An iron woodcutting axe.", "COMMON", 500, { slot: "WEAPON", attackBonus: 5, strengthBonus: 4, levelRequirement: 1, iconEmoji: "🪓" }));
register(item("steel_axe", "Steel axe", "A steel woodcutting axe.", "COMMON", 1200, { slot: "WEAPON", attackBonus: 9, strengthBonus: 7, levelRequirement: 5, skillRequirement: "Attack", iconEmoji: "🪓" }));
register(item("bronze_pickaxe", "Bronze pickaxe", "A basic mining pickaxe.", "COMMON", 100, { slot: "WEAPON", attackBonus: 2, strengthBonus: 2, levelRequirement: 1, iconEmoji: "⛏️" }));
register(item("iron_pickaxe", "Iron pickaxe", "An iron mining pickaxe.", "COMMON", 500, { slot: "WEAPON", attackBonus: 4, strengthBonus: 3, levelRequirement: 1, iconEmoji: "⛏️" }));
register(item("steel_pickaxe", "Steel pickaxe", "A steel mining pickaxe.", "COMMON", 1200, { slot: "WEAPON", attackBonus: 8, strengthBonus: 6, levelRequirement: 5, skillRequirement: "Attack", iconEmoji: "⛏️" }));
register(item("small_fishing_net", "Small Fishing Net", "A small net for catching shrimps.", "COMMON", 100, { iconEmoji: "🕸️" }));
register(item("fly_fishing_rod", "Fly Fishing Rod", "A fishing rod for fly fishing.", "COMMON", 500, { iconEmoji: "🎣" }));

// Weapons - Bronze tier
register(item("bronze_dagger", "Bronze dagger", "A short bronze dagger.", "COMMON", 10, { slot: "WEAPON", attackBonus: 4, attackStab: 4, attackSlash: 2, strengthBonus: 3, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("bronze_sword", "Bronze sword", "A razor sharp bronze sword.", "COMMON", 26, { slot: "WEAPON", attackBonus: 6, attackStab: 5, attackSlash: 6, strengthBonus: 5, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("bronze_scimitar", "Bronze scimitar", "A vicious curved bronze sword.", "COMMON", 32, { slot: "WEAPON", attackBonus: 7, attackSlash: 7, attackStab: 1, strengthBonus: 6, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("iron_scimitar", "Iron scimitar", "A vicious curved iron sword.", "COMMON", 112, { slot: "WEAPON", attackBonus: 10, attackSlash: 10, attackStab: 2, strengthBonus: 9, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "⚔️" }));
register(item("steel_scimitar", "Steel scimitar", "A vicious curved steel sword.", "COMMON", 400, { slot: "WEAPON", attackBonus: 15, attackSlash: 15, attackStab: 3, strengthBonus: 14, attackSpeedTicks: 4, levelRequirement: 5, skillRequirement: "Attack", iconEmoji: "⚔️" }));
register(item("iron_dagger", "Iron dagger", "A short iron dagger.", "COMMON", 35, { slot: "WEAPON", attackBonus: 7, attackStab: 7, attackSlash: 3, strengthBonus: 5, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("shortbow", "Shortbow", "A short wooden bow.", "COMMON", 50, { slot: "WEAPON", levelRequirement: 1, skillRequirement: "Ranged", attackRanged: 8, attackSpeedTicks: 4, iconEmoji: "🏹" }));
register(item("staff_basic", "Staff", "A basic wooden staff.", "COMMON", 15, { slot: "WEAPON", attackMagic: 4, attackSpeedTicks: 5, iconEmoji: "🦯" }));

// High-tier weapons
register(item("dragon_dagger_p", "Dragon Dagger (p++)", "A deadly poisoned dragon dagger.", "UNCOMMON", 120000, { slot: "WEAPON", attackStab: 40, strengthBonus: 40, attackSpeedTicks: 4, specialAttackCost: 25, specialAttackName: "Puncture", iconEmoji: "🗡️" }));
register(item("abyssal_whip_blood", "Abyssal Whip (Blood)", "A barbed spine whip.", "RARE", 35000000, { slot: "WEAPON", attackSlash: 88, strengthBonus: 84, attackSpeedTicks: 4, specialAttackCost: 50, specialAttackName: "Energy Drain", iconEmoji: "🗡️" }));
register(item("armadyl_godsword", "Gryphon Godsword", "A heavy holy two-handed blade.", "LEGENDARY", 85000000, { slot: "WEAPON", attackSlash: 132, strengthBonus: 132, prayerBonus: 8, attackSpeedTicks: 6, specialAttackCost: 50, specialAttackName: "The Judgement", iconEmoji: "⚡" }));
register(item("ancient_godsword", "Ancient Godsword", "A terrifying blade dedicated to Zaros.", "LEGENDARY", 650000000, { slot: "WEAPON", attackSlash: 132, attackCrush: 80, strengthBonus: 136, prayerBonus: 8, attackSpeedTicks: 6, specialAttackCost: 50, specialAttackName: "Blood Sacrifice", iconEmoji: "⚔️" }));

// Armor - Bronze
register(item("bronze_full_helm", "Bronze full helm", "A full bronze helmet.", "COMMON", 44, { slot: "HEAD", defenceBonus: 5, defenceMelee: 5, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "🪖" }));
register(item("bronze_platebody", "Bronze platebody", "Provides good protection.", "COMMON", 160, { slot: "BODY", defenceBonus: 15, defenceMelee: 15, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "🛡️" }));
register(item("bronze_platelegs", "Bronze platelegs", "These look pretty protective.", "COMMON", 80, { slot: "LEGS", defenceBonus: 8, defenceMelee: 8, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "👖" }));
register(item("bronze_kiteshield", "Bronze kiteshield", "A large bronze shield.", "COMMON", 68, { slot: "SHIELD", defenceBonus: 6, defenceMelee: 6, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "🛡️" }));

// Armor - Iron
register(item("iron_full_helm", "Iron full helm", "A full iron helmet.", "COMMON", 150, { slot: "HEAD", defenceBonus: 7, defenceMelee: 7, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "🪖" }));
register(item("iron_platebody", "Iron platebody", "Provides good protection.", "COMMON", 560, { slot: "BODY", defenceBonus: 21, defenceMelee: 21, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "🛡️" }));
register(item("iron_platelegs", "Iron platelegs", "These look pretty protective.", "COMMON", 280, { slot: "LEGS", defenceBonus: 11, defenceMelee: 11, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "👖" }));
register(item("iron_kiteshield", "Iron kiteshield", "A large iron shield.", "COMMON", 238, { slot: "SHIELD", defenceBonus: 9, defenceMelee: 9, levelRequirement: 1, skillRequirement: "Defence", iconEmoji: "🛡️" }));

// Armor - Steel
register(item("steel_full_helm", "Steel full helm", "A full steel helmet.", "COMMON", 480, { slot: "HEAD", defenceBonus: 11, defenceMelee: 11, levelRequirement: 5, skillRequirement: "Defence", iconEmoji: "🪖" }));
register(item("steel_platebody", "Steel platebody", "Provides excellent protection.", "COMMON", 1400, { slot: "BODY", defenceBonus: 32, defenceMelee: 32, levelRequirement: 5, skillRequirement: "Defence", iconEmoji: "🛡️" }));
register(item("steel_platelegs", "Steel platelegs", "These look pretty protective.", "COMMON", 800, { slot: "LEGS", defenceBonus: 18, defenceMelee: 18, levelRequirement: 5, skillRequirement: "Defence", iconEmoji: "👖" }));
register(item("steel_kiteshield", "Steel kiteshield", "A large steel shield.", "COMMON", 650, { slot: "SHIELD", defenceBonus: 15, defenceMelee: 15, levelRequirement: 5, skillRequirement: "Defence", iconEmoji: "🛡️" }));

// Leather / Wizard
register(item("leather_gloves", "Leather gloves", "A pair of thin leather gloves.", "COMMON", 6, { slot: "GLOVES", defenceBonus: 2, defenceMelee: 2, levelRequirement: 1, iconEmoji: "🧤" }));
register(item("leather_boots", "Leather boots", "A pair of comfortable leather boots.", "COMMON", 6, { slot: "BOOTS", defenceBonus: 1, defenceMelee: 1, levelRequirement: 1, iconEmoji: "👢" }));
register(item("leather_cowl", "Leather cowl", "A snug leather hood.", "COMMON", 24, { slot: "HEAD", defenceBonus: 3, defenceMelee: 3, defenceRanged: 3, levelRequirement: 1, iconEmoji: "🪖" }));
register(item("leather_body", "Leather body", "A sturdy leather torso piece.", "COMMON", 52, { slot: "BODY", defenceBonus: 8, defenceMelee: 8, defenceRanged: 8, levelRequirement: 1, iconEmoji: "🥋" }));
register(item("leather_chaps", "Leather chaps", "A pair of flexible leather leggings.", "COMMON", 40, { slot: "LEGS", defenceBonus: 4, defenceMelee: 4, defenceRanged: 4, levelRequirement: 1, iconEmoji: "👖" }));
register(item("wizard_hat", "Wizard hat", "A pointy blue wizard hat.", "COMMON", 15, { slot: "HEAD", attackMagic: 2, defenceMagic: 2, iconEmoji: "🧙" }));
register(item("wizard_robe_top", "Wizard robe top", "A blue wizard robe top.", "COMMON", 50, { slot: "BODY", attackMagic: 6, defenceMagic: 6, iconEmoji: "🧥" }));
register(item("wizard_robe_bottom", "Wizard robe skirt", "A blue wizard robe skirt.", "COMMON", 40, { slot: "LEGS", attackMagic: 4, defenceMagic: 4, iconEmoji: "👗" }));

// Arrows
register(item("bronze_arrow", "Bronze arrow", "Arrows with bronze tips.", "COMMON", 3, { isStackable: true, slot: "AMMO", rangedStrengthBonus: 7, levelRequirement: 1, iconEmoji: "🎯" }));
register(item("iron_arrow", "Iron arrow", "Arrows with iron tips.", "COMMON", 8, { isStackable: true, slot: "AMMO", rangedStrengthBonus: 10, levelRequirement: 1, iconEmoji: "🎯" }));

// Special
register(item("clue_scroll", "Clue Scroll (Elite)", "An elite clue scroll!", "LEGENDARY", 2500000, { iconEmoji: "📜" }));
register(item("eldorath_mystery_box", "Eldorath Mystery Box", "A custom mythic mystery box!", "LEGENDARY", 25000000, { isMysteryBox: true, iconEmoji: "🎁" }));
register(item("casket_50m", "50M GP Casket", "A heavy ornate casket filled with gold.", "LEGENDARY", 50000000, { isConsumable: true, iconEmoji: "📦" }));
register(item("dark_relic", "Dark Relic", "Grants 500k XP in all skills!", "MYTHIC", 40000000, { isConsumable: true, iconEmoji: "🔮" }));

export function getItem(id: string): ItemDefinition {
  return ITEMS[id] ?? { id, name: id, examine: "Unknown item.", tier: "COMMON", value: 0, iconEmoji: "❓" };
}

export const TIER_COLORS: Record<ItemTier, string> = {
  COMMON: "#9E9E9E",
  UNCOMMON: "#4CAF50",
  RARE: "#2196F3",
  LEGENDARY: "#FF9800",
  MYTHIC: "#E040FB",
};
