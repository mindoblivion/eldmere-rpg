import React, { Suspense, lazy, useState, useEffect, useRef, useCallback } from "react";
import { loadSettings, type GameSettings } from "../settings";
// Lazy: settings is only needed if the player opens Options on the title
// screen; in-game it arrives with the GameApp chunk via Hud.
const SettingsModal = lazy(() =>
  import("./SettingsModal").then((m) => ({ default: m.SettingsModal }))
);
import { t, setLanguage } from "../i18n";
import { particleCount } from "../mobile";
import { readErrorLog, errorLogText } from "../errorLog";
import titleBg from "../assets/title_bg.jpg";
import { soundEngine } from "../audio";
import { DEFAULT_STARTUP_APPEARANCE, type StartupAppearance } from "../startupCharacter";
import { HeroFigure, CrestGlyph } from "./HeroFigure";

interface StartupScreenProps {
  onPlay: (playerName: string, characterClass: string, characterEmoji: string, appearance?: StartupAppearance) => void;
  /** Warm the lazy game chunk (hover/focus on ENTER REALM). Optional. */
  onPrefetch?: () => void;
}

const AVATAR_OPTIONS = [
  { emoji: "🧙‍♂️", label: "Mage", title: "Arcane Sorcerer" },
  { emoji: "🪖", label: "Knight", title: "Iron Vanguard" },
  { emoji: "🥷", label: "Rogue", title: "Shadow Assassin" },
  { emoji: "👑", label: "Hero", title: "Eldmere Champion" },
  { emoji: "🤠", label: "Ranger", title: "Wildlands Marksman" },
];

const CLASS_OPTIONS = [
  {
    id: "Warrior",
    name: "Warrior",
    icon: "⚔️",
    desc: "Trained in the martial discipline of Brindle. Heavy armor & close-range combat.",
    bonus: "+2 Attack • Bronze Scimitar & Kite Shield",
    origin: "Brindle Oathguard",
    gear: "Bronze scimitar · Kite shield",
    stats: { Attack: 3, Ranged: 1, Magic: 1, HP: 10 },
    color: "#FF9800",
  },
  {
    id: "Ranger",
    name: "Ranger",
    icon: "🏹",
    desc: "Emberwilds scout armed with swift archery weapons. Deadly from range.",
    bonus: "+2 Ranged • Shortbow & 50 Bronze Arrows",
    origin: "Emberwilds Scout",
    gear: "Shortbow · 50 bronze arrows",
    stats: { Attack: 1, Ranged: 3, Magic: 1, HP: 10 },
    color: "#4CAF50",
  },
  {
    id: "Wizard",
    name: "Wizard",
    icon: "🧙‍♂️",
    desc: "Master of primordial elemental magic. Casts strike spells from afar.",
    bonus: "+2 Magic • Elemental Staff & 100 Runes",
    origin: "Elemental Adept",
    gear: "Elemental staff · 100 air + 100 mind runes",
    stats: { Attack: 1, Ranged: 1, Magic: 3, HP: 10 },
    color: "#2196F3",
  },
] as const;

const HAIR_STYLES: { id: StartupAppearance["hairStyle"]; label: string }[] = [
  { id: "short", label: "Short" }, { id: "long", label: "Long" },
  { id: "ponytail", label: "Ponytail" }, { id: "spiky", label: "Spiky" },
  { id: "bald", label: "Bald" },
];
const SWATCHES = {
  hairColor: [["Chestnut","#4a3220"],["Raven","#1b1918"],["Golden","#d4a64a"],["Crimson","#9e2b25"],["Silver","#cfd6dc"],["Violet","#6a4c93"]],
  skinColor: [["Fair","#f2ccb0"],["Warm","#e3b58f"],["Olive","#c9966b"],["Deep","#8d5836"],["Ashen","#a9b0b5"]],
  outfitColor: [["Crimson","#a8382f"],["Royal Blue","#2b4d8c"],["Forest","#386b3a"],["Arcane","#5b3b8c"],["Obsidian","#282c34"],["Sunburst","#b87424"]],
  trimColor: [["Gold","#e0c56a"],["Silver","#cfd6dc"],["Ruby","#d93b3b"],["Emerald","#3fb56c"],["Sapphire","#3b9ad9"],["Obsidian","#3a3f47"]],
} as const;
const CREATOR_STEPS = ["Class / Origin", "Appearance", "Name & Confirm"] as const;

