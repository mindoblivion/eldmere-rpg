import type { GameState, WorldEntity } from "./engine";
import {
  addChat, addXp, addToInventory, changeZone, dist, findPath, getSkillLevel,
  isBlocked, npcAttackPlayer, playerAttackNpc, removeFromInventory, getWeaponDef,
} from "./engine";
import { COMBAT_NPCS, RESOURCES, FISHING_SPOTS, COOKING_CONFIG, SMELTING_CONFIG } from "./data/gameConfig";
import { getItem } from "./data/items";

const TICK_MS = 600;

export interface TickActions {
  moveToTile: (x: number, y: number) => void;
  interactEntity: (entity: WorldEntity) => void;
  pickupItem: (id: string) => void;
}

let pathCooldown = 0;

export function gameTick(state: GameState): string | null {
  state.tick++;
  const player = state.player;

  // HP/Prayer regen (every 5 ticks for HP, slowly)
  if (state.tick % 5 === 0 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + 1);
  }

  // Movement: step along path
  if (state.path.length > 0) {
    const next = state.path[0];
    if (!isBlocked(state, next.x, next.y) || (next.x === state.path[state.path.length - 1]?.x && next.y === state.path[state.path.length - 1]?.y && state.path.length === 1)) {
      // Allow stepping onto the final tile of path even if "blocked" (for interaction)
      if (!isBlocked(state, next.x, next.y)) {
        player.tileX = next.x;
        player.tileY = next.y;
        state.path.shift();
      } else {
        // Can't step here, clear path
        state.path = [];
      }
    } else {
      player.tileX = next.x;
      player.tileY = next.y;
      state.path.shift();
    }
    state.isMoving = true;
  } else {
    state.isMoving = false;
  }

  // Combat: player attacks target
  if (state.combatTargetId) {
    const target = state.entities.find(e => e.id === state.combatTargetId && !e.isDead);
    if (!target) {
      state.combatTargetId = null;
    } else {
      const d = dist(player.tileX, player.tileY, target.tileX, target.tileY);
      if (d > 1) {
        // Move closer
        if (state.path.length === 0) {
          state.path = findPath(state, player.tileX, player.tileY, target.tileX, target.tileY);
        }
      } else {
        // In range, attack
        const weapon = getWeaponDef(player);
        const attackSpeed = weapon?.attackSpeedTicks ?? 4;
        if (state.tick - state.lastAttackedTick >= attackSpeed) {
          state.lastAttackedTick = state.tick;
          playerAttackNpc(state, target);
        }
      }
    }
  }

  // Skilling
  if (state.skillingTargetId) {
    const target = state.entities.find(e => e.id === state.skillingTargetId);
    if (!target || target.depleted) {
      state.skillingTargetId = null;
    } else {
      handleSkilling(state, target);
    }
  }

  // NPC AI: aggression, attacks, wandering, respawns
  for (const npc of state.entities) {
    if (npc.isDead) {
      npc.deadTicks++;
      if (npc.deadTicks >= npc.respawnTicks) {
        npc.isDead = false;
        npc.deadTicks = 0;
        npc.currentHp = npc.maxHp;
        npc.tileX = npc.spawnTileX;
        npc.tileY = npc.spawnTileY;
      }
      continue;
    }
    if (!npc.npcId || !COMBAT_NPCS[npc.npcId]) continue;
    const config = COMBAT_NPCS[npc.npcId];
    const d = dist(player.tileX, player.tileY, npc.tileX, npc.tileY);
    // Aggression
    if (config.aggressive && d <= (config.aggroRange ?? 3) && player.hp > 0) {
      if (d > 1) {
        // Move toward player
        if (state.tick % 2 === 0) {
          const dx = Math.sign(player.tileX - npc.tileX);
          const dy = Math.sign(player.tileY - npc.tileY);
          const nx = npc.tileX + dx, ny = npc.tileY + dy;
          if (!isBlocked(state, nx, ny)) {
            npc.tileX = nx; npc.tileY = ny;
          } else if (!isBlocked(state, npc.tileX + dx, npc.tileY)) {
            npc.tileX += dx;
          } else if (!isBlocked(state, npc.tileX, npc.tileY + dy)) {
            npc.tileY += dy;
          }
        }
      } else {
        // Attack player
        if (state.tick - state.npcAttackTick >= npc.attackSpeed && state.tick - state.lastAttackedTick >= 0) {
          // NPC attacks on its own rhythm
          if (state.tick % npc.attackSpeed === Math.abs(npc.id.charCodeAt(0)) % npc.attackSpeed) {
            npcAttackPlayer(state, npc);
            state.npcAttackTick = state.tick;
          }
        }
      }
    } else if (npc.wanderRange > 0 && state.tick % 10 === 0 && Math.random() < 0.3) {
      // Wander
      const dx = Math.floor(Math.random() * 3) - 1;
      const dy = Math.floor(Math.random() * 3) - 1;
      const nx = npc.spawnTileX + dx * npc.wanderRange;
      const ny = npc.spawnTileY + dy * npc.wanderRange;
      const cx = npc.tileX + Math.floor(Math.random() * 3) - 1;
      const cy = npc.tileY + Math.floor(Math.random() * 3) - 1;
      if (Math.abs(cx - npc.spawnTileX) <= npc.wanderRange && Math.abs(cy - npc.spawnTileY) <= npc.wanderRange) {
        if (!isBlocked(state, cx, cy)) { npc.tileX = cx; npc.tileY = cy; }
      }
    }
  }

  // Resource respawn
  for (const e of state.entities) {
    if (e.isResource && e.depleted) {
      e.depletedTicks++;
      const resConfig = RESOURCES[e.type];
      if (resConfig && e.depletedTicks >= resConfig.respawnTicks) {
        e.depleted = false;
        e.depletedTicks = 0;
      }
    }
  }

  // Ground item despawn
  for (const item of state.groundItems) {
    item.despawnTick--;
  }
  state.groundItems = state.groundItems.filter(g => g.despawnTick > 0);

  // Clean old hitsplats
  const now = Date.now();
  state.hitsplats = state.hitsplats.filter(h => now - h.timestamp < 2000);

  return null;
}

