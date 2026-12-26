// Save-system checks with synthetic heroes only. Run: npm run test:save
// (or `bun run tests/save-system.ts`). No real player save is ever touched:
// localStorage here is an in-memory mock.
const store: Record<string, string> = {};
let quotaChars = Infinity;
let failRemoveKey: string | null = null;
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => {
    const total = Object.entries({ ...store, [k]: v })
      .reduce((a, [kk, vv]) => a + kk.length + vv.length, 0);
    if (total > quotaChars) {
      const err = new Error("QuotaExceededError");
      err.name = "QuotaExceededError";
      throw err;
    }
    store[k] = v;
  },
  removeItem: (k: string) => { if (k === failRemoveKey) throw new Error('Storage removal blocked'); delete store[k]; },
  key: (i: number) => Object.keys(store)[i] ?? null,
  get length() { return Object.keys(store).length; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, saveGameState, loadSavedPlayerState, getSaveLoadStatus,
  handlePlayerDeath, reclaimGravestone, countItem, SAVE_VERSION, SAVE_FAILED_MESSAGE,
} from "../src/engine";
import {
  SAVE_KEY, BACKUP_KEY, QUARANTINE_KEY, MAX_SAVE_CHARS, validateSaveText,
  importSaveText, deleteSave, restoreSaveBackup, hasSaveBackup, hasValidSave,
  readSaveText, readQuarantinedSave, suspendAutosave, resumeAutosave, isAutosaveSuspended,
  writeSaveText, storageUsageBytes, saveExportFilename,
} from "../src/saveSlots";
import { loadSettings, saveSettings, sanitizeSettings } from "../src/settings";
import { ITEMS } from "../src/data/items";
import { getNewHeroStartupChoices } from "../src/startupCharacter";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function reset() {
  for (const k of Object.keys(store)) delete store[k];
  quotaChars = Infinity;
  failRemoveKey = null;
  resumeAutosave();
}
const heroText = (over: Record<string, any> = {}) => JSON.stringify({
  saveVersion: SAVE_VERSION, name: "Synthetic Hero", zoneId: "brindle_mainland",
  tileX: 20, tileY: 21, skills: { attack: { xp: 1000, level: 10 } },
  inventory: [{ itemId: "coins", amount: 500 }], equipment: {}, bank: { logs: 12 },
  ...over,
});

// ---- Returning heroes keep saved identity; creator choices only initialize new heroes.
{
  const savedHero = getNewHeroStartupChoices(true, {
    name: "New Title Name", characterClass: "Ranger", emoji: "🏹",
  });
  check("existing save ignores title-screen identity choices", savedHero === null);
  const freshHero = getNewHeroStartupChoices(false, {
    name: "  New Hero  ", characterClass: "Warrior", emoji: "🪖",
  });
  check("new hero receives trimmed creator choices",
    freshHero?.name === "New Hero" && freshHero.characterClass === "Warrior" && freshHero.emoji === "🪖");
  const blankHero = getNewHeroStartupChoices(false, {
    name: "  ", characterClass: "", emoji: "",
  });
  check("new hero creator defaults are safe",
    blankHero?.name === "Adventurer" && blankHero.characterClass === "Wizard" && blankHero.emoji === "🧙‍♂️");
  const styledHero = getNewHeroStartupChoices(false, {
    name: "Styled", characterClass: "Ranger", emoji: "🥷",
    appearance: { hairStyle: "long", hairColor: "#d4a64a", skinColor: "#8d5836", outfitColor: "#386b3a", trimColor: "#3fb56c" },
  });
  check("new hero creator appearance is kept",
    styledHero?.appearance.hairStyle === "long" && styledHero.appearance.outfitColor === "#386b3a");
  const bogusHero = getNewHeroStartupChoices(false, {
    appearance: { hairStyle: "mohawk" as never, hairColor: "red;evil" },
  });
  check("bogus creator appearance falls back to defaults",
    bogusHero?.appearance.hairStyle === "short" && bogusHero.appearance.hairColor === "#4a3220");
}

