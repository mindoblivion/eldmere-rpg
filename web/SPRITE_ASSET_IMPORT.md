# Eldmere sprite asset integration

This branch adds sprite-backed item rendering with a built-in procedural SVG fallback for items, creatures and armor. The original WebP pack is now an optional visual enhancement, not a runtime or release prerequisite.

## Import path

Extract the contents of the supplied optimized WebP archive directly into:

`web/public/assets/items/`

If the original creator archive becomes available later, it can be imported as an optional art upgrade. The game no longer depends on it: missing WebP files automatically render locally generated vector artwork. If importing the pack, preserve the directory names and filenames. The resulting structure should include:

- `resources/`
- `creatures/`
- `magic-consumables/`
- `equipment-basics/`
- `progression-ui/`
- `armor-sets/`
- `crossbows-maces-daggers/`
- `staves-warhammers/`
- `bows-swords-axes/`
- `swords-shields-spears/`

## UI integration

- `ItemSprite` is wired into inventory slots, worn equipment slots, and Treasure Album entries.
- `ProceduralSprite` renders a self-contained fantasy SVG glyph when a mapped WebP is absent or fails to load; no external asset, network request, or archive is required for the fallback. The original emoji props remain accepted for compatibility but are no longer the primary missing-art treatment. The path registry is intentionally conservative: tier-based paths are synthesized only for recognized weapon families; known equipment slots reuse shared helmet, chest-armor, shield, amulet and ring icons; un-tiered swords, staffs, mauls, bows and daggers reuse a verified generic family image; clue scrolls, caskets, map pieces, gems, skulls and supported pet items reuse their matching progression/creature art. The current mapping is a first coverage pass, not a claim that every game item has a unique illustration; unrecognized items keep their emoji until the real asset manifest can be audited and appropriate shared art assigned.
- `CreatureSprite` provides reusable creature portraits, resets its failed-image fallback when the selected creature changes, and is integrated into the Bounty Board. Skeleton, cave-bat, Grimjaw and Malakor target IDs resolve to their matching base creature portraits.
- `ArmorPreview` displays the matching static full-body silhouette in the Character Sheet when the equipped body armor has a supported tier (bronze, iron, steel, frost, gold or infernal/Cindersteel); it falls back cleanly until the image is present. `armorPreviewPath` exposes the underlying path helper.
- `npm run test:sprite-assets` validates path mappings and, once `web/public/assets/items/` exists, checks every referenced item, creature and armor-preview file on disk. The optional archive file-existence check reports a skip when the pack is absent; this is no longer a release blocker because all missing files have a procedural fallback.

These are 2D UI assets. They supplement—not replace—procedural world graphics, character meshes, or combat animation. The armor illustrations are static previews, not animation rigs.

## Asset ownership and commercial use

The creator has confirmed that the sprite artwork was made by the user and is intended for commercial use. On that basis, the project treats the original illustrations as user-created assets. Before release, retain the original source files and confirm that any incorporated third-party textures, fonts, templates, or reference elements do not introduce separate licence restrictions. If any artwork was generated through a third-party AI service, retain the applicable terms and generation records and verify that the service permits the intended commercial use; permission to use an output commercially and copyright ownership of that output are separate questions. This note records the creator's confirmation; it is not an independent legal audit.

## Mobile landscape UI art direction

The gameplay HUD now uses an Elder Scrolls-inspired fantasy field-kit treatment designed around landscape phone screens:

- Smoked-oak and near-black surfaces with aged-brass edging, subtle inset highlights, restrained parchment/gold typography, and controlled blur.
- The objective and target cards read as mounted leather-and-metal plaques without changing their positioning or blocking world interaction.
- The bottom-right inventory/character/quest tab dock has a stronger framed silhouette, clear selected-state contrast, and minimum 44px touch targets.
- Quest toasts share the same material language.
- Short-landscape sizing remains compact; reduced-motion preferences disable tab transitions.

This is a visual treatment layered over the existing responsive HUD—not a replacement layout. Preserve the gameplay viewport, safe-area offsets, existing tap targets, and the current non-overlap behavior. At compact 560–699px landscape widths, the enemy target card is constrained to a dedicated left lane while the quest toast docks in the lower-right lane; the browser smoke test checks actual target/toast rectangle overlap and toast/tab clearance at 560x360, 640x360 and 699x420, plus the wider 860x400 and portrait 360x640 layouts. At wider shallow widths, the toast retains its independent clearance above the bottom-right dock. Sprite path helpers and (after import) on-disk file existence are covered by `npm run test:sprite-assets`, included in `npm run test:all`. The next UI pass should extend the same design language to the status orbs, dialogs, and inventory/equipment drawers, with device screenshots and touch testing before release.

## Character sheet landscape behavior

The character sheet now switches to a two-column field-ledger layout on short landscape displays (viewport height at or below 520px). Identity spans the top; vitals and cottage blessings occupy the left column; combat mastery occupies the right; equipped gear spans the width below. The content remains independently scrollable, the panel expands to the available landscape width, and close/Done controls meet the 44px touch-target minimum. Portrait layouts retain the existing single-column flow. This is a CSS-only responsive presentation change; it does not alter character data or progression.

Character Sheet equipment cards now use the same `ItemSprite` component as the inventory and Treasure Album, so equipment visuals stay consistent and retain the emoji fallback until optional binary artwork is imported.


## Archive-independent fallback

The missing 138-WebP archive is no longer a blocker. Item, creature and armor components now fall back to `ProceduralSprite`, which draws a themed vector icon in React/SVG when the corresponding image is unavailable. This works offline, scales cleanly across mobile resolutions, and does not add a binary asset dependency. The original WebP pack can still be imported later to replace selected generic glyphs with the creator's bespoke illustrations.
