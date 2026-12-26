import React from "react";
import type { PlayerState } from "../engine";
import { getItem } from "../data/items";
import { ArmorPreview, ItemSprite } from "./ItemSprite";
import { deriveStats, getCottageBonuses } from "../characterStats";
import { HeroFigure, CrestGlyph, originForClass } from "./HeroFigure";
import { t } from "../i18n";

interface CharacterSheetProps {
  player: PlayerState;
  equipBonus?: any;
  onClose: () => void;
}

// Rarity colours, so gear reads at a glance like it does in the pack.
const RARITY_COLOR: Record<string, string> = {
  COMMON: "#B0A99F",
  UNCOMMON: "#66BB6A",
  RARE: "#42A5F5",
  EPIC: "#AB47BC",
  LEGENDARY: "#FFB300",
  MYTHIC: "#FF5252",
};
function rarityColor(rarity?: string): string {
  return RARITY_COLOR[(rarity ?? "").toUpperCase()] ?? "#8D6E63";
}

/** Section title with a short gold rule under it. */
const SectionTitle: React.FC<{ icon: string; children: React.ReactNode }> = ({ icon, children }) => (
  <div style={{ marginBottom: 8 }}>
    <div style={{ color: "#FFD700", fontSize: 12, fontWeight: 900, letterSpacing: 0.4, display: "flex", alignItems: "center", gap: 6 }}>
      <span>{icon}</span> {children}
    </div>
    <div style={{ height: 2, marginTop: 4, borderRadius: 1, background: "linear-gradient(90deg, rgba(255,215,0,0.55), rgba(255,215,0,0))" }} />
  </div>
);

