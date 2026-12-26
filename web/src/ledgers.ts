// Lantern Ledgers — per-region diaries for Eldmere: The Ninth Oath
// (Lane C, Dec 26 2026).
//
// Standalone pure module: no imports, no engine/React/DOM, no I/O. The
// integrator drops this file at web/src/ledgers.ts and wires the hooks
// listed in INTEGRATION.md. Every zone, quest, boss, shrine, secret,
// wisp, skill, honour, bounty and item id below was verified against
// the merged tree (see AUDIT.md for the file-by-file evidence); a
// rename in the game must fail the cross-check test in INTEGRATION.md
// rather than silently emptying a diary page.
//
// Design rules (printed in the journal, LEDGER_RULES below):
//  * Seven ledgers cover all 16 zones exactly once. Four tiers each:
//    Easy, Medium, Hard, Elite. A tier is complete when every task in
//    it is done; tiers claim independently (no tier gates another).
//  * Tasks only name activities that already exist in the game, at
//    counts the game itself already asks for (a quest's own kill
//    count, a Battle Honour's reqKc, a bounty's needed). No filler:
//    the largest kill count in any ledger is the existing Bone
//    Breaker honour (25 Restless Skeletons).
//  * Progress is DERIVED from save-like player state wherever the save
//    already proves the deed (quests done, bosses defeated, shrines
//    lit, secrets claimed, wisps read, skill levels, kill counters,
//    laps, chests looted, …), so an old hero opens the journal with
//    credit for work already done. The few deeds no save field can
//    prove (placing a lantern, stepping sideways, resting/travelling
//    at a shrine, harvesting a patch, a successful pickpocket, an inn
//    rest, reaching an Ember Caves wave, visiting a zone) are recorded
//    as flags in the add-only `player.ledgers` save field via
//    recordLedgerDeed / recordLedgerVisit. Where an older save can
//    prove a visit another way (a lit shrine, a defeated boss), the
//    task accepts that proof too — see the `any(...)` checks.
//  * Perks are printed exactly, claim once per tier, and are paid by
//    the integrator from the reward descriptor claimLedgerTier
//    returns: coins, Oathkeeping XP, an Oath Flask refill (Medium+),
//    and a region title at Elite. Nothing here changes drop odds,
//    prices, or combat numbers.
//
// State-changing game actions stay in engine.ts; this module only
// reads a save-like snapshot and returns new ledger state. Nothing
// here mutates its inputs.

export type LedgerTierId = "easy" | "medium" | "hard" | "elite";
export const LEDGER_TIERS: LedgerTierId[] = ["easy", "medium", "hard", "elite"];
export const LEDGER_TIER_LABEL: Record<LedgerTierId, string> = {
  easy: "Easy", medium: "Medium", hard: "Hard", elite: "Elite",
};

/** All 16 zone ids in data/zones.ts ZONES, in roster order. */
export const KNOWN_ZONE_IDS = [
  "starter_isle", "brindle_mainland", "grimjaw_lair", "skeleton_crypt",
  "dragon_crypt", "ember_caves", "slayer_crypt", "hero_cottage",
  "chambers_of_the_deep", "deep_emberwilds", "cindervale_isle",
  "farming_guild", "guild_hall", "sunken_crypts", "theatre_of_thorns",
  "shattered_gods_dungeon",
] as const;

/** SKILLS (24, data/gameConfig.ts) + NEW_SKILLS (3, characterStats.ts). */
export const KNOWN_SKILL_IDS = [
  "attack", "strength", "defence", "hitpoints", "ranged", "prayer",
  "magic", "slayer", "agility", "herblore", "farming", "construction",
  "thieving", "fletching", "crafting", "woodcutting", "mining",
  "fishing", "cooking", "smithing", "firemaking", "endurance",
  "hunting", "lore", "oathkeeping", "wardcraft", "cartography",
] as const;

/**
 * Deeds no existing save field can prove, recorded as flags. The
 * integrator calls recordLedgerDeed at the exact success points in
 * INTEGRATION.md, always passing the current zoneId.
 */
export const LEDGER_DEEDS = [
  "visited",        // entered a zone (changeZone success / spawn / load)
  "place_lantern",  // placeLantern() returned true
  "step_sideways",  // stepSideways() entered the Gloom
  "rest_shrine",    // restAtShrine() returned true
  "travel_shrine",  // travelToShrine() returned true
  "harvest_patch",  // harvestPatch() returned true
  "pickpocket",     // pickpocketTarget() success branch
  "inn_rest",       // restAtInn() paid and rested
  "ember_wave_5",   // spawnEmberCavesWave(state, 5)
  "ember_wave_7",   // spawnEmberCavesWave(state, 7)
] as const;
export type LedgerDeed = (typeof LEDGER_DEEDS)[number];

/** Add-only save field `player.ledgers`; sanitize with sanitizeLedgerState. */
export interface LedgerState {
  version: 1;
  /** "deed@zoneId" entries (zoneId always present when recorded). */
  flags: string[];
  /** "regionId:tier" entries, one per claimed perk. */
  claimedTiers: string[];
  /**
   * Task ids proven complete at a Second Oath (NG+) transform. The
   * story resets there, so derived quest/bounty/faction tasks would
   * un-complete and a finished-but-unclaimed tier would become
   * unclaimable; stamped tasks stay complete across cycles, exactly
   * like claimed tiers already did. Add-only: old saves lack it.
   */
  completedTasks?: string[];
  /** Unknown keys from a newer build ride through untouched
   *  (downgrade safety, same convention as SidewaysState);
   *  dangerous keys are dropped by the sanitizer. */
  [key: string]: unknown;
}

export function defaultLedgerState(): LedgerState {
  return { version: 1, flags: [], claimedTiers: [], completedTasks: [] };
}

/**
 * The save-like snapshot progress is derived from. Every field is
 * optional so old saves and partial fixtures read as "not done yet",
 * never as a crash. Field names mirror PlayerState (engine.ts) so the
 * integrator can pass `state.player` almost as-is; the two exceptions
 * are documented in INTEGRATION.md:
 *  - factionRep should be the DERIVED standing (factionRepFor), not
 *    the possibly-stale stored record;
 *  - zoneId is GameState.zoneId, used only for the "you are here"
 *    marker in the view model.
 */
export interface LedgerPlayerLike {
  zoneId?: string;
  tutorialStep?: number;
  questPoints?: number;
  skills?: Record<string, { xp?: number; level?: number } | undefined>;
  storyQuests?: Record<string, { done?: boolean; stage?: number } | undefined>;
  bounties?: Record<string, { progress?: number; done?: boolean; claimed?: boolean } | undefined>;
  battleHonours?: { completedTasks?: string[]; kc?: Record<string, number> };
  defeatedBosses?: string[];
  displayedTrophy?: string | null;
  codexUnlocked?: string[];
  titles?: string[];
  factionRep?: Record<string, number>;
  lantern?: { taught?: boolean; lit?: boolean; claimed?: string[]; revealed?: string[] };
  sideways?: { taught?: boolean; shrinesLit?: string[]; wispsRead?: string[]; gloomSecretsClaimed?: string[] };
  agilityLapCount?: number;
  cryptState?: { wardensDefeated?: Record<string, boolean>; chestsLooted?: number };
  emberCave?: { active?: boolean; wave?: number; totalWaves?: number };
  raidState?: { active?: boolean; completed?: boolean } | null;
  thornsRaidState?: { active?: boolean; completed?: boolean } | null;
  house?: { rooms?: { furniture?: Record<string, string> }[]; housedPets?: string[] };
  guild?: { name?: string } | null;
  farmingPatches?: { stage?: number; seedId?: string | null }[];
  treasureAlbum?: Record<string, number>;
  completedRiddles?: Record<string, number>;
  marketOffers?: { isCompleted?: boolean }[];
  /** Oath mode, so market-closed heroes get their ledger alternative. */
  oathModes?: { mode?: string; status?: string };
  dailyOathTotalClaims?: number;
  dailyOathBestStreak?: number;
  townErrandsDone?: Record<string, string>;
  inventory?: ({ itemId?: string; amount?: number } | null)[];
  bank?: Record<string, number>;
  equipment?: Record<string, string | undefined>;
  activePet?: string | null;
}

// ---- Checks ----------------------------------------------------------

