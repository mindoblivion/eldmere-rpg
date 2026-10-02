import type { ZoneDefinition, ZoneEntitySpawn, GroundItem, Hitsplat, ChatLogEntry, InventoryItem, EquipmentSlot, CombatStyle } from "./types";
import { getZone } from "./data/zones";
import { COMBAT_NPCS, RESOURCES, FISHING_SPOTS, COOKING_CONFIG, SMELTING_CONFIG, SKILLS, getLevelForXp, getXpForLevel } from "./data/gameConfig";
import { getItem, ITEMS } from "./data/items";

export interface WorldEntity {
  id: string;
  name: string;
  emoji: string;
  tileX: number;
  tileY: number;
  type: string;
  examineText: string;
  combatLevel: number;
  currentHp: number;
  maxHp: number;
  attackSpeed: number;
  maxHit: number;
  attackLevel: number;
  strengthLevel: number;
  defenceLevel: number;
  npcId?: string;
  aggressive: boolean;
  aggroRange: number;
  wanderRange: number;
  respawnTicks: number;
  spawnTileX: number;
  spawnTileY: number;
  isDead: boolean;
  deadTicks: number;
  isResource: boolean;
  isInteractiveObject: boolean;
  isNpc: boolean;
  isBlocked: boolean;
  depleted: boolean;
  depletedTicks: number;
  attackStyle?: string;
  attackRange?: number;
  chatterLines: string[];
}

export interface PlayerState {
  name: string;
  tileX: number;
  tileY: number;
  hp: number;
  maxHp: number;
  prayer: number;
  maxPrayer: number;
  specEnergy: number;
  runEnergy: number;
  skills: Record<string, { xp: number; level: number }>;
  inventory: (InventoryItem | null)[];
  equipment: Partial<Record<EquipmentSlot, string>>;
  bank: Record<string, number>;
  combatStyle: CombatStyle;
  combatLevel: number;
}

export interface GameState {
  zoneId: string;
  zone: ZoneDefinition;
  player: PlayerState;
  entities: WorldEntity[];
  groundItems: GroundItem[];
  hitsplats: Hitsplat[];
  chatLogs: ChatLogEntry[];
  path: { x: number; y: number }[];
  combatTargetId: string | null;
  skillingTargetId: string | null;
  tick: number;
  lastAttackedTick: number;
  npcAttackTick: number;
  isMoving: boolean;
}

export interface ShopItem {
  itemId: string;
  price: number;
}

export const SHOP_INVENTORIES: Record<string, ShopItem[]> = {
  npc_shopkeeper_general: [
    { itemId: "tinderbox", price: 50 },
    { itemId: "hammer", price: 10 },
    { itemId: "knife", price: 10 },
    { itemId: "small_fishing_net", price: 100 },
    { itemId: "fly_fishing_rod", price: 500 },
    { itemId: "feathers", price: 5 },
    { itemId: "bread", price: 12 },
    { itemId: "cooked_chicken", price: 60 },
  ],
  npc_shopkeeper_weapons: [
    { itemId: "bronze_dagger", price: 10 },
    { itemId: "bronze_sword", price: 26 },
    { itemId: "bronze_scimitar", price: 32 },
    { itemId: "iron_scimitar", price: 112 },
    { itemId: "steel_scimitar", price: 400 },
    { itemId: "bronze_full_helm", price: 44 },
    { itemId: "bronze_platebody", price: 160 },
    { itemId: "bronze_platelegs", price: 80 },
    { itemId: "bronze_kiteshield", price: 68 },
    { itemId: "iron_full_helm", price: 150 },
    { itemId: "iron_platebody", price: 560 },
    { itemId: "iron_platelegs", price: 280 },
    { itemId: "iron_kiteshield", price: 238 },
    { itemId: "leather_gloves", price: 6 },
    { itemId: "leather_boots", price: 6 },
    { itemId: "bronze_axe", price: 100 },
    { itemId: "iron_axe", price: 500 },
    { itemId: "bronze_pickaxe", price: 100 },
    { itemId: "iron_pickaxe", price: 500 },
    { itemId: "shortbow", price: 50 },
    { itemId: "bronze_arrow", price: 3 },
  ],
};

