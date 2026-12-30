export type CraftQualityTier = "FINE" | "MASTERWORK";

export interface CraftQualityRoll {
  tier: CraftQualityTier | null;
  nextPity: number;
  xpMultiplier: number;
  bonus: number;
}


export function craftQualityChances(mastery: number): { fine: number; masterwork: number } {
  const safeMastery = Number.isFinite(mastery) ? Math.max(0, Math.floor(mastery)) : 0;
  const ranks = safeMastery >= 50 ? 3 : safeMastery >= 25 ? 2 : safeMastery >= 10 ? 1 : 0;
  return { fine: 0.12 + ranks * 0.01, masterwork: 0.02 + ranks * 0.005 };
}
/**
 * Recipe quality is intentionally modest: it rewards repeat crafting without
 * changing material costs or multiplying item output. Pity counts consecutive
 * crafts without a quality result for that recipe and is save-safe.
 */
export function rollCraftQuality(pity: number, random = Math.random, mastery = 0): CraftQualityRoll {
  const safePity = Number.isFinite(pity) ? Math.max(0, Math.min(29, Math.floor(pity))) : 0;
  const roll = random();
  const chances = craftQualityChances(mastery);
  let tier: CraftQualityTier | null = null;

  if (safePity >= 29 || roll < chances.masterwork) tier = "MASTERWORK";
  else if (safePity >= 9 || roll < chances.masterwork + chances.fine) tier = "FINE";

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

/** Save-safe count of successful crafts per recipe; capped against corrupt saves. */
export function sanitizeRecipeMastery(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!/^[a-z0-9_]{1,80}$/.test(key) || typeof raw !== "number" || !Number.isFinite(raw)) continue;
    out[key] = Math.max(0, Math.min(100_000, Math.floor(raw)));
  }
  return out;
}