export type LedgerCounter =
  | "agilityLaps" | "cryptChests" | "dailyClaims" | "dailyBestStreak"
  | "errands" | "riddles" | "albumDistinct" | "questPoints" | "titles"
  | "houseRooms" | "furniture" | "housedPets" | "marketOffers"
  | "bosses" | "honours" | "questsDone" | "shrinesLit" | "wispsRead"
  | "maxSkillLevel" | "totalSkillLevels";

export type LedgerCheck =
  | { kind: "quest"; questId: string }
  | { kind: "bounty"; bountyId: string }
  | { kind: "honour"; honourId: string }
  | { kind: "kc"; npcId: string; count: number }
  | { kind: "boss"; bossId: string }
  | { kind: "shrine"; shrineId: string }
  | { kind: "lanternSecret"; secretId: string }
  | { kind: "gloomSecret"; secretId: string }
  | { kind: "wisps"; wispIds: string[]; count: number }
  | { kind: "skill"; skillId: string; level: number }
  | { kind: "codex"; codexId: string }
  | { kind: "faction"; factionId: string; rep: number }
  | { kind: "counter"; counter: LedgerCounter; count: number }
  | { kind: "itemOwned"; itemId: string }
  | { kind: "albumItem"; itemId: string }
  | { kind: "tutorialStep"; step: number }
  | { kind: "lanternTaught" }
  | { kind: "guildFounded" }
  | { kind: "marketClosed" }
  | { kind: "trophyDisplayed" }
  | { kind: "patchStage"; stage: number }
  | { kind: "flag"; deed: LedgerDeed; zoneId?: string }
  | { kind: "visited"; zoneId: string }
  | { kind: "any"; checks: LedgerCheck[] }
  | { kind: "all"; checks: LedgerCheck[] };

// Small builders so the roster below reads like the printed diary.
const quest = (questId: string): LedgerCheck => ({ kind: "quest", questId });
const bounty = (bountyId: string): LedgerCheck => ({ kind: "bounty", bountyId });
const honour = (honourId: string): LedgerCheck => ({ kind: "honour", honourId });
const kc = (npcId: string, count: number): LedgerCheck => ({ kind: "kc", npcId, count });
const boss = (bossId: string): LedgerCheck => ({ kind: "boss", bossId });
const shrine = (shrineId: string): LedgerCheck => ({ kind: "shrine", shrineId });
const lanternSecret = (secretId: string): LedgerCheck => ({ kind: "lanternSecret", secretId });
const gloomSecret = (secretId: string): LedgerCheck => ({ kind: "gloomSecret", secretId });
const wisps = (wispIds: string[], count: number): LedgerCheck => ({ kind: "wisps", wispIds, count });
const skill = (skillId: string, level: number): LedgerCheck => ({ kind: "skill", skillId, level });
const faction = (factionId: string, rep: number): LedgerCheck => ({ kind: "faction", factionId, rep });
const counter = (c: LedgerCounter, count: number): LedgerCheck => ({ kind: "counter", counter: c, count });
const flag = (deed: LedgerDeed, zoneId?: string): LedgerCheck => ({ kind: "flag", deed, zoneId });
const visited = (zoneId: string): LedgerCheck => ({ kind: "visited", zoneId });
const any = (...checks: LedgerCheck[]): LedgerCheck => ({ kind: "any", checks });
const all = (...checks: LedgerCheck[]): LedgerCheck => ({ kind: "all", checks });

// Wisp-note ids per zone (wisps.ts WISP_NOTES, 37 total). Grouped here
// once so each region's "read the notes" task names its exact set.
const WISPS = {
  starter_isle: ["wisp_starter_grove", "wisp_starter_shrine", "wisp_starter_dock", "wisp_starter_guide", "wisp_starter_dock_true"],
  brindle_mainland: ["wisp_brindle_snagtooth", "wisp_brindle_chapel", "wisp_brindle_graveyard", "wisp_brindle_boundary", "wisp_brindle_graveyard_true"],
  grimjaw_lair: ["wisp_grimjaw"],
  skeleton_crypt: ["wisp_crypt_niche", "wisp_malakor"],
  slayer_crypt: ["wisp_slayer_alcove", "wisp_dark_beast"],
  sunken_crypts: ["wisp_sunken_vault", "wisp_sunken_chest"],
  cindervale_isle: ["wisp_cindervale"],
  dragon_crypt: ["wisp_dragon_crypt", "wisp_dragon_ferry"],
  ember_caves: ["wisp_ember_caves", "wisp_ember_deep"],
  deep_emberwilds: ["wisp_chaos_wisp", "wisp_venomara", "wisp_ursalor"],
  hero_cottage: ["wisp_cottage", "wisp_cottage_hearth"],
  guild_hall: ["wisp_guild_hall", "wisp_guild_records"],
  farming_guild: ["wisp_farming_guild", "wisp_farming_true"],
  chambers_of_the_deep: ["wisp_chambers", "wisp_chambers_chest"],
  theatre_of_thorns: ["wisp_theatre", "wisp_theatre_seats"],
  shattered_gods_dungeon: ["wisp_shattered_centre", "wisp_shattered_west"],
} as const;

// ---- Roster ----------------------------------------------------------

export interface LedgerTask {
  id: string;
  /** Printed task line, naming the real activity. */
  text: string;
  /** Printed direction: where / who / how to start. Never blank. */
  where: string;
  check: LedgerCheck;
}

export interface LedgerPerk {
  coins: number;
  oathkeepingXp: number;
  /** Refill Oath Flask charges to max (refillOathFlask). Medium+. */
  flaskRefill: boolean;
  /** Elite only: title added to player.titles. */
  title?: string;
}

export interface LedgerRegion {
  id: string;
  name: string;
  emoji: string;
  /** Zone ids (data/zones.ts) this ledger covers. */
  zoneIds: string[];
  /** Zone display names, printed under the region name. */
  zoneNames: string[];
  blurb: string;
  tiers: Record<LedgerTierId, { tasks: LedgerTask[]; perk: LedgerPerk }>;
}

const perk = (coins: number, oathkeepingXp: number, flaskRefill: boolean, title?: string): LedgerPerk =>
  ({ coins, oathkeepingXp, flaskRefill, title });

