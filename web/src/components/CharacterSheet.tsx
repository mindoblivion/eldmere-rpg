import React from "react";
import type { PlayerState } from "../engine";
import { getItem } from "../data/items";
import { deriveStats } from "../characterStats";

interface CharacterSheetProps {
  player: PlayerState;
  equipBonus?: any;
  onClose: () => void;
}

export const CharacterSheet: React.FC<CharacterSheetProps> = ({ player, equipBonus, onClose }) => {
  const stats = deriveStats(player);
  const title = player.activeTitle || "Squire of the Ninth Oath";
  const heroClass = player.class || "Warrior";
  const heroEmoji = player.emoji || "⚔️";

  // Calculate total level
  let totalLevel = 0;
  for (const s of Object.values(player.skills ?? {})) {
    totalLevel += s.level ?? 1;
  }

  const equipmentSlots = [
    { key: "HEAD", label: "Head", icon: "👑" },
    { key: "CAPE", label: "Cape", icon: "🧣" },
    { key: "AMULET", label: "Amulet", icon: "📿" },
    { key: "WEAPON", label: "Weapon", icon: "⚔️" },
    { key: "BODY", label: "Torso", icon: "🥋" },
    { key: "SHIELD", label: "Shield", icon: "🛡️" },
    { key: "LEGS", label: "Legs", icon: "👖" },
    { key: "GLOVES", label: "Hands", icon: "🧤" },
    { key: "BOOTS", label: "Boots", icon: "👢" },
    { key: "RING", label: "Ring", icon: "💍" },
    { key: "AMMO", label: "Quiver", icon: "🏹" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Character Sheet"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(10, 8, 14, 0.85)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 110,
        padding: 12,
        userSelect: "none",
        touchAction: "manipulation",
      }}
    >
      <div
        style={{
          background: "linear-gradient(180deg, #221A15 0%, #15100D 100%)",
          border: "2px solid #8D6E63",
          borderRadius: 12,
          boxShadow: "0 12px 40px rgba(0,0,0,0.9), 0 0 20px rgba(255,215,0,0.15)",
          width: "min(96vw, 480px)",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "12px 16px",
            borderBottom: "1px solid #4A3A2A",
            background: "rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 24 }}>{heroEmoji}</span>
            <div>
              <div style={{ color: "#FFD700", fontWeight: 900, fontSize: 15, letterSpacing: 0.5 }}>
                {player.name || "Adventurer"}
              </div>
              <div style={{ color: "#E040FB", fontSize: 11, fontWeight: "bold" }}>
                👑 {title}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Character Sheet"
            style={{
              background: "#3A2B20",
              border: "1px solid #6D5440",
              color: "#FFD700",
              borderRadius: "50%",
              width: 38,
              height: 38,
              fontSize: 16,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div style={{ overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Identity & Rank Badge */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 8,
              background: "#18120E",
              padding: 10,
              borderRadius: 8,
              border: "1px solid #3A2B20",
              textAlign: "center",
            }}
          >
            <div>
              <div style={{ color: "#888", fontSize: 10 }}>CLASS</div>
              <div style={{ color: "#FFF", fontSize: 13, fontWeight: "bold" }}>{heroClass}</div>
            </div>
            <div>
              <div style={{ color: "#888", fontSize: 10 }}>COMBAT LVL</div>
              <div style={{ color: "#00FF80", fontSize: 14, fontWeight: 900 }}>{player.combatLevel ?? 3}</div>
            </div>
            <div>
              <div style={{ color: "#888", fontSize: 10 }}>TOTAL SKILLS</div>
              <div style={{ color: "#FFD700", fontSize: 14, fontWeight: 900 }}>{totalLevel}</div>
            </div>
          </div>

          {/* Vitals & Energy Bars */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
              <span style={{ color: "#FF5252", fontWeight: "bold" }}>❤️ Hitpoints</span>
              <span style={{ color: "#FFF" }}>{player.hp} / {player.maxHp}</span>
            </div>
            <div style={{ width: "100%", height: 8, background: "#331515", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: `${Math.min(100, Math.max(0, (player.hp / player.maxHp) * 100))}%`, height: "100%", background: "linear-gradient(90deg, #D32F2F, #FF5252)" }} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 4 }}>
              <span style={{ color: "#40C4FF", fontWeight: "bold" }}>🕯️ Oath Radiance</span>
              <span style={{ color: "#FFF" }}>{player.prayer} / {player.maxPrayer}</span>
            </div>
            <div style={{ width: "100%", height: 8, background: "#102533", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: `${Math.min(100, Math.max(0, (player.prayer / player.maxPrayer) * 100))}%`, height: "100%", background: "linear-gradient(90deg, #0288D1, #40C4FF)" }} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 4 }}>
              <span style={{ color: "#FFD700", fontWeight: "bold" }}>⚡ Special Attack</span>
              <span style={{ color: "#FFF" }}>{player.specEnergy ?? 100}%</span>
            </div>
            <div style={{ width: "100%", height: 8, background: "#332B10", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: `${Math.min(100, Math.max(0, player.specEnergy ?? 100))}%`, height: "100%", background: "linear-gradient(90deg, #F57F17, #FFD700)" }} />
            </div>
          </div>

          {/* Combat Attributes (The Ninth Oath System) */}
          <div style={{ background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <div style={{ color: "#FFD700", fontSize: 12, fontWeight: 900, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <span>⚔️</span> Eldmere Combat Mastery
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", fontSize: 11 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Attack Power</span>
                <span style={{ color: "#FFF", fontWeight: "bold" }}>+{stats.attackPower}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Armor Defense</span>
                <span style={{ color: "#FFF", fontWeight: "bold" }}>+{stats.armorDefense}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Critical Strike</span>
                <span style={{ color: "#FFB300", fontWeight: "bold" }}>{(stats.critChance * 100).toFixed(1)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Crit Damage</span>
                <span style={{ color: "#FFB300", fontWeight: "bold" }}>{stats.critMultiplier.toFixed(2)}x</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Damage Reduction</span>
                <span style={{ color: "#00E5FF", fontWeight: "bold" }}>{(stats.damageReduction * 100).toFixed(0)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Dodge Chance</span>
                <span style={{ color: "#69F0AE", fontWeight: "bold" }}>{(stats.dodgeChance * 100).toFixed(1)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Fire Resistance</span>
                <span style={{ color: "#FF7043", fontWeight: "bold" }}>{(stats.resistances.fire * 100).toFixed(0)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Void Resistance</span>
                <span style={{ color: "#B388FF", fontWeight: "bold" }}>{(stats.resistances.void * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          {/* Equipped Armaments */}
          <div style={{ background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <div style={{ color: "#FFD700", fontSize: 12, fontWeight: 900, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <span>🛡️</span> Equipped Relics & Gear
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 6 }}>
              {equipmentSlots.map(slot => {
                const itemId = (player.equipment as any)?.[slot.key];
                const item = itemId ? getItem(itemId) : null;
                return (
                  <div
                    key={slot.key}
                    style={{
                      background: item ? "rgba(42,32,22,0.9)" : "rgba(20,15,10,0.6)",
                      border: item ? "1px solid #8D6E63" : "1px dashed #3A2B20",
                      borderRadius: 6,
                      padding: "6px 8px",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: 16 }}>{item ? item.iconEmoji : slot.icon}</span>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      <div style={{ color: "#777", fontSize: 8 }}>{slot.label}</div>
                      <div style={{ color: item ? "#FFF" : "#555", fontSize: 10, fontWeight: "bold" }}>
                        {item ? item.name : "Empty"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Close */}
        <div style={{ padding: 12, borderTop: "1px solid #3A2B20", background: "rgba(0,0,0,0.2)" }}>
          <button
            onClick={onClose}
            style={{
              width: "100%",
              padding: "10px 0",
              background: "linear-gradient(180deg, #5D4037 0%, #3E2723 100%)",
              border: "1px solid #8D6E63",
              color: "#FFD700",
              fontWeight: "bold",
              fontSize: 13,
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
