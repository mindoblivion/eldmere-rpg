import type {
  ZoneDefinition, GroundItem, HitMarker, DangerTile,
  ChatLogEntry, InventoryItem, EquipmentSlot, CombatStyle, FarmingPatchState,
  SlayerTask, EmberCaveState, HouseState, ActiveRiddle, RiddleStep, RaidState, HouseRoomType,
  GuildState, GrandMarketOffer, StoryQuestState, BountyState
} from "./types";
import { getZone, ZONES } from "./data/zones";
import { bossCodexEntry, isBossCodexId } from "./data/bossCodex";
import {
  COMBAT_NPCS, SKILLS, HERBALISM_RECIPES, SLAYER_BOUNTY_OPTIONS, FURNITURE_RECIPES,
  RIDDLE_STEPS_DATABASE, BRINDLE_AGILITY_OBSTACLES, PETS_DATABASE,
  BATTLE_HONOURS, THIEVING_TARGETS, CRAFTING_RECIPES, FLETCHING_RECIPES, SMITHING_RECIPES, OFFERING_RECIPES, getLevelForXp, getXpForLevel
} from "./data/gameConfig";
import { getItem, ITEMS } from "./data/items";
import { soundEngine } from "./audio";
import { isQuestDone, storyOnKill, storyOnVisit, storyOnWave, unlockCodex, storyComplete, factionRepFor, mainQuestsDone, STORY_QUESTS, BOUNTIES, CODEX_ENTRIES, FACTIONS } from "./storyEngine";
import {
  defaultLanternState, gloomGateAt, secretsRevealedBy, tileDist,
  LANTERN_SECRETS, SECRET_IDS, MAX_PLACED, PLACED_RADIUS,
  type LanternState,
} from "./lantern";
export type { LanternState } from "./lantern";
import {
  defaultSidewaysState, gloomBonusCoins, hollowEchoBonusCoins, hollowEchoStats,
  isBossArenaZone, shadowStoneAt, gloomPocketAt,
  GLOOM_SECRETS, GLOOM_SECRET_IDS, GLOOM_HP_MULT, GLOOM_MAXHIT_MULT,
  GLOOM_LEVEL_BONUS, GLOOM_AGGRO_RANGE, ECHO_WARN_TICKS, ECHO_FIRST_TICKS,
  ECHO_INTERVAL_TICKS, ECHO_MAX_ALIVE, PRESSURE_DECAY_PER_TICK,
  PRESSURE_PER_GLOOM_KILL, PRESSURE_PER_SECRET, ECHO_KILL_IMMUNITY_TICKS,
  isGloomSafeZone,
  type SidewaysState,
} from "./sideways";
export type { SidewaysState } from "./sideways";
import {
  shrineById, shrineInZone, isShrineLit, wakeShrine,
  LANTERN_SHRINES, SHRINE_IDS,
} from "./shrines";
import {
  wispById, wispReadCount, WISP_NOTES, WISP_IDS, WISP_READ_RADIUS,
  type WispNote,
} from "./wisps";
export type { WispNote } from "./wisps";
import { NEW_SKILLS, deriveStats, applyCrit, mitigateDamage, getCottageBonuses } from "./characterStats";
import { canEnterZone, deathPenalty, deathReclaimFee, type Gravestone } from "./progressionEngine";
import { rollAndDropKillLoot, recordCollection, registerLootItems, isUniqueItem, openCasketItem, dropItemOnGround } from "./lootEngine";
import { sanitizeDailyOathFields } from "./dailyOath";
import { freshKindled, poisePoolFor, poiseGainFor, flaskMaxFor, flaskHealFor, PARRY_WINDOW_TICKS, PARRY_WINDOW_WIDE_TICKS, PARRY_WHIFF_COOLDOWN, PARRY_SUCCESS_COOLDOWN, PARRY_STAGGER_TICKS, PARRY_SPEC_GAIN, KINDLED_BONUS, KINDLED_EXPIRY_TICKS, RALLY_WINDOW_TICKS, POISE_KNEEL_TICKS, POISE_GRACE_TICKS, POISE_MAX_BREAKS, FLASK_COOLDOWN_TICKS, type KindledState, difficultyFor, DIFFICULTIES, type DifficultyId } from "./kindled";
import { sanitizeTownErrands, type TownErrandsDone } from "./townLife";
import { defaultDeepening, sanitizeDeepening, bankRunTicks, beginExpeditionRun, finishExpeditionRun, recordExpeditionDeath, abandonExpeditionRun, onBossDefeated, affixesFor, scaleExpeditionStats, expeditionDef, gradeLine, chooseRemnant, attuneRemnant, unattuneRemnant, type DeepeningState, type ExpeditionId } from "./deepening";
export type { DeepeningState } from "./deepening";
import { defaultOathModes, sanitizeOathModes, canUseGrandMarket, marketRefusalText, clampDifficultyForMode, scaleEnemyStats, recordOrdinaryDeath, planAshenDeath, appendMemorial, sanitizeMemorialHall, MEMORIAL_HALL_KEY, canEnterSecondOath, applySecondOath, verifySecondOathTransform, type OathModesState } from "./oathModes";
export type { OathModesState } from "./oathModes";
import { defaultLedgerState, sanitizeLedgerState, recordLedgerDeed, recordLedgerVisit, claimLedgerTier, ledgerViewModel, completedLedgerTaskIds, LEDGER_TIER_LABEL, type LedgerState, type LedgerDeed, type LedgerTierId } from "./ledgers";
import { defaultDimmingState, sanitizeDimmingState, applyDimmingDeed, earnSight, spendSight, type DimmingState } from "./dimming";
import { defaultHearthState, sanitizeHearthState, autoFillDisplay, setDisplaySlot, cottageComfort, type HearthState, type DisplayKind } from "./hearth";
import { defaultOfferingState, sanitizeOfferingState, OFFERINGS, canSummonCheck, recordSummon, recordDefeat, type OfferingState, type OfferingId } from "./offerings";
import { defaultSigilArts, sanitizeSigilArts, sigilArtById, sigilArtForBoss, sigilArtForQuest, artMaxHit, ART_WEAPON_ACC_CAP, ART_SPELL_ACC_CAP, ART_TICK_SECONDS, type SigilArtDef, type SigilArtsState } from "./sigilArts";
export type { SigilArtDef, SigilArtsState } from "./sigilArts";
export type { DimmingState } from "./dimming"; export type { HearthState } from "./hearth";
export type { OfferingState } from "./offerings";
export type { LedgerState } from "./ledgers";
import {
  SAVE_VERSION, isAutosaveSuspended, quarantineCorruptSave, resumeAutosave,
  readSaveText, suspendAutosave, validateSaveText, writeSaveText, snapshotCurrentSave, writeMainSaveVerified,
} from "./saveSlots";

export { SAVE_VERSION };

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
  isCombatNpc: boolean;
  isInteractiveObject: boolean;
  isNpc: boolean;
  isBlocked: boolean;
  depleted: boolean;
  depletedTicks: number;
  attackStyle?: string;
  attackRange?: number;
  defBonus?: number;
  rangedDefBonus?: number;
  magicDefBonus?: number;
  chatterLines: string[];
  isBoss?: boolean;
  frozenTicks?: number;
  poise?: number; poiseMax?: number; poiseBreaks?: number; lastPoiseTick?: number; poiseGraceUntilTick?: number;
}

export interface PlayerAppearance {
  hairStyle?: "short" | "long" | "ponytail" | "spiky" | "bald";
  hairColor?: string;
  skinColor?: string;
  outfitColor?: string;
  trimColor?: string;
}

export interface PlayerState {
  name: string;
  tileX: number;
  tileY: number;
  hp: number;
  maxHp: number;
  appearance?: PlayerAppearance;
  prayer: number;
  maxPrayer: number;
  specEnergy: number;
  specActive: boolean;
  runEnergy: number;
  skills: Record<string, { xp: number; level: number }>;
  inventory: (InventoryItem | null)[];
  equipment: Partial<Record<EquipmentSlot, string>>;
  bank: Record<string, number>;
  combatStyle: CombatStyle;
  combatLevel: number;
  class?: string;
  emoji?: string;
  tutorialStep?: number;
  questPoints: number;
  activePet?: string | null;
  autocastSpell?: string | null;
  autoRetaliate?: boolean;
  combatBoost?: { label: string; stat: string; expiresTick: number } | null; // transient
  frozenTicks?: number;
  activeSigils?: string[];
  activeRiddle?: ActiveRiddle | null;
  completedRiddles?: Record<string, number>;
  levelUpEvent?: { skillName: string; oldLevel: number; newLevel: number; emoji: string; announced?: boolean } | null;
  farmingPatches: FarmingPatchState[];
  slayerTask: SlayerTask | null;
  slayerPoints: number;
  emberCave: EmberCaveState;
  house: HouseState;
  raidState: RaidState | null;
  rooftopTokens: number;
  agilityLapCount: number;
  inEmberwilds: boolean;
  emberwildsLevel: number;
  isMarked: boolean;
  markedTicks: number;
  treasureAlbum: Record<string, number>;
  battleHonours: { completedTasks: string[]; kc: Record<string, number> };
  guild: GuildState | null;
  marketOffers: GrandMarketOffer[];
  cryptState: { wardensDefeated: Record<string, boolean>; chestsLooted: number };
  thornsRaidState: { active: boolean; currentRoom: number; verzaPhase: number; raidPoints: number; deaths: number; completed: boolean } | null;
  // Story update state (save-safe; defaulted in createInitialState/ensureStoryState)
  storyQuests: Record<string, StoryQuestState>;
  factionRep: Record<string, number>;
  titles: string[];
  activeTitle?: string | null;
  codexUnlocked: string[];
  // Boss Codex + cottage trophy (add-only save fields; default empty/null
  // on old saves, sanitized in ensureStoryState).
  defeatedBosses: string[];
  displayedTrophy: string | null;
  bounties: Record<string, BountyState>;
  storyTrackedQuestId?: string | null;
  clockOffsetTicks?: number; // inn rest shifts the cosmetic day/night clock
  storyToast?: { title: string; at: number; qp?: number; coins?: number; item?: string; titleUnlocked?: string } | null; // transient, not saved
  dailyBlessingOn?: string; // local day key of last daily oath claim
  // Daily Oath + town errands (add-only; sanitized in ensureStoryState).
  dailyOathStreak?: number;
  dailyOathBestStreak?: number;
  dailyOathTotalClaims?: number;
  dailyOathObjectiveOn?: string;
  dailyOathObjectiveProgress?: number;
  dailyOathObjectiveClaimedOn?: string;
  dailyOathTalkedTo?: string[];
  dailyOathObjectiveId?: string;
  townErrandsDone?: TownErrandsDone;
  gravestone?: Gravestone | null; // death penalty: reclaimable lost items
  // Lantern Oath (add-only; sanitized in ensureStoryState). Absent on
  // old saves: a hero past the Guide lesson loads already taught.
  lantern?: LanternState;
  // Step Sideways (add-only; sanitized in ensureStoryState by the one
  // sanitizeSideways chokepoint). Absent on old saves: a hero past the
  // Guide lesson loads already taught, never untaught.
  sideways?: SidewaysState;
  oathFlaskCharges?: number;
  difficulty?: DifficultyId;
  deepening?: DeepeningState;
  // Sigil Arts (weapon skills; add-only, sanitized in ensureStoryState).
  // Distinct from activeSigils (Lantern Sigil Oath buffs) — never merge.
  sigilArts?: SigilArtsState;
  oathModes?: OathModesState;
  ledgers?: LedgerState;
  dimming?: DimmingState;
  hearth?: HearthState;
  /** Offerings summoned/defeated (add-only; sanitized by sanitizeOfferingState). */
  offering?: OfferingState;
  equipmentAffixes?: Record<string, { displayName: string; rarity: string; mods: Record<string, number> }>;
}

export interface GameState {
  zoneId: string;
  zone: ZoneDefinition;
  player: PlayerState;
  entities: WorldEntity[];
  groundItems: GroundItem[];
  hitMarkers: HitMarker[];
  dangerTiles: DangerTile[];
  chatLogs: ChatLogEntry[];
  path: { x: number; y: number }[];
  combatTargetId: string | null;
  skillingTargetId: string | null;
  tick: number;
  lastAttackedTick: number;
  npcAttackTick: number;
  isMoving: boolean;
  activeEmote?: { emoji: string; label: string; untilMs: number } | null;
  homeTeleportReadyTick?: number;
  /** Runtime only (never saved): zone whose arena lantern was kindled
   *  this visit, so kindling is once per visit (lanternWorld, Lane B). */
  arenaLanternKindledZone?: string | null;
  /** Runtime only (never saved): last lantern relight/place moment, so
   *  GameCanvas can play the lane-C reveal sparkle (canvasFx). */
  lanternReveal?: { zoneId: string; x: number; y: number; startedMs: number } | null;
  /** Runtime only (never saved): tick when shrine spawn protection ends
   *  (5 ticks after shrine travel / death wake, shrines.ts). */
  shrineProtectionUntilTick?: number;
  kindled?: KindledState;
  /** Runtime only (never saved): last tick the hero took damage, for
   *  the shrine combat lock (5 ticks, shrines.ts). */
  lastPlayerDamageTick?: number;
  /** Runtime only (never saved): last step-sideways moment, so
   *  GameCanvas can play the transition wash (canvasFx). */
  sidewaysTransition?: { direction: "in" | "out"; startedMs: number } | null;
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
    { itemId: "bucket", price: 10 },
    { itemId: "pot", price: 10 },
    { itemId: "small_fishing_net", price: 100 },
    { itemId: "fly_fishing_rod", price: 500 },
    { itemId: "harpoon", price: 800 },
    { itemId: "feathers", price: 5 },
    { itemId: "bread", price: 12 },
    { itemId: "cooked_chicken", price: 60 },
    { itemId: "plank_oak", price: 350 },
    { itemId: "steel_nails", price: 5 },
    { itemId: "air_rune", price: 4 },
    { itemId: "water_rune", price: 4 },
    { itemId: "fire_rune", price: 4 },
    { itemId: "earth_rune", price: 4 },
    { itemId: "mind_rune", price: 3 },
    { itemId: "death_rune", price: 240 },
    { itemId: "blood_rune", price: 450 },
  ],
  npc_shopkeeper_weapons: [
    { itemId: "bronze_dagger", price: 10 },
    { itemId: "bronze_sword", price: 26 },
    { itemId: "bronze_scimitar", price: 32 },
    { itemId: "iron_scimitar", price: 112 },
    { itemId: "steel_scimitar", price: 400 },
    { itemId: "dragonscale_shield", price: 5000 },
    { itemId: "venomed_dragon_dagger", price: 120000 },
    { itemId: "granite_maul", price: 75000 },
    { itemId: "bronze_full_helm", price: 44 },
    { itemId: "bronze_plate_armor", price: 160 },
    { itemId: "bronze_plate_leggings", price: 80 },
    { itemId: "bronze_kite_shield", price: 68 },
    { itemId: "iron_full_helm", price: 150 },
    { itemId: "iron_plate_armor", price: 560 },
    { itemId: "iron_plate_leggings", price: 280 },
    { itemId: "iron_kite_shield", price: 238 },
    { itemId: "leather_gloves", price: 6 },
    { itemId: "leather_boots", price: 6 },
    { itemId: "bronze_axe", price: 100 },
    { itemId: "iron_axe", price: 500 },
    { itemId: "bronze_pickaxe", price: 100 },
    { itemId: "iron_pickaxe", price: 500 },
    { itemId: "shortbow", price: 50 },
    { itemId: "enchanted_shortbow", price: 3500 },
    { itemId: "bronze_arrow", price: 3 },
    { itemId: "iron_arrow", price: 8 },
  ],
  npc_leprechaun: [
    { itemId: "rake", price: 15 },
    { itemId: "seed_dibber", price: 15 },
    { itemId: "watering_can", price: 25 },
    { itemId: "moonleaf_seed", price: 25000 },
    { itemId: "frogflax_seed", price: 8000 },
    { itemId: "starwort_seed", price: 75000 },
    { itemId: "magic_seed", price: 120000 },
    { itemId: "vial_of_water", price: 10 },
    { itemId: "eye_of_newt", price: 15 },
    { itemId: "sweetroot_root", price: 150 },
    { itemId: "crushed_nest", price: 2500 },
  ],
  npc_emberkin_master: [
    { itemId: "ember_cape", price: 10000 },
    { itemId: "obsidian_cape", price: 2500 },
    { itemId: "obsidian_shield", price: 4500 },
    { itemId: "emberkin_maul", price: 6000 },
    { itemId: "super_combat_potion", price: 300 },
  ],
  npc_slayer_master: [
    { itemId: "slayer_helmet", price: 400 },
    { itemId: "slayer_gem", price: 1 },
    { itemId: "slayer_ring", price: 75 },
    { itemId: "herb_sack", price: 250 },
    { itemId: "moonleaf_seed", price: 50 },
    { itemId: "starwort_seed", price: 100 },
  ],
  npc_grace: [
    { itemId: "featherstep_hood", price: 35 },
    { itemId: "featherstep_top", price: 55 },
    { itemId: "featherstep_legs", price: 50 },
    { itemId: "featherstep_gloves", price: 30 },
    { itemId: "featherstep_boots", price: 40 },
    { itemId: "featherstep_cape", price: 40 },
    { itemId: "stamina_potion", price: 10 },
  ],
  npc_seed_master: [
    { itemId: "compost", price: 35 },
    { itemId: "supercompost", price: 250 },
    { itemId: "plant_cure", price: 40 },
    { itemId: "watermelon_seed", price: 150 },
    { itemId: "moon_grass_seed", price: 50 },
    { itemId: "papaya_seed", price: 3500 },
    { itemId: "moonleaf_seed", price: 25000 },
  ],
  npc_guild_clerk: [
    { itemId: "guild_charter", price: 100000 },
  ],
  npc_estate_agent: [
    { itemId: "saw", price: 25 },
    { itemId: "steel_nails", price: 5 },
    { itemId: "plank_wood", price: 100 },
    { itemId: "plank_oak", price: 350 },
    { itemId: "plank_teak", price: 950 },
    { itemId: "plank_mahogany", price: 2200 },
    { itemId: "bolt_of_cloth", price: 250 },
    { itemId: "marble_block", price: 50000 },
    { itemId: "gold_leaf", price: 130000 },
    { itemId: "house_teleport_tab", price: 800 },
  ],
  npc_kolvar: [
    { itemId: "dawnlight_cape", price: 250000 },
    { itemId: "duskfire_cape", price: 250000 },
    { itemId: "wildheart_cape", price: 250000 },
    { itemId: "bounty_tokens", price: 100 },
  ],
};

let hitIdCounter = 0;
let chatIdCounter = 0;
let dangerIdCounter = 0;

// Fields this build writes. Anything else found in a loaded save (written
// by a newer minor build, say) is carried through untouched instead of
// being silently dropped on the next autosave.
const KNOWN_SAVE_FIELDS = new Set([
  "saveVersion", "savedAt", "name", "tileX", "tileY", "hp", "maxHp", "prayer",
  "maxPrayer", "specEnergy", "specActive", "runEnergy", "skills", "inventory",
  "equipment", "bank", "combatStyle", "combatLevel", "class", "emoji",
  "zoneId", "tutorialStep", "questPoints", "activePet", "autocastSpell", "autoRetaliate",
  "farmingPatches", "slayerTask", "slayerPoints", "emberCave", "house",
  "storyQuests", "factionRep", "titles", "activeTitle", "codexUnlocked",
  "defeatedBosses", "displayedTrophy",
  "bounties", "storyTrackedQuestId", "clockOffsetTicks", "gravestone",
  "equipmentAffixes", "treasureAlbum", "rooftopTokens", "agilityLapCount",
  "activeSigils", "battleHonours", "guild", "marketOffers", "cryptState",
  "activeRiddle", "completedRiddles", "raidState", "thornsRaidState", "appearance",
  "dailyBlessingOn", "dailyOathStreak", "dailyOathBestStreak", "dailyOathTotalClaims",
  "dailyOathObjectiveOn", "dailyOathObjectiveProgress", "dailyOathObjectiveClaimedOn",
  "dailyOathTalkedTo", "dailyOathObjectiveId",
  "townErrandsDone", "lantern", "sideways", "oathFlaskCharges", "difficulty", "deepening", "oathModes", "ledgers", "dimming", "hearth", "sigilArts", "offering",
  // Legacy fields consumed by migration; never resurrect them.
  "quests", "embermawQuest",
]);
let loadedUnknownFields: Record<string, any> = {};

/**
 * Persist the hero. Returns false when storage refused the write (quota /
 * unavailable) or autosave is suspended (import/delete/restore reload, or a
 * newer-version save this build must not overwrite). Callers may ignore the
 * result; the next autosave retries.
 */
export function saveGameState(state: GameState, now: number = Date.now()): boolean {
  if (isAutosaveSuspended()) return false;
  try {
    const saveData = {
      ...loadedUnknownFields,
      saveVersion: SAVE_VERSION,
      savedAt: now,
      name: state.player.name,
      appearance: state.player.appearance ?? { hairStyle: "short", hairColor: "#4a3220", skinColor: "#e3b58f", outfitColor: "#a8382f", trimColor: "#e0c56a" },
      tileX: state.player.tileX,
      tileY: state.player.tileY,
      hp: state.player.hp,
      maxHp: state.player.maxHp,
      prayer: state.player.prayer,
      maxPrayer: state.player.maxPrayer,
      specEnergy: state.player.specEnergy,
      specActive: state.player.specActive,
      runEnergy: state.player.runEnergy,
      skills: state.player.skills,
      inventory: state.player.inventory,
      equipment: state.player.equipment,
      bank: state.player.bank,
      combatStyle: state.player.combatStyle,
      combatLevel: state.player.combatLevel,
      class: state.player.class,
      emoji: state.player.emoji,
      zoneId: state.zoneId,
      tutorialStep: state.player.tutorialStep ?? 0,
      questPoints: state.player.questPoints ?? 0,
      activePet: state.player.activePet ?? null,
      autocastSpell: state.player.autocastSpell ?? null,
      autoRetaliate: state.player.autoRetaliate !== false,
      farmingPatches: state.player.farmingPatches ?? [],
      slayerTask: state.player.slayerTask ?? null,
      slayerPoints: state.player.slayerPoints ?? 0,
      emberCave: state.player.emberCave ?? { active: false, wave: 0, totalWaves: 10, killsThisWave: 0, totalKillsNeeded: 0, emberTokensEarned: 0 },
      house: state.player.house ?? { hasHouse: true, rooms: [{ id: "room_garden", type: "GARDEN", name: "Garden", gridX: 1, gridY: 1, furniture: {} }, { id: "room_parlour", type: "PARLOUR", name: "Parlour", gridX: 1, gridY: 0, furniture: {} }], housedPets: [] },
      storyQuests: state.player.storyQuests ?? {},
      factionRep: state.player.factionRep ?? {},
      titles: state.player.titles ?? [],
      activeTitle: state.player.activeTitle ?? null,
      codexUnlocked: state.player.codexUnlocked ?? [],
      defeatedBosses: state.player.defeatedBosses ?? [],
      displayedTrophy: state.player.displayedTrophy ?? null,
      bounties: state.player.bounties ?? {},
      storyTrackedQuestId: state.player.storyTrackedQuestId ?? null,
      clockOffsetTicks: state.player.clockOffsetTicks ?? 0,
      gravestone: state.player.gravestone ?? null,
      equipmentAffixes: state.player.equipmentAffixes ?? {},
      treasureAlbum: state.player.treasureAlbum ?? {},
      rooftopTokens: state.player.rooftopTokens ?? 0,
      agilityLapCount: state.player.agilityLapCount ?? 0,
      // These were saved only in memory: a guild, market offers, battle honours
      // and crypt progress vanished on every reload.
      activeSigils: state.player.activeSigils ?? [],
      battleHonours: state.player.battleHonours ?? { completedTasks: [], kc: {} },
      guild: state.player.guild ?? null,
      marketOffers: state.player.marketOffers ?? [],
      cryptState: state.player.cryptState ?? { wardensDefeated: {}, chestsLooted: 0 },
      // Riddle trails and raid progress used to vanish on reload too, even
      // though the scroll / raid entry had already been consumed.
      activeRiddle: state.player.activeRiddle ?? null,
      completedRiddles: state.player.completedRiddles ?? {},
      raidState: state.player.raidState ?? null,
      thornsRaidState: state.player.thornsRaidState ?? null,
      // The daily oath claim day used to live only in memory, so the
      // blessing re-armed on every reload. Persist it and its add-only
      // streak/objective/errand companions.
      dailyBlessingOn: state.player.dailyBlessingOn ?? null,
      dailyOathStreak: state.player.dailyOathStreak ?? 0,
      dailyOathBestStreak: state.player.dailyOathBestStreak ?? 0,
      dailyOathTotalClaims: state.player.dailyOathTotalClaims ?? 0,
      dailyOathObjectiveOn: state.player.dailyOathObjectiveOn ?? null,
      dailyOathObjectiveProgress: state.player.dailyOathObjectiveProgress ?? 0,
      dailyOathObjectiveClaimedOn: state.player.dailyOathObjectiveClaimedOn ?? null,
      dailyOathTalkedTo: state.player.dailyOathTalkedTo ?? [],
      dailyOathObjectiveId: state.player.dailyOathObjectiveId ?? null,
      townErrandsDone: state.player.townErrandsDone ?? {},
      lantern: state.player.lantern ?? defaultLanternState((state.player.tutorialStep ?? 0) > 0),
      sideways: state.player.sideways ?? defaultSidewaysState(
        !!state.player.lantern?.taught || (state.player.tutorialStep ?? 0) > 0),
      oathFlaskCharges: state.player.oathFlaskCharges ?? flaskMaxFor((state.player.defeatedBosses??[]).length),
      difficulty: difficultyFor(state.player.difficulty).id,
      deepening: bankRunTicks(state.player.deepening ?? defaultDeepening(), state.tick),
      oathModes: sanitizeOathModes(state.player.oathModes),
      ledgers: state.player.ledgers ?? defaultLedgerState(),
      dimming: state.player.dimming ?? defaultDimmingState(),
      hearth: state.player.hearth ?? defaultHearthState(),
      sigilArts: state.player.sigilArts ?? defaultSigilArts(),
      offering: state.player.offering ?? defaultOfferingState(),
    };
    const ok = writeSaveText(JSON.stringify(saveData), now);
    if (!ok) warnSaveFailed(state, now);
    return ok;
  } catch (_e) {
    // A state that cannot be serialized must not crash the game loop.
    warnSaveFailed(state, now);
    return false;
  }
}

// One chat warning per minute. Autosave runs every 5 seconds, so without the
// throttle a full disk would fill the chat with copies of the same line. A
// refused write used to be silent: the player played on with no save.
let lastSaveWarnAt = 0;
export const SAVE_FAILED_MESSAGE = "⚠️ Save failed: device storage is full or blocked. Export your save from Settings > Save.";
function warnSaveFailed(state: GameState, now: number): void {
  if (!state || !Array.isArray(state.chatLogs)) return;
  if (now - lastSaveWarnAt < 60_000) return;
  lastSaveWarnAt = now;
  addChat(state, SAVE_FAILED_MESSAGE, "#FF4444");
}

// Save migration: pre-1.0 builds used different internal IDs. Rename old
// IDs/keys in an imported or existing save so progress is never lost.
// NOTE: "herblore" is deliberately absent. It is the live skill id, and an
// earlier map entry renaming it to "herbalism" silently reset Herblore XP
// on every load. Saves that already hold a "herbalism" skill key are
// folded back in createInitialState.
const LEGACY_SAVE_IDS: Record<string, string> = {
  tutorial_island: "starter_isle", cooks_assistant: "cooks_errand",
  restless_ghost: "restless_spirit", dragon_slayer: "embermaw_quest",
  spirit_tongue_amulet: "ghostspeak_amulet", anti_dragon_shield: "dragonscale_shield",
  blood_money: "bounty_tokens",
  bandos_godsword: "warbringer_godblade", saradomin_godsword: "dawnlight_godblade",
  fire_cape: "ember_cape", tokkul: "ember_tokens", tzhaar_ket_om: "emberkin_maul",
  clan_charter: "guild_charter", clan_hall: "guild_hall", player_house: "hero_cottage",
  deep_wilderness: "deep_emberwilds", barrows_crypts: "sunken_crypts",
  chambers_of_xeric: "chambers_of_the_deep", theatre_of_blood: "theatre_of_thorns",
  god_wars_dungeon: "shattered_gods_dungeon", crandor_isle: "cindervale_isle",
  marksOfGrace: "rooftopTokens", clan: "guild",
  geOffers: "marketOffers", collectionLog: "treasureAlbum",
  combatAchievements: "battleHonours", barrowsState: "cryptState",
  fightCave: "emberCave",
  tz_kih: "ember_bat", tz_kek: "ember_slug",
  tok_xil: "ember_ranger", yt_mejkot: "molten_healer",
  // Repairs: an earlier map renamed live item ids to ids that do not exist
  // in the item data (clue_scroll -> riddle_scroll, armadyl_godsword ->
  // skywarden_godblade, pet_olmlet -> pet_ulmlet, ...), turning real gear
  // into unknown fallback items on every load. Fold those damaged ids back
  // to the live items; the live ids themselves are never renamed away.
  riddle_scroll: "clue_scroll", riddle_scroll_easy: "clue_scroll_easy",
  riddle_scroll_medium: "clue_scroll_medium", riddle_scroll_hard: "clue_scroll_hard",
  riddle_scroll_master: "clue_scroll_master",
  skywarden_godblade: "armadyl_godsword", ancient_godblade: "ancient_godsword",
  voidlash_whip: "abyssal_whip_blood", ember_dragon_crest: "draconic_visage",
  cindervale_ticket: "crandor_ticket", rooftop_token: "mark_of_grace",
  pet_magmaw: "pet_tztok_jad", pet_ulmlet: "pet_olmlet",
  pet_chaos_wisp: "pet_chaos_elemental", pet_venomara: "pet_venenatis",
  pet_ursalor: "pet_callisto", pet_lil_thorn: "pet_lil_zik",
};
// String values are renamed only where they hold an id. Free text (the
// hero's name, a guild name, titles, display names) must survive migration
// untouched: a hero actually called "clan" stays "clan".
const ID_VALUE_KEYS = new Set([
  "itemId", "zoneId", "id", "activePet", "autocastSpell", "storyTrackedQuestId",
  "seedId", "harvestItemId", "monsterType", "targetZone", "targetEntityId", "displayedTrophy",
]);
const ID_CONTAINER_KEYS = new Set([
  "equipment", "codexUnlocked", "defeatedBosses", "activeSigils", "housedPets", "completedTasks",
  "furniture",
]);
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function migrateLegacySave(value: any, keyHint = ""): any {
  if (Array.isArray(value)) return value.map((v) => migrateLegacySave(v, keyHint));
  if (value && typeof value === "object") {
    const entries = Object.entries(value).filter(([k]) => !DANGEROUS_KEYS.has(k));
    const present = new Set(entries.map(([k]) => k));
    const out: Record<string, any> = {};
    for (const [k, v] of entries) {
      const renamed = LEGACY_SAVE_IDS[k];
      // When a save somehow holds both the old and new spelling, the new
      // one is authoritative; the old must not overwrite it by ordering.
      if (renamed && renamed !== k && present.has(renamed)) continue;
      const outKey = renamed ?? k;
      out[outKey] = migrateLegacySave(v, ID_CONTAINER_KEYS.has(keyHint) ? keyHint : ID_CONTAINER_KEYS.has(k) ? k : outKey);
    }
    return out;
  }
  if (typeof value === "string" && (ID_VALUE_KEYS.has(keyHint) || ID_CONTAINER_KEYS.has(keyHint))) {
    return LEGACY_SAVE_IDS[value] ?? value;
  }
  return value;
}

// Old saves tracked quests as counters in `player.quests`. Fold them into the
// one story quest system so no progress is lost when the counters go away.
const LEGACY_QUEST_MAP: Record<string, string> = {
  cooks_errand: "act1_the_unlit_hearth",
  cooks_assistant: "act1_the_unlit_hearth",
  restless_spirit: "act1_whispers_in_the_crypt",
  restless_ghost: "act1_whispers_in_the_crypt",
  embermaw_quest: "act2_fall_of_embermaw",
  dragon_slayer: "act2_fall_of_embermaw",
};

function migrateLegacyQuests(saved: any): any {
  if (!saved || typeof saved !== "object") return saved;
  const old = saved.quests;
  if (old && typeof old === "object") {
    saved.storyQuests = saved.storyQuests ?? {};
    for (const [oldId, value] of Object.entries<any>(old)) {
      const newId = LEGACY_QUEST_MAP[oldId];
      if (!newId || typeof value !== "number" || value <= 0) continue;
      if (saved.storyQuests[newId]?.done) continue;
      saved.storyQuests[newId] = value >= 100
        ? { stage: 1, progress: [], done: true }
        : { stage: 1, progress: [] };
    }
  }
  delete saved.quests;
  delete saved.embermawQuest;
  return saved;
}

export type SaveLoadStatus = "none" | "ok" | "corrupt" | "future-version";
let saveLoadStatus: SaveLoadStatus = "none";

/** How the last load went, so the UI can warn instead of silently resetting. */
export function getSaveLoadStatus(): SaveLoadStatus {
  return saveLoadStatus;
}

export function loadSavedPlayerState(): Partial<PlayerState> | null {
  const raw = readSaveText();
  if (!raw) {
    saveLoadStatus = "none";
    loadedUnknownFields = {};
    return null;
  }
  const checked = validateSaveText(raw);
  if (checked.ok === false) {
    loadedUnknownFields = {};
    if (checked.problem === "future-version") {
      // A newer build wrote this hero. Play a fresh in-memory hero if the
      // player insists, but never autosave over the newer save.
      saveLoadStatus = "future-version";
      suspendAutosave();
      return null;
    }
    // Corrupt / cut-off / not-a-save text. Park it for recovery (a good
    // rollback copy is never evicted) before a fresh hero takes the slot;
    // the old code overwrote both the main save and the good backup with
    // a blank hero on the first autosave.
    saveLoadStatus = "corrupt";
    quarantineCorruptSave(raw);
    return null;
  }
  saveLoadStatus = "ok";
  const migrated = migrateLegacyQuests(migrateLegacySave(checked.save));
  loadedUnknownFields = {};
  for (const [k, v] of Object.entries(migrated)) {
    if (!KNOWN_SAVE_FIELDS.has(k) && !DANGEROUS_KEYS.has(k)) loadedUnknownFields[k] = v;
  }
  return migrated;
}

/** NEW_SKILLS as a flat list, whether characterStats exports an array or a record. */
export function newSkillDefs(): { id: string; name: string; iconEmoji: string }[] {
  const raw: any = NEW_SKILLS as any;
  const list: any[] = Array.isArray(raw) ? raw : Object.values(raw ?? {});
  return list
    .filter(d => d && typeof d.id === "string")
    .map(d => ({ id: d.id.toLowerCase(), name: d.name ?? d.id, iconEmoji: d.iconEmoji ?? d.icon ?? d.emoji ?? "✨" }));
}

