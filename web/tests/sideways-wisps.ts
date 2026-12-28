// Step Sideways lane C: authored Wisp Notes, the shared player.sideways
// save shape, step-sideways juice (canvas wash + stinger), journal/codex
// count, and truthful docs. Synthetic heroes only; localStorage is an
// in-memory mock. Run: npm run test:sideways-wisps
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
  createInitialState, saveGameState, readWispNote, markSidewaysTransition,
  sanitizeSideways, SAVE_VERSION,
} from "../src/engine";
import {
  WISP_NOTES, WISP_IDS, WISP_READ_RADIUS, defaultSidewaysState,
  wispAt, wispsInZone, wispById, wispReadCount, wispSummary, wispKindLabel,
} from "../src/wisps";
import { LANTERN_SECRETS } from "../src/lantern";
import { LANTERN_SHRINES } from "../src/shrines";
import { GLOOM_SECRETS } from "../src/sideways";
import { ZONES } from "../src/data/zones";
import { CODEX_ENTRIES, journalViewModel, STORY_QUESTS } from "../src/storyEngine";
import { CHANGELOG } from "../src/changelog";
import {
  SIDEWAYS_IN_NOTES, SIDEWAYS_OUT_NOTES, WISP_READ_NOTES,
  WISP_TRICKSTER_NOTES, canPlayAudio,
} from "../src/audio";
import {
  SIDEWAYS_TRANSITION_MS, sidewaysTransitionProgress, sidewaysWashAlpha,
  drawSidewaysTransition, drawWispNote,
} from "../src/canvasFx";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}
function fresh() {
  for (const k of Object.keys(store)) delete store[k];
  return createInitialState();
}
const ROOT = join(process.cwd(), "..");

