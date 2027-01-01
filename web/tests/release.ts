// Release gate: the facts the Play Store checks, tested against the repo.
// It compares the store listing with the game data, checks the store art size
// and the Android settings, and fails on any claim the game cannot back up.
// Run with `npm run test:release`.
import "./seed";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import { ITEMS } from "../src/data/items";
import { ZONES } from "../src/data/zones";
import { STORY_QUESTS, CODEX_ENTRIES } from "../src/storyEngine";
import { BOSS_CODEX } from "../src/data/bossCodex";
import { PETS_DATABASE, SLAYER_BOUNTY_OPTIONS, SKILLS } from "../src/data/gameConfig";
import { createInitialState } from "../src/engine";
import { CHANGELOG } from "../src/changelog";

const ROOT = join(import.meta.dirname ?? ".", "..", "..");
const LISTING = readFileSync(join(ROOT, "LISTING.md"), "utf8");
const GRADLE = readFileSync(join(ROOT, "app", "build.gradle.kts"), "utf8");
const MANIFEST = readFileSync(join(ROOT, "app", "src", "main", "AndroidManifest.xml"), "utf8");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
function pngSize(path: string): [number, number] | null {
  if (!existsSync(path)) return null;
  const b = readFileSync(path);
  if (b.subarray(0, 8).toString("latin1") !== "\x89PNG\r\n\x1a\n") return null;
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
// PNG IHDR colour type: 6 = RGBA (has an alpha channel), 2 = RGB.
function pngColorType(path: string): number | null {
  if (!existsSync(path)) return null;
  const b = readFileSync(path);
  if (b.subarray(0, 8).toString("latin1") !== "\x89PNG\r\n\x1a\n") return null;
  return b[25];
}

// ---- Listing lengths. Google Play rejects a long title or short description.
const title = LISTING.match(/^Title \((\d+)\/30\): (.+)$/m);
check("listing has a title line", !!title);
if (title) {
  check("title is 30 characters or fewer", title[2].length <= 30, `${title[2].length}`);
}
const short = LISTING.match(/^Short description \((\d+)\/80\): (.+)$/m);
check("listing has a short description line", !!short);
if (short) {
  check("short description is 80 characters or fewer", short[2].length <= 80, `${short[2].length}`);
}

// ---- The counts in the listing must equal the data, or the page is a lie.
const counts = {
  regions: Object.keys(ZONES).length,
  items: Object.keys(ITEMS).length,
  quests: STORY_QUESTS.filter(q => q.main).length,
  bounties: SLAYER_BOUNTY_OPTIONS.length,
  pets: Object.keys(PETS_DATABASE).length,
};
console.log("data counts:", JSON.stringify(counts));
// "8 story quests" and "4 quests" both count: allow one word between the number and the noun.
for (const [name, value] of Object.entries(counts)) {
  const re = new RegExp(`\\b${value}\\s+(?:\\w+\\s+)?${name}\\b`);
  check(`listing states "${value} ${name}"`, re.test(LISTING),
    LISTING.match(new RegExp(`\\d+\\s+(?:\\w+\\s+)?${name}`))?.[0] ?? "missing");
}
// Total/side quests, oath points, Boss Codex and lore codex counts were
// stated in docs/promo art but never checked here, so they drifted (promo
// captions said 20 quests / twelve bosses after the 21st quest and 13th
// Codex boss landed). Derive every number from data and require the
// listing to state it. "13 Boss Codex bosses" is the truthful phrasing:
// Magmaw is a further isBoss stat block outside the Codex catalogue.
const questTotals = {
  total: STORY_QUESTS.length,
  main: STORY_QUESTS.filter(q => q.main).length,
  side: STORY_QUESTS.filter(q => !q.main).length,
  qp: STORY_QUESTS.reduce((sum, q) => sum + q.qp, 0),
  bossCodex: BOSS_CODEX.length,
  codex: CODEX_ENTRIES.length,
};
console.log("quest/codex counts:", JSON.stringify(questTotals));
check("listing states the true total quest count",
  LISTING.includes(`${questTotals.total} quests`), `${questTotals.total} quests`);
check("listing states the true side quest count",
  LISTING.includes(`${questTotals.side} side quests`), `${questTotals.side} side quests`);
check("listing states the true oath point total",
  LISTING.includes(`${questTotals.qp} oath points`), `${questTotals.qp} oath points`);
check("listing states the true Boss Codex count",
  LISTING.includes(`${questTotals.bossCodex} Boss Codex bosses`),
  `${questTotals.bossCodex} Boss Codex bosses`);
check("listing states the true lore codex count",
  LISTING.includes(`${questTotals.codex} lore codex entries`),
  `${questTotals.codex} lore codex entries`);
const promoGen = readFileSync(join(ROOT, "store-assets", "generate_store_promo.py"), "utf8");
check("store promo captions state true counts and no MMORPG claim",
  promoGen.includes(`${questTotals.total} quests`) &&
  promoGen.includes(`3/${questTotals.bossCodex} defeated`) &&
  !/MMORPG|twelve bosses|20 quests/.test(promoGen));

const skillLine = LISTING.match(/(\d+) skills \+ (\d+) oath skills/);
const roster = Object.keys(createInitialState().player.skills).length;
check("listing states the true skill counts",
  !!skillLine && Number(skillLine[1]) === SKILLS.length && Number(skillLine[1]) + Number(skillLine[2]) === roster,
  `${skillLine?.[0] ?? "missing"} vs ${SKILLS.length} + ${roster - SKILLS.length}`);

// ---- English only. Any Spanish sentence in the listing is now wrong.
const SPANISH = /\b(el|la|los|las|con|para|pero|tu héroe|mundo|sin conexión|compras|partida)\b/i;
const spanishLine = LISTING.split("\n").find(line => SPANISH.test(line) && /[áéíóúñ¿¡]/i.test(line));
check("listing has no Spanish text", !spanishLine, spanishLine?.slice(0, 60) ?? "");

// ---- No claim the offline single-player game cannot keep.
// "no accounts" is a denial, not a claim, so it must not fail the gate.
const FORBIDDEN = /\b(multiplayer|multijugador|online play|MMORPG|cloud saves?|leaderboards? with other players|accounts)\b/i;
const forbidden = LISTING.split("\n").find(line => {
  if (/never claim/i.test(line)) return false;
  const bare = line.replace(/\b(no|never|not|without)\s+(accounts?|multiplayer|online play|cloud saves?)\b/gi, "");
  return FORBIDDEN.test(bare);
});
check("listing makes no unshipped claim", !forbidden, forbidden?.slice(0, 60) ?? "");

// ---- Store art must exist at the size Play asks for.
const icon = pngSize(join(ROOT, "store-assets", "store-icon-512.png"));
check("store icon is 512x512", !!icon && icon[0] === 512 && icon[1] === 512, icon ? `${icon[0]}x${icon[1]}` : "missing");
const feature = pngSize(join(ROOT, "store-assets", "feature-graphic-1024x500.png"));
check("feature graphic is 1024x500", !!feature && feature[0] === 1024 && feature[1] === 500, feature ? `${feature[0]}x${feature[1]}` : "missing");
const shotDir = join(ROOT, "store-assets", "screenshots");
const shots = existsSync(shotDir) ? readdirSync(shotDir).filter(f => /\.(png|jpg|jpeg)$/i.test(f)) : [];
check("two phone screenshots are ready for upload", shots.length >= 2, `${shots.length} in store-assets/screenshots`);
// The screenshots are captures of the web build until the phone pass happens.
// The listing must not claim they came from a signed build on a device.
check("listing makes no unverified device-screenshot claim",
  !/captured from the signed build on a real device/i.test(LISTING));
if (shots.length > 0) {
  const sizes = shots.map(f => pngSize(join(shotDir, f)));
  // Play wants the short side at least 320 px and the long side at most 3840.
  const bad = sizes.filter(s => !s || Math.min(...s) < 320 || Math.max(...s) > 3840);
  check("every screenshot is a supported size", bad.length === 0, `${bad.length} bad`);
}

// ---- Android: the store checks the target SDK and the 16 KB page rule.
const target = GRADLE.match(/targetSdk = (\d+)/)?.[1];
check("targetSdk is 36 (Play requirement for 2026)", target === "36", target ?? "missing");
const minSdk = GRADLE.match(/minSdk = (\d+)/)?.[1];
check("minSdk is 24", minSdk === "24", minSdk ?? "missing");
check("the app is landscape locked", /android:screenOrientation="landscape"/.test(MANIFEST));
check("the app asks for no network permission", !/uses-permission/.test(MANIFEST));
check("cloud backup is disabled", /android:allowBackup="false"/.test(MANIFEST));
check("legacy backup rules exclude app data",
  /android:fullBackupContent="@xml\/backup_rules"/.test(MANIFEST) &&
  existsSync(join(ROOT, "app", "src", "main", "res", "xml", "backup_rules.xml")));
check("Android 12+ extraction rules exclude cloud backup and device transfer",
  /android:dataExtractionRules="@xml\/data_extraction_rules"/.test(MANIFEST) &&
  existsSync(join(ROOT, "app", "src", "main", "res", "xml", "data_extraction_rules.xml")));

// ---- Amazon Appstore (Fire OS tablets): the same app must also pass
// Amazon's submission rules. Amazon closed its Android-phone Appstore on
// 2025-08-20; the store now serves Fire OS devices. Fire OS 6+ is Android
// 7.1 (API 25+), so minSdk 24 covers it; Fire OS 5 (API 22) is below minSdk.
const appId = GRADLE.match(/applicationId\s*=\s*"([^"]+)"/)?.[1] ?? "";
check("package id is Amazon-legal (reverse-DNS, no 'amazon')",
  /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(appId) && !/amazon/i.test(appId), appId);