let skillingCooldown = 0;

function handleSkilling(state: GameState, target: WorldEntity) {
  const player = state.player;
  const d = dist(player.tileX, player.tileY, target.tileX, target.tileY);

  // Move closer if needed
  if (d > 1) {
    if (state.path.length === 0) {
      state.path = findPath(state, player.tileX, player.tileY, target.tileX, target.tileY);
    }
    return;
  }

  // Woodcutting / Mining
  const resConfig = RESOURCES[target.type];
  if (resConfig) {
    // Check tool
    const hasTool = checkTool(player, resConfig.toolRequiredPrefix);
    if (!hasTool) {
      addChat(state, `You need a ${resConfig.toolRequiredPrefix} to do this.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    // Check level
    const skillLevel = getSkillLevel(player, resConfig.skillName);
    if (skillLevel < resConfig.requiredLevel) {
      addChat(state, `You need ${resConfig.requiredLevel} ${resConfig.skillName} to do this.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    skillingCooldown++;
    const interval = resConfig.baseIntervalTicks;
    if (skillingCooldown >= interval) {
      skillingCooldown = 0;
      const lerpFactor = skillLevel >= 99 ? 1 : (skillLevel - 1) / 98;
      const successChance = resConfig.lowChance + (resConfig.highChance - resConfig.lowChance) * lerpFactor;
      if (Math.random() <= successChance) {
        addToInventory(player, resConfig.rewardedItem, 1);
        addXp(player, resConfig.skillName, resConfig.xpAwarded);
        addChat(state, `You got some ${getItem(resConfig.rewardedItem).name}.`, "#81C784");
        // Depletion
        if (Math.random() < resConfig.depletionChance) {
          target.depleted = true;
          target.depletedTicks = 0;
          state.skillingTargetId = null;
        }
      }
    }
    return;
  }

  // Fishing
  const fishConfig = FISHING_SPOTS[target.type];
  if (fishConfig) {
    const hasTool = player.inventory.some(s => s?.itemId === fishConfig.toolRequired) || player.equipment["WEAPON"] === fishConfig.toolRequired;
    if (!hasTool) {
      addChat(state, `You need a ${getItem(fishConfig.toolRequired).name} to fish here.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    const skillLevel = getSkillLevel(player, "fishing");
    if (skillLevel < fishConfig.requiredLevel) {
      addChat(state, `You need ${fishConfig.requiredLevel} Fishing to fish here.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    skillingCooldown++;
    if (skillingCooldown >= 4) {
      skillingCooldown = 0;
      for (const c of fishConfig.catches) {
        if (skillLevel >= c.level && Math.random() < c.chance) {
          addToInventory(player, c.itemId, 1);
          addXp(player, "fishing", c.xp);
          addChat(state, `You caught a ${getItem(c.itemId).name}.`, "#81C784");
          break;
        }
      }
    }
    return;
  }

  // Cooking (at cooking range)
  if (target.type === "cooking_range") {
    // Find raw food in inventory
    for (let i = 0; i < player.inventory.length; i++) {
      const slot = player.inventory[i];
      if (!slot) continue;
      const cookConfig = COOKING_CONFIG[slot.itemId];
      if (cookConfig) {
        const skillLevel = getSkillLevel(player, "cooking");
        if (skillLevel < cookConfig.requiredLevel) {
          addChat(state, `You need ${cookConfig.requiredLevel} Cooking to cook this.`, "#FF4444");
          state.skillingTargetId = null;
          return;
        }
        skillingCooldown++;
        if (skillingCooldown >= 3) {
          skillingCooldown = 0;
          removeFromInventory(player, slot.itemId, 1);
          if (Math.random() < cookConfig.burnChance) {
            addToInventory(player, cookConfig.burntId, 1);
            addChat(state, `You burnt the ${getItem(slot.itemId).name}.`, "#FF4444");
          } else {
            addToInventory(player, cookConfig.cookedId, 1);
            addXp(player, "cooking", cookConfig.xp);
            addChat(state, `You cooked a ${getItem(cookConfig.cookedId).name}.`, "#4CAF50");
          }
        }
        return;
      }
    }
    addChat(state, "You have no raw food to cook.", "#FF4444");
    state.skillingTargetId = null;
    return;
  }

  // Smelting (at furnace)
  if (target.type === "furnace") {
    for (const smelt of SMELTING_CONFIG) {
      const skillLevel = getSkillLevel(player, "smithing");
      if (skillLevel < smelt.requiredLevel) continue;
      // Check if player has all ores
      let canSmelt = true;
      for (const ore of smelt.ores) {
        if (countItemInInventory(player, ore.itemId) < ore.qty) { canSmelt = false; break; }
      }
      if (canSmelt) {
        skillingCooldown++;
        if (skillingCooldown >= 3) {
          skillingCooldown = 0;
          for (const ore of smelt.ores) {
            removeFromInventory(player, ore.itemId, ore.qty);
          }
          addToInventory(player, smelt.barId, 1);
          addXp(player, "smithing", smelt.xp);
          addChat(state, `You smelted a ${getItem(smelt.barId).name}.`, "#4CAF50");
        }
        return;
      }
    }
    addChat(state, "You don't have the right ores to smelt.", "#FF4444");
    state.skillingTargetId = null;
    return;
  }

  // Altar - restore prayer
  if (target.type === "altar") {
    player.prayer = player.maxPrayer;
    addChat(state, "You pray at the altar. Prayer points restored!", "#00E5FF");
    state.skillingTargetId = null;
    return;
  }

  // Zone transitions
  if (target.type === "grimjaw_cave_entrance") {
    changeZone(state, "grimjaw_lair");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "cave_exit") {
    changeZone(state, "brindle_mainland");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "dock_landmark") {
    changeZone(state, "brindle_mainland");
    state.skillingTargetId = null;
    return;
  }
}

function checkTool(player: any, prefix: string): boolean {
  const equipped = player.equipment["WEAPON"];
  if (equipped && equipped.includes(prefix)) return true;
  return player.inventory.some((s: any) => s && s.itemId.includes(prefix));
}

function countItemInInventory(player: any, itemId: string): number {
  return player.inventory.reduce((sum: number, s: any) => sum + (s?.itemId === itemId ? s.amount : 0), 0);
}

export function startGameLoop(state: GameState, onTick: () => void): () => void {
  const interval = setInterval(() => {
    gameTick(state);
    onTick();
  }, TICK_MS);
  return () => clearInterval(interval);
}