// ---- Authored data: coverage, uniqueness, safe tiles.
{
  check("wisp notes exist in number (research density 32-48)", WISP_NOTES.length >= 32 && WISP_NOTES.length <= 48, `${WISP_NOTES.length}`);
  check("wisp ids unique", WISP_IDS.size === WISP_NOTES.length);
  check("wisp tiles unique",
    new Set(WISP_NOTES.map(w => `${w.zoneId},${w.x},${w.y}`)).size === WISP_NOTES.length);
  const byAnchor = (a: string) => WISP_NOTES.filter(w => w.anchor === a).length;
  const byKind = (k: string) => WISP_NOTES.filter(w => w.kind === k).length;
  check("wisps cover bosses, gloom gates, shrines, secrets",
    byAnchor("boss") >= 6 && byAnchor("gloom-gate") >= 4
    && byAnchor("shrine") >= 3 && byAnchor("secret") >= 1,
    `boss ${byAnchor("boss")} gate ${byAnchor("gloom-gate")} shrine ${byAnchor("shrine")} secret ${byAnchor("secret")}`);
  check("wisps mix hints, lore and marked tricksters",
    byKind("hint") >= 8 && byKind("lore") >= 5 && byKind("trickster") >= 3,
    `hint ${byKind("hint")} lore ${byKind("lore")} trickster ${byKind("trickster")}`);
  check("every gloom-gate secret has a wisp in its zone",
    LANTERN_SECRETS.every(sec =>
      WISP_NOTES.some(w => w.zoneId === sec.zoneId && w.anchor === "gloom-gate")));

  let tilesOk = true; let tileDetail = "";
  for (const w of WISP_NOTES) {
    const zone: any = (ZONES as any)[w.zoneId];
    if (!zone) { tilesOk = false; tileDetail = `${w.id}: no zone`; break; }
    if (w.x < 0 || w.y < 0 || w.x >= zone.width || w.y >= zone.height) {
      tilesOk = false; tileDetail = `${w.id}: out of bounds`; break;
    }
    if (zone.blockedTiles.has(`${w.x},${w.y}`)) {
      tilesOk = false; tileDetail = `${w.id}: blocked tile`; break;
    }
    if (zone.entities.some((e: any) => e.tileX === w.x && e.tileY === w.y)) {
      tilesOk = false; tileDetail = `${w.id}: entity on tile`; break;
    }
    if ((zone.props ?? []).some((p: any) => p.tileX === w.x && p.tileY === w.y)) {
      tilesOk = false; tileDetail = `${w.id}: prop on tile`; break;
    }
    const onGateOrSecret = LANTERN_SECRETS.some(sec => sec.zoneId === w.zoneId
      && ((sec.x === w.x && sec.y === w.y)
        || sec.gateTiles.some(g => g.x === w.x && g.y === w.y)));
    if (onGateOrSecret) { tilesOk = false; tileDetail = `${w.id}: on gate/secret`; break; }
  }
  check("every wisp tile is free, walkable and unoccupied", tilesOk, tileDetail);

  check("every note has a title and a readable body",
    WISP_NOTES.every(w => w.title.length >= 8
      && w.text.length >= 60 && w.text.length <= 200));
  check("notes never claim to be player messages",
    WISP_NOTES.every(w => !/other players|leave a message|write (a|your) (note|message)/i.test(w.text)));
  check("trickster notes ask for nothing harmful or costly",
    WISP_NOTES.filter(w => w.kind === "trickster")
      .every(w => !/\b(drop|delete|buy|pay|give me|trade)\b/i.test(w.text)));
  check("tricksters are labelled plainly, hints are not",
    wispKindLabel("trickster").includes("may mislead")
    && !wispKindLabel("hint").includes("mislead"));
  // Research lane 3: mostly true, lies paired with counter-evidence.
  check("truth ratio: tricksters at most 15%",
    byKind("trickster") / WISP_NOTES.length <= 0.15,
    `${byKind("trickster")}/${WISP_NOTES.length}`);
  check("every trickster has a true note within 8 tiles",
    WISP_NOTES.filter(w => w.kind === "trickster").every(t =>
      WISP_NOTES.some(w => w.kind !== "trickster" && w.zoneId === t.zoneId
        && Math.max(Math.abs(w.x - t.x), Math.abs(w.y - t.y)) <= 8)));
  check("tutorial wisps exist, are gold-marked data, and never lie",
    WISP_NOTES.filter(w => w.tutorial).length >= 3
    && WISP_NOTES.every(w => !w.tutorial || w.kind !== "trickster"));
  check("no wisp stands on a shrine, arrival, stone, pocket or exit tile",
    WISP_NOTES.every(w => !LANTERN_SHRINES.some(s => s.zoneId === w.zoneId
        && ((s.x === w.x && s.y === w.y) || (s.arriveX === w.x && s.arriveY === w.y)))
      && !GLOOM_SECRETS.some(sec => sec.zoneId === w.zoneId
        && ((sec.x === w.x && sec.y === w.y)
          || (sec.exit.x === w.x && sec.exit.y === w.y)
          || sec.stones.some(st => st.x === w.x && st.y === w.y)
          || sec.pocket.some(st => st.x === w.x && st.y === w.y)))));
  check("lookups agree", wispAt("starter_isle", 5, 3)?.id === "wisp_starter_grove"
    && wispById("wisp_starter_grove")?.zoneId === "starter_isle"
    && wispsInZone("starter_isle").length === 5
    && wispAt("starter_isle", 0, 0) === null);
}