export const LEDGER_REGIONS: LedgerRegion[] = [
  {
    id: "starter_isle",
    name: "Starter Isle",
    emoji: "⛵",
    zoneIds: ["starter_isle"],
    zoneNames: ["Starter Isle"],
    blurb: "Where the Guide kindles your lantern and the gloom grove keeps its first secret.",
    tiers: {
      easy: {
        perk: perk(50, 25, false),
        tasks: [
          { id: "starter_kindle", text: "Kindle your oath lantern with the Starter Isle Guide",
            where: "Talk to the Starter Isle Guide where you arrive.",
            check: any({ kind: "lanternTaught" }, { kind: "tutorialStep", step: 1 }) },
          { id: "starter_rat", text: "Defeat a Giant rat",
            where: "West side of the isle, by the Combat Instructor.",
            check: kc("giant_rat", 1) },
          { id: "starter_woodcutting", text: "Reach Woodcutting level 3",
            where: "Chop the Trees east of the path (Fishing & Cooking Tutor side).",
            check: skill("woodcutting", 3) },
          { id: "starter_fishing", text: "Reach Fishing level 3",
            where: "Net the Fishing Spot on the east shore.",
            check: skill("fishing", 3) },
        ],
      },
      medium: {
        perk: perk(150, 75, true),
        tasks: [
          { id: "starter_shrine", text: "Relight the Shrine of First Light",
            where: "Beside the Altar, north-east of the Guide. Needs your lit lantern.",
            check: shrine("shrine_starter_isle") },
          { id: "starter_wisps_3", text: "Read 3 of the 5 wisp notes on Starter Isle",
            where: "Little lights near the grove, shrine, dock and Guide — tap one to read it.",
            check: wisps([...WISPS.starter_isle], 3) },
          { id: "starter_ferry_ready", text: "Finish the Guide's lessons and reach the Departure Dock ready to sail",
            where: "Follow the tutorial steps, then the dock at the south shore.",
            check: any({ kind: "tutorialStep", step: 7 }, visited("brindle_mainland")) },
          { id: "starter_mining", text: "Reach Mining level 3",
            where: "Mine the Copper Rock and Tin Rock by the Mining & Smithing Tutor.",
            check: skill("mining", 3) },
        ],
      },
      hard: {
        perk: perk(400, 200, true),
        tasks: [
          { id: "starter_grove_secret", text: "Claim the gloom grove cache behind its lantern gate",
            where: "North-west gloom grove: set down a placed lantern near the gloom tiles to reveal the path.",
            check: lanternSecret("secret_starter_grove") },
          { id: "starter_place_lantern", text: "Set down a placed lantern on Starter Isle",
            where: "Lantern controls in the Oaths tab; carried light alone does not open gloom gates.",
            check: flag("place_lantern", "starter_isle") },
          { id: "starter_oathkeeping_3", text: "Reach Oathkeeping level 3",
            where: "Keep a lantern sigil active, and claim lantern-gate and gloom secrets.",
            check: skill("oathkeeping", 3) },
        ],
      },
      elite: {
        perk: perk(1000, 400, true, "Keeper of First Light"),
        tasks: [
          { id: "starter_gloom_secret", text: "Claim the sideways cache in the Gloom",
            where: "Step Sideways with a lit lantern; shadow stones seal the north-east corner pocket.",
            check: gloomSecret("gloom_secret_starter_isle") },
          { id: "starter_wisps_all", text: "Read all 5 wisp notes on Starter Isle",
            where: "Grove, shrine, dock (two notes) and beside the Guide.",
            check: wisps([...WISPS.starter_isle], 5) },
          { id: "starter_oathkeeping_5", text: "Reach Oathkeeping level 5",
            where: "Sigils kept active and secrets claimed both train it.",
            check: skill("oathkeeping", 5) },
        ],
      },
    },
  },
  {
    id: "brindle",
    name: "Brindle & the Toll Road",
    emoji: "🏮",
    zoneIds: ["brindle_mainland", "grimjaw_lair"],
    zoneNames: ["Brindle (Mainland)", "Grimjaw's Lair"],
    blurb: "The plaza, the rooftops, the market — and the goblin who taxed the south road.",
    tiers: {
      easy: {
        perk: perk(250, 100, false),
        tasks: [
          { id: "brindle_hearth", text: "Complete the quest \"The Unlit Hearth\"",
            where: "Head Cook in the Copper Kettle kitchen, west of the plaza.",
            check: quest("act1_the_unlit_hearth") },
          { id: "brindle_shrine", text: "Relight the Shrine of the Plaza Hearth",
            where: "West edge of the plaza fountain square. Needs your lit lantern.",
            check: shrine("shrine_brindle") },
          { id: "brindle_lap_1", text: "Complete a lap of the Brindle Rooftop Agility Course",
            where: "Rough Wall west of the plaza, by Wren (Agility Master): wall, tightrope, vault, flagpole.",
            check: counter("agilityLaps", 1) },
          { id: "brindle_daily_oath", text: "Claim the Daily Oath blessing once",
            where: "Oaths tab — claim it each day to build your streak.",
            check: counter("dailyClaims", 1) },
        ],
      },
      medium: {
        perk: perk(1000, 300, true),
        tasks: [
          { id: "brindle_toll_bell", text: "Complete the quest \"The Toll-Taker's Bell\" (defeat Snagtooth, the Toll-Taker)",
            where: "Town Guard on the south road. Step off the red tiles when Snagtooth winds up.",
            check: quest("side_the_toll_takers_bell") },
          { id: "brindle_bounty_goblins", text: "Claim the bounty \"Curb the Goblin Scavengers\" (10 Goblins)",
            where: "Bounty Board in the journal; goblins roam south of Brindle.",
            check: bounty("bounty_goblins") },
          { id: "brindle_laps_5", text: "Complete 5 rooftop laps",
            where: "Rough Wall by Wren; laps also earn Rooftop Tokens for Featherstep gear.",
            check: counter("agilityLaps", 5) },
          { id: "brindle_market", text: "Complete a Grand Market offer (buy or sell) — Iron/Ashen Oath heroes: keep the market closed and earn your way instead",
            where: "Grand Market Clerk beside the Bank of Brindle, east of the plaza. The market is closed to Iron/Ashen heroes, so for them this task is complete by their oath alone.",
            check: any(counter("marketOffers", 1), { kind: "marketClosed" }) },
          { id: "brindle_pickpocket", text: "Successfully pickpocket someone in Brindle",
            where: "Thieving targets start with the Village Man (Thieving 1); the Market Gem Stall needs Thieving 75.",
            check: flag("pickpocket", "brindle_mainland") },
        ],
      },
      hard: {
        perk: perk(2500, 750, true),
        tasks: [
          { id: "brindle_grimjaw", text: "Defeat Grimjaw, the Goblin Warlord",
            where: "Grimjaw's Lair, entered south of Brindle. Move two tiles clear of his Ground Slam.",
            check: boss("boss_grimjaw") },
          { id: "brindle_grimjaw_shrine", text: "Relight the Shrine of the Toll Road",
            where: "Inside Grimjaw's Lair, near the entrance.",
            check: shrine("shrine_grimjaw") },
          { id: "brindle_gloom_secret", text: "Claim the toll-road hollow in the Gloom",
            where: "Step Sideways in Brindle; shadow stones seal the south-west corner pocket.",
            check: gloomSecret("gloom_secret_brindle_mainland") },
          { id: "brindle_iron_vow_honored", text: "Reach Honored standing with The Iron Vow (200 reputation)",
            where: "+50 for each Iron Vow quest handed in — the reward line on each quest names its faction.",
            check: faction("iron_vow", 200) },
          { id: "brindle_wisps_4", text: "Read 4 of the 6 wisp notes in Brindle and Grimjaw's Lair",
            where: "South road, chapel, graveyard (two notes), Emberwilds boundary, and Grimjaw's Lair.",
            check: wisps([...WISPS.brindle_mainland, ...WISPS.grimjaw_lair], 4) },
        ],
      },
      elite: {
        perk: perk(5000, 1500, true, "Tollroad Warden"),
        tasks: [
          { id: "brindle_honour_goblins", text: "Earn the Battle Honour \"Goblin Cull\" (10 Goblins)",
            where: "Battle Honours (🏆 Honours); goblins south of Brindle and on the toll road.",
            check: honour("bh_goblins") },
          { id: "brindle_thieving_55", text: "Reach Thieving level 55",
            where: "Village Man (1), Master Farmer (38), then the Lantern Knight (55).",
            check: skill("thieving", 55) },
          { id: "brindle_iron_vow_exalted", text: "Reach Exalted standing with The Iron Vow (350 reputation)",
            where: "Hand in Iron Vow quests; seven are aligned with the Vow.",
            check: faction("iron_vow", 350) },
          { id: "brindle_wisps_all", text: "Read all 6 wisp notes in Brindle and Grimjaw's Lair",
            where: "South road, chapel, graveyard (two), boundary, and the lair itself.",
            check: wisps([...WISPS.brindle_mainland, ...WISPS.grimjaw_lair], 6) },
        ],
      },
    },
  },
  {
    id: "buried_roads",
    name: "The Buried Roads",
    emoji: "⚰️",
    zoneIds: ["skeleton_crypt", "slayer_crypt", "sunken_crypts"],
    zoneNames: ["Restless Graveyard Crypt", "Slayer Dungeon", "Sunken Crypts"],
    blurb: "Three dark crypts under Brindle's hill, where placed light matters most.",
    tiers: {
      easy: {
        perk: perk(250, 100, false),
        tasks: [
          { id: "crypts_whispers", text: "Complete the quest \"Whispers in the Crypt\"",
            where: "Father Joshua at the Chapel of the Ninth Oath, north-west Brindle.",
            check: quest("act1_whispers_in_the_crypt") },
          { id: "crypts_shrine_quiet", text: "Relight the Shrine of the Quiet Graves",
            where: "Restless Graveyard Crypt entrance, below the graveyard. The crypt is dark — bring your lantern.",
            check: shrine("shrine_skeleton_crypt") },
          { id: "crypts_skeletons_5", text: "Defeat 5 Restless Skeletons",
            where: "Restless Graveyard Crypt, around Malakor's hall.",
            check: kc("skeleton", 5) },
          { id: "crypts_bats_quest", text: "Complete the quest \"Bats in the Belfry\" (5 Cave bats)",
            where: "Father Joshua; cave bats roost in the Slayer Dungeon (cave entrance, south-west Brindle).",
            check: quest("side_bats_in_the_belfry") },
        ],
      },
      medium: {
        perk: perk(1000, 300, true),
        tasks: [
          { id: "crypts_malakor", text: "Defeat Malakor, the Skeletal Warlord",
            where: "Restless Graveyard Crypt. Step off his marked Bone Spike tiles; magic bites deepest.",
            check: boss("boss_malakor") },
          { id: "crypts_shrine_blade", text: "Relight the Shrine of the Patient Blade",
            where: "Slayer Dungeon entrance. The dungeon is dark — bring your lantern.",
            check: shrine("shrine_slayer_crypt") },
          { id: "crypts_niche", text: "Claim the warden's niche behind its lantern gate",
            where: "North-east corner of the Restless Graveyard Crypt; a placed lantern reveals the path.",
            check: lanternSecret("secret_crypt_niche") },
          { id: "crypts_blood", text: "Complete the quest \"Blood in the Crypt\" (2 Crypt Sump-Leeches)",
            where: "Beastwarden Vannor by the Oath Guildhall; sump-leeches nest in the Slayer Crypt.",
            check: quest("side_blood_in_the_crypt") },
        ],
      },
      hard: {
        perk: perk(2500, 750, true),
        tasks: [
          { id: "crypts_slayer_alcove", text: "Claim the slayer's alcove behind its lantern gate",
            where: "South-west corner of the Slayer Dungeon; a placed lantern reveals the path.",
            check: lanternSecret("secret_slayer_alcove") },
          { id: "crypts_sunken_vault", text: "Claim the sunken vault behind its lantern gate",
            where: "North-west corner of the Sunken Crypts (mound portal, south-west Brindle); a placed lantern reveals the path.",
            check: lanternSecret("secret_sunken_vault") },
          { id: "crypts_shrine_bell", text: "Relight the Shrine of the Drowned Bell",
            where: "Sunken Crypts entrance. The crypts are dark — bring your lantern.",
            check: shrine("shrine_sunken_crypts") },
          { id: "crypts_chest_1", text: "Open the Sunken Crypt Rewards Chest (defeat all six Crypt Wardens)",
            where: "Sunken Crypts: six wardens seal the chest; each reward is an equal 1/8 chance, printed on opening.",
            check: counter("cryptChests", 1) },
          { id: "crypts_beast", text: "Complete the quest \"The Beast Below\" (defeat the Hollowhorn)",
            where: "Sella, Unquiet Warden, in Brindle's graveyard; the Hollowhorn prowls the Slayer Crypt's deep floor.",
            check: quest("side_the_beast_below") },
        ],
      },
      elite: {
        perk: perk(5000, 1500, true, "Warden of the Buried Roads"),
        tasks: [
          { id: "crypts_honour_skeletons", text: "Earn the Battle Honour \"Bone Breaker\" (25 Restless Skeletons)",
            where: "Battle Honours (🏆 Honours); Restless Graveyard Crypt and Sunken Crypts wardens both count as skeletons.",
            check: honour("bh_skeletons") },
          { id: "crypts_gloom_secrets", text: "Claim all three gloom secrets of the buried roads (the warden's shadow, the beast's larder, the drowned tithe)",
            where: "Step Sideways in each crypt; shadow stones seal one corner pocket per crypt.",
            check: all(
              gloomSecret("gloom_secret_skeleton_crypt"),
              gloomSecret("gloom_secret_slayer_crypt"),
              gloomSecret("gloom_secret_sunken_crypts"),
            ) },
          { id: "crypts_chests_3", text: "Open the Sunken Crypt Rewards Chest 3 times",
            where: "Each opening needs a fresh six-warden clear of the Sunken Crypts.",
            check: counter("cryptChests", 3) },
          { id: "crypts_wisps_all", text: "Read all 6 wisp notes across the three crypts",
            where: "Two per crypt, near the secrets and the bosses.",
            check: wisps([...WISPS.skeleton_crypt, ...WISPS.slayer_crypt, ...WISPS.sunken_crypts], 6) },
        ],
      },
    },
  },
  {
    id: "cindervale",
    name: "Cindervale & the Ember Caves",
    emoji: "🌋",
    zoneIds: ["cindervale_isle", "dragon_crypt", "ember_caves"],
    zoneNames: ["Cindervale Volcanic Isle", "Cindervale Dragon Crypt", "Emberkin Ember Caves"],
    blurb: "The ferry strait, the wyrm's caldera, and ten waves under the mountain.",
    tiers: {
      easy: {
        perk: perk(250, 100, false),
        tasks: [
          { id: "cinder_sea_wraith", text: "Complete the quest \"The Sea Wraith's Call\" (rebuild Captain Bram's ship)",
            where: "Captain Bram on Brindle's east shore; he needs oak planks and steel nails.",
            check: quest("act2_rebuilding_the_sea_cutter") },
          { id: "cinder_visit", text: "Sail to Cindervale Volcanic Isle",
            where: "Cindervale Expedition Ship on Brindle's east shore, once the ship is rebuilt.",
            check: any(visited("cindervale_isle"), shrine("shrine_cindervale"), boss("boss_embermaw")) },
          { id: "cinder_shrine_strait", text: "Relight the Shrine of the Boiling Strait",
            where: "Cindervale Volcanic Isle, near where the ship lands.",
            check: shrine("shrine_cindervale") },
        ],
      },
      medium: {
        perk: perk(1000, 300, true),
        tasks: [
          { id: "cinder_shrine_ash", text: "Relight the Shrine of Ash and Scale",
            where: "Cindervale Dragon Crypt entrance, under the caldera.",
            check: shrine("shrine_dragon_crypt") },
          { id: "cinder_embers_quest", text: "Complete the quest \"Embers for the Champion\" (50 ember tokens)",
            where: "Emberkin Champion in the Emberkin Ember Caves (portal in south-east Brindle); waves pay ember tokens.",
            check: quest("side_embers_for_the_champion") },
          { id: "cinder_wave_5", text: "Reach wave 5 of the Emberkin Ember Caves",
            where: "Emberkin Ember Caves portal, south-east Brindle. Ten waves in all; Magmaw waits at wave 10.",
            check: any(flag("ember_wave_5"), quest("act3_the_ninth_lantern"), kc("boss_magmaw", 1)) },
          { id: "cinder_firemaking_20", text: "Reach Firemaking level 20",
            where: "Burn logs with a tinderbox; oak, willow and yew logs train it further.",
            check: skill("firemaking", 20) },
        ],
      },
      hard: {
        perk: perk(2500, 750, true),
        tasks: [
          { id: "cinder_embermaw", text: "Defeat Embermaw the Cinderwyrm",
            where: "Cindervale Dragon Crypt. Equip a Dragonscale (or Emberward) shield against her breath; step diagonally off the cross.",
            check: boss("boss_embermaw") },
          { id: "cinder_wave_7", text: "Reach wave 7 of the Emberkin Ember Caves",
            where: "Emberkin Ember Caves; the Molten Healer joins at wave 7.",
            check: any(flag("ember_wave_7"), quest("act4_sigil_of_the_wild"), kc("boss_magmaw", 1)) },
          { id: "cinder_gloom_secret", text: "Claim the caldera's cold side in the Gloom",
            where: "Step Sideways on Cindervale Volcanic Isle; shadow stones seal the south-west pocket.",
            check: gloomSecret("gloom_secret_cindervale_isle") },
          { id: "cinder_wisps_3", text: "Read 3 of the 5 wisp notes of Cindervale and the Ember Caves",
            where: "One on the isle, two in the Dragon Crypt, two in the Ember Caves.",
            check: wisps([...WISPS.cindervale_isle, ...WISPS.dragon_crypt, ...WISPS.ember_caves], 3) },
        ],
      },
      elite: {
        perk: perk(5000, 1500, true, "Cinderkeeper"),
        tasks: [
          { id: "cinder_magmaw", text: "Conquer all 10 waves and defeat Magmaw the Titan",
            where: "Emberkin Ember Caves, final wave. The Ember Cape is the printed prize.",
            check: any(kc("boss_magmaw", 1), { kind: "itemOwned", itemId: "ember_cape" }) },
          { id: "cinder_honour_wyrm", text: "Earn the Battle Honour \"Wyrm Slayer\" (defeat Embermaw)",
            where: "Battle Honours (🏆 Honours); Embermaw waits in the Cindervale Dragon Crypt.",
            check: honour("bh_embermaw") },
          { id: "cinder_wisps_all", text: "Read all 5 wisp notes of Cindervale and the Ember Caves",
            where: "Isle, Dragon Crypt (two) and Ember Caves (two).",
            check: wisps([...WISPS.cindervale_isle, ...WISPS.dragon_crypt, ...WISPS.ember_caves], 5) },
          { id: "cinder_firemaking_40", text: "Reach Firemaking level 40",
            where: "Willow, yew and magic logs, burned with a tinderbox.",
            check: skill("firemaking", 40) },
        ],
      },
    },
  },
  {
    id: "emberwilds",
    name: "Deep Emberwilds",
    emoji: "🌑",
    zoneIds: ["deep_emberwilds"],
    zoneNames: ["Deep Emberwilds (Danger Zone)"],
    blurb: "Past the boundary post the ash falls like grey snow, and the wards let light in and nothing out.",
    tiers: {
      easy: {
        perk: perk(250, 100, false),
        tasks: [
          { id: "wilds_visit", text: "Cross the Emberwilds Boundary into the Deep Emberwilds",
            where: "Boundary post at the north end of Brindle's main road. Bring food and a shield.",
            check: any(visited("deep_emberwilds"), shrine("shrine_deep_emberwilds"), quest("side_ashes_remember")) },
          { id: "wilds_shrine", text: "Relight the Shrine of the Last Boundary",
            where: "Deep Emberwilds, near the southern boundary. Its wards block shrine travel out — you walk home.",
            check: shrine("shrine_deep_emberwilds") },
          { id: "wilds_ashes", text: "Complete the quest \"Ashes Remember\" for Kolvar",
            where: "Kolvar at the Emberwilds Sanctum, inside the Deep Emberwilds.",
            check: quest("side_ashes_remember") },
        ],
      },
      medium: {
        perk: perk(1000, 300, true),
        tasks: [
          { id: "wilds_wisps_2", text: "Read 2 of the 3 wisp notes in the Deep Emberwilds",
            where: "Near the Chaos Wisp, Venomara and Ursalor — read them from a safe distance.",
            check: wisps([...WISPS.deep_emberwilds], 2) },
          { id: "wilds_gloom_secret", text: "Claim the ashfall vault in the Gloom",
            where: "Step Sideways in the Deep Emberwilds; shadow stones seal the north-west pocket. Gloom creatures hit harder and pay richer.",
            check: gloomSecret("gloom_secret_deep_emberwilds") },
          { id: "wilds_sigil", text: "Complete the quest \"The Sigil of the Wild\"",
            where: "Beastwarden Vannor in Brindle sends you past the boundary and beyond.",
            check: quest("act4_sigil_of_the_wild") },
        ],
      },
      hard: {
        perk: perk(2500, 750, true),
        tasks: [
          { id: "wilds_chaos_wisp", text: "Defeat the Chaos Wisp",
            where: "Deep Emberwilds. Its Chaos Vortex marks your tile — step off it every time.",
            check: boss("boss_chaos_wisp") },
          { id: "wilds_sylvan_honored", text: "Reach Honored standing with The Sylvan Concord (200 reputation)",
            where: "+50 for each Sylvan Concord quest handed in — furrows, supper, rooftops, timber, bats, the beast.",
            check: faction("sylvan_concord", 200) },
          { id: "wilds_step_sideways", text: "Step Sideways into the Gloom in the Deep Emberwilds",
            where: "Lit lantern raised, tap Step Sideways (or press G). Pressure rises here — Hollow Echoes hunt the longer you stay.",
            check: flag("step_sideways", "deep_emberwilds") },
        ],
      },
      elite: {
        perk: perk(5000, 1500, true, "Ashwalker"),
        tasks: [
          { id: "wilds_venomara", text: "Defeat Venomara the Spider Queen",
            where: "Deep Emberwilds. Step off her Toxic Web mark; magic bites deepest on her.",
            check: boss("boss_venomara") },
          { id: "wilds_ursalor", text: "Defeat Ursalor the Elder Bear",
            where: "Deep Emberwilds. His Seismic Roar marks the row through you — step north or south off it.",
            check: boss("boss_ursalor") },
          { id: "wilds_wisps_all", text: "Read all 3 wisp notes in the Deep Emberwilds",
            where: "Chaos Wisp, Venomara and Ursalor each keep one.",
            check: wisps([...WISPS.deep_emberwilds], 3) },
          { id: "wilds_sylvan_exalted", text: "Reach Exalted standing with The Sylvan Concord (350 reputation)",
            where: "Hand in Sylvan Concord quests; seven are aligned with the Concord.",
            check: faction("sylvan_concord", 350) },
        ],
      },
    },
  },
  {
    id: "hearth_hall",
    name: "Hearth, Hall & Green Rows",
    emoji: "🏠",
    zoneIds: ["hero_cottage", "guild_hall", "farming_guild"],
    zoneNames: ["Hero's Cottage", "Guild Hall", "Farming Guild Sanctuary"],
    blurb: "Your own hearth, your guild's banner, and rows that grow while you adventure.",
    tiers: {
      easy: {
        perk: perk(250, 100, false),
        tasks: [
          { id: "hearth_visit_cottage", text: "Visit your Hero's Cottage",
            where: "House Portal in west Brindle.",
            check: any(visited("hero_cottage"), shrine("shrine_hero_cottage"), { kind: "trophyDisplayed" }) },
          { id: "hearth_shrine_home", text: "Relight the Shrine of the Home Hearth",
            where: "By your cottage door in the Hero's Cottage.",
            check: shrine("shrine_hero_cottage") },
          { id: "hearth_plant", text: "Plant a seed in a farming patch",
            where: "Herb and Tree Farming Patches north-west Brindle; Seed Master Martin sells seeds.",
            check: any({ kind: "patchStage", stage: 1 }, flag("harvest_patch")) },
          { id: "hearth_inn_rest", text: "Rest at the inn in Brindle (10 coins)",
            where: "The Copper Kettle tavern, west of the plaza. Restores health, prayer, stamina and flask charges.",
            check: flag("inn_rest", "brindle_mainland") },
        ],
      },
      medium: {
        perk: perk(1000, 300, true),
        tasks: [
          { id: "hearth_shrine_rows", text: "Relight the Shrine of Green Rows",
            where: "Farming Guild Sanctuary, through the guild gate by Seed Master Martin.",
            check: shrine("shrine_farming_guild") },
          { id: "hearth_shrine_banner", text: "Relight the Shrine of the Sworn Banner",
            where: "Guild Hall, entered once your guild is founded.",
            check: shrine("shrine_guild_hall") },
          { id: "hearth_guild_founded", text: "Found your guild",
            where: "Guild Registrar by the Oath Guildhall sells the Guild Charter Scroll.",
            check: { kind: "guildFounded" } },
          { id: "hearth_harvest", text: "Harvest a farming patch",
            where: "Plant, wait for the crop to ripen (stage 3), then harvest the patch.",
            check: flag("harvest_patch") },
          { id: "hearth_furniture_1", text: "Build a piece of furniture in your cottage",
            where: "House Builder in the Hero's Cottage; bring a saw, a hammer and the recipe's materials.",
            check: counter("furniture", 1) },
        ],
      },
      hard: {
        perk: perk(2500, 750, true),
        tasks: [
          { id: "hearth_trophy", text: "Display a boss trophy in your Hero's Cottage Trophy Hall",
            where: "Journal → 🏆 Boss Codex: defeat a catalogued boss, then tap Display.",
            check: { kind: "trophyDisplayed" } },
          { id: "hearth_rooms_3", text: "Build a third room in your Hero's Cottage",
            where: "House Builder in the cottage. A Workshop needs Construction 15; a Formal Garden needs only coins.",
            check: counter("houseRooms", 3) },
          { id: "hearth_gloom_cottage", text: "Claim the cottage's other corner in the Gloom",
            where: "Step Sideways in the Hero's Cottage; shadow stones seal the south-east pocket.",
            check: gloomSecret("gloom_secret_hero_cottage") },
          { id: "hearth_farming_20", text: "Reach Farming level 20",
            where: "Herb and tree patches in Brindle and the Farming Guild Sanctuary.",
            check: skill("farming", 20) },
        ],
      },
      elite: {
        perk: perk(5000, 1500, true, "Hearthkeeper"),
        tasks: [
          { id: "hearth_gloom_rows_banner", text: "Claim the fallow row and the founders' niche in the Gloom",
            where: "Step Sideways in the Farming Guild Sanctuary and the Guild Hall; shadow stones seal one pocket in each.",
            check: all(gloomSecret("gloom_secret_farming_guild"), gloomSecret("gloom_secret_guild_hall")) },
          { id: "hearth_construction_37", text: "Reach Construction level 37",
            where: "Saw planks, build furniture and rooms; 37 unlocks the Pet Menagerie.",
            check: skill("construction", 37) },
          { id: "hearth_furniture_5", text: "Fill 5 furniture slots in your Hero's Cottage",
            where: "House Builder recipes across your rooms; each built piece fills one slot.",
            check: counter("furniture", 5) },
          { id: "hearth_wisps_all", text: "Read all 6 wisp notes of cottage, guild hall and farming guild",
            where: "Two in each: cottage hearth, guild records, green rows.",
            check: wisps([...WISPS.hero_cottage, ...WISPS.guild_hall, ...WISPS.farming_guild], 6) },
        ],
      },
    },
  },
  {
    id: "expeditions",
    name: "The Three Expeditions",
    emoji: "🐉",
    zoneIds: ["chambers_of_the_deep", "theatre_of_thorns", "shattered_gods_dungeon"],
    zoneNames: ["Chambers of the Deep", "Theatre of Thorns", "Shattered Gods Dungeon"],
    blurb: "No shrines burn inside the Chambers or the Theatre — their expeditions keep their own rules, printed in the journal.",
    tiers: {
      easy: {
        perk: perk(250, 100, false),
        tasks: [
          { id: "exp_visit_shattered", text: "Enter the Shattered Gods Dungeon",
            where: "Shattered Gods Dungeon Entrance in south-west Brindle.",
            check: any(visited("shattered_gods_dungeon"), shrine("shrine_shattered_gods"), boss("boss_graardor"), boss("boss_zilyana")) },
          { id: "exp_shrine_truce", text: "Relight the Shrine of the Frozen Truce",
            where: "Shattered Gods Dungeon, near the entrance — the one expedition shrine.",
            check: shrine("shrine_shattered_gods") },
          { id: "exp_visit_theatre", text: "Enter the Theatre of Thorns",
            where: "Theatre of Thorns Portal in south-east Brindle.",
            check: any(visited("theatre_of_thorns"), boss("boss_verza"), quest("act5_the_ninth_oath")) },
          { id: "exp_visit_chambers", text: "Enter the Chambers of the Deep",
            where: "Chambers of the Deep Portal in south-east Brindle, across the river bridge.",
            check: any(visited("chambers_of_the_deep"), boss("boss_tekton"), boss("boss_mutadile"), boss("boss_ulm")) },
        ],
      },
      medium: {
        perk: perk(1000, 300, true),
        tasks: [
          { id: "exp_tekton", text: "Defeat Ferron the Obsidian Smith (Chamber 1)",
            where: "Chambers of the Deep. Stay off his scattered Molten Spark tiles.",
            check: boss("boss_tekton") },
          { id: "exp_verza", text: "Defeat Verza Thorne",
            where: "Theatre of Thorns. Dodge her Fireball square and Rockfall marks, then claim the sanguine chest.",
            check: boss("boss_verza") },
          { id: "exp_wisps_2", text: "Read 2 of the 6 wisp notes across the three expeditions",
            where: "Two per expedition, near the bosses and reward chests.",
            check: wisps([...WISPS.chambers_of_the_deep, ...WISPS.theatre_of_thorns, ...WISPS.shattered_gods_dungeon], 2) },
        ],
      },
      hard: {
        perk: perk(2500, 750, true),
        tasks: [
          { id: "exp_mutadile", text: "Defeat Mossasaur & Tree of Life (Chamber 2)",
            where: "Chambers of the Deep. Its Water Surge marks your column — step east or west off it.",
            check: boss("boss_mutadile") },
          { id: "exp_shattered_pair", text: "Defeat both General Graalor and Commander Zilvara",
            where: "Shattered Gods Dungeon: Graalor holds the west hall, Zilvara the east. (The Battle Honour of the same name counts Graalor alone; this ledger asks for both, as its text says.)",
            check: all(boss("boss_graardor"), boss("boss_zilyana")) },
          { id: "exp_ninth_oath", text: "Complete the quest \"The Ninth Oath\"",
            where: "Guildmaster Brian in the Weapon Shop, east Brindle — the main story's final chapter.",
            check: quest("act5_the_ninth_oath") },
          { id: "exp_wisps_4", text: "Read 4 of the 6 wisp notes across the three expeditions",
            where: "Chambers, Theatre and Shattered Gods, two notes each.",
            check: wisps([...WISPS.chambers_of_the_deep, ...WISPS.theatre_of_thorns, ...WISPS.shattered_gods_dungeon], 4) },
        ],
      },
      elite: {
        perk: perk(5000, 1500, true, "Expedition Lanternbearer"),
        tasks: [
          { id: "exp_ulm", text: "Defeat The Great Ulm (final chamber)",
            where: "Chambers of the Deep, Chamber 3, after Ferron and Mossasaur. Dodge the Falling Crystal square and Lightning Surge row.",
            check: boss("boss_ulm") },
          { id: "exp_album_12", text: "Collect 12 different treasures for the Treasure Album",
            where: "📖 Album: rare drops from the Chambers, Eldmere bosses and the Deep Emberwilds, each at its printed odds.",
            check: counter("albumDistinct", 12) },
          { id: "exp_wisps_all", text: "Read all 6 wisp notes across the three expeditions",
            where: "Two in each expedition — the last ones wait by the reward chests.",
            check: wisps([...WISPS.chambers_of_the_deep, ...WISPS.theatre_of_thorns, ...WISPS.shattered_gods_dungeon], 6) },
          { id: "exp_bosses_10", text: "Defeat 10 different Boss Codex bosses",
            where: "Journal → 🏆 Boss Codex lists all 13 catalogued bosses and where each one haunts.",
            check: counter("bosses", 10) },
        ],
      },
    },
  },
];

