// Plan guards — G1–G10 anti-grind and honesty audit (PLAN.md §11, Slice 0).
//
// Run with `npm run test:plan-guards`. The harness measures what today's data
// and code can prove and prints everything else as OPEN with a reason. It
// fails ONLY on invalid data or a regression (a drop chance outside (0,1], a
// missing item id, a quest gate over 30 kills, an expiry field, negative XP).
// OPEN is not green: it means the guard needs content that later slices add.
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
(globalThis as any).window = globalThis;

import "./seed";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { STORY_QUESTS } from "../src/storyEngine";
import {
  COMBAT_NPCS, SMELTING_CONFIG, CRAFTING_RECIPES, FLETCHING_RECIPES,
  HERBLORE_RECIPES, THIEVING_TARGETS, RESOURCES, BATTLE_HONOURS, getXpForLevel,
} from "../src/data/gameConfig";
import { ITEMS } from "../src/data/items";
import { LEDGER_REGIONS } from "../src/ledgers";

let failures = 0;
type Status = "PASS" | "FAIL" | "OPEN";
interface Guard { id: string; title: string; status: Status; detail: string; }
const guards: Guard[] = [];

function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

/** Run one guard. FAIL when any check inside it failed, else its own status. */
function guard(id: string, title: string, fn: () => { status: Status; detail: string }) {
  const before = failures;
  const r = fn();
  const status: Status = failures > before ? "FAIL" : r.status;
  guards.push({ id, title, status, detail: r.detail });
  console.log(`${status.padEnd(4)}  ${id} ${title} — ${r.detail}`);
}

const itemExists = (id: string) => typeof id === "string" && id.length > 0 && !!ITEMS[id];
const pct = (n: number) => `${Math.round(n * 10000) / 100}%`;

// ---------------------------------------------------------------- G1
guard("G1", "Time to first crafted tier (T1) ≤30 min", () => {
  const bronze = SMELTING_CONFIG.find(s => s.barId === "bronze_bar");
  check("G1: bronze bar is smeltable at Smithing 1", !!bronze && bronze.requiredLevel <= 1,
    bronze ? `req ${bronze.requiredLevel}` : "missing");
  check("G1: bronze dagger item exists", !!ITEMS["bronze_dagger"]);
  return {
    status: "OPEN" as Status,
    detail: "starter chain exists (bronze bar + bronze dagger); the ≤30 min clock is measured by `npm run test:first-ten`, not here",
  };
});

// ---------------------------------------------------------------- G2
guard("G2", "Max gap between unlocks ≤25 min (levels 1–50)", () => ({
  status: "OPEN",
  detail: "needs the scripted unlock-gap route probe (Slice 1); no route probe exists yet",
}));

// ---------------------------------------------------------------- G3
guard("G3", "Pure gathering for a new tier set ≤60 min (≤30 with commissions)", () => {
  // Recipe data validity + a measured smelt estimate at required level.
  for (const s of SMELTING_CONFIG) {
    check(`G3: smelt ${s.barId} is valid`, itemExists(s.barId) && s.xp > 0 && s.requiredLevel >= 1,
      `xp ${s.xp}, req ${s.requiredLevel}`);
    for (const ore of s.ores) {
      check(`G3: smelt input ${ore.itemId} exists`, itemExists(ore.itemId) && ore.qty > 0);
    }
  }
  for (const r of CRAFTING_RECIPES) {
    const ok = itemExists(r.outputItemId) && r.xp > 0 && r.reqLevel >= 1
      && r.inputs.length > 0 && r.inputs.every(i => itemExists(i.itemId) && i.qty > 0);
    check(`G3: crafting recipe ${r.id} is valid`, ok);
  }
  for (const r of FLETCHING_RECIPES) {
    const ok = itemExists(r.outputItemId) && r.xp > 0 && r.reqLevel >= 1
      && r.inputs.length > 0 && r.inputs.every(i => itemExists(i.itemId) && i.qty > 0);
    check(`G3: fletching recipe ${r.id} is valid`, ok);
  }
  for (const r of HERBLORE_RECIPES) {
    const ok = itemExists(r.resultId) && r.xp > 0 && r.levelReq >= 1
      && itemExists(r.herbId) && (r.secondaryId === "" || itemExists(r.secondaryId));
    check(`G3: herblore recipe ${r.id} is valid`, ok);
  }
  // Expected ticks at required level = baseIntervalTicks / lowChance per item
  // (printed resource data; ignores tool bonus and respawn wait).
  const ticksPer = (resId: string) => {
    const res = (RESOURCES as Record<string, any>)[resId];
    if (!res) return NaN;
    return res.baseIntervalTicks / res.lowChance;
  };
  const barTicks = (ores: { itemId: string; qty: number }[]) =>
    ores.reduce((sum, o) => {
      const resId = Object.keys(RESOURCES).find(k =>
        (RESOURCES as Record<string, any>)[k].rewardedItem === o.itemId);
      return sum + (resId ? ticksPer(resId) * o.qty : NaN);
    }, 0);
  const estimates = SMELTING_CONFIG.map(s => {
    const t = barTicks(s.ores);
    return { bar: s.barId, min: Number.isFinite(t) ? (t * 0.6) / 60 : NaN };
  }).filter(e => Number.isFinite(e.min));
  const smeltLine = estimates.map(e => `${e.bar} ~${e.min.toFixed(1)} min`).join(", ");
  console.log(`  G3 measured (pure gather for 1 bar, req level, no tool bonus): ${smeltLine}`);
  return {
    status: "OPEN" as Status,
    detail: `recipe data valid; only the bronze→steel smelt chain exists, no tier sets T2+ and no commissions yet (Slice 1–2)`,
  };
});

