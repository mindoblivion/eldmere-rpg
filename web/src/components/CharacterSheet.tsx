// Character sheet: attributes, derived stats, resistances, equipment
// bonuses and every skill (existing 21 + NEW_SKILLS) grouped by category.
// Pure display — all numbers come from characterStats.deriveStats, and the
// integrator supplies equipBonus wired to engine.getEquipmentBonus.
import React from "react";
import { SKILLS } from "../data/gameConfig";
import {
  EQUIPMENT_BONUS_KEYS,
  NEW_SKILLS,
  SKILL_CATEGORIES,
  SKILL_UNLOCKS,
  deriveStats,
  skillProgress,
  type SkillCategory,
} from "../characterStats";

export interface CharacterSheetPlayer {
  skills: Record<string, { xp: number; level: number }>;
  equipment?: Record<string, string | undefined>;
  name?: string;
  title?: string;
  activeTitle?: string;
  class?: string;
  emoji?: string;
  combatLevel?: number;
  hp?: number;
  maxHp?: number;
  prayer?: number;
  maxPrayer?: number;
}

export interface CharacterSheetProps {
  player: CharacterSheetPlayer;
  equipBonus: (key: string) => number;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<SkillCategory, string> = {
  combat: "⚔️ Combat",
  gathering: "🌿 Gathering",
  crafting: "⚒️ Crafting",
  social: "🗣️ Social",
};
const CATEGORY_ORDER: SkillCategory[] = ["combat", "gathering", "crafting", "social"];

const BONUS_LABELS: Record<string, string> = {
  attackBonus: "Attack bonus",
  attackSlash: "Slash attack",
  attackCrush: "Crush attack",
  attackStab: "Stab attack",
  attackRanged: "Ranged attack",
  attackMagic: "Magic attack",
  defenceBonus: "Defence bonus",
  defenceMelee: "Melee defence",
  defenceRanged: "Ranged defence",
  defenceMagic: "Magic defence",
  strengthBonus: "Strength bonus",
  rangedStrengthBonus: "Ranged strength",
  magicDamageBonusPercent: "Magic damage %",
  prayerBonus: "Prayer bonus",
};

const pct = (fraction: number) => `${(fraction * 100).toFixed(1)}%`;
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export const CharacterSheet: React.FC<CharacterSheetProps> = ({ player, equipBonus, onClose }) => {
  const bonus = typeof equipBonus === "function" ? equipBonus : () => 0;
  const stats = deriveStats(player, bonus);
  const title = player.activeTitle || player.title;
  const allSkills = [...SKILLS, ...NEW_SKILLS];
  const totalLevel = allSkills.reduce((sum, s) => {
    const entry = player.skills?.[s.id];
    return sum + (entry ? Math.max(entry.level || 0, skillProgress(entry.xp || 0).level) : s.defaultLevel);
  }, 0);
  const equipmentBonuses = EQUIPMENT_BONUS_KEYS
    .map((key) => ({ key, value: bonus(key) }))
    .filter((b) => Number.isFinite(b.value) && b.value !== 0);

  const attributeRows: [string, number][] = [
    ["💪 Might", stats.attributes.might],
    ["🎯 Dexterity", stats.attributes.dexterity],
    ["🧠 Intellect", stats.attributes.intellect],
    ["🕊️ Spirit", stats.attributes.spirit],
    ["❤️ Vitality", stats.attributes.vitality],
    ["👑 Charisma", stats.attributes.charisma],
    ["🍀 Luck", stats.attributes.luck],
  ];
  const derivedRows: [string, string][] = [
    ["Max health", `${stats.maxHp}`],
    ["Max prayer", `${stats.maxPrayer}`],
    ["Attack rating", `${stats.attackRating}`],
    ["Strength bonus", signed(stats.strengthBonus)],
    ["Ranged rating", `${stats.rangedRating}`],
    ["Magic rating", `${stats.magicRating}`],
    ["Defence rating", `${stats.defenceRating}`],
    ["Accuracy", pct(stats.accuracy)],
    ["Evasion", pct(stats.evasion)],
    ["Damage reduction", pct(stats.damageReduction)],
    ["Critical chance", pct(stats.critChance)],
    ["Critical damage", `×${stats.critMultiplier.toFixed(2)}`],
    ["Move speed", `+${pct(stats.moveSpeedBonus)}`],
    ["Experience bonus", `+${pct(stats.xpBonus)}`],
    ["Gold bonus", `+${pct(stats.goldBonus)}`],
    ["Carry capacity", signed(stats.carryBonus)],
    ["Health regen / tick", `${stats.regenPerTick}`],
  ];
  const resistanceRows: [string, number][] = [
    ["🔥 Fire", stats.resistances.fire],
    ["❄️ Frost", stats.resistances.frost],
    ["☠️ Poison", stats.resistances.poison],
    ["🌑 Shadow", stats.resistances.shadow],
    ["☀️ Holy", stats.resistances.holy],
  ];

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={panelStyle} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <div>
            <span style={{ fontSize: 16 }}>
              {player.emoji ? `${player.emoji} ` : "🧙 "}
              {player.name || "Adventurer"}
              {title ? <span style={{ color: "#FFD700" }}> — {title}</span> : null}
            </span>
            <div style={{ fontSize: 10, color: "#C0B29F", marginTop: 2 }}>
              {player.class ? `${player.class} · ` : ""}
              {player.combatLevel !== undefined ? `Combat ${player.combatLevel} · ` : ""}
              Total level {totalLevel}
              {player.hp !== undefined ? ` · ❤️ ${player.hp}/${player.maxHp ?? stats.maxHp}` : ""}
              {player.prayer !== undefined ? ` · ✨ ${player.prayer}/${player.maxPrayer ?? stats.maxPrayer}` : ""}
            </div>
          </div>
          <button style={closeButtonStyle} onClick={onClose} aria-label="Close character sheet">✕</button>
        </div>

        <div style={bodyStyle}>
          <h3 style={sectionTitleStyle}>Attributes</h3>
          <div style={gridStyle(96)}>
            {attributeRows.map(([label, value]) => (
              <div key={label} style={statCardStyle}>
                <div style={statLabelStyle}>{label}</div>
                <div style={statValueStyle}>{value}</div>
              </div>
            ))}
          </div>

          <h3 style={sectionTitleStyle}>Derived Stats</h3>
          <div style={gridStyle(140)}>
            {derivedRows.map(([label, value]) => (
              <div key={label} style={rowStyle}>
                <span style={{ color: "#C0B29F" }}>{label}</span>
                <span style={{ color: "#FFEE33", fontWeight: "bold" }}>{value}</span>
              </div>
            ))}
          </div>

          <h3 style={sectionTitleStyle}>Resistances</h3>
          <div style={gridStyle(110)}>
            {resistanceRows.map(([label, value]) => (
              <div key={label} style={rowStyle}>
                <span style={{ color: "#C0B29F" }}>{label}</span>
                <span style={{ color: "#00E5FF", fontWeight: "bold" }}>{pct(value)}</span>
              </div>
            ))}
          </div>

          <h3 style={sectionTitleStyle}>Equipment Bonuses</h3>
          {equipmentBonuses.length === 0 ? (
            <div style={{ color: "#8C8070", fontSize: 11 }}>No equipment bonuses — equip some gear!</div>
          ) : (
            <div style={gridStyle(160)}>
              {equipmentBonuses.map(({ key, value }) => (
                <div key={key} style={rowStyle}>
                  <span style={{ color: "#C0B29F" }}>{BONUS_LABELS[key] ?? key}</span>
                  <span style={{ color: value > 0 ? "#00FF80" : "#FF6666", fontWeight: "bold" }}>
                    {signed(value)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <h3 style={sectionTitleStyle}>Skills</h3>
          {CATEGORY_ORDER.map((category) => (
            <div key={category} style={{ marginBottom: 10 }}>
              <div style={{ color: "#FFD700", fontSize: 12, fontWeight: "bold", marginBottom: 4 }}>
                {CATEGORY_LABELS[category]}
              </div>
              <div style={gridStyle(200)}>
                {allSkills
                  .filter((s) => (SKILL_CATEGORIES[s.id] ?? "combat") === category)
                  .map((skill) => {
                    const entry = player.skills?.[skill.id];
                    const xp = entry?.xp ?? skill.defaultXp;
                    const progress = skillProgress(xp);
                    const level = Math.max(entry?.level || 0, progress.level, entry ? 1 : skill.defaultLevel);
                    const nextUnlock = (SKILL_UNLOCKS[skill.id] ?? []).find((u) => u.level > level);
                    return (
                      <div key={skill.id} style={skillCardStyle} title={`${skill.name}: ${xp.toLocaleString()} XP`}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ color: "#FFF", fontSize: 11 }}>
                            {skill.iconEmoji} {skill.name}
                          </span>
                          <span style={{ color: "#FFEE33", fontSize: 12, fontWeight: "bold" }}>{level}</span>
                        </div>
                        <div style={progressTrackStyle}>
                          <div
                            style={{
                              ...progressFillStyle,
                              width: `${Math.round(progress.progress01 * 100)}%`,
                            }}
                          />
                        </div>
                        <div style={{ color: "#8C8070", fontSize: 9, marginTop: 2 }}>
                          {xp.toLocaleString()} XP
                          {level >= 99
                            ? " · Mastered 🏆"
                            : ` · ${(progress.nextLevelXp - xp).toLocaleString()} to level ${level + 1}`}
                        </div>
                        <div style={{ color: "#C0B29F", fontSize: 9, marginTop: 1 }}>
                          {nextUnlock
                            ? `🔓 Lv ${nextUnlock.level}: ${nextUnlock.text}`
                            : "🔓 All unlocks earned"}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CharacterSheet;

// Palette matches Hud/Dialogs/SettingsModal: dark brown panels, gold trim.
const overlayStyle: React.CSSProperties = {
  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
  background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 1000, backdropFilter: "blur(2px)", padding: 8, boxSizing: "border-box",
};

const panelStyle: React.CSSProperties = {
  width: "min(680px, 96vw)",
  maxHeight: "94%",
  background: "#1E1813",
  border: "2px solid #6B583E",
  borderRadius: 8,
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  fontFamily: "monospace, sans-serif",
  boxShadow: "0 10px 25px rgba(0,0,0,0.8)",
};

const headerStyle: React.CSSProperties = {
  background: "#15100C",
  borderBottom: "1.5px solid #6B583E",
  padding: "8px 12px",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  color: "#FFEE33",
  fontWeight: "bold",
};

const closeButtonStyle: React.CSSProperties = {
  background: "transparent", border: "none", color: "#C0B29F",
  fontSize: 16, cursor: "pointer", padding: 4, flexShrink: 0,
};

const bodyStyle: React.CSSProperties = {
  flex: 1, padding: 12, overflowY: "auto", WebkitOverflowScrolling: "touch",
  background: "#1E1813",
};

const sectionTitleStyle: React.CSSProperties = {
  color: "#FFEE33", fontSize: 13, marginTop: 14, marginBottom: 8,
  borderBottom: "1px solid #42372A", paddingBottom: 4,
};

const gridStyle = (minWidth: number): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: `repeat(auto-fit, minmax(${minWidth}px, 1fr))`,
  gap: 6,
});

const statCardStyle: React.CSSProperties = {
  background: "#28211A", border: "1px solid #42372A", borderRadius: 4,
  padding: "6px 8px", textAlign: "center",
};

const statLabelStyle: React.CSSProperties = { color: "#C0B29F", fontSize: 10 };
const statValueStyle: React.CSSProperties = { color: "#FFEE33", fontSize: 18, fontWeight: "bold" };

const rowStyle: React.CSSProperties = {
  background: "#28211A", border: "1px solid #42372A", borderRadius: 4,
  padding: "5px 8px", display: "flex", justifyContent: "space-between",
  fontSize: 11, gap: 8,
};

const skillCardStyle: React.CSSProperties = {
  background: "#28211A", border: "1px solid #42372A", borderRadius: 4, padding: "6px 8px",
};

const progressTrackStyle: React.CSSProperties = {
  height: 6, background: "#15100C", border: "1px solid #42372A",
  borderRadius: 3, marginTop: 4, overflow: "hidden",
};

const progressFillStyle: React.CSSProperties = {
  height: "100%",
  background: "linear-gradient(90deg, #FFB300 0%, #FFD700 100%)",
  transition: "width 0.2s ease",
};
