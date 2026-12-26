// Lantern Shrines (Step Sideways Lane B): roster validity against the
// real zones, discover/relight, rest, shrine-to-shrine travel with its
// blockers, wake-after-death choice, and the shared add-only
// player.sideways save field. Synthetic heroes only; localStorage is
// an in-memory mock. Run: npm run test:sideways-shrines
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
  createInitialState, saveGameState, changeZone, findPath, isBlocked,
  spawnEntities, teachLantern, toggleLantern, handlePlayerDeath,
  relightShrine, restAtShrine, travelToShrine, setRespawnShrine,
  shrineBlocker, sanitizeSideways, npcAttackPlayer, stepSideways,
  spawnHollowEcho, hollowEchoesAlive, SAVE_VERSION, type GameState,
} from "../src/engine";
import {
  LANTERN_SHRINES, SHRINE_RADIUS, SHRINE_RULES, shrineById, shrineInZone,
  isShrineLit, wakeShrine, shrineSummary, shrineLightSource,
} from "../src/shrines";
import { isTileLit } from "../src/lantern";
import { ZONES, getZone } from "../src/data/zones";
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
/** Put the hero in a zone beside its shrine, bypassing entry gates. */
function atShrine(s: GameState, shrineId: string) {
  const shrine = shrineById(shrineId)!;
  s.zoneId = shrine.zoneId;
  s.zone = getZone(shrine.zoneId);
  s.entities = spawnEntities(s.zone);
  s.player.tileX = shrine.arriveX;
  s.player.tileY = shrine.arriveY;
  s.combatTargetId = null;
  s.dangerTiles = [];
  s.path = [];
  return shrine;
}
function taughtHero() {
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  s.player.tutorialStep = 7;
  return s;
}

// ---- Roster: one shrine per zone except the expedition arenas.
{
  const excluded = ["ember_caves", "chambers_of_the_deep", "theatre_of_thorns"];
  check("13 shrines, one per non-expedition zone",
    LANTERN_SHRINES.length === 13
    && Object.keys(ZONES).length === 16
    && excluded.every(z => !shrineInZone(z))
    && Object.keys(ZONES).filter(z => !excluded.includes(z))
      .every(z => !!shrineInZone(z)));
  check("shrine ids and zones are unique",
    new Set(LANTERN_SHRINES.map(s => s.id)).size === LANTERN_SHRINES.length
    && new Set(LANTERN_SHRINES.map(s => s.zoneId)).size === LANTERN_SHRINES.length);
  for (const shrine of LANTERN_SHRINES) {
    const zone = getZone(shrine.zoneId);
    const s = fresh();
    s.zoneId = zone.id; s.zone = zone; s.entities = spawnEntities(zone);
    s.player.tileX = zone.spawnTileX; s.player.tileY = zone.spawnTileY;
    const entityTiles = new Set(zone.entities.map(e => `${e.tileX},${e.tileY}`));
    const propTiles = new Set((zone.props ?? []).map(p => `${p.tileX},${p.tileY}`));
    const inBuilding = (x: number, y: number) => (zone.buildings ?? [])
      .some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    check(`${shrine.id}: shrine + arrival tiles are legal`,
      shrine.x > 0 && shrine.y > 0 && shrine.x < zone.width - 1 && shrine.y < zone.height - 1
      && Math.max(Math.abs(shrine.arriveX - shrine.x), Math.abs(shrine.arriveY - shrine.y)) === 1
      && !entityTiles.has(`${shrine.x},${shrine.y}`)
      && !entityTiles.has(`${shrine.arriveX},${shrine.arriveY}`)
      && !propTiles.has(`${shrine.arriveX},${shrine.arriveY}`)
      && !inBuilding(shrine.x, shrine.y) && !inBuilding(shrine.arriveX, shrine.arriveY)
      // Starter Isle reuses the authored lantern_shrine prop tile.
      && (shrine.zoneId === "starter_isle"
        ? propTiles.has(`${shrine.x},${shrine.y}`)
        : !propTiles.has(`${shrine.x},${shrine.y}`)));
    check(`${shrine.id}: shrine entity spawns, blocks, and arrival is reachable`,
      s.entities.some(e => e.id === shrine.id && e.type === "lantern_shrine" && e.isBlocked)
      && isBlocked(s, shrine.x, shrine.y)
      && !isBlocked(s, shrine.arriveX, shrine.arriveY)
      && (findPath(s, zone.spawnTileX, zone.spawnTileY, shrine.arriveX, shrine.arriveY).length > 0
        || (zone.spawnTileX === shrine.arriveX && zone.spawnTileY === shrine.arriveY)));
    check(`${shrine.id}: name, zone name and lore print`,
      shrine.name.length > 5 && shrine.zoneName === zone.name && shrine.lore.length > 20);
  }
}

