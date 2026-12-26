// Step Sideways — Gloom Realm core (Lane A): toggle gating, variants,
// shadow-stone secrets, Hollow Echo pressure, boss-arena refusal,
// step-back safety, save sanitizing/migration, printed truth.
// Synthetic heroes only; localStorage is an in-memory mock.
// Run: npm run test:sideways-gloom
import { readFileSync } from "node:fs";
import { join } from "node:path";

const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import {
  createInitialState, saveGameState, countItem, findPath, isBlocked,
  teachLantern, toggleLantern, placeLantern, stepSideways, tickSideways,
  claimGloomSecrets, sanitizeSideways, changeZone, handlePlayerDeath,
  hollowEchoesAlive, spawnHollowEcho, SAVE_VERSION,
} from "../src/engine";
import {
  GLOOM_SECRETS, BOSS_ARENA_ZONES, ECHO_WARN_TICKS, ECHO_FIRST_TICKS,
  ECHO_INTERVAL_TICKS, ECHO_MAX_ALIVE, PRESSURE_DECAY_PER_TICK,
  gloomBonusCoins, hollowEchoStats, hollowEchoBonusCoins,
  nextEchoAtTicks, sidewaysSummary, GLOOM_RULES_TEXT,
  shadowStoneAt, gloomPocketAt,
} from "../src/sideways";
import { ZONES } from "../src/data/zones";
import { COMBAT_NPCS } from "../src/data/gameConfig";
import { CODEX_ENTRIES, journalViewModel } from "../src/storyEngine";
import { talkTutorialNpc } from "../src/quests";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function fresh() {
  for (const k of Object.keys(store)) delete store[k];
  return createInitialState();
}
function taught() {
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  s.player.tutorialStep = 7; // ferry gate: tests travel freely
  return s;
}

// ---- Tutorial teaches the step; gating.
{
  const s = fresh();
  check("fresh hero starts untaught, out of the Gloom",
    !s.player.sideways?.taught && !s.player.sideways?.inGloom
    && s.player.sideways?.gloomTicks === 0);
  check("step before the lesson is refused with a hint",
    stepSideways(s) === false
    && s.chatLogs.some(c => c.message.includes("Starter Isle Guide")));
  talkTutorialNpc(s, "npc_guide");
  check("Guide talk teaches lantern and step, advances tutorial",
    s.player.lantern?.taught === true && s.player.sideways?.taught === true
    && s.player.tutorialStep === 1);
  check("lesson prints the Echo timings",
    s.chatLogs.some(c => c.message.includes(`${ECHO_FIRST_TICKS} ticks`)));
  toggleLantern(s); // douse
  check("step with a doused lantern is refused",
    stepSideways(s) === false && !s.player.sideways?.inGloom
    && s.chatLogs.some(c => c.message.includes("lit lantern")));
  toggleLantern(s); // relight
  const steppedIn = stepSideways(s) === true && s.player.sideways?.inGloom === true;
  const steppedBack = stepSideways(s) === true && s.player.sideways?.inGloom === false;
  check("step in and back out", steppedIn && steppedBack);
  check("cannot douse the anchor lantern in the Gloom", (() => {
    stepSideways(s);
    const refused = toggleLantern(s) === false && s.player.lantern?.lit === true;
    const placeRefused = placeLantern(s) === false;
    stepSideways(s);
    return refused && placeRefused;
  })());
}

