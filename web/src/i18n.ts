// i18n.ts — the game is English only.
//
// Spanish was removed on request: no Spanish text can show in the English
// game. t() is kept so the dialog code does not change: it returns the English
// string unchanged. setLanguage() still exists for the settings call sites, but
// it always selects English.

export type Language = "en";

let current: Language = "en";

export function setLanguage(_lang?: string): void {
  current = "en";
  if (typeof document !== "undefined") document.documentElement.lang = current;
}

export function getLanguage(): Language {
  return current;
}

/** Translate one display string. The game is English only, so this is the identity. */
export function t(en: string): string {
  return en;
}
