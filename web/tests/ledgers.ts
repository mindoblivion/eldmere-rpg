// Lantern Ledgers (Lane C): roster integrity, derived progress, flag
// deeds, tier claiming and the sanitizer. Standalone — imports only
// ../ledgers, so it runs before integration and after placement at
// web/tests/ledgers.ts (adjust the import to ../src/ledgers there).
// Run: esbuild tests/ledgers.ts --bundle --platform=node --format=esm
//      --outfile=/tmp/ledgers.mjs && node /tmp/ledgers.mjs
import {
  LEDGER_REGIONS, LEDGER_TIERS, LEDGER_DEEDS, KNOWN_ZONE_IDS, KNOWN_SKILL_IDS,
  defaultLedgerState, sanitizeLedgerState, ledgerViewModel, ledgerSummary,
  ledgerPerkText, recordLedgerDeed, recordLedgerVisit, claimLedgerTier,
  ledgerRegionForZone, type LedgerCheck, type LedgerPlayerLike,
} from "../src/ledgers";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

// ---- Roster integrity -------------------------------------------------
const allTasks = LEDGER_REGIONS.flatMap(r =>
  LEDGER_TIERS.flatMap(t => r.tiers[t].tasks.map(task => ({ region: r, tier: t, task }))));
check("7 regions, 28 tiers", LEDGER_REGIONS.length === 7);
check("every tier has 3-5 tasks",
  LEDGER_REGIONS.every(r => LEDGER_TIERS.every(t => r.tiers[t].tasks.length >= 3 && r.tiers[t].tasks.length <= 5)),
  `${allTasks.length} tasks total`);
check("task ids unique", new Set(allTasks.map(x => x.task.id)).size === allTasks.length);
check("region ids unique", new Set(LEDGER_REGIONS.map(r => r.id)).size === LEDGER_REGIONS.length);
const coveredZones = LEDGER_REGIONS.flatMap(r => r.zoneIds);
check("all 16 zones covered exactly once",
  coveredZones.length === 16 && new Set(coveredZones).size === 16
  && KNOWN_ZONE_IDS.every(z => coveredZones.includes(z)),
  coveredZones.join(","));
check("zoneNames align with zoneIds",
  LEDGER_REGIONS.every(r => r.zoneNames.length === r.zoneIds.length));
check("every task prints text and a where-direction",
  allTasks.every(x => x.task.text.length > 10 && x.task.where.length > 10));
check("no filler kill counts (max kc <= 25, the existing Bone Breaker honour)",
  allTasks.every(x => {
    const walk = (c: LedgerCheck): boolean =>
      c.kind === "kc" ? c.count <= 25
      : c.kind === "any" || c.kind === "all" ? c.checks.every(walk) : true;
    return walk(x.task.check);
  }));
check("skill checks name real skills",
  allTasks.every(x => {
    const walk = (c: LedgerCheck): boolean =>
      c.kind === "skill" ? (KNOWN_SKILL_IDS as readonly string[]).includes(c.skillId)
      : c.kind === "any" || c.kind === "all" ? c.checks.every(walk) : true;
    return walk(x.task.check);
  }));
check("flag/visited checks name real deeds and zones",
  allTasks.every(x => {
    const walk = (c: LedgerCheck): boolean =>
      c.kind === "flag" ? (LEDGER_DEEDS as readonly string[]).includes(c.deed)
        && (!c.zoneId || (KNOWN_ZONE_IDS as readonly string[]).includes(c.zoneId))
      : c.kind === "visited" ? (KNOWN_ZONE_IDS as readonly string[]).includes(c.zoneId)
      : c.kind === "any" || c.kind === "all" ? c.checks.every(walk) : true;
    return walk(x.task.check);
  }));
check("wisp tasks count within their named set, ids unique per task",
  allTasks.every(x => x.task.check.kind !== "wisps"
    || (x.task.check.count <= x.task.check.wispIds.length
      && new Set(x.task.check.wispIds).size === x.task.check.wispIds.length)));
