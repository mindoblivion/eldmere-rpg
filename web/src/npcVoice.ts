/**
 * NPC voice lines — Piper TTS pack wired Dec 9, 2026 (Walter approved).
 *
 * 9 quest givers × 3 lines (first / repeat / state) as OGG under
 * `public/audio/voice/`, generated offline with pinned Piper v1.2.0 (MIT)
 * from public-domain voices (en_US-john-medium, en_US-ljspeech-medium).
 * EN audio only; Spanish UI keeps EN voice with ES text.
 *
 * Lazy: fetched on dialogue open, one clip at a time, stops on close.
 * Respects settings: `npcVoice: false` disables, volumeSfx sets level,
 * volumeSfx 0 silences. Bundled OGG keeps the game offline/zero-permission.
 */

import { loadSettings } from "./settings";

export type NpcVoiceKind = "first" | "repeat" | "state";

/** Entity type (NPC_DIALOGUE key) → voice-pack slug. */
export const NPC_VOICE_SLUGS: Record<string, string> = {
  npc_shopkeeper_weapons: "brian", // Guildmaster Brian
  npc_priest: "joshua", // Father Joshua
  npc_cook: "head-cook",
  npc_captain_bram: "bram",
  npc_slayer_master: "vannor",
  npc_grace: "wren",
  npc_seed_master: "martin",
  npc_kolvar: "kolvar",
  npc_ghost: "sella", // Sella the Restless Spirit
};

export function npcVoiceUrl(entityType: string, kind: NpcVoiceKind): string | null {
  const slug = NPC_VOICE_SLUGS[entityType];
  if (!slug) return null;
  return `${import.meta.env.BASE_URL}audio/voice/${slug}-${kind}.ogg`;
}

/** First dialogue with this NPC greets; later opens rotate repeat/state. */
const heard = new Set<string>();
const visits = new Map<string, number>();

export function npcVoiceKindForOpen(entityType: string): NpcVoiceKind {
  const count = (visits.get(entityType) ?? 0) + 1;
  visits.set(entityType, count);
  if (!heard.has(entityType)) {
    heard.add(entityType);
    return "first";
  }
  return count % 2 === 0 ? "state" : "repeat";
}

let current: HTMLAudioElement | null = null;

export function stopNpcVoice(): void {
  if (current) {
    const audio = current;
    current = null;
    audio.onended = null;
    audio.pause();
    // Detach + load() so the browser actually drops the buffered clip
    // instead of keeping it ready to resume.
    audio.removeAttribute("src");
    try { audio.load(); } catch { /* already detached */ }
  }
}

/**
 * Apply current settings to a clip that is already playing. Called by the
 * settings UI so toggling NPC Voices off (or SFX to 0) silences the line
 * immediately instead of letting it finish, and volume drags are live.
 */
export function syncNpcVoiceSettings(): void {
  if (!current) return;
  const settings = loadSettings();
  if (settings.npcVoice === false || !(settings.volumeSfx > 0)) {
    stopNpcVoice();
    return;
  }
  current.volume = Math.max(0, Math.min(1, settings.volumeSfx / 100));
}

let visibilityHooked = false;
function hookVisibilityStop(): void {
  if (visibilityHooked || typeof document === "undefined") return;
  visibilityHooked = true;
  // Backgrounding the tab/app should not leave an NPC talking to nobody.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopNpcVoice();
  });
  window.addEventListener("pagehide", stopNpcVoice);
}

export function playNpcVoice(entityType: string): boolean {
  // Check eligibility BEFORE advancing the first/repeat/state rotation, so
  // opening a dialogue while voices are off (or SFX muted) does not burn
  // the first greeting the player never heard.
  if (!NPC_VOICE_SLUGS[entityType] || typeof Audio === "undefined") return false;
  const settings = loadSettings();
  if (settings.npcVoice === false || !(settings.volumeSfx > 0)) return false;
  const kind = npcVoiceKindForOpen(entityType);
  const url = npcVoiceUrl(entityType, kind);
  if (!url) return false;
  stopNpcVoice();
  hookVisibilityStop();
  const audio = new Audio(url);
  audio.preload = "auto";
  audio.volume = Math.max(0, Math.min(1, settings.volumeSfx / 100));
  current = audio;
  audio.onended = () => {
    if (current === audio) current = null;
  };
  audio.onerror = () => {
    if (current === audio) current = null;
  };
  audio.play().catch(() => {
    if (current === audio) current = null;
  });
  return true;
}