// ---- Save shape: shared sideways field, add-only, lane-preserving.
{
  check("default sideways shape is exact",
    JSON.stringify(defaultSidewaysState()) === JSON.stringify({
      taught: false, inGloom: false, gloomTicks: 0, shrinesLit: [],
      respawnShrine: null, wispsRead: [], wispsHealed: [], gloomSecretsClaimed: [],
    }));
  check("old save (no field) loads as default",
    JSON.stringify(sanitizeSideways(undefined)) === JSON.stringify(defaultSidewaysState()));
  check("garbage loads as default",
    JSON.stringify(sanitizeSideways("sideways!")) === JSON.stringify(defaultSidewaysState())
    && JSON.stringify(sanitizeSideways([1, 2])) === JSON.stringify(defaultSidewaysState()));

  const dirty = sanitizeSideways({
    taught: false, inGloom: true, gloomTicks: -50,
    shrinesLit: ["shrine_brindle", "shrine_brindle", 42, ""],
    respawnShrine: "shrine_brindle",
    wispsRead: ["wisp_starter_grove", "wisp_bogus", "wisp_starter_grove"],
    gloomSecretsClaimed: ["gloom_secret_starter_isle", "gloom_secret_unknown"],
  });
  check("one sanitizer: known shrine/secret ids kept, unknown dropped",
    dirty.shrinesLit.join() === "shrine_brindle"
    && dirty.respawnShrine === "shrine_brindle"
    && dirty.gloomSecretsClaimed.join() === "gloom_secret_starter_isle");
  check("unknown wisp ids dropped, duplicates folded",
    dirty.wispsRead.join() === "wisp_starter_grove");
  check("recorded progress implies taught; negative ticks are Echo immunity",
    dirty.taught === true && dirty.gloomTicks === -50
    && sanitizeSideways({ taught: true, gloomTicks: -9999 }).gloomTicks === -200);
  check("inGloom without taught or progress loads in the ordinary world",
    sanitizeSideways({ taught: false, inGloom: true }).inGloom === false);
  check("gloomTicks clamps to a sane ceiling",
    sanitizeSideways({ taught: true, inGloom: true, gloomTicks: 1e12 }).gloomTicks === 1_000_000);
  check("respawnShrine rejects non-strings",
    sanitizeSideways({ respawnShrine: 7 }).respawnShrine === null);

  // Old save through the real loader, then a full round-trip.
  for (const k of Object.keys(store)) delete store[k];
  store["dungeon_quest_player_save"] = JSON.stringify({
    saveVersion: SAVE_VERSION, name: "Old Hero", zoneId: "brindle_mainland",
    tileX: 20, tileY: 21, tutorialStep: 7,
    inventory: [{ itemId: "coins", amount: 10 }], equipment: {}, bank: {},
  });
  const s = createInitialState();
  check("old veteran save (tutorialStep 7) loads taught, nothing else granted",
    JSON.stringify(s.player.sideways) === JSON.stringify(defaultSidewaysState(true)));
  s.player.sideways = {
    taught: true, inGloom: false, gloomTicks: 12,
    shrinesLit: ["shrine_brindle"], respawnShrine: "shrine_brindle",
    wispsRead: ["wisp_starter_grove"], wispsHealed: ["wisp_starter_grove"], gloomSecretsClaimed: ["gloom_secret_starter_isle"],
  };
  check("save writes", saveGameState(s) === true);
  const reloaded = createInitialState();
  check("sideways round-trips the save whole",
    JSON.stringify(reloaded.player.sideways) === JSON.stringify(s.player.sideways),
    JSON.stringify(reloaded.player.sideways));
  check("runtime transition never reaches the save",
    !JSON.stringify(store).includes("sidewaysTransition"));
}

// ---- Reading: reach, once-only counting, codex unlock.
{
  const s = fresh();
  check("fresh hero has read no wisps", wispReadCount(s.player.sideways) === 0);
  const grove = wispById("wisp_starter_grove")!;
  s.player.tileX = grove.x; s.player.tileY = grove.y + WISP_READ_RADIUS;
  const first = readWispNote(s, grove.id);
  check("reading in reach returns the note as a first read",
    first?.note.id === grove.id && first.firstRead === true);
  check("first read is tracked and counted in chat",
    s.player.sideways?.wispsRead.includes(grove.id) === true
    && s.chatLogs.some(c => c.message.includes(`1/${WISP_NOTES.length}`)));
  check("first read unlocks the Wisp Notes codex entry",
    (s.player.codexUnlocked ?? []).includes("codex_wisp_notes"));
  check("first read thank-heals 5% of max HP, printed",
    first !== null && first.healed >= 0
    && s.chatLogs.some(c => c.message.includes("once per note")));
  // B10: the first read above was at full HP, so the thank-heal was
  // NOT spent — re-reading while hurt claims it, exactly once.
  s.player.hp = 1;
  const again = readWispNote(s, grove.id);
  check("re-read claims the unspent thank-heal (full-HP read did not consume it)",
    again !== null && again.healed === Math.ceil(s.player.maxHp * 0.05)
    && s.player.hp === 1 + again.healed);
  s.player.hp = 1;
  const third = readWispNote(s, grove.id);
  check("thank-heal never pays twice", third?.healed === 0 && s.player.hp === 1);
  check("re-reading is free and never double-counts",
    again?.firstRead === false && wispReadCount(s.player.sideways) === 1);
  // Thank-heal is real HP, once per note, and never mid-boss-fight.
  s.player.tileX = 12; s.player.tileY = 8;
  s.player.hp = 1;
  const shrineRead = readWispNote(s, "wisp_starter_shrine");
  check("thank-heal restores 5% of max HP on first read",
    shrineRead !== null && shrineRead.healed === Math.ceil(s.player.maxHp * 0.05)
    && s.player.hp === 1 + shrineRead.healed);
  s.player.hp = 1;
  s.player.tileX = 10; s.player.tileY = 12;
  s.combatTargetId = "boss_fake";
  s.entities.push({ id: "boss_fake", isBoss: true, isDead: false } as any);
  const bossRead = readWispNote(s, "wisp_starter_guide");
  check("no thank-heal mid-boss-fight",
    bossRead !== null && bossRead.healed === 0 && s.player.hp === 1);
  s.combatTargetId = null;
  const bossReRead = readWispNote(s, "wisp_starter_guide");
  check("boss-fight read did not consume the thank-heal (B10)",
    bossReRead !== null && bossReRead.healed === Math.ceil(s.player.maxHp * 0.05)
    && s.player.hp === 1 + bossReRead.healed);

  s.player.tileX = 18; s.player.tileY = 18;
  check("out of reach refuses with a hint",
    readWispNote(s, "wisp_starter_shrine") === null
    && s.chatLogs.some(c => c.message.includes("too far to read")));
  check("wrong zone refuses", readWispNote(s, "wisp_malakor") === null);
  check("unknown id refuses quietly", readWispNote(s, "wisp_nope") === null);

  const vm = journalViewModel(s);
  check("journal view model carries the wisp count and explanation",
    vm.wisps === wispSummary(s.player.sideways)
    && vm.wisps.includes(`${wispReadCount(s.player.sideways)}/${WISP_NOTES.length}`)
    && vm.wisps.includes("trickster")
    && vm.wisps.includes("offline"));
  const entry = CODEX_ENTRIES.find(e => e.id === "codex_wisp_notes");
  check("codex entry explains wisps and the trickster warning",
    !!entry && entry.body.includes("trickster")
    && entry.body.includes("offline")
    && entry.body.includes("Tap a wisp"));
}