// ---- Discover + relight with the lantern.
{
  const s = fresh();
  check("fresh hero has default sideways state",
    s.player.sideways?.taught === false
    && (s.player.sideways?.inGloom as boolean) === false
    && s.player.sideways?.gloomTicks === 0
    && s.player.sideways?.shrinesLit.length === 0
    && s.player.sideways?.respawnShrine === null
    && s.player.sideways?.wispsRead.length === 0
    && s.player.sideways?.gloomSecretsClaimed.length === 0);
  atShrine(s, "shrine_starter_isle");
  check("relight before the Guide lesson is refused",
    relightShrine(s, "shrine_starter_isle") === false
    && !isShrineLit(s.player.sideways, "shrine_starter_isle"));
  talkTutorialNpc(s, "npc_guide");
  check("Guide lesson teaches sideways and prints the shrine count",
    s.player.sideways?.taught === true
    && s.chatLogs.some(c => c.message.includes(`${LANTERN_SHRINES.length} across Eldmere`)));
  toggleLantern(s); // douse
  check("a doused lantern kindles no shrine",
    relightShrine(s, "shrine_starter_isle") === false);
  toggleLantern(s); // relight carried
  s.player.tileX = 9; s.player.tileY = 12; // far from the shrine
  check("relight from across the zone is refused",
    relightShrine(s, "shrine_starter_isle") === false);
  atShrine(s, "shrine_starter_isle");
  check("relight beside the shrine with a lit lantern",
    relightShrine(s, "shrine_starter_isle") === true
    && isShrineLit(s.player.sideways, "shrine_starter_isle")
    && s.player.sideways?.respawnShrine === "shrine_starter_isle"
    && s.chatLogs.some(c => c.message.includes(`1/${LANTERN_SHRINES.length} shrines lit`))
    && s.chatLogs.some(c => c.message.includes(shrineById("shrine_starter_isle")!.lore)));
  check("relighting a lit shrine is a no-op",
    relightShrine(s, "shrine_starter_isle") === false
    && s.player.sideways?.shrinesLit.length === 1);
  check("unknown shrine id is refused", relightShrine(s, "shrine_nope") === false);
  // A lit shrine lights its radius in a dark zone.
  const crypt = shrineById("shrine_skeleton_crypt")!;
  s.player.sideways!.shrinesLit.push(crypt.id);
  check("lit shrine lights SHRINE_RADIUS tiles in the dark",
    isTileLit(s.player.lantern, "skeleton_crypt", 0, 0,
      crypt.x + SHRINE_RADIUS, crypt.y, shrineLightSource(s.player.sideways, "skeleton_crypt"))
    && !isTileLit(undefined, "skeleton_crypt", 0, 0,
      crypt.x + SHRINE_RADIUS + 2, crypt.y, shrineLightSource(s.player.sideways, "skeleton_crypt")));
}

