// Lantern Oath core mechanic: carried light, dark areas, placed
// lanterns, gloom-gate hidden paths, secrets, and save sanitizing.
// Synthetic heroes only; localStorage is an in-memory mock.
// Run: npm run test:lantern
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
  teachLantern, toggleLantern, placeLantern, retrieveLantern,
  claimLanternSecrets, sanitizeLantern, SAVE_VERSION,
} from "../src/engine";
import {
  CARRIED_RADIUS, PLACED_RADIUS, MAX_PLACED, DARK_AREAS, LANTERN_SECRETS,
  darkAreaAt, isTileLit, lightLevelAt, gloomGateAt, lanternSummary,
} from "../src/lantern";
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

// ---- Tutorial teaches early, once.
{
  const s = fresh();
  check("fresh hero starts untaught and unlit",
    !s.player.lantern?.taught && !s.player.lantern?.lit);
  check("toggle before the lesson is refused with a hint",
    toggleLantern(s) === false && s.chatLogs.some(c => c.message.includes("Starter Isle Guide")));
  talkTutorialNpc(s, "npc_guide");
  check("Guide talk kindles the lantern and advances the tutorial",
    s.player.lantern?.taught === true && s.player.lantern?.lit === true
    && s.player.tutorialStep === 1);
  check("lesson unlocks the Lantern Oath codex entry",
    s.player.codexUnlocked.includes("codex_lantern_oath"));
  check("teaching is idempotent", teachLantern(s) === false);
  check("toggle douses and relights",
    toggleLantern(s) === true && !s.player.lantern?.lit
    && toggleLantern(s) === true && !!s.player.lantern?.lit);
}

// ---- Carried radius and dark areas.
{
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  // Stand south of the gloom grove; grove tiles within radius are lit.
  s.player.tileX = 3; s.player.tileY = 7;
  check("grove tile at carried radius edge is lit",
    isTileLit(s.player.lantern, "starter_isle", 3, 7, 3, 7 - CARRIED_RADIUS));
  check("grove tile beyond carried radius is dark",
    !isTileLit(s.player.lantern, "starter_isle", 3, 7, 2, 2));
  check("light fades past the radius instead of cutting off",
    lightLevelAt(s.player.lantern, "starter_isle", 3, 7, 3, 2) > 0
    && lightLevelAt(s.player.lantern, "starter_isle", 3, 7, 3, 2) < 1);
  check("non-dark tiles are always lit",
    isTileLit(s.player.lantern, "brindle_mainland", 20, 20, 0, 0));
  toggleLantern(s);
  check("doused lantern lights nothing in the dark",
    !isTileLit(s.player.lantern, "starter_isle", 3, 7, 3, 6));
  check("dark areas are the grove plus three crypts",
    DARK_AREAS.length === 4
    && !!darkAreaAt("skeleton_crypt", 12, 12)
    && !!darkAreaAt("slayer_crypt", 13, 14)
    && !!darkAreaAt("sunken_crypts", 12, 12)
    && !darkAreaAt("theatre_of_thorns", 12, 12));
}

// ---- Gloom gate: carried light alone does not open it; placed does.
{
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  const secret = LANTERN_SECRETS[0];
  check("gate tile is blocked before reveal",
    isBlocked(s, secret.gateTiles[0].x, secret.gateTiles[0].y)
    && gloomGateAt(s.player.lantern, s.zoneId, secret.gateTiles[0].x, secret.gateTiles[0].y)?.id === secret.id);
  check("no path into the sealed alcove",
    findPath(s, s.player.tileX, s.player.tileY, secret.x, secret.y).length === 0);
  // Stand beside the gate with carried light only: still sealed.
  s.player.tileX = 5; s.player.tileY = 3;
  check("carried light beside the gate does not reveal the path",
    isBlocked(s, 4, 3) && !s.player.lantern!.revealed.includes(secret.id));
  check("placing a lantern beside the gate reveals the path",
    placeLantern(s) === true && s.player.lantern!.revealed.includes(secret.id)
    && !isBlocked(s, 4, 3));
  check("path into the alcove exists after reveal",
    findPath(s, 5, 3, secret.x, secret.y).length > 0);
  check("placed lantern lights its own radius while carried is doused", (() => {
    toggleLantern(s);
    const lit = isTileLit(s.player.lantern, "starter_isle", 9, 12, 5 + PLACED_RADIUS, 3);
    toggleLantern(s);
    return lit;
  })());
  check("picking the lantern back up keeps the path open",
    retrieveLantern(s) === true && s.player.lantern!.placed.length === 0
    && !isBlocked(s, 4, 3));
  // Claim once.
  const coinsBefore = countItem(s.player, "coins");
  const xpBefore = s.player.skills["oathkeeping"]?.xp ?? 0;
  s.player.tileX = secret.x; s.player.tileY = secret.y;
  check("stepping on the secret claims coins and Oathkeeping XP",
    claimLanternSecrets(s) === true
    && countItem(s.player, "coins") === coinsBefore + secret.coins
    && (s.player.skills["oathkeeping"]?.xp ?? 0) > xpBefore);
  check("secret claims only once", claimLanternSecrets(s) === false
    && countItem(s.player, "coins") === coinsBefore + secret.coins);
}

