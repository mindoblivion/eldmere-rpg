export type CraftQualityTier = "FINE" | "MASTERWORK";

export interface CraftQualityRoll {
  tier: CraftQualityTier | null;
  nextPity: number;
  xpMultiplier: number;
  bonus: number;
}

/**
 * Recipe quality is intentionally modest: it rewards repeat crafting without
 * changing material costs or multiplying item output. Pity counts consecutive
 * crafts without a quality result for that recipe and is save-safe.
 */
export function rollCraftQuality(pity: number, random = Math.random): CraftQualityRoll {
  const safePity = Number.isFinite(pity) ? Math.max(0, Math.min(29, Math.floor(pity))) : 0;
  const roll = random();
  let tier: CraftQualityTier | null = null;

  if (safePity >= 29 || roll < 0.02) tier = "MASTERWORK";
  else if (safePity >= 9 || roll < 0.14) tier = "FINE";

  return {
    tier,
    nextPity: tier ? 0 : Math.min(29, safePity + 1),
    xpMultiplier: tier === "MASTERWORK" ? 1.35 : tier === "FINE" ? 1.15 : 1,
    bonus: tier === "MASTERWORK" ? 2 : tier === "FINE" ? 1 : 0,
  };
}

export function sanitizeCraftingQualityPity(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!/^[a-z0-9_]{1,80}$/.test(key) || typeof raw !== "number" || !Number.isFinite(raw)) continue;
    out[key] = Math.max(0, Math.min(29, Math.floor(raw)));
  }
  return out;
}
