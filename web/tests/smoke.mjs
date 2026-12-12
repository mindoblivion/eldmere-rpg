// Browser smoke test: the built game boots, ENTER REALM starts it, a save
// is written, and nothing errors. It also checks the phone layouts: at
// 640x360 and 860x400 the objective banner, the enemy panel, the quest toast,
// the chat and the tab bar must not overlap, the goal text must be whole, and
// every word in the Options quality row must fit. Run after `npm run build`:
//   npm run test:smoke
// Playwright is test-only tooling (Apache-2.0); CI installs it pinned
// (see .github/workflows/ci.yml). Locally: npm i -D playwright &&
// npx playwright install chromium  (or point NODE_PATH at an install).
//
// Flake rules, learned the hard way (Dec 9 SwiftShader finding):
//  - NEVER waitForLoadState("networkidle"): a game with audio/asset
//    preloads may never go idle, so the wait burns its whole timeout.
//  - NEVER screenshot in-game: under software GL the capture hangs
//    >20 s even while rAF runs at 45 fps. Assert DOM/save state instead.
//  - Wait on specific DOM state with bounded timeouts, not fixed sleeps.
//  - The title screenshot is a nice-to-have artifact: short timeout,
//    failure is reported but does not fail the smoke.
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
const withTimeout = (p, ms, label) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timed out after ${ms}ms`)), ms))]);

const { srv, url } = await serve(DIST);
const browser = await chromium.launch({
  args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 960, height: 600 },
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const pageErrors = [];
  const consoleErrors = [];
  const badResponses = [];
  page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 300)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300)); });
  page.on("response", (r) => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`); });

  const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
  check("page loads with HTTP 200", resp?.status() === 200, `${resp?.status()}`);

  // Wait for the actual start control, not for network quiescence.
  const enter = page.getByText(/ENTER REALM/i).first();
  await enter.waitFor({ state: "visible", timeout: 20_000 });
  check("title screen shows ENTER REALM", await enter.isVisible());

  // Title screenshot: artifact only, never a gate (SwiftShader capture can hang).
  try {
    await withTimeout(
      page.screenshot({ path: path.join(WEB, "smoke-title.png"), animations: "disabled" }),
      10_000, "title screenshot",
    );
    console.log("INFO  title screenshot saved to web/smoke-title.png");
  } catch (e) {
    console.log(`INFO  title screenshot skipped: ${e.message} (non-fatal)`);
  }

  await enter.click();

  // In-game proof without a screenshot: the HUD/objective appears in the
  // DOM and the game writes its save. Poll the save key with a deadline.
  const saveBytes = await withTimeout(
    page.waitForFunction(
      () => (localStorage.getItem("dungeon_quest_player_save") || "").length,
      null, { timeout: 20_000, polling: 250 },
    ).then((h) => h.jsonValue()),
    25_000, "save write",
  ).catch(() => 0);
  check("ENTER REALM writes a save", saveBytes > 100, `${saveBytes} bytes`);

  const bodyText = await withTimeout(
    page.evaluate(() => (document.body?.innerText || "").replace(/\s+/g, " ").slice(0, 2000)),
    10_000, "DOM read",
  ).catch(() => "");
  check("in-game HUD text is present", bodyText.length > 50, `${bodyText.length} chars`);

  check("no page errors", pageErrors.length === 0, pageErrors.join(" | "));
  check("no console errors", consoleErrors.length === 0, consoleErrors.join(" | "));
  check("no failed asset responses", badResponses.length === 0, badResponses.join(" | "));

  await ctx.close();

  // --- Phone layout checks ---------------------------------------------
  // The HUD stacks three cards: objective banner, enemy panel, quest toast.
  // "More > HUD test" shows the panel and the toast on demand. A fresh game
  // starts with the guide card, so the probe closes it first.
  for (const [w, h] of [[640, 360], [860, 400]]) {
    const label = `${w}x${h}`;
    const lc = await browser.newContext({
      viewport: { width: w, height: h },
      reducedMotion: "reduce",
    });
    // Enable the isolated layout fixture without writing or depending on
    // persisted player settings.
    await lc.addInitScript(() => {
      window.__ELDMERE_TEST_HUD__ = true;
    });
    const lp = await lc.newPage();
    lp.setDefaultTimeout(15_000);
    const layoutErrors = [];
    lp.on("pageerror", (e) => layoutErrors.push(String(e).slice(0, 200)));
    try {
      const layoutUrl = new URL(url);
      layoutUrl.searchParams.set("hudTest", "1");
      await lp.goto(layoutUrl.toString(), { waitUntil: "domcontentloaded", timeout: 30_000 });
      await lp.getByText(/ENTER REALM/i).first().click();
      await lp.waitForSelector('[data-hud="banner"]', { timeout: 20_000 });
      const guide = lp.getByRole("button", { name: /Let's play/i });
      if (await guide.count()) await guide.first().click().catch(() => {});

      // The HUD test trigger lives inside the More actions drawer on phone layouts.
      await lp.locator('button[title="More actions"]').click();
      const hudTestTrigger = lp.locator("[data-hud-test-trigger]").first();
      await hudTestTrigger.waitFor({ state: "visible", timeout: 5_000 });
      await hudTestTrigger.click();
      await lp.waitForSelector('[data-hud="toast"]', { timeout: 5_000 });

      const boxes = await lp.evaluate(() => {
        const pick = (name) => {
          const el = document.querySelector(`[data-hud="${name}"]`);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            x: r.x, y: r.y, right: r.right, bottom: r.bottom,
            scrollW: el.scrollWidth, clientW: el.clientWidth,
            scrollH: el.scrollHeight, clientH: el.clientHeight,
          };
        };
        return {
          banner: pick("banner"), goal: pick("goal"), target: pick("target"),
          toast: pick("toast"), chat: pick("chat"), tabbar: pick("tabbar"),
        };
      });
      const missing = Object.entries(boxes).filter(([, b]) => !b).map(([k]) => k);
      check(`${label} HUD boxes found`, missing.length === 0, missing.join(", "));

      const ov = (a, b) =>
        !!a && !!b && a.x < b.right - 1 && b.x < a.right - 1 &&
        a.y < b.bottom - 1 && b.y < a.bottom - 1;
      const gap = (a, b) => (a && b ? Math.round(b.y - a.bottom) : NaN);
      check(`${label} enemy panel under banner`,
        !!boxes.banner && !!boxes.target && boxes.target.y >= boxes.banner.bottom - 1,
        `gap ${gap(boxes.banner, boxes.target)}px`);
      check(`${label} toast under enemy panel`,
        !!boxes.target && !!boxes.toast && boxes.toast.y >= boxes.target.bottom - 1,
        `gap ${gap(boxes.target, boxes.toast)}px`);
      check(`${label} toast clear of the tab bar`,
        !!boxes.toast && !!boxes.tabbar && boxes.toast.bottom <= boxes.tabbar.y + 1,
        `gap ${gap(boxes.toast, boxes.tabbar)}px (toast y=${boxes.toast?.y}, bottom=${boxes.toast?.bottom}; tabs y=${boxes.tabbar?.y})`);
      check(`${label} toast clear of the chat`,
        !!boxes.toast && !ov(boxes.toast, boxes.chat),
        boxes.toast && boxes.chat ? `toast ${Math.round(boxes.toast.x)}-${Math.round(boxes.toast.right)}, chat ${Math.round(boxes.chat.x)}-${Math.round(boxes.chat.right)}` : "box missing");
      check(`${label} banner clear of the tab bar`, !ov(boxes.banner, boxes.tabbar));
      check(`${label} toast inside the screen`,
        !!boxes.toast && boxes.toast.x >= -1 && boxes.toast.right <= w + 1,
        boxes.toast ? `${Math.round(boxes.toast.x)}-${Math.round(boxes.toast.right)} of ${w}` : "box missing");
      check(`${label} goal text not cut`,
        !!boxes.goal && boxes.goal.scrollW <= boxes.goal.clientW + 1 && boxes.goal.scrollH <= boxes.goal.clientH + 1,
        boxes.goal ? `needs ${boxes.goal.scrollW}x${boxes.goal.scrollH}, box ${boxes.goal.clientW}x${boxes.goal.clientH}` : "box missing");

      // Options > Video quality: every word whole, even in a narrow pane.
      const optionsButton = lp.getByRole("button", { name: /Options/i }).first();
      await optionsButton.waitFor({ state: "visible", timeout: 5_000 });
      // Avoid Playwright's animation/stability timeout on the sliding HUD drawer.
      await optionsButton.evaluate((el) => el.click());
      const advancedConfig = lp.getByRole("button", { name: /OPEN ADVANCED CONFIG/i }).first();
      await advancedConfig.waitFor({ state: "visible", timeout: 5_000 });
      await advancedConfig.evaluate((el) => el.click());
      const quality = await lp.evaluate(() =>
        [...document.querySelectorAll("[data-quality]")].map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: (el.textContent || "").trim(),
            scrollW: el.scrollWidth, clientW: el.clientWidth, right: r.right,
          };
        }));
      const cut = quality.filter((q) => q.scrollW > q.clientW + 1);
      check(`${label} quality words whole`,
        quality.length === 4 && cut.length === 0 && quality.every((q) => q.right <= w + 1),
        quality.length !== 4 ? `${quality.length} buttons` : cut.map((q) => q.text).join(", "));

      check(`${label} no page errors`, layoutErrors.length === 0, layoutErrors.join(" | "));
    } catch (e) {
      check(`${label} layout run completes`, false, String(e).slice(0, 300));
    } finally {
      await lc.close().catch(() => {});
    }
  }
} catch (e) {
  check("smoke run completes", false, String(e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
  srv.close();
}

console.log(failures === 0 ? "\nSmoke passed." : `\n${failures} smoke check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