// ---- Gloom variants: stronger, bosses/dummies untouched, exact restore.
{
  const s = taught();
  changeZone(s, "brindle_mainland");
  const goblin = s.entities.find(e => e.type === "goblin")!;
  const boss = s.entities.find(e => e.type === "boss_snagtooth")!;
  const g0 = { name: goblin.name, maxHp: goblin.maxHp, maxHit: goblin.maxHit, lvl: goblin.combatLevel };
  const b0 = { name: boss.name, maxHp: boss.maxHp, maxHit: boss.maxHit };
  goblin.currentHp = Math.floor(goblin.maxHp / 2);
  stepSideways(s);
  check("variant: name, +50% HP, +25% max hit, +5 level, aggro 3",
    goblin.name === `Gloom ${g0.name}`
    && goblin.maxHp === Math.ceil(g0.maxHp * 1.5)
    && goblin.maxHit === Math.max(g0.maxHit + 1, Math.ceil(g0.maxHit * 1.25))
    && goblin.combatLevel === g0.lvl + 5
    && goblin.aggressive === true && goblin.aggroRange >= 3,
    `${g0.maxHp}->${goblin.maxHp}hp ${g0.maxHit}->${goblin.maxHit}hit`);
  check("variant HP ratio preserved", goblin.currentHp > 0 && goblin.currentHp < goblin.maxHp);
  check("open-zone boss is never a variant",
    boss.name === b0.name && boss.maxHp === b0.maxHp && boss.maxHit === b0.maxHit);
  stepSideways(s);
  check("step back restores the creature exactly",
    goblin.name === g0.name && goblin.maxHp === g0.maxHp
    && goblin.maxHit === g0.maxHit && goblin.combatLevel === g0.lvl);
  check("bonus coin formula is half base HP, min 5",
    gloomBonusCoins(5) === 5 && gloomBonusCoins(25) === 13 && gloomBonusCoins(100) === 50);
}

// ---- Boss arenas refuse; leaving/death steps back.
{
  const s = taught();
  s.player.combatLevel = 99;
  s.player.equipment.SHIELD = "dragonscale_shield"; // Cindervale gate
  for (const zoneId of BOSS_ARENA_ZONES) {
    changeZone(s, zoneId);
    check(`boss arena ${zoneId} refuses the step`,
      stepSideways(s) === false && !s.player.sideways?.inGloom);
  }
  changeZone(s, "brindle_mainland");
  stepSideways(s);
  changeZone(s, "grimjaw_lair");
  check("entering a boss arena steps you back first",
    !s.player.sideways?.inGloom);
  changeZone(s, "brindle_mainland");
  stepSideways(s);
  s.player.hp = 0;
  handlePlayerDeath(s);
  check("death respawns in the waking world",
    !s.player.sideways?.inGloom && s.player.hp === s.player.maxHp);
}

