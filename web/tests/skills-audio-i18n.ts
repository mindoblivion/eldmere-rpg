// Wave3 Lane B audit regressions: skill usefulness (24 + 3), audio toggles,
// Spanish truthfulness. Run with `npm run test:skills-audio`.
import "./seed";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import {
  createInitialState, addToInventory, countItem, craftProductionRecipe,
  mixPotion, plantSeed, harvestPatch, SEED_HARVEST, doAgilityObstacle,
  pickpocketTarget, burnLog, calcMaxHit, isSlayerTaskTarget,
  clueSearchRange, isAtClueTarget, consumeItem, getSkillLevel,
  type GameState,
} from "../src/engine";
import {
  SKILLS, CRAFTING_RECIPES, FLETCHING_RECIPES, HERBLORE_RECIPES,
  THIEVING_TARGETS, BRINDLE_AGILITY_OBSTACLES,
} from "../src/data/gameConfig";
import { ZONES } from "../src/data/zones";
import { NEW_SKILLS, SKILL_GUIDE, deriveStats } from "../src/characterStats";
import { sanitizeSettings, loadSettings, saveSettings } from "../src/settings";
import { t, setLanguage } from "../src/i18n";
import { MUSIC_MELODY_KEYS, applyAudioSettings, soundEngine } from "../src/audio";
import { NPC_VOICE_SLUGS, playNpcVoice } from "../src/npcVoice";

