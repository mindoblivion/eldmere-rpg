// Realm Dimming + Gloom Sight (Lane A): regions, tiers, exact
// effects, derived meter, deeds, early floors, difficulty, Sight
// earn/spend/hoarding, and the add-only sanitizer. Standalone —
// imports only ../src/dimming, so it runs in laneA/ before placement
// and at web/tests/dimming.ts after it, unchanged.
// Run: esbuild tests/dimming.ts --bundle --platform=node --format=esm
//      --outfile=/tmp/dimming.mjs && node /tmp/dimming.mjs
import {
  DIMMING_REGIONS, DIMMING_TIERS, DIMMING_DEEDS, DERIVED_POINTS,
  SHRINE_ZONE, LANTERN_SECRET_ZONE, GLOOM_SECRET_ZONE,
  SIGHT_SOURCES, SIGHT_UPGRADES, SIGHT_CAP, SIGHT_HOARD_THRESHOLD,
  DIMMING_RULES_TEXT, SIGHT_RULES_TEXT,
  defaultDimmingState, sanitizeDimmingState, dimmingRegionForZone,
  dimmingTierForMeter, dimmingEffects, dimmingShopPrice, dimmingLootCoins,
  isHollowEliteSpawn, hollowEliteBonusCoins, derivedDimmingPoints,
  dimmingMeter, dimmingForZone, applyDimmingDeed, earnSight, spendSight,
  hasSightUpgrade, sightHoardPressureMult, dimmingViewModel, dimmingSummary,
  type DimmingPlayerLike,
} from "../src/dimming";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

// ---- Regions: same roster as ledgers, all 16 zones exactly once ------
const zones = DIMMING_REGIONS.flatMap(r => r.zoneIds);
check("7 regions cover 16 zones exactly once",
  DIMMING_REGIONS.length === 7 && zones.length === 16 && new Set(zones).size === 16,
  zones.join(","));
check("zoneNames align with zoneIds",
  DIMMING_REGIONS.every(r => r.zoneNames.length === r.zoneIds.length));
check("every shrine/secret map entry names a known zone",
  [SHRINE_ZONE, LANTERN_SECRET_ZONE, GLOOM_SECRET_ZONE]
    .every(m => Object.values(m).every(z => zones.includes(z))));
check("map sizes match merged tree (13 shrines, 4 lantern, 10 gloom secrets)",
  Object.keys(SHRINE_ZONE).length === 13
  && Object.keys(LANTERN_SECRET_ZONE).length === 4
  && Object.keys(GLOOM_SECRET_ZONE).length === 10);
check("unknown zone has no region", dimmingRegionForZone("nowhere") === null);

// ---- Tier boundaries ---------------------------------------------------
const tierAt = (m: number) => dimmingTierForMeter(m).id;
check("tier boundaries exact",
  tierAt(-100) === "gloomy" && tierAt(-60) === "gloomy" && tierAt(-59) === "dim"
  && tierAt(-25) === "dim" && tierAt(-24) === "steady" && tierAt(24) === "steady"
  && tierAt(25) === "bright" && tierAt(59) === "bright" && tierAt(60) === "radiant"
  && tierAt(100) === "radiant" && tierAt(9999) === "radiant" && tierAt(-9999) === "gloomy");
check("steady is fully neutral",
  (() => { const s = DIMMING_TIERS.find(t => t.id === "steady")!;
    return s.shopBuyMult === 1 && s.shopSellMult === 1 && s.lootMult === 1 && s.eliteChancePct === 0; })());
check("bright/radiant never spawn elites; dim/gloomy pay more loot",
  DIMMING_TIERS.filter(t => t.minMeter >= -24).every(t => t.eliteChancePct === 0)
  && DIMMING_TIERS.find(t => t.id === "gloomy")!.lootMult === 1.30
  && DIMMING_TIERS.find(t => t.id === "dim")!.lootMult === 1.15);

