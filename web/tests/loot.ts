// Standalone assertions + headless simulation for the deep loot/RNG system.
// Run like the playthrough:
//   npx esbuild tests/loot.ts --bundle --platform=node --format=esm \
//     --outfile=/tmp/loot.mjs && node /tmp/loot.mjs
import { COMBAT_NPCS } from "../src/data/gameConfig";
import { ITEMS } from "../src/data/items";
import {
  AFFIXES, AFFIX_DROP_CHANCE, AFFIX_PREFIXES, AFFIX_SUFFIXES, BOSS_DROP_TABLES,
  BOSS_IDS, CASKETS, CASKET_TIERS, COLLECTION_CATEGORIES, NEW_LOOT_ITEMS,
  RARE_DROP_TABLE, RARITY_ORDER, RARITY_TIERS, UNIQUE_DROPS,
  affixRarityOdds, buildAllBestiary, buildBestiary, casketCoinExpectedValue, casketExpectedValue,
  casketOdds, collectionCompletion, createSeededRng, expectedKills,
  formatChance, getLootItem, killsForConfidence, openCasket, rareTableChance,
  rollAffixedItem, rollDropTable, rollKillLoot, rollRarity, scrollDropFor,
} from "../src/loot";

let failures = 0;
let total = 0;
function check(name: string, ok: boolean, detail = "") {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
const approx = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;
const itemExists = (id: string) => id in ITEMS || id in NEW_LOOT_ITEMS;

// ---- Rarity tiers
check("six rarity tiers common..mythic", RARITY_ORDER.length === 6 &&
  RARITY_ORDER[0] === "common" && RARITY_ORDER[5] === "mythic");
check("every tier has color, beam, sound cue, weight",
  RARITY_ORDER.every((r) => { const t = RARITY_TIERS[r];
    return t.color.startsWith("#") && t.beam.color.startsWith("#") &&
      t.soundCueId.length > 0 && t.dropWeight > 0; }));
check("drop weights strictly decrease with rarity",
  RARITY_ORDER.every((r, i) => i === 0 ||
    RARITY_TIERS[r].dropWeight < RARITY_TIERS[RARITY_ORDER[i - 1]].dropWeight));
check("beams grow with rarity", RARITY_TIERS.mythic.beam.height > RARITY_TIERS.rare.beam.height &&
  RARITY_TIERS.common.beam.height === 0);
check("printed odds format", formatChance(1) === "Always (100%)" &&
  formatChance(1 / 256) === "1/256 · 0.391%", formatChance(1 / 256));
check("expectedKills / killsForConfidence", expectedKills(1 / 256) === 256 &&
  killsForConfidence(1 / 128, 0.9) === 294, `${killsForConfidence(1 / 128, 0.9)}`);

// ---- Affixes
check("20+ affixes, prefixes and suffixes", AFFIXES.length >= 20 &&
  AFFIX_PREFIXES.length >= 10 && AFFIX_SUFFIXES.length >= 10,
  `${AFFIX_PREFIXES.length} prefixes + ${AFFIX_SUFFIXES.length} suffixes`);
check("affix ids unique, mods non-empty, rarity-gated pool exists",
  new Set(AFFIXES.map((a) => a.id)).size === AFFIXES.length &&
  AFFIXES.every((a) => Object.keys(a.mods).length > 0) &&
  AFFIXES.some((a) => a.minRarity === "mythic"));
const commonItem = rollAffixedItem("dragon_scimitar", "common", createSeededRng(1));
check("common gear rolls no affixes", commonItem.affixes.length === 0 &&
  commonItem.displayName === "Dragon Scimitar");
const mythicItem = rollAffixedItem("dragon_scimitar", "mythic", createSeededRng(42));
check("mythic gear rolls 3 affixes with mods in the name",
  mythicItem.affixes.length === 3 && Object.keys(mythicItem.mods).length > 0 &&
  mythicItem.displayName.includes("Dragon Scimitar"), mythicItem.displayName);
let gatingOk = true;
for (let seed = 0; seed < 500; seed++) {
  const rolled = rollAffixedItem("steel_plate_armor", "uncommon", createSeededRng(seed));
  if (rolled.affixes.length !== 1 ||
      RARITY_ORDER.indexOf(rolled.affixes[0].minRarity) > RARITY_ORDER.indexOf("uncommon")) gatingOk = false;
}
check("uncommon affixes respect rarity gating (500 seeds)", gatingOk);
const odds = affixRarityOdds();
check("affix rarity odds sum to AFFIX_DROP_CHANCE",
  approx(odds.reduce((s, o) => s + o.chance, 0), AFFIX_DROP_CHANCE, 1e-12),
  odds.map((o) => `${o.rarity} ${(o.chance * 100).toFixed(3)}%`).join(", "));

// ---- Uniques & boss tables
check("12+ unique chase drops", UNIQUE_DROPS.length >= 12, `${UNIQUE_DROPS.length} uniques`);
check("every unique baseItemId exists", UNIQUE_DROPS.every((u) => itemExists(u.baseItemId)));
check("boss tables cover all combat bosses + zone raid bosses",
  Object.values(COMBAT_NPCS).filter((n) => n.isBoss).every((n) => n.id in BOSS_DROP_TABLES) &&
  ["boss_grimjaw", "boss_malakor", "boss_embermaw", "boss_verza", "boss_graardor", "boss_zilyana"]
    .every((id) => id in BOSS_DROP_TABLES), BOSS_IDS.join(", "));
const allTableIds = [
  ...Object.values(BOSS_DROP_TABLES).flat().map((t) => t.itemId),
  ...RARE_DROP_TABLE.map((t) => t.itemId),
  ...CASKET_TIERS.flatMap((c) => c.rewardTable.map((t) => t.itemId)),
  ...COLLECTION_CATEGORIES.flatMap((c) => c.itemIds),
];
check("every loot/collection itemId exists in ITEMS or NEW_LOOT_ITEMS",
  allTableIds.every(itemExists),
  [...new Set(allTableIds.filter((id) => !itemExists(id)))].join(", ") || "all resolve");
const chaseEntries = Object.entries(BOSS_DROP_TABLES)
  .flatMap(([boss, table]) => table.filter((t) => t.chase).map((t) => ({ boss, ...t })));
check("every boss has chase entries, all within 1/512..1/128",
  BOSS_IDS.every((id) => BOSS_DROP_TABLES[id].some((t) => t.chase)) &&
  chaseEntries.every((t) => (t.chance ?? 0) >= 1 / 512 && (t.chance ?? 0) <= 1 / 128),
  `${chaseEntries.length} chase entries`);
check("boss unique odds in UNIQUE_DROPS match boss tables",
  UNIQUE_DROPS.filter((u) => u.sourceId in BOSS_DROP_TABLES).every((u) =>
    BOSS_DROP_TABLES[u.sourceId].some((t) => t.itemId === u.itemId && approx(t.chance ?? 0, u.chance))));
check("most bosses have a pet chase",
  BOSS_IDS.filter((id) => BOSS_DROP_TABLES[id].some((t) => getLootItem(t.itemId).isPet)).length >= 10,
  `${BOSS_IDS.filter((id) => BOSS_DROP_TABLES[id].some((t) => getLootItem(t.itemId).isPet)).length}/${BOSS_IDS.length} bosses`);

// ---- Rare table & scrolls
check("rare table weights sum to 1000",
  RARE_DROP_TABLE.reduce((s, t) => s + (t.weight ?? 0), 0) === 1000);
const onyx = RARE_DROP_TABLE.find((t) => t.itemId === "onyx")!;
check("rare-table effective odds include access roll (boss onyx = 1/3200)",
  approx(rareTableChance(onyx, true), 1 / 3200) && approx(rareTableChance(onyx, false), 1 / 12800),
  formatChance(rareTableChance(onyx, true)));
check("scroll tiers scale with monster level",
  scrollDropFor("goblin").tier === "easy" && scrollDropFor("skeleton").tier === "medium" &&
  scrollDropFor("boss_grimjaw").tier === "hard" && scrollDropFor("boss_ulm").tier === "master");

// ---- rollDropTable semantics
const weighted = rollDropTable(RARE_DROP_TABLE, createSeededRng(7));
check("weighted table picks exactly one entry", weighted.length === 1);
const forced = rollDropTable(
  [{ itemId: "coins", chance: 1, quantity: [5, 5] }, { itemId: "bones", chance: 0, quantity: 1 }],
  createSeededRng(7));
check("chance table rolls independently", forced.length === 1 &&
  forced[0].itemId === "coins" && forced[0].quantity === 5);
check("unknown NPC drops nothing", rollKillLoot("no_such_npc", createSeededRng(1)).length === 0);
check("seeded RNG is reproducible",
  JSON.stringify(rollKillLoot("boss_embermaw", createSeededRng(99))) ===
  JSON.stringify(rollKillLoot("boss_embermaw", createSeededRng(99))));

// ---- Caskets
check("casket weights sum to 1000 per tier",
  CASKET_TIERS.every((c) => c.rewardTable.reduce((s, t) => s + (t.weight ?? 0), 0) === 1000));
const evs = (["easy", "medium", "hard", "master"] as const).map((t) => casketExpectedValue(t));
check("casket EV rises with tier", evs.every((v, i) => i === 0 || v > evs[i - 1]),
  evs.map((v) => Math.round(v).toLocaleString()).join(" < "));
const masterOdds = casketOdds("master").find((o) => o.itemId === "first_age_bow")!;
check("casket per-casket odds compound over rolls",
  approx(masterOdds.perRoll, 1 / 1000) &&
  approx(masterOdds.perCasket, 1 - Math.pow(1 - 1 / 1000, CASKETS.master.rolls)),
  `per roll ${formatChance(masterOdds.perRoll)}, per casket ${formatChance(masterOdds.perCasket)}`);
const coinEvs = (["easy", "medium", "hard", "master"] as const).map((t) => casketCoinExpectedValue(t));
check("casket coin-only EV rises with tier and stays below value EV",
  coinEvs.every((v, i) => i === 0 || v > coinEvs[i - 1]) &&
  coinEvs.every((v, i) => v < evs[i]),
  coinEvs.map((v) => Math.round(v).toLocaleString()).join(" < "));
const opened = openCasket("medium", createSeededRng(3));
check("openCasket pays guaranteed coins + reward rolls",
  opened.some((d) => d.itemId === "coins" && d.quantity >= CASKETS.medium.guaranteedCoins[0]) &&
  opened.length >= 2, opened.map((d) => `${d.quantity}x ${d.itemId}`).join(", "));

// ---- Collection log
const empty = collectionCompletion(undefined);
const allIds = [...new Set(COLLECTION_CATEGORIES.flatMap((c) => c.itemIds))];
const full = collectionCompletion(Object.fromEntries(allIds.map((id) => [id, 1])));
const partial = collectionCompletion({ pet_goblin: 2, warpwood_bow: 1, not_a_real_item: 5 });
check("collection completion: empty 0%, full 100%, partial dedupes",
  empty.percent === 0 && full.percent === 100 && full.obtained === allIds.length &&
  partial.obtained === 2 && partial.categories.length === COLLECTION_CATEGORIES.length,
  `${partial.obtained}/${partial.total} partial, ${allIds.length} unique items`);

// ---- Bestiary view-model
const embermaw = buildBestiary("boss_embermaw")!;
const petRow = embermaw.drops.find((d) => d.itemId === "pet_baby_dragon")!;
const onyxRow = embermaw.drops.find((d) => d.itemId === "onyx")!;
check("bestiary prints chase odds as 1/x and %",
  petRow.oneInText === "1/256" && petRow.percentText === "0.391%" && petRow.chase && petRow.isPet);
check("bestiary includes always drops, rare table, and scroll row",
  embermaw.drops.some((d) => d.source === "always" && d.chance === 1) &&
  approx(onyxRow.chance, 1 / 3200) && embermaw.drops.some((d) => d.source === "scroll"));
check("bestiary covers non-bosses and table-only raid bosses, rejects unknowns",
  !!buildBestiary("goblin") && !!buildBestiary("boss_verza") && buildBestiary("nope") === null &&
  buildAllBestiary().length >= Object.keys(COMBAT_NPCS).length);

// ---- Affix generation simulation (gear drop -> affixed at printed rate)
{
  const rng = createSeededRng(20261209);
  let gear = 0, affixed = 0;
  const byRarity: Record<string, number> = {};
  for (let i = 0; i < 60000; i++) {
    for (const d of rollKillLoot("boss_grimjaw", rng)) {
      if (d.itemId === "steel_scimitar" || d.itemId === "granite_maul") {
        gear++;
        if (d.affix) { affixed++; byRarity[d.affix.rarity] = (byRarity[d.affix.rarity] ?? 0) + 1; }
      }
    }
  }
  const rate = affixed / gear;
  const sigma = Math.sqrt(AFFIX_DROP_CHANCE * (1 - AFFIX_DROP_CHANCE) / gear);
  check("affixed-gear rate matches printed 25%", Math.abs(rate - AFFIX_DROP_CHANCE) <= 4 * sigma,
    `${gear} gear drops, ${(rate * 100).toFixed(2)}% affixed ` +
    Object.entries(byRarity).map(([r, n]) => `${r}:${n}`).join(" "));
  // Rarity roll sanity: mythic is the rarest outcome of rollRarity.
  const r2 = createSeededRng(5);
  let mythic = 0;
  for (let i = 0; i < 100000; i++) if (rollRarity(r2, "uncommon") === "mythic") mythic++;
  check("mythic affix rarity ≈ printed weight share",
    Math.abs(mythic / 100000 - 1 / 564) <= 4 * Math.sqrt((1 / 564) / 100000),
    `${mythic}/100000 (expected ≈${Math.round(100000 / 564)})`);
}

// ---- Headless simulation: 100k kills per boss vs printed odds
console.log("\n--- 100,000-kill simulation per boss (chase entries) ---");
console.log("boss              item                        printed      expected  observed  obs%");
const KILLS = 100000;
BOSS_IDS.forEach((bossId, bossIndex) => {
  const rng = createSeededRng(1000 + bossIndex * 7919);
  const counts = new Map<string, number>();
  let rareTableHits = 0, scrollHits = 0;
  for (let i = 0; i < KILLS; i++) {
    for (const d of rollKillLoot(bossId, rng)) {
      counts.set(d.itemId, (counts.get(d.itemId) ?? 0) + 1);
      if (d.source === "rare-table") rareTableHits++;
      if (d.source === "scroll") scrollHits++;
    }
  }
  for (const entry of BOSS_DROP_TABLES[bossId].filter((t) => t.chase)) {
    const p = entry.chance ?? 0;
    const expected = KILLS * p;
    const observed = counts.get(entry.itemId) ?? 0;
    const sigma = Math.sqrt(KILLS * p * (1 - p));
    console.log(
      `${bossId.padEnd(18)}${entry.itemId.padEnd(28)}${formatChance(p).padEnd(13)}` +
      `${expected.toFixed(0).padStart(8)}${String(observed).padStart(10)}  ${(observed / KILLS * 100).toFixed(3)}%`);
    check(`${bossId} ${entry.itemId} observed within 4σ of printed ${formatChance(p)}`,
      Math.abs(observed - expected) <= 4 * sigma,
      `expected ${expected.toFixed(1)} ± ${(4 * sigma).toFixed(1)}, observed ${observed}`);
  }
  const rareP = 1 / 32;
  check(`${bossId} rare-table access ≈ 1/32`,
    Math.abs(rareTableHits - KILLS * rareP) <= 4 * Math.sqrt(KILLS * rareP * (1 - rareP)),
    `${rareTableHits} hits`);
  const scrollP = scrollDropFor(bossId).chance;
  check(`${bossId} scroll drop ≈ ${formatChance(scrollP)}`,
    Math.abs(scrollHits - KILLS * scrollP) <= 4 * Math.sqrt(KILLS * scrollP * (1 - scrollP)),
    `${scrollHits} hits`);
});

// Casket EV simulation vs analytic EV (value of everything received).
for (const tier of ["easy", "medium", "hard", "master"] as const) {
  const rng = createSeededRng(555);
  const N = 20000;
  let totalValue = 0;
  for (let i = 0; i < N; i++) {
    for (const d of openCasket(tier, rng)) totalValue += d.quantity * getLootItem(d.itemId).value;
  }
  const simEv = totalValue / N;
  const analytic = casketExpectedValue(tier);
  // Chase uniques dominate variance; allow 35% band and report both numbers.
  check(`${tier} casket simulated EV near analytic EV`,
    Math.abs(simEv - analytic) / analytic <= 0.35,
    `sim ${Math.round(simEv).toLocaleString()} vs analytic ${Math.round(analytic).toLocaleString()} coins`);
}

console.log(`\n${total - failures}/${total} checks passed`);
if (failures > 0) process.exit(1);
