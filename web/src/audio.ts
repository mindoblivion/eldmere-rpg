// Procedural Web Audio API Sound and Music Synthesizer for Eldmere: The Ninth Oath

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTrack: string | null = null;
  private isMusicPlaying = false;
  private isMuted = false;
  private isPausedForBg = false;
  private musicInterval: any = null;
  private musicVolume = 0.5;
  private sfxVolume = 0.7;

  private init() {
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
    try {
      if (this.ctx && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
    } catch (_e) {}
  }

  public resumeFromBackground() {
    this.isPausedForBg = false;
    try {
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
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
        osc.start(now);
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
        osc.start(now);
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
        osc.start(now);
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
        osc.start(now);
        osc.stop(now + 0.2);
      }
    } catch (_e) {}
  }

  public playHitSound(isSpec = false, isDamageToPlayer = false) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (_e) {}
  }

  public playMagicCast(spellId: string) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (spellId === "fire_blast") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.2);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.2);
      } else {
        // Wind strike
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.15);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (_e) {}
  }

  public playPotionDrink() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const now = this.ctx.currentTime;
      // Dual glug bubble
      [420, 560].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        osc.frequency.linearRampToValueAtTime(freq + 140, now + idx * 0.08 + 0.06);
        gain.gain.setValueAtTime(0.22, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.08 + 0.07);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.07);
      });
    } catch (_e) {}
  }

  public playEatFood() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (_e) {}
  }

  public playPrayerSound() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (_e) {}
  }

  public playFarmingAction() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(now);
      osc.stop(now + 0.12);
    } catch (_e) {}
  }

  public playMinigameWave() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const notes = [220, 277.18, 329.63, 440]; // A3, C#4, E4, A4 horn
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.28, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.3);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.3);
      });
    } catch (_e) {}
  }

  public playBossRoar() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(now);
      osc.stop(now + 0.5);
    } catch (_e) {}
  }

  public playSkillSound(skill: string) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      if (skill === "Woodcutting") {
        osc.type = "square";
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
      } else if (skill === "Mining" || skill === "Smithing") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
      } else if (skill === "Fishing") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.linearRampToValueAtTime(200, now + 0.15);
      } else if (skill === "Herbalism" || skill === "Farming") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(880, now + 0.12);
      } else if (skill === "Construction") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.15);
      } else if (skill === "Agility") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(700, now + 0.15);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.1);
      }

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.12);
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
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.25, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.09 + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.2);
      });
    } catch (_e) {}
  }

  public playEmberwildsAlarm() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(now);
      osc.stop(now + 0.3);
    } catch (_e) {}
  }

  public playPetTrick() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const notes = [659.25, 783.99, 1046.50];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.25, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.2);
      });
    } catch (_e) {}
  }

  public playLevelUpJingle() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.3, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.12 + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.25);
      });
    } catch (_e) {}
  }

  public playQuestCompleteFanfare() {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const notes = [440, 554.37, 659.25, 880, 783.99, 880];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.15);
        gain.gain.setValueAtTime(0.25, now + idx * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.15 + 0.3);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.15);
        osc.stop(now + idx * 0.15 + 0.3);
      });
    } catch (_e) {}
  }

  // jsfxr-style procedural additions (original, zero asset bytes):
  // UI click, coin pickup, player death, denied/error.
  private blip(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    try {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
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
      osc.start(at);
      osc.stop(at + dur);
    } catch (_e) {}
  }
  public playUiClick() { this.blip("triangle", 700, 500, 0.05, 0.12); }
  public playCoinPickup() { this.blip("square", 988, 988, 0.06, 0.12); this.blip("square", 1319, 1319, 0.12, 0.12, 0.06); }
  public playPickup() { this.blip("sine", 520, 780, 0.08, 0.14); }
  public playPlayerDeath() { this.blip("sawtooth", 320, 55, 0.7, 0.3); this.blip("triangle", 160, 40, 0.7, 0.25, 0.05); }
  public playError() { this.blip("square", 160, 110, 0.14, 0.16); }

  public playDangerWarning(kind: "fire" | "void" | "lightning" | "seismic" = "seismic") {
    if (this.isMuted || this.isPausedForBg) return;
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
      FirstSteps: [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 440.00, 392.00],
      Harmony: [329.63, 392.00, 440.00, 523.25, 493.88, 392.00, 440.00, 329.63],
      Warpath: [130.81, 146.83, 164.81, 196.00, 164.81, 146.83, 130.81, 110.00],
      Dragonfire: [220.00, 261.63, 311.13, 293.66, 261.63, 220.00, 196.00, 220.00],
      Spooky: [196.00, 207.65, 220.00, 196.00, 185.00, 174.61, 196.00, 164.81],
      Inferno: [110.00, 123.47, 130.81, 146.83, 164.81, 146.83, 130.81, 98.00],
      Garden: [392.00, 440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00],
      Emberwilds: [110.00, 116.54, 110.00, 98.00, 103.83, 98.00, 92.50, 87.31],
      DeepChambers: [146.83, 174.61, 220.00, 196.00, 174.61, 220.00, 261.63, 220.00],
      CottageHearth: [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 349.23, 329.63],
    };

    const cleanKey = trackName.replace(/\s+/g, "");
    const notes = melodies[cleanKey] ?? melodies.Harmony;
    let step = 0;

    this.musicInterval = setInterval(() => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain || this.isMuted || this.isPausedForBg || this.ctx.state !== "running") return;
      try {
        const freq = notes[step % notes.length];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.45);
        step++;
      } catch (_e) {}
    }, 500);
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
    const cave = /DeepChambers|Spooky|Inferno|Emberwilds/i.test(theme);
    const indoor = /CottageHearth/i.test(theme);
    const wind = cave ? 210 : indoor ? 130 : 620;
    const level = cave ? 0.10 : indoor ? 0.035 : 0.06;
    try {
      this.init();
      if (!this.ctx || !this.sfxGain) return;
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
        if (!this.ctx || this.isMuted || this.isPausedForBg || this.ctx.state !== "running") return;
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
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(muted ? 0 : this.musicVolume * 0.18, this.ctx.currentTime);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(muted ? 0 : this.sfxVolume * 0.35, this.ctx.currentTime);
    }
  }

  public setMusicVolume(val: number) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    if (this.musicGain && this.ctx && !this.isMuted) {
      this.musicGain.gain.setValueAtTime(this.musicVolume * 0.18, this.ctx.currentTime);
    }
  }

  public setSfxVolume(val: number) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    if (this.sfxGain && this.ctx && !this.isMuted) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume * 0.35, this.ctx.currentTime);
    }
  }
}

export const soundEngine = new SoundEngine();
