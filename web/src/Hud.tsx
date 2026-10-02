import React from "react";
import type { GameState } from "./engine";
import { getLevelForXp, getXpForLevel, SKILLS } from "./data/gameConfig";
import { getItem } from "./data/items";
import type { EquipmentSlot } from "./types";
import { equipItem, unequipItem, consumeItem } from "./engine";
import { StatusOrb } from "./components/StatusOrb";
import { Minimap } from "./components/Minimap";
import { Chatbox } from "./components/Chatbox";

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  activeTab: string;
  setActiveTab: (t: string) => void;
}

const RIGHT_TABS = [
  { id: "combat_stats", icon: "⚔️", label: "Combat" },
  { id: "skills", icon: "📊", label: "Stats" },
  { id: "quest_journal", icon: "📜", label: "Quest" },
  { id: "inventory", icon: "🎒", label: "Inv" },
  { id: "worn_equipment", icon: "🛡️", label: "Equip" },
  { id: "prayer", icon: "✝️", label: "Pray" },
  { id: "magic_spellbook", icon: "🧙", label: "Mage" },
];

const LEFT_TABS = [
  { id: "clan_chat", icon: "👥", label: "Clan" },
  { id: "friends_list", icon: "😊", label: "Friends" },
  { id: "settings", icon: "⚙️", label: "Options" },
  { id: "emotes", icon: "🕺", label: "Emotes" },
  { id: "music_player", icon: "🎵", label: "Music" },
  { id: "account_management", icon: "👤", label: "Account" },
];

const RIGHT_TAB_IDS = new Set(RIGHT_TABS.map(t => t.id));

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

function countCoins(player: any): number {
  return player.inventory.reduce((sum: number, s: any) => sum + (s?.itemId === "coins" ? s.amount : 0), 0);
}