export const StartupScreen: React.FC<StartupScreenProps> = ({ onPlay, onPrefetch }) => {
  useEffect(() => {
    const unlockTitleMusic = () => {
      soundEngine.startBackgroundMusic("TitleTheme");
      window.removeEventListener("pointerdown", unlockTitleMusic);
      window.removeEventListener("keydown", unlockTitleMusic);
    };
    window.addEventListener("pointerdown", unlockTitleMusic, { once: true });
    window.addEventListener("keydown", unlockTitleMusic, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockTitleMusic);
      window.removeEventListener("keydown", unlockTitleMusic);
    };
  }, []);
  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSettings();
    setLanguage(loaded.language);
    return loaded;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [selectedClass, setSelectedClass] = useState<"Warrior" | "Ranger" | "Wizard">("Wizard");
  const [selectedEmoji, setSelectedEmoji] = useState("🧙‍♂️");
  const [creatorStep, setCreatorStep] = useState(0);
  const [appearance, setAppearance] = useState<StartupAppearance>({ ...DEFAULT_STARTUP_APPEARANCE });
  // A crash note on the next launch. The game sends nothing, so a dialog
  // with a Copy button is the only way an error reaches the developer.
  const [crashNote, setCrashNote] = useState<{ count: number; open: boolean }>(() => {
    const count = readErrorLog().length;
    let seen = 0;
    try { seen = Number(localStorage.getItem("eldmere_errorlog_seen") || "0") || 0; } catch (_e) { seen = 0; }
    return { count, open: count > seen };
  });
  const [crashCopied, setCrashCopied] = useState(false);
  const dismissCrashNote = () => {
    try { localStorage.setItem("eldmere_errorlog_seen", String(crashNote.count)); } catch (_e) {}
    setCrashNote(n => ({ ...n, open: false }));
  };
  const copyCrashNote = () => {
    const text = errorLogText();
    Promise.resolve(navigator.clipboard?.writeText(text)).then(
      () => setCrashCopied(true),
      () => setCrashCopied(false),
    );
  };
  // A returning hero must see that the save is safe before any tap.
  const [savedHero] = useState(() => {
    try {
      const raw = localStorage.getItem("dungeon_quest_player_save");
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || typeof s.name !== "string") return null;
      return {
        name: s.name as string,
        level: typeof s.combatLevel === "number" ? s.combatLevel : 1,
        className: typeof s.class === "string" ? s.class : "Warrior",
        emoji: typeof s.emoji === "string" ? s.emoji : "🧙‍♂️",
      };
    } catch (_e) {
      return null;
    }
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Floating golden ember particles animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    // Cap backing store at 1.5x: full DPR-3 embers are pure GPU cost
    // behind a title card. CSS size stays 100% (see canvas style).
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = window.innerWidth;
    let height = window.innerHeight;
    const fit = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const onResize = fit;
    window.addEventListener("resize", onResize);

    const particles: { x: number; y: number; size: number; speedY: number; speedX: number; opacity: number; color: string }[] = [];
    const colors = ["#FFA726", "#FF7043", "#FFD54F", "#FFE082", "#FF5722"];

    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let i = 0; i < particleCount(width, height, reduced); i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2.5 + 1,
        speedY: Math.random() * 1.2 + 0.4,
        speedX: (Math.random() - 0.5) * 0.6,
        opacity: Math.random() * 0.7 + 0.3,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y -= p.speedY;
        p.x += p.speedX;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = width < 560 ? 0 : 8;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const handleSettingsChanged = (newSettings: GameSettings) => {
    setLanguage(newSettings.language);
    setSettings(newSettings);
  };

  const handlePlayNow = useCallback(() => {
    onPlay(settings.playerName, selectedClass, selectedEmoji, appearance);
  }, [onPlay, settings.playerName, selectedClass, selectedEmoji, appearance]);

  const randomizeAppearance = useCallback(() => {
    const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
    setAppearance({
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(SWATCHES.hairColor)[1],
      skinColor: pick(SWATCHES.skinColor)[1],
      outfitColor: pick(SWATCHES.outfitColor)[1],
      trimColor: pick(SWATCHES.trimColor)[1],
    });
  }, []);

  // Enter starts the game, except while the player is typing a name.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.key === "Enter" && !showSettings) {
        e.preventDefault();
        if (creatorStep < 2) setCreatorStep(creatorStep + 1);
        else handlePlayNow();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlePlayNow, showSettings, creatorStep]);

  const selectedAvatar = AVATAR_OPTIONS.find(a => a.emoji === selectedEmoji) ?? AVATAR_OPTIONS[0];
  const selectedClassDef = CLASS_OPTIONS.find(c => c.id === selectedClass) ?? CLASS_OPTIONS[0];

  return (
    <div style={startupContainerStyle}>
      {crashNote.open && (
        <div
          data-crash-note
          style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 2000,
            background: "rgba(0,0,0,0.72)", display: "flex",
            alignItems: "center", justifyContent: "center", padding: 10,
          }}
        >
          <div style={{
            width: "min(360px, calc(100vw - 24px))", background: "#1E1813",
            border: "2px solid #C9A227", borderRadius: 8, padding: "12px 14px",
            color: "#FFF", fontFamily: "monospace, sans-serif",
            boxShadow: "0 10px 25px rgba(0,0,0,0.8)",
          }}>
            <div style={{ color: "#FFD700", fontSize: 13, fontWeight: "bold", marginBottom: 4 }}>
              Something went wrong last time
            </div>
            <p style={{ color: "#C0B29F", fontSize: 10, margin: "0 0 10px", lineHeight: 1.4 }}>
              The game recorded {crashNote.count} error{crashNote.count === 1 ? "" : "s"} on this device.
              Copy the details and send them with your bug report. Nothing is sent automatically.
            </p>
            {crashCopied && (
              <p style={{ color: "#8BC34A", fontSize: 10, margin: "0 0 8px" }}>Details copied.</p>
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                data-crash-note-copy
                onClick={copyCrashNote}
                style={{
                  flex: 1, minHeight: 44, borderRadius: 6, cursor: "pointer",
                  background: "#5A4833", border: "1.5px solid #FFEE33",
                  color: "#FFEE33", fontSize: 11, fontWeight: "bold",
                }}
              >
                Copy details
              </button>
              <button
                type="button"
                data-crash-note-dismiss
                onClick={dismissCrashNote}
                style={{
                  flex: 1, minHeight: 44, borderRadius: 6, cursor: "pointer",
                  background: "#2e251f", border: "1.5px solid #8D6E63",
                  color: "#F5E6C8", fontSize: 11, fontWeight: "bold",
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Scoped motion + hover styles (kept local: no global CSS file) */}
      <style>{`
        @keyframes eldShimmer { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        @keyframes eldFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes eldGlow { 0%,100% { box-shadow: 0 6px 20px rgba(255,143,0,0.42), inset 0 1px 0 rgba(255,255,255,0.45); }
                             50% { box-shadow: 0 8px 30px rgba(255,143,0,0.75), inset 0 1px 0 rgba(255,255,255,0.55); } }
        @keyframes eldEmberPulse { 0%,100% { opacity: .35; transform: scale(1); } 50% { opacity: .6; transform: scale(1.04); } }
        .eld-title {
          background-image: linear-gradient(100deg,#FFF6C9 0%,#FFD700 25%,#FFF2B0 40%,#FFB300 55%,#FFD700 70%,#FFF6C9 100%);
          background-size: 200% 100%;
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent; color: transparent;
          animation: eldShimmer 9s linear infinite;
        }
        .eld-crest:hover { transform: translateY(-2px); border-color: #FFD700 !important; }
        .eld-class:hover { transform: translateX(2px); border-color: #8D6E63; }
        .eld-play { animation: eldGlow 3.6s ease-in-out infinite; }
        .eld-play:hover { filter: brightness(1.08); transform: translateY(-1px); }
        .eld-play:active { transform: translateY(1px) scale(.995); }
        .eld-emblem { animation: eldFloat 6s ease-in-out infinite; }
        .eld-aurora { animation: eldEmberPulse 7s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .eld-title, .eld-play, .eld-emblem, .eld-aurora { animation: none !important; }
        }
        @media (max-width: 780px) {
          .eld-grid { flex-direction: column !important; gap: 12px !important; }
          .eld-left, .eld-creator { max-width: 100% !important; width: 100% !important; }
          .eld-lore { display: none; }
        }
        /* Landscape phones (the shipped Android shape) are wide but short:
           400px of height cannot hold the whole card, so the card scrolls and
           the play button sticks to its bottom edge instead of hiding. */
        @media (max-height: 560px) {
          .eld-creator {
            max-height: calc(100vh - 84px) !important;
            padding: 10px 12px !important;
          }
          /* A fixed button measured 17px below the fold on a real 640x360
             viewport, so the fields scroll instead and the button stays in
             flow at the bottom of the card. */
          .eld-creator {
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            padding: 8px 10px !important;
          }
          .eld-fields {
            flex: 1 1 auto !important;
            min-height: 0 !important;
            overflow-y: auto !important;
            padding-right: 4px;
          }
          .eld-play { flex: 0 0 auto !important; margin-top: 8px !important; }
        }
        /* At 640x360 the column rule stacked the card under the title, which
           pushed the play button off screen. Keep two columns, drop the lore. */
        @media (max-height: 560px) and (min-width: 560px) {
          .eld-grid { flex-direction: row !important; gap: 10px !important; align-items: stretch !important; }
          .eld-left { flex: 0 0 38% !important; max-width: 38% !important; }
          .eld-lore { display: none !important; }
          .eld-creator { flex: 1 1 62% !important; max-width: 62% !important; }
        }
      `}</style>

      {/* Background Cinematic Art Layer */}
      <img
        src={titleBg}
        alt=""
        decoding="async"
        loading="eager"
        style={bgImageStyle}
      />

      {/* Warm aura behind the title, so the art reads as lit from the hearth */}
      <div className="eld-aurora" style={auroraStyle} />

      {/* Dynamic Animated Ember Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      {/* Dark Vignette Overlay for Cinematic Contrast */}
      <div style={vignetteOverlayStyle} />

      {/* Top Bar with Settings and World Indicator */}
      <div style={topBarStyle}>
        <div style={offlineBadgeStyle}>
          <span style={{ color: "#4CAF50", fontSize: 10, marginRight: 6 }}>●</span>
          <span>Offline • Single-player</span>
        </div>

        <button
          style={cogButtonStyle}
          onClick={() => setShowSettings(true)}
          title="Open Options & Audio"
          aria-label="Open Options and Audio settings"
        >
          ⚙️ Options & Audio
        </button>
      </div>

      {/* Main Content Area */}
      <div className="eld-grid" style={mainContentGridStyle}>
        {/* Left Column: Epic Game Brand, Lore & Live Preview */}
        <div className="eld-left" style={leftColStyle}>
          {/* Logo Banner */}
          <div style={logoCrestStyle}>
            <div className="eld-emblem" style={emblemRowStyle}>
              <span style={{ fontSize: 24, filter: "drop-shadow(0 0 12px #FF9800)", opacity: 0.9 }}>🔥</span>
              <span style={{ fontSize: 46, margin: "0 10px", filter: "drop-shadow(0 0 18px #FFD700)" }}>🐲</span>
              <span style={{ fontSize: 24, filter: "drop-shadow(0 0 12px #FF9800)", opacity: 0.9 }}>🔥</span>
            </div>
            <h1 className="eld-title" style={logoTitleStyle}>ELDMERE</h1>
            {/* Gold rule with a centre diamond */}
            <div style={goldenDividerRowStyle}>
              <span style={dividerLineStyle} />
              <span style={dividerGemStyle}>◆</span>
              <span style={dividerLineStyle} />
            </div>
            <div style={logoSubtitleStyle}>
              THE NINTH OATH
            </div>
            <p style={taglineStyle}>
              Swear the oath. Kindle the last lantern.
            </p>
          </div>

          {/* Lore / Highlights Card */}
          <div className="eld-lore" style={featuresCardStyle}>
            <div style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
              <span>⚔️</span>
              <span>{t("CHRONICLES OF ELDMERE")}</span>
            </div>
            <p style={{ fontSize: 9.5, color: "#D7CCC8", lineHeight: 1.5, margin: "0 0 8px 0" }}>
              Explore Starter Isle, conquer deep cavern dungeons, and master 27 gathering and combat skills in a cosy single-player realm.
            </p>
            <div style={tagsRowStyle}>
              <span style={tagStyle}>🛡️  HUD</span>
              <span style={tagStyle}>💾 On-device Save</span>
              <span style={tagStyle}>🌅 Day-Night Cycle</span>
              <span style={tagStyle}>⚔️ Full Tick Combat</span>
            </div>
          </div>
        </div>

        {/* Right Column: Ornate Stone Character Creator */}
        <div className="eld-creator" style={creatorBoxStyle}>
          <div style={creatorHeaderStyle}>
            <span style={{ fontSize: 16 }}>📜</span>
            <span style={creatorTitleStyle}>{t("CREATE YOUR HERO")}</span>
            <span style={{ fontSize: 16 }}>🗡️</span>
          </div>

          {/* Fields scroll on a short screen; the play button stays in flow
              below them, so the way in is never below the fold. */}
          <div className="eld-fields">
          {/* Live hero preview: persistent across all three steps, so class,
              origin sash, crest, hair, skin and dyes are seen as chosen. */}
          <div aria-live="polite" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14,
            background: "radial-gradient(90% 120% at 50% 0%, rgba(255,180,80,0.14), rgba(0,0,0,0.45) 70%)",
            border: "1px solid #5A442E", borderRadius: 8, padding: "8px 10px", marginBottom: 10 }}>
            <HeroFigure appearance={appearance} characterClass={selectedClass} crestEmoji={selectedEmoji} size={104} />
            <div style={{ fontSize: 10, color: "#CFC2A8", lineHeight: 1.55, minWidth: 0 }}>
              <div style={{ color: "#FFD700", fontWeight: 900, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {settings.playerName.trim() || "Adventurer"}
              </div>
              <div>{selectedClassDef.name} · {selectedClassDef.origin}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <CrestGlyph emoji={selectedEmoji} size={16} color={appearance.trimColor} />
                <span>{selectedAvatar.title}</span>
              </div>
              <div style={{ color: "#A1887F" }}>{selectedClassDef.gear}</div>
            </div>
          </div>
          <div role="tablist" aria-label="Character creation steps" style={{ display: "flex", gap: 4, marginBottom: 10 }}>
            {CREATOR_STEPS.map((label, i) => (
              <button key={label} type="button" role="tab" aria-selected={creatorStep === i}
                onClick={() => setCreatorStep(i)}
                style={{ flex: 1, minHeight: 44, borderRadius: 6, cursor: "pointer", fontSize: 9, fontWeight: 900, letterSpacing: 0.4,
                  background: creatorStep === i ? "#6B4F31" : "#140F0B",
                  color: creatorStep === i ? "#FFD700" : "#A1887F",
                  border: creatorStep === i ? "1.5px solid #FFD700" : "1px solid #4A3A2A" }}>
                {i + 1}. {label}
              </button>
            ))}
          </div>

          {creatorStep === 0 && (
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>{t("SELECT STARTER COMBAT DISCIPLINE:")}</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {CLASS_OPTIONS.map((opt) => {
                const isSelected = selectedClass === opt.id;
                return (
                  <div key={opt.id}
                    onClick={() => { setSelectedClass(opt.id);
                      if (opt.id === "Warrior") setSelectedEmoji("🪖");
                      else if (opt.id === "Ranger") setSelectedEmoji("🥷");
                      else setSelectedEmoji("🧙‍♂️"); }}
                    role="button" tabIndex={0} aria-pressed={isSelected}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedClass(opt.id); } }}
                    className="eld-class"
                    style={{ ...classCardStyle, minHeight: 44,
                      background: isSelected ? `linear-gradient(90deg, ${opt.color}22 0%, rgba(35,25,15,0.9) 45%, rgba(20,15,11,0.92) 100%)` : "rgba(20,15,11,0.85)",
                      borderColor: isSelected ? "#FFD700" : "#4A3A2A",
                      boxShadow: isSelected ? "0 0 14px rgba(255,215,0,0.25), inset 3px 0 0 " + opt.color : "inset 3px 0 0 #2A2118" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <span style={{ ...classTitleStyle, color: isSelected ? "#FFD700" : "#E0D5C1" }}>{opt.icon} {t(opt.name)}</span>
                      <span style={{ fontSize: 9, color: opt.color, fontWeight: "bold", background: "rgba(0,0,0,0.5)", padding: "2px 6px", borderRadius: 3 }}>{opt.origin}</span>
                    </div>
                    <div style={classDescStyle}>{t(opt.desc)}</div>
                    {isSelected && <div style={selectedPillStyle}>✓ SELECTED</div>}
                  </div>
                );
              })}
            </div>
            <div aria-live="polite" style={{ marginTop: 8, background: "rgba(0,0,0,0.45)", border: "1px solid #4A3A2A", borderRadius: 6, padding: "8px 10px" }}>
              <div style={{ color: "#FFD700", fontSize: 10, fontWeight: 900, letterSpacing: 1, marginBottom: 5 }}>
                {selectedClassDef.icon} {selectedClassDef.name.toUpperCase()} · {selectedClassDef.origin.toUpperCase()}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 14px", fontSize: 10, color: "#D7CCC8" }}>
                {Object.entries(selectedClassDef.stats).map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dotted #4A3A2A", padding: "2px 0" }}>
                    <span>{k}</span><strong style={{ color: v > 1 ? "#FFD700" : "#FFF" }}>{v}</strong>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 9, color: "#A1887F", marginTop: 5 }}>Starting gear: {selectedClassDef.gear}</div>
            </div>
          </div>
          )}

          {creatorStep === 1 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "rgba(0,0,0,0.45)", border: "1px solid #3D2E20", borderRadius: 8, padding: "6px 10px", marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: "#CFC2A8", lineHeight: 1.5 }}>
                <div style={{ color: "#FFD700", fontWeight: "bold" }}>{selectedClassDef.name} · {selectedAvatar.title}</div>
                <div>Hair: {appearance.hairStyle} — watch the hero above</div>
              </div>
              <button type="button" onClick={randomizeAppearance}
                style={{ minHeight: 44, padding: "6px 12px", borderRadius: 6, cursor: "pointer", flexShrink: 0,
                  background: "#2D2015", color: "#FFD700", border: "1.5px solid #FFD700", fontWeight: 900, fontSize: 10 }}>
                🎲 Randomize
              </button>
            </div>
            <label style={labelStyle}>HAIR STYLE:</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
              {HAIR_STYLES.map((s) => (
                <button key={s.id} type="button" aria-pressed={appearance.hairStyle === s.id}
                  onClick={() => setAppearance((a) => ({ ...a, hairStyle: s.id }))}
                  style={{ minHeight: 44, padding: "6px 10px", borderRadius: 6, fontSize: 10, fontWeight: "bold", cursor: "pointer",
                    background: appearance.hairStyle === s.id ? "#8B5E2A" : "#2D2218",
                    color: appearance.hairStyle === s.id ? "#FFD700" : "#DDD",
                    border: appearance.hairStyle === s.id ? "1.5px solid #FFD700" : "1px solid #4A3A2A" }}>
                  {s.label}
                </button>
              ))}
            </div>
            {([["hairColor","HAIR COLOR"],["skinColor","SKIN TONE"],["outfitColor","OUTFIT DYE"],["trimColor","TRIM DYE"]] as const).map(([key, label]) => (
              <div key={key} style={{ marginBottom: 8 }}>
                <label style={labelStyle}>{label}:</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {SWATCHES[key].map(([name, hex]) => (
                    <button key={hex} type="button" title={name} aria-label={`${label} ${name}`}
                      aria-pressed={appearance[key] === hex}
                      onClick={() => setAppearance((a) => ({ ...a, [key]: hex }))}
                      style={{ width: 44, height: 44, borderRadius: "50%", background: hex, cursor: "pointer",
                        border: appearance[key] === hex ? "3px solid #FFD700" : "1.5px solid #666" }} />
                  ))}
                </div>
              </div>
            ))}
            <label style={labelStyle}>{t("CHOOSE YOUR CREST / AVATAR:")}</label>
            <div style={avatarRowStyle}>
              {AVATAR_OPTIONS.map((opt) => {
                const isSelected = selectedEmoji === opt.emoji;
                return (
                  <button key={opt.emoji} type="button" onClick={() => setSelectedEmoji(opt.emoji)}
                    className="eld-crest" aria-pressed={isSelected}
                    style={{ ...avatarBtnStyle, minHeight: 44,
                      background: isSelected ? "linear-gradient(180deg, #6B4F31 0%, #2D2015 100%)" : "#140F0B",
                      borderColor: isSelected ? "#FFD700" : "#4A3A2A", position: "relative" }}
                    title={`${t(opt.label)} - ${t(opt.title)}`}
                    aria-label={`${t(opt.label)} crest - ${t(opt.title)}`}>
                    <CrestGlyph emoji={opt.emoji} size={26} color={isSelected ? appearance.trimColor : "#c9b18a"} />
                    {isSelected && <span style={crestCheckStyle}>✓</span>}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: 4, fontSize: 9, color: "#A1887F", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 5 }}>
              <CrestGlyph emoji={selectedEmoji} size={15} color={appearance.trimColor} />
              <span>{t(selectedAvatar.label)} · {t(selectedAvatar.title)} — worn on the chest</span>
            </div>
          </div>
          )}

          {creatorStep === 2 && (
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle} htmlFor="eld-hero-name">{t("ADVENTURER NAME:")}</label>
            <input id="eld-hero-name" type="text" value={settings.playerName}
              onChange={(e) => {
                const name = e.target.value.substring(0, 15);
                setSettings((prev) => {
                  const updated = { ...prev, playerName: name };
                  localStorage.setItem("dungeon_quest_settings", JSON.stringify(updated));
                  return updated;
                });
              }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handlePlayNow(); } }}
              style={{ ...inputStyle, minHeight: 44, fontSize: 16 }}
              placeholder={t("Enter character name...")} maxLength={15} autoComplete="off" />
            <div aria-live="polite" style={{ marginTop: 10, background: "rgba(0,0,0,0.45)", border: "1px solid #8D6E63", borderRadius: 6, padding: "10px 12px", fontSize: 10, color: "#D7CCC8", lineHeight: 1.7 }}>
              <div style={{ color: "#FFD700", fontWeight: 900, letterSpacing: 1 }}>✦ THE NINTH OATH</div>
              <div>Name: <strong style={{ color: "#FFF" }}>{settings.playerName.trim() || "Adventurer"}</strong></div>
              <div>Class: {selectedClassDef.icon} {selectedClassDef.name} · {selectedClassDef.origin}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span>Crest:</span>
                <CrestGlyph emoji={selectedEmoji} size={16} color={appearance.trimColor} />
                <span>{selectedAvatar.title}</span>
              </div>
              <div>Stats: {Object.entries(selectedClassDef.stats).map(([k, v]) => `${k} ${v}`).join(" · ")}</div>
              <div>Gear: {selectedClassDef.gear}</div>
              <div>Appearance: {appearance.hairStyle} hair · outfit <span style={{ color: appearance.outfitColor }}>■</span> trim <span style={{ color: appearance.trimColor }}>■</span></div>
            </div>
          </div>
          )}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            {creatorStep > 0 && (
              <button type="button" onClick={() => setCreatorStep(creatorStep - 1)}
                style={{ flex: 1, minHeight: 44, borderRadius: 6, cursor: "pointer", background: "#2D2015",
                  color: "#F5E6C8", border: "1.5px solid #8D6E63", fontWeight: 900, fontSize: 11, letterSpacing: 1 }}>
                ← BACK
              </button>
            )}
            {creatorStep < 2 && (
              <button type="button" onClick={() => setCreatorStep(creatorStep + 1)} onMouseEnter={onPrefetch} onFocus={onPrefetch}
                className="eld-play" style={{ ...playButtonStyle, flex: 2, marginTop: 0, minHeight: 44 }}>
                <span style={{ letterSpacing: 2 }}>NEXT →</span>
              </button>
            )}
          </div>

          {savedHero && (
            <button
              type="button"
              onClick={() => onPlay(savedHero.name, savedHero.className, savedHero.emoji)}
              onMouseEnter={onPrefetch}
              onFocus={onPrefetch}
              className="eld-play"
              style={{ ...playButtonStyle, background: "linear-gradient(180deg, #2E7D32 0%, #173F1A 100%)", borderColor: "#66BB6A", marginBottom: 8 }}
              title="Continue your saved hero"
            >
              <span style={{ letterSpacing: 1 }}>{t("CONTINUE")} · {savedHero.name}</span>
              <span style={{ fontSize: 12 }}>Lv {savedHero.level} ▶</span>
            </button>
          )}

          {creatorStep === 2 && (
          <button
            type="button"
            onClick={handlePlayNow}
            onMouseEnter={onPrefetch}
            onFocus={onPrefetch}
            className="eld-play"
            style={playButtonStyle}
            title="Begin the Oath (Enter)"
          >
            <span style={{ letterSpacing: 2 }}>BEGIN THE OATH</span>
            <span style={{ fontSize: 16 }}>⚔️</span>
          </button>
          )}
          <div style={playHintStyle}>
            {savedHero
              ? <>Your hero is saved on this device. Options → Save keeps a backup.</>
              : <>{selectedClassDef.icon} {t(selectedClassDef.name)} ready · press <strong style={{ color: "#E0D5C1" }}>Enter ↵</strong></>}
          </div>

          {/* Quick Config Badges */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <span style={{ fontSize: 9, color: "#A1887F" }}>
              DISPLAY: <strong style={{ color: "#4CAF50" }}>{settings.videoQuality.toUpperCase()}</strong>
            </span>
            <span style={{ fontSize: 9, color: "#A1887F" }}>
              AUDIO: <strong style={{ color: "#FFD54F" }}>{settings.volumeMusic > 0 ? t("ENABLED") : t("MUTED")}</strong>
            </span>
            <span style={{ fontSize: 9, color: "#A1887F" }}>
              FILTER: <strong style={{ color: "#81D4FA" }}>{settings.screenFilter.toUpperCase()}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Settings Modal Dialog Overlay */}
      {showSettings && (
        <Suspense fallback={null}>
          <SettingsModal
            onClose={() => setShowSettings(false)}
            onSettingsChanged={handleSettingsChanged}
          />
        </Suspense>
      )}

      {/* Bottom Footer Ribbon */}
      <div style={bottomBannerStyle}>
        <span>ELDMERE • A COSY SINGLE-PLAYER FANTASY RPG • PC & MOBILE READY</span>
      </div>
    </div>
  );
};

