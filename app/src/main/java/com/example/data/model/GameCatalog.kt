package com.example.data.model

object GameCatalog {

  val ITEMS: Map<String, ItemDefinition> = listOf(
    // Currencies & Specials
    ItemDefinition(
      id = "coins",
      name = "Coins (GP)",
      examine = "Lovely money!",
      tier = ItemTier.COMMON,
      baseValue = 1L,
      iconEmoji = "🪙"
    ),
    ItemDefinition(
      id = "blood_money",
      name = "Blood Money",
      examine = "A dark currency rewarded from slaying perilous bosses and wilderness foes.",
      tier = ItemTier.RARE,
      baseValue = 150_000L,
      iconEmoji = "🩸"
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
      name = "Dragon Claws (or)",
      examine = "A set of four vicious dragon talon claws gilded with runic gold filigree.",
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
      id = "torva_full_helm",
      name = "Torva Full Helm",
      examine = "The legendary Zarosian vanguard helm. Increases maximum hitpoints by +10.",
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
      id = "torva_platebody",
      name = "Torva Platebody",
      examine = "Imbued with ancient Zarosian magic. Provides supreme melee strength and +20 bonus hitpoints.",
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
      id = "torva_platelegs",
      name = "Torva Platelegs",
      examine = "Heavy Zarosian platelegs. Increases maximum hitpoints by +15.",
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
      name = "Saradomin Brew (4)",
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
      name = "Super Combat Potion (4)",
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
      name = "Wilderness Blood Key",
      examine = "Pillaged from a vanquished player in the Wilderness Hotspot. Unlocks deep wildy chests!",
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
      name = "Armadyl Godsword",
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
        DropItem("torva_platebody", 1, 1, 96, isRareBroadcast = true),
        DropItem("torva_platelegs", 1, 1, 96, isRareBroadcast = true),
        DropItem("torva_full_helm", 1, 1, 64, isRareBroadcast = true),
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
        DropItem("torva_platebody", 1, 1, 60, isRareBroadcast = true),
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
        DropItem("torva_full_helm", 1, 1, 55, isRareBroadcast = true),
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
}
