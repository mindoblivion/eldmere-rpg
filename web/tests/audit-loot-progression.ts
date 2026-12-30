// Audit regression tests (2026-12-11): loot odds, economy exploits,
// progression/skill wiring. Run like tests/loot.ts via esbuild + node.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, addToInventory, removeFromInventory, countItem, addXp,
  buyFromShop, sellToShop, shopSellPrice, isBoundItem, createMarketOffer,
  openCryptChest, finishThornsRaid, finishRaidAndReward, progressRaid,
  startRaid, equipItem, pickupGroundItem, depositToBank, burnLog,
  craftProductionRecipe, carveYewBow, playerAttackNpc, changeZone,
  handlePlayerDeath, plantSeed, harvestPatch, SEED_HARVEST,
  buyFromEmberTokenShop, buySlayerReward, SHOP_INVENTORIES, type GameState,
} from "../src/engine";
import { COMBAT_NPCS, RESOURCES } from "../src/data/gameConfig";
import { ITEMS, getItem } from "../src/data/items";
import { casketOddsText, openCasketItem } from "../src/lootEngine";

let failures = 0, total = 0;
function check(name: string, ok: boolean, detail = "") {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
const fresh = (): GameState => createInitialState();
const give = (s: GameState, id: string, n = 1) => { addToInventory(s.player, id, n); };

// A stale/double-clicked casket prompt must not mint rewards after the
// casket has been removed from inventory by another action.
{
  const s = fresh();
  const beforeCoins = countItem(s.player, "coins");
  openCasketItem(s, "reward_casket_master");
  check("opening an absent casket grants no coins", countItem(s.player, "coins") === beforeCoins);
  check("opening an absent casket grants no guaranteed runes", countItem(s.player, "blood_rune") === 0);
  check("opening an absent casket grants no random pool item",
    countItem(s.player, "twisted_bow") + countItem(s.player, "elder_maul")
    + countItem(s.player, "ancestral_robe_top") + countItem(s.player, "ancestral_robe_bottom")
    + countItem(s.player, "dragon_scimitar") === 0);
  openCasketItem(s, "not_a_container");
  check("non-casket ids cannot be used as reward containers", countItem(s.player, "coins") === beforeCoins);
}

// Guaranteed Theatre of Thorns rewards must not disappear when every
// inventory slot is occupied; the bank is the overflow destination.
{
  const s = fresh();
  s.zoneId = "theatre_of_thorns";
  s.player.inventory = Array.from({ length: 28 }, () => ({ itemId: "bronze_sword", amount: 1 })) as any;
  s.entities.push({ type: "boss_verza", isDead: true } as any);
  finishThornsRaid(s);
  check("Thorns full-inventory reward banks the coin payout", s.player.bank.coins === 50000);
  check("Thorns full-inventory reward banks all four brews", s.player.bank.dawnlight_brew_4 === 4);
  check("Thorns full-inventory reward banks both combat potions", s.player.bank.super_combat_potion === 2);
  check("Thorns full-inventory reward is claimed exactly once", s.player.thornsRaidState?.completed === true);
}

// A casket must still pay every component when the last free inventory
// slot is consumed by an earlier reward; overflow is deposited in the bank.
{
  const s = fresh();
  s.player.inventory = [
    ...Array.from({ length: 27 }, () => ({ itemId: "bronze_sword", amount: 1 })),
    { itemId: "reward_casket_master", amount: 1 },
  ] as any;
  openCasketItem(s, "reward_casket_master");
  check("full-inventory casket consumes exactly one casket", countItem(s.player, "reward_casket_master") === 0);
  check("full-inventory casket preserves all guaranteed blood runes",
    countItem(s.player, "blood_rune") + (s.player.bank.blood_rune ?? 0) === 150);
  check("full-inventory casket preserves the coin payout",
    countItem(s.player, "coins") + (s.player.bank.coins ?? 0) >= 100000);
  const masterPool = ["twisted_bow", "elder_maul", "ancestral_robe_top", "ancestral_robe_bottom", "dragon_scimitar"];
  check("full-inventory casket preserves exactly one random pool reward",
    masterPool.reduce((sum, id) => sum + countItem(s.player, id) + (s.player.bank[id] ?? 0), 0) === 1);
  check("full-inventory casket tells the player when rewards were banked",
    s.chatLogs.some((line) => line.message.includes("Banked overflow")));
}

// --- printed casket odds match openCasketItem (ecf lootEngine pools)
// NOTE (merge 2026-12-11): the loot lane's cc0 loot.ts/progression.ts affix
// tables do not exist on ecf19ee main; those checks were dropped rather
// than print odds for a system main does not run.
check("master casket prints true 1-in-5 pool odds",
  casketOddsText("master_casket").some(r => r.odds === "1 in 5 (20.0%)"));
check("hard casket prints true 1-in-4 pool odds",
  casketOddsText("hard_casket").some(r => r.odds === "1 in 4 (25.0%)"));

// --- boss configs live
check("verza/graalor/zilvara have combat configs",
  ["boss_verza", "boss_graardor", "boss_zilyana"].every(id => COMBAT_NPCS[id]?.isBoss && COMBAT_NPCS[id].hp > 100));

// --- economy: bound/cap/market/shop
{
  const s = fresh();
  give(s, "fire_cape"); give(s, "reward_casket_master");
  give(s, "featherstep_hood"); give(s, "dragon_platebody"); give(s, "dragon_dagger_p");
  check("mythic/casket/token-shop stock bound",
    isBoundItem("fire_cape") && isBoundItem("reward_casket_master") && isBoundItem("featherstep_hood"));
  const coins0 = countItem(s.player, "coins");
  sellToShop(s, "fire_cape"); sellToShop(s, "reward_casket_master");
  check("bound items do not sell", countItem(s.player, "coins") === coins0 &&
    countItem(s.player, "fire_cape") === 1);
  // dragon_platebody is RARE, hence bound: price 0 is the bound guard, not
  // the cap. The cap itself is exercised on the dearest sellable item.
  check("rare platebody is bound, not capped", isBoundItem("dragon_platebody") && shopSellPrice(s, "dragon_platebody") === 0);
  check("dearest sellable item prints its exact price", shopSellPrice(s, "dragon_dagger_p") === 72_000,
    String(shopSellPrice(s, "dragon_dagger_p")));
  const printed = shopSellPrice(s, "dragon_dagger_p");
  sellToShop(s, "dragon_dagger_p");
  check("sale pays printed price", countItem(s.player, "coins") - coins0 === printed);
}
{
  const s = fresh();
  give(s, "coins", 1000); give(s, "bread");
  check("market rejects absurd sell price", !createMarketOffer(s, "bread", 999_999_999, 1, false));
  check("market rejects cheap unique buy", !createMarketOffer(s, "twisted_bow", 1, 1, true));
  check("market rejects bound item", !createMarketOffer(s, "pet_olmlet", 1, 1, true));
  check("market rejects negative qty", !createMarketOffer(s, "bread", 250, -5, true));
  const before = countItem(s.player, "coins");
  check("market fair buy works", createMarketOffer(s, "bread", 12, 1, true) &&
    countItem(s.player, "coins") === before - 12);
}
{
  const s = fresh();
  give(s, "coins", 100);
  s.player.inventory = s.player.inventory.map((x, i) => i === 0 ? x : { itemId: "bones", amount: 1 });
  const coinsBefore = countItem(s.player, "coins");
  buyFromShop(s, "tinderbox", 50, 1);
  check("buy with full inventory does not take coins", countItem(s.player, "coins") === coinsBefore);
}
{
  const s = fresh();
  give(s, "cooked_shark", 10);
  removeFromInventory(s.player, "cooked_shark", 1);
  check("removing 1 from stack of 10 leaves 9", countItem(s.player, "cooked_shark") === 9);
  check("negative removal rejected", !removeFromInventory(s.player, "cooked_shark", -5) &&
    countItem(s.player, "cooked_shark") === 9);
}

// --- gated reward chests
{
  const s = fresh();
  const before = JSON.stringify(s.player.inventory);
  openCryptChest(s); finishThornsRaid(s); finishRaidAndReward(s); progressRaid(s);
  check("free reward buttons pay nothing without kills",
    JSON.stringify(s.player.inventory) === before);
  changeZone(s, "sunken_crypts");
  check("crypt wardens spawn", s.entities.filter(e => e.id.startsWith("crypt_warden_")).length === 6);
  for (let i = 1; i <= 6; i++) s.player.cryptState.wardensDefeated[`crypt_warden_${i}`] = true;
  openCryptChest(s);
  check("crypt chest pays once per clear", s.player.cryptState.chestsLooted === 1);
  openCryptChest(s);
  check("crypt chest does not pay twice", s.player.cryptState.chestsLooted === 1);
}
{
  const s = fresh();
  s.player.skills.attack = { xp: 13_034_431, level: 99 };
  s.player.skills.strength = { xp: 13_034_431, level: 99 };
  s.player.skills.defence = { xp: 13_034_431, level: 99 };
  s.player.skills.hitpoints = { xp: 13_034_431, level: 99 };
  s.player.skills.prayer = { xp: 13_034_431, level: 99 };
  startRaid(s);
  check("raid starts in chambers", s.zoneId === "chambers_of_the_deep" && !!s.player.raidState?.active);
  progressRaid(s);
  check("raid does not advance while Ferron alive", s.player.raidState!.currentRoom === 1);
  for (const e of s.entities) if (e.type.startsWith("boss_")) e.isDead = true;
  progressRaid(s); progressRaid(s);
  check("raid advances past dead bosses", s.player.raidState!.currentRoom === 3);
  const coins0 = countItem(s.player, "coins");
  finishRaidAndReward(s);
  const gained = countItem(s.player, "coins") - coins0;
  check("raid chest pays coins+supplies once", gained > 0 && gained <= 250_000 &&
    countItem(s.player, "dawnlight_brew_4") >= 5, String(gained));
  finishRaidAndReward(s);
  check("raid chest does not pay twice", countItem(s.player, "coins") - coins0 === gained);
}

// --- equip requirements + affix identity
{
  const s = fresh();
  give(s, "yew_shortbow");
  const idx = s.player.inventory.findIndex(x => x?.itemId === "yew_shortbow");
  equipItem(s, idx);
  check("bare levelRequirement enforced (Ranged 50 bow)", s.player.equipment.WEAPON !== "yew_shortbow");
  s.player.skills.ranged = { xp: 13_034_431, level: 99 };
  equipItem(s, idx);
  check("bow equips at Ranged 99", s.player.equipment.WEAPON === "yew_shortbow");
}
{
  const s = fresh();
  give(s, "steel_scimitar");
  pickupGroundItem(s, {
    id: "g1", itemId: "steel_scimitar", name: "Emberforged Steel Scimitar", qty: 1,
    tileX: 0, tileY: 0, value: 400, despawnTick: 300, rarity: "uncommon",
    affix: { displayName: "Emberforged Steel Scimitar", rarity: "uncommon", mods: { strengthBonus: 2 } },
  } as any);
  const slots = s.player.inventory.filter(x => x?.itemId === "steel_scimitar");
  check("affixed pickup gets own slot, plain copy untouched",
    slots.length === 2 && slots.filter(x => (x as any).affix).length === 1);
  check("no phantom companion skill is created", !("enchanting" in s.player.skills)
    && Object.keys(s.player.skills).length === 27);
  depositToBank(s, "steel_scimitar", 2);
  check("bank refuses to destroy affix (only plain deposited or none)",
    (s.player.bank["steel_scimitar"] ?? 0) <= 1 &&
    s.player.inventory.some(x => (x as any)?.affix));
}

// --- death preserves affix, keeps coin stack by total value
{
  const s = fresh();
  changeZone(s, "brindle_mainland");
  give(s, "coins", 1_000_000); give(s, "cooked_shark", 1);
  s.player.inventory.push(null as any);
  const idx = s.player.inventory.findIndex(x => x === null);
  s.player.inventory[idx] = { itemId: "steel_scimitar", amount: 1,
    affix: { displayName: "Emberforged Steel Scimitar", rarity: "uncommon", mods: { strengthBonus: 2 } } } as any;
  give(s, "bones", 1); give(s, "bread", 1); give(s, "bucket", 1);
  handlePlayerDeath(s);
  const keptAffix = s.player.inventory.some(x => (x as any)?.affix) ||
    (s.player.gravestone?.items ?? []).some(i => (i as any).affix);
  check("death preserves affixed instance (kept or gravestone)", keptAffix);
  check("death keeps 1M coin stack (total value ranking)", countItem(s.player, "coins") >= 1_000_000);
}

// --- skill wiring
{
  const s = fresh();
  check("skill roster is exactly 27 (24 + 3 oath)",
    Object.keys(s.player.skills).length === 27, String(Object.keys(s.player.skills).length));
  const xp0 = s.player.skills.attack.xp;
  addXp(s.player, "attack", Number.NaN); addXp(s.player, "attack", -100);
  check("addXp guards NaN/negative", s.player.skills.attack.xp === xp0);
  give(s, "tinderbox"); give(s, "logs", 2);
  const logIdx = s.player.inventory.findIndex(x => x?.itemId === "logs");
  check("firemaking action grants XP", burnLog(s, logIdx) && s.player.skills.firemaking.xp > 0);
  s.player.skills.crafting = { xp: 13_034_431, level: 99 };
  give(s, "green_dragonhide", 3);
  const craftXp0 = s.player.skills.crafting.xp;
  check("crafting recipe grants XP + output", craftProductionRecipe(s, "craft_green_body") &&
    countItem(s.player, "green_dhide_body") === 1 && s.player.skills.crafting.xp > craftXp0);
  s.player.skills.fletching = { xp: 13_034_431, level: 99 };
  give(s, "knife"); give(s, "yew_logs"); give(s, "bow_string");
  const yewIdx = s.player.inventory.findIndex(x => x?.itemId === "yew_logs");
  check("fletching carve + string", carveYewBow(s, yewIdx) &&
    craftProductionRecipe(s, "fletch_yew_shortbow") && countItem(s.player, "yew_shortbow") === 1);
}
{
  const s = fresh();
  give(s, "shortbow");
  const idx = s.player.inventory.findIndex(x => x?.itemId === "shortbow");
  equipItem(s, idx);
  const target: any = {
    id: "t1", name: "Goblin", type: "goblin", tileX: 0, tileY: 0, currentHp: 100000,
    maxHp: 100000, defenceLevel: 1, isDead: false, npcId: "goblin",
  };
  s.entities.push(target);
  for (let i = 0; i < 200 && s.player.skills.ranged.xp === 0; i++) playerAttackNpc(s, target);
  check("bow trains Ranged, not Attack", s.player.skills.ranged.xp > 0 && s.player.skills.attack.xp === 0,
    `ranged ${s.player.skills.ranged.xp} attack ${s.player.skills.attack.xp}`);
}



// --- wave2 lane B: gathering nodes, farming loop, shop transactions
{
  check("yew and coal nodes have resource configs at their printed levels",
    RESOURCES.yew_tree?.requiredLevel === 60 && RESOURCES.yew_tree?.rewardedItem === "yew_logs"
    && RESOURCES.coal_rock?.requiredLevel === 30 && RESOURCES.coal_rock?.rewardedItem === "coal_ore");
  check("every seed harvest is a registered item",
    Object.values(SEED_HARVEST).every(c => c.harvestItemId in ITEMS));
  // The herb-patch seeds the tick loop plants must complete the loop.
  for (const seedId of ["ranarr_seed", "moonleaf_seed", "toadflax_seed", "frogflax_seed", "torstol_seed", "starwort_seed"]) {
    const s = fresh();
    s.player.skills.farming = { xp: 13_034_431, level: 99 };
    give(s, "seed_dibber"); give(s, seedId);
    const patch = s.player.farmingPatches.find(x => x.patchType === "HERB")!;
    const planted = plantSeed(s, patch.id, seedId);
    patch.stage = 3;
    const harvestId = SEED_HARVEST[seedId].harvestItemId;
    check(`${seedId} plants and harvests ${harvestId}`,
      planted && harvestPatch(s, patch.id) && countItem(s.player, harvestId) >= SEED_HARVEST[seedId].qtyMin
      && patch.stage === 0);
  }
  const s = fresh();
  s.player.skills.farming = { xp: 13_034_431, level: 99 };
  give(s, "seed_dibber"); give(s, "logs"); give(s, "ranarr_seed", 2);
  const patch = s.player.farmingPatches.find(x => x.patchType === "HERB")!;
  // Moon Grass is the mapped starter seed now (wave3); a non-seed is refused.
  check("unmapped seed refused without consumption",
    !plantSeed(s, patch.id, "logs") && countItem(s.player, "logs") === 1
    && patch.stage === 0);
  check("planting over a growing patch refused",
    plantSeed(s, patch.id, "ranarr_seed") && !plantSeed(s, patch.id, "ranarr_seed")
    && countItem(s.player, "ranarr_seed") === 1);
  // Ember-token shop: full pack keeps the tokens.
  const e = fresh();
  e.player.inventory = e.player.inventory.map(() => ({ itemId: "logs", amount: 1 }));
  e.player.inventory[0] = { itemId: "ember_tokens", amount: 20000 };
  check("ember shop full pack charges nothing",
    !buyFromEmberTokenShop(e, "ember_cape", 10000) && countItem(e.player, "ember_tokens") === 20000);
  check("ember shop rejects negative cost and unknown item",
    !buyFromEmberTokenShop(e, "ember_cape", -5) && !buyFromEmberTokenShop(e, "nope_item", 1));
  const sl = fresh();
  sl.player.slayerPoints = 100;
  check("slayer shop rejects negative cost and unknown item",
    !buySlayerReward(sl, "slayer_gem", -1) && !buySlayerReward(sl, "nope_item", 1)
    && sl.player.slayerPoints === 100);
  // Zero-price items are not consumed by a 0-coin sale.
  const z = fresh();
  give(z, "burnt_fish");
  sellToShop(z, "burnt_fish");
  check("zero-price sale keeps the item", countItem(z.player, "burnt_fish") === 1
    && shopSellPrice(z, "burnt_fish") === 0);
  // No coin-shop buy/sell arbitrage, cross-shop spreads are bound stock.
  const a = fresh();
  let arb = "";
  for (const [shop, list] of Object.entries(SHOP_INVENTORIES)) {
    if (shop === "npc_emberkin_master" || shop === "npc_slayer_master") continue;
    for (const it of list) if (shopSellPrice(a, it.itemId) > it.price) arb = `${shop}:${it.itemId}`;
  }
  check("no buy-below-sell arbitrage in coin shops", arb === "", arb);
  // Printed casket ranges/names are the rolled ones, exactly.
  const master = casketOddsText("reward_casket_master");
  check("master casket prints exact coin bounds and real names",
    master.some(r => r.label === "Coins (100,000 - 249,999)")
    && master[0].label.includes(getItem("twisted_bow").name)
    && master.some(r => r.label.startsWith(getItem("blood_rune").name)),
    JSON.stringify(master));
  const easy = casketOddsText("reward_casket_easy");
  check("easy casket prints exact coin bounds",
    easy.some(r => r.label === "Coins (2,500 - 12,499)"), JSON.stringify(easy));
  // Phantom companion grants create nothing.
  const g = fresh();
  addXp(g.player, "persuasion", 1000); addXp(g.player, "survival", 1000);
  check("addXp ignores unlisted skills", Object.keys(g.player.skills).length === 27);
}

// --- launch economy and progression integrity: fixed values are guarded, not rebalanced
{
  const general = new Map((SHOP_INVENTORIES.npc_shopkeeper_general ?? []).map(entry => [entry.itemId, entry.price]));
  const weapons = new Map((SHOP_INVENTORIES.npc_shopkeeper_weapons ?? []).map(entry => [entry.itemId, entry.price]));
  const expected = [
    general.get("tinderbox") === 50,
    general.get("bread") === 12,
    general.get("cooked_chicken") === 60,
    general.get("small_fishing_net") === 100,
    weapons.get("bronze_dagger") === 10,
    weapons.get("bronze_sword") === 26,
    weapons.get("bronze_scimitar") === 32,
    weapons.get("iron_scimitar") === 112,
    weapons.get("leather_gloves") === 6,
    weapons.get("leather_boots") === 6,
  ];
  check("launch first-hour shop prices match the fixed economy contract", expected.every(Boolean), expected.map(Boolean).join(","));
}
{
  const entries = Object.entries(SHOP_INVENTORIES).flatMap(([shop, stock]) => stock.map(entry => ({ shop, ...entry })));
  check("all shop stock references valid items with positive whole-number prices",
    entries.every(entry => ITEMS[entry.itemId] && Number.isSafeInteger(entry.price) && entry.price > 0),
    `${entries.length} shop entries`);
}
{
  const npcs = Object.values(COMBAT_NPCS);
  check("all NPC guaranteed and rolled drops reference registered items",
    npcs.every(npc => npc.alwaysDrops.every(id => !!ITEMS[id]) && npc.dropTable.every(drop => !!ITEMS[drop.itemId])));
  check("all NPC drop chances and quantity ranges are valid",
    npcs.every(npc => npc.dropTable.every(drop => Number.isFinite(drop.chance) && drop.chance >= 0 && drop.chance <= 1
      && Number.isInteger(drop.qtyMin) && Number.isInteger(drop.qtyMax) && drop.qtyMin >= 1 && drop.qtyMax >= drop.qtyMin)));
}
{
  const nodes = Object.entries(RESOURCES);
  check("all gathering nodes reference valid rewards and bounded skill requirements",
    nodes.every(([, node]) => !!ITEMS[node.rewardedItem] && Number.isInteger(node.requiredLevel)
      && node.requiredLevel >= 1 && node.requiredLevel <= 99 && Number.isFinite(node.xpAwarded) && node.xpAwarded > 0),
    `${nodes.length} resource nodes`);
  check("gathering probability ranges are ordered and bounded",
    nodes.every(([, node]) => Number.isFinite(node.lowChance) && Number.isFinite(node.highChance)
      && node.lowChance >= 0 && node.highChance <= 1 && node.lowChance <= node.highChance));
}

console.log(`\n${total - failures}/${total} checks passed`);
process.exit(failures > 0 ? 1 : 0);
