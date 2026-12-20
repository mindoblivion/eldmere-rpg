// Frame time in the five main zones, plus the cold start to the title screen.
// Run after `npm run build`: npm run test:perf
//
// This is a headless browser on one build machine, not a phone. It catches a
// zone that suddenly costs 3x more to draw, and a title screen that stopped
// loading fast. The phone numbers still come from DEVICE_TEST.md steps 4-7.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("FAIL  playwright not installed (test-only tooling).");
  process.exit(1);
}

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(WEB, "dist");
if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.error("FAIL  web/dist/index.html missing - run `npm run build` first.");
  process.exit(1);
}

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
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

const ZONES = ["starter_isle", "brindle_mainland", "ember_caves", "cindervale_isle", "deep_emberwilds"];
// Budgets are for this headless build machine with software GL. Measured on
// 2026-12-15: 32-59 fps, p95 17-44 ms across the five zones, cold start about
// 0.1-0.2 s. This rail catches a zone that gets much slower. The phone targets
// (60 fps, p95 under 18 ms) are stricter and live in DEVICE_TEST.md.
const P95_BUDGET_MS = 50;
const COLD_START_BUDGET_MS = 6000;

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

const { srv, url } = await serve(DIST);

// Stepped creator: NEXT, NEXT, BEGIN THE OATH. A returning hero sees CONTINUE.
async function enterRealm(page) {
  const cont = page.getByText(/CONTINUE/i).first();
  if (await cont.isVisible().catch(() => false)) { await cont.click(); return; }
  await page.getByText(/NEXT/i).first().click();
  await page.getByText(/NEXT/i).first().click();
  await page.getByText(/BEGIN THE OATH/i).first().click();
}

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
try {
  // ---- Cold start: from navigation to the title button on screen.
  {
    const c = await browser.newContext({ viewport: { width: 860, height: 400 }, reducedMotion: "reduce" });
    const p = await c.newPage();
    const t0 = Date.now();
    await p.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await p.getByText(/NEXT/i).first().waitFor({ state: "visible", timeout: 20_000 });
    const ms = Date.now() - t0;
    check("cold start reaches the title screen", ms <= COLD_START_BUDGET_MS, `${ms} ms (budget ${COLD_START_BUDGET_MS})`);
    await c.close();
  }

  // ---- One page, moved from zone to zone by editing the saved zoneId.
  const ctx = await browser.newContext({ viewport: { width: 860, height: 400 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20_000);
  const perfUrl = new URL(url);
  perfUrl.searchParams.set("perf", "1");
  await page.goto(perfUrl.toString(), { waitUntil: "domcontentloaded" });
  await enterRealm(page);
  await page.waitForSelector('[data-hud="banner"]');
  const guide = page.getByRole("button", { name: /Let's play/i });
  if (await guide.count()) await guide.first().click().catch(() => {});

  for (const zone of ZONES) {
    // Point the save at this zone, then reload into it.
    await page.evaluate((zoneId) => {
      const raw = localStorage.getItem("dungeon_quest_player_save");
      if (!raw) return;
      const s = JSON.parse(raw);
      s.zoneId = zoneId;
      s.tutorialStep = 99;
      localStorage.setItem("dungeon_quest_player_save", JSON.stringify(s));
    }, zone);
    await page.goto(perfUrl.toString(), { waitUntil: "domcontentloaded" });
    await enterRealm(page);
    await page.waitForSelector('[data-hud="banner"]');
    await page.waitForFunction(
      () => /p95/.test(document.querySelector('[data-perf="readout"]')?.textContent || ""),
      null, { timeout: 15_000 },
    );
    // Let the average and p95 settle over a second or two of frames.
    await page.waitForTimeout(6000);
    const text = await page.evaluate(() => document.querySelector('[data-perf="readout"]')?.textContent || "");
    const m = text.match(/(\d+)\s*fps\s*·\s*([\d.]+)\s*ms\s*·\s*p95\s*([\d.]+)/);
    if (!m) {
      check(`${zone} frame readout`, false, text.slice(0, 80));
      continue;
    }
    const p95 = parseFloat(m[3]);
    check(`${zone} p95 frame time`, p95 <= P95_BUDGET_MS, `${m[1]} fps, avg ${m[2]} ms, p95 ${p95} ms (budget ${P95_BUDGET_MS})`);
  }
  await ctx.close();
} catch (e) {
  check("perf run completes", false, String(e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
  srv.close();
}

console.log(failures === 0 ? "\nPerf passed." : `\n${failures} perf check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
