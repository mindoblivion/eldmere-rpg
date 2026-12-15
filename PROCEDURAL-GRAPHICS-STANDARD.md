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

## Punchy sound and particle feedback

- Every core action needs an audible and visual response: attack/use, confirmed hit, heavy/critical hit, damage received, pickup/reward, interaction confirmation, objective completion and boss phase/defeat.
- Sound effects should be short, layered and game-specific: transient attack/click + tonal/body component + restrained tail. Reserve sub-bass, wide noise bursts and longer tails for genuinely heavy actions. Avoid clipping, repetitive ear fatigue and overlapping spam; use cooldowns/voice limits for repeated events.
- Generate effects procedurally or bundle original local effects. No runtime third-party sound downloads. Audio must respect mute, SFX volume, mobile audio-unlock rules and app background lifecycle.
- Use pooled, bounded particle emitters for hit sparks, dust, debris, elemental/growth effects, pickups and boss moments. Burst size/lifetime must scale with action intensity and device quality; avoid per-frame allocations.
- Reduced-motion / reduced-flash settings must suppress or simplify screen shake, flashes and dense particles without hiding gameplay information.
- Tie particles and sound to resolved gameplay events (confirmed hits, actual pickups, completed actions), not merely animation starts. No false hit confirmations.
- Acceptance: verify mute/volume, rapid-fire load, background/resume, low-quality mode, reduced motion, and no audio clipping or runaway particle allocation.