let hitIdCounter = 0;
let chatIdCounter = 0;

export function createInitialState(): GameState {
  const zone = getZone("tutorial_island");
  const skills: Record<string, { xp: number; level: number }> = {};
  for (const s of SKILLS) {
    skills[s.id] = { xp: s.defaultXp, level: s.defaultLevel };
  }

  const player: PlayerState = {
    name: "Adventurer",
    tileX: zone.spawnTileX,
    tileY: zone.spawnTileY,
    hp: 10,
    maxHp: 10,
    prayer: 1,
    maxPrayer: 1,
    specEnergy: 100,
    runEnergy: 100,
    skills,
    inventory: new Array(28).fill(null),
    equipment: {},
    bank: {},
    combatStyle: "ACCURATE",
    combatLevel: 3,
  };

  // Starter kit
  addToInventory(player, "bronze_axe", 1);
  addToInventory(player, "bronze_pickaxe", 1);
  addToInventory(player, "small_fishing_net", 1);
  addToInventory(player, "tinderbox", 1);
  addToInventory(player, "bronze_dagger", 1);
  addToInventory(player, "coins", 25);

  const entities = spawnEntities(zone);

  return {
    zoneId: "tutorial_island",
    zone,
    player,
    entities,
    groundItems: [],
    hitsplats: [],
    chatLogs: [
      { id: chatIdCounter++, message: "Welcome to Dungeon Quest in the realm of Eldara.", color: "#FFD700" },
      { id: chatIdCounter++, message: "Tap to walk. Tap NPCs, objects, or items to interact.", color: "#81C784" },
      { id: chatIdCounter++, message: "Fight rats and chickens, chop trees, mine rocks, fish!", color: "#00E5FF" },
    ],
    path: [],
    combatTargetId: null,
    skillingTargetId: null,
    tick: 0,
    lastAttackedTick: -100,
    npcAttackTick: -100,
    isMoving: false,
  };
}

function spawnEntities(zone: ZoneDefinition): WorldEntity[] {
  return zone.entities.map((s: ZoneEntitySpawn) => {
    const isCombat = s.isCombatNpc;
    const npcConfig = isCombat ? COMBAT_NPCS[s.entityType] : undefined;
    const isResource = s.isResource;
    return {
      id: s.id,
      name: s.name,
      emoji: s.emoji,
      tileX: s.tileX,
      tileY: s.tileY,
      type: s.entityType,
      examineText: s.examineText,
      combatLevel: s.combatLevel ?? 0,
      currentHp: npcConfig?.hp ?? 1,
      maxHp: npcConfig?.hp ?? 1,
      attackSpeed: npcConfig?.attackSpeed ?? 4,
      maxHit: npcConfig?.maxHit ?? 0,
      attackLevel: npcConfig?.attackLevel ?? 0,
      strengthLevel: npcConfig?.strengthLevel ?? 0,
      defenceLevel: npcConfig?.defenceLevel ?? 0,
      npcId: s.entityType,
      aggressive: npcConfig?.aggressive ?? false,
      aggroRange: npcConfig?.aggroRange ?? 0,
      wanderRange: s.wanderRadius ?? npcConfig?.wanderRange ?? 0,
      respawnTicks: npcConfig?.respawnTicks ?? 30,
      spawnTileX: s.tileX,
      spawnTileY: s.tileY,
      isDead: false,
      deadTicks: 0,
      isResource,
      isInteractiveObject: s.isInteractiveObject ?? false,
      isNpc: s.isNpc ?? false,
      isBlocked: s.isBlocked ?? false,
      depleted: false,
      depletedTicks: 0,
      attackStyle: npcConfig?.attackStyle,
      attackRange: npcConfig?.attackRange,
      chatterLines: s.chatterLines ?? [],
    };
  });
}