// ---- Round trip: everything the player earned survives save + load.
reset();
{
  const s = createInitialState();
  s.player.name = "Roundtrip";
  // Oath points are derived from handed-in quests on load (lane C):
  // 1 + 5 + 6 + 8 = 20 for the four done quests below.
  s.player.questPoints = 20;
  s.player.storyQuests = {
    act1_the_unlit_hearth: { stage: 2, progress: [1], done: true },
    act3_the_ninth_lantern: { stage: 2, progress: [5, 1], done: true, choiceId: "relight_with_prayer" },
    act4_sigil_of_the_wild: { stage: 2, progress: [1, 1, 7], done: true },
    act5_the_ninth_oath: { stage: 2, progress: [1, 1, 1], done: true },
  };
  s.player.activeRiddle = {
    itemId: "riddle_scroll_easy", tier: "EASY", stepNumber: 2, totalSteps: 2,
    currentStep: { id: "step_x", tier: "EASY", type: "RIDDLE", riddleText: "?", targetZone: "brindle_mainland", hint: "h" },
  } as any;
  s.player.completedRiddles = { EASY: 3 };
  s.player.raidState = { active: true, currentRoom: 2, raidPoints: 40, bossHp: 90, bossMaxHp: 120, ulmPhase: 1, ulmLeftHandHp: 10, ulmRightHandHp: 12, deaths: 1, completed: false };
  s.player.gravestone = { items: [{ itemId: "bronze_sword", amount: 2 }], zoneId: "brindle_mainland", deaths: 1, expiresAt: Date.now() + 600_000, feePaid: true };
  s.player.guild = { name: "clan", bannerEmoji: "🛡️", rank: "Owner", memberCount: 5, guildBank: [{ itemId: "logs", amount: 3 }] };
  check("save writes", saveGameState(s));
  const text = readSaveText()!;
  const parsed = JSON.parse(text);
  check("save is versioned + timestamped", parsed.saveVersion === SAVE_VERSION && typeof parsed.savedAt === "number");
  const r = createInitialState();
  check("roundtrip name/oath points", r.player.name === "Roundtrip" && r.player.questPoints === 20);
  check("roundtrip story", r.player.storyQuests.act1_the_unlit_hearth?.done === true);
  check("roundtrip riddle trail", r.player.activeRiddle?.stepNumber === 2 && r.player.completedRiddles?.EASY === 3);
  check("roundtrip raid", r.player.raidState?.currentRoom === 2 && r.player.raidState?.bossHp === 90);
  check("roundtrip gravestone + feePaid", r.player.gravestone?.items[0].amount === 2 && r.player.gravestone?.feePaid === true);
  check("roundtrip guild free text untouched", r.player.guild?.name === "clan");
  // Export -> delete -> import -> load is the device-switch path.
  check("delete removes save + backup + quarantine", deleteSave()
    && !store[SAVE_KEY] && !store[BACKUP_KEY] && !store[QUARANTINE_KEY]);
  check("import of exported text", importSaveText(text).ok);
  check("imported hero loads", createInitialState().player.name === "Roundtrip");
}

// ---- Unknown fields from a newer minor build are carried, not dropped.
reset();
store[SAVE_KEY] = heroText({ futureMinorField: { nested: [1, 2] } });
{
  const s = createInitialState();
  saveGameState(s);
  check("unknown field preserved across autosave", JSON.parse(readSaveText()!).futureMinorField?.nested?.[1] === 2);
}

