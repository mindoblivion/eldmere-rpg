import React, { useEffect } from "react";
import { pushBackHandler } from "../backStack";
import type { GameState, PlayerAppearance } from "../engine";
import { updatePlayerAppearance, addChat } from "../engine";
import { soundEngine } from "../audio";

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
        padding: 12,
        userSelect: "none",
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "min(92vw, 360px)",
          maxHeight: "86vh",
          overflowY: "auto",
          background: "linear-gradient(180deg, #2D231A 0%, #1C150F 100%)",
          border: "2px solid #C89B3C",
          borderRadius: 10,
          boxShadow: "0 12px 32px rgba(0,0,0,0.85)",
          padding: 14,
          color: "#F5EAD4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, borderBottom: "1px solid #4A3A2A", paddingBottom: 8 }}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 14 }}>🪞 Hero Style &amp; Wardrobe</span>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "#4A2C22",
              color: "#FFF",
              border: "1px solid #8A5A4A",
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 12,
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {/* Live CSS Preview Avatar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12, background: "rgba(0,0,0,0.45)", borderRadius: 8, padding: 12, border: "1px solid #3D2E20" }}>
          <div style={{ position: "relative", width: 54, height: 68, display: "flex", flexDirection: "column", alignItems: "center" }}>
            {/* Hair preview */}
            {app.hairStyle !== "bald" && (
              <div style={{
                width: app.hairStyle === "long" ? 28 : 24,
                height: app.hairStyle === "spiky" ? 14 : 11,
                background: app.hairColor,
                borderRadius: app.hairStyle === "spiky" ? "2px 2px 0 0" : "12px 12px 2px 2px",
                marginBottom: -4,
                zIndex: 2,
              }} />
            )}
            {/* Head */}
            <div style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: app.skinColor,
              border: "1px solid rgba(0,0,0,0.5)",
              zIndex: 1,
            }} />
            {/* Robe/Tunic */}
            <div style={{
              width: 34,
              height: 30,
              marginTop: 2,
              background: app.outfitColor,
              borderTop: "1px solid rgba(0,0,0,0.5)",
              borderLeft: "1px solid rgba(0,0,0,0.5)",
              borderRight: "1px solid rgba(0,0,0,0.5)",
              borderBottom: `5px solid ${app.trimColor}`,
              borderRadius: "8px 8px 3px 3px",
            }} />
          </div>
          <div style={{ marginLeft: 14, fontSize: 11, color: "#CFC2A8", lineHeight: 1.4 }}>
            <div style={{ color: "#FFD700", fontWeight: "bold" }}>{state.player.name}</div>
            <div>Hair: {app.hairStyle}</div>
            <div style={{ fontSize: 10, color: "#9C8E75" }}>Changes update live on the map!</div>
          </div>
        </div>

        {/* Hair Style */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", color: "#FFD700", marginBottom: 5 }}>Hair Style</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {HAIR_STYLES.map(s => (
              <button
                key={s.id}
                onClick={() => applyChange({ hairStyle: s.id })}
                style={{
                  padding: "6px 10px",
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
                onClick={() => applyChange({ hairColor: c.hex })}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: c.hex,
                  cursor: "pointer",
                  border: app.hairColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                }}
              />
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
                onClick={() => applyChange({ skinColor: c.hex })}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: c.hex,
                  cursor: "pointer",
                  border: app.skinColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                }}
              />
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
                onClick={() => applyChange({ outfitColor: c.hex })}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  background: c.hex,
                  cursor: "pointer",
                  border: app.outfitColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                }}
              />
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
                onClick={() => applyChange({ trimColor: c.hex })}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  background: c.hex,
                  cursor: "pointer",
                  border: app.trimColor === c.hex ? "2.5px solid #FFD700" : "1.5px solid #666",
                }}
              />
            ))}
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
            padding: "9px 0",
            borderRadius: 7,
            background: "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)",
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
