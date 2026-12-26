# Tools adopted / trialled — Dec 26 2026 (Walter: adopt all top scout suggestions)

Applied in Eldmere polish:
- **sharp 0.35.6 (Apache-2.0)** — `node scripts/art-tools.mjs sharp` recompresses props to art/optimized (originals untouched until reviewed).
- **free-tex-packer-core 0.5.0 (MIT)** — atlas trial: 40 props → 2,918,137 B PNG atlas / 473,410 B as WebP vs individual WebPs; no runtime loader until device-tested (atlas would need loader + anchor remap). Trial, not shipped.
- **glTF-Validator (Apache-2.0)** — gate ready: `node scripts/art-tools.mjs gltf <file.glb>`; Eldmere ships no GLB today, so smoke/gate-only here, real gate for Blender GLB waves in S&S/War/ScrapYard.
- **meshoptimizer (MIT)** — via gltf-transform (already adopted); no GLB input in Eldmere. Catalog tool.
- **bundletool (Apache-2.0)** — AAB inspection at signing/Console gate (Walter key); check only, no AAB yet.
- **axe-core (MPL-2.0, tool only)** — Playwright a11y audit in QA; never shipped.

Trial / evaluated, not retrofitted (risky or no measurable win today):
- XState (MIT) / zustand (MIT): new systems only; Eldmere quest/combat state works and is test-covered — retrofit risk > win. Park for next new system.
- Tone.js (MIT) / howler.js (MIT): current audio.ts + jsfxr/Piper works, mute/background gated; spike only if adaptive music is ordered. Trial noted.
- LDtk (MIT) / rot.js (BSD-3): zones are hand-authored + tested; editor/gen retrofit not justified this wave. Trial for Hero Trials maps.
- idb (ISC): localStorage save + backup/quarantine/export works; IndexedDB migration is save-risk for no current limit hit. Trial if save size grows.
- glTF-Blender-IO (Apache-2.0): reference pin vs Blender 5.2.3 bundled exporter.

Parked stays parked: gradle-play-publisher (until signing), PixiJS/Phaser/Excalibur/Kaplay/melonJS (new-game engines), i18next (English-only), matter-js, Babylon/PlayCanvas, MCP servers (per-server license), RuneLite reference-only. No GPL/CC BY-NC shipped.