// ---- Rest: refill printed, creatures reset, blockers honoured.
{
  const s = taughtHero();
  atShrine(s, "shrine_grimjaw");
  check("rest at an unlit shrine is refused", restAtShrine(s, "shrine_grimjaw") === false);
  relightShrine(s, "shrine_grimjaw");
  s.player.hp = 3; s.player.prayer = 0; s.player.specEnergy = 10; s.player.runEnergy = 5;
  const boss = s.entities.find(e => e.isBoss)!;
  boss.currentHp = 1;
  const hpBefore = s.player.hp;
  check("rest refills every existing resource; bosses never reset",
    restAtShrine(s, "shrine_grimjaw") === true
    && s.player.hp === s.player.maxHp && s.player.prayer === s.player.maxPrayer
    && s.player.specEnergy === 100 && s.player.runEnergy === 100
    && s.entities.find(e => e.isBoss)!.currentHp === 1
    && s.chatLogs.some(c => c.message.includes(`+${s.player.maxHp - hpBefore} Hitpoints`))
    && s.player.sideways?.respawnShrine === "shrine_grimjaw");

  const mob = s.entities.find(e => e.isCombatNpc && !e.isBoss);
  if (mob) {
    s.combatTargetId = mob.id;
    check("rest blocked in combat", restAtShrine(s, "shrine_grimjaw") === false
      && (shrineBlocker(s) ?? "").includes("combat"));
    s.combatTargetId = null;
  }
  const bossNow = s.entities.find(e => e.isBoss)!;
  bossNow.tileX = s.player.tileX + 3; bossNow.tileY = s.player.tileY;
  check("rest blocked with a boss nearby", restAtShrine(s, "shrine_grimjaw") === false
    && (shrineBlocker(s) ?? "").includes("boss"));
  bossNow.tileX = bossNow.spawnTileX; bossNow.tileY = bossNow.spawnTileY;
  s.dangerTiles = [{ id: "d1", x: 1, y: 1, explodeTick: 99, damage: 1, label: "x", sourceNpcName: "y" }];
  check("rest blocked while boss danger tiles are pending",
    restAtShrine(s, "shrine_grimjaw") === false);
  s.dangerTiles = [];
  s.player.sideways!.inGloom = true;
  s.player.sideways!.gloomTicks = 80;
  check("rest at a lit shrine steps you out of the Gloom",
    restAtShrine(s, "shrine_grimjaw") === true
    && (s.player.sideways?.inGloom as boolean) === false && s.player.sideways?.gloomTicks === 0
    && s.chatLogs.some(c => c.message.includes("steps you out of the Gloom")));
  s.lastPlayerDamageTick = s.tick;
  check("rest/travel locked for 5 ticks after taking damage",
    restAtShrine(s, "shrine_grimjaw") === false
    && (shrineBlocker(s) ?? "").includes("just hit"));
  s.lastPlayerDamageTick = s.tick - 5;
  s.player.raidState = { active: true, currentRoom: 1, raidPoints: 0, bossHp: 1, bossMaxHp: 1, ulmPhase: 1, ulmLeftHandHp: 1, ulmRightHandHp: 1, deaths: 0, completed: false };
  check("rest blocked during an active expedition",
    restAtShrine(s, "shrine_grimjaw") === false);
  s.player.raidState = null;
  const aggro = s.entities.find(e => e.isCombatNpc && e.aggressive && !e.isBoss);
  if (aggro) {
    aggro.tileX = s.player.tileX + 1; aggro.tileY = s.player.tileY;
    check("rest blocked while a creature hunts you",
      restAtShrine(s, "shrine_grimjaw") === false);
  }
}

// ---- Integrated rest/death pressure rule (one rule, printed).
{
  const s = taughtHero();
  atShrine(s, "shrine_brindle");
  relightShrine(s, "shrine_brindle");
  check("step sideways beside a lit shrine", stepSideways(s) === true
    && s.player.sideways?.inGloom === true);
  s.player.sideways!.gloomTicks = 300;
  spawnHollowEcho(s, 1);
  // Keep the hunt from tripping the printed aggro blocker: this check
  // pins rest's Gloom exit, not the blocker (pinned above).
  for (const e of s.entities) { e.aggressive = false; e.aggroRange = 0; }
  s.combatTargetId = null; s.dangerTiles = [];
  check("rest in the Gloom exits it, resets pressure, removes Echoes",
    hollowEchoesAlive(s).length === 1
    && restAtShrine(s, "shrine_brindle") === true
    && s.player.sideways?.inGloom === false
    && s.player.sideways?.gloomTicks === 0
    && hollowEchoesAlive(s).length === 0
    && !s.entities.some(e => e.name.startsWith("Gloom ")));
  // Death: same printed rule — wake in the waking world, pressure 0.
  stepSideways(s);
  s.player.sideways!.gloomTicks = 240;
  s.player.tutorialStep = 7;
  handlePlayerDeath(s);
  check("death exits the Gloom and resets pressure to 0",
    s.player.sideways?.inGloom === false && s.player.sideways?.gloomTicks === 0
    && SHRINE_RULES.includes("dying also resets Gloom pressure to 0"));
}

