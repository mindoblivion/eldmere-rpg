import React, { useState } from "react";
import type { PlayerState } from "../engine";
import { getItem } from "../data/items";
import { ItemSprite } from "./ItemSprite";
import { COLLECTION_LOG_CATEGORIES } from "../data/gameConfig";
import { t } from "../i18n";

interface LootUIProps {
  player: PlayerState;
  onClose: () => void;
}

// Rarity colours, so a relic reads the same here as in the pack.
// Colour-blind-safe palette (Okabe-Ito). Rarity never relies on colour
// alone: the tier word is printed next to every name.
const RARITY_COLOR: Record<string, string> = {
  COMMON: "#B0A99F",
  UNCOMMON: "#009E73",
  RARE: "#0072B2",
  EPIC: "#CC79A7",
  LEGENDARY: "#E69F00",
  MYTHIC: "#D55E00",
};
function rarityColor(rarity?: string): string {
  return RARITY_COLOR[(rarity ?? "").toUpperCase()] ?? "#8D6E63";
}

export const LootUI: React.FC<LootUIProps> = ({ player, onClose }) => {
  const [selectedCatId, setSelectedCatId] = useState<string>(COLLECTION_LOG_CATEGORIES[0]?.id || "raids_cox");
  const album = player.treasureAlbum ?? {};

  const currentCategory = COLLECTION_LOG_CATEGORIES.find(c => c.id === selectedCatId) || COLLECTION_LOG_CATEGORIES[0];

  // Count total unlocked over UNIQUE ids: pets sit in both their boss
  // category and Pet Followers, so a per-category sum double-counts them
  // (47 slots, 42 relics) and understates completion.
  const uniqueIds = new Set(COLLECTION_LOG_CATEGORIES.flatMap(cat => cat.items));
  const totalItems = uniqueIds.size;
  let totalCataloged = 0;
  for (const it of uniqueIds) {
    if ((album[it] ?? 0) > 0) totalCataloged++;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Treasure Album")}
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
          maxHeight: "90vh",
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
          <div>
            <div style={{ color: "#FFD700", fontWeight: 900, fontSize: 15, display: "flex", alignItems: "center", gap: 6 }}>
              <span>📖</span> {t("Treasure Album of Eldmere")}
            </div>
            <div style={{ color: "#00FF80", fontSize: 11, fontWeight: "bold" }}>
              {t("Relics Discovered:")} {totalCataloged} / {totalItems} ({Math.round((totalCataloged / Math.max(1, totalItems)) * 100)}%)
            </div>
            <div style={{ width: 190, maxWidth: "55vw", height: 6, marginTop: 5, background: "#241B14", borderRadius: 3, overflow: "hidden", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)" }}>
              <div
                style={{
                  width: `${Math.round((totalCataloged / Math.max(1, totalItems)) * 100)}%`,
                  height: "100%",
                  borderRadius: 3,
                  background: "linear-gradient(90deg, #00875A, #00FF80)",
                  transition: "width 0.25s ease-out",
                }}
              />
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("Close Treasure Album")}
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

        {/* Category Tabs */}
        <div
          style={{
            display: "flex",
            gap: 6,
            padding: 8,
            overflowX: "auto",
            borderBottom: "1px solid #3A2B20",
            background: "rgba(0,0,0,0.2)",
          }}
        >
          {COLLECTION_LOG_CATEGORIES.map(cat => {
            const isSelected = cat.id === selectedCatId;
            const found = cat.items.filter(id => (album[id] ?? 0) > 0).length;
            const complete = found === cat.items.length;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                style={{
                  background: isSelected ? "linear-gradient(180deg, #5D4037 0%, #3E2723 100%)" : "rgba(30,22,16,0.6)",
                  border: isSelected ? "1px solid #FFD700" : "1px solid #4A3A2A",
                  color: isSelected ? "#FFD700" : "#AAA",
                  padding: "5px 9px",
                  borderRadius: 999,
                  fontSize: 10.5,
                  fontWeight: isSelected ? "bold" : "normal",
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
                <span style={{ fontSize: 9, color: complete ? "#00FF80" : isSelected ? "#C9B58A" : "#7C7268", fontVariantNumeric: "tabular-nums" }}>
                  {complete ? "★" : `${found}/${cat.items.length}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Items Grid */}
        <div style={{ overflowY: "auto", padding: 12, flex: 1 }}>
          {currentCategory && (
            <div style={{ color: "#8A8078", fontSize: 9.5, marginBottom: 8, letterSpacing: 0.4, display: "flex", justifyContent: "space-between" }}>
              <span>{currentCategory.name.toUpperCase()}</span>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {currentCategory.items.filter(id => (album[id] ?? 0) > 0).length} / {currentCategory.items.length} {t("found")}
              </span>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 8 }}>
            {currentCategory?.items.map(itemId => {
              const item = getItem(itemId);
              const count = album[itemId] ?? 0;
              const isFound = count > 0;

              return (
                <div
                  key={itemId}
                  style={{
                    background: isFound ? "rgba(42,32,22,0.9)" : "rgba(20,15,10,0.4)",
                    border: isFound ? `1px solid ${rarityColor(item.tier)}` : "1px dashed #3A2B20",
                    borderRadius: 8,
                    padding: 8,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "center",
                    position: "relative",
                    overflow: "hidden",
                    opacity: isFound ? 1 : 0.45,
                  }}
                >
                  {isFound && (
                    <span
                      style={{
                        position: "absolute", top: 0, left: 0, right: 0, height: 3,
                        background: `linear-gradient(90deg, ${rarityColor(item.tier)}, rgba(0,0,0,0))`,
                      }}
                    />
                  )}
                  {isFound && (
                    <span
                      title={t("Found")}
                      style={{
                        position: "absolute", top: 5, right: 6, width: 15, height: 15, borderRadius: "50%",
                        background: "#0F2A1A", border: "1px solid #00FF80", color: "#00FF80",
                        fontSize: 9, lineHeight: "14px", fontWeight: 900,
                      }}
                    >
                      ✓
                    </span>
                  )}
                  <ItemSprite itemId={itemId} fallback={item.iconEmoji} size={52} style={{ filter: isFound ? "none" : "grayscale(100%)" }} />
                  <div style={{ color: isFound ? rarityColor(item.tier) : "#777", fontSize: 11, fontWeight: "bold", marginTop: 4, lineHeight: 1.2 }}>
                    {item.name}
                    {isFound && item.tier && (
                      <span style={{ color: "#B0A99F", fontSize: 9, fontWeight: "normal" }}> · {String(item.tier).toUpperCase()}</span>
                    )}
                  </div>
                  <div style={{ color: isFound ? "#00FF80" : "#555", fontSize: 10, marginTop: 2 }}>
                    {isFound ? `${t("Obtained:")} x${count}` : t("Undiscovered")}
                  </div>
                  {isFound && item.examine && (
                    <div style={{ color: "#AAA", fontSize: 9, marginTop: 4, fontStyle: "italic", lineHeight: 1.2 }}>
                      {item.examine}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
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
            {t("Close Album")}
          </button>
        </div>
      </div>
    </div>
  );
};
