import React, { useEffect } from "react";
import { pushBackHandler } from "../backStack";
import type { GameState, PlayerAppearance } from "../engine";
import { updatePlayerAppearance, addChat } from "../engine";
import { soundEngine } from "../audio";
import { HeroFigure, CrestGlyph, originForClass } from "./HeroFigure";

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  onClose: () => void;
}

const HAIR_STYLES: { id: NonNullable<PlayerAppearance["hairStyle"]>; label: string }[] = [
  { id: "short", label: "Short" },
  { id: "long", label: "Long" },
  { id: "ponytail", label: "Ponytail" },
  { id: "spiky", label: "Spiky" },
  { id: "bald", label: "Bald" },
];

const HAIR_COLORS = [
  { name: "Chestnut", hex: "#4a3220" },
  { name: "Raven", hex: "#1b1918" },
  { name: "Golden", hex: "#d4a64a" },
  { name: "Crimson", hex: "#9e2b25" },
  { name: "Silver", hex: "#cfd6dc" },
  { name: "Violet", hex: "#6a4c93" },
];

const SKIN_TONES = [
  { name: "Fair", hex: "#f2ccb0" },
  { name: "Warm", hex: "#e3b58f" },
  { name: "Olive", hex: "#c9966b" },
  { name: "Deep", hex: "#8d5836" },
  { name: "Ashen", hex: "#a9b0b5" },
];

const OUTFIT_DYES = [
  { name: "Crimson", hex: "#a8382f" },
  { name: "Royal Blue", hex: "#2b4d8c" },
  { name: "Forest", hex: "#386b3a" },
  { name: "Arcane", hex: "#5b3b8c" },
  { name: "Obsidian", hex: "#282c34" },
  { name: "Sunburst", hex: "#b87424" },
];

const TRIM_DYES = [
  { name: "Gold", hex: "#e0c56a" },
  { name: "Silver", hex: "#cfd6dc" },
  { name: "Ruby", hex: "#d93b3b" },
  { name: "Emerald", hex: "#3fb56c" },
  { name: "Sapphire", hex: "#3b9ad9" },
  { name: "Obsidian", hex: "#3a3f47" },
];