// ---- Fast travel: shrine to shrine, blockers and gates.
{
  const s = taughtHero();
  atShrine(s, "shrine_brindle");
  check("travel from an unlit shrine is refused",
    travelToShrine(s, "shrine_starter_isle") === false);
  relightShrine(s, "shrine_brindle");
  check("travel to an unlit shrine is refused",
    travelToShrine(s, "shrine_starter_isle") === false);
  check("travel to the shrine you stand at is refused",
    travelToShrine(s, "shrine_brindle") === false);
  s.player.sideways!.shrinesLit.push("shrine_starter_isle", "shrine_deep_emberwilds", "shrine_dragon_crypt");
  s.player.tileX = 20; s.player.tileY = 25; // away from the shrine
  check("travel must start beside a shrine",
    travelToShrine(s, "shrine_starter_isle") === false);
  atShrine(s, "shrine_brindle");
  s.player.sideways!.inGloom = true;
  check("travel blocked in the Gloom", travelToShrine(s, "shrine_starter_isle") === false);
  s.player.sideways!.inGloom = false;
  const starter = shrineById("shrine_starter_isle")!;
  check("travel lands on the destination arrival tile",
    travelToShrine(s, "shrine_starter_isle") === true
    && s.zoneId === "starter_isle"
    && s.player.tileX === starter.arriveX && s.player.tileY === starter.arriveY);
  const rat = s.entities.find(e => e.type === "giant_rat")!;
  const hpAtArrival = s.player.hp;
  npcAttackPlayer(s, rat);
  check("5-tick spawn protection after shrine travel",
    s.player.hp === hpAtArrival && (s.shrineProtectionUntilTick ?? 0) === s.tick + 5);
  // Deep Emberwilds: travel in is fine, travel out is warded.
  atShrine(s, "shrine_brindle");
  check("travel into the Deep Emberwilds shrine works",
    travelToShrine(s, "shrine_deep_emberwilds") === true && s.zoneId === "deep_emberwilds");
  check("Deep Emberwilds wards block travel out",
    travelToShrine(s, "shrine_brindle") === false
    && s.chatLogs.some(c => c.message.includes("wards jam shrine travel")));
  // Zone gates still apply: dragon crypt needs a dragon shield.
  atShrine(s, "shrine_brindle");
  s.player.inventory = new Array(28).fill(null);
  s.player.equipment = {};
  check("travel respects the dragon-shield gate",
    travelToShrine(s, "shrine_dragon_crypt") === false && s.zoneId === "brindle_mainland");
  s.player.inventory[0] = { itemId: "anti_dragon_shield", amount: 1 };
  check("travel with the shield passes the gate",
    travelToShrine(s, "shrine_dragon_crypt") === true && s.zoneId === "dragon_crypt");
  // Tutorial ferry rule: no shrine shortcut off Starter Isle early.
  const t = fresh();
  talkTutorialNpc(t, "npc_guide"); // step 1, lantern taught
  atShrine(t, "shrine_starter_isle");
  relightShrine(t, "shrine_starter_isle");
  t.player.sideways!.shrinesLit.push("shrine_brindle");
  check("shrine travel cannot skip the Starter Isle ferry rule",
    travelToShrine(t, "shrine_brindle") === false && t.zoneId === "starter_isle");
}