// ---- Save sanitizers -----------------------------------------------------
// A save is untrusted input: it may be half-written, hand-edited, imported
// from another device, or written by a much older build. Every field that
// reaches React or the tick loop is coerced to its declared shape here, so
// one bad field degrades to a default instead of crashing the hero. Valid
// progress (including item ids this build does not know) is preserved.
const MAX_AMOUNT = 999_999_999;
function isRecord(v: any): v is Record<string, any> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function num(v: any, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
function int(v: any, fallback: number, min: number, max: number): number {
  return Math.floor(num(v, fallback, min, max));
}
function str(v: any, fallback: string, maxLen = 64): string {
  return typeof v === "string" && v.trim() !== "" ? v.slice(0, maxLen) : fallback;
}
function strOrNull(v: any, maxLen = 128): string | null {
  return typeof v === "string" && v !== "" ? v.slice(0, maxLen) : null;
}
function stringList(v: any, cap = 200): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((t: any) => typeof t === "string" && t !== "")
    .map((t: string) => t.slice(0, 128)))].slice(0, cap);
}
function numericRecord(v: any, min: number, max: number, cap = 2000): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isRecord(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS_KEYS.has(k) || Object.keys(out).length >= cap) continue;
    const n = typeof val === "number" ? val : Number(val);
    if (Number.isFinite(n) && n > min) out[k.slice(0, 128)] = Math.min(max, Math.floor(n));
    else if (Number.isFinite(n) && min < 0) out[k.slice(0, 128)] = Math.max(min, Math.floor(n));
  }
  return out;
}
/** One affix record, coerced: finite clamped mods, readable labels. */
function sanitizeAffix(v: any): { displayName: string; rarity: string; mods: Record<string, number> } | null {
  if (!isRecord(v) || !isRecord(v.mods)) return null;
  const mods: Record<string, number> = {};
  for (const [k, mod] of Object.entries<any>(v.mods)) {
    if (typeof mod === "number" && Number.isFinite(mod)) {
      mods[k.slice(0, 64)] = Math.max(-9999, Math.min(9999, mod));
    }
  }
  return {
    displayName: str(v.displayName, "Affixed gear", 80),
    rarity: str(v.rarity, "COMMON", 32),
    mods,
  };
}
function sanitizeItem(v: any): InventoryItem | null {
  if (!isRecord(v) || typeof v.itemId !== "string" || v.itemId === "") return null;
  const amount = int(v.amount, 0, 0, MAX_AMOUNT);
  if (amount <= 0) return null;
  const item: InventoryItem = { itemId: v.itemId.slice(0, 128), amount };
  // Bag affixes get the same coercion as worn ones: an unsanitized record
  // (1e999 mods parse to Infinity) reached getEquipmentBonus on equip.
  const affix = sanitizeAffix(v.affix);
  if (affix) item.affix = affix as InventoryItem["affix"];
  return item;
}
function sanitizeGravestone(v: any): Gravestone | null {
  if (!isRecord(v) || !Array.isArray(v.items)) return null;
  const merged = new Map<string, number>();
  for (const raw of v.items) {
    const item = sanitizeItem(raw);
    if (item) merged.set(item.itemId, Math.min(MAX_AMOUNT, (merged.get(item.itemId) ?? 0) + item.amount));
  }
  if (merged.size === 0) return null;
  return {
    items: [...merged.entries()].slice(0, 56).map(([itemId, amount]) => ({ itemId, amount })),
    zoneId: typeof v.zoneId === "string" ? v.zoneId.slice(0, 128) : "",
    deaths: int(v.deaths, 1, 1, 999),
    // A gravestone with no readable expiry gets one fresh window from load:
    // neither immortal nor instantly lost.
    expiresAt: Number.isFinite(v.expiresAt) && v.expiresAt > 0
      ? v.expiresAt
      : Date.now() + deathPenalty.gravestoneMinutes * 60_000,
    ...(v.feePaid === true ? { feePaid: true } : {}),
  };
}

/**
 * Coerce the add-only lantern field. Placed lanterns must name a real
 * zone and sit inside it; revealed/claimed keep only known secret ids;
 * duplicates and overflow past MAX_PLACED are dropped. `fallbackTaught`
 * covers old saves with no field at all (past the Guide = taught).
 * Recorded progress (a placed lantern, a revealed path) implies taught,
 * so a hand-edited `taught:false` cannot strand a placed lantern.
 */
export function sanitizeLantern(v: any, fallbackTaught: boolean): LanternState {
  const rec = isRecord(v) ? v : {};
  const seenTiles = new Set<string>();
  const placed: LanternState["placed"] = [];
  if (Array.isArray(rec.placed)) {
    for (const raw of rec.placed) {
      if (!isRecord(raw) || typeof raw.zoneId !== "string") continue;
      const zone = ZONES[raw.zoneId];
      if (!zone) continue;
      const x = int(raw.x, -1, -1, zone.width - 1);
      const y = int(raw.y, -1, -1, zone.height - 1);
      if (x < 0 || y < 0) continue;
      const key = `${raw.zoneId},${x},${y}`;
      if (seenTiles.has(key)) continue;
      seenTiles.add(key);
      placed.push({ zoneId: raw.zoneId, x, y });
      if (placed.length >= MAX_PLACED) break;
    }
  }
  const secretList = (raw: any): string[] =>
    [...new Set((Array.isArray(raw) ? raw : []).filter((id: any) => SECRET_IDS.has(id)))];
  const revealed = secretList(rec.revealed);
  const claimed = secretList(rec.claimed);
  // A claimed secret was necessarily revealed first.
  for (const id of claimed) if (!revealed.includes(id)) revealed.push(id);
  const taught = typeof rec.taught === "boolean" ? rec.taught : fallbackTaught;
  const hasProgress = placed.length > 0 || revealed.length > 0;
  return {
    taught: taught || hasProgress,
    lit: (taught || hasProgress) && (typeof rec.lit === "boolean" ? rec.lit : true),
    placed, revealed, claimed,
  };
}

/**
 * Coerce the add-only sideways field — the ONE sanitizer for the whole
 * Step Sideways wave (Gloom, shrines, wisps). Tolerant, never throws:
 * every id list keeps only ids on its known roster (shrines, wisps,
 * gloom secrets), de-duplicated; respawnShrine must be a lit known
 * shrine or it falls back to Brindle Plaza (null); unknown future keys
 * ride through untouched (downgrade safety) except dangerous keys.
 * `fallbackTaught` covers heroes from before this wave: past the Guide
 * (lantern taught / tutorial progressed / off Starter Isle) means the
 * step is already taught — a veteran is never loaded untaught, even if
 * a partial save recorded taught:false. Recorded progress in any lane
 * also implies taught. inGloom only survives when taught; pressure is
 * clamped to [-200 immunity, 1,000,000] and zeroed for the untaught.
 */
export function sanitizeSideways(v: any, fallbackTaught = false): SidewaysState {
  const rec = isRecord(v) ? v : {};
  const idList = (raw: any, known: Set<string>, cap: number): string[] =>
    [...new Set((Array.isArray(raw) ? raw : [])
      .filter((id: any) => typeof id === "string" && known.has(id)))].slice(0, cap);
  const shrinesLit = idList(rec.shrinesLit, SHRINE_IDS, LANTERN_SHRINES.length);
  const wispsRead = idList(rec.wispsRead, WISP_IDS, WISP_NOTES.length);
  // B10 add-only: legacy saves have no wispsHealed — their read notes'
  // heals stay spent (default to wispsRead). New saves carry the real
  // ledger; a healed id must also be read.
  const wispsHealed = Array.isArray(rec.wispsHealed)
    ? idList(rec.wispsHealed, WISP_IDS, WISP_NOTES.length).filter(id => wispsRead.includes(id))
    : [...wispsRead];
  const gloomSecretsClaimed = idList(rec.gloomSecretsClaimed, GLOOM_SECRET_IDS, GLOOM_SECRETS.length);
  const respawnShrine = typeof rec.respawnShrine === "string"
    && shrinesLit.includes(rec.respawnShrine) ? rec.respawnShrine : null;
  const hasProgress = shrinesLit.length > 0 || wispsRead.length > 0
    || gloomSecretsClaimed.length > 0 || respawnShrine !== null;
  const taught = rec.taught === true || fallbackTaught || hasProgress;
  const out: SidewaysState = {
    taught,
    inGloom: taught && rec.inGloom === true,
    gloomTicks: taught
      ? int(rec.gloomTicks, 0, -ECHO_KILL_IMMUNITY_TICKS, 1_000_000) : 0,
    shrinesLit, respawnShrine, wispsRead, wispsHealed, gloomSecretsClaimed,
  };
  for (const [k, val] of Object.entries(rec)) {
    if (!(k in out) && !DANGEROUS_KEYS.has(k)) out[k] = val;
  }
  return out;
}

/**
 * Default-init / sanitize story + expanded-skill state. Safe on old saves,
 * imported saves, and partially-shaped objects; never wipes valid progress.
 */
export function ensureStoryState(player: PlayerState): PlayerState {
  const p: any = player;
  if (!isRecord(p.storyQuests)) p.storyQuests = {};
  // Only real quests survive, with progress clamped to each objective
  // and a choiceId that is one of that quest's actual choices: a junk
  // choiceId used to soft-lock the branch forever (canComplete true,
  // chooseOption always false) while the quest handed in default.
  const questByIdLocal = new Map(STORY_QUESTS.map(q => [q.id, q]));
  for (const [id, v] of Object.entries<any>(p.storyQuests)) {
    const quest = questByIdLocal.get(id);
    if (!quest) { delete p.storyQuests[id]; continue; }
    if (!isRecord(v)) { p.storyQuests[id] = { stage: 0, progress: [] }; continue; }
    v.stage = int(v.stage, 0, 0, 999);
    v.progress = Array.isArray(v.progress)
      ? v.progress.slice(0, quest.objectives.length).map((n: any, i: number) =>
          int(n, 0, 0, quest.objectives[i]?.countNeeded ?? 1))
      : [];
    if (typeof v.done !== "boolean") delete v.done;
    if (typeof v.choiceId !== "string"
        || !quest.choices?.some(c => c.id === v.choiceId)) delete v.choiceId;
  }
  // Oath points are derived from handed-in quests, never trusted
  // from the save: QP 0 with every quest done (or 9999 with none)
  // used to corrupt guild rank and the legacy codex fallback.
  p.questPoints = STORY_QUESTS.reduce(
    (sum, q) => sum + (p.storyQuests[q.id]?.done ? q.qp : 0), 0);
  // Faction standing: known factions only, capped at the derivable
  // maximum (500; see factionRepFor).
  {
    const stored = isRecord(p.factionRep) ? p.factionRep : {};
    p.factionRep = {};
    for (const faction of FACTIONS) {
      if (faction.id in stored) {
        p.factionRep[faction.id] = int(stored[faction.id], 0, 0, 500);
      }
    }
  }
  p.titles = stringList(p.titles, 100);
  if (typeof p.activeTitle !== "string" || !p.titles.includes(p.activeTitle)) {
    // Keep a title the list lost only when it is at least readable text.
    p.activeTitle = strOrNull(p.activeTitle);
  }
  // Boss Codex: keep only known boss ids, de-duplicated; a displayed
  // trophy must be a boss actually defeated, else the plinth is empty.
  p.defeatedBosses = [...new Set(stringList(p.defeatedBosses, 64).filter(isBossCodexId))];
  // Lore Codex: real entry ids only, plus the "boss:<id>" mirrors of
  // bosses actually defeated. Junk ids used to inflate the
  // "unlock all entries" endgame goal.
  {
    const entryIds = new Set(CODEX_ENTRIES.map(e => e.id));
    const bossKeys = new Set(p.defeatedBosses.map((id: string) => `boss:${id}`));
    p.codexUnlocked = [...new Set(stringList(p.codexUnlocked, 500)
      .filter(id => entryIds.has(id) || bossKeys.has(id)))];
  }
  p.displayedTrophy = isBossCodexId(p.displayedTrophy) && p.defeatedBosses.includes(p.displayedTrophy)
    ? p.displayedTrophy : null;
  if (!isRecord(p.bounties)) p.bounties = {};
  for (const [id, v] of Object.entries<any>(p.bounties)) {
    const bounty = BOUNTIES.find(b => b.id === id);
    if (!bounty) { delete p.bounties[id]; continue; }
    if (!isRecord(v)) { p.bounties[id] = { progress: 0 }; continue; }
    v.progress = int(v.progress, 0, 0, bounty.needed);
    if (typeof v.done !== "boolean") delete v.done;
    if (typeof v.claimed !== "boolean") delete v.claimed;
  }
  p.storyTrackedQuestId = typeof p.storyTrackedQuestId === "string"
    && questByIdLocal.has(p.storyTrackedQuestId) ? p.storyTrackedQuestId : null;
  sanitizeDailyOathFields(p);
  p.townErrandsDone = sanitizeTownErrands(p.townErrandsDone);
  p.lantern = sanitizeLantern(p.lantern, (p.tutorialStep ?? 0) > 0);
  p.sideways = sanitizeSideways(p.sideways,
    !!p.lantern?.taught || (p.tutorialStep ?? 0) > 0);
  p.deepening = sanitizeDeepening(p.deepening, p.defeatedBosses);
  // Sigil Arts: derivation from defeated bosses / done quests is the
  // retroactive unlock for pre-wave heroes; stored unlocks never drop
  // (Second Oath resets quests while keeping collections).
  p.sigilArts = sanitizeSigilArts(p.sigilArts, {
    defeatedBosses: p.defeatedBosses,
    doneQuests: Object.keys(p.storyQuests).filter(id => p.storyQuests[id]?.done),
  });
  p.oathModes = sanitizeOathModes(p.oathModes, { heroName: p.name, heroClass: p.class });
  p.ledgers = sanitizeLedgerState(p.ledgers);
  p.dimming = sanitizeDimmingState(p.dimming);
  p.hearth = sanitizeHearthState(p.hearth, p);
  p.offering = sanitizeOfferingState(p.offering);
  p.difficulty = clampDifficultyForMode(p.oathModes.mode, difficultyFor(p.difficulty).id) as DifficultyId;
  p.oathFlaskCharges = int(p.oathFlaskCharges, flaskMaxFor(p.defeatedBosses.length), 0, flaskMaxFor(p.defeatedBosses.length));
  p.clockOffsetTicks = int(p.clockOffsetTicks, 0, -10_000_000, 10_000_000);
  p.gravestone = sanitizeGravestone(p.gravestone);
  p.treasureAlbum = numericRecord(p.treasureAlbum, 0, MAX_AMOUNT);
  if (!isRecord(p.equipmentAffixes)) p.equipmentAffixes = {};
  for (const [slot, v] of Object.entries<any>(p.equipmentAffixes)) {
    const affix = sanitizeAffix(v);
    if (!affix) { delete p.equipmentAffixes[slot]; continue; }
    p.equipmentAffixes[slot] = affix;
  }
  if (!isRecord(p.skills)) p.skills = {};
  for (const s of SKILLS) if (!isRecord(p.skills[s.id])) p.skills[s.id] = { xp: s.defaultXp, level: s.defaultLevel };
  for (const s of newSkillDefs()) if (!isRecord(p.skills[s.id])) p.skills[s.id] = { xp: 0, level: 1 };
  // Roster skills only, xp/level finite and reconciled: a NaN/Infinity or
  // negative value here would poison every later grant and total.
  const roster = new Set([...SKILLS.map(s => s.id), ...newSkillDefs().map(s => s.id)]);
  for (const k of Object.keys(p.skills)) if (!roster.has(k)) delete p.skills[k];
  for (const k of roster) {
    const v = p.skills[k];
    const xp = num(v.xp, NaN, 0, 200_000_000);
    const level = num(v.level, NaN, 1, 99);
    const safeXp = Number.isFinite(xp) ? xp
      : Number.isFinite(level) ? getXpForLevel(Math.floor(level)) : 0;
    v.xp = safeXp;
    v.level = Math.min(99, Math.max(
      Number.isFinite(level) ? Math.floor(level) : 1, getLevelForXp(safeXp)));
  }
  return player;
}

const DEFAULT_PATCHES = (): FarmingPatchState[] => [
  { id: "herb_patch_1", patchType: "HERB", seedId: null, stage: 0, plantedTick: 0, harvestItemId: null, harvestQty: 0 },
  { id: "tree_patch_1", patchType: "TREE", seedId: null, stage: 0, plantedTick: 0, harvestItemId: null, harvestQty: 0 },
];
const DEFAULT_HOUSE = (): HouseState => ({
  hasHouse: true,
  rooms: [
    { id: "room_garden", type: "GARDEN", name: "Formal Garden", gridX: 1, gridY: 1, furniture: {} },
    { id: "room_parlour", type: "PARLOUR", name: "Parlour", gridX: 1, gridY: 0, furniture: {} },
  ],
  housedPets: [],
});

/**
 * Seed -> harvest. Every plantable seed maps to a registered item: the
 * shop seeds (moonleaf/frogflax/starwort) grow the same grimy herbs as
 * their drop/thieving counterparts, and the herb-patch seeds the tick
 * loop plants (ranarr/toadflax/torstol) are mapped too. Before this, the
 * first group harvested unregistered placeholder items and the second
 * group bricked the patch at stage 3 with no harvest item at all.
 */
export const SEED_HARVEST: Record<string, { harvestItemId: string; qtyMin: number; qtyMax: number; patchType: FarmingPatchState["patchType"] }> = {
  ranarr_seed: { harvestItemId: "grimy_ranarr", qtyMin: 4, qtyMax: 7, patchType: "HERB" },
  moonleaf_seed: { harvestItemId: "grimy_ranarr", qtyMin: 4, qtyMax: 7, patchType: "HERB" },
  toadflax_seed: { harvestItemId: "grimy_toadflax", qtyMin: 5, qtyMax: 9, patchType: "HERB" },
  frogflax_seed: { harvestItemId: "grimy_toadflax", qtyMin: 5, qtyMax: 9, patchType: "HERB" },
  torstol_seed: { harvestItemId: "grimy_torstol", qtyMin: 3, qtyMax: 6, patchType: "HERB" },
  starwort_seed: { harvestItemId: "grimy_torstol", qtyMin: 3, qtyMax: 6, patchType: "HERB" },
  magic_seed: { harvestItemId: "magic_logs", qtyMin: 6, qtyMax: 11, patchType: "TREE" },
  // Starter + previously unplantable seeds (wave3 audit): Farming's first
  // mapped seed needed level 32 and moon-grass/watermelon/snape/papaya
  // seeds could not be planted at all.
  moon_grass_seed: { harvestItemId: "flax", qtyMin: 3, qtyMax: 5, patchType: "HERB" },
  watermelon_seed: { harvestItemId: "watermelon", qtyMin: 2, qtyMax: 4, patchType: "HERB" },
  snape_grass_seed: { harvestItemId: "snape_grass", qtyMin: 3, qtyMax: 5, patchType: "HERB" },
  papaya_seed: { harvestItemId: "papaya", qtyMin: 4, qtyMax: 7, patchType: "TREE" },
};

function sanitizePatches(v: any): FarmingPatchState[] {
  if (!Array.isArray(v)) return DEFAULT_PATCHES();
  const patches = v.slice(0, 16).filter(isRecord).map((patch: any) => {
    const seedId = strOrNull(patch.seedId);
    const crop = seedId ? SEED_HARVEST[seedId] : undefined;
    let stage = int(patch.stage, 0, 0, 3);
    // A growing patch whose seed this build cannot harvest (old bricked
    // patches, hand-edited ids) resets to empty instead of locking the
    // plot forever; a known seed re-derives its harvest item/qty bounds.
    if (stage > 0 && !crop) stage = 0;
    return {
      id: str(patch.id, "patch", 64),
      patchType: (["HERB", "ALLOTMENT", "TREE"].includes(patch.patchType) ? patch.patchType : "HERB") as FarmingPatchState["patchType"],
      seedId: stage > 0 ? seedId : null,
      stage,
      plantedTick: int(patch.plantedTick, 0, 0, MAX_AMOUNT),
      harvestItemId: stage > 0 && crop ? crop.harvestItemId : null,
      harvestQty: stage > 0 && crop
        ? int(patch.harvestQty, crop.qtyMin, crop.qtyMin, crop.qtyMax) : 0,
    };
  });
  return patches.length > 0 ? patches : DEFAULT_PATCHES();
}

function sanitizeHouse(v: any): HouseState {
  if (!isRecord(v) || !Array.isArray(v.rooms)) return DEFAULT_HOUSE();
  const roomTypes = ["GARDEN", "PARLOUR", "CHAPEL", "PORTAL_CHAMBER", "WORKSHOP", "MENAGERIE"];
  const rooms = v.rooms.slice(0, 9).filter(isRecord).map((room: any, i: number) => ({
    id: str(room.id, `room_${i}`, 64),
    type: (roomTypes.includes(room.type) ? room.type : "PARLOUR") as HouseRoomType,
    name: str(room.name, "Room", 48),
    gridX: int(room.gridX, 0, 0, 2),
    gridY: int(room.gridY, 0, 0, 2),
    furniture: Object.fromEntries(
      Object.entries(isRecord(room.furniture) ? room.furniture : {})
        .filter(([k, val]) => !DANGEROUS_KEYS.has(k) && typeof val === "string")
        .slice(0, 32)
        .map(([k, val]) => [k.slice(0, 64), (val as string).slice(0, 128)]),
    ),
  }));
  if (rooms.length === 0) return DEFAULT_HOUSE();
  return { hasHouse: v.hasHouse !== false, rooms, housedPets: stringList(v.housedPets, 64) };
}

function sanitizeRiddle(v: any): ActiveRiddle | null {
  if (!isRecord(v) || typeof v.itemId !== "string" || !isRecord(v.currentStep)) return null;
  const tier = ["EASY", "MEDIUM", "HARD", "MASTER"].includes(v.tier) ? v.tier : "EASY";
  const totalSteps = int(v.totalSteps, 2, 1, 20);
  const step = v.currentStep;
  return {
    itemId: v.itemId.slice(0, 128),
    tier,
    stepNumber: int(v.stepNumber, 1, 1, totalSteps),
    totalSteps,
    currentStep: {
      ...step,
      id: str(step.id, "riddle_step", 128),
      tier: ["EASY", "MEDIUM", "HARD", "MASTER"].includes(step.tier) ? step.tier : tier,
      type: ["RIDDLE", "COORDINATE", "ANAGRAM", "SEARCH"].includes(step.type) ? step.type : "RIDDLE",
      riddleText: typeof step.riddleText === "string" ? step.riddleText.slice(0, 500)
        : typeof step.clueText === "string" ? step.clueText.slice(0, 500) : "",
      targetZone: str(step.targetZone, "", 128),
      hint: typeof step.hint === "string" ? step.hint.slice(0, 500) : "",
      ...(Number.isFinite(step.targetX) ? { targetX: step.targetX } : {}),
      ...(Number.isFinite(step.targetY) ? { targetY: step.targetY } : {}),
      ...(typeof step.targetEntityId === "string" ? { targetEntityId: step.targetEntityId.slice(0, 128) } : {}),
    },
  };
}

export function sanitizeAppearance(v: any): PlayerAppearance {
  const validStyles = ["short", "long", "ponytail", "spiky", "bald"];
  return {
    hairStyle: (isRecord(v) && validStyles.includes(v.hairStyle)) ? v.hairStyle : "short",
    hairColor: (isRecord(v) && typeof v.hairColor === "string") ? v.hairColor.slice(0, 32) : "#4a3220",
    skinColor: (isRecord(v) && typeof v.skinColor === "string") ? v.skinColor.slice(0, 32) : "#e3b58f",
    outfitColor: (isRecord(v) && typeof v.outfitColor === "string") ? v.outfitColor.slice(0, 32) : "#a8382f",
    trimColor: (isRecord(v) && typeof v.trimColor === "string") ? v.trimColor.slice(0, 32) : "#e0c56a",
  };
}

export function createInitialState(): GameState {
  registerLootItems();
  const saved: any = loadSavedPlayerState();
  // An unknown zone id (renamed content, hand-edited save) lands in Brindle
  // with a corrected zoneId, not in a phantom zone that re-saves forever.
  const zoneId = typeof saved?.zoneId === "string" && saved.zoneId in ZONES
    ? saved.zoneId
    : saved ? "brindle_mainland" : "starter_isle";
  const zone = getZone(zoneId);

  // Initialize all skills
  const skills: Record<string, { xp: number; level: number }> = {};
  for (const s of SKILLS) {
    skills[s.id] = { xp: s.defaultXp, level: s.defaultLevel };
  }
  // Expanded skills (characterStats): old saves gain them at level 1,
  // existing progress is restored below like any other skill.
  for (const s of newSkillDefs()) {
    if (!skills[s.id]) skills[s.id] = { xp: 0, level: 1 };
  }

  // Restore skills if saved. A cut-off or half-written save can hold null or
  // text here; keep the default skill instead of crashing the whole game.
  // Level and XP are reconciled upward so neither can contradict the other.
  if (isRecord(saved?.skills)) {
    const savedSkills = { ...saved.skills };
    // Fold the orphaned "herbalism" key back into the live "herblore" id,
    // unless the canonical key is also present (it wins).
    if (isRecord(savedSkills.herbalism) && !isRecord(savedSkills.herblore)) {
      savedSkills.herblore = savedSkills.herbalism;
    }
    for (const [k, v] of Object.entries<any>(savedSkills)) {
      if (!skills[k] || !isRecord(v)) continue;
      const xp = num(v.xp, NaN, 0, 200_000_000);
      const level = num(v.level, NaN, 1, 99);
      if (!Number.isFinite(xp) && !Number.isFinite(level)) continue;
      const safeXp = Number.isFinite(xp) ? xp : getXpForLevel(Math.floor(level));
      const safeLevel = Math.max(
        Number.isFinite(level) ? Math.floor(level) : 1,
        getLevelForXp(safeXp),
      );
      skills[k] = { xp: safeXp, level: Math.min(99, safeLevel) };
    }
  }

  // Starter inventory. A saved pack must be a list of readable stacks;
  // anything else (a string indexed by position, say) is not a pack.
  const inv: (InventoryItem | null)[] = new Array(28).fill(null);
  if (Array.isArray(saved?.inventory)) {
    for (let i = 0; i < 28; i++) inv[i] = sanitizeItem(saved.inventory[i]);
  } else {
    inv[0] = { itemId: "bronze_axe", amount: 1 };
    inv[1] = { itemId: "tinderbox", amount: 1 };
    inv[2] = { itemId: "small_fishing_net", amount: 1 };
    inv[3] = { itemId: "bread", amount: 5 };
    inv[4] = { itemId: "coins", amount: 100 };
    inv[5] = { itemId: "bronze_pickaxe", amount: 1 };
    inv[6] = { itemId: "hammer", amount: 1 };
    inv[7] = { itemId: "bucket", amount: 1 };
    inv[8] = { itemId: "pot", amount: 1 };
  }

  const equipment: Partial<Record<EquipmentSlot, string>> = {};
  if (isRecord(saved?.equipment)) {
    for (const [slot, itemId] of Object.entries<any>(saved.equipment).slice(0, 32)) {
      if (!DANGEROUS_KEYS.has(slot) && typeof itemId === "string" && itemId !== "") {
        const normSlot = slot.slice(0, 32).toUpperCase();
        if (["HEAD","CAPE","AMULET","WEAPON","BODY","SHIELD","LEGS","GLOVES","BOOTS","RING","AMMO"].includes(normSlot)) {
          (equipment as Record<string, string>)[normSlot] = itemId.slice(0, 128);
        }
      }
    }
  }

  // Position: inside the zone and not inside a wall, or back at spawn.
  let tileX = int(saved?.tileX, zone.spawnTileX, 0, Math.max(0, zone.width - 1));
  let tileY = int(saved?.tileY, zone.spawnTileY, 0, Math.max(0, zone.height - 1));
  if (zone.blockedTiles.has(`${tileX},${tileY}`)) {
    tileX = zone.spawnTileX;
    tileY = zone.spawnTileY;
  }

  const slayerTask: SlayerTask | null = isRecord(saved?.slayerTask)
    && typeof saved.slayerTask.monsterType === "string"
    ? {
        monsterType: saved.slayerTask.monsterType.slice(0, 128),
        monsterName: str(saved.slayerTask.monsterName, "Monster", 64),
        countRemaining: int(saved.slayerTask.countRemaining, 0, 0, MAX_AMOUNT),
        totalCount: int(saved.slayerTask.totalCount, 0, 0, MAX_AMOUNT),
        xpReward: int(saved.slayerTask.xpReward, 0, 0, MAX_AMOUNT),
        pointsReward: int(saved.slayerTask.pointsReward, 0, 0, MAX_AMOUNT),
      }
    : null;

  const emberCave: EmberCaveState = isRecord(saved?.emberCave)
    ? {
        active: saved.emberCave.active === true,
        wave: int(saved.emberCave.wave, 0, 0, 999),
        totalWaves: int(saved.emberCave.totalWaves, 10, 1, 999),
        killsThisWave: int(saved.emberCave.killsThisWave, 0, 0, MAX_AMOUNT),
        totalKillsNeeded: int(saved.emberCave.totalKillsNeeded, 0, 0, MAX_AMOUNT),
        emberTokensEarned: int(saved.emberCave.emberTokensEarned, 0, 0, MAX_AMOUNT),
      }
    : { active: false, wave: 0, totalWaves: 10, killsThisWave: 0, totalKillsNeeded: 0, emberTokensEarned: 0 };

  const guild: GuildState | null = isRecord(saved?.guild)
    ? {
        name: str(saved.guild.name, "Guild", 48),
        bannerEmoji: str(saved.guild.bannerEmoji, "🛡️", 16),
        rank: str(saved.guild.rank, "Member", 48),
        memberCount: int(saved.guild.memberCount, 1, 0, MAX_AMOUNT),
        guildBank: Array.isArray(saved.guild.guildBank)
          ? saved.guild.guildBank.slice(0, 200).map(sanitizeItem).filter(Boolean) as InventoryItem[]
          : [],
      }
    : null;

  const marketOffers: GrandMarketOffer[] = Array.isArray(saved?.marketOffers)
    ? saved.marketOffers.slice(0, 100).filter(isRecord)
        .filter((o: any) => typeof o.itemId === "string")
        .map((o: any, i: number) => ({
          id: str(o.id, `offer_${i}`, 128),
          itemId: o.itemId.slice(0, 128),
          itemName: str(o.itemName, o.itemId, 80),
          pricePerItem: int(o.pricePerItem, 0, 0, MAX_AMOUNT),
          totalQty: int(o.totalQty, 0, 0, MAX_AMOUNT),
          fulfilledQty: int(o.fulfilledQty, 0, 0, MAX_AMOUNT),
          isBuyOffer: o.isBuyOffer === true,
          isCompleted: o.isCompleted === true,
          timestamp: int(o.timestamp, 0, 0, Number.MAX_SAFE_INTEGER),
        }))
    : [];

  const raidState: RaidState | null = isRecord(saved?.raidState)
    ? {
        active: saved.raidState.active === true,
        currentRoom: int(saved.raidState.currentRoom, 1, 1, 99),
        raidPoints: int(saved.raidState.raidPoints, 0, 0, MAX_AMOUNT),
        bossHp: int(saved.raidState.bossHp, 0, 0, MAX_AMOUNT),
        bossMaxHp: int(saved.raidState.bossMaxHp, 0, 0, MAX_AMOUNT),
        ulmPhase: int(saved.raidState.ulmPhase, 1, 1, 99),
        ulmLeftHandHp: int(saved.raidState.ulmLeftHandHp, 0, 0, MAX_AMOUNT),
        ulmRightHandHp: int(saved.raidState.ulmRightHandHp, 0, 0, MAX_AMOUNT),
        deaths: int(saved.raidState.deaths, 0, 0, MAX_AMOUNT),
        completed: saved.raidState.completed === true,
      }
    : null;

  const player: PlayerState = {
    name: str(saved?.name, "Adventurer", 32),
    appearance: sanitizeAppearance(saved?.appearance),
    tileX,
    tileY,
    hp: num(saved?.hp, 10, -MAX_AMOUNT, MAX_AMOUNT),
    maxHp: num(saved?.maxHp, 10, 1, 9999),
    prayer: num(saved?.prayer, 1, -MAX_AMOUNT, MAX_AMOUNT),
    maxPrayer: num(saved?.maxPrayer, 1, 0, 9999),
    specEnergy: num(saved?.specEnergy, 100, 0, 100),
    specActive: saved?.specActive === true,
    runEnergy: num(saved?.runEnergy, 100, 0, 100),
    skills,
    inventory: inv,
    equipment,
    bank: numericRecord(saved?.bank, 0, MAX_AMOUNT),
    combatStyle: (["ACCURATE", "AGGRESSIVE", "DEFENSIVE"].includes(saved?.combatStyle)
      ? saved.combatStyle : "ACCURATE") as CombatStyle,
    combatLevel: 3,
    class: str(saved?.class, "Wizard", 32),
    emoji: str(saved?.emoji, "🧙‍♂️", 16),
    tutorialStep: int(saved?.tutorialStep, 0, 0, 999),
    questPoints: int(saved?.questPoints, 0, 0, 9999),
    activePet: strOrNull(saved?.activePet),
    autocastSpell: strOrNull(saved?.autocastSpell),
    autoRetaliate: saved?.autoRetaliate !== false,
    combatBoost: null,
    frozenTicks: 0,
    activeSigils: stringList(saved?.activeSigils, 64),
    activeRiddle: sanitizeRiddle(saved?.activeRiddle),
    completedRiddles: numericRecord(saved?.completedRiddles, 0, MAX_AMOUNT, 64),
    levelUpEvent: null,
    farmingPatches: sanitizePatches(saved?.farmingPatches),
    slayerTask: slayerTask && slayerTask.countRemaining > 0 ? slayerTask : null,
    slayerPoints: int(saved?.slayerPoints, 0, 0, MAX_AMOUNT),
    emberCave,
    house: sanitizeHouse(saved?.house),
    raidState,
    rooftopTokens: int(saved?.rooftopTokens, 0, 0, MAX_AMOUNT),
    agilityLapCount: int(saved?.agilityLapCount, 0, 0, MAX_AMOUNT),
    inEmberwilds: false,
    emberwildsLevel: 0,
    isMarked: false,
    markedTicks: 0,
    treasureAlbum: saved?.treasureAlbum ?? {},
    battleHonours: isRecord(saved?.battleHonours)
      ? {
          completedTasks: stringList(saved.battleHonours.completedTasks, 500),
          kc: numericRecord(saved.battleHonours.kc, 0, MAX_AMOUNT),
        }
      : { completedTasks: [], kc: {} },
    guild,
    marketOffers,
    cryptState: isRecord(saved?.cryptState)
      ? {
          wardensDefeated: Object.fromEntries(
            Object.entries(isRecord(saved.cryptState.wardensDefeated) ? saved.cryptState.wardensDefeated : {})
              .filter(([k, v]) => !DANGEROUS_KEYS.has(k) && v === true)
              .slice(0, 200)
              .map(([k]) => [k.slice(0, 128), true]),
          ),
          chestsLooted: int(saved.cryptState.chestsLooted, 0, 0, MAX_AMOUNT),
        }
      : { wardensDefeated: {}, chestsLooted: 0 },
    thornsRaidState: isRecord(saved?.thornsRaidState)
      ? {
          active: saved.thornsRaidState.active === true,
          currentRoom: int(saved.thornsRaidState.currentRoom, 0, 0, 99),
          verzaPhase: int(saved.thornsRaidState.verzaPhase, 0, 0, 99),
          raidPoints: int(saved.thornsRaidState.raidPoints, 0, 0, MAX_AMOUNT),
          deaths: int(saved.thornsRaidState.deaths, 0, 0, MAX_AMOUNT),
          completed: saved.thornsRaidState.completed === true,
        }
      : null,
    storyQuests: saved?.storyQuests ?? {},
    factionRep: saved?.factionRep ?? {},
    titles: saved?.titles ?? [],
    activeTitle: saved?.activeTitle ?? null,
    codexUnlocked: saved?.codexUnlocked ?? [],
    defeatedBosses: saved?.defeatedBosses ?? [],
    displayedTrophy: saved?.displayedTrophy ?? null,
    deepening: saved?.deepening ?? defaultDeepening(),
    sigilArts: saved?.sigilArts ?? defaultSigilArts(),
    oathModes: saved?.oathModes,
    ledgers: saved?.ledgers ?? defaultLedgerState(),
    dimming: saved?.dimming ?? defaultDimmingState(),
    hearth: saved?.hearth ?? defaultHearthState(),
    offering: saved?.offering ?? defaultOfferingState(),
    bounties: saved?.bounties ?? {},
    storyTrackedQuestId: saved?.storyTrackedQuestId ?? null,
    dailyBlessingOn: saved?.dailyBlessingOn ?? undefined,
    dailyOathStreak: saved?.dailyOathStreak ?? 0,
    dailyOathBestStreak: saved?.dailyOathBestStreak ?? 0,
    dailyOathTotalClaims: saved?.dailyOathTotalClaims ?? 0,
    dailyOathObjectiveOn: saved?.dailyOathObjectiveOn ?? undefined,
    dailyOathObjectiveProgress: saved?.dailyOathObjectiveProgress ?? 0,
    dailyOathObjectiveClaimedOn: saved?.dailyOathObjectiveClaimedOn ?? undefined,
    dailyOathTalkedTo: saved?.dailyOathTalkedTo ?? [],
    dailyOathObjectiveId: saved?.dailyOathObjectiveId ?? undefined,
    townErrandsDone: saved?.townErrandsDone ?? {},
    clockOffsetTicks: saved?.clockOffsetTicks ?? 0,
    storyToast: null,
    gravestone: saved?.gravestone ?? null,
    // Old saves have no lantern field: past the Guide (or off Starter
    // Isle) means the lesson already happened; a step-0 hero still
    // gets taught by the Guide like a fresh one.
    lantern: sanitizeLantern(saved?.lantern,
      !!saved && ((saved.tutorialStep ?? 0) > 0 || zoneId !== "starter_isle")),
    // Old saves have no sideways field: same lesson fallback as the
    // lantern, with no shrines lit and Brindle as the wake point.
    sideways: sanitizeSideways(saved?.sideways,
      !!saved && ((saved.tutorialStep ?? 0) > 0 || zoneId !== "starter_isle")),
    equipmentAffixes: saved?.equipmentAffixes ?? {},
    oathFlaskCharges: saved?.oathFlaskCharges,
    difficulty: saved?.difficulty,
  };
  ensureStoryState(player);
  // A hero saved (or hand-edited) into the Gloom inside a boss arena
  // loads stepped back: arenas never hold a second layer.
  if (player.sideways?.inGloom && isBossArenaZone(zoneId)) {
    player.sideways.inGloom = false;
    player.sideways.gloomTicks = 0;
  }

  recalcCombatLevel(player);
  // Old saves could hold more HP or prayer than the skill level allows, and
  // a hero saved at 0 HP would load already dead. Death respawns at full,
  // so a non-positive value is corruption, not a state to preserve.
  player.hp = player.oathModes?.status === "fallen" ? 0 : player.hp > 0 ? Math.min(player.hp, player.maxHp) : player.maxHp;
  player.prayer = Math.max(0, Math.min(player.prayer, player.maxPrayer));

  const state: GameState = {
    zoneId,
    zone,
    player,
    entities: spawnEntities(zone, player.oathModes?.cycle ?? 0),
    groundItems: [],
    hitMarkers: [],
    dangerTiles: [],
    chatLogs: [
      { id: chatIdCounter++, message: "⚔️ Welcome to Eldmere: The Ninth Oath!", color: "#FFD700" },
      ...(saveLoadStatus === "corrupt"
        ? [{ id: chatIdCounter++, message: "⚠️ Your saved hero could not be read, so a fresh hero has started. The unreadable save was kept aside: Settings → Save can export it, or restore the last backup.", color: "#FF9800" }]
        : saveLoadStatus === "future-version"
          ? [{ id: chatIdCounter++, message: "⚠️ Your saved hero was written by a newer version of Eldmere. It has NOT been overwritten; update the game to keep playing that hero. Progress in this session will not be saved.", color: "#FF9800" }]
          : [{ id: chatIdCounter++, message: "💾 Auto-save active: Progress saves to local state.", color: "#4CAF50" }]),
    ],
    path: [],
    combatTargetId: null,
    skillingTargetId: null,
    tick: 0,
    lastAttackedTick: -99,
    npcAttackTick: 0,
    isMoving: false,
  };
  // Reloading mid-Gloom restores the layer: variants, tint and
  // pressure all resume from the saved sideways state.
  if (state.player.sideways?.inGloom) applyGloomVariants(state);
  applyExpeditionScaling(state);
  noteLedgerVisit(state, zoneId);
  return state;
}