check("minSdk 24 covers Fire OS 6+ (API 25)", Number(minSdk) <= 25, minSdk ?? "missing");
check("targetSdk meets Amazon's Fire OS 16 minimum (API 36)",
  Number(target) >= 36, target ?? "missing");
check("manifest requires a touchscreen so non-touch Fire TV is filtered out",
  /<uses-feature[^>]*android:name="android\.hardware\.touchscreen"[^>]*android:required="true"/.test(MANIFEST));
const gmsDeps = GRADLE.split("\n").filter(l =>
  /com\.google\.android\.gms|play-services|com\.android\.billingclient|com\.android\.vending/i.test(l));
check("no Google Play-only libraries (Fire OS has no Google Play services)",
  gmsDeps.length === 0, gmsDeps.join(" "));
const googleRefs = MANIFEST.split("\n").filter(l =>
  /com\.google|com\.amazon|play-services|android\.vending/i.test(l));
check("manifest has no Google Play or Amazon package references",
  googleRefs.length === 0, googleRefs.join(" "));
const smallIcon = pngSize(join(ROOT, "store-assets", "store-icon-114.png"));
check("Amazon small icon is 114x114",
  !!smallIcon && smallIcon[0] === 114 && smallIcon[1] === 114,
  smallIcon ? `${smallIcon[0]}x${smallIcon[1]}` : "missing");
