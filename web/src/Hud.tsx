import React from "react";
import type { GameState } from "./engine";
import { getLevelForXp, getXpForLevel, SKILLS } from "./data/gameConfig";
import { getItem } from "./data/items";
import type { EquipmentSlot } from "./types";

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  activeTab: string;
  setActiveTab: (t: string) => void;
}

const EQUIP_SLOTS: { slot: EquipmentSlot; label: string; emoji: string }[] = [
  { slot: "HEAD", label: "Head", emoji: "🪖" },
  { slot: "CAPE", label: "Cape", emoji: "🧣" },
  { slot: "AMULET", label: "Amulet", emoji: "📿" },
  { slot: "WEAPON", label: "Weapon", emoji: "⚔️" },
  { slot: "BODY", label: "Body", emoji: "🛡️" },
  { slot: "SHIELD", label: "Shield", emoji: "🛡️" },
  { slot: "LEGS", label: "Legs", emoji: "👖" },
  { slot: "GLOVES", label: "Gloves", emoji: "🧤" },
  { slot: "BOOTS", label: "Boots", emoji: "👢" },
  { slot: "RING", label: "Ring", emoji: "💍" },
  { slot: "AMMO", label: "Ammo", emoji: "🎯" },
];

export const Hud: React.FC<Props> = ({ state, setState, forceUpdate, activeTab, setActiveTab }) => {
  const player = state.player;

  const handleInvClick = (slotIndex: number) => {
    const slot = player.inventory[slotIndex];
    if (!slot) return;
    const def = getItem(slot.itemId);
    if (def.slot) {
      setState(s => { equipItem(s, slotIndex); });
    } else if (def.isConsumable || def.prayerXp || def.isMysteryBox) {
      setState(s => { consumeItem(s, slotIndex); });
    }
    forceUpdate();
  };

  const handleEquipClick = (slot: EquipmentSlot) => {
    setState(s => { unequipItem(s, slot); });
    forceUpdate();
  };

  return (
    <>
      {/* Top bar */}
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13 }}>⚔️ Dungeon Quest</span>
          <span style={{ color: "#FFF", fontSize: 11, marginLeft: 8 }}>{state.zone.name}</span>
        </div>
        <div style={styles.topBarRight}>
          <span style={{ color: "#FFD700", fontSize: 11 }}>🪙 {countCoins(player)}</span>
          <span style={{ color: "#00E5FF", fontSize: 11, marginLeft: 8 }}>Combat: {player.combatLevel}</span>
        </div>
      </div>

      {/* HP/Prayer/Run orbs */}
      <div style={styles.orbsContainer}>
        <Orb label="HP" value={player.hp} max={player.maxHp} color="#FF4444" icon="❤️" />
        <Orb label="Pray" value={player.prayer} max={player.maxPrayer} color="#00E5FF" icon="✨" />
        <Orb label="Spec" value={player.specEnergy} max={100} color="#FF9800" icon="⚡" />
      </div>

      {/* Minimap */}
      <Minimap state={state} />

      {/* Chatbox */}
      <div style={styles.chatbox}>
        {state.chatLogs.slice(-6).map(log => (
          <div key={log.id} style={{ color: log.color, fontSize: 10, lineHeight: "14px", padding: "0 4px" }}>
            {log.message}
          </div>
        ))}
      </div>

      {/* Bottom panel: tabs */}
      <div style={styles.bottomPanel}>
        <div style={styles.tabBar}>
          {["inventory", "equipment", "skills", "options"].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(activeTab === tab ? "" : tab)}
              style={{
                ...styles.tabBtn,
                background: activeTab === tab ? "#4a3a2a" : "#2a2a1a",
                borderBottom: activeTab === tab ? "2px solid #FFD700" : "none",
              }}
            >
              {tab === "inventory" ? "🎒" : tab === "equipment" ? "⚔️" : tab === "skills" ? "📊" : "⚙️"} {tab}
            </button>
          ))}
        </div>

        {activeTab === "inventory" && (
          <div style={styles.invGrid}>
            {player.inventory.map((slot, i) => (
              <div
                key={i}
                onClick={() => handleInvClick(i)}
                style={styles.invSlot}
                title={slot ? getItem(slot.itemId).name : ""}
              >
                {slot && (
                  <>
                    <span style={{ fontSize: 18 }}>{getItem(slot.itemId).iconEmoji}</span>
                    {slot.amount > 1 && (
                      <span style={styles.stackCount}>{slot.amount}</span>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === "equipment" && (
          <div style={styles.equipPanel}>
            {EQUIP_SLOTS.map(({ slot, label, emoji }) => {
              const itemId = player.equipment[slot];
              const def = itemId ? getItem(itemId) : null;
              return (
                <div
                  key={slot}
                  onClick={() => itemId && handleEquipClick(slot)}
                  style={styles.equipSlot}
                  title={def ? `${def.name} (click to unequip)` : label}
                >
                  {def ? (
                    <span style={{ fontSize: 18 }}>{def.iconEmoji}</span>
                  ) : (
                    <span style={{ fontSize: 12, opacity: 0.3 }}>{emoji}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "skills" && (
          <div style={styles.skillsPanel}>
            {SKILLS.map(skill => {
              const s = player.skills[skill.id];
              if (!s) return null;
              const level = getLevelForXp(s.xp);
              return (
                <div key={skill.id} style={styles.skillRow} title={`${skill.name}: ${s.xp.toLocaleString()} XP`}>
                  <span style={{ fontSize: 12 }}>{skill.iconEmoji}</span>
                  <span style={{ color: "#FFF", fontSize: 10, minWidth: 55 }}>{skill.name}</span>
                  <span style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold" }}>{level}</span>
                  {level < 99 && (
                    <div style={styles.xpBar}>
                      <div style={{
                        ...styles.xpBarFill,
                        width: `${((s.xp - getXpForLevel(level)) / (getXpForLevel(level + 1) - getXpForLevel(level))) * 100}%`,
                      }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "options" && (
          <div style={styles.optionsPanel}>
            <div style={{ color: "#FFF", fontSize: 11, marginBottom: 8 }}>Combat Style:</div>
            {(["ACCURATE", "AGGRESSIVE", "DEFENSIVE"] as const).map(style => (
              <button
                key={style}
                onClick={() => { setState(s => { s.player.combatStyle = style; }); forceUpdate(); }}
                style={{
                  ...styles.optionBtn,
                  background: player.combatStyle === style ? "#4a3a2a" : "#2a2a1a",
                  border: player.combatStyle === style ? "1px solid #FFD700" : "1px solid #555",
                }}
              >
                {style}
              </button>
            ))}
            <div style={{ color: "#888", fontSize: 9, marginTop: 8 }}>
              Click an NPC to attack. Click trees/rocks to gather. Click fishing spots to fish.
            </div>
          </div>
        )}
      </div>
    </>
  );
};

const Orb: React.FC<{ label: string; value: number; max: number; color: string; icon: string }> = ({ label, value, max, color, icon }) => {
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div style={styles.orb}>
      <div style={{ ...styles.orbBg, background: `conic-gradient(${color} ${pct * 360}deg, #333 ${pct * 360}deg)` }} />
      <span style={styles.orbIcon}>{icon}</span>
      <span style={styles.orbText}>{value}/{max}</span>
    </div>
  );
};

const Minimap: React.FC<{ state: GameState }> = ({ state }) => {
  const size = 100;
  const scale = size / Math.max(state.zone.width, state.zone.height);
  return (
    <div style={styles.minimap}>
      <svg width={size} height={size} style={{ borderRadius: "50%" }}>
        {state.entities.filter(e => !e.isDead).map(e => {
          const x = e.tileX * scale;
          const y = e.tileY * scale;
          const isCombat = e.combatLevel > 0;
          return <circle key={e.id} cx={x} cy={y} r={1.5} fill={isCombat ? "#FF4444" : e.isResource ? "#4CAF50" : "#FFF"} />;
        })}
        {/* Player */}
        <circle cx={state.player.tileX * scale} cy={state.player.tileY * scale} r={2} fill="#00E5FF" />
      </svg>
    </div>
  );
};

function countCoins(player: any): number {
  return player.inventory.reduce((sum: number, s: any) => sum + (s?.itemId === "coins" ? s.amount : 0), 0);
}

// Import equip/unequip/consume from engine
import { equipItem, unequipItem, consumeItem } from "./engine";

const styles: Record<string, React.CSSProperties> = {
  topBar: {
    position: "absolute", top: 0, left: 0, right: 0, height: 28,
    background: "rgba(20,20,10,0.9)", display: "flex", justifyContent: "space-between",
    alignItems: "center", padding: "0 8px", zIndex: 10, borderBottom: "1px solid #4a3a2a",
  },
  topBarLeft: { display: "flex", alignItems: "center" },
  topBarRight: { display: "flex", alignItems: "center" },
  orbsContainer: {
    position: "absolute", top: 34, left: 6, display: "flex", gap: 4, zIndex: 10,
  },
  orb: {
    width: 44, height: 44, position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
  },
  orbBg: {
    position: "absolute", width: 40, height: 40, borderRadius: "50%", border: "2px solid #1a1a0a",
  },
  orbIcon: { fontSize: 14, zIndex: 1, filter: "drop-shadow(1px 1px 1px #000)" },
  orbText: { position: "absolute", bottom: -2, fontSize: 8, color: "#FFF", zIndex: 1, textShadow: "1px 1px 1px #000" },
  minimap: {
    position: "absolute", top: 34, right: 6, width: 100, height: 100, zIndex: 10,
    borderRadius: "50%", overflow: "hidden", border: "2px solid #4a3a2a", background: "rgba(0,0,0,0.6)",
  },
  chatbox: {
    position: "absolute", bottom: 0, left: 0, right: 0, height: 90,
    background: "rgba(20,20,10,0.85)", overflowY: "auto" as const, zIndex: 5,
    borderTop: "1px solid #4a3a2a", padding: "2px 0",
  },
  bottomPanel: {
    position: "absolute", bottom: 90, right: 0, width: 200, zIndex: 8,
    background: "rgba(30,25,15,0.95)", borderRadius: "8px 0 0 0", border: "1px solid #4a3a2a",
  },
  tabBar: { display: "flex", borderBottom: "1px solid #4a3a2a" },
  tabBtn: {
    flex: 1, padding: "4px 2px", border: "none", color: "#FFF", fontSize: 8,
    cursor: "pointer", textTransform: "capitalize" as const,
  },
  invGrid: {
    display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2, padding: 4,
    maxHeight: 160, overflowY: "auto" as const,
  },
  invSlot: {
    width: 42, height: 42, background: "#2a2a1a", border: "1px solid #3a3a2a",
    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
    position: "relative" as const, borderRadius: 2,
  },
  stackCount: {
    position: "absolute", bottom: 0, right: 1, fontSize: 9, color: "#FFD700",
    textShadow: "1px 1px 1px #000", fontWeight: "bold" as const,
  },
  equipPanel: {
    display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2, padding: 4,
    maxHeight: 160, overflowY: "auto" as const,
  },
  equipSlot: {
    width: 42, height: 42, background: "#2a2a1a", border: "1px solid #3a3a2a",
    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", borderRadius: 2,
  },
  skillsPanel: {
    padding: 4, maxHeight: 160, overflowY: "auto" as const,
  },
  skillRow: {
    display: "flex", alignItems: "center", gap: 4, padding: "2px 0",
  },
  xpBar: {
    flex: 1, height: 6, background: "#1a1a0a", borderRadius: 3, marginLeft: 4, overflow: "hidden",
  },
  xpBarFill: {
    height: "100%", background: "#4CAF50", borderRadius: 3,
  },
  optionsPanel: {
    padding: 8, maxHeight: 160, overflowY: "auto" as const,
  },
  optionBtn: {
    display: "block", width: "100%", padding: "4px 8px", marginBottom: 4,
    color: "#FFF", fontSize: 10, cursor: "pointer", borderRadius: 3,
  },
};
