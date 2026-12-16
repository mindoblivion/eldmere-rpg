export interface NewHeroStartupChoices {
  name: string;
  characterClass: string;
  emoji: string;
}

/**
 * Title-screen choices are only a character-creation input. Once a valid
 * profile exists, its saved identity must remain authoritative on every
 * subsequent launch.
 */
export function getNewHeroStartupChoices(
  hasExistingSave: boolean,
  requested: { name?: string; characterClass?: string; emoji?: string },
): NewHeroStartupChoices | null {
  if (hasExistingSave) return null;
  return {
    name: requested.name?.trim() || "Adventurer",
    characterClass: requested.characterClass || "Wizard",
    emoji: requested.emoji || "🧙‍♂️",
  };
}