export function addToInventory(player: PlayerState, itemId: string, amount: number = 1): boolean {
  const def = getItem(itemId);
  // Stackable
  if (def.isStackable) {
    const existing = player.inventory.find(s => s?.itemId === itemId);
    if (existing) { existing.amount += amount; return true; }
  }
  // Find empty slot
  const emptyIdx = player.inventory.findIndex(s => s === null);
  if (emptyIdx === -1) return false;
  player.inventory[emptyIdx] = { itemId, amount };
  return true;
}

export function removeFromInventory(player: PlayerState, itemId: string, amount: number = 1): boolean {
  let remaining = amount;
  for (let i = 0; i < player.inventory.length; i++) {
    const slot = player.inventory[i];
    if (slot && slot.itemId === itemId) {
      const take = Math.min(slot.amount, remaining);
      slot.amount -= take;
      remaining -= take;
      if (slot.amount <= 0) player.inventory[i] = null;
      if (remaining <= 0) return true;
    }
  }
  return remaining <= 0;
}

export function countItem(player: PlayerState, itemId: string): number {
  return player.inventory.reduce((sum, s) => sum + (s?.itemId === itemId ? s.amount : 0), 0);
}

export function getSkillLevel(player: PlayerState, skillName: string): number {
  return player.skills[skillName.toLowerCase()]?.level ?? 1;
}

export function getSkillXp(player: PlayerState, skillName: string): number {
  return player.skills[skillName.toLowerCase()]?.xp ?? 0;
}

export function addXp(player: PlayerState, skillName: string, amount: number): { leveledUp: boolean; newLevel: number } | null {
  const key = skillName.toLowerCase();
  const skill = player.skills[key];
  if (!skill) return null;
  const oldLevel = getLevelForXp(skill.xp);
  skill.xp += amount;
  const newLevel = getLevelForXp(skill.xp);
  skill.level = newLevel;
  if (newLevel > oldLevel) {
    // Update max HP
    if (key === "hitpoints") {
      player.maxHp = newLevel;
      player.hp = Math.min(player.hp + (newLevel - oldLevel), player.maxHp);
    }
    if (key === "prayer") {
      player.maxPrayer = newLevel;
    }
    recalcCombatLevel(player);
    return { leveledUp: true, newLevel };
  }
  return null;
}

export function recalcCombatLevel(player: PlayerState) {
  const atk = getSkillLevel(player, "attack");
  const str = getSkillLevel(player, "strength");
  const def = getSkillLevel(player, "defence");
  const hp = getSkillLevel(player, "hitpoints");
  const ranged = getSkillLevel(player, "ranged");
  const magic = getSkillLevel(player, "magic");
  const prayer = getSkillLevel(player, "prayer");
  const base = 0.25 * (def + hp + Math.floor(prayer / 2));
  const melee = 0.325 * (atk + str);
  const range = 0.325 * Math.floor(ranged / 2 + ranged);
  const mage = 0.325 * Math.floor(magic / 2 + magic);
  player.combatLevel = Math.floor(base + Math.max(melee, range, mage));
}

export function getEquipmentBonus(player: PlayerState, stat: string): number {
  let total = 0;
  for (const slot of Object.keys(player.equipment) as EquipmentSlot[]) {
    const itemId = player.equipment[slot];
    if (!itemId) continue;
    const def = getItem(itemId);
    total += (def as any)[stat] ?? 0;
  }
  return total;
}

export function getWeaponDef(player: PlayerState) {
  const weaponId = player.equipment["WEAPON"];
  return weaponId ? getItem(weaponId) : null;
}