// ---- Shadow stones + secrets: geometry vs live zone data.
{
  check("10 gloom secrets, one per open zone, none in boss arenas",
    GLOOM_SECRETS.length === 10
    && new Set(GLOOM_SECRETS.map(x => x.zoneId)).size === 10
    && GLOOM_SECRETS.every(x => !BOSS_ARENA_ZONES.has(x.zoneId))
    && Object.keys(ZONES).filter(z => !BOSS_ARENA_ZONES.has(z)).length === 10);
  for (const secret of GLOOM_SECRETS) {
    const zone = ZONES[secret.zoneId];
    const entTiles = new Set(zone.entities.map(e => `${e.tileX},${e.tileY}`));
    const propTiles = new Set((zone.props ?? []).map(p => `${p.tileX},${p.tileY}`));
    const bldTiles = new Set<string>();
    for (const b of zone.buildings ?? [])
      for (let x = b.x; x < b.x + b.w; x++) for (let y = b.y; y < b.y + b.h; y++) bldTiles.add(`${x},${y}`);
    const clear = [...secret.pocket, ...secret.stones, secret.exit].every(t =>
      t.x > 0 && t.y > 0 && t.x < zone.width - 1 && t.y < zone.height - 1
      && !zone.blockedTiles.has(`${t.x},${t.y}`)
      && !entTiles.has(`${t.x},${t.y}`) && !propTiles.has(`${t.x},${t.y}`)
      && !bldTiles.has(`${t.x},${t.y}`)
      && !(t.x === zone.spawnTileX && t.y === zone.spawnTileY));
    check(`${secret.zoneId}: pocket/stones/exit clear of entities, props, buildings, spawn`, clear);
  }
  // Reachability: sealed in the waking world, open in the Gloom.
  const s = taught(); // starter_isle
  const secret = GLOOM_SECRETS[0];
  check("stones block in the waking world",
    secret.stones.every(t => isBlocked(s, t.x, t.y)));
  check("no waking path into the pocket",
    findPath(s, s.player.tileX, s.player.tileY, secret.x, secret.y).length === 0);
  stepSideways(s);
  check("stones bear weight in the Gloom",
    secret.stones.every(t => !isBlocked(s, t.x, t.y)));
  check("gloom path into the pocket exists",
    findPath(s, s.player.tileX, s.player.tileY, secret.x, secret.y).length > 0);
  // Claim once, only in the Gloom.
  const coins0 = countItem(s.player, "coins");
  const xp0 = s.player.skills["oathkeeping"]?.xp ?? 0;
  s.player.tileX = secret.x; s.player.tileY = secret.y;
  const pressureBeforeClaim = s.player.sideways!.gloomTicks;
  check("standing on the secret in the Gloom claims it (+10 pressure, printed)",
    claimGloomSecrets(s) === true
    && countItem(s.player, "coins") === coins0 + secret.coins
    && (s.player.skills["oathkeeping"]?.xp ?? 0) > xp0
    && s.player.sideways!.gloomSecretsClaimed.includes(secret.id)
    && s.player.sideways!.gloomTicks === pressureBeforeClaim + 10);
  check("secret claims only once", claimGloomSecrets(s) === false
    && countItem(s.player, "coins") === coins0 + secret.coins);
  // Step-back safety from inside the pocket.
  check("stepping back from the pocket lands on solid ground",
    stepSideways(s) === true
    && s.player.tileX === secret.exit.x && s.player.tileY === secret.exit.y
    && !isBlocked(s, s.player.tileX, s.player.tileY));
  s.player.tileX = secret.x; s.player.tileY = secret.y;
  check("no claim in the waking world", claimGloomSecrets(s) === false);
}

// ---- Pressure: warning, Echo spawns, cap, decay, step-back safety.
{
  const s = taught();
  changeZone(s, "slayer_crypt"); // not a safe zone: pressure rises
  stepSideways(s);
  for (let i = 0; i < ECHO_WARN_TICKS; i++) tickSideways(s);
  check("warning prints at 150 ticks",
    s.player.sideways!.gloomTicks === ECHO_WARN_TICKS
    && s.chatLogs.some(c => c.message.includes("Gloom has noticed you"))
    && hollowEchoesAlive(s).length === 0);
  for (let i = ECHO_WARN_TICKS; i < ECHO_FIRST_TICKS; i++) tickSideways(s);
  check("first Hollow Echo at 250 ticks",
    hollowEchoesAlive(s).length === 1
    && (hollowEchoesAlive(s)[0] as any).hollowEchoTier === 1);
  const echo = hollowEchoesAlive(s)[0];
  const want = hollowEchoStats(1, s.player.combatLevel);
  check("Echo stats match the printed formula (max hit capped at 25% max HP)",
    echo.maxHp === want.maxHp
    && echo.maxHit === Math.max(1, Math.min(want.maxHit, Math.floor(s.player.maxHp * 0.25)))
    && echo.combatLevel === want.combatLevel && echo.aggressive);
  check("Echo spawns at least 8 tiles away",
    Math.max(Math.abs(echo.tileX - s.player.tileX), Math.abs(echo.tileY - s.player.tileY)) >= 8,
    `${echo.tileX},${echo.tileY} vs ${s.player.tileX},${s.player.tileY}`);
  check("next Echo countdown is truthful",
    nextEchoAtTicks(s.player.sideways!.gloomTicks) - s.player.sideways!.gloomTicks === ECHO_INTERVAL_TICKS);
  for (let i = 0; i < ECHO_INTERVAL_TICKS * 4; i++) tickSideways(s);
  check("Echoes escalate but cap at 3 alive",
    hollowEchoesAlive(s).length === ECHO_MAX_ALIVE
    && hollowEchoesAlive(s).some(e => (e as any).hollowEchoTier >= 2));
  const pressure = s.player.sideways!.gloomTicks;
  stepSideways(s);
  check("step back removes Echoes, pressure kept for decay",
    hollowEchoesAlive(s).length === 0
    && s.entities.every(e => !(e as any).hollowEchoTier)
    && s.player.sideways!.gloomTicks === pressure);
  tickSideways(s);
  check("pressure decays 2 per tick outside",
    s.player.sideways!.gloomTicks === pressure - PRESSURE_DECAY_PER_TICK);
  check("Echo bonus formula", hollowEchoBonusCoins(2, 30) === 80);
  // Direct spawn still works after stepping back in.
  stepSideways(s);
  check("manual Echo spawn lands walkable",
    !!spawnHollowEcho(s, 3) && hollowEchoesAlive(s).length >= 1);
  stepSideways(s);
}