// ---- Placement limits and retrieval rules.
{
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  s.player.tileX = 9; s.player.tileY = 12;
  check("place on hero tile", placeLantern(s) === true);
  check("duplicate placement on same tile refused", placeLantern(s) === false);
  s.player.tileX = 10; placeLantern(s);
  s.player.tileX = 11; placeLantern(s);
  s.player.tileX = 12;
  check(`placement capped at ${MAX_PLACED}`,
    s.player.lantern!.placed.length === MAX_PLACED && placeLantern(s) === false);
  s.player.tileX = 18; s.player.tileY = 18;
  check("retrieve from far away refused", retrieveLantern(s) === false);
  s.player.tileX = 13; s.player.tileY = 12;
  check("retrieve within 2 tiles takes the nearest",
    retrieveLantern(s) === true
    && !s.player.lantern!.placed.some(p => p.x === 11));
}

// ---- Full bag leaves a secret unclaimed.
{
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  const secret = LANTERN_SECRETS[0];
  s.player.lantern!.revealed.push(secret.id);
  s.player.inventory = s.player.inventory.map(() => ({ itemId: "logs", amount: 1 }));
  s.player.tileX = secret.x; s.player.tileY = secret.y;
  check("full bag does not consume the secret",
    claimLanternSecrets(s) === false && !s.player.lantern!.claimed.includes(secret.id));
  s.player.inventory[0] = null;
  check("secret claims once room is made",
    claimLanternSecrets(s) === true && s.player.lantern!.claimed.includes(secret.id));
}

// ---- Secret data validity against the real zones.
for (const secret of LANTERN_SECRETS) {
  const zone = getZone(secret.zoneId);
  const occupied = new Set([
    ...zone.entities.map(e => `${e.tileX},${e.tileY}`),
    ...(zone.props ?? []).map(p => `${p.tileX},${p.tileY}`),
  ]);
  check(`${secret.id}: secret tile inside zone, unblocked, unoccupied`,
    secret.x > 0 && secret.y > 0 && secret.x < zone.width - 1 && secret.y < zone.height - 1
    && !zone.blockedTiles.has(`${secret.x},${secret.y}`)
    && !occupied.has(`${secret.x},${secret.y}`));
  check(`${secret.id}: gate tiles inside zone, not already blocked/occupied`,
    secret.gateTiles.every(g =>
      g.x >= 0 && g.y >= 0 && g.x < zone.width && g.y < zone.height
      && !zone.blockedTiles.has(`${g.x},${g.y}`)
      && !occupied.has(`${g.x},${g.y}`)));
  check(`${secret.id}: secret and gates sit in a dark area`,
    !!darkAreaAt(secret.zoneId, secret.x, secret.y)
    && secret.gateTiles.every(g => !!darkAreaAt(secret.zoneId, g.x, g.y)));
  // Some walkable non-gate tile within placed radius of a gate, so a
  // player can always stand somewhere legal to reveal the path.
  const gateKeys = new Set(secret.gateTiles.map(g => `${g.x},${g.y}`));
  let standable = false;
  for (let x = 0; x < zone.width && !standable; x++) {
    for (let y = 0; y < zone.height; y++) {
      if (zone.blockedTiles.has(`${x},${y}`) || gateKeys.has(`${x},${y}`)) continue;
      if (secret.gateTiles.some(g =>
        Math.max(Math.abs(x - g.x), Math.abs(y - g.y)) <= PLACED_RADIUS)) {
        standable = true; break;
      }
    }
  }
  check(`${secret.id}: a legal placement tile can reveal it`, standable);
  check(`${secret.id}: reward is positive and printed lore exists`,
    secret.coins > 0 && secret.xp > 0 && secret.lore.length > 20);
}

