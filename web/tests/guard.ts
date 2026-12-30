// Feature guard: the parts of the game that a stale file copy once removed.
// A merge that swaps in an older engine, story engine, tick or HUD fails here
// before it can reach a player. Run with `npm run test:guard`.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import * as engine from "../src/engine";
import * as story from "../src/storyEngine";
import * as tick from "../src/tick";
import { loadSettings } from "../src/settings";
import { saveToFile } from "../src/saveSlots";

const ROOT = join(import.meta.dirname ?? ".", "..", "..");
const HUD = readFileSync(join(ROOT, "web", "src", "Hud.tsx"), "utf8");
const ENGINE_SRC = readFileSync(join(ROOT, "web", "src", "engine.ts"), "utf8");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
const isFn = (obj: any, key: string) => typeof obj?.[key] === "function";

// ---- Story engine: the daily oath. An old copy has no such feature.
check("storyEngine exports dailyBlessingDue", isFn(story, "dailyBlessingDue"));
check("storyEngine exports claimDailyBlessing", isFn(story, "claimDailyBlessing"));
if (isFn(story, "claimDailyBlessing") && isFn(story, "dailyBlessingDue")) {
  const state = engine.createInitialState();
  const before = engine.countItem(state.player, "coins");
  const day = new Date(2026, 5, 1, 12, 0, 0);
  const first = story.claimDailyBlessing(state, day);
  const after = engine.countItem(state.player, "coins");
  check("the daily oath pays out once", first === true);
  check("the daily oath pays 250 coins", after - before === 250, `${after - before}`);
  const second = story.claimDailyBlessing(state, day);
  check("the daily oath cannot be claimed twice in one day", second === false);
  check("the daily oath records the day", (state.player as any).dailyBlessingOn === "2026-06-01",
    String((state.player as any).dailyBlessingOn));
}

// ---- Save export on the phone. A WebView drops the blob download, so the
// web layer must hand the file to the Android bridge when it is there.
{
  const state = engine.createInitialState();
  engine.saveGameState(state);
  const calls: { name: string; text: string }[] = [];
  (globalThis as any).EldmereAndroid = {
    exportSave: (name: string, text: string) => { calls.push({ name, text }); },
  };
  let exported = false;
  try { exported = saveToFile(); } catch (_e) { exported = false; }
  delete (globalThis as any).EldmereAndroid;
  check("save export uses the Android bridge", exported && calls.length === 1 && calls[0].text.length > 100,
    `${calls.length} call(s), ${calls[0]?.text.length ?? 0} chars`);
  check("save file name ends in .json", /^eldmere-save-\d{4}-\d{2}-\d{2}\.json$/.test(calls[0]?.name ?? ""),
    calls[0]?.name ?? "none");
}

// ---- Engine: bag helpers and the quest toast rewards.
check("engine exports equipBestGear", isFn(engine, "equipBestGear"));
check("engine exports eatBestFood", isFn(engine, "eatBestFood"));
if (isFn(engine, "eatBestFood")) {
  const state = engine.createInitialState();
  let ate = true;
  try { ate = engine.eatBestFood(state); } catch (_e) { ate = true; }
  check("eatBestFood returns false with an empty bag", ate === false, String(ate));
}
// A non-stackable food can sit in one slot as a pile. Eating one must leave
// the rest: this shipped broken once, and the hero lost four breads.
if (isFn(engine, "consumeItem")) {
  const state = engine.createInitialState();
  const player = state.player;
  const before = engine.countItem(player, "bread");
  const slot = player.inventory.findIndex(x => x?.itemId === "bread");
  player.hp = 1;
  engine.consumeItem(state, slot);
  const after = engine.countItem(player, "bread");
  check("starting bread stack is five", before === 5, String(before));
  check("eating one bread leaves four", after === 4, `${before} -> ${after}`);
}

if (isFn(engine, "equipBestGear")) {
  const state = engine.createInitialState();
  engine.addToInventory(state.player, "bronze_sword", 1);
  let ok = true;
  try { engine.equipBestGear(state); } catch (_e) { ok = false; }
  check("equipBestGear equips the sword on a real save", ok && state.player.equipment.WEAPON === "bronze_sword",
    String(state.player.equipment.WEAPON));
}
check("PlayerState.storyToast carries qp, coins, item and title rewards",
  /storyToast\?[^}]*qp\?[^}]*coins\?[^}]*item\?[^}]*titleUnlocked\?/.test(ENGINE_SRC.replace(/\s+/g, " ")));
check("PlayerState has dailyBlessingOn", /dailyBlessingOn\?:/.test(ENGINE_SRC));

