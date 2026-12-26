// Lane E regressions (Dec 26 2026): verified bugs, each reproduced
// against merged/ before the fix.
// Run: esbuild tests/lane-e-regressions.ts --bundle --platform=node
//      --format=esm --outfile=dist-test/lane-e-regressions.mjs &&
//      node dist-test/lane-e-regressions.mjs
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import { readFileSync } from "node:fs";
import { createInitialState, addToInventory, countItem, consumeItem } from "../src/engine";
import { talkTutorialNpc } from "../src/quests";
import { getItem, ITEMS } from "../src/data/items";
import { COOKING_CONFIG } from "../src/data/gameConfig";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failures++;
}

// 1. Mining Tutor at step 5 must not skip the Combat Instructor report.
{
  const s = createInitialState();
  s.player.tutorialStep = 5;
  talkTutorialNpc(s, "npc_mining_tutor");
  check("mining tutor does not advance step 5", s.player.tutorialStep === 5,
    `step=${s.player.tutorialStep}`);
  talkTutorialNpc(s, "npc_combat_tutor");
  check("combat instructor advances step 5 -> 6", s.player.tutorialStep === 6);
}

// 2. Every cooking burntId is a real registered item (burnt_meat was not:
//    it rendered as the 📦 "burnt meat" unknown-item fallback, value 1).
for (const cfg of Object.values(COOKING_CONFIG)) {
  check(`cooking burnt item registered: ${cfg.burntId}`, !!ITEMS[cfg.burntId]);
}
check("burnt meat is worthless like burnt fish",
  getItem("burnt_meat").value === 0 && getItem("burnt_meat").name === "Burnt Meat");

// 3. Effect-less consumables are kept, not silently deleted by consumeItem.
for (const id of ["dexterous_prayer_scroll", "arcane_prayer_scroll",
  "wilderness_loot_key", "pet_treat", "oath_sigil_hearth",
  "reward_casket_master", "house_teleport_tab"]) {
  const s = createInitialState();
  s.player.inventory = s.player.inventory.map(() => null);
  addToInventory(s.player, id, 1);
  consumeItem(s, s.player.inventory.findIndex(x => x?.itemId === id));
  check(`consumeItem keeps ${id}`, countItem(s.player, id) === 1);
}
// ...while real food still eats.
{
  const s = createInitialState();
  s.player.inventory = s.player.inventory.map(() => null);
  addToInventory(s.player, "bread", 1);
  s.player.hp = 1;
  consumeItem(s, s.player.inventory.findIndex(x => x?.itemId === "bread"));
  check("consumeItem still eats bread and heals",
    countItem(s.player, "bread") === 0 && s.player.hp > 1, `hp=${s.player.hp}`);
}

// 4. Quick Eat only ever picks healing food (source guard: Hud.tsx is a
//    component, and isPotion is set on no item, so the old predicate
//    matched caskets/scrolls/potions as "food").
{
  const hud = readFileSync(new URL("../src/Hud.tsx", import.meta.url), "utf8");
  check("quick-eat predicate requires healAmount",
    !hud.includes("(it.isConsumable || it.healAmount) && !it.isPotion")
    && (hud.match(/\(it\.healAmount \?\? 0\) > 0/g) ?? []).length >= 2);
}

if (failures) { console.log(`\n${failures} lane-e check(s) FAILED`); process.exit(1); }
console.log("\nAll lane-e regression checks passed.");