// Styling definitions
const startupContainerStyle: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "radial-gradient(120% 90% at 50% 8%, #2A1A10 0%, #140E0A 55%, #0B0705 100%)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 2000,
  fontFamily: "'Segoe UI', Tahoma, sans-serif",
  // Vertical scroll only: a wide child used to add a sideways scrollbar.
  overflowY: "auto",
  overflowX: "hidden",
  color: "#FFF",
  padding: "16px 20px",
  boxSizing: "border-box",
};

const bgImageStyle: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
  // A 16:9 painting on a tall phone crops to empty sky, so keep the village
  // (the lower third) in frame.
  objectPosition: "center 70%",
  // The new key art carries the mood; at 0.32 it read as a smudge.
  opacity: 0.5,
  zIndex: 0,
  pointerEvents: "none",
  filter: "saturate(1.05) contrast(1.03)",
};

const auroraStyle: React.CSSProperties = {
  position: "absolute",
  top: "-18%",
  left: "50%",
  width: "min(900px, 120vw)",
  height: "70%",
  transform: "translateX(-50%)",
  background: "radial-gradient(closest-side, rgba(255,152,0,0.28), rgba(255,87,34,0.10) 55%, transparent 78%)",
  pointerEvents: "none",
  zIndex: 1,
  filter: "blur(6px)",
};