// ---- Legacy migration: ids renamed, free text and new spellings win.
reset();
store[SAVE_KEY] = JSON.stringify({
  name: "clan", zoneId: "tutorial_island",
  skills: { herblore: { xp: 111, level: 5 }, herbalism: { xp: 222, level: 6 } },
  inventory: [{ itemId: "clue_scroll", amount: 2 }],
  equipment: { AMULET: "spirit_tongue_amulet" },
  guild: { name: "NEW GUILD" }, clan: { name: "OLD CLAN" },
  quests: { cooks_assistant: 100, restless_ghost: 1 },
  titles: ["clan"],
});
{
  const s = createInitialState();
  check("legacy zone renamed", s.zoneId === "starter_isle");
  check("live clue_scroll id is not renamed away", countItem(s.player, "clue_scroll") === 2);
  check("legacy equipment renamed", (s.player.equipment as any).AMULET === "ghostspeak_amulet");
  check("hero named 'clan' keeps name", s.player.name === "clan");
  check("title 'clan' keeps text", s.player.titles.includes("clan"));
  check("new guild spelling beats old clan", s.player.guild?.name === "NEW GUILD");
  check("canonical herblore beats orphaned herbalism", s.player.skills.herblore.xp === 111);
  check("legacy quest counters migrate", s.player.storyQuests.act1_the_unlit_hearth?.done === true
    && s.player.storyQuests.act1_whispers_in_the_crypt?.stage === 1);
}

reset();
store[SAVE_KEY] = heroText({ skills: { herbalism: { xp: 222, level: 6 } } });
check("orphaned herbalism XP folds back into herblore",
  createInitialState().player.skills.herblore.xp === 222);

reset();
store[SAVE_KEY] = heroText({ inventory: [
  { itemId: "riddle_scroll_hard", amount: 1 }, { itemId: "skywarden_godblade", amount: 1 },
  { itemId: "pet_ulmlet", amount: 1 }, { itemId: "rooftop_token", amount: 7 },
] });
{
  const s = createInitialState();
  check("damaged ids from old migration repair to live items",
    countItem(s.player, "clue_scroll_hard") === 1
    && countItem(s.player, "armadyl_godsword") === 1
    && countItem(s.player, "pet_olmlet") === 1
    && countItem(s.player, "mark_of_grace") === 7);
}

// ---- Corruption: quarantine, good backup preserved, fresh hero can save.
reset();
store[SAVE_KEY] = "{cut-off";
store[BACKUP_KEY] = JSON.stringify({ at: 1, data: heroText({ name: "Good Backup" }) });
{
  const s = createInitialState();
  check("corrupt load reported", getSaveLoadStatus() === "corrupt" && s.player.name === "Adventurer");
  check("corrupt warning in chat", s.chatLogs.some((l) => l.message.includes("could not be read")));
  check("good backup not evicted by quarantine", hasSaveBackup());
  check("fresh hero autosaves over corrupt slot", saveGameState(s) && hasValidSave());
  check("backup still the good hero after autosave",
    JSON.parse(JSON.parse(store[BACKUP_KEY]).data).name === "Good Backup");
  check("restore brings good hero back", restoreSaveBackup() && createInitialState().player.name === "Good Backup");
}
reset();
store[SAVE_KEY] = "not json at all";
{
  createInitialState();
  check("corrupt text quarantined for recovery export", readQuarantinedSave() === "not json at all");
  check("quarantine is not offered as a backup", !hasSaveBackup());
}

// ---- Future version: never overwritten by this build.
reset();
const futureText = heroText({ saveVersion: SAVE_VERSION + 1, name: "Future Hero" });
store[SAVE_KEY] = futureText;
{
  const s = createInitialState();
  check("future load reported", getSaveLoadStatus() === "future-version");
  check("future autosave suspended", saveGameState(s) === false && readSaveText() === futureText);
  check("future import rejected", !importSaveText(futureText).ok
    && (importSaveText(futureText) as any).problem === "future-version");
  check("delete clears future save + resumes", deleteSave() && !store[SAVE_KEY]);
  const fresh = createInitialState();
  check("saving works after delete", saveGameState(fresh));
}

