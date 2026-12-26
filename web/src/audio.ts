// Procedural Web Audio API Sound and Music Synthesizer for Eldmere: The Ninth Oath

/** Stop every one-shot source already scheduled before the app backgrounds. */
export function stopScheduledAudioNodes<T extends { stop: () => void }>(nodes: Set<T>): void {
  for (const node of nodes) {
    try { node.stop(); } catch (_e) { /* an already-ended source is harmless */ }
  }
  nodes.clear();
}

/** Shared gate for one-shot effects: never queue sounds while muted or backgrounded. */
export function canPlayAudio(isMuted: boolean, isPausedForBackground: boolean, sfxVolume: number = 1): boolean {
  return !isMuted && !isPausedForBackground && Number.isFinite(sfxVolume) && sfxVolume > 0;
}

/** Do not allocate or resume Web Audio while the page is hidden/backgrounded. */
export function canInitializeAudio(isPausedForBackground: boolean, visibilityState: string): boolean {
  return !isPausedForBackground && visibilityState !== "hidden";
}

/** Resume may lazily create the context only when an unmuted track is still desired. */
export function shouldInitializeAudioOnResume(isMusicPlaying: boolean, isMuted: boolean): boolean {
  return isMusicPlaying && !isMuted;
}

/** Clamp slider volume while preserving the last safe value for invalid inputs. */
export function clampAudioVolume(value: number, fallback: number = 0): number {
  const safeFallback = Number.isFinite(fallback) ? Math.max(0, Math.min(1, fallback)) : 0;
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : safeFallback;
}

/**
 * Lantern relight stinger (Lantern Oath): a soft glass strike, a warm
 * fifth swelling under it, then two quiet sparkle notes — under a second,
 * quieter than the quest fanfare, because relighting is a moment, not a
 * victory. Pure data so tests can pin length/volume; playback goes
 * through blip(), so master mute, SFX volume and background suspension
 * all gate it exactly like every other one-shot.
 */
export const LANTERN_RELIGHT_NOTES: ReadonlyArray<{
  type: OscillatorType; f0: number; f1: number; dur: number; vol: number; delay: number;
}> = [
  { type: "triangle", f0: 1568, f1: 1319, dur: 0.28, vol: 0.14, delay: 0 },
  { type: "sine", f0: 523.25, f1: 523.25, dur: 0.55, vol: 0.16, delay: 0.04 },
  { type: "sine", f0: 783.99, f1: 783.99, dur: 0.55, vol: 0.12, delay: 0.04 },
  { type: "sine", f0: 1046.5, f1: 1046.5, dur: 0.3, vol: 0.1, delay: 0.22 },
  { type: "sine", f0: 1568, f1: 1568, dur: 0.36, vol: 0.08, delay: 0.36 },
];
/**
 * Step Sideways stinger (Wave A): stepping into the Gloom is a glassy
 * fifth falling away under a low swell; stepping back out is the same
 * shape rising into warmth. Under a second, quieter than the quest
 * fanfare. Pure data so tests can pin length/volume; playback goes
 * through blip(), so master mute, SFX volume and background
 * suspension gate it exactly like every other one-shot.
 */
export const SIDEWAYS_IN_NOTES: typeof LANTERN_RELIGHT_NOTES = [
  { type: "sine", f0: 1046.5, f1: 523.25, dur: 0.5, vol: 0.12, delay: 0 },
  { type: "triangle", f0: 698.46, f1: 349.23, dur: 0.55, vol: 0.1, delay: 0.05 },
  { type: "sine", f0: 130.81, f1: 98, dur: 0.7, vol: 0.14, delay: 0.08 },
  { type: "sine", f0: 1568, f1: 1174.66, dur: 0.3, vol: 0.05, delay: 0.3 },
];
export const SIDEWAYS_OUT_NOTES: typeof LANTERN_RELIGHT_NOTES = [
  { type: "sine", f0: 523.25, f1: 1046.5, dur: 0.45, vol: 0.11, delay: 0 },
  { type: "triangle", f0: 349.23, f1: 698.46, dur: 0.5, vol: 0.09, delay: 0.05 },
  { type: "sine", f0: 196, f1: 261.63, dur: 0.6, vol: 0.12, delay: 0.08 },
  { type: "sine", f0: 1318.51, f1: 1568, dur: 0.32, vol: 0.06, delay: 0.28 },
];
/** Reading a Wisp Note: two soft glass notes; a trickster giggles up. */
export const WISP_READ_NOTES: typeof LANTERN_RELIGHT_NOTES = [
  { type: "sine", f0: 1318.51, f1: 1318.51, dur: 0.22, vol: 0.08, delay: 0 },
  { type: "sine", f0: 1760, f1: 1760, dur: 0.3, vol: 0.06, delay: 0.1 },
];
export const WISP_TRICKSTER_NOTES: typeof LANTERN_RELIGHT_NOTES = [
  { type: "sine", f0: 1568, f1: 1760, dur: 0.1, vol: 0.07, delay: 0 },
  { type: "sine", f0: 1760, f1: 2093, dur: 0.1, vol: 0.07, delay: 0.09 },
  { type: "sine", f0: 2093, f1: 2637, dur: 0.16, vol: 0.06, delay: 0.18 },
];