// ---------------------------------------------------------------- G4
guard("G4", "Required drops 100% or pity ≤3 (boss mats) / ≤50 (cosmetics)", () => {
  let npcCount = 0, rows = 0, below100 = 0, bosses = 0;
  const bad: string[] = [];
  for (const [id, npc] of Object.entries(COMBAT_NPCS) as [string, any][]) {
    const table: any[] = npc.dropTable ?? [];
    if (table.length > 0) npcCount++;
    if (npc.isBoss) bosses++;
    for (const row of table) {
      rows++;
      if (!(typeof row.chance === "number" && row.chance > 0 && row.chance <= 1)) {
        bad.push(`${id}:${row.itemId} chance ${row.chance}`);
      }
      if (!itemExists(row.itemId)) bad.push(`${id}: unknown item ${row.itemId}`);
      if (!(row.qtyMin >= 1 && row.qtyMax >= row.qtyMin)) bad.push(`${id}:${row.itemId} qty ${row.qtyMin}–${row.qtyMax}`);
      if (row.chance < 1) below100++;
    }
    for (const always of npc.alwaysDrops ?? []) {
      if (!itemExists(always)) bad.push(`${id}: alwaysDrops unknown ${always}`);
    }
  }
  for (const t of THIEVING_TARGETS) {
    for (const row of t.lootTable as any[]) {
      if (!(row.chance > 0 && row.chance <= 1)) bad.push(`thieving ${t.id}:${row.itemId} chance ${row.chance}`);
      if (!itemExists(row.itemId)) bad.push(`thieving ${t.id}: unknown item ${row.itemId}`);
    }
  }
  check("G4: every drop chance is in (0,1] and every item id exists", bad.length === 0,
    bad.length === 0 ? `${rows} rows` : bad.slice(0, 5).join("; "));
  console.log(`  G4 measured: ${npcCount} mobs with drops (${bosses} bosses), ${rows} drop rows, ${below100} below 100%`);
  return {
    status: "OPEN" as Status,
    detail: "no pity fields exist in any drop table yet; pity ≤3/≤50 arrives with saved counters in Slice 1/4",
  };
});

// ---------------------------------------------------------------- G5
guard("G5", "Fetch quest quantities ≤12 items or ≥50% drop / guaranteed nodes", () => {
  const over: string[] = [];
  const malformed: string[] = [];
  let itemObjectives = 0;
  for (const q of STORY_QUESTS) {
    for (const o of q.objectives) {
      if (o.kind !== "item") continue;
      itemObjectives++;
      const n = o.countNeeded ?? 0;
      if (!o.target || !itemExists(o.target) || !Number.isInteger(n) || n < 1) {
        malformed.push(`${q.id}: item objective malformed (target ${o.target}, count ${o.countNeeded})`);
      } else if (n > 12) {
        over.push(`"${q.title}" needs ${n}× ${ITEMS[o.target].name}`);
      }
    }
  }
  check("G5: quest item objectives are well formed", malformed.length === 0, malformed.slice(0, 5).join("; "));
  for (const line of over) console.log(`  G5 finding (pre-existing authored quest): ${line}`);
  console.log(`  G5 measured: ${itemObjectives} item objectives in ${STORY_QUESTS.length} quests, ${over.length} over 12`);
  if (over.length > 0) {
    return {
      status: "OPEN" as Status,
      detail: `${over.length} existing quest(s) ask for more than 12 of one item: ${over.join("; ")}`,
    };
  }
  return { status: "PASS" as Status, detail: `every item objective asks for ≤12 (checked ${itemObjectives})` };
});

// ---------------------------------------------------------------- G6
guard("G6", "XP below band: floor 40%, never 0, no silent decay", () => {
  const enginePath = resolve(dirname(fileURLToPath(import.meta.url)), "../src/engine.ts");
  const src = readFileSync(enginePath, "utf8");
  const earlyRule = /const early = \(player\.combatLevel \?\? 3\) < 20 \? 4 : 1;/.test(src);
  check("G6: early combat XP multiplier rule is present in engine.ts", earlyRule);
  const zeroRule = /xp\s*\*\s*0(?!\.)/.test(src);
  check("G6: no multiply-XP-by-zero rule in engine.ts", !zeroRule);
  return {
    status: "OPEN" as Status,
    detail: "no level-band XP floor yet; current rule gives 4x combat XP under combat 20 and 1x after, never 0. The 40% below-band floor arrives with zone bands (Slice 1)",
  };
});

