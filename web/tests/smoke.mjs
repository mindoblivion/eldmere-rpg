// Browser smoke test: the built game boots, the stepped creator starts it, a save
// is written, and nothing errors. It also checks the phone layouts: at
// 640x360, 860x400 and 360x640 the objective banner, the enemy panel, the
// quest toast, the chat and the tab bar must not overlap, the goal text must
// be whole, and every word in the Options quality row must fit. HUD text must
// also meet the 4.5:1 contrast floor against its panel. Run after `npm run build`:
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

// Stepped creator: NEXT, NEXT, BEGIN THE OATH. A returning hero sees CONTINUE.
async function enterRealm(page) {
  const cont = page.getByText(/CONTINUE/i).first();
  if (await cont.isVisible().catch(() => false)) { await cont.click(); return; }
  await page.getByText(/NEXT/i).first().click();
  await page.getByText(/NEXT/i).first().click();
  await page.getByText(/BEGIN THE OATH/i).first().click();
}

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
  const enter = page.getByText(/NEXT/i).first();
  await enter.waitFor({ state: "visible", timeout: 20_000 });
  check("title screen shows creator NEXT", await enter.isVisible());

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

  await enterRealm(page);

  // In-game proof without a screenshot: the HUD/objective appears in the
  // DOM and the game writes its save. Poll the save key with a deadline.
  const saveBytes = await withTimeout(
    page.waitForFunction(
      () => (localStorage.getItem("dungeon_quest_player_save") || "").length,
      null, { timeout: 20_000, polling: 250 },
    ).then((h) => h.jsonValue()),
    25_000, "save write",
  ).catch(() => 0);
  check("BEGIN THE OATH writes a save", saveBytes > 100, `${saveBytes} bytes`);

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
  // 16:9, 20:9 and the Android-first 740x360 target from src/mobile.ts,
  // plus a portrait shape. Issue #18: no card may collide at any of them.
  for (const [w, h] of [[560, 360], [640, 360], [699, 420], [740, 360], [800, 360], [860, 400], [900, 405], [360, 640]]) {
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
      await enterRealm(lp);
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
          // Phone layouts start with the chat collapsed to a one-line pill
          // (data-hud="chat-pill", tap to open). Either form is the chat.
          toast: pick("toast"), chat: pick("chat") ?? pick("chat-pill"), tabbar: pick("tabbar"),
        };
      });
      const missing = Object.entries(boxes).filter(([, b]) => !b).map(([k]) => k);
      check(`${label} HUD boxes found`, missing.length === 0, missing.join(", "));
      for (const [name, box] of Object.entries(boxes)) {
        check(`${label} ${name} inside the screen`,
          !!box && box.x >= -1 && box.y >= -1 && box.right <= w + 1 && box.bottom <= h + 1,
          box ? `${Math.round(box.x)},${Math.round(box.y)} to ${Math.round(box.right)},${Math.round(box.bottom)}` : "box missing");
      }

      const ov = (a, b) =>
        !!a && !!b && a.x < b.right - 1 && b.x < a.right - 1 &&
        a.y < b.bottom - 1 && b.y < a.bottom - 1;
      const gap = (a, b) => (a && b ? Math.round(b.y - a.bottom) : NaN);
      check(`${label} enemy panel under banner`,
        !!boxes.banner && !!boxes.target && boxes.target.y >= boxes.banner.bottom - 1,
        `gap ${gap(boxes.banner, boxes.target)}px`);
      check(`${label} toast clear of enemy panel`,
        !!boxes.target && !!boxes.toast && !ov(boxes.target, boxes.toast),
        boxes.target && boxes.toast
          ? `target ${Math.round(boxes.target.x)}-${Math.round(boxes.target.right)}, toast ${Math.round(boxes.toast.x)}-${Math.round(boxes.toast.right)}`
          : "box missing");
      const toastTabGap = gap(boxes.toast, boxes.tabbar);
      check(`${label} toast clear of the tab bar`,
        !!boxes.toast && !!boxes.tabbar && toastTabGap >= 2,
        `gap ${toastTabGap}px; require at least 2px clearance (toast y=${boxes.toast?.y}, bottom=${boxes.toast?.bottom}; tabs y=${boxes.tabbar?.y})`);
      check(`${label} toast clear of the chat`,
        !!boxes.toast && !ov(boxes.toast, boxes.chat),
        boxes.toast && boxes.chat ? `toast ${Math.round(boxes.toast.x)}-${Math.round(boxes.toast.right)}, chat ${Math.round(boxes.chat.x)}-${Math.round(boxes.chat.right)}` : "box missing");
      check(`${label} banner clear of the tab bar`, !ov(boxes.banner, boxes.tabbar));
      check(`${label} chat clear of the tab bar`, !ov(boxes.chat, boxes.tabbar));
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

      // Contrast: every visible text run on a solid panel colour must reach
      // 4.5:1 (WCAG AA for small text). Translucent chips blend over a dark
      // base; text that sits on the canvas (no panel colour) is skipped.
      const contrast = await lp.evaluate(() => {
        const parse = (s) => {
          const m = String(s).match(/rgba?\(([^)]+)\)/);
          if (!m) return null;
          const v = m[1].split(",").map((x) => parseFloat(x));
          return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 };
        };
        const lum = (c) => {
          const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
          return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
        };
        const over = (fg, bg) => ({
          r: fg.r * fg.a + bg.r * (1 - fg.a),
          g: fg.g * fg.a + bg.g * (1 - fg.a),
          b: fg.b * fg.a + bg.b * (1 - fg.a),
          a: 1,
        });
        const DARK = { r: 30, g: 24, b: 19, a: 1 };
        // A gradient button has no single colour. Average the colours in the
        // gradient so dark text on a bright button is judged fairly, and
        // translucent stops blend over the dark panel base.
        const gradientBase = (image) => {
          const stops = String(image).match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)/gi) || [];
          const cols = stops.map((s) => {
            if (s.startsWith("#")) {
              const h = s.length <= 4
                ? s.slice(1).split("").map((c) => c + c).join("")
                : s.slice(1, 7);
              return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
            }
            return parse(s);
          }).filter(Boolean);
          if (cols.length === 0) return DARK;
          let out = DARK;
          for (const c of cols) out = over(c, out);
          // over() already pinned alpha to 1; average the blended stops.
          const sum = cols.reduce((acc, c) => {
            const o = over(c, DARK);
            return { r: acc.r + o.r, g: acc.g + o.g, b: acc.b + o.b };
          }, { r: 0, g: 0, b: 0 });
          return { r: sum.r / cols.length, g: sum.g / cols.length, b: sum.b / cols.length, a: 1 };
        };
        const bad = [];
        let sampled = 0;
        for (const el of document.querySelectorAll("body *")) {
          if (!(el instanceof HTMLElement)) continue;
          const direct = [...el.childNodes]
            .filter((n) => n.nodeType === 3)
            .map((n) => (n.textContent || "").trim())
            .join(" ").trim();
          if (!direct) continue;
          // A lone emoji (the banner target icon) is a picture, not text: its
          // own colours are part of the glyph, so the text ratio does not apply.
          if (!/[\p{L}\p{N}]/u.test(direct)) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue;
          if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
          const fg = parse(cs.color);
          if (!fg) continue;
          // Walk up for the first opaque panel colour. A gradient panel counts
          // as the dark panel base; the tinted chip blends over that.
          let node = el;
          let layers = [];
          let base = null;
          while (node && node !== document.documentElement) {
            const s = getComputedStyle(node);
            if (s.backgroundImage && s.backgroundImage !== "none" && s.backgroundImage.includes("gradient")) {
              base = gradientBase(s.backgroundImage);
              break;
            }
            const bc = parse(s.backgroundColor);
            if (bc && bc.a > 0) {
              if (bc.a >= 0.999) { base = bc; break; }
              layers.push(bc);
            }
            node = node.parentElement;
          }
          if (!base) continue;
          let bg = base;
          for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
          const fgOnBg = over(fg, bg);
          const L1 = lum(fgOnBg), L2 = lum(bg);
          const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          sampled++;
          if (ratio < 4.5) {
            bad.push({ text: direct.slice(0, 28), ratio: Math.round(ratio * 100) / 100 });
          }
        }
        return { sampled, bad };
      });
      check(`${label} HUD text contrast is 4.5:1 or better`,
        contrast.sampled >= 20 && contrast.bad.length === 0,
        contrast.bad.length === 0
          ? `${contrast.sampled} text runs`
          : contrast.bad.slice(0, 5).map((b) => `${b.text} ${b.ratio}:1`).join(", "));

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