// ---- Wake choice and death respawn.
{
  const s = taughtHero();
  check("wake choice refuses an unlit shrine",
    setRespawnShrine(s, "shrine_grimjaw") === false
    && s.player.sideways?.respawnShrine === null);
  s.player.sideways!.shrinesLit.push("shrine_grimjaw", "shrine_brindle");
  check("wake choice accepts a lit shrine, then Brindle",
    setRespawnShrine(s, "shrine_grimjaw") === true
    && wakeShrine(s.player.sideways)?.id === "shrine_grimjaw"
    && setRespawnShrine(s, null) === true
    && wakeShrine(s.player.sideways) === null
    && s.player.sideways!.shrinesLit.length === 2);

  // Death wakes at the chosen shrine, full HP, out of the Gloom.
  setRespawnShrine(s, "shrine_grimjaw");
  atShrine(s, "shrine_brindle");
  s.player.hp = 0;
  s.player.sideways!.inGloom = true;
  s.player.sideways!.gloomTicks = 50;
  handlePlayerDeath(s);
  const grim = shrineById("shrine_grimjaw")!;
  check("death wakes at the chosen lit shrine",
    s.zoneId === "grimjaw_lair"
    && s.player.tileX === grim.arriveX && s.player.tileY === grim.arriveY
    && s.player.hp === s.player.maxHp
    && (s.player.sideways?.inGloom as boolean) === false && s.player.sideways?.gloomTicks === 0
    && s.chatLogs.some(c => c.message.includes(`wake at the ${grim.name}`)));
  // Death with Brindle chosen wakes in Brindle Plaza.
  setRespawnShrine(s, null);
  s.player.hp = 0;
  handlePlayerDeath(s);
  check("death with Brindle chosen wakes in Brindle Plaza",
    s.zoneId === "brindle_mainland"
    && s.player.tileX === s.zone.spawnTileX && s.player.tileY === s.zone.spawnTileY);
  // A wake shrine behind a gate the hero no longer passes falls back.
  s.player.sideways!.shrinesLit.push("shrine_dragon_crypt");
  setRespawnShrine(s, "shrine_dragon_crypt");
  s.player.inventory = new Array(28).fill(null);
  s.player.equipment = {};
  s.player.hp = 0;
  handlePlayerDeath(s);
  check("gated wake shrine falls back to Brindle, never strands the hero",
    s.zoneId === "brindle_mainland" && s.player.hp === s.player.maxHp);
  // Tutorial death still wakes with the Guide.
  const t = fresh();
  talkTutorialNpc(t, "npc_guide");
  atShrine(t, "shrine_starter_isle");
  relightShrine(t, "shrine_starter_isle");
  t.player.hp = 0;
  handlePlayerDeath(t);
  check("tutorial death wakes with the Guide, not the shrine",
    t.zoneId === "starter_isle"
    && t.player.tileX === t.zone.spawnTileX && t.player.tileY === t.zone.spawnTileY);
}

