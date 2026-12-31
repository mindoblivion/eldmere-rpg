import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The optional WebP sprite pack (see SPRITE_ASSET_IMPORT.md) lives in
// public/assets/items/ when imported. Until then every mapped item/creature
// portrait would request a missing .webp, log a console 404, and only then
// fall back to the procedural SVG (9 such 404s in the Dec 25 playtest).
// Bake pack presence in at build time so main.tsx can skip those requests
// entirely; importing the pack and rebuilding re-enables the real artwork.
const spritePackDir = fileURLToPath(new URL("./public/assets/items", import.meta.url));
const spritePackPresent =
  existsSync(spritePackDir) && readdirSync(spritePackDir).length > 0;

// Split the lazy GameApp payload (600 kB minified, Dec 25 playtest) into
// named chunks, each well under the 500 kB warning limit. Only modules that
// are unreachable from the title screen are assigned: anything the entry
// chunk needs (StartupScreen, HeroFigure, audio, settings, i18n, mobile,
// errorLog, startupCharacter, saveSlots via the lazy SettingsModal) is left
// alone so the title screen never downloads game code. These chunks are
// still local assets fetched together when the player enters the realm —
// the win is per-chunk size, caching granularity and parse scheduling,
// not fewer bytes.
function gameChunk(id: string): string | undefined {
  const path = id.replace(/\\/g, "/");
  // Shared/title modules are pinned explicitly: left unassigned, Rollup
  // hoists them into the first manual chunk (game-canvas), which would make
  // the title screen download game code and creates a circular chunk.
  if (path.includes("node_modules")) return "vendor";
  if (path.endsWith("/src/components/SettingsModal.tsx")) return "settings-modal";
  if (
    /\/src\/(audio|settings|i18n|mobile|errorLog|startupCharacter|saveSlots)\.ts$/.test(path) ||
    /\/src\/components\/(StartupScreen|HeroFigure)\.tsx$/.test(path)
  ) {
    return "entry-shared";
  }
  if (path.endsWith("/src/Dialogs.tsx")) return "dialogs";
  if (path.endsWith("/src/Hud.tsx")) return "hud";
  if (path.endsWith("/src/GameCanvas.tsx")) return "game-canvas";
  if (path.includes("/src/data/")) return "game-data";
  if (
    /\/src\/(engine|tick|storyEngine|lootEngine|progressionEngine|quests|characterStats|npcVoice|canvasFx|lootBeam|hudLayout|visibilityLifecycle|backStack|theme)\.ts$/.test(path)
  ) {
    return "game-engine";
  }
  if (
    /\/src\/components\/(CharacterSheet|LootUI|Chatbox|Minimap|VirtualJoystick|StatusOrb|LevelUpCelebration|ItemSprite|CreatureSprite|ProceduralSprite|AppearanceModal)\.tsx$/.test(path)
  ) {
    return "game-components";
  }
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  define: {
    __ELDMERE_SPRITE_PACK_PRESENT__: JSON.stringify(spritePackPresent),
  },
  // Offline WebView bundle, code-split at the title screen: the entry chunk
  // is React + StartupScreen only; GameApp (engine/HUD/dialogs/data) is a
  // lazy chunk fetched on ENTER REALM. All chunks are local assets served by
  // WebViewAssetLoader, so the split costs no network round-trip on Android.
  // Minify + tree-shake via esbuild.
  esbuild: { drop: ["console", "debugger"] },
  build: {
    // es2019, not es2020: Fire tablets run Amazon WebView, which can be an
    // older Chromium than Google's updatable WebView. This only lowers
    // syntax (optional chaining, nullish coalescing) and changes nothing else.
    target: "es2019",
    minify: "esbuild",
    cssMinify: "esbuild",
    sourcemap: false,
    reportCompressedSize: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: { manualChunks: gameChunk },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
});
