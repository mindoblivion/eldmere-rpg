// OSRS Game UI — rendering and interaction

const UI = {
  currentTab: 'world',
  tooltipEl: null,
  modalEl: null,
  modalContentEl: null,

  TABS: [
    { id: 'world',      icon: '🗺️', label: 'World' },
    { id: 'combat',     icon: '⚔️', label: 'Combat' },
    { id: 'skills',     icon: '📊', label: 'Skills' },
    { id: 'inventory',  icon: '🎒', label: 'Inv' },
    { id: 'equipment',  icon: '🛡️', label: 'Equip' },
    { id: 'prayer',     icon: '🙏', label: 'Prayer' },
    { id: 'market',     icon: '💹', label: 'GE' },
    { id: 'commands',   icon: '⌨️', label: 'Cmds' },
  ],

  init() {
    this.tooltipEl = document.getElementById('itemTooltip');
    this.modalEl = document.getElementById('modalOverlay');
    this.modalContentEl = document.getElementById('modalContent');
    Game.init();
    Game.subscribe(() => this.render());
    this.render();
  },

  render() {
    this.renderHeader();
    this.renderContent();
    this.renderTabs();
  },

  // === Header ===
  renderHeader() {
    const p = Game.state.player;
    const combatLvl = Game.getCombatLevel();
    document.getElementById('gameHeader').innerHTML = `
      <div class="header-left">
        <div>
          <div class="header-title">${p.name}</div>
          <div class="header-sub">Lvl ${combatLvl} • ${Game.formatGp(p.coins)} GP</div>
        </div>
      </div>
      <div class="vitals-bar">
        <div class="vital-orb hp" title="Hitpoints">${p.currentHp}/${p.maxHp}</div>
        <div class="vital-orb prayer" title="Prayer">${p.currentPrayer}/${p.maxPrayer}</div>
        <div class="vital-orb spec ${p.specEnabled ? 'active' : ''}" onclick="UI.toggleSpec()" title="Special Attack">${p.specEnergy}</div>
        <div class="vital-orb run" title="Run Energy">${p.runEnergy}</div>
      </div>
    `;
  },

  // === Tabs ===
  renderTabs() {
    const html = this.TABS.map(t => `
      <button class="tab-btn ${this.currentTab === t.id ? 'active' : ''}" onclick="UI.switchTab('${t.id}')">
        <span class="tab-icon">${t.icon}</span>
        <span>${t.label}</span>
      </button>
    `).join('');
    document.getElementById('tabBar').innerHTML = html;
  },

  switchTab(id) {
    this.currentTab = id;
    if (id !== 'combat') Game.stopCombat();
    if (id !== 'skills') Game.stopSkilling();
    this.render();
  },

  // === Content router ===
  renderContent() {
    const el = document.getElementById('gameContent');
    const map = {
      world: () => this.renderWorld(),
      combat: () => this.renderCombat(),
      skills: () => this.renderSkills(),
      inventory: () => this.renderInventory(),
      equipment: () => this.renderEquipment(),
      prayer: () => this.renderPrayer(),
      market: () => this.renderMarket(),
      commands: () => this.renderCommands(),
    };
    el.innerHTML = (map[this.currentTab] || map.world)();
  },

  // === World Screen ===
  renderWorld() {
    const p = Game.state.player;
    const recentChat = Game.state.chatLog.slice(-6);
    return `
      <div class="screen active">
        <div class="bevel-box gold" style="text-align:center; padding: 16px 8px;">
          <div style="font-size: 36px; margin-bottom: 4px;">🗺️</div>
          <div class="text-gold fw-bold fs-14">Edgeville Wilderness</div>
          <div class="text-muted fs-10">World 302 • Members • XP: ${Game.state.serverSettings.xpMultiplier}x</div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Quick Teleports</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <button class="osrs-btn" onclick="UI.switchTab('combat')">⚔️ Boss Lair</button>
            <button class="osrs-btn" onclick="UI.openSkilling()">🪓 Skilling</button>
            <button class="osrs-btn" onclick="UI.switchTab('market')">💹 Grand Exchange</button>
            <button class="osrs-btn" onclick="UI.openBank()">🏦 Bank</button>
          </div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Player Stats</div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Boss Kills</span><span class="text-gold">${p.totalBossKills}</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Deaths</span><span class="text-red">${p.totalDeaths}</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Coins</span><span class="text-gold">${Game.formatGp(p.coins)} GP</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Blood Money</span><span class="text-red">🩸 ${Game.formatGp(p.bloodMoney)}</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Session XP</span><span class="text-cyan">${Game.formatGp(Game.state.sessionTotalXp)}</span></div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Server Broadcasts</div>
          <div style="max-height: 80px; overflow-y: auto; font-size: 10px;">
            ${Game.state.broadcasts.length ? Game.state.broadcasts.slice(-5).map(b => `<div class="text-orange" style="padding: 1px 0;">${b}</div>`).join('') : '<div class="text-muted">No recent broadcasts.</div>'}
          </div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Chat</div>
          <div class="chat-box" id="chatBox">
            ${recentChat.map(c => `<div style="color:${c.color};">${c.msg}</div>`).join('') || '<div class="text-muted">Welcome to OSRS Impact!</div>'}
          </div>
        </div>
      </div>
    `;
  },

  // === Combat Screen ===
  renderCombat() {
    const boss = getBoss(Game.state.combat.currentBossId);
    const c = Game.state.combat;
    const p = Game.state.player;
    const hpRatio = c.bossHp / boss.maxHp;
    const phase = [...boss.phases].reverse().find(ph => hpRatio <= ph.hpThreshold) || boss.phases[0];
    const weapon = Game.getWeapon();

    return `
      <div class="screen active">
        <div class="flex-between mb-8">
          <div class="flex-row gap-4">
            <span style="font-size: 28px;">${boss.banner}</span>
            <div>
              <div class="text-yellow fw-bold fs-12">${boss.name}</div>
              <div class="text-muted fs-10">Lvl ${boss.combatLevel} • ${boss.attackStyle}</div>
            </div>
          </div>
          <button class="osrs-btn" onclick="UI.openBossSelector()">Change</button>
        </div>

        <div class="bevel-box" style="border-color: ${this.bossBorderColor(boss.id)};">
          <div class="flex-between mb-8">
            <span class="text-cyan fw-bold fs-10">Phase: ${phase.name}</span>
            <span class="fw-bold fs-10" style="color: ${hpRatio > 0.3 ? 'var(--green)' : 'var(--red)'};">${c.bossHp} / ${boss.maxHp} HP</span>
          </div>
          <div class="hp-bar-container mb-8">
            <div class="hp-bar-fill" style="width: ${hpRatio*100}%; background: ${hpRatio > 0.3 ? 'var(--hp-green)' : 'var(--hp-red)'};"></div>
            <div class="hp-bar-text">${Math.ceil(hpRatio*100)}%</div>
          </div>
          <div class="text-muted fs-10" style="margin-bottom: 6px;">⚠️ ${phase.mechanic}</div>
          <div class="text-orange fs-10">💡 ${phase.warning}</div>
          <div style="display: flex; gap: 4px; margin-top: 8px; min-height: 36px; flex-wrap: wrap;">
            ${c.bossHitsplats.map(h => `<div class="hitsplat ${h.isSpec ? 'spec' : (h.damage === 0 ? 'miss' : 'damage')}">${h.damage}</div>`).join('')}
          </div>
        </div>

        <div class="bevel-box">
          <div class="flex-between mb-8">
            <span class="text-gold fw-bold fs-11">Your HP</span>
            <span class="fw-bold fs-11" style="color: ${p.currentHp > p.maxHp*0.3 ? 'var(--green)' : 'var(--red)'};">${p.currentHp} / ${p.maxHp}</span>
          </div>
          <div class="hp-bar-container mb-8">
            <div class="hp-bar-fill" style="width: ${(p.currentHp/p.maxHp)*100}%; background: ${p.currentHp > p.maxHp*0.3 ? 'var(--hp-green)' : 'var(--hp-red)'};"></div>
          </div>
          <div style="display: flex; gap: 4px; min-height: 36px; flex-wrap: wrap;">
            ${c.playerHitsplats.map(h => `<div class="hitsplat ${h.damage === 0 ? 'miss' : 'damage'}">${h.damage}</div>`).join('')}
          </div>
        </div>

        <div class="bevel-box">
          <div class="flex-row gap-4 mb-8">
            <button class="osrs-btn ${c.isAutoAttacking ? 'danger' : 'success'}" onclick="UI.toggleAttack()" style="flex:1;">
              ${c.isAutoAttacking ? '⏸ Stop' : '⚔️ Attack'}
            </button>
            <button class="osrs-btn" onclick="Game.toggleSpec()" style="flex:1;" id="specBtn">
              ${p.specEnabled ? '⚡ Spec ON' : '⚡ Spec'} (${p.specEnergy}%)
            </button>
          </div>
          <div class="flex-row gap-4 mb-8">
            ${COMBAT_STYLES.map(s => `<button class="style-btn ${p.combatStyle === s.id ? 'active' : ''}" onclick="Game.setCombatStyle('${s.id}')">${s.xpSkill}</button>`).join('')}
          </div>
          <div class="text-muted fs-10 mb-8">Weapon: ${weapon.name} ${weapon.specName ? '• Spec: ' + weapon.specName + ' (' + (weapon.specCost||0) + '%)' : ''}</div>
          ${c.victoryLoot ? this.renderVictoryLoot(c.victoryLoot, boss) : ''}
        </div>

        <div class="bevel-box">
          <div class="section-title">Combat Log</div>
          <div class="combat-log" id="combatLog">
            ${c.combatLogs.map(l => `<div class="combat-log-entry" style="color:${l.color};">${l.text}</div>`).join('') || '<div class="text-muted">Select a boss and attack!</div>'}
          </div>
        </div>
      </div>
    `;
  },

  renderVictoryLoot(loot, boss) {
    return `
      <div style="background: rgba(0,230,118,0.1); border: 2px solid var(--green); border-radius: 4px; padding: 8px; margin-top: 8px;">
        <div class="text-green fw-bold fs-11 mb-8">🏆 ${boss.name} Defeated!</div>
        <div class="text-gold fs-10 mb-8">🩸 +${boss.bloodMoneyReward} Blood Money • +${boss.slayerXpReward} Slayer XP</div>
        ${loot.length ? loot.map(d => {
          const item = getItem(d.itemId);
          return `<div class="fs-11" style="color: ${TIER_COLORS[item.tier]};">${item.icon} ${item.name} x${d.qty}</div>`;
        }).join('') : '<div class="text-muted fs-10">No rare drops this kill.</div>'}
        <button class="osrs-btn success w-full mt-4" onclick="UI.resetBoss()">Fight Again</button>
      </div>
    `;
  },

  bossBorderColor(id) {
    const colors = { nex: '#9C27B0', void_wyrm: '#673AB7', corporeal_beast: '#009688', jad: '#FF5722' };
    return colors[id] || 'var(--border-gold)';
  },

  // === Skills Screen ===
  renderSkills() {
    const rows = SKILL_LIST.map(s => {
      const data = Game.state.skills[s.name];
      const xpForNext = getXpForLevel(data.level + 1);
      const xpForCurrent = getXpForLevel(data.level);
      const progress = data.level >= 99 ? 1 : (data.xp - xpForCurrent) / Math.max(1, xpForNext - xpForCurrent);
      return `
        <div class="skill-row">
          <span class="skill-icon">${s.icon}</span>
          <span class="skill-name">${s.name}</span>
          <div class="skill-xp-bar"><div class="skill-xp-fill" style="width: ${progress*100}%;"></div></div>
          <span class="skill-level">${data.level}</span>
        </div>
      `;
    }).join('');

    const skillingTabs = ['Woodcutting', 'Fishing', 'Mining', 'Cooking'];
    const skillingHtml = skillingTabs.map(skill => {
      const nodes = SKILL_NODES[skill] || [];
      const playerLvl = Game.state.skills[skill].level;
      return `
        <div class="bevel-box">
          <div class="section-title">${skill} (Lvl ${playerLvl})</div>
          ${nodes.map((n, i) => `
            <div class="skill-node ${playerLvl < n.levelReq ? 'locked' : ''}" onclick="${playerLvl >= n.levelReq ? `Game.startSkilling('${skill}', ${i})` : ''}">
              <span style="font-size: 20px;">${n.icon}</span>
              <div style="flex:1;">
                <div class="fs-11 fw-bold">${n.name}</div>
                <div class="fs-10 text-muted">+${n.xp} XP • Req: Lvl ${n.levelReq}</div>
              </div>
              ${playerLvl >= n.levelReq ? '<span class="text-green fs-10">▶</span>' : '<span class="text-red fs-10">🔒</span>'}
            </div>
          `).join('')}
        </div>
      `;
    }).join('');

    return `
      <div class="screen active">
        <div class="bevel-box">
          <div class="section-title">Skills</div>
          ${rows}
        </div>
        <div class="bevel-box">
          <div class="flex-between">
            <div class="section-title" style="margin:0;">Skilling Actions</div>
            <button class="osrs-btn danger" onclick="Game.stopSkilling()">⏹ Stop</button>
          </div>
          <div class="text-muted fs-10 mb-8">Tap a node to start training. XP is multiplied by ${Game.state.serverSettings.xpMultiplier}x.</div>
        </div>
        ${skillingHtml}
      </div>
    `;
  },

  // === Inventory Screen ===
  renderInventory() {
    const inv = Game.state.inventory;
    const slots = [];
    for (let i = 0; i < 28; i++) {
      const item = inv.find(it => it.slot === i);
      if (item) {
        const def = getItem(item.itemId);
        const tierColor = TIER_COLORS[def.tier] || '#666';
        slots.push(`
          <div class="item-slot" onclick="UI.openItemMenu(${i})" onmouseenter="UI.showTooltip(event, '${item.itemId}')" onmouseleave="UI.hideTooltip()">
            <div class="item-tier-bar" style="background: ${tierColor};"></div>
            <span>${def.icon}</span>
            ${item.amount > 1 ? `<span class="item-qty">${Game.formatGp(item.amount)}</span>` : ''}
          </div>
        `);
      } else {
        slots.push(`<div class="item-slot"></div>`);
      }
    }
    return `
      <div class="screen active">
        <div class="bevel-box">
          <div class="flex-between mb-8">
            <div class="section-title" style="margin:0;">Inventory (${inv.length}/28)</div>
            <div class="text-gold fs-11">🪙 ${Game.formatGp(Game.state.player.coins)} GP</div>
          </div>
          <div class="inv-grid">${slots.join('')}</div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Quick Actions</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <button class="osrs-btn" onclick="UI.switchTab('equipment')">🛡️ Equipment</button>
            <button class="osrs-btn" onclick="UI.switchTab('combat')">⚔️ Combat</button>
          </div>
        </div>
      </div>
    `;
  },

  openItemMenu(slotIndex) {
    const item = Game.state.inventory.find(i => i.slot === slotIndex);
    if (!item) return;
    const def = getItem(item.itemId);
    let buttons = '';
    if (def.slot) buttons += `<button class="osrs-btn w-full mb-8" onclick="Game.equipItem(${slotIndex}); UI.closeModal();">Equip</button>`;
    if (def.isConsumable || def.isMysteryBox) buttons += `<button class="osrs-btn success w-full mb-8" onclick="Game.consumeItem(${slotIndex}); UI.closeModal();">${def.isMysteryBox ? 'Open' : 'Eat/Drink'}</button>`;
    buttons += `<button class="osrs-btn danger w-full" onclick="Game.dropItem(${slotIndex}); UI.closeModal();">Drop</button>`;

    this.showModal(`
      <div class="modal-title" style="color: ${TIER_COLORS[def.tier]};">${def.icon} ${def.name}</div>
      <div class="text-muted fs-10 mb-8">Quantity: ${item.amount}</div>
      <div class="fs-11 mb-8">${def.examine}</div>
      ${this.renderItemStats(def)}
      <div class="mt-8">${buttons}</div>
    `);
  },

  renderItemStats(def) {
    const stats = [];
    if (def.attackSlash) stats.push(`Slash: +${def.attackSlash}`);
    if (def.attackCrush) stats.push(`Crush: +${def.attackCrush}`);
    if (def.attackStab) stats.push(`Stab: +${def.attackStab}`);
    if (def.attackRanged) stats.push(`Ranged: +${def.attackRanged}`);
    if (def.attackMagic) stats.push(`Magic: +${def.attackMagic}`);
    if (def.defenceMelee) stats.push(`Def Melee: +${def.defenceMelee}`);
    if (def.defenceRanged) stats.push(`Def Ranged: +${def.defenceRanged}`);
    if (def.defenceMagic) stats.push(`Def Magic: +${def.defenceMagic}`);
    if (def.strengthBonus) stats.push(`Str: +${def.strengthBonus}`);
    if (def.rangedStrengthBonus) stats.push(`Ranged Str: +${def.rangedStrengthBonus}`);
    if (def.prayerBonus) stats.push(`Prayer: +${def.prayerBonus}`);
    if (def.healAmount) stats.push(`Heals: ${def.healAmount} HP`);
    if (def.prayerRestore) stats.push(`Restores: ${def.prayerRestore} Prayer`);
    if (def.specName) stats.push(`Spec: ${def.specName} (${def.specCost}%)`);
    if (!stats.length) return '';
    return `<div class="text-cyan fs-10">${stats.join(' • ')}</div>`;
  },

  // === Equipment Screen ===
  renderEquipment() {
    const eq = Game.state.equipment;
    const slotDef = (name) => {
      const id = eq[name];
      if (!id) return `<div class="item-slot equip-slot"></div><div class="equip-label">${name}</div>`;
      const def = getItem(id);
      return `
        <div class="item-slot equip-slot" onclick="Game.unequipItem('${name}')" onmouseenter="UI.showTooltip(event, '${id}')" onmouseleave="UI.hideTooltip()">
          <div class="item-tier-bar" style="background: ${TIER_COLORS[def.tier]};"></div>
          <span>${def.icon}</span>
        </div>
        <div class="equip-label">${name}</div>
      `;
    };

    const totalStr = Game.getTotalStr();
    const totalDef = Game.getTotalDefMelee();
    const totalRangedStr = Game.getTotalRangedStr();

    return `
      <div class="screen active">
        <div class="bevel-box">
          <div class="section-title">Equipment</div>
          <div class="equip-layout">
            <div class="equip-col">
              ${slotDef('HEAD')}
              ${slotDef('CAPE')}
              ${slotDef('AMULET')}
              ${slotDef('AMMO')}
            </div>
            <div class="equip-col">
              ${slotDef('WEAPON')}
              ${slotDef('BODY')}
              ${slotDef('SHIELD')}
            </div>
            <div class="equip-col">
              ${slotDef('GLOVES')}
              ${slotDef('LEGS')}
              ${slotDef('BOOTS')}
              ${slotDef('RING')}
            </div>
          </div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Equipment Stats</div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Melee Strength</span><span class="text-green">+${totalStr}</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Ranged Strength</span><span class="text-green">+${totalRangedStr}</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Defence (Melee)</span><span class="text-cyan">+${totalDef}</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Divine Shield</span><span class="${Game.hasDivine() ? 'text-green' : 'text-muted'}">${Game.hasDivine() ? '✅ Active' : '❌'}</span></div>
          <div class="flex-between fs-11"><span class="text-muted">Elysian Shield</span><span class="${Game.hasElysian() ? 'text-green' : 'text-muted'}">${Game.hasElysian() ? '✅ Active' : '❌'}</span></div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Current Weapon</div>
          ${this.renderWeaponInfo()}
        </div>
      </div>
    `;
  },

  renderWeaponInfo() {
    const w = Game.getWeapon();
    return `
      <div class="flex-row gap-8 mb-8">
        <span style="font-size: 24px;">${w.icon}</span>
        <div>
          <div class="fw-bold fs-12" style="color: ${TIER_COLORS[w.tier]};">${w.name}</div>
          <div class="text-muted fs-10">${w.slot} • Speed: ${w.attackSpeedTicks} ticks</div>
        </div>
      </div>
      ${this.renderItemStats(w)}
    `;
  },

  // === Prayer Screen ===
  renderPrayer() {
    const p = Game.state.player;
    const prayerLvl = Game.state.skills.Prayer.level;
    return `
      <div class="screen active">
        <div class="bevel-box">
          <div class="flex-between mb-8">
            <div class="section-title" style="margin:0;">Prayer</div>
            <div class="text-cyan fs-11">🙏 ${p.currentPrayer}/${p.maxPrayer}</div>
          </div>
          <div class="prayer-grid">
            ${PRAYERS.map(pr => {
              const locked = prayerLvl < pr.levelReq;
              const active = p.activePrayer === pr.id;
              return `
                <div class="prayer-btn ${active ? 'active' : ''} ${locked ? 'locked' : ''}" onclick="${locked ? '' : `Game.setPrayer('${pr.id}')`}">
                  <div class="prayer-icon">${pr.icon}</div>
                  <div class="prayer-label">${pr.title.split('(')[0].trim()}</div>
                  <div class="prayer-label text-muted">${pr.levelReq > 1 ? 'Lvl ' + pr.levelReq : ''}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Active Prayer</div>
          <div class="fs-11 ${p.activePrayer !== 'NONE' ? 'text-cyan' : 'text-muted'}">
            ${p.activePrayer !== 'NONE' ? PRAYERS.find(pr => pr.id === p.activePrayer).title : 'No prayer active'}
          </div>
          <div class="text-muted fs-10 mt-4">Prayer reduces incoming damage by 85% when matched to the boss attack style.</div>
        </div>
      </div>
    `;
  },

  // === Market / Grand Exchange ===
  renderMarket() {
    const market = Game.state.market;
    const ids = Object.keys(market).sort((a, b) => market[b].basePrice - market[a].basePrice);
    return `
      <div class="screen active">
        <div class="bevel-box">
          <div class="flex-between mb-8">
            <div class="section-title" style="margin:0;">Grand Exchange</div>
            <div class="text-gold fs-11">🪙 ${Game.formatGp(Game.state.player.coins)} GP</div>
          </div>
          <div class="text-muted fs-10 mb-8">Buy and sell items instantly at market price.</div>
        </div>
        ${ids.map(id => {
          const m = market[id];
          const item = getItem(id);
          const change = m.change24h || 0;
          const changeClass = change >= 0 ? 'up' : 'down';
          const changeStr = (change >= 0 ? '+' : '') + change.toFixed(1) + '%';
          return `
            <div class="market-row">
              <span class="market-icon">${item.icon}</span>
              <div class="market-name">
                <div style="color: ${TIER_COLORS[item.tier]};">${m.name}</div>
                <div class="market-change ${changeClass}">${changeStr} • Vol: ${m.volume24h}</div>
              </div>
              <div class="market-price">${Game.formatGp(m.currentPrice)}</div>
              <div class="market-actions">
                <button class="osrs-btn market-btn" onclick="UI.openMarketBuy('${id}')">Buy</button>
                <button class="osrs-btn market-btn" onclick="UI.openMarketSell('${id}')">Sell</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  openMarketBuy(itemId) {
    const m = Game.state.market[itemId];
    const item = getItem(itemId);
    this.showModal(`
      <div class="modal-title">${item.icon} ${m.name}</div>
      <div class="fs-11 mb-8">Price: ${Game.formatGp(m.currentPrice)} GP each</div>
      <div class="fs-11 mb-8 text-muted">Your coins: ${Game.formatGp(Game.state.player.coins)} GP</div>
      <div class="flex-row gap-4 mb-8">
        <button class="osrs-btn" onclick="Game.instantBuy('${itemId}', 1); UI.closeModal();">Buy 1</button>
        <button class="osrs-btn" onclick="Game.instantBuy('${itemId}', 5); UI.closeModal();">Buy 5</button>
        <button class="osrs-btn" onclick="Game.instantBuy('${itemId}', 10); UI.closeModal();">Buy 10</button>
      </div>
      <button class="osrs-btn w-full" onclick="UI.closeModal()">Cancel</button>
    `);
  },

  openMarketSell(itemId) {
    const m = Game.state.market[itemId];
    const item = getItem(itemId);
    const invItem = Game.state.inventory.find(i => i.itemId === itemId);
    const have = invItem ? invItem.amount : 0;
    this.showModal(`
      <div class="modal-title">${item.icon} ${m.name}</div>
      <div class="fs-11 mb-8">Price: ${Game.formatGp(m.currentPrice)} GP each</div>
      <div class="fs-11 mb-8 text-muted">You have: ${have}</div>
      <div class="flex-row gap-4 mb-8">
        <button class="osrs-btn" onclick="Game.instantSell('${itemId}', 1); UI.closeModal();">Sell 1</button>
        <button class="osrs-btn" onclick="Game.instantSell('${itemId}', 5); UI.closeModal();">Sell 5</button>
        <button class="osrs-btn" onclick="Game.instantSell('${itemId}', ${Math.min(10, have)}); UI.closeModal();">Sell ${Math.min(10, have)}</button>
      </div>
      <button class="osrs-btn w-full" onclick="UI.closeModal()">Cancel</button>
    `);
  },

  // === Commands Screen ===
  renderCommands() {
    return `
      <div class="screen active">
        <div class="bevel-box">
          <div class="section-title">Server Commands</div>
          <div class="text-muted fs-10 mb-8">RSPS-style commands for the Impact private server.</div>
          <button class="osrs-btn w-full mb-8" onclick="Game.setMaxCombat()">⚡ ::max — Set all stats to 99</button>
          <button class="osrs-btn w-full mb-8" onclick="UI.openSpawnMenu()">📦 ::item — Spawn an item</button>
          <button class="osrs-btn w-full mb-8" onclick="UI.openBank()">🏦 ::bank — Open bank</button>
          <button class="osrs-btn w-full mb-8" onclick="Game.addXp('Attack', 50000); Game.notify();">📖 ::addxp — Add 50k Attack XP</button>
        </div>
        <div class="bevel-box">
          <div class="section-title">Server Settings</div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">XP Multiplier</span><span class="text-gold">${Game.state.serverSettings.xpMultiplier}x</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Drop Rate Multiplier</span><span class="text-gold">${Game.state.serverSettings.dropRateMultiplier}x</span></div>
          <div class="flex-between fs-11 mb-8"><span class="text-muted">Server Mode</span><span class="text-cyan">${Game.state.serverSettings.serverMode || 'REGULAR'}</span></div>
        </div>
        <div class="bevel-box">
          <div class="section-title">Collection Log</div>
          <div style="max-height: 200px; overflow-y: auto;">
            ${Object.keys(Game.state.collectionLog).length ? Object.entries(Game.state.collectionLog).map(([key, count]) => {
              const [bossId, itemId] = key.split('-');
              const boss = getBoss(bossId);
              const item = getItem(itemId);
              return `<div class="coll-entry"><span>${item.icon}</span><span style="color:${TIER_COLORS[item.tier]};">${item.name}</span><span class="text-muted">from ${boss ? boss.name : bossId}</span><span class="coll-count">x${count}</span></div>`;
            }).join('') : '<div class="text-muted fs-10">No drops logged yet. Defeat bosses to collect!</div>'}
          </div>
        </div>
        <div class="bevel-box">
          <button class="osrs-btn danger w-full" onclick="UI.confirmReset()">🗑️ Reset Game Data</button>
        </div>
      </div>
    `;
  },

  // === Modals ===
  openBossSelector() {
    const html = BOSSES.map(b => `
      <div class="boss-card ${Game.state.combat.currentBossId === b.id ? 'selected' : ''}" onclick="Game.selectBoss('${b.id}'); UI.closeModal();">
        <span class="boss-banner">${b.banner}</span>
        <div class="boss-info">
          <div class="boss-name">${b.name}</div>
          <div class="boss-meta">Lvl ${b.combatLevel} • ${b.maxHp} HP • Max Hit ${b.maxHit}</div>
        </div>
      </div>
    `).join('');
    this.showModal(`<div class="modal-title">Select a Boss</div>${html}<button class="osrs-btn w-full mt-8" onclick="UI.closeModal()">Close</button>`);
  },

  openSpawnMenu() {
    const categories = {
      'Weapons': ['ancient_godsword','dragon_claws_or','twisted_bow_impact','scythe_of_vitur_overcharged','armadyl_godsword','abyssal_whip_blood','dragon_dagger_p','korasi_sword'],
      'Armor': ['torva_full_helm','torva_platebody','torva_platelegs','divine_spirit_shield','infernal_max_cape','amulet_of_torture_or','ferocious_gloves','primordial_boots','berserker_ring_i'],
      'Consumables': ['cooked_shark','anglerfish','saradomin_brew','super_combat_potion','prayer_potion','super_restore'],
      'Special': ['impact_mystery_box','ultra_mystery_box','dark_relic','casket_50m','dragon_arrows'],
    };
    const html = Object.entries(categories).map(([cat, ids]) => `
      <div class="section-title mt-8">${cat}</div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
        ${ids.map(id => {
          const item = getItem(id);
          return `<button class="osrs-btn" style="font-size: 10px; padding: 6px;" onclick="Game.spawnItem('${id}', 1); UI.closeModal();">${item.icon} ${item.name}</button>`;
        }).join('')}
      </div>
    `).join('');
    this.showModal(`<div class="modal-title">::item — Spawn Item</div>${html}<button class="osrs-btn w-full mt-8" onclick="UI.closeModal()">Close</button>`);
  },

  openBank() {
    this.showModal(`
      <div class="modal-title">🏦 Bank</div>
      <div class="text-muted fs-11 mb-8">Your bank is a shared storage. Here you can see your total wealth.</div>
      <div class="bevel-box gold">
        <div class="flex-between fs-11 mb-8"><span class="text-muted">Coins</span><span class="text-gold">🪙 ${Game.formatGp(Game.state.player.coins)}</span></div>
        <div class="flex-between fs-11 mb-8"><span class="text-muted">Blood Money</span><span class="text-red">🩸 ${Game.formatGp(Game.state.player.bloodMoney)}</span></div>
        <div class="flex-between fs-11 mb-8"><span class="text-muted">Donor Points</span><span class="text-cyan">${Game.state.player.donorPoints}</span></div>
        <div class="flex-between fs-11"><span class="text-muted">Inventory Value</span><span class="text-gold">${Game.formatGp(Game.state.inventory.reduce((s, i) => s + getItem(i.itemId).baseValue * i.amount, 0))}</span></div>
      </div>
      <button class="osrs-btn w-full mt-8" onclick="UI.closeModal()">Close</button>
    `);
  },

  openSkilling() {
    this.switchTab('skills');
  },

  confirmReset() {
    this.showModal(`
      <div class="modal-title text-red">⚠️ Reset Game Data?</div>
      <div class="fs-11 mb-8">This will erase all progress, inventory, and stats. This cannot be undone.</div>
      <div class="flex-row gap-4">
        <button class="osrs-btn danger" style="flex:1;" onclick="Game.reset(); UI.closeModal();">Yes, Reset</button>
        <button class="osrs-btn" style="flex:1;" onclick="UI.closeModal();">Cancel</button>
      </div>
    `);
  },

  showModal(html) {
    this.modalContentEl.innerHTML = html;
    this.modalEl.classList.add('active');
  },

  closeModal() {
    this.modalEl.classList.remove('active');
  },

  // === Tooltip ===
  showTooltip(e, itemId) {
    const def = getItem(itemId);
    const stats = this.renderItemStats(def);
    this.tooltipEl.innerHTML = `
      <div class="tt-name" style="color: ${TIER_COLORS[def.tier]};">${def.icon} ${def.name}</div>
      <div class="text-muted fs-10">${def.tier} • ${Game.formatGp(def.baseValue)} GP</div>
      ${stats ? `<div class="tt-stats">${stats}</div>` : ''}
      <div class="tt-examine">${def.examine}</div>
    `;
    this.tooltipEl.style.display = 'block';
    const rect = e.target.getBoundingClientRect();
    let x = rect.left + rect.width + 8;
    let y = rect.top;
    if (x + 200 > window.innerWidth) x = rect.left - 208;
    if (y + 150 > window.innerHeight) y = window.innerHeight - 160;
    this.tooltipEl.style.left = x + 'px';
    this.tooltipEl.style.top = y + 'px';
  },

  hideTooltip() {
    this.tooltipEl.style.display = 'none';
  },

  // === Actions ===
  toggleAttack() {
    if (Game.state.combat.isAutoAttacking) {
      Game.stopCombat();
    } else {
      if (Game.state.combat.bossHp <= 0) {
        const boss = getBoss(Game.state.combat.currentBossId);
        Game.state.combat.bossHp = boss.maxHp;
        Game.state.combat.victoryLoot = null;
      }
      Game.startCombat();
    }
  },

  toggleSpec() {
    Game.toggleSpec();
  },

  resetBoss() {
    const boss = getBoss(Game.state.combat.currentBossId);
    Game.state.combat.bossHp = boss.maxHp;
    Game.state.combat.victoryLoot = null;
    Game.state.combat.bossHitsplats = [];
    Game.state.combat.playerHitsplats = [];
    Game.state.combat.combatLogs = [];
    Game.notify();
  },
};

// Auto-scroll chat and combat log
const observer = new MutationObserver(() => {
  const cb = document.getElementById('chatBox');
  if (cb) cb.scrollTop = cb.scrollHeight;
  const cl = document.getElementById('combatLog');
  if (cl) cl.scrollTop = cl.scrollHeight;
});
document.addEventListener('DOMContentLoaded', () => {
  UI.init();
  observer.observe(document.body, { childList: true, subtree: true });
  // Close modal on overlay click
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) UI.closeModal();
  });
});