// ---- Tick: auto-eat. The switch is module state, so check both halves.
check("tick exports setAutoEatEnabled", isFn(tick, "setAutoEatEnabled"));
check("tick exports maybeAutoEat", isFn(tick, "maybeAutoEat"));
check("tick exports the host lifecycle pause predicate", isFn(tick, "shouldAdvanceGameLoop"));
if (isFn(tick, "shouldAdvanceGameLoop")) {
  check("world simulation advances while foregrounded", tick.shouldAdvanceGameLoop(false) === true);
  check("world simulation freezes while backgrounded", tick.shouldAdvanceGameLoop(true) === false);
}
if (isFn(tick, "setAutoEatEnabled") && isFn(tick, "maybeAutoEat")) {
  tick.setAutoEatEnabled(false);
  const state = engine.createInitialState();
  check("auto-eat stays quiet when it is off", tick.maybeAutoEat(state) === false);
}

// ---- Settings: the switches the Options panel must keep.
const settings = loadSettings();
check("settings default showFps is false", settings.showFps === false);
check("settings default autoEat is false", settings.autoEat === false);
check("settings default reduceMotion is off", settings.reduceMotion === false);

// ---- Save migration: a pre-1.0 save keeps its progress.
store["dungeon_quest_player_save"] = JSON.stringify({
  zoneId: "tutorial_island",
  quests: { cooks_assistant: 100 },
});
const migrated = engine.loadSavedPlayerState();
check("save migration renames the old zone id", (migrated as any)?.zoneId === "starter_isle",
  String((migrated as any)?.zoneId));
check("save migration moves old quest counters into the story quest",
  (migrated as any)?.storyQuests?.act1_the_unlit_hearth?.done === true,
  JSON.stringify((migrated as any)?.storyQuests?.["act1_the_unlit_hearth"] ?? null));
delete store["dungeon_quest_player_save"];

// ---- HUD: source text, because .tsx cannot be imported headless.
// These strings only exist in the current HUD, not in the older copies.
check("HUD has the quest-complete card", HUD.includes("Quest Complete!"));
check("HUD reads the story toast rewards", /player\.storyToast/.test(HUD));
check("HUD has the enemy weakness label", HUD.includes("Weak: melee"));
check("HUD has the compact screen breakpoints", /\bcompact\b/.test(HUD) && /\bshort\b/.test(HUD));

// ---- Settings honesty: every Option field is read somewhere, and no
// test-only switch or dead social flag stays in the player settings.
{
  const SETTINGS_SRC = readFileSync(join(ROOT, "web", "src", "settings.ts"), "utf8");
  const iface = SETTINGS_SRC.match(/export interface GameSettings \{([\s\S]*?)\n\}/)?.[1] ?? "";
  const fields = [...iface.matchAll(/^\s{2}([a-zA-Z]+)\??:/gm)].map(m => m[1]);
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)) out.push(full);
    }
    return out;
  };
  const other = walk(join(ROOT, "web", "src"))
    .filter(f => !f.endsWith(`${join("src", "settings.ts")}`))
    .map(f => readFileSync(f, "utf8"))
    .join("\n");
  const unread = fields.filter(k => !new RegExp(`\\b${k}\\b`).test(other));
  check("every GameSettings field is read by the game",
    fields.length >= 10 && unread.length === 0, unread.join(", ") || `${fields.length} fields`);
  check("settings has no dead social switches", !/socialAccounts/.test(SETTINGS_SRC));
  const SETTINGS_MODAL = readFileSync(join(ROOT, "web", "src", "components", "SettingsModal.tsx"), "utf8");
  check("players cannot switch on the HUD test button",
    !/debugHud/.test(SETTINGS_SRC) && !/debugHud/.test(SETTINGS_MODAL));
}

// ---- Android Back: the page owns Back, so a thumb tap never ends the game
// mid-fight. The pause card needs a page handler and a native exit.
{
  const KOTLIN = readFileSync(join(ROOT, "app", "src", "main", "java", "com", "phatass", "eldmere", "MainActivity.kt"), "utf8");
  const GAMEAPP = readFileSync(join(ROOT, "web", "src", "GameApp.tsx"), "utf8");
  const BACKSTACK = readFileSync(join(ROOT, "web", "src", "backStack.ts"), "utf8");
  check("Android Back asks the page before closing",
    KOTLIN.includes("__eldmereBack") && KOTLIN.includes("evaluateJavascript"));
  check("the page installs the Back bridge",
    /__eldmereBack\s*=\s*handleBack/.test(BACKSTACK) && /installBackBridge\(\)/.test(GAMEAPP));
  check("Back opens the pause card and the exit is native",
    KOTLIN.includes("exitToDesktop") && GAMEAPP.includes("Leave Eldmere?") && GAMEAPP.includes("Save and exit"));
  check("Hud closes its own drawers on Back", HUD.includes("pushBackHandler"));
}

// ---- Save failure is visible in chat, not silent.
check("a refused save warns in chat",
  ENGINE_SRC.includes("SAVE_FAILED_MESSAGE") && /warnSaveFailed\(state, now\)/.test(ENGINE_SRC));

// ---- Crash note on the next launch, with a copy button.
{
  const STARTUP = readFileSync(join(ROOT, "web", "src", "components", "StartupScreen.tsx"), "utf8");
  check("a crash note appears on the next launch",
    STARTUP.includes("Something went wrong last time") && /readErrorLog/.test(STARTUP) && /Copy details/.test(STARTUP));
}