const vignetteOverlayStyle: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background:
    "radial-gradient(circle at 50% 42%, transparent 38%, rgba(0, 0, 0, 0.86) 100%)," +
    "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, transparent 22%, transparent 74%, rgba(0,0,0,0.62) 100%)",
  pointerEvents: "none",
  zIndex: 2,
};

const topBarStyle: React.CSSProperties = {
  position: "absolute",
  top: 12,
  left: 16,
  right: 16,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  zIndex: 10,
};

const offlineBadgeStyle: React.CSSProperties = {
  background: "rgba(18, 14, 10, 0.85)",
  border: "1px solid #5A442E",
  borderRadius: 999,
  padding: "4px 11px",
  fontSize: 9,
  color: "#D7CCC8",
  display: "flex",
  alignItems: "center",
  boxShadow: "0 2px 6px rgba(0,0,0,0.5)",
  backdropFilter: "blur(3px)",
};

const cogButtonStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, #3A2B1D 0%, #20170F 100%)",
  border: "1.5px solid #FFD700",
  color: "#FFD700",
  fontWeight: "bold",
  fontSize: 10,
  padding: "5px 12px",
  borderRadius: 999,
  cursor: "pointer",
  boxShadow: "0 2px 8px rgba(0,0,0,0.6)",
  textTransform: "uppercase",
  letterSpacing: 0.5,
};

const mainContentGridStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: 30,
  width: "100%",
  maxWidth: 840,
  zIndex: 10,
  flexWrap: "wrap",
  paddingBottom: 18,
};

const leftColStyle: React.CSSProperties = {
  flex: "1 1 320px",
  maxWidth: 390,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const logoCrestStyle: React.CSSProperties = {
  textAlign: "center",
  marginBottom: 16,
};

const emblemRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  marginBottom: 2,
};

const logoTitleStyle: React.CSSProperties = {
  fontSize: 38,
  fontWeight: 900,
  letterSpacing: 5,
  margin: 0,
  lineHeight: 1,
  filter: "drop-shadow(0 4px 14px rgba(0,0,0,0.95)) drop-shadow(0 0 18px rgba(255, 193, 7, 0.35))",
  textTransform: "uppercase",
};

const goldenDividerRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  margin: "8px auto 6px",
};

const dividerLineStyle: React.CSSProperties = {
  height: 1,
  width: 96,
  background: "linear-gradient(90deg, transparent, #FFD700)",
};

const dividerGemStyle: React.CSSProperties = {
  color: "#FFD700",
  fontSize: 9,
  lineHeight: 1,
  textShadow: "0 0 8px rgba(255, 215, 0, 0.8)",
};

const logoSubtitleStyle: React.CSSProperties = {
  fontSize: 9.5,
  color: "#FFD54F",
  letterSpacing: 4,
  fontWeight: "bold",
  textTransform: "uppercase",
  textShadow: "0 2px 4px rgba(0,0,0,0.9)",
};