/** One labelled bar: name, value, fill. */
const VitalsBar: React.FC<{ label: string; value: string; percent: number; from: string; to: string; track: string }> = ({
  label, value, percent, from, to, track,
}) => (
  <div>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
      <span style={{ color: from, fontWeight: "bold" }}>{label}</span>
      <span style={{ color: "#E8E2D8", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
    <div style={{ width: "100%", height: 9, background: track, borderRadius: 5, overflow: "hidden", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)" }}>
      <div style={{ width: `${percent}%`, height: "100%", borderRadius: 5, background: `linear-gradient(90deg, ${from}, ${to})`, transition: "width 0.2s ease-out" }} />
    </div>
  </div>
);

export const CharacterSheet: React.FC<CharacterSheetProps> = ({ player, equipBonus, onClose }) => {
  const stats = deriveStats(player);
  const cottage = getCottageBonuses(player);
  const title = player.activeTitle || "Squire of the Ninth Oath";
  const heroClass = player.class || "Warrior";
  const heroEmoji = player.emoji || "⚔️";
  const bodyItemId = (player.equipment as any)?.BODY as string | undefined;
  const armorPreviewSet = bodyItemId?.startsWith("bronze_") ? "bronze"
    : bodyItemId?.startsWith("iron_") ? "iron"
    : bodyItemId?.startsWith("steel_") ? "steel"
    : bodyItemId?.startsWith("frost_") ? "frost"
    : bodyItemId?.startsWith("gold_") ? "gold"
    : bodyItemId?.startsWith("infernal_") || bodyItemId?.startsWith("dragon_") ? "infernal"
    : undefined;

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
      className="eldmere-character-sheet-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t("Character Sheet")}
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
      <style>{`
        .eldmere-character-sheet-panel { width: min(96vw, 680px); max-height: min(88dvh, 620px); }
        .eldmere-character-sheet-content { min-height: 0; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #80633c #17120d; }
        .eldmere-character-sheet-close, .eldmere-character-sheet-done { min-height: 44px; }
        @media (orientation: landscape) and (max-height: 520px) {
          .eldmere-character-sheet-overlay { padding: 6px !important; }
          .eldmere-character-sheet-panel { width: min(96vw, 900px) !important; max-height: 94dvh !important; }
          .eldmere-character-sheet-content {
            display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
            align-content: start; gap: 8px !important; padding: 8px !important;
          }
          .eldmere-character-sheet-content > div:nth-child(1) { grid-column: 1 / -1; }
          .eldmere-character-sheet-content > div:nth-child(2) { grid-column: 1; }
          .eldmere-character-sheet-content > div:nth-child(3) { grid-column: 2; grid-row: 2 / span 2; }
          .eldmere-character-sheet-content > div:nth-child(4) { grid-column: 1; }
          .eldmere-character-sheet-content > div:nth-child(5) { grid-column: 1 / -1; }
          .eldmere-character-sheet-close { width: 44px !important; height: 44px !important; }
          .eldmere-character-sheet-panel > div:nth-of-type(1) { padding: 6px 10px !important; }
          .eldmere-character-sheet-panel > div:nth-of-type(3) { padding: 6px 10px !important; }
          .eldmere-character-sheet-done { padding: 6px 0 !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .eldmere-character-sheet-panel * { scroll-behavior: auto !important; transition-duration: 0.01ms !important; }
        }
      `}</style>
      <div
        className="eldmere-character-sheet-panel"
        style={{
          background: "linear-gradient(145deg, #382a1c 0%, #17120d 42%, #0e0b08 100%)",
          border: "1px solid #b18d55",
          borderRadius: 4,
          boxShadow: "0 16px 48px rgba(0,0,0,0.92), inset 0 1px 0 rgba(255,225,170,0.16), 0 0 0 2px rgba(30,20,12,.9)",
          width: "min(96vw, 680px)",
          maxHeight: "min(88dvh, 620px)",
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
            background: "linear-gradient(90deg, rgba(105,78,43,.35), rgba(0,0,0,.22))",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
                background: "radial-gradient(circle at 35% 30%, #4A3728 0%, #1A120C 100%)",
                border: "1px solid #8D6E63", boxShadow: "inset 0 0 8px rgba(255,215,0,0.18)",
              }}
            >
              <CrestGlyph emoji={heroEmoji} size={26} color={player.appearance?.trimColor || "#e0c56a"} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#FFD700", fontWeight: 900, fontSize: 15, letterSpacing: 0.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {player.name || "Adventurer"}
              </div>
              <div style={{ color: "#E040FB", fontSize: 11, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                👑 {title}
              </div>
            </div>
          </div>
          <button
            className="eldmere-character-sheet-close"
            onClick={onClose}
            aria-label={t("Close Character Sheet")}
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
        <div className="eldmere-character-sheet-content" style={{ overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Identity & Rank Badge — the hero as worn: appearance,
              crest, origin sash and equipped gear all on the figure.
              Kept as content child 1 so the landscape grid rules hold. */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "#18120E",
              padding: 10,
              borderRadius: 8,
              border: "1px solid #3A2B20",
            }}
          >
            <HeroFigure
              appearance={player.appearance}
              characterClass={heroClass}
              crestEmoji={heroEmoji}
              equipment={player.equipment}
              size={92}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#E8D9BC", fontSize: 11, fontWeight: "bold", marginBottom: 8 }}>
                <CrestGlyph emoji={heroEmoji} size={17} color={player.appearance?.trimColor || "#e0c56a"} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {heroClass} · {originForClass(heroClass).name}
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, textAlign: "center" }}>
                <div>
                  <div style={{ color: "#8A8078", fontSize: 9, letterSpacing: 0.6 }}>{t("CLASS")}</div>
                  <div style={{ color: "#FFF", fontSize: 12, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis" }}>{heroClass}</div>
                </div>
                <div>
                  <div style={{ color: "#8A8078", fontSize: 9, letterSpacing: 0.6 }}>{t("COMBAT")}</div>
                  <div style={{ color: "#00FF80", fontSize: 14, fontWeight: 900 }}>{player.combatLevel ?? 3}</div>
                </div>
                <div>
                  <div style={{ color: "#8A8078", fontSize: 9, letterSpacing: 0.6 }}>{t("QUEST PTS")}</div>
                  <div style={{ color: "#FFD700", fontSize: 14, fontWeight: 900 }}>{player.questPoints ?? 0}</div>
                </div>
                <div>
                  <div style={{ color: "#8A8078", fontSize: 9, letterSpacing: 0.6 }}>{t("TOTAL LVL")}</div>
                  <div style={{ color: "#FFD700", fontSize: 14, fontWeight: 900 }}>{totalLevel}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Vitals & Energy Bars */}
          <div style={{ display: "flex", flexDirection: "column", gap: 9, background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <SectionTitle icon="❤️">{t("Vitals")}</SectionTitle>
            <VitalsBar label={t("Hitpoints")} value={`${player.hp} / ${player.maxHp}`} percent={Math.min(100, Math.max(0, (player.hp / Math.max(1, player.maxHp)) * 100))} from="#B71C1C" to="#FF5252" track="#331515" />
            <VitalsBar label={t("🕯️ Oath Radiance")} value={`${player.prayer} / ${player.maxPrayer}`} percent={Math.min(100, Math.max(0, (player.prayer / Math.max(1, player.maxPrayer)) * 100))} from="#0277BD" to="#40C4FF" track="#102533" />
            <VitalsBar label={t("⚡ Special Attack")} value={`${player.specEnergy ?? 100}%`} percent={Math.min(100, Math.max(0, player.specEnergy ?? 100))} from="#EF6C00" to="#FFD700" track="#332B10" />
          </div>

          {/* Combat Attributes (The Ninth Oath System) */}
          <div style={{ background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <SectionTitle icon="⚔️">{t("Eldmere Combat Mastery")}</SectionTitle>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", fontSize: 11 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Attack Power")}</span>
                <span style={{ color: "#FFF", fontWeight: "bold" }}>+{stats.attackPower}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Armor Defense")}</span>
                <span style={{ color: "#FFF", fontWeight: "bold" }}>+{stats.armorDefense}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Critical Strike")}</span>
                <span style={{ color: "#FFB300", fontWeight: "bold" }}>{(stats.critChance * 100).toFixed(1)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Crit Damage")}</span>
                <span style={{ color: "#FFB300", fontWeight: "bold" }}>{stats.critMultiplier.toFixed(2)}x</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Damage Reduction")}</span>
                <span style={{ color: "#00E5FF", fontWeight: "bold" }}>{(stats.damageReduction * 100).toFixed(0)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Dodge Chance")}</span>
                <span style={{ color: "#69F0AE", fontWeight: "bold" }}>{(stats.dodgeChance * 100).toFixed(1)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Fire Resistance")}</span>
                <span style={{ color: "#FF7043", fontWeight: "bold" }}>{(stats.resistances.fire * 100).toFixed(0)}%</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>{t("Void Resistance")}</span>
                <span style={{ color: "#B388FF", fontWeight: "bold" }}>{(stats.resistances.void * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          {/* Hero's Cottage Furniture Blessings */}
          <div style={{ background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <SectionTitle icon="🏡">{t("Cottage Blessings")}</SectionTitle>
            {cottage.builtCount === 0 ? (
              <div style={{ color: "#9E958C", fontSize: 10, lineHeight: 1.4 }}>
                {t("Craft furniture in Hero's Cottage (POH) to unlock passive blessings.")}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 10.5 }}>
                {cottage.radianceBonus > 0 && (
                  <div style={{ color: "#40C4FF" }}>
                    ✝️ {cottage.hasGildedAltar ? "Gilded Altar" : "Oak Altar"}: +{cottage.radianceBonus} Oath Radiance regen & passive Prayer restore
                  </div>
                )}
                {cottage.hasRepairStand && (
                  <div style={{ color: "#69F0AE" }}>
                    🛡️ Armour Repair Stand: +2 Armor Defense & 50% Gravestone reclaim fee discount
                  </div>
                )}
                {cottage.hasPetCushion && (
                  <div style={{ color: "#FFD700" }}>
                    🛋️ Luxury Pet Cushion: +1 HP regen every 12 ticks while companion follows
                  </div>
                )}
                {cottage.hasCombatDummy && (
                  <div style={{ color: "#FFB300" }}>
                    🎯 Undead Combat Dummy: Instant 100% Special Attack recharge on practice strikes
                  </div>
                )}
                {cottage.radianceBonus === 0 && !cottage.hasRepairStand && !cottage.hasPetCushion && !cottage.hasCombatDummy && (
                  <div style={{ color: "#B8AEA4" }}>
                    🏠 {cottage.builtCount} cottage furnishing(s) installed.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Equipped Armaments */}
          <div style={{ background: "#18120E", padding: 10, borderRadius: 8, border: "1px solid #3A2B20" }}>
            <SectionTitle icon="🛡️">{t("Equipped Relics & Gear")}</SectionTitle>
            {armorPreviewSet && bodyItemId && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, padding: "6px 8px", borderRadius: 7, border: "1px solid rgba(190,151,82,.45)", background: "linear-gradient(90deg, rgba(77,54,31,.45), rgba(20,15,10,.6))" }}>
                <ArmorPreview setId={armorPreviewSet} size={68} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: "#C9A85F", fontSize: 9, fontWeight: 900, letterSpacing: 1 }}>ARMOUR SILHOUETTE</div>
                  <div style={{ color: "#E8D9BC", fontSize: 11, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{getItem(bodyItemId).name}</div>
                  <div style={{ color: "#8D806D", fontSize: 9 }}>Static style reference · equipped body armour</div>
                </div>
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 6 }}>
              {equipmentSlots.map(slot => {
                const itemId = (player.equipment as any)?.[slot.key];
                const item = itemId ? getItem(itemId) : null;
                return (
                  <div
                    key={slot.key}
                    style={{
                      background: item ? "rgba(42,32,22,0.9)" : "rgba(20,15,10,0.6)",
                      border: `1px ${item ? "solid" : "dashed"} ${item ? rarityColor(item.tier) : "#3A2B20"}`,
                      borderRadius: 6,
                      padding: "5px 7px",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      minWidth: 0,
                    }}
                  >
                    <ItemSprite itemId={item ? item.id : ""} fallback={slot.icon} size={26} style={{ opacity: item ? 1 : 0.5, filter: item ? "none" : "grayscale(100%)" }} />
                    <div style={{ overflow: "hidden", minWidth: 0 }}>
                      <div style={{ color: "#7C7268", fontSize: 9, letterSpacing: 0.4 }}>{t(slot.label).toUpperCase()}</div>
                      <div style={{ color: item ? rarityColor(item.tier) : "#555", fontSize: 10, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item ? item.name : t("Empty")}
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
            className="eldmere-character-sheet-done"
            onClick={onClose}
            style={{
              width: "100%",
              minHeight: 44,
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
            {t("Done")}
          </button>
        </div>
      </div>
    </div>
  );
};
