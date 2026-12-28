// Zone frame-time check (recreated 2026-12-26: package.json, CI and
// RELEASE.md all referenced this file, but it was missing, so
// `npm run test:perf` failed with MODULE_NOT_FOUND).
//
// Spec, from RELEASE.md: record the cold start and the p95 frame time in
// the five main zones (Starter Isle, Brindle, Ember Caves, Cindervale
// Isle, Deep Emberwilds) and fail a zone above 50 ms on the headless
// build machine. That rail catches a zone that gets much slower; the
// phone target (60 fps, p95 under 18 ms) is DEVICE_TEST.md, not this.
//
// Method: build first (`npm run build`), serve dist/ locally, create a
// hero through the real creator, then for each zone rewrite the save's
// zoneId/tile (the loader clamps to the zone spawn if a tile is blocked),
// reload, CONTINUE, and read window.__eldmerePerf, which GameCanvas
// publishes from its own rAF loop. No screenshots (SwiftShader capture
// can hang; see smoke.mjs flake rules), no networkidle waits.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error(
    "FAIL  playwright not installed (test-only tooling).\n" +
      "      CI installs it pinned; locally run:\n" +
      "      npm install --no-save playwright@1.65.2 && npx playwright install chromium",
  );
  process.exit(1);
}

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(WEB, "dist");
if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.error("FAIL  web/dist/index.html missing — run `npm run build` first.");
  process.exit(1);
}

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".mp3": "audio/mpeg", ".ogg": "audio/ogg",
  ".wav": "audio/wav", ".woff2": "font/woff2", ".woff": "font/woff",
};

function serve(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      try {
        let urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
        if (urlPath === "/") urlPath = "/index.html";
        let file = path.join(root, urlPath);
        if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
          if (!path.extname(urlPath)) file = path.join(root, "index.html");
          else { res.writeHead(404); return res.end("not found"); }
        }
        res.writeHead(200, {
          "Content-Type": MIME[path.extname(file)] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        fs.createReadStream(file).pipe(res);
      } catch (e) { res.writeHead(500); res.end(String(e)); }
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// Spawn tiles from web/src/data/zones.ts (spawnTileX/spawnTileY).
const ZONES = [
  { id: "starter_isle", label: "Starter Isle", tileX: 9, tileY: 12 },
  { id: "brindle_mainland", label: "Brindle", tileX: 20, tileY: 21 },
  { id: "ember_caves", label: "Ember Caves", tileX: 13, tileY: 21 },
  { id: "cindervale_isle", label: "Cindervale Isle", tileX: 12, tileY: 20 },
  { id: "deep_emberwilds", label: "Deep Emberwilds", tileX: 16, tileY: 28 },
];
const P95_LIMIT_MS = 50;
const SAVE_KEY = "dungeon_quest_player_save";

const { srv, url } = await serve(DIST);
const browser = await chromium.launch({
  args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"],
});
try {
  // Phone landscape, the shipping view (TEAM_BRIEF.md), not desktop size.
  const ctx = await browser.newContext({ viewport: { width: 860, height: 400 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 300)));

  // Cold start: navigation to the creator's first control.
  const t0 = Date.now();
  const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
  // Match the button, not a hidden span: the title card has a hidden
  // "NEXT" step marker that made getByText(/NEXT/).first() strict-fail.
  const nextBtn = () => page.getByRole("button", { name: /NEXT/i }).first();
  await nextBtn().waitFor({ state: "visible", timeout: 20_000 });
  console.log(`INFO  cold start to title creator: ${Date.now() - t0} ms (HTTP ${resp?.status()})`);

  // Create a hero through the real stepped creator so the save is genuine.
  await nextBtn().click();
  await nextBtn().click();
  await page.getByRole("button", { name: /BEGIN THE OATH/i }).first().click();
  await page.waitForFunction(
    (key) => (localStorage.getItem(key) || "").length > 100,
    SAVE_KEY, { timeout: 20_000, polling: 250 },
  );

  // Teleport via an init script, not a direct save rewrite: the running
  // game autosaves on unload and would overwrite a direct rewrite with
  // the zone it is leaving. The init script runs before app code on the
  // next load and applies the pending zone to the freshly autosaved save.
  await page.addInitScript((key) => {
    try {
      const zone = JSON.parse(localStorage.getItem("__eldmere_perf_zone") || "null");
      const raw = localStorage.getItem(key);
      if (zone && raw) {
        const save = JSON.parse(raw);
        save.zoneId = zone.id;
        save.tileX = zone.tileX;
        save.tileY = zone.tileY;
        save.hp = 99;
        save.maxHp = 99;
        localStorage.setItem(key, JSON.stringify(save));
      }
    } catch { /* a malformed save is the game's problem, not this rail's */ }
  }, SAVE_KEY);

  for (const zone of ZONES) {
    await page.evaluate((z) => {
      localStorage.setItem("__eldmere_perf_zone", JSON.stringify(z));
      delete window.__eldmerePerf;
    }, zone);
    await page.reload({ waitUntil: "domcontentloaded", timeout: 30_000 });
    const cont = page.getByText(/CONTINUE/i).first();
    await cont.waitFor({ state: "visible", timeout: 20_000 });
    await cont.click();

    // GameCanvas publishes __eldmerePerf after 120 frames, then every 30,
    // from a rolling 120-frame buffer. The first publication still contains
    // chunk-load/decode frames, and on a slow machine 120 frames spans many
    // seconds, so a fixed 2 s settle does not flush them out. Wait until
    // 150 further frames have been drawn: the buffer then holds only
    // post-settle frames, whatever the frame rate.
    const first = await page.waitForFunction(
      () => window.__eldmerePerf || null,
      null, { timeout: 60_000, polling: 250 },
    ).then((h) => h.jsonValue()).catch(() => null);
    const stats = first ? await page.waitForFunction(
      (afterFrames) => (window.__eldmerePerf && window.__eldmerePerf.frames >= afterFrames
        ? window.__eldmerePerf : null),
      (first.frames ?? 0) + 150, { timeout: 90_000, polling: 250 },
    ).then((h) => h.jsonValue()).catch(() => first) : null;

    // Proof the hero really landed in the target zone (the loader sends
    // an unknown zoneId to Brindle instead of failing).
    const landedZone = await page.evaluate((key) => {
      try { return JSON.parse(localStorage.getItem(key))?.zoneId ?? null; }
      catch { return null; }
    }, SAVE_KEY).catch(() => null);

    check(`${zone.label}: hero landed in ${zone.id}`, landedZone === zone.id,
      `save zoneId=${landedZone}`);
    check(`${zone.label}: perf stats published`, !!stats,
      stats ? `${stats.fps} fps, avg ${stats.avgMs} ms, p95 ${stats.p95Ms} ms, worst ${stats.worstMs} ms` : "no __eldmerePerf in 60 s");
    if (stats) {
      check(`${zone.label}: p95 frame time <= ${P95_LIMIT_MS} ms (headless rail)`,
        stats.p95Ms <= P95_LIMIT_MS, `p95 ${stats.p95Ms} ms`);
    }
  }

  check("no page errors", pageErrors.length === 0, pageErrors.join(" | "));
} finally {
  await browser.close();
  srv.close();
}

console.log(failures === 0 ? "\nPerf zones passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
