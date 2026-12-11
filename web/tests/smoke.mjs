// Browser smoke test: the built game boots, ENTER REALM starts it, a save
// is written, and nothing errors. Run after `npm run build`:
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
  check("title screen shows ENTER REALM", true);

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
} catch (e) {
  check("smoke run completes", false, String(e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
  srv.close();
}

console.log(failures === 0 ? "\nSmoke passed." : `\n${failures} smoke check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