const allWispIds = allTasks.flatMap(x => x.task.check.kind === "wisps" ? x.task.check.wispIds : []);
check("wisp roster covers the 37 notes", new Set(allWispIds).size === 37,
  `${new Set(allWispIds).size} distinct`);
check("perks printed and sane: coins/xp rise by tier, flask Medium+, title Elite only",
  LEDGER_REGIONS.every(r => {
    const e = r.tiers.easy.perk, m = r.tiers.medium.perk, h = r.tiers.hard.perk, x = r.tiers.elite.perk;
    return e.coins < m.coins && m.coins < h.coins && h.coins < x.coins
      && e.oathkeepingXp < m.oathkeepingXp && m.oathkeepingXp < h.oathkeepingXp && h.oathkeepingXp < x.oathkeepingXp
      && !e.flaskRefill && m.flaskRefill && h.flaskRefill && x.flaskRefill
      && !e.title && !m.title && !h.title && !!x.title
      && LEDGER_TIERS.every(t => ledgerPerkText(r.tiers[t].perk).includes("coins"));
  }));
check("elite titles unique", new Set(LEDGER_REGIONS.map(r => r.tiers.elite.perk.title)).size === 7);
check("region lookup by zone", ledgerRegionForZone("sunken_crypts")?.id === "buried_roads"
  && ledgerRegionForZone("nope") === undefined);

// ---- Empty / old-save derivation --------------------------------------
const empty = ledgerViewModel({}, defaultLedgerState());
check("empty player: nothing done, nothing claimable, no crash",
  empty.tasksDone === 0 && empty.tiersClaimed === 0
  && empty.regions.every(r => r.nextClaim === null && r.nextTask !== null));
check("summary counts tasks and tiers",
  empty.summary.includes(`0/${empty.tasksTotal}`) && empty.summary.includes("0/28"));