export function isBlocked(state: GameState, x: number, y: number): boolean {
  const zone = state.zone;
  if (x < 0 || y < 0 || x >= zone.width || y >= zone.height) return true;
  if (zone.blockedTiles.has(`${x},${y}`)) return true;
  // Check entities
  for (const e of state.entities) {
    if (e.isDead) continue;
    if (e.tileX === x && e.tileY === y && (e.isBlocked || e.isResource)) return true;
  }
  return false;
}

export function findPath(state: GameState, sx: number, sy: number, tx: number, ty: number): { x: number; y: number }[] {
  if (sx === tx && sy === ty) return [];
  // BFS
  const visited = new Set<string>();
  const queue: { x: number; y: number; path: { x: number; y: number }[] }[] = [{ x: sx, y: sy, path: [] }];
  visited.add(`${sx},${sy}`);
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let iterations = 0;
  while (queue.length > 0 && iterations < 2000) {
    iterations++;
    const { x, y, path } = queue.shift()!;
    if (x === tx && y === ty) return path;
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      const k = `${nx},${ny}`;
      if (visited.has(k)) continue;
      // Allow destination even if blocked (for interacting with objects/NPCs)
      if (nx === tx && ny === ty) {
        return [...path, { x: nx, y: ny }];
      }
      if (isBlocked(state, nx, ny)) continue;
      visited.add(k);
      queue.push({ x: nx, y: ny, path: [...path, { x: nx, y: ny }] });
    }
  }
  return [];
}

export function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

export function addChat(state: GameState, message: string, color: string = "#FFFFFF") {
  state.chatLogs.push({ id: chatIdCounter++, message, color });
  if (state.chatLogs.length > 50) state.chatLogs.shift();
}

export function addHitsplat(state: GameState, tileX: number, tileY: number, damage: number, isHeal = false) {
  state.hitsplats.push({ id: hitIdCounter++, damage, tileX, tileY, isHeal, timestamp: Date.now() });
  if (state.hitsplats.length > 30) state.hitsplats.shift();
}

// Combat formulas from the Kotlin test
export function calcMaxHit(player: PlayerState): number {
  const strLevel = getSkillLevel(player, "strength");
  const strBonus = getEquipmentBonus(player, "strengthBonus");
  return Math.max(1, Math.floor((strLevel * (strBonus + 64)) / 640 + 1));
}

export function calcHitChance(player: PlayerState, target: WorldEntity): number {
  const atkLevel = getSkillLevel(player, "attack");
  const atkBonus = getEquipmentBonus(player, "attackBonus") + getEquipmentBonus(player, "attackSlash");
  const defLevel = target.defenceLevel;
  const defBonus = target.defenceLevel > 0 ? (target.defenceLevel + ((target as any).defBonus ?? 0)) : 0;
  const baseChance = 0.6 + (atkLevel + atkBonus - defLevel) * 0.003;
  return Math.max(0.2, Math.min(0.95, baseChance));
}

export function playerAttackNpc(state: GameState, target: WorldEntity) {
  if (target.isDead) return;
  const player = state.player;
  const maxHit = calcMaxHit(player);
  const hitChance = calcHitChance(player, target);
  let damage = 0;
  if (Math.random() < hitChance) {
    damage = Math.floor(Math.random() * (maxHit + 1));
  }
  target.currentHp -= damage;
  addHitsplat(state, target.tileX, target.tileY, damage);
  if (damage > 0) {
    // XP distribution
    const style = player.combatStyle;
    if (style === "ACCURATE") addXp(player, "attack", damage * 4);
    else if (style === "AGGRESSIVE") addXp(player, "strength", damage * 4);
    else if (style === "DEFENSIVE") addXp(player, "defence", damage * 4);
    addXp(player, "hitpoints", Math.floor(damage * 1.33));
  }
  if (target.currentHp <= 0) {
    target.currentHp = 0;
    target.isDead = true;
    target.deadTicks = 0;
    handleNpcDeath(state, target);
  }
}

