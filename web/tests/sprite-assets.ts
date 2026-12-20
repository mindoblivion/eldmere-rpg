import assert from "node:assert/strict";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProceduralSprite } from "../src/components/ProceduralSprite";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ITEMS } from "../src/data/items";
import { armorPreviewPath, creatureSpritePath, itemSpritePath } from "../src/components/ItemSprite";

assert.equal(itemSpritePath("coins"), "/assets/items/progression-ui/gold_coin.webp");
assert.equal(itemSpritePath("BREAD"), "/assets/items/resources/bread.webp");
assert.equal(itemSpritePath("health_potion"), "/assets/items/magic-consumables/health_potion.webp");
assert.equal(itemSpritePath("bronze_crossbow"), "/assets/items/crossbows-maces-daggers/wood_crossbow.webp");
assert.equal(itemSpritePath("frost_spear"), "/assets/items/swords-shields-spears/frost_spear.webp");
assert.equal(itemSpritePath("iron_ore"), "/assets/items/resources/ore.webp");
assert.equal(itemSpritePath("slayer_helmet"), "/assets/items/equipment-basics/helmet.webp");
assert.equal(itemSpritePath("dharoks_helm"), "/assets/items/equipment-basics/helmet.webp");
assert.equal(itemSpritePath("rune_platebody"), "/assets/items/equipment-basics/chest_armor.webp");
assert.equal(itemSpritePath("bandos_chestplate"), "/assets/items/equipment-basics/chest_armor.webp");
assert.equal(itemSpritePath("amulet_of_glory"), "/assets/items/equipment-basics/gem_amulet.webp");
assert.equal(itemSpritePath("ring_of_the_gods"), "/assets/items/equipment-basics/gem_ring.webp");
assert.equal(itemSpritePath("golden_skull"), "/assets/items/progression-ui/skull.webp");
assert.equal(itemSpritePath("clue_scroll_master"), "/assets/items/progression-ui/treasure_map.webp");
assert.equal(itemSpritePath("reward_casket_hard"), "/assets/items/progression-ui/treasure_chest.webp");
assert.equal(itemSpritePath("slayer_gem"), "/assets/items/progression-ui/blue_gem.webp");
assert.equal(itemSpritePath("pet_goblin"), "/assets/items/creatures/goblin.webp");
assert.equal(itemSpritePath("pet_baby_dragon"), "/assets/items/creatures/dragon.webp");
assert.equal(itemSpritePath("ghrazi_rapier"), "/assets/items/bows-swords-axes/silver_sword.webp");
assert.equal(itemSpritePath("sanguinesti_staff"), "/assets/items/staves-warhammers/wood_wand.webp");
assert.equal(itemSpritePath("elder_maul"), "/assets/items/staves-warhammers/wood_warhammer.webp");
assert.equal(itemSpritePath("twisted_bow"), "/assets/items/equipment-basics/bow.webp");
assert.equal(itemSpritePath("venomed_dragon_dagger"), "/assets/items/equipment-basics/dagger.webp");
assert.equal(itemSpritePath("bronze_pickaxe"), undefined);
assert.equal(itemSpritePath("iron_pickaxe"), undefined);
assert.equal(itemSpritePath("bronze_bar"), undefined);
assert.equal(itemSpritePath("gold_leaf"), undefined);
assert.equal(itemSpritePath("steel_nails"), undefined);
assert.equal(itemSpritePath("iron_platelegs"), undefined);
assert.equal(itemSpritePath("unknown_item"), undefined);

assert.equal(creatureSpritePath("Goblin"), "/assets/items/creatures/goblin.webp");
assert.equal(creatureSpritePath("skeleton"), "/assets/items/creatures/armored_skeleton.webp");
assert.equal(creatureSpritePath("cave_bat"), "/assets/items/creatures/bat.webp");
assert.equal(creatureSpritePath("boss_grimjaw"), "/assets/items/creatures/goblin.webp");
assert.equal(creatureSpritePath("boss_malakor"), "/assets/items/creatures/armored_skeleton.webp");
assert.equal(creatureSpritePath("unknown_creature"), undefined);

assert.equal(armorPreviewPath("bronze"), "/assets/items/armor-sets/bronze_knight.webp");
assert.equal(armorPreviewPath("dark_iron_knight"), "/assets/items/armor-sets/dark_iron_knight.webp");
assert.equal(armorPreviewPath("unknown"), undefined);

// Once the real pack is imported, validate every path the UI can request.
// The WebP archive is optional; procedural SVG fallbacks cover missing files.
const assetRoot = resolve(process.cwd(), "public/assets/items");
if (existsSync(assetRoot)) {
  const creatureIds = ["goblin", "orc", "armored_skeleton", "dragon", "slime", "spider", "demon", "hooded_warlock", "zombie", "troll", "wolf", "bat"];
  const armorIds = ["bronze", "iron", "steel", "frost", "gold", "infernal"];
  const referenced = [
    ...Object.keys(ITEMS).map(itemSpritePath),
    ...creatureIds.map(creatureSpritePath),
    ...armorIds.map(armorPreviewPath),
  ].filter((path): path is string => !!path);
  const missing = [...new Set(referenced)].filter(path =>
    !existsSync(resolve(process.cwd(), "public", path.startsWith("/") ? path.slice(1) : path))
  );
  assert.deepEqual(missing, [], `Missing referenced sprite files: ${missing.join(", ")}`);
  console.log(`PASS  all ${new Set(referenced).size} referenced sprite files exist`);
} else {
  console.log("PASS  optional WebP pack absent; procedural SVG fallback is available");
}

// Procedural fallback icons must have isolated SVG gradient IDs when rendered together.
const spriteMarkup = renderToStaticMarkup(createElement(Fragment, null,
  createElement(ProceduralSprite, { id: "iron_sword", size: 32 }),
  createElement(ProceduralSprite, { id: "dragon", kind: "creature", size: 48 }),
  createElement(ProceduralSprite, { id: "steel_armor", kind: "armor", size: 64 }),
  createElement(ProceduralSprite, { id: "iron_ore", size: 32 }),
  createElement(ProceduralSprite, { id: "treasure_map", size: 32 }),
  createElement(ProceduralSprite, { id: "blue_gem", size: 32 }),
));
const gradientIds = [...spriteMarkup.matchAll(/id="(eldmere-(?:metal|glow)-[^"]+)"/g)].map(match => match[1]);
assert.equal(gradientIds.length, 12, "each procedural sprite defines two SVG gradients");
assert.equal(new Set(gradientIds).size, gradientIds.length, "procedural sprite gradient IDs are unique per instance");
assert.equal((spriteMarkup.match(/<svg/g) || []).length, 6, "all procedural glyph categories render");
// Every SVG paint-server reference must resolve to a gradient defined by that
// same server-rendered sprite collection; this catches stale hard-coded IDs.
const gradientRefs = [...spriteMarkup.matchAll(/url\(#([^)]*)\)/g)].map(match => match[1]);
assert.ok(gradientRefs.length >= 6, "procedural glyphs reference their generated gradients");
assert.ok(gradientRefs.every(id => gradientIds.includes(id)), "all SVG gradient references resolve to defined unique IDs");

console.log("PASS  sprite asset path mappings, aliases, casing and unknown-ID fallbacks");
