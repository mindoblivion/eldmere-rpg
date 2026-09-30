// OSRS Game Data — extracted from the Kotlin GameCatalog, GameModels, and EconomyModels

const TIER_COLORS = {
  COMMON:   '#9E9E9E',
  UNCOMMON:  '#4CAF50',
  RARE:     '#2196F3',
  LEGENDARY: '#FF9800',
  MYTHIC:   '#E040FB',
};

const EQUIP_SLOTS = ['HEAD','CAPE','AMULET','WEAPON','BODY','SHIELD','LEGS','GLOVES','BOOTS','RING','AMMO'];

const COMBAT_STYLES = [
  { id: 'ACCURATE',  title: 'Accurate (Attack XP)',  xpSkill: 'Attack' },
  { id: 'AGGRESSIVE', title: 'Aggressive (Strength XP)', xpSkill: 'Strength' },
  { id: 'DEFENSIVE', title: 'Defensive (Defence XP)', xpSkill: 'Defence' },
  { id: 'RAPID',    title: 'Rapid (Ranged XP)',     xpSkill: 'Ranged' },
  { id: 'AUTOCAST', title: 'Autocast (Magic XP)',   xpSkill: 'Magic' },
];

const PRAYERS = [
  { id: 'NONE',            title: 'None',                  levelReq: 1,  icon: '🚫' },
  { id: 'PROTECT_MELEE',   title: 'Protect from Melee',    levelReq: 43, icon: '⚔️' },
  { id: 'PROTECT_MISSILES', title: 'Protect from Missiles', levelReq: 40, icon: '🏹' },
  { id: 'PROTECT_MAGIC',   title: 'Protect from Magic',    levelReq: 37, icon: '🔮' },
  { id: 'SMITE',           title: 'Smite',                  levelReq: 52, icon: '💀' },
  { id: 'PIETY',           title: 'Piety (+20% Atk/Str)',   levelReq: 70, icon: '🙏' },
  { id: 'RIGOUR',          title: 'Rigour (+20% Range)',   levelReq: 74, icon: '🎯' },
  { id: 'AUGURY',          title: 'Augury (+25% Magic)',   levelReq: 77, icon: '✨' },
];

const SKILL_LIST = [
  { name: 'Attack',      icon: '⚔️' },
  { name: 'Strength',    icon: '💪' },
  { name: 'Defence',     icon: '🛡️' },
  { name: 'Hitpoints',   icon: '❤️' },
  { name: 'Ranged',      icon: '🏹' },
  { name: 'Prayer',      icon: '🙏' },
  { name: 'Magic',       icon: '🔮' },
  { name: 'Cooking',     icon: '🍳' },
  { name: 'Woodcutting', icon: '🪓' },
  { name: 'Fishing',     icon: '🎣' },
  { name: 'Mining',      icon: '⛏️' },
  { name: 'Slayer',      icon: '💀' },
];

function getXpForLevel(level) {
  if (level <= 1) return 0;
  let points = 0, output = 0;
  for (let lvl = 1; lvl < level; lvl++) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    output = Math.floor(points / 4);
  }
  return output;
}

function getLevelForXp(xp) {
  for (let lvl = 99; lvl >= 1; lvl--) {
    if (xp >= getXpForLevel(lvl)) return lvl;
  }
  return 1;
}

