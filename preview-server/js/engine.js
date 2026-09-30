// OSRS Game Engine — state management, combat, inventory, skills, economy

const Game = {
  state: null,
  listeners: [],
  combatTimer: null,
  specTimer: null,
  skillTimer: null,

  init() {
    // Try load from localStorage
    const saved = localStorage.getItem('osrs_game_state');
    if (saved) {
      try {
        this.state = JSON.parse(saved);
      } catch (e) {
        this.state = this.defaultState();
      }
    } else {
      this.state = this.defaultState();
    }
    this.save();
    this.startSpecRecovery();
  },

  defaultState() {
    const skills = {};
    for (const s of SKILL_LIST) {
      const level = ['Attack','Strength','Defence','Hitpoints','Ranged','Magic'].includes(s.name) ? 99 : 90;
      skills[s.name] = { level, xp: getXpForLevel(level) };
    }

    const inventory = [
      { slot: 0, itemId: 'scythe_of_vitur_overcharged', amount: 1 },
      { slot: 1, itemId: 'twisted_bow_impact', amount: 1 },
      { slot: 2, itemId: 'dragon_claws_or', amount: 1 },
      { slot: 3, itemId: 'dragon_arrows', amount: 1000 },
      { slot: 4, itemId: 'super_combat_potion', amount: 4 },
      { slot: 5, itemId: 'saradomin_brew', amount: 4 },
      { slot: 6, itemId: 'saradomin_brew', amount: 4 },
      { slot: 7, itemId: 'prayer_potion', amount: 4 },
      { slot: 8, itemId: 'anglerfish', amount: 10 },
      { slot: 9, itemId: 'cooked_shark', amount: 15 },
      { slot: 10, itemId: 'impact_mystery_box', amount: 3 },
      { slot: 11, itemId: 'casket_50m', amount: 1 },
    ];

    const equipment = {
      HEAD: 'torva_full_helm',
      BODY: 'torva_platebody',
      LEGS: 'torva_platelegs',
      WEAPON: 'ancient_godsword',
      SHIELD: 'divine_spirit_shield',
      CAPE: 'infernal_max_cape',
      AMULET: 'amulet_of_torture_or',
      GLOVES: 'ferocious_gloves',
      BOOTS: 'primordial_boots',
      RING: 'berserker_ring_i',
    };

    return {
      player: {
        name: 'ImpactLegend',
        currentHp: 99, maxHp: 99,
        currentPrayer: 99, maxPrayer: 99,
        specEnergy: 100,
        runEnergy: 100,
        coins: 250000000,
        bloodMoney: 1500,
        donorPoints: 50,
        totalBossKills: 0,
        totalDeaths: 0,
        combatStyle: 'ACCURATE',
        activePrayer: 'NONE',
        specEnabled: false,
      },
      skills,
      inventory,
      equipment,
      collectionLog: {},
      serverSettings: { xpMultiplier: 50, dropRateMultiplier: 2.5, doubleDrops: false },
      chatLog: [],
      xpDrops: [],
      sessionTotalXp: 0,
      combat: {
        currentBossId: 'nex',
        bossHp: 3400,
        isAutoAttacking: false,
        bossHitsplats: [],
        playerHitsplats: [],
        combatLogs: [],
        victoryLoot: null,
      },
      market: this.initMarket(),
      playerOrders: [],
      marketNews: [],
      broadcasts: [],
    };
  },

  initMarket() {
    const tradeable = ['ancient_godsword','dragon_claws_or','twisted_bow_impact','scythe_of_vitur_overcharged',
      'torva_full_helm','torva_platebody','torva_platelegs','divine_spirit_shield','elysian_spirit_shield',
      'infernal_max_cape','amulet_of_torture_or','ferocious_gloves','primordial_boots','berserker_ring_i',
      'armadyl_godsword','korasi_sword','abyssal_whip_blood','dragon_dagger_p','granite_maul_or',
      'toxic_blowpipe','void_scythe','doom_flame_scythe','tumeken_shadow','avernic_defender',
      'ancestral_hat','ancestral_robe_top','ancestral_robe_bottom','dharok_greataxe',
      'impact_mystery_box','ultra_mystery_box','dark_relic','casket_50m','blood_money_key',
      'cooked_shark','anglerfish','saradomin_brew','super_combat_potion','prayer_potion','super_restore'];
    const market = {};
    for (const id of tradeable) {
      const item = getItem(id);
      const variance = (Math.random() - 0.5) * 0.2;
      const price = Math.floor(item.baseValue * (1 + variance));
      market[id] = {
        itemId: id,
        name: item.name,
        currentPrice: price,
        basePrice: item.baseValue,
        change24h: (Math.random() - 0.5) * 10,
        volume24h: Math.floor(Math.random() * 10000),
        history: Array.from({length: 12}, () => Math.floor(price * (0.9 + Math.random() * 0.2))),
      };
    }
    return market;
  },

  subscribe(fn) { this.listeners.push(fn); },
  notify() {
    this.save();
    for (const fn of this.listeners) fn(this.state);
  },
  save() { localStorage.setItem('osrs_game_state', JSON.stringify(this.state)); },
  reset() { localStorage.removeItem('osrs_game_state'); this.state = this.defaultState(); this.save(); this.notify(); },

  // === Helpers ===
  getEquippedDefs() {
    return Object.values(this.state.equipment).filter(Boolean).map(id => getItem(id));
  },

  getWeapon() {
    const w = this.state.equipment.WEAPON;
    return w ? getItem(w) : getItem('ancient_godsword');
  },

  getTotalStr() { return this.getEquippedDefs().reduce((s, d) => s + (d.strengthBonus || 0), 0); },
  getTotalRangedStr() { return this.getEquippedDefs().reduce((s, d) => s + (d.rangedStrengthBonus || 0), 0); },
  getTotalDefMelee() { return this.getEquippedDefs().reduce((s, d) => s + (d.defenceMelee || 0), 0); },
  hasDivine() { return this.state.equipment.SHIELD === 'divine_spirit_shield'; },
  hasElysian() { return this.state.equipment.SHIELD === 'elysian_spirit_shield'; },

  // === Chat/Log ===
  addChat(msg, color = '#EFE8D8') {
    this.state.chatLog.push({ id: Date.now() + Math.random(), msg, color, time: Date.now() });
    if (this.state.chatLog.length > 50) this.state.chatLog.shift();
  },

  addCombatLog(msg, color = '#FFFFFF') {
    this.state.combat.combatLogs.push({ id: Date.now() + Math.random(), text: msg, color });
    if (this.state.combat.combatLogs.length > 40) this.state.combat.combatLogs.shift();
  },

  addBroadcast(msg) {
    this.state.broadcasts.push(msg);
    if (this.state.broadcasts.length > 10) this.state.broadcasts.shift();
    this.addChat(msg, '#FF0000');
  },

  addXpDrop(skill, amount) {
    this.state.xpDrops.push({ id: Date.now() + Math.random(), skill, amount });
    if (this.state.xpDrops.length > 8) this.state.xpDrops.shift();
  },

  // === Skills ===
  addXp(skill, amount) {
    const mult = this.state.serverSettings.xpMultiplier;
    const total = amount * mult;
    const s = this.state.skills[skill];
    if (!s) return;
    s.xp += total;
    s.level = getLevelForXp(s.xp);
    this.state.sessionTotalXp += total;
    this.addXpDrop(skill, total);
  },

  getCombatLevel() {
    const s = this.state.skills;
    const base = 0.25 * (s.Defence.level + s.Hitpoints.level + Math.floor(s.Prayer.level / 2));
    const melee = 0.325 * (s.Attack.level + s.Strength.level);
    const ranged = 0.325 * Math.floor(s.Ranged.level * 1.5);
    const magic = 0.325 * Math.floor(s.Magic.level * 1.5);
    return Math.floor(base + Math.max(melee, ranged, magic));
  },

  // === Inventory ===
  findEmptySlot() {
    const occupied = new Set(this.state.inventory.map(i => i.slot));
    for (let i = 0; i < 28; i++) { if (!occupied.has(i)) return i; }
    return -1;
  },

  addItem(itemId, amount = 1) {
    if (itemId === 'coins') { this.state.player.coins += amount; return true; }
    if (itemId === 'blood_money') { this.state.player.bloodMoney += amount; return true; }
    if (STACKABLE.has(itemId)) {
      const existing = this.state.inventory.find(i => i.itemId === itemId);
      if (existing) { existing.amount += amount; return true; }
    }
    const slot = this.findEmptySlot();
    if (slot === -1) { this.addChat('Your inventory is full!', '#FF1744'); return false; }
    this.state.inventory.push({ slot, itemId, amount });
    return true;
  },

  removeItem(slotIndex, amount = 1) {
    const idx = this.state.inventory.findIndex(i => i.slot === slotIndex);
    if (idx === -1) return;
    const item = this.state.inventory[idx];
    if (item.amount > amount) {
      item.amount -= amount;
    } else {
      this.state.inventory.splice(idx, 1);
    }
  },

  equipItem(slotIndex) {
    const invItem = this.state.inventory.find(i => i.slot === slotIndex);
    if (!invItem) return;
    const def = getItem(invItem.itemId);
    if (!def.slot) return;
    const slot = def.slot;
    const current = this.state.equipment[slot];
    this.state.equipment[slot] = invItem.itemId;
    if (invItem.amount > 1) {
      invItem.amount -= 1;
    } else {
      this.state.inventory = this.state.inventory.filter(i => i.slot !== slotIndex);
    }
    if (current) {
      const empty = this.findEmptySlot();
      if (empty !== -1) this.state.inventory.push({ slot: empty, itemId: current, amount: 1 });
    }
    this.addChat(`Equipped ${def.name}.`, '#00E676');
    this.notify();
  },

  unequipItem(slotName) {
    const itemId = this.state.equipment[slotName];
    if (!itemId) return;
    const empty = this.findEmptySlot();
    if (empty === -1) { this.addChat('Your inventory is full!', '#FF1744'); return; }
    delete this.state.equipment[slotName];
    this.state.inventory.push({ slot: empty, itemId, amount: 1 });
    this.notify();
  },

  consumeItem(slotIndex) {
    const invItem = this.state.inventory.find(i => i.slot === slotIndex);
    if (!invItem) return;
    const def = getItem(invItem.itemId);

    if (def.isMysteryBox) {
      this.removeItem(slotIndex, 1);
      const loot = [
        ['twisted_bow_impact', 1], ['void_scythe', 1], ['torva_platebody', 1],
        ['ancient_godsword', 1], ['dragon_claws_or', 1], ['casket_50m', 1],
        ['blood_money', 500], ['cooked_shark', 100],
      ];
      const [dropId, qty] = loot[Math.floor(Math.random() * loot.length)];
      this.addItem(dropId, qty);
      const dropName = getItem(dropId).name;
      this.addBroadcast(`🎁 [BOX OPEN] Player opened ${def.name} and received ${dropName}!`);
      this.notify();
      return;
    }

    if (def.isConsumable) {
      if (def.healAmount) {
        const max = def.boostStat === 'OVERHEAL' ? 121 : this.state.player.maxHp;
        this.state.player.currentHp = Math.min(max, this.state.player.currentHp + def.healAmount);
        this.addChat(`You eat ${def.name} and heal ${def.healAmount} HP.`, '#00E676');
      }
      if (def.prayerRestore) {
        this.state.player.currentPrayer = Math.min(this.state.player.maxPrayer, this.state.player.currentPrayer + def.prayerRestore);
        this.addChat(`You drink ${def.name} and restore ${def.prayerRestore} prayer points.`, '#00E5FF');
      }
      if (def.boostStat === 'COMBAT') {
        this.addChat('You feel a surge of combat power!', '#FF9800');
      }
      this.removeItem(slotIndex, 1);
      this.notify();
    }
  },

  dropItem(slotIndex) {
    const invItem = this.state.inventory.find(i => i.slot === slotIndex);
    if (!invItem) return;
    const def = getItem(invItem.itemId);
    this.removeItem(slotIndex, invItem.amount);
    this.addChat(`You dropped ${def.name}.`, '#ABA193');
    this.notify();
  },

  // === Combat ===
  startCombat() {
    if (this.state.combat.isAutoAttacking) return;
    this.state.combat.isAutoAttacking = true;
    this.notify();
    this.combatLoop();
  },

  stopCombat() {
    this.state.combat.isAutoAttacking = false;
    if (this.combatTimer) { clearTimeout(this.combatTimer); this.combatTimer = null; }
    this.notify();
  },

  selectBoss(bossId) {
    this.stopCombat();
    const boss = getBoss(bossId);
    this.state.combat.currentBossId = bossId;
    this.state.combat.bossHp = boss.maxHp;
    this.state.combat.bossHitsplats = [];
    this.state.combat.playerHitsplats = [];
    this.state.combat.combatLogs = [];
    this.state.combat.victoryLoot = null;
    this.notify();
  },

  combatLoop() {
    if (!this.state.combat.isAutoAttacking) return;
    if (this.state.combat.bossHp <= 0 || this.state.player.currentHp <= 0) {
      this.stopCombat();
      return;
    }
    this.executePlayerAttack();
    if (this.state.combat.bossHp > 0) {
      this.combatTimer = setTimeout(() => {
        this.executeBossAttack();
        if (this.state.combat.isAutoAttacking && this.state.combat.bossHp > 0 && this.state.player.currentHp > 0) {
          this.combatTimer = setTimeout(() => this.combatLoop(), 1200);
        }
      }, 1200);
    } else {
      this.combatTimer = setTimeout(() => this.combatLoop(), 1200);
    }
  },

  executePlayerAttack() {
    const boss = getBoss(this.state.combat.currentBossId);
    if (this.state.combat.bossHp <= 0) return;
    const weapon = this.getWeapon();
    const isSpec = this.state.player.specEnabled && this.state.player.specEnergy >= (weapon.specCost || 0);
    if (isSpec) {
      this.state.player.specEnergy -= (weapon.specCost || 0);
      this.state.player.specEnabled = false;
    }

    let hits = 1, damageMultiplier = 1.0;
    if (isSpec) {
      switch (weapon.slot && this.state.equipment.WEAPON) {
        case 'dragon_claws_or':
          hits = 4; this.addCombatLog('⚔️ [SPEC] Slice and Dice! 4 rapid claw strikes!', '#FF9800'); break;
        case 'scythe_of_vitur_overcharged':
          hits = 3; this.addCombatLog('🪓 [SPEC] Bloody Cleave! Triple scythe cleave!', '#FF1744'); break;
        case 'ancient_godsword':
          damageMultiplier = 1.35;
          this.state.player.currentHp = Math.min(this.state.player.maxHp, this.state.player.currentHp + 25);
          this.addCombatLog('🩸 [SPEC] Blood Sacrifice! Healed 25 HP, amplified damage!', '#E040FB'); break;
        case 'korasi_sword':
          damageMultiplier = 1.25; this.addCombatLog('⚡ [SPEC] Disrupt! Lightning burst!', '#00E5FF'); break;
        case 'twisted_bow_impact':
          damageMultiplier = 1.75; this.addCombatLog('🏹 [SPEC] Celestial Pierce!', '#FFD700'); break;
        case 'armadyl_godsword':
          damageMultiplier = 1.25; this.addCombatLog('⚡ [SPEC] The Judgement!', '#FFD700'); break;
        case 'dragon_dagger_p':
          hits = 2; damageMultiplier = 1.15; this.addCombatLog('🗡️ [SPEC] Puncture! Double strike!', '#FF9800'); break;
        case 'yama_soul_dagger':
          damageMultiplier = 1.3; this.addCombatLog('🗡️ [SPEC] Soul Rend!', '#E040FB'); break;
        case 'tumeken_shadow':
          damageMultiplier = 1.5; this.addCombatLog('☀️ [SPEC] Solar Flash!', '#FFD700'); break;
        case 'toxic_blowpipe':
          damageMultiplier = 1.3; this.addCombatLog('💨 [SPEC] Toxic Siphon!', '#00E676'); break;
        default:
          damageMultiplier = 1.2; this.addCombatLog('✨ [SPEC] Special attack!', '#FF9800');
      }
    }

    let totalDamage = 0;
    const totalStr = this.getTotalStr();
    for (let i = 0; i < hits; i++) {
      const maxHitBase = Math.max(18, Math.floor(totalStr / 3 + 28));
      const calculatedMax = Math.floor(maxHitBase * damageMultiplier);
      let damage;
      if (hits > 1 && i > 0) {
        damage = Math.max(Math.floor(totalDamage / (i + 1)), Math.floor(Math.random() * 20));
      } else {
        damage = Math.floor(Math.random() * (calculatedMax + 1));
      }
      totalDamage += damage;
      const isMax = damage >= calculatedMax * 0.9;
      this.state.combat.bossHitsplats.push({
        id: Date.now() + Math.random(), damage, isMax, isSpec, timestamp: Date.now(),
      });
    }
    if (this.state.combat.bossHitsplats.length > 8) this.state.combat.bossHitsplats.shift();

    this.state.combat.bossHp = Math.max(0, this.state.combat.bossHp - totalDamage);
    this.addCombatLog(`You hit ${boss.name} for ${totalDamage} damage.`, isSpec ? '#FF9800' : '#FFFFFF');

    // XP
    const style = COMBAT_STYLES.find(s => s.id === this.state.player.combatStyle);
    const xpSkill = style ? style.xpSkill : 'Attack';
    this.addXp(xpSkill, Math.max(12, totalDamage * 4));
    this.addXp('Hitpoints', Math.max(4, Math.floor(totalDamage * 1.33)));

    if (this.state.combat.bossHp <= 0) {
      this.onBossDefeated();
    }
    this.notify();
  },

  executeBossAttack() {
    const boss = getBoss(this.state.combat.currentBossId);
    if (this.state.combat.bossHp <= 0 || this.state.player.currentHp <= 0) return;

    const hpRatio = this.state.combat.bossHp / boss.maxHp;
    const phase = [...boss.phases].reverse().find(p => hpRatio <= p.hpThreshold) || boss.phases[boss.phases.length - 1];

    let rawDamage = Math.floor(Math.random() * (boss.maxHit + 1));
    const prayer = PRAYERS.find(p => p.id === this.state.player.activePrayer);
    let isPrayerBlocked = false;

    if (prayer) {
      if (phase.attackStyle.includes('Magic') && prayer.id === 'PROTECT_MAGIC') isPrayerBlocked = true;
      if (phase.attackStyle.includes('Ranged') && prayer.id === 'PROTECT_MISSILES') isPrayerBlocked = true;
      if (phase.attackStyle.includes('Melee') && prayer.id === 'PROTECT_MELEE') isPrayerBlocked = true;
    }

    if (isPrayerBlocked) {
      rawDamage = Math.floor(rawDamage * 0.15);
      this.addCombatLog(`🛡️ Your prayer absorbed ${boss.name}'s attack!`, '#00E5FF');
    }

    if (this.hasDivine() && this.state.player.currentPrayer >= 3) {
      rawDamage = Math.floor(rawDamage * 0.70);
      this.state.player.currentPrayer = Math.max(0, this.state.player.currentPrayer - 3);
    } else if (this.hasElysian() && Math.random() < 0.70) {
      rawDamage = Math.floor(rawDamage * 0.825);
      this.addCombatLog('🔰 Elysian spirit shield deflected damage!', '#81C784');
    }

    this.state.player.currentHp = Math.max(0, this.state.player.currentHp - rawDamage);
    this.state.combat.playerHitsplats.push({
      id: Date.now() + Math.random(), damage: rawDamage, timestamp: Date.now(),
    });
    if (this.state.combat.playerHitsplats.length > 8) this.state.combat.playerHitsplats.shift();
    this.addCombatLog(`${boss.name} hit you for ${rawDamage} damage.`, '#FF1744');

    if (this.state.player.currentPrayer > 0 && Math.random() < 0.30) {
      this.state.player.currentPrayer = Math.max(0, this.state.player.currentPrayer - 1);
    }

    if (this.state.player.currentHp <= 0) {
      this.addCombatLog('☠️ Oh dear, you are dead! Teleporting to safety...', '#FF1744');
      this.state.player.totalDeaths++;
      this.stopCombat();
      setTimeout(() => {
        this.state.player.currentHp = this.state.player.maxHp;
        this.state.player.currentPrayer = this.state.player.maxPrayer;
        this.state.combat.bossHp = boss.maxHp;
        this.notify();
      }, 1500);
    }
    this.notify();
  },

  onBossDefeated() {
    const boss = getBoss(this.state.combat.currentBossId);
    this.state.player.totalBossKills++;
    const drops = [];
    const dropRate = this.state.serverSettings.dropRateMultiplier;

    for (const drop of boss.dropTable) {
      const boostedRate = Math.max(1, Math.floor(drop.rate / dropRate));
      if (Math.floor(Math.random() * boostedRate) === 0) {
        const qty = drop.maxQty > drop.minQty
          ? Math.floor(Math.random() * (drop.maxQty - drop.minQty + 1)) + drop.minQty
          : drop.minQty;
        drops.push({ itemId: drop.itemId, qty });
        if (drop.rareBroadcast) {
          this.addBroadcast(`🎉 [RARITY] Player received ${getItem(drop.itemId).name} from ${boss.name}!`);
        }
      }
    }

    // Blood money and slayer XP
    this.state.player.bloodMoney += boss.bloodMoneyReward;
    this.addXp('Slayer', boss.slayerXpReward);

    // Apply drops
    for (const { itemId, qty } of drops) {
      this.addItem(itemId, qty);
      this.state.collectionLog[`${boss.id}-${itemId}`] = (this.state.collectionLog[`${boss.id}-${itemId}`] || 0) + 1;
    }

    this.state.combat.victoryLoot = drops;
    this.addCombatLog(`🏆 Victory! ${boss.name} has been vanquished!`, '#00E676');
    this.stopCombat();
    this.notify();
  },

  toggleSpec() {
    this.state.player.specEnabled = !this.state.player.specEnabled;
    this.notify();
  },

  setPrayer(prayerId) {
    this.state.player.activePrayer = this.state.player.activePrayer === prayerId ? 'NONE' : prayerId;
    this.notify();
  },

  setCombatStyle(styleId) {
    this.state.player.combatStyle = styleId;
    this.notify();
  },

  startSpecRecovery() {
    if (this.specTimer) clearInterval(this.specTimer);
    this.specTimer = setInterval(() => {
      if (this.state.player.specEnergy < 100) {
        this.state.player.specEnergy = Math.min(100, this.state.player.specEnergy + 10);
        this.notify();
      }
    }, 10000);
  },

  // === Skilling ===
  startSkilling(skillName, nodeIndex) {
    const nodes = SKILL_NODES[skillName];
    if (!nodes || !nodes[nodeIndex]) return;
    const node = nodes[nodeIndex];
    const skill = this.state.skills[skillName];
    if (skill.level < node.levelReq) {
      this.addChat(`You need ${node.levelReq} ${skillName} to do this!`, '#FF1744');
      this.notify();
      return;
    }
    if (this.skillTimer) { clearTimeout(this.skillTimer); this.skillTimer = null; }
    this.addChat(`You start ${node.name}...`, '#ABA193');
    this.notify();
    const doAction = () => {
      this.addXp(skillName, node.xp);
      if (node.produce) this.addItem(node.produce, 1);
      this.addChat(`You gained ${node.xp * this.state.serverSettings.xpMultiplier} ${skillName} XP!`, '#00E676');
      this.notify();
      this.skillTimer = setTimeout(doAction, node.time);
    };
    this.skillTimer = setTimeout(doAction, node.time);
  },

  stopSkilling() {
    if (this.skillTimer) { clearTimeout(this.skillTimer); this.skillTimer = null; }
    this.addChat('You stop skilling.', '#ABA193');
    this.notify();
  },

  // === Grand Exchange ===
  instantBuy(itemId, qty) {
    const market = this.state.market[itemId];
    if (!market) return;
    const cost = market.currentPrice * qty;
    if (this.state.player.coins < cost) {
      this.addChat('You don\'t have enough coins!', '#FF1744');
      this.notify();
      return;
    }
    this.state.player.coins -= cost;
    this.addItem(itemId, qty);
    this.addChat(`Bought ${qty}x ${market.name} for ${this.formatGp(cost)} GP.`, '#00E5FF');
    this.notify();
  },

  instantSell(itemId, qty) {
    const market = this.state.market[itemId];
    if (!market) return;
    const invItem = this.state.inventory.find(i => i.itemId === itemId);
    if (!invItem || invItem.amount < qty) {
      this.addChat('You don\'t have enough to sell!', '#FF1744');
      this.notify();
      return;
    }
    const revenue = market.currentPrice * qty;
    this.removeItem(invItem.slot, qty);
    this.state.player.coins += revenue;
    this.addChat(`Sold ${qty}x ${market.name} for ${this.formatGp(revenue)} GP.`, '#00E676');
    this.notify();
  },

  // === Commands ===
  setMaxCombat() {
    for (const s of SKILL_LIST) {
      this.state.skills[s.name].level = 99;
      this.state.skills[s.name].xp = getXpForLevel(99);
    }
    this.addBroadcast('⚡ Player activated ::max combat! All stats set to 99.');
    this.notify();
  },

  spawnItem(itemId, qty) {
    this.addItem(itemId, qty);
    this.addChat(`Spawned ${qty}x ${getItem(itemId).name}.`, '#FFD700');
    this.notify();
  },

  formatGp(amount) {
    if (amount >= 1000000000) return (amount / 1000000000).toFixed(2) + 'B';
    if (amount >= 1000000) return (amount / 1000000).toFixed(2) + 'M';
    if (amount >= 1000) return (amount / 1000).toFixed(1) + 'K';
    return amount.toString();
  },
};
