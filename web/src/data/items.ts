import type { ItemDefinition, ItemTier } from "../types";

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

// Runes
register(item("air_rune", "Air rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "💨" }));
register(item("mind_rune", "Thought rune", "A rune resonating with mental focus.", "COMMON", 3, { isStackable: true, iconEmoji: "🧠" }));
register(item("water_rune", "Water rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "💧" }));
register(item("earth_rune", "Earth rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "🪨" }));
register(item("fire_rune", "Fire rune", "One of the 4 basic elemental Runes.", "COMMON", 4, { isStackable: true, iconEmoji: "🔥" }));
register(item("chaos_rune", "Vortex rune", "A rune humming with untamed entropy.", "UNCOMMON", 100, { isStackable: true, iconEmoji: "🌀" }));
register(item("nature_rune", "Wild rune", "A rune infused with organic vitality.", "UNCOMMON", 180, { isStackable: true, iconEmoji: "🌿" }));
register(item("law_rune", "Aegis rune", "A rune bound by binding celestial order.", "UNCOMMON", 200, { isStackable: true, iconEmoji: "⚖️" }));
register(item("death_rune", "Nether rune", "A heavy rune crackling with necrotic void.", "UNCOMMON", 240, { isStackable: true, iconEmoji: "💀" }));
register(item("blood_rune", "Crimson rune", "A pulsing rune soaked in vital essence.", "RARE", 450, { isStackable: true, iconEmoji: "🩸" }));

// Bones & Drops
register(item("bones", "Bones", "Bones are for burying.", "COMMON", 10, { prayerXp: 4.5, iconEmoji: "🦴" }));
register(item("big_bones", "Heavy Chapel Bones", "Heavy bones the chapel will lay to rest with prayer.", "COMMON", 120, { prayerXp: 15.0, iconEmoji: "🦴" }));
register(item("bat_bones", "Bat bones", "Bones from a bat.", "COMMON", 35, { prayerXp: 5.3, iconEmoji: "🦴" }));
register(item("dragon_bones", "Dragon bones", "Bones of a fearsome dragon.", "RARE", 2500, { prayerXp: 72.0, iconEmoji: "🦴" }));
register(item("green_dragonhide", "Cinderhide", "Tough, fire-resistant dragon scales.", "UNCOMMON", 1500, { iconEmoji: "🐉" }));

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
register(item("burnt_meat", "Burnt Meat", "Some burnt meat.", "COMMON", 0, { iconEmoji: "🍖" }));
register(item("burnt_fish", "Burnt Fish", "Some burnt fish.", "COMMON", 0, { iconEmoji: "🐟" }));

// Potions
register(item("prayer_potion_4", "Prayer potion(4)", "Restores prayer points.", "UNCOMMON", 8000, { isConsumable: true, prayerRestore: 30, iconEmoji: "🧪" }));
register(item("super_combat_potion", "Super Battle Potion (4)", "Boosts combat stats.", "RARE", 24000, { isConsumable: true, boostStat: "COMBAT", iconEmoji: "⚗️" }));

// Materials & Quest Ingredients
register(item("feathers", "Feather", "Stackable feathers for fly fishing.", "COMMON", 5, { isStackable: true, iconEmoji: "🪶" }));
register(item("cowhide", "Cowhide", "The hide of a cow.", "COMMON", 150, { iconEmoji: "📜" }));
register(item("leather", "Leather", "Tanned leather hide.", "COMMON", 20, { iconEmoji: "📜" }));
register(item("logs", "Logs", "A bundle of standard logs.", "COMMON", 10, { iconEmoji: "🪵" }));
register(item("oak_logs", "Oak Logs", "Logs cut from an oak tree.", "COMMON", 40, { iconEmoji: "🪵" }));
register(item("willow_logs", "Willow Logs", "Logs cut from a willow tree.", "COMMON", 80, { iconEmoji: "🪵" }));
register(item("yew_logs", "Yew Logs", "Dense yew timber, prized by fletchers.", "UNCOMMON", 350, { iconEmoji: "🪵" }));
register(item("copper_ore", "Copper Ore", "A chunk of unrefined copper ore.", "COMMON", 15, { iconEmoji: "🪨" }));
register(item("tin_ore", "Tin Ore", "A chunk of unrefined tin ore.", "COMMON", 15, { iconEmoji: "🪨" }));
register(item("iron_ore", "Iron Ore", "A chunk of unrefined iron ore.", "COMMON", 45, { iconEmoji: "🪨" }));
register(item("coal_ore", "Coal", "A lump of coal.", "COMMON", 120, { iconEmoji: "🪨" }));
register(item("bronze_bar", "Bronze bar", "A bar of smelted bronze.", "COMMON", 30, { iconEmoji: "🥉" }));
register(item("iron_bar", "Iron bar", "A bar of smelted iron.", "COMMON", 80, { iconEmoji: "⚪" }));
register(item("steel_bar", "Steel bar", "A bar of smelted steel.", "COMMON", 250, { iconEmoji: "🔩" }));
register(item("tinderbox", "Tinderbox", "Used to light fires.", "COMMON", 50, { iconEmoji: "🔥" }));
register(item("hammer", "Hammer", "A hammer for smithing.", "COMMON", 10, { iconEmoji: "🔨" }));
register(item("knife", "Knife", "A sharp knife for fletching.", "COMMON", 10, { iconEmoji: "🔪" }));
register(item("bucket", "Bucket", "An empty wooden bucket for collecting milk.", "COMMON", 10, { iconEmoji: "🪣" }));
register(item("pot", "Pot", "An empty ceramic pot for collecting flour.", "COMMON", 10, { iconEmoji: "🏺" }));

// Quest Items
register(item("top_quality_flour", "Stone-milled Hearth Flour", "Flour sifted for Bram's ember loaves and the hearth-lantern.", "UNCOMMON", 100, { iconEmoji: "🌾" }));
register(item("super_fresh_egg", "Warm Roost Egg", "Still warm from the roost; Bram swears ember loaves rise better with one.", "UNCOMMON", 100, { iconEmoji: "🥚" }));
register(item("fresh_milk", "Pail of Morning Milk", "A pail drawn from the pasture cow at first light.", "UNCOMMON", 100, { iconEmoji: "🥛" }));
register(item("ghostspeak_amulet", "Warden's Listening Charm", "Lets the wearer hear a warden's oath-words, however faint.", "RARE", 5000, { slot: "AMULET", prayerBonus: 2, iconEmoji: "🧿" }));
register(item("golden_skull", "Sella's Oath Medallion", "The medallion Sella must present to be relieved of her watch.", "RARE", 15000, { iconEmoji: "🏅" }));
register(item("draconic_visage", "Cindercrest Visage", "A legendary dragon skeletal faceplate.", "LEGENDARY", 25000000, { iconEmoji: "🐲" }));

// Tools
register(item("bronze_axe", "Bronze axe", "A basic woodcutting axe. +5% chance of a bonus log per chop.", "COMMON", 100, { slot: "WEAPON", attackBonus: 3, strengthBonus: 3, levelRequirement: 1, iconEmoji: "🪓" }));
register(item("iron_axe", "Iron axe", "An iron woodcutting axe. +10% chance of a bonus log per chop.", "COMMON", 500, { slot: "WEAPON", attackBonus: 5, strengthBonus: 4, levelRequirement: 1, iconEmoji: "🪓" }));
register(item("steel_axe", "Steel axe", "A steel woodcutting axe.", "COMMON", 1200, { slot: "WEAPON", attackBonus: 9, strengthBonus: 7, levelRequirement: 5, skillRequirement: "Attack", iconEmoji: "🪓" }));
register(item("bronze_pickaxe", "Bronze pickaxe", "A basic mining pickaxe. +5% chance of a bonus ore per gather.", "COMMON", 100, { slot: "WEAPON", attackBonus: 2, strengthBonus: 2, levelRequirement: 1, iconEmoji: "⛏️" }));
register(item("iron_pickaxe", "Iron pickaxe", "An iron mining pickaxe. +10% chance of a bonus ore per gather.", "COMMON", 500, { slot: "WEAPON", attackBonus: 4, strengthBonus: 3, levelRequirement: 1, iconEmoji: "⛏️" }));
register(item("steel_pickaxe", "Steel pickaxe", "A steel mining pickaxe.", "COMMON", 1200, { slot: "WEAPON", attackBonus: 8, strengthBonus: 6, levelRequirement: 5, skillRequirement: "Attack", iconEmoji: "⛏️" }));
register(item("small_fishing_net", "Small Fishing Net", "A small net for catching shrimps.", "COMMON", 100, { iconEmoji: "🕸️" }));
register(item("fly_fishing_rod", "Fly Fishing Rod", "A fishing rod for fly fishing.", "COMMON", 500, { iconEmoji: "🎣" }));

// Weapons - Bronze & Iron
register(item("bronze_dagger", "Bronze dagger", "A short bronze dagger.", "COMMON", 10, { slot: "WEAPON", attackBonus: 4, attackStab: 4, attackSlash: 2, strengthBonus: 3, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("bronze_sword", "Bronze sword", "A razor sharp bronze sword.", "COMMON", 26, { slot: "WEAPON", attackBonus: 6, attackStab: 5, attackSlash: 6, strengthBonus: 5, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("bronze_scimitar", "Bronze scimitar", "A vicious curved bronze sword.", "COMMON", 32, { slot: "WEAPON", attackBonus: 7, attackSlash: 7, attackStab: 1, strengthBonus: 6, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("iron_scimitar", "Iron scimitar", "A vicious curved iron sword. T2 Iron gear needs Combat 15.", "COMMON", 112, { slot: "WEAPON", attackBonus: 10, attackSlash: 10, attackStab: 2, strengthBonus: 9, attackSpeedTicks: 4, levelRequirement: 15, skillRequirement: "Attack", iconEmoji: "⚔️" }));
register(item("steel_scimitar", "Steel scimitar", "A vicious curved steel sword.", "COMMON", 400, { slot: "WEAPON", attackBonus: 15, attackSlash: 15, attackStab: 3, strengthBonus: 14, attackSpeedTicks: 4, levelRequirement: 5, skillRequirement: "Attack", iconEmoji: "⚔️" }));
register(item("iron_dagger", "Iron dagger", "A short iron dagger.", "COMMON", 35, { slot: "WEAPON", attackBonus: 7, attackStab: 7, attackSlash: 3, strengthBonus: 5, attackSpeedTicks: 4, levelRequirement: 1, skillRequirement: "Attack", iconEmoji: "🗡️" }));
register(item("shortbow", "Shortbow", "A short wooden bow.", "COMMON", 50, { slot: "WEAPON", levelRequirement: 1, skillRequirement: "Ranged", attackRanged: 8, attackSpeedTicks: 4, iconEmoji: "🏹" }));
register(item("magic_shortbow", "Magic Shortbow", "Carved from mystical magic wood.", "UNCOMMON", 3500, { slot: "WEAPON", levelRequirement: 20, skillRequirement: "Ranged", attackRanged: 35, rangedStrengthBonus: 20, attackSpeedTicks: 3, specialAttackCost: 55, specialAttackName: "Snap Shot", specialAttackDescription: "Fires two swift arrows in a single tick!", iconEmoji: "🏹" }));
register(item("staff_basic", "Staff", "A basic wooden staff.", "COMMON", 15, { slot: "WEAPON", attackMagic: 4, attackSpeedTicks: 5, iconEmoji: "🦯" }));

// High-tier weapons with Special Attacks
register(item("granite_maul", "Granite Maul", "A hefty two-handed warhammer carved from solid granite.", "RARE", 75000, { slot: "WEAPON", attackCrush: 55, strengthBonus: 58, attackSpeedTicks: 5, specialAttackCost: 50, specialAttackName: "Quick Smash", specialAttackDescription: "Instantly delivers a crushing blow with +10% strength!", iconEmoji: "🔨" }));
register(item("dragon_scimitar", "Cinderwyrm Scimitar", "A scimitar quenched in Cindervale's caldera springs.", "RARE", 100000, { slot: "WEAPON", attackSlash: 45, attackStab: 8, strengthBonus: 44, attackSpeedTicks: 4, specialAttackCost: 55, specialAttackName: "Sever", specialAttackDescription: "Strikes with +25% accuracy and pierces through enemy defenses!", iconEmoji: "🗡️" }));
register(item("dragon_dagger_p", "Venomfang Dagger (p++)", "A deadly poisoned dragon dagger.", "UNCOMMON", 120000, { slot: "WEAPON", attackStab: 40, attackSlash: 25, strengthBonus: 40, attackSpeedTicks: 4, specialAttackCost: 25, specialAttackName: "Puncture", specialAttackDescription: "Attacks twice rapidly with +15% accuracy and +15% max damage!", iconEmoji: "🗡️" }));
register(item("abyssal_whip_blood", "Umbral Spine Whip", "A barbed spine whip pulsing with umbral fury.", "RARE", 3500000, { slot: "WEAPON", attackSlash: 88, strengthBonus: 84, attackSpeedTicks: 4, specialAttackCost: 50, specialAttackName: "Energy Drain", specialAttackDescription: "Attacks with +25% accuracy and restores player run energy!", iconEmoji: "🪢" }));
register(item("armadyl_godsword", "Stormcaller Godblade", "A heavy holy two-handed blade.", "LEGENDARY", 25000000, { slot: "WEAPON", attackSlash: 132, attackCrush: 80, strengthBonus: 132, prayerBonus: 8, attackSpeedTicks: 6, specialAttackCost: 50, specialAttackName: "The Judgement", specialAttackDescription: "Unleashes holy wrath with +25% accuracy and +37.5% maximum damage!", iconEmoji: "⚡" }));
register(item("ancient_godsword", "Voidforged Godblade", "A terrifying blade dedicated to the Nameless Dark.", "LEGENDARY", 45000000, { slot: "WEAPON", attackSlash: 132, attackCrush: 80, strengthBonus: 136, prayerBonus: 8, attackSpeedTicks: 6, specialAttackCost: 50, specialAttackName: "Blood Sacrifice", specialAttackDescription: "Strikes for immense damage and siphons health back to the wielder!", iconEmoji: "⚔️" }));

// Shields & emberward gear
// The anti_dragon_shield is registered once, with the quest values, further
// down: the old duplicate here silently replaced them.

// Armor - Bronze & Iron & Steel
register(item("bronze_full_helm", "Bronze full helm", "A full bronze helmet.", "COMMON", 44, { slot: "HEAD", defenceBonus: 5, defenceMelee: 5, levelRequirement: 1, iconEmoji: "🪖" }));
register(item("bronze_platebody", "Bronze platebody", "Provides good protection.", "COMMON", 160, { slot: "BODY", defenceBonus: 15, defenceMelee: 15, levelRequirement: 1, iconEmoji: "🛡️" }));
register(item("bronze_platelegs", "Bronze platelegs", "These look pretty protective.", "COMMON", 80, { slot: "LEGS", defenceBonus: 8, defenceMelee: 8, levelRequirement: 1, iconEmoji: "👖" }));
register(item("bronze_kiteshield", "Bronze kiteshield", "A large bronze shield.", "COMMON", 68, { slot: "SHIELD", defenceBonus: 6, defenceMelee: 6, levelRequirement: 1, iconEmoji: "🛡️" }));
register(item("iron_full_helm", "Iron full helm", "A full iron helmet.", "COMMON", 150, { slot: "HEAD", defenceBonus: 7, defenceMelee: 7, levelRequirement: 1, iconEmoji: "🪖" }));
register(item("iron_platebody", "Iron platebody", "Provides good protection. T2 Iron gear needs Defence 15.", "COMMON", 560, { slot: "BODY", defenceBonus: 21, defenceMelee: 21, levelRequirement: 15, iconEmoji: "🛡️" }));
register(item("iron_platelegs", "Iron platelegs", "These look pretty protective. T2 Iron gear needs Defence 15.", "COMMON", 280, { slot: "LEGS", defenceBonus: 11, defenceMelee: 11, levelRequirement: 15, iconEmoji: "👖" }));
register(item("iron_kiteshield", "Iron kiteshield", "A large iron shield.", "COMMON", 238, { slot: "SHIELD", defenceBonus: 9, defenceMelee: 9, levelRequirement: 1, iconEmoji: "🛡️" }));
register(item("steel_full_helm", "Steel full helm", "A full steel helmet.", "COMMON", 480, { slot: "HEAD", defenceBonus: 11, defenceMelee: 11, levelRequirement: 5, iconEmoji: "🪖" }));
register(item("steel_platebody", "Steel platebody", "Provides excellent protection.", "COMMON", 1400, { slot: "BODY", defenceBonus: 32, defenceMelee: 32, levelRequirement: 5, iconEmoji: "🛡️" }));
register(item("steel_platelegs", "Steel platelegs", "These look pretty protective.", "COMMON", 800, { slot: "LEGS", defenceBonus: 18, defenceMelee: 18, levelRequirement: 5, iconEmoji: "👖" }));
register(item("steel_kiteshield", "Steel kiteshield", "A large steel shield.", "COMMON", 650, { slot: "SHIELD", defenceBonus: 15, defenceMelee: 15, levelRequirement: 5, iconEmoji: "🛡️" }));

// Cindersteel Armor
register(item("dragon_full_helm", "Cindersteel Full Helm", "A magnificent helmet forged from volatile magma metal.", "RARE", 250000, { slot: "HEAD", defenceBonus: 25, defenceMelee: 25, defenceRanged: 22, levelRequirement: 25, skillRequirement: "Defence", iconEmoji: "🪖" }));
register(item("dragon_platebody", "Cindersteel Platebody", "A prestigious suit of crimson Cindersteel armor.", "RARE", 750000, { slot: "BODY", defenceBonus: 65, defenceMelee: 65, defenceRanged: 58, levelRequirement: 25, skillRequirement: "Defence", iconEmoji: "🛡️" }));
register(item("dragon_platelegs", "Cindersteel Platelegs", "Reinforced Cindersteel greaves.", "RARE", 400000, { slot: "LEGS", defenceBonus: 40, defenceMelee: 40, defenceRanged: 35, levelRequirement: 25, skillRequirement: "Defence", iconEmoji: "👖" }));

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

// Farming Seeds & Tools
register(item("rake", "Rake", "Used to clear weeds from farming patches.", "COMMON", 15, { iconEmoji: "🧹" }));
register(item("seed_dibber", "Seed Dibber", "Used to plant seeds in patch soil.", "COMMON", 15, { iconEmoji: "🌱" }));
register(item("watering_can", "Watering Can", "Contains water for nourishing crops.", "COMMON", 25, { iconEmoji: "🚿" }));
register(item("ranarr_seed", "Mistleaf Seed", "Plant in a herb patch to grow Mistleaf.", "UNCOMMON", 25000, { isSeed: true, levelRequirement: 32, farmingXp: 30.5, iconEmoji: "🌱" }));
register(item("toadflax_seed", "Fenlily Seed", "Plant in a herb patch to grow Fenlily.", "UNCOMMON", 8000, { isSeed: true, levelRequirement: 38, farmingXp: 40.0, iconEmoji: "🌱" }));
register(item("torstol_seed", "Emberroot Seed", "Plant in a herb patch to grow legendary Emberroot.", "RARE", 75000, { isSeed: true, levelRequirement: 85, farmingXp: 199.5, iconEmoji: "🌱" }));
register(item("magic_seed", "Magic Tree Seed", "Plant in a tree patch to cultivate a mystical Magic Tree.", "RARE", 120000, { isSeed: true, levelRequirement: 75, farmingXp: 500.0, iconEmoji: "🌰" }));

// Herbs (Grimy & Clean)
register(item("grimy_ranarr", "Grimy Mistleaf", "A grimy herb. Clean to reveal Mistleaf.", "UNCOMMON", 8500, { isHerb: true, herbalismXp: 7.5, levelRequirement: 32, iconEmoji: "🌿" }));
register(item("clean_ranarr", "Clean Mistleaf", "A freshly cleaned potent medicinal herb.", "UNCOMMON", 9200, { isHerb: true, levelRequirement: 32, iconEmoji: "🍃" }));
register(item("grimy_toadflax", "Grimy Fenlily", "A grimy herb. Clean to reveal Fenlily.", "UNCOMMON", 3200, { isHerb: true, herbalismXp: 8.0, levelRequirement: 38, iconEmoji: "🌿" }));
register(item("clean_toadflax", "Clean Fenlily", "A freshly cleaned soothing herb.", "UNCOMMON", 3800, { isHerb: true, levelRequirement: 38, iconEmoji: "🍃" }));
register(item("grimy_torstol", "Grimy Emberroot", "A grimy legendary herb. Clean to reveal Emberroot.", "RARE", 35000, { isHerb: true, herbalismXp: 15.0, levelRequirement: 85, iconEmoji: "🌿" }));
register(item("clean_torstol", "Clean Emberroot", "The purest and rarest of all known herbs.", "RARE", 40000, { isHerb: true, levelRequirement: 85, iconEmoji: "🍃" }));

// Herblore Secondaries & Materials
register(item("vial_of_water", "Vial of Water", "A glass vial filled with crystal clear water.", "COMMON", 10, { isStackable: true, iconEmoji: "🧪" }));
register(item("eye_of_newt", "Eye of Newt", "A popular potion secondary ingredient.", "COMMON", 15, { isStackable: true, iconEmoji: "👁️" }));
register(item("limpwurt_root", "Limpwurt Root", "A strong root used in strength potions.", "COMMON", 150, { isStackable: true, iconEmoji: "🥕" }));
register(item("crushed_nest", "Crushed Bird Nest", "Finely crushed bird nest powder for brews.", "UNCOMMON", 2500, { isStackable: true, iconEmoji: "🪺" }));
register(item("magic_logs", "Magic Logs", "Logs infused with pulsating arcane energy.", "RARE", 1500, { iconEmoji: "🪵" }));

// Extended Potions
register(item("super_attack_potion", "Super Attack (4)", "Boosts Attack by +5 above your current level!", "UNCOMMON", 6000, { isConsumable: true, boostStat: "ATTACK", iconEmoji: "🧪" }));
register(item("super_strength_potion", "Super Strength (4)", "Boosts Strength by +5 above your current level!", "UNCOMMON", 7500, { isConsumable: true, boostStat: "STRENGTH", iconEmoji: "🧪" }));
register(item("saradomin_brew_4", "Lantern Draught (4)", "Restores +16 HP and fortifies Defence by +20%!", "RARE", 18000, { isConsumable: true, healAmount: 16, boostStat: "DEFENCE", iconEmoji: "🍵" }));
register(item("dawnlight_brew_4", "Dawnlight Brew (4)", "Raid supply brew. Restores +16 HP.", "RARE", 18000, { isConsumable: true, healAmount: 16, iconEmoji: "🍵" }));

// Slayer Items
register(item("slayer_gem", "Slayer Gem", "Use to check your active Slayer bounty. Not consumed.", "COMMON", 100, { isConsumable: true, iconEmoji: "💎" }));
register(item("slayer_ring", "Slayer Ring", "Use once to teleport to Brindle, near Beastwarden Vannor.", "RARE", 25000, { isConsumable: true, iconEmoji: "💍" }));
register(item("herb_sack", "Herb Sack", "Stores up to 400 grimy herbs safely.", "RARE", 500000, { iconEmoji: "🎒" }));
register(item("slayer_helmet", "Hunter's Helm", "Grants +15% damage bonus against assigned Slayer targets!", "RARE", 1250000, { slot: "HEAD", defenceBonus: 30, defenceMelee: 30, defenceRanged: 30, defenceMagic: 30, levelRequirement: 20, skillRequirement: "Defence", iconEmoji: "🪖" }));

// Emberkin Minigame & Ember Shard Shop
register(item("tokkul", "Ember Shard", "The volcanic obsidian currency of the Emberkin.", "RARE", 10, { isStackable: true, iconEmoji: "🌋" }));
register(item("fire_cape", "Cinderlord's Mantle", "The legendary mantle of victory from Cinderlord Vharos in the Ember Caves!", "MYTHIC", 50000000, { slot: "CAPE", strengthBonus: 4, defenceBonus: 11, defenceMelee: 11, defenceRanged: 11, defenceMagic: 11, prayerBonus: 2, iconEmoji: "🔥" }));
register(item("obsidian_cape", "Obsidian Cape", "A thick cape forged from molten volcanic glass.", "RARE", 120000, { slot: "CAPE", defenceBonus: 9, defenceMelee: 9, defenceRanged: 9, defenceMagic: 9, prayerBonus: 1, iconEmoji: "🧣" }));
register(item("obsidian_shield", "Emberglass Shield", "An obsidian kiteshield providing great defense and +5 strength.", "RARE", 450000, { slot: "SHIELD", defenceBonus: 42, defenceMelee: 42, strengthBonus: 5, iconEmoji: "🛡️" }));
register(item("tzhaar_ket_om", "Emberkin Maul (Obsidian)", "A massive volcanic hammer capable of devastating crushed hits!", "RARE", 650000, { slot: "WEAPON", attackCrush: 85, strengthBonus: 85, attackSpeedTicks: 5, levelRequirement: 30, skillRequirement: "Strength", iconEmoji: "🔨" }));

// Pets
register(item("pet_baby_dragon", "Pet Baby Dragon", "A tiny green dragon companion following your footsteps! (Click to summon/dismiss)", "MYTHIC", 10000000, { isPet: true, isConsumable: true, iconEmoji: "🐲" }));
register(item("pet_tztok_jad", "Pet Cinderlord", "A miniature lava-spewing cinderlord following you! (Click to summon/dismiss)", "MYTHIC", 50000000, { isPet: true, isConsumable: true, iconEmoji: "🌋" }));
register(item("pet_skeleton", "Pet Tiny Skeleton", "A cute animated miniature skeleton! (Click to summon/dismiss)", "MYTHIC", 5000000, { isPet: true, isConsumable: true, iconEmoji: "💀" }));
register(item("pet_goblin", "Pet Mini Grimjaw", "A baby goblin warlord cheering you on! (Click to summon/dismiss)", "MYTHIC", 2500000, { isPet: true, isConsumable: true, iconEmoji: "👺" }));
register(item("pet_olmlet", "Pet Ulmlet", "A mythical tiny baby Ulm from the Chambers of the Deep! (Click to summon/dismiss)", "MYTHIC", 100000000, { isPet: true, isConsumable: true, iconEmoji: "🐉" }));
register(item("pet_chaos_elemental", "Pet Rift Wisp", "A floating orb of pure chaotic energy! (Click to summon/dismiss)", "MYTHIC", 40000000, { isPet: true, isConsumable: true, iconEmoji: "🌌" }));
register(item("pet_venenatis", "Pet Venomara Spiderling", "A deadly poisonous baby spider! (Click to summon/dismiss)", "MYTHIC", 45000000, { isPet: true, isConsumable: true, iconEmoji: "🕷️" }));
register(item("pet_callisto", "Pet Ursalor Cub", "A ferocious miniature bear cub! (Click to summon/dismiss)", "MYTHIC", 45000000, { isPet: true, isConsumable: true, iconEmoji: "🐻" }));

// === Construction & Housing Materials ===
register(item("saw", "Saw", "Essential tool for cutting wood planks for construction.", "COMMON", 25, { iconEmoji: "🪚" }));
register(item("steel_nails", "Steel Nails", "Sturdy nails used to fasten furniture in player houses.", "COMMON", 5, { isStackable: true, iconEmoji: "📌" }));
register(item("plank_wood", "Wooden Plank", "Standard timber plank for basic housing furniture.", "COMMON", 100, { isStackable: true, iconEmoji: "🪵" }));
register(item("plank_oak", "Oak Plank", "Polished oak plank for crafting parlour chairs and workshop tables.", "UNCOMMON", 350, { isStackable: true, iconEmoji: "🪑" }));
register(item("plank_teak", "Teak Plank", "Hardwood teak plank for portal frames and chapel altars.", "RARE", 950, { isStackable: true, iconEmoji: "🪵" }));
register(item("plank_mahogany", "Mahogany Plank", "Exotic mahogany timber for gilded altars and luxury furniture.", "LEGENDARY", 2200, { isStackable: true, iconEmoji: "🚪" }));
register(item("bolt_of_cloth", "Bolt of Cloth", "Woven fabric for comfortable chairs and canopy beds.", "COMMON", 250, { isStackable: true, iconEmoji: "🧵" }));
register(item("marble_block", "Marble Block", "Solid white marble for grand portal teleports and statue pedestals.", "LEGENDARY", 50000, { iconEmoji: "🏛️" }));
register(item("gold_leaf", "Gold Leaf", "Pure hammered gold sheet for gilding sacred chapel altars.", "LEGENDARY", 130000, { iconEmoji: "✨" }));
register(item("house_teleport_tab", "House Teleport Tablet", "Instantly teleports you directly to your Player-Owned House.", "UNCOMMON", 800, { isConsumable: true, isStackable: true, iconEmoji: "🏠" }));

// === Treasure Trails: Clues, Caskets, & Rewards ===
register(item("clue_scroll_easy", "Clue Scroll (Easy)", "An easy-tier treasure trail scroll. Read to reveal your riddle!", "UNCOMMON", 500, { isConsumable: true, iconEmoji: "📜" }));
register(item("clue_scroll_medium", "Clue Scroll (Medium)", "A medium-tier treasure trail scroll. Follow the hints!", "RARE", 2500, { isConsumable: true, iconEmoji: "📜" }));
register(item("clue_scroll_hard", "Clue Scroll (Hard)", "A challenging treasure trail clue scroll with crypts & bosses.", "LEGENDARY", 15000, { isConsumable: true, iconEmoji: "📜" }));
register(item("clue_scroll_master", "Clue Scroll (Master)", "A masterwork cryptic clue requiring elite mastery!", "MYTHIC", 100000, { isConsumable: true, iconEmoji: "📜" }));

register(item("reward_casket_easy", "Reward Casket (Easy)", "Printed odds: Steel scimitar, Iron full helm, Prayer potion(4) or Shark, plus Air runes and coins.", "UNCOMMON", 10000, { isConsumable: true, iconEmoji: "🧰" }));
register(item("reward_casket_medium", "Reward Casket (Medium)", "Printed odds: Graceful Gloves, Steel platebody, Prayer potion(4) or Shark, plus Wild runes and coins.", "RARE", 75000, { isConsumable: true, iconEmoji: "🧰" }));
register(item("reward_casket_hard", "Reward Casket (Hard)", "Printed odds: Cinderwyrm Scimitar, Cindersteel Platelegs, Trimmed Rune Platebody or Prayer potion(4), plus Nether runes and coins.", "LEGENDARY", 500000, { isConsumable: true, iconEmoji: "💎" }));
register(item("reward_casket_master", "Reward Casket (Master)", "Printed odds: Wyrmstring Bow, Primordial Maul, Archaic Robe Top, Archaic Robe Bottom or Cinderwyrm Scimitar, plus Crimson runes and coins.", "MYTHIC", 5000000, { isConsumable: true, iconEmoji: "👑" }));

// Clue Unique Rewards
register(item("ranger_boots", "Trailstrider Boots", "The most coveted ranged footwear, granting +8 Ranged attack!", "LEGENDARY", 35000000, { slot: "BOOTS", attackRanged: 8, defenceRanged: 2, iconEmoji: "🥾" }));
register(item("saradomin_rune_plate", "Dawnward Rune Platebody", "A holy blue-trimmed Rune Platebody blessed by the Dawnward order.", "RARE", 180000, { slot: "BODY", defenceBonus: 82, defenceMelee: 82, prayerBonus: 1, levelRequirement: 40, iconEmoji: "🛡️" }));
register(item("guthix_rune_plate", "Verdant Rune Platebody", "A balanced green-trimmed Rune Platebody blessed by the Verdant Circle.", "RARE", 180000, { slot: "BODY", defenceBonus: 82, defenceMelee: 82, prayerBonus: 1, levelRequirement: 40, iconEmoji: "🛡️" }));
register(item("zamorak_rune_plate", "Ember Rune Platebody", "A fiery crimson-trimmed Rune Platebody blessed by the Ember Pact.", "RARE", 180000, { slot: "BODY", defenceBonus: 82, defenceMelee: 82, prayerBonus: 1, levelRequirement: 40, iconEmoji: "🛡️" }));

register(item("third_age_platebody", "Relic Platebody", "Ancient ceremonial relic platebody of immense prestige.", "MYTHIC", 150000000, { slot: "BODY", defenceBonus: 95, defenceMelee: 95, defenceRanged: 90, prayerBonus: 3, levelRequirement: 65, iconEmoji: "🥋" }));
register(item("third_age_platelegs", "Relic Platelegs", "Ancient ceremonial relic platelegs offering superior defense.", "MYTHIC", 120000000, { slot: "LEGS", defenceBonus: 72, defenceMelee: 72, defenceRanged: 68, prayerBonus: 2, levelRequirement: 65, iconEmoji: "👖" }));
register(item("third_age_full_helmet", "Relic Full Helmet", "Ancient warrior's pristine visor helmet.", "MYTHIC", 90000000, { slot: "HEAD", defenceBonus: 40, defenceMelee: 40, prayerBonus: 2, levelRequirement: 65, iconEmoji: "🪖" }));
register(item("third_age_bow", "Relic Longbow", "Ancient longbow imbued with lost aerodynamic archery arts (+80 Ranged).", "MYTHIC", 200000000, { slot: "WEAPON", attackRanged: 80, rangedStrengthBonus: 65, attackSpeedTicks: 4, levelRequirement: 65, iconEmoji: "🏹" }));

// === Chambers of the Deep Raid Relics ===
register(item("twisted_bow", "Wyrmstring Bow", "The pinnacle of archery. Its power scales massively against high-magic foes!", "MYTHIC", 1200000000, { slot: "WEAPON", attackRanged: 95, rangedStrengthBonus: 88, attackSpeedTicks: 4, levelRequirement: 75, skillRequirement: "Ranged", iconEmoji: "🏹", specialAttackCost: 50, specialAttackName: "Wyrmstring Volley", specialAttackDescription: "Double strike dealing up to 250% damage against magical foes!" }));
register(item("elder_maul", "Primordial Maul", "A colossal primordial warhammer with crushing blunt force (+135 Crush).", "MYTHIC", 350000000, { slot: "WEAPON", attackCrush: 135, strengthBonus: 147, attackSpeedTicks: 6, levelRequirement: 75, skillRequirement: "Attack", iconEmoji: "🔨", specialAttackCost: 50, specialAttackName: "Sundering Bash", specialAttackDescription: "Crushes enemy defence by 35% and guarantees a heavy hit." }));
register(item("ancestral_hat", "Archaic Hat", "Ancient mage hat (+8 Magic Atk, +2% Magic Dmg).", "MYTHIC", 140000000, { slot: "HEAD", attackMagic: 8, magicDamageBonusPercent: 2, defenceMagic: 8, levelRequirement: 75, iconEmoji: "🧙" }));
register(item("ancestral_robe_top", "Archaic Robe Top", "Pristine mystic robe infused with archaic arcane power (+35 Magic Atk, +4% Magic Dmg).", "MYTHIC", 250000000, { slot: "BODY", attackMagic: 35, magicDamageBonusPercent: 4, defenceMagic: 35, levelRequirement: 75, iconEmoji: "🥋" }));
register(item("ancestral_robe_bottom", "Archaic Robe Bottom", "Ancient mage robe bottoms (+26 Magic Atk, +3% Magic Dmg).", "MYTHIC", 210000000, { slot: "LEGS", attackMagic: 26, magicDamageBonusPercent: 3, defenceMagic: 26, levelRequirement: 75, iconEmoji: "👖" }));
register(item("dexterous_prayer_scroll", "Scroll of Precision", "Teaches the Steady Aim ranged prayer (+20% Ranged Atk & Dmg).", "LEGENDARY", 65000000, { isConsumable: true, iconEmoji: "📜" }));
register(item("arcane_prayer_scroll", "Scroll of Insight", "Teaches the Far Sight magic prayer (+25% Magic Atk & Def).", "LEGENDARY", 25000000, { isConsumable: true, iconEmoji: "📜" }));

// === Agility & Graceful Weight-Reducing Set ===
register(item("mark_of_grace", "Rooftop Token", "Earned from rooftop agility laps. Trade it to Wren for outfits!", "UNCOMMON", 1000, { isStackable: true, iconEmoji: "🌟" }));
register(item("graceful_hood", "Graceful Hood", "Lightweight hood that restores run energy 5% faster.", "RARE", 35000, { slot: "HEAD", defenceBonus: 3, iconEmoji: "🪖" }));
register(item("graceful_top", "Graceful Top", "Lightweight tunic that restores run energy 10% faster.", "RARE", 55000, { slot: "BODY", defenceBonus: 5, iconEmoji: "🥋" }));
register(item("graceful_legs", "Graceful Legs", "Lightweight trousers that restore run energy 10% faster.", "RARE", 50000, { slot: "LEGS", defenceBonus: 4, iconEmoji: "👖" }));
register(item("graceful_gloves", "Graceful Gloves", "Lightweight gloves that restore run energy 5% faster.", "RARE", 30000, { slot: "GLOVES", defenceBonus: 2, iconEmoji: "🧤" }));
register(item("graceful_boots", "Graceful Boots", "Lightweight featherweight boots that restore run energy 5% faster.", "RARE", 35000, { slot: "BOOTS", defenceBonus: 2, iconEmoji: "🥾" }));
register(item("graceful_cape", "Graceful Cape", "Aerodynamic cape that restores run energy 5% faster.", "RARE", 40000, { slot: "CAPE", defenceBonus: 3, iconEmoji: "🧣" }));
register(item("stamina_potion", "Stamina Potion (4)", "Restores 40% Run Energy and reduces energy drain by 70% for 2 minutes.", "RARE", 12000, { isConsumable: true, boostStat: "runEnergy", iconEmoji: "🧪" }));

// === Emberwilds & High-Risk Drops ===
register(item("dragon_pickaxe", "Dragon Pickaxe", "The mightiest mining pickaxe in Eldara (+61 Mining Power).", "LEGENDARY", 18000000, { slot: "WEAPON", attackSlash: 38, attackCrush: 42, strengthBonus: 48, levelRequirement: 60, iconEmoji: "⛏️", specialAttackCost: 100, specialAttackName: "Smash", specialAttackDescription: "Boosts your Mining level by +3 temporarily!" }));
register(item("ring_of_the_gods", "Ring of the Gods", "Imbued with divine essence (+8 Prayer Bonus, +5 Defenses).", "LEGENDARY", 22000000, { slot: "RING", defenceBonus: 5, prayerBonus: 8, iconEmoji: "💍" }));
register(item("saradomin_cape", "Oath Cape (Dawnward)", "Imbued at the Lantern Shrine. Boosts Magic attack by +15!", "LEGENDARY", 2500000, { slot: "CAPE", attackMagic: 15, defenceMagic: 15, prayerBonus: 2, iconEmoji: "🧣" }));
register(item("zamorak_cape", "Oath Cape (Ember)", "Imbued at the Lantern Shrine. Boosts Magic attack by +15!", "LEGENDARY", 2500000, { slot: "CAPE", attackMagic: 15, defenceMagic: 15, prayerBonus: 2, iconEmoji: "🧣" }));
register(item("guthix_cape", "Oath Cape (Verdant)", "Imbued at the Lantern Shrine. Boosts Magic attack by +15!", "LEGENDARY", 2500000, { slot: "CAPE", attackMagic: 15, defenceMagic: 15, prayerBonus: 2, iconEmoji: "🧣" }));
register(item("wilderness_loot_key", "Emberwilds Loot Key", "Contains high-value spoils seized from slain Emberwilds combatants!", "RARE", 150000, { isConsumable: true, iconEmoji: "🗝️" }));
register(item("blood_money", "Blood Money", "The illicit currency of the Emberwilds depths.", "RARE", 50, { isStackable: true, iconEmoji: "🩸" }));
register(item("pet_treat", "Gourmet Pet Treat", "Feed to your follower pet to trigger cheerful trick animations!", "UNCOMMON", 150, { isConsumable: true, isStackable: true, iconEmoji: "🍖" }));

// === Crypt Warden Armours ===
register(item("dharoks_helm", "Mordrek's Helm", "Ancient rusted helmet of Mordrek the Wretched.", "RARE", 250000, { slot: "HEAD", defenceBonus: 45, levelRequirement: 70, skillRequirement: "Defence", iconEmoji: "🪖" }));
register(item("dharoks_platebody", "Mordrek's Platebody", "Crypt platebody of Mordrek. Grants immense damage boost as HP drops when set is worn!", "RARE", 850000, { slot: "BODY", defenceBonus: 92, defenceMelee: 92, levelRequirement: 70, skillRequirement: "Defence", iconEmoji: "🥋" }));
register(item("dharoks_greataxe", "Mordrek's Greataxe", "Colossal rusted waraxe (+105 Strength). Deals devastating low-HP damage hits!", "RARE", 1200000, { slot: "WEAPON", attackSlash: 95, strengthBonus: 105, attackSpeedTicks: 5, levelRequirement: 70, skillRequirement: "Attack", iconEmoji: "🪓", specialAttackCost: 50, specialAttackName: "Wretched Cleave", specialAttackDescription: "Double damage strike scaling with lost HP!" }));

register(item("guthans_helm", "Vashek's Helm", "Ancient horned helm of Vashek the Infested.", "RARE", 250000, { slot: "HEAD", defenceBonus: 45, levelRequirement: 70, skillRequirement: "Defence", iconEmoji: "🪖" }));
register(item("guthans_platebody", "Vashek's Platebody", "Crypt platebody of Vashek.", "RARE", 850000, { slot: "BODY", defenceBonus: 92, defenceMelee: 92, levelRequirement: 70, skillRequirement: "Defence", iconEmoji: "🥋" }));
register(item("guthans_spear", "Vashek's Warspear", "A spear infused with vampiric life drain (+75 Stab, +75 Str). Heals player on hit!", "RARE", 1500000, { slot: "WEAPON", attackStab: 75, strengthBonus: 75, attackSpeedTicks: 4, levelRequirement: 70, skillRequirement: "Attack", iconEmoji: "🗡️" }));

register(item("ahrims_robetop", "Sable's Robetop", "Corrupted mage robe top (+30 Magic Atk, +30 Magic Def).", "RARE", 1100000, { slot: "BODY", attackMagic: 30, defenceMagic: 30, levelRequirement: 70, skillRequirement: "Magic", iconEmoji: "🥋" }));
register(item("karils_leathertop", "Quill's Leathertop", "Corrupted ranger tunic (+30 Ranged Atk, +35 Ranged Def).", "RARE", 1100000, { slot: "BODY", attackRanged: 30, defenceRanged: 35, levelRequirement: 70, skillRequirement: "Ranged", iconEmoji: "🥋" }));

// === God Wars Dungeon (GWD) Relics ===
register(item("bandos_chestplate", "Warband Chestplate", "Mighty platebody forged in war (+15 Str, +98 Def).", "LEGENDARY", 28000000, { slot: "BODY", strengthBonus: 15, defenceBonus: 98, defenceMelee: 98, levelRequirement: 65, iconEmoji: "🥋" }));
register(item("bandos_tassets", "Warband Tassets", "Primordial war tassets (+10 Str, +71 Def).", "LEGENDARY", 24000000, { slot: "LEGS", strengthBonus: 10, defenceBonus: 71, defenceMelee: 71, levelRequirement: 65, iconEmoji: "👖" }));
register(item("armadyl_crossbow", "Skyfeather Crossbow", "Holy avian crossbow firing precision bolts (+100 Ranged Atk).", "LEGENDARY", 32000000, { slot: "WEAPON", attackRanged: 100, rangedStrengthBonus: 70, attackSpeedTicks: 4, levelRequirement: 70, iconEmoji: "🏹", specialAttackCost: 40, specialAttackName: "Avian Eye", specialAttackDescription: "Doubles accuracy and guarantees a critical hit!" }));
register(item("saradomin_sword", "Dawnward Sword", "Holy double-handed broadsword delivering lightning strikes (+82 Atk, +82 Str).", "RARE", 4500000, { slot: "WEAPON", attackSlash: 82, strengthBonus: 82, attackSpeedTicks: 4, levelRequirement: 70, iconEmoji: "⚔️" }));
register(item("zamorakian_spear", "Ember Barbed Spear", "Unholy barbed lance (+85 Atk, +75 Str).", "RARE", 6800000, { slot: "WEAPON", attackStab: 85, strengthBonus: 75, attackSpeedTicks: 4, levelRequirement: 70, iconEmoji: "🔱" }));
register(item("staff_of_the_dead", "Gravecaller Staff", "Unholy necromancer staff (+17 Magic Atk, +15% Magic Dmg).", "LEGENDARY", 14000000, { slot: "WEAPON", attackMagic: 17, magicDamageBonusPercent: 15, attackSpeedTicks: 4, levelRequirement: 75, iconEmoji: "🪄" }));

// === Theatre of Blood (ToB Raid II) Mythics ===
register(item("scythe_of_vitur", "Sanguine Reaper", "Colossal vampyric scythe swinging a wide arc across 3 target squares!", "MYTHIC", 1500000000, { slot: "WEAPON", attackSlash: 110, strengthBonus: 125, attackSpeedTicks: 5, levelRequirement: 80, skillRequirement: "Attack", iconEmoji: "🪓", specialAttackCost: 50, specialAttackName: "Vampyric Harvest", specialAttackDescription: "Sweeping triple-hit slice dealing massive AOE damage!" }));
register(item("ghrazi_rapier", "Bloodglass Rapier", "Lightweight deadly vampyric foil (+94 Stab Atk, +89 Str).", "MYTHIC", 450000000, { slot: "WEAPON", attackStab: 94, strengthBonus: 89, attackSpeedTicks: 4, levelRequirement: 75, iconEmoji: "🗡️" }));
register(item("sanguinesti_staff", "Bloodglass Staff", "Ancient blood staff healing 1/6th of damage dealt to player HP!", "MYTHIC", 380000000, { slot: "WEAPON", attackMagic: 25, magicDamageBonusPercent: 10, attackSpeedTicks: 4, levelRequirement: 75, iconEmoji: "🪄" }));
register(item("avernic_defender", "Obsidian Aegis", "The ultimate off-hand defender (+30 Slash/Stab Atk, +8 Str Bonus).", "MYTHIC", 120000000, { slot: "SHIELD", attackSlash: 30, attackStab: 30, strengthBonus: 8, defenceBonus: 30, levelRequirement: 70, iconEmoji: "🛡️" }));
register(item("pet_lil_zik", "Pet Lil' Thorn", "A cute miniature thorn spider from the sanguine chamber!", "MYTHIC", 200000000, { isPet: true, isConsumable: true, iconEmoji: "🕷️" }));

// === Fletching & Crafting Production Materials ===
register(item("bow_string", "Bowstring", "Spun flax thread for stringing wooden longbows and shortbows.", "COMMON", 100, { isStackable: true, iconEmoji: "🧵" }));
register(item("unstrung_yew_bow", "Unstrung Yew Shortbow", "Carved yew timber ready for bowstringing.", "UNCOMMON", 400, { iconEmoji: "🏹" }));
register(item("yew_shortbow", "Yew Shortbow", "A sturdy high-tier yew shortbow (+48 Ranged Atk).", "UNCOMMON", 1200, { slot: "WEAPON", attackRanged: 48, attackSpeedTicks: 4, levelRequirement: 50, iconEmoji: "🏹" }));
register(item("arrow_shaft", "Arrow Shafts", "Wooden shafts cut for arrowmaking.", "COMMON", 2, { isStackable: true, iconEmoji: "🥢" }));
register(item("feather", "Feather", "Feathers for fletching arrows.", "COMMON", 2, { isStackable: true, iconEmoji: "🪶" }));
register(item("rune_arrowtips", "Rune Arrowtips", "Forged runite heads for arrows.", "RARE", 120, { isStackable: true, iconEmoji: "🗡️" }));
register(item("rune_arrow", "Rune Arrow", "Deadly runite-tipped arrow (+49 Ranged Str).", "RARE", 250, { slot: "AMMO", rangedStrengthBonus: 49, isStackable: true, iconEmoji: "🏹" }));

register(item("dragonstone", "Cut Dragonstone", "Flawless sparkling purple gemstone.", "RARE", 12000, { iconEmoji: "💎" }));
register(item("onyx", "Cut Onyx", "Deep pitch-black volcanic gem of immense latent power.", "LEGENDARY", 3000000, { iconEmoji: "🖤" }));
register(item("amulet_of_glory", "Amulet of Radiance", "Enchanted Dragonstone amulet granting +10 to all attack stats & +3 Prayer!", "LEGENDARY", 45000, { slot: "AMULET", attackSlash: 10, attackCrush: 10, attackStab: 10, attackRanged: 10, attackMagic: 10, prayerBonus: 3, iconEmoji: "📿" }));
register(item("amulet_of_fury", "Amulet of Wrath", "Enchanted Onyx amulet providing supreme defense (+15) and +8 Strength!", "MYTHIC", 3500000, { slot: "AMULET", defenceBonus: 15, strengthBonus: 8, prayerBonus: 5, iconEmoji: "📿" }));

// === Thieving Equipment & Loot ===
register(item("lockpick", "Lockpick", "Essential tool for cracking lockboxes and chest mechanisms.", "COMMON", 150, { isStackable: true, iconEmoji: "🔑" }));
register(item("stolen_silk", "Stolen Silk", "Fine woven silk taken from market stalls.", "UNCOMMON", 120, { isStackable: true, iconEmoji: "🧵" }));
register(item("stolen_gem", "Stolen Ruby Gem", "Uncut ruby taken from market gem stalls.", "RARE", 1500, { isStackable: true, iconEmoji: "💎" }));
register(item("rogue_mask", "Rogue Mask", "Stealth camouflage mask doubling loot from pickpocketing!", "RARE", 25000, { slot: "HEAD", defenceBonus: 2, iconEmoji: "🥷" }));

// Special & Mystery
register(item("clue_scroll", "Clue Scroll (Elite)", "An elite clue scroll!", "LEGENDARY", 2500000, { iconEmoji: "📜" }));
register(item("eldorath_mystery_box", "Eldorath Mystery Box", "A custom mythic mystery box!", "LEGENDARY", 25000000, { isMysteryBox: true, iconEmoji: "🎁" }));

// === Embermaw Quest & Dragonfire Armour ===
register(item("anti_dragon_shield", "Emberward Shield", "A warded shield that turns Embermaw's breath aside.", "RARE", 2500, { slot: "SHIELD", defenceBonus: 18, levelRequirement: 32, iconEmoji: "🛡️" }));
register(item("rune_platebody", "Rune Platebody", "Forged runite chest armor requiring the Embermaw quest (+82 Def).", "RARE", 65000, { slot: "BODY", defenceBonus: 82, levelRequirement: 40, iconEmoji: "🛡️" }));
register(item("map_piece_1", "Sella's Map Piece", "First piece of Bram's ancient Cindervale sea chart.", "UNCOMMON", 500, { iconEmoji: "📜" }));
register(item("map_piece_2", "Corvin's Map Piece", "Second piece of Bram's ancient Cindervale sea chart.", "UNCOMMON", 500, { iconEmoji: "📜" }));
register(item("map_piece_3", "Mira's Map Piece", "Third piece of Bram's ancient Cindervale sea chart.", "UNCOMMON", 500, { iconEmoji: "📜" }));
register(item("crandor_ticket", "Cindervale Ship Pass", "Passage token for Captain Bram's lantern ferry to Cindervale.", "UNCOMMON", 1000, { iconEmoji: "🎟️" }));

// === Farming Guild & Supplies ===
register(item("compost", "Compost", "Organic plant fertilizer increasing crop yields by +25%.", "COMMON", 35, { isStackable: true, iconEmoji: "🟤" }));
register(item("supercompost", "Supercompost", "Rich pine ash compost increasing crop yields by +60% and preventing disease!", "UNCOMMON", 250, { isStackable: true, iconEmoji: "✨" }));
register(item("plant_cure", "Plant Cure", "Medicinal potion spray restoring diseased plants to health.", "COMMON", 40, { isStackable: true, iconEmoji: "🧪" }));
register(item("watermelon_seed", "Watermelon Seed", "Plant in a herb patch to grow watermelons (Level 47 Farming).", "UNCOMMON", 150, { isStackable: true, isSeed: true, levelRequirement: 47, farmingXp: 60, iconEmoji: "🌱" }));
register(item("snape_grass_seed", "Snape Grass Seed", "Plant in a herb patch to grow Snape Grass (Level 61 Farming).", "RARE", 800, { isStackable: true, isSeed: true, levelRequirement: 61, farmingXp: 90, iconEmoji: "🌱" }));
register(item("papaya_seed", "Papaya Tree Seed", "Plant in a tree patch to grow papaya fruit (Level 57 Farming).", "RARE", 3500, { isStackable: true, isSeed: true, levelRequirement: 57, farmingXp: 120, iconEmoji: "🌱" }));
register(item("watermelon", "Watermelon", "Juicy fresh watermelon slice healing 12 HP.", "UNCOMMON", 120, { isConsumable: true, healAmount: 12, herbalismXp: 8, iconEmoji: "🍉" }));
register(item("snape_grass", "Snape Grass", "A farmed herb secondary.", "UNCOMMON", 450, { isStackable: true, herbalismXp: 10, iconEmoji: "🌿" }));
register(item("papaya", "Papaya Fruit", "Delicious tropical papaya fruit restoring 18 HP.", "RARE", 1200, { isConsumable: true, healAmount: 18, herbalismXp: 12, iconEmoji: "🥭" }));

// === Combat Achievements & Clan & Completionist ===
register(item("combat_hilt", "Ghalak's Combat Hilt", "Awarded for completing Combat Achievements! Grants +5 All Atk & +4 Str.", "LEGENDARY", 500000, { slot: "WEAPON", attackSlash: 15, attackCrush: 15, attackStab: 15, strengthBonus: 8, iconEmoji: "⚔️" }));
register(item("clan_charter", "Clan Charter Scroll", "Official charter scroll to establish a registered Clan in Brindle Realm.", "RARE", 100000, { iconEmoji: "📜" }));
register(item("comp_cape", "Completionist Cape", "The pinnacle achievement cape awarded for completing 100% of all content!", "MYTHIC", 10000000, { slot: "CAPE", defenceBonus: 30, attackSlash: 12, attackCrush: 12, attackStab: 12, attackRanged: 12, attackMagic: 12, strengthBonus: 10, prayerBonus: 10, iconEmoji: "👑" }));

// === Crypt Warden Armour (extra pieces) ===
// The ToB, crypt and Shattered Gods items above already define every other
// piece. Registering an id twice silently replaced the first block with a
// weaker copy, so the duplicates were removed.
register(item("dharoks_platelegs", "Mordrek's Platelegs", "Heavy crypt platelegs (+85 Def).", "RARE", 2200000, { slot: "LEGS", defenceBonus: 85, levelRequirement: 70, iconEmoji: "👖" }));
register(item("guthans_warspear", "Vashek's Warspear", "Ancient crypt spear. Chance to drain enemy HP on hit!", "RARE", 2800000, { slot: "WEAPON", attackStab: 75, attackSlash: 75, strengthBonus: 75, attackSpeedTicks: 5, levelRequirement: 70, iconEmoji: "🗡️" }));

// === Crafting & Fletching Materials ===
register(item("flax", "Flax", "Raw flax from a herb patch. Spin it into bowstring (Crafting 10).", "COMMON", 5, { isStackable: true, herbalismXp: 2, iconEmoji: "🌾" }));
register(item("green_dhide_body", "Cinderhide Body", "Tough dragonhide body armor (+40 Ranged Def).", "UNCOMMON", 12000, { slot: "BODY", defenceBonus: 40, levelRequirement: 40, iconEmoji: "🥋" }));
register(item("black_dhide_body", "Umbrahide Body", "Supreme dragonhide body armor (+70 Ranged Def).", "RARE", 45000, { slot: "BODY", defenceBonus: 70, levelRequirement: 70, iconEmoji: "🥋" }));

// === Shop, reward and quest items that had no definition ===
// Every id sold in SHOP_INVENTORIES or granted by a quest/reward must exist
// here; the playthrough test fails if one is missing.
register(item("ember_tokens", "Ember Tokens", "Volcanic tokens earned in the Ember Caves.", "RARE", 10, { isStackable: true, iconEmoji: "🔥" }));
register(item("bounty_tokens", "Bounty Tokens", "Tokens earned from bounties and boss kills.", "RARE", 100, { isStackable: true, iconEmoji: "🎟️" }));
register(item("harpoon", "Harpoon", "For catching swordfish and sharks at deep water spots.", "COMMON", 800, { iconEmoji: "🔱" }));
register(item("guild_charter", "Guild Charter", "A charter that registers your solo guild hall.", "RARE", 100000, { iconEmoji: "📜" }));
register(item("oath_sigil_hearth", "Sigil of the Hearth", "A lantern sigil that mends wounds while it burns.", "LEGENDARY", 25000, { isConsumable: true, iconEmoji: "🕯️" }));

// Weapons & armour sold in Brindle
register(item("bronze_plate_armor", "Bronze Platebody", "A sturdy bronze breastplate.", "COMMON", 160, { slot: "BODY", defenceBonus: 15, defenceMelee: 15, levelRequirement: 1, iconEmoji: "🥋" }));
register(item("bronze_plate_leggings", "Bronze Platelegs", "Bronze leg armour.", "COMMON", 80, { slot: "LEGS", defenceBonus: 10, defenceMelee: 10, iconEmoji: "👖" }));
register(item("bronze_kite_shield", "Bronze Kiteshield", "A bronze shield with a wide guard.", "COMMON", 68, { slot: "SHIELD", defenceBonus: 8, defenceMelee: 8, iconEmoji: "🛡️" }));
register(item("iron_plate_armor", "Iron Platebody", "A heavy iron breastplate.", "UNCOMMON", 560, { slot: "BODY", defenceBonus: 30, defenceMelee: 30, levelRequirement: 10, iconEmoji: "🥋" }));
register(item("iron_plate_leggings", "Iron Platelegs", "Iron leg armour.", "UNCOMMON", 280, { slot: "LEGS", defenceBonus: 20, defenceMelee: 20, levelRequirement: 10, iconEmoji: "👖" }));
register(item("iron_kite_shield", "Iron Kiteshield", "An iron shield with a wide guard.", "UNCOMMON", 238, { slot: "SHIELD", defenceBonus: 16, defenceMelee: 16, iconEmoji: "🛡️" }));
register(item("dragonscale_shield", "Dragonscale Shield", "Turns dragonfire aside. Needed to face Embermaw.", "RARE", 5000, { slot: "SHIELD", defenceBonus: 45, defenceMelee: 45, defenceMagic: 20, strengthBonus: 3, iconEmoji: "🐲" }));
register(item("venomed_dragon_dagger", "Venomed Dragon Dagger", "A dagger that strikes twice with venom.", "LEGENDARY", 120000, { slot: "WEAPON", attackStab: 60, strengthBonus: 55, attackSpeedTicks: 3, levelRequirement: 60, specialAttackCost: 25, specialAttackName: "Venom Strike", specialAttackDescription: "Two quick stabs with a venomous edge.", iconEmoji: "🗡️" }));
register(item("enchanted_shortbow", "Enchanted Shortbow", "A bow humming with arcane force.", "RARE", 3500, { slot: "WEAPON", attackRanged: 55, rangedStrengthBonus: 20, attackSpeedTicks: 4, levelRequirement: 40, iconEmoji: "🏹" }));
register(item("emberkin_maul", "Emberkin Maul", "A molten maul from the Ember Caves.", "RARE", 6000, { slot: "WEAPON", attackCrush: 60, strengthBonus: 62, attackSpeedTicks: 5, levelRequirement: 40, iconEmoji: "🔨" }));

// Agility outfit (Featherstep)
register(item("featherstep_hood", "Featherstep Hood", "Light hood of the rooftop runners.", "UNCOMMON", 35, { slot: "HEAD", defenceBonus: 3, iconEmoji: "🧢" }));
register(item("featherstep_top", "Featherstep Top", "Light body armour of the rooftop runners.", "UNCOMMON", 55, { slot: "BODY", defenceBonus: 5, iconEmoji: "🥋" }));
register(item("featherstep_legs", "Featherstep Legs", "Light leg armour of the rooftop runners.", "UNCOMMON", 50, { slot: "LEGS", defenceBonus: 4, iconEmoji: "👖" }));
register(item("featherstep_gloves", "Featherstep Gloves", "Grippy gloves for rooftop runs.", "UNCOMMON", 30, { slot: "GLOVES", defenceBonus: 2, iconEmoji: "🧤" }));
register(item("featherstep_boots", "Featherstep Boots", "Soft boots that never slip.", "UNCOMMON", 40, { slot: "BOOTS", defenceBonus: 2, iconEmoji: "👟" }));
register(item("featherstep_cape", "Featherstep Cape", "A light cape for rooftop runners.", "UNCOMMON", 40, { slot: "CAPE", defenceBonus: 2, iconEmoji: "🧣" }));

// Emberwilds capes
register(item("ember_cape", "Ember Cape", "A cape of living embers, earned in the Ember Caves.", "LEGENDARY", 10000, { slot: "CAPE", defenceBonus: 12, defenceMelee: 12, defenceRanged: 12, defenceMagic: 12, strengthBonus: 2, iconEmoji: "🔥" }));
register(item("dawnlight_cape", "Dawnlight Cape", "A cape of first light, sold in the Emberwilds sanctum.", "LEGENDARY", 250000, { slot: "CAPE", defenceBonus: 18, defenceMelee: 18, defenceRanged: 18, defenceMagic: 18, prayerBonus: 4, iconEmoji: "🌅" }));
register(item("duskfire_cape", "Duskfire Cape", "A cape of last light, sold in the Emberwilds sanctum.", "LEGENDARY", 250000, { slot: "CAPE", defenceBonus: 18, defenceMelee: 18, defenceRanged: 18, defenceMagic: 18, strengthBonus: 4, iconEmoji: "🌇" }));
register(item("wildheart_cape", "Wildheart Cape", "A cape of the deep wilds, sold in the Emberwilds sanctum.", "LEGENDARY", 250000, { slot: "CAPE", defenceBonus: 18, defenceMelee: 18, defenceRanged: 18, defenceMagic: 18, rangedStrengthBonus: 4, iconEmoji: "🌿" }));

// Seeds & herbs sold by the seed master and leprechaun
register(item("moonleaf_seed", "Moonleaf Seed", "Plant in a herb patch to grow Grimy Mistleaf.", "RARE", 25000, { isSeed: true, levelRequirement: 65, farmingXp: 120, iconEmoji: "🌱" }));
register(item("frogflax_seed", "Frogflax Seed", "Plant in a herb patch to grow Grimy Fenlily.", "UNCOMMON", 8000, { isSeed: true, levelRequirement: 45, farmingXp: 70, iconEmoji: "🌱" }));
register(item("starwort_seed", "Starwort Seed", "Plant in a herb patch to grow Grimy Emberroot.", "RARE", 75000, { isSeed: true, levelRequirement: 80, farmingXp: 180, iconEmoji: "🌱" }));
register(item("moon_grass_seed", "Moon Grass Seed", "Starter seed: plant in a herb patch to grow flax for bowstrings.", "COMMON", 50, { isSeed: true, levelRequirement: 1, farmingXp: 20, iconEmoji: "🌱" }));
register(item("sweetroot_root", "Sweetroot", "A sweet root used in potion brewing.", "UNCOMMON", 150, { isHerb: true, herbalismXp: 6, iconEmoji: "🥕" }));

// Granted or collection-logged ids that previously fell back to the
// unknown-item placeholder (value 1, no stats): hard-casket pool,
// treasure-trails log, Emberwilds log, and the legacy godblade renames.
register(item("trimmed_rune_armor", "Trimmed Rune Platebody", "Rune plate edged with bright trim, a treasure-trail prize.", "RARE", 180000, { slot: "BODY", defenceBonus: 82, defenceMelee: 82, prayerBonus: 1, levelRequirement: 40, iconEmoji: "🛡️" }));
register(item("partyhat_set", "Festival Crown Set", "A set of bright festival crowns. Purely for showing off.", "LEGENDARY", 1000000, { slot: "HEAD", iconEmoji: "👑" }));
register(item("gilded_scimitar", "Gilded Scimitar", "A scimitar washed in gold leaf, a treasure-trail prize.", "RARE", 250000, { slot: "WEAPON", attackSlash: 45, strengthBonus: 44, attackSpeedTicks: 4, levelRequirement: 40, iconEmoji: "🗡️" }));
register(item("god_book_saradomin", "Dawnward Prayer Book", "A prayer book of the Dawnward order.", "RARE", 100000, { slot: "SHIELD", prayerBonus: 5, defenceMagic: 8, iconEmoji: "📖" }));
register(item("tyrannical_ring", "Tyrant's Ring", "A heavy ring from the Emberwilds bosses.", "LEGENDARY", 5000000, { slot: "RING", strengthBonus: 8, iconEmoji: "💍" }));
register(item("voidwaker_blade", "Voidwaker Blade", "A blade that hums with void energy.", "LEGENDARY", 10000000, { slot: "WEAPON", attackSlash: 105, strengthBonus: 110, attackSpeedTicks: 4, levelRequirement: 75, iconEmoji: "🗡️" }));
register(item("warbringer_godblade", "Warbringer Godblade", "A heavy two-handed blade of the war gods.", "LEGENDARY", 28000000, { slot: "WEAPON", attackSlash: 132, attackCrush: 80, strengthBonus: 132, prayerBonus: 8, attackSpeedTicks: 6, iconEmoji: "⚔️" }));
register(item("dawnlight_godblade", "Dawnlight Godblade", "A heavy holy two-handed blade of the dawn.", "LEGENDARY", 25000000, { slot: "WEAPON", attackSlash: 132, attackCrush: 80, strengthBonus: 132, prayerBonus: 8, attackSpeedTicks: 6, iconEmoji: "🌅" }));

export function getItem(id: string): ItemDefinition {
  return ITEMS[id] ?? {
    id,
    name: id.replace(/_/g, " "),
    examine: "An unknown item.",
    tier: "COMMON",
    value: 1,
    iconEmoji: "📦",
  };
}

// ---- Slice 1 (PLAN.md): band 1–10 Brindle outskirts, offerings, tools ----
register(item("lantern_moth_wing", "Lantern Moth Wing", "A soft wing that glows faintly. Used in a Hearth Wisp offering.", "COMMON", 25, { isStackable: true, iconEmoji: "🦋" }));
register(item("brambleback_tusk", "Brambleback Tusk", "A curved tusk from Old Brambleback. Brindle smiths prize them.", "UNCOMMON", 120, { isStackable: true, iconEmoji: "🦷" }));
register(item("hearth_vessel", "Hearth Vessel", "A small oak vessel for an offering. Fill it with a cooked meal and a trophy.", "COMMON", 20, { isStackable: true, iconEmoji: "🏺" }));
register(item("hearth_wisp_offering", "Hearth Wisp Offering", "A meal, a moth wing and a vessel. Use it at the Brindle shrine to call the Hearth Wisp.", "UNCOMMON", 60, { isStackable: true, iconEmoji: "🕯️" }));
register(item("hearth_wisp_trophy", "Hearth Wisp Ember", "The warm ember left by a summoned Hearth Wisp. Proof you called it and won.", "RARE", 500, { isStackable: true, iconEmoji: "🔥" }));
