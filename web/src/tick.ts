import type { GameState, WorldEntity } from "./engine";
import {
  addChat, addXp, addToInventory, changeZone, dist, findPath, getSkillLevel,
  isBlocked, npcAttackPlayer, playerAttackNpc, removeFromInventory, getWeaponDef,
  saveGameState, addHitsplat, addDangerTile, plantSeed, harvestPatch, startEmberCaves,
  exitEmberCaves, countItem, startRaid, finishRaidAndReward,
  doAgilityObstacle, pickpocketTarget, crossWildernessDitch, offerBonesAtPohAltar,
  handlePlayerDeath, isFallenHero, mitigatePlayerDamage, damagePlayer, ensureKindled, refillOathFlask, eatBestFood, claimLanternSecrets, tickSideways,
  markLanternReveal
} from "./engine";
import { needsItemForActiveQuest } from "./storyEngine";
import {
  lanternState, bossLanternReaction, canKindleArenaLantern,
} from "./lanternWorld";
import { phaseForTick, villagerAnchor } from "./townLife";
import { getCottageBonuses, deriveStats } from "./characterStats";
import { COMBAT_NPCS, RESOURCES, FISHING_SPOTS, COOKING_CONFIG, SMELTING_CONFIG, PETS_DATABASE } from "./data/gameConfig";
import { getItem } from "./data/items";
import { toolYieldChance } from "./offerings";
import { soundEngine } from "./audio";
import { loadSettings } from "./settings";

const TICK_MS = 600;

export interface TickActions {
  moveToTile: (x: number, y: number) => void;
  interactEntity: (entity: WorldEntity) => void;
  pickupItem: (id: string) => void;
}

let skillingCooldown = 0;
let lastSkillingTargetId = "";

/** A depleted tree, rock or fishing spot refills after this many ticks. */
export const DEPLETION_RESPAWN_TICKS = 10;
/** Last melee attack tick per creature: one shared timer starved packs. */
const npcAttackTicks = new Map<string, number>();
/** Tick of the last state seen; a fresh state (reload/new hero) restarts
 *  at tick 1, and stale module timers must not silence its NPCs. */
let lastSeenTick = -1;

