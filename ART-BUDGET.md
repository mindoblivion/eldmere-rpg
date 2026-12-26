# Art budget & pipeline — Eldmere: The Ninth Oath

## The budget

Shipped game art (`web/src/assets/**`) must stay **under 1.5 MiB
(1,572,864 B)**. This is not a guideline: `web/tests/release.ts` fails
the release battery at or over it ("game art is under 1.5 MB"), because
the WebView payload is what the player installs and Eldmere's offline,
small-download promise is part of the listing.

Before 2026-12-25 sweep: **933,601 B (912 KiB)**. After sweep (49 props recompressed WebP q82, −130,214 B) + 5 Blender arena props (+43,858 B): **847,245 B (827 KiB), 53.9% of budget, 725,619 B headroom** —
props 721,856 B + title art 211,745 B — leaving **639,263 B (624 KiB)**
of headroom. Treat headroom as shared: one careless 600 KB painting
spends all of it.

Store art (`store-assets/`) is **not** in this budget — it never ships
in the app — but keep each store binary under ~400 KB anyway so listing
uploads and repo clones stay light.

## One command

```sh
python3 scripts/art-pipeline.py            # dry-run report (default, writes nothing)
python3 scripts/art-pipeline.py --check    # same, exit 1 if invalid / over budget (CI-friendly)
python3 scripts/art-pipeline.py --write    # manifest + LICENSES inventory + recompressed copies
# or, from web/:  npm run art:pipeline [-- --check|--write]
```

Stdlib-only; Pillow is used when available (header decode, dimensions,
recompression) and skipped cleanly when it is not.

The report gives file count, bytes by extension, % of budget and
headroom, invalid files (bad header, extension/header mismatch,
undecodable), and the five largest files.

`--write` additionally:

- writes `art/atlas-manifest.json` — every asset with bytes, format,
  dimensions and sha256 (the atlas/inventory manifest; diff it in PRs
  to see exactly what art changed);
- refreshes the generated inventory section in `LICENSES.md` between
  the `<!-- art-pipeline:start/end -->` markers (license terms stay in
  the hand-written tables above it — add a row there for any new asset
  before running `--write`);
- writes recompressed copies to `art/optimized/` (WebP q82, PNG
  optimize, JPEG q82 progressive), only where smaller. **Originals are
  never overwritten** — eyeball the copies, then replace by hand.

## Rules for new art

1. **Procedural first.** Portraits/icons render via
   `CreatureSprite`/`ProceduralSprite` (see
   `PROCEDURAL-GRAPHICS-STANDARD.md`); the Boss Codex and cottage
   trophies added zero binary art. A new binary needs a reason a vector
   shape cannot serve.
2. **WebP for props/sprites, JPEG for paintings, PNG only where alpha
   or crisp edges demand it.** Target ≤ 64 KB per prop sprite,
   ≤ 220 KB for a full-screen painting (the title art is the ceiling,
   not the norm).
3. **License before pixels.** CC0 / CC BY / MIT / Apache / BSD / OFL /
   public domain / original only; no CC BY-NC, no GPL-shipped. Add the
   `LICENSES.md` row in the same change as the file.
4. **Run the pipeline before placing.** `--check` must pass and the
   manifest diff must show only the files you meant to add. If a batch
   would cross ~85% of budget, recompress or cut before it lands, not
   after.
5. **Store art is labelled honestly.** Headless/promo compositions are
   not device screenshots; `store-assets/README.md` says which is
   which, and the listing must not claim otherwise (release test
   enforces the wording).

## Adopted tools — used vs smoke-only (2026-12-25)

Free / commercial-safe only; build tools never ship in the game.

| Tool | License | Status here |
|---|---|---|
| oxipng | MIT | **Used** — pipeline `--write` runs `oxipng -o 4 --strip safe` on PNG copies (PATH or `~/workspace/tools/oxipng/oxipng`); store promo PNGs are oxipng-optimized the same way |
| cwebp (libwebp) | BSD-3 | **Reported, absent on this VM** — pipeline invokes `cwebp -q 82` when present, else Pillow WebP q82 (same libwebp encoder family) |
| Pillow | HPND (MIT-style) | **Used** — validation, dimensions, WebP/JPEG recompression, store promo generation |
| Playwright | Apache-2.0 | **Used** — headless Chromium captures of the built game (capture-01/02 creator, 1280×720, oxipng) in store-assets/screenshots/; promo-* remain labelled compositions, not captures. Device screenshots still Walter gate |
| Blender | GPL-3.0 (tool only) | **Smoke-only here** — trophy reuses the existing `blender_trophy_cup` prop concept procedurally; no new render, no binary added |
| gltf-transform + meshopt | MIT / MIT | **Smoke-only** — Eldmere ships no GLBs (2D canvas, pre-rendered WebP props), so there is no input to optimize; pipeline reports its presence only |
| Pixelorama | MIT | **Not needed** — no pixel-art asset in this change |
| Figma (free) | proprietary SaaS | **Not accessed** — frames remain the Dec 9 placeholders awaiting Walter's screenshots; nothing was generated or exported through Figma in this lane |
