# Eldmere sprite asset integration

This branch adds a sprite resolver and wires it into the inventory quick slots, worn-equipment slots, and Treasure Album.

## Required binary assets

The corresponding transparent WebP files must be placed under:

`web/public/assets/items/<category>/<sprite-id>.webp`

Categories and sprite IDs are preserved in the accompanying import archive. The resolver currently uses the following directories:

- `resources`
- `creatures`
- `magic-consumables`
- `equipment-basics`
- `progression-ui`
- `armor-sets`
- `crossbows-maces-daggers`
- `staves-warhammers`
- `bows-swords-axes`
- `swords-shields-spears`

The `ItemSprite` component intentionally falls back to the existing emoji when an image is not yet present. This keeps the UI functional while the binary art is being imported.

## Import

Extract the `sprites/` directory from the Eldmere sprite import archive into `web/public/assets/items/`, preserving category folders. Do not put the original contact sheets in the production web bundle.

## Scope and art direction

These are 2D inventory, equipment-preview, resource, creature-portrait, and progression/UI sprites. They supplement—not replace—the game's procedural world graphics and 3D character/combat rendering. The six armor illustrations are static full-body previews, not animation rigs.

## Release gate

The source sheets were user-supplied, but their underlying commercial-use license has not been independently verified. Keep the collection out of a public store release until rights are confirmed. The generated WebP copies are optimized to 384px maximum dimension with transparency preserved.