// ---------------------------------------------------------------- G7
guard("G7", "Coins/hour: commissions/bosses > market > raw grinding", () => ({
  status: "OPEN",
  detail: "commissions and the order board arrive in Slice 2; the Grand Market simulation exists but has nothing to rank against yet",
}));

// ---------------------------------------------------------------- G8
guard("G8", "Skill 50 ≈ 6–10 h mixed; T7 needs skill 70, never 99", () => {
  let monotonic = true;
  for (let lvl = 2; lvl <= 99; lvl++) {
    if (!(getXpForLevel(lvl) > getXpForLevel(lvl - 1))) monotonic = false;
  }
  check("G8: XP curve is strictly monotonic 1→99", monotonic);
  const xp50 = getXpForLevel(50), xp70 = getXpForLevel(70), xp99 = getXpForLevel(99);
  check("G8: level 99 cap is 13,034,431 XP", xp99 === 13034431, String(xp99));
  console.log(`  G8 measured: XP to 50 = ${xp50.toLocaleString("en-US")}, to 70 = ${xp70.toLocaleString("en-US")}, to 99 = ${xp99.toLocaleString("en-US")}`);
  console.log(`  G8 measured: 50→99 costs ${(xp99 / xp50).toFixed(1)}× the XP of 1→50 (the long tail)`);
  return {
    status: "OPEN" as Status,
    detail: "curve printed; the 6–10 h pace and T7-at-70 gate cannot be measured until tier recipes exist (Slice 1/4)",
  };
});

// ---------------------------------------------------------------- G9
guard("G9", "No story or tier gate needs >30 kills of one family", () => {
  let maxQuestKill = 0;
  const over: string[] = [];
  for (const q of STORY_QUESTS) {
    for (const o of q.objectives) {
      if (o.kind !== "kill") continue;
      const n = o.countNeeded ?? 0;
      if (n > maxQuestKill) maxQuestKill = n;
      if (n > 30) over.push(`${q.id} needs ${n}× ${o.target}`);
    }
  }
  check("G9: no quest kill objective exceeds 30", over.length === 0, over.join("; "));
  const maxHonour = Math.max(0, ...BATTLE_HONOURS.map(h => h.reqKc));
  let maxLedgerKc = 0;
  const walk = (c: any): void => {
    if (!c || typeof c !== "object") return;
    if (c.kind === "kc" && typeof c.count === "number") maxLedgerKc = Math.max(maxLedgerKc, c.count);
    if (Array.isArray(c.checks)) c.checks.forEach(walk);
  };
  for (const region of LEDGER_REGIONS) {
    for (const tier of Object.values(region.tiers)) {
      for (const task of tier.tasks) walk(task.check);
    }
  }
  console.log(`  G9 measured: max quest kill objective ${maxQuestKill}, max Battle Honour ${maxHonour}, max ledger kill task ${maxLedgerKc}`);
  if (maxHonour > 30) {
    check("G9: no Battle Honour asks for more than 30 kills", false, `max ${maxHonour}`);
  }
  return {
    status: "PASS" as Status,
    detail: `max quest kill objective ${maxQuestKill} (limit 30); honours max ${maxHonour}, ledger tasks max ${maxLedgerKc}`,
  };
});

// ---------------------------------------------------------------- G10
guard("G10", "Nothing expires: no date/expiry fields; unfinished weeklies roll over", () => {
  const EXPIRY = /expire|expiry|deadline|endsAt|validUntil|expiresAt|expiresOn|seasonEnd/i;
  const hits: string[] = [];
  const seen = new WeakSet<object>();
  const scan = (value: unknown, path: string): void => {
    if (!value || typeof value !== "object") return;
    if (seen.has(value as object)) return;
    seen.add(value as object);
    if (Array.isArray(value)) {
      value.forEach((v, i) => scan(v, `${path}[${i}]`));
      return;
    }
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (EXPIRY.test(k)) hits.push(`${path}.${k}`);
      scan(v, `${path}.${k}`);
    }
  };
  scan(STORY_QUESTS, "STORY_QUESTS");
  scan(LEDGER_REGIONS, "LEDGER_REGIONS");
  scan(BATTLE_HONOURS, "BATTLE_HONOURS");
  check("G10: no expiry-like field in quests, ledgers or honours data", hits.length === 0, hits.slice(0, 5).join("; "));
  return {
    status: "OPEN" as Status,
    detail: "no expiring fields in authored data; no weekly system exists yet, so the catch-up pool lands in Slice 5",
  };
});

// ---------------------------------------------------------------- table
const counts = { PASS: 0, FAIL: 0, OPEN: 0 };
for (const g of guards) counts[g.status]++;
console.log("\n=== Plan guards (PLAN.md §11) ===");
for (const g of guards) {
  console.log(`${g.id.padEnd(4)} ${g.status.padEnd(4)} ${g.title}`);
  console.log(`      ${g.detail}`);
}
console.log(`\nSummary: ${counts.PASS} PASS, ${counts.FAIL} FAIL, ${counts.OPEN} OPEN`);
if (counts.FAIL > 0) {
  console.log("Plan guards FAILED.");
  process.exit(1);
}
console.log("Plan guards passed (no invalid data or regressions; OPEN items need later slices).");
