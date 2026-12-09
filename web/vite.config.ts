import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Offline WebView bundle, code-split at the title screen: the entry chunk
  // is React + StartupScreen only; GameApp (engine/HUD/dialogs/data) is a
  // lazy chunk fetched on ENTER REALM. All chunks are local assets served by
  // WebViewAssetLoader, so the split costs no network round-trip on Android.
  // Minify + tree-shake via esbuild.
  esbuild: { drop: ["console", "debugger"] },
  build: {
    target: "es2020",
    minify: "esbuild",
    cssMinify: "esbuild",
    sourcemap: false,
    reportCompressedSize: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 500,
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
});
