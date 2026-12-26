export interface StartupAppearance {
  hairStyle: "short" | "long" | "ponytail" | "spiky" | "bald";
  hairColor: string;
  skinColor: string;
  outfitColor: string;
  trimColor: string;
}

import { isOathMode, type OathMode } from "./oathModes";
export type { OathMode };
export interface NewHeroStartupChoices {
  oathMode: OathMode;
  name: string;
  characterClass: string;
  emoji: string;
  appearance: StartupAppearance;
}

export const DEFAULT_STARTUP_APPEARANCE: StartupAppearance = {
  hairStyle: "short",
  hairColor: "#4a3220",
  skinColor: "#e3b58f",
  outfitColor: "#a8382f",
  trimColor: "#e0c56a",
};

const HAIR_STYLES = ["short", "long", "ponytail", "spiky", "bald"] as const;
const HEX = /^#[0-9a-fA-F]{6}$/;
const color = (v: unknown, fallback: string) =>
  typeof v === "string" && HEX.test(v) ? v : fallback;

export function sanitizeStartupAppearance(v: Partial<StartupAppearance> | undefined): StartupAppearance {
  return {
    hairStyle: HAIR_STYLES.includes(v?.hairStyle as never) ? (v!.hairStyle as StartupAppearance["hairStyle"]) : DEFAULT_STARTUP_APPEARANCE.hairStyle,
    hairColor: color(v?.hairColor, DEFAULT_STARTUP_APPEARANCE.hairColor),
    skinColor: color(v?.skinColor, DEFAULT_STARTUP_APPEARANCE.skinColor),
    outfitColor: color(v?.outfitColor, DEFAULT_STARTUP_APPEARANCE.outfitColor),
    trimColor: color(v?.trimColor, DEFAULT_STARTUP_APPEARANCE.trimColor),
  };
}

/**
 * Title-screen choices are only a character-creation input. Once a valid
 * profile exists, its saved identity must remain authoritative on every
 * subsequent launch.
 */
export function getNewHeroStartupChoices(
  hasExistingSave: boolean,
  requested: { name?: string; characterClass?: string; emoji?: string; appearance?: Partial<StartupAppearance>; oathMode?: string },
): NewHeroStartupChoices | null {
  if (hasExistingSave) return null;
  return {
    oathMode: isOathMode(requested.oathMode) ? requested.oathMode : "standard",
    name: requested.name?.trim() || "Adventurer",
    characterClass: requested.characterClass || "Wizard",
    emoji: requested.emoji || "🧙‍♂️",
    appearance: sanitizeStartupAppearance(requested.appearance),
  };
}