export const AppearanceModal: React.FC<Props> = ({ state, setState, forceUpdate, onClose }) => {
  useEffect(() => pushBackHandler(() => { onClose(); return true; }), [onClose]);

  const app: PlayerAppearance = state.player.appearance ?? {
    hairStyle: "short",
    hairColor: "#4a3220",
    skinColor: "#e3b58f",
    outfitColor: "#a8382f",
    trimColor: "#e0c56a",
  };

  const applyChange = (patch: Partial<PlayerAppearance>) => {
    soundEngine.playUiClick?.();
    setState(s => {
      updatePlayerAppearance(s, patch);
    });
    forceUpdate();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(0,0,0,0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 8,
        userSelect: "none",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hero Style and Wardrobe"
        tabIndex={-1}
        autoFocus
        onClick={e => e.stopPropagation()}
        style={{
          width: "min(94vw, 560px)",
          maxHeight: "calc(100dvh - 16px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "linear-gradient(180deg, #2D231A 0%, #1C150F 100%)",
          border: "2px solid #C89B3C",
          borderRadius: 10,
          boxShadow: "0 12px 32px rgba(0,0,0,0.85)",
          padding: 14,
          color: "#F5EAD4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, borderBottom: "1px solid #4A3A2A", paddingBottom: 6, flex: "0 0 auto" }}>
          <h2 style={{ color: "#FFD700", fontWeight: "bold", fontSize: 14 }}>🪞 Hero Style &amp; Wardrobe</h2>
          <button
            onClick={onClose}
            aria-label="Close Hero Style and Wardrobe"
            style={{
              background: "#4A2C22",
              color: "#FFF",
              border: "1px solid #8A5A4A",
              borderRadius: 6,
              padding: "4px 10px", minWidth: 44, minHeight: 44,
              fontSize: 12,
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {/* Live hero preview: same figure as creator/sheet, worn gear included */}
        <div data-hero-preview style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 8, background: "rgba(0,0,0,0.45)", borderRadius: 8, padding: "4px 10px", border: "1px solid #3D2E20", flex: "0 0 auto" }}>
          <HeroFigure
            appearance={app}
            characterClass={state.player.class}
            crestEmoji={state.player.emoji}
            equipment={state.player.equipment}
            size={64}
          />
          <div style={{ fontSize: 11, color: "#CFC2A8", lineHeight: 1.5 }}>
            <div style={{ color: "#FFD700", fontWeight: "bold", display: "flex", alignItems: "center", gap: 6 }}>
              <CrestGlyph emoji={state.player.emoji} size={17} color={app.trimColor} />
              <span>{state.player.name}</span>
            </div>
            <div>{state.player.class || "Warrior"} · {originForClass(state.player.class).name}</div>
            <div>Hair: {app.hairStyle}{state.player.equipment?.HEAD ? " (peeks under head gear)" : ""}</div>
            <div style={{ fontSize: 10, color: "#9C8E75" }}>Changes update live on the map!</div>
          </div>
        </div>

        {/* Options scroll; preview above and Save below stay pinned. */}
        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", paddingRight: 4,
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0 16px" }}>
        {/* Hair Style */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", color: "#FFD700", marginBottom: 5 }}>Hair Style</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {HAIR_STYLES.map(s => (
              <button
                key={s.id}
                aria-pressed={app.hairStyle === s.id}
                onClick={() => applyChange({ hairStyle: s.id })}
                style={{
                  padding: "6px 10px", minHeight: 44,
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: "bold",
                  cursor: "pointer",
                  background: app.hairStyle === s.id ? "#8B5E2A" : "#2D2218",
                  color: app.hairStyle === s.id ? "#FFD700" : "#DDD",
                  border: app.hairStyle === s.id ? "1.5px solid #FFD700" : "1px solid #4A3A2A",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hair Color */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", color: "#FFD700", marginBottom: 5 }}>Hair Color</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {HAIR_COLORS.map(c => (
              <button
                key={c.hex}
                title={c.name}
                aria-label={`Hair ${c.name}`}
                aria-pressed={app.hairColor === c.hex}
                onClick={() => applyChange({ hairColor: c.hex })}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: c.hex,
                  cursor: "pointer",
                  border: app.hairColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                  color: "#FFF", fontSize: 16, fontWeight: 900, lineHeight: 1,
                  textShadow: "0 1px 2px #000, 0 0 3px #000",
                }}
              >{app.hairColor === c.hex ? "✓" : ""}</button>
            ))}
          </div>
        </div>

        {/* Skin Tone */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", color: "#FFD700", marginBottom: 5 }}>Skin Tone</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {SKIN_TONES.map(c => (
              <button
                key={c.hex}
                title={c.name}
                aria-label={`Skin ${c.name}`}
                aria-pressed={app.skinColor === c.hex}
                onClick={() => applyChange({ skinColor: c.hex })}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: c.hex,
                  cursor: "pointer",
                  border: app.skinColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                  color: "#FFF", fontSize: 16, fontWeight: 900, lineHeight: 1,
                  textShadow: "0 1px 2px #000, 0 0 3px #000",
                }}
              >{app.skinColor === c.hex ? "✓" : ""}</button>
            ))}
          </div>
        </div>

        {/* Outfit Dye */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", color: "#FFD700", marginBottom: 5 }}>Tunic / Robe Dye</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {OUTFIT_DYES.map(c => (
              <button
                key={c.hex}
                title={c.name}
                aria-label={`Outfit ${c.name}`}
                aria-pressed={app.outfitColor === c.hex}
                onClick={() => applyChange({ outfitColor: c.hex })}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 6,
                  background: c.hex,
                  cursor: "pointer",
                  border: app.outfitColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                  color: "#FFF", fontSize: 16, fontWeight: 900, lineHeight: 1,
                  textShadow: "0 1px 2px #000, 0 0 3px #000",
                }}
              >{app.outfitColor === c.hex ? "✓" : ""}</button>
            ))}
          </div>
        </div>

        {/* Trim & Cape Dye */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", color: "#FFD700", marginBottom: 5 }}>Cape &amp; Trim Dye</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {TRIM_DYES.map(c => (
              <button
                key={c.hex}
                title={c.name}
                aria-label={`Trim ${c.name}`}
                aria-pressed={app.trimColor === c.hex}
                onClick={() => applyChange({ trimColor: c.hex })}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 6,
                  background: c.hex,
                  cursor: "pointer",
                  border: app.trimColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                  color: "#FFF", fontSize: 16, fontWeight: 900, lineHeight: 1,
                  textShadow: "0 1px 2px #000, 0 0 3px #000",
                }}
              >{app.trimColor === c.hex ? "✓" : ""}</button>
            ))}
          </div>
        </div>

        </div>
        <button
          onClick={() => {
            setState(s => { addChat(s, "🪞 Updated hero style & outfit dyes!", "#FFD700"); });
            forceUpdate();
            onClose();
          }}
          style={{
            width: "100%",
            minHeight: 48, flex: "0 0 auto", marginTop: 8,
            padding: "9px 0",
            borderRadius: 7,
            background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)",
            color: "#FFF",
            fontWeight: "bold",
            fontSize: 12,
            border: "1px solid #81C784",
            cursor: "pointer",
          }}
        >
          ✓ Save &amp; Close
        </button>
      </div>
    </div>
  );
};
