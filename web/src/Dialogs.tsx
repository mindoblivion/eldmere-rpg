import React, { useState } from "react";
import type { GameState, WorldEntity } from "./engine";
import {
  SHOP_INVENTORIES, buyFromShop, sellToShop, depositToBank, withdrawFromBank,
  addToInventory, removeFromInventory, countItem, addChat, changeZone,
} from "./engine";
import { getItem, TIER_COLORS } from "./data/items";

interface DialogProps {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  onClose: () => void;
}

export const ShopDialog: React.FC<DialogProps & { shopType: string }> = ({ state, setState, forceUpdate, onClose, shopType }) => {
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const items = SHOP_INVENTORIES[shopType] ?? [];

  return (
    <div style={overlayStyle}>
      <div style={dialogStyle}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold" }}>🏪 Shop</span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 4, padding: 4 }}>
          <button onClick={() => setMode("buy")} style={mode === "buy" ? activeTabBtn : tabBtn}>Buy</button>
          <button onClick={() => setMode("sell")} style={mode === "sell" ? activeTabBtn : tabBtn}>Sell</button>
          <span style={{ color: "#FFD700", fontSize: 11, marginLeft: "auto", alignSelf: "center" }}>
            🪙 {countItem(state.player, "coins")}
          </span>
        </div>
        <div style={listStyle}>
          {mode === "buy" ? (
            items.map(item => (
              <div key={item.itemId} style={listItemStyle}>
                <span style={{ fontSize: 16 }}>{getItem(item.itemId).iconEmoji}</span>
                <span style={{ color: "#FFF", fontSize: 10, flex: 1 }}>{getItem(item.itemId).name}</span>
                <span style={{ color: "#FFD700", fontSize: 10 }}>{item.price}gp</span>
                <button
                  onClick={() => { setState(s => { buyFromShop(s, item.itemId, item.price, 1); }); forceUpdate(); }}
                  style={buyBtn}
                >Buy</button>
              </div>
            ))
          ) : (
            state.player.inventory.filter(s => s && s.itemId !== "coins").map((slot, i) => slot && (
              <div key={i} style={listItemStyle}>
                <span style={{ fontSize: 16 }}>{getItem(slot.itemId).iconEmoji}</span>
                <span style={{ color: "#FFF", fontSize: 10, flex: 1 }}>{getItem(slot.itemId).name} ({slot.amount})</span>
                <span style={{ color: "#FFD700", fontSize: 10 }}>{Math.floor(getItem(slot.itemId).value * 0.6)}gp</span>
                <button
                  onClick={() => { setState(s => { sellToShop(s, slot.itemId, 1); }); forceUpdate(); }}
                  style={buyBtn}
                >Sell</button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const BankDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [selected, setSelected] = useState<string | null>(null);
  const bankEntries = Object.entries(state.player.bank).filter(([_, qty]) => qty > 0);

  return (
    <div style={overlayStyle}>
      <div style={dialogStyle}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold" }}>🏦 Bank Vault</span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 8, padding: 4, height: 250 }}>
          <div style={{ flex: 1, ...listStyle }}>
            <div style={{ color: "#888", fontSize: 10, padding: 4 }}>Inventory</div>
            {state.player.inventory.map((slot, i) => slot && (
              <div key={i} onClick={() => setSelected(slot.itemId)} style={{
                ...listItemStyle,
                background: selected === slot.itemId ? "#4a3a2a" : "transparent",
                cursor: "pointer",
              }}>
                <span style={{ fontSize: 14 }}>{getItem(slot.itemId).iconEmoji}</span>
                <span style={{ color: "#FFF", fontSize: 10, flex: 1 }}>{getItem(slot.itemId).name}</span>
                <span style={{ color: "#aaa", fontSize: 10 }}>{slot.amount}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); setState(s => { depositToBank(s, slot.itemId, slot.amount); }); forceUpdate(); }}
                  style={buyBtn}
                >→</button>
              </div>
            ))}
          </div>
          <div style={{ flex: 1, ...listStyle }}>
            <div style={{ color: "#888", fontSize: 10, padding: 4 }}>Bank</div>
            {bankEntries.length === 0 && <div style={{ color: "#666", fontSize: 10, padding: 4 }}>Empty</div>}
            {bankEntries.map(([itemId, qty]) => (
              <div key={itemId} style={listItemStyle}>
                <span style={{ fontSize: 14 }}>{getItem(itemId).iconEmoji}</span>
                <span style={{ color: "#FFF", fontSize: 10, flex: 1 }}>{getItem(itemId).name}</span>
                <span style={{ color: "#aaa", fontSize: 10 }}>{qty}</span>
                <button
                  onClick={() => { setState(s => { withdrawFromBank(s, itemId, qty); }); forceUpdate(); }}
                  style={buyBtn}
                >←</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const NpcDialog: React.FC<DialogProps & { entity: WorldEntity }> = ({ state, setState, forceUpdate, onClose, entity }) => {
  const isBanker = entity.type.includes("banker") || entity.type === "bank_booth";
  const isShopkeeper = entity.type.includes("shopkeeper");
  const shopType = entity.type;

  if (isBanker) {
    return <BankDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={onClose} />;
  }
  if (isShopkeeper && SHOP_INVENTORIES[shopType]) {
    return <ShopDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={onClose} shopType={shopType} />;
  }

  // Generic NPC dialog
  const lines: string[] = [];
  if (entity.chatterLines.length > 0) {
    lines.push(entity.chatterLines[Math.floor(Math.random() * entity.chatterLines.length)]);
  } else {
    lines.push(entity.examineText);
  }

  return (
    <div style={overlayStyle}>
      <div style={dialogStyle}>
        <div style={dialogHeader}>
          <span style={{ fontSize: 16 }}>{entity.emoji}</span>
          <span style={{ color: "#FFD700", fontWeight: "bold", flex: 1, marginLeft: 6 }}>{entity.name}</span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ padding: 12 }}>
          {lines.map((line, i) => (
            <p key={i} style={{ color: "#FFF", fontSize: 11, marginBottom: 8 }}>{line}</p>
          ))}
          <button onClick={onClose} style={{ ...buyBtn, width: "100%", marginTop: 8 }}>Continue</button>
        </div>
      </div>
    </div>
  );
};

const overlayStyle: React.CSSProperties = {
  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
  background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 100,
};

const dialogStyle: React.CSSProperties = {
  background: "#251E17", border: "2px solid #4a3a2a", borderRadius: 8,
  width: 320, maxHeight: "80%", display: "flex", flexDirection: "column",
};

const dialogHeader: React.CSSProperties = {
  display: "flex", alignItems: "center", padding: 8, borderBottom: "1px solid #4a3a2a",
};

const closeBtn: React.CSSProperties = {
  background: "#FF4444", border: "none", color: "#FFF", width: 24, height: 24,
  borderRadius: 4, cursor: "pointer", fontSize: 12,
};

const tabBtn: React.CSSProperties = {
  padding: "4px 12px", border: "1px solid #4a3a2a", background: "#2a2a1a",
  color: "#aaa", fontSize: 10, cursor: "pointer", borderRadius: 3,
};

const activeTabBtn: React.CSSProperties = {
  ...tabBtn, background: "#4a3a2a", color: "#FFD700", fontWeight: "bold",
};

const listStyle: React.CSSProperties = {
  overflowY: "auto", flex: 1, maxHeight: 220,
};

const listItemStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 6, padding: "4px 6px",
  borderBottom: "1px solid #3a3a2a",
};

const buyBtn: React.CSSProperties = {
  padding: "2px 8px", background: "#4a6a2a", border: "1px solid #6a8a4a",
  color: "#FFF", fontSize: 9, cursor: "pointer", borderRadius: 3,
};
