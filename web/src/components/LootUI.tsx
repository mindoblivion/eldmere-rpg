// Bestiary + Collection Log (+ casket odds). Pure display: every number comes
// from loot.ts, and every chance is printed exactly as rolled (1/x and %).
// Palette matches CharacterSheet/Hud: dark brown panels, gold trim.
import React, { useMemo, useState } from "react";
import {
  AFFIX_DROP_CHANCE, CASKET_TIERS, RARITY_ORDER, RARITY_TIERS,
  affixRarityOdds, buildAllBestiary, casketExpectedValue, casketOdds,
  collectionCompletion, formatChance, getLootItem, itemRarity, qtyText,
  type BestiaryDrop,
} from "../loot";

export interface LootUIPlayer {
  name?: string;
  /** Existing collection state: itemId -> times obtained. */
  treasureAlbum?: Record<string, number>;
  /** Alias accepted if the integrator renames the field. */
  collectionLog?: Record<string, number>;
  battleHonours?: { kc?: Record<string, number> };
}

export interface LootUIProps {
  player: LootUIPlayer;
  onClose: () => void;
}

type Tab = "bestiary" | "collection" | "caskets";

const sourceLabel: Record<BestiaryDrop["source"], string> = {
  always: "Always", table: "Drop table", "rare-table": "Rare table",
  scroll: "Riddle scroll", casket: "Casket",
};