// ---- Delete failure is visible and never resumes autosave over a failed deletion.
reset();
store[SAVE_KEY] = heroText({ name: "Must Not Be Recreated" });
store[BACKUP_KEY] = JSON.stringify({ at: 1, data: heroText({ name: "Rollback" }) });
store[QUARANTINE_KEY] = JSON.stringify({ at: 1, data: "{corrupt" });
suspendAutosave();
failRemoveKey = BACKUP_KEY;
check("delete reports storage removal failure", deleteSave() === false);
check("failed delete keeps autosave suspended", isAutosaveSuspended());
check("failed delete does not silently claim every copy removed", !!store[BACKUP_KEY]);
failRemoveKey = null;
check("delete succeeds on retry", deleteSave() && !store[SAVE_KEY] && !store[BACKUP_KEY] && !store[QUARANTINE_KEY]);

// ---- Import validation: failures never touch the current hero.
reset();
store[SAVE_KEY] = heroText({ name: "Current Hero" });
for (const [label, text, problem] of [
  ["empty", "", "empty"],
  ["not json", "{nope", "not-json"],
  ["json array", "[]", "not-a-save"],
  ["name only, no progress", JSON.stringify({ name: "Fake" }), "not-a-save"],
  ["settings file", JSON.stringify({ volumeMusic: 50 }), "not-a-save"],
  ["too large", heroText({ pad: "x".repeat(MAX_SAVE_CHARS) }), "too-large"],
  ["bad version type", heroText({ saveVersion: "2" }), "not-a-save"],
] as const) {
  const result = importSaveText(text);
  check(`import rejects ${label}`, result.ok === false && result.problem === problem);
  check(`current hero intact after ${label}`, JSON.parse(readSaveText()!).name === "Current Hero");
}
{
  const result = importSaveText(heroText({ name: "Imported Hero" }));
  check("valid import replaces hero", result.ok && JSON.parse(readSaveText()!).name === "Imported Hero");
  check("previous hero became rollback", hasSaveBackup()
    && JSON.parse(JSON.parse(store[BACKUP_KEY]).data).name === "Current Hero");
  check("restore swaps back", restoreSaveBackup() && JSON.parse(readSaveText()!).name === "Current Hero");
  check("restore keeps imported as new backup",
    JSON.parse(JSON.parse(store[BACKUP_KEY]).data).name === "Imported Hero");
}

// ---- Reload overwrite guard (import/delete/restore while in game).
reset();
store[SAVE_KEY] = heroText({ name: "Stored Hero" });
{
  const inMemory = createInitialState();
  inMemory.player.name = "In-Memory Hero";
  suspendAutosave(); // SettingsModal does this before location.reload()
  check("pagehide autosave cannot overwrite stored hero",
    saveGameState(inMemory) === false && JSON.parse(readSaveText()!).name === "Stored Hero");
  resumeAutosave();
}

// ---- Quota: backup failure must not block the main save.
reset();
{
  const first = heroText({ name: "First" });
  check("initial write", writeSaveText(first, 1_000_000));
  // Room for the main save only; the backup copy cannot fit.
  quotaChars = SAVE_KEY.length + first.length + 200;
  const second = heroText({ name: "Second Hero With Longer Name" });
  check("main save wins over backup under quota",
    writeSaveText(second, 1_000_000 + 61_000) && JSON.parse(readSaveText()!).name.startsWith("Second"));
  // No room at all: write reports failure, old save remains.
  quotaChars = 10;
  check("full storage reports failure", writeSaveText(heroText({ name: "Third" }), 2_000_000) === false);
  check("old save remains when full", JSON.parse(readSaveText()!).name.startsWith("Second"));
  const result = importSaveText(heroText({ name: "Imported" }));
  check("import under full storage fails cleanly", result.ok === false && result.problem === "storage-full");
  check("hero intact after failed import", JSON.parse(readSaveText()!).name.startsWith("Second"));
  // A refused save must be visible to the player, not silent.
  const warned = createInitialState();
  const told = saveGameState(warned, 5_000_000_000);
  check("a failed save returns false", told === false);
  check("a failed save warns in chat",
    warned.chatLogs.some(c => c.message === SAVE_FAILED_MESSAGE));
  // The throttle allows one warning per minute, not one per 5 s autosave.
  const again = createInitialState();
  saveGameState(again, 5_000_010_000);
  check("the save warning is throttled",
    again.chatLogs.filter(c => c.message === SAVE_FAILED_MESSAGE).length === 0);
}