const ITEMS = {
  // Currencies & Specials
  coins:              { name: 'Coins (GP)', tier: 'COMMON', baseValue: 1, icon: '🪙', examine: 'Lovely money!' },
  blood_money:        { name: 'Blood Money', tier: 'RARE', baseValue: 150000, icon: '🩸', examine: 'A dark currency rewarded from slaying perilous bosses and wilderness foes.' },
  impact_mystery_box: { name: 'Impact Mystery Box', tier: 'LEGENDARY', baseValue: 25000000, icon: '🎁', isMysteryBox: true, examine: 'A custom RSPS mystery box! What secrets lie inside?' },
  ultra_mystery_box:  { name: 'Ultra Donator Box', tier: 'MYTHIC', baseValue: 100000000, icon: '✨', isMysteryBox: true, examine: 'Contains guaranteed high-tier rewards, custom cosmetics, or massive GP stacks!' },
  dark_relic:         { name: 'Dark Relic', tier: 'MYTHIC', baseValue: 40000000, icon: '🔮', isConsumable: true, examine: 'An ancient pulsing artifact that radiates raw knowledge. Grants 500k XP in all skills!' },
  casket_50m:         { name: '50M GP Casket', tier: 'LEGENDARY', baseValue: 50000000, icon: '📦', isConsumable: true, examine: 'A heavy ornate casket filled to the brim with gold coins.' },

  // Weapons
  twisted_bow_impact: { name: 'Custom Twisted Bow (Impact)', tier: 'MYTHIC', baseValue: 1450000000, icon: '🏹', slot: 'WEAPON', attackRanged: 150, rangedStrengthBonus: 85, attackSpeedTicks: 5, specCost: 50, specName: 'Celestial Pierce', specDesc: 'Fires an arrow that penetrates magic shields dealing up to 250% damage.', examine: 'A mystical recurve bow infused with celestial energy.' },
  scythe_of_vitur_overcharged: { name: 'Scythe of Vitur (Overcharged)', tier: 'MYTHIC', baseValue: 1100000000, icon: '🪓', slot: 'WEAPON', attackSlash: 135, attackCrush: 80, strengthBonus: 98, attackSpeedTicks: 5, specCost: 50, specName: 'Bloody Cleave', specDesc: 'Releases a trio of crimson arcs dealing 3 simultaneous hits.', examine: 'An infernal scythe drenched in sang blood.' },
  void_scythe:        { name: 'Void Wyrm Scythe', tier: 'MYTHIC', baseValue: 1850000000, icon: '🌌', slot: 'WEAPON', attackSlash: 145, strengthBonus: 112, prayerBonus: 5, attackSpeedTicks: 4, specCost: 45, specName: 'Cosmic Vortex', specDesc: 'Opens a void rift dealing continuous magic and slash devastation.', examine: 'Forged from the obsidian scales of the Void Wyrm.' },
  ancient_godsword:    { name: 'Ancient Godsword', tier: 'LEGENDARY', baseValue: 650000000, icon: '⚔️', slot: 'WEAPON', attackSlash: 132, attackCrush: 80, strengthBonus: 136, prayerBonus: 8, attackSpeedTicks: 6, specCost: 50, specName: 'Blood Sacrifice', specDesc: 'Marks the foe; explodes for 25 damage and heals user for 25 HP.', examine: 'A terrifying blade dedicated to Zaros.' },
  dragon_claws_or:     { name: 'Dragon Claws (or)', tier: 'LEGENDARY', baseValue: 120000000, icon: '💅', slot: 'WEAPON', attackSlash: 65, attackStab: 45, strengthBonus: 62, attackSpeedTicks: 4, specCost: 50, specName: 'Slice and Dice', specDesc: 'Strikes four times in rapid succession.', examine: 'A set of four vicious dragon talon claws.' },
  korasi_sword:       { name: "Korasi's Sword", tier: 'LEGENDARY', baseValue: 180000000, icon: '⚡', slot: 'WEAPON', attackSlash: 78, attackStab: 60, strengthBonus: 82, prayerBonus: 3, attackSpeedTicks: 4, specCost: 60, specName: 'Disrupt', specDesc: 'Discharges a bolt of pure lightning dealing 100% magic damage.', examine: 'A legendary ceremonial sword blessed with Void Knight energy.' },
  abyssal_whip_blood: { name: 'Abyssal Whip (Blood)', tier: 'RARE', baseValue: 35000000, icon: '🗡️', slot: 'WEAPON', attackSlash: 88, strengthBonus: 84, attackSpeedTicks: 4, specCost: 50, specName: 'Energy Drain', specDesc: 'Drains enemy run energy and increases player accuracy by 25%.', examine: 'A barbed spine whip steeped in the ichor of the Siren.' },
  doom_flame_scythe:  { name: 'Doom Flame Scythe', tier: 'MYTHIC', baseValue: 2200000000, icon: '🔥', slot: 'WEAPON', attackSlash: 150, strengthBonus: 118, prayerBonus: 6, attackSpeedTicks: 5, specCost: 50, specName: 'Hellfire Eruption', specDesc: 'Releases an apocalyptic fire wave hitting all nearby enemies.', examine: 'Forged in the molten core of Doom.' },
  nox_halberd:        { name: 'Noxious Halberd', tier: 'LEGENDARY', baseValue: 820000000, icon: '🕷️', slot: 'WEAPON', attackSlash: 120, strengthBonus: 95, attackSpeedTicks: 5, specCost: 50, specName: 'Venom Sweep', specDesc: 'Sweeps in a wide arc, inflicting lethal poison.', examine: "Crafted from Araxxor's hardened carapace." },
  yama_soul_dagger:   { name: 'Yama Soul Dagger', tier: 'LEGENDARY', baseValue: 750000000, icon: '🗡️', slot: 'WEAPON', attackStab: 110, strengthBonus: 88, attackSpeedTicks: 4, specCost: 25, specName: 'Soul Rend', specDesc: 'Pierces defences and heals user for 50% of damage dealt.', examine: 'An underworld ritual dagger that siphons enemy souls.' },
  tumeken_shadow:     { name: "Tumeken's Shadow", tier: 'MYTHIC', baseValue: 1650000000, icon: '☀️', slot: 'WEAPON', attackMagic: 160, attackSpeedTicks: 5, specCost: 50, specName: 'Solar Flash', specDesc: 'Shoots a radiant flare dealing up to 78 magic damage.', examine: 'An ancient staff overflowing with solar energy.' },
  armadyl_godsword:   { name: 'Armadyl Godsword', tier: 'LEGENDARY', baseValue: 85000000, icon: '⚡', slot: 'WEAPON', attackSlash: 132, strengthBonus: 132, prayerBonus: 8, attackSpeedTicks: 6, specCost: 50, specName: 'The Judgement', specDesc: 'Swings with 25% increased damage and doubled accuracy.', examine: 'A heavy holy two-handed blade.' },
  toxic_blowpipe:     { name: 'Toxic Blowpipe (Dragon Darts)', tier: 'RARE', baseValue: 45000000, icon: '💨', slot: 'WEAPON', attackRanged: 85, rangedStrengthBonus: 55, attackSpeedTicks: 3, specCost: 50, specName: 'Toxic Siphon', specDesc: 'Fires a dart that heals user for 50% of damage dealt.', examine: 'A rapid-firing Zulrah venom pipe.' },
  granite_maul_or:    { name: 'Granite Maul (or)', tier: 'RARE', baseValue: 18000000, icon: '🔨', slot: 'WEAPON', attackCrush: 81, strengthBonus: 79, attackSpeedTicks: 7, specCost: 50, specName: 'Quick Smash', specDesc: 'Instantly attacks without waiting for the weapon timer!', examine: 'An ornate heavy granite warhammer.' },
  dragon_dagger_p:    { name: 'Dragon Dagger (p++)', tier: 'UNCOMMON', baseValue: 120000, icon: '🗡️', slot: 'WEAPON', attackStab: 40, strengthBonus: 40, attackSpeedTicks: 4, specCost: 25, specName: 'Puncture', specDesc: 'Strikes twice with 15% increased accuracy and damage.', examine: 'A short curved dragon dagger coated in deadly poison.' },
  dharok_greataxe:    { name: "Dharok's Greataxe", tier: 'RARE', baseValue: 35000000, icon: '🪓', slot: 'WEAPON', attackSlash: 103, strengthBonus: 105, attackSpeedTicks: 7, examine: 'A brutal two-handed battleaxe. When at low HP, hits can exceed 100!' },

  // Armor
  torva_full_helm:     { name: 'Torva Full Helm', tier: 'MYTHIC', baseValue: 320000000, icon: '🪖', slot: 'HEAD', defenceMelee: 72, defenceRanged: 68, defenceMagic: -5, strengthBonus: 8, prayerBonus: 2, examine: 'The legendary Zarosian vanguard helm. +10 max HP.' },
  torva_platebody:     { name: 'Torva Platebody', tier: 'MYTHIC', baseValue: 780000000, icon: '🛡️', slot: 'BODY', defenceMelee: 168, defenceRanged: 160, defenceMagic: -12, strengthBonus: 16, prayerBonus: 3, examine: 'Imbued with ancient Zarosian magic. +20 bonus HP.' },
  torva_platelegs:     { name: 'Torva Platelegs', tier: 'MYTHIC', baseValue: 640000000, icon: '👖', slot: 'LEGS', defenceMelee: 138, defenceRanged: 132, defenceMagic: -10, strengthBonus: 12, prayerBonus: 2, examine: 'Heavy Zarosian platelegs. +15 max HP.' },
  divine_spirit_shield:{ name: 'Divine Spirit Shield', tier: 'MYTHIC', baseValue: 920000000, icon: '🔰', slot: 'SHIELD', defenceMelee: 88, defenceRanged: 92, defenceMagic: 75, prayerBonus: 5, examine: 'Absorbs 30% of all incoming damage at a prayer cost.' },
  elysian_spirit_shield:{ name: 'Elysian Spirit Shield', tier: 'LEGENDARY', baseValue: 740000000, icon: '🛡️', slot: 'SHIELD', defenceMelee: 75, defenceRanged: 78, defenceMagic: 65, prayerBonus: 4, examine: '70% chance of reducing incoming damage by 17.5%.' },
  avernic_defender:   { name: 'Avernic Defender', tier: 'LEGENDARY', baseValue: 160000000, icon: '🛡️', slot: 'SHIELD', attackSlash: 29, attackStab: 30, attackCrush: 28, strengthBonus: 8, examine: 'A demonic hilt defender from the Theatre of Blood.' },
  infernal_max_cape:  { name: 'Infernal Max Cape', tier: 'MYTHIC', baseValue: 450000000, icon: '🧣', slot: 'CAPE', attackSlash: 14, attackCrush: 14, attackStab: 14, defenceMelee: 28, defenceRanged: 28, defenceMagic: 28, strengthBonus: 10, prayerBonus: 6, examine: 'The crest of ultimate mastery.' },
  amulet_of_torture_or:{ name: 'Amulet of Torture (or)', tier: 'LEGENDARY', baseValue: 85000000, icon: '📿', slot: 'AMULET', attackSlash: 18, attackCrush: 18, attackStab: 18, strengthBonus: 12, prayerBonus: 2, examine: 'An amulet infused with zenyte and wrapped in glowing gold.' },
  ferocious_gloves:   { name: 'Ferocious Gloves', tier: 'LEGENDARY', baseValue: 55000000, icon: '🧤', slot: 'GLOVES', attackSlash: 16, attackCrush: 16, attackStab: 16, strengthBonus: 14, examine: 'Gloves crafted from the leather of the Alchemical Hydra.' },
  primordial_boots:   { name: 'Primordial Boots', tier: 'LEGENDARY', baseValue: 48000000, icon: '👢', slot: 'BOOTS', defenceMelee: 24, strengthBonus: 5, examine: 'Boots infused with a primordial crystal.' },
  berserker_ring_i:   { name: 'Berserker Ring (i)', tier: 'RARE', baseValue: 28000000, icon: '💍', slot: 'RING', strengthBonus: 8, defenceMelee: 4, examine: 'An imbued Fremennik warrior ring granting doubled melee strength.' },
  dragon_arrows:      { name: 'Dragon Arrows (p++)', tier: 'UNCOMMON', baseValue: 3500, icon: '🎯', slot: 'AMMO', rangedStrengthBonus: 60, examine: 'Arrows tipped with poisoned dragon metal.' },

  // Dharok set
  dharok_helm:        { name: "Dharok's Helm", tier: 'RARE', baseValue: 12000000, icon: '🪖', slot: 'HEAD', defenceMelee: 55, examine: 'The rusted helmet of Dharok the Wretched.' },
  dharok_platebody:   { name: "Dharok's Platebody", tier: 'RARE', baseValue: 28000000, icon: '🛡️', slot: 'BODY', defenceMelee: 122, examine: 'Heavy barrows platebody. Part of the Dharok set.' },
  dharok_platelegs:   { name: "Dharok's Platelegs", tier: 'RARE', baseValue: 24000000, icon: '👖', slot: 'LEGS', defenceMelee: 107, examine: 'Rusted barrows platelegs of Dharok.' },

  // Ancestral robes
  ancestral_hat:      { name: 'Ancestral Hat', tier: 'LEGENDARY', baseValue: 75000000, icon: '🧙', slot: 'HEAD', attackMagic: 15, defenceMagic: 12, examine: "Ancient sorcerer's hat infused with Raids magic." },
  ancestral_robe_top: { name: 'Ancestral Robe Top', tier: 'LEGENDARY', baseValue: 195000000, icon: '👘', slot: 'BODY', attackMagic: 35, defenceMagic: 30, examine: 'A magnificent robe top that enhances magic damage output.' },
  ancestral_robe_bottom:{ name: 'Ancestral Robe Bottom', tier: 'LEGENDARY', baseValue: 175000000, icon: '👖', slot: 'LEGS', attackMagic: 26, defenceMagic: 24, examine: 'Flowing silk robe bottoms radiating mystic power.' },

  // Consumables
  cooked_shark:       { name: 'Shark', tier: 'COMMON', baseValue: 1800, icon: '🦈', isConsumable: true, healAmount: 20, examine: 'Freshly cooked shark. Restores 20 Hitpoints.' },
  anglerfish:         { name: 'Anglerfish', tier: 'UNCOMMON', baseValue: 3200, icon: '🐟', isConsumable: true, healAmount: 22, boostStat: 'OVERHEAL', examine: 'A delicacy that can overheal your hitpoints up to 121!' },
  saradomin_brew:     { name: 'Saradomin Brew (4)', tier: 'RARE', baseValue: 12000, icon: '🧪', isConsumable: true, healAmount: 16, boostStat: 'DEFENCE', examine: 'Heals 16 HP per sip and increases defence by +20%.' },
  super_combat_potion:{ name: 'Super Combat Potion (4)', tier: 'RARE', baseValue: 24000, icon: '⚗️', isConsumable: true, boostStat: 'COMBAT', examine: 'Combines super attack, strength, and defence.' },
  prayer_potion:      { name: 'Prayer Potion (4)', tier: 'COMMON', baseValue: 8500, icon: '🍶', isConsumable: true, prayerRestore: 30, examine: 'Restores up to 30 prayer points.' },
  super_restore:      { name: 'Super Restore (4)', tier: 'RARE', baseValue: 18000, icon: '🧪', isConsumable: true, prayerRestore: 32, examine: 'Restores all drained stats and 32 prayer points.' },
  sanfew_serum:       { name: 'Sanfew Serum (4)', tier: 'RARE', baseValue: 28000, icon: '🍵', isConsumable: true, prayerRestore: 33, examine: 'A powerful blend of super restore, antipoison, and disease cure.' },
  blood_money_key:    { name: 'Wilderness Blood Key', tier: 'LEGENDARY', baseValue: 15000000, icon: '🗝️', examine: 'Pillaged from a vanquished player in the Wilderness Hotspot.' },
};