export const LootUI: React.FC<LootUIProps> = ({ player, onClose }) => {
  const [tab, setTab] = useState<Tab>("bestiary");
  const [query, setQuery] = useState("");
  const [selectedNpc, setSelectedNpc] = useState<string>("boss_embermaw");
  const [chaseOnly, setChaseOnly] = useState(false);

  const bestiary = useMemo(() => buildAllBestiary(), []);
  const collection = useMemo(
    () => collectionCompletion(player.treasureAlbum ?? player.collectionLog),
    [player.treasureAlbum, player.collectionLog],
  );
  const obtained = player.treasureAlbum ?? player.collectionLog ?? {};
  const kc = player.battleHonours?.kc ?? {};

  const visibleNpcs = bestiary.filter((b) =>
    b.name.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = bestiary.find((b) => b.npcId === selectedNpc) ?? visibleNpcs[0] ?? bestiary[0];
  const selectedDrops = (selected?.drops ?? []).filter((d) => !chaseOnly || d.chase);

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={panelStyle} onClick={(ev) => ev.stopPropagation()}>
        <div style={headerStyle}>
          <div>
            <span style={{ fontSize: 16 }}>📖 Bestiary &amp; Collection Log</span>
            <div style={{ fontSize: 10, color: "#C0B29F", marginTop: 2 }}>
              Collection {collection.obtained}/{collection.total} ({collection.percent.toFixed(1)}%)
              {" · "}All odds printed exactly as rolled · loot is earned in-game only
            </div>
          </div>
          <button style={closeButtonStyle} onClick={onClose} aria-label="Close loot log">✕</button>
        </div>

        <div style={tabRowStyle}>
          {(["bestiary", "collection", "caskets"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={tabStyle(tab === t)}>
              {t === "bestiary" ? "🐉 Bestiary" : t === "collection" ? "🏆 Collection" : "🧰 Caskets"}
            </button>
          ))}
        </div>

        <div style={bodyStyle}>
          {tab === "bestiary" && (
            <>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                <input
                  value={query} onChange={(ev) => setQuery(ev.target.value)}
                  placeholder="Search monsters…" aria-label="Search monsters"
                  style={searchStyle}
                />
                <label style={{ fontSize: 11, color: "#C0B29F", display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="checkbox" checked={chaseOnly} onChange={(ev) => setChaseOnly(ev.target.checked)} />
                  Chase drops only
                </label>
              </div>

              <div style={npcGridStyle}>
                {visibleNpcs.map((b) => (
                  <button key={b.npcId} onClick={() => setSelectedNpc(b.npcId)}
                    style={npcButtonStyle(selected?.npcId === b.npcId)}>
                    <span>{b.emoji} {b.name}</span>
                    <span style={{ color: "#8C8070", fontSize: 9 }}>
                      Lv {b.combatLevel}{b.isBoss ? " · BOSS" : ""}
                      {kc[b.npcId] ? ` · KC ${kc[b.npcId].toLocaleString()}` : ""}
                    </span>
                  </button>
                ))}
                {visibleNpcs.length === 0 && (
                  <div style={{ color: "#8C8070", fontSize: 11 }}>No monsters match “{query}”.</div>
                )}
              </div>

              {selected && (
                <>
                  <h3 style={sectionTitleStyle}>
                    {selected.emoji} {selected.name}
                    <span style={{ color: "#C0B29F", fontSize: 11, fontWeight: "normal" }}>
                      {" "}· Combat {selected.combatLevel}
                      {kc[selected.npcId] ? ` · ${kc[selected.npcId].toLocaleString()} kills` : ""}
                    </span>
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {selectedDrops.map((d, i) => (
                      <div key={`${d.itemId}-${d.source}-${i}`}
                        style={{ ...rowStyle, ...(d.chase ? chaseRowStyle : null) }}>
                        <span style={{ color: d.color, minWidth: 0 }}>
                          {d.emoji} {d.name}
                          <span style={{ color: "#8C8070", fontSize: 9 }}>
                            {" "}×{d.quantityText} · {RARITY_TIERS[d.rarity].label} · {sourceLabel[d.source]}
                            {d.chase ? " · ★ CHASE" : ""}{d.isPet ? " · PET" : ""}
                            {(obtained[d.itemId] ?? 0) > 0 ? ` · obtained ×${obtained[d.itemId]}` : ""}
                          </span>
                        </span>
                        <span style={{ color: d.chase ? "#FFD700" : "#FFEE33", fontWeight: "bold", whiteSpace: "nowrap" }}>
                          {formatChance(d.chance)}
                        </span>
                      </div>
                    ))}
                    {selectedDrops.length === 0 && (
                      <div style={{ color: "#8C8070", fontSize: 11 }}>No chase drops for this monster.</div>
                    )}
                  </div>
                  <p style={noteStyle}>
                    Gear drops have a {formatChance(AFFIX_DROP_CHANCE)} chance to roll affixes
                    ({affixRarityOdds().map((o) => `${RARITY_TIERS[o.rarity].label} ${formatChance(o.chance)}`).join(" · ")} per gear drop).
                    Rare-table chances already include the access roll.
                  </p>
                </>
              )}
            </>
          )}

          {tab === "collection" && (
            <>
              <div style={progressTrackStyle} aria-label="Overall collection progress">
                <div style={{ ...progressFillStyle, width: `${collection.percent}%` }} />
              </div>
              <div style={{ fontSize: 11, color: "#C0B29F", margin: "4px 0 8px" }}>
                {collection.obtained} of {collection.total} unique items ({collection.percent.toFixed(1)}%)
              </div>
              {collection.categories.map((cat) => (
                <div key={cat.id} style={{ marginBottom: 12 }}>
                  <h3 style={sectionTitleStyle}>
                    {cat.emoji} {cat.name}
                    <span style={{ color: "#C0B29F", fontSize: 11, fontWeight: "normal" }}>
                      {" "}· {cat.obtained}/{cat.total} ({cat.percent.toFixed(0)}%)
                    </span>
                  </h3>
                  <div style={itemGridStyle}>
                    {cat.itemIds.map((itemId) => {
                      const def = getLootItem(itemId);
                      const count = obtained[itemId] ?? 0;
                      const color = RARITY_TIERS[itemRarity(itemId)].color;
                      return (
                        <div key={itemId} title={def.examine}
                          style={{ ...itemCardStyle, opacity: count > 0 ? 1 : 0.45, borderColor: count > 0 ? color : "#42372A" }}>
                          <div style={{ fontSize: 18 }}>{count > 0 ? def.iconEmoji : "❔"}</div>
                          <div style={{ color: count > 0 ? color : "#8C8070", fontSize: 10, fontWeight: "bold" }}>
                            {def.name}
                          </div>
                          <div style={{ color: "#8C8070", fontSize: 9 }}>
                            {count > 0 ? `Obtained ×${count}` : "Not yet obtained"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === "caskets" && (
            <>
              <p style={noteStyle}>
                Riddle scrolls drop from monsters and quests only; finishing a trail earns its
                casket. Caskets are never sold — every reward chance is printed below.
              </p>
              {CASKET_TIERS.map((def) => (
                <div key={def.id} style={{ marginBottom: 14 }}>
                  <h3 style={sectionTitleStyle}>
                    🧰 {def.label} Casket
                    <span style={{ color: "#C0B29F", fontSize: 11, fontWeight: "normal" }}>
                      {" "}· {def.rolls} reward rolls + {qtyText(def.guaranteedCoins)} coins guaranteed
                      {" "}· avg value ≈ {Math.round(casketExpectedValue(def.id)).toLocaleString()} coins
                    </span>
                  </h3>
                  <div style={{ fontSize: 10, color: "#8C8070", marginBottom: 6 }}>{def.earnedVia}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {casketOdds(def.id).map((o, i) => {
                      const item = getLootItem(o.itemId);
                      const color = RARITY_TIERS[itemRarity(o.itemId)].color;
                      return (
                        <div key={`${o.itemId}-${i}`} style={{ ...rowStyle, ...(o.chase ? chaseRowStyle : null) }}>
                          <span style={{ color }}>
                            {item.iconEmoji} {o.name}
                            <span style={{ color: "#8C8070", fontSize: 9 }}>
                              {" "}×{qtyText(o.quantity)}{o.chase ? " · ★ CHASE" : ""}
                            </span>
                          </span>
                          <span style={{ color: o.chase ? "#FFD700" : "#FFEE33", fontWeight: "bold", whiteSpace: "nowrap", fontSize: 10 }}>
                            {formatChance(o.perRoll)}/roll · {formatChance(o.perCasket)}/casket
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              <h3 style={sectionTitleStyle}>✨ Rarity tiers</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {RARITY_ORDER.map((r) => (
                  <div key={r} style={rowStyle}>
                    <span style={{ color: RARITY_TIERS[r].color, fontWeight: "bold" }}>{RARITY_TIERS[r].label}</span>
                    <span style={{ color: "#C0B29F", fontSize: 10 }}>
                      {RARITY_TIERS[r].affixCount} affix{RARITY_TIERS[r].affixCount === 1 ? "" : "es"}
                      {" "}· affix weight {RARITY_TIERS[r].dropWeight}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LootUI;

const overlayStyle: React.CSSProperties = {
  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
  background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 1000, backdropFilter: "blur(2px)", padding: 8, boxSizing: "border-box",
};
const panelStyle: React.CSSProperties = {
  width: "min(680px, 96vw)", maxHeight: "94%", background: "#1E1813",
  border: "2px solid #6B583E", borderRadius: 8, display: "flex", flexDirection: "column",
  overflow: "hidden", fontFamily: "monospace, sans-serif",
  boxShadow: "0 10px 25px rgba(0,0,0,0.8)",
};
const headerStyle: React.CSSProperties = {
  background: "#15100C", borderBottom: "1.5px solid #6B583E", padding: "8px 12px",
  display: "flex", justifyContent: "space-between", alignItems: "flex-start",
  color: "#FFEE33", fontWeight: "bold",
};
const closeButtonStyle: React.CSSProperties = {
  background: "transparent", border: "none", color: "#C0B29F",
  fontSize: 16, cursor: "pointer", padding: 4, flexShrink: 0,
};
const tabRowStyle: React.CSSProperties = {
  display: "flex", gap: 6, padding: "8px 12px 0", flexWrap: "wrap",
};
const tabStyle = (active: boolean): React.CSSProperties => ({
  background: active ? "#6B583E" : "#28211A", color: active ? "#FFEE33" : "#C0B29F",
  border: "1px solid #42372A", borderRadius: 4, padding: "5px 10px",
  fontFamily: "inherit", fontSize: 11, fontWeight: "bold", cursor: "pointer",
});
const bodyStyle: React.CSSProperties = {
  flex: 1, padding: 12, overflowY: "auto", WebkitOverflowScrolling: "touch",
  background: "#1E1813", minHeight: 0,
};
const sectionTitleStyle: React.CSSProperties = {
  color: "#FFEE33", fontSize: 13, marginTop: 14, marginBottom: 8,
  borderBottom: "1px solid #42372A", paddingBottom: 4,
};
const searchStyle: React.CSSProperties = {
  flex: "1 1 160px", minWidth: 0, background: "#15100C", color: "#FFF",
  border: "1px solid #42372A", borderRadius: 4, padding: "5px 8px",
  fontFamily: "inherit", fontSize: 11,
};
const npcGridStyle: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 6,
  maxHeight: 168, overflowY: "auto", WebkitOverflowScrolling: "touch", paddingRight: 2,
};
const npcButtonStyle = (active: boolean): React.CSSProperties => ({
  background: active ? "#3A2E1F" : "#28211A", color: active ? "#FFEE33" : "#E8DCC8",
  border: `1px solid ${active ? "#FFD700" : "#42372A"}`, borderRadius: 4,
  padding: "5px 7px", fontFamily: "inherit", fontSize: 10, textAlign: "left",
  cursor: "pointer", display: "flex", flexDirection: "column", gap: 1, minWidth: 0,
});
const rowStyle: React.CSSProperties = {
  background: "#28211A", border: "1px solid #42372A", borderRadius: 4,
  padding: "5px 8px", display: "flex", justifyContent: "space-between",
  alignItems: "center", fontSize: 11, gap: 8,
};
const chaseRowStyle: React.CSSProperties = {
  border: "1px solid #FFD700", background: "#33270F",
  boxShadow: "inset 0 0 8px rgba(255,215,0,0.15)",
};
const itemGridStyle: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 6,
};
const itemCardStyle: React.CSSProperties = {
  background: "#28211A", border: "1px solid #42372A", borderRadius: 4,
  padding: "7px 5px", textAlign: "center",
};
const progressTrackStyle: React.CSSProperties = {
  height: 10, background: "#15100C", border: "1px solid #42372A",
  borderRadius: 5, overflow: "hidden",
};
const progressFillStyle: React.CSSProperties = {
  height: "100%", background: "linear-gradient(90deg, #FFB300 0%, #FFD700 100%)",
  transition: "width 0.2s ease",
};
const noteStyle: React.CSSProperties = { color: "#8C8070", fontSize: 10, lineHeight: 1.5 };