// ---- Sanitization matrix: damaged fields degrade, hero still loads.
reset();
store[SAVE_KEY] = JSON.stringify({
  name: { evil: true }, zoneId: "nope_zone", tileX: "x", tileY: 99999, hp: -5,
  skills: { attack: { xp: 13034431, level: 1 }, magic: { xp: 0, level: 99 }, defence: "x" },
  inventory: "abc", equipment: { WEAPON: 42, SHIELD: "dragonscale_shield" },
  bank: { coins: -5, logs: "12", planks: 3.9, ["__proto__"]: { polluted: 1 } },
  house: { rooms: "x" }, farmingPatches: "x", slayerTask: "x", emberCave: 5,
  marketOffers: {}, battleHonours: [], guild: "x", activeSigils: "x",
  gravestone: { items: [{ itemId: "coins", amount: "500" }, { itemId: "coins", amount: 5 }, { itemId: 7, amount: 1 }] },
  titles: [1, "Knight", "Knight"], combatStyle: "SNEAKY", questPoints: "many",
});
{
  const s = createInitialState();
  check("object name falls back", s.player.name === "Adventurer");
  check("unknown zone corrected", s.zoneId === "brindle_mainland");
  check("tile inside zone", s.player.tileX >= 0 && s.player.tileX < s.zone.width
    && s.player.tileY >= 0 && s.player.tileY < s.zone.height);
  check("dead-on-load hero respawns alive", s.player.hp > 0 && s.player.hp <= s.player.maxHp);
  check("xp/level reconciled upward", s.player.skills.attack.level === 99 && s.player.skills.magic.level === 99);
  check("string inventory is not a pack", s.player.inventory.every((i) => i === null || typeof i.itemId === "string"));
  check("bad equipment dropped, good kept", !(s.player.equipment as any).WEAPON
    && (s.player.equipment as any).SHIELD === "dragonscale_shield");
  check("bank sanitized", s.player.bank.coins === undefined && s.player.bank.logs === 12 && s.player.bank.planks === 3);
  check("no prototype pollution", ({} as any).polluted === undefined);
  check("house/patches/task defaults", s.player.house.rooms.length > 0
    && s.player.farmingPatches.length > 0 && s.player.slayerTask === null);
  check("gravestone merged + expiry granted", s.player.gravestone?.items.length === 1
    && s.player.gravestone.items[0].amount === 505 && (s.player.gravestone.expiresAt ?? 0) > Date.now());
  check("titles deduped strings", JSON.stringify(s.player.titles) === JSON.stringify(["Knight"]));
  check("combat style + oath points defaulted", s.player.combatStyle === "ACCURATE" && s.player.questPoints === 0);
}