export const LEDGER_REGION_IDS = LEDGER_REGIONS.map(r => r.id);
const REGION_BY_ID = new Map(LEDGER_REGIONS.map(r => [r.id, r]));

export function ledgerRegion(id: string): LedgerRegion | undefined {
  return REGION_BY_ID.get(id);
}

/** Region covering a zone, or undefined for an unknown zone id. */
export function ledgerRegionForZone(zoneId: string): LedgerRegion | undefined {
  return LEDGER_REGIONS.find(r => r.zoneIds.includes(zoneId));
}

export const LEDGER_RULES =
  "Lantern Ledgers are region diaries: seven ledgers cover every zone, each with Easy, Medium, Hard and Elite tasks drawn only from activities already in Eldmere. "
  + "Most progress is read from your existing record — quests, bosses, shrines, secrets, wisp notes, skills and kill counters count retroactively, so an old hero is credited for work already done. "
  + "A few deeds no record can prove (placing a lantern, stepping sideways, resting or travelling at a shrine, harvesting, a successful pickpocket, an inn rest, an Ember Caves wave, entering a zone) are noted in the ledger from the day it opens. "
  + "Finish every task in a tier to claim its printed perk once: coins and Oathkeeping XP, an Oath Flask refill from Medium up, and a region title at Elite. Tiers claim independently; no tier gates another, and no perk changes drop odds, prices or combat numbers. "
  + "Swearing the Second Oath keeps your ledgers: tasks already complete stay complete and claimed tiers stay claimed, even though the story starts over.";

