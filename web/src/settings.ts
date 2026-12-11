// Settings manager for Eldmere: The Ninth Oath

export type VideoQuality = "low" | "medium" | "high" | "ultra";
export type ScreenFilter = "none" | "retro" | "vintage" | "crt";
// The game ships in English only. The type keeps one value so old saves that
// still hold "es" load as English instead of showing Spanish text.
export type Language = "en";
// Size of the HUD labels. "normal" is the shipped look.
export type TextScale = "normal" | "large" | "xlarge";
export const TEXT_SCALES: TextScale[] = ["normal", "large", "xlarge"];

export interface GameSettings {
  videoQuality: VideoQuality;
  volumeMusic: number;
  volumeSfx: number;
  npcVoice: boolean; // Piper NPC lines, default on
  muted: boolean; // master mute, remembered between sessions
  showFps: boolean; // FPS counter overlay, default off
  reduceMotion: boolean; // dampen screen shake / animated effects, default off
  autoEat: boolean; // auto-eat best food below half HP in combat, default off
  screenFilter: ScreenFilter;
  textScale: TextScale; // HUD label size for players who need bigger text
  batterySaver: boolean; // draw at 30 frames per second to save battery
  debugHud: boolean; // show a test button for the quest toast and the enemy panel
  playerName: string;
  language: Language; // always "en"
  socialAccounts: {
    gmail: boolean;
    apple: boolean;
    facebook: boolean;
    x: boolean;
    steam: boolean;
  };
  plugins: {
    trueTile: boolean;
    groundItems: boolean;
    entityHider: boolean;
    xpTracker: boolean;
    idleNotifier: boolean;
    riddleHelper: boolean;
  };
}

const DEFAULT_SETTINGS: GameSettings = {
  videoQuality: "high",
  volumeMusic: 70,
  volumeSfx: 80,
  npcVoice: true,
  muted: false,
  showFps: false,
  reduceMotion: false,
  autoEat: false,
  screenFilter: "none",
  textScale: "normal",
  batterySaver: false,
  debugHud: false,
  playerName: "Adventurer",
  language: "en",
  socialAccounts: {
    gmail: false,
    apple: false,
    facebook: false,
    x: false,
    steam: false,
  },
  plugins: {
    trueTile: true,
    groundItems: true,
    entityHider: false,
    xpTracker: false,
    idleNotifier: true,
    riddleHelper: true,
  },
};

/** The phone's own "reduce motion" setting, if it has one. */
function prefersReducedMotion(): boolean {
  try {
    return typeof window !== "undefined" && !!window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return false; }
}

const SETTINGS_KEY = "dungeon_quest_settings";

function boolRecord<T extends Record<string, boolean>>(defaults: T, value: any): T {
  const out = { ...defaults };
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of Object.keys(defaults) as (keyof T)[]) {
      if (typeof value[key as string] === "boolean") out[key] = value[key as string];
    }
  }
  return out;
}

function volume(value: any, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
}

/** Coerce untrusted stored settings to the declared shape, field by field. */
export function sanitizeSettings(value: any): GameSettings {
  const parsed = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    videoQuality: (["low", "medium", "high", "ultra"].includes(parsed.videoQuality)
      ? parsed.videoQuality : DEFAULT_SETTINGS.videoQuality) as VideoQuality,
    volumeMusic: volume(parsed.volumeMusic, DEFAULT_SETTINGS.volumeMusic),
    volumeSfx: volume(parsed.volumeSfx, DEFAULT_SETTINGS.volumeSfx),
    npcVoice: typeof parsed.npcVoice === "boolean" ? parsed.npcVoice : DEFAULT_SETTINGS.npcVoice,
    muted: typeof parsed.muted === "boolean" ? parsed.muted : DEFAULT_SETTINGS.muted,
    showFps: typeof parsed.showFps === "boolean" ? parsed.showFps : DEFAULT_SETTINGS.showFps,
    reduceMotion: typeof parsed.reduceMotion === "boolean" ? parsed.reduceMotion : prefersReducedMotion(),
    autoEat: typeof parsed.autoEat === "boolean" ? parsed.autoEat : DEFAULT_SETTINGS.autoEat,
    screenFilter: (["none", "retro", "vintage", "crt"].includes(parsed.screenFilter)
      ? parsed.screenFilter : DEFAULT_SETTINGS.screenFilter) as ScreenFilter,
    textScale: TEXT_SCALES.includes(parsed.textScale) ? parsed.textScale : "normal",
    batterySaver: parsed.batterySaver === true,
    debugHud: parsed.debugHud === true,
    playerName: typeof parsed.playerName === "string" && parsed.playerName.trim() !== ""
      ? parsed.playerName.slice(0, 32) : DEFAULT_SETTINGS.playerName,
    language: "en",
    socialAccounts: boolRecord(DEFAULT_SETTINGS.socialAccounts, parsed.socialAccounts),
    plugins: boolRecord(DEFAULT_SETTINGS.plugins, parsed.plugins),
  };
}

export function loadSettings(): GameSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return sanitizeSettings(JSON.parse(saved));
  } catch (e) {
    console.error("Failed to load settings:", e);
  }
  return sanitizeSettings(null);
}

export function saveSettings(settings: GameSettings): boolean {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
    return true;
  } catch (e) {
    console.error("Failed to save settings:", e);
    return false;
  }
}