// ---- Exact effect math --------------------------------------------------
const gloomy = dimmingTierForMeter(-80), radiant = dimmingTierForMeter(80);
check("shop prices exact (buy ceil, sell floor, min 1, free stays free)",
  dimmingShopPrice(100, gloomy, "buy") === 110 && dimmingShopPrice(100, gloomy, "sell") === 90
  && dimmingShopPrice(100, radiant, "buy") === 90 && dimmingShopPrice(100, radiant, "sell") === 110
  && dimmingShopPrice(3, radiant, "buy") === 3 && dimmingShopPrice(1, gloomy, "sell") === 1
  && dimmingShopPrice(0, gloomy, "buy") === 0);
check("loot coins exact", dimmingLootCoins(100, gloomy) === 130
  && dimmingLootCoins(10, dimmingTierForMeter(-30)) === 12 // 11.5 rounds to 12
  && dimmingLootCoins(-5, gloomy) === 0);
check("elite roll exact at the boundary",
  isHollowEliteSpawn(0.199, gloomy) && !isHollowEliteSpawn(0.20, gloomy)
  && !isHollowEliteSpawn(0, radiant));
check("elite bonus coins: half base HP ceil, min 5",
  hollowEliteBonusCoins(101) === 51 && hollowEliteBonusCoins(4) === 5);

// ---- Difficulty: Story halves penalties, never cuts benefits ----------
const storyGloomy = dimmingEffects(gloomy, "story");
check("Story halves dim penalties, keeps loot bonus",
  storyGloomy.shopBuyMult === 1.05 && storyGloomy.shopSellMult === 0.95
  && storyGloomy.eliteChancePct === 10 && storyGloomy.lootMult === 1.30);
check("Story never reduces bright benefits",
  dimmingEffects(radiant, "story") === radiant
  || (dimmingEffects(radiant, "story").shopBuyMult === 0.90
    && dimmingEffects(radiant, "story").shopSellMult === 1.10));
check("other difficulties use the printed table",
  dimmingEffects(gloomy, "nightmare") === gloomy
  && dimmingEffects(gloomy, undefined) === gloomy);

// ---- Derived meter + floors ---------------------------------------------
const veteran: DimmingPlayerLike = {
  questPoints: 40,
  sideways: { shrinesLit: ["shrine_brindle", "shrine_grimjaw", "shrine_brindle"],
    gloomSecretsClaimed: ["gloom_secret_brindle_mainland"] },
  lantern: { claimed: ["secret_crypt_niche"] },
};
check("derived points: deduped, per-region, exact",
  derivedDimmingPoints(veteran, "brindle") === 2 * DERIVED_POINTS.shrineRelit + DERIVED_POINTS.gloomSecret
  && derivedDimmingPoints(veteran, "buried_roads") === DERIVED_POINTS.lanternSecret
  && derivedDimmingPoints(veteran, "emberwilds") === 0
  && derivedDimmingPoints(undefined, "brindle") === 0
  && derivedDimmingPoints(veteran, "nope") === 0);
const fresh = defaultDimmingState();
check("fresh hero: every region Steady at 0",
  DIMMING_REGIONS.every(r => dimmingMeter(fresh, { questPoints: 0 }, r.id) === 0));
const dimmed = { ...fresh, drift: { brindle: -80, starter_isle: -80 } };
check("early floor: before 10 OP nothing falls below Steady (-24)",
  dimmingMeter(dimmed, { questPoints: 9 }, "brindle") === -24
  && dimmingTierForMeter(dimmingMeter(dimmed, { questPoints: 9 }, "brindle")).id === "steady");
check("after 10 OP dimming bites; Starter Isle never dims",
  dimmingMeter(dimmed, { questPoints: 10 }, "brindle") === -80
  && dimmingMeter(dimmed, { questPoints: 40 }, "starter_isle") === 0);