export function spawnEntities(zone: ZoneDefinition, cycle = 0): WorldEntity[] {
  const entities = zone.entities.map(s => {
    const isCombat = !!s.isCombatNpc;
    const isRes = !!s.isResource;
    const isObj = !!s.isInteractiveObject;
    const isNpcOnly = !!s.isNpc && !isCombat;
    const rawConf = COMBAT_NPCS[s.entityType];
    const combatConf = rawConf ? scaleEnemyStats(rawConf, cycle) : rawConf;
    const tunedHp = combatConf?.hp ?? (s.entityType === "poh_dummy" ? 120 : 1);
    const tunedMaxHit = combatConf?.maxHit ?? 1;

    return {
      id: s.id,
      name: s.name,
      emoji: s.emoji,
      tileX: s.tileX,
      tileY: s.tileY,
      type: s.entityType,
      examineText: s.examineText,
      combatLevel: combatConf?.combatLevel ?? s.combatLevel ?? 0,
      currentHp: tunedHp,
      maxHp: tunedHp,
      attackSpeed: combatConf?.attackSpeed ?? 4,
      maxHit: tunedMaxHit,
      attackLevel: combatConf?.attackLevel ?? 1,
      strengthLevel: combatConf?.strengthLevel ?? 1,
      defenceLevel: combatConf?.defenceLevel ?? 1,
      npcId: s.entityType in COMBAT_NPCS ? s.entityType : undefined,
      aggressive: combatConf?.aggressive ?? false,
      aggroRange: combatConf?.aggroRange ?? 3,
      wanderRange: s.wanderRadius ?? 0,
      respawnTicks: combatConf?.respawnTicks ?? 20,
      spawnTileX: s.tileX,
      spawnTileY: s.tileY,
      isDead: false,
      deadTicks: 0,
      isResource: isRes,
      isCombatNpc: isCombat,
      isInteractiveObject: isObj,
      isNpc: isNpcOnly,
      isBlocked: s.isBlocked ?? false,
      depleted: false,
      depletedTicks: 0,
      attackStyle: combatConf?.attackStyle ?? "MELEE",
      attackRange: combatConf?.attackRange,
      defBonus: combatConf?.defBonus ?? 0,
      rangedDefBonus: combatConf?.rangedDefBonus ?? combatConf?.defBonus ?? 0,
      magicDefBonus: combatConf?.magicDefBonus ?? combatConf?.defBonus ?? 0,
      chatterLines: s.chatterLines ?? [],
      isBoss: combatConf?.isBoss ?? false,
      frozenTicks: 0,
    };
  });
  // Lantern Shrine (shrines.ts): one interactive shrine per zone except
  // the expedition arenas, appended here so zones.ts stays authored
  // content and the shrine roster has a single source of truth.
  const shrine = shrineInZone(zone.id);
  if (shrine) {
    entities.push({
      id: shrine.id, name: shrine.name, emoji: "🏮",
      tileX: shrine.x, tileY: shrine.y, type: "lantern_shrine",
      examineText: shrine.lore,
      combatLevel: 0, currentHp: 1, maxHp: 1, attackSpeed: 4, maxHit: 0,
      attackLevel: 1, strengthLevel: 1, defenceLevel: 1,
      aggressive: false, aggroRange: 0, wanderRange: 0, respawnTicks: 0,
      spawnTileX: shrine.x, spawnTileY: shrine.y,
      isDead: false, deadTicks: 0, isResource: false, isCombatNpc: false,
      isInteractiveObject: true, isNpc: false, isBlocked: true,
      depleted: false, depletedTicks: 0, chatterLines: [], frozenTicks: 0,
      npcId: undefined, attackStyle: undefined, attackRange: undefined,
      defBonus: 0, rangedDefBonus: 0, magicDefBonus: 0, isBoss: false,
    });
  }
  return entities;
}

export function isBlocked(state: GameState, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= state.zone.width || ty >= state.zone.height) return true;
  const key = `${tx},${ty}`;
  if (state.zone.blockedTiles.has(key)) return true;
  // Unrevealed gloom gates seal the lantern secret alcoves. Once a
  // placed lantern reveals a path it stays open (lantern.ts), so this
  // can never re-seal under a hero standing in the alcove.
  if (gloomGateAt(state.player.lantern, state.zoneId, tx, ty)) return true;
  // Shadow stones bear weight only in the Gloom (sideways.ts): they
  // seal each open zone's gloom secret in the waking world.
  if (!state.player.sideways?.inGloom && shadowStoneAt(state.zoneId, tx, ty)) return true;
  for (const e of state.entities) {
    if (e.isBlocked && !e.depleted && !e.isDead && e.tileX === tx && e.tileY === ty) return true;
  }
  return false;
}

export function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

// A* pathfinding
export function findPath(state: GameState, sx: number, sy: number, gx: number, gy: number): { x: number; y: number }[] {
  if (sx === gx && sy === gy) return [];
  // A creature/object goal tile is blocked by its occupant: path to the
  // nearest reachable tile beside it instead of returning no path (the
  // hero stepped off a telegraph and could never walk back into melee).
  if (isBlocked(state, gx, gy)) {
    const around = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
      .map(([dx, dy]) => ({ x: gx + dx, y: gy + dy }))
      .filter(t => !isBlocked(state, t.x, t.y))
      .sort((a, b) => dist(sx, sy, a.x, a.y) - dist(sx, sy, b.x, b.y));
    for (const t of around) {
      if (sx === t.x && sy === t.y) return [];
      const path = findPath(state, sx, sy, t.x, t.y);
      if (path.length > 0) return path;
    }
    return [];
  }
  // Tutorial safety: before the combat lesson (step 6) the Giant rat is
  // aggressive (aggro 3) and sits beside the west smithy route. A goal
  // walk that brushes its pit used to end in a fight the new hero never
  // chose, so pathing keeps out of aggro range unless the goal itself is
  // in there (the Combat Instructor stands next to the pit).
  const tutorialRats = state.zoneId === "starter_isle" && (state.player.tutorialStep ?? 0) < 6
    ? state.entities.filter(e => e.type === "giant_rat" && !e.isDead
        && dist(gx, gy, e.tileX, e.tileY) > 3)
    : [];
  const startKey = `${sx},${sy}`;
  const openSet = new Set<string>([startKey]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();
  gScore.set(startKey, 0);

  const fScore = new Map<string, number>();
  fScore.set(startKey, dist(sx, sy, gx, gy));

  let iterations = 0;
  while (openSet.size > 0 && iterations < 500) {
    iterations++;
    let currentKey = "";
    let lowestF = Infinity;
    for (const k of openSet) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) { lowestF = f; currentKey = k; }
    }
    const [cx, cy] = currentKey.split(",").map(Number);
    if (cx === gx && cy === gy) {
      // Reconstruct
      const path: { x: number; y: number }[] = [];
      let curr = currentKey;
      while (cameFrom.has(curr)) {
        const [px, py] = curr.split(",").map(Number);
        path.unshift({ x: px, y: py });
        curr = cameFrom.get(curr)!;
      }
      return path;
    }

    openSet.delete(currentKey);

    const neighbors = [
      { x: cx + 1, y: cy }, { x: cx - 1, y: cy },
      { x: cx, y: cy + 1 }, { x: cx, y: cy - 1 },
      { x: cx + 1, y: cy + 1 }, { x: cx - 1, y: cy - 1 },
      { x: cx + 1, y: cy - 1 }, { x: cx - 1, y: cy + 1 },
    ];

    for (const n of neighbors) {
      if (tutorialRats.some(r => dist(n.x, n.y, r.tileX, r.tileY) <= 3)) continue;
      if (n.x !== gx || n.y !== gy) {
        if (isBlocked(state, n.x, n.y)) continue;
        // No diagonal corner-cutting through walls.
        if (n.x !== cx && n.y !== cy
            && (isBlocked(state, n.x, cy) || isBlocked(state, cx, n.y))) continue;
      }
      // No diagonal corner-cutting between two blocked orthogonal tiles
      // (door frames, prop+wall corners): the sprite would clip through.
      if (n.x !== cx && n.y !== cy &&
          isBlocked(state, n.x, cy) && isBlocked(state, cx, n.y)) continue;
      const nKey = `${n.x},${n.y}`;
      const isDiag = n.x !== cx && n.y !== cy;
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + (isDiag ? 1.4 : 1.0);

      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, currentKey);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + dist(n.x, n.y, gx, gy));
        openSet.add(nKey);
      }
    }
  }

  // Unreachable (or search budget spent): no path. The old straight-line
  // fallback walked the hero through walls and out of the zone.
  return [];
}

/**
 * Path that ends BESIDE a goal tile, never on it. NPCs are not blocked
 * tiles, so a plain findPath to a quest giver parks the hero on the
 * NPC's own tile (hiding them, and Walk then looks like a no-op).
 * Already beside/on the goal: empty path, so the caller can act at once.
 * Falls back to a plain path to the goal when no beside tile is reachable.
 */
export function findPathBeside(
  state: GameState, sx: number, sy: number, gx: number, gy: number,
): { x: number; y: number }[] {
  if (dist(sx, sy, gx, gy) <= 1) return [];
  const around = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
    .map(([dx, dy]) => ({ x: gx + dx, y: gy + dy }))
    .filter(t => !isBlocked(state, t.x, t.y))
    .sort((a, b) => dist(sx, sy, a.x, a.y) - dist(sx, sy, b.x, b.y));
  let best: { x: number; y: number }[] | null = null;
  for (const t of around) {
    const path = findPath(state, sx, sy, t.x, t.y);
    if (path.length > 0 && (!best || path.length < best.length)) best = path;
    if (best && best.length <= dist(sx, sy, gx, gy)) break;
  }
  return best ?? findPath(state, sx, sy, gx, gy);
}

/**
 * The Starter Isle objective the banner points at, as an entity id.
 * Mirrors the Hud banner's sub-targets (raw shrimp -> range, copper ->
 * tin -> furnace) so "Walk to Goal", the GOAL marker and the canvas
 * arrival action can never disagree about where the hero is headed.
 * Null off the island or once the ferry step is done.
 */
export function tutorialObjectiveEntityId(state: GameState): string | null {
  if (state.zoneId !== "starter_isle") return null;
  const player = state.player;
  const step = player.tutorialStep ?? 0;
  if (step === 0) return "tut_guide";
  if (step === 1) return "tut_tree_1";
  if (step === 2) {
    return countItem(player, "raw_shrimp") > 0 || countItem(player, "raw_anchovies") > 0
      ? "tut_cooking_range" : "tut_fish_spot";
  }
  if (step === 3) {
    const hasCopper = countItem(player, "copper_ore") > 0;
    const hasTin = countItem(player, "tin_ore") > 0;
    if (hasCopper && hasTin) return "tut_furnace";
    return hasCopper ? "tut_tin_rock" : "tut_copper_rock";
  }
  if (step === 4) return "tut_anvil";
  if (step === 5) return "tut_combat";
  if (step === 6) return "tut_rat_1";
  if (step === 7) return "tut_dock";
  return null;
}

export function tutorialObjectiveTarget(state: GameState): WorldEntity | null {
  const id = tutorialObjectiveEntityId(state);
  if (!id) return null;
  return state.entities.find(e => e.id === id && !e.isDead) ?? null;
}

/**
 * The entity a goal-walk arrival should act on: the objective itself, or
 * a live same-type stand-in when the objective node is depleted (the
 * marked tree can fall before it drops logs; the next tree still counts).
 */
export function tutorialObjectiveActTarget(state: GameState): WorldEntity | null {
  const objective = tutorialObjectiveTarget(state);
  if (!objective) return null;
  if (!objective.depleted) return objective;
  return state.entities.find(e => e.type === objective.type && !e.depleted && !e.isDead)
    ?? objective;
}

export function recalcCombatLevel(player: PlayerState) {
  const atk = getSkillLevel(player, "attack");
  const str = getSkillLevel(player, "strength");
  const def = getSkillLevel(player, "defence");
  const hp = getSkillLevel(player, "hitpoints");
  const pray = getSkillLevel(player, "prayer");
  const rng = getSkillLevel(player, "ranged");
  const mag = getSkillLevel(player, "magic");

  const base = 0.25 * (def + hp + Math.floor(pray / 2));
  const melee = 0.325 * (atk + str);
  const ranged = 0.325 * (Math.floor(rng * 1.5));
  const magic = 0.325 * (Math.floor(mag * 1.5));

  player.combatLevel = Math.max(3, Math.floor(base + Math.max(melee, ranged, magic)));
  player.maxHp = hp;
  player.maxPrayer = pray;
}

export function getSkillLevel(player: PlayerState, skill: string): number {
  return player.skills[skill.toLowerCase()]?.level ?? 1;
}

/** Granted XP for a base amount: difficulty XP x Lore bonus (capped
 *  25%). One formula for addXp and every printed preview/chat line,
 *  so printed XP is granted XP (B13). */
export function xpGrantFor(player: PlayerState, xp: number): number {
  if (!Number.isFinite(xp) || xp <= 0) return 0;
  const bonus = frac(playerDerivedStats(player).xpBonus) ?? 0;
  return xp * difficultyFor(player.difficulty).xp * (1 + Math.min(0.25, bonus));
}
/** Print a granted XP amount without float noise (56.25, not 56.2500001). */
export function formatXpGrant(granted: number): string {
  return String(Math.round(granted * 100) / 100);
}

export function addXp(player: PlayerState, skillName: string, xp: number): number {
  // A NaN/negative grant must never corrupt a save or de-level a skill.
  if (!Number.isFinite(xp) || xp <= 0) return 0;
  const sk = skillName.toLowerCase();
  // Roster skills only (24 + 3 oath). Grants to unlisted companion names
  // (persuasion/survival/enchanting) used to create phantom skills that
  // showed in totals, then vanished on reload because load restores the
  // roster only. Promoting them is a content-count decision, not a grant.
  if (!SKILLS.some(s => s.id === sk) && !NEW_SKILLS.some(s => s.id === sk)) return 0;
  if (!player.skills[sk]) player.skills[sk] = { xp: 0, level: 1 };
  if (!Number.isFinite(player.skills[sk].xp)) player.skills[sk].xp = 0;
  if (!Number.isFinite(player.skills[sk].level)) player.skills[sk].level = 1;
  const oldLevel = player.skills[sk].level;
  // Lore's displayed XP bonus (characterStats xpBonus, capped 25%) is real:
  // it applies to every grant, including Lore's own (xpGrantFor).
  const granted = xpGrantFor(player, xp);
  player.skills[sk].xp += granted;
  const newLevel = getLevelForXp(player.skills[sk].xp);
  if (newLevel > oldLevel) {
    player.skills[sk].level = newLevel;
    recalcCombatLevel(player);
    const def = SKILLS.find(s => s.id === sk) ?? NEW_SKILLS.find(s => s.id === sk);
    player.levelUpEvent = {
      skillName: def?.name ?? skillName,
      oldLevel,
      newLevel,
      emoji: def?.iconEmoji ?? "✨",
      announced: false,
    };
    soundEngine.playLevelUpJingle();
  }
  return granted;
}

export function getEquipmentBonus(player: PlayerState, bonusKey: keyof typeof ITEMS["bronze_dagger"]): number {
  let total = 0;
  for (const itemId of Object.values(player.equipment)) {
    if (!itemId) continue;
    const def = getItem(itemId);
    const val = (def as any)[bonusKey];
    if (typeof val === "number") total += val;
  }
  // Rolled affix mods on worn gear (loot.ts instances).
  for (const affix of Object.values(player.equipmentAffixes ?? {})) {
    const mod = affix?.mods?.[bonusKey as string];
    if (typeof mod === "number") total += mod;
  }
  return total;
}

export function getWeaponDef(player: PlayerState) {
  const weaponId = player.equipment.WEAPON;
  return weaponId ? getItem(weaponId) : null;
}

const validAmount = (amount: number): boolean =>
  Number.isFinite(amount) && Number.isInteger(amount) && amount > 0;

export function addToInventory(player: PlayerState, itemId: string, amount = 1): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  amount = Math.floor(amount);
  const def = getItem(itemId);
  if (def.isStackable) {
    const existing = player.inventory.find(s => s && s.itemId === itemId && !(s as any).affix);
    if (existing) {
      existing.amount += amount;
      return true;
    }
    const emptyIdx = player.inventory.findIndex(s => s === null);
    if (emptyIdx === -1) return false;
    player.inventory[emptyIdx] = { itemId, amount };
    return true;
  }
  // Non-stackables take one slot each. All-or-nothing, so a reward of
  // 15 sharks cannot land as one slot of 15 that eating deletes whole.
  const empty = player.inventory.filter(s => s === null).length;
  if (empty < amount) return false;
  let left = amount;
  for (let i = 0; i < player.inventory.length && left > 0; i++) {
    if (player.inventory[i] === null) { player.inventory[i] = { itemId, amount: 1 }; left--; }
  }
  return true;
}

export function removeFromInventory(player: PlayerState, itemId: string, amount = 1): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  amount = Math.floor(amount);
  // Pre-count across every slot: a failed removal must remove nothing
  // (callers charge/refund based on this boolean).
  if (countItem(player, itemId) < amount) return false;
  // Plain copies are consumed before affixed instances so ingredient /
  // sale removal never silently eats a one-of-a-kind affixed item.
  let remaining = amount;
  const order = player.inventory
    .map((slot, i) => ({ slot, i }))
    .filter(({ slot }) => slot?.itemId === itemId)
    .sort((a, b) => Number(!!(a.slot as any).affix) - Number(!!(b.slot as any).affix));
  for (const { slot, i } of order) {
    if (remaining <= 0) break;
    const take = Math.min(slot!.amount, remaining);
    slot!.amount -= take;
    remaining -= take;
    if (slot!.amount <= 0) player.inventory[i] = null;
  }
  return remaining === 0;
}

export function countItem(player: PlayerState, itemId: string): number {
  let count = 0;
  for (const s of player.inventory) {
    if (s && s.itemId === itemId) count += s.amount;
  }
  return count;
}

export function swapInventorySlots(state: GameState, a: number, b: number) {
  const p = state.player;
  if (a < 0 || b < 0 || a >= p.inventory.length || b >= p.inventory.length) return;
  const temp = p.inventory[a];
  p.inventory[a] = p.inventory[b];
  p.inventory[b] = temp;
}

export function addChat(state: GameState, message: string, color = "#FFF") {
  state.chatLogs.push({ id: chatIdCounter++, message, color });
  if (state.chatLogs.length > 50) state.chatLogs.shift();
}

// ---- Lantern Oath actions (rules and data in lantern.ts) -----------------

export function ensureLantern(player: PlayerState): LanternState {
  if (!player.lantern) {
    player.lantern = sanitizeLantern(undefined, (player.tutorialStep ?? 0) > 0);
  }
  return player.lantern;
}

/** Record a lantern relight/place for the canvas reveal sparkle. */
export function markLanternReveal(state: GameState, x: number, y: number): void {
  state.lanternReveal = { zoneId: state.zoneId, x, y, startedMs: Date.now() };
}

/** The Guide kindles the oath lantern. Idempotent; true only first time. */
export function teachLantern(state: GameState): boolean {
  const lantern = ensureLantern(state.player);
  if (lantern.taught) return false;
  lantern.taught = true;
  lantern.lit = true;
  unlockCodex(state, ["codex_lantern_oath"]);
  addChat(state, "🏮 The Guide kindles your oath lantern. It lights the dark around you — tap Lantern in the Oaths tab (or the quick belt) to douse or relight it.", "#FFD98A");
  addChat(state, `🏮 You can also set down up to ${MAX_PLACED} lanterns. A placed lantern reveals gloom-hidden paths nearby — try the dark grove north-west of here.`, "#FFD98A");
  teachSideways(state);
  addChat(state, `🏮 Lantern shrines (${LANTERN_SHRINES.length} across Eldmere) wake to a lit lantern: relight one to rest there, travel shrine to shrine, and wake there after death. The first stands by the altar north-east of here.`, "#FFD98A");
  soundEngine.playLanternStinger("relight");
  markLanternReveal(state, state.player.tileX, state.player.tileY);
  return true;
}

export function toggleLantern(state: GameState): boolean {
  const lantern = ensureLantern(state.player);
  if (!lantern.taught) {
    addChat(state, "🏮 You have no lit lantern yet. Speak to the Starter Isle Guide.", "#FF9800");
    return false;
  }
  if (lantern.lit && state.player.sideways?.inGloom) {
    addChat(state, "🌑 Your lit lantern is your anchor in the Gloom — step back before you douse it.", "#CE93D8");
    return false;
  }
  lantern.lit = !lantern.lit;
  if (lantern.lit) {
    soundEngine.playLanternStinger("relight");
    markLanternReveal(state, state.player.tileX, state.player.tileY);
  }
  addChat(state, lantern.lit
    ? "🏮 You relight your oath lantern."
    : "🏮 You douse your oath lantern. The dark closes in.", "#FFD98A");
  return true;
}

/**
 * Set a lantern down on the hero's tile. Reveals any gloom-hidden path
 * whose gate is within PLACED_RADIUS, permanently.
 */
export function placeLantern(state: GameState): boolean {
  if (state.player.sideways?.inGloom) {
    addChat(state, "🌑 Placed lanterns belong to the waking world. Step back to set one down.", "#CE93D8");
    return false;
  }
  const lantern = ensureLantern(state.player);
  const { tileX, tileY } = state.player;
  if (!lantern.taught) {
    addChat(state, "🏮 You have no lantern to place yet. Speak to the Starter Isle Guide.", "#FF9800");
    return false;
  }
  if (lantern.placed.some(p => p.zoneId === state.zoneId && p.x === tileX && p.y === tileY)) {
    addChat(state, "🏮 A lantern already burns on this tile.", "#FF9800");
    return false;
  }
  if (lantern.placed.length >= MAX_PLACED) {
    addChat(state, `🏮 All ${MAX_PLACED} of your lanterns are placed. Stand beside one and tap Lantern to pick it back up.`, "#FF9800");
    return false;
  }
  lantern.placed.push({ zoneId: state.zoneId, x: tileX, y: tileY });
  soundEngine.playLanternStinger("place");
  markLanternReveal(state, tileX, tileY);
  noteLedger(state, "place_lantern");
  addChat(state, `🏮 You set a lantern down (${lantern.placed.length}/${MAX_PLACED} placed). It lights ${PLACED_RADIUS} tiles around it.`, "#FFD98A");
  for (const secret of secretsRevealedBy(lantern, state.zoneId, tileX, tileY)) {
    lantern.revealed.push(secret.id);
    addChat(state, `✨ The placed light burns the gloom away: a hidden path to ${secret.name} stands open.`, "#00E5FF");
  }
  return true;
}

/** Pick back up the nearest placed lantern within 2 tiles, same zone. */
export function retrieveLantern(state: GameState): boolean {
  if (state.player.sideways?.inGloom) {
    addChat(state, "🌑 Your placed lanterns wait in the waking world. Step back to pick one up.", "#CE93D8");
    return false;
  }
  const lantern = ensureLantern(state.player);
  const { tileX, tileY } = state.player;
  let best = -1; let bestDist = Infinity;
  lantern.placed.forEach((p, i) => {
    if (p.zoneId !== state.zoneId) return;
    const d = tileDist(tileX, tileY, p.x, p.y);
    if (d <= 2 && d < bestDist) { best = i; bestDist = d; }
  });
  if (best < 0) {
    const elsewhere = lantern.placed.length;
    addChat(state, elsewhere > 0
      ? `🏮 No placed lantern within reach here (${elsewhere} placed elsewhere). Stand beside one to pick it up.`
      : "🏮 You have no lantern placed. Tap Place to set one down.", "#FF9800");
    return false;
  }
  lantern.placed.splice(best, 1);
  addChat(state, `🏮 You pick the lantern back up (${lantern.placed.length}/${MAX_PLACED} placed). Revealed paths stay open.`, "#FFD98A");
  return true;
}

/**
 * Claim any lantern secret the hero is standing on. Called every tick;
 * a full bag (no room for the coins) leaves the secret unclaimed.
 */
export function claimLanternSecrets(state: GameState): boolean {
  const lantern = state.player.lantern;
  if (!lantern?.taught) return false;
  let claimedAny = false;
  for (const secret of LANTERN_SECRETS) {
    if (secret.zoneId !== state.zoneId || lantern.claimed.includes(secret.id)) continue;
    if (state.player.tileX !== secret.x || state.player.tileY !== secret.y) continue;
    if (!addToInventory(state.player, "coins", secret.coins)) {
      addChat(state, `🏮 ${secret.name} holds ${secret.coins} coins, but your bag is full. Make room and step back in.`, "#FF9800");
      continue;
    }
    lantern.claimed.push(secret.id);
    const grantedXp = addXp(state.player, "oathkeeping", secret.xp);
    unlockCodex(state, ["codex_lantern_oath"]);
    addChat(state, `🏮 ${secret.lore} (+${secret.coins} coins, +${formatXpGrant(grantedXp)} Oathkeeping XP; ${lantern.claimed.length}/${LANTERN_SECRETS.length} lantern-gate secrets found)`, "#FFD98A");
    claimedAny = true;
  }
  return claimedAny;
}


// ---- Step Sideways / Gloom Realm actions (rules and data in sideways.ts) --

export function ensureSideways(player: PlayerState): SidewaysState {
  if (!player.sideways) {
    player.sideways = sanitizeSideways(undefined,
      !!player.lantern?.taught || (player.tutorialStep ?? 0) > 0);
  }
  return player.sideways;
}

/** The Guide teaches the step. Idempotent; true only the first time. */
export function teachSideways(state: GameState): boolean {
  const sideways = ensureSideways(state.player);
  if (sideways.taught) return false;
  sideways.taught = true;
  unlockCodex(state, ["codex_lantern_oath"]);
  addChat(state, "🌑 The Guide raises the lantern sideways: \"With it lit, tap Step Sideways (or press G) and the world drains into the Gloom — same stones, stronger and richer creatures, secrets behind shadow stones.\"", "#CE93D8");
  addChat(state, `🌑 "Stay too long and a Hollow Echo hunts you: warning at ${ECHO_WARN_TICKS} ticks (~90s), first Echo at ${ECHO_FIRST_TICKS} ticks (2.5 min), then every ${ECHO_INTERVAL_TICKS} ticks (~60s); safe zones (Starter Isle, Brindle, cottage, guild, farming) never raise pressure. Stepping back is always safe. Boss arenas refuse the step."`, "#CE93D8");
  return true;
}

interface GloomOrig {
  name: string; maxHp: number; maxHit: number; combatLevel: number;
  aggressive: boolean; aggroRange: number;
}

/**
 * Turn the zone's non-boss combat creatures into gloom variants
 * (+50% HP, +25% max hit, +5 combat level, notice you from 3 tiles).
 * HP ratio is preserved; originals ride on the entity (runtime only,
 * entities are never saved) so stepping back restores them exactly.
 * Bosses and practice dummies never change.
 */
export function applyGloomVariants(state: GameState): void {
  for (const e of state.entities) {
    if (!e.isCombatNpc || e.isBoss || e.type === "practice_dummy") continue;
    if ((e as any).gloomVariant || (e as any).hollowEchoTier) continue;
    (e as any).gloomOrig = {
      name: e.name, maxHp: e.maxHp, maxHit: e.maxHit,
      combatLevel: e.combatLevel, aggressive: e.aggressive, aggroRange: e.aggroRange,
    } satisfies GloomOrig;
    (e as any).gloomVariant = true;
    const ratio = e.maxHp > 0 ? e.currentHp / e.maxHp : 1;
    e.name = `Gloom ${e.name}`;
    e.maxHp = Math.ceil(e.maxHp * GLOOM_HP_MULT);
    e.currentHp = e.isDead ? 0 : Math.max(1, Math.ceil(ratio * e.maxHp));
    e.maxHit = e.maxHit > 0
      ? Math.max(e.maxHit + 1, Math.ceil(e.maxHit * GLOOM_MAXHIT_MULT)) : 0;
    e.combatLevel += GLOOM_LEVEL_BONUS;
    e.aggressive = true;
    e.aggroRange = Math.max(e.aggroRange, GLOOM_AGGRO_RANGE);
  }
}

/** Undo applyGloomVariants exactly (HP ratio preserved). */
export function restoreGloomVariants(state: GameState): void {
  for (const e of state.entities) {
    const orig = (e as any).gloomOrig as GloomOrig | undefined;
    if (!orig) continue;
    const ratio = e.maxHp > 0 ? e.currentHp / e.maxHp : 1;
    e.name = orig.name;
    e.maxHp = orig.maxHp;
    e.currentHp = e.isDead ? 0 : Math.max(1, Math.min(orig.maxHp, Math.ceil(ratio * orig.maxHp)));
    e.maxHit = orig.maxHit;
    e.combatLevel = orig.combatLevel;
    e.aggressive = orig.aggressive;
    e.aggroRange = orig.aggroRange;
    delete (e as any).gloomOrig;
    delete (e as any).gloomVariant;
  }
}

/** Hollow Echoes alive in the zone right now. */
export function hollowEchoesAlive(state: GameState): WorldEntity[] {
  return state.entities.filter(e => (e as any).hollowEchoTier && !e.isDead);
}

function removeHollowEchoes(state: GameState): void {
  state.entities = state.entities.filter(e => !(e as any).hollowEchoTier);
}

/**
 * Leave the Gloom without moving zones: variants restore, Echoes
 * cannot follow, targets/path clear. If the hero stands on shadow
 * stones or inside a sealed pocket, the lantern sets them down on
 * the pocket's solid-ground exit — stepping back can never strand.
 */
function exitGloom(state: GameState, nudgeToSolidGround: boolean): void {
  const sideways = ensureSideways(state.player);
  if (!sideways.inGloom) return;
  sideways.inGloom = false;
  restoreGloomVariants(state);
  removeHollowEchoes(state);
  state.path = [];
  state.combatTargetId = null;
  state.skillingTargetId = null;
  if (nudgeToSolidGround) {
    const { tileX, tileY } = state.player;
    const secret = shadowStoneAt(state.zoneId, tileX, tileY)
      ?? gloomPocketAt(state.zoneId, tileX, tileY);
    if (secret) {
      state.player.tileX = secret.exit.x;
      state.player.tileY = secret.exit.y;
      addChat(state, "🏮 The lantern sets you down on solid ground outside the shadow stones.", "#FFD98A");
    }
  }
}

/**
 * The one verb: step sideways into the Gloom, or step back.
 * Entering needs the lesson and a lit lantern, and boss arenas
 * refuse. Stepping back is always allowed, even mid-fight.
 */
export function stepSideways(state: GameState): boolean {
  const sideways = ensureSideways(state.player);
  if (sideways.inGloom) {
    exitGloom(state, true);
    markSidewaysTransition(state, "out");
    addChat(state, sideways.gloomTicks > 0
      ? `🏮 You step back into the waking world. The Echoes cannot follow. (Pressure ${sideways.gloomTicks} ticks, fading ${PRESSURE_DECAY_PER_TICK} per tick.)`
      : "🏮 You step back into the waking world. The Echoes cannot follow.", "#FFD98A");
    return true;
  }
  if (!sideways.taught || !state.player.lantern?.taught) {
    addChat(state, "🌑 You do not know the sideways step yet. Speak to the Starter Isle Guide.", "#FF9800");
    return false;
  }
  if (!state.player.lantern.lit) {
    addChat(state, "🌑 The step needs a lit lantern. Relight it first (Lantern button).", "#FF9800");
    return false;
  }
  if (isBossArenaZone(state.zoneId)
      || state.player.emberCave?.active || state.player.raidState?.active
      || state.player.thornsRaidState?.active) {
    addChat(state, "🌑 The arena's braziers pin this place to one layer — you cannot step sideways here. Step back outside the arena first.", "#FF9800");
    return false;
  }
  sideways.inGloom = true; noteLedger(state, "step_sideways");
  applyGloomVariants(state);
  state.path = [];
  state.combatTargetId = null;
  state.skillingTargetId = null;
  markSidewaysTransition(state, "in");
  const secret = GLOOM_SECRETS.find(s => s.zoneId === state.zoneId);
  const secretNote = secret && !sideways.gloomSecretsClaimed.includes(secret.id)
    ? ` Shadow stones seal ${secret.name} somewhere in this zone.`
    : "";
  addChat(state, `🌑 You step sideways into the Gloom. Creatures here are stronger (+50% HP, +25% max hit) and richer (bonus coins = half their base HP). Warning at ${ECHO_WARN_TICKS} ticks, first Hollow Echo at ${ECHO_FIRST_TICKS}.${secretNote} Step back any time.`, "#CE93D8");
  return true;
}

/** Claim the zone's gloom secret by standing on it in the Gloom. Once. */
export function claimGloomSecrets(state: GameState): boolean {
  const sideways = state.player.sideways;
  if (!sideways?.inGloom) return false;
  let claimedAny = false;
  for (const secret of GLOOM_SECRETS) {
    if (secret.zoneId !== state.zoneId || sideways.gloomSecretsClaimed.includes(secret.id)) continue;
    if (state.player.tileX !== secret.x || state.player.tileY !== secret.y) continue;
    if (!addToInventory(state.player, "coins", secret.coins)) {
      addChat(state, `🌑 ${secret.name} holds ${secret.coins} coins, but your bag is full. Make room and step back in.`, "#FF9800");
      continue;
    }
    sideways.gloomSecretsClaimed.push(secret.id);
    sideways.gloomTicks += PRESSURE_PER_SECRET; // greed is noticed (printed)
    const grantedXp = addXp(state.player, "oathkeeping", secret.xp);
    unlockCodex(state, ["codex_lantern_oath"]);
    addChat(state, `🌑 ${secret.lore} (+${secret.coins} coins, +${formatXpGrant(grantedXp)} Oathkeeping XP; ${sideways.gloomSecretsClaimed.length}/${GLOOM_SECRETS.length} gloom secrets found)`, "#CE93D8");
    claimedAny = true;
  }
  return claimedAny;
}

