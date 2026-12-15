# Procedural Graphics Standard

## Direction
Procedural graphics are the default runtime presentation system for the 2D RPG. Preserve its readable, handcrafted fantasy pixel/painted identity rather than introducing generic placeholder shapes.

## Required runtime systems
- Generate zone layouts, foliage, rocks, paths, ambient props, resource nodes, encounter dressing and cosmetic variation from deterministic seeds.
- Use layered procedural canvas drawing, reusable sprite/shape primitives, palettes, gradients, noise and compositing for terrain and environmental variation.
- Generate spell effects, hit flashes, loot beams, status effects, weather, ambient particles and level-up feedback at runtime.
- Keep gameplay silhouettes, tile/collision maps, interaction points and visual layers synchronized.
- Reuse data-driven templates for NPC/enemy visual variants; reserve unique authored art for major characters and bosses.

## Allowed authored assets
Distinctive character portraits, major enemy/boss art, UI identity, logos and audio may remain authored. Routine terrain variation and common effects should not require unique image files.

## Acceptance
Every zone and common combat encounter must render offline without remote art dependencies. Seeded generation must be reproducible and bounded by mobile canvas/performance budgets. Include reduced-motion/effects options and contrast checks.
