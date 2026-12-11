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
  screenFilter: ScreenFilter;
  // Cuts bobbing, drifting sparks and rising damage numbers. Default comes
  // from the phone's own reduce-motion setting on first load.
  reduceMotion: boolean;
  showFps: boolean; // small frame-rate readout, off by default
  autoEat: boolean; // eat the best food under half health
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
  screenFilter: "none",
  reduceMotion: false,
  showFps: false,
  autoEat: false,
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
  } catch {
    return false;
  }
}

export function loadSettings(): GameSettings {
  try {
    const saved = localStorage.getItem("dungeon_quest_settings");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        // A saved choice wins; else follow the phone.
        reduceMotion: typeof parsed.reduceMotion === "boolean" ? parsed.reduceMotion : prefersReducedMotion(),
        // A hand-edited file must not give the HUD an unknown size.
        textScale: TEXT_SCALES.includes(parsed.textScale) ? parsed.textScale : "normal",
        batterySaver: parsed.batterySaver === true,
        debugHud: parsed.debugHud === true,
        language: "en",
        socialAccounts: { ...DEFAULT_SETTINGS.socialAccounts, ...parsed.socialAccounts },
        plugins: { ...DEFAULT_SETTINGS.plugins, ...parsed.plugins },
      };
    }
  } catch (e) {
    console.error("Failed to load settings:", e);
  }
  return { ...DEFAULT_SETTINGS, reduceMotion: prefersReducedMotion() };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem("dungeon_quest_settings", JSON.stringify(settings));
  } catch (e) {
    console.error("Failed to save settings:", e);
  }
}