// ---- Gravestone reclaim: fee once, full pack pays nothing, stacks split.
reset();
{
  const s = createInitialState();
  s.zoneId = "brindle_mainland";
  s.player.inventory = new Array(28).fill(null);
  s.player.inventory[0] = { itemId: "coins", amount: 1000 };
  for (let i = 1; i < 28; i++) s.player.inventory[i] = { itemId: "logs", amount: 1 };
  s.player.gravestone = { items: [{ itemId: "bronze_sword", amount: 2 }], zoneId: "starter_isle", deaths: 1, expiresAt: Date.now() + 600_000 };
  check("full pack reclaim refused", reclaimGravestone(s) === false);
  check("full pack pays no fee", countItem(s.player, "coins") === 1000 && !!s.player.gravestone);
  s.player.inventory[1] = null;
  check("partial reclaim fits one sword", reclaimGravestone(s) && countItem(s.player, "bronze_sword") === 1);
  check("fee charged once", countItem(s.player, "coins") === 750 && s.player.gravestone?.feePaid === true);
  s.player.inventory[2] = null;
  check("second trip free + completes", reclaimGravestone(s)
    && countItem(s.player, "coins") === 750 && s.player.gravestone === null
    && s.player.inventory.filter((i) => i?.itemId === "bronze_sword").length === 2);
  check("reclaim persisted", JSON.parse(readSaveText()!).gravestone === null);
}
// Expired gravestone is not resurrected by dying again.
reset();
{
  const s = createInitialState();
  s.player.tutorialStep = 7;
  s.zoneId = "brindle_mainland";
  s.player.gravestone = { items: [{ itemId: "granite_maul", amount: 1 }], zoneId: "brindle_mainland", deaths: 3, expiresAt: Date.now() - 1000 };
  s.player.inventory = new Array(28).fill(null);
  for (let i = 0; i < 10; i++) s.player.inventory[i] = { itemId: "logs", amount: 1 };
  handlePlayerDeath(s);
  const graveIds = s.player.gravestone?.items.map((i) => i.itemId) ?? [];
  check("expired gravestone items stay lost", !graveIds.includes("granite_maul"));
  check("death persisted immediately", JSON.parse(readSaveText()!).zoneId === "brindle_mainland");
}

// ---- Settings sanitize + round trip.
reset();
store["dungeon_quest_settings"] = JSON.stringify({
  videoQuality: "potato", volumeMusic: 500, volumeSfx: "loud", npcVoice: "yes",
  playerName: 42, language: "es", plugins: { trueTile: false, bogus: true },
  socialAccounts: { gmail: true }, debugHud: true,
});
{
  const settings = loadSettings();
  check("settings enums/volumes clamped", settings.videoQuality === "high"
    && settings.volumeMusic === 100 && settings.volumeSfx === 80 && settings.language === "en");
  check("settings types coerced", settings.npcVoice === true && settings.playerName === "Adventurer"
    && settings.plugins.trueTile === false);
  check("settings save + reload", saveSettings({ ...settings, volumeMusic: 33 })
    && loadSettings().volumeMusic === 33);
  check("non-object settings default", sanitizeSettings("junk").volumeMusic === 70);
}

// ---- Size headroom: a maximal synthetic hero is far under quota/cap.
reset();
{
  const s = createInitialState();
  for (const id of Object.keys(ITEMS)) s.player.bank[id] = 999_999;
  s.player.marketOffers = Array.from({ length: 50 }, (_, i) => ({
    id: `offer_${i}`, itemId: "logs", itemName: "Logs", pricePerItem: 10,
    totalQty: 100, fulfilledQty: 0, isBuyOffer: true, isCompleted: false, timestamp: i,
  }));
  saveGameState(s);
  const bytes = readSaveText()!.length;
  console.log(`INFO  maximal synthetic save: ${bytes} chars; storage usage ~${storageUsageBytes()} B; export name ${saveExportFilename(new Date(2026, 11, 11))}`);
  check("maximal save far under import cap", bytes < MAX_SAVE_CHARS / 10, `${bytes} chars`);
  check("export filename dated", saveExportFilename(new Date(2026, 11, 11)) === "eldmere-save-2026-12-11.json");
  check("validate accepts own save strictly", validateSaveText(readSaveText()!, true).ok);
}