export function gameTick(state: GameState): string | null {
  state.tick++;
  const player = state.player;
  if (state.tick <= lastSeenTick) {
    npcAttackTicks.clear();
    skillingCooldown = 0;
    lastSkillingTargetId = "";
  }
  lastSeenTick = state.tick;
  // Safety net: any damage path that left the hero at 0 HP resolves as a
  // death here instead of a 0-HP hero who regenerates back to life.
  // A fallen Ashen hero stays fallen: no tick, regen or respawn.
  if (isFallenHero(state)) { player.hp = 0; return null; }
  if (player.hp <= 0) { handlePlayerDeath(state); return null; }

  // Background music and ambience track management (both are idempotent).
  if (state.zone?.musicTrack) {
    soundEngine.startBackgroundMusic(state.zone.musicTrack);
    soundEngine.startAmbient(state.zone.musicTrack);
  }

  // Farming growth: one stage per 250 ticks (2.5 min), so a herb cycle
  // is ~5 minutes. The old 12-tick stage made a full harvest every ~24s,
  // a coin/XP fountain next to the daily oath. plantedTick doubles as
  // the last-growth tick; a plantedTick ahead of the session tick means
  // the hero reloaded, which advances one stage instead of stalling.
  if (player.farmingPatches) {
    for (const patch of player.farmingPatches) {
      if (patch.stage !== 1 && patch.stage !== 2) continue;
      if (patch.plantedTick <= state.tick && state.tick - patch.plantedTick < 250) continue;
      patch.plantedTick = state.tick;
      patch.stage += 1;
      if (patch.stage === 3) {
        const cropName = patch.harvestItemId ? getItem(patch.harvestItemId).name : "crops";
        addChat(state, `🌱 Your ${cropName} in Brindle are fully grown and ready to harvest!`, "#00FF80");
        soundEngine.playFarmingAction();
      }
    }
  }

  // HP/Prayer regen (every 5 ticks for HP, slowly)
  if (state.tick % 5 === 0 && player.hp > 0 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + 1);
  }

  // Hero's Cottage passive furniture blessings
  const cottage = getCottageBonuses(player);
  if (state.tick % 12 === 0 && cottage.hasPetCushion && player.activePet && player.hp > 0 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + 1);
  }
  if (cottage.radianceBonus > 0 && !(player.activeSigils && player.activeSigils.length > 0)) {
    const interval = cottage.radianceBonus >= 2 ? 16 : 24;
    if (state.tick % interval === 0 && player.prayer < player.maxPrayer) {
      player.prayer = Math.min(player.maxPrayer, player.prayer + 1);
    }
  }

  // Oathkeeping/Prayer benefit: Oath Radiance slowly returns while no
  // sigil is draining it (deriveStats.radianceRegen was computed but
  // never consumed, so Oathkeeping levels changed nothing).
  if (state.tick % 30 === 0 && player.prayer < player.maxPrayer &&
      !(player.activeSigils && player.activeSigils.length > 0)) {
    player.prayer = Math.min(player.maxPrayer,
      player.prayer + Math.max(1, deriveStats(player).radianceRegen));
  }

  // Lantern Sigils & Oath Radiance ticks (every 6 ticks / ~3.6s)
  if (player.activeSigils && player.activeSigils.length > 0) {
    if (state.tick % 6 === 0) {
      if (player.prayer <= 0) {
        player.activeSigils = [];
        addChat(state, "🕯️ Your Oath Radiance has depleted! Visit a lantern shrine or drink a potion.", "#FF9800");
      } else {
        const drain = Math.min(player.prayer, player.activeSigils.length);
        player.prayer = Math.max(0, player.prayer - drain);
        addXp(player, "oathkeeping", player.activeSigils.length * 2);

        // Sigil of the Hearth: health restoration
        if (player.activeSigils.includes("sigil_hearth") && player.hp > 0 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + 2);
        }
      }
    }
  }

  // Special Attack energy regen (+10% every 16 ticks / 10 seconds)
  if (state.tick % 16 === 0 && player.specEnergy < 100) {
    player.specEnergy = Math.min(100, player.specEnergy + 10);
  }

  // Decrement freeze on player
  if (player.frozenTicks && player.frozenTicks > 0) {
    player.frozenTicks--;
  }

  { const k=ensureKindled(state);
    if(k.rallyPool>0&&(state.tick>k.rallyUntilTick))k.rallyPool=0;
    k.rallyPool=Math.min(k.rallyPool,Math.max(0,player.maxHp-player.hp));
    for(const e of state.entities){ if(e.isBoss&&!e.isDead&&(e.poise??0)>0&&state.tick-(e.lastPoiseTick??0)>12) e.poise=Math.max(0,(e.poise??0)-2); }
  }
  // Expire temporary potion combat boosts
  if (player.combatBoost && state.tick >= player.combatBoost.expiresTick) {
    const faded = player.combatBoost.label;
    player.combatBoost = null;
    addChat(state, `⚗️ Your ${faded} boost has worn off.`, "#9E9E9E");
  }

  // Resolve Boss Danger Tiles
  if (state.dangerTiles && state.dangerTiles.length > 0) {
    const remainingDangers = [];
    for (const d of state.dangerTiles) {
      if (state.tick >= d.explodeTick) {
        // Danger tile detonates!
        if (player.tileX === d.x && player.tileY === d.y
            && state.tick >= (state.shrineProtectionUntilTick ?? 0)) {
          // A telegraphed hit must never one-shot the hero: a dodging player
          // lives, and a careless one still loses most of their health.
          let dmg = Math.min(d.damage, Math.max(3, Math.floor(player.maxHp * 0.45)));
          if ((d.label.includes("Dragonfire") || d.label.includes("Molten")) && (player.equipment.SHIELD === "anti_dragon_shield" || player.equipment.SHIELD === "dragonscale_shield")) {
            dmg = Math.max(1, Math.floor(dmg * 0.15));
            addChat(state, "🛡️ Your shield turned the dragonfire aside!", "#4CAF50");
          } else {
            // Armor/damage-reduction applies to telegraphed hits too.
            dmg = mitigatePlayerDamage(player, dmg, d.label.includes("Dragonfire") ? "fire" : undefined);
          }
          soundEngine.playHitSound(false, true);
          const src = state.entities.find(e=>e.id===d.sourceId) ?? state.entities.find(e=>e.name===d.sourceNpcName) ?? null;
          const applied = damagePlayer(state, dmg, src, d.label, Math.max(3, Math.floor(player.maxHp * 0.45)));
          if (applied > 0) addChat(state, `💥 ${d.sourceNpcName}'s ${d.label} struck you for ${applied} damage!`, "#FF1744");
          if (player.hp <= 0) {
            // A lethal telegraph is a death (gravestone, respawn), not a
            // 0-HP hero the regen tick quietly revives. Stop here: the
            // respawn cleared danger tiles, and remaining tiles from the
            // old zone must not hit the hero in Brindle.
            handlePlayerDeath(state);
            return null;
          }
        }
      } else {
        remainingDangers.push(d);
      }
    }
    state.dangerTiles = remainingDangers;
  }

  // Depleted resource nodes (trees, rocks, fishing spots) refill over time.
  for (const entity of state.entities) {
    if (!entity.depleted) continue;
    entity.depletedTicks++;
    if (entity.depletedTicks >= DEPLETION_RESPAWN_TICKS) {
      entity.depleted = false;
      entity.depletedTicks = 0;
    }
  }

  // Movement: step along path (unless player is frozen)
  if (state.path.length > 0) {
    if (player.frozenTicks && player.frozenTicks > 0) {
      addChat(state, "You are frozen and cannot move!", "#00E5FF");
      state.path = [];
      state.isMoving = false;
    } else {
      const next = state.path[0];
      if (isBlocked(state, next.x, next.y)) {
        // Never step into a blocked tile (the old else-branch walked
        // through walls/NPCs on any multi-step path). Drop the path;
        // combat/skilling re-path next tick and stop adjacent.
        state.path = [];
        state.isMoving = false;
      } else {
        player.tileX = next.x;
        player.tileY = next.y;
        state.path.shift();
        state.isMoving = true;
      }
    }
  } else {
    state.isMoving = false;
  }

  // Lantern secrets claim on the tile the hero ends the tick on
  // (idempotent; a full bag leaves the secret for later).
  claimLanternSecrets(state);

  // Step Sideways: gloom secret claims, Hollow Echo pressure/spawns
  // while in the Gloom, pressure decay while back in the waking world.
  tickSideways(state);

  // Combat: player attacks target
  if (state.combatTargetId) {
    const target = state.entities.find(e => e.id === state.combatTargetId && !e.isDead);
    if (!target) {
      state.combatTargetId = null;
    } else {
      const weaponDef = getWeaponDef(player);
      const isMagicOrRanged = !!player.autocastSpell
        || (!!weaponDef && (weaponDef.attackRanged ?? 0) > (weaponDef.attackBonus ?? 0))
        || (!!weaponDef && (weaponDef.attackMagic ?? 0) > 0 && (weaponDef.strengthBonus ?? 0) === 0);
      const attackRange = isMagicOrRanged ? 4 : 1;
      const d = dist(player.tileX, player.tileY, target.tileX, target.tileY);

      if (d > attackRange) {
        // Chase moving targets: re-path when the old path ended somewhere
        // that is no longer next to the creature.
        const lastStep = state.path[state.path.length - 1];
        const pathIsStale = !lastStep || dist(lastStep.x, lastStep.y, target.tileX, target.tileY) > attackRange;
        if ((state.path.length === 0 || pathIsStale) && (!player.frozenTicks || player.frozenTicks <= 0)) {
          state.path = findPath(state, player.tileX, player.tileY, target.tileX, target.tileY);
        }
      } else {
        const weapon = getWeaponDef(player);
        const attackSpeed = weapon?.attackSpeedTicks ?? (player.autocastSpell ? 5 : 4);
        if ((!player.frozenTicks || player.frozenTicks <= 0)
            && state.tick - state.lastAttackedTick >= attackSpeed) {
          state.lastAttackedTick = state.tick;
          playerAttackNpc(state, target);
        }
      }
    }
  }

  // Skilling & Object interactions
  if (state.skillingTargetId) {
    const target = state.entities.find(e => e.id === state.skillingTargetId);
    if (!target || target.depleted) {
      state.skillingTargetId = null;
    } else {
      handleSkilling(state, target);
    }
  }

  // Arena lantern kindling (Lane B): once per zone visit, stepping beside
  // a boss-arena brazier kindles it from the lanterns already lit and
  // restores Oath Radiance in full. Printed rule: journal Factions tab.
  // Telegraph timing/damage are untouched — the reward is for the dodge
  // to the brazier, never a moved red tile.
  if (state.arenaLanternKindledZone && state.arenaLanternKindledZone !== state.zoneId) {
    state.arenaLanternKindledZone = null;
  }
  {
    const braziers = (state.zone.props ?? []).filter(p => p.id === "blender_brazier");
    if (braziers.length > 0 && player.hp > 0) {
      const kindleBrazier = braziers.find(p =>
        Math.max(Math.abs(p.tileX - player.tileX), Math.abs(p.tileY - player.tileY)) <= 1);
      const nearBrazier = !!kindleBrazier;
      const bossAlive = state.entities.some(e =>
        !e.isDead && e.type.startsWith("boss_"));
      if (canKindleArenaLantern({
        litCount: lanternState(player).litCount,
        prayer: player.prayer,
        maxPrayer: player.maxPrayer,
        alreadyKindledThisVisit: state.arenaLanternKindledZone === state.zoneId,
        bossAliveInZone: bossAlive,
        nearBrazier,
      })) {
        state.arenaLanternKindledZone = state.zoneId;
        player.prayer = player.maxPrayer;
        addChat(state,
          "🕯️ You kindle the arena lantern from the lanterns you have lit — Oath Radiance restored in full. (Once per visit.)",
          "#FFD54F");
        soundEngine.playLanternStinger("relight");
        if (kindleBrazier) markLanternReveal(state, kindleBrazier.tileX, kindleBrazier.tileY);
      }
    }
  }

  // Gloom aggro cap set: nearest 3 aggressive combat creatures in
  // notice range may chase; the rest hold off (research density rule).
  const gloomChaserIds: Set<string> | null = player.sideways?.inGloom
    ? new Set(state.entities
        .filter(e => !e.isDead && e.isCombatNpc && e.aggressive
          && !(e as any).hollowEchoTier
          && dist(player.tileX, player.tileY, e.tileX, e.tileY) <= e.aggroRange)
        .sort((a, b) => dist(player.tileX, player.tileY, a.tileX, a.tileY)
          - dist(player.tileX, player.tileY, b.tileX, b.tileY))
        .slice(0, 3).map(e => e.id))
    : null;

  // NPC AI: Boss abilities, aggression, attacks, wandering, respawns
  const spawnedMinions: WorldEntity[] = [];
  for (const npc of state.entities) {
    if (npc.isDead) {
      npc.deadTicks++;
      if (npc.deadTicks >= npc.respawnTicks) {
        npc.isDead = false;
        npc.deadTicks = 0;
        npc.currentHp = npc.maxHp;
        npc.tileX = npc.spawnTileX;
        npc.tileY = npc.spawnTileY;
        (npc as any).phase2Triggered = false;
        npc.poise=0; npc.poiseMax=undefined; npc.poiseBreaks=0;
        (npc as any).lanternReacted = false;
      }
      continue;
    }

    if (npc.frozenTicks && npc.frozenTicks > 0) {
      npc.frozenTicks--;
      continue; // Frozen NPCs cannot move or trigger melee attacks
    }

    // Boss Telegraphed AoE mechanics. A boss only winds up while the hero is
    // in the same room: attacks from across the zone made no sense.
    const bossNear = dist(player.tileX, player.tileY, npc.tileX, npc.tileY) <= 10;
    // Zones spawn some bosses under Eldmere alias ids; their telegraphed
    // attacks are keyed by the canonical stat-block id.
    const bossType = ({
      boss_ulm: "boss_olm", boss_verza: "boss_tztok_jad",
      boss_chaos_wisp: "boss_chaos_elemental", boss_venomara: "boss_venenatis",
      boss_ursalor: "boss_callisto",
    } as Record<string, string>)[npc.type] ?? npc.type;
    // Boss lantern reaction (Lane B): once per spawn, on first engage —
    // never for passers-by, and only to lanterns actually lit. Entity
    // type first (Verza), canonical stat-block id as the alias fallback.
    if (player.hp > 0 && bossNear && state.combatTargetId === npc.id
        && !(npc as any).lanternReacted && npc.type.startsWith("boss_")) {
      const lanterns = lanternState(player);
      const line = bossLanternReaction(npc.type, lanterns)
        ?? (bossType !== npc.type ? bossLanternReaction(bossType, lanterns) : null);
      if (line) {
        (npc as any).lanternReacted = true;
        addChat(state, `🕯️ ${line}`, "#E0D7FF");
      }
    }
    if (bossType === "boss_snagtooth" && player.hp > 0 && bossNear
        // Open-world mini-boss: he only winds up for a hero who picked the
        // fight (or stands toe-to-toe), never for passers-by on the road.
        && (state.combatTargetId === npc.id
          || dist(player.tileX, player.tileY, npc.tileX, npc.tileY) <= 2)) {
      // The first boss lesson, in two steps: a single red tile, then below
      // half health a red cross that teaches the diagonal step. Three
      // ticks of wind-up (1.8 s) is time to read it and move.
      if (npc.currentHp <= npc.maxHp * 0.5 && !(npc as any).phase2Triggered) {
        (npc as any).phase2Triggered = true;
        addChat(state, `⚠️ ${npc.name} is furious — his Toll Slam now strikes a cross! Step diagonally off the red tiles!`, "#FF3D00");
        soundEngine.playBossPhaseChange();
      }
      if (state.tick % 10 === 0) {
        const cross = !!(npc as any).phase2Triggered;
        addChat(state, cross
          ? `⚠️ ${npc.name} winds up a Toll Slam cross! Step diagonally off the red tiles!`
          : `⚠️ ${npc.name} winds up a Toll Slam! Step off the red tile!`, "#FF9800");
        soundEngine.playDangerWarning("seismic");
        addDangerTile(state, player.tileX, player.tileY, state.tick + 3, 6, "Toll Slam", npc.name, npc.id);
        if(!(npc as any).parryHinted){(npc as any).parryHinted=true;addChat(state,"🛡️ Toll Slam incoming! Step off the red tiles — or tap PARRY (F) so the hit lands in its window. Flask (Q) heals 40%.","#FFD98A");}
        if (cross) {
          addDangerTile(state, player.tileX + 1, player.tileY, state.tick + 3, 6, "Toll Slam", npc.name, npc.id);
          addDangerTile(state, player.tileX - 1, player.tileY, state.tick + 3, 6, "Toll Slam", npc.name, npc.id);
          addDangerTile(state, player.tileX, player.tileY + 1, state.tick + 3, 6, "Toll Slam", npc.name, npc.id);
          addDangerTile(state, player.tileX, player.tileY - 1, state.tick + 3, 6, "Toll Slam", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_grimjaw" && player.hp > 0 && bossNear) {
      // Multi-Phase Boss: Enrage and call bruiser reinforcements at 50% HP
      if (npc.currentHp <= npc.maxHp * 0.5 && !(npc as any).phase2Triggered) {
        (npc as any).phase2Triggered = true;
        soundEngine.playBossPhaseChange();
        addChat(state, `⚠️ ${npc.name.toUpperCase()} ENRAGES! 'Bruisers! Crush this intruder!' Two Goblin Bruisers rush into the lair!`, "#FF3D00");
        const conf = COMBAT_NPCS.goblin_bruiser;
        for (let i = 0; i < 2; i++) {
          const spawnX = Math.max(1, npc.tileX + (i === 0 ? -1 : 1));
          const spawnY = Math.max(1, npc.tileY + (i === 0 ? 1 : -1));
          spawnedMinions.push({
            id: `minion_bruiser_${state.tick}_${i}`,
            type: "goblin_bruiser",
            name: conf?.name ?? "Grimjaw's Bruiser",
            emoji: conf?.emoji ?? "👺",
            tileX: spawnX,
            tileY: spawnY,
            examineText: conf?.examineText ?? "A burly goblin enforcer loyal to Warlord Grimjaw.",
            combatLevel: conf?.combatLevel ?? 30,
            currentHp: conf?.hp ?? 50,
            maxHp: conf?.hp ?? 50,
            attackSpeed: conf?.attackSpeed ?? 4,
            maxHit: conf?.maxHit ?? 7,
            attackLevel: conf?.attackLevel ?? 28,
            strengthLevel: conf?.strengthLevel ?? 30,
            defenceLevel: conf?.defenceLevel ?? 25,
            aggressive: true,
            aggroRange: 6,
            wanderRange: 2,
            respawnTicks: 999999,
            spawnTileX: spawnX,
            spawnTileY: spawnY,
            isDead: false,
            deadTicks: 0,
            isResource: false,
            isCombatNpc: true,
            isInteractiveObject: false,
            isNpc: false,
            isBlocked: false,
            depleted: false,
            depletedTicks: 0,
            defBonus: conf?.defBonus ?? 12,
            rangedDefBonus: conf?.rangedDefBonus ?? 10,
            magicDefBonus: conf?.magicDefBonus ?? 5,
            chatterLines: [],
          });
        }
      }

      const isPhase2 = !!(npc as any).phase2Triggered;
      const slamInterval = isPhase2 ? 10 : 14;
      if (state.tick % slamInterval === 0) {
        // Grimjaw Ground Slam (expanded 5x5 area in phase 2)
        addChat(state, `⚠️ ${npc.name} winds up a ${isPhase2 ? "BERSERK" : "seismic"} Ground Slam! Move away from the danger zone!`, "#FF9800");
        soundEngine.playDangerWarning("seismic");
        const radius = isPhase2 ? 2 : 1;
        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            addDangerTile(state, player.tileX + dx, player.tileY + dy, state.tick + 3, isPhase2 ? 24 : 18, "Ground Slam", npc.name, npc.id);
          }
        }
      }
    } else if ((bossType === "boss_elvarg" || bossType === "boss_embermaw") && player.hp > 0 && bossNear) {
      // Multi-Phase Boss: Enrage and summon Cinder Whelps at 50% HP
      if (npc.currentHp <= npc.maxHp * 0.5 && !(npc as any).phase2Triggered) {
        (npc as any).phase2Triggered = true;
        soundEngine.playBossPhaseChange();
        addChat(state, `🔥 EMBERMAW TAKES FLIGHT! (Phase 2) The Cinderwyrm unleashes an apocalyptic firestorm and summons 2 Cinder Whelps!`, "#FF1744");
        const conf = COMBAT_NPCS.cinder_whelp;
        for (let i = 0; i < 2; i++) {
          const spawnX = Math.max(1, npc.tileX + (i === 0 ? -2 : 2));
          const spawnY = Math.max(1, npc.tileY + (i === 0 ? 1 : -1));
          spawnedMinions.push({
            id: `minion_whelp_${state.tick}_${i}`,
            type: "cinder_whelp",
            name: conf?.name ?? "Cinder Whelp",
            emoji: conf?.emoji ?? "🦎",
            tileX: spawnX,
            tileY: spawnY,
            examineText: conf?.examineText ?? "A fiery dragon hatchling defending Embermaw's nest.",
            combatLevel: conf?.combatLevel ?? 35,
            currentHp: conf?.hp ?? 45,
            maxHp: conf?.hp ?? 45,
            attackSpeed: conf?.attackSpeed ?? 4,
            maxHit: conf?.maxHit ?? 8,
            attackLevel: conf?.attackLevel ?? 32,
            strengthLevel: conf?.strengthLevel ?? 34,
            defenceLevel: conf?.defenceLevel ?? 28,
            aggressive: true,
            aggroRange: 6,
            wanderRange: 2,
            respawnTicks: 999999,
            spawnTileX: spawnX,
            spawnTileY: spawnY,
            isDead: false,
            deadTicks: 0,
            isResource: false,
            isCombatNpc: true,
            isInteractiveObject: false,
            isNpc: false,
            isBlocked: false,
            depleted: false,
            depletedTicks: 0,
            defBonus: conf?.defBonus ?? 15,
            rangedDefBonus: conf?.rangedDefBonus ?? 15,
            magicDefBonus: conf?.magicDefBonus ?? 10,
            chatterLines: [],
          });
        }
      }

      const isPhase2 = !!(npc as any).phase2Triggered;
      const torrentInterval = isPhase2 ? 10 : 20;
      if (state.tick % torrentInterval === 0) {
        // Cinderwyrm Dragonfire Torrent (wider and intensified in phase 2)
        addChat(state, `🔥 ${npc.name} ${isPhase2 ? "unleashes an inferno surge — the whole square around you is marked, move two tiles clear!" : "inhales deeply to unleash a Dragonfire Torrent — step diagonally off the marked cross!"}`, "#FF1744");
        soundEngine.playDangerWarning("fire");
        const px = player.tileX, py = player.tileY;
        const dmg = isPhase2 ? 26 : 20;
        addDangerTile(state, px, py, state.tick + 3, dmg, "Dragonfire Torrent", npc.name, npc.id);
        addDangerTile(state, px + 1, py, state.tick + 3, dmg, "Dragonfire Torrent", npc.name, npc.id);
        addDangerTile(state, px - 1, py, state.tick + 3, dmg, "Dragonfire Torrent", npc.name, npc.id);
        addDangerTile(state, px, py + 1, state.tick + 3, dmg, "Dragonfire Torrent", npc.name, npc.id);
        addDangerTile(state, px, py - 1, state.tick + 3, dmg, "Dragonfire Torrent", npc.name, npc.id);
        if (isPhase2) {
          // Extra molten scorched tiles in Phase 2
          addDangerTile(state, px + 1, py + 1, state.tick + 3, dmg, "Molten Pool", npc.name, npc.id);
          addDangerTile(state, px - 1, py - 1, state.tick + 3, dmg, "Molten Pool", npc.name, npc.id);
          addDangerTile(state, px + 1, py - 1, state.tick + 3, dmg, "Molten Pool", npc.name, npc.id);
          addDangerTile(state, px - 1, py + 1, state.tick + 3, dmg, "Molten Pool", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_malakor" && player.hp > 0 && bossNear) {
      if (state.tick % 13 === 0) {
        // Malakor Bone Spikes
        addChat(state, `💀 ${npc.name} raises bone spikes beneath you — step off every marked tile!`, "#E040FB");
        soundEngine.playDangerWarning("void");
        // One spike always marks the hero's tile (the old pattern scattered
        // around Malakor and often threatened nobody, ranged heroes least
        // of all); three more scatter around the hero for variety.
        addDangerTile(state, player.tileX, player.tileY, state.tick + 3, 15, "Bone Spikes", npc.name, npc.id);
        for (let i = 0; i < 3; i++) {
          const rx = player.tileX + Math.floor(Math.random() * 5) - 2;
          const ry = player.tileY + Math.floor(Math.random() * 5) - 2;
          addDangerTile(state, rx, ry, state.tick + 3, 15, "Bone Spikes", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_tztok_jad" && player.hp > 0 && bossNear) {
      if (state.tick % 8 === 0) {
        // Ember Caves master telegraphed attack
        const isMage = Math.random() < 0.5;
        if (isMage) {
          addChat(state, `🌋 ${npc.name} winds up a Fireball — the square around you is marked, move two tiles clear!`, "#FF1744");
          soundEngine.playMagicCast("fire_blast");
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              addDangerTile(state, player.tileX + dx, player.tileY + dy, state.tick + 3, 45, "Fireball", npc.name, npc.id);
            }
          }
        } else {
          addChat(state, `🪨 ${npc.name} calls a Rockfall — stay off the marked tiles!`, "#FF9800");
          soundEngine.playAttackSound("melee");
          for (let i = 0; i < 4; i++) {
            const rx = player.tileX + Math.floor(Math.random() * 3) - 1;
            const ry = player.tileY + Math.floor(Math.random() * 3) - 1;
            addDangerTile(state, rx, ry, state.tick + 3, 40, "Rockfall", npc.name, npc.id);
          }
        }
      }
    } else if (bossType === "boss_tekton" && player.hp > 0 && bossNear) {
      if (state.tick % 7 === 0) {
        addChat(state, `🔨 ${npc.name} hammers Molten Sparks across the floor — stay off the marked tiles!`, "#FF5722");
        soundEngine.playDangerWarning("fire");
        for (let i = 0; i < 3; i++) {
          const rx = player.tileX + Math.floor(Math.random() * 5) - 2;
          const ry = player.tileY + Math.floor(Math.random() * 5) - 2;
          addDangerTile(state, rx, ry, state.tick + 2, 28, "Molten Spark", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_mutadile" && player.hp > 0 && bossNear) {
      if (state.tick % 8 === 0) {
        addChat(state, `🐊 ${npc.name} unleashes a Water Surge — step east or west off the marked column!`, "#00BCD4");
        soundEngine.playDangerWarning("lightning");
        for (let i = 0; i < 3; i++) {
          addDangerTile(state, player.tileX, player.tileY + i - 1, state.tick + 2, 25, "Water Surge", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_olm" && player.hp > 0 && bossNear) {
      if (state.tick % 6 === 0) {
        const roll = Math.random();
        if (roll < 0.5) {
          addChat(state, `🐉 ${npc.name} summons Falling Crystal — the square around you is marked, move two tiles clear!`, "#E040FB");
          soundEngine.playBossRoar();
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              addDangerTile(state, player.tileX + dx, player.tileY + dy, state.tick + 3, 38, "Falling Crystal", npc.name, npc.id);
            }
          }
        } else {
          addChat(state, `⚡ ${npc.name} charges a Lightning Surge — step north or south off the marked row!`, "#00E5FF");
          soundEngine.playDangerWarning("lightning");
          for (let i = -2; i <= 2; i++) {
            addDangerTile(state, player.tileX + i, player.tileY, state.tick + 2, 32, "Lightning Surge", npc.name, npc.id);
          }
        }
      }
    } else if (bossType === "boss_chaos_elemental" && player.hp > 0 && bossNear) {
      if (state.tick % 9 === 0) {
        addChat(state, `🌌 ${npc.name} opens a Chaos Vortex under you — step off the marked tile!`, "#9C27B0");
        soundEngine.playDangerWarning("void");
        addDangerTile(state, player.tileX, player.tileY, state.tick + 2, 25, "Chaos Vortex", npc.name, npc.id);
      }
    } else if (bossType === "boss_venenatis" && player.hp > 0 && bossNear) {
      if (state.tick % 8 === 0) {
        addChat(state, `🕷️ ${npc.name} spits a Toxic Web at your feet — step off the marked tile!`, "#4CAF50");
        soundEngine.playDangerWarning("seismic");
        addDangerTile(state, player.tileX, player.tileY, state.tick + 2, 35, "Toxic Web", npc.name, npc.id);
      }
    } else if (bossType === "boss_callisto" && player.hp > 0 && bossNear) {
      if (state.tick % 8 === 0) {
        addChat(state, `🐻 ${npc.name} slams a Seismic Roar — step north or south off the marked row!`, "#795548");
        soundEngine.playDangerWarning("seismic");
        for (let dx = -1; dx <= 1; dx++) {
          addDangerTile(state, player.tileX + dx, player.tileY, state.tick + 2, 36, "Seismic Roar", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_magmaw" && player.hp > 0 && bossNear) {
      if (state.tick % 9 === 0) {
        addChat(state, `🌋 ${npc.name} cracks the arena floor — stay off the marked Lava Vent tiles!`, "#FF5722");
        soundEngine.playDangerWarning("fire");
        for (let i = 0; i < 4; i++) {
          const rx = player.tileX + Math.floor(Math.random() * 3) - 1;
          const ry = player.tileY + Math.floor(Math.random() * 3) - 1;
          addDangerTile(state, rx, ry, state.tick + 3, 22, "Lava Vent", npc.name, npc.id);
        }
      }
    } else if (bossType === "boss_graardor" && player.hp > 0 && bossNear) {
      if (state.tick % 9 === 0) {
        addChat(state, `🛡️ ${npc.name} winds up a War Slam — the square around you is marked, move two tiles clear!`, "#FF9800");
        soundEngine.playDangerWarning("seismic");
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            addDangerTile(state, player.tileX + dx, player.tileY + dy, state.tick + 3, 30, "War Slam", npc.name, npc.id);
          }
        }
      }
    } else if (bossType === "boss_zilyana" && player.hp > 0 && bossNear) {
      if (state.tick % 8 === 0) {
        addChat(state, `⚔️ ${npc.name} calls a Dawnlight Lightning cross — step diagonally off both arms!`, "#00E5FF");
        soundEngine.playDangerWarning("lightning");
        for (let i = -2; i <= 2; i++) {
          addDangerTile(state, player.tileX + i, player.tileY, state.tick + 2, 26, "Dawnlight Lightning", npc.name, npc.id);
          if (i !== 0) addDangerTile(state, player.tileX, player.tileY + i, state.tick + 2, 26, "Dawnlight Lightning", npc.name, npc.id);
        }
      }
    }

    // Town life: plaza villagers drift to their schedule anchor (well at
    // dawn, market by day, fountain at dusk, inn side at night). They sell
    // nothing and give no quest, so moving them can never block a shop.
    // Every other town NPC keeps their post; their schedule is dialogue.
    if (npc.type === "npc_villager" && state.tick % 8 === 0) {
      const anchor = villagerAnchor(npc.id, phaseForTick(state.tick, player.clockOffsetTicks ?? 0));
      const dx = Math.sign(anchor.x - npc.tileX);
      const dy = Math.sign(anchor.y - npc.tileY);
      const steps = [[dx, dy], [dx, 0], [0, dy]].filter(([x, y]) => x !== 0 || y !== 0);
      for (const [sx, sy] of steps) {
        const nx = npc.tileX + sx, ny = npc.tileY + sy;
        if (nx === player.tileX && ny === player.tileY) continue;
        if (!isBlocked(state, nx, ny)) { npc.tileX = nx; npc.tileY = ny; break; }
      }
      continue;
    }

    if (!npc.npcId || !COMBAT_NPCS[npc.npcId]) continue;
    const config = COMBAT_NPCS[npc.npcId];
    const d = dist(player.tileX, player.tileY, npc.tileX, npc.tileY);

    // Aggression, plus retaliation: a creature the hero is attacking
    // fights back even if it is not aggressive (Grimjaw, goblins, cows
    // used to stand still and die). Ranged/magic creatures keep distance.
    const engaged = state.combatTargetId === npc.id;
    const npcRange = npc.attackRange ?? ((npc.attackStyle === "RANGED" || npc.attackStyle === "MAGIC") ? 4 : 1);
    // Gloom aggro cap (research): at most 3 creatures actively chase
    // in the Gloom; the hero's own target and Hollow Echoes always may.
    const gloomAggroCapped = !!player.sideways?.inGloom && !engaged
      && !(npc as any).hollowEchoTier && gloomChaserIds !== null
      && !gloomChaserIds.has(npc.id);
    // B3: chase gate reads the ENTITY's aggressive/aggroRange, not the
    // config's — applyGloomVariants raises passive creatures to
    // aggressive/3 in the Gloom (printed "notice you from 3 tiles"),
    // and expedition scaling writes entity aggroRange too. Config
    // fields never change, so gloom cows/chickens never noticed you.
    void config;
    if (player.hp > 0 && !gloomAggroCapped && (engaged || (npc.aggressive && d <= npc.aggroRange))) {
      if (d > npcRange) {
        // Move toward player. Hollow Echoes move 3 tiles per 4 ticks
        // (research hunter speed: gains on a dawdler, escapable at a run).
        if ((npc as any).hollowEchoTier ? state.tick % 4 !== 0 : state.tick % 2 === 0) {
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
        // Attack player. Each creature keeps its own timer, so a pack can
        // strike together instead of waiting for one shared cooldown.
        const speed = Math.max(1, npc.attackSpeed);
        const lastHit = npcAttackTicks.get(npc.id) ?? -999;
        if (state.tick - lastHit >= speed) {
          npcAttackTicks.set(npc.id, state.tick);
          state.npcAttackTick = state.tick;
          npcAttackPlayer(state, npc);
          if (
            player.hp > 0 &&
            player.autoRetaliate !== false &&
            !state.combatTargetId &&
            !state.skillingTargetId &&
            state.path.length === 0 &&
            !npc.isDead
          ) {
            state.combatTargetId = npc.id;
          }
        }
      }
    } else if (!engaged && npc.wanderRange > 0 && state.tick % 10 === 0 && Math.random() < 0.3) {
      // Wander
      const cx = npc.tileX + Math.floor(Math.random() * 3) - 1;
      const cy = npc.tileY + Math.floor(Math.random() * 3) - 1;
      if (Math.abs(cx - npc.spawnTileX) <= npc.wanderRange && Math.abs(cy - npc.spawnTileY) <= npc.wanderRange) {
        if (!isBlocked(state, cx, cy)) { npc.tileX = cx; npc.tileY = cy; }
      }
    }
  }
  if (spawnedMinions.length > 0) {
    state.entities.push(...spawnedMinions);
  }

  return null;
}

function handleSkilling(state: GameState, target: WorldEntity) {
  const player = state.player;
  const d = dist(player.tileX, player.tileY, target.tileX, target.tileY);
  if (d > 1) {
    if (state.path.length === 0) {
      state.path = findPath(state, player.tileX, player.tileY, target.tileX, target.tileY);
    }
    return;
  }

  // A new target starts with a fresh action timer.
  if (lastSkillingTargetId !== target.id) {
    lastSkillingTargetId = target.id;
    skillingCooldown = 0;
  }

  // Resource gathering
  const resConfig = RESOURCES[target.type];
  if (resConfig) {
    const skillLevel = getSkillLevel(player, resConfig.skillName);
    if (skillLevel < resConfig.requiredLevel) {
      addChat(state, `You need ${resConfig.requiredLevel} ${resConfig.skillName} to do this.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    if (resConfig.toolRequiredPrefix && !checkTool(player, resConfig.toolRequiredPrefix)) {
      addChat(state, `You need a ${resConfig.toolRequiredPrefix} to harvest this.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    skillingCooldown++;
    if (skillingCooldown >= resConfig.baseIntervalTicks) {
      skillingCooldown = 0;
      const successChance = resConfig.lowChance + (resConfig.highChance - resConfig.lowChance) * ((skillLevel - resConfig.requiredLevel) / 99);
      if (Math.random() <= successChance) {
        if (!addToInventory(player, resConfig.rewardedItem, 1)) {
          addChat(state, "Your inventory is full!", "#FF4444");
          state.skillingTargetId = null;
          return;
        }
        addXp(player, resConfig.skillName, resConfig.xpAwarded);
        addChat(state, `You got some ${getItem(resConfig.rewardedItem).name}.`, "#4CAF50");
        soundEngine.playSkillSound(resConfig.skillName); // "Mining" / "Woodcutting" as configured
        // Tools are gear: a crafted pickaxe/axe adds its printed bonus yield chance.
        if (resConfig.skillName === "Mining" || resConfig.skillName === "Woodcutting") {
          const bonus = toolYieldChance(player, resConfig.skillName);
          if (bonus > 0 && Math.random() < bonus) {
            if (addToInventory(player, resConfig.rewardedItem, 1)) {
              addChat(state, `${resConfig.skillName === "Mining" ? "⛏️" : "🪓"} Bonus yield from your tool! (+1 ${getItem(resConfig.rewardedItem).name})`, "#FFD700");
            }
          }
        }

        if (player.tutorialStep === 1 && resConfig.rewardedItem === "logs") {
          player.tutorialStep = 2;
          addChat(state, "Tutorial Update: You chopped logs! Head south-east to the Fishing & Cooking Tutor.", "#FFD700");
        }

        if (Math.random() < resConfig.depletionChance) {
          target.depleted = true;
          target.depletedTicks = 0;
          state.skillingTargetId = null;
        }
      }
    }
    return;
  }

  // Fishing spots
  const fishConfig = FISHING_SPOTS[target.type];
  if (fishConfig) {
    const skillLevel = getSkillLevel(player, "fishing");
    const eligible = fishConfig.catches.filter(f => skillLevel >= f.level);
    if (eligible.length === 0) {
      addChat(state, `You need higher Fishing level to fish here.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    if (!checkTool(player, fishConfig.toolRequired)) {
      addChat(state, `You need a ${getItem(fishConfig.toolRequired).name} to fish here.`, "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    skillingCooldown++;
    if (skillingCooldown >= 3) {
      skillingCooldown = 0;
      const fish = eligible[Math.floor(Math.random() * eligible.length)];
      if (Math.random() <= fish.chance) {
        if (!addToInventory(player, fish.itemId, 1)) {
          addChat(state, "Your inventory is full!", "#FF4444");
          state.skillingTargetId = null;
          return;
        }
        addXp(player, "fishing", fish.xp);
        addChat(state, `You caught a ${getItem(fish.itemId).name}.`, "#4CAF50");
        soundEngine.playSkillSound("Fishing");
      }
    }
    return;
  }

  // Cooking range
  if (target.type === "cooking_range") {
    for (const cook of Object.values(COOKING_CONFIG)) {
      if (countItemInInventory(player, cook.rawId) > 0) {
        const skillLevel = getSkillLevel(player, "cooking");
        if (skillLevel < cook.requiredLevel) continue;
        skillingCooldown++;
        if (skillingCooldown >= 3) {
          skillingCooldown = 0;
          removeFromInventory(player, cook.rawId, 1);
          const burnChance = Math.max(0.05, 0.5 - (skillLevel - cook.requiredLevel) * 0.03);
          if (Math.random() < burnChance) {
            addToInventory(player, cook.burntId, 1);
            addChat(state, `You accidentally burnt the ${getItem(cook.rawId).name}!`, "#FF4444");
          } else {
            addToInventory(player, cook.cookedId, 1);
            addXp(player, "cooking", cook.xp);
            addChat(state, `You successfully cooked the ${getItem(cook.cookedId).name}.`, "#4CAF50");
            soundEngine.playSkillSound("Cooking");

            if (player.tutorialStep === 2 && cook.cookedId === "shrimps") {
              player.tutorialStep = 3;
              addChat(state, "Tutorial Update: You cooked shrimps! Head west to the Mining & Smithing Tutor.", "#FFD700");
            }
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
          soundEngine.playSkillSound("Smithing");
          if (player.tutorialStep === 3) {
            player.tutorialStep = 4;
            addChat(state, "Tutorial Update: You smelted a Bronze bar! Use the anvil nearby with a hammer.", "#FFD700");
          }
        }
        return;
      }
    }
    addChat(state, "You don't have the right ores to smelt.", "#FF4444");
    state.skillingTargetId = null;
    return;
  }

  // Altar
  if (target.type === "altar") {
    player.prayer = player.maxPrayer;
    addChat(state, "You pray at the altar. Prayer points restored!", "#00E5FF");
    soundEngine.playPrayerSound();
    state.skillingTargetId = null;
    return;
  }

  // Smithing
  if (target.type === "anvil") {
    const hasHammer = player.inventory.some((s: any) => s?.itemId === "hammer");
    if (!hasHammer) {
      addChat(state, "You need a Hammer to smith items.", "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    const barCount = countItemInInventory(player, "bronze_bar");
    if (barCount < 1) {
      addChat(state, "You need a Bronze bar to smith a Bronze dagger.", "#FF4444");
      state.skillingTargetId = null;
      return;
    }
    skillingCooldown++;
    if (skillingCooldown >= 3) {
      skillingCooldown = 0;
      removeFromInventory(player, "bronze_bar", 1);
      addToInventory(player, "bronze_dagger", 1);
      addXp(player, "smithing", 12.5);
      addChat(state, "You hammer the bronze bar on the anvil and forge a Bronze dagger.", "#4CAF50");
      soundEngine.playSkillSound("Smithing");
      if (player.tutorialStep === 4) {
        player.tutorialStep = 5;
        addChat(state, "Tutorial Update: You forged a Bronze dagger! Equip it and speak to the Combat Instructor.", "#FFD700");
      }
    }
    return;
  }

  // Quest gathering objects: milk, eggs, flour, oath medallion
  if (target.type === "cow") {
    const hadBucket = countItemInInventory(player, "bucket") > 0;
    if (!addToInventory(player, "fresh_milk", 1)) {
      addChat(state, "Your inventory is full!", "#FF4444");
    } else {
      if (hadBucket) removeFromInventory(player, "bucket", 1);
      addChat(state, hadBucket
        ? "🥛 You draw a pail of morning milk."
        : "🥛 You draw a pail of morning milk for Bram's ember loaves.", "#00E5FF");
    }
    state.skillingTargetId = null;
    return;
  }

  if (target.type === "egg_nest") {
    if (addToInventory(player, "super_fresh_egg", 1)) {
      addChat(state, "🥚 You collected a warm roost egg.", "#FFD700");
    } else {
      addChat(state, "Your inventory is full!", "#FF4444");
    }
    state.skillingTargetId = null;
    return;
  }

  if (target.type === "flour_bin") {
    if (!addToInventory(player, "top_quality_flour", 1)) {
      addChat(state, "Your inventory is full!", "#FF4444");
    } else {
      if (countItemInInventory(player, "pot") > 0) removeFromInventory(player, "pot", 1);
      addChat(state, "🌾 You collected stone-milled hearth flour.", "#FFD700");
    }
    state.skillingTargetId = null;
    return;
  }

  if (target.type === "crypt_altar") {
    if (needsItemForActiveQuest(player, "golden_skull")) {
      addToInventory(player, "golden_skull", 1);
      addChat(state, "🏅 You retrieved Sella's oath medallion. Return it to her in the graveyard.", "#FFD700");
    } else {
      addChat(state, "An ancient dark altar. Whispers echo through the chamber.", "#8C8070");
    }
    state.skillingTargetId = null;
    return;
  }

  // Farming Patches Interaction
  if (target.type === "farming_herb_patch") {
    const patch = player.farmingPatches.find(p => p.patchType === "HERB");
    if (!patch) return;

    if (patch.stage === 3) {
      harvestPatch(state, patch.id);
    } else if (patch.stage === 0) {
      // Find seed to plant
      // Lowest requirement first: a starter Moon Grass seed must plant
      // even when a high-level seed the hero cannot use is also carried.
      const seeds = ["moon_grass_seed", "ranarr_seed", "toadflax_seed",
        "frogflax_seed", "watermelon_seed", "snape_grass_seed",
        "moonleaf_seed", "starwort_seed", "torstol_seed"];
      let planted = false;
      let hadSeed = false;
      for (const sId of seeds) {
        if (countItem(player, sId) > 0) {
          hadSeed = true;
          // A refused plant (level/dibber) falls through to the next seed
          // instead of silently eating the interaction.
          if (plantSeed(state, patch.id, sId)) { planted = true; break; }
        }
      }
      if (!planted && !hadSeed) {
        addChat(state, "🌱 You have no herb seeds to plant! Buy Moon Grass seeds from Seed Master Martin.", "#FF9800");
      }
    } else {
      const cropName = patch.harvestItemId ? getItem(patch.harvestItemId).name : "crops";
      addChat(state, `🌱 Herb patch is currently growing ${cropName}... (Stage ${patch.stage}/3)`, "#00E5FF");
    }
    state.skillingTargetId = null;
    return;
  }

  if (target.type === "farming_tree_patch") {
    const patch = player.farmingPatches.find(p => p.patchType === "TREE");
    if (!patch) return;

    if (patch.stage === 3) {
      harvestPatch(state, patch.id);
    } else if (patch.stage === 0) {
      const treeSeed = ["papaya_seed", "magic_seed"].find(id => countItem(player, id) > 0);
      if (treeSeed) {
        plantSeed(state, patch.id, treeSeed);
      } else {
        addChat(state, "🌳 You have no tree seeds to plant! Buy Papaya or Magic Tree Seeds from the seed sellers.", "#FF9800");
      }
    } else {
      addChat(state, `🌳 Tree patch is currently growing Magic Trees... (Stage ${patch.stage}/3)`, "#00E5FF");
    }
    state.skillingTargetId = null;
    return;
  }

  // Housing & POH Interactions
  if (target.type === "house_portal") {
    changeZone(state, "hero_cottage");
    addChat(state, "🏡 Entered your Player-Owned House.", "#00FF80");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "house_exit_portal" || target.type === "poh_teleport_portal") {
    changeZone(state, "brindle_mainland");
    addChat(state, "Teleported to Brindle mainland village.", "#00FF80");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "poh_altar") {
    const bones = ["dragon_bones", "bones"];
    let offered = false;
    for (const b of bones) {
      if (countItem(player, b) > 0) {
        offerBonesAtPohAltar(state, b);
        offered = true;
        break;
      }
    }
    if (!offered) {
      addChat(state, "You have no bones to offer! Bring Bones or Dragon Bones to offer on your sacred altar.", "#FF9800");
    }
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "poh_menagerie_bed") {
    player.hp = player.maxHp;
    player.prayer = player.maxPrayer;
    player.runEnergy = 100;
    refillOathFlask(state);
    soundEngine.playPetTrick();
    const petName = player.activePet ? (PETS_DATABASE[player.activePet]?.name ?? "Your companion") : "The cozy cottage hearth";
    addChat(state, `🛋️ ${petName} greets you by the cushion! Hitpoints, Oath Radiance, Run Energy & Oath Flask restored.`, "#00FF80");
    state.skillingTargetId = null;
    return;
  }

  // Chambers of Xeric Raid Interactions
  if (target.type === "raid_portal") {
    startRaid(state);
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "cox_exit") {
    changeZone(state, "brindle_mainland");
    state.player.raidState = null;
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "cox_reward_chest") {
    finishRaidAndReward(state);
    state.skillingTargetId = null;
    return;
  }

  // Wilderness Ditch Transitions
  if (target.type === "wilderness_ditch" || target.type === "wildy_return_ditch") {
    crossWildernessDitch(state);
    state.skillingTargetId = null;
    return;
  }

  // Agility Rooftop Course (all four obstacles; laps pay Rooftop Tokens)
  const agilityObstacle = {
    agility_start_wall: "brindle_roof_1",
    agility_tightrope: "brindle_roof_2",
    agility_vault: "brindle_roof_3",
    agility_flagpole: "brindle_roof_4",
  }[target.type];
  if (agilityObstacle) {
    doAgilityObstacle(state, agilityObstacle);
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "gem_stall") {
    pickpocketTarget(state, "gem_stall");
    state.skillingTargetId = null;
    return;
  }

  // Dungeons & Zone Transitions
  if (target.type === "grimjaw_cave_entrance") {
    changeZone(state, "grimjaw_lair");
    state.skillingTargetId = null;
    return;
  }
  // The portal in Brindle uses the Eldmere ids; the old names stay for saves
  // and for anything still placed under them.
  if (target.type === "emberkin_portal" || target.type === "tzhaar_portal") {
    startEmberCaves(state);
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "emberkin_exit" || target.type === "tzhaar_exit") {
    exitEmberCaves(state);
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "slayer_dungeon_portal") {
    changeZone(state, "slayer_crypt");
    state.skillingTargetId = null;
    return;
  }
  // Portals that had no handler: they looked usable but did nothing.
  if (target.type === "crypts_portal") {
    changeZone(state, "sunken_crypts");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "gwd_portal") {
    changeZone(state, "shattered_gods_dungeon");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "thorns_portal") {
    changeZone(state, "theatre_of_thorns");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "emberwilds_boundary") {
    changeZone(state, "deep_emberwilds");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "cindervale_return_ship") {
    changeZone(state, "brindle_mainland");
    state.skillingTargetId = null;
    return;
  }
  // Every dungeon exit returns to Brindle. These used to do nothing, so a
  // player could be stuck inside the Guild Hall or a raid room.
  if (
    target.type === "guild_exit" || target.type === "crypts_exit" || target.type === "tob_exit" ||
    target.type === "gwd_exit" || target.type === "deep_exit" || target.type === "emberwilds_return_boundary"
  ) {
    changeZone(state, "brindle_mainland");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "tob_chest" || target.type === "crypt_chest" || target.type === "deep_reward_chest") {
    addChat(state, "🔒 This chest opens only when the trial in this room is finished.", "#FF9800");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "guild_banner") {
    addChat(state, `🚩 ${player.guild?.name ?? "Your guild"} flies its banner over the hall.`, "#FFD700");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "guild_bank_chest") {
    const stored = player.guild?.guildBank?.length ?? 0;
    addChat(state, `🪙 The guild coffer holds ${stored} stack(s). Shared storage needs an online guild; use the Brindle bank for your own items.`, "#00E5FF");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "compost_bin") {
    addChat(state, "🌱 You fill a bucket with rich compost from the bin.", "#00E5FF");
    addToInventory(player, "compost", 1);
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "slayer_exit") {
    changeZone(state, "brindle_mainland");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "cave_exit" || target.type === "crypt_exit" || target.type === "dragon_exit") {
    changeZone(state, "brindle_mainland");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "crypt_entrance") {
    changeZone(state, "skeleton_crypt");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "cindervale_ferry") {
    if (player.equipment.SHIELD !== "anti_dragon_shield" && player.equipment.SHIELD !== "dragonscale_shield") {
      addChat(state, "⚠️ Warning: You have no dragonfire shield equipped! Slaying Embermaw will be perilous!", "#FF9800");
    }
    changeZone(state, "dragon_crypt");
    state.skillingTargetId = null;
    return;
  }
  if (target.type === "dock_landmark") {
    const step = player.tutorialStep ?? 0;
    if (step < 7) {
      addChat(state, "You must complete your tutorial island training with the Combat Instructor before departing.", "#FF4444");
    } else {
      changeZone(state, "brindle_mainland");
      addChat(state, "You board the ferry and set sail to the mainland! Welcome to Brindle village.", "#00FF80");
    }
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

// Auto-eat lives outside the loop closure, so the Options switch takes effect
// at once. Reading the saved settings once per loop meant a restart.
let autoEatEnabled = false;
let autoEatCooldown = 0;

export function setAutoEatEnabled(on: boolean): void {
  autoEatEnabled = on;
  if (!on) autoEatCooldown = 0;
}

/** Eat once when health is under half, with a short cooldown. */
export function maybeAutoEat(state: GameState): boolean {
  if (!autoEatEnabled) return false;
  if (autoEatCooldown > 0) { autoEatCooldown--; return false; }
  if (eatBestFood(state, 0.5)) { autoEatCooldown = 3; return true; }
  return false;
}

/** Pure lifecycle predicate used by the loop and its headless regression checks. */
export function shouldAdvanceGameLoop(hostPaused: boolean): boolean {
  return !hostPaused;
}

export function startGameLoop(state: GameState, onTick: () => void): () => void {
  let lastSave = 0;
  let hostPaused = typeof document !== "undefined" && document.visibilityState === "hidden";
  autoEatEnabled = loadSettings().autoEat === true;

  // Timers can continue (at a throttled rate) while an Android WebView is
  // backgrounded. Freeze world simulation as well as audio: otherwise NPCs,
  // farming, regeneration and timed encounters continue while the player
  // cannot see or control the hero.
  const pauseLoop = () => {
    if (hostPaused) return;
    hostPaused = true;
    saveGameState(state);
  };
  const resumeLoop = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    hostPaused = false;
  };
  const onVisibility = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") pauseLoop();
    else resumeLoop();
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("freeze", pauseLoop);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", pauseLoop);
    window.addEventListener("pageshow", resumeLoop);
    window.addEventListener("blur", pauseLoop);
    window.addEventListener("focus", resumeLoop);
  }

  const interval = setInterval(() => {
    if (!shouldAdvanceGameLoop(hostPaused)) return;
    gameTick(state);
    maybeAutoEat(state);
    onTick();
    // A save on every tick is heavy on a phone. Actions still save at once
    // through setState, so a 5 s safety save is enough here.
    const now = Date.now();
    if (now - lastSave > 5000) {
      lastSave = now;
      saveGameState(state);
    }
  }, TICK_MS);
  // Unmounting the game view must not strand up to 5 s of progress.
  return () => {
    clearInterval(interval);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("freeze", pauseLoop);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", pauseLoop);
      window.removeEventListener("pageshow", resumeLoop);
      window.removeEventListener("blur", pauseLoop);
      window.removeEventListener("focus", resumeLoop);
    }
    saveGameState(state);
  };
}