// ---- Progress derivation ---------------------------------------------

export interface LedgerTaskProgress {
  task: LedgerTask;
  done: boolean;
  /** Progress toward the task, clamped to target for display. */
  current: number;
  target: number;
  /** Where the proof came from: existing save, ledger flag, or both. */
  source: "derived" | "flag" | "mixed";
}

export interface LedgerTierProgress {
  tier: LedgerTierId;
  label: string;
  tasks: LedgerTaskProgress[];
  doneCount: number;
  totalCount: number;
  complete: boolean;
  claimed: boolean;
  claimable: boolean;
  perk: LedgerPerk;
  perkText: string;
}

export interface LedgerRegionProgress {
  region: LedgerRegion;
  tiers: LedgerTierProgress[];
  doneCount: number;
  totalCount: number;
  claimedTiers: number;
  /** True when the player is standing in one of this region's zones. */
  here: boolean;
  /** First incomplete task in the lowest incomplete tier, if any. */
  nextTask: LedgerTaskProgress | null;
  /** Lowest complete-but-unclaimed tier, if any. */
  nextClaim: LedgerTierId | null;
}

export interface LedgerViewModel {
  regions: LedgerRegionProgress[];
  tasksDone: number;
  tasksTotal: number;
  tiersClaimed: number;
  tiersTotal: number;
  summary: string;
  rules: string;
}

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
function list(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
function rec(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function counterValue(p: LedgerPlayerLike, c: LedgerCounter): number {
  switch (c) {
    case "agilityLaps": return num(p.agilityLapCount);
    case "cryptChests": return num(p.cryptState?.chestsLooted);
    case "dailyClaims": return num(p.dailyOathTotalClaims);
    case "dailyBestStreak": return num(p.dailyOathBestStreak);
    case "errands": return Object.keys(rec(p.townErrandsDone)).length;
    case "riddles": return Object.values(rec(p.completedRiddles)).reduce<number>((s, n) => s + num(n), 0);
    case "albumDistinct": return Object.values(rec(p.treasureAlbum)).filter(n => num(n) > 0).length;
    case "questPoints": return num(p.questPoints);
    case "titles": return list(p.titles).length;
    case "houseRooms": return Array.isArray(p.house?.rooms) ? p.house.rooms.length : 0;
    case "furniture":
      return (Array.isArray(p.house?.rooms) ? p.house.rooms : [])
        .reduce((s, r) => s + Object.keys(rec(r?.furniture)).length, 0);
    case "housedPets": return list(p.house?.housedPets).length;
    case "marketOffers":
      return (Array.isArray(p.marketOffers) ? p.marketOffers : []).filter(o => o?.isCompleted).length;
    case "bosses": return new Set(list(p.defeatedBosses)).size;
    case "honours": return new Set(list(p.battleHonours?.completedTasks)).size;
    case "questsDone":
      return Object.values(rec(p.storyQuests)).filter(q => !!(q as { done?: unknown })?.done).length;
    case "shrinesLit": return new Set(list(p.sideways?.shrinesLit)).size;
    case "wispsRead": return new Set(list(p.sideways?.wispsRead)).size;
    case "maxSkillLevel":
      return Object.values(rec(p.skills)).reduce<number>((m, s) => Math.max(m, num((s as { level?: unknown })?.level)), 0);
    case "totalSkillLevels":
      return Object.values(rec(p.skills)).reduce<number>((s, sk) => s + num((sk as { level?: unknown })?.level), 0);
  }
}

interface EvalResult { current: number; target: number; done: boolean; source: "derived" | "flag" | "mixed" }
const bool = (done: boolean, source: EvalResult["source"] = "derived"): EvalResult =>
  ({ current: done ? 1 : 0, target: 1, done, source });
const counted = (current: number, target: number): EvalResult =>
  ({ current: Math.min(Math.max(0, current), target), target, done: current >= target, source: "derived" });

function evaluate(check: LedgerCheck, p: LedgerPlayerLike, flags: Set<string>): EvalResult {
  switch (check.kind) {
    case "quest": return bool(!!p.storyQuests?.[check.questId]?.done);
    case "bounty": return bool(!!p.bounties?.[check.bountyId]?.claimed);
    case "honour": return bool(list(p.battleHonours?.completedTasks).includes(check.honourId));
    case "kc": return counted(num(p.battleHonours?.kc?.[check.npcId]), check.count);
    case "boss": return bool(list(p.defeatedBosses).includes(check.bossId));
    case "shrine": return bool(list(p.sideways?.shrinesLit).includes(check.shrineId));
    case "lanternSecret": return bool(list(p.lantern?.claimed).includes(check.secretId));
    case "gloomSecret": return bool(list(p.sideways?.gloomSecretsClaimed).includes(check.secretId));
    case "wisps": {
      const read = new Set(list(p.sideways?.wispsRead));
      return counted(check.wispIds.filter(id => read.has(id)).length, check.count);
    }
    case "skill": return counted(num(p.skills?.[check.skillId]?.level), check.level);
    case "codex": return bool(list(p.codexUnlocked).includes(check.codexId));
    case "faction": return counted(num(p.factionRep?.[check.factionId]), check.rep);
    case "counter": return counted(counterValue(p, check.counter), check.count);
    case "itemOwned": {
      const inBag = (Array.isArray(p.inventory) ? p.inventory : [])
        .some(s => s?.itemId === check.itemId && num(s.amount) > 0);
      const inBank = num(p.bank?.[check.itemId]) > 0;
      const worn = Object.values(rec(p.equipment)).includes(check.itemId);
      return bool(inBag || inBank || worn);
    }
    case "albumItem": return bool(num(p.treasureAlbum?.[check.itemId]) > 0);
    case "tutorialStep": return counted(num(p.tutorialStep), check.step);
    case "lanternTaught": return bool(!!p.lantern?.taught);
    case "guildFounded": return bool(!!p.guild);
    case "marketClosed": return bool(p.oathModes?.mode === "iron" || p.oathModes?.mode === "ashen");
    case "trophyDisplayed": return bool(typeof p.displayedTrophy === "string" && p.displayedTrophy.length > 0);
    case "patchStage":
      return bool((Array.isArray(p.farmingPatches) ? p.farmingPatches : [])
        .some(patch => num(patch?.stage) >= check.stage));
    case "flag": {
      if (check.zoneId) return bool(flags.has(`${check.deed}@${check.zoneId}`), "flag");
      for (const f of flags) if (f === check.deed || f.startsWith(`${check.deed}@`)) return bool(true, "flag");
      return bool(false, "flag");
    }
    case "visited": return bool(flags.has(`visited@${check.zoneId}`), "flag");
    case "any": {
      const parts = check.checks.map(c => evaluate(c, p, flags));
      const best = parts.reduce((a, b) =>
        (b.current / Math.max(1, b.target)) > (a.current / Math.max(1, a.target)) ? b : a, parts[0]);
      const sources = new Set(parts.map(x => x.source));
      return { ...best, source: sources.size > 1 ? "mixed" : best.source };
    }
    case "all": {
      const parts = check.checks.map(c => evaluate(c, p, flags));
      const doneCount = parts.filter(x => x.done).length;
      const sources = new Set(parts.map(x => x.source));
      return {
        current: doneCount, target: parts.length, done: doneCount === parts.length,
        source: sources.size > 1 ? "mixed" : parts[0].source,
      };
    }
  }
}

/** Printed perk line, e.g. "1,000 coins · 300 Oathkeeping XP · Oath Flask refilled". */
export function ledgerPerkText(perk: LedgerPerk): string {
  const parts = [
    `${perk.coins.toLocaleString("en-US")} coins`,
    `${perk.oathkeepingXp.toLocaleString("en-US")} Oathkeeping XP`,
  ];
  if (perk.flaskRefill) parts.push("Oath Flask refilled");
  if (perk.title) parts.push(`title "${perk.title}"`);
  return parts.join(" · ");
}

export function ledgerTaskProgress(
  task: LedgerTask, player: LedgerPlayerLike, state: LedgerState,
): LedgerTaskProgress {
  const r = evaluate(task.check, player ?? {}, new Set(state?.flags ?? []));
  if (!r.done && (state?.completedTasks ?? []).includes(task.id)) {
    return { task, done: true, current: r.target, target: r.target, source: r.source };
  }
  return { task, done: r.done, current: r.current, target: r.target, source: r.source };
}

/** Every ledger task id, in roster order. */
export const LEDGER_TASK_IDS: string[] = LEDGER_REGIONS.flatMap(r =>
  LEDGER_TIERS.flatMap(t => r.tiers[t].tasks.map(task => task.id)));

/**
 * Task ids complete right now (derived, flagged, or already stamped).
 * The Second Oath transform stamps these into completedTasks before
 * the story reset, so no finished ledger work is ever un-done by NG+.
 */
export function completedLedgerTaskIds(
  player: LedgerPlayerLike, state: LedgerState,
): string[] {
  const vm = ledgerViewModel(player, state);
  const done: string[] = [];
  for (const region of vm.regions) {
    for (const tier of region.tiers) {
      for (const t of tier.tasks) if (t.done) done.push(t.task.id);
    }
  }
  return done;
}

export function ledgerViewModel(player: LedgerPlayerLike, state: LedgerState): LedgerViewModel {
  const p = player ?? {};
  const flags = new Set(state?.flags ?? []);
  const stamped = new Set(state?.completedTasks ?? []);
  const claimed = new Set(state?.claimedTiers ?? []);
  let tasksDone = 0, tasksTotal = 0, tiersClaimed = 0;

  const regions = LEDGER_REGIONS.map(region => {
    const tiers = LEDGER_TIERS.map(tier => {
      const def = region.tiers[tier];
      const tasks = def.tasks.map(task => {
        const r = evaluate(task.check, p, flags);
        // Stamped at a Second Oath: complete in an earlier telling,
        // complete forever (claimed tiers already behaved this way).
        if (!r.done && stamped.has(task.id)) {
          return { task, done: true, current: r.target, target: r.target, source: r.source };
        }
        return { task, done: r.done, current: r.current, target: r.target, source: r.source };
      });
      const doneCount = tasks.filter(t => t.done).length;
      const complete = doneCount === tasks.length;
      const isClaimed = claimed.has(`${region.id}:${tier}`);
      tasksDone += doneCount; tasksTotal += tasks.length;
      if (isClaimed) tiersClaimed++;
      return {
        tier, label: LEDGER_TIER_LABEL[tier], tasks,
        doneCount, totalCount: tasks.length, complete,
        claimed: isClaimed, claimable: complete && !isClaimed,
        perk: def.perk, perkText: ledgerPerkText(def.perk),
      } satisfies LedgerTierProgress;
    });
    const nextTier = tiers.find(t => !t.complete);
    const nextClaimTier = tiers.find(t => t.claimable);
    return {
      region, tiers,
      doneCount: tiers.reduce((s, t) => s + t.doneCount, 0),
      totalCount: tiers.reduce((s, t) => s + t.totalCount, 0),
      claimedTiers: tiers.filter(t => t.claimed).length,
      here: !!p.zoneId && region.zoneIds.includes(p.zoneId),
      nextTask: nextTier?.tasks.find(t => !t.done) ?? null,
      nextClaim: nextClaimTier?.tier ?? null,
    } satisfies LedgerRegionProgress;
  });

  const tiersTotal = LEDGER_REGIONS.length * LEDGER_TIERS.length;
  return {
    regions, tasksDone, tasksTotal, tiersClaimed, tiersTotal,
    summary: `Lantern Ledgers ${tasksDone}/${tasksTotal} tasks · ${tiersClaimed}/${tiersTotal} tier perks claimed.`,
    rules: LEDGER_RULES,
  };
}

/** One-line state for HUD/journal headers. */
export function ledgerSummary(player: LedgerPlayerLike, state: LedgerState): string {
  return ledgerViewModel(player, state).summary;
}

// ---- Recording deeds & claiming perks --------------------------------

const DEED_SET = new Set<string>(LEDGER_DEEDS);
const ZONE_SET = new Set<string>(KNOWN_ZONE_IDS);

export interface LedgerRecordResult {
  state: LedgerState;
  /** True only the first time this deed/visit is recorded. */
  recorded: boolean;
}

/**
 * Record a deed flag. Always pass the current zoneId (tasks that name
 * a zone only credit that zone). Returns the input state unchanged
 * (same reference) when the deed was already recorded or is unknown,
 * so callers can toast only on `recorded`.
 */
export function recordLedgerDeed(
  state: LedgerState, deed: LedgerDeed, zoneId?: string,
): LedgerRecordResult {
  if (!DEED_SET.has(deed)) return { state, recorded: false };
  if (zoneId !== undefined && !ZONE_SET.has(zoneId)) return { state, recorded: false };
  const flag = zoneId ? `${deed}@${zoneId}` : deed;
  if ((state?.flags ?? []).includes(flag)) return { state, recorded: false };
  return {
    state: { ...state, version: 1, flags: [...(state?.flags ?? []), flag], claimedTiers: [...(state?.claimedTiers ?? [])], completedTasks: [...(state?.completedTasks ?? [])] },
    recorded: true,
  };
}

/** Record entering a zone. Call on changeZone success, spawn and load. */
export function recordLedgerVisit(state: LedgerState, zoneId: string): LedgerRecordResult {
  return recordLedgerDeed(state, "visited", zoneId);
}

export interface LedgerClaimResult {
  ok: boolean;
  /** Printed reason when ok is false (incomplete / already claimed / unknown). */
  reason?: string;
  /** Reward descriptor for the integrator to pay; present only when ok. */
  reward?: LedgerPerk & { regionId: string; regionName: string; tier: LedgerTierId; perkText: string };
  /** New state when ok; the input state unchanged otherwise. */
  state: LedgerState;
}

/**
 * Claim a completed tier's perk, once. Pure: validates against derived
 * progress, returns the reward descriptor and the new state; paying
 * coins/XP/flask/title is the integrator's job (INTEGRATION.md §4).
 */
export function claimLedgerTier(
  player: LedgerPlayerLike, state: LedgerState, regionId: string, tier: LedgerTierId,
): LedgerClaimResult {
  const region = REGION_BY_ID.get(regionId);
  if (!region || !LEDGER_TIERS.includes(tier)) {
    return { ok: false, reason: "Unknown ledger tier.", state };
  }
  const key = `${regionId}:${tier}`;
  if ((state?.claimedTiers ?? []).includes(key)) {
    return { ok: false, reason: `${region.name} ${LEDGER_TIER_LABEL[tier]} perk already claimed.`, state };
  }
  const vm = ledgerViewModel(player, state);
  const tierVm = vm.regions.find(r => r.region.id === regionId)!.tiers.find(t => t.tier === tier)!;
  if (!tierVm.complete) {
    return {
      ok: false, state,
      reason: `${region.name} ${LEDGER_TIER_LABEL[tier]} is not complete (${tierVm.doneCount}/${tierVm.totalCount} tasks).`,
    };
  }
  const perk = region.tiers[tier].perk;
  return {
    ok: true,
    reward: { ...perk, regionId, regionName: region.name, tier, perkText: ledgerPerkText(perk) },
    state: {
      ...state, version: 1,
      flags: [...(state?.flags ?? [])],
      claimedTiers: [...(state?.claimedTiers ?? []), key],
      completedTasks: [...(state?.completedTasks ?? [])],
    },
  };
}

// ---- Sanitizer --------------------------------------------------------

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const CLAIM_KEYS = new Set(
  LEDGER_REGIONS.flatMap(r => LEDGER_TIERS.map(t => `${r.id}:${t}`)),
);
const TASK_KEYS = new Set(LEDGER_TASK_IDS);

function isValidFlag(f: unknown): f is string {
  if (typeof f !== "string" || f.length > 64) return false;
  const at = f.indexOf("@");
  if (at === -1) return DEED_SET.has(f);
  return DEED_SET.has(f.slice(0, at)) && ZONE_SET.has(f.slice(at + 1));
}

/**
 * Sanitize an untrusted `player.ledgers` value (save load / import).
 * Known flags and claims are kept only if they name a real deed, zone,
 * region and tier; duplicates collapse. Unknown top-level keys from a
 * newer build ride through untouched (downgrade safety, matching
 * sanitizeSideways); dangerous keys are dropped. Never throws.
 */
export function sanitizeLedgerState(raw: unknown): LedgerState {
  const recIn = rec(raw);
  const flags = [...new Set(list(recIn.flags).filter(isValidFlag))].slice(0, 512);
  const claimedTiers = [...new Set(
    list(recIn.claimedTiers).filter(k => CLAIM_KEYS.has(k)),
  )].slice(0, CLAIM_KEYS.size);
  const completedTasks = [...new Set(
    list(recIn.completedTasks).filter(k => TASK_KEYS.has(k)),
  )].slice(0, TASK_KEYS.size);
  const out: LedgerState = { version: 1, flags, claimedTiers, completedTasks };
  for (const [k, v] of Object.entries(recIn)) {
    if (k === "version" || k === "flags" || k === "claimedTiers" || k === "completedTasks") continue;
    if (DANGEROUS_KEYS.has(k)) continue;
    out[k] = v;
  }
  return out;
}