/** Spawn one Hollow Echo hunter near the hero (reuses skeleton loot/AI). */
export function spawnHollowEcho(state: GameState, tier: number): WorldEntity | null {
  const player = state.player;
  // Ring search 10..8 tiles out (research: spawn at least 8 tiles
  // away, with the 25-tick warning as its telegraph); small zones
  // fall back to nearer rings rather than failing to spawn.
  let spot: { x: number; y: number } | null = null;
  outer: for (let r = 10; r >= 3; r--) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = player.tileX + dx, y = player.tileY + dy;
        if (isBlocked(state, x, y)) continue;
        if (state.entities.some(e => !e.isDead && e.tileX === x && e.tileY === y)) continue;
        spot = { x, y };
        break outer;
      }
    }
  }
  if (!spot) spot = { x: player.tileX, y: player.tileY };
  const stats = hollowEchoStats(tier, player.combatLevel ?? 3);
  const conf = COMBAT_NPCS.skeleton;
  const echo: WorldEntity = {
    id: `hollow_echo_${state.tick}_${tier}`,
    name: tier > 1 ? `Hollow Echo (tier ${tier})` : "Hollow Echo",
    emoji: "👻",
    tileX: spot.x, tileY: spot.y,
    type: "skeleton",
    examineText: "A hunter the Gloom sends for heroes who stay too long. It cannot follow you back.",
    combatLevel: stats.combatLevel,
    currentHp: stats.maxHp, maxHp: stats.maxHp,
    attackSpeed: conf?.attackSpeed ?? 4,
    // Research damage cap: never more than a quarter of max HP a hit.
    maxHit: Math.max(1, Math.min(stats.maxHit, Math.floor(player.maxHp * 0.25))),
    attackLevel: stats.attackLevel,
    strengthLevel: stats.strengthLevel,
    defenceLevel: stats.defenceLevel,
    npcId: "skeleton",
    aggressive: true, aggroRange: 99, wanderRange: 0,
    respawnTicks: 999999,
    spawnTileX: spot.x, spawnTileY: spot.y,
    isDead: false, deadTicks: 0,
    isResource: false, isCombatNpc: true, isInteractiveObject: false,
    isNpc: false, isBlocked: false, depleted: false, depletedTicks: 0,
    attackStyle: "MELEE",
    defBonus: conf?.defBonus ?? 5,
    rangedDefBonus: conf?.rangedDefBonus ?? 10,
    magicDefBonus: conf?.magicDefBonus ?? -10,
    chatterLines: [],
    isBoss: false, frozenTicks: 0,
  };
  (echo as any).hollowEchoTier = tier;
  state.entities.push(echo);
  return echo;
}

/** True when pressure crossed an Echo spawn threshold this tick. */
function echoTierCrossed(prev: number, t: number): boolean {
  if (t < ECHO_FIRST_TICKS) return false;
  if (prev < ECHO_FIRST_TICKS) return true;
  return Math.floor((prev - ECHO_FIRST_TICKS) / ECHO_INTERVAL_TICKS)
    < Math.floor((t - ECHO_FIRST_TICKS) / ECHO_INTERVAL_TICKS);
}
/** Next 25-ticks-before-spawn warning point at or after t. */
function nextEchoWarnAt(t: number): number {
  const k = Math.max(1, Math.ceil((t + 25 - ECHO_FIRST_TICKS) / ECHO_INTERVAL_TICKS));
  return ECHO_FIRST_TICKS + k * ECHO_INTERVAL_TICKS - 25;
}

/**
 * Per-tick Gloom pressure. Called from tick.ts after movement.
 * In the Gloom: claim secrets, count pressure, warn, spawn Echoes.
 * Outside: pressure decays so flickering cannot reset the hunt.
 */
export function tickSideways(state: GameState): void {
  const sideways = state.player.sideways;
  if (!sideways?.taught) return;
  if (!sideways.inGloom) {
    // Decay toward 0 from either side (pressure or kill immunity).
    if (sideways.gloomTicks > 0) {
      sideways.gloomTicks = Math.max(0, sideways.gloomTicks - PRESSURE_DECAY_PER_TICK);
    } else if (sideways.gloomTicks < 0) {
      sideways.gloomTicks = Math.min(0, sideways.gloomTicks + PRESSURE_DECAY_PER_TICK);
    }
    return;
  }
  claimGloomSecrets(state);
  if (isGloomSafeZone(state.zoneId)) return; // safe: pressure never rises
  const prev = sideways.gloomTicks;
  sideways.gloomTicks++;
  const t = sideways.gloomTicks;
  if (prev < ECHO_WARN_TICKS && t >= ECHO_WARN_TICKS) {
    addChat(state, `🌑 The Gloom has noticed you. A Hollow Echo will hunt in ${ECHO_FIRST_TICKS - ECHO_WARN_TICKS} ticks (~${Math.round((ECHO_FIRST_TICKS - ECHO_WARN_TICKS) * 0.6)}s) — finish up or step back.`, "#FF9800");
  } else if (t > ECHO_FIRST_TICKS && prev < nextEchoWarnAt(t) && t >= nextEchoWarnAt(t)) {
    addChat(state, "🌑 Something is gathering in the Gloom — another Hollow Echo in 25 ticks (~15s). Step back to be safe.", "#FF9800");
  }
  // Crossing-based spawn: kill/secret pressure can jump over the exact
  // threshold tick, and the Echo must still arrive.
  if (echoTierCrossed(prev, t)) {
    const tier = 1 + Math.floor((t - ECHO_FIRST_TICKS) / ECHO_INTERVAL_TICKS);
    if (hollowEchoesAlive(state).length >= ECHO_MAX_ALIVE) {
      addChat(state, `🌑 The Gloom strains to send another Hollow Echo, but ${ECHO_MAX_ALIVE} already hunt you. Step back!`, "#FF1744");
    } else {
      const echo = spawnHollowEcho(state, tier);
      if (echo) {
        addChat(state, `👻 A ${echo.name} slips sideways after you (Combat ${echo.combatLevel}, max hit ${echo.maxHit})! Step back and it cannot follow.`, "#FF1744");
        soundEngine.playDangerWarning("void");
      }
    }
  }
}

// ---- Lantern Shrine actions (rules and data in shrines.ts) ---------------

/**
 * Why shrine rest/travel is refused right now, or null when allowed.
 * Printed verbatim in the shrine dialog so the rule is never hidden:
 * no resting or travelling in the Gloom, in combat, while a boss fight
 * is live (boss targeted, boss danger tiles pending, or a living boss
 * within 8 tiles), or inside an active expedition.
 */
export function shrineBlocker(state: GameState, forRest = false): string | null {
  const player = state.player;
  // Travel is locked in the Gloom; resting at a lit shrine is how you
  // step out of it (RESEARCH.md Lane 2), so rest skips this lock.
  if (!forRest && player.sideways?.inGloom) {
    return "The Gloom holds you here — step back into the light before travelling.";
  }
  if (player.emberCave?.active || player.raidState?.active || player.thornsRaidState?.active) {
    return "An expedition is under way — finish or leave it before resting or travelling.";
  }
  const target = state.combatTargetId
    ? state.entities.find(e => e.id === state.combatTargetId && !e.isDead)
    : null;
  if (target?.isBoss || state.dangerTiles.length > 0
      || state.entities.some(e => e.isBoss && !e.isDead
        && dist(player.tileX, player.tileY, e.tileX, e.tileY) <= 8)) {
    return "A boss fight is live — shrines will not carry you out of it.";
  }
  if (target) return "You are in combat — break off the fight first.";
  if (state.tick - (state.lastPlayerDamageTick ?? -99) < 5) {
    return "You were just hit — catch your breath for a few seconds first.";
  }
  const aggro = state.entities.find(e => e.isCombatNpc && !e.isDead && e.aggressive
    && dist(player.tileX, player.tileY, e.tileX, e.tileY) <= (e.aggroRange ?? 3));
  if (aggro) return `${aggro.name} is hunting you — get clear before resting or travelling.`;
  return null;
}

function besideShrine(state: GameState, shrineId: string) {
  const shrine = shrineById(shrineId);
  if (!shrine || shrine.zoneId !== state.zoneId
      || dist(state.player.tileX, state.player.tileY, shrine.x, shrine.y) > 1) {
    return null;
  }
  return shrine;
}

/**
 * Discover and relight a shrine with the carried oath lantern. The
 * lantern must be taught and lit; relighting also makes this shrine
 * the wake point after death (changeable in the journal).
 */
export function relightShrine(state: GameState, shrineId: string): boolean {
  const shrine = shrineById(shrineId);
  if (!shrine) return false;
  const sideways = ensureSideways(state.player);
  if (isShrineLit(sideways, shrine.id)) {
    addChat(state, `🏮 The ${shrine.name} already burns.`, "#FFD98A");
    return false;
  }
  if (!besideShrine(state, shrineId)) {
    addChat(state, `🏮 Stand beside the ${shrine.name} in ${shrine.zoneName} to relight it.`, "#FF9800");
    return false;
  }
  const lantern = ensureLantern(state.player);
  if (!lantern.taught) {
    addChat(state, "🏮 The shrine is cold. Speak to the Starter Isle Guide to kindle your oath lantern first.", "#FF9800");
    return false;
  }
  if (!lantern.lit) {
    addChat(state, "🏮 Your oath lantern is doused — relight it, then touch its flame to the shrine.", "#FF9800");
    return false;
  }
  if (state.player.sideways?.inGloom) {
    addChat(state, "🏮 The Gloom drinks the flame. Step back into the light to relight a shrine.", "#FF9800");
    return false;
  }
  sideways.shrinesLit.push(shrine.id);
  sideways.respawnShrine = shrine.id;
  sideways.taught = true;
  unlockCodex(state, ["codex_lantern_oath"]);
  soundEngine.playLanternStinger("relight");
  markLanternReveal(state, shrine.x, shrine.y);
  addChat(state, `🏮 You relight the ${shrine.name} (${sideways.shrinesLit.length}/${LANTERN_SHRINES.length} shrines lit). ${shrine.lore}`, "#FFD98A");
  addChat(state, `🏮 Rest here to recover, travel to other lit shrines, and wake here after death — or choose Brindle Plaza in the journal.`, "#FFD98A");
  saveGameState(state);
  return true;
}

/**
 * Rest at a lit shrine: Hitpoints, Oath Radiance, Special Attack and
 * Run Energy refill to full (restored amounts printed), the zone's
 * creatures return to their posts, and this becomes the wake shrine.
 */
export function restAtShrine(state: GameState, shrineId: string): boolean {
  if (isFallenHero(state)) return false;
  const shrine = shrineById(shrineId);
  if (!shrine) return false;
  const sideways = ensureSideways(state.player);
  if (!isShrineLit(sideways, shrine.id)) {
    addChat(state, `🏮 The ${shrine.name} is unlit — relight it with your oath lantern before resting.`, "#FF9800");
    return false;
  }
  if (!besideShrine(state, shrineId)) {
    addChat(state, `🏮 Stand beside the ${shrine.name} to rest.`, "#FF9800");
    return false;
  }
  const blocker = shrineBlocker(state, true);
  if (blocker) {
    addChat(state, `🏮 ${blocker}`, "#FF9800");
    return false;
  }
  const player = state.player;
  const hp = Math.max(0, player.maxHp - player.hp);
  const radiance = Math.max(0, player.maxPrayer - player.prayer);
  const spec = Math.max(0, 100 - player.specEnergy);
  const run = Math.max(0, 100 - player.runEnergy);
  player.hp = player.maxHp;
  player.prayer = player.maxPrayer;
  player.specEnergy = 100;
  player.runEnergy = 100;
  player.frozenTicks = 0;
  const flaskRefilled = refillOathFlask(state); ensureKindled(state).rallyPool=0;
  sideways.respawnShrine = shrine.id;
  const wasInGloom = sideways.inGloom;
  // Rest steps you out of the Gloom and resets pressure (printed in
  // SHRINE_RULES/GLOOM_RULES_TEXT): exitGloom restores variants and
  // removes Hollow Echoes before ordinary creatures respawn below.
  if (wasInGloom) {
    exitGloom(state, true);
    markSidewaysTransition(state, "out");
  }
  sideways.gloomTicks = 0;
  noteLedger(state, "rest_shrine");
  // Ordinary creatures return to their posts (warned on the rest
  // button); bosses, NPCs, resources and quest state never reset.
  const freshSpawns = new Map(spawnEntities(state.zone, state.player.oathModes?.cycle ?? 0).map(e => [e.id, e]));
  state.entities = state.entities.map(e =>
    e.isCombatNpc && !e.isBoss && freshSpawns.has(e.id) ? freshSpawns.get(e.id)! : e);
  state.combatTargetId = null;
  state.skillingTargetId = null;
  state.path = [];
  state.dangerTiles = [];
  soundEngine.playLanternStinger("relight");
  markLanternReveal(state, shrine.x, shrine.y);
  addChat(state, `🏮 You rest at the ${shrine.name}: +${hp} Hitpoints, +${radiance} Oath Radiance, +${spec}% Special Attack, +${run}% Run Energy, Oath Flask refilled (+${flaskRefilled} charges, ${player.oathFlaskCharges}/${flaskMaxFor((player.defeatedBosses??[]).length)}).${wasInGloom ? " The shrine light steps you out of the Gloom." : ""} Ordinary creatures return to their posts, and you will wake here after death.`, "#FFD98A");
  saveGameState(state);
  return true;
}

/**
 * Fast travel from the lit shrine beside you to another lit shrine.
 * Blocked in the Gloom/combat/boss/expedition (shrineBlocker), out of
 * the Deep Emberwilds (wards), and by the usual zone entry gates.
 */
export function travelToShrine(state: GameState, destShrineId: string): boolean {
  const dest = shrineById(destShrineId);
  if (!dest) return false;
  const sideways = ensureSideways(state.player);
  const origin = shrineInZone(state.zoneId);
  if (!origin || !besideShrine(state, origin.id)) {
    addChat(state, "🏮 Shrine travel starts at a shrine — stand beside a lit one first.", "#FF9800");
    return false;
  }
  if (!isShrineLit(sideways, origin.id)) {
    addChat(state, `🏮 The ${origin.name} is unlit — relight it before travelling.`, "#FF9800");
    return false;
  }
  if (!isShrineLit(sideways, dest.id)) {
    addChat(state, `🏮 The ${dest.name} in ${dest.zoneName} is still dark. Find and relight it first.`, "#FF9800");
    return false;
  }
  if (dest.id === origin.id) {
    addChat(state, `🏮 You are already at the ${dest.name}.`, "#FFD98A");
    return false;
  }
  if (origin.zoneId === "deep_emberwilds") {
    addChat(state, "🚫 Deep Emberwilds wards jam shrine travel out! Head south past the boundary.", "#FF4444");
    return false;
  }
  const blocker = shrineBlocker(state);
  if (blocker) {
    addChat(state, `🏮 ${blocker}`, "#FF9800");
    return false;
  }
  if (!changeZone(state, dest.zoneId)) return false;
  noteLedger(state, "travel_shrine");
  state.player.tileX = dest.arriveX;
  state.player.tileY = dest.arriveY;
  state.path = [];
  state.combatTargetId = null;
  state.skillingTargetId = null;
  state.shrineProtectionUntilTick = state.tick + 5;
  soundEngine.playLanternStinger("relight");
  markLanternReveal(state, dest.x, dest.y);
  addChat(state, `🏮 Shrine light carries you to the ${dest.name} in ${dest.zoneName}.`, "#FFD98A");
  saveGameState(state);
  return true;
}

/**
 * Choose where death wakes you: any lit shrine, or null for Brindle
 * Plaza. Relighting or resting at a shrine chooses it automatically.
 */
export function setRespawnShrine(state: GameState, shrineId: string | null): boolean {
  const sideways = ensureSideways(state.player);
  if (shrineId === null) {
    sideways.respawnShrine = null;
    addChat(state, "🏮 After death you will wake in Brindle Plaza. Your lit shrines stay lit.", "#FFD98A");
    saveGameState(state);
    return true;
  }
  const shrine = shrineById(shrineId);
  if (!shrine || !isShrineLit(sideways, shrine.id)) {
    addChat(state, "🏮 Only a lit shrine can be your wake point. Relight it first.", "#FF9800");
    return false;
  }
  sideways.respawnShrine = shrine.id;
  addChat(state, `🏮 After death you will wake at the ${shrine.name} in ${shrine.zoneName}.`, "#FFD98A");
  saveGameState(state);
  return true;
}

// ---- Step Sideways / Wisp Notes (rules and data in wisps.ts) -------------

/**
 * Record a step-sideways moment for the canvas transition wash and
 * play its stinger through the existing mute/volume gate. Lane A
 * calls this when the hero enters ("in") or leaves ("out") the
 * Gloom; the state change itself is lane A's.
 */
export function markSidewaysTransition(state: GameState, direction: "in" | "out"): void {
  state.sidewaysTransition = { direction, startedMs: Date.now() };
  soundEngine.playSidewaysStinger(direction);
}

/**
 * Read a Wisp Note. The hero must stand in the wisp's zone within
 * WISP_READ_RADIUS tiles (the canvas walks the hero over first).
 * Marks the note read once; re-reading is free, and claims the
 * once-per-note thank-heal if it was left unspent (full HP / boss).
 * Returns the note and whether this was the first read, or null when
 * the note is unknown or out of reach (with a chat hint).
 */
export function readWispNote(
  state: GameState, wispId: string,
): { note: WispNote; firstRead: boolean; healed: number } | null {
  const note = wispById(wispId);
  if (!note) return null;
  if (note.zoneId !== state.zoneId
      || tileDist(state.player.tileX, state.player.tileY, note.x, note.y) > WISP_READ_RADIUS) {
    addChat(state, "🕯️ The wisp is too far to read. Step closer to its light.", "#CE93D8");
    return null;
  }
  const sideways = ensureSideways(state.player);
  if (!Array.isArray(sideways.wispsHealed)) sideways.wispsHealed = [...sideways.wispsRead];
  const firstRead = !sideways.wispsRead.includes(note.id);
  if (firstRead) {
    sideways.wispsRead.push(note.id);
    unlockCodex(state, ["codex_wisp_notes"]);
  }
  // Thank-the-wisp: 5% of max HP, once per note, never mid-boss-fight.
  // B10: the heal has its own ledger (wispsHealed) — reading at full HP
  // or mid-boss-fight marks the note read but does NOT spend the heal;
  // re-reading the note when hurt (and not boss-targeted) claims it.
  let healed = 0;
  const healPending = !sideways.wispsHealed.includes(note.id);
  const bossFight = state.entities.some(
    e => e.id === state.combatTargetId && e.isBoss && !e.isDead);
  if (healPending && !bossFight && state.player.hp > 0
      && state.player.hp < state.player.maxHp) {
    healed = Math.min(state.player.maxHp - state.player.hp,
      Math.ceil(state.player.maxHp * 0.05));
    if (healed > 0) {
      state.player.hp += healed;
      sideways.wispsHealed.push(note.id);
    }
  }
  if (firstRead || healed > 0 || healPending) {
    addChat(state,
      `🕯️ Wisp Note ${firstRead ? "read" : "re-read"} (${wispReadCount(sideways)}/${WISP_NOTES.length}). `
      + (healed > 0
        ? `The wisp brightens: +${healed} HP (5% of max, once per note). `
        : healPending
          ? (bossFight
            ? "Its thank-heal (5% of max HP, once per note) waits — not spent mid-boss-fight; re-read it after the fight when hurt. "
            : "Its thank-heal (5% of max HP, once per note) is not spent at full HP — re-read it when hurt to claim it. ")
          : "Its thank-heal was already claimed. ")
      + "Old Keeper lights, kept offline — the journal's Lore Codex counts them.",
      "#B39DDB");
  }
  soundEngine.playWispChime(note.kind === "trickster");
  return { note, firstRead, healed };
}

export function addHitMarker(state: GameState, tileX: number, tileY: number, damage: number, isHeal = false, isSpec = false, label?: string, kind?: HitMarker["kind"]) {
  // Simultaneous splats on one tile (multi-hit specials, pack attacks) used
  // to stack at the exact same pixel, hiding all but the last. Fan recent
  // same-tile splats out deterministically.
  const now = Date.now();
  const recent = state.hitMarkers.filter(h => h.tileX === tileX && h.tileY === tileY && now - h.timestamp < 1000).length;
  const fan = [[0, 0], [-16, -8], [16, -8], [-16, -22], [16, -22], [0, -30]] as const;
  const [offsetX, offsetY] = fan[recent % fan.length];
  state.hitMarkers.push({ id: hitIdCounter++, damage, tileX, tileY, isHeal, isSpec, label, kind: kind ?? (isHeal?"heal":isSpec?"spec":label==="MISS"?"miss":label==="DODGED"?"dodged":"hit"), offsetX, offsetY, timestamp: now });
  if (state.hitMarkers.length > 30) state.hitMarkers.shift();
}

export function addDangerTile(state: GameState, x: number, y: number, explodeTick: number, damage: number, label: string, sourceNpcName: string, sourceId?: string) {
  // One tile, one detonation: random-tile abilities (Magmaw vents,
  // Malakor spikes) could stack duplicates on the hero's tile and burst
  // through the telegraph damage cap in a single tick.
  if (state.dangerTiles.some(d => d.x === x && d.y === y && d.explodeTick === explodeTick)) return;
  state.dangerTiles.push({
    id: `danger_${dangerIdCounter++}`,
    x,
    y,
    explodeTick,
    windupTicks: Math.max(1, explodeTick - state.tick),
    damage,
    label,
    sourceNpcName, sourceId,
  });
}

// Combat formulas

/**
 * Equipment-bonus accessor passed to characterStats.deriveStats and
 * CharacterSheet: callable as equipBonus("strengthBonus") and also carries
 * the common totals as properties, so either consumer shape works.
 */
export function equipmentBonusAccessor(player: PlayerState): any {
  const fn: any = (key: string) => getEquipmentBonus(player, key as any);
  for (const k of ["attackBonus","attackSlash","attackCrush","attackStab","attackRanged","attackMagic",
    "defenceMelee","defenceRanged","defenceMagic","strengthBonus","rangedStrengthBonus",
    "magicDamageBonusPercent","prayerBonus"]) fn[k] = getEquipmentBonus(player, k as any);
  return fn;
}

export function playerDerivedStats(player: PlayerState): any {
  try { return deriveStats(player as any) ?? {}; }
  catch { return {}; }
}

function frac(v: any): number | null {
  if (typeof v !== "number" || !isFinite(v)) return null;
  if (v >= 0 && v <= 1) return v;
  if (v > 1 && v <= 100) return v / 100; // percent form
  return null;
}

/**
 * Crit roll for player-dealt damage. Uses characterStats.applyCrit when it
 * returns a sane number/object, else falls back to critChance/critMultiplier
 * from deriveStats. `roll` is injectable for deterministic tests.
 */
export function applyPlayerCrit(player: PlayerState, damage: number, roll: number = Math.random()): { damage: number; crit: boolean } {
  if (damage <= 0) return { damage, crit: false };
  const stats = playerDerivedStats(player);
  const chance = frac(stats.critChance) ?? 0;
  const mult = typeof stats.critMultiplier === "number" && stats.critMultiplier > 1 ? stats.critMultiplier : 1.5;
  const isCrit = roll < chance;
  if (!isCrit) return { damage, crit: false };
  try {
    const out: any = (applyCrit as any)(damage, stats, roll);
    const d = typeof out === "number" ? out : out?.damage;
    if (typeof d === "number" && isFinite(d) && d >= damage) return { damage: Math.floor(d), crit: true };
  } catch { /* fall through to formula */ }
  return { damage: Math.max(damage + 1, Math.floor(damage * mult)), crit: true };
}

/**
 * Mitigation for damage dealt TO the player. Uses characterStats.mitigateDamage
 * when sane, else damageReduction + elemental resistance from deriveStats.
 * Never increases damage, never goes below 0.
 */
export function mitigatePlayerDamage(player: PlayerState, damage: number, damageType?: string): number {
  if (damage <= 0) return 0;
  const stats = playerDerivedStats(player);
  try {
    const out: any = (mitigateDamage as any)(damage, stats, damageType);
    const d = typeof out === "number" ? out : out?.damage;
    if (typeof d === "number" && isFinite(d) && d >= 0 && d <= damage) return Math.floor(d);
  } catch { /* fall through to formula */ }
  let reduction = frac(stats.damageReduction) ?? 0;
  const res = damageType ? frac(stats.resistances?.[damageType]) : null;
  if (res !== null) reduction = 1 - (1 - reduction) * (1 - res);
  if (player.combatBoost && (player.combatBoost.stat === "COMBAT" || player.combatBoost.stat === "DEFENCE")) {
    reduction = 1 - (1 - reduction) * 0.9;
  }
  reduction = Math.min(0.75, reduction); // balance cap: derived stats soften, never negate a fight
  return Math.max(0, Math.round(damage * (1 - reduction)));
}

/** A bow or crossbow uses the Ranged skill and ranged bonuses, not melee. */
function weaponIsRanged(player: PlayerState): boolean {
  const w = getWeaponDef(player);
  return !!w && (w.attackRanged ?? 0) > (w.attackBonus ?? 0);
}

/** Bows/crossbows train and scale with Ranged, not Attack/Strength. */
export function isRangedWeapon(player: PlayerState): boolean {
  const w = getWeaponDef(player);
  return !!w && (w.skillRequirement === "Ranged" ||
    ((w.attackRanged ?? 0) > 0 && !(w.attackSlash || w.attackCrush || w.attackStab)));
}

/** True when this entity is the player's assigned Slayer bounty target. */
export function isSlayerTaskTarget(player: PlayerState, target?: { type?: string; npcId?: string } | null): boolean {
  if (!target || !player.slayerTask) return false;
  return player.slayerTask.monsterType === target.type || player.slayerTask.monsterType === target.npcId;
}

export function calcMaxHit(player: PlayerState, target?: WorldEntity | null): number {
  const ranged = weaponIsRanged(player);
  const level = getSkillLevel(player, ranged ? "ranged" : "strength");
  // Rolled affixes carry attackPower, not strengthBonus; count both or the
  // affix (and its Character Sheet line) does nothing.
  const bonus = getEquipmentBonus(player, ranged ? "rangedStrengthBonus" : "strengthBonus")
    + getEquipmentBonus(player, "attackPower" as any);
  let maxHit = Math.max(1, Math.floor((level * (bonus + 64)) / 640 + 1));
  // Cinderstrike Oath promises +15% damage in the sigil panel.
  if (!ranged && player.activeSigils?.includes("sigil_cinder")) {
    maxHit = Math.max(maxHit + 1, Math.floor(maxHit * 1.15));
  }
  if (player.combatBoost && (player.combatBoost.stat === "COMBAT" || player.combatBoost.stat === "STRENGTH")) {
    maxHit = Math.max(maxHit + 1, Math.floor(maxHit * 1.15));
  }
  // Slayer level and the Hunter's Helm only help against the assigned
  // bounty (the helm's printed +15% used to do nothing, and Slayer level
  // itself was read nowhere).
  if (isSlayerTaskTarget(player, target)) {
    const slayerBonus = Math.min(0.10, Math.max(0, getSkillLevel(player, "slayer") - 1) * 0.001);
    const helmBonus = player.equipment.HEAD === "slayer_helmet" ? 0.15 : 0;
    const total = slayerBonus + helmBonus;
    if (total > 0) maxHit = Math.max(maxHit + 1, Math.ceil(maxHit * (1 + total)));
  }
  return maxHit;
}

export function calcHitChance(player: PlayerState, target: WorldEntity): number {
  const ranged = weaponIsRanged(player);
  const atkLevel = getSkillLevel(player, ranged ? "ranged" : "attack");
  // Best attack style only: attackBonus duplicates attackSlash on low-tier
  // weapons (summing double-counted them), while crush/stab weapons
  // (granite maul, dragon dagger) were ignored entirely.
  const atkBonus = ranged
    ? getEquipmentBonus(player, "attackRanged")
    : Math.max(
        getEquipmentBonus(player, "attackBonus"),
        getEquipmentBonus(player, "attackSlash"),
        getEquipmentBonus(player, "attackCrush"),
        getEquipmentBonus(player, "attackStab"),
      );
  const styleDefBonus = ranged ? (target.rangedDefBonus ?? target.defBonus ?? 0) : (target.defBonus ?? 0);
  const defEffective = target.defenceLevel + Math.floor(styleDefBonus / 2);
  let baseChance = 0.6 + (atkLevel + atkBonus - defEffective) * 0.003;
  // Sylvan Eagle Eye promises +20% ranged focus; as accuracy points that is
  // a flat nudge here (deriveStats accuracy fields are display-only sums of
  // the same level+gear already counted above).
  if (ranged && player.activeSigils?.includes("sigil_sylvan_eye")) baseChance += 0.05;
  if (player.combatBoost && (player.combatBoost.stat === "COMBAT" || player.combatBoost.stat === "ATTACK")) baseChance += 0.06;
  return Math.max(0.2, Math.min(0.95, baseChance));
}

// What each weapon's special attack does. Every weapon that advertises a
// special needs an entry here, or the spec button costs energy and does
// nothing. Keyed by the current item ids.
const SPECIAL_ATTACKS: Record<string, { hits?: number; acc?: number; dmg?: number; heal?: boolean; run?: boolean }> = {
  dragon_dagger_p: { hits: 2, acc: 1.15, dmg: 1.15 },
  venomed_dragon_dagger: { hits: 2, acc: 1.15, dmg: 1.15 },
  dragon_scimitar: { acc: 1.25, dmg: 1.25 },
  granite_maul: { acc: 1.2, dmg: 1.1 },
  magic_shortbow: { hits: 2 },
  twisted_bow: { hits: 2, acc: 1.1, dmg: 2.0 },
  armadyl_godsword: { acc: 1.25, dmg: 1.375 },
  ancient_godsword: { acc: 1.2, dmg: 1.25, heal: true },
  elder_maul: { acc: 1.1, dmg: 1.35 },
  dragon_pickaxe: { acc: 1.2, dmg: 1.15 },
  dharoks_greataxe: { hits: 2, dmg: 1.4 },
  armadyl_crossbow: { acc: 2.0, dmg: 1.6 },
  scythe_of_vitur: { hits: 3, acc: 1.1, dmg: 1.2 },
  abyssal_whip_blood: { acc: 1.25, run: true },
};

/** True when this item's special attack has a real effect. */
export function hasSpecialAttackEffect(itemId: string): boolean {
  return !!SPECIAL_ATTACKS[itemId];
}


export function setDifficulty(state:GameState,id:DifficultyId):boolean{
 const clamped=clampDifficultyForMode(ensureOathModes(state.player).mode,id) as DifficultyId;
 const d=DIFFICULTIES.find(x=>x.id===clamped); if(!d)return false;
 if(clamped!==id) addChat(state,"🌑 Ashen Oath heroes cannot use Story difficulty.","#FF9800");
 state.player.difficulty=d.id;
 addChat(state,`⚙️ Difficulty: ${d.name} — damage taken ×${d.damageTaken}, dealt ×${d.damageDealt}, loot ×${d.loot}, XP ×${d.xp}. Applies from the next hit.`,"#FFD98A");
 saveGameState(state); return true;
}
export function ensureKindled(state:GameState):KindledState{ if(!state.kindled) state.kindled=freshKindled();
  if(state.kindled.artArmed===undefined) state.kindled.artArmed=false;
  if(state.kindled.artReadyTick===undefined) state.kindled.artReadyTick=0;
  return state.kindled; }
export function ensureDeepening(state:GameState):DeepeningState{ state.player.deepening=sanitizeDeepening(state.player.deepening,state.player.defeatedBosses??[]); return state.player.deepening; }
/** Sanitize + return the Sigil Arts state (derivation included, so an
 *  action entry point can never see a stale pre-wave hero). */
export function ensureSigilArts(state:GameState):SigilArtsState{
  const p=state.player;
  p.sigilArts=sanitizeSigilArts(p.sigilArts,{
    defeatedBosses:p.defeatedBosses??[],
    doneQuests:Object.keys(p.storyQuests??{}).filter(id=>p.storyQuests[id]?.done),
  });
  return p.sigilArts;
}
export function ensureOathModes(player:PlayerState):OathModesState{ player.oathModes=sanitizeOathModes(player.oathModes,{heroName:player.name,heroClass:player.class}); return player.oathModes; }
export function noteLedger(state:GameState,deed:LedgerDeed){ const r=recordLedgerDeed(state.player.ledgers??defaultLedgerState(),deed,state.zoneId); if(r.recorded) state.player.ledgers=r.state; }
export function noteLedgerVisit(state:GameState,zoneId:string){ const r=recordLedgerVisit(state.player.ledgers??defaultLedgerState(),zoneId); if(r.recorded) state.player.ledgers=r.state; }
export function ledgerSnapshot(state:GameState){ const p=state.player; return {...p,zoneId:state.zoneId,oathModes:ensureOathModes(p),factionRep:{lantern_keepers:factionRepFor(p,"lantern_keepers"),iron_vow:factionRepFor(p,"iron_vow"),sylvan_concord:factionRepFor(p,"sylvan_concord")}}; }
export function claimLedgerPerk(state:GameState,regionId:string,tier:LedgerTierId):boolean{
 const p=state.player; const r=claimLedgerTier(ledgerSnapshot(state) as any,p.ledgers??defaultLedgerState(),regionId,tier);
 if(!r.ok||!r.reward){ if(r.reason)addChat(state,`📒 ${r.reason}`,"#FF9800"); return false; }
 p.ledgers=r.state;
 if(!addToInventory(p,"coins",r.reward.coins)) p.bank["coins"]=(p.bank["coins"]??0)+r.reward.coins;
 addXp(p,"oathkeeping",r.reward.oathkeepingXp);
 if(r.reward.flaskRefill) refillOathFlask(state);
 if(r.reward.title&&!p.titles.includes(r.reward.title)){p.titles.push(r.reward.title);addChat(state,`👑 NEW TITLE UNLOCKED: "${r.reward.title}"!`,"#E040FB");}
 addChat(state,`📒 ${r.reward.regionName} ${LEDGER_TIER_LABEL[tier]} ledger complete: ${r.reward.perkText}.`,"#FFD98A");
 soundEngine.playQuestCompleteFanfare(); saveGameState(state); return true;
}
/** Restore every deepening-scaled entity to its pre-scale base stats. */
export function clearExpeditionScaling(state:GameState):void{
 for(const e of state.entities){
  const base=(e as any).deepeningBase; if(!base) continue;
  e.maxHp=base.maxHp; e.currentHp=e.isDead?0:Math.min(e.currentHp,base.maxHp);
  e.maxHit=base.maxHit; e.combatLevel=base.combatLevel; e.attackSpeed=base.attackSpeed;
  e.defBonus=base.defBonus; e.rangedDefBonus=base.rangedDefBonus;
  e.magicDefBonus=base.magicDefBonus; e.aggroRange=base.aggroRange;
  if(e.isBoss) e.poiseMax=base.poiseMax;
  delete (e as any).deepeningBase; delete (e as any).deepeningScaled;
 }
}
export function applyExpeditionScaling(state:GameState):void{
 const run=ensureDeepening(state).activeRun;
 // Reconcile, never stick: no run (abandoned/finished), a Depth 1 run,
 // or a run at a different depth than the entities carry all restore
 // base stats first, so abandoning a deep run cannot leave deep-scaled
 // enemies standing for a shallow (or no) run.
 if(!run||run.depth<=1||state.zoneId!==expeditionDef(run.expeditionId).zoneId){
  clearExpeditionScaling(state); return;
 }
 if(state.entities.some(e=>(e as any).deepeningScaled&& (e as any).deepeningScaled!==run.depth)){
  clearExpeditionScaling(state);
 }
 const affixes=affixesFor(run.expeditionId,run.depth);
 for(const e of state.entities){ if(!e.isCombatNpc||(e as any).deepeningScaled) continue;
  (e as any).deepeningBase={maxHp:e.maxHp,maxHit:e.maxHit,combatLevel:e.combatLevel,attackSpeed:e.attackSpeed,defBonus:e.defBonus??0,rangedDefBonus:e.rangedDefBonus??0,magicDefBonus:e.magicDefBonus??0,aggroRange:e.aggroRange,poiseMax:e.poiseMax};
  const sc=scaleExpeditionStats({hp:e.maxHp,maxHit:e.maxHit,combatLevel:e.combatLevel,attackSpeed:e.attackSpeed,defBonus:e.defBonus??0,rangedDefBonus:e.rangedDefBonus??0,magicDefBonus:e.magicDefBonus??0,aggroRange:e.aggroRange},run.depth,affixes);
  e.maxHp=sc.hp; e.currentHp=sc.hp; e.maxHit=sc.maxHit; e.combatLevel=sc.combatLevel; e.attackSpeed=sc.attackSpeed;
  e.defBonus=sc.defBonus; e.rangedDefBonus=sc.rangedDefBonus; e.magicDefBonus=sc.magicDefBonus; e.aggroRange=sc.aggroRange;
  if(e.isBoss) e.poiseMax=Math.ceil(poisePoolFor(sc.hp)*sc.poiseMult);
  (e as any).deepeningScaled=run.depth;
 }
}
/**
 * Why a key run cannot open right now, or null. A run must open
 * BEFORE the fighting: opening one after (part of) the clear was
 * done unscaled graded the run from its start tick (~0s, S grade,
 * key +2, multiplied chest) for enemies never fought at depth.
 */