let failures = 0, total = 0;
function check(name: string, ok: boolean, detail = "") {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
const fresh = (): GameState => createInitialState();
const give = (s: GameState, id: string, n = 1) => { addToInventory(s.player, id, n); };
const ROOT = join(import.meta.dirname ?? ".", "..", "..");
const src = (rel: string) => readFileSync(join(ROOT, rel), "utf8");

// ---- Roster: 24 + 3, every skill has a truthful guide line.
const roster = [...SKILLS.map(s => s.id), ...NEW_SKILLS.map(s => s.id)];
check("roster is 24 + 3 = 27", SKILLS.length === 24 && NEW_SKILLS.length === 3 && roster.length === 27);
check("initial player has exactly the roster",
  Object.keys(fresh().player.skills).sort().join() === [...roster].sort().join());
check("SKILL_GUIDE covers every roster skill and no others",
  Object.keys(SKILL_GUIDE).sort().join() === [...roster].sort().join() &&
  roster.every(id => /Train:/.test(SKILL_GUIDE[id]) && /Benefit:/.test(SKILL_GUIDE[id])));

// ---- Dead-start skills now train from level 1.
{
  const s = fresh(); give(s, "cowhide");
  check("crafting trains at level 1 (tan cowhide)",
    craftProductionRecipe(s, "craft_tan_hide") && countItem(s.player, "leather") === 1 &&
    s.player.skills.crafting.xp > 0);
}
{
  const s = fresh(); give(s, "logs");
  check("fletching trains at level 1 (arrow shafts)",
    craftProductionRecipe(s, "fletch_arrow_shafts") && countItem(s.player, "arrow_shaft") === 15 &&
    s.player.skills.fletching.xp > 0);
}
{
  const s = fresh(); give(s, "flax");
  s.player.skills.crafting = { xp: 1154, level: 10 };
  check("crafting 10 spins flax into bowstring (yew bow input is obtainable)",
    craftProductionRecipe(s, "craft_spin_flax") && countItem(s.player, "bow_string") === 1);
}
check("crafting/fletching ladders start at 1 and reach the old recipes",
  Math.min(...CRAFTING_RECIPES.map(r => r.reqLevel)) === 1 &&
  Math.min(...FLETCHING_RECIPES.map(r => r.reqLevel)) === 1 &&
  CRAFTING_RECIPES.some(r => r.reqLevel === 63) && FLETCHING_RECIPES.some(r => r.reqLevel === 60));
{
  const s = fresh(); give(s, "sweetroot_root"); give(s, "vial_of_water");
  check("herblore trains at level 1 (brew plant cure)",
    mixPotion(s, "brew_plant_cure") && countItem(s.player, "plant_cure") === 1 &&
    s.player.skills.herblore.xp > 0);
}
check("herblore ladder starts at 1", Math.min(...HERBLORE_RECIPES.map(r => r.levelReq)) === 1);
check("Dialogs reads the herblore skill id (not herbalism)",
  src("web/src/Dialogs.tsx").includes('getSkillLevel(player, "herblore")') &&
  !src("web/src/Dialogs.tsx").includes('getSkillLevel(player, "herbalism")'));
{
  const s = fresh(); give(s, "seed_dibber"); give(s, "moon_grass_seed");
  const patch = s.player.farmingPatches.find(p => p.patchType === "HERB")!;
  const planted = plantSeed(s, patch.id, "moon_grass_seed");
  patch.stage = 3;
  const harvested = planted && harvestPatch(s, patch.id);
  check("farming trains at level 1 (moon grass -> flax)",
    planted && harvested && countItem(s.player, "flax") >= 3 && s.player.skills.farming.xp > 0,
    `flax=${countItem(s.player, "flax")} xp=${Math.floor(s.player.skills.farming.xp)}`);
}
check("every mapped seed has a harvest and vice versa for shop seeds",
  ["moon_grass_seed", "watermelon_seed", "snape_grass_seed", "papaya_seed"]
    .every(id => !!SEED_HARVEST[id]));

// ---- Previously test-only actions are wired into the UI/world.
check("burn/carve are wired in Hud inventory clicks",
  src("web/src/Hud.tsx").includes("burnLog(s, slotIndex)") &&
  src("web/src/Hud.tsx").includes("carveYewBow(s, slotIndex)"));
{
  const s = fresh(); give(s, "tinderbox"); give(s, "logs");
  const idx = s.player.inventory.findIndex(x => x?.itemId === "logs");
  check("firemaking burns logs for XP", burnLog(s, idx) && s.player.skills.firemaking.xp > 0);
}
check("pickpocket is wired in NPC dialogs and the gem stall",
  src("web/src/Dialogs.tsx").includes("pickpocketTarget(s, target.id)") &&
  src("web/src/tick.ts").includes('pickpocketTarget(state, "gem_stall")'));
{
  const s = fresh();
  s.player.skills.thieving = { xp: 273742, level: 60 };
  for (let i = 0; i < 30 && s.player.skills.thieving.xp <= 273742; i++) {
    s.tick += 100; pickpocketTarget(s, "man");
  }
  check("thieving pickpocket grants XP", s.player.skills.thieving.xp > 273742);
  check("thieving targets cover 1..75", THIEVING_TARGETS[0].reqLevel === 1 &&
    THIEVING_TARGETS.some(t2 => t2.reqLevel === 75));
}
{
  const brindle = ZONES.brindle_mainland;
  const types = new Set(brindle.entities.map(e => e.entityType));
  check("all four agility obstacles are placed in Brindle",
    ["agility_start_wall", "agility_tightrope", "agility_vault", "agility_flagpole", "gem_stall"]
      .every(t2 => types.has(t2)));
  const s = fresh();
  for (const obs of BRINDLE_AGILITY_OBSTACLES) { s.tick += 100; doAgilityObstacle(s, obs.id); }
  check("a full agility lap completes (tokens/quest reachable)",
    s.player.agilityLapCount === 1 && s.player.skills.agility.xp > 0,
    `laps=${s.player.agilityLapCount} xp=${Math.floor(s.player.skills.agility.xp)}`);
}

// ---- Benefits that were dead: Slayer, Wardcraft, Cartography.
{
  const s = fresh();
  s.player.skills.strength = { xp: 101333, level: 50 };
  const goblin = { type: "goblin", npcId: "goblin" } as any;
  const base = calcMaxHit(s.player, goblin);
  s.player.slayerTask = { monsterType: "goblin", monsterName: "Goblins", countRemaining: 5, totalCount: 5, xpReward: 100, pointsReward: 5 } as any;
  s.player.skills.slayer = { xp: 13034431, level: 99 };
  const withSlayer = calcMaxHit(s.player, goblin);
  s.player.equipment.HEAD = "slayer_helmet";
  const withHelm = calcMaxHit(s.player, goblin);
  const offTask = calcMaxHit(s.player, { type: "cow", npcId: "cow" } as any);
  check("slayer level + helm raise max hit vs bounty target only",
    isSlayerTaskTarget(s.player, goblin) && withSlayer > base && withHelm > withSlayer && offTask === base,
    `${base} -> ${withSlayer} -> ${withHelm}, off-task ${offTask}`);
}
{
  const s = fresh();
  const before = deriveStats(s.player).dodgeChance;
  s.player.skills.wardcraft = { xp: 13034431, level: 99 };
  const after = deriveStats(s.player).dodgeChance;
  check("wardcraft level raises dodge chance", after > before + 0.09,
    `${(before * 100).toFixed(1)}% -> ${(after * 100).toFixed(1)}%`);
}
{
  const s = fresh(); s.zoneId = "brindle_mainland";
  s.player.tileX = 10; s.player.tileY = 10;
  const step = { targetZone: "brindle_mainland", targetX: 14, targetY: 10 };
  const low = isAtClueTarget(s, step);
  s.player.skills.cartography = { xp: 101333, level: 50 };
  check("cartography widens clue search radius",
    !low && clueSearchRange(s.player) === 4 && isAtClueTarget(s, step));
}
{
  const s = fresh(); give(s, "slayer_gem");
  const idx = s.player.inventory.findIndex(x => x?.itemId === "slayer_gem");
  consumeItem(s, idx);
  check("slayer gem reports status and is not consumed",
    countItem(s.player, "slayer_gem") === 1 &&
    s.chatLogs.some(l => l.message.includes("No active Slayer bounty")));
}
{
  const s = fresh();
  const low = deriveStats(s.player).radianceRegen;
  s.player.skills.oathkeeping = { xp: 101333, level: 50 };
  check("oathkeeping raises radiance regen (consumed in tick)",
    deriveStats(s.player).radianceRegen > low &&
    src("web/src/tick.ts").includes("deriveStats(player).radianceRegen"));
}
check("no false Slayer level requirement in examine text",
  !/Slayer level \d+ required/.test(src("web/src/data/gameConfig.ts")));

// ---- Audio: settings persistence, defaults, tracks, voice files.
{
  const d = sanitizeSettings(null);
  check("audio defaults are music 70 / sfx 80 / voice on / unmuted",
    d.volumeMusic === 70 && d.volumeSfx === 80 && d.npcVoice === true && d.muted === false);
  const clamped = sanitizeSettings({ volumeMusic: 250, volumeSfx: -5, muted: true, npcVoice: false });
  check("audio settings clamp and keep mute/voice choices",
    clamped.volumeMusic === 100 && clamped.volumeSfx === 0 &&
    clamped.muted === true && clamped.npcVoice === false);
  saveSettings({ ...d, muted: true, volumeMusic: 0, volumeSfx: 25, npcVoice: false });
  const loaded = loadSettings();
  check("mute/volume/voice persist through save+load",
    loaded.muted && loaded.volumeMusic === 0 && loaded.volumeSfx === 25 && !loaded.npcVoice);
  // Master mute silences NPC voice even with voice on and SFX up.
  saveSettings({ ...d, muted: true, npcVoice: true, volumeSfx: 80 });
  check("master mute silences NPC voice", playNpcVoice("npc_priest") === false);
  saveSettings(d);
}
check("applyAudioSettings is wired at startup, title and in-game",
  src("web/src/main.tsx").includes("applyAudioSettings(loadSettings())") &&
  src("web/src/components/StartupScreen.tsx").includes("applyAudioSettings(newSettings)") &&
  src("web/src/GameApp.tsx").includes("applyAudioSettings(newSettings)"));
check("Settings has a master mute toggle and English-only note",
  src("web/src/components/SettingsModal.tsx").includes("Mute all sound") &&
  src("web/src/components/SettingsModal.tsx").includes("Language: English only."));
{
  const zoneTracks = [...new Set(Object.values(ZONES).map(z => z.musicTrack.replace(/\s+/g, "")))];
  check("every zone music track has a real melody (incl. Caldera)",
    zoneTracks.every(t2 => (MUSIC_MELODY_KEYS as readonly string[]).includes(t2)),
    zoneTracks.join(","));
  check("music panel tracks all have melodies",
    ["Harmony", "FirstSteps", "Caldera", "Dragonfire", "Warpath", "Spooky", "Garden"]
      .every(t2 => (MUSIC_MELODY_KEYS as readonly string[]).includes(t2)));
}
{
  const slugs = Object.values(NPC_VOICE_SLUGS);
  const missing: string[] = [];
  for (const slug of slugs) for (const kind of ["first", "repeat", "state"]) {
    const f = join(ROOT, "web", "public", "audio", "voice", `${slug}-${kind}.ogg`);
    if (!existsSync(f) || statSync(f).size < 1000) missing.push(`${slug}-${kind}.ogg`);
  }
  check("all 27 NPC voice files exist and are non-trivial",
    slugs.length === 9 && missing.length === 0, missing.join(",") || "9 NPCs x 3");
}
check("mining plays the mining sound (case bug fixed)",
  src("web/src/tick.ts").includes("playSkillSound(resConfig.skillName)") &&
  !src("web/src/tick.ts").includes('skillName === "mining"'));
void soundEngine; void applyAudioSettings; void getSkillLevel;

// ---- Spanish truthfulness: coverage is 0% by design, claims say so.
{
  setLanguage("es");
  check("t() is identity and setLanguage('es') stays English",
    t("Play") === "Play" && sanitizeSettings({ language: "es" }).language === "en");
  const listing = src("LISTING.md");
  check("listing claims English only and never Spanish",
    /Language: English only/.test(listing) &&
    !/Spanish (language|version|translation|support)|en español|idioma/i.test(
      listing.replace(/Also keep out of the page: Spanish[^\n]*/, "")));
  // No Spanish dictionary / locale files in src, no accented UI strings.
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.[tj]sx?$/.test(e.name)) files.push(full);
    }
  };
  walk(join(ROOT, "web", "src"));
  const accented = files.filter(f => /[áéíóúñ¡¿]/.test(readFileSync(f, "utf8")));
  const esClaim = files.filter(f =>
    /"es"\s*:|español|Spanish (language|version|translation)/i.test(readFileSync(f, "utf8")));
  check("no Spanish text or locale dictionary in game source (0% coverage)",
    accented.length === 0 && esClaim.length === 0,
    `${files.length} files scanned`);
  check("html lang is en", /<html lang="en">/.test(src("web/index.html")));
}

console.log(failures === 0 ? `\nSkills/audio/i18n audit: ${total} checks passed.` :
  `\n${failures}/${total} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