/** Placing a lantern down: one low wooden tap, no melody. */
export const LANTERN_PLACE_NOTES: typeof LANTERN_RELIGHT_NOTES = [
  { type: "triangle", f0: 220, f1: 140, dur: 0.12, vol: 0.16, delay: 0 },
  { type: "sine", f0: 659.25, f1: 659.25, dur: 0.18, vol: 0.07, delay: 0.05 },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTrack: string | null = null;
  private isMusicPlaying = false;
  private isMuted = false;
  private isPausedForBg = false;
  private musicInterval: any = null;
  private musicVolume = 0.7; // matches settings defaults (70/80)
  private sfxVolume = 0.8;
  /** Reused short noise sample for tactile impact transients; allocated once. */
  private impactNoiseBuffer: AudioBuffer | null = null;
  /** One-shot SFX sources may be scheduled ahead; stop them before resuming a suspended context. */
  private activeSfxNodes = new Set<AudioScheduledSourceNode>();

  private trackSfxNode(node: AudioScheduledSourceNode) {
    this.activeSfxNodes.add(node);
    node.addEventListener("ended", () => this.activeSfxNodes.delete(node), { once: true });
  }

  private init() {
    if (!canInitializeAudio(this.isPausedForBg, typeof document === "undefined" ? "visible" : document.visibilityState)) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.isMuted ? 0 : this.sfxVolume * 0.35;
        this.sfxGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.isMuted ? 0 : this.musicVolume * 0.18;
        this.musicGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === "suspended" && !this.isPausedForBg) {
      this.ctx.resume().catch(() => {});
    }
  }

  public suspendForBackground() {
    this.isPausedForBg = true;
    stopScheduledAudioNodes(this.activeSfxNodes);
    try {
      if (this.ctx && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
    } catch (_e) {}
  }

  public resumeFromBackground() {
    this.isPausedForBg = false;
    try {
      if (!this.ctx && shouldInitializeAudioOnResume(this.isMusicPlaying, this.isMuted)) this.init();
      if (this.ctx && this.ctx.state === "suspended" && !this.isMuted) {
        this.ctx.resume().catch(() => {});
      }
    } catch (_e) {}
  }

  /** Call from the first real tap: mobile browsers start audio only after one. */
  public unlock() { this.init(); }

  public playAttackSound(style: "melee" | "ranged" | "magic" | "spec" = "melee") {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;

      if (style === "melee") {
        // Swift sword swoosh
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.1);
      } else if (style === "ranged") {
        // Bow string twang
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.12);
      } else if (style === "magic") {
        // Rising arcane charge (was silently unimplemented)
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.14);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.14);
      } else if (style === "spec") {
        // Resonant special strike
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.2);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.2);
      }
    } catch (_e) {}
  }

  public playHitSound(isSpec = false, isDamageToPlayer = false) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      if (isDamageToPlayer) {
        osc.type = "square";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.12);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      } else {
        osc.type = isSpec ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(isSpec ? 500 : 260, now);
        osc.frequency.exponentialRampToValueAtTime(isSpec ? 110 : 70, now + 0.14);
        gain.gain.setValueAtTime(isSpec ? 0.35 : 0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
      }

      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(now);
      osc.stop(now + 0.15);

      // A short filtered noise transient adds the sharp "contact" layer that
      // pure oscillators lack. Cache the sample so repeated combat hits do not
      // allocate a new PCM buffer every time.
      if (!this.impactNoiseBuffer) {
        const sampleRate = this.ctx.sampleRate;
        const frames = Math.max(1, Math.floor(sampleRate * 0.065));
        this.impactNoiseBuffer = this.ctx.createBuffer(1, frames, sampleRate);
        const samples = this.impactNoiseBuffer.getChannelData(0);
        for (let i = 0; i < frames; i += 1) {
          const envelope = Math.pow(1 - i / frames, 2.4);
          samples[i] = (Math.random() * 2 - 1) * envelope;
        }
      }
      const noise = this.ctx.createBufferSource();
      const impactFilter = this.ctx.createBiquadFilter();
      const impactGain = this.ctx.createGain();
      noise.buffer = this.impactNoiseBuffer;
      impactFilter.type = "bandpass";
      impactFilter.frequency.setValueAtTime(
        isDamageToPlayer ? 720 : isSpec ? 2350 : 1550,
        now,
      );
      impactFilter.Q.setValueAtTime(isSpec ? 0.9 : 1.25, now);
      impactGain.gain.setValueAtTime(isDamageToPlayer ? 0.15 : isSpec ? 0.19 : 0.12, now);
      impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      noise.connect(impactFilter);
      impactFilter.connect(impactGain);
      impactGain.connect(this.sfxGain);
      this.trackSfxNode(noise); noise.start(now);
      noise.stop(now + 0.065);
    } catch (_e) {}
  }

  public playMagicCast(spellId: string) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      osc.type = "sine";

      if (spellId === "glacial_barrage") {
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.linearRampToValueAtTime(1760, now + 0.15);
        osc.frequency.linearRampToValueAtTime(330, now + 0.35);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.35);
      } else if (spellId === "fire_blast") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.2);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.2);
      } else {
        // Wind strike
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.15);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (_e) {}
  }

  public playPotionDrink() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;
      // Dual glug bubble
      [420, 560].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        osc.frequency.linearRampToValueAtTime(freq + 140, now + idx * 0.08 + 0.06);
        gain.gain.setValueAtTime(0.22, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.08 + 0.07);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.07);
      });
    } catch (_e) {}
  }

  public playEatFood() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(now);
      osc.stop(now + 0.08);
    } catch (_e) {}
  }

  public playPrayerSound() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.25); // C6
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(now);
      osc.stop(now + 0.25);
    } catch (_e) {}
  }

  public playFarmingAction() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(now);
      osc.stop(now + 0.12);
    } catch (_e) {}
  }

  public playMinigameWave() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const notes = [220, 277.18, 329.63, 440]; // A3, C#4, E4, A4 horn
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.28, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.3);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.3);
      });
    } catch (_e) {}
  }

  public playBossRoar() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.2);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.5);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(now);
      osc.stop(now + 0.5);
    } catch (_e) {}
  }

  public playBossPhaseChange() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;
      // Low ominous brass war-horn
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = "sawtooth";
      osc1.frequency.setValueAtTime(65.41, now); // C2
      osc1.frequency.linearRampToValueAtTime(82.41, now + 0.3); // E2
      osc1.frequency.exponentialRampToValueAtTime(49.00, now + 0.9); // G1
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
      osc1.connect(gain1);
      gain1.connect(this.sfxGain);
      this.trackSfxNode(osc1); osc1.start(now);
      osc1.stop(now + 0.9);

      // Rising alert shimmer
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(220, now + 0.1);
      osc2.frequency.exponentialRampToValueAtTime(880, now + 0.5);
      gain2.gain.setValueAtTime(0.2, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(this.sfxGain);
      this.trackSfxNode(osc2); osc2.start(now + 0.1);
      osc2.stop(now + 0.5);
    } catch (_e) {}
  }

  public playSkillSound(skill: string) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const now = this.ctx.currentTime;

      if (skill === "Woodcutting") {
        // Deep axe thud + splinter crackle
        const oscThud = this.ctx.createOscillator();
        const gainThud = this.ctx.createGain();
        oscThud.type = "triangle";
        oscThud.frequency.setValueAtTime(140, now);
        oscThud.frequency.exponentialRampToValueAtTime(45, now + 0.09);
        gainThud.gain.setValueAtTime(0.26, now);
        gainThud.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
        oscThud.connect(gainThud);
        gainThud.connect(this.sfxGain);
        this.trackSfxNode(oscThud); oscThud.start(now);
        oscThud.stop(now + 0.09);

        // Splinter snap
        const oscSnap = this.ctx.createOscillator();
        const gainSnap = this.ctx.createGain();
        oscSnap.type = "square";
        oscSnap.frequency.setValueAtTime(650, now + 0.02);
        oscSnap.frequency.exponentialRampToValueAtTime(120, now + 0.07);
        gainSnap.gain.setValueAtTime(0.12, now + 0.02);
        gainSnap.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
        oscSnap.connect(gainSnap);
        gainSnap.connect(this.sfxGain);
        this.trackSfxNode(oscSnap); oscSnap.start(now + 0.02);
        oscSnap.stop(now + 0.07);
      } else if (skill === "Mining") {
        // Metallic pickaxe chime (high ping + resonant ring)
        const oscPing = this.ctx.createOscillator();
        const gainPing = this.ctx.createGain();
        oscPing.type = "triangle";
        oscPing.frequency.setValueAtTime(1864, now);
        oscPing.frequency.exponentialRampToValueAtTime(932, now + 0.14);
        gainPing.gain.setValueAtTime(0.28, now);
        gainPing.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        oscPing.connect(gainPing);
        gainPing.connect(this.sfxGain);
        this.trackSfxNode(oscPing); oscPing.start(now);
        oscPing.stop(now + 0.14);

        const oscSub = this.ctx.createOscillator();
        const gainSub = this.ctx.createGain();
        oscSub.type = "sine";
        oscSub.frequency.setValueAtTime(466, now);
        oscSub.frequency.exponentialRampToValueAtTime(160, now + 0.1);
        gainSub.gain.setValueAtTime(0.18, now);
        gainSub.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        oscSub.connect(gainSub);
        gainSub.connect(this.sfxGain);
        this.trackSfxNode(oscSub); oscSub.start(now);
        oscSub.stop(now + 0.1);
      } else if (skill === "Smithing") {
        // Ringing anvil chime + hammer strike
        const oscAnvil = this.ctx.createOscillator();
        const gainAnvil = this.ctx.createGain();
        oscAnvil.type = "sine";
        oscAnvil.frequency.setValueAtTime(1174, now); // D6
        gainAnvil.gain.setValueAtTime(0.26, now);
        gainAnvil.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        oscAnvil.connect(gainAnvil);
        gainAnvil.connect(this.sfxGain);
        this.trackSfxNode(oscAnvil); oscAnvil.start(now);
        oscAnvil.stop(now + 0.22);

        const oscStrike = this.ctx.createOscillator();
        const gainStrike = this.ctx.createGain();
        oscStrike.type = "square";
        oscStrike.frequency.setValueAtTime(320, now);
        oscStrike.frequency.exponentialRampToValueAtTime(90, now + 0.08);
        gainStrike.gain.setValueAtTime(0.2, now);
        gainStrike.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        oscStrike.connect(gainStrike);
        gainStrike.connect(this.sfxGain);
        this.trackSfxNode(oscStrike); oscStrike.start(now);
        oscStrike.stop(now + 0.08);
      } else if (skill === "Fishing") {
        // Water splash sweep + droplet plop
        const oscSplash = this.ctx.createOscillator();
        const gainSplash = this.ctx.createGain();
        oscSplash.type = "sine";
        oscSplash.frequency.setValueAtTime(520, now);
        oscSplash.frequency.linearRampToValueAtTime(220, now + 0.15);
        gainSplash.gain.setValueAtTime(0.22, now);
        gainSplash.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        oscSplash.connect(gainSplash);
        gainSplash.connect(this.sfxGain);
        this.trackSfxNode(oscSplash); oscSplash.start(now);
        oscSplash.stop(now + 0.15);

        const oscDrop = this.ctx.createOscillator();
        const gainDrop = this.ctx.createGain();
        oscDrop.type = "sine";
        oscDrop.frequency.setValueAtTime(740, now + 0.08);
        oscDrop.frequency.exponentialRampToValueAtTime(380, now + 0.18);
        gainDrop.gain.setValueAtTime(0.18, now + 0.08);
        gainDrop.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
        oscDrop.connect(gainDrop);
        gainDrop.connect(this.sfxGain);
        this.trackSfxNode(oscDrop); oscDrop.start(now + 0.08);
        oscDrop.stop(now + 0.18);
      } else if (skill === "Cooking") {
        // Sizzling pan crackle
        [380, 520, 710, 940].forEach((freq, idx) => {
          if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, now + idx * 0.04);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + idx * 0.04 + 0.06);
          gain.gain.setValueAtTime(0.12, now + idx * 0.04);
          gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.04 + 0.06);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          this.trackSfxNode(osc); osc.start(now + idx * 0.04);
          osc.stop(now + idx * 0.04 + 0.06);
        });
      } else if (skill === "Firemaking") {
        // Flame whoosh + flare
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.linearRampToValueAtTime(320, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.22);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.22);
      } else if (skill === "Fletching" || skill === "Crafting") {
        // Wood shave / bowstring twang
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.12);
      } else if (skill === "Herbalism" || skill === "Farming") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.12);
      } else if (skill === "Construction") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.15);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.15);
      } else if (skill === "Agility") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(700, now + 0.15);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.15);
      } else {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch (_e) {}
  }

  public playConstructionHammer() {
    this.playSkillSound("Construction");
  }

  public playAgilityJump() {
    this.playSkillSound("Agility");
  }

  public playRiddleCompletion() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.25, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.09 + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.2);
      });
    } catch (_e) {}
  }

  public playEmberwildsAlarm() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.3);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(now);
      osc.stop(now + 0.3);
    } catch (_e) {}
  }

  public playPetTrick() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const notes = [659.25, 783.99, 1046.50];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.25, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.2);
      });
    } catch (_e) {}
  }

  public playLevelUpJingle() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.3, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.12 + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.25);
      });
    } catch (_e) {}
  }

  public playQuestCompleteFanfare() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const notes = [440, 554.37, 659.25, 880, 783.99, 880];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.15);
        gain.gain.setValueAtTime(0.25, now + idx * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.15 + 0.3);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this.trackSfxNode(osc); osc.start(now + idx * 0.15);
        osc.stop(now + idx * 0.15 + 0.3);
      });
    } catch (_e) {}
  }

  // jsfxr-style procedural additions (original, zero asset bytes):
  // UI click, coin pickup, player death, denied/error.
  private blip(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || !canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const at = this.ctx.currentTime + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(f0, at);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), at + dur);
      gain.gain.setValueAtTime(vol, at);
      gain.gain.exponentialRampToValueAtTime(0.01, at + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.trackSfxNode(osc); osc.start(at);
      osc.stop(at + dur);
    } catch (_e) {}
  }
  public playUiClick() { this.blip("triangle", 700, 500, 0.05, 0.12); }
  public playCoinPickup() { this.blip("square", 988, 988, 0.06, 0.12); this.blip("square", 1319, 1319, 0.12, 0.12, 0.06); }
  public playPickup() { this.blip("sine", 520, 780, 0.08, 0.14); }
  public playPlayerDeath() { this.blip("sawtooth", 320, 55, 0.7, 0.3); this.blip("triangle", 160, 40, 0.7, 0.25, 0.05); }
  public playError() { this.blip("square", 160, 110, 0.14, 0.16); }


  /** Lantern stinger: "relight" for kindling, "place" for setting it down. */
  public playLanternStinger(kind: "relight" | "place" = "relight") {
    if (!canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
    const notes = kind === "place" ? LANTERN_PLACE_NOTES : LANTERN_RELIGHT_NOTES;
    for (const n of notes) this.blip(n.type, n.f0, n.f1, n.dur, n.vol, n.delay);
  }

  /** Step Sideways stinger: "in" to the Gloom, "out" back to the world. */
  public playSidewaysStinger(direction: "in" | "out" = "in") {
    if (!canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
    const notes = direction === "out" ? SIDEWAYS_OUT_NOTES : SIDEWAYS_IN_NOTES;
    for (const n of notes) this.blip(n.type, n.f0, n.f1, n.dur, n.vol, n.delay);
  }

  /** Wisp Note chime; tricksters giggle upward so the ear learns too. */
  public playWispChime(trickster = false) {
    if (!canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
    const notes = trickster ? WISP_TRICKSTER_NOTES : WISP_READ_NOTES;
    for (const n of notes) this.blip(n.type, n.f0, n.f1, n.dur, n.vol, n.delay);
  }

  public playKindledStinger(kind:"parry"|"poise"|"rally"="parry"){
    if(!canPlayAudio(this.isMuted,this.isPausedForBg,this.sfxVolume))return;
    if(kind==="parry"){this.blip("triangle",880,1320,0.14,0.16);this.blip("sine",1760,1760,0.1,0.1,0.05);}
    else if(kind==="poise"){this.blip("sawtooth",220,110,0.22,0.18);this.blip("triangle",660,990,0.18,0.14,0.08);}
    else this.blip("sine",520,780,0.12,0.12);
  }
  public playDangerWarning(kind: "fire" | "void" | "lightning" | "seismic" = "seismic") {
    if (!canPlayAudio(this.isMuted, this.isPausedForBg, this.sfxVolume)) return;
    if (kind === "fire") {
      this.blip("sawtooth", 280, 620, 0.18, 0.18);
    } else if (kind === "void") {
      this.blip("triangle", 390, 210, 0.22, 0.18);
    } else if (kind === "lightning") {
      this.blip("sine", 880, 440, 0.16, 0.18);
    } else {
      this.blip("triangle", 120, 62, 0.14, 0.2);
      this.blip("triangle", 100, 52, 0.16, 0.18, 0.12);
    }
  }

  public startBackgroundMusic(trackName = "Harmony") {
    if (this.currentTrack === trackName && this.isMusicPlaying) return;
    this.stopBackgroundMusic();
    this.currentTrack = trackName;
    this.isMusicPlaying = true;
    this.init();

    const melodies: Record<string, number[]> = {
      TitleTheme: [392, 493.88, 587.33, 783.99, 698.46, 587.33, 493.88, 392,
        329.63, 392, 493.88, 587.33, 523.25, 493.88, 392, 329.63],
      FirstSteps: [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 392],
      Harmony: [329.63, 392, 440, 523.25, 493.88, 392, 440, 329.63],
      Warpath: [130.81, 146.83, 164.81, 196, 164.81, 146.83, 130.81, 110],
      Dragonfire: [220, 261.63, 311.13, 293.66, 261.63, 220, 196, 220],
      Spooky: [196, 207.65, 220, 196, 185, 174.61, 196, 164.81],
      Inferno: [110, 123.47, 130.81, 146.83, 164.81, 146.83, 130.81, 98],
      Garden: [392, 440, 493.88, 523.25, 587.33, 523.25, 493.88, 440],
      Emberwilds: [110, 116.54, 110, 98, 103.83, 98, 92.5, 87.31],
      DeepChambers: [146.83, 174.61, 220, 196, 174.61, 220, 261.63, 220],
      CottageHearth: [261.63, 329.63, 392, 523.25, 440, 392, 349.23, 329.63],
      // Ember Caves zone + Music panel track; it used to fall back to Harmony.
      Caldera: [146.83, 174.61, 220, 261.63, 220, 196, 174.61, 164.81],
    };

    const cleanKey = trackName.replace(/\s+/g, "");
    const notes = melodies[cleanKey] ?? melodies.Harmony;
    let step = 0;

    this.musicInterval = setInterval(() => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain || this.isMuted || this.isPausedForBg || this.musicVolume <= 0 || this.ctx.state !== "running") return;
      try {
        const now = this.ctx.currentTime;
        const freq = notes[step % notes.length];
        const lead = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        lead.type = "square";
        lead.frequency.setValueAtTime(freq, now);
        leadGain.gain.setValueAtTime(0.0001, now);
        leadGain.gain.linearRampToValueAtTime(0.045, now + 0.012);
        leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        lead.connect(leadGain);
        leadGain.connect(this.musicGain);
        lead.start(now);
        lead.stop(now + 0.34);

        if (step % 2 === 0) {
          const bass = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();
          bass.type = "triangle";
          bass.frequency.setValueAtTime(freq / 2, now);
          bassGain.gain.setValueAtTime(0.0001, now);
          bassGain.gain.linearRampToValueAtTime(0.035, now + 0.015);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          bass.connect(bassGain);
          bassGain.connect(this.musicGain);
          bass.start(now);
          bass.stop(now + 0.4);
        }
        step++;
      } catch (_e) {}
    }, 375);
  }

  public stopBackgroundMusic() {
    this.isMusicPlaying = false;
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }


  // ---- Zone ambience: a quiet bed under the music, one per kind of place.
  // It is made from noise, so it adds no download size, and it runs through
  // the SFX gain, so the volume slider and mute already control it.
  private ambient: { source: AudioBufferSourceNode; timer: any } | null = null;
  private ambientName: string | null = null;

  public startAmbient(theme: string) {
    if (this.ambientName === theme && this.ambient) return;
    this.stopAmbient();
    this.ambientName = theme;
    const cave = /DeepChambers|Spooky|Inferno|Emberwilds|Caldera/i.test(theme);
    const indoor = /CottageHearth/i.test(theme);
    const wind = cave ? 210 : indoor ? 130 : 620;
    const level = cave ? 0.10 : indoor ? 0.035 : 0.06;
    try {
      this.init();
      // Ambience may be initialized while muted so it becomes audible if
      // the player unmutes later; backgrounded pages must not queue it.
      if (!this.ctx || !this.sfxGain || this.isPausedForBg) return;
      // Two seconds of brown noise, looped: soft wind, not a hiss.
      const sr = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sr * 2, sr);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.5;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = wind;
      const gain = this.ctx.createGain();
      gain.gain.value = level;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      source.start();

      // Birds outdoors, a low drip in caves. Sparse, so it never becomes noise.
      const chirp = () => {
        if (!this.ctx || this.isMuted || this.isPausedForBg || this.sfxVolume <= 0 || this.ctx.state !== "running") return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        const base = cave ? 520 : 2200;
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * (cave ? 0.55 : 1.25), t + 0.09);
        g.gain.setValueAtTime(0.035, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.16);
      };
      const next = () => {
        if (!this.ambient) return;
        if (Math.random() < 0.6) chirp();
        this.ambient.timer = setTimeout(next, 5000 + Math.random() * 7000);
      };
      this.ambient = { source, timer: setTimeout(next, 3000 + Math.random() * 4000) };
    } catch (_e) {
      this.ambient = null;
    }
  }

  public stopAmbient() {
    if (this.ambient) {
      try { this.ambient.source.stop(); } catch (_e) {}
      clearTimeout(this.ambient.timer);
    }
    this.ambient = null;
    this.ambientName = null;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) stopScheduledAudioNodes(this.activeSfxNodes);
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(muted ? 0 : this.musicVolume * 0.18, this.ctx.currentTime);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(muted ? 0 : this.sfxVolume * 0.35, this.ctx.currentTime);
    }
  }

  public setMusicVolume(val: number) {
    this.musicVolume = clampAudioVolume(val, this.musicVolume);
    if (this.musicGain && this.ctx && !this.isMuted) {
      this.musicGain.gain.setValueAtTime(this.musicVolume * 0.18, this.ctx.currentTime);
    }
  }

  public setSfxVolume(val: number) {
    this.sfxVolume = clampAudioVolume(val, this.sfxVolume);
    if (this.sfxVolume === 0) stopScheduledAudioNodes(this.activeSfxNodes);
    if (this.sfxGain && this.ctx && !this.isMuted) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume * 0.35, this.ctx.currentTime);
    }
  }
}

export const soundEngine = new SoundEngine();

/** Track names with a real melody (zone tracks and Music panel must be in here). */
export const MUSIC_MELODY_KEYS = [
  "TitleTheme", "FirstSteps", "Harmony", "Warpath", "Dragonfire", "Spooky",
  "Inferno", "Garden", "Emberwilds", "DeepChambers", "CottageHearth", "Caldera",
] as const;

/**
 * Apply saved audio settings to the engine. Every settings change must go
 * through here: the Options sliders used to save without applying, and the
 * title screen never applied mute/volume at all.
 */
export function applyAudioSettings(s: { muted?: boolean; volumeMusic?: number; volumeSfx?: number }): void {
  soundEngine.setMuted(!!s.muted);
  soundEngine.setMusicVolume(Math.min(1, Math.max(0, (s.volumeMusic ?? 70) / 100)));
  soundEngine.setSfxVolume(Math.min(1, Math.max(0, (s.volumeSfx ?? 80) / 100)));
}