// ---- Save: old saves, round-trip, tolerant sanitizer.
{
  check("garbage sideways field sanitizes to fallback",
    sanitizeSideways("junk", true).taught === true
    && sanitizeSideways(null, false).shrinesLit.length === 0
    && sanitizeSideways(null, false).respawnShrine === null);
  const dirty = sanitizeSideways({
    taught: false, inGloom: true, gloomTicks: 9e9,
    shrinesLit: ["shrine_brindle", "shrine_brindle", "shrine_nope", 42],
    respawnShrine: "shrine_grimjaw", // unlit -> Brindle
    wispsRead: ["wisp_starter_grove", "wisp_starter_grove", "wisp_nope"],
    gloomSecretsClaimed: ["gloom_secret_starter_isle", "gloom_nope"],
    laneAFutureField: { kept: true },
    ["__proto__"]: { polluted: true },
  }, false);
  check("sanitizer dedupes, drops unknown shrines, clamps ticks",
    dirty.shrinesLit.length === 1 && dirty.gloomTicks === 1_000_000
    && dirty.respawnShrine === null && dirty.taught === true);
  check("known sibling ids kept, unknown ids dropped, future keys survive",
    dirty.wispsRead.join() === "wisp_starter_grove"
    && dirty.gloomSecretsClaimed.join() === "gloom_secret_starter_isle"
    && (dirty.laneAFutureField as any)?.kept === true
    && ({} as any).polluted === undefined);

  for (const k of Object.keys(store)) delete store[k];
  store["dungeon_quest_player_save"] = JSON.stringify({
    saveVersion: SAVE_VERSION, name: "Old Hero", zoneId: "brindle_mainland",
    tileX: 20, tileY: 21, tutorialStep: 7,
    inventory: [{ itemId: "coins", amount: 10 }], equipment: {}, bank: {},
  });
  const s = createInitialState();
  check("old save with no sideways field loads with defaults",
    s.player.sideways?.taught === true
    && s.player.sideways?.shrinesLit.length === 0
    && s.player.sideways?.respawnShrine === null);
  s.player.sideways = {
    taught: true, inGloom: false, gloomTicks: 12,
    shrinesLit: ["shrine_brindle", "shrine_grimjaw"],
    respawnShrine: "shrine_grimjaw",
    wispsRead: ["wisp_starter_grove"], wispsHealed: ["wisp_starter_grove"], gloomSecretsClaimed: ["gloom_secret_starter_isle"],
  };
  check("save writes", saveGameState(s) === true);
  const raw = JSON.parse(store["dungeon_quest_player_save"]);
  check("save carries exactly the sideways shape",
    raw.sideways.shrinesLit.length === 2 && raw.sideways.respawnShrine === "shrine_grimjaw"
    && raw.sideways.wispsRead[0] === "wisp_starter_grove" && raw.sideways.gloomSecretsClaimed[0] === "gloom_secret_starter_isle");
  const reloaded = createInitialState();
  check("sideways state round-trips the save",
    reloaded.player.sideways?.shrinesLit.length === 2
    && reloaded.player.sideways?.respawnShrine === "shrine_grimjaw"
    && reloaded.player.sideways?.gloomTicks === 12);
}

// ---- Journal/codex/summary print the truth.
{
  const s = taughtHero();
  s.player.sideways!.shrinesLit.push("shrine_brindle");
  s.player.sideways!.respawnShrine = "shrine_brindle";
  const vm = journalViewModel(s);
  check("journal lists every shrine lit/unlit with the wake choice",
    vm.shrines.total === LANTERN_SHRINES.length
    && vm.shrines.litCount === 1
    && vm.shrines.list.length === LANTERN_SHRINES.length
    && vm.shrines.list.filter(r => r.lit).length === 1
    && vm.shrines.list.some(r => r.wake)
    && vm.shrines.summary === shrineSummary(s.player.sideways)
    && vm.shrines.summary.includes(`1/${LANTERN_SHRINES.length}`));
  const entry = CODEX_ENTRIES.find(e => e.id === "codex_lantern_oath");
  check("codex prints the shrine count and blockers",
    !!entry && entry.body.includes("Thirteen lantern shrines")
    && entry.body.includes("blocked in the Gloom"));
  check("printed rules name count, exclusions and blockers",
    SHRINE_RULES.includes(`${LANTERN_SHRINES.length} shrines`)
    && SHRINE_RULES.includes("Ember Caves")
    && SHRINE_RULES.includes("Deep Emberwilds")
    && SHRINE_RULES.includes("Brindle Plaza"));
  check("changeZone still gates the expedition arenas (no shrine needed)",
    changeZone(s, "ember_caves") === false || (s.player.combatLevel ?? 0) >= 20);
}

// ---- Offline promise and version stay put.
{
  const manifest = readFileSync(
    join(import.meta.dirname ?? ".", "..", "..", "app", "src", "main", "AndroidManifest.xml"), "utf8");
  check("AndroidManifest declares no INTERNET permission",
    !manifest.includes("android.permission.INTERNET"));
  const pkg = JSON.parse(readFileSync(
    join(import.meta.dirname ?? ".", "..", "package.json"), "utf8"));
  check("no version bump", pkg.version === "1.1.0", pkg.version);
}

console.log(failures === 0 ? "\nAll sideways-shrine checks passed." : `\n${failures} sideways-shrine check(s) FAILED.`);
if (failures > 0) process.exit(1);