const largeIconColor = pngColorType(join(ROOT, "store-assets", "store-icon-512.png"));
const smallIconColor = pngColorType(join(ROOT, "store-assets", "store-icon-114.png"));
check("both store icons have an alpha channel (Amazon icon rule)",
  largeIconColor === 6 && smallIconColor === 6,
  `512 colour type ${largeIconColor}, 114 colour type ${smallIconColor}`);
// Amazon accepts 3 to 10 screenshots at a fixed set of sizes. Only the real
// 01-04 captures count: promo-* are compositions, capture-* are headless,
// and legacy-860x400/ has the wrong aspect for both stores.
const AMAZON_SHOT_SIZES = ["800x480", "1024x600", "1280x720", "1280x800", "1920x1080", "1920x1200", "2560x1600"];
const amazonShots = shots.filter(f => /^0\d-/.test(f)).filter(f => {
  const s = pngSize(join(shotDir, f));
  return !!s && AMAZON_SHOT_SIZES.includes(`${s[0]}x${s[1]}`);
});
check("at least 3 listing screenshots use Amazon-accepted sizes",
  amazonShots.length >= 3 && amazonShots.length <= 10,
  `${amazonShots.length} accepted (need 3-10)`);

// 16 KB page support only matters when the app ships native code.
const nativeLibs: string[] = [];
function walk(dir: string) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".so")) nativeLibs.push(full);
  }
}
walk(join(ROOT, "app", "src"));
check("no native .so files, so the 16 KB page rule does not apply", nativeLibs.length === 0, nativeLibs.join(", "));