// A veteran save: derived credit without any ledger flags.
const veteran: LedgerPlayerLike = {
  zoneId: "brindle_mainland",
  tutorialStep: 7, questPoints: 20,
  skills: { woodcutting: { level: 30 }, fishing: { level: 30 }, mining: { level: 30 },
    oathkeeping: { level: 12 }, thieving: { level: 60 }, firemaking: { level: 50 },
    farming: { level: 40 }, construction: { level: 45 } },
  storyQuests: Object.fromEntries(
    ["act1_the_unlit_hearth", "side_the_toll_takers_bell", "act1_whispers_in_the_crypt",
     "side_bats_in_the_belfry", "side_blood_in_the_crypt", "side_the_beast_below",
     "act2_rebuilding_the_sea_cutter", "side_embers_for_the_champion",
     "act3_the_ninth_lantern", "act4_sigil_of_the_wild", "side_ashes_remember",
     "act5_the_ninth_oath"].map(id => [id, { done: true }])),
  bounties: { bounty_goblins: { claimed: true } },
  battleHonours: { completedTasks: ["bh_goblins", "bh_skeletons", "bh_embermaw"],
    kc: { giant_rat: 40, goblin: 60, skeleton: 80, boss_magmaw: 2 } },
  defeatedBosses: ["boss_snagtooth", "boss_malakor", "boss_grimjaw", "boss_embermaw",
    "boss_chaos_wisp", "boss_venomara", "boss_ursalor", "boss_tekton", "boss_mutadile",
    "boss_ulm", "boss_verza", "boss_graardor", "boss_zilyana"],
  displayedTrophy: "boss_ulm",
  factionRep: { iron_vow: 400, sylvan_concord: 400, lantern_keepers: 400 },
  lantern: { taught: true, claimed: ["secret_starter_grove", "secret_crypt_niche",
    "secret_slayer_alcove", "secret_sunken_vault"] },
  sideways: {
    shrinesLit: ["shrine_starter_isle", "shrine_brindle", "shrine_grimjaw",
      "shrine_skeleton_crypt", "shrine_dragon_crypt", "shrine_slayer_crypt",
      "shrine_hero_cottage", "shrine_deep_emberwilds", "shrine_cindervale",
      "shrine_farming_guild", "shrine_guild_hall", "shrine_sunken_crypts",
      "shrine_shattered_gods"],
    wispsRead: [...new Set(allWispIds)],
    gloomSecretsClaimed: ["gloom_secret_starter_isle", "gloom_secret_brindle_mainland",
      "gloom_secret_skeleton_crypt", "gloom_secret_slayer_crypt",
      "gloom_secret_hero_cottage", "gloom_secret_deep_emberwilds",
      "gloom_secret_cindervale_isle", "gloom_secret_farming_guild",
      "gloom_secret_guild_hall", "gloom_secret_sunken_crypts"],
  },
  agilityLapCount: 30,
  cryptState: { wardensDefeated: {}, chestsLooted: 4 },
  house: { rooms: [{ furniture: { a: "x", b: "y" } }, { furniture: { a: "x" } },
    { furniture: { a: "x", b: "y" } }], housedPets: ["pet_goblin"] },
  guild: { name: "Test" },
  farmingPatches: [{ stage: 3, seedId: "ranarr_seed" }],
  treasureAlbum: Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`item_${i}`, 1])),
  marketOffers: [{ isCompleted: true }],
  dailyOathTotalClaims: 9,
  inventory: [{ itemId: "ember_cape", amount: 1 }],
};
const vetVm = ledgerViewModel(veteran, defaultLedgerState());
const flagOnly = vetVm.regions.flatMap(r => r.tiers.flatMap(t => t.tasks)).filter(t => !t.done);
check("veteran derives everything except flag-only deeds",
  flagOnly.every(t => t.source === "flag"),
  `remaining: ${flagOnly.map(t => t.task.id).join(",")}`);
check("veteran remaining flag tasks are the documented set",
  JSON.stringify(flagOnly.map(t => t.task.id).sort()) === JSON.stringify([
    "brindle_pickpocket", "hearth_harvest", "hearth_inn_rest",
    "starter_place_lantern", "wilds_step_sideways",
  ].sort()));
check("here marker follows zoneId",
  vetVm.regions.find(r => r.region.id === "brindle")!.here
  && !vetVm.regions.find(r => r.region.id === "cindervale")!.here);
check("derived progress clamps display counts",
  vetVm.regions.flatMap(r => r.tiers.flatMap(t => t.tasks))
    .every(t => t.current <= t.target && t.current >= 0));

// Shattered pair: Graalor alone (the existing honour's rule) is not enough.
const graalorOnly = ledgerViewModel(
  { defeatedBosses: ["boss_graardor"], battleHonours: { completedTasks: ["bh_shattered"] } },
  defaultLedgerState());
const pair = graalorOnly.regions.find(r => r.region.id === "expeditions")!
  .tiers.find(t => t.tier === "hard")!.tasks.find(t => t.task.id === "exp_shattered_pair")!;
check("shattered pair needs both bosses (1/2 with Graalor alone)",
  !pair.done && pair.current === 1 && pair.target === 2);

// ---- Flags -------------------------------------------------------------
let st = defaultLedgerState();
const r1 = recordLedgerDeed(st, "place_lantern", "starter_isle");
check("record deed once", r1.recorded && r1.state.flags.includes("place_lantern@starter_isle"));
const r2 = recordLedgerDeed(r1.state, "place_lantern", "starter_isle");
check("re-record is a no-op returning same state", !r2.recorded && r2.state === r1.state);
check("unknown deed/zone rejected",
  !recordLedgerDeed(st, "nope" as never, "starter_isle").recorded
  && !recordLedgerDeed(st, "place_lantern", "nope").recorded);