export function npcAttackPlayer(state: GameState, npc: WorldEntity) {
  const player = state.player;
  if (player.hp <= 0) return;
  let damage = 0;
  if (Math.random() < 0.6) {
    damage = Math.floor(Math.random() * (npc.maxHit + 1));
  }
  // Defence reduction
  const defBonus = getEquipmentBonus(player, "defenceMelee");
  if (defBonus > 0 && damage > 0) {
    damage = Math.max(0, damage - Math.floor(defBonus / 10));
  }
  player.hp -= damage;
  addHitsplat(state, player.tileX, player.tileY, damage);
  if (player.hp <= 0) {
    player.hp = 0;
    handlePlayerDeath(state);
  }
}

function handleNpcDeath(state: GameState, npc: WorldEntity) {
  const config = COMBAT_NPCS[npc.npcId ?? npc.type];
  if (!config) return;
  addChat(state, `${npc.name} has been defeated!`, "#4CAF50");
  // Drops
  const drops: { itemId: string; qty: number }[] = [];
  for (const itemId of config.alwaysDrops) {
    drops.push({ itemId, qty: 1 });
  }
  for (const entry of config.dropTable) {
    if (Math.random() < entry.chance) {
      const qty = entry.qtyMin + Math.floor(Math.random() * (entry.qtyMax - entry.qtyMin + 1));
      drops.push({ itemId: entry.itemId, qty });
    }
  }
  for (const drop of drops) {
    state.groundItems.push({
      id: `${drop.itemId}_${Date.now()}_${Math.random()}`,
      itemId: drop.itemId,
      name: getItem(drop.itemId).name,
      qty: drop.qty,
      tileX: npc.tileX,
      tileY: npc.tileY,
      value: getItem(drop.itemId).value,
      despawnTick: 200,
    });
  }
  // Slayer/combat XP
  addXp(state.player, "hitpoints", 0); // already given per hit
}

function handlePlayerDeath(state: GameState) {
  const player = state.player;
  addChat(state, "Oh dear, you have died! Respawning...", "#FF4444");
  player.hp = player.maxHp;
  player.prayer = player.maxPrayer;
  // Lose some items - keep 3 most valuable
  const items: { itemId: string; amount: number; value: number }[] = [];
  for (const slot of player.inventory) {
    if (slot) items.push({ ...slot, value: getItem(slot.itemId).value });
  }
  items.sort((a, b) => b.value - a.value);
  player.inventory = new Array(28).fill(null);
  for (let i = 0; i < Math.min(3, items.length); i++) {
    addToInventory(player, items[i].itemId, items[i].amount);
  }
  // Respawn at zone spawn
  player.tileX = state.zone.spawnTileX;
  player.tileY = state.zone.spawnTileY;
  state.path = [];
  state.combatTargetId = null;
}

export function changeZone(state: GameState, zoneId: string) {
  const zone = getZone(zoneId);
  state.zoneId = zoneId;
  state.zone = zone;
  state.player.tileX = zone.spawnTileX;
  state.player.tileY = zone.spawnTileY;
  state.entities = spawnEntities(zone);
  state.path = [];
  state.combatTargetId = null;
  state.skillingTargetId = null;
  state.groundItems = [];
  addChat(state, `You have arrived at ${zone.name}.`, "#FFD700");
}

export function pickupGroundItem(state: GameState, item: GroundItem) {
  const success = addToInventory(state.player, item.itemId, item.qty);
  if (success) {
    state.groundItems = state.groundItems.filter(g => g.id !== item.id);
    addChat(state, `You picked up ${item.qty}x ${item.name}.`, "#81C784");
  } else {
    addChat(state, "Your inventory is full!", "#FF4444");
  }
}