// ---- Save sanitizing and old-save defaults.
{
  check("garbage lantern field sanitizes to fallback",
    sanitizeLantern("junk", true).taught === true
    && sanitizeLantern(null, false).taught === false
    && sanitizeLantern(null, false).lit === false);
  const dirty = sanitizeLantern({
    taught: false, lit: true,
    placed: [
      { zoneId: "skeleton_crypt", x: 5, y: 5 },
      { zoneId: "skeleton_crypt", x: 5, y: 5 },
      { zoneId: "no_such_zone", x: 1, y: 1 },
      { zoneId: "slayer_crypt", x: 999, y: -3 },
      { zoneId: "brindle_mainland", x: 20, y: 20 },
      { zoneId: "brindle_mainland", x: 21, y: 20 },
      { zoneId: "brindle_mainland", x: 22, y: 20 },
    ],
    revealed: ["secret_crypt_niche", "bogus_id", "secret_crypt_niche"],
    claimed: ["secret_slayer_alcove", 42],
  }, false);
  check("placed lanterns dedupe, drop unknown zones, clamp and cap",
    dirty.placed.length === MAX_PLACED
    && dirty.placed.every(p => p.zoneId in ZONES));
  check("unknown secret ids dropped, claimed implies revealed",
    dirty.revealed.includes("secret_crypt_niche")
    && dirty.revealed.includes("secret_slayer_alcove")
    && !dirty.revealed.includes("bogus_id"));
  check("recorded progress implies taught even if flag says false",
    dirty.taught === true && dirty.lit === true);

  // Old save with no lantern field, hero already on the mainland.
  for (const k of Object.keys(store)) delete store[k];
  store["dungeon_quest_player_save"] = JSON.stringify({
    saveVersion: SAVE_VERSION, name: "Old Hero", zoneId: "brindle_mainland",
    tileX: 20, tileY: 21, tutorialStep: 7,
    inventory: [{ itemId: "coins", amount: 10 }], equipment: {}, bank: {},
  });
  const s = createInitialState();
  check("old mainland save loads taught and lit",
    s.player.lantern?.taught === true && s.player.lantern?.lit === true);

  // Round-trip placed/revealed/claimed through a real save.
  s.player.lantern = {
    taught: true, lit: false,
    placed: [{ zoneId: "skeleton_crypt", x: 5, y: 5 }],
    revealed: ["secret_crypt_niche"], claimed: [],
  };
  check("save writes", saveGameState(s) === true);
  const reloaded = createInitialState();
  check("lantern state round-trips the save",
    reloaded.player.lantern?.lit === false
    && reloaded.player.lantern?.placed.length === 1
    && reloaded.player.lantern?.revealed.includes("secret_crypt_niche"));
}

// ---- Journal/codex explain the mechanic truthfully.
{
  const entry = CODEX_ENTRIES.find(e => e.id === "codex_lantern_oath");
  check("codex entry exists and prints the real radii and counts",
    !!entry
    && entry.body.includes(`${CARRIED_RADIUS} tiles`)
    && entry.body.includes(`${MAX_PLACED} lanterns`)
    && entry.body.includes(`${PLACED_RADIUS} tiles`)
    && entry.body.includes("Four lantern-gate secrets"));
  const s = fresh();
  talkTutorialNpc(s, "npc_guide");
  const vm = journalViewModel(s);
  check("journal view model carries the lantern summary",
    vm.lantern === lanternSummary(s.player.lantern)
    && vm.codex.some(c => c.entry.id === "codex_lantern_oath" && c.unlocked));
}

// ---- Offline promise: no INTERNET permission appeared with this work.
{
  const manifest = readFileSync(
    join(import.meta.dirname ?? ".", "..", "..", "app", "src", "main", "AndroidManifest.xml"), "utf8");
  check("AndroidManifest declares no INTERNET permission",
    !manifest.includes("android.permission.INTERNET"));
}

console.log(failures === 0 ? "\nAll lantern checks passed." : `\n${failures} lantern check(s) FAILED.`);
if (failures > 0) process.exit(1);