check("input state not mutated", st.flags.length === 0);
st = recordLedgerVisit(r1.state, "theatre_of_thorns").state;
const visitVm = ledgerViewModel({}, st);
check("visited flag credits the visit task",
  visitVm.regions.find(r => r.region.id === "expeditions")!
    .tiers[0].tasks.find(t => t.task.id === "exp_visit_theatre")!.done);
check("zoned flag does not credit another zone's task",
  !ledgerViewModel({}, recordLedgerDeed(defaultLedgerState(), "step_sideways", "brindle_mainland").state)
    .regions.find(r => r.region.id === "emberwilds")!
    .tiers.find(t => t.tier === "hard")!.tasks.find(t => t.task.id === "wilds_step_sideways")!.done);

// ---- Claiming ----------------------------------------------------------
const starterEasyDone: LedgerPlayerLike = {
  lantern: { taught: true },
  battleHonours: { kc: { giant_rat: 1 } },
  skills: { woodcutting: { level: 3 }, fishing: { level: 3 } },
};
const claim1 = claimLedgerTier(starterEasyDone, defaultLedgerState(), "starter_isle", "easy");
check("claim completed tier pays printed perk",
  claim1.ok && claim1.reward!.coins === 50 && claim1.reward!.oathkeepingXp === 25
  && !claim1.reward!.flaskRefill && claim1.state.claimedTiers.includes("starter_isle:easy"));
const claim2 = claimLedgerTier(starterEasyDone, claim1.state, "starter_isle", "easy");
check("double claim refused with reason", !claim2.ok && /already claimed/.test(claim2.reason!)
  && claim2.state === claim1.state);
const claimEarly = claimLedgerTier({}, defaultLedgerState(), "starter_isle", "elite");
check("incomplete claim refused with counts", !claimEarly.ok && /0\/3/.test(claimEarly.reason!));
check("unknown region/tier refused",
  !claimLedgerTier({}, defaultLedgerState(), "nope", "easy").ok
  && !claimLedgerTier({}, defaultLedgerState(), "starter_isle", "nope" as never).ok);
check("tiers claim independently (elite before easy, veteran)",
  claimLedgerTier(veteran, defaultLedgerState(), "expeditions", "elite").ok);
check("claim does not mutate input state", defaultLedgerState().claimedTiers.length === 0);
check("summary reflects claims",
  ledgerSummary(starterEasyDone, claim1.state).includes("1/28"));

// ---- Sanitizer ---------------------------------------------------------
const dirty = sanitizeLedgerState({
  version: 99,
  flags: ["place_lantern@starter_isle", "place_lantern@starter_isle",
    "place_lantern@nope", "bogus@starter_isle", "visited@ember_caves", 42, null],
  claimedTiers: ["brindle:easy", "brindle:easy", "brindle:bogus", "nope:easy"],
  futureField: { kept: true },
  __proto__: { polluted: true },
  constructor: "x",
});
check("sanitizer keeps only real flags/claims, deduped",
  JSON.stringify(dirty.flags) === JSON.stringify(["place_lantern@starter_isle", "visited@ember_caves"])
  && JSON.stringify(dirty.claimedTiers) === JSON.stringify(["brindle:easy"]));
check("sanitizer preserves unknown keys, drops dangerous ones, pins version",
  (dirty.futureField as { kept: boolean }).kept === true
  && !Object.prototype.hasOwnProperty.call(dirty, "constructor") && dirty.version === 1
  && ({} as Record<string, unknown>).polluted === undefined);
check("sanitizer never throws on junk",
  [null, undefined, 42, "x", [], { flags: "no" }].every(v => {
    const s = sanitizeLedgerState(v as unknown);
    return s.version === 1 && Array.isArray(s.flags) && Array.isArray(s.claimedTiers);
  }));

console.log(failures === 0 ? "\nALL LEDGER TESTS PASSED" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