export const Hud: React.FC<Props> = ({ state, setState, forceUpdate, activeTab, setActiveTab }) => {
  const player = state.player;
  const isRightTab = RIGHT_TAB_IDS.has(activeTab);
  const drawerOpen = activeTab !== "";

  const handleInvClick = (slotIndex: number) => {
    const slot = player.inventory[slotIndex];
    if (!slot) return;
    const def = getItem(slot.itemId);
    if (def.slot) { setState(s => { equipItem(s, slotIndex); }); }
    else if (def.isConsumable || def.prayerXp || def.isMysteryBox) { setState(s => { consumeItem(s, slotIndex); }); }
    forceUpdate();
  };

  const handleEquipClick = (slot: EquipmentSlot) => {
    setState(s => { unequipItem(s, slot); });
    forceUpdate();
  };

  const toggleTab = (id: string) => setActiveTab(activeTab === id ? "" : id);

  return (
    <>
      {/* === TOP-LEFT: Status strip === */}
      <div style={{
        position: "absolute", top: 4, left: 4, zIndex: 10,
        display: "flex", flexDirection: "column", gap: 2,
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          background: "rgba(27,22,17,0.9)", border: "1px solid #423525",
          borderRadius: 4, padding: "2px 5px",
        }}>
          <span style={{ color: "#FFEE33", fontSize: 9, fontWeight: "bold", textShadow: "1px 1px 1px #000" }}>⚔️ Dungeon Quest</span>
          <span style={{ color: "#FFF", fontSize: 8, textShadow: "1px 1px 1px #000" }}>{state.zone.name}</span>
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          background: "rgba(27,22,17,0.9)", border: "1px solid #423525",
          borderRadius: 4, padding: "2px 5px",
        }}>
          <span style={{ color: "#FFD700", fontSize: 8, textShadow: "1px 1px 1px #000" }}>🪙 {countCoins(player)}</span>
          <span style={{ color: "#00E5FF", fontSize: 8, textShadow: "1px 1px 1px #000" }}>CB: {player.combatLevel}</span>
          <span style={{ color: "#00FF80", fontSize: 8, textShadow: "1px 1px 1px #000" }}>🛡️ Safe</span>
        </div>
      </div>

      {/* === TOP-RIGHT: Status orbs + Minimap === */}
      <div style={{
        position: "absolute", top: 4, right: 4, zIndex: 10,
        display: "flex", gap: 3, alignItems: "flex-start",
      }}>
        {/* Orbs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: "flex-end" }}>
          <StatusOrb icon="❤️" currentVal={player.hp} maxVal={player.maxHp} fillColor="#00D13B" borderColor="#D32F2F" />
          <StatusOrb icon="✝️" currentVal={player.prayer} maxVal={player.maxPrayer} fillColor="#00E5FF" borderColor="#0288D1" />
          <StatusOrb icon="⚡" currentVal={player.runEnergy} maxVal={100} fillColor="#FFD700" borderColor="#2E7D32" />
          <StatusOrb icon="⚔️" currentVal={player.specEnergy} maxVal={100} fillColor="#FF9100" borderColor="#FF9100" />
        </div>
        {/* Minimap */}
        <Minimap state={state} />
      </div>

      {/* === LEFT EDGE: Secondary stone tabs === */}
      <div style={{
        position: "absolute", left: 2, top: "50%", transform: "translateY(-50%)",
        zIndex: 6, display: "flex", flexDirection: "column", gap: 2, alignItems: "center",
      }}>
        {LEFT_TABS.map(tab => (
          <StoneTab
            key={tab.id}
            icon={tab.icon}
            label={tab.label}
            active={activeTab === tab.id}
            onClick={() => toggleTab(tab.id)}
          />
        ))}
      </div>

      {/* === RIGHT EDGE: Primary stone tabs === */}
      <div style={{
        position: "absolute", right: 2, top: "50%", transform: "translateY(-50%)",
        zIndex: 6, display: "flex", flexDirection: "column", gap: 2, alignItems: "center",
      }}>
        {RIGHT_TABS.map(tab => (
          <StoneTab
            key={tab.id}
            icon={tab.icon}
            label={tab.label}
            active={activeTab === tab.id}
            onClick={() => toggleTab(tab.id)}
          />
        ))}
      </div>

      {/* === SIDE DRAWER === */}
      {drawerOpen && (
        <div style={{
          position: "absolute", bottom: 0,
          [isRightTab ? "right" : "left"]: 0,
          width: 160, maxHeight: 250, zIndex: 8,
          background: "rgba(26,21,16,0.95)", borderRadius: "6px 0 0 0",
          border: "1.5px solid #6B583E", borderBottom: "none",
          [isRightTab ? "borderRight" : "borderLeft"]: "none",
          padding: 5, boxSizing: "border-box", overflowY: "auto",
        } as React.CSSProperties}>
          {/* Drawer content */}
          {activeTab === "inventory" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4, textShadow: "1px 1px 1px #000" }}>🎒 Inventory</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2 }}>
                {player.inventory.map((slot, i) => (
                  <div key={i} onClick={() => handleInvClick(i)} style={invSlotStyle} title={slot ? getItem(slot.itemId).name : ""}>
                    {slot && (
                      <>
                        <span style={{ fontSize: 14 }}>{getItem(slot.itemId).iconEmoji}</span>
                        {slot.amount > 1 && <span style={stackCountStyle}>{slot.amount}</span>}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "worn_equipment" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4, textShadow: "1px 1px 1px #000" }}>🛡️ Equipment</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2 }}>
                {EQUIP_SLOTS.map(({ slot, label, emoji }) => {
                  const itemId = player.equipment[slot];
                  const def = itemId ? getItem(itemId) : null;
                  return (
                    <div key={slot} onClick={() => itemId && handleEquipClick(slot)} style={equipSlotStyle} title={def ? `${def.name} (tap to unequip)` : label}>
                      {def ? <span style={{ fontSize: 14 }}>{def.iconEmoji}</span> : <span style={{ fontSize: 10, opacity: 0.3 }}>{emoji}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "skills" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4, textShadow: "1px 1px 1px #000" }}>📊 Skills</div>
              {SKILLS.map(skill => {
                const s = player.skills[skill.id];
                if (!s) return null;
                const level = getLevelForXp(s.xp);
                return (
                  <div key={skill.id} style={{ display: "flex", alignItems: "center", gap: 3, padding: "1px 0" }} title={`${skill.name}: ${s.xp.toLocaleString()} XP`}>
                    <span style={{ fontSize: 10 }}>{skill.iconEmoji}</span>
                    <span style={{ color: "#FFF", fontSize: 8, minWidth: 48, textShadow: "1px 1px 1px #000" }}>{skill.name}</span>
                    <span style={{ color: "#FFEE33", fontSize: 9, fontWeight: "bold" }}>{level}</span>
                    {level < 99 && (
                      <div style={{ flex: 1, height: 5, background: "#1a1a0a", borderRadius: 3, marginLeft: 3, overflow: "hidden" }}>
                        <div style={{ height: "100%", background: "#4CAF50", borderRadius: 3, width: `${((s.xp - getXpForLevel(level)) / (getXpForLevel(level + 1) - getXpForLevel(level))) * 100}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "combat_stats" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4, textShadow: "1px 1px 1px #000" }}>⚔️ Combat</div>
              <div style={{ color: "#FFF", fontSize: 8, marginBottom: 4 }}>Combat Level: <span style={{ color: "#FFEE33", fontWeight: "bold" }}>{player.combatLevel}</span></div>
              <div style={{ color: "#FFF", fontSize: 8, marginBottom: 4 }}>Combat Style:</div>
              {(["ACCURATE", "AGGRESSIVE", "DEFENSIVE"] as const).map(style => (
                <button
                  key={style}
                  onClick={() => { setState(s => { s.player.combatStyle = style; }); forceUpdate(); }}
                  style={{
                    display: "block", width: "100%", padding: "3px 6px", marginBottom: 3,
                    color: "#FFF", fontSize: 8, cursor: "pointer", borderRadius: 3,
                    background: player.combatStyle === style ? "#4a3a2a" : "#2a2a1a",
                    border: player.combatStyle === style ? "1px solid #FFEE33" : "1px solid #555",
                  }}
                >
                  {style}
                </button>
              ))}
            </div>
          )}

          {activeTab === "prayer" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4 }}>✝️ Prayer</div>
              <div style={{ color: "#8C8070", fontSize: 8, textAlign: "center", padding: 20 }}>Prayer coming soon</div>
            </div>
          )}
          {activeTab === "magic_spellbook" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4 }}>🧙 Spellbook</div>
              <div style={{ color: "#8C8070", fontSize: 8, textAlign: "center", padding: 20 }}>Magic coming soon</div>
            </div>
          )}
          {activeTab === "quest_journal" && (
            <div>
              <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4 }}>📜 Quest Journal</div>
              <div style={{ color: "#8C8070", fontSize: 8, textAlign: "center", padding: 20 }}>Quests coming soon</div>
            </div>
          )}
          {["clan_chat", "friends_list", "settings", "emotes", "music_player", "account_management"].includes(activeTab) && (
            <div style={{ color: "#8C8070", fontSize: 8, textAlign: "center", padding: 20 }}>
              {activeTab.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())} coming soon
            </div>
          )}
        </div>
      )}

      {/* === BOTTOM-LEFT: Chatbox === */}
      <Chatbox messages={state.chatLogs} width={drawerOpen ? "56%" : "74%"} />
    </>
  );
};

// === Stone Tab Button ===
const StoneTab: React.FC<{ icon: string; label: string; active: boolean; onClick: () => void }> = ({ icon, label, active, onClick }) => (
  <div
    onClick={onClick}
    style={{
      width: 30, minHeight: 32, cursor: "pointer", borderRadius: 4,
      background: active ? "#5A4833" : "#28211A",
      border: active ? "1.5px solid #FFEE33" : "1px solid #42372A",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: 2, boxSizing: "border-box",
    }}
  >
    <span style={{ fontSize: 12, lineHeight: 1 }}>{icon}</span>
    <span style={{ fontSize: 6, fontWeight: "bold", color: active ? "#FFEE33" : "#C0B29F", textShadow: "1px 1px 1px #000", lineHeight: 1.2 }}>{label}</span>
  </div>
);

const invSlotStyle: React.CSSProperties = {
  width: 34, height: 34, background: "#2a2a1a", border: "1px solid #3a3a2a",
  display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
  position: "relative", borderRadius: 2,
};

const stackCountStyle: React.CSSProperties = {
  position: "absolute", bottom: 0, right: 1, fontSize: 8, color: "#FFD700",
  textShadow: "1px 1px 1px #000", fontWeight: "bold",
};

const equipSlotStyle: React.CSSProperties = {
  width: 34, height: 34, background: "#2a2a1a", border: "1px solid #3a3a2a",
  display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", borderRadius: 2,
};