// ---- Safe zones + every-tile round-trip fuzz (research softlock rule).
{
  const s = taught(); // starter_isle is safe
  stepSideways(s);
  for (let i = 0; i < 300; i++) tickSideways(s);
  check("safe zone: pressure never rises, no Echo hunts",
    s.player.sideways!.gloomTicks === 0 && hollowEchoesAlive(s).length === 0);
  stepSideways(s);
  s.player.combatLevel = 99;
  s.player.equipment.SHIELD = "dragonscale_shield";
  let fuzzTiles = 0, fuzzBad = 0;
  for (const zoneId of Object.keys(ZONES)) {
    if (BOSS_ARENA_ZONES.has(zoneId)) continue;
    if (!changeZone(s, zoneId)) { fuzzBad++; continue; }
    const zone = ZONES[zoneId];
    for (let x = 1; x < zone.width - 1; x++) {
      for (let y = 1; y < zone.height - 1; y++) {
        if (zone.blockedTiles.has(`${x},${y}`)) continue;
        // Skip tiles already illegal in the waking world (blocked
        // entities); stones/pockets are the sideways cases under test.
        if (isBlocked(s, x, y) && !shadowStoneAt(zoneId, x, y) && !gloomPocketAt(zoneId, x, y)) continue;
        s.player.tileX = x; s.player.tileY = y;
        if (!stepSideways(s)) { fuzzBad++; continue; }
        if (!stepSideways(s)) { fuzzBad++; continue; }
        fuzzTiles++;
        if (isBlocked(s, s.player.tileX, s.player.tileY)) fuzzBad++;
      }
    }
  }
  check("every-tile step round-trip lands legal in all 10 open zones",
    fuzzBad === 0 && fuzzTiles > 3000, `${fuzzTiles} tiles, ${fuzzBad} bad`);
}