// ---- Offline claim: a save that stays on the device needs no network code.
// The listing says "offline", so any fetch, XHR, socket or beacon breaks it.
const netCalls: string[] = [];
function scanForNetwork(dir: string) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) { scanForNetwork(full); continue; }
    if (!/\.[tj]sx?$/.test(entry.name)) continue;
    const text = readFileSync(full, "utf8");
    if (/\bfetch\(|XMLHttpRequest|new WebSocket|navigator\.sendBeacon/.test(text)) {
      netCalls.push(full.slice(ROOT.length + 1));
    }
  }
}
scanForNetwork(join(ROOT, "web", "src"));
check("the game has no network calls (offline claim holds)", netCalls.length === 0, netCalls.join(", "));

// ---- Download size: the WebView payload is what the player installs.
const assetDir = join(ROOT, "web", "src", "assets");
let bytes = 0;
function sumAssets(dir: string) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) sumAssets(full);
    else bytes += statSync(full).size;
  }
}
sumAssets(assetDir);
check("game art is under 1.5 MB", bytes < 1.5 * 1024 * 1024, `${(bytes / 1024).toFixed(0)} KB`);

// ---- Docs and in-game labels must not resurrect removed claims.
// The Records dialog sums every skill in the roster (21 + 3 oath), so a
// hardcoded "(21 skills)" label understates the total it prints.
const dialogs = readFileSync(join(ROOT, "web", "src", "Dialogs.tsx"), "utf8");
check("records total-level label derives the roster size",
  dialogs.includes("Total level (${Object.keys(player.skills).length} skills)") &&
  !/Total level \(\d+ skills\)/.test(dialogs));
const readme = readFileSync(join(ROOT, "README.md"), "utf8");
check("README makes no unshipped claim and states true counts",
  !/\b(MMORPG|multiplayer|cloud saves?)\b/i.test(readme) &&
  readme.includes(`${counts.regions} regions`) &&
  readme.includes(`${counts.items} items`) &&
  readme.includes(`${counts.quests} story`),
  readme.split("\n")[0]);
for (const doc of ["TEAM_BRIEF.md", "JOBS.md"]) {
  const text = readFileSync(join(ROOT, doc), "utf8");
  check(`${doc} does not present Spanish as shipped or queued work`,
    !/Partial Spanish|Spanish visual pass\*\*|ES and\s*\n?\s*EN|short ES form/.test(text));
}

// Shipped meta/manifest descriptions are player-facing claims too: the
// skill count there must equal the roster (a stale "27 skills" shipped
// in both files while the listing correctly said 21 + 3).
for (const rel of ["web/index.html", "web/public/manifest.webmanifest"]) {
  const text = readFileSync(join(ROOT, rel), "utf8");
  const m = text.match(/(\d+) skills/);
  check(`${rel} states the true skill count`,
    !!m && Number(m[1]) === roster, m?.[0] ?? "missing");
}
// Casket examine text must not promise items outside the printed pool
// (Medium once promised Trailstrider Boots, which it can never pay).
const itemsSrc = readFileSync(join(ROOT, "web", "src", "data", "items.ts"), "utf8");
const casketLines = itemsSrc.split("\n").filter(l => l.includes("reward_casket_"));
check("casket examine text matches the printed pools",
  casketLines.length === 4 && casketLines.every(l => l.includes("Printed odds:")) &&
  !casketLines.some(l => /Trailstrider|trimmed cosmetic/.test(l)),
  `${casketLines.length} caskets`);
