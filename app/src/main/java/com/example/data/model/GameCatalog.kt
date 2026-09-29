package com.example.data.model

object GameCatalog {

  val ITEMS: Map<String, ItemDefinition> = listOf(
    // Currencies & Specials
    ItemDefinition(
      id = "coins",
      name = "Coins",
      examine = "Lovely money!",
      tier = ItemTier.COMMON,
      baseValue = 1L,
      value = 1L,
      isStackable = true,
      iconEmoji = "🪙"
    ),
    ItemDefinition(
      id = "feathers",
      name = "Feather",
      examine = "A feather from a bird.",
      tier = ItemTier.COMMON,
      baseValue = 3L,
      value = 3L,
      isStackable = true,
      iconEmoji = "🪶"
    ),
    ItemDefinition(
      id = "bones",
      name = "Bones",
      examine = "Bones are for burying.",
      tier = ItemTier.COMMON,
      baseValue = 10L,
      value = 10L,
      prayerXp = 4.5f,
      iconEmoji = "🦴"
    ),
    ItemDefinition(
      id = "big_bones",
      name = "Big bones",
      examine = "Bones are for burying.",
      tier = ItemTier.COMMON,
      baseValue = 120L,
      value = 120L,
      prayerXp = 15.0f,
      iconEmoji = "🦴"
    ),
    ItemDefinition(
      id = "bat_bones",
      name = "Bat bones",
      examine = "Bones from a bat.",
      tier = ItemTier.COMMON,
      baseValue = 35L,
      value = 35L,
      prayerXp = 5.3f,
      iconEmoji = "🦴"
    ),
    ItemDefinition(
      id = "dragon_bones",
      name = "Dragon bones",
      examine = "Bones of a dragon.",
      tier = ItemTier.RARE,
      baseValue = 2500L,
      value = 2500L,
      prayerXp = 72.0f,
      iconEmoji = "🦴"
    ),
    ItemDefinition(
      id = "vial",
      name = "Vial",
      examine = "An empty glass vial.",
      tier = ItemTier.COMMON,
      baseValue = 2L,
      value = 2L,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "vial_of_water",
      name = "Vial of water",
      examine = "A glass vial filled with fresh water.",
      tier = ItemTier.COMMON,
      baseValue = 5L,
      value = 5L,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "prayer_potion_4",
      name = "Prayer potion(4)",
      examine = "4 doses of prayer restoring potion.",
      tier = ItemTier.UNCOMMON,
      baseValue = 8000L,
      value = 8000L,
      isConsumable = true,
      prayerRestore = 4,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "prayer_potion_3",
      name = "Prayer potion(3)",
      examine = "3 doses of prayer restoring potion.",
      tier = ItemTier.UNCOMMON,
      baseValue = 6000L,
      value = 6000L,
      isConsumable = true,
      prayerRestore = 3,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "prayer_potion_2",
      name = "Prayer potion(2)",
      examine = "2 doses of prayer restoring potion.",
      tier = ItemTier.UNCOMMON,
      baseValue = 4000L,
      value = 4000L,
      isConsumable = true,
      prayerRestore = 2,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "prayer_potion_1",
      name = "Prayer potion(1)",
      examine = "1 dose of prayer restoring potion.",
      tier = ItemTier.UNCOMMON,
      baseValue = 2000L,
      value = 2000L,
      isConsumable = true,
      prayerRestore = 1,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "cowhide",
      name = "Cowhide",
      examine = "The hide of a cow.",
      tier = ItemTier.COMMON,
      baseValue = 150L,
      value = 150L,
      iconEmoji = "📜"
    ),
    ItemDefinition(
      id = "raw_chicken",
      name = "Raw chicken",
      examine = "I should cook this before eating it.",
      tier = ItemTier.COMMON,
      baseValue = 30L,
      value = 30L,
      iconEmoji = "🍗"
    ),
    ItemDefinition(
      id = "raw_beef",
      name = "Raw beef",
      examine = "I should cook this before eating it.",
      tier = ItemTier.COMMON,
      baseValue = 35L,
      value = 35L,
      iconEmoji = "🥩"
    ),
    ItemDefinition(
      id = "raw_rat_meat",
      name = "Raw rat meat",
      examine = "A piece of raw meat from a rat.",
      tier = ItemTier.COMMON,
      baseValue = 5L,
      value = 5L,
      iconEmoji = "🍖"
    ),
    ItemDefinition(
      id = "cooked_chicken",
      name = "Cooked chicken",
      examine = "A piece of nicely cooked chicken.",
      tier = ItemTier.COMMON,
      baseValue = 60L,
      value = 60L,
      isConsumable = true,
      healAmount = 3,
      iconEmoji = "🍗"
    ),
    ItemDefinition(
      id = "cooked_beef",
      name = "Cooked meat",
      examine = "A nicely cooked piece of beef.",
      tier = ItemTier.COMMON,
      baseValue = 60L,
      value = 60L,
      isConsumable = true,
      healAmount = 3,
      iconEmoji = "🥩"
    ),
    ItemDefinition(
      id = "cooked_rat_meat",
      name = "Cooked meat",
      examine = "A piece of cooked meat.",
      tier = ItemTier.COMMON,
      baseValue = 20L,
      value = 20L,
      isConsumable = true,
      healAmount = 3,
      iconEmoji = "🍖"
    ),
    ItemDefinition(
      id = "burnt_meat",
      name = "Burnt meat",
      examine = "It's burnt to a cinder.",
      tier = ItemTier.COMMON,
      baseValue = 1L,
      value = 1L,
      iconEmoji = "⬛"
    ),
    ItemDefinition(
      id = "bread",
      name = "Bread",
      examine = "Freshly baked bread. Smells great!",
      tier = ItemTier.COMMON,
      baseValue = 12L,
      value = 12L,
      isConsumable = true,
      healAmount = 5,
      iconEmoji = "🍞"
    ),
    ItemDefinition(
      id = "pot",
      name = "Pot",
      examine = "An empty clay pot.",
      tier = ItemTier.COMMON,
      baseValue = 2L,
      value = 2L,
      iconEmoji = "🏺"
    ),
    ItemDefinition(
      id = "bucket",
      name = "Bucket",
      examine = "A wooden bucket for carrying liquids.",
      tier = ItemTier.COMMON,
      baseValue = 2L,
      value = 2L,
      iconEmoji = "🪣"
    ),
    ItemDefinition(
      id = "bucket_of_milk",
      name = "Bucket of milk",
      examine = "A bucket of fresh, creamy cow milk.",
      tier = ItemTier.COMMON,
      baseValue = 25L,
      value = 25L,
      isConsumable = true,
      healAmount = 2,
      iconEmoji = "🥛"
    ),
    ItemDefinition(
      id = "fly_fishing_rod",
      name = "Fly fishing rod",
      examine = "Useful for catching river trout and salmon.",
      tier = ItemTier.COMMON,
      baseValue = 25L,
      value = 25L,
      iconEmoji = "🎣"
    ),

    // Standard Classic Weapons
    ItemDefinition(
      id = "bronze_dagger",
      name = "Bronze dagger",
      examine = "A short bronze dagger.",
      tier = ItemTier.COMMON,
      baseValue = 10L,
      value = 10L,
      slot = EquipmentSlot.WEAPON,
      attackBonus = 4,
      attackStab = 4,
      attackSlash = 2,
      strengthBonus = 3,
      attackSpeedTicks = 4,
      levelRequirement = 1,
      skillRequirement = "Attack",
      iconEmoji = "🗡️"
    ),
    ItemDefinition(
      id = "bronze_sword",
      name = "Bronze sword",
      examine = "A razor sharp bronze sword.",
      tier = ItemTier.COMMON,
      baseValue = 26L,
      value = 26L,
      slot = EquipmentSlot.WEAPON,
      attackBonus = 6,
      attackStab = 5,
      attackSlash = 6,
      strengthBonus = 5,
      attackSpeedTicks = 4,
      levelRequirement = 1,
      skillRequirement = "Attack",
      iconEmoji = "🗡️"
    ),
    ItemDefinition(
      id = "bronze_scimitar",
      name = "Bronze scimitar",
      examine = "A vicious curved bronze sword.",
      tier = ItemTier.COMMON,
      baseValue = 32L,
      value = 32L,
      slot = EquipmentSlot.WEAPON,
      attackBonus = 7,
      attackSlash = 7,
      attackStab = 1,
      strengthBonus = 6,
      attackSpeedTicks = 4,
      levelRequirement = 1,
      skillRequirement = "Attack",
      iconEmoji = "🗡️"
    ),
    ItemDefinition(
      id = "iron_scimitar",
      name = "Iron scimitar",
      examine = "A vicious curved iron sword.",
      tier = ItemTier.COMMON,
      baseValue = 112L,
      value = 112L,
      slot = EquipmentSlot.WEAPON,
      attackBonus = 10,
      attackSlash = 10,
      attackStab = 2,
      strengthBonus = 9,
      attackSpeedTicks = 4,
      levelRequirement = 1,
      skillRequirement = "Attack",
      iconEmoji = "⚔️"
    ),
    ItemDefinition(
      id = "steel_scimitar",
      name = "Steel scimitar",
      examine = "A vicious curved steel sword.",
      tier = ItemTier.COMMON,
      baseValue = 400L,
      value = 400L,
      slot = EquipmentSlot.WEAPON,
      attackBonus = 15,
      attackSlash = 15,
      attackStab = 3,
      strengthBonus = 14,
      attackSpeedTicks = 4,
      levelRequirement = 5,
      skillRequirement = "Attack",
      iconEmoji = "⚔️"
    ),

    // Standard Classic Armors
    ItemDefinition(
      id = "bronze_full_helm",
      name = "Bronze full helm",
      examine = "A full bronze helmet.",
      tier = ItemTier.COMMON,
      baseValue = 44L,
      value = 44L,
      slot = EquipmentSlot.HEAD,
      defenceBonus = 5,
      defenceMelee = 5,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "🪖"
    ),
    ItemDefinition(
      id = "bronze_platebody",
      name = "Bronze platebody",
      examine = "Provides good protection.",
      tier = ItemTier.COMMON,
      baseValue = 160L,
      value = 160L,
      slot = EquipmentSlot.BODY,
      defenceBonus = 15,
      defenceMelee = 15,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "bronze_platelegs",
      name = "Bronze platelegs",
      examine = "These look pretty protective.",
      tier = ItemTier.COMMON,
      baseValue = 80L,
      value = 80L,
      slot = EquipmentSlot.LEGS,
      defenceBonus = 8,
      defenceMelee = 8,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "👖"
    ),
    ItemDefinition(
      id = "bronze_kiteshield",
      name = "Bronze kiteshield",
      examine = "A large bronze shield.",
      tier = ItemTier.COMMON,
      baseValue = 68L,
      value = 68L,
      slot = EquipmentSlot.SHIELD,
      defenceBonus = 6,
      defenceMelee = 6,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "iron_full_helm",
      name = "Iron full helm",
      examine = "A full iron helmet.",
      tier = ItemTier.COMMON,
      baseValue = 150L,
      value = 150L,
      slot = EquipmentSlot.HEAD,
      defenceBonus = 7,
      defenceMelee = 7,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "🪖"
    ),
    ItemDefinition(
      id = "iron_platebody",
      name = "Iron platebody",
      examine = "Provides good protection.",
      tier = ItemTier.COMMON,
      baseValue = 560L,
      value = 560L,
      slot = EquipmentSlot.BODY,
      defenceBonus = 21,
      defenceMelee = 21,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "iron_platelegs",
      name = "Iron platelegs",
      examine = "These look pretty protective.",
      tier = ItemTier.COMMON,
      baseValue = 280L,
      value = 280L,
      slot = EquipmentSlot.LEGS,
      defenceBonus = 11,
      defenceMelee = 11,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "👖"
    ),
    ItemDefinition(
      id = "iron_kiteshield",
      name = "Iron kiteshield",
      examine = "A large iron shield.",
      tier = ItemTier.COMMON,
      baseValue = 238L,
      value = 238L,
      slot = EquipmentSlot.SHIELD,
      defenceBonus = 9,
      defenceMelee = 9,
      levelRequirement = 1,
      skillRequirement = "Defence",
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "leather_gloves",
      name = "Leather gloves",
      examine = "A pair of thin leather gloves.",
      tier = ItemTier.COMMON,
      baseValue = 6L,
      value = 6L,
      slot = EquipmentSlot.GLOVES,
      defenceBonus = 2,
      defenceMelee = 2,
      levelRequirement = 1,
      skillRequirement = null,
      iconEmoji = "🧤"
    ),
    ItemDefinition(
      id = "leather_boots",
      name = "Leather boots",
      examine = "A pair of comfortable leather boots.",
      tier = ItemTier.COMMON,
      baseValue = 6L,
      value = 6L,
      slot = EquipmentSlot.BOOTS,
      defenceBonus = 1,
      defenceMelee = 1,
      levelRequirement = 1,
      skillRequirement = null,
      iconEmoji = "👢"
    ),
    ItemDefinition(
      id = "clue_scroll",
      name = "Clue Scroll (Elite)",
      examine = "An elite clue scroll! What cryptic riddle could be written inside?",
      tier = ItemTier.LEGENDARY,
      baseValue = 2_500_000L,
      iconEmoji = "📜"
    ),
    ItemDefinition(
      id = "blood_money",
      name = "Bounty Tokens",
      examine = "A dark currency rewarded from slaying perilous bosses and outlands foes.",
      tier = ItemTier.RARE,
      baseValue = 150_000L,
      iconEmoji = "🪙"
    ),
    ItemDefinition(
      id = "impact_mystery_box",
      name = "Impact Mystery Box",
      examine = "A custom RSPS mystery box! What secrets lie inside?",
      tier = ItemTier.LEGENDARY,
      baseValue = 25_000_000L,
      isMysteryBox = true,
      iconEmoji = "🎁"
    ),
    ItemDefinition(
      id = "ultra_mystery_box",
      name = "Ultra Donator Box",
      examine = "Contains guaranteed high-tier rewards, custom cosmetics, or massive GP stacks!",
      tier = ItemTier.MYTHIC,
      baseValue = 100_000_000L,
      isMysteryBox = true,
      iconEmoji = "✨"
    ),
    ItemDefinition(
      id = "dark_relic",
      name = "Dark Relic",
      examine = "An ancient pulsing artifact that radiates raw knowledge. Grants 500k XP in all skills!",
      tier = ItemTier.MYTHIC,
      baseValue = 40_000_000L,
      isConsumable = true,
      iconEmoji = "🔮"
    ),
    ItemDefinition(
      id = "casket_50m",
      name = "50M GP Casket",
      examine = "A heavy ornate casket filled to the brim with gold coins.",
      tier = ItemTier.LEGENDARY,
      baseValue = 50_000_000L,
      isConsumable = true,
      iconEmoji = "📦"
    ),

    // Custom & High-Tier Weapons
    ItemDefinition(
      id = "twisted_bow_impact",
      name = "Custom Twisted Bow (Impact)",
      examine = "A mystical recurve bow infused with celestial energy. Amplifies power against high-magic foes.",
      tier = ItemTier.MYTHIC,
      baseValue = 1_450_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackRanged = 150,
      rangedStrengthBonus = 85,
      attackSpeedTicks = 5,
      specialAttackCost = 50,
      specialAttackName = "Celestial Pierce",
      specialAttackDescription = "Fires an arrow that penetrates magic shields dealing up to 250% damage.",
      iconEmoji = "🏹"
    ),
    ItemDefinition(
      id = "scythe_of_vitur_overcharged",
      name = "Scythe of Vitur (Overcharged)",
      examine = "An infernal scythe drenched in sang blood. Slices through multiple hitboxes in a single stroke.",
      tier = ItemTier.MYTHIC,
      baseValue = 1_100_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 135,
      attackCrush = 80,
      strengthBonus = 98,
      attackSpeedTicks = 5,
      specialAttackCost = 50,
      specialAttackName = "Bloody Cleave",
      specialAttackDescription = "Releases a trio of crimson arcs dealing 3 simultaneous hits.",
      iconEmoji = "🪓"
    ),
    ItemDefinition(
      id = "void_scythe",
      name = "Void Wyrm Scythe",
      examine = "Forged from the obsidian scales of the Void Wyrm. Inflicts dark cosmic burns on strike.",
      tier = ItemTier.MYTHIC,
      baseValue = 1_850_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 145,
      strengthBonus = 112,
      prayerBonus = 5,
      attackSpeedTicks = 4,
      specialAttackCost = 45,
      specialAttackName = "Cosmic Vortex",
      specialAttackDescription = "Opens a void rift beneath the boss dealing continuous magic and slash devastation.",
      iconEmoji = "🌌"
    ),
    ItemDefinition(
      id = "ancient_godsword",
      name = "Ancient Godsword",
      examine = "A terrifying blade dedicated to Zaros. The hilt pulses with a cold, pale light.",
      tier = ItemTier.LEGENDARY,
      baseValue = 650_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 132,
      attackCrush = 80,
      strengthBonus = 136,
      prayerBonus = 8,
      attackSpeedTicks = 6,
      specialAttackCost = 50,
      specialAttackName = "Blood Sacrifice",
      specialAttackDescription = "Marks the foe with a blood sigil; after 8 ticks explodes for 25 damage and heals user for 25 HP.",
      iconEmoji = "⚔️"
    ),
    ItemDefinition(
      id = "dragon_claws_or",
      name = "Relic Claws (or)",
      examine = "A set of four vicious talon claws gilded with runic gold filigree.",
      tier = ItemTier.LEGENDARY,
      baseValue = 120_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 65,
      attackStab = 45,
      strengthBonus = 62,
      attackSpeedTicks = 4,
      specialAttackCost = 50,
      specialAttackName = "Slice and Dice",
      specialAttackDescription = "Strikes four times in rapid succession with 50%, 25%, 12.5%, 12.5% damage.",
      iconEmoji = "💅"
    ),
    ItemDefinition(
      id = "korasi_sword",
      name = "Korasi's Sword",
      examine = "A legendary ceremonial sword blessed with Void Knight psionic energy.",
      tier = ItemTier.LEGENDARY,
      baseValue = 180_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 78,
      attackStab = 60,
      strengthBonus = 82,
      prayerBonus = 3,
      attackSpeedTicks = 4,
      specialAttackCost = 60,
      specialAttackName = "Disrupt",
      specialAttackDescription = "Discharges a bolt of pure lightning dealing 100% magic damage that ignores melee protection.",
      iconEmoji = "⚡"
    ),
    ItemDefinition(
      id = "abyssal_whip_blood",
      name = "Abyssal Whip (Blood)",
      examine = "A barbed spine whip steeped in the ichor of the Siren.",
      tier = ItemTier.RARE,
      baseValue = 35_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 88,
      strengthBonus = 84,
      attackSpeedTicks = 4,
      specialAttackCost = 50,
      specialAttackName = "Energy Drain",
      specialAttackDescription = "Drains enemy run energy and increases player accuracy by 25%.",
      iconEmoji = "🗡️"
    ),

    // Custom & High-Tier Armor
    ItemDefinition(
      id = "vanguard_full_helm",
      name = "Titan Full Helm",
      examine = "The legendary vanguard helm. Increases maximum hitpoints by +10.",
      tier = ItemTier.MYTHIC,
      baseValue = 320_000_000L,
      slot = EquipmentSlot.HEAD,
      defenceMelee = 72,
      defenceRanged = 68,
      defenceMagic = -5,
      strengthBonus = 8,
      prayerBonus = 2,
      iconEmoji = "🪖"
    ),
    ItemDefinition(
      id = "vanguard_platebody",
      name = "Titan Platebody",
      examine = "Imbued with ancient titan magic. Provides supreme melee strength and +20 bonus hitpoints.",
      tier = ItemTier.MYTHIC,
      baseValue = 780_000_000L,
      slot = EquipmentSlot.BODY,
      defenceMelee = 168,
      defenceRanged = 160,
      defenceMagic = -12,
      strengthBonus = 16,
      prayerBonus = 3,
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "vanguard_platelegs",
      name = "Titan Platelegs",
      examine = "Heavy titan platelegs. Increases maximum hitpoints by +15.",
      tier = ItemTier.MYTHIC,
      baseValue = 640_000_000L,
      slot = EquipmentSlot.LEGS,
      defenceMelee = 138,
      defenceRanged = 132,
      defenceMagic = -10,
      strengthBonus = 12,
      prayerBonus = 2,
      iconEmoji = "👖"
    ),
    ItemDefinition(
      id = "divine_spirit_shield",
      name = "Divine Spirit Shield",
      examine = "The legendary green spirit shield. Automatically absorbs 30% of all incoming damage at a prayer cost.",
      tier = ItemTier.MYTHIC,
      baseValue = 920_000_000L,
      slot = EquipmentSlot.SHIELD,
      defenceMelee = 88,
      defenceRanged = 92,
      defenceMagic = 75,
      prayerBonus = 5,
      iconEmoji = "🔰"
    ),
    ItemDefinition(
      id = "elysian_spirit_shield",
      name = "Elysian Spirit Shield",
      examine = "A celestial shield that has a 70% chance of reducing incoming damage by 17.5%.",
      tier = ItemTier.LEGENDARY,
      baseValue = 740_000_000L,
      slot = EquipmentSlot.SHIELD,
      defenceMelee = 75,
      defenceRanged = 78,
      defenceMagic = 65,
      prayerBonus = 4,
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "infernal_max_cape",
      name = "Infernal Max Cape",
      examine = "The crest of ultimate mastery. Flowing with molten obsidian fire.",
      tier = ItemTier.MYTHIC,
      baseValue = 450_000_000L,
      slot = EquipmentSlot.CAPE,
      attackSlash = 14,
      attackCrush = 14,
      attackStab = 14,
      defenceMelee = 28,
      defenceRanged = 28,
      defenceMagic = 28,
      strengthBonus = 10,
      prayerBonus = 6,
      iconEmoji = "🧣"
    ),
    ItemDefinition(
      id = "amulet_of_torture_or",
      name = "Amulet of Torture (or)",
      examine = "An amulet infused with zenyte and wrapped in glowing gold.",
      tier = ItemTier.LEGENDARY,
      baseValue = 85_000_000L,
      slot = EquipmentSlot.AMULET,
      attackSlash = 18,
      attackCrush = 18,
      attackStab = 18,
      strengthBonus = 12,
      prayerBonus = 2,
      iconEmoji = "📿"
    ),
    ItemDefinition(
      id = "ferocious_gloves",
      name = "Ferocious Gloves",
      examine = "Gloves crafted from the leather of the Alchemical Hydra. Devastating melee power.",
      tier = ItemTier.LEGENDARY,
      baseValue = 55_000_000L,
      slot = EquipmentSlot.GLOVES,
      attackSlash = 16,
      attackCrush = 16,
      attackStab = 16,
      strengthBonus = 14,
      iconEmoji = "🧤"
    ),
    ItemDefinition(
      id = "primordial_boots",
      name = "Primordial Boots",
      examine = "Boots infused with a primordial crystal. Peak melee footing.",
      tier = ItemTier.LEGENDARY,
      baseValue = 48_000_000L,
      slot = EquipmentSlot.BOOTS,
      defenceMelee = 24,
      strengthBonus = 5,
      iconEmoji = "👢"
    ),
    ItemDefinition(
      id = "berserker_ring_i",
      name = "Berserker Ring (i)",
      examine = "An imbued Fremennik warrior ring granting doubled melee strength.",
      tier = ItemTier.RARE,
      baseValue = 28_000_000L,
      slot = EquipmentSlot.RING,
      strengthBonus = 8,
      defenceMelee = 4,
      iconEmoji = "💍"
    ),
    ItemDefinition(
      id = "dragon_arrows",
      name = "Dragon Arrows (p++)",
      examine = "Arrows tipped with poisoned dragon metal. Ammunition for Twisted Bow.",
      tier = ItemTier.UNCOMMON,
      baseValue = 3_500L,
      slot = EquipmentSlot.AMMO,
      rangedStrengthBonus = 60,
      iconEmoji = "🎯"
    ),

    // Consumables & Potions
    ItemDefinition(
      id = "cooked_shark",
      name = "Shark",
      examine = "Freshly cooked shark. Restores 20 Hitpoints.",
      tier = ItemTier.COMMON,
      baseValue = 1_800L,
      isConsumable = true,
      healAmount = 20,
      iconEmoji = "🦈"
    ),
    ItemDefinition(
      id = "anglerfish",
      name = "Anglerfish",
      examine = "A delicacy that can overheal your hitpoints up to 121!",
      tier = ItemTier.UNCOMMON,
      baseValue = 3_200L,
      isConsumable = true,
      healAmount = 22,
      boostStat = "OVERHEAL",
      iconEmoji = "🐟"
    ),
    ItemDefinition(
      id = "saradomin_brew",
      name = "Vitality Brew (4)",
      examine = "A miraculous brew that heals 16 HP per sip and increases defence by +20%.",
      tier = ItemTier.RARE,
      baseValue = 12_000L,
      isConsumable = true,
      healAmount = 16,
      boostStat = "DEFENCE",
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "super_combat_potion",
      name = "Super Battle Potion (4)",
      examine = "Combines super attack, strength, and defence into a single powerful concoction.",
      tier = ItemTier.RARE,
      baseValue = 24_000L,
      isConsumable = true,
      boostStat = "COMBAT",
      iconEmoji = "⚗️"
    ),
    ItemDefinition(
      id = "prayer_potion",
      name = "Prayer Potion (4)",
      examine = "Restores up to 30 prayer points.",
      tier = ItemTier.COMMON,
      baseValue = 8_500L,
      isConsumable = true,
      prayerRestore = 30,
      iconEmoji = "🍶"
    ),
    ItemDefinition(
      id = "super_restore",
      name = "Super Restore (4)",
      examine = "Restores all drained stats and restores 32 prayer points.",
      tier = ItemTier.RARE,
      baseValue = 18_000L,
      isConsumable = true,
      prayerRestore = 32,
      iconEmoji = "🧪"
    ),
    ItemDefinition(
      id = "sanfew_serum",
      name = "Sanfew Serum (4)",
      examine = "A powerful blend of super restore, antipoison, and disease cure.",
      tier = ItemTier.RARE,
      baseValue = 28_000L,
      isConsumable = true,
      prayerRestore = 33,
      iconEmoji = "🍵"
    ),
    ItemDefinition(
      id = "blood_money_key",
      name = "Outlands Bounty Key",
      examine = "Pillaged from a vanquished player in the Outlands Hotspot. Unlocks deep outlands chests!",
      tier = ItemTier.LEGENDARY,
      baseValue = 15_000_000L,
      iconEmoji = "🗝️"
    ),

    // Impact.gg Signature Weapons & Armor
    ItemDefinition(
      id = "doom_flame_scythe",
      name = "Doom Flame Scythe",
      examine = "Forged in the molten core of Doom. Striking with it leaves a trail of hellfire.",
      tier = ItemTier.MYTHIC,
      baseValue = 2_200_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 150,
      strengthBonus = 118,
      prayerBonus = 6,
      attackSpeedTicks = 5,
      specialAttackCost = 50,
      specialAttackName = "Hellfire Eruption",
      specialAttackDescription = "Releases an apocalyptic fire wave hitting all nearby enemies with 300% burn damage.",
      iconEmoji = "🔥"
    ),
    ItemDefinition(
      id = "nox_halberd",
      name = "Noxious Halberd",
      examine = "Crafted from Araxxor's hardened carapace. Exceptional range with heavy venomed strikes.",
      tier = ItemTier.LEGENDARY,
      baseValue = 820_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 120,
      strengthBonus = 95,
      attackSpeedTicks = 5,
      specialAttackCost = 50,
      specialAttackName = "Venom Sweep",
      specialAttackDescription = "Sweeps in a wide arc, inflicting lethal poison that drains 15 HP every 3 seconds.",
      iconEmoji = "🕷️"
    ),
    ItemDefinition(
      id = "yama_soul_dagger",
      name = "Yama Soul Dagger",
      examine = "An underworld ritual dagger that siphons enemy souls into offensive damage.",
      tier = ItemTier.LEGENDARY,
      baseValue = 750_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackStab = 110,
      strengthBonus = 88,
      attackSpeedTicks = 4,
      specialAttackCost = 25,
      specialAttackName = "Soul Rend",
      specialAttackDescription = "Consumes 25% spec to pierce defences and heal user for 50% of damage dealt.",
      iconEmoji = "🗡️"
    ),
    ItemDefinition(
      id = "tumeken_shadow",
      name = "Tumeken's Shadow",
      examine = "An ancient staff overflowing with solar energy from the Tombs of Amascut. Multiplies magic damage by 3x!",
      tier = ItemTier.MYTHIC,
      baseValue = 1_650_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackMagic = 160,
      attackSpeedTicks = 5,
      specialAttackCost = 50,
      specialAttackName = "Solar Flash",
      specialAttackDescription = "Shoots a radiant flare dealing up to 78 magic damage unaffected by prayers.",
      iconEmoji = "☀️"
    ),
    ItemDefinition(
      id = "armadyl_godsword",
      name = "Gryphon Godsword",
      examine = "A heavy holy two-handed blade. Renowned for its terrifying The Judgement KO potential.",
      tier = ItemTier.LEGENDARY,
      baseValue = 85_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 132,
      strengthBonus = 132,
      prayerBonus = 8,
      attackSpeedTicks = 6,
      specialAttackCost = 50,
      specialAttackName = "The Judgement",
      specialAttackDescription = "Swings downwards with 25% increased damage and doubled accuracy, hitting up to 86!",
      iconEmoji = "⚡"
    ),
    ItemDefinition(
      id = "toxic_blowpipe",
      name = "Toxic Blowpipe (Dragon Darts)",
      examine = "A rapid-firing Zulrah venom pipe loaded with venomous dragon darts.",
      tier = ItemTier.RARE,
      baseValue = 45_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackRanged = 85,
      rangedStrengthBonus = 55,
      attackSpeedTicks = 3,
      specialAttackCost = 50,
      specialAttackName = "Toxic Siphon",
      specialAttackDescription = "Fires a dart that heals user for 50% of the damage dealt.",
      iconEmoji = "💨"
    ),
    ItemDefinition(
      id = "granite_maul_or",
      name = "Granite Maul (or)",
      examine = "An ornate heavy granite warhammer with instant spec capability.",
      tier = ItemTier.RARE,
      baseValue = 18_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackCrush = 81,
      strengthBonus = 79,
      attackSpeedTicks = 7,
      specialAttackCost = 50,
      specialAttackName = "Quick Smash",
      specialAttackDescription = "Instantly attacks without waiting for the weapon attack timer!",
      iconEmoji = "🔨"
    ),
    ItemDefinition(
      id = "dragon_dagger_p",
      name = "Dragon Dagger (p++)",
      examine = "A short curved dragon dagger coated in deadly Karambwan poison.",
      tier = ItemTier.UNCOMMON,
      baseValue = 120_000L,
      slot = EquipmentSlot.WEAPON,
      attackStab = 40,
      strengthBonus = 40,
      attackSpeedTicks = 4,
      specialAttackCost = 25,
      specialAttackName = "Puncture",
      specialAttackDescription = "Strikes twice with 15% increased accuracy and damage.",
      iconEmoji = "🗡️"
    ),
    ItemDefinition(
      id = "avernic_defender",
      name = "Avernic Defender",
      examine = "A demonic hilt defender from the Theatre of Blood. Supreme offensive melee stats.",
      tier = ItemTier.LEGENDARY,
      baseValue = 160_000_000L,
      slot = EquipmentSlot.SHIELD,
      attackSlash = 29,
      attackStab = 30,
      attackCrush = 28,
      strengthBonus = 8,
      iconEmoji = "🛡️"
    ),

    // Dharok the Wretched Set
    ItemDefinition(
      id = "dharok_helm",
      name = "Dharok's Helm",
      examine = "The rusted helmet of Dharok the Wretched.",
      tier = ItemTier.RARE,
      baseValue = 12_000_000L,
      slot = EquipmentSlot.HEAD,
      defenceMelee = 55,
      iconEmoji = "🪖"
    ),
    ItemDefinition(
      id = "dharok_platebody",
      name = "Dharok's Platebody",
      examine = "Heavy barrows platebody. Part of the Dharok set that multiplies damage as HP lowers!",
      tier = ItemTier.RARE,
      baseValue = 28_000_000L,
      slot = EquipmentSlot.BODY,
      defenceMelee = 122,
      iconEmoji = "🛡️"
    ),
    ItemDefinition(
      id = "dharok_platelegs",
      name = "Dharok's Platelegs",
      examine = "Rusted barrows platelegs of Dharok.",
      tier = ItemTier.RARE,
      baseValue = 24_000_000L,
      slot = EquipmentSlot.LEGS,
      defenceMelee = 107,
      iconEmoji = "👖"
    ),
    ItemDefinition(
      id = "dharok_greataxe",
      name = "Dharok's Greataxe",
      examine = "A brutal two-handed battleaxe. When at low HP, hits can exceed 100!",
      tier = ItemTier.RARE,
      baseValue = 35_000_000L,
      slot = EquipmentSlot.WEAPON,
      attackSlash = 103,
      strengthBonus = 105,
      attackSpeedTicks = 7,
      iconEmoji = "🪓"
    ),

    // Ancestral Robes
    ItemDefinition(
      id = "ancestral_hat",
      name = "Ancestral Hat",
      examine = "Ancient sorcerer's hat infused with Raids magic.",
      tier = ItemTier.LEGENDARY,
      baseValue = 75_000_000L,
      slot = EquipmentSlot.HEAD,
      attackMagic = 15,
      defenceMagic = 12,
      iconEmoji = "🧙"
    ),
    ItemDefinition(
      id = "ancestral_robe_top",
      name = "Ancestral Robe Top",
      examine = "A magnificent robe top that enhances magic damage output.",
      tier = ItemTier.LEGENDARY,
      baseValue = 195_000_000L,
      slot = EquipmentSlot.BODY,
      attackMagic = 35,
      defenceMagic = 30,
      iconEmoji = "👘"
    ),
    ItemDefinition(
      id = "ancestral_robe_bottom",
      name = "Ancestral Robe Bottom",
      examine = "Flowing silk robe bottoms radiating mystic power.",
      tier = ItemTier.LEGENDARY,
      baseValue = 175_000_000L,
      slot = EquipmentSlot.LEGS,
      attackMagic = 26,
      defenceMagic = 24,
      iconEmoji = "👖"
    ),
    ItemDefinition("bronze_axe", "Bronze axe", "A basic woodcutting axe.", ItemTier.COMMON, 100L, slot = EquipmentSlot.WEAPON, attackBonus = 3, strengthBonus = 3, levelRequirement = 1, iconEmoji = "🪓"),
    ItemDefinition("iron_axe", "Iron axe", "An iron woodcutting axe. Shortens chop ticks by 1.", ItemTier.COMMON, 500L, slot = EquipmentSlot.WEAPON, attackBonus = 5, strengthBonus = 4, levelRequirement = 1, iconEmoji = "🪓"),
    ItemDefinition("steel_axe", "Steel axe", "A steel woodcutting axe.", ItemTier.COMMON, 1200L, slot = EquipmentSlot.WEAPON, attackBonus = 9, strengthBonus = 7, levelRequirement = 5, skillRequirement = "Attack", iconEmoji = "🪓"),
    ItemDefinition("bronze_pickaxe", "Bronze pickaxe", "A basic mining pickaxe.", ItemTier.COMMON, 100L, slot = EquipmentSlot.WEAPON, attackBonus = 2, strengthBonus = 2, levelRequirement = 1, iconEmoji = "⛏️"),
    ItemDefinition("iron_pickaxe", "Iron pickaxe", "An iron mining pickaxe. Shortens mining ticks by 1.", ItemTier.COMMON, 500L, slot = EquipmentSlot.WEAPON, attackBonus = 4, strengthBonus = 3, levelRequirement = 1, iconEmoji = "⛏️"),
    ItemDefinition("steel_pickaxe", "Steel pickaxe", "A steel mining pickaxe.", ItemTier.COMMON, 1200L, slot = EquipmentSlot.WEAPON, attackBonus = 8, strengthBonus = 6, levelRequirement = 5, skillRequirement = "Attack", iconEmoji = "⛏️"),
    ItemDefinition("iron_dagger", "Iron dagger", "A short iron dagger.", ItemTier.COMMON, 35L, slot = EquipmentSlot.WEAPON, attackBonus = 7, attackStab = 7, attackSlash = 3, strengthBonus = 5, attackSpeedTicks = 4, levelRequirement = 1, skillRequirement = "Attack", iconEmoji = "🗡️"),
    ItemDefinition("steel_dagger", "Steel dagger", "A short steel dagger.", ItemTier.COMMON, 125L, slot = EquipmentSlot.WEAPON, attackBonus = 11, attackStab = 11, attackSlash = 5, strengthBonus = 8, attackSpeedTicks = 4, levelRequirement = 5, skillRequirement = "Attack", iconEmoji = "🗡️"),
    ItemDefinition("iron_sword", "Iron sword", "A razor sharp iron sword.", ItemTier.COMMON, 70L, slot = EquipmentSlot.WEAPON, attackBonus = 9, attackStab = 8, attackSlash = 9, strengthBonus = 8, attackSpeedTicks = 4, levelRequirement = 1, skillRequirement = "Attack", iconEmoji = "🗡️"),
    ItemDefinition("steel_sword", "Steel sword", "A razor sharp steel sword.", ItemTier.COMMON, 250L, slot = EquipmentSlot.WEAPON, attackBonus = 14, attackStab = 13, attackSlash = 14, strengthBonus = 12, attackSpeedTicks = 4, levelRequirement = 5, skillRequirement = "Attack", iconEmoji = "⚔️"),
    ItemDefinition("steel_full_helm", "Steel full helm", "A full steel helmet.", ItemTier.COMMON, 480L, slot = EquipmentSlot.HEAD, defenceBonus = 11, defenceMelee = 11, levelRequirement = 5, skillRequirement = "Defence", iconEmoji = "🪖"),
    ItemDefinition("steel_kiteshield", "Steel kiteshield", "A large steel shield.", ItemTier.COMMON, 650L, slot = EquipmentSlot.SHIELD, defenceBonus = 15, defenceMelee = 15, levelRequirement = 5, skillRequirement = "Defence", iconEmoji = "🛡️"),
    ItemDefinition("steel_platelegs", "Steel platelegs", "These look pretty protective.", ItemTier.COMMON, 800L, slot = EquipmentSlot.LEGS, defenceBonus = 18, defenceMelee = 18, levelRequirement = 5, skillRequirement = "Defence", iconEmoji = "👖"),
    ItemDefinition("steel_platebody", "Steel platebody", "Provides excellent protection.", ItemTier.COMMON, 1400L, slot = EquipmentSlot.BODY, defenceBonus = 32, defenceMelee = 32, levelRequirement = 5, skillRequirement = "Defence", iconEmoji = "🛡️"),
    ItemDefinition("small_fishing_net", "Small Fishing Net", "A small net used for catching raw shrimps and anchovies.", ItemTier.COMMON, 100L, iconEmoji = "🕸️"),
    ItemDefinition("fly_fishing_rod", "Fly Fishing Rod", "A fishing rod used with feathers for fly fishing.", ItemTier.COMMON, 500L, iconEmoji = "🎣"),
    ItemDefinition("feathers", "Feathers", "Stackable feathers used as bait for fly fishing and fletching arrows.", ItemTier.COMMON, 5L, isStackable = true, iconEmoji = "🪶"),
    ItemDefinition("logs", "Logs", "A bundle of standard logs.", ItemTier.COMMON, 10L, iconEmoji = "🪵"),
    ItemDefinition("oak_logs", "Oak Logs", "Logs cut from an oak tree.", ItemTier.COMMON, 40L, iconEmoji = "🪵"),
    ItemDefinition("willow_logs", "Willow Logs", "Logs cut from a willow tree.", ItemTier.COMMON, 80L, iconEmoji = "🪵"),
    ItemDefinition("copper_ore", "Copper Ore", "A chunk of unrefined copper ore.", ItemTier.COMMON, 15L, iconEmoji = "🪨"),
    ItemDefinition("tin_ore", "Tin Ore", "A chunk of unrefined tin ore.", ItemTier.COMMON, 15L, iconEmoji = "🪨"),
    ItemDefinition("iron_ore", "Iron Ore", "A chunk of unrefined iron ore.", ItemTier.COMMON, 45L, iconEmoji = "🪨"),
    ItemDefinition("coal_ore", "Coal", "A lump of coal.", ItemTier.COMMON, 120L, iconEmoji = "🪨"),
    ItemDefinition("bronze_bar", "Bronze bar", "A bar of smelted bronze.", ItemTier.COMMON, 30L, iconEmoji = "🥉"),
    ItemDefinition("iron_bar", "Iron bar", "A bar of smelted iron.", ItemTier.COMMON, 80L, iconEmoji = "⚪"),
    ItemDefinition("steel_bar", "Steel bar", "A bar of smelted steel.", ItemTier.COMMON, 250L, iconEmoji = "🔩"),
    ItemDefinition("hammer", "Hammer", "A hammer for smithing on an anvil.", ItemTier.COMMON, 10L, iconEmoji = "🔨"),
    ItemDefinition("knife", "Knife", "A sharp knife used for fletching.", ItemTier.COMMON, 10L, iconEmoji = "🔪"),
    ItemDefinition("needle", "Needle", "Used with thread to craft leather garments.", ItemTier.COMMON, 5L, iconEmoji = "🪡"),
    ItemDefinition("thread", "Thread", "A spool of sewing thread (5 uses).", ItemTier.COMMON, 5L, iconEmoji = "🧵"),
    ItemDefinition("cowhide", "Cowhide", "The raw hide of a cow. Can be tanned into leather.", ItemTier.COMMON, 150L, iconEmoji = "📜"),
    ItemDefinition("leather", "Leather", "Tanned leather hide ready for crafting.", ItemTier.COMMON, 20L, iconEmoji = "📜"),
    ItemDefinition("leather_cowl", "Leather cowl", "A snug leather hood.", ItemTier.COMMON, 24L, slot = EquipmentSlot.HEAD, defenceBonus = 3, defenceMelee = 3, defenceRanged = 3, levelRequirement = 1, iconEmoji = "🪖"),
    ItemDefinition("leather_body", "Leather body", "A sturdy leather torso piece.", ItemTier.COMMON, 52L, slot = EquipmentSlot.BODY, defenceBonus = 8, defenceMelee = 8, defenceRanged = 8, levelRequirement = 1, iconEmoji = "🥋"),
    ItemDefinition("leather_chaps", "Leather chaps", "A pair of flexible leather leggings.", ItemTier.COMMON, 40L, slot = EquipmentSlot.LEGS, defenceBonus = 4, defenceMelee = 4, defenceRanged = 4, levelRequirement = 1, iconEmoji = "👖"),
    ItemDefinition("flax", "Flax", "A bunch of freshly picked flax plant fibers.", ItemTier.COMMON, 15L, iconEmoji = "🌾"),
    ItemDefinition("bowstring", "Bowstring", "A strong spun bowstring for stringing unstrung bows.", ItemTier.COMMON, 40L, iconEmoji = "🧶"),
    ItemDefinition("arrow_shafts", "Arrow shafts", "Arrow shafts cut from wooden logs.", ItemTier.COMMON, 1L, isStackable = true, iconEmoji = "🥢"),
    ItemDefinition("headless_arrows", "Headless arrows", "Arrow shafts with feathers attached.", ItemTier.COMMON, 2L, isStackable = true, iconEmoji = "🥢"),
    ItemDefinition("bronze_arrowtips", "Bronze arrowtips", "Arrowtips forged from bronze.", ItemTier.COMMON, 1L, isStackable = true, iconEmoji = "🔺"),
    ItemDefinition("iron_arrowtips", "Iron arrowtips", "Arrowtips forged from iron.", ItemTier.COMMON, 3L, isStackable = true, iconEmoji = "🔺"),
    ItemDefinition("steel_arrowtips", "Steel arrowtips", "Arrowtips forged from steel.", ItemTier.COMMON, 6L, isStackable = true, iconEmoji = "🔺"),
    ItemDefinition("shortbow_u", "Shortbow (u)", "An unstrung shortbow.", ItemTier.COMMON, 25L, iconEmoji = "🪵"),
    ItemDefinition("longbow_u", "Longbow (u)", "An unstrung longbow.", ItemTier.COMMON, 45L, iconEmoji = "🪵"),
    ItemDefinition("oak_shortbow_u", "Oak shortbow (u)", "An unstrung oak shortbow.", ItemTier.COMMON, 80L, iconEmoji = "🪵"),
    ItemDefinition("oak_longbow_u", "Oak longbow (u)", "An unstrung oak longbow.", ItemTier.COMMON, 150L, iconEmoji = "🪵"),
    ItemDefinition("shortbow", "Shortbow", "A short wooden bow.", ItemTier.COMMON, 50L, slot = EquipmentSlot.WEAPON, levelRequirement = 1, skillRequirement = "Ranged", attackRanged = 8, attackSpeedTicks = 4, iconEmoji = "🏹"),
    ItemDefinition("longbow", "Longbow", "A long wooden bow.", ItemTier.COMMON, 80L, slot = EquipmentSlot.WEAPON, levelRequirement = 1, skillRequirement = "Ranged", attackRanged = 10, attackSpeedTicks = 5, iconEmoji = "🏹"),
    ItemDefinition("oak_shortbow", "Oak shortbow", "A shortbow crafted from oak.", ItemTier.COMMON, 120L, slot = EquipmentSlot.WEAPON, levelRequirement = 5, skillRequirement = "Ranged", attackRanged = 14, attackSpeedTicks = 4, iconEmoji = "🏹"),
    ItemDefinition("oak_longbow", "Oak longbow", "A longbow crafted from oak.", ItemTier.COMMON, 220L, slot = EquipmentSlot.WEAPON, levelRequirement = 5, skillRequirement = "Ranged", attackRanged = 18, attackSpeedTicks = 5, iconEmoji = "🏹"),
    ItemDefinition("bronze_arrow", "Bronze arrow", "Arrows with bronze tips.", ItemTier.COMMON, 3L, isStackable = true, slot = EquipmentSlot.AMMO, rangedStrengthBonus = 7, levelRequirement = 1, iconEmoji = "🎯"),
    ItemDefinition("iron_arrow", "Iron arrow", "Arrows with iron tips.", ItemTier.COMMON, 8L, isStackable = true, slot = EquipmentSlot.AMMO, rangedStrengthBonus = 10, levelRequirement = 1, iconEmoji = "🎯"),
    ItemDefinition("steel_arrow", "Steel arrow", "Arrows with steel tips.", ItemTier.COMMON, 18L, isStackable = true, slot = EquipmentSlot.AMMO, rangedStrengthBonus = 16, levelRequirement = 5, iconEmoji = "🎯"),
    // Runes
    ItemDefinition("air_rune", "Air rune", "One of the four basic elemental runes.", ItemTier.COMMON, 4L, isStackable = true, iconEmoji = "💨"),
    ItemDefinition("water_rune", "Water rune", "One of the four basic elemental runes.", ItemTier.COMMON, 4L, isStackable = true, iconEmoji = "💧"),
    ItemDefinition("earth_rune", "Earth rune", "One of the four basic elemental runes.", ItemTier.COMMON, 4L, isStackable = true, iconEmoji = "🪨"),
    ItemDefinition("fire_rune", "Fire rune", "One of the four basic elemental runes.", ItemTier.COMMON, 4L, isStackable = true, iconEmoji = "🔥"),
    ItemDefinition("mind_rune", "Mind rune", "Used for basic strike spells.", ItemTier.COMMON, 3L, isStackable = true, iconEmoji = "🧠"),
    ItemDefinition("chaos_rune", "Chaos rune", "Used for combat bolt spells.", ItemTier.COMMON, 90L, isStackable = true, iconEmoji = "🌀"),
    ItemDefinition("nature_rune", "Nature rune", "Used for transmutation and alchemy.", ItemTier.COMMON, 180L, isStackable = true, iconEmoji = "🍃"),
    ItemDefinition("law_rune", "Law rune", "Used for teleportation spells.", ItemTier.COMMON, 240L, isStackable = true, iconEmoji = "⚖️"),
    // Staves
    ItemDefinition("staff_basic", "Staff", "A basic wooden staff.", ItemTier.COMMON, 15L, slot = EquipmentSlot.WEAPON, attackMagic = 4, attackSpeedTicks = 5, iconEmoji = "🦯"),
    ItemDefinition("staff_of_air", "Staff of air", "An elemental staff providing unlimited air runes.", ItemTier.COMMON, 150L, slot = EquipmentSlot.WEAPON, attackMagic = 10, attackSpeedTicks = 5, iconEmoji = "💨"),
    ItemDefinition("staff_of_water", "Staff of water", "An elemental staff providing unlimited water runes.", ItemTier.COMMON, 150L, slot = EquipmentSlot.WEAPON, attackMagic = 10, attackSpeedTicks = 5, iconEmoji = "💧"),
    ItemDefinition("staff_of_earth", "Staff of earth", "An elemental staff providing unlimited earth runes.", ItemTier.COMMON, 150L, slot = EquipmentSlot.WEAPON, attackMagic = 10, attackSpeedTicks = 5, iconEmoji = "🪨"),
    ItemDefinition("staff_of_fire", "Staff of fire", "An elemental staff providing unlimited fire runes.", ItemTier.COMMON, 150L, slot = EquipmentSlot.WEAPON, attackMagic = 10, attackSpeedTicks = 5, iconEmoji = "🔥"),
    // Wizard Gear
    ItemDefinition("wizard_hat", "Wizard hat", "A pointy blue wizard hat.", ItemTier.COMMON, 15L, slot = EquipmentSlot.HEAD, attackMagic = 2, defenceMagic = 2, iconEmoji = "🧙"),
    ItemDefinition("wizard_robe_top", "Wizard robe top", "A blue wizard robe top.", ItemTier.COMMON, 50L, slot = EquipmentSlot.BODY, attackMagic = 6, defenceMagic = 6, iconEmoji = "🧥"),
    ItemDefinition("wizard_robe_bottom", "Wizard robe skirt", "A blue wizard robe skirt.", ItemTier.COMMON, 40L, slot = EquipmentSlot.LEGS, attackMagic = 4, defenceMagic = 4, iconEmoji = "👗"),
    ItemDefinition("raw_shrimp", "Raw Shrimps", "Freshly caught raw shrimps.", ItemTier.COMMON, 12L, iconEmoji = "🦐"),
    ItemDefinition("raw_anchovies", "Raw Anchovies", "Freshly caught raw anchovies.", ItemTier.COMMON, 25L, iconEmoji = "🐟"),
    ItemDefinition("raw_trout", "Raw Trout", "Freshly caught raw trout.", ItemTier.COMMON, 50L, iconEmoji = "🐟"),
    ItemDefinition("raw_salmon", "Raw Salmon", "Freshly caught raw salmon.", ItemTier.COMMON, 85L, iconEmoji = "🐟"),
    ItemDefinition("tinderbox", "Tinderbox", "Used to light fires.", ItemTier.COMMON, 50L, iconEmoji = "🔥"),
    ItemDefinition("burnt_fish", "Burnt Fish", "Some burnt fish.", ItemTier.COMMON, 0L, iconEmoji = "🐟"),
    ItemDefinition("shrimps", "Shrimps", "Some cooked shrimps.", ItemTier.COMMON, 15L, iconEmoji = "🦐"),
    ItemDefinition("anchovies", "Anchovies", "Some cooked anchovies.", ItemTier.COMMON, 30L, iconEmoji = "🐟"),
    ItemDefinition("trout", "Trout", "Some cooked trout.", ItemTier.COMMON, 60L, iconEmoji = "🐟"),
    ItemDefinition("salmon", "Salmon", "Some cooked salmon.", ItemTier.COMMON, 100L, iconEmoji = "🐟"),
    // Herblore Herbs, Potions & Ingredients
    ItemDefinition("grimy_guam", "Grimy guam leaf", "A foul-smelling dirty herb. Needs cleaning.", ItemTier.COMMON, 15L, iconEmoji = "🌿"),
    ItemDefinition("clean_guam", "Guam leaf", "A clean guam leaf.", ItemTier.COMMON, 25L, iconEmoji = "🍃"),
    ItemDefinition("grimy_tarromin", "Grimy tarromin", "A dirty tarromin herb.", ItemTier.COMMON, 40L, iconEmoji = "🌿"),
    ItemDefinition("clean_tarromin", "Tarromin", "A clean tarromin herb.", ItemTier.COMMON, 60L, iconEmoji = "🍃"),
    ItemDefinition("grimy_ranarr", "Grimy ranarr weed", "A valuable dirty ranarr herb.", ItemTier.UNCOMMON, 850L, iconEmoji = "🌿"),
    ItemDefinition("clean_ranarr", "Ranarr weed", "A clean ranarr weed. Used for prayer potions.", ItemTier.UNCOMMON, 1200L, iconEmoji = "🍃"),
    ItemDefinition("grimy_avantoe", "Grimy avantoe", "A dirty avantoe herb.", ItemTier.UNCOMMON, 1500L, iconEmoji = "🌿"),
    ItemDefinition("clean_avantoe", "Avantoe", "A clean avantoe herb.", ItemTier.UNCOMMON, 2100L, iconEmoji = "🍃"),
    ItemDefinition("grimy_torstol", "Grimy torstol", "A pristine dirty torstol herb.", ItemTier.RARE, 4500L, iconEmoji = "🌿"),
    ItemDefinition("clean_torstol", "Torstol", "A clean torstol herb. Used for divine brews.", ItemTier.RARE, 6200L, iconEmoji = "🍃"),
    ItemDefinition("vial_of_water", "Vial of water", "A vial filled with clear water.", ItemTier.COMMON, 10L, iconEmoji = "🧪"),
    ItemDefinition("eye_of_newt", "Eye of newt", "A secondary ingredient for attack potions.", ItemTier.COMMON, 12L, iconEmoji = "👁️"),
    ItemDefinition("limpwurt_root", "Limpwurt root", "A secondary ingredient for strength potions.", ItemTier.COMMON, 85L, iconEmoji = "🥔"),
    ItemDefinition("snape_grass", "Snape grass", "A secondary ingredient for prayer potions.", ItemTier.COMMON, 250L, iconEmoji = "🌾"),
    ItemDefinition("mort_myre_fungus", "Mort myre fungus", "A secondary ingredient for super energy potions.", ItemTier.COMMON, 400L, iconEmoji = "🍄"),
    ItemDefinition("crushed_nest", "Crushed nest", "A secondary ingredient for Saradomin brews.", ItemTier.UNCOMMON, 1800L, iconEmoji = "🪹"),
    ItemDefinition("guam_unf", "Guam potion (unf)", "Guam leaf mixed in a vial of water.", ItemTier.COMMON, 30L, iconEmoji = "🧪"),
    ItemDefinition("tarromin_unf", "Tarromin potion (unf)", "Tarromin mixed in a vial of water.", ItemTier.COMMON, 70L, iconEmoji = "🧪"),
    ItemDefinition("ranarr_unf", "Ranarr potion (unf)", "Ranarr weed mixed in a vial of water.", ItemTier.UNCOMMON, 1300L, iconEmoji = "🧪"),
    ItemDefinition("avantoe_unf", "Avantoe potion (unf)", "Avantoe mixed in a vial of water.", ItemTier.UNCOMMON, 2200L, iconEmoji = "🧪"),
    ItemDefinition("torstol_unf", "Torstol potion (unf)", "Torstol mixed in a vial of water.", ItemTier.RARE, 6500L, iconEmoji = "🧪"),
    ItemDefinition("attack_potion", "Attack potion (3)", "Increases Attack level by +10%.", ItemTier.COMMON, 250L, isConsumable = true, boostStat = "ATTACK", iconEmoji = "🧪"),
    ItemDefinition("strength_potion", "Strength potion (3)", "Increases Strength level by +10%.", ItemTier.COMMON, 500L, isConsumable = true, boostStat = "STRENGTH", iconEmoji = "🧪"),
    ItemDefinition("super_attack_potion", "Super attack (3)", "Increases Attack level by +18%.", ItemTier.UNCOMMON, 2500L, isConsumable = true, boostStat = "ATTACK_SUPER", iconEmoji = "🧪"),
    ItemDefinition("super_strength_potion", "Super strength (3)", "Increases Strength level by +19%.", ItemTier.UNCOMMON, 4500L, isConsumable = true, boostStat = "STRENGTH_SUPER", iconEmoji = "🧪"),
    ItemDefinition("super_defence_potion", "Super defence (3)", "Increases Defence level by +19%.", ItemTier.UNCOMMON, 4200L, isConsumable = true, boostStat = "DEFENCE_SUPER", iconEmoji = "🧪"),
    // Thieving Stalls & Seeds
    ItemDefinition("silk", "Silk", "A roll of fine soft silk.", ItemTier.COMMON, 120L, iconEmoji = "🧣"),
    ItemDefinition("fur", "Fur", "Warm soft animal fur.", ItemTier.COMMON, 250L, iconEmoji = "🦝"),
    ItemDefinition("silver_bar", "Silver bar", "A shiny bar of silver.", ItemTier.COMMON, 450L, iconEmoji = "🪙"),
    ItemDefinition("uncut_sapphire", "Uncut sapphire", "A deep blue precious uncut sapphire.", ItemTier.COMMON, 800L, iconEmoji = "💎"),
    ItemDefinition("uncut_emerald", "Uncut emerald", "A rich green precious uncut emerald.", ItemTier.UNCOMMON, 1800L, iconEmoji = "💎"),
    ItemDefinition("uncut_ruby", "Uncut ruby", "A fiery red precious uncut ruby.", ItemTier.RARE, 4200L, iconEmoji = "💎"),
    ItemDefinition("uncut_diamond", "Uncut diamond", "A brilliant radiant uncut diamond.", ItemTier.RARE, 12000L, iconEmoji = "💎"),
    ItemDefinition("guam_seed", "Guam seed", "A herb seed for planting.", ItemTier.COMMON, 50L, isStackable = true, iconEmoji = "🌱"),
    ItemDefinition("ranarr_seed", "Ranarr seed", "A rare herb seed for planting.", ItemTier.RARE, 18000L, isStackable = true, iconEmoji = "🌱"),
    ItemDefinition("torstol_seed", "Torstol seed", "A mythic herb seed for planting.", ItemTier.LEGENDARY, 65000L, isStackable = true, iconEmoji = "🌱"),
    // Special Attack Weapons
    ItemDefinition("dragon_dagger_p", "Dragon dagger (p++)", "A vicious dragon dagger coated in deadly poison.", ItemTier.RARE, 45000L, slot = EquipmentSlot.WEAPON, attackStab = 24, attackSlash = 15, strengthBonus = 24, attackSpeedTicks = 4, levelRequirement = 60, skillRequirement = "Attack", specialAttackCost = 25, specialAttackName = "Extra Slice", specialAttackDescription = "Strikes twice in rapid succession with +15% increased accuracy.", iconEmoji = "🗡️"),
    ItemDefinition("dragon_scimitar", "Dragon scimitar", "A curved dragon sword crafted in Ape Atoll.", ItemTier.RARE, 100000L, slot = EquipmentSlot.WEAPON, attackSlash = 67, attackStab = 8, strengthBonus = 66, attackSpeedTicks = 4, levelRequirement = 60, skillRequirement = "Attack", specialAttackCost = 55, specialAttackName = "Sever", specialAttackDescription = "Delivers a heavy slash with +25% accuracy that disables enemy protection prayers.", iconEmoji = "⚔️"),
    ItemDefinition("granite_maul", "Granite maul", "A heavy granite hammer capable of instant strike strikes.", ItemTier.RARE, 85000L, slot = EquipmentSlot.WEAPON, attackCrush = 81, strengthBonus = 85, attackSpeedTicks = 7, levelRequirement = 50, skillRequirement = "Strength", specialAttackCost = 50, specialAttackName = "Quick Hit", specialAttackDescription = "Instantly strikes your opponent without attack delay.", iconEmoji = "🔨"),
    // Multi-Region Skilling: Woodcutting Logs
    ItemDefinition("maple_logs", "Maple Logs", "Logs cut from a maple tree in Seers' Village.", ItemTier.COMMON, 120L, iconEmoji = "🪵"),
    ItemDefinition("yew_logs", "Yew Logs", "Durable logs cut from a mature yew tree.", ItemTier.UNCOMMON, 320L, iconEmoji = "🪵"),
    ItemDefinition("magic_logs", "Magic Logs", "Mystical glowing logs cut from an ancient magic tree.", ItemTier.RARE, 950L, iconEmoji = "✨"),
    // Multi-Region Skilling: Ores & Minerals
    ItemDefinition("clay", "Clay", "A lump of soft malleable clay. Ready for pottery.", ItemTier.COMMON, 20L, iconEmoji = "🧱"),
    ItemDefinition("silver_ore", "Silver Ore", "A chunk of unrefined silver ore.", ItemTier.COMMON, 65L, iconEmoji = "⚪"),
    ItemDefinition("gold_ore", "Gold Ore", "A glittering chunk of golden ore.", ItemTier.COMMON, 150L, iconEmoji = "🪙"),
    ItemDefinition("mithril_ore", "Mithril Ore", "A chunk of valuable blue mithril ore.", ItemTier.UNCOMMON, 240L, iconEmoji = "🔷"),
    ItemDefinition("adamantite_ore", "Adamantite Ore", "A hard chunk of greenish adamantite ore.", ItemTier.RARE, 600L, iconEmoji = "🟩"),
    ItemDefinition("runite_ore", "Runite Ore", "An extremely rare chunk of azure runite ore.", ItemTier.LEGENDARY, 2400L, iconEmoji = "💎"),
    // Smelted Bars
    ItemDefinition("silver_bar", "Silver Bar", "A bar of refined silver.", ItemTier.COMMON, 120L, iconEmoji = "⚪"),
    ItemDefinition("gold_bar", "Gold Bar", "A heavy bar of smelted pure gold.", ItemTier.COMMON, 220L, iconEmoji = "🪙"),
    ItemDefinition("mithril_bar", "Mithril Bar", "A bar of smelted mithril metal.", ItemTier.UNCOMMON, 450L, iconEmoji = "🔷"),
    ItemDefinition("adamantite_bar", "Adamantite Bar", "A bar of tempered adamantite metal.", ItemTier.RARE, 1100L, iconEmoji = "🟩"),
    ItemDefinition("runite_bar", "Runite Bar", "A legendary bar of smelted runite.", ItemTier.LEGENDARY, 4200L, iconEmoji = "💎"),
    // Multi-Region Skilling: Coastal & Ocean Catch
    ItemDefinition("raw_tuna", "Raw Tuna", "A raw ocean tuna.", ItemTier.COMMON, 60L, iconEmoji = "🐟"),
    ItemDefinition("tuna", "Tuna", "A cooked tuna. Restores 10 Hitpoints.", ItemTier.COMMON, 95L, iconEmoji = "🐟"),
    ItemDefinition("raw_lobster", "Raw Lobster", "A raw sea lobster caught in Catherby or Musa Point.", ItemTier.COMMON, 120L, iconEmoji = "🦞"),
    ItemDefinition("lobster", "Lobster", "A delicious cooked lobster. Restores 12 Hitpoints.", ItemTier.COMMON, 180L, iconEmoji = "🦞"),
    ItemDefinition("raw_swordfish", "Raw Swordfish", "A prized raw swordfish.", ItemTier.UNCOMMON, 220L, iconEmoji = "🗡️"),
    ItemDefinition("swordfish", "Swordfish", "A succulent cooked swordfish. Restores 14 Hitpoints.", ItemTier.UNCOMMON, 320L, iconEmoji = "🐟"),
    ItemDefinition("raw_shark", "Raw Shark", "A fierce raw deep-sea shark.", ItemTier.RARE, 450L, iconEmoji = "🦈"),
    ItemDefinition("shark", "Shark", "A hearty cooked shark steak. Restores 20 Hitpoints.", ItemTier.RARE, 750L, iconEmoji = "🦈"),
    ItemDefinition("raw_karambwan", "Raw Karambwan", "An exotic tropical octopus fish from Karamja.", ItemTier.UNCOMMON, 250L, iconEmoji = "🐙"),
    ItemDefinition("cooked_karambwan", "Cooked Karambwan", "Can be combo-eaten in 1 game tick! Restores 18 Hitpoints.", ItemTier.UNCOMMON, 420L, iconEmoji = "🐙"),
    // Multi-Region Skilling: Thieving & Plantation Goods
    ItemDefinition("banana", "Banana", "A sweet tropical fruit picked from Karamja plantation.", ItemTier.COMMON, 15L, iconEmoji = "🍌"),
    ItemDefinition("silk", "Silk", "Fine Ardougne woven silk stolen from the silk stall.", ItemTier.COMMON, 60L, iconEmoji = "🧣"),
    ItemDefinition("cake", "Cake", "A delicious baked cake with 3 slices. Restores 4 HP per slice.", ItemTier.COMMON, 50L, iconEmoji = "🍰"),
    ItemDefinition("chocolate_slice", "Chocolate Slice", "A rich slice of chocolate cake.", ItemTier.COMMON, 35L, iconEmoji = "🍫"),
    // Slayer & Boss Items
    ItemDefinition(
      id = "slayer_ring",
      name = "Slayer ring",
      examine = "A ring linked to your active Slayer assignment. Shows remaining kills on hover.",
      tier = ItemTier.UNCOMMON,
      baseValue = 5000L,
      slot = EquipmentSlot.RING,
      iconEmoji = "💍"
    ),
    ItemDefinition(
      id = "slayer_helm",
      name = "Slayer helm",
      examine = "Grants +10% Melee accuracy and damage against your Slayer task. Requires Defence 10 & Slayer 10.",
      tier = ItemTier.RARE,
      baseValue = 50000L,
      slot = EquipmentSlot.HEAD,
      levelRequirement = 10,
      skillRequirement = "Defence",
      defenceBonus = 8,
      defenceMelee = 8,
      defenceRanged = 6,
      defenceMagic = -2,
      strengthBonus = 2,
      taskBonus = 0.10f,
      iconEmoji = "🪖"
    ),
    ItemDefinition(
      id = "grimjaws_club",
      name = "Grimjaw's Club",
      examine = "A massive spiked war club wielded by Grimjaw the Goblin Warlord. Requires Attack 30.",
      tier = ItemTier.LEGENDARY,
      baseValue = 120000L,
      slot = EquipmentSlot.WEAPON,
      levelRequirement = 30,
      skillRequirement = "Attack",
      attackBonus = 65,
      attackCrush = 65,
      strengthBonus = 66,
      attackSpeedTicks = 5,
      iconEmoji = "🔨"
    ),
    ItemDefinition(
      id = "warlords_helm",
      name = "Warlord's Helm",
      examine = "A fearsome horned iron helm worn by goblin champions. Requires Defence 20.",
      tier = ItemTier.RARE,
      baseValue = 35000L,
      slot = EquipmentSlot.HEAD,
      levelRequirement = 20,
      skillRequirement = "Defence",
      defenceBonus = 6,
      defenceMelee = 6,
      defenceRanged = 5,
      defenceMagic = -3,
      strengthBonus = 3,
      iconEmoji = "🪖"
    ),
    ItemDefinition(
      id = "goblin_warlord_pet",
      name = "Goblin Warlord pet",
      examine = "A miniature goblin warlord that follows you obediently everywhere.",
      tier = ItemTier.MYTHIC,
      baseValue = 1000000L,
      iconEmoji = "👺"
    ),
    ItemDefinition(
      id = "steel_arrows",
      name = "Steel arrows",
      examine = "Arrows with steel tips.",
      tier = ItemTier.COMMON,
      baseValue = 18L,
      isStackable = true,
      slot = EquipmentSlot.AMMO,
      rangedStrengthBonus = 16,
      levelRequirement = 5,
      iconEmoji = "🎯"
    )
  ).associateBy { it.id }