check("derived + drift combine and clamp",
  dimmingMeter({ ...fresh, drift: { brindle: 95 } }, veteran, "brindle") === 100);

// ---- Deeds ---------------------------------------------------------------
let s = defaultDimmingState();
let r = applyDimmingDeed(s, "brindle_mainland", "boss_defeated");
check("boss deed brightens its region, input untouched",
  r.delta === DIMMING_DEEDS.boss_defeated && r.regionId === "brindle"
  && s.drift.brindle === undefined && r.state.drift.brindle === 12);
s = r.state;
r = applyDimmingDeed(s, "grimjaw_lair", "death");
check("death in a sibling zone dims the same region",
  r.regionId === "brindle" && r.state.drift.brindle === 6);
check("unknown zone deed is a no-op",
  applyDimmingDeed(s, "nowhere", "death").delta === 0);
const capped = applyDimmingDeed({ ...fresh, drift: { brindle: 98 } }, "brindle_mainland", "boss_defeated");
check("drift caps at +100 with honest delta", capped.delta === 2 && capped.state.drift.brindle === 100);
check("shrines/secrets are derived, not deeds (no double count)",
  !("shrine_relit" in DIMMING_DEEDS) && !("secret_claimed" in DIMMING_DEEDS));

// ---- Gloom Sight earn/spend ----------------------------------------------
let sight = defaultDimmingState();
let e = earnSight(sight, "boss_first", "snagtooth");
check("first boss pays 3", e.gained === 3 && e.state.sight === 3 && sight.sight === 0);
sight = e.state;
e = earnSight(sight, "boss_first", "snagtooth");
check("same boss never pays twice", e.gained === 0 && e.alreadySeen && e.state === sight);
check("first-time source without id pays nothing",
  earnSight(sight, "wisp_first").gained === 0);
e = earnSight(sight, "echo_felled"); sight = e.state;
e = earnSight(sight, "echo_felled"); sight = e.state;
check("echoes pay every time", sight.sight === 5);
const rich = { ...sight, sight: SIGHT_CAP - 1 };
e = earnSight(rich, "boss_first", "grimjaw");
check("cap overflow is lost, honestly reported", e.gained === 1 && e.state.sight === SIGHT_CAP);
check("no upgrade gates story, ever",
  SIGHT_UPGRADES.every(u => u.gatesStory === false));
let spend = spendSight({ ...sight, sight: 4 }, "hidden_outlines");
check("cannot afford: clean refusal, state unchanged",
  !spend.ok && spend.state.sight === 4 && spend.reason.includes("5"));
spend = spendSight(sight, "hidden_outlines");
check("spend exact cost, unlock owned",
  spend.ok && spend.state.sight === 0 && hasSightUpgrade(spend.state, "hidden_outlines"));
check("one-time upgrade cannot be bought twice",
  !spendSight({ ...spend.state, sight: 50 }, "hidden_outlines").ok);
let lore = spendSight({ ...sight, sight: 9 }, "lore_page");
lore = spendSight(lore.state, "lore_page");
check("lore pages repeatable and counted",
  lore.ok && lore.state.sight === 3 && lore.state.sightLorePages === 2
  && !hasSightUpgrade(lore.state, "lore_page"));
check("unknown upgrade refused", !spendSight(sight, "nope").ok);
check("one-time catalog total is earnable from printed sources",
  SIGHT_UPGRADES.filter(u => !u.repeatable).reduce((a, u) => a + u.cost, 0)
    <= 13 * SIGHT_SOURCES.boss_first + 14 * SIGHT_SOURCES.secret_first);

// ---- Hoarding pressure ----------------------------------------------------
check("hoarding tiers exact",
  sightHoardPressureMult(0) === 1 && sightHoardPressureMult(SIGHT_HOARD_THRESHOLD) === 1
  && sightHoardPressureMult(21) === 1.1 && sightHoardPressureMult(35) === 1.1
  && sightHoardPressureMult(36) === 1.25 && sightHoardPressureMult(50) === 1.25
  && sightHoardPressureMult(51) === 1.5 && sightHoardPressureMult(SIGHT_CAP) === 1.5);

