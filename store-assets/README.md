# Eldmere: The Ninth Oath — store art (regenerated 2026-12-09)

Replaces the old-title ("Dungeon Quest") icon/feature graphic. Placed here
2026-12-09 as `store-icon-512.png` / `feature-graphic-1024x500.png` (the
filenames LISTING.md references); launcher mipmaps regenerated from the
512 icon. Originals kept as `eldmere-icon-512.png` /
`eldmere-feature-1024x500.png` in the art working dir.

## Files
- `store-icon-512.png` — 512×512 store icon for Play and Amazon (32-bit RGBA
  PNG, no text; re-saved 2026-12-31 with an opaque alpha channel so both
  stores accept it: Play asks for a 32-bit PNG, Amazon for a transparent PNG).
- `amazon-icon-114.png` — 114×114 Amazon Appstore small icon (32-bit RGBA
  PNG), a Lanczos downscale of the 512 icon.
- `feature-graphic-1024x500.png` — 1024×500 feature graphic / key art.
  Title text: "ELDMERE / THE NINTH OATH". It is key art, not a screenshot;
  it makes no gameplay claims.
- `preview-sheet.png` (art working dir only, not placed) — legibility check.
- `generate_eldmere_art.py` — the generator; rerun to reproduce/regenerate.

## Design
Concord of Three Lanterns: Dawnlight (gold, centre, largest), Wildheart
(teal, left), Duskfire (ember, right), inside a gold oath ring carrying
nine diamonds (the nine oaths; the top/centre one is enlarged). The Hollow
King's black-glass crown — dark faceted spikes, gold rim and diamond tips,
violet/red gems — floats above the central lantern (icon) and is
silhouetted against the moon (feature graphic, which also keeps the old
art's dusk-purple palette, castle silhouette and pine forest for continuity).

## Generation method / license
100% original, procedurally drawn with Python + Pillow (`generate_eldmere_art.py`,
4× supersampled, LANCZOS downscale). No external images, stock, or AI-generated
assets. Typeface: Noto Serif Display / Noto Sans (system fonts, SIL Open Font
License 1.1 — on the commercial-safe whitelist; OFL permits embedding/rendering
in commercial artwork, no attribution required in the image).
Optimized with oxipng 9.1.5 (`-o 4 --strip safe`, lossless):
- icon: 167,722 → 145,973 bytes (−13.0%)
- feature: 202,497 → 174,827 bytes (−13.7%)

License-ledger entry: original work by Pip for Walter Scott / Phatass;
font Noto (OFL 1.1). Free for commercial use in the Eldmere listing.

## Honest quality note
Clean flat-vector key art, listing-usable and legible at small sizes
(three lantern colours still read at 48 px). It is not painterly/AAA key
art — if Walter later commissions or generates painted art, this is the
fallback. The crown reads slightly tent-like at very small sizes; at
512 px and in the feature graphic the band/gems/tips make it read as a crown.

## Oath-sigil pixel sprite (added 2026-12-09, Pixelorama)
- `eldmere-lantern-sigil.pxo` — editable Pixelorama source, 32×32, 2 frames
  ("flicker" tag, 4 fps): Concord of Three Lanterns (Wildheart teal left,
  Dawnlight gold centre, Duskfire ember right) inside the gold oath ring
  with nine diamonds, matching the icon design.
- `eldmere-lantern-sigil-sheet.png` — 64×32 sprite sheet (2 frames), exported
  by Pixelorama v1.2.4 headless CLI (`--export --spritesheet`), oxipng -o 4
  (895 → 431 bytes). `eldmere-lantern-sigil-sheet.json` is a hand-written
  Phaser/Aseprite-hash atlas (Pixelorama's own `--json` dumps project data,
  not frame rects) — `this.load.atlas(...)` ready.
- `eldmere-lantern-sigil.png` — single frame 32×32 (350 B, oxipng);
  `eldmere-lantern-sigil-x8.png` — 256×256 nearest-neighbour upscale for
  preview/icon variant (614 B); `eldmere-lantern-sigil.gif` — 2-frame loop.
- `generate_lantern_sigil.py` — regenerates the .pxo pixel-by-pixel; re-export
  with `~/workspace/tools/pixelorama/pixelorama --headless --quit -- --export
  --spritesheet --output <abs path> eldmere-lantern-sigil.pxo`
  (output path must be absolute — relative resolves to the executable dir).

License-ledger entry: 100% original pixel art by Pip for Walter Scott /
Phatass, authored/exported with Pixelorama v1.2.4 (MIT-licensed tool,
Orama Interactive — tool license imposes no terms on output art).
Free for commercial use in Eldmere. No external assets.

## Screenshots for the listing (2026-12-11)

The current set is four real captures at 1280x720 (16:9), taken from the built
game on a phone-sized layout:

- `screenshots/01-title.png` — title screen with Continue
- `screenshots/02-village.png` — Starter Isle, goal marker and objective banner
- `screenshots/03-bag.png` — bag with Equip best and Eat best
- `screenshots/04-market.png` — Brindle Grand Market

Play accepts 4 to 8 phone screenshots. Each side must be 320 to 3840 px, and no
side may be more than twice the other. The older 860x400 captures (2.15:1) fail
that rule, so they sit in `screenshots/legacy-860x400/` and must not be uploaded.

Emoji show as empty boxes in a few labels in these captures, because the capture
browser has no emoji font. A real phone has one. If the listing must be perfect,
re-take them on the phone in `DEVICE_TEST.md`.

## Promo refresh (2026-12-25, Lane C) — headless promo, NOT device screenshots

`generate_store_promo.py` (Pillow, 100% original Lantern Pine
compositions: dusk gradient, pine silhouettes, Concord of Three
Lanterns, hooded hero, boss silhouettes, UI-style panels) produced:

- `feature-graphic-1024x500.png` — refreshed 1024×500 feature graphic.
  Key art, not a screenshot; makes no gameplay claims.
- `screenshots/promo-01-title.png` … `promo-04-village.png` —
  1920×1080 landscape (the game is landscape-locked; the existing real
  captures are 1280×720 landscape) promo compositions for title,
  Boss Codex, cottage Trophy Hall, and village.

**Honest labelling:** these `promo-*` images are headless promo
compositions drawn in code. They are **not** device screenshots and
**not** Playwright captures of the built game (no built game was
available in the working checkout for this refresh). Do not upload
them to Play as gameplay screenshots. The listing screenshots remain
the real 1280×720 captures above until a fresh capture pass (device,
or Playwright against the built game on a full checkout) replaces
them; the promo set is for listing drafts, social posts, and as a
composition reference for that capture pass. Caption claims were kept
to shipped facts (offline, 21 quests, 27 skills, three factions,
thirteen Codex bosses). Corrected 2026-12-26: the promo captions
previously said 20 quests / twelve bosses and promo-01 said "MMORPG";
generator fixed and promo-01/02/04 regenerated + oxipng. Promo images
remain compositions, not screenshots — do not upload as gameplay shots.

Generation: `python3 generate_store_promo.py`, then
`oxipng -o 4 --strip safe` (MIT build tool; output art is original).
Fonts: Noto Serif Display / Noto Sans (SIL OFL 1.1). No external
images, stock, or AI-generated assets. License-ledger entry: original
work by Pip for Walter Scott / Phatass, free for commercial use in
the Eldmere listing.


2026-12-25 Playwright pass: `capture-01-title-creator.png` and
`capture-02-creator-step2.png` (1280x720) are real headless-Chromium
captures of the built game showing the new live hero preview, oxipng
optimized. They are not device screenshots. The promo-* images remain
labelled headless compositions. Feature graphic refreshed 1024x500.