export function expeditionRunBlocker(state:GameState,id:ExpeditionId):string|null{
 const p=state.player;
 if(id==="sunken_crypts"){
  const down=Object.keys(p.cryptState?.wardensDefeated??{}).filter(k=>k.startsWith("crypt_warden_")).length;
  if(down>0) return `A key run must open before the fighting — ${Math.min(down,6)}/6 Crypt Wardens are already down. Claim this clear's chest first, then open the run before re-entering.`;
 }
 if(id==="theatre_of_thorns"&&state.zoneId==="theatre_of_thorns"
    &&bossDefeatedInZone(state,"boss_verza")&&!p.thornsRaidState?.completed){
  return "A key run must open before the fighting — Verza is already down. Claim this kill's sanguine chest first, then open the run before re-entering.";
 }
 if(id==="chambers_of_the_deep"&&p.raidState?.active
    &&(p.raidState.currentRoom>1||p.raidState.raidPoints>0
      ||RAID_ROOM_BOSSES.some(b=>bossDefeatedInZone(state,b)))){
  return "A key run must open before the fighting — this Chambers raid is already under way. Finish or leave it, then launch the next raid on your key.";
 }
 return null;
}
export function startExpeditionRun(state:GameState,id:ExpeditionId,depth:number):boolean{
 const blocker=expeditionRunBlocker(state,id);
 if(blocker){ addChat(state,`🗝️ ${blocker}`,"#FF9800"); return false; }
 const r=beginExpeditionRun(ensureDeepening(state),id,depth,state.tick);
 if(!r.ok){ addChat(state,`🗝️ ${r.reason??"That key cannot open this depth."}`,"#FF9800"); return false; }
 state.player.deepening=r.state; applyExpeditionScaling(state); saveGameState(state); return true;
}
export function abandonRun(state:GameState):boolean{
 if(!ensureDeepening(state).activeRun) return false;
 state.player.deepening=abandonExpeditionRun(ensureDeepening(state));
 clearExpeditionScaling(state);
 addChat(state,"🗝️ Expedition run abandoned — your key is unchanged, and the expedition's creatures return to their usual strength.","#FFD98A"); saveGameState(state); return true;
}
/** Grant scaled chest if a run for this expedition is active; returns true if handled. */
export function finishRunChest(state:GameState,id:ExpeditionId):boolean{
 const d=ensureDeepening(state); if(!d.activeRun||d.activeRun.expeditionId!==id) return false;
 const r=finishExpeditionRun(d,{cleared:true,tick:state.tick});
 if(!r) return false;
 state.player.deepening=r.state;
 const p=state.player, rw=r.reward;
 if(rw.coins>0&&!addToInventory(p,"coins",rw.coins)) p.bank["coins"]=(p.bank["coins"]??0)+rw.coins;
 if(rw.brew>0&&!addToInventory(p,"dawnlight_brew_4",rw.brew)) p.bank["dawnlight_brew_4"]=(p.bank["dawnlight_brew_4"]??0)+rw.brew;
 if(rw.superPotion>0&&!addToInventory(p,"super_combat_potion",rw.superPotion)) p.bank["super_combat_potion"]=(p.bank["super_combat_potion"]??0)+rw.superPotion;
 clearExpeditionScaling(state);
 addChat(state,gradeLine(r),"#FFD700"); saveGameState(state); return true;
}
export function chooseBossRemnant(state:GameState,bossId:string,remnantId:string):boolean{
 const r=chooseRemnant(ensureDeepening(state),bossId,remnantId);
 if(!r.ok){ if(r.reason)addChat(state,`🪨 ${r.reason}`,"#FF9800"); return false; }
 state.player.deepening=r.state;
 if(r.remnant) addChat(state,`🪨 Remnant chosen: ${r.remnant.name} — ${r.remnant.printed}`,"#FFD700");
 saveGameState(state); return true;
}
export function setRemnantAttuned(state:GameState,remnantId:string,attune:boolean):boolean{
 if(attune){ const r=attuneRemnant(ensureDeepening(state),remnantId);
   if(!r.ok){ addChat(state,`🪨 ${r.reason==="attuned-full"?"Three remnants already attuned — unattune one first.":"You do not own that remnant."}`,"#FF9800"); return false; }
   state.player.deepening=r.state;
 } else state.player.deepening=unattuneRemnant(ensureDeepening(state),remnantId);
 saveGameState(state); return true;
}
export function swearSecondOath(state:GameState):{ok:boolean;message:string}{
 const oath=ensureOathModes(state.player);
 const gate=canEnterSecondOath(oath,storyComplete(state.player));
 if(!gate.ok) return {ok:false,message:(gate as any).message};
 if(!saveGameState(state)) return {ok:false,message:"Save failed — Second Oath not sworn. Export your save first."};
 const beforeText=readSaveText(); if(!beforeText) return {ok:false,message:"Could not read your save — nothing changed."};
 let before:any; try{before=JSON.parse(beforeText);}catch{return {ok:false,message:"Save unreadable — nothing changed."};}
 // Stamp completed ledger tasks from the DERIVED snapshot (faction
 // standing included) before the transform resets the story; the
 // transform unions this with its own stamp from the raw save.
 { const led=sanitizeLedgerState(state.player.ledgers);
   before.ledgers={...led,completedTasks:[...new Set([...(led.completedTasks??[]),...completedLedgerTaskIds(ledgerSnapshot(state) as any,led)])]}; }
 const zone=getZone("brindle_mainland");
 const after=applySecondOath(before,{now:Date.now(),wake:{zoneId:"brindle_mainland",tileX:zone.spawnTileX,tileY:zone.spawnTileY}});
 if(!after) return {ok:false,message:"Second Oath transform refused — nothing changed."};
 const verified=verifySecondOathTransform(before,after);
 if(!verified.ok) return {ok:false,message:`Safety check failed (${(verified as any).problem}) — nothing changed.`};
 suspendAutosave();
 if(!snapshotCurrentSave()){resumeAutosave();return {ok:false,message:"Backup snapshot failed — nothing changed."};}
 if(!writeMainSaveVerified(JSON.stringify(after))){
   writeMainSaveVerified(beforeText); resumeAutosave();
   return {ok:false,message:"Write failed — your pre-oath hero was restored."};
 }
 if(typeof location!=="undefined") location.reload();
 return {ok:true,message:"Second Oath sworn."};
}
export function ashenDeath(state:GameState):void{
 const oath=ensureOathModes(state.player); const p=state.player;
 const ctx={heroName:p.name,heroClass:p.class,combatLevel:p.combatLevel,totalLevel:Object.values(p.skills??{}).reduce((a:any,s:any)=>a+(s?.level??0),0),questPoints:p.questPoints??0,mainQuestsDone:mainQuestsDone(p),zoneId:state.zoneId,cause:"the Gloom took the last light"};
 const death=planAshenDeath(oath,ctx as any,Date.now());
 if(!death) return;
 saveGameState(state); suspendAutosave();
 try{
   const raw=typeof localStorage!=="undefined"?localStorage.getItem(MEMORIAL_HALL_KEY):null;
   const hall=appendMemorial(sanitizeMemorialHall(raw?JSON.parse(raw):null),death.memorial);
   if(typeof localStorage!=="undefined") localStorage.setItem(MEMORIAL_HALL_KEY,JSON.stringify(hall));
 }catch{}
 const text=readSaveText();
 if(text){ try{ const save=JSON.parse(text); save.hp=0; save.oathModes=death.state;
   if(!writeMainSaveVerified(JSON.stringify(save))) writeMainSaveVerified(JSON.stringify(save));
 }catch{} }
 p.oathModes=death.state; p.hp=0;
 addChat(state,`🌑 ${p.name} has fallen. The Ashen Oath is ended — the Hall of the Fallen remembers.`,"#FF4444");
 soundEngine.playPlayerDeath();
}

export function armParry(state:GameState,wide=false):boolean{
 const k=ensureKindled(state),p=state.player;
 if(p.hp<=0||(p.frozenTicks??0)>0||!p.lantern?.taught||state.tick<k.parryReadyTick) return false;
 k.parryArmedTick=state.tick; k.parryArmedUntilTick=state.tick+(wide?PARRY_WINDOW_WIDE_TICKS:PARRY_WINDOW_TICKS);
 k.parryReadyTick=state.tick+PARRY_WHIFF_COOLDOWN;
 addChat(state,`🛡️ Lantern Parry armed — covers this tick and the following ${wide?PARRY_WINDOW_WIDE_TICKS:PARRY_WINDOW_TICKS} ticks.`,"#FFD98A");
 return true;
}
export function refillOathFlask(state:GameState):number{
 const max=flaskMaxFor((state.player.defeatedBosses??[]).length);
 const before=state.player.oathFlaskCharges??max;
 state.player.oathFlaskCharges=max; return Math.max(0,max-before);
}
export function drinkOathFlask(state:GameState):boolean{
 const k=ensureKindled(state),p=state.player;
 const max=flaskMaxFor((p.defeatedBosses??[]).length);
 if(p.oathFlaskCharges===undefined)p.oathFlaskCharges=max;
 if(p.hp<=0||p.hp>=p.maxHp||p.oathFlaskCharges<=0||state.tick<k.flaskReadyTick){
   addChat(state,p.oathFlaskCharges<=0?"🧪 Oath Flask empty — rest at a shrine, inn, or your cottage hearth (Comfort 8+) to refill."
     :state.tick<k.flaskReadyTick?`🧪 Oath Flask cooling down (${FLASK_COOLDOWN_TICKS}-tick cooldown between drinks) — ready in ${k.flaskReadyTick-state.tick} tick(s); no charge spent.`
     :"🧪 Already full HP; no flask charge spent.","#FF9800"); return false;}
 p.oathFlaskCharges--; k.flaskReadyTick=state.tick+FLASK_COOLDOWN_TICKS;
 const heal=Math.min(flaskHealFor(p.maxHp),p.maxHp-p.hp); p.hp+=heal;
 k.rallyPool=Math.min(k.rallyPool,Math.max(0,p.maxHp-p.hp));
 addHitMarker(state,p.tileX,p.tileY,heal,true,false,undefined,"heal");
 addChat(state,`🧪 Oath Flask +${heal} HP (${p.oathFlaskCharges}/${max} charges left).`,"#A5D6A7");
 soundEngine.playPickup(); return true;
}

// ---- Sigil Arts (weapon skills; defs/rules in sigilArts.ts) --------------
// One slotted art, armed for the next attack, paid from the Special Attack
// pool on the swing. Armed/cooldown are runtime-only (KindledState), never
// saved. The art hit cannot crit and does not consume a Kindled bonus;
// difficulty damage-dealt applies exactly once (see playerAttackNpc).

/** Learn an art (idempotent). First art auto-slots so the ART button
 *  teaches itself; later grants never steal the slot. */
export function grantSigilArt(state:GameState,artId:string):boolean{
 const art=sigilArtById(artId); if(!art) return false;
 const arts=ensureSigilArts(state);
 if(arts.unlocked.includes(art.id)) return false;
 arts.unlocked.push(art.id);
 const autoSlotted=!arts.slotted;
 if(autoSlotted) arts.slotted=art.id;
 addChat(state,`✨ Sigil Art (weapon skill) learned: ${art.emoji} ${art.name} — ${art.printed} ${autoSlotted?"It is slotted: tap ART (key R) to arm it for your next attack.":"Slot it at a lit shrine or in your Hero's Cottage."}`,"#FFD700");
 // No immediate save: this fires mid boss-death / quest hand-in, and the
 // unlock is re-derivable from defeatedBosses/doneQuests on load anyway.
 return true;
}

/** Quest-completion hook (storyEngine.completeQuest): learn the art the
 *  quest teaches, if any. Idempotent via grantSigilArt. */
export function noteQuestSigilArt(state:GameState,questId:string):boolean{
 const art=sigilArtForQuest(questId);
 return art?grantSigilArt(state,art.id):false;
}

/**
 * Slot/unslot an art. Engine-enforced location: beside a LIT shrine with
 * no shrineBlocker (Gloom/combat/boss/expedition refuse; rest's Gloom
 * exception does not apply), or standing in the Hero's Cottage zone —
 * re-checked here because the cottage dialog opens from the HUD anywhere.
 * Slotting clears armed; the cooldown is kept across swaps.
 */
export function setSigilArt(state:GameState,artId:string|null,where:{shrineId:string}|{cottage:true}):boolean{
 const arts=ensureSigilArts(state);
 const art=artId===null?null:sigilArtById(artId);
 if(artId!==null&&!art){ addChat(state,"✨ Unknown Sigil Art (weapon skill).","#FF9800"); return false; }
 if(art&&!arts.unlocked.includes(art.id)){
   addChat(state,`✨ Sigil Art (weapon skill) not learned yet: ${art.emoji} ${art.name} — ${art.earn.label}.`,"#FF9800");
   return false;
 }
 if("cottage" in where){
   if(state.zoneId!=="hero_cottage"){
     addChat(state,"✨ Slot Sigil Arts (weapon skills) at a lit shrine, or here while standing in your cottage.","#FF9800");
     return false;
   }
   if(state.player.sideways?.inGloom){
     addChat(state,"✨ The Gloom holds you here — step back into the light before slotting a Sigil Art (weapon skill).","#FF9800");
     return false;
   }
 } else {
   const shrine=shrineById(where.shrineId);
   if(!shrine||!besideShrine(state,where.shrineId)){
     addChat(state,`✨ Stand beside ${shrine?`the ${shrine.name}`:"a lit shrine"} to slot a Sigil Art (weapon skill).`,"#FF9800");
     return false;
   }
   if(!isShrineLit(ensureSideways(state.player),shrine.id)){
     addChat(state,`✨ The ${shrine.name} is unlit — relight it before slotting a Sigil Art (weapon skill).`,"#FF9800");
     return false;
   }
   const blocker=shrineBlocker(state);
   if(blocker){ addChat(state,`✨ ${blocker}`,"#FF9800"); return false; }
 }
 arts.slotted=art?art.id:null;
 ensureKindled(state).artArmed=false;
 addChat(state,art
   ?`✨ Sigil Art (weapon skill) slotted: ${art.emoji} ${art.name} — ${art.printed} Tap ART (key R) to arm it.`
   :"✨ Sigil Art (weapon skill) unslotted — the ART button is hidden until you slot one at a lit shrine or your cottage.","#FFD98A");
 saveGameState(state);
 return true;
}

/** Arm/disarm the slotted art (free; cost is paid on the swing). Arming
 *  disarms a weapon special — the two never stack. */
export function armSigilArt(state:GameState):boolean{
 const k=ensureKindled(state),p=state.player;
 if(k.artArmed){ k.artArmed=false; addChat(state,"✨ Sigil Art (weapon skill) disarmed — nothing spent.","#FFD98A"); return true; }
 const arts=ensureSigilArts(state);
 const art=sigilArtById(arts.slotted);
 if(!art){
   addChat(state,"✨ No Sigil Art (weapon skill) slotted — learn one from a boss or quest, then slot it at a lit shrine or your cottage.","#FF9800");
   return false;
 }
 if(p.hp<=0||(p.frozenTicks??0)>0){
   addChat(state,`✨ You cannot arm ${art.name} right now.`,"#FF9800"); return false;
 }
 if(state.tick<k.artReadyTick){
   const secs=Math.ceil((k.artReadyTick-state.tick)*ART_TICK_SECONDS);
   addChat(state,`✨ ${art.name} is cooling down — ready in ${secs}s.`,"#FF9800"); return false;
 }
 p.specActive=false;
 k.artArmed=true;
 addChat(state,`✨ ${art.emoji} ${art.name} armed — your next attack pays ${art.cost}% Special Attack energy and starts its ${art.cooldownTicks}-tick cooldown.`,"#FFD700");
 return true;
}

/** Toggle the weapon special attack. Arming it disarms a Sigil Art, so
 *  the mutual exclusion holds from both directions (one chokepoint for
 *  every HUD spec button). Returns the new armed state. */
export function toggleSpecialAttack(state:GameState):boolean{
 const p=state.player;
 p.specActive=!p.specActive;
 if(p.specActive&&ensureKindled(state).artArmed){
   ensureKindled(state).artArmed=false;
   addChat(state,"✨ Weapon special armed — Sigil Art (weapon skill) disarmed; they cannot both be armed.","#FFD98A");
 }
 return p.specActive;
}

const isDummyTarget=(target:WorldEntity)=>target.type==="practice_dummy"||target.type==="poh_dummy";

/** Consume the armed art for one swing/cast. Practice dummies never
 *  trigger it (stays armed, nothing spent). Insufficient energy disarms
 *  and spends nothing. On success: pay, start cooldown, return the def. */
function consumeArmedArt(state:GameState,target:WorldEntity):SigilArtDef|null{
 const k=ensureKindled(state);
 if(!k.artArmed||isDummyTarget(target)) return null;
 k.artArmed=false;
 const art=sigilArtById(ensureSigilArts(state).slotted);
 if(!art) return null;
 const p=state.player;
 if((p.specEnergy??0)<art.cost){
   addChat(state,`✨ Not enough Special Attack energy for ${art.name} (needs ${art.cost}%, you have ${Math.floor(p.specEnergy??0)}%) — art disarmed, nothing spent.`,"#FF9800");
   return null;
 }
 p.specEnergy-=art.cost;
 k.artReadyTick=state.tick+art.cooldownTicks;
 addChat(state,`✨ Sigil Art (weapon skill): ${art.emoji} ${art.name}!`,"#FFD700");
 return art;
}

/** Landed-hit riders (totalDamage > 0, non-dummy). Amounts printed are
 *  the amounts actually applied. */
function applyArtOnLanded(state:GameState,art:SigilArtDef,target:WorldEntity,totalDamage:number):void{
 const p=state.player,k=ensureKindled(state);
 if(art.healFraction){
   const heal=Math.min(Math.floor(totalDamage*art.healFraction),Math.max(0,p.maxHp-p.hp));
   if(heal>0){ p.hp+=heal; addHitMarker(state,p.tileX,p.tileY,heal,true,false,undefined,"heal");
     addChat(state,`✨ ${art.name} healed you for ${heal} HP.`,"#A5D6A7"); }
 }
 if(target.currentHp>0&&!target.isDead){
   if(target.isBoss&&art.bossPoise){
     const eligible=(target.poiseBreaks??0)<POISE_MAX_BREAKS
       &&(target.frozenTicks??0)<=0&&state.tick>=(target.poiseGraceUntilTick??0);
     if(eligible){ gainPoise(state,target,art.bossPoise,false);
       addChat(state,`✨ ${art.name}: +${art.bossPoise} poise on ${target.name}.`,"#FFD98A"); }
     else addChat(state,`✨ ${art.name}: no poise gained — ${target.name} ${(target.poiseBreaks??0)>=POISE_MAX_BREAKS?"cannot be poise-broken again this spawn":(target.frozenTicks??0)>0?"is kneeling/frozen":`is in poise grace for ${Math.max(0,(target.poiseGraceUntilTick??0)-state.tick)} more tick(s)`}.`,"#FF9800");
   } else if(!target.isBoss&&art.staggerTicks){
     target.frozenTicks=Math.max(target.frozenTicks??0,art.staggerTicks);
     addChat(state,`✨ ${art.name} staggered ${target.name} for ${art.staggerTicks} ticks.`,"#FFD98A");
   }
 }
 if(art.grantsKindled){
   // Set after this hit resolved, so Kindled boosts the NEXT hit only.
   k.kindledUntilTick=state.tick+KINDLED_EXPIRY_TICKS;
   addChat(state,`🔥 ${art.name}: you are Kindled — your next landed hit within ${KINDLED_EXPIRY_TICKS} ticks deals +50%.`,"#FFD700");
 }
 if(art.refundSpec||art.refundRun){
   const specBefore=p.specEnergy??0,runBefore=p.runEnergy??0;
   if(art.refundSpec) p.specEnergy=Math.min(100,specBefore+art.refundSpec);
   if(art.refundRun) p.runEnergy=Math.min(100,runBefore+art.refundRun);
   addChat(state,`✨ ${art.name} refunded +${Math.floor((p.specEnergy??0)-specBefore)}% Special Attack energy and +${Math.floor((p.runEnergy??0)-runBefore)} Run Energy.`,"#A5D6A7");
 }
}

/** Central combat damage to hero: parry -> rally record -> hp -> death. Returns applied. */
export function damagePlayer(state:GameState,dmg:number,source?:WorldEntity|null,label?:string,cap?:number):number{
 const p=state.player,k=ensureKindled(state);
 if(dmg<=0||p.hp<=0) return 0;
 dmg=Math.max(1,Math.round(dmg*difficultyFor(p.difficulty).damageTaken));
 // B4: a Hollow Echo hit is capped at a quarter of max HP AFTER the
 // difficulty multiplier (the spawn-time maxHit cap alone let
 // Nightmare double it past the printed guarantee).
 const echoCap=source&&(source as any).hollowEchoTier?Math.max(1,Math.floor(p.maxHp*0.25)):undefined;
 const effCap=cap!==undefined&&echoCap!==undefined?Math.min(cap,echoCap):(cap??echoCap);
 if(effCap!==undefined)dmg=Math.min(dmg,effCap);
 // B8: the arm tick itself is inside the window (panic-tap case).
 if(state.tick>=k.parryArmedTick&&state.tick<=k.parryArmedUntilTick){
   k.parryArmedUntilTick=-1; k.parryReadyTick=state.tick+PARRY_SUCCESS_COOLDOWN;
   k.kindledUntilTick=state.tick+KINDLED_EXPIRY_TICKS; k.flashUntilMs=Date.now()+450;
   p.specEnergy=Math.min(100,(p.specEnergy??0)+PARRY_SPEC_GAIN);
   if(source&&!source.isDead){
     // Poise first (B9): gainPoise checks the boss's pre-existing
     // frozen/grace state; the stagger applied after must not block
     // this parry's own poise, and grace must block a second break.
     if(source.isBoss) gainPoise(state,source,25,true);
     source.frozenTicks=Math.max(source.frozenTicks??0,PARRY_STAGGER_TICKS);}
   addHitMarker(state,p.tileX,p.tileY,0,false,false,"PARRIED","parried");
   addChat(state,`🛡️ PARRIED${label?` ${label}`:""}! Attacker staggered ${PARRY_STAGGER_TICKS} ticks, +${PARRY_SPEC_GAIN}% Special Attack — you are Kindled (+50% next landed hit).`,"#FFD700");
   soundEngine.playKindledStinger("parry"); return 0;
 }
 k.rallyPool=Math.min(Math.ceil(p.maxHp/2),k.rallyPool+dmg,Math.max(0,p.maxHp-Math.max(0,p.hp-dmg)));
 k.rallyUntilTick=state.tick+RALLY_WINDOW_TICKS;
 state.lastPlayerDamageTick=state.tick;
 p.hp-=dmg; addXp(p,"endurance",dmg*2);
 addHitMarker(state,p.tileX,p.tileY,dmg,false,false,undefined,"player");
 if(p.hp<=0){p.hp=0;handlePlayerDeath(state);}
 return dmg;
}
export function gainPoise(state:GameState,target:WorldEntity,gain:number,fromParry=false):boolean{
 if(!target.isBoss||target.isDead||target.currentHp<=0) return false;
 if(target.poiseMax===undefined){target.poiseMax=poisePoolFor(target.maxHp);target.poise=0;target.poiseBreaks=0;}
 if((target.poiseBreaks??0)>=POISE_MAX_BREAKS) return false;
 // B9: grace/frozen gate every source, parry included — a parry during
 // the kneel used to force an immediate second break. (fromParry is
 // kept for call-site clarity; it no longer exempts anything.)
 void fromParry;
 if((target.frozenTicks??0)>0||state.tick<(target.poiseGraceUntilTick??0)) return false;
 target.poise=(target.poise??0)+gain; target.lastPoiseTick=state.tick;
 if(target.poise>=target.poiseMax&&target.currentHp>0){
   target.poiseBreaks=(target.poiseBreaks??0)+1;
   target.poise=0; target.poiseMax=Math.min(poisePoolFor(target.maxHp)*2,Math.ceil(target.poiseMax*1.25));
   target.frozenTicks=Math.max(target.frozenTicks??0,POISE_KNEEL_TICKS);
   target.poiseGraceUntilTick=state.tick+POISE_GRACE_TICKS;
   ensureKindled(state).kindledUntilTick=state.tick+KINDLED_EXPIRY_TICKS;
   addHitMarker(state,target.tileX,target.tileY,0,false,false,"POISE BREAK","poise");
   addChat(state,`⚖️ POISE BREAK! ${target.name} kneels for ${POISE_KNEEL_TICKS} ticks — you are Kindled (+50% next landed hit).`,"#FFD700");
   soundEngine.playKindledStinger("poise"); return true;
 }
 return false;
}
/** Difficulty damage-dealt, applied exactly once to a landed hit. */
function difficultyDealt(state:GameState,damage:number):number{
 return damage>0?Math.max(1,Math.round(damage*difficultyFor(state.player.difficulty).damageDealt)):damage;
}
function kindledBoost(state:GameState,damage:number):{damage:number;used:boolean}{
 const k=ensureKindled(state);
 damage=difficultyDealt(state,damage);
 if(damage>0&&state.tick<=k.kindledUntilTick){k.kindledUntilTick=-1;return{damage:Math.ceil(damage*KINDLED_BONUS),used:true};}
 return{damage,used:false};
}
function rallyOnLandedHit(state:GameState,total:number,isDummy:boolean){
 if(total<=0||isDummy)return; const k=ensureKindled(state),p=state.player;
 if(k.rallyPool>0&&state.tick<=k.rallyUntilTick){
  const heal=Math.min(Math.ceil(k.rallyPool/2),Math.max(0,p.maxHp-p.hp));
  if(heal>0){p.hp+=heal;k.rallyPool-=heal;addHitMarker(state,p.tileX,p.tileY,heal,true,false,`RALLY +${heal}`,"heal");
   addChat(state,`🔥 Ember Rally won back ${heal} HP (${k.rallyPool} ember HP left).`,"#FFAB91"); soundEngine.playKindledStinger("rally");}
 }
}

export function playerAttackNpc(state: GameState, target: WorldEntity) {
  if (target.isDead) return;
  const player = state.player;
  const weapon = getWeaponDef(player);

  // Check Magic Autocasting
  if (player.autocastSpell) {
    castSpell(state, player.autocastSpell, target);
    return;
  }

  let hitCount = 1;
  let accuracyMult = 1.0;
  let damageMult = 1.0;
  let isSpecHit = false;
  let art: SigilArtDef | null = null;

  // Execute Special Attack
  if (player.specActive && weapon?.specialAttackCost) {
    if (player.specEnergy >= weapon.specialAttackCost) {
      player.specEnergy -= weapon.specialAttackCost;
      player.specActive = false; // one activation, one special attack
      isSpecHit = true;
      addChat(state, `⚡ Special Attack: ${weapon.specialAttackName}!`, "#FFD700");

      const spec = SPECIAL_ATTACKS[weapon.id];
      if (spec) {
        hitCount = spec.hits ?? 1;
        accuracyMult = spec.acc ?? 1;
        damageMult = spec.dmg ?? 1;
      }
    } else {
      addChat(state, "You don't have enough Special Attack energy!", "#FF4444");
      player.specActive = false;
    }
  } else {
    // Sigil Art: mutual exclusion means a weapon special never shares
    // this swing; the art folds into the same multipliers.
    art = consumeArmedArt(state, target);
    if (art) { damageMult = art.dmgMult; accuracyMult = art.accMult; }
  }

  const baseMaxHit = calcMaxHit(player, target);
  const maxHit = art ? artMaxHit(baseMaxHit, art) : Math.floor(baseMaxHit * damageMult);
  const baseHitChance = calcHitChance(player, target);
  const hitChance = Math.min(ART_WEAPON_ACC_CAP, baseHitChance * accuracyMult);

  let totalDamage = 0;
  for (let i = 0; i < hitCount; i++) {
    let damage = 0;
    // A failed accuracy roll reads MISS; a landed 0 stays "0". Before, both
    // showed the same blue 0 and the player could not tell them apart.
    const missed = !(Math.random() < hitChance);
    if (!missed) {
      damage = Math.floor(Math.random() * (maxHit + 1));
    }
    // Art hits cannot crit and do not consume Kindled (no double-dip);
    // difficulty damage-dealt still applies, exactly once.
    const crit = art ? { damage, crit: false } : applyPlayerCrit(player, damage);
    damage = crit.damage;
    if (art) damage = difficultyDealt(state, damage);
    else { const kb = kindledBoost(state, damage); damage = kb.damage; if(kb.used) addChat(state,"🔥 Kindled hit +50%!","#FFD700"); (state as any)._kindledUsed=(state as any)._kindledUsed||kb.used; }
    if (crit.crit) addChat(state, `💥 Critical hit on ${target.name} for ${damage}!`, "#FFEE33");
    // XP/healing count damage actually dealt, not overkill on a corpse,
    // and later spec hits do not strike a target already dead.
    const applied = Math.min(damage, Math.max(0, target.currentHp));
    target.currentHp -= applied;
    totalDamage += applied;
    damage = applied;
    addHitMarker(state, target.tileX, target.tileY, damage, false, isSpecHit, missed ? "MISS" : crit.crit&&damage>0?"CRIT":art&&damage>0?`${art.emoji} ${damage}`:undefined, crit.crit&&damage>0?"crit":isSpecHit||art?"spec":missed?"miss":"hit");

    // Special attacks that drain life or run energy.
    const specFx = isSpecHit && weapon ? SPECIAL_ATTACKS[weapon.id] : undefined;
    if (specFx && damage > 0) {
      if (specFx.heal) {
        const heal = Math.floor(damage * 0.5);
        player.hp = Math.min(player.maxHp, player.hp + heal);
        addChat(state, `🩸 Blood Siphon healed you for ${heal} HP!`, "#E040FB");
      }
      if (specFx.run) {
        player.runEnergy = Math.min(100, (player.runEnergy ?? 100) + 30);
      }
    }
    if (target.currentHp <= 0) break;
  }

  { const isDummyT=isDummyTarget(target);
    if(totalDamage>0&&!isDummyT){
      // Art hits gain no ordinary poise: Tolling Bell's printed +poise
      // replaces it, so the per-cast poise cap is the printed number.
      if(!art) gainPoise(state,target,poiseGainFor(weapon?.attackSpeedTicks??4,totalDamage,isSpecHit,!!(state as any)._kindledUsed));
      if(art) applyArtOnLanded(state,art,target,totalDamage);
      rallyOnLandedHit(state,totalDamage,false);
    }
    (state as any)._kindledUsed=false; }
  soundEngine.playAttackSound(isSpecHit||art ? "spec" : (weapon?.attackRanged ? "ranged" : "melee"));
  if (totalDamage > 0) {
    soundEngine.playHitSound(isSpecHit, false);
    const style = player.combatStyle;
    const rangedWeapon = weaponIsRanged(player);
    // Early combat training bonus: below combat 20 a hit teaches 4x as much.
    // The first-ten-minutes probe measured 63.6 minutes from combat 9 to 10,
    // because a low-level hero misses most swings on a level-5 goblin. Quest
    // rewards are not boosted, so the story keeps its own pace.
    const early = (player.combatLevel ?? 3) < 20 ? 4 : 1;
    const isDummy = target.type === "practice_dummy" || target.type === "poh_dummy";
    if (isDummy) { /* safe practice: no XP */ }
    else if (rangedWeapon && style !== "DEFENSIVE") addXp(player, "ranged", Math.round(totalDamage * 4 * early));
    else if (style === "ACCURATE") addXp(player, "attack", Math.round(totalDamage * 4 * early));
    else if (style === "AGGRESSIVE") addXp(player, "strength", Math.round(totalDamage * 4 * early));
    else if (style === "DEFENSIVE") addXp(player, "defence", Math.round(totalDamage * 4 * early));
    if (!isDummy) addXp(player, "hitpoints", Math.round(totalDamage * 1.33 * early));
  }

  if (target.type === "poh_dummy") {
    target.currentHp = target.maxHp;
    const prevSpec = player.specEnergy ?? 0;
    const fullRecharge = getCottageBonuses(player).hasCombatDummy;
    player.specEnergy = fullRecharge ? 100 : Math.min(100, prevSpec + 25);
    if (player.specEnergy > prevSpec) {
      addChat(state, `🎯 Combat dummy strike recharged your Special Attack (${player.specEnergy}%).`, "#00E5FF");
    }
    return;
  }

  if (target.currentHp <= 0) {
    target.currentHp = 0;
    target.isDead = true;
    target.deadTicks = 0;
    handleNpcDeath(state, target);
  }
}