function getItem(id) {
  return ITEMS[id] || { name: id.replace(/_/g, ' '), tier: 'COMMON', baseValue: 1000, icon: '📦', examine: 'A mysterious item.' };
}

const STACKABLE = new Set(['coins', 'blood_money', 'dragon_arrows']);

const BOSSES = [
  {
    id: 'nex', name: 'Nex: The Zarosian God', combatLevel: 1001, maxHp: 3400, attackSpeedTicks: 4, maxHit: 68, attackStyle: 'Magic & Ranged', banner: '👑',
    description: "Zaros's most feared general. Masters Smoke, Shadow, Blood, Ice, and Zaros wrath phases.",
    phases: [
      { name: 'Smoke Phase', hpThreshold: 1.0, mechanic: 'Choke: Nex coughs noxious fumes, draining prayer!', attackStyle: 'Magic', warning: 'Protect from Magic recommended' },
      { name: 'Shadow Phase', hpThreshold: 0.8, mechanic: 'Shadow Smash: Shadow rifts spawn under you. Run or take 60+ damage!', attackStyle: 'Ranged', warning: 'Keep moving!' },
      { name: 'Blood Phase', hpThreshold: 0.6, mechanic: 'Blood Siphon: DO NOT ATTACK when Nex folds wings, or she heals!', attackStyle: 'Magic', warning: 'Cease fire on siphon' },
      { name: 'Ice Phase', hpThreshold: 0.4, mechanic: 'Contain This!: Traps you in an Ice Prison. Shatter stalagmites!', attackStyle: 'Melee/Magic', warning: 'Protect from Melee' },
      { name: 'Zaros Phase', hpThreshold: 0.2, mechanic: 'Taste my wrath!: Nex deflects attacks and gains +35% attack speed!', attackStyle: 'Hybrid', warning: 'Flick Prayers rapidly' },
    ],
    dropTable: [
      { itemId: 'torva_platebody', minQty: 1, maxQty: 1, rate: 96, rareBroadcast: true },
      { itemId: 'torva_platelegs', minQty: 1, maxQty: 1, rate: 96, rareBroadcast: true },
      { itemId: 'torva_full_helm', minQty: 1, maxQty: 1, rate: 64, rareBroadcast: true },
      { itemId: 'ancient_godsword', minQty: 1, maxQty: 1, rate: 128, rareBroadcast: true },
      { itemId: 'ultra_mystery_box', minQty: 1, maxQty: 1, rate: 40, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 50, maxQty: 200, rate: 1 },
      { itemId: 'coins', minQty: 5000000, maxQty: 25000000, rate: 1 },
    ],
    bloodMoneyReward: 150, slayerXpReward: 12500,
  },
  {
    id: 'void_wyrm', name: 'The Void Wyrm', combatLevel: 850, maxHp: 2800, attackSpeedTicks: 5, maxHit: 62, attackStyle: 'Cosmic Magic', banner: '🐲',
    description: 'Impact.gg signature world boss dwelling in the abyssal rift. Spits void fire and summons cosmic meteors.',
    phases: [
      { name: 'Surface Phase', hpThreshold: 1.0, mechanic: 'Cosmic Breath: Releases a wave of purple plasma across the arena.', attackStyle: 'Magic', warning: 'Protect from Magic' },
      { name: 'Meteor Barrage', hpThreshold: 0.65, mechanic: 'Void Meteors fall from the sky. Massive area damage!', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
      { name: 'Submerged Phase', hpThreshold: 0.3, mechanic: 'Burrows underground, causing violent seismic shocks.', attackStyle: 'Melee', warning: 'Protect from Melee' },
    ],
    dropTable: [
      { itemId: 'void_scythe', minQty: 1, maxQty: 1, rate: 75, rareBroadcast: true },
      { itemId: 'dark_relic', minQty: 1, maxQty: 1, rate: 20, rareBroadcast: true },
      { itemId: 'casket_50m', minQty: 1, maxQty: 2, rate: 35, rareBroadcast: true },
      { itemId: 'impact_mystery_box', minQty: 1, maxQty: 2, rate: 25, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 75, maxQty: 250, rate: 1 },
      { itemId: 'coins', minQty: 10000000, maxQty: 35000000, rate: 1 },
    ],
    bloodMoneyReward: 200, slayerXpReward: 15000,
  },
  {
    id: 'corporeal_beast', name: 'Corporeal Beast (Evolved)', combatLevel: 785, maxHp: 2200, attackSpeedTicks: 4, maxHit: 58, attackStyle: 'Crush & Magic', banner: '🦁',
    description: 'An ethereal monstrosity whose thick hide reduces standard weapons unless punctured with a spear or scythe.',
    phases: [
      { name: 'Stomp Phase', hpThreshold: 1.0, mechanic: 'Body Stomp: Crushes anyone in melee distance with seismic weight.', attackStyle: 'Melee', warning: 'Protect from Melee' },
      { name: 'Dark Core Phase', hpThreshold: 0.5, mechanic: 'Dark Energy Core bounces around, siphoning player health and prayer!', attackStyle: 'Magic', warning: 'Step away from Core' },
    ],
    dropTable: [
      { itemId: 'divine_spirit_shield', minQty: 1, maxQty: 1, rate: 128, rareBroadcast: true },
      { itemId: 'elysian_spirit_shield', minQty: 1, maxQty: 1, rate: 128, rareBroadcast: true },
      { itemId: 'impact_mystery_box', minQty: 1, maxQty: 1, rate: 30, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 40, maxQty: 150, rate: 1 },
      { itemId: 'coins', minQty: 4000000, maxQty: 18000000, rate: 1 },
    ],
    bloodMoneyReward: 120, slayerXpReward: 9500,
  },
  {
    id: 'infernal_alchemist', name: 'Infernal Alchemist', combatLevel: 620, maxHp: 1950, attackSpeedTicks: 4, maxHit: 52, attackStyle: 'Fire & Alchemy', banner: '🧙‍♂️',
    description: 'A crazed impact master alchemist who transmutes the arena into molten gold and volatile flasks.',
    phases: [
      { name: 'Molten Transmutation', hpThreshold: 1.0, mechanic: 'Hurls burning gold flasks that ignite tiles in flame.', attackStyle: 'Magic', warning: 'Protect from Magic' },
      { name: 'Overcharged Shield', hpThreshold: 0.4, mechanic: 'Activates an alchemical barrier reflecting 20% of received damage.', attackStyle: 'Hybrid', warning: 'Use Special Attacks' },
    ],
    dropTable: [
      { itemId: 'twisted_bow_impact', minQty: 1, maxQty: 1, rate: 85, rareBroadcast: true },
      { itemId: 'infernal_max_cape', minQty: 1, maxQty: 1, rate: 55, rareBroadcast: true },
      { itemId: 'ultra_mystery_box', minQty: 1, maxQty: 1, rate: 45, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 50, maxQty: 180, rate: 1 },
      { itemId: 'coins', minQty: 5000000, maxQty: 20000000, rate: 1 },
    ],
    bloodMoneyReward: 130, slayerXpReward: 10000,
  },
  {
    id: 'verzik_vitur', name: 'Theatre of Blood: Verzik', combatLevel: 1040, maxHp: 3800, attackSpeedTicks: 4, maxHit: 60, attackStyle: 'Sanguinesti Vampyric', banner: '🧛‍♀️',
    description: 'The bloodthirsty mistress of Castle Drakan. The final challenge of the Theatre of Blood raid.',
    phases: [
      { name: 'Pillar Throne', hpThreshold: 1.0, mechanic: 'Launches blood lightning balls while seated on her throne.', attackStyle: 'Magic', warning: 'Protect from Magic' },
      { name: 'Spider Metamorphosis', hpThreshold: 0.65, mechanic: 'Bounces across the arena releasing red exploding nylocas.', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
      { name: 'Tornado Web', hpThreshold: 0.35, mechanic: 'Chases players with homing purple tornadoes and green acid.', attackStyle: 'Melee', warning: 'Protect from Melee' },
    ],
    dropTable: [
      { itemId: 'scythe_of_vitur_overcharged', minQty: 1, maxQty: 1, rate: 65, rareBroadcast: true },
      { itemId: 'avernic_defender', minQty: 1, maxQty: 1, rate: 45, rareBroadcast: true },
      { itemId: 'ultra_mystery_box', minQty: 1, maxQty: 1, rate: 30, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 80, maxQty: 250, rate: 1 },
      { itemId: 'coins', minQty: 8000000, maxQty: 25000000, rate: 1 },
    ],
    bloodMoneyReward: 200, slayerXpReward: 16000,
  },
  {
    id: 'great_olm', name: 'Chambers of Xeric: Olm', combatLevel: 950, maxHp: 3000, attackSpeedTicks: 4, maxHit: 52, attackStyle: 'Crystal & Fire Wall', banner: '🦎',
    description: 'The ancient dragon salamander guarding the depths of Mount Quidamortem.',
    phases: [
      { name: 'Left Claw & Crystals', hpThreshold: 1.0, mechanic: 'Falling stalactites and lightning lines sweep the room.', attackStyle: 'Magic', warning: 'Protect from Magic' },
      { name: 'Right Claw & Spheres', hpThreshold: 0.6, mechanic: 'Launches color-matching prayer spheres.', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
      { name: 'Olm Enrage', hpThreshold: 0.25, mechanic: "Both claws destroyed; Olm's head sweeps continuous crystal flame.", attackStyle: 'Melee', warning: 'Protect from Melee' },
    ],
    dropTable: [
      { itemId: 'twisted_bow_impact', minQty: 1, maxQty: 1, rate: 70, rareBroadcast: true },
      { itemId: 'ancestral_robe_top', minQty: 1, maxQty: 1, rate: 50, rareBroadcast: true },
      { itemId: 'ancestral_robe_bottom', minQty: 1, maxQty: 1, rate: 50, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 70, maxQty: 220, rate: 1 },
      { itemId: 'coins', minQty: 7000000, maxQty: 22000000, rate: 1 },
    ],
    bloodMoneyReward: 175, slayerXpReward: 13500,
  },
  {
    id: 'tumeken_warden', name: 'Tombs of Amascut: Warden', combatLevel: 1100, maxHp: 3500, attackSpeedTicks: 4, maxHit: 62, attackStyle: 'Ancient Solar Obelisk', banner: '🏛️',
    description: 'The towering mechanical god warden at the pinnacle of the Amascut necropolis.',
    phases: [
      { name: 'Obelisk Invocations', hpThreshold: 1.0, mechanic: 'Shoots crossing laser pyramids and charging spheres.', attackStyle: 'Magic', warning: 'Protect from Magic' },
      { name: 'Akkha & Zebak Ghosts', hpThreshold: 0.65, mechanic: 'Summons phantom mirages throwing javelins and poison spit.', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
      { name: 'Enraged Floor Collapse', hpThreshold: 0.25, mechanic: 'The platform breaks down row by row while lightning strikes!', attackStyle: 'Hybrid', warning: 'Protect from Melee' },
    ],
    dropTable: [
      { itemId: 'tumeken_shadow', minQty: 1, maxQty: 1, rate: 75, rareBroadcast: true },
      { itemId: 'ultra_mystery_box', minQty: 1, maxQty: 1, rate: 35, rareBroadcast: true },
      { itemId: 'torva_full_helm', minQty: 1, maxQty: 1, rate: 55, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 85, maxQty: 260, rate: 1 },
      { itemId: 'coins', minQty: 8000000, maxQty: 28000000, rate: 1 },
    ],
    bloodMoneyReward: 210, slayerXpReward: 16500,
  },
  {
    id: 'kalphite_queen', name: 'Kalphite Queen', combatLevel: 750, maxHp: 2550, attackSpeedTicks: 4, maxHit: 55, attackStyle: 'Melee & Ranged', banner: '🐜',
    description: 'A colossal insectoid queen guarding her lair deep in the Kalphite hive.',
    phases: [
      { name: 'First Form', hpThreshold: 1.0, mechanic: 'Swipes with massive mandibles and shoots barbed spines.', attackStyle: 'Melee', warning: 'Protect from Melee' },
      { name: 'Second Form', hpThreshold: 0.5, mechanic: 'Sheds exoskeleton and emerges faster with magic projectiles!', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
    ],
    dropTable: [
      { itemId: 'doom_flame_scythe', minQty: 1, maxQty: 1, rate: 80, rareBroadcast: true },
      { itemId: 'nox_halberd', minQty: 1, maxQty: 1, rate: 60, rareBroadcast: true },
      { itemId: 'impact_mystery_box', minQty: 1, maxQty: 2, rate: 30, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 45, maxQty: 160, rate: 1 },
      { itemId: 'coins', minQty: 5000000, maxQty: 20000000, rate: 1 },
    ],
    bloodMoneyReward: 110, slayerXpReward: 8500,
  },
  {
    id: 'jad', name: 'TzTok-Jad', combatLevel: 702, maxHp: 2500, attackSpeedTicks: 6, maxHit: 97, attackStyle: 'Melee & Magic & Ranged', banner: '🔥',
    description: 'The final boss of the Fight Cave. A towering lava beast that can one-shot with its devastating attacks.',
    phases: [
      { name: 'Ranged Attack', hpThreshold: 1.0, mechanic: 'Jad stomps the ground — RANGED attack incoming!', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
      { name: 'Magic Attack', hpThreshold: 0.7, mechanic: 'Jad rears back and charges a fireball — MAGIC attack!', attackStyle: 'Magic', warning: 'Protect from Magic' },
      { name: 'Melee Crush', hpThreshold: 0.4, mechanic: 'Jad lunges forward with a crushing melee swipe!', attackStyle: 'Melee', warning: 'Protect from Melee' },
    ],
    dropTable: [
      { itemId: 'infernal_max_cape', minQty: 1, maxQty: 1, rate: 50, rareBroadcast: true },
      { itemId: 'granite_maul_or', minQty: 1, maxQty: 1, rate: 25, rareBroadcast: true },
      { itemId: 'impact_mystery_box', minQty: 1, maxQty: 2, rate: 20, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 60, maxQty: 200, rate: 1 },
      { itemId: 'coins', minQty: 6000000, maxQty: 22000000, rate: 1 },
    ],
    bloodMoneyReward: 100, slayerXpReward: 8000,
  },
  {
    id: 'bandos', name: 'General Graardor', combatLevel: 624, maxHp: 2550, attackSpeedTicks: 6, maxHit: 60, attackStyle: 'Melee & Ranged', banner: '⚔️',
    description: 'The mighty leader of Bandos forces in the God Wars Dungeon. A brutal melee powerhouse.',
    phases: [
      { name: 'Melee Smash', hpThreshold: 1.0, mechanic: 'Swings his enormous mace with bone-crushing force.', attackStyle: 'Melee', warning: 'Protect from Melee' },
      { name: 'Ranged Barrage', hpThreshold: 0.5, mechanic: 'Slams the ground, sending shockwaves of shrapnel at all targets.', attackStyle: 'Ranged', warning: 'Protect from Missiles' },
    ],
    dropTable: [
      { itemId: 'armadyl_godsword', minQty: 1, maxQty: 1, rate: 65, rareBroadcast: true },
      { itemId: 'yama_soul_dagger', minQty: 1, maxQty: 1, rate: 50, rareBroadcast: true },
      { itemId: 'impact_mystery_box', minQty: 1, maxQty: 1, rate: 30, rareBroadcast: true },
      { itemId: 'blood_money', minQty: 40, maxQty: 140, rate: 1 },
      { itemId: 'coins', minQty: 4000000, maxQty: 16000000, rate: 1 },
    ],
    bloodMoneyReward: 100, slayerXpReward: 7500,
  },
];

function getBoss(id) { return BOSSES.find(b => b.id === id); }

// Skilling nodes
const SKILL_NODES = {
  Woodcutting: [
    { name: 'Magic Tree', xp: 250, levelReq: 75, time: 3000, icon: '🌳' },
    { name: 'Yew Tree', xp: 175, levelReq: 60, time: 2500, icon: '🌲' },
    { name: 'Oak Tree', xp: 60, levelReq: 15, time: 1500, icon: '🌳' },
  ],
  Fishing: [
    { name: 'Anglerfish Spot', xp: 120, levelReq: 82, time: 2500, icon: '🎣', produce: 'anglerfish' },
    { name: 'Shark Spot', xp: 110, levelReq: 76, time: 2200, icon: '🦈', produce: 'cooked_shark' },
    { name: 'Salmon Spot', xp: 70, levelReq: 30, time: 1500, icon: '🐟' },
  ],
  Mining: [
    { name: 'Runite Rock', xp: 125, levelReq: 85, time: 3000, icon: '💎' },
    { name: 'Adamant Rock', xp: 75, levelReq: 70, time: 2500, icon: '⛏️' },
    { name: 'Coal Rock', xp: 50, levelReq: 30, time: 1500, icon: '🪨' },
  ],
  Cooking: [
    { name: 'Cook Shark', xp: 210, levelReq: 80, time: 2000, icon: '🦈', produce: 'cooked_shark' },
    { name: 'Cook Anglerfish', xp: 230, levelReq: 84, time: 2000, icon: '🐟', produce: 'anglerfish' },
    { name: 'Cook Lobster', xp: 120, levelReq: 40, time: 1500, icon: '🦞' },
  ],
};
