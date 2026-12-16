# Eldmere sprite asset integration

This branch adds sprite-backed item rendering and prepares creature and armor portrait helpers.

## Import path

Extract the contents of the supplied optimized WebP archive directly into:

`web/public/assets/items/`

The archive contains category folders at its root (not a nested `sprites/` folder). Preserve the directory names and filenames. The resulting structure should include:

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
- Existing emoji remain as graceful fallbacks if a mapped sprite is not present.
- `CreatureSprite` provides a reusable bestiary/creature portrait component.
- `armorPreviewPath` exposes static full-body armor preview art.

These are 2D UI assets. They supplement—not replace—procedural world graphics, character meshes, or combat animation. The armor illustrations are static previews, not animation rigs.

## Release gate

The source sheets were user-supplied. Commercial-use rights have not been independently verified. Confirm ownership or commercial-use permission before public distribution.