export function castSpell(state: GameState, spellId: string, target: WorldEntity) {
  const player = state.player;
  if (target.isDead) return;
  const SPELLS: Record<string, { runes: [string, number][]; label: string; baseMax: number; perLevels: number; baseXp: number; freezeTicks: number; sound: string; color: string; emoji: string }> = {
    glacial_barrage: { runes: [["water_rune", 6], ["death_rune", 4], ["blood_rune", 2]], label: "Glacial Barrage", baseMax: 26, perLevels: 5, baseXp: 52, freezeTicks: 8, sound: "glacial_barrage", color: "#00E5FF", emoji: "❄️" },
    fire_blast: { runes: [["fire_rune", 4], ["air_rune", 3], ["chaos_rune", 1]], label: "Fire Blast", baseMax: 16, perLevels: 6, baseXp: 35, freezeTicks: 0, sound: "fire_blast", color: "#FF5722", emoji: "🔥" },
    wind_strike: { runes: [["air_rune", 1], ["mind_rune", 1]], label: "Wind Strike", baseMax: 8, perLevels: 8, baseXp: 10, freezeTicks: 0, sound: "wind_strike", color: "#81D4FA", emoji: "💨" },
  };
  const spell = SPELLS[spellId] ?? SPELLS.wind_strike;
  for (const [rune, qty] of spell.runes) {
    if (countItem(player, rune) < qty) {
      addChat(state, `You need ${spell.runes.map(([r, q]) => `${q} ${getItem(r).name}`).join(", ")} for ${spell.label}!`, "#FF4444");
      return;
    }
  }
  for (const [rune, qty] of spell.runes) removeFromInventory(player, rune, qty);

  const magLevel = getSkillLevel(player, "magic");
  const magicBonus = getEquipmentBonus(player, "attackMagic");
  // Spells can splash: magic level + gear vs the target's magic defence.
  // (Before, every cast hit and Glacial Barrage froze even on a 0.)
  const magicDef = target.defenceLevel + Math.floor((target.magicDefBonus ?? target.defBonus ?? 0) / 2);
  let hitChance = Math.max(0.4, Math.min(ART_SPELL_ACC_CAP, 0.75 + (magLevel + magicBonus - magicDef) * 0.003));
  let maxDamage = spell.baseMax + Math.floor(magLevel / spell.perLevels) + Math.floor(magicBonus / 10);
  // Astral Surge promises +25% magical surge in the sigil panel.
  if (player.activeSigils?.includes("sigil_astral_surge")) maxDamage = Math.floor(maxDamage * 1.25);
  // Sigil Art consumes only after the rune check above, so a rune-short
  // cast never eats the art. Same no-crit/no-Kindled rule as weapon hits.
  const art = consumeArmedArt(state, target);
  if (art) {
    hitChance = Math.min(ART_SPELL_ACC_CAP, hitChance * art.accMult);
    maxDamage = artMaxHit(maxDamage, art);
  }
  let damage = 0;
  const hit = Math.random() < hitChance;
  if (hit) {
    damage = Math.floor(Math.random() * (maxDamage + 1));
    if (art) damage = difficultyDealt(state, damage);
    else {
      damage = applyPlayerCrit(player, damage).damage;
      damage = kindledBoost(state, damage).damage;
    }
    damage = Math.min(damage, Math.max(0, target.currentHp));
  }
  target.currentHp -= damage;
  if (hit && spell.freezeTicks > 0 && target.currentHp > 0 && !(target.frozenTicks && target.frozenTicks > 0)) {
    // Bosses shrug freeze off faster, and a frozen target cannot be
    // re-frozen: autocast (5 ticks) must not perma-lock a boss at 8 ticks.
    target.frozenTicks = target.isBoss ? Math.min(3, spell.freezeTicks) : spell.freezeTicks;
  }
  soundEngine.playMagicCast(spell.sound);
  addHitMarker(state, target.tileX, target.tileY, damage, false, false, hit ? (art&&damage>0?`${art.emoji} ${damage}`:undefined) : "MISS", hit?(art?"spec":"hit"):"miss");
  if(damage>0&&!isDummyTarget(target)){
    if(!art) gainPoise(state,target,poiseGainFor(5,damage,false,false,true));
    if(art) applyArtOnLanded(state,art,target,damage);
    rallyOnLandedHit(state,damage,false);
  }
  const isDummy = target.type === "practice_dummy" || target.type === "poh_dummy";
  if (!isDummy) {
    addXp(player, "magic", damage * 4 + spell.baseXp);
    addXp(player, "hitpoints", Math.floor(damage * 1.33));
  }
  addChat(state, hit
    ? `${spell.emoji} ${spell.label} struck ${target.name} for ${damage} damage!${spell.freezeTicks ? ` Frozen ${target.frozenTicks ?? 0} ticks.` : ""}`
    : `${spell.emoji} ${spell.label} splashed off ${target.name}.`, spell.color);

  if (target.type === "poh_dummy") {
    target.currentHp = target.maxHp;
    const prevSpec = player.specEnergy ?? 0;
    const fullRecharge = getCottageBonuses(player).hasCombatDummy;
    player.specEnergy = fullRecharge ? 100 : Math.min(100, prevSpec + 25);
    if (player.specEnergy > prevSpec) {
      addChat(state, `🎯 Combat dummy strike recharged your Special Attack (${player.specEnergy}%).`, "#00E5FF");
    }
    return;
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
  // Shrine spawn protection: 5 ticks after shrine travel / death wake.
  if (state.tick < (state.shrineProtectionUntilTick ?? 0)) {
    addHitMarker(state, player.tileX, player.tileY, 0, false, false, "SHELTERED");
    return;
  }

  // Boss Dragonfire handling for Embermaw
  if (npc.type === "boss_embermaw" || npc.type === "boss_elvarg") {
    const hasAntiDragonShield = player.equipment.SHIELD === "dragonscale_shield" || player.equipment.SHIELD === "anti_dragon_shield";
    let damage = Math.floor(Math.random() * 26) + 4;
    if (hasAntiDragonShield) {
      damage = Math.floor(damage * 0.15); // Shield absorbs 85% of dragonfire!
      addChat(state, "🛡️ Your Dragonscale Shield absorbs the incinerating dragonfire!", "#4CAF50");
    } else {
      addChat(state, "🔥 EMBERMAW'S DRAGONFIRE ROASTS YOU! Equip an Dragonscale Shield!", "#FF1744");
    }
    damage = mitigatePlayerDamage(player, damage, "fire");
    soundEngine.playHitSound(false, true);
    damagePlayer(state, damage, npc, "dragonfire");
    return;
  }

  let damage = 0;
  // deriveStats calls it dodgeChance; reading a nonexistent "evasion"
  // field meant dodge (levels, affixes, sigils, sheet %) never happened.
  const dodge = frac(playerDerivedStats(player).dodgeChance);
  const dodged = dodge !== null && Math.random() < Math.min(0.35, dodge);
  if (dodged) addXp(player, "wardcraft", 4); // Wardcraft trains by warding blows
  const npcHitChance = Math.max(0.25, Math.min(0.9,
    0.6 + ((npc.attackLevel ?? 1) - getSkillLevel(player, "defence")) * 0.003));
  let missed = false;
  if (!dodged) {
    if (Math.random() < npcHitChance) {
      damage = Math.floor(Math.random() * (npc.maxHit + 1));
    } else {
      missed = true;
    }
  }
  const styleKey = npc.attackStyle === "RANGED" ? "defenceRanged"
    : npc.attackStyle === "MAGIC" ? "defenceMagic" : "defenceMelee";
  const defBonus = Math.max(getEquipmentBonus(player, styleKey as any), getEquipmentBonus(player, "defenceBonus"));
  if (defBonus > 0 && damage > 0) {
    damage = Math.max(0, damage - Math.floor(defBonus / 10));
  }
  damage = mitigatePlayerDamage(player, damage);
  if (damage > 0) soundEngine.playHitSound(false, true);
  if (dodged || missed || damage <= 0) {
    addHitMarker(state, player.tileX, player.tileY, 0, false, false,
      dodged ? "DODGED" : "MISS", dodged ? "dodged" : "miss");
  } else damagePlayer(state, damage, npc);
}

function handleNpcDeath(state: GameState, npc: WorldEntity) {
  // Story/bounty kill hook first: objectives may target entities with no
  // combat config, and progress must count even then.
  storyOnKill(state, npc.type, npc.id);
  // Tutorial step changes before the config check, so a kill always counts.
  const config = COMBAT_NPCS[npc.npcId ?? npc.type];
  if (!config) return;
  addChat(state, `🏆 ${npc.name} has been defeated!`, "#4CAF50");
  if (npc.type === "boss_hearth_wisp") {
    // Summoned mini-boss (not a Boss Codex boss): record the defeat and make
    // sure the entity never respawns on its own.
    state.player.offering = recordDefeat(state.player.offering, "hearth_wisp");
    npc.respawnTicks = 999999;
    addChat(state, "🔥 The Hearth Wisp fades. The Hearth Wisp Ember is yours — guaranteed on every defeat.", "#FFD700");
  }
  recordBossDefeat(state, npc.type);
  { const rem=onBossDefeated(ensureDeepening(state),npc.type); state.player.deepening=rem.state;
    if(rem.outcome==="choice-pending") addChat(state,`🪨 ${bossCodexEntry(npc.type)?.name??npc.name} leaves two remnants — choose 1 of 2 in Journal → Deepening first — only then does defeating it again earn the other (a rematch before choosing earns nothing).`,"#FFD700");
    if(rem.outcome==="earned-other"&&rem.remnant) addChat(state,`🪨 Remnant earned: ${rem.remnant.name} — ${rem.remnant.printed}`,"#FFD700"); }
  // Hunting (companion skill): tracking/quarry knowledge from every kill,
  // paced by the same kills that pace combat/Slayer.
  addXp(state.player, "hunting", Math.max(1, Math.floor(config.hp * 0.5)));
  if (npc.type === "boss_verza" && state.player.thornsRaidState)
    state.player.thornsRaidState.completed = false; // fresh kill, fresh chest
  if (npc.id.startsWith("crypt_warden_")) {
    state.player.cryptState.wardensDefeated[npc.id] = true;
    const down = Object.keys(state.player.cryptState.wardensDefeated).length;
    addChat(state, `⚰️ Crypt Warden defeated (${Math.min(down, 6)}/6).`, "#FFD700");
  }

  if (npc.type === "giant_rat" && state.player.tutorialStep === 6) {
    state.player.tutorialStep = 7;
    addChat(state, "Tutorial Update: You defeated a Giant Rat! Talk to the Combat Instructor.", "#FFD700");
  }

  // Kill counters feed Battle Honours and the Bestiary.
  recordNpcKill(state, npc.type);

  // Slayer Task Tracker Hook
  if (state.player.slayerTask && (state.player.slayerTask.monsterType === npc.type || state.player.slayerTask.monsterType === npc.npcId)) {
    state.player.slayerTask.countRemaining--;
    addXp(state.player, "slayer", Math.floor(config.hp * 1.5));
    if (state.player.slayerTask.countRemaining <= 0) {
      const pts = state.player.slayerTask.pointsReward;
      const xp = state.player.slayerTask.xpReward;
      state.player.slayerPoints += pts;
      const grantedXp = addXp(state.player, "slayer", xp);
      addChat(state, `🎉 SLAYER TASK COMPLETE: You earned +${pts} Slayer Points and +${formatXpGrant(grantedXp)} Slayer XP!`, "#FFD700");
      soundEngine.playQuestCompleteFanfare();
      state.player.slayerTask = null;
    } else {
      addChat(state, `🗡️ Slayer Bounty: ${state.player.slayerTask.countRemaining}x ${state.player.slayerTask.monsterName} remaining.`, "#00E5FF");
    }
  }

  // Emberkin Ember Caves Wave Progress Hook
  if (state.zoneId === "ember_caves" && state.player.emberCave.active) {
    state.player.emberCave.killsThisWave++;
    if (state.player.emberCave.killsThisWave >= state.player.emberCave.totalKillsNeeded) {
      // Wave cleared!
      const currentWave = state.player.emberCave.wave;
      if (currentWave >= state.player.emberCave.totalWaves) {
        // Defeated Magmaw the Titan on Wave 10!
        addChat(state, "🏆 INCREDIBLE TRIUMPH! You conquered the Emberkin Ember Caves and defeated Magmaw the Titan!", "#FFD700");
        addToInventory(state.player, "ember_cape", 1);
        addToInventory(state.player, "ember_tokens", 8000);
        soundEngine.playQuestCompleteFanfare();
        state.player.emberCave.active = false;
        state.player.emberCave.wave = 0;
      } else {
        addChat(state, `🔥 Wave ${currentWave} Cleared! Preparing next wave...`, "#00FF80");
        state.player.emberCave.emberTokensEarned += currentWave * 50;
        addToInventory(state.player, "ember_tokens", currentWave * 50);
        soundEngine.playMinigameWave();
        setTimeout(() => {
          // Only advance the run this kill belonged to: leaving and
          // re-entering inside 1.5s must not skip the fresh wave 1.
          const ec = state.player.emberCave;
          if (state.zoneId === "ember_caves" && ec.active && ec.wave === currentWave
              && ec.killsThisWave >= ec.totalKillsNeeded) {
            spawnEmberCavesWave(state, currentWave + 1);
          }
        }, 1500);
      }
    }
  }

  // Gloom kills pay richer (printed): variants drop bonus coins of
  // half their base HP; a Hollow Echo pays 25 per tier + combat level.
  const echoTier = (npc as any).hollowEchoTier as number | undefined;
  if (echoTier) {
    const bonus = hollowEchoBonusCoins(echoTier, state.player.combatLevel ?? 3);
    if (addToInventory(state.player, "coins", bonus)) {
      addChat(state, `👻 The Hollow Echo unravels into ${bonus} bonus coins.`, "#CE93D8");
    } else {
      // B11: full bag must not silently eat the printed bonus.
      dropItemOnGround(state, "coins", bonus, npc.tileX, npc.tileY);
      addChat(state, `👻 The Hollow Echo unravels into ${bonus} bonus coins — your bag is full, so they drop at your feet.`, "#CE93D8");
    }
    // Victory buys a real window (research): pressure resets and the
    // next 200 ticks are immune, stored as negative gloomTicks.
    if (state.player.sideways) {
      state.player.sideways.gloomTicks = -ECHO_KILL_IMMUNITY_TICKS;
      addChat(state, `🌑 The Gloom loses your scent: pressure reset, ${ECHO_KILL_IMMUNITY_TICKS} ticks (~2 min) of immunity.`, "#CE93D8");
    }
  } else if ((npc as any).gloomVariant) {
    const bonus = gloomBonusCoins(config.hp);
    if (addToInventory(state.player, "coins", bonus)) {
      addChat(state, `🌑 Gloom-rich kill: +${bonus} bonus coins.`, "#CE93D8");
    } else {
      dropItemOnGround(state, "coins", bonus, npc.tileX, npc.tileY);
      addChat(state, `🌑 Gloom-rich kill: +${bonus} bonus coins — your bag is full, so they drop at your feet.`, "#CE93D8");
    }
    // Fighting through is noticed faster than sneaking (printed).
    if (state.player.sideways?.inGloom && !isGloomSafeZone(state.zoneId)) {
      state.player.sideways.gloomTicks += PRESSURE_PER_GLOOM_KILL;
    }
  }

  // Drops: loot.ts tables (always + boss/legacy table + rare table +
  // riddle scrolls + affixed gear), announced by rarity in lootEngine.
  rollAndDropKillLoot(state, npc.type, npc.tileX, npc.tileY);
}

/**
 * Boss Codex unlock: first defeat of a catalogued boss records it in
 * defeatedBosses (and mirrors a "boss:<id>" entry into codexUnlocked).
 * Repeat kills are no-ops. Returns true only on the first defeat.
 */
export function recordBossDefeat(state: GameState, bossType: string): boolean {
  const entry = bossCodexEntry(bossType);
  if (!entry) return false;
  const player = state.player;
  if (!Array.isArray(player.defeatedBosses)) player.defeatedBosses = [];
  if (player.defeatedBosses.includes(entry.id)) return false;
  player.defeatedBosses.push(entry.id);
  player.dimming = earnSight(applyDimmingDeed(player.dimming ?? defaultDimmingState(), state.zoneId, "boss_defeated").state, "boss_first", entry.id).state;
  if (!Array.isArray(player.codexUnlocked)) player.codexUnlocked = [];
  const codexKey = `boss:${entry.id}`;
  if (!player.codexUnlocked.includes(codexKey)) player.codexUnlocked.push(codexKey);
  { const n=player.defeatedBosses.length; if(n===4||n===9){ const before=player.oathFlaskCharges??flaskMaxFor(n-1); player.oathFlaskCharges=Math.min(flaskMaxFor(n),before+1); addChat(state,`🧪 Oath Flask upgraded: ${flaskMaxFor(n)} charges (new charge filled).`,"#A5D6A7"); } }
  addChat(state, `📖 Boss Codex unlocked: ${entry.name}. Display ${entry.trophyName} in your Hero's Cottage Trophy Hall.`, "#FFD700");
  const art=sigilArtForBoss(entry.id);
  if(art) grantSigilArt(state,art.id);
  return true;
}

/**
 * Choose which defeated boss's trophy stands on the cottage plinth
 * (null clears it). Only defeated bosses may be displayed; the choice
 * is saved immediately so it survives a crash before the next autosave.
 */
export function setDisplayedTrophy(state: GameState, bossId: string | null): boolean {
  const player = state.player;
  if (bossId !== null && !(isBossCodexId(bossId) && (player.defeatedBosses ?? []).includes(bossId))) {
    addChat(state, "🏆 Defeat that boss first — only earned trophies can be displayed.", "#FF9800");
    return false;
  }
  player.displayedTrophy = bossId;
  // B1 desync: the cottage plinth IS museum trophy slot 1 — keep
  // hearth.trophySlots[0] in step (moving the trophy off any other
  // plinth) so journal museum and cottage plinth never disagree.
  {
    const hearth = sanitizeHearthState(player.hearth ?? defaultHearthState(), player as any);
    if (bossId) {
      const from = hearth.trophySlots.indexOf(bossId);
      if (from > 0) hearth.trophySlots[from] = null;
    }
    hearth.trophySlots[0] = bossId;
    player.hearth = hearth;
  }
  if (bossId) {
    const entry = bossCodexEntry(bossId);
    addChat(state, `🏆 ${entry?.trophyName ?? "Trophy"} now stands in your cottage Trophy Hall.`, "#FFD700");
  }
  saveGameState(state);
  return true;
}

/** Items that are never lost on death because the story depends on them. */
export const QUEST_ITEMS = new Set([
  "ghostspeak_amulet",
  "golden_skull",
  "dragonscale_shield",
  "anti_dragon_shield",
  "top_quality_flour",
  "super_fresh_egg",
  "fresh_milk",
]);

/** True once an Ashen hero has fallen: death is final, in-session too. */
export function isFallenHero(state: GameState): boolean {
  return state.player.oathModes?.status === "fallen";
}

export function handlePlayerDeath(state: GameState) {
  // A fallen Ashen hero stays fallen. The tick re-calls this while
  // hp<=0, so without this guard the tick after ashenDeath fell
  // through to the ordinary respawn and resurrected the hero.
  if (isFallenHero(state)) { state.player.hp = 0; return; }
  // Sigil Art: armed clears on death (no energy was spent yet); the
  // cooldown keeps ticking and survives the Kindled reset below.
  const artReadyTick=ensureKindled(state).artReadyTick;
  ensureKindled(state).artArmed=false;
  state.player.dimming = applyDimmingDeed(state.player.dimming ?? defaultDimmingState(), state.zoneId, "death").state;
  state.player.deepening = recordExpeditionDeath(ensureDeepening(state));
  { const oath=ensureOathModes(state.player);
    if(oath.mode==="ashen"&&oath.status!=="fallen"){ ashenDeath(state); return; }
    state.player.oathModes=recordOrdinaryDeath(oath); }
  // Death steps you back first: respawn is always in the waking world
  // and Gloom pressure resets to 0 (printed in GLOOM_RULES_TEXT and
  // SHRINE_RULES — one rule everywhere; the gravestone is the cost).
  exitGloom(state, false);
  if (state.player.sideways) state.player.sideways.gloomTicks = 0;
  const player = state.player;
  // New players who die on Starter Isle respawn there with everything,
  // so they cannot be stranded on the mainland without finishing training.
  const onTutorial = state.zoneId === "starter_isle" && (player.tutorialStep ?? 0) < 7;
  // Wake point (shrines.ts): the chosen lit shrine, else Brindle Plaza.
  // Tutorial deaths always wake with the Guide, shrine or not.
  const wake = onTutorial ? null : wakeShrine(player.sideways);
  soundEngine.playPlayerDeath();
  addChat(state, onTutorial
    ? "Oh dear, you have died! The Starter Isle Guide patches you up."
    : wake
      ? `Oh dear, you have died! You wake at the ${wake.name} in ${wake.zoneName}...`
      : "Oh dear, you have died! Respawning in Brindle Plaza...", "#FF4444");
  player.hp = player.maxHp;
  player.prayer = player.maxPrayer;
  refillOathFlask(state); state.kindled=freshKindled(); state.kindled.artReadyTick=artReadyTick;
  if (onTutorial) {
    player.tileX = state.zone.spawnTileX;
    player.tileY = state.zone.spawnTileY;
    state.path = [];
    state.combatTargetId = null;
    saveGameState(state);
    return;
  }
  // Keep quest items plus the 3 most valuable other stacks
  const items: { itemId: string; amount: number; value: number; affix?: any }[] = [];
  const kept: { itemId: string; amount: number; affix?: any }[] = [];
  for (const slot of player.inventory) {
    if (!slot) continue;
    if (QUEST_ITEMS.has(slot.itemId)) kept.push(slot);
    // Rank by total stack value: a 1,000,000-coin stack outranks one shark.
    else items.push({ ...slot, value: getItem(slot.itemId).value * slot.amount });
  }
  // Death penalty (progression.ts DEATH_PENALTY): quest-critical items are
  // NEVER lost; the most valuable stacks are kept; the rest go to a
  // reclaimable gravestone (banker / Town Guard), plus any coin loss.
  const penalty = deathPenalty;
  const deathZone = state.zoneId;
  items.sort((a, b) => b.value - a.value);
  player.inventory = new Array(28).fill(null);
  const restore = (i: { itemId: string; amount: number; affix?: any }) => {
    if (i.affix) {
      const idx = player.inventory.findIndex(x => x === null);
      if (idx !== -1) { player.inventory[idx] = { itemId: i.itemId, amount: i.amount, affix: i.affix } as any; return; }
    }
    addToInventory(player, i.itemId, i.amount);
  };
  for (const k of kept) restore(k);
  const keepCount = Math.min(penalty.keepItems, items.length);
  for (let i = 0; i < keepCount; i++) restore(items[i]);
  const lostItems = items.slice(keepCount).map(i => ({ itemId: i.itemId, amount: i.amount, ...(i.affix ? { affix: i.affix } : {}) }));
  if (lostItems.length > 0 && penalty.gravestone) {
    // An expired gravestone has crumbled; dying again must not resurrect
    // its items under a fresh timer.
    const prev = player.gravestone && !(player.gravestone.expiresAt && Date.now() > player.gravestone.expiresAt)
      ? player.gravestone : null;
    const merged = [...(prev?.items ?? [])];
    for (const li of lostItems) {
      const ex = !(li as any).affix && merged.find(m => m.itemId === li.itemId && !(m as any).affix);
      if (ex) ex.amount += li.amount; else merged.push({ ...li });
    }
    player.gravestone = {
      items: merged, zoneId: deathZone, deaths: (prev?.deaths ?? 0) + 1,
      expiresAt: Date.now() + penalty.gravestoneMinutes * 60_000,
      // Carried-over items keep their paid fee; new items restart it only
      // when nothing was carried over.
      ...(prev?.feePaid ? { feePaid: true } : {}),
    };
    addChat(state, `🪦 You kept your ${keepCount} most valuable items, equipped gear, and all quest items. ${lostItems.length} stack${lostItems.length === 1 ? "" : "s"} rest${lostItems.length === 1 ? "s" : ""} under your gravestone in ${deathZone.replace(/_/g, " ")} for ${penalty.gravestoneMinutes} minutes — reclaim free there, or pay a fee at the Banker or Town Guard. No XP was lost.`, "#FF9800");
  } else if (lostItems.length > 0) {
    addChat(state, `You kept your ${keepCount} most valuable items and quest items. ${lostItems.length} other stack${lostItems.length === 1 ? " was" : "s were"} lost.`, "#FF9800");
  }
  // Wake at the chosen shrine (changeZone even in the same zone, so
  // the zone's creatures reset as they do on any death), falling back
  // to Brindle Plaza if a zone gate refuses the shrine's zone.
  if (wake && changeZone(state, wake.zoneId)) {
    player.tileX = wake.arriveX;
    player.tileY = wake.arriveY;
  } else {
    if (wake) addChat(state, `🏮 The ${wake.name} could not receive you, so you wake in Brindle Plaza instead.`, "#FF9800");
    changeZone(state, "brindle_mainland");
    player.tileX = state.zone.spawnTileX;
    player.tileY = state.zone.spawnTileY;
  }
  state.path = [];
  state.combatTargetId = null;
  state.shrineProtectionUntilTick = state.tick + 5;
  if (!onTutorial) {
    addChat(state, wake
      ? `🏮 Wake point: the ${wake.name}. Change it any time in the journal (Factions tab) or at a lit shrine.`
      : "🏮 Wake point: Brindle Plaza. Relight a shrine to wake there instead — the journal lists all 13.", "#FFD98A");
  }
  // Persist the death at once: a crash in the autosave window must not
  // restore the pre-death pack while the gravestone also holds the items.
  saveGameState(state);
}

/** Reclaim gravestone items for a fee (% of value, in coins). Save-safe. */
export function reclaimGravestone(state: GameState): boolean {
  const player = state.player;
  const grave = player.gravestone;
  if (!grave || grave.items.length === 0) {
    addChat(state, "🪦 You have no gravestone to reclaim.", "#AAA");
    return false;
  }
  if (grave.expiresAt && Date.now() > grave.expiresAt) {
    player.gravestone = null;
    addChat(state, "🪦 Your gravestone has crumbled — the unreclaimed items are lost.", "#FF4444");
    saveGameState(state);
    return false;
  }
  // Work out what fits before charging: a full pack must not pay the fee
  // and receive nothing, and a partial reclaim pays once, not per trip.
  const freeSlots = player.inventory.filter((slot) => slot === null).length;
  const fitsSomething = grave.items.some((item) =>
    getItem(item.itemId).isStackable
      ? freeSlots > 0 || player.inventory.some((slot) => slot?.itemId === item.itemId)
      : freeSlots > 0);
  if (!fitsSomething) {
    addChat(state, "🪦 Your pack is full — make room first. No fee was charged and your items stay safe under the stone.", "#FF9800");
    return false;
  }
  const fee = state.zoneId === grave.zoneId || grave.feePaid ? 0 : deathReclaimFee(player);
  if (fee > 0 && countItem(player, "coins") < fee) {
    addChat(state, `🪦 Reclaiming your gravestone costs ${fee} coins — you cannot afford it yet. Your items stay safe under the stone.`, "#FF9800");
    return false;
  }
  if (fee > 0) removeFromInventory(player, "coins", fee);
  const remaining: typeof grave.items = [];
  for (const item of grave.items) {
    if ((item as any).affix) {
      const idx = player.inventory.findIndex(x => x === null);
      if (idx === -1) remaining.push(item);
      else player.inventory[idx] = { itemId: item.itemId, amount: item.amount, affix: (item as any).affix } as any;
    } else if (getItem(item.itemId).isStackable) {
      if (!addToInventory(player, item.itemId, item.amount)) remaining.push(item);
    } else {
      // Non-stackable gear takes one slot each; a merged gravestone stack
      // must not collapse back into a single slot.
      let left = item.amount;
      while (left > 0 && addToInventory(player, item.itemId, 1)) left--;
      if (left > 0) remaining.push({ itemId: item.itemId, amount: left });
    }
  }
  player.gravestone = remaining.length > 0
    ? { ...grave, items: remaining, feePaid: true }
    : null;
  addChat(state, remaining.length > 0
    ? `🪦 Reclaimed what fit${fee ? ` (-${fee} coins)` : ""}. ${remaining.length} stack(s) remain under your gravestone — make room and return; no further fee.`
    : `🪦 Gravestone reclaimed${fee ? ` (-${fee} coins)` : ""}. Everything is back in your pack.`, "#00FF80");
  saveGameState(state);
  return true;
}

export function changeZone(state: GameState, zoneId: string): boolean {
  const gate = canEnterZone(state, zoneId);
  if (!gate.ok) {
    addChat(state, gate.message, "#FF9800");
    return false;
  }
  if (gate.message) addChat(state, gate.message, "#FF9800"); // signposted gate
  // Portals, ferries and teleports step you back first (printed rule);
  // pressure keeps decaying in the new zone.
  if (state.player.sideways?.inGloom) {
    exitGloom(state, false);
    addChat(state, "🏮 Leaving steps you back into the waking world.", "#FFD98A");
  }
  const zone = getZone(zoneId);
  state.zoneId = zoneId;
  state.zone = zone;
  state.entities = spawnEntities(zone, state.player.oathModes?.cycle ?? 0);
  state.groundItems = [];
  state.hitMarkers = [];
  state.dangerTiles = [];
  state.path = [];
  state.combatTargetId = null;
  state.skillingTargetId = null;
  state.player.tileX = zone.spawnTileX;
  state.player.tileY = zone.spawnTileY;
  addChat(state, `📍 Entered ${zone.name}`, "#FFD700");
  storyOnVisit(state, zoneId);
  applyExpeditionScaling(state);
  noteLedgerVisit(state, zoneId);
  return true;
}

const HOME_TELEPORT_COOLDOWN_TICKS = 50; // 30s cooldown

export function homeTeleport(state: GameState): boolean {
  const player = state.player;
  if (player.emberCave?.active || player.raidState?.active || player.thornsRaidState?.active) {
    addChat(state, "⚠️ Exit or finish your active instance before casting Home Teleport!", "#FF9800");
    return false;
  }
  if (state.zoneId === "deep_emberwilds") {
    addChat(state, "🚫 Deep Emberwilds wards jam Home Teleport! Head south past the ditch.", "#FF4444");
    return false;
  }
  const readyAt = state.homeTeleportReadyTick ?? 0;
  if (state.tick < readyAt) {
    const secs = Math.max(1, Math.ceil((readyAt - state.tick) * 0.6));
    addChat(state, `⏳ Home Teleport is recharging (${secs}s remaining).`, "#FF9800");
    return false;
  }
  if (!changeZone(state, "brindle_mainland")) return false;
  state.homeTeleportReadyTick = state.tick + HOME_TELEPORT_COOLDOWN_TICKS;
  soundEngine.playMagicCast("wind_strike");
  addChat(state, "🏠 Home Teleport whisked you back to Brindle Town!", "#00E5FF");
  return true;
}

export function dropInventoryItem(state: GameState, slotIndex: number): boolean {
  const player = state.player;
  if (slotIndex < 0 || slotIndex >= player.inventory.length) return false;
  const slot = player.inventory[slotIndex];
  if (!slot) return false;
  if (isBoundItem(slot.itemId)) {
    addChat(state, "🔒 Bound items cannot be dropped.", "#FFD700");
    return false;
  }
  const def = getItem(slot.itemId);
  const affix = (slot as any).affix;
  const displayName = affix?.displayName ?? def.name;
  state.groundItems.push({
    id: `ground_drop_${Date.now()}_${Math.random()}`,
    itemId: slot.itemId,
    name: displayName,
    qty: slot.amount,
    tileX: player.tileX,
    tileY: player.tileY,
    value: def.value,
    despawnTick: state.tick + 200,
    rarity: affix?.rarity ?? def.tier,
    ...(affix ? { affix } : {}),
  });
  player.inventory[slotIndex] = null;
  addChat(state, `🗑️ Dropped ${slot.amount > 1 ? `${slot.amount}x ` : ""}${displayName}.`, "#BDBDBD");
  soundEngine.playUiClick();
  return true;
}

export function pickupGroundItem(state: GameState, item: GroundItem) {
  const player = state.player;
  const affix = (item as any).affix;
  if (affix) {
    // The affixed instance gets its own slot: attaching it to a pre-existing
    // plain stack would affix the whole stack (or the wrong copy).
    const idx = player.inventory.findIndex(s => s === null);
    if (idx === -1) {
      addChat(state, "Your inventory is full!", "#FF4444");
      return;
    }
    player.inventory[idx] = { itemId: item.itemId, amount: item.qty, affix } as any;
  } else if (!addToInventory(player, item.itemId, item.qty)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  recordCollection(state, item.itemId, item.qty);
  state.groundItems = state.groundItems.filter(g => g.id !== item.id);
  addChat(state, `You picked up ${item.qty}x ${item.name}.`, "#FFD700");
}

/** Governing skill for a bare levelRequirement (see equipItem). */
export function equipSkillFor(def: ReturnType<typeof getItem>): string {
  if (def.id === "dragon_pickaxe") return "Mining";
  if (def.slot === "WEAPON") {
    if ((def.attackRanged ?? 0) > 0 && !(def.attackSlash || def.attackCrush || def.attackStab)) return "Ranged";
    if ((def.attackMagic ?? 0) > 0 && !(def.attackSlash || def.attackCrush || def.attackStab)) return "Magic";
    return "Attack";
  }
  if (def.id.includes("dragonhide")) return "Ranged";
  return "Defence";
}

export function equipItem(state: GameState, slotIndex: number) {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return;
  const def = getItem(slot.itemId);
  if (!def.slot) return;
  // Check level requirement. Many prestige items carry a bare
  // levelRequirement with no skill named; infer the governing skill from
  // the item instead of silently ignoring the requirement.
  if (def.levelRequirement && def.levelRequirement > 1) {
    const skill = def.skillRequirement ?? equipSkillFor(def);
    const lvl = getSkillLevel(player, skill);
    if (lvl < def.levelRequirement) {
      addChat(state, `You need ${def.levelRequirement} ${skill} to equip this.`, "#FF4444");
      return;
    }
  }
  // Dragon equipment check for Embermaw's Fall quest
  if (slot.itemId.startsWith("dragon_") && !isQuestDone(player, "act2_fall_of_embermaw")) {
    addChat(state, "You must complete the 'Embermaw's Fall' quest to equip Dragon weaponry and plate armor!", "#FF4444");
    return;
  }
  // Swap (affix instances travel with their item). Equipping takes ONE
  // from a stack: equipping 50 arrows used to delete 49 of them.
  const currentEquipped = player.equipment[def.slot];
  const prevAffix = player.equipmentAffixes?.[def.slot];
  const remainder = slot.amount - 1;
  let swapIdx = slotIndex;
  if (remainder > 0 && currentEquipped) {
    swapIdx = player.inventory.findIndex(x => x === null);
    if (swapIdx === -1) { addChat(state, "Your inventory is full!", "#FF4444"); return; }
  }
  player.equipmentAffixes = player.equipmentAffixes ?? {};
  if ((slot as any).affix) player.equipmentAffixes[def.slot] = (slot as any).affix;
  else delete player.equipmentAffixes[def.slot];
  player.equipment[def.slot] = slot.itemId;
  // The affix travels with the one equipped copy; a stacked remainder
  // keeping it would duplicate the affix.
  if (remainder > 0) player.inventory[slotIndex] = { itemId: slot.itemId, amount: remainder } as any;
  else player.inventory[slotIndex] = null;
  if (currentEquipped) {
    player.inventory[swapIdx] = { itemId: currentEquipped, amount: 1, ...(prevAffix ? { affix: prevAffix } : {}) } as any;
  }
  recalcCombatLevel(player);
}

/**
 * Tutorial equip beat (steps 5-6): Walk equips the forged Bronze Dagger
 * instead of bypassing the lesson and fighting the rat unarmed. Step 5
 * always swaps to the dagger (that is the objective text); step 6 only
 * fills an empty weapon hand, so a deliberate class-weapon choice stands.
 * Returns true when the dagger ends up equipped by this call.
 */
export function equipTutorialDagger(state: GameState): boolean {
  const player = state.player;
  const step = player.tutorialStep ?? 0;
  if (state.zoneId !== "starter_isle" || (step !== 5 && step !== 6)) return false;
  if (player.equipment.WEAPON === "bronze_dagger") return false;
  if (step === 6 && player.equipment.WEAPON) return false;
  const idx = player.inventory.findIndex(s => s?.itemId === "bronze_dagger");
  if (idx < 0) return false;
  equipItem(state, idx);
  if (player.equipment.WEAPON !== "bronze_dagger") return false;
  addChat(state, "🗡️ Bronze Dagger equipped — now you are ready to fight.", "#63C7B2");
  return true;
}

/** One-tap best gear: equip the strongest carried item per slot. Returns slots changed. */
export function equipBestGear(state: GameState): number {
  const score = (id?: string) => {
    if (!id) return -1;
    const d: any = getItem(id);
    return (d.attackBonus ?? 0) + (d.defenceBonus ?? 0) + (d.attackSlash ?? 0) + (d.attackCrush ?? 0)
      + (d.attackStab ?? 0) + (d.attackRanged ?? 0) + (d.attackMagic ?? 0) + (d.defenceMelee ?? 0)
      + (d.defenceRanged ?? 0) + (d.defenceMagic ?? 0) + (d.strengthBonus ?? 0)
      + (d.rangedStrengthBonus ?? 0) + (d.prayerBonus ?? 0);
  };
  let changed = 0;
  for (let pass = 0; pass < 11; pass++) {
    let bestIdx = -1; let bestGain = 0;
    state.player.inventory.forEach((slot, i) => {
      if (!slot) return;
      const def = getItem(slot.itemId);
      if (!def.slot) return;
      const gain = score(slot.itemId) - score(state.player.equipment[def.slot]);
      if (gain > bestGain) { bestGain = gain; bestIdx = i; }
    });
    if (bestIdx < 0) break;
    const slotName = getItem(state.player.inventory[bestIdx]!.itemId).slot!;
    const before = state.player.equipment[slotName];
    equipItem(state, bestIdx);
    if (state.player.equipment[slotName] === before) break; // refused (level/quest)
    changed++;
  }
  return changed;
}

export function unequipItem(state: GameState, slot: EquipmentSlot) {
  const player = state.player;
  const itemId = player.equipment[slot];
  if (!itemId) return;
  const wornAffix = player.equipmentAffixes?.[slot];
  if (!wornAffix && getItem(itemId).isStackable
      && player.inventory.some(s => s && s.itemId === itemId)) {
    addToInventory(player, itemId, 1); // merge back into the quiver stack
  } else {
    const emptyIdx = player.inventory.findIndex(s => s === null);
    if (emptyIdx === -1) {
      addChat(state, "Your inventory is full!", "#FF4444");
      return;
    }
    player.inventory[emptyIdx] = { itemId, amount: 1, ...(wornAffix ? { affix: wornAffix } : {}) } as any;
  }
  if (player.equipmentAffixes) delete player.equipmentAffixes[slot];
  delete player.equipment[slot];
  recalcCombatLevel(player);
}

export function consumeItem(state: GameState, slotIndex: number) {
  if (isFallenHero(state)) return; // food cannot undo an Ashen death
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return;
  const def = getItem(slot.itemId);

  // Boss Follower Pets toggle
  if (def.isPet) {
    if (player.activePet === slot.itemId) {
      player.activePet = null;
      addChat(state, `🐾 You dismissed your follower pet.`, "#FFD700");
    } else {
      player.activePet = slot.itemId;
      addChat(state, `🐾 ${def.name} is now following you everywhere!`, "#FF33FF");
    }
    return;
  }

  if (slot.itemId.startsWith("riddle_scroll") || slot.itemId.startsWith("clue_scroll")) {
    openRiddleScroll(state, slot.itemId);
    return;
  }

  if (def.isSurpriseChest) {
    removeFromInventory(player, slot.itemId, 1);
    const loot = [
      "skywarden_godblade", "ancient_godblade", "voidlash_whip",
      "venomed_dragon_dagger", "dragon_scimitar", "bounty_tokens", "cooked_shark",
    ];
    const dropId = loot[Math.floor(Math.random() * loot.length)];
    addToInventory(player, dropId, dropId === "bounty_tokens" ? 500 : dropId === "cooked_shark" ? 100 : 1);
    addChat(state, `🎁 You opened ${def.name} and got ${getItem(dropId).name}!`, "#E040FB");
    return;
  }

  if (slot.itemId === "slayer_gem") {
    // Reusable status check, as printed; it used to be eaten for nothing.
    addChat(state, player.slayerTask
      ? `💎 Slayer bounty: ${player.slayerTask.countRemaining}/${player.slayerTask.totalCount} ${player.slayerTask.monsterName} left (+${player.slayerTask.pointsReward} pts, +${formatXpGrant(xpGrantFor(player, player.slayerTask.xpReward))} Slayer XP).`
      : "💎 No active Slayer bounty. Ask Beastwarden Vannor in Brindle for one.", "#E040FB");
    return;
  }
  if (slot.itemId === "slayer_ring") {
    if (player.emberCave?.active || player.raidState?.active || player.thornsRaidState?.active) {
      addChat(state, "⚠️ Finish or leave this instance before using the Slayer Ring.", "#FF9800");
      return;
    }
    if (changeZone(state, "brindle_mainland")) {
      removeFromInventory(player, slot.itemId, 1);
      addChat(state, "💍 The Slayer Ring carries you to Brindle, near Beastwarden Vannor.", "#E040FB");
    }
    return;
  }

  if (def.isConsumable) {
    if (!def.healAmount && !def.prayerRestore && !def.boostStat) { addChat(state, `You can't use the ${def.name} that way. It stays in your pack.`, "#FF9800"); return; }
    if (def.healAmount) {
      player.hp = Math.min(player.maxHp, player.hp + def.healAmount);
      soundEngine.playEatFood();
      addChat(state, `You eat the ${def.name}. HP restored to ${player.hp}.`, "#4CAF50");
    }
    if (def.prayerRestore) {
      player.prayer = Math.min(player.maxPrayer, player.prayer + def.prayerRestore);
      soundEngine.playPotionDrink();
      addChat(state, `You drink the ${def.name}. Prayer restored to ${player.prayer}.`, "#00E5FF");
    }
    if (def.boostStat) {
      soundEngine.playPotionDrink();
      if (def.boostStat === "runEnergy") {
        player.runEnergy = Math.min(100, (player.runEnergy ?? 100) + 40);
      } else {
        player.combatBoost = {
          label: def.name.replace(/\s*\(\d+\)$/, ""),
          stat: def.boostStat,
          expiresTick: state.tick + 100,
        };
      }
      addChat(state, `✨ The potion surges through your veins! Your ${def.boostStat} stats are elevated.`, "#FFD700");
    }
    removeFromInventory(player, slot.itemId, 1);
  } else if (def.prayerXp) {
    addXp(player, "prayer", def.prayerXp);
    soundEngine.playPrayerSound();
    addChat(state, `You bury the ${def.name}.`, "#81C784");
    removeFromInventory(player, slot.itemId, 1);
  }
}

/** Eat the strongest healing food carried, when HP fraction is below `below`. */
export function eatBestFood(state: GameState, below: number = 0.5): boolean {
  if (isFallenHero(state)) return false;
  const player = state.player;
  if (player.maxHp <= 0 || player.hp / player.maxHp >= below) return false;
  let bestSlot = -1; let bestHeal = 0;
  player.inventory.forEach((slot, i) => {
    if (!slot) return;
    const def = getItem(slot.itemId);
    if (def.isConsumable && (def.healAmount ?? 0) > bestHeal) { bestHeal = def.healAmount ?? 0; bestSlot = i; }
  });
  if (bestSlot < 0) return false;
  consumeItem(state, bestSlot);
  return true;
}

export function depositToBank(state: GameState, itemId: string, amount: number) {
  const player = state.player;
  if (!validAmount(amount)) return;
  // The bank stores plain quantities; depositing an affixed instance would
  // silently destroy its affixes. Only plain copies may be banked.
  const plain = player.inventory
    .filter(s2 => s2?.itemId === itemId && !(s2 as any).affix)
    .reduce((sum, s2) => sum + (s2?.amount ?? 0), 0);
  if (plain < amount) {
    if (countItem(player, itemId) >= amount)
      addChat(state, `✨ Affixed gear can't be banked — its rolled affixes would be lost. Keep it in your pack or wear it.`, "#FFD700");
    return;
  }
  if (!removeFromInventory(player, itemId, amount)) return;
  player.bank[itemId] = (player.bank[itemId] ?? 0) + amount;
}

export function withdrawFromBank(state: GameState, itemId: string, amount: number) {
  const player = state.player;
  if (!validAmount(amount)) return;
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

// ---------------------------------------------------------------------------
// Shop economy invariants (audit 2026-12-11):
//  * Item `value` is examine / kept-on-death prestige for high tiers, not a
//    coin price. Selling at 60% of legacy value turned one lucky drop (or
//    one token-shop purchase) into tens/hundreds of millions of coins.
//  * Bound stock (chase uniques, pets, MYTHIC tier, caskets, riddle
//    scrolls, surprise chests, currencies, and reward-shop stock bought
//    with ember/slayer/rooftop tokens) is never coin-sellable.
//  * Everything else sells at 60% of value, capped per item. The shop UI
//    prints shopSellPrice() itself, so printed and paid can never drift.
// ---------------------------------------------------------------------------
export const SHOP_SELL_CAP = 100_000;
const TOKEN_SHOP_IDS = ["npc_emberkin_master", "npc_slayer_master", "npc_grace"];
export const isBoundItem = (itemId: string): boolean => {
  const def = getItem(itemId);
  return isUniqueItem(itemId) || !!def.isPet || def.tier === "MYTHIC" ||
    !!def.isSurpriseChest || itemId.startsWith("reward_casket") ||
    itemId.startsWith("riddle_scroll") ||
    ["coins", "ember_tokens", "bounty_tokens", "mark_of_grace"].includes(itemId) ||
    TOKEN_SHOP_IDS.some(shop => SHOP_INVENTORIES[shop]?.some(i => i.itemId === itemId));
};

/** Coins a merchant pays for one plain copy (0 = bound / not sellable). */
export function shopSellPrice(state: GameState, itemId: string): number {
  void state; // price is state-independent; kept for call-site stability
  if (isBoundItem(itemId)) return 0;
  return Math.min(SHOP_SELL_CAP, Math.floor(getItem(itemId).value * 0.6));
}

export function buyFromShop(state: GameState, itemId: string, price: number, amount: number = 1) {
  const player = state.player;
  if (!validAmount(amount) || !Number.isFinite(price) || price <= 0 || !(itemId in ITEMS)) return;
  const cost = Math.ceil(price) * amount;
  if (countItem(player, "coins") < cost) {
    addChat(state, "You don't have enough coins!", "#FF4444");
    return;
  }
  // Charge only if the goods fit, or the coins vanish into a full pack.
  if (!addToInventory(player, itemId, amount)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  removeFromInventory(player, "coins", cost);
  addChat(state, `You bought ${amount}x ${getItem(itemId).name} for ${cost} coins.`, "#FFD700");
}

/** Reward-shop purchase in an earned currency (rooftop/ember/bounty tokens). */
export function buyFromTokenShop(
  state: GameState, itemId: string, price: number, currencyId: string, currencyLabel: string,
): boolean {
  const player = state.player;
  if (!Number.isFinite(price) || price <= 0 || !(itemId in ITEMS)) return false;
  if (countItem(player, currencyId) < price) {
    addChat(state, `You need ${price} ${currencyLabel} for this item! (You have ${countItem(player, currencyId)})`, "#FF4444");
    return false;
  }
  if (!addToInventory(player, itemId, 1)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }
  removeFromInventory(player, currencyId, price);
  addChat(state, `🏆 Bought ${getItem(itemId).name} for ${price} ${currencyLabel}!`, "#FFD700");
  soundEngine.playQuestCompleteFanfare();
  return true;
}

export function sellToShop(state: GameState, itemId: string, amount: number = 1) {
  const def = getItem(itemId);
  const player = state.player;
  if (!validAmount(amount)) return;
  if (isBoundItem(itemId)) {
    addChat(state, `🏆 ${def.name} is bound — merchants won't buy it for coins. It belongs in your collection.`, "#FFD700");
    return;
  }
  const plain = player.inventory
    .filter(s2 => s2?.itemId === itemId && !(s2 as any).affix)
    .reduce((sum, s2) => sum + (s2?.amount ?? 0), 0);
  if (plain < amount) {
    if (countItem(player, itemId) >= amount)
      addChat(state, `✨ Your affixed ${def.name} is one of a kind — merchants won't buy it.`, "#FFD700");
    return;
  }
  const reward = shopSellPrice(state, itemId) * amount;
  if (reward <= 0) {
    addChat(state, `Merchants won't pay coins for ${def.name}.`, "#FFD700");
    return;
  }
  if (!removeFromInventory(player, itemId, amount)) return;
  if (!addToInventory(player, "coins", reward)) {
    player.bank["coins"] = (player.bank["coins"] ?? 0) + reward;
    addChat(state, `🎒 Inventory full — ${reward} coins sent to your bank.`, "#FF9800");
  }
  addChat(state, `You sold ${amount}x ${def.name} for ${reward} coins.`, "#FFD700");
}

// === FARMING SKILL SYSTEM ===
export function plantSeed(state: GameState, patchId: string, seedId: string): boolean {
  const player = state.player;
  const patch = player.farmingPatches.find(p => p.id === patchId);
  if (!patch) return false;

  const seedDef = getItem(seedId);
  const crop = SEED_HARVEST[seedId];
  if (!seedDef.isSeed || !crop) {
    // Unmapped seeds (moon grass, allotment stock) are refused before
    // consumption instead of bricking the patch with no harvest.
    addChat(state, "That seed needs a different kind of plot.", "#FF4444");
    return false;
  }
  if (patch.stage !== 0) {
    addChat(state, "That patch is already growing something.", "#FF9800");
    return false;
  }
  if (patch.patchType !== crop.patchType) {
    addChat(state, `That seed needs a ${crop.patchType.toLowerCase()} patch.`, "#FF4444");
    return false;
  }

  const farmLevel = getSkillLevel(player, "farming");
  if (seedDef.levelRequirement && farmLevel < seedDef.levelRequirement) {
    addChat(state, `You need level ${seedDef.levelRequirement} Farming to plant ${seedDef.name}.`, "#FF4444");
    return false;
  }

  const hasDibber = player.inventory.some(s => s && s.itemId === "seed_dibber");
  if (!hasDibber) {
    addChat(state, "You need a Seed Dibber to plant seeds into the patch.", "#FF4444");
    return false;
  }

  if (!removeFromInventory(player, seedId, 1)) return false;

  patch.seedId = seedId;
  patch.stage = 1; // Seeded
  patch.plantedTick = state.tick;
  patch.harvestItemId = crop.harvestItemId;
  patch.harvestQty = crop.qtyMin
    + Math.floor(Math.random() * (crop.qtyMax - crop.qtyMin + 1));

  addXp(player, "farming", seedDef.farmingXp ?? 25);
  soundEngine.playFarmingAction();
  addChat(state, `🌱 You planted the ${seedDef.name} into the fertile patch!`, "#4CAF50");
  return true;
}

export function harvestPatch(state: GameState, patchId: string): boolean {
  const player = state.player;
  const patch = player.farmingPatches.find(p => p.id === patchId);
  if (!patch || patch.stage < 3 || !patch.harvestItemId) {
    addChat(state, "This patch is not ready for harvest yet.", "#FF9800");
    return false;
  }

  const harvestDef = getItem(patch.harvestItemId);
  // A hand-edited qty must not mint a mountain of herbs in one click.
  patch.harvestQty = Math.min(20, Math.max(1, Math.floor(patch.harvestQty) || 1));
  if (!addToInventory(player, patch.harvestItemId, patch.harvestQty)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }

  const xpGain = (harvestDef.herbalismXp ?? 15) * patch.harvestQty * 4;
  const grantedXp = addXp(player, "farming", xpGain); noteLedger(state, "harvest_patch");
  soundEngine.playFarmingAction();
  addChat(state, `🌿 You harvested ${patch.harvestQty}x ${harvestDef.name} from the patch! (+${formatXpGrant(grantedXp)} Farming XP)`, "#00FF80");

  patch.stage = 0;
  patch.seedId = null;
  patch.harvestItemId = null;
  patch.harvestQty = 0;
  return true;
}

// === HERBALISM SKILL SYSTEM ===
export function cleanHerb(state: GameState, slotIndex: number): boolean {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return false;

  const recipe = HERBALISM_RECIPES.find(r => r.herbId === slot.itemId && r.secondaryId === "");
  if (!recipe) return false;

  const herbLvl = getSkillLevel(player, "herblore");
  if (herbLvl < recipe.levelReq) {
    addChat(state, `You need level ${recipe.levelReq} Herblore to clean this herb.`, "#FF4444");
    return false;
  }

  removeFromInventory(player, slot.itemId, 1);
  addToInventory(player, recipe.resultId, 1);
  const grantedXp = addXp(player, "herblore", recipe.xp);
  soundEngine.playSkillSound("Herbalism");
  addChat(state, `🍃 You cleaned the herb into a ${getItem(recipe.resultId).name}. (+${formatXpGrant(grantedXp)} Herblore XP)`, "#4CAF50");
  return true;
}

export function mixPotion(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = HERBALISM_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;

  const herbLvl = getSkillLevel(player, "herblore");
  if (herbLvl < recipe.levelReq) {
    addChat(state, `You need level ${recipe.levelReq} Herblore to brew ${recipe.name}.`, "#FF4444");
    return false;
  }

  if (countItem(player, recipe.herbId) < 1 || (recipe.secondaryId && countItem(player, recipe.secondaryId) < 1)) {
    addChat(state, `Missing ingredients for ${recipe.name}! Need ${getItem(recipe.herbId).name} and ${getItem(recipe.secondaryId).name}.`, "#FF4444");
    return false;
  }

  removeFromInventory(player, recipe.herbId, 1);
  if (recipe.secondaryId) removeFromInventory(player, recipe.secondaryId, 1);
  addToInventory(player, recipe.resultId, 1);
  const grantedXp = addXp(player, "herblore", recipe.xp);
  soundEngine.playSkillSound("Herbalism");
  addChat(state, `⚗️ You carefully brewed a ${recipe.name}! (+${formatXpGrant(grantedXp)} Herblore XP)`, "#00E5FF");
  return true;
}

// === PRODUCTION SKILLS (firemaking / crafting / fletching) ===
// These skills had recipes/unlocks but no action that granted XP. Actions
// are supply-bound (logs/hides/timber) and tick-locked where click-speed
// would otherwise fountain XP.

export const FIREMAKING_XP: Record<string, { xp: number; levelReq: number }> = {
  logs: { xp: 25, levelReq: 1 },
  oak_logs: { xp: 37.5, levelReq: 15 },
  willow_logs: { xp: 67.5, levelReq: 30 },
  yew_logs: { xp: 175, levelReq: 60 },
  magic_logs: { xp: 250, levelReq: 75 },
};

export function burnLog(state: GameState, slotIndex: number): boolean {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  const def = slot ? FIREMAKING_XP[slot.itemId] : undefined;
  if (!slot || !def) return false;
  const lockUntil = (player as any).firemakingLockUntilTick ?? 0;
  if (state.tick < lockUntil) return false;
  if (countItem(player, "tinderbox") < 1) {
    addChat(state, "You need a Tinderbox to light logs.", "#FF4444");
    return false;
  }
  if (getSkillLevel(player, "firemaking") < def.levelReq) {
    addChat(state, `You need level ${def.levelReq} Firemaking to burn ${getItem(slot.itemId).name}.`, "#FF4444");
    return false;
  }
  (player as any).firemakingLockUntilTick = state.tick + 3; // 1.8s per log
  removeFromInventory(player, slot.itemId, 1);
  const grantedXp = addXp(player, "firemaking", def.xp);
  soundEngine.playSkillSound("Firemaking");
  addChat(state, `🔥 You burn the ${getItem(slot.itemId).name}. (+${formatXpGrant(grantedXp)} Firemaking XP)`, "#FF9800");
  return true;
}

/** Crafting/Fletching recipes from gameConfig (dragonhide bodies, yew bow). */
export function craftProductionRecipe(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = [...CRAFTING_RECIPES, ...FLETCHING_RECIPES].find(r => r.id === recipeId);
  if (!recipe) return false;
  const skill = recipe.skillName.toLowerCase();
  if (getSkillLevel(player, skill) < recipe.reqLevel) {
    addChat(state, `You need level ${recipe.reqLevel} ${recipe.skillName} to make ${recipe.name}.`, "#FF4444");
    return false;
  }
  for (const input of recipe.inputs) {
    if (countItem(player, input.itemId) < input.qty) {
      addChat(state, `You need ${input.qty}x ${getItem(input.itemId).name} to make ${recipe.name}.`, "#FF4444");
      return false;
    }
  }
  for (const input of recipe.inputs) removeFromInventory(player, input.itemId, input.qty);
  if (!addToInventory(player, recipe.outputItemId, recipe.outputQty))
    player.bank[recipe.outputItemId] = (player.bank[recipe.outputItemId] ?? 0) + recipe.outputQty;
  const grantedXp = addXp(player, skill, recipe.xp);
  soundEngine.playSkillSound(recipe.skillName);
  addChat(state, `${recipe.emoji} You made ${recipe.name}. (+${formatXpGrant(grantedXp)} ${recipe.skillName} XP)`, "#00FF80");
  return true;
}

/** Carve yew logs into an unstrung bow (knife required), then string it. */
export function carveYewBow(state: GameState, slotIndex: number): boolean {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot || slot.itemId !== "yew_logs") return false;
  if (countItem(player, "knife") < 1) {
    addChat(state, "You need a Knife to carve yew logs. (Click logs with a tinderbox to burn them instead.)", "#FF4444");
    return false;
  }
  if (getSkillLevel(player, "fletching") < 60) {
    addChat(state, "You need level 60 Fletching to carve yew logs.", "#FF4444");
    return false;
  }
  removeFromInventory(player, "yew_logs", 1);
  if (!addToInventory(player, "unstrung_yew_bow", 1))
    player.bank["unstrung_yew_bow"] = (player.bank["unstrung_yew_bow"] ?? 0) + 1;
  const grantedXp = addXp(player, "fletching", 75);
  soundEngine.playSkillSound("Fletching");
  addChat(state, `🏹 You carve an Unstrung Yew Shortbow. (+${formatXpGrant(grantedXp)} Fletching XP) Click it with a Bow String to finish.`, "#00FF80");
  return true;
}

// === BEASTWARDEN & BOUNTIES ===
export function assignSlayerTask(state: GameState): SlayerTask {
  const player = state.player;
  const cbLvl = player.combatLevel;
  const eligible = SLAYER_BOUNTY_OPTIONS.filter(o => cbLvl >= o.minLevel);
  const choice = eligible[Math.floor(Math.random() * eligible.length)];
  const count = Math.floor(Math.random() * (choice.maxCount - choice.minCount + 1)) + choice.minCount;

  const task: SlayerTask = {
    monsterType: choice.monsterType,
    monsterName: choice.monsterName,
    countRemaining: count,
    totalCount: count,
    xpReward: choice.xpPerKill * count * 2,
    pointsReward: choice.points,
  };

  player.slayerTask = task;
  soundEngine.playQuestCompleteFanfare();
  addChat(state, `🗡️ Beastwarden Vannor assigned: Slay ${count}x ${choice.monsterName}!`, "#FFD700");
  return task;
}

export function cancelSlayerTask(state: GameState): boolean {
  const player = state.player;
  if (!player.slayerTask) return false;
  if (player.slayerPoints < 30) {
    addChat(state, "You need 30 Slayer Points to cancel an active Slayer task!", "#FF4444");
    return false;
  }
  player.slayerPoints -= 30;
  player.slayerTask = null;
  addChat(state, "Slayer Task cancelled. (Cost: 30 Slayer Points)", "#FF9800");
  return true;
}

export function buySlayerReward(state: GameState, itemId: string, costPoints: number): boolean {
  const player = state.player;
  if (!validAmount(costPoints) || !(itemId in ITEMS)) return false;
  if (player.slayerPoints < costPoints) {
    addChat(state, `You need ${costPoints} Slayer Points for this item! (You have ${player.slayerPoints})`, "#FF4444");
    return false;
  }
  if (!addToInventory(player, itemId, 1)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }
  player.slayerPoints -= costPoints;
  addChat(state, `🏆 Unlocked Slayer Reward: ${getItem(itemId).name} for ${costPoints} Slayer Points!`, "#FFD700");
  soundEngine.playQuestCompleteFanfare();
  return true;
}

// (renamed for originality; see POLICY notes)
export function startEmberCaves(state: GameState) {
  if (!changeZone(state, "ember_caves")) return;
  state.player.emberCave = {
    active: true,
    wave: 1,
    totalWaves: 10,
    killsThisWave: 0,
    totalKillsNeeded: 1,
    emberTokensEarned: 0,
  };
  addChat(state, "🔥 Emberkin Ember Caves Survival Begins! Wave 1 incoming!", "#FF5722");
  soundEngine.playMinigameWave();
  spawnEmberCavesWave(state, 1);
}

export function spawnEmberCavesWave(state: GameState, wave: number) {
  if (state.zoneId !== "ember_caves") return;
  state.player.emberCave.wave = wave;
  state.player.emberCave.killsThisWave = 0;
  // Story waves (Act 3) count the highest wave reached.
  storyOnWave(state, wave);
  if (wave === 5) noteLedger(state, "ember_wave_5");
  if (wave === 7) noteLedger(state, "ember_wave_7");

  // Clear previous wave combat entities except master and portals
  state.entities = state.entities.filter(e => !e.isCombatNpc);

  const newEntities: WorldEntity[] = [];

  if (wave === 1) {
    newEntities.push(createWaveEntity("ember_bat_1", "ember_bat", "Ember Bat", "🦇", 9, 9));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 2) {
    newEntities.push(createWaveEntity("ember_bat_1", "ember_bat", "Ember Bat", "🦇", 9, 9));
    newEntities.push(createWaveEntity("ember_bat_2", "ember_bat", "Ember Bat", "🦇", 17, 9));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 3) {
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 13, 10));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 4) {
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 9, 10));
    newEntities.push(createWaveEntity("ember_bat_1", "ember_bat", "Ember Bat", "🦇", 17, 10));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 5) {
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 13, 9));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 6) {
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 9, 9));
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 17, 9));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 7) {
    newEntities.push(createWaveEntity("molten_healer_1", "molten_healer", "Molten Healer", "👹", 13, 9));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 8) {
    newEntities.push(createWaveEntity("molten_healer_1", "molten_healer", "Molten Healer", "👹", 9, 9));
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 17, 9));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 9) {
    newEntities.push(createWaveEntity("molten_healer_1", "molten_healer", "Molten Healer", "👹", 8, 8));
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 18, 8));
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 13, 9));
    state.player.emberCave.totalKillsNeeded = 3;
  } else if (wave === 10) {
    // FINAL WAVE: MAGMAW!
    newEntities.push(createWaveEntity("boss_magmaw_1", "boss_magmaw", "Magmaw the Titan", "🌋", 13, 9));
    state.player.emberCave.totalKillsNeeded = 1;
    addChat(state, "🌋 FINAL WAVE: MAGMAW HAS RISEN! Prepare for devastating attacks!", "#FF1744");
    soundEngine.playBossRoar();
  }

  state.entities.push(...newEntities);
  addChat(state, `⚔️ WAVE ${wave}/${state.player.emberCave.totalWaves}: Slay all enemies to proceed!`, "#FFD700");
}