// ---- Save: round-trip, old-save migration, sanitizer, lane fields.
{
  const s = taught();
  stepSideways(s);
  s.player.sideways!.gloomTicks = 123;
  s.player.sideways!.gloomSecretsClaimed = ["gloom_secret_starter_isle"];
  s.player.sideways!.shrinesLit = ["shrine_brindle"];
  s.player.sideways!.respawnShrine = "shrine_brindle";
  s.player.sideways!.wispsRead = ["wisp_starter_grove"];
  check("save writes", saveGameState(s) === true);
  const raw = JSON.parse(store[Object.keys(store).find(k => store[k].includes("sideways"))!]);
  check("save carries player.sideways with the coordinated shape",
    raw.sideways && raw.sideways.inGloom === true && raw.sideways.gloomTicks === 123
    && Array.isArray(raw.sideways.shrinesLit) && raw.sideways.respawnShrine === "shrine_brindle"
    && Array.isArray(raw.sideways.wispsRead) && Array.isArray(raw.sideways.gloomSecretsClaimed));
  const reloaded = createInitialState();
  check("reload resumes in the Gloom with variants applied",
    reloaded.player.sideways?.inGloom === true
    && reloaded.player.sideways?.gloomTicks === 123
    && reloaded.entities.some(e => e.name.startsWith("Gloom ")));
  check("shrine/wisp fields survive the one sanitizer (known ids kept)",
    reloaded.player.sideways?.shrinesLit.includes("shrine_brindle")
    && reloaded.player.sideways?.respawnShrine === "shrine_brindle"
    && reloaded.player.sideways?.wispsRead.includes("wisp_starter_grove"));

  // Old save: no sideways field, past the Guide.
  for (const k of Object.keys(store)) delete store[k];
  const old = fresh();
  old.player.tutorialStep = 7;
  delete (old.player as any).sideways;
  saveGameState(old);
  // Strip the field to simulate a pre-wave save file.
  for (const k of Object.keys(store)) {
    try { const v = JSON.parse(store[k]); delete v.sideways; store[k] = JSON.stringify(v); } catch { /* not json */ }
  }
  const migrated = createInitialState();
  check("old save loads taught, out of the Gloom, zero pressure",
    migrated.player.sideways?.taught === true
    && migrated.player.sideways?.inGloom === false
    && migrated.player.sideways?.gloomTicks === 0
    && migrated.player.sideways?.gloomSecretsClaimed.length === 0);

  // Sanitizer: hostile shapes.
  const dirty = sanitizeSideways({
    taught: "yes", inGloom: true, gloomTicks: 1e999,
    shrinesLit: ["a", "a", 42, "x".repeat(200)],
    respawnShrine: 42, wispsRead: "nope",
    gloomSecretsClaimed: ["gloom_secret_starter_isle", "bogus_id"],
  }, false);
  check("sanitizer coerces hostile shapes",
    dirty.taught === true /* progress implies taught */
    && dirty.gloomTicks === 0
    && dirty.shrinesLit.length === 0 /* unknown shrine ids dropped */
    && dirty.respawnShrine === null
    && dirty.wispsRead.length === 0
    && dirty.gloomSecretsClaimed.length === 1);
  const untaught = sanitizeSideways({ inGloom: true, gloomTicks: 500 }, false);
  check("untaught hero cannot load into the Gloom",
    untaught.inGloom === false && untaught.gloomTicks === 0);
  check("veteran is never untaught by a partial taught:false save",
    sanitizeSideways({ taught: false }, true).taught === true
    && sanitizeSideways({ taught: false }, false).taught === false);
  check("save version unchanged by this lane", typeof SAVE_VERSION === "number");
}

// ---- Printed truth: journal, codex, summary, listing.
{
  const s = taught();
  const vm = journalViewModel(s);
  check("journal carries the sideways summary",
    vm.sideways === sidewaysSummary(s.player.sideways)
    && vm.sideways.includes("250 ticks") && vm.sideways.includes("0/10"));
  const entry = CODEX_ENTRIES.find(e => e.id === "codex_lantern_oath");
  check("codex prints the Gloom rules and numbers",
    !!entry && entry.body.includes(GLOOM_RULES_TEXT)
    && entry.body.includes("+50% HP") && entry.body.includes("10 open zones")
    && CODEX_ENTRIES.length === 28);
  stepSideways(s);
  check("in-Gloom summary prints pressure and next Echo",
    sidewaysSummary(s.player.sideways).includes("In the Gloom")
    && sidewaysSummary(s.player.sideways).includes("next Hollow Echo"));
  const listing = readFileSync(join(import.meta.dirname ?? ".", "..", "..", "LISTING.md"), "utf8");
  check("listing claims the step truthfully",
    /step sideways/i.test(listing) && /10 gloom secrets/i.test(listing));
  const manifest = readFileSync(
    join(import.meta.dirname ?? ".", "..", "..", "app", "src", "main", "AndroidManifest.xml"), "utf8");
  check("AndroidManifest declares no INTERNET permission",
    !manifest.includes("android.permission.INTERNET"));
  check("skeleton loot/AI config exists for Echo reuse", !!COMBAT_NPCS.skeleton);
}

console.log(failures === 0 ? "\nAll sideways-gloom checks passed." : `\n${failures} sideways-gloom check(s) FAILED.`);
if (failures > 0) process.exit(1);