// ---- Juice: transition wash, wisp glow, stingers.
function stubCtx() {
  const calls: string[] = [];
  const grad = { addColorStop: () => calls.push("stop") };
  const ctx: any = {
    save: () => calls.push("save"), restore: () => calls.push("restore"),
    beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {},
    ellipse: () => calls.push("ellipse"), arc: () => calls.push("arc"),
    fill: () => calls.push("fill"), stroke: () => calls.push("stroke"),
    fillRect: () => calls.push("fillRect"), strokeRect: () => calls.push("strokeRect"),
    createRadialGradient: () => grad, createLinearGradient: () => grad,
    fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1,
    globalCompositeOperation: "source-over",
  };
  return { ctx, calls };
}
{
  check("transition progress clamps and never wraps",
    sidewaysTransitionProgress(1000, 1000) === 0
    && sidewaysTransitionProgress(1000, 1000 + SIDEWAYS_TRANSITION_MS) === 1
    && sidewaysTransitionProgress(1000, 99999) === 1
    && sidewaysTransitionProgress(NaN, 0) === 1);
  check("wash alpha is bounded and never blacks out the world",
    [0.1, 0.3, 0.5, 0.7, 0.9].every(p => {
      const a = sidewaysWashAlpha(p);
      return a > 0 && a <= 0.55;
    })
    && sidewaysWashAlpha(0) === 0 && sidewaysWashAlpha(1) === 0);
  check("reduced motion holds a fixed soft wash",
    sidewaysWashAlpha(0.2, true) === sidewaysWashAlpha(0.8, true)
    && sidewaysWashAlpha(0.5, true) < sidewaysWashAlpha(0.5));

  let st = stubCtx();
  const motes = drawSidewaysTransition(st.ctx, 844, 390, 0.5, "in", 5000, "high");
  check("transition draws wash + rim + motes at 844x390, state restored",
    motes === 18 && st.calls.includes("fillRect") && st.calls.includes("strokeRect")
    && st.calls[st.calls.length - 1] === "restore");
  st = stubCtx();
  check("low quality keeps the wash, drops the motes",
    drawSidewaysTransition(st.ctx, 844, 390, 0.5, "out", 5000, "low") === 0
    && st.calls.includes("fillRect"));
  st = stubCtx();
  check("reduced motion motes are fewer and the wash still draws",
    drawSidewaysTransition(st.ctx, 844, 390, 0.5, "in", 5000, "high", true) === 6
    && st.calls.includes("fillRect"));
  st = stubCtx();
  check("outside the transition window nothing draws",
    drawSidewaysTransition(st.ctx, 844, 390, 1, "in", 5000, "high") === 0
    && st.calls.length === 0);

  const unread = drawWispNote(stubCtx().ctx, 100, 100, 9, 5000, 1.3, {});
  const read = drawWispNote(stubCtx().ctx, 100, 100, 9, 5000, 1.3, { read: true });
  check("read wisps burn dimmer than unread", read < unread, `${read} < ${unread}`);
  const frozen1 = drawWispNote(stubCtx().ctx, 100, 100, 9, 0, 1.3, { reducedMotion: true });
  const frozen2 = drawWispNote(stubCtx().ctx, 100, 100, 9, 99999, 1.3, { reducedMotion: true });
  check("reduced motion freezes wisp breathing", frozen1 === frozen2);

  const s = fresh();
  markSidewaysTransition(s, "in");
  check("markSidewaysTransition records direction and moment",
    s.sidewaysTransition?.direction === "in"
    && Math.abs(Date.now() - (s.sidewaysTransition?.startedMs ?? 0)) < 5000);

  const noteSets = [SIDEWAYS_IN_NOTES, SIDEWAYS_OUT_NOTES, WISP_READ_NOTES, WISP_TRICKSTER_NOTES];
  check("stinger/chime notes are short and quiet",
    noteSets.every(set => set.length >= 2 && set.length <= 5
      && set.every(n => n.vol <= 0.16 && n.delay + n.dur <= 1)));
  check("audio gate still refuses muted/backgrounded playback",
    canPlayAudio(true, false) === false && canPlayAudio(false, true) === false
    && canPlayAudio(false, false) === true);
}