export function equipItem(state: GameState, slotIndex: number) {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return;
  const def = getItem(slot.itemId);
  if (!def.slot) return;
  // Check level requirement
  if (def.skillRequirement && def.levelRequirement) {
    const lvl = getSkillLevel(player, def.skillRequirement);
    if (lvl < def.levelRequirement) {
      addChat(state, `You need ${def.levelRequirement} ${def.skillRequirement} to equip this.`, "#FF4444");
      return;
    }
  }
  // Swap
  const currentEquipped = player.equipment[def.slot];
  player.equipment[def.slot] = slot.itemId;
  player.inventory[slotIndex] = currentEquipped ? { itemId: currentEquipped, amount: 1 } : null;
  recalcCombatLevel(player);
}

export function unequipItem(state: GameState, slot: EquipmentSlot) {
  const player = state.player;
  const itemId = player.equipment[slot];
  if (!itemId) return;
  const emptyIdx = player.inventory.findIndex(s => s === null);
  if (emptyIdx === -1) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  player.inventory[emptyIdx] = { itemId, amount: 1 };
  delete player.equipment[slot];
  recalcCombatLevel(player);
}

export function consumeItem(state: GameState, slotIndex: number) {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return;
  const def = getItem(slot.itemId);
  if (def.isMysteryBox) {
    removeFromInventory(player, slot.itemId, 1);
    const loot = [
      "armadyl_godsword", "ancient_godsword", "abyssal_whip_blood",
      "dragon_dagger_p", "casket_50m", "blood_money", "cooked_shark",
    ];
    const dropId = loot[Math.floor(Math.random() * loot.length)];
    addToInventory(player, dropId, dropId === "blood_money" ? 500 : dropId === "cooked_shark" ? 100 : 1);
    addChat(state, `🎁 You opened ${def.name} and got ${getItem(dropId).name}!`, "#E040FB");
    return;
  }
  if (def.isConsumable) {
    if (def.healAmount) {
      player.hp = Math.min(player.maxHp, player.hp + def.healAmount);
      addChat(state, `You eat the ${def.name}. HP restored to ${player.hp}.`, "#4CAF50");
    }
    if (def.prayerRestore) {
      player.prayer = Math.min(player.maxPrayer, player.prayer + def.prayerRestore);
      addChat(state, `You drink the ${def.name}. Prayer restored to ${player.prayer}.`, "#00E5FF");
    }
    removeFromInventory(player, slot.itemId, 1);
  } else if (def.prayerXp) {
    // Bury bones
    addXp(player, "prayer", def.prayerXp);
    addChat(state, `You bury the ${def.name}.`, "#81C784");
    removeFromInventory(player, slot.itemId, 1);
  }
}

export function depositToBank(state: GameState, itemId: string, amount: number) {
  const player = state.player;
  if (!removeFromInventory(player, itemId, amount)) return;
  player.bank[itemId] = (player.bank[itemId] ?? 0) + amount;
}

export function withdrawFromBank(state: GameState, itemId: string, amount: number) {
  const player = state.player;
  const have = player.bank[itemId] ?? 0;
  const take = Math.min(have, amount);
  if (take <= 0) return;
  if (!addToInventory(player, itemId, take)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  player.bank[itemId] = have - take;
  if (player.bank[itemId] <= 0) delete player.bank[itemId];
}

export function buyFromShop(state: GameState, itemId: string, price: number, amount: number = 1) {
  const player = state.player;
  const cost = price * amount;
  if (countItem(player, "coins") < cost) {
    addChat(state, "You don't have enough coins!", "#FF4444");
    return;
  }
  removeFromInventory(player, "coins", cost);
  addToInventory(player, itemId, amount);
  addChat(state, `You bought ${amount}x ${getItem(itemId).name} for ${cost} coins.`, "#FFD700");
}

export function sellToShop(state: GameState, itemId: string, amount: number = 1) {
  const player = state.player;
  if (!removeFromInventory(player, itemId, amount)) return;
  const reward = Math.floor(getItem(itemId).value * 0.6) * amount;
  addToInventory(player, "coins", reward);
  addChat(state, `You sold ${amount}x ${getItem(itemId).name} for ${reward} coins.`, "#FFD700");
}