export function createWaveEntity(id: string, npcId: string, name: string, emoji: string, tileX: number, tileY: number): WorldEntity {
  const conf = COMBAT_NPCS[npcId];
  return {
    id,
    name,
    emoji,
    tileX,
    tileY,
    type: npcId,
    examineText: conf?.examineText ?? "A Ember Caves enemy.",
    combatLevel: conf?.combatLevel ?? 50,
    currentHp: conf?.hp ?? 50,
    maxHp: conf?.hp ?? 50,
    attackSpeed: conf?.attackSpeed ?? 4,
    maxHit: conf?.maxHit ?? 10,
    attackLevel: conf?.attackLevel ?? 50,
    strengthLevel: conf?.strengthLevel ?? 50,
    defenceLevel: conf?.defenceLevel ?? 50,
    npcId,
    aggressive: true,
    aggroRange: 8,
    wanderRange: 2,
    respawnTicks: 9999,
    spawnTileX: tileX,
    spawnTileY: tileY,
    isDead: false,
    deadTicks: 0,
    isResource: false,
    isCombatNpc: true,
    isInteractiveObject: false,
    isNpc: false,
    isBlocked: false,
    depleted: false,
    depletedTicks: 0,
    attackStyle: conf?.attackStyle ?? "MELEE",
    attackRange: conf?.attackRange,
    defBonus: conf?.defBonus ?? 0,
    rangedDefBonus: conf?.rangedDefBonus ?? conf?.defBonus ?? 0,
    magicDefBonus: conf?.magicDefBonus ?? conf?.defBonus ?? 0,
    chatterLines: [],
    isBoss: conf?.isBoss ?? false,
    frozenTicks: 0,
  };
}

export function exitEmberCaves(state: GameState) {
  state.player.emberCave.active = false;
  state.player.emberCave.wave = 0;
  changeZone(state, "brindle_mainland");
  addChat(state, "You returned safely to Brindle village from the Ember Caves.", "#00FF80");
}

export function buyFromEmberTokenShop(state: GameState, itemId: string, ember_tokensCost: number): boolean {
  const player = state.player;
  if (!validAmount(ember_tokensCost) || !(itemId in ITEMS)) return false;
  if (countItem(player, "ember_tokens") < ember_tokensCost) {
    addChat(state, `You need ${ember_tokensCost} Ember Tokens! You have ${countItem(player, "ember_tokens")}.`, "#FF4444");
    return false;
  }
  // Goods first, charge second: charging first ate the tokens when the
  // pack was full and the item had nowhere to land.
  if (!addToInventory(player, itemId, 1)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }
  if (!removeFromInventory(player, "ember_tokens", ember_tokensCost)) {
    removeFromInventory(player, itemId, 1);
    return false;
  }
  addChat(state, `🌋 Traded ${ember_tokensCost} Ember Tokens for ${getItem(itemId).name}!`, "#FFD700");
  soundEngine.playQuestCompleteFanfare();
  return true;
}

// ============================================================================
// (renamed for originality; see POLICY notes)
// ============================================================================

export function buildHouseRoom(state: GameState, roomType: HouseRoomType, gridX: number, gridY: number): boolean {
  const player = state.player;
  const conLevel = getSkillLevel(player, "construction");

  const roomCosts: Record<HouseRoomType, { gold: number; conLvl: number; name: string }> = {
    GARDEN: { gold: 1000, conLvl: 1, name: "Formal Garden" },
    PARLOUR: { gold: 5000, conLvl: 1, name: "Parlour" },
    WORKSHOP: { gold: 10000, conLvl: 15, name: "Workshop" },
    MENAGERIE: { gold: 30000, conLvl: 37, name: "Pet Menagerie" },
    CHAPEL: { gold: 50000, conLvl: 45, name: "Chapel" },
    PORTAL_CHAMBER: { gold: 100000, conLvl: 50, name: "Portal Chamber" },
  };

  const req = roomCosts[roomType];
  if (conLevel < req.conLvl) {
    addChat(state, `🔨 Requires Level ${req.conLvl} Construction to build a ${req.name}!`, "#FF4444");
    return false;
  }
  if (countItem(player, "coins") < req.gold) {
    addChat(state, `Requires ${req.gold.toLocaleString()} Coins to build a ${req.name}!`, "#FF4444");
    return false;
  }

  // Deduct gold
  removeFromInventory(player, "coins", req.gold);
  const roomId = `room_${roomType.toLowerCase()}_${Date.now()}`;
  player.house.rooms.push({
    id: roomId,
    type: roomType,
    name: req.name,
    gridX,
    gridY,
    furniture: {},
  });

  addXp(player, "construction", req.conLvl * 65);
  soundEngine.playConstructionHammer();
  addChat(state, `🏠 Built a new ${req.name} room in your estate!`, "#00FF80");
  return true;
}

export function buildFurniture(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = FURNITURE_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;

  const conLvl = getSkillLevel(player, "construction");
  if (conLvl < recipe.levelReq) {
    addChat(state, `Requires Level ${recipe.levelReq} Construction to build ${recipe.name}!`, "#FF4444");
    return false;
  }

  if (countItem(player, "saw") <= 0) {
    addChat(state, "You need a Saw in your inventory to construct furniture!", "#FF4444");
    return false;
  }
  if (countItem(player, "hammer") <= 0) {
    addChat(state, "You need a Hammer in your inventory to construct furniture!", "#FF4444");
    return false;
  }

  // Check materials
  for (const mat of recipe.materials) {
    if (countItem(player, mat.itemId) < mat.qty) {
      addChat(state, `Requires ${mat.qty}x ${getItem(mat.itemId).name} to build this!`, "#FF4444");
      return false;
    }
  }

  // Consume materials
  for (const mat of recipe.materials) {
    removeFromInventory(player, mat.itemId, mat.qty);
  }

  // Find target room to attach furniture
  const targetRoom = player.house.rooms.find(r => r.type === recipe.roomType) ?? player.house.rooms[0];
  if (targetRoom) {
    targetRoom.furniture[recipe.slotName] = recipe.id;
  }

  const grantedXp = addXp(player, "construction", recipe.xp);
  soundEngine.playConstructionHammer();
  addChat(state, `🔨 Built ${recipe.name}! (+${formatXpGrant(grantedXp)} Construction XP)`, "#00FF80");
  return true;
}

export function offerBonesAtCottageAltar(state: GameState, boneItemId: string): boolean {
  const player = state.player;
  const boneDef = getItem(boneItemId);
  if (!boneDef.prayerXp) {
    addChat(state, "You can only offer bones at the sacred Chapel Altar.", "#FF4444");
    return false;
  }

  // Determine bonus from built altar
  const hasGilded = player.house.rooms.some(r => Object.values(r.furniture).includes("gilded_altar"));
  const multiplier = hasGilded ? 3.5 : 2.5;

  if (!removeFromInventory(player, boneItemId, 1)) return false;
  const bonusXp = Math.floor(boneDef.prayerXp * multiplier);
  const grantedXp = addXp(player, "prayer", bonusXp);
  player.prayer = player.maxPrayer;
  soundEngine.playSkillSound("Prayer");
  addChat(state, `✨ The gods are pleased with your offering! (+${formatXpGrant(grantedXp)} Prayer XP, altar Multiplier: x${multiplier})`, "#00E5FF");
  return true;
}

export const WORKBENCH_PLANK_RECIPES: { logId: string; plankId: string; levelReq: number; xp: number }[] = [
  { logId: "logs", plankId: "plank_wood", levelReq: 1, xp: 18 },
  { logId: "oak_logs", plankId: "plank_oak", levelReq: 15, xp: 35 },
  { logId: "willow_logs", plankId: "plank_teak", levelReq: 35, xp: 65 },
  { logId: "magic_logs", plankId: "plank_mahogany", levelReq: 55, xp: 110 },
];

export function sawPlankAtWorkbench(state: GameState, logItemId: string): boolean {
  const player = state.player;
  if (!getCottageBonuses(player).hasWorkbench) {
    addChat(state, "Build a Plank Workbench in your Workshop first!", "#FF4444");
    return false;
  }
  const recipe = WORKBENCH_PLANK_RECIPES.find(r => r.logId === logItemId);
  if (!recipe) return false;

  const conLvl = getSkillLevel(player, "construction");
  if (conLvl < recipe.levelReq) {
    addChat(state, `Requires Level ${recipe.levelReq} Construction to saw ${getItem(recipe.plankId).name}.`, "#FF4444");
    return false;
  }
  if (countItem(player, recipe.logId) < 1) {
    addChat(state, `You need ${getItem(recipe.logId).name} in your pack.`, "#FF9800");
    return false;
  }
  const logDef = getItem(recipe.logId);
  const canFitAfterRemoval =
    !logDef.isStackable ||
    player.inventory.some(s => s === null) ||
    player.inventory.some(s => s?.itemId === recipe.plankId);
  if (!canFitAfterRemoval) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }

  removeFromInventory(player, recipe.logId, 1);
  addToInventory(player, recipe.plankId, 1);
  const grantedXp = addXp(player, "construction", recipe.xp);
  soundEngine.playConstructionHammer();
  addChat(state, `🪚 Crafted 1x ${getItem(recipe.plankId).name} at your Workbench! (+${formatXpGrant(grantedXp)} Construction XP)`, "#00FF80");
  return true;
}

// ============================================================================
// (renamed for originality; see POLICY notes)
// ============================================================================

export function startRaid(state: GameState) {
  state.player.raidState = {
    active: true,
    currentRoom: 1, // 1: Ferron, 2: Mossasaur, 3: Great Ulm
    raidPoints: 0,
    bossHp: COMBAT_NPCS.boss_tekton.hp,
    bossMaxHp: COMBAT_NPCS.boss_tekton.hp,
    ulmPhase: 1,
    ulmLeftHandHp: 300,
    ulmRightHandHp: 300,
    deaths: 0,
    completed: false,
  };

  if (!changeZone(state, "chambers_of_the_deep")) { state.player.raidState = null; return; }
  soundEngine.startBackgroundMusic("DeepChambers");
  soundEngine.playBossRoar();
  addChat(state, "⚔️ EXPEDITION BEGUN: Chambers of the Deep! Defeat Ferron, Mossasaur, and the Great Ulm!", "#FFD700");
}

const RAID_ROOM_BOSSES = ["boss_tekton", "boss_mutadile", "boss_ulm"];
const bossDefeatedInZone = (state: GameState, bossType: string): boolean =>
  state.entities.some(e => e.type === bossType && e.isDead);

export function progressRaid(state: GameState) {
  const raid = state.player.raidState;
  if (!raid || !raid.active || raid.completed) return;
  // Chambers advance only when the room's boss is actually dead — the
  // dialog button alone must not skip Ferron/Mossasaur/Ulm.
  const bossType = RAID_ROOM_BOSSES[raid.currentRoom - 1];
  if (!bossType || !bossDefeatedInZone(state, bossType)) {
    addChat(state, `⚔️ ${COMBAT_NPCS[bossType]?.name ?? "The chamber guardian"} still stands — defeat it to advance!`, "#FF9800");
    return;
  }
  if (raid.currentRoom === 1) {
    raid.currentRoom = 2;
    raid.bossHp = COMBAT_NPCS.boss_mutadile.hp;
    raid.bossMaxHp = COMBAT_NPCS.boss_mutadile.hp;
    raid.raidPoints += 7500;
    addChat(state, "🏆 Ferron has fallen! Chamber 2 unlocked: Mossasaur & Tree of Life!", "#00FF80");
    soundEngine.playLevelUpJingle();
  } else if (raid.currentRoom === 2) {
    raid.currentRoom = 3;
    raid.bossHp = COMBAT_NPCS.boss_ulm.hp;
    raid.bossMaxHp = COMBAT_NPCS.boss_ulm.hp;
    raid.raidPoints += 12000;
    addChat(state, "🐉 Mossasaur defeated! FINAL CHAMBER: THE GREAT ULM EMERGES!", "#FF1744");
    soundEngine.playBossRoar();
  } else if (raid.currentRoom === 3) {
    finishRaidAndReward(state);
  }
}