// ---- Android shell tells CI when the page really rendered.
{
  const KOTLIN = readFileSync(join(ROOT, "app", "src", "main", "java", "com", "phatass", "eldmere", "MainActivity.kt"), "utf8");
  const APP = readFileSync(join(ROOT, "web", "src", "App.tsx"), "utf8");
  const WORKFLOW = readFileSync(join(ROOT, ".github", "workflows", "android.yml"), "utf8");
  const R8 = readFileSync(join(ROOT, "scripts", "verify-r8-mapping.sh"), "utf8");
  check("the page reports ready to the Android shell",
    KOTLIN.includes("ELDMERE_READY") && /bridge\.ready\(\)/.test(APP));
  check("the emulator smoke reads the ready marker file",
    KOTLIN.includes("eldmere-ready") && WORKFLOW.includes("eldmere-ready"));
  check("the emulator smoke retries a runner fault on a fresh emulator",
    /for n in 1 2 3/.test(WORKFLOW) && /kill-server/.test(WORKFLOW));
  check("a skipped emulator smoke writes a run-summary note",
    WORKFLOW.includes("GITHUB_STEP_SUMMARY") && WORKFLOW.includes("was not checked on a device"));
  check("a skipped emulator smoke marks the release artifact",
    WORKFLOW.includes("device_check=skipped") && WORKFLOW.includes("steps.emu.outputs.device_check") && WORKFLOW.includes("was not installed on a device"));
  check("the ready wait gives adb time on a busy emulator",
    WORKFLOW.includes('45 "$ADB" shell cat "$MARKER"') && WORKFLOW.includes("device_state") && WORKFLOW.includes("reconnect offline"));
  check("the emulator smoke avoids the crashing SwiftShader GL path by default",
    WORKFLOW.includes("gpu=swangle_indirect") && WORKFLOW.includes("2) gpu=swiftshader_indirect"));
  check("the emulator smoke launches in airplane mode",
    WORKFLOW.includes("airplane-mode enable") && WORKFLOW.includes("airplane_mode_on"));
  check("the emulator smoke cold-starts in airplane mode from a stopped process",
    WORKFLOW.includes("am force-stop") && WORKFLOW.includes("airplane_is_on") && WORKFLOW.includes("still_offline") && WORKFLOW.includes("rm -f \"$MARKER\""));
  check("the emulator smoke relaunches offline after the app has rendered",
    WORKFLOW.includes("cold_restart") && WORKFLOW.includes("Offline cold start:") && WORKFLOW.includes("relaunch.log"));
  check("the emulator smoke checks the installed versionCode",
    WORKFLOW.includes("versionCode=([0-9]+)") && WORKFLOW.includes("does not match the built versionCode"));
  check("the emulator smoke waits 30 s after the marker and checks for a crash",
    WORKFLOW.includes("LIVE_WAIT=30") && WORKFLOW.includes("logcat -b crash -d") && WORKFLOW.includes("data_app_crash"));
  check("the emulator smoke presses Home and resumes the app",
    WORKFLOW.includes("KEYCODE_HOME") && WORKFLOW.includes("$RUNNER_TEMP/resume.log"));
  check("the emulator smoke fails when the marker is too slow",
    WORKFLOW.includes("READY_LIMIT=90") && WORKFLOW.includes("limit ${READY_LIMIT}s") && WORKFLOW.includes("Marker time:"));
  check("the R8 guard covers the ready and exit bridge methods",
    R8.includes("void ready") && R8.includes("exitToDesktop"));
}


// ---- Delete/wipe/import/restore must survive their own reload.
// deleteSave/importSaveText/restoreSaveBackup resume autosave on success
// (a fresh hero in the same session must save), and GameApp autosaves on
// pagehide. A reload straight after therefore rewrote the in-memory hero
// over the deleted/imported/restored save — verified headless 2026-12-26:
// remove the save keys, fire pagehide, the hero is back. Every reload in
// SettingsModal must suspend autosave first, and WIPE must go through
// deleteSave (main + backup + quarantine), not a raw main-key removeItem
// that leaves a full hero copy in the rollback slot.
{
  const SETTINGS = readFileSync(join(ROOT, "web", "src", "components", "SettingsModal.tsx"), "utf8");
  const reloads = SETTINGS.match(/location\.reload\(\)/g) ?? [];
  const suspends = SETTINGS.match(/suspendAutosave\(\);?\s*(window\.)?location\.reload\(\)/g) ?? [];
  check("every Settings reload suspends autosave first",
    reloads.length > 0 && suspends.length === reloads.length,
    `${suspends.length}/${reloads.length} reloads guarded`);
  check("WIPE uses deleteSave, not a raw main-key removeItem",
    !SETTINGS.includes('localStorage.removeItem("dungeon_quest_player_save")'));
}

console.log(failures === 0 ? "\nGuard passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