const taglineStyle: React.CSSProperties = {
  margin: "6px 0 0",
  fontSize: 9.5,
  color: "#BFAAA0",
  letterSpacing: 0.4,
  fontStyle: "italic",
};

const featuresCardStyle: React.CSSProperties = {
  background: "rgba(18, 13, 9, 0.82)",
  border: "1.5px solid #5A442E",
  borderTopColor: "#8D6E63",
  borderRadius: 8,
  padding: "10px 14px",
  width: "100%",
  boxSizing: "border-box",
  boxShadow: "0 8px 24px rgba(0,0,0,0.8)",
  backdropFilter: "blur(3px)",
};

const tagsRowStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 5,
};

const tagStyle: React.CSSProperties = {
  background: "rgba(35, 25, 17, 0.85)",
  border: "1px solid #4A3A2A",
  color: "#D7CCC8",
  fontSize: 9,
  padding: "3px 7px",
  borderRadius: 999,
};

const creatorBoxStyle: React.CSSProperties = {
  flex: "1 1 330px",
  maxWidth: 372,
  background: "linear-gradient(180deg, rgba(30, 21, 15, 0.96) 0%, rgba(18, 13, 9, 0.97) 100%)",
  border: "2px solid #8D6E63",
  borderTopColor: "#FFD700",
  borderRadius: 10,
  padding: "14px 18px",
  boxSizing: "border-box",
  boxShadow: "0 18px 48px rgba(0,0,0,0.92), 0 0 26px rgba(255, 152, 0, 0.14), inset 0 1px 0 rgba(255,255,255,0.05)",
  backdropFilter: "blur(4px)",
};

const creatorHeaderStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  marginBottom: 10,
  borderBottom: "1px solid #4A3A2A",
  paddingBottom: 6,
};

const creatorTitleStyle: React.CSSProperties = {
  color: "#FFD700",
  fontSize: 13,
  fontWeight: "bold",
  letterSpacing: 1.5,
  margin: 0,
};

const labelStyle: React.CSSProperties = {
  color: "#D7CCC8",
  fontSize: 9,
  fontWeight: "bold",
  letterSpacing: 1,
  display: "block",
  marginBottom: 4,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  background: "#140F0B",
  border: "1.5px solid #5A442E",
  color: "#FFF",
  padding: "8px 12px",
  borderRadius: 6,
  fontSize: 11,
  fontFamily: "monospace",
  outline: "none",
  textAlign: "left",
  boxShadow: "inset 0 2px 6px rgba(0,0,0,0.6)",
};

const avatarRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: 6,
};

const avatarBtnStyle: React.CSSProperties = {
  flex: 1,
  height: 40,
  border: "1.5px solid #4A3A2A",
  borderRadius: 6,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  outline: "none",
  transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
};

const crestCheckStyle: React.CSSProperties = {
  position: "absolute",
  top: 1,
  right: 3,
  fontSize: 9,
  color: "#211406",
  background: "#FFD700",
  borderRadius: 999,
  width: 11,
  height: 11,
  lineHeight: "11px",
  textAlign: "center",
  fontWeight: 900,
  boxShadow: "0 0 6px rgba(255,215,0,0.9)",
};