  val BOSSES: List<BossDefinition> = listOf(
    BossDefinition(
      id = "nex",
      name = "Nex: The Zarosian God",
      combatLevel = 1001,
      maxHp = 3400,
      attackSpeedTicks = 4,
      maxHit = 68,
      attackStyle = "Magic & Ranged",
      description = "Zaros's most feared general. Masters Smoke, Shadow, Blood, Ice, and Zaros wrath phases.",
      bannerEmoji = "👑",
      phases = listOf(
        BossPhase("Smoke Phase", 1.0f, "Choke: Nex coughs noxious fumes, draining prayer!", "Magic", "Protect from Magic recommended"),
        BossPhase("Shadow Phase", 0.8f, "Shadow Smash: Shadow rifts spawn under you. Run or take 60+ damage!", "Ranged", "Keep moving!"),
        BossPhase("Blood Phase", 0.6f, "Blood Siphon: DO NOT ATTACK when Nex folds wings, or she heals!", "Magic", "Cease fire on siphon"),
        BossPhase("Ice Phase", 0.4f, "Contain This!: Traps you in an Ice Prison. Shatter stalagmites!", "Melee/Magic", "Protect from Melee"),
        BossPhase("Zaros Phase", 0.2f, "Taste my wrath!: Nex deflects attacks and gains +35% attack speed!", "Hybrid", "Flick Prayers rapidly")
      ),
      dropTable = listOf(
        DropItem("vanguard_platebody", 1, 1, 96, isRareBroadcast = true),
        DropItem("vanguard_platelegs", 1, 1, 96, isRareBroadcast = true),
        DropItem("vanguard_full_helm", 1, 1, 64, isRareBroadcast = true),
        DropItem("ancient_godsword", 1, 1, 128, isRareBroadcast = true),
        DropItem("ultra_mystery_box", 1, 1, 40, isRareBroadcast = true),
        DropItem("blood_money", 50, 200, 1),
        DropItem("coins", 5_000_000, 25_000_000, 1)
      ),
      bloodMoneyReward = 150,
      slayerXpReward = 12_500
    ),

    BossDefinition(
      id = "void_wyrm",
      name = "The Void Wyrm",
      combatLevel = 850,
      maxHp = 2800,
      attackSpeedTicks = 5,
      maxHit = 62,
      attackStyle = "Cosmic Magic",
      description = "Impact.gg signature world boss dwelling in the abyssal rift. Spits void fire and summons cosmic meteors.",
      bannerEmoji = "🐲",
      phases = listOf(
        BossPhase("Surface Phase", 1.0f, "Cosmic Breath: Releases a wave of purple plasma across the arena.", "Magic", "Protect from Magic"),
        BossPhase("Meteor Barrage", 0.65f, "Void Meteors fall from the sky. Massive area damage!", "Ranged", "Protect from Missiles"),
        BossPhase("Submerged Phase", 0.3f, "Burrows underground, causing violent seismic shocks.", "Melee", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("void_scythe", 1, 1, 75, isRareBroadcast = true),
        DropItem("dark_relic", 1, 1, 20, isRareBroadcast = true),
        DropItem("casket_50m", 1, 2, 35, isRareBroadcast = true),
        DropItem("impact_mystery_box", 1, 2, 25, isRareBroadcast = true),
        DropItem("blood_money", 75, 250, 1),
        DropItem("coins", 10_000_000, 35_000_000, 1)
      ),
      bloodMoneyReward = 200,
      slayerXpReward = 15_000
    ),

    BossDefinition(
      id = "corporeal_beast",
      name = "Corporeal Beast (Evolved)",
      combatLevel = 785,
      maxHp = 2200,
      attackSpeedTicks = 4,
      maxHit = 58,
      attackStyle = "Crush & Magic",
      description = "An ethereal monstrosity whose thick hide reduces standard weapons unless punctured with a spear or scythe.",
      bannerEmoji = "🦁",
      phases = listOf(
        BossPhase("Stomp Phase", 1.0f, "Body Stomp: Crushes anyone in melee distance with seismic weight.", "Melee", "Protect from Melee"),
        BossPhase("Dark Core Phase", 0.5f, "Dark Energy Core bounces around, siphoning player health and prayer!", "Magic", "Step away from Core")
      ),
      dropTable = listOf(
        DropItem("divine_spirit_shield", 1, 1, 128, isRareBroadcast = true),
        DropItem("elysian_spirit_shield", 1, 1, 128, isRareBroadcast = true),
        DropItem("impact_mystery_box", 1, 1, 30, isRareBroadcast = true),
        DropItem("blood_money", 40, 150, 1),
        DropItem("coins", 4_000_000, 18_000_000, 1)
      ),
      bloodMoneyReward = 120,
      slayerXpReward = 9_500
    ),

    BossDefinition(
      id = "infernal_alchemist",
      name = "Infernal Alchemist",
      combatLevel = 620,
      maxHp = 1950,
      attackSpeedTicks = 4,
      maxHit = 52,
      attackStyle = "Fire & Alchemy",
      description = "A crazed impact master alchemist who transmutes the arena into molten gold and volatile flasks.",
      bannerEmoji = "🧙‍♂️",
      phases = listOf(
        BossPhase("Molten Transmutation", 1.0f, "Hurls burning gold flasks that ignite tiles in flame.", "Magic", "Protect from Magic"),
        BossPhase("Overcharged Shield", 0.4f, "Activates an alchemical barrier reflecting 20% of received damage.", "Hybrid", "Use Special Attacks")
      ),
      dropTable = listOf(
        DropItem("twisted_bow_impact", 1, 1, 85, isRareBroadcast = true),
        DropItem("infernal_max_cape", 1, 1, 55, isRareBroadcast = true),
        DropItem("ultra_mystery_box", 1, 1, 45, isRareBroadcast = true),
        DropItem("blood_money", 50, 180, 1),
        DropItem("coins", 5_000_000, 20_000_000, 1)
      ),
      bloodMoneyReward = 140,
      slayerXpReward = 11_000
    ),

    BossDefinition(
      id = "corrupted_hunllef",
      name = "Corrupted Hunllef",
      combatLevel = 600,
      maxHp = 1600,
      attackSpeedTicks = 4,
      maxHit = 48,
      attackStyle = "Switching",
      description = "A crystalline beast that swaps prayer shields every 6 attacks and unleashes tracking tornadoes.",
      bannerEmoji = "🐺",
      phases = listOf(
        BossPhase("Ranged Shield", 1.0f, "Protects from Missiles. Use Melee or Magic!", "Ranged", "Protect from Missiles"),
        BossPhase("Magic Shield", 0.66f, "Protects from Magic. Use Melee or Ranged!", "Magic", "Protect from Magic"),
        BossPhase("Melee Shield", 0.33f, "Protects from Melee. Switch to Ranged or Magic!", "Melee", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("scythe_of_vitur_overcharged", 1, 1, 70, isRareBroadcast = true),
        DropItem("dragon_claws_or", 1, 1, 50, isRareBroadcast = true),
        DropItem("impact_mystery_box", 1, 1, 20, isRareBroadcast = true),
        DropItem("coins", 3_000_000, 12_000_000, 1)
      ),
      bloodMoneyReward = 110,
      slayerXpReward = 8_500
    ),

    BossDefinition(
      id = "king_black_dragon_elite",
      name = "King Black Dragon (Elite)",
      combatLevel = 420,
      maxHp = 1200,
      attackSpeedTicks = 4,
      maxHit = 42,
      attackStyle = "Triple Dragonfire",
      description = "The ancient three-headed monarch of dragons. Breathes toxic venom, freezing frost, and searing flame.",
      bannerEmoji = "🐉",
      phases = listOf(
        BossPhase("Tri-Flame", 1.0f, "Breathes fiery, icy, and poisonous dragon breath simultaneously.", "Hybrid", "Protect from Magic / Melee")
      ),
      dropTable = listOf(
        DropItem("dragon_claws_or", 1, 1, 45, isRareBroadcast = true),
        DropItem("korasi_sword", 1, 1, 50, isRareBroadcast = true),
        DropItem("casket_50m", 1, 1, 40, isRareBroadcast = true),
        DropItem("blood_money", 25, 90, 1),
        DropItem("coins", 2_000_000, 8_000_000, 1)
      ),
      bloodMoneyReward = 75,
      slayerXpReward = 6_000
    ),

    // Impact.gg Signature Flagship Bosses
    BossDefinition(
      id = "doom",
      name = "Doom: The Harbinger",
      combatLevel = 1250,
      maxHp = 4200,
      attackSpeedTicks = 4,
      maxHit = 64,
      attackStyle = "Apocalyptic Hellfire",
      description = "The supreme flagship endgame raid boss of Impact.gg. Rains meteors and erupts magma volcanos.",
      bannerEmoji = "🌋",
      phases = listOf(
        BossPhase("Hellfire Eruption", 1.0f, "Calls forth falling magma meteors. Flick Protect from Magic!", "Magic", "Protect from Magic"),
        BossPhase("Obsidian Cleave", 0.65f, "Swings devastating lava waves across the arena. Flick Protect from Melee!", "Melee", "Protect from Melee"),
        BossPhase("Apocalyptic Core", 0.30f, "Enter enrage: attack speed doubles and damage permeates all prayers!", "Hybrid", "High DPS / Special Attacks")
      ),
      dropTable = listOf(
        DropItem("doom_flame_scythe", 1, 1, 100, isRareBroadcast = true),
        DropItem("ultra_mystery_box", 1, 2, 40, isRareBroadcast = true),
        DropItem("vanguard_platebody", 1, 1, 60, isRareBroadcast = true),
        DropItem("blood_money", 100, 350, 1),
        DropItem("coins", 10_000_000, 35_000_000, 1)
      ),
      bloodMoneyReward = 250,
      slayerXpReward = 18_000
    ),

    BossDefinition(
      id = "yama",
      name = "Yama: Underworld Sovereign",
      combatLevel = 980,
      maxHp = 3200,
      attackSpeedTicks = 4,
      maxHit = 58,
      attackStyle = "Soul Magic & Slash",
      description = "The demonic ruler of the nether realm. Summons soul thralls and drains combat stats.",
      bannerEmoji = "👹",
      phases = listOf(
        BossPhase("Soul Siphon", 1.0f, "Fires spectral skulls that leach your prayer and hitpoints.", "Magic", "Protect from Magic"),
        BossPhase("Underworld Slam", 0.5f, "Slams massive demonic fists onto the platform.", "Melee", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("yama_soul_dagger", 1, 1, 80, isRareBroadcast = true),
        DropItem("ancestral_robe_top", 1, 1, 60, isRareBroadcast = true),
        DropItem("impact_mystery_box", 1, 1, 25, isRareBroadcast = true),
        DropItem("blood_money", 60, 200, 1),
        DropItem("coins", 6_000_000, 20_000_000, 1)
      ),
      bloodMoneyReward = 180,
      slayerXpReward = 14_000
    ),

    BossDefinition(
      id = "araxxor",
      name = "Araxxor: Noxious Mother",
      combatLevel = 850,
      maxHp = 2800,
      attackSpeedTicks = 4,
      maxHit = 54,
      attackStyle = "Venom & Webbing",
      description = "A gigantic noxious arachnid queen nesting deep in the Morytania caverns.",
      bannerEmoji = "🕷️",
      phases = listOf(
        BossPhase("Venomous Spit", 1.0f, "Spits lethal caustic acid pools across the chamber.", "Ranged", "Protect from Missiles"),
        BossPhase("Mirrorback Swarm", 0.5f, "Summons mirrorback spiders reflecting 50% damage back to you!", "Melee", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("nox_halberd", 1, 1, 75, isRareBroadcast = true),
        DropItem("avernic_defender", 1, 1, 55, isRareBroadcast = true),
        DropItem("casket_50m", 1, 1, 35, isRareBroadcast = true),
        DropItem("blood_money", 50, 160, 1),
        DropItem("coins", 5_000_000, 18_000_000, 1)
      ),
      bloodMoneyReward = 150,
      slayerXpReward = 12_000
    ),

    BossDefinition(
      id = "verzik_vitur",
      name = "Theatre of Blood: Verzik",
      combatLevel = 1040,
      maxHp = 3800,
      attackSpeedTicks = 4,
      maxHit = 60,
      attackStyle = "Sanguinesti Vampyric",
      description = "The bloodthirsty mistress of Castle Drakan. The final challenge of the Theatre of Blood raid.",
      bannerEmoji = "🧛‍♀️",
      phases = listOf(
        BossPhase("Pillar Throne", 1.0f, "Launches blood lightning balls while seated on her throne.", "Magic", "Protect from Magic"),
        BossPhase("Spider Metamorphosis", 0.65f, "Bounces across the arena releasing red exploding nylocas.", "Ranged", "Protect from Missiles"),
        BossPhase("Tornado Web", 0.35f, "Chases players with homing purple tornadoes and green acid.", "Melee", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("scythe_of_vitur_overcharged", 1, 1, 65, isRareBroadcast = true),
        DropItem("avernic_defender", 1, 1, 45, isRareBroadcast = true),
        DropItem("ultra_mystery_box", 1, 1, 30, isRareBroadcast = true),
        DropItem("blood_money", 80, 250, 1),
        DropItem("coins", 8_000_000, 25_000_000, 1)
      ),
      bloodMoneyReward = 200,
      slayerXpReward = 16_000
    ),

    BossDefinition(
      id = "great_olm",
      name = "Chambers of Xeric: Olm",
      combatLevel = 950,
      maxHp = 3000,
      attackSpeedTicks = 4,
      maxHit = 52,
      attackStyle = "Crystal & Fire Wall",
      description = "The ancient dragon salamander guarding the depths of Mount Quidamortem.",
      bannerEmoji = "🦎",
      phases = listOf(
        BossPhase("Left Claw & Crystals", 1.0f, "Falling stalactites and lightning lines sweep the room.", "Magic", "Protect from Magic"),
        BossPhase("Right Claw & Spheres", 0.6f, "Launches color-matching prayer spheres.", "Ranged", "Protect from Missiles"),
        BossPhase("Olm Enrage", 0.25f, "Both claws destroyed; Olm's head sweeps continuous crystal flame.", "Melee", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("twisted_bow_impact", 1, 1, 70, isRareBroadcast = true),
        DropItem("ancestral_robe_top", 1, 1, 50, isRareBroadcast = true),
        DropItem("ancestral_robe_bottom", 1, 1, 50, isRareBroadcast = true),
        DropItem("blood_money", 70, 220, 1),
        DropItem("coins", 7_000_000, 22_000_000, 1)
      ),
      bloodMoneyReward = 175,
      slayerXpReward = 13_500
    ),

    BossDefinition(
      id = "tumeken_warden",
      name = "Tombs of Amascut: Warden",
      combatLevel = 1100,
      maxHp = 3500,
      attackSpeedTicks = 4,
      maxHit = 62,
      attackStyle = "Ancient Solar Obelisk",
      description = "The towering mechanical god warden at the pinnacle of the Amascut necropolis.",
      bannerEmoji = "🏛️",
      phases = listOf(
        BossPhase("Obelisk Invocations", 1.0f, "Shoots crossing laser pyramids and charging spheres.", "Magic", "Protect from Magic"),
        BossPhase("Akkha & Zebak Ghosts", 0.65f, "Summons phantom mirages throwing javelins and poison spit.", "Ranged", "Protect from Missiles"),
        BossPhase("Enraged Floor Collapse", 0.25f, "The platform breaks down row by row while lightning strikes!", "Hybrid", "Protect from Melee")
      ),
      dropTable = listOf(
        DropItem("tumeken_shadow", 1, 1, 75, isRareBroadcast = true),
        DropItem("ultra_mystery_box", 1, 1, 35, isRareBroadcast = true),
        DropItem("vanguard_full_helm", 1, 1, 55, isRareBroadcast = true),
        DropItem("blood_money", 85, 260, 1),
        DropItem("coins", 8_000_000, 28_000_000, 1)
      ),
      bloodMoneyReward = 210,
      slayerXpReward = 16_500
    )
  )

  fun getItem(id: String): ItemDefinition {
    return ITEMS[id] ?: ItemDefinition(
      id = id,
      name = id.replace("_", " ").replaceFirstChar { it.uppercase() },
      examine = "A mysterious item.",
      tier = ItemTier.COMMON,
      baseValue = 1000L,
      iconEmoji = "📦"
    )
  }

  fun getBoss(id: String): BossDefinition? {
    return BOSSES.find { it.id == id }
  }

  val COMBAT_NPCS: Map<String, NpcCombatConfig>
    get() = GameConfig.COMBAT_NPCS

  val RESOURCES: Map<String, ResourceNodeDefinition>
    get() = GameConfig.RESOURCES
}

data class NpcConfig(
  val type: String,
  val name: String,
  val emoji: String,
  val examine: String,
  val combatLevel: Int = 0,
  val maxHp: Int = 100,
  val attackSpeed: Int = 4,
  val maxHit: Int = 1,
  val attackLevel: Int = 1,
  val strengthLevel: Int = 1,
  val defenceLevel: Int = 1,
  val defBonus: Int = 0,
  val aggressive: Boolean = false,
  val aggroRange: Int = 0,
  val wanderRange: Int = 3,
  val respawnTicks: Int = 30,
  val drops: List<DropItem> = emptyList()
)

data class ObjectConfig(
  val type: String,
  val name: String,
  val emoji: String,
  val examine: String,
  val xpAmount: Long = 0L,
  val skillType: String = ""
)

data class FishingCatch(
  val requiredLevel: Int,
  val xpAwarded: Float,
  val itemId: String
)

data class ResourceNodeDefinition(
  val id: String,
  val skillName: String,
  val requiredLevel: Int,
  val xpAwarded: Float,
  val rewardedItem: String,
  val lowChance: Float,
  val highChance: Float,
  val baseIntervalTicks: Int,
  val toolRequiredPrefix: String, // "axe", "pickaxe", "net", "rod"
  val depletionChance: Float,
  val respawnTicks: Int,
  val actionName: String,
  val catches: List<FishingCatch> = emptyList()
)

object GameConfig {
  val ITEMS = GameCatalog.ITEMS
  
  val NPCS = mapOf(
    "npc_banker" to NpcConfig("npc_banker", "Banker", "🧑‍💼", "A Banker ready to look after your gold.", 0, 100),
    "npc_banker_catherby" to NpcConfig("npc_banker_catherby", "Catherby Banker", "🧑‍💼", "A friendly seaside banker guarding the Catherby vault.", 0, 100),
    "npc_banker_draynor" to NpcConfig("npc_banker_draynor", "Willowdale Banker", "🧑‍💼", "A vigilant banker guarding the Willowdale vault.", 0, 100),
    "npc_banker_karamja" to NpcConfig("npc_banker_karamja", "Palm Island Banker", "🧑‍💼", "Manages the tropical Musa Point vault.", 0, 100),
    "npc_banker_ardougne" to NpcConfig("npc_banker_ardougne", "Westport Banker", "🧑‍💼", "Guards the wealthy Royal Bank of East Westport.", 0, 100),
    "npc_master_farmer" to NpcConfig("npc_master_farmer", "Master Farmer", "👨‍🌾", "A knowledgeable farmer carrying various herb and allotment seeds.", 0, 100),
    "npc_knight_ardougne" to NpcConfig("npc_knight_ardougne", "Knight of Westport", "⚔️", "A chivalrous knight patrolling the marketplace.", 46, 60),
    "npc_customs_officer" to NpcConfig("npc_customs_officer", "Customs Officer", "👮", "Checks ships traveling between Port Sarim and Musa Point.", 0, 100),
    "npc_duradel" to NpcConfig("npc_duradel", "Duradel (Slayer Master)", "💀", "The most dangerous Slayer master in Eldara.", 0, 100),
    "npc_wise_old_man" to NpcConfig("npc_wise_old_man", "Eldritch Sage", "🧙", "A legendary adventurer who seems to know a lot.", 0, 100),
    "npc_town_crier" to NpcConfig("npc_town_crier", "Herald", "📢", "He shouts out news and updates to all citizens.", 0, 100),
    "npc_guide" to NpcConfig("npc_guide", "Oakvale Guide", "🧙", "Provides helpful guidelines and directions for newcomers.", 0, 100),
    "npc_shop_aubury" to NpcConfig("npc_shop_aubury", "Arcane Merchant", "🧙", "Sells magical runes and can teleport you to the Rune Essence Mine.", 0, 100),
    "npc_sir_tiffy" to NpcConfig("npc_sir_tiffy", "Knight Commander Tiffy", "👴", "A sprightly old knight resting on a park bench.", 0, 100),
    "npc_shop_shantay" to NpcConfig("npc_shop_shantay", "Shantay", "👳", "Controls the pass to the dangerous desert region.", 0, 100),
    "chicken" to NpcConfig("chicken", "Chicken", "🐔", "A noisy bird.", 1, 3, 4, 1, 1, 1, 1, 0, false, 0, 3, 25),
    "giant_rat" to NpcConfig("giant_rat", "Giant Rat", "🐀", "A large rodent.", 3, 5, 4, 1, 3, 3, 3, 0, true, 3, 4, 30),
    "goblin" to NpcConfig("goblin", "Goblin", "🧌", "An ugly green creature.", 5, 5, 4, 2, 5, 5, 5, 2, false, 0, 4, 30),
    "cow" to NpcConfig("cow", "Cow", "🐄", "Moo!", 2, 8, 4, 1, 2, 2, 2, 0, false, 0, 3, 30),
    "npc_shopkeeper_smithing" to NpcConfig("npc_shopkeeper_smithing", "Haf (Blacksmith)", "⚒️", "The master blacksmith of Brindle. Buys and sells ores, bars, and hammers.", 0, 100),
    "npc_tanner" to NpcConfig("npc_tanner", "Ellis (Tanner)", "📜", "Tans raw cowhides into soft crafting leather for 1 coin each.", 0, 100)
  )

  val OBJECTS = mapOf(
    "bank_booth" to ObjectConfig("bank_booth", "Bank Booth", "🏦", "A secure booth for interacting with your bank account."),
    "bank_chest" to ObjectConfig("bank_chest", "Bank Chest", "🏦", "A heavy steel chest for quick bank vault access."),
    "furnace" to ObjectConfig("furnace", "Furnace", "🔥", "A hot blazing furnace used for smelting ores into bars."),
    "anvil" to ObjectConfig("anvil", "Anvil", "⚒️", "A heavy iron anvil used for smithing weapons and armours."),
    "spinning_wheel" to ObjectConfig("spinning_wheel", "Spinning Wheel", "🧶", "A wooden spinning wheel used to spin flax fibers into bowstrings."),
    "flax_plant" to ObjectConfig("flax_plant", "Flax", "🌾", "A field of soft flax plants ready for harvesting."),
    "altar" to ObjectConfig("altar", "Altar", "✨", "A sacred altar where you can recharge your Prayer points.", 250L, "Prayer"),
    "yew_tree" to ObjectConfig("yew_tree", "Yew Tree", "🌳", "A majestic yew tree rich in durable yew logs.", 175L, "Woodcutting"),
    "maple_tree" to ObjectConfig("maple_tree", "Maple Tree", "🍁", "A tall autumnal maple tree.", 100L, "Woodcutting"),
    "magic_tree" to ObjectConfig("magic_tree", "Magic Tree", "✨", "A mystical magic tree with iridescent leaves.", 250L, "Woodcutting"),
    "runite_rock" to ObjectConfig("runite_rock", "Runite Rock", "🪨", "A sparkling rock vein containing highly prized runite ore.", 125L, "Mining"),
    "adamantite_rock" to ObjectConfig("adamantite_rock", "Adamantite Rock", "🪨", "A hard greenish rock vein rich in adamantite ore.", 95L, "Mining"),
    "mithril_rock" to ObjectConfig("mithril_rock", "Mithril Rock", "🪨", "A shining blue rock vein containing mithril ore.", 80L, "Mining"),
    "gold_rock" to ObjectConfig("gold_rock", "Gold Rock", "🪨", "A glistening vein of pure gold ore.", 65L, "Mining"),
    "gem_rock" to ObjectConfig("gem_rock", "Gem Rock", "💎", "A rare rock vein containing uncut precious gems.", 65L, "Mining"),
    "baker_stall" to ObjectConfig("baker_stall", "Baker's Stall", "🥖", "Freshly baked bread, cakes, and pastries ready for thieving."),
    "silk_stall" to ObjectConfig("silk_stall", "Silk Stall", "🧣", "Luxurious silk bolts from the Ardougne weavers."),
    "silver_stall" to ObjectConfig("silver_stall", "Silver Stall", "🪙", "Valuable silver crafts on display."),
    "seed_stall" to ObjectConfig("seed_stall", "Seed Stall", "🌱", "Draynor market stall selling valuable farming seeds.")
  )

  val RESOURCES = mapOf(
    "tree" to ResourceNodeDefinition(
      id = "tree",
      skillName = "Woodcutting",
      requiredLevel = 1,
      xpAwarded = 25f,
      rewardedItem = "logs",
      lowChance = 0.25f,
      highChance = 0.9f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "axe",
      depletionChance = 1.0f,
      respawnTicks = 10,
      actionName = "Chop down"
    ),
    "oak_tree" to ResourceNodeDefinition(
      id = "oak_tree",
      skillName = "Woodcutting",
      requiredLevel = 15,
      xpAwarded = 37.5f,
      rewardedItem = "oak_logs",
      lowChance = 0.15f,
      highChance = 0.6f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "axe",
      depletionChance = 0.12f,
      respawnTicks = 25,
      actionName = "Chop down"
    ),
    "willow_tree" to ResourceNodeDefinition(
      id = "willow_tree",
      skillName = "Woodcutting",
      requiredLevel = 30,
      xpAwarded = 67.5f,
      rewardedItem = "willow_logs",
      lowChance = 0.12f,
      highChance = 0.5f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "axe",
      depletionChance = 0.10f,
      respawnTicks = 20,
      actionName = "Chop down"
    ),
    "copper_rock" to ResourceNodeDefinition(
      id = "copper_rock",
      skillName = "Mining",
      requiredLevel = 1,
      xpAwarded = 17.5f,
      rewardedItem = "copper_ore",
      lowChance = 0.3f,
      highChance = 0.85f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 4,
      actionName = "Mine"
    ),
    "tin_rock" to ResourceNodeDefinition(
      id = "tin_rock",
      skillName = "Mining",
      requiredLevel = 1,
      xpAwarded = 17.5f,
      rewardedItem = "tin_ore",
      lowChance = 0.3f,
      highChance = 0.85f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 4,
      actionName = "Mine"
    ),
    "iron_rock" to ResourceNodeDefinition(
      id = "iron_rock",
      skillName = "Mining",
      requiredLevel = 15,
      xpAwarded = 35f,
      rewardedItem = "iron_ore",
      lowChance = 0.2f,
      highChance = 0.6f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 9,
      actionName = "Mine"
    ),
    "coal_rock" to ResourceNodeDefinition(
      id = "coal_rock",
      skillName = "Mining",
      requiredLevel = 30,
      xpAwarded = 50f,
      rewardedItem = "coal_ore",
      lowChance = 0.12f,
      highChance = 0.4f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 50,
      actionName = "Mine"
    ),
    "net_spot" to ResourceNodeDefinition(
      id = "net_spot",
      skillName = "Fishing",
      requiredLevel = 1,
      xpAwarded = 10f,
      rewardedItem = "raw_shrimp",
      lowChance = 0.25f,
      highChance = 0.75f,
      baseIntervalTicks = 5,
      toolRequiredPrefix = "net",
      depletionChance = 0.0f,
      respawnTicks = 0,
      actionName = "Net",
      catches = listOf(
        FishingCatch(1, 10f, "raw_shrimp"),
        FishingCatch(15, 40f, "raw_anchovies")
      )
    ),
    "fly_fishing_spot" to ResourceNodeDefinition(
      id = "fly_fishing_spot",
      skillName = "Fishing",
      requiredLevel = 20,
      xpAwarded = 50f,
      rewardedItem = "raw_trout",
      lowChance = 0.20f,
      highChance = 0.65f,
      baseIntervalTicks = 5,
      toolRequiredPrefix = "rod",
      depletionChance = 0.0f,
      respawnTicks = 0,
      actionName = "Fly-fish",
      catches = listOf(
        FishingCatch(20, 50f, "raw_trout"),
        FishingCatch(30, 70f, "raw_salmon")
      )
    ),
    "lobster_spot" to ResourceNodeDefinition(
      id = "lobster_spot",
      skillName = "Fishing",
      requiredLevel = 40,
      xpAwarded = 90f,
      rewardedItem = "raw_lobster",
      lowChance = 0.18f,
      highChance = 0.55f,
      baseIntervalTicks = 5,
      toolRequiredPrefix = "cage",
      depletionChance = 0.0f,
      respawnTicks = 0,
      actionName = "Cage",
      catches = listOf(
        FishingCatch(40, 90f, "raw_lobster")
      )
    ),
    "harpoon_spot" to ResourceNodeDefinition(
      id = "harpoon_spot",
      skillName = "Fishing",
      requiredLevel = 35,
      xpAwarded = 80f,
      rewardedItem = "raw_tuna",
      lowChance = 0.15f,
      highChance = 0.50f,
      baseIntervalTicks = 5,
      toolRequiredPrefix = "harpoon",
      depletionChance = 0.0f,
      respawnTicks = 0,
      actionName = "Harpoon",
      catches = listOf(
        FishingCatch(35, 80f, "raw_tuna"),
        FishingCatch(50, 100f, "raw_swordfish"),
        FishingCatch(76, 110f, "raw_shark")
      )
    ),
    "karambwan_spot" to ResourceNodeDefinition(
      id = "karambwan_spot",
      skillName = "Fishing",
      requiredLevel = 65,
      xpAwarded = 105f,
      rewardedItem = "raw_karambwan",
      lowChance = 0.20f,
      highChance = 0.60f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "vessel",
      depletionChance = 0.0f,
      respawnTicks = 0,
      actionName = "Fish",
      catches = listOf(
        FishingCatch(65, 105f, "raw_karambwan")
      )
    ),
    "maple_tree" to ResourceNodeDefinition(
      id = "maple_tree",
      skillName = "Woodcutting",
      requiredLevel = 45,
      xpAwarded = 100f,
      rewardedItem = "maple_logs",
      lowChance = 0.10f,
      highChance = 0.45f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "axe",
      depletionChance = 0.08f,
      respawnTicks = 35,
      actionName = "Chop down"
    ),
    "yew_tree" to ResourceNodeDefinition(
      id = "yew_tree",
      skillName = "Woodcutting",
      requiredLevel = 60,
      xpAwarded = 175f,
      rewardedItem = "yew_logs",
      lowChance = 0.08f,
      highChance = 0.35f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "axe",
      depletionChance = 0.05f,
      respawnTicks = 60,
      actionName = "Chop down"
    ),
    "magic_tree" to ResourceNodeDefinition(
      id = "magic_tree",
      skillName = "Woodcutting",
      requiredLevel = 75,
      xpAwarded = 250f,
      rewardedItem = "magic_logs",
      lowChance = 0.05f,
      highChance = 0.25f,
      baseIntervalTicks = 4,
      toolRequiredPrefix = "axe",
      depletionChance = 0.03f,
      respawnTicks = 120,
      actionName = "Chop down"
    ),
    "clay_rock" to ResourceNodeDefinition(
      id = "clay_rock",
      skillName = "Mining",
      requiredLevel = 1,
      xpAwarded = 15f,
      rewardedItem = "clay",
      lowChance = 0.35f,
      highChance = 0.85f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 4,
      actionName = "Mine"
    ),
    "silver_rock" to ResourceNodeDefinition(
      id = "silver_rock",
      skillName = "Mining",
      requiredLevel = 20,
      xpAwarded = 40f,
      rewardedItem = "silver_ore",
      lowChance = 0.18f,
      highChance = 0.55f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 20,
      actionName = "Mine"
    ),
    "gold_rock" to ResourceNodeDefinition(
      id = "gold_rock",
      skillName = "Mining",
      requiredLevel = 40,
      xpAwarded = 65f,
      rewardedItem = "gold_ore",
      lowChance = 0.12f,
      highChance = 0.45f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 40,
      actionName = "Mine"
    ),
    "mithril_rock" to ResourceNodeDefinition(
      id = "mithril_rock",
      skillName = "Mining",
      requiredLevel = 55,
      xpAwarded = 80f,
      rewardedItem = "mithril_ore",
      lowChance = 0.09f,
      highChance = 0.35f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 80,
      actionName = "Mine"
    ),
    "adamantite_rock" to ResourceNodeDefinition(
      id = "adamantite_rock",
      skillName = "Mining",
      requiredLevel = 70,
      xpAwarded = 95f,
      rewardedItem = "adamantite_ore",
      lowChance = 0.06f,
      highChance = 0.25f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 150,
      actionName = "Mine"
    ),
    "runite_rock" to ResourceNodeDefinition(
      id = "runite_rock",
      skillName = "Mining",
      requiredLevel = 85,
      xpAwarded = 125f,
      rewardedItem = "runite_ore",
      lowChance = 0.04f,
      highChance = 0.18f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 300,
      actionName = "Mine"
    ),
    "gem_rock" to ResourceNodeDefinition(
      id = "gem_rock",
      skillName = "Mining",
      requiredLevel = 40,
      xpAwarded = 65f,
      rewardedItem = "uncut_ruby",
      lowChance = 0.14f,
      highChance = 0.40f,
      baseIntervalTicks = 3,
      toolRequiredPrefix = "pickaxe",
      depletionChance = 1.0f,
      respawnTicks = 45,
      actionName = "Mine"
    )
  )

  val FIREMAKING_LOGS = mapOf(
    "logs" to FiremakingLogConfig("logs", 1, 40f, "Logs"),
    "oak_logs" to FiremakingLogConfig("oak_logs", 15, 60f, "Oak Logs"),
    "willow_logs" to FiremakingLogConfig("willow_logs", 30, 90f, "Willow Logs"),
    "maple_logs" to FiremakingLogConfig("maple_logs", 45, 135f, "Maple Logs"),
    "yew_logs" to FiremakingLogConfig("yew_logs", 60, 202.5f, "Yew Logs"),
    "magic_logs" to FiremakingLogConfig("magic_logs", 75, 303.8f, "Magic Logs")
  )

  val COOKING_FISH = mapOf(
    "raw_shrimp" to CookingFishConfig("raw_shrimp", "shrimps", 1, 30f, 34, 0.5f, 3, "shrimps"),
    "raw_anchovies" to CookingFishConfig("raw_anchovies", "anchovies", 15, 30f, 34, 0.5f, 1, "anchovies"),
    "raw_trout" to CookingFishConfig("raw_trout", "trout", 15, 70f, 50, 0.5f, 7, "trout"),
    "raw_salmon" to CookingFishConfig("raw_salmon", "salmon", 25, 90f, 58, 0.5f, 9, "salmon"),
    "raw_tuna" to CookingFishConfig("raw_tuna", "tuna", 30, 100f, 64, 0.5f, 10, "tuna"),
    "raw_lobster" to CookingFishConfig("raw_lobster", "lobster", 40, 120f, 74, 0.5f, 12, "lobster"),
    "raw_swordfish" to CookingFishConfig("raw_swordfish", "swordfish", 45, 140f, 86, 0.5f, 14, "swordfish"),
    "raw_shark" to CookingFishConfig("raw_shark", "shark", 80, 210f, 99, 0.5f, 20, "shark"),
    "raw_karambwan" to CookingFishConfig("raw_karambwan", "cooked_karambwan", 30, 190f, 99, 0.5f, 18, "karambwan"),
    "raw_chicken" to CookingFishConfig("raw_chicken", "cooked_chicken", 1, 30f, 34, 0.5f, 3, "chicken"),
    "raw_beef" to CookingFishConfig("raw_beef", "cooked_beef", 1, 30f, 34, 0.5f, 3, "beef"),
    "raw_rat_meat" to CookingFishConfig("raw_rat_meat", "cooked_rat_meat", 1, 30f, 34, 0.5f, 3, "meat")
  )

  val USE_ITEM_INTERACTIONS = mapOf(
    "tinderbox_on_logs" to UseItemInteraction("tinderbox", "item", "logs", "Light Logs"),
    "tinderbox_on_oak_logs" to UseItemInteraction("tinderbox", "item", "oak_logs", "Light Oak Logs"),
    "tinderbox_on_willow_logs" to UseItemInteraction("tinderbox", "item", "willow_logs", "Light Willow Logs"),
    
    "raw_shrimp_on_fire" to UseItemInteraction("raw_shrimp", "object", "fire", "Cook Raw Shrimps on Fire"),
    "raw_shrimp_on_range" to UseItemInteraction("raw_shrimp", "object", "cooking_range", "Cook Raw Shrimps on Range"),
    
    "raw_anchovies_on_fire" to UseItemInteraction("raw_anchovies", "object", "fire", "Cook Raw Anchovies on Fire"),
    "raw_anchovies_on_range" to UseItemInteraction("raw_anchovies", "object", "cooking_range", "Cook Raw Anchovies on Range"),
    
    "raw_trout_on_fire" to UseItemInteraction("raw_trout", "object", "fire", "Cook Raw Trout on Fire"),
    "raw_trout_on_range" to UseItemInteraction("raw_trout", "object", "cooking_range", "Cook Raw Trout on Range"),
    
    "raw_salmon_on_fire" to UseItemInteraction("raw_salmon", "object", "fire", "Cook Raw Salmon on Fire"),
    "raw_salmon_on_range" to UseItemInteraction("raw_salmon", "object", "cooking_range", "Cook Raw Salmon on Range"),

    "raw_chicken_on_fire" to UseItemInteraction("raw_chicken", "object", "fire", "Cook Raw Chicken on Fire"),
    "raw_chicken_on_range" to UseItemInteraction("raw_chicken", "object", "cooking_range", "Cook Raw Chicken on Range"),

    "raw_beef_on_fire" to UseItemInteraction("raw_beef", "object", "fire", "Cook Raw Beef on Fire"),
    "raw_beef_on_range" to UseItemInteraction("raw_beef", "object", "cooking_range", "Cook Raw Beef on Range"),

    "raw_rat_meat_on_fire" to UseItemInteraction("raw_rat_meat", "object", "fire", "Cook Raw Meat on Fire"),
    "raw_rat_meat_on_range" to UseItemInteraction("raw_rat_meat", "object", "cooking_range", "Cook Raw Meat on Range"),
    "bucket_on_cow" to UseItemInteraction("bucket", "npc", "cow", "Milk Cow"),

    // Fletching Interactions
    "knife_on_logs" to UseItemInteraction("knife", "item", "logs", "Fletch Logs"),
    "knife_on_oak_logs" to UseItemInteraction("knife", "item", "oak_logs", "Fletch Oak Logs"),
    "feathers_on_arrow_shafts" to UseItemInteraction("feathers", "item", "arrow_shafts", "Attach Feathers to Shafts"),
    "arrow_shafts_on_feathers" to UseItemInteraction("arrow_shafts", "item", "feathers", "Attach Feathers to Shafts"),
    "bronze_arrowtips_on_headless_arrows" to UseItemInteraction("bronze_arrowtips", "item", "headless_arrows", "Attach Bronze Arrowtips"),
    "iron_arrowtips_on_headless_arrows" to UseItemInteraction("iron_arrowtips", "item", "headless_arrows", "Attach Iron Arrowtips"),
    "steel_arrowtips_on_headless_arrows" to UseItemInteraction("steel_arrowtips", "item", "headless_arrows", "Attach Steel Arrowtips"),
    "bowstring_on_shortbow_u" to UseItemInteraction("bowstring", "item", "shortbow_u", "String Shortbow"),
    "bowstring_on_longbow_u" to UseItemInteraction("bowstring", "item", "longbow_u", "String Longbow"),
    "bowstring_on_oak_shortbow_u" to UseItemInteraction("bowstring", "item", "oak_shortbow_u", "String Oak Shortbow"),
    "bowstring_on_oak_longbow_u" to UseItemInteraction("bowstring", "item", "oak_longbow_u", "String Oak Longbow"),

    // Crafting Interactions
    "needle_on_leather" to UseItemInteraction("needle", "item", "leather", "Craft Leather Armour"),
    "thread_on_leather" to UseItemInteraction("thread", "item", "leather", "Craft Leather Armour"),
    "flax_on_spinning_wheel" to UseItemInteraction("flax", "object", "spinning_wheel", "Spin Flax into Bowstring"),
    "cowhide_on_tanner" to UseItemInteraction("cowhide", "npc", "npc_tanner", "Tan Cowhide"),

    // Smelting & Smithing Interactions
    "copper_ore_on_furnace" to UseItemInteraction("copper_ore", "object", "furnace", "Smelt Ore"),
    "tin_ore_on_furnace" to UseItemInteraction("tin_ore", "object", "furnace", "Smelt Ore"),
    "iron_ore_on_furnace" to UseItemInteraction("iron_ore", "object", "furnace", "Smelt Ore"),
    "coal_ore_on_furnace" to UseItemInteraction("coal_ore", "object", "furnace", "Smelt Ore"),
    "bronze_bar_on_anvil" to UseItemInteraction("bronze_bar", "object", "anvil", "Smith Bronze Bar"),
    "iron_bar_on_anvil" to UseItemInteraction("iron_bar", "object", "anvil", "Smith Iron Bar"),
    "steel_bar_on_anvil" to UseItemInteraction("steel_bar", "object", "anvil", "Smith Steel Bar")
  )

  val SKILLS = listOf(
    "Attack",
    "Strength",
    "Defence",
    "Hitpoints",
    "Ranged",
    "Prayer",
    "Magic",
    "Cooking",
    "Woodcutting",
    "Fishing",
    "Mining",
    "Smithing",
    "Crafting",
    "Fletching",
    "Herblore",
    "Thieving",
    "Slayer",
    "Runecraft",
    "Firemaking"
  )

  val COMBAT_NPCS = mapOf(
    "chicken" to NpcCombatConfig(
      id = "chicken",
      name = "Chicken",
      combatLevel = 1,
      hp = 3,
      attackSpeed = 4,
      maxHit = 1,
      attackLevel = 1,
      strengthLevel = 1,
      defenceLevel = 1,
      defBonus = 0,
      aggressive = false,
      aggroRange = 0,
      wanderRange = 2,
      respawnTicks = 25,
      emoji = "🐓",
      examineText = "A cute little chicken.",
      alwaysDrops = listOf("bones", "raw_chicken"),
      dropTable = listOf(
        NpcDropEntry(itemId = "feathers", qtyMin = 5, qtyMax = 15, chance = 0.5f)
      )
    ),
    "giant_rat" to NpcCombatConfig(
      id = "giant_rat",
      name = "Giant rat",
      combatLevel = 3,
      hp = 5,
      attackSpeed = 4,
      maxHit = 1,
      attackLevel = 3,
      strengthLevel = 3,
      defenceLevel = 3,
      defBonus = 0,
      aggressive = true,
      aggroRange = 3,
      wanderRange = 2,
      respawnTicks = 30,
      emoji = "🐀",
      examineText = "A disgusting rodent.",
      alwaysDrops = listOf("bones"),
      dropTable = listOf(
        NpcDropEntry(itemId = "raw_rat_meat", qtyMin = 1, qtyMax = 1, chance = 0.5f)
      )
    ),
    "goblin" to NpcCombatConfig(
      id = "goblin",
      name = "Goblin",
      combatLevel = 5,
      hp = 5,
      attackSpeed = 4,
      maxHit = 2,
      attackLevel = 5,
      strengthLevel = 5,
      defenceLevel = 5,
      defBonus = 0,
      magicDefBonus = -5,
      rangedDefBonus = 2,
      aggressive = false,
      aggroRange = 0,
      wanderRange = 2,
      respawnTicks = 30,
      emoji = "👺",
      examineText = "An ugly green creature.",
      alwaysDrops = emptyList(),
      dropTable = listOf(
        NpcDropEntry(itemId = "bones", qtyMin = 1, qtyMax = 1, chance = 0.5f),
        NpcDropEntry(itemId = "coins", qtyMin = 1, qtyMax = 15, chance = 0.6f),
        NpcDropEntry(itemId = "air_rune", qtyMin = 3, qtyMax = 10, chance = 0.35f),
        NpcDropEntry(itemId = "mind_rune", qtyMin = 2, qtyMax = 8, chance = 0.25f),
        NpcDropEntry(itemId = "bronze_dagger", qtyMin = 1, qtyMax = 1, chance = 0.1f),
        NpcDropEntry(itemId = "bronze_full_helm", qtyMin = 1, qtyMax = 1, chance = 0.05f),
        NpcDropEntry(itemId = "bronze_sword", qtyMin = 1, qtyMax = 1, chance = 0.05f),
        NpcDropEntry(itemId = "bronze_scimitar", qtyMin = 1, qtyMax = 1, chance = 1.0f / 128f, isRare = true)
      )
    ),
    "cow" to NpcCombatConfig(
      id = "cow",
      name = "Cow",
      combatLevel = 2,
      hp = 8,
      attackSpeed = 4,
      maxHit = 1,
      attackLevel = 2,
      strengthLevel = 2,
      defenceLevel = 2,
      defBonus = 0,
      rangedDefBonus = -3,
      magicDefBonus = 0,
      aggressive = false,
      aggroRange = 0,
      wanderRange = 2,
      respawnTicks = 30,
      emoji = "🐄",
      examineText = "Produces milk and beef.",
      alwaysDrops = listOf("bones", "cowhide", "raw_beef"),
      dropTable = emptyList()
    ),
    "poacher" to NpcCombatConfig(
      id = "poacher",
      name = "Poacher",
      combatLevel = 9,
      hp = 12,
      attackSpeed = 4,
      maxHit = 3,
      rangedLevel = 10,
      defenceLevel = 8,
      defBonus = 2,
      rangedDefBonus = 5,
      magicDefBonus = 0,
      attackStyle = "RANGED",
      attackRange = 7,
      aggressive = true,
      aggroRange = 4,
      wanderRange = 2,
      respawnTicks = 35,
      emoji = "🏹",
      examineText = "An illegal poacher firing arrows from the forest line.",
      alwaysDrops = listOf("bones"),
      dropTable = listOf(
        NpcDropEntry("big_bones", 1, 1, 0.3f),
        NpcDropEntry("bronze_arrow", 5, 20, 0.8f),
        NpcDropEntry("coins", 10, 50, 0.7f),
        NpcDropEntry("shortbow", 1, 1, 0.2f)
      )
    ),
    "hedge_mage" to NpcCombatConfig(
      id = "hedge_mage",
      name = "Hedge Mage",
      combatLevel = 7,
      hp = 10,
      attackSpeed = 5,
      maxHit = 3,
      magicLevel = 8,
      defenceLevel = 5,
      defBonus = 0,
      magicDefBonus = 8,
      rangedDefBonus = 0,
      attackStyle = "MAGIC",
      attackRange = 8,
      attackSpellId = "wind_strike",
      aggressive = true,
      aggroRange = 4,
      wanderRange = 2,
      respawnTicks = 35,
      emoji = "🧙",
      examineText = "A rogue hedge wizard practicing elemental strikes.",
      alwaysDrops = listOf("bones"),
      dropTable = listOf(
        NpcDropEntry("big_bones", 1, 1, 0.3f),
        NpcDropEntry("air_rune", 5, 15, 0.8f),
        NpcDropEntry("mind_rune", 3, 10, 0.7f),
        NpcDropEntry("coins", 15, 60, 0.7f),
        NpcDropEntry("wizard_hat", 1, 1, 0.25f)
      )
    ),
    "cave_bat" to NpcCombatConfig(
      id = "cave_bat",
      name = "Cave bat",
      combatLevel = 5,
      hp = 8,
      attackSpeed = 3,
      maxHit = 2,
      attackLevel = 5,
      strengthLevel = 4,
      defenceLevel = 5,
      defBonus = 0,
      rangedDefBonus = -2,
      magicDefBonus = 0,
      aggressive = true,
      aggroRange = 3,
      wanderRange = 3,
      respawnTicks = 25,
      emoji = "🦇",
      examineText = "An erratic flying cave bat.",
      alwaysDrops = listOf("bat_bones"),
      dropTable = listOf(
        NpcDropEntry("coins", 5, 25, 0.5f)
      )
    ),
    "skeleton" to NpcCombatConfig(
      id = "skeleton",
      name = "Skeleton",
      combatLevel = 22,
      hp = 25,
      attackSpeed = 4,
      maxHit = 5,
      attackLevel = 18,
      strengthLevel = 19,
      defenceLevel = 19,
      defBonus = 5,
      magicDefBonus = -10,
      rangedDefBonus = 10,
      attackStyle = "MELEE",
      aggressive = true,
      aggroRange = 4,
      wanderRange = 3,
      respawnTicks = 35,
      emoji = "💀",
      examineText = "A reanimated warrior guarding the graveyard.",
      alwaysDrops = listOf("big_bones"),
      dropTable = listOf(
        NpcDropEntry("coins", 15, 80, 0.8f),
        NpcDropEntry("iron_dagger", 1, 1, 0.25f),
        NpcDropEntry("bronze_arrows", 5, 20, 0.4f),
        NpcDropEntry("prayer_potion_4", 1, 1, 0.05f)
      )
    ),
    "dark_acolyte" to NpcCombatConfig(
      id = "dark_acolyte",
      name = "Dark acolyte",
      combatLevel = 18,
      hp = 20,
      attackSpeed = 4,
      maxHit = 6,
      magicLevel = 20,
      defenceLevel = 15,
      defBonus = 2,
      magicDefBonus = 15,
      rangedDefBonus = -5,
      attackStyle = "MAGIC",
      attackRange = 8,
      attackSpellId = "water_strike",
      aggressive = true,
      aggroRange = 4,
      wanderRange = 2,
      respawnTicks = 35,
      emoji = "🧙‍♂️",
      examineText = "A cloaked practitioner of the dark arts.",
      alwaysDrops = listOf("bones"),
      dropTable = listOf(
        NpcDropEntry("water_rune", 10, 25, 0.85f),
        NpcDropEntry("chaos_rune", 3, 10, 0.5f),
        NpcDropEntry("coins", 25, 120, 0.8f),
        NpcDropEntry("wizard_robe", 1, 1, 0.15f),
        NpcDropEntry("prayer_potion_4", 1, 1, 0.05f)
      )
    ),
    "goblin_minion" to NpcCombatConfig(
      id = "goblin_minion",
      name = "Goblin Minion",
      combatLevel = 5,
      hp = 10,
      attackSpeed = 4,
      maxHit = 3,
      attackLevel = 8,
      strengthLevel = 8,
      defenceLevel = 6,
      defBonus = 2,
      slayerLevelReq = 20,
      slayerXp = 10L,
      aggressive = true,
      aggroRange = 6,
      wanderRange = 3,
      respawnTicks = 9999, // summoned
      emoji = "🧌",
      examineText = "A fierce goblin warrior summoned to protect Grimjaw.",
      alwaysDrops = listOf("bones"),
      dropTable = listOf(
        NpcDropEntry("coins", 10, 30, 0.6f)
      )
    ),
    "boss_grimjaw" to NpcCombatConfig(
      id = "boss_grimjaw",
      name = "Grimjaw, the Goblin Warlord",
      combatLevel = 45,
      hp = 150,
      attackSpeed = 5,
      maxHit = 12,
      attackLevel = 45,
      strengthLevel = 48,
      defenceLevel = 40,
      defBonus = 20,
      rangedDefBonus = 15,
      magicDefBonus = 10,
      slayerXp = 150L,
      aggressive = false, // non-aggressive until player enters arena floor
      aggroRange = 10,
      wanderRange = 2,
      respawnTicks = 60,
      emoji = "👺",
      examineText = "The mighty chieftain warlord of the southern goblin tribes.",
      alwaysDrops = listOf("big_bones"),
      dropTable = listOf(
        NpcDropEntry("coins", 300, 800, 1.0f),
        NpcDropEntry("iron_platebody", 1, 1, 0.4f),
        NpcDropEntry("steel_scimitar", 1, 1, 0.35f),
        NpcDropEntry("steel_arrows", 50, 100, 0.5f),
        NpcDropEntry("prayer_potion_4", 3, 3, 0.3f),
        NpcDropEntry("nature_rune", 10, 20, 0.6f),
        NpcDropEntry("grimjaws_club", 1, 1, 1f / 64f, isRare = true),
        NpcDropEntry("warlords_helm", 1, 1, 1f / 128f, isRare = true),
        NpcDropEntry("goblin_warlord_pet", 1, 1, 1f / 512f, isRare = true)
      )
    )
  )
}

data class NpcCombatConfig(
  val id: String,
  val name: String,
  val combatLevel: Int,
  val hp: Int,
  val attackSpeed: Int,
  val maxHit: Int,
  val attackLevel: Int = 1,
  val strengthLevel: Int = 1,
  val defenceLevel: Int = 1,
  val rangedLevel: Int = 1,
  val magicLevel: Int = 1,
  val defBonus: Int = 0,
  val rangedDefBonus: Int = 0,
  val magicDefBonus: Int = 0,
  val attackStyle: String = "MELEE",
  val attackRange: Int = 1,
  val attackSpellId: String? = null,
  val aggressive: Boolean = false,
  val aggroRange: Int = 0,
  val wanderRange: Int = 2,
  val respawnTicks: Int,
  val emoji: String = "👾",
  val examineText: String = "An attackable creature.",
  val drops: List<String> = emptyList(),
  val alwaysDrops: List<String> = emptyList(),
  val dropTable: List<NpcDropEntry> = emptyList(),
  val slayerLevelReq: Int = 1,
  val slayerXp: Long? = null
)

data class FiremakingLogConfig(
  val itemId: String,
  val requiredLevel: Int,
  val xpAwarded: Float,
  val displayName: String
)

data class CookingFishConfig(
  val rawItemId: String,
  val cookedItemId: String,
  val requiredLevel: Int,
  val xpAwarded: Float,
  val stopBurnLevel: Int,
  val burnLow: Float,
  val healHp: Int,
  val displayName: String
)

data class UseItemInteraction(
  val itemId: String,
  val targetType: String, // "item", "npc", "object"
  val targetId: String,   // e.g. "logs", "cooking_range", "fire"
  val actionName: String
)