// ---- Mobile read UI + docs truthfulness (source pins).
{
  const canvas = readFileSync(join(process.cwd(), "src/GameCanvas.tsx"), "utf8");
  check("reading card fits the 844x390 phone shape",
    canvas.includes('width: "min(92vw, 420px)"')
    && canvas.includes("minHeight: 44")
    && canvas.includes("Read Wisp Note")
    && canvas.includes("wispKindLabel"));
  check("canvas draws wisps and the sideways wash",
    canvas.includes("drawWispNote") && canvas.includes("drawSidewaysTransition")
    && canvas.includes("settings.reduceMotion"));

  const listing = readFileSync(join(ROOT, "LISTING.md"), "utf8");
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const rc = readFileSync(join(ROOT, "RELEASE-CANDIDATE.md"), "utf8");
  check("listing claims step sideways + wisp notes, generically",
    /step sideways/i.test(listing) && /wisp notes/i.test(listing)
    && /trickster/i.test(listing));
  check("listing states the true shrine/secret/wisp counts",
    listing.includes("13 lantern shrines") && listing.includes("10 gloom secrets")
    && listing.includes(`${WISP_NOTES.length} authored wisp notes`)
    && listing.includes(`${STORY_QUESTS.length} quests`) && listing.includes("40 oath points"));
  check("listing/README/RC state the true codex count",
    listing.includes(`${CODEX_ENTRIES.length} lore codex entries`)
    && readme.includes(`${CODEX_ENTRIES.length} lore codex entries`)
    && rc.includes(`${CODEX_ENTRIES.length} lore codex entries`));
  check("README states the true wisp/shrine/secret counts",
    readme.includes(`${WISP_NOTES.length} authored wisp notes`)
    && readme.includes("13 lantern shrines") && readme.includes("10 gloom secrets"));
  check("no player-message or online claim in the docs",
    !/messages from other|leave messages|online messages/i.test(listing + readme));

  const newest = CHANGELOG[0];
  check("changelog 1.1.0 fold stays within line limits",
    newest.version === "1.1.0" && newest.lines.length <= 4
    && newest.lines.every(l => l.length <= 80)
    && newest.lines.some(l => /sideways/i.test(l) && /wisp/i.test(l)),
    newest.lines.join(" | "));

  const manifest = readFileSync(
    join(ROOT, "app/src/main/AndroidManifest.xml"), "utf8");
  check("no INTERNET permission appeared with this work",
    !manifest.includes("android.permission.INTERNET"));
  const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
  check("no version bump", pkg.version === "1.1.0", pkg.version);
}

console.log(failures === 0 ? "\nSideways wisps gate passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