export function finishRaidAndReward(state: GameState) {
  const raid = state.player.raidState;
  if (!raid || !raid.active || raid.completed) return;
  if (raid.currentRoom !== 3 || !bossDefeatedInZone(state, "boss_ulm")) {
    addChat(state, "💎 The reward chest is sealed until the Great Ulm falls in Chamber 3.", "#FF9800");
    return;
  }
  raid.completed = true;
  raid.active = false;
  raid.raidPoints += 25000;
  addChat(state, "🎉 CONGRATULATIONS! You have conquered the Chambers of the Deep!", "#FFD700");
  soundEngine.playQuestCompleteFanfare();
  // Chest = coins + supplies only. Chase uniques/pets come from the boss
  // kill tables at their printed odds (Warpwood Bow 1/384, Pet Ulmlet
  // 1/512, …); a second 12–15% chest roll would falsify those odds.
  if (!finishRunChest(state, "chambers_of_the_deep")) {
    const coins = Math.min(250000, raid.raidPoints * 5);
    if (!addToInventory(state.player, "coins", coins))
      state.player.bank["coins"] = (state.player.bank["coins"] ?? 0) + coins;
    addToInventory(state.player, "dawnlight_brew_4", 5);
    addToInventory(state.player, "super_combat_potion", 3);
    addChat(state, `🎁 Raid chest: +${coins.toLocaleString()} coins, 5x Dawnlight Brew, 3x Super Battle Potion. Unique spoils drop from the bosses themselves at the printed bestiary odds.`, "#4CAF50");
  }
}

// ============================================================================
// 3. TREASURE RIDDLES
// ============================================================================

export function openRiddleScroll(state: GameState, itemId: string) {
  const player = state.player;
  const tier: "EASY" | "MEDIUM" | "HARD" | "MASTER" =
    itemId.includes("master") ? "MASTER" :
    itemId.includes("hard") ? "HARD" :
    itemId.includes("medium") ? "MEDIUM" : "EASY";

  const pool = RIDDLE_STEPS_DATABASE[tier] ?? RIDDLE_STEPS_DATABASE.EASY;
  const step = pool[Math.floor(Math.random() * pool.length)];

  player.activeRiddle = {
    itemId,
    tier,
    stepNumber: 1,
    totalSteps: tier === "EASY" ? 2 : tier === "MEDIUM" ? 3 : tier === "HARD" ? 4 : 5,
    currentStep: step,
  };

  addChat(state, `📜 Riddle Opened (${tier}): "${riddleTextOf(step)}"`, "#FFD700");
}

/** Search radius for a clue step: the tile itself and the ring around it. */
export const CLUE_TARGET_RANGE = 2;

/**
 * True when the player stands at the active riddle step's target.
 *
 * Entity steps need the entity itself: a riddle that names an NPC used to be
 * solvable from any tile of its zone. Coordinate steps keep the two-tile
 * search radius, and a step with no target only needs the right zone.
 */
/** Cartography benefit: a wider clue search radius (+1 tile per 25 levels, max +2). */
export function clueSearchRange(player: PlayerState): number {
  return CLUE_TARGET_RANGE + Math.min(2, Math.floor(getSkillLevel(player, "cartography") / 25));
}

export function isAtClueTarget(state: GameState, step?: Partial<RiddleStep> | null): boolean {
  if (!step) return false;
  if (step.targetZone && step.targetZone !== state.zoneId) return false;
  const range = clueSearchRange(state.player);

  if (step.targetEntityId) {
    const target = state.entities.find(e => e.id === step.targetEntityId && !e.isDead);
    if (!target) return false;
    return dist(state.player.tileX, state.player.tileY, target.tileX, target.tileY) <= range;
  }

  const hasX = typeof step.targetX === "number";
  const hasY = typeof step.targetY === "number";
  if (hasX && Math.abs(state.player.tileX - (step.targetX as number)) > range) return false;
  if (hasY && Math.abs(state.player.tileY - (step.targetY as number)) > range) return false;
  return true;
}

/**
 * The clue data spells this field `clueText`; the RiddleStep type calls it
 * `riddleText`. Read both so a riddle always shows its text.
 */
export function riddleTextOf(step?: Partial<RiddleStep> | null): string {
  const s = step as (Partial<RiddleStep> & { clueText?: string }) | null | undefined;
  return s?.riddleText ?? s?.clueText ?? "";
}

export function solveRiddleStep(state: GameState): boolean {
  const player = state.player;
  const clue = player.activeRiddle;
  if (!clue) return false;

  // Same rule as the dialog: no step from across the zone.
  if (!isAtClueTarget(state, clue.currentStep)) {
    addChat(state, "You search the area, but find nothing of interest here. Check the riddle hint!", "#FF9800");
    return false;
  }

  soundEngine.playRiddleCompletion();
  addXp(player, "cartography", clue.stepNumber >= clue.totalSteps ? 75 : 25);
  // Lore (companion skill): deciphering a riddle step, scroll-gated.
  addXp(player, "lore", { EASY: 100, MEDIUM: 200, HARD: 400, MASTER: 800 }[clue.tier] ?? 100);
  if (clue.stepNumber >= clue.totalSteps) {
    // Completed full riddle scroll -> Award Reward Casket!
    removeFromInventory(player, clue.itemId, 1);
    const casketId = `reward_casket_${clue.tier.toLowerCase()}`;
    addToInventory(player, casketId, 1);
    player.activeRiddle = null;
    addChat(state, `🎉 Clue Trail Complete! You received a ${getItem(casketId).name}!`, "#00FF80");
    soundEngine.playQuestCompleteFanfare();
    return true;
  } else {
    // Advance to next step
    clue.stepNumber++;
    const pool = RIDDLE_STEPS_DATABASE[clue.tier] ?? RIDDLE_STEPS_DATABASE.EASY;
    clue.currentStep = pool[Math.floor(Math.random() * pool.length)];
    addChat(state, `📜 Riddle Step ${clue.stepNumber}/${clue.totalSteps}: "${riddleTextOf(clue.currentStep)}"`, "#00E5FF");
    return true;
  }
}

export function openRewardCasket(state: GameState, casketId: string) {
  // Legacy entry point: delegate to the printed-odds casket tables in
  // loot.ts. (The old hidden table paid Trailblazer Boots at 25% and
  // First Age pieces at 15% — the printed odds are 1/1,000 per roll.)
  openCasketItem(state, casketId);
}

// ============================================================================
// 4. ROOFTOP AGILITY & ROOFTOP TOKENS
// ============================================================================

// Action locks cap repeatable XP fountains near the progression design
// rates (~9-12k XP/hr): agility lap 175 XP per >=60s, pickpocket scaled
// by award. Locks are tick-based (600ms ticks) and transient.
export const AGILITY_OBSTACLE_COOLDOWN_TICKS = 25; // 15s/obstacle, 60s/lap
export function pickpocketCooldownTicks(xpAward: number): number {
  // ~12k XP/hr ceiling: award / (cooldown * 0.6s) * 3600 <= 12000
  return Math.max(8, Math.ceil(xpAward / 2));
}

export function doAgilityObstacle(state: GameState, obstacleId: string): boolean {
  const player = state.player;
  const obs = BRINDLE_AGILITY_OBSTACLES.find(o => o.id === obstacleId);
  if (!obs) return false;
  const lockUntil = (player as any).agilityLockUntilTick ?? 0;
  if (state.tick < lockUntil) {
    addChat(state, `🏃 Catch your breath — next obstacle in ${Math.ceil((lockUntil - state.tick) * 0.6)}s.`, "#AAA");
    return false;
  }

  const agiLvl = getSkillLevel(player, "agility");
  if (agiLvl < obs.levelReq) {
    addChat(state, `Requires Level ${obs.levelReq} Agility to traverse this obstacle!`, "#FF4444");
    return false;
  }

  (player as any).agilityLockUntilTick = state.tick + AGILITY_OBSTACLE_COOLDOWN_TICKS;
  player.tileX = obs.endX;
  player.tileY = obs.endY;
  const grantedXp = addXp(player, "agility", obs.xpAward);
  soundEngine.playAgilityJump();
  addChat(state, `🏃 ${obs.actionText}! (+${formatXpGrant(grantedXp)} Agility XP)`, "#81D4FA");

  if (obs.lapFinish) {
    completeAgilityLap(state);
  }
  return true;
}

export function completeAgilityLap(state: GameState) {
  const player = state.player;
  player.agilityLapCount = (player.agilityLapCount ?? 0) + 1;
  addXp(player, "agility", 75);

  // Rooftop Token drop chance, rising with Agility level (65% -> 90%).
  if (Math.random() < 0.65 + Math.min(0.25, getSkillLevel(player, "agility") * 0.0025)) {
    addToInventory(player, "mark_of_grace", 1);
    player.rooftopTokens = (player.rooftopTokens ?? 0) + 1;
    addChat(state, "🌟 You spotted a Rooftop Token on the rooftop tiles!", "#FFD700");
  }

  soundEngine.playLevelUpJingle();
  addChat(state, `🏁 Rooftop Lap Complete! (Total Laps: ${player.agilityLapCount})`, "#00FF80");
}

// ============================================================================
// (renamed for originality; see POLICY notes)
// ============================================================================

export function crossEmberwildsBoundary(state: GameState) {
  if (state.zoneId === "deep_emberwilds") {
    changeZone(state, "brindle_mainland");
    state.player.inEmberwilds = false;
    state.player.emberwildsLevel = 0;
    addChat(state, "🛡️ You crossed back over the ditch into the safety of Brindle Mainland.", "#00FF80");
  } else {
    if (!changeZone(state, "deep_emberwilds")) return;
    state.player.inEmberwilds = true;
    state.player.emberwildsLevel = 45;
    state.player.isMarked = true;
    state.player.markedTicks = 500;
    soundEngine.playEmberwildsAlarm();
    addChat(state, "⚠️ WARNING: You have entered Deep Emberwilds (Level 45+)! You are now MARKED by the Emberwilds.", "#FF1744");
  }
}

// ============================================================================
// 6. PET MENAGERIE & COMPANIONS
// ============================================================================

export function summonPet(state: GameState, petId: string) {
  const player = state.player;
  if (player.activePet === petId) {
    player.activePet = null;
    addChat(state, `Dismissed your follower companion.`, "#AAA");
  } else {
    player.activePet = petId;
    const pet = PETS_DATABASE[petId] ?? { name: "Pet Companion", emoji: "🐾" };
    soundEngine.playPetTrick();
    addChat(state, `🐾 Summoned ${pet.emoji} ${pet.name} to follow your footsteps!`, "#00E5FF");
  }
}

export function interactPet(state: GameState, action: "trick" | "feed" | "dialogue"): void {
  const player = state.player;
  if (!player.activePet) {
    addChat(state, "You do not currently have an active follower pet summoned!", "#FF4444");
    return;
  }

  const pet = PETS_DATABASE[player.activePet] ?? { name: "Companion", emoji: "🐾", dialogue: "*Blinks happily!*", trick: "Does a joyful spin!" };

  if (action === "trick") {
    soundEngine.playPetTrick();
    addChat(state, `${pet.emoji} ${pet.name}: ${pet.trick}`, "#FFD700");
  } else if (action === "feed") {
    if (countItem(player, "pet_treat") > 0) {
      removeFromInventory(player, "pet_treat", 1);
      soundEngine.playPetTrick();
      addChat(state, `🍖 You fed a delicious treat to ${pet.name}! ${pet.name} is energized!`, "#00FF80");
    } else {
      addChat(state, `Feed requires a Gourmet Pet Treat. ${pet.name} nudges your bag hungrily.`, "#FF9800");
    }
  } else {
    addChat(state, `${pet.emoji} ${pet.name}: "${pet.dialogue}"`, "#00E5FF");
  }
}

// ============================================================================
// New systems: Treasure Album, Battle Honours, Embermaw quest, Market, Guild
// ============================================================================

export function addToCollectionLog(state: GameState, itemId: string, qty: number = 1): void {
  const log = state.player.treasureAlbum;
  const add = typeof qty === "number" && Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0;
  if (add === 0) return;
  const stored = log[itemId];
  const oldVal = typeof stored === "number" && Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  log[itemId] = oldVal + add;
  if (oldVal === 0) {
    const item = getItem(itemId);
    soundEngine.playLevelUpJingle();
    addChat(state, `📖 TREASURE ALBUM UNLOCKED: New Item ${item.iconEmoji} ${item.name}!`, "#FFD700");
  }
}

export function recordNpcKill(state: GameState, npcId: string): void {
  const ca = state.player.battleHonours;
  ca.kc[npcId] = (ca.kc[npcId] ?? 0) + 1;
  const currentKc = ca.kc[npcId];

  // Check Battle Honours for this NPC
  BATTLE_HONOURS.forEach(task => {
    if (task.targetNpcId === npcId && task.reqKc && currentKc >= task.reqKc) {
      if (!ca.completedTasks.includes(task.id)) {
        ca.completedTasks.push(task.id);
        soundEngine.playLevelUpJingle();
        addChat(state, `🏆 COMBAT ACHIEVEMENT COMPLETED [${task.tier}]: ${task.name}! (+${task.points} Points)`, "#00FF80");
        addToInventory(state.player, "combat_hilt", 1);
      }
    }
  });
}

export function createMarketOffer(state: GameState, itemId: string, pricePerItem: number, qty: number, isBuyOffer: boolean): boolean {
  const player = state.player;
  const oath = ensureOathModes(player);
  if (!canUseGrandMarket(oath)) { addChat(state, marketRefusalText(oath), "#FF9800"); return false; }
  registerLootItems();
  // Offline NPC merchants fill instantly, so prices must stay in a fair
  // band or the market is an infinite coin/item fountain: merchants never
  // sell below item value and never pay above the shop sell price. Bound
  // trophies (uniques/pets/MYTHIC/caskets/scrolls/currencies/token-shop
  // stock) and affixed instances never trade here.
  if (!validAmount(qty) || qty > 1000 || !Number.isFinite(pricePerItem) || pricePerItem <= 0 ||
      !(itemId in ITEMS) || isBoundItem(itemId)) {
    addChat(state, "⚖️ Merchants won't trade that item or quantity.", "#FF4444");
    return false;
  }
  const price = Math.floor(pricePerItem);
  const value = getItem(itemId).value;
  if (isBuyOffer && price < value) {
    addChat(state, `⚖️ No merchant will sell ${getItem(itemId).name} below its value (${value.toLocaleString()} coins each).`, "#FF4444");
    return false;
  }
  if (!isBuyOffer && price > shopSellPrice(state, itemId)) {
    addChat(state, `⚖️ No merchant will pay above ${shopSellPrice(state, itemId).toLocaleString()} coins each for ${getItem(itemId).name}.`, "#FF4444");
    return false;
  }
  if (isBuyOffer) {
    const totalCost = price * qty;
    if (countItem(player, "coins") < totalCost) {
      addChat(state, `You need ${totalCost} Coins to create this buy offer!`, "#FF4444");
      return false;
    }
    if (!addToInventory(player, itemId, qty)) {
      addChat(state, "Your inventory is full!", "#FF4444");
      return false;
    }
    removeFromInventory(player, "coins", totalCost);
  } else {
    const plain = player.inventory
      .filter(s2 => s2?.itemId === itemId && !(s2 as any).affix)
      .reduce((sum, s2) => sum + (s2?.amount ?? 0), 0);
    if (plain < qty) {
      addChat(state, `You do not have ${qty} plain ${getItem(itemId).name} in inventory!`, "#FF4444");
      return false;
    }
    removeFromInventory(player, itemId, qty);
    if (!addToInventory(player, "coins", price * qty))
      player.bank["coins"] = (player.bank["coins"] ?? 0) + price * qty;
  }

  const offer: GrandMarketOffer = {
    id: "ge_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    itemId,
    itemName: getItem(itemId).name,
    pricePerItem: price,
    totalQty: qty,
    fulfilledQty: qty, // GE instant market fulfillment at fair-band prices
    isBuyOffer,
    isCompleted: true,
    timestamp: Date.now(),
  };
  player.marketOffers.push(offer);
  addChat(state, isBuyOffer
    ? `⚖️ MARKET BUY FILLED BY MERCHANTS: Received ${qty}x ${offer.itemName}!`
    : `⚖️ MARKET SELL FILLED BY MERCHANTS: Sold ${qty}x ${offer.itemName} for ${price * qty} Coins!`, "#00FF80");
  soundEngine.playLevelUpJingle();
  return true;
}

export function createGuild(state: GameState, guildName: string, bannerEmoji: string): boolean {
  const player = state.player;
  if (countItem(player, "guild_charter") < 1) {
    addChat(state, "You need a Guild Charter Scroll from the Guild Registrar to establish a guild!", "#FF4444");
    return false;
  }
  removeFromInventory(player, "guild_charter", 1);
  player.guild = {
    name: guildName,
    bannerEmoji,
    rank: "Owner",
    memberCount: 1,
    guildBank: [],
  };
  soundEngine.playLevelUpJingle();
  addChat(state, `🚩 GUILD FOUNDED: Welcome, leader of [${guildName}]! Entrance to Guild Hall unlocked!`, "#00FF80");
  return true;
}

export function pickpocketTarget(state: GameState, targetId: string): void {
  const player = state.player;
  const target = THIEVING_TARGETS.find(t => t.id === targetId) ?? THIEVING_TARGETS[0];
  const lockUntil = (player as any).pickpocketLockUntilTick ?? 0;
  if (state.tick < lockUntil) {
    addChat(state, `🗡️ Too soon — the crowd is watching. Wait ${Math.ceil((lockUntil - state.tick) * 0.6)}s.`, "#AAA");
    return;
  }
  (player as any).pickpocketLockUntilTick = state.tick + pickpocketCooldownTicks(target.xpAward);
  const thievingLvl = getSkillLevel(player, "thieving");

  if (thievingLvl < target.reqLevel) {
    addChat(state, `Requires Level ${target.reqLevel} Thieving to pickpocket ${target.name}!`, "#FF4444");
    return;
  }

  const success = Math.random() < Math.min(0.95, 0.4 + (thievingLvl - target.reqLevel) * 0.02);
  if (success) {
    target.lootTable.forEach(l => {
      if (Math.random() <= l.chance) {
        // Rogue Mask's printed effect: double pickpocket loot.
        const qty = (Math.floor(Math.random() * (l.qtyMax - l.qtyMin + 1)) + l.qtyMin)
          * (player.equipment.HEAD === "rogue_mask" ? 2 : 1);
        addToInventory(player, l.itemId, qty);
        addToCollectionLog(state, l.itemId, qty);
      }
    });
    const grantedXp = addXp(player, "thieving", target.xpAward); noteLedger(state, "pickpocket");
    soundEngine.playLevelUpJingle();
    addChat(state, `🗡️ Pickpocketed ${target.name}! (+${formatXpGrant(grantedXp)} Thieving XP)`, "#00FF80");
  } else {
    const failDmg = Math.max(1, Math.round(target.failDamage * difficultyFor(player.difficulty).damageTaken));
    addHitMarker(state, player.tileX, player.tileY, failDmg, false, false, undefined, "player");
    player.hp = Math.max(0, player.hp - failDmg);
    addChat(state, `💥 You failed to pickpocket ${target.name} and took ${failDmg} damage!`, "#FF1744");
    if (player.hp <= 0) handlePlayerDeath(state);
  }
}

/** Printed crypt-chest table: equal 1/8 odds per reward, once per clear. */
export const CRYPT_CHEST_REWARDS = [
  "durgans_greataxe", "durgans_helm", "durgans_plate_armor", "durgans_plate_leggings",
  "garrans_warspear", "death_rune", "blood_rune", "coins",
] as const;

export function openCryptChest(state: GameState): void {
  const player = state.player;
  const bs = player.cryptState;
  const wardensDown = Object.keys(bs.wardensDefeated ?? {}).filter(id => id.startsWith("crypt_warden_")).length;
  if (state.zoneId !== "sunken_crypts" || wardensDown < 6) {
    addChat(state, `⚰️ The chest is sealed by the six Crypt Wardens (${Math.min(wardensDown, 6)}/6 defeated in the Sunken Crypts).`, "#FF9800");
    return;
  }
  bs.wardensDefeated = {}; // one chest per six-warden clear
  bs.chestsLooted++;
  const reward = CRYPT_CHEST_REWARDS[Math.floor(Math.random() * CRYPT_CHEST_REWARDS.length)];
  const qty = reward.includes("rune") ? 100 : reward === "coins" ? 50000 : 1;
  if (!addToInventory(player, reward, qty))
    player.bank[reward] = (player.bank[reward] ?? 0) + qty;
  addToCollectionLog(state, reward, qty);
  soundEngine.playLevelUpJingle();
  finishRunChest(state, "sunken_crypts");
  addChat(state, `⚰️ CRYPT CHEST OPENED (1/8 · 12.5% each reward): Received ${qty}x ${getItem(reward).name}! (Chests Looted: ${bs.chestsLooted})`, "#00FF80");
}

export function finishThornsRaid(state: GameState): void {
  const player = state.player;
  // One chest per Verza kill, in her chamber. Chase uniques/pet come from
  // her kill table at printed odds (Ember Defender 1/128, Sanguine Staff
  // 1/256, Scythe of Thorne 1/384, Pet Lil' Thorn 1/512) — not a 25%
  // button roll.
  if (state.zoneId !== "theatre_of_thorns" || !bossDefeatedInZone(state, "boss_verza")) {
    addChat(state, "🩸 The sanguine chest is sealed until Verza Thorne falls in the Theatre of Thorns.", "#FF9800");
    return;
  }
  if (player.thornsRaidState?.completed) {
    addChat(state, "🩸 You already claimed this kill's sanguine chest.", "#FF9800");
    return;
  }
  player.thornsRaidState = { active: false, currentRoom: 1, verzaPhase: 1, raidPoints: 0, deaths: 0, completed: true };
  if (finishRunChest(state, "theatre_of_thorns")) return;
  const coins = 50000;
  const guaranteedRewards = [
    { itemId: "coins", amount: coins },
    { itemId: "dawnlight_brew_4", amount: 4 },
    { itemId: "super_combat_potion", amount: 2 },
  ];
  for (const reward of guaranteedRewards) {
    if (!addToInventory(player, reward.itemId, reward.amount)) {
      player.bank[reward.itemId] = (player.bank[reward.itemId] ?? 0) + reward.amount;
    }
  }
  addChat(state, `🩸 THEATRE OF THORNS CONQUERED: +${coins.toLocaleString()} coins, 4x Dawnlight Brew, 2x Super Battle Potion. Rewards go to your bank if your inventory is full. Verza's uniques drop from her kill table at the printed bestiary odds.`, "#FFD700");
}

export function addHitsplat(state: GameState, x: number, y: number, damage: number) {
  addHitMarker(state, x, y, damage);
}

export function startFightCaves(state: GameState) {
  changeZone(state, "ember_caves");
  addChat(state, "🌋 Entered the Emberkin Ember Caves! Prepare to fight waves of monsters.", "#FF3333");
}

export function exitFightCaves(state: GameState) {
  changeZone(state, "brindle_mainland");
  addChat(state, "Exited Fight Caves to Brindle Mainland.", "#00FF80");
}

export function crossWildernessDitch(state: GameState) {
  if (state.zoneId === "deep_emberwilds") {
    changeZone(state, "brindle_mainland");
    addChat(state, "Safely crossed back over the Wilderness Ditch.", "#00FF80");
  } else {
    changeZone(state, "deep_emberwilds");
    addChat(state, "⚠️ WARNING: Entered the Deep Wilderness! Bosses may attack!", "#FF3333");
  }
}

export function offerBonesAtPohAltar(state: GameState, boneId: string) {
  offerBonesAtCottageAltar(state, boneId);
}

export function updatePlayerAppearance(state: GameState, appearance: Partial<PlayerAppearance>) {
  if (!state.player.appearance) {
    state.player.appearance = {
      hairStyle: "short",
      hairColor: "#4a3220",
      skinColor: "#e3b58f",
      outfitColor: "#a8382f",
      trimColor: "#e0c56a",
    };
  }
  state.player.appearance = {
    ...state.player.appearance,
    ...appearance,
  };
  saveGameState(state);
}







// Hearth & Dimming actions (add-only saves; printed numbers in dimming.ts/hearth.ts)
export function spendGloomSight(state: GameState, upgradeId: string): boolean {
  const r = spendSight(state.player.dimming ?? defaultDimmingState(), upgradeId);
  state.player.dimming = r.state;
  addChat(state, r.ok ? `👁️ Gloom Sight spent: ${upgradeId.replace(/_/g," ")}.` : `👁️ ${r.reason}`, r.ok ? "#B39DDB" : "#FF9800");
  if (r.ok) saveGameState(state);
  return r.ok;
}
/** Museum changes happen at the cottage, in the waking world (B1:
 *  auto-fill used to work from inside the Gloom in Deep Emberwilds,
 *  while Sigil slotting was carefully cottage/shrine-gated). */
function museumGate(state: GameState): string | null {
  if (state.zoneId !== "hero_cottage") {
    return "Arrange your cottage museum while standing in your Hero's Cottage.";
  }
  if (state.player.sideways?.inGloom) {
    return "The Gloom holds you here — step back into the light before arranging your museum.";
  }
  return null;
}
export function autoFillCottageMuseum(state: GameState): boolean {
  const gate = museumGate(state);
  if (gate) { addChat(state, `🏠 ${gate}`, "#FF9800"); return false; }
  const r = autoFillDisplay(state.player.hearth ?? defaultHearthState(), state.player as any);
  state.player.hearth = r.state; state.player.displayedTrophy = r.mirrorDisplayedTrophy;
  addChat(state, `🏠 Cottage museum: ${r.filled} new piece(s) on show.`, "#FFD98A");
  saveGameState(state);
  return true;
}
export function setCottageDisplay(state: GameState, kind: DisplayKind, slot: number, id: string | null): boolean {
  const gate = museumGate(state);
  if (gate) { addChat(state, `🏠 ${gate}`, "#FF9800"); return false; }
  const r = setDisplaySlot(state.player.hearth ?? defaultHearthState(), state.player as any, kind, slot, id);
  state.player.hearth = r.state; if (r.ok) state.player.displayedTrophy = r.mirrorDisplayedTrophy ?? null;
  if (!r.ok) addChat(state, `🏠 ${r.reason}`, "#FF9800"); else saveGameState(state);
  return r.ok;
}

/**
 * Hearth rest (B1): the printed Comfort perk, as a real action.
 * Standing in your cottage (waking world), pay the Comfort level's
 * restCostCoins (refused if short or if no piece is shown yet),
 * restore HP / Oath Radiance / run energy to full, refill the Oath
 * Flask only when the level prints flaskRefill (Comfort 8+), clear
 * the rally pool, and advance the clock as an inn rest does.
 */
export function restAtHearth(state: GameState): boolean {
  const player = state.player;
  if (state.zoneId !== "hero_cottage") {
    addChat(state, "🏠 Hearth rest happens at your cottage — stand in your Hero's Cottage first.", "#FF9800");
    return false;
  }
  if (player.sideways?.inGloom) {
    addChat(state, "🏠 The Gloom holds you here — step back into the light before resting at your hearth.", "#FF9800");
    return false;
  }
  const comfort = cottageComfort(
    sanitizeHearthState(player.hearth ?? defaultHearthState(), player as any), player as any);
  const cost = comfort.level.restCostCoins;
  if (cost === null) {
    addChat(state, `🏠 No hearth rest yet (Comfort ${comfort.points}/12 · ${comfort.level.name}). Show 1 museum piece to unlock it.`, "#FF9800");
    return false;
  }
  if (cost > 0 && !removeFromInventory(player, "coins", cost)) {
    addChat(state, `🏠 Hearth rest costs ${cost} coins at Comfort ${comfort.points} (${comfort.level.name}) — you cannot cover it. Nothing was charged.`, "#FF9800");
    return false;
  }
  const hp = Math.max(0, player.maxHp - player.hp);
  const radiance = Math.max(0, player.maxPrayer - player.prayer);
  const run = Math.max(0, 100 - player.runEnergy);
  player.hp = player.maxHp;
  player.prayer = player.maxPrayer;
  player.runEnergy = 100;
  player.frozenTicks = 0;
  ensureKindled(state).rallyPool = 0;
  const flaskRefilled = comfort.level.flaskRefill ? refillOathFlask(state) : 0;
  player.clockOffsetTicks = (player.clockOffsetTicks ?? 0) + 500;
  soundEngine.playLevelUpJingle();
  addChat(state, `🏠 You rest at your cottage hearth (Comfort ${comfort.points}/12 · ${comfort.level.name}): +${hp} Hitpoints, +${radiance} Oath Radiance, +${run} Run Energy`
    + (comfort.level.flaskRefill
      ? `, Oath Flask refilled (+${flaskRefilled} charges, ${player.oathFlaskCharges}/${flaskMaxFor((player.defeatedBosses ?? []).length)})`
      : ", Oath Flask not refilled at this Comfort (Comfort 8 refills it)")
    + (cost > 0 ? ` — ${cost} coins.` : " — free."), "#FFD98A");
  saveGameState(state);
  return true;
}

export function noteQuestDimming(state: GameState): void { state.player.dimming = applyDimmingDeed(state.player.dimming ?? defaultDimmingState(), state.zoneId, "quest_complete").state; }


// ---- Slice 1 (PLAN.md): Forge smithing, offerings, summoned mini-boss -----

/** Anvil recipes from SMITHING_RECIPES (T1 Bronze, T2 Iron). Needs a Hammer. */
export function craftSmithingRecipe(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = SMITHING_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;
  if (countItem(player, "hammer") < 1) {
    addChat(state, "You need a Hammer to smith items.", "#FF4444");
    return false;
  }
  const skill = recipe.skillName.toLowerCase();
  if (getSkillLevel(player, skill) < recipe.reqLevel) {
    addChat(state, `You need level ${recipe.reqLevel} ${recipe.skillName} to make ${recipe.name}.`, "#FF4444");
    return false;
  }
  for (const input of recipe.inputs) {
    if (countItem(player, input.itemId) < input.qty) {
      addChat(state, `You need ${input.qty}x ${getItem(input.itemId).name} to make ${recipe.name}.`, "#FF4444");
      return false;
    }
  }
  for (const input of recipe.inputs) removeFromInventory(player, input.itemId, input.qty);
  if (!addToInventory(player, recipe.outputItemId, recipe.outputQty))
    player.bank[recipe.outputItemId] = (player.bank[recipe.outputItemId] ?? 0) + recipe.outputQty;
  const grantedXp = addXp(player, skill, recipe.xp);
  soundEngine.playSkillSound(recipe.skillName);
  addChat(state, `${recipe.emoji} You hammer out a ${recipe.name}. (+${formatXpGrant(grantedXp)} ${recipe.skillName} XP)`, "#00FF80");
  return true;
}

/** Offering recipes from OFFERING_RECIPES: cooked meal + trophy + vessel. */
export function craftOffering(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = OFFERING_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;
  const skill = recipe.skillName.toLowerCase();
  if (getSkillLevel(player, skill) < recipe.reqLevel) {
    addChat(state, `You need level ${recipe.reqLevel} ${recipe.skillName} to make ${recipe.name}.`, "#FF4444");
    return false;
  }
  for (const input of recipe.inputs) {
    if (countItem(player, input.itemId) < input.qty) {
      addChat(state, `You need ${input.qty}x ${getItem(input.itemId).name} for a ${recipe.name}.`, "#FF4444");
      return false;
    }
  }
  for (const input of recipe.inputs) removeFromInventory(player, input.itemId, input.qty);
  if (!addToInventory(player, recipe.outputItemId, recipe.outputQty))
    player.bank[recipe.outputItemId] = (player.bank[recipe.outputItemId] ?? 0) + recipe.outputQty;
  const grantedXp = addXp(player, skill, recipe.xp);
  soundEngine.playSkillSound(recipe.skillName);
  addChat(state, `${recipe.emoji} You set a ${recipe.name} in its vessel. Use it at the Brindle shrine. (+${formatXpGrant(grantedXp)} ${recipe.skillName} XP)`, "#00FF80");
  return true;
}

/** First free tile near the shrine for a summoned boss. */
function findSummonTile(state: GameState, shrineX: number, shrineY: number): { x: number; y: number } {
  const [px, py] = [state.player.tileX, state.player.tileY];
  // Open plaza tiles south and west of the shrine come first: the shrine
  // arrive tile (19,20) and the fountain footprint hide a sprite there.
  const offsets = [[0, 2], [1, 2], [-1, 2], [-1, 1], [-2, 1], [1, 1], [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, -1], [2, 2], [-2, 2], [2, 1], [-2, -1], [-1, -2], [1, -2]];
  for (const [dx, dy] of offsets) {
    const x = shrineX + dx, y = shrineY + dy;
    if (x < 1 || y < 1 || x >= state.zone.width - 1 || y >= state.zone.height - 1) continue;
    if (state.zone.blockedTiles.has(`${x},${y}`)) continue;
    if (state.entities.some(e => e.tileX === x && e.tileY === y && (e.isCombatNpc || e.isBlocked || e.isResource))) continue;
    if (px === x && py === y) continue;
    return { x, y };
  }
  return { x: Math.max(1, shrineX - 1), y: Math.max(1, shrineY - 2) };
}

function createSummonEntity(id: string, npcId: string, tileX: number, tileY: number): WorldEntity {
  const conf = COMBAT_NPCS[npcId];
  return {
    id,
    name: conf?.name ?? "Hearth Wisp",
    emoji: conf?.emoji ?? "🔥",
    tileX,
    tileY,
    type: npcId,
    examineText: conf?.examineText ?? "A summoned mini-boss.",
    combatLevel: conf?.combatLevel ?? 8,
    currentHp: conf?.hp ?? 60,
    maxHp: conf?.hp ?? 60,
    attackSpeed: conf?.attackSpeed ?? 4,
    maxHit: conf?.maxHit ?? 4,
    attackLevel: conf?.attackLevel ?? 8,
    strengthLevel: conf?.strengthLevel ?? 8,
    defenceLevel: conf?.defenceLevel ?? 8,
    npcId,
    aggressive: true,
    aggroRange: conf?.aggroRange ?? 6,
    wanderRange: 0,
    respawnTicks: 999999,
    spawnTileX: tileX,
    spawnTileY: tileY,
    isDead: false,
    deadTicks: 0,
    isResource: false,
    isCombatNpc: true,
    isInteractiveObject: false,
    isNpc: false,
    isBlocked: false,
    depleted: false,
    depletedTicks: 0,
    attackStyle: conf?.attackStyle ?? "MELEE",
    attackRange: conf?.attackRange,
    defBonus: conf?.defBonus ?? 0,
    rangedDefBonus: conf?.rangedDefBonus ?? conf?.defBonus ?? 0,
    magicDefBonus: conf?.magicDefBonus ?? conf?.defBonus ?? 0,
    chatterLines: [],
    isBoss: false,
    frozenTicks: 0,
  };
}

/**
 * Use a crafted offering within 3 tiles of its zone shrine: consumes one
 * offering and summons the mini-boss beside the shrine. On failure the chat
 * line says exactly why and the offering stays in the pack.
 */
export function useOfferingAtShrine(state: GameState, offeringId: OfferingId = "hearth_wisp"): boolean {
  const check = canSummonCheck(state, offeringId);
  if (!check.ok) {
    addChat(state, check.reason, "#FF4444");
    return false;
  }
  const def = check.def;
  removeFromInventory(state.player, def.offeringItemId, 1);
  // One summoned wisp at a time: clear any earlier summon (dead or alive).
  state.entities = state.entities.filter(e => !String(e.id).startsWith("summon_hearth_wisp_"));
  const tile = findSummonTile(state, def.x, def.y);
  state.entities.push(createSummonEntity(`summon_hearth_wisp_${state.tick}`, def.bossNpcId, tile.x, tile.y));
  state.player.offering = recordSummon(state.player.offering, offeringId);
  addChat(state, `🔥 You set the offering at the ${def.shrineName}. A ${def.name} rises to answer — defeat it for its ember!`, "#FFD700");
  soundEngine.playBossRoar();
  return true;
}