// ---- Sanitizer -------------------------------------------------------------
check("sanitizer: missing/garbage save -> defaults",
  JSON.stringify(sanitizeDimmingState(undefined)) === JSON.stringify(defaultDimmingState())
  && sanitizeDimmingState("junk").sight === 0 && sanitizeDimmingState(null).version === 1);
const dirty = sanitizeDimmingState({
  version: 99, drift: { brindle: 9999, emberwilds: -9999, nowhere: 50, cindervale: "x" },
  sight: 500, sightUnlocks: ["hidden_outlines", "hidden_outlines", "fake", "lore_page"],
  sightSeen: ["boss_first:grimjaw", "boss_first:grimjaw", "bad entry!", 42],
  sightLorePages: -3, futureField: { kept: true },
  ["__proto__"]: { polluted: true },
});
check("sanitizer clamps, filters, dedupes",
  dirty.version === 1 && dirty.drift.brindle === 100 && dirty.drift.emberwilds === -100
  && !("nowhere" in dirty.drift) && dirty.drift.cindervale === 0
  && dirty.sight === SIGHT_CAP
  && JSON.stringify(dirty.sightUnlocks) === JSON.stringify(["hidden_outlines"])
  && JSON.stringify(dirty.sightSeen) === JSON.stringify(["boss_first:grimjaw"])
  && dirty.sightLorePages === 0);
check("sanitizer keeps unknown future keys, drops dangerous ones",
  (dirty.futureField as { kept: boolean }).kept === true
  && !Object.prototype.hasOwnProperty.call(dirty, "__proto__")
  && ({} as Record<string, unknown>).polluted === undefined);
check("sanitizer round-trips a real state",
  JSON.stringify(sanitizeDimmingState(spend.state)) === JSON.stringify(spend.state));

// ---- View model + printed text ---------------------------------------------
const view = dimmingViewModel(dimmed, { questPoints: 40, difficulty: "story" });
const brindleView = view.find(v => v.region.id === "brindle")!;
check("view model: tier, Story-adjusted effects, how-to-brighten",
  view.length === 7 && brindleView.tier.id === "gloomy"
  && brindleView.effects.eliteChancePct === 10
  && brindleView.effectsText.includes("Hollow elite chance 10%")
  && brindleView.howToBrighten.includes("21 more points to Dim")
  && brindleView.howToBrighten.includes("Relight"));
check("radiant how-to-brighten says hold it",
  dimmingViewModel({ ...fresh, drift: { brindle: 80 } }, { questPoints: 40 })
    .find(v => v.region.id === "brindle")!.howToBrighten.includes("Radiant already"));
const here = dimmingForZone(fresh, { questPoints: 0 }, "deep_emberwilds");
check("dimmingForZone resolves region/tier/effects",
  here?.region.id === "emberwilds" && here.tier.id === "steady" && dimmingForZone(fresh, {}, "nowhere") === null);
check("summary is truthful about place and Sight",
  dimmingSummary({ ...fresh, sight: 25 }, { questPoints: 40 }, "brindle_mainland")
    .includes("Brindle & the Toll Road is Steady")
  && dimmingSummary({ ...fresh, sight: 25 }, {}, "brindle_mainland").includes("×1.1"));
check("printed rules carry the exact numbers",
  DIMMING_RULES_TEXT.includes("+10 each") && DIMMING_RULES_TEXT.includes("Hollow elites 20%")
  && DIMMING_RULES_TEXT.includes("never locks")
  && SIGHT_RULES_TEXT.includes("never gates the story")
  && SIGHT_RULES_TEXT.includes(`caps at ${SIGHT_CAP}`));

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
if (failures > 0) throw new Error(`${failures} dimming test failure(s)`);
