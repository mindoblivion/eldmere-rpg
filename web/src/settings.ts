// Settings manager for Eldmere: The Ninth Oath

export type VideoQuality = "low" | "medium" | "high" | "ultra";
export type ScreenFilter = "none" | "retro" | "vintage" | "crt";
// The game ships in English only. The type keeps one value so old saves that
// still hold "es" load as English instead of showing Spanish text.
export type Language = "en";

export interface GameSettings {
  videoQuality: VideoQuality;
  volumeMusic: number;
  volumeSfx: number;
  npcVoice: boolean; // Piper NPC lines, default on
  muted: boolean; // master mute, remembered between sessions
  screenFilter: ScreenFilter;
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
    xpTracker: true,
    idleNotifier: true,
    riddleHelper: true,
  },
};

export function loadSettings(): GameSettings {
  try {
    const saved = localStorage.getItem("dungeon_quest_settings");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        language: "en",
        socialAccounts: { ...DEFAULT_SETTINGS.socialAccounts, ...parsed.socialAccounts },
        plugins: { ...DEFAULT_SETTINGS.plugins, ...parsed.plugins },
      };
    }
  } catch (e) {
    console.error("Failed to load settings:", e);
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem("dungeon_quest_settings", JSON.stringify(settings));
  } catch (e) {
    console.error("Failed to save settings:", e);
  }
}