const classCardStyle: React.CSSProperties = {
  border: "1.5px solid #4A3A2A",
  borderRadius: 6,
  padding: "7px 10px",
  cursor: "pointer",
  transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
  position: "relative",
  outline: "none",
};

const classTitleStyle: React.CSSProperties = {
  fontSize: 10.5,
  fontWeight: "bold",
};

const classDescStyle: React.CSSProperties = {
  color: "#A1887F",
  fontSize: 9,
  marginTop: 2,
  lineHeight: 1.25,
};

const selectedPillStyle: React.CSSProperties = {
  marginTop: 4,
  display: "inline-block",
  fontSize: 9,
  fontWeight: 900,
  letterSpacing: 1,
  color: "#211406",
  background: "#FFD700",
  borderRadius: 999,
  padding: "1px 7px",
};

const playButtonStyle: React.CSSProperties = {
  width: "100%",
  background: "linear-gradient(180deg, #FFC233 0%, #FF9800 48%, #E65100 100%)",
  border: "1.5px solid #FFE082",
  color: "#211406",
  fontWeight: 900,
  fontSize: 15,
  padding: "11px 14px",
  borderRadius: 6,
  cursor: "pointer",
  marginTop: 8,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  letterSpacing: 1,
  textShadow: "0 1px 1px rgba(255, 255, 255, 0.4)",
  transition: "transform 0.1s ease, filter 0.1s ease",
};

const playHintStyle: React.CSSProperties = {
  marginTop: 6,
  textAlign: "center",
  fontSize: 9,
  color: "#8D7A6E",
  letterSpacing: 0.3,
};

const bottomBannerStyle: React.CSSProperties = {
  position: "absolute",
  bottom: 8,
  fontSize: 9,
  color: "#8D6E63",
  textAlign: "center",
  letterSpacing: 1,
  zIndex: 10,
};