// Every shipped prop sprite needs a license-ledger entry.
const licenses = readFileSync(join(ROOT, "LICENSES.md"), "utf8");
const propFiles = readdirSync(join(ROOT, "web", "src", "assets", "props"));
const unledgered = propFiles.filter(f => !licenses.includes(f));
check("every prop sprite is in the license ledger",
  unledgered.length === 0, unledgered.join(", ") || `${propFiles.length} props`);
// Text floor: no 8/8.5px HUD text (9px floor, JOBS.md); the 7px affix
// sparkle is an emoji marker, not text.
const hud = readFileSync(join(ROOT, "web", "src", "Hud.tsx"), "utf8");
check("HUD text respects the 9px floor",
  !/fontSize: 8(\.5)?(?![\d.])/.test(hud));

// Title art: the shipped background sign once read "ELDORIA" and a stray
// "Legend of the Dragon's Keep" screen sat in web/public/ (copied into the
// bundle root by Vite) plus two unreferenced Android drawable copies.
// The one true title background is the StartupScreen import; the strays
// must not come back.
check("no stray title art outside web/src/assets",
  !existsSync(join(ROOT, "web", "public", "title_bg.jpg")) &&
  !existsSync(join(ROOT, "app", "src", "main", "res", "drawable",
    "img_title_background_1790986815318.jpg")) &&
  !existsSync(join(ROOT, "app", "src", "main", "res", "drawable",
    "title_bg_1797028771441.jpg")) &&
  existsSync(join(ROOT, "web", "src", "assets", "title_bg.jpg")));

// Changelog: the HUD More drawer shows the newest entry, so versions must
// stay newest-first and every line must fit a phone-width drawer.
const versionKey = (v: string) => v.split(".").map(n => Number(n) || 0);
const newestFirst = CHANGELOG.every((entry, i) => {
  if (i === 0) return true;
  const a = versionKey(CHANGELOG[i - 1].version), b = versionKey(entry.version);
  for (let j = 0; j < Math.max(a.length, b.length); j++) {
    if ((a[j] ?? 0) !== (b[j] ?? 0)) return (a[j] ?? 0) > (b[j] ?? 0);
  }
  return false;
});
check("changelog versions are newest-first", newestFirst,
  CHANGELOG.map(e => e.version).join(" > "));
const pkgVersion = JSON.parse(readFileSync(join(ROOT, "web", "package.json"), "utf8")).version;
const gradleVersion = GRADLE.match(/versionName\s*=.*?:\s*"([\d.]+)"/)?.[1];
check("changelog newest version matches shipped versionName",
  CHANGELOG[0]?.version === pkgVersion && pkgVersion === gradleVersion,
  `changelog ${CHANGELOG[0]?.version}, package.json ${pkgVersion}, gradle ${gradleVersion}`);
check("changelog lines fit the More drawer",
  CHANGELOG.every(e => e.lines.length >= 1 && e.lines.length <= 4 &&
    e.lines.every(l => l.length <= 80)),
  `newest ${CHANGELOG[0]?.version} has ${CHANGELOG[0]?.lines.length} lines`);

// Lantern mechanic (Dec 26 2026): the listing may claim only what the
// game ships — a carried lantern, set down for light in dark places,
// relit when it goes out. No fuel, upgrades or lantern combat exist,
// so those words must not creep into the page.
check("listing states the lantern mechanic as shipped",
  /carry a lantern/i.test(LISTING) && /set it down/i.test(LISTING) &&
  /relight/i.test(LISTING) && /dark/i.test(LISTING));
check("listing makes no unshipped lantern claim",
  !/lantern (fuel|oil|upgrades?|weapon|damage)/i.test(LISTING) &&
  !/upgrade (your|the) lantern/i.test(LISTING));

console.log(failures === 0 ? "\nRelease gate passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
