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

---

# Tool map for the Heartwood slices — 2026-12-28 (studio-autopilot)

Checked on this workspace after the Dec 28 restore. Use this list to pick a
tool for a slice; nothing here changes the offline, no-network, license rules.

## Verified working here now

| Tool | Check | Use it for |
|---|---|---|
| Node 24 + esbuild + Vite | typecheck, build, preview work | code, tests, `npm run test:all`, dev preview |
| ffmpeg 7.0.2 (`/opt/freebuff/ffmpeg/bin/ffmpeg`) | fresh | cut/encode a gameplay trailer or devlog clip, shrink store video, convert captures to WebM/MP4 |
| `python3 scripts/art-pipeline.py --check` | works (dry-run) | art budget gate against the 1.5 MiB ceiling |
| Blender scripts `art/blender/render_prop.py`, `render_rotations.py` | scripts present | low-poly props, buildings, 8-way sprite sheets in the painted style |
| Full browser preview + dev server | works | look at 860x400 and 640x360, check the Works tab, dialogs, HUD fit |
| Dev skills | enabled | `eldmere-swarm` (6 owners, file map), `studio-autopilot` (inspect, verify, report) |

**Blender note:** `bpy` is not installed after the workspace restore. The
repo rebuilds it with `sh art/blender/setup.sh` (needs `tools/python` and
`tools/py313.tar.gz`, and network for pip). Did not run it in this pass.

**Also on the Freebuff side (not in the repo):** `generate_image` (JPEG only,
no alpha — concept art or a title/promo background, never a shipped sprite
without a LICENSES row), the `sound` skill (original SFX/music, clear
license), and `artifacts` (design docs, diagrams, sheets).

## Already adopted in the repo (see top of this file)

sharp, free-tex-packer-core, glTF-Validator, meshoptimizer, bundletool,
axe-core. Keep them; no new runtime dependency is needed for the plan.

## Suggested tools (free / open source, license-safe as tools, never shipped)

| Tool | License | How it helps Eldmere | When |
|---|---|---|---|
| Blender 5.x (via `bpy`) | GPL, tool only | Cindervale hub buildings (Slice 5), Brindle outskirts signs/carts, 8-way props. Keep PNG/WebP count low (art ceiling ~0.4 MB headroom). | Slice 1 then 5 |
| Krita or Inkscape | GPL, tool only | One painted UI ornament or a hero prop that CSS gradients cannot do (job 1 "panel set" on the old board). Export WebP, add a LICENSES row. | UI polish wave |
| Aseprite (paid binary) or LibreSprite (free) | source-available / GPL | Pixel sprites for new ★ families (bramble hare, lantern moth) **only if** procedural canvas variants look weak; palette variants cost zero art budget, so try those first. | Slice 1 |
| Audacity + ffmpeg | GPL / LGPL | Trim, normalize and loop SFX; make short store-video clips. The `sound` skill can author new sounds; Audacity cleans them. | any audio wave |
| LMMS or the `sound` skill | GPL / Freebuff | One original ambient loop per loop theme (Forge, Grove, Hearth) — no paid samples. | Slice 2 |
| Android Studio + adb + scrcpy | Apache-2.0 | Install the signed APK on a real phone, read logcat, mirror the screen to the desktop for `DEVICE_TEST.md`. This closes the "no device number" gap that blocks Play. | Release gate (Walter) |
| Playwright + axe-core | Apache-2.0 / MPL-2.0 (tool) | Already used; extend the visual regression set when the Works tab and orders board land. | each slice |
| GitHub Actions CI | free for public repos | Already configured (`test:all` + AAB smoke). Minutes reset 2027-01-01; rerun then. | after Jan 1 |

**Do not add:** new game engines (Phaser, Pixi, Godot port), React state
libraries, IndexedDB, analytics or crash-reporting SaaS (the game has no
INTERNET permission and Data Safety says no data collected), and any tool
that needs a paid subscription for the shipped product.

## Suggested skills (account skills) to add later

1. **`eldmere-release-gate`** — one checklist run that does typecheck,
   build, `test:all`, `test:release`, `test:perf`, `art-pipeline --check` and
   reports Passed / Failed / Not run / Blocked. It would stop anyone from
   calling headless runs "CI green" or "device tested".
2. **`playtest-first-hour`** — a scripted fresh-hero walkthrough that plays
   the first 10–60 minutes at 860x400 and 640x360, and reports what a new
   player sees at each unlock. It backs G1/G2 with a repeatable route.
3. **`eldmere-copy-guard`** — checks new quest/NPC copy for Heartwood-like
   names, umlauts, or claims the game cannot back ("players online", "MMO"),
   and keeps README/LISTING counts in step with the data.

The two skills already enabled cover the team parallel workflow and the
autopilot workflow. A project brief lives in `TEAM_BRIEF.md`; do not copy
Eldmere facts into generic skills.

## Implemented from the tool map — 2026-12-28

- **Blender (bpy 5.3.1) rebuilt.** `sh art/blender/setup.sh` now does the
  whole rebuild after a workspace restore: standalone CPython 3.13,
  `bpy` wheel in `tools/bpy313`, and the X11/GL shared libs from Ubuntu
  noble `.deb` files extracted into `tools/libs` (no root). It writes
  `tools/bpy.env` (LD_LIBRARY_PATH, FONTCONFIG_FILE, XDG_RUNTIME_DIR) and
  checks `import bpy`. Test render passed: `street_lamp` 256 px rendered to
  `art/blender/out/` (scratch, gitignored) in about 1 s.
- **Headless Chromium for `test:perf`.** Playwright Chromium is installed,
  and `setup.sh` fetches the GLib/NSS/fontconfig libs plus DejaVu fonts
  into `tools/libs`. Source `tools/bpy.env` before `npm run test:perf`.
  Result on this VM: all five zones pass the 50 ms rail (Starter 31.7,
  Brindle 28.0, Ember Caves 26.1, Cindervale 27.6, Deep Emberwilds 30.5 ms
  p95).
- **`test:perf` selector fix.** The title creator check used
  `getByText(/NEXT/).first()`, which matched a hidden span at 860x400. It
  now matches the visible button (`getByRole("button", { name: /NEXT/i })`).
- **Release gate script.** `sh scripts/release-gate.sh` (or `npm run gate`
  at the root) runs art budget, typecheck (app + tests), build, `test:all`
  and `test:perf`, then prints Passed / Failed / Not run / Blocked. CI,
  device and store rows stay NOT RUN because they are not local checks.
- **Skills added to the account:** `eldmere-release-gate`,
  `playtest-first-hour`, `eldmere-copy-guard` (beside `eldmere-swarm` and
  `studio-autopilot`).
- **Not installed here:** Krita, Inkscape, Aseprite/LibreSprite, Audacity,
  LMMS and Android Studio need root or a desktop session. They stay manual
  desktop tools; Blender, ffmpeg and the Playwright browser cover the
  headless work.