// ---- Wave2 lane B: backup clobber, add-only corruption, affix/patch repair.
reset();
{
  // Damaged-progress main text passes the loose check but must never
  // rotate into (and evict) a good rollback copy.
  store[SAVE_KEY] = JSON.stringify({ name: "Damaged", skills: "junk", inventory: "junk" });
  store[BACKUP_KEY] = JSON.stringify({ at: 1, data: heroText({ name: "Good Backup" }) });
  check("damaged main does not clobber good backup on write",
    writeSaveText(heroText({ name: "New Hero" }), 9_000_000)
    && JSON.parse(JSON.parse(store[BACKUP_KEY]).data).name === "Good Backup");
  // Restore under a full disk leaves the rollback copy intact.
  quotaChars = 10;
  check("failed restore keeps the backup",
    restoreSaveBackup(9_100_000) === false && hasSaveBackup()
    && JSON.parse(JSON.parse(store[BACKUP_KEY]).data).name === "Good Backup");
  quotaChars = Infinity;
  check("fractional/negative save versions are not saves",
    !validateSaveText(heroText({ saveVersion: 1.5 })).ok
    && !validateSaveText(heroText({ saveVersion: -1 })).ok
    && !validateSaveText(heroText({ saveVersion: 0 })).ok);
}
reset();
store[SAVE_KEY] = '{"name":"Edited","zoneId":"brindle_mainland","skills":{"attack":{"xp":1e999,"level":-3}},"inventory":[{"itemId":"steel_scimitar","amount":1,"affix":{"displayName":7,"rarity":null,"mods":{"strengthBonus":1e999,"attackPower":5}}}],"bank":{"coins":1e999,"logs":-2},"defeatedBosses":["boss_snagtooth","boss_fake","boss_snagtooth",42],"displayedTrophy":"boss_fake","dailyBlessingOn":"2026-02-31","dailyOathStreak":99999,"dailyOathBestStreak":-5,"farmingPatches":[{"id":"herb_patch_1","patchType":"HERB","seedId":"ranarr_seed","stage":3,"plantedTick":0,"harvestItemId":null,"harvestQty":999999},{"id":"tree_patch_1","patchType":"TREE","seedId":"nope_seed","stage":3,"plantedTick":0,"harvestItemId":"nope_item","harvestQty":5}]}';
{
  const s = createInitialState();
  check("infinite xp/coins degrade, never persist as Infinity",
    Number.isFinite(s.player.skills.attack.xp) && s.player.bank.coins === undefined
    && s.player.bank.logs === undefined);
  const affixed = s.player.inventory.find(i => i?.itemId === "steel_scimitar") as any;
  check("bag affix mods sanitized (Infinity dropped, finite kept)",
    affixed?.affix?.mods?.attackPower === 5 && !("strengthBonus" in (affixed?.affix?.mods ?? {})));
  check("defeatedBosses keeps known ids once, trophy must be defeated",
    JSON.stringify(s.player.defeatedBosses) === JSON.stringify(["boss_snagtooth"])
    && s.player.displayedTrophy === null);
  check("edited daily streak/best sanitize to zero without a claim day",
    s.player.dailyOathStreak === 0 && s.player.dailyOathBestStreak === 0);
  const herb = s.player.farmingPatches.find(x => x.id === "herb_patch_1")!;
  const tree = s.player.farmingPatches.find(x => x.id === "tree_patch_1")!;
  check("bricked herb patch re-derives its harvest, qty clamped",
    herb.stage === 3 && herb.harvestItemId === "grimy_ranarr"
    && herb.harvestQty >= 4 && herb.harvestQty <= 7);
  check("unknown-seed patch resets instead of locking the plot",
    tree.stage === 0 && tree.seedId === null && tree.harvestItemId === null);
  check("add-only fields round-trip after repair", saveGameState(s)
    && JSON.parse(readSaveText()!).defeatedBosses[0] === "boss_snagtooth");
}

console.log(failures === 0 ? "\nAll save-system checks passed." : `\n${failures} save-system check(s) FAILED.`);
if (failures > 0) (globalThis as any).process?.exit(1);
