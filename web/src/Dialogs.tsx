import React, { useState, useEffect, useRef } from "react";
import type { GameState, WorldEntity } from "./engine";
import {
  SHOP_INVENTORIES, buyFromShop, sellToShop, depositToBank, withdrawFromBank,
  addToInventory, removeFromInventory, countItem, addChat, changeZone, addXp,
  assignSlayerTask, cancelSlayerTask, buySlayerReward, startEmberCaves, buyFromEmberTokenShop,
  cleanHerb, mixPotion, getSkillLevel, buildHouseRoom, buildFurniture, startRaid, progressRaid,
  finishRaidAndReward, solveRiddleStep, isAtClueTarget, riddleTextOf, openRewardCasket, summonPet, interactPet,
  createMarketOffer, createGuild, openCryptChest, finishThornsRaid, pickpocketTarget, buyFromTokenShop, shopSellPrice,
  reclaimGravestone
} from "./engine";
import { bossRecommendation } from "./progressionEngine";

// Tutorial speech is rebuilt on every render and the game renders once per
// tick, so a bare setTimeout here advanced the step again and again and
// skipped steps. Advance at most once per entity and step.
const tutorialAdvanceArmed = new Set<string>();
function advanceTutorialOnce(
  setState: (updater: (s: GameState) => void) => void,
  entityType: Parameters<typeof talkTutorialNpc>[1],
  step: number,
) {
  const key = `${entityType}:${step}`;
  if (tutorialAdvanceArmed.has(key)) return;
  tutorialAdvanceArmed.add(key);
  setTimeout(() => setState(s => { talkTutorialNpc(s, entityType); }), 120);
}
import { getItem } from "./data/items";
import { talkTutorialNpc } from "./quests";
import { HERBALISM_RECIPES, FURNITURE_RECIPES, PETS_DATABASE, BATTLE_HONOURS, TREASURE_ALBUM_CATEGORIES, THIEVING_TARGETS, CRAFTING_RECIPES, FLETCHING_RECIPES } from "./data/gameConfig";
import type { HouseRoomType } from "./types";
import {
  questsForNpc, startQuest, completeQuest, chooseOption, choiceOptions, choicePrompt,
  objectiveRows, canComplete, npcDialogueLines, npcDialogueTopics, storyOnTalk, journalViewModel,
  trackQuest, setActiveTitle, acceptBounty, completeBounty, restAtInn, INN_REST_COST,
  rankName, isQuestDone, endgameGoalsFor, type StoryQuest,
} from "./storyEngine";
import { playNpcVoice, stopNpcVoice } from "./npcVoice";
import { isUniqueItem } from "./lootEngine";
import { t } from "./i18n";

/** Names used when a quest must be handed in at another person. */
const NPC_DISPLAY: Record<string, string> = {
  npc_cook: "the Head Cook",
  npc_priest: "Father Joshua",
  npc_ghost: "the Restless Spirit",
  npc_shopkeeper_weapons: "Guildmaster Brian",
  npc_captain_bram: "Captain Bram",
};

function npcName(npcId: string): string {
  return NPC_DISPLAY[npcId] ?? npcId.replace(/^npc_/, "").replace(/_/g, " ");
}

interface DialogProps {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  onClose: () => void;
}

// One look for every window: warm parchment frame, dark panel, gold header.
// All dialogs share these tokens, so a change here restyles the whole game.
const overlayStyle: React.CSSProperties = {
  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
  background: "radial-gradient(circle at 50% 38%, rgba(28,18,10,0.55), rgba(0,0,0,0.82))",
  display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 100, backdropFilter: "blur(2px)",
};

const dialogStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, #2B221A 0%, #1A1410 100%)",
  border: "2px solid #A9825B", borderRadius: 12,
  width: "min(380px, calc(100vw - 16px))", maxHeight: "min(88%, calc(100dvh - 16px))", display: "flex", flexDirection: "column",
  boxShadow: "0 18px 50px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,215,130,0.14)",
  overflow: "hidden",
};

const dialogHeader: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 8, padding: "10px 12px",
  borderBottom: "1px solid #5A4630",
  background: "linear-gradient(180deg, #4A3623 0%, #241A12 100%)",
};

/** Title text inside a header. Same colour and weight everywhere. */
const dialogTitle: React.CSSProperties = {
  color: "#FFD700", fontWeight: "bold", fontSize: 13, letterSpacing: 0.2,
  textShadow: "0 1px 0 #000", flex: 1,
};

const closeBtn: React.CSSProperties = {
  background: "linear-gradient(180deg, #C0392B 0%, #8E2418 100%)",
  border: "1px solid #E57373", color: "#FFF", width: 36, height: 36, marginLeft: "auto",
  borderRadius: 999, cursor: "pointer", fontSize: 12, lineHeight: 1,
  fontWeight: "bold", flexShrink: 0,
};

const tabBtn: React.CSSProperties = {
  padding: "5px 12px", minHeight: 32, border: "1px solid #4a3a2a", background: "#241C15",
  color: "#BCA98F", fontSize: 10.5, cursor: "pointer", borderRadius: 6,
};

const activeTabBtn: React.CSSProperties = {
  ...tabBtn, background: "linear-gradient(180deg, #5A4326 0%, #3A2A1A 100%)",
  border: "1px solid #C9A227", color: "#FFD700", fontWeight: "bold",
};

const listStyle: React.CSSProperties = {
  overflowY: "auto", flex: 1, maxHeight: 220, padding: 8,
};

const listItemStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 8, padding: "7px 6px",
  borderBottom: "1px solid #3A2F24",
};

const buyBtn: React.CSSProperties = {
  padding: "5px 12px", minHeight: 32, background: "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)",
  border: "1px solid #81C784", color: "#FFF", fontSize: 10.5, fontWeight: "bold",
  cursor: "pointer", borderRadius: 6, boxShadow: "0 1px 0 rgba(0,0,0,0.4)",
};

/** One card for quests and bounties: raised panel with a warm edge. */
const cardStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, #261D16 0%, #1A1410 100%)",
  border: "1px solid #4A3A2A", borderRadius: 8, padding: 9, marginBottom: 7,
  boxShadow: "inset 0 1px 0 rgba(255,215,130,0.07)",
};

/** Small status chip: coloured border and text for Available/Ready/Done. */
const statusPill = (color: string): React.CSSProperties => ({
  color, border: `1px solid ${color}`, borderRadius: 999, padding: "1px 8px",
  fontSize: 9, fontWeight: "bold", whiteSpace: "nowrap",
  background: "rgba(0,0,0,0.35)",
});

export const ShopDialog: React.FC<DialogProps & { shopType: string }> = ({ state, setState, forceUpdate, onClose, shopType }) => {
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const items = SHOP_INVENTORIES[shopType] ?? [];
  const isEmberToken = shopType === "npc_emberkin_master";
  const isSlayer = shopType === "npc_slayer_master";
  const isRooftopToken = shopType === "npc_grace"; // Wren trades in Rooftop Tokens, not coins

  const getCurrencyLabel = () => {
    if (isEmberToken) return `🌋 ${countItem(state.player, "ember_tokens")} Ember Tokens`;
    if (isSlayer) return `💀 ${state.player.slayerPoints ?? 0} Slayer Pts`;
    if (isRooftopToken) return `🌟 ${countItem(state.player, "mark_of_grace")} Rooftop Tokens`;
    return `🪙 ${countItem(state.player, "coins")} coins`;
  };

  const handleBuy = (itemId: string, price: number) => {
    setState(s => {
      if (isEmberToken) {
        buyFromEmberTokenShop(s, itemId, price);
      } else if (isSlayer) {
        buySlayerReward(s, itemId, price);
      } else if (isRooftopToken) {
        buyFromTokenShop(s, itemId, price, "mark_of_grace", "Rooftop Tokens");
      } else {
        buyFromShop(s, itemId, price, 1);
      }
    });
    forceUpdate();
  };

  return (
    <div style={overlayStyle}>
      <div style={dialogStyle}>
        <div style={dialogHeader}>
          <span style={dialogTitle}>
            {isEmberToken ? t("🌋 Emberkin Ember Tokens Exchange") : isSlayer ? t("💀 Slayer Rewards Vault") : t("🏪 Merchant Shop")}
          </span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 6, padding: "6px 8px", borderBottom: "1px solid #33271C" }}>
          <button onClick={() => setMode("buy")} style={mode === "buy" ? activeTabBtn : tabBtn}>{t("Buy")}</button>
          {!isEmberToken && !isSlayer && (
            <button onClick={() => setMode("sell")} style={mode === "sell" ? activeTabBtn : tabBtn}>{t("Sell")}</button>
          )}
          <span style={{ color: "#FFD700", fontSize: 11, marginLeft: "auto", alignSelf: "center", fontWeight: "bold", background: "rgba(0,0,0,0.35)", border: "1px solid #5A4630", borderRadius: 999, padding: "2px 10px" }}>
            {getCurrencyLabel()}
          </span>
        </div>
        <div style={listStyle}>
          {mode === "buy" ? (
            items.map(item => (
              <div key={item.itemId} style={listItemStyle}>
                <span style={{ fontSize: 16 }}>{getItem(item.itemId).iconEmoji}</span>
                <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  <span style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>{getItem(item.itemId).name}</span>
                  <span style={{ color: "#A99C8C", fontSize: 9, lineHeight: 1.3 }}>{getItem(item.itemId).examine}</span>
                </div>
                <span style={{ color: isEmberToken ? "#FF5722" : isSlayer ? "#00E5FF" : "#FFD700", fontSize: 10.5, fontWeight: "bold", marginRight: 4 }}>
                  {item.price} {isEmberToken ? "Ember Tokens" : isSlayer ? "Pts" : isRooftopToken ? "Rooftop Tokens" : "gp"}
                </span>
                <button
                  onClick={() => handleBuy(item.itemId, item.price)}
                  style={buyBtn}
                >{t("Buy")}</button>
              </div>
            ))
          ) : (
            state.player.inventory.filter(s => s && s.itemId !== "coins").map((slot, i) => {
              if (!slot) return null;
              const def = getItem(slot.itemId);
              // Bound stock (chase trophies, pets, caskets, token-shop gear)
              // is never coin-sellable: print the exact bound/capped price
              // shopSellPrice will pay, or say Bound.
              const price = shopSellPrice(state, slot.itemId);
              const tradable = price > 0;
              return (
                <div key={i} style={listItemStyle}>
                  <span style={{ fontSize: 16 }}>{def.iconEmoji}</span>
                  <span style={{ color: "#FFF", fontSize: 11, flex: 1 }}>{def.name} <span style={{ color: "#A99C8C", fontSize: 9.5 }}>×{slot.amount}</span></span>
                  <span style={{ color: tradable ? "#FFD700" : "#8D8D8D", fontSize: 10.5 }}>{tradable ? `${price.toLocaleString()}gp` : t("Bound")}</span>
                  <button
                    disabled={!tradable}
                    title={tradable ? "Sell one" : "Merchants never buy bound items"}
                    onClick={() => { setState(s => { sellToShop(s, slot.itemId, 1); }); forceUpdate(); }}
                    style={{ ...buyBtn, opacity: tradable ? 1 : 0.4, cursor: tradable ? "pointer" : "not-allowed" }}
                  >{t("Sell")}</button>
                </div>
              );
            })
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
          <span style={dialogTitle}>{t("🏦 Bank Vault")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ display: "flex", gap: 8, padding: 4, height: 250 }}>
          <div style={{ flex: 1, ...listStyle }}>
            <div style={{ color: "#888", fontSize: 10, padding: 4 }}>{t("Inventory")}</div>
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
            <div style={{ color: "#888", fontSize: 10, padding: 4 }}>{t("Bank")}</div>
            {bankEntries.length === 0 && <div style={{ color: "#666", fontSize: 10, padding: 4 }}>{t("Empty")}</div>}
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

export const HerbalismDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [tab, setTab] = useState<"potions" | "clean">("potions");
  const player = state.player;
  const herbLvl = getSkillLevel(player, "herbalism");

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(380px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#00E5FF", fontWeight: "bold", fontSize: 12 }}>{t("🧪 Herbalism Laboratory")}</span>
          <span style={{ color: "#FFEE33", fontSize: 10, marginLeft: 8 }}>Lvl: {herbLvl}</span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 4, padding: 4 }}>
          <button onClick={() => setTab("potions")} style={tab === "potions" ? activeTabBtn : tabBtn}>{t("Brew Potions ⚗️")}</button>
          <button onClick={() => setTab("clean")} style={tab === "clean" ? activeTabBtn : tabBtn}>{t("Clean Herbs 🌿")}</button>
        </div>
        <div style={listStyle}>
          {tab === "potions" ? (
            HERBALISM_RECIPES.filter(r => r.secondaryId !== "").map(recipe => {
              const hasHerb = countItem(player, recipe.herbId) > 0;
              const hasSec = countItem(player, recipe.secondaryId) > 0;
              const canBrew = hasHerb && hasSec && herbLvl >= recipe.levelReq;

              return (
                <div key={recipe.id} style={{ ...listItemStyle, opacity: herbLvl >= recipe.levelReq ? 1 : 0.6 }}>
                  <span style={{ fontSize: 18 }}>{getItem(recipe.resultId).iconEmoji}</span>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ color: "#FFF", fontSize: 9.5, fontWeight: "bold" }}>{recipe.name}</span>
                      <span style={{ color: herbLvl >= recipe.levelReq ? "#00FF80" : "#FF4444", fontSize: 9 }}>
                        (Lvl {recipe.levelReq})
                      </span>
                    </div>
                    <span style={{ color: "#AAA", fontSize: 9 }}>
                      Requires: {getItem(recipe.herbId).name} ({hasHerb ? "✅" : "❌"}) + {getItem(recipe.secondaryId).name} ({hasSec ? "✅" : "❌"})
                    </span>
                  </div>
                  <button
                    disabled={!canBrew}
                    onClick={() => {
                      setState(s => { mixPotion(s, recipe.id); });
                      forceUpdate();
                    }}
                    style={{
                      ...buyBtn,
                      background: canBrew ? "linear-gradient(180deg, #00C853 0%, #007E33 100%)" : "#42372A",
                      borderColor: canBrew ? "#00FF80" : "#555",
                      cursor: canBrew ? "pointer" : "not-allowed",
                      fontSize: 9,
                      padding: "4px 8px",
                    }}
                  >
                    {t("Brew")}
                  </button>
                </div>
              );
            })
          ) : !player.inventory.some(slot => slot && slot.itemId.startsWith("grimy_")) ? (
            <div style={{ color: "#888", fontSize: 10, padding: 8 }}>{t("No grimy herbs in your pack. Fight monsters and pick herbs to find some.")}</div>
          ) : (
            player.inventory.map((slot, idx) => {
              if (!slot || !slot.itemId.startsWith("grimy_")) return null;
              const def = getItem(slot.itemId);
              return (
                <div key={idx} style={listItemStyle}>
                  <span style={{ fontSize: 16 }}>{def.iconEmoji}</span>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ color: "#FFF", fontSize: 9.5, fontWeight: "bold" }}>{def.name}</span>
                    <span style={{ color: "#81C784", fontSize: 9 }}>Req: Lvl {def.levelRequirement ?? 1} Herbalism • +{def.herbalismXp ?? 10} XP</span>
                  </div>
                  <button
                    onClick={() => {
                      setState(s => { cleanHerb(s, idx); });
                      forceUpdate();
                    }}
                    style={{ ...buyBtn, fontSize: 9, padding: "4px 8px" }}
                  >
                    {t("Clean")}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};


// ---------------------------------------------------------------------------
// Story update UI: NPC quest section, quest journal, bounty board.
// ---------------------------------------------------------------------------

const storyBtn: React.CSSProperties = {
  ...buyBtn, padding: "7px 10px", textAlign: "center", width: "100%", fontSize: 11,
};

const StoryQuestSection: React.FC<DialogProps & { entity: WorldEntity }> = ({ state, setState, forceUpdate, entity }) => {
  const { available, active, ready } = questsForNpc(state, entity.id, entity.type);
  if (available.length + active.length + ready.length === 0) return null;
  const act = (fn: (s: GameState) => void) => { setState(fn); forceUpdate(); };

  const renderQuest = (quest: StoryQuest, mode: "available" | "active" | "ready") => {
    const st = state.player.storyQuests[quest.id];
    const options = choiceOptions(quest);
    const needsChoice = options.length > 0 && !st?.choiceId;
    // A quest with a separate turn-in NPC must be handed in there, not at the
    // person who gave it out.
    const handInNpc = quest.turnInNpc ?? quest.giverNpc;
    const canHandInHere = [entity.id, entity.type].includes(handInNpc);
    return (
      <div key={quest.id} style={{ ...cardStyle, border: "1px solid #8D6E63", marginTop: 8 }}>
        <div style={{ color: "#FFD700", fontSize: 12, fontWeight: "bold" }}>
          {quest.main ? "⭐" : "📜"} {quest.title}
          <span style={{ color: "#AAA", fontSize: 9, fontWeight: "normal" }}> · {t("Act")} {quest.act}{quest.main ? ` · ${t("Main story")}` : ` · ${t("Side quest")}`}</span>
        </div>
        {mode === "available" && quest.intro.map((line, i) => (
          <p key={i} style={{ color: "#FFF", fontSize: 11, margin: "6px 0", lineHeight: 1.4 }}>{line}</p>
        ))}
        {mode === "ready" && quest.completeText.map((line, i) => (
          <p key={i} style={{ color: "#E0D7FF", fontSize: 11, margin: "6px 0", lineHeight: 1.4 }}>{line}</p>
        ))}
        {mode !== "available" && (
          <div style={{ margin: "6px 0" }}>
            {objectiveRows(state, quest).map((o, i) => (
              <div key={i} style={{ color: o.done ? "#00FF80" : "#DDD", fontSize: 10.5, lineHeight: 1.5 }}>
                {o.done ? "✅" : "⬜"} {o.objective.text}
                {o.needed > 1 && o.objective.kind !== "skill" ? ` (${o.current}/${o.needed})` : ""}
                {!o.done && o.objective.hint ? <span style={{ color: "#999" }}> — {o.objective.hint}</span> : null}
              </div>
            ))}
          </div>
        )}
        {mode !== "available" && needsChoice && (
          <div style={{ marginTop: 6 }}>
            {choicePrompt(quest) && <p style={{ color: "#E040FB", fontSize: 11, margin: "4px 0" }}>{choicePrompt(quest)}</p>}
            {options.map(opt => (
              <button key={opt.id} style={{ ...storyBtn, marginTop: 4, background: "linear-gradient(180deg, #7B1FA2 0%, #4A148C 100%)" }}
                onClick={() => act(s => { chooseOption(s, quest.id, opt.id); })}>
                🧭 {opt.label}
              </button>
            ))}
          </div>
        )}
        {mode === "available" && (
          <button style={{ ...storyBtn, marginTop: 6 }} onClick={() => act(s => { startQuest(s, quest.id); })}>
            📜 {t("Accept")}: {quest.title}
          </button>
        )}
        {mode === "ready" && !needsChoice && !canHandInHere && (
          <p style={{ color: "#FF9800", fontSize: 10.5, margin: "6px 0 0" }}>
            ⏳ {t("Hand this quest in to")} {npcName(handInNpc)}.
          </p>
        )}
        {mode === "ready" && !needsChoice && canHandInHere && (
          <button style={{ ...storyBtn, marginTop: 6 }} onClick={() => act(s => { completeQuest(s, quest.id); })}>
            🎉 {t("Complete")}: {quest.title}
          </button>
        )}
        {mode === "active" && canHandInHere && canComplete(state, quest.id) && (
          <button style={{ ...storyBtn, marginTop: 6 }} onClick={() => act(s => { completeQuest(s, quest.id); })}>
            🎉 {t("Complete")}: {quest.title}
          </button>
        )}
      </div>
    );
  };

  return (
    <div>
      {ready.map(q => renderQuest(q, "ready"))}
      {active.map(q => renderQuest(q, "active"))}
      {available.map(q => renderQuest(q, "available"))}
    </div>
  );
};

/** "boss_malakor" -> "Malakor" for the bounty board. */
function bountyTargetLabel(targetId: string): string {
  return targetId
    .replace(/^boss_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

export const BountyBoardDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const vm = journalViewModel(state);
  const act = (fn: (s: GameState) => void) => { setState(fn); forceUpdate(); };
  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(94vw, 420px)" }}>
        <div style={dialogHeader}>
          <span style={dialogTitle}>{t("🏹 Bounty Board")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ ...listStyle, maxHeight: "70vh", padding: 8 }}>
          {vm.bounties.map(({ bounty, status, progress, needed }) => (
            <div key={bounty.id} style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                <span style={{ color: status === "claimed" ? "#9E9E9E" : "#FFF", fontSize: 11.5, fontWeight: "bold", lineHeight: 1.3 }}>{bounty.title}</span>
                <span style={statusPill(status === "claimed" ? "#4CAF50" : status === "ready" ? "#00FF80" : status === "active" ? "#FF9800" : "#00E5FF")}>
                  {status === "claimed" ? t("Claimed") : status === "ready" ? t("Ready") : status === "active" ? t("In Progress") : t("Open")}
                </span>
              </div>
              <div style={{ color: "#FFD700", fontSize: 10.5, marginTop: 3 }}>🪙 {bounty.rewardCoins ?? ""} coins</div>
              <div style={{ color: "#AAA", fontSize: 10, margin: "4px 0", lineHeight: 1.4 }}>{bounty.description}</div>
              <div style={{ color: "#00E5FF", fontSize: 10 }}>
                {status === "available" ? `Defeat ${needed}x ${bountyTargetLabel(bounty.targetId)}`
                  : status === "active" ? `Progress: ${progress}/${needed} ${bountyTargetLabel(bounty.targetId)}`
                  : status === "ready" ? "✅ Complete — claim your reward!"
                  : "✅ Claimed. This bounty is finished."}
              </div>
              {status === "available" && (
                <button style={{ ...storyBtn, marginTop: 6 }} onClick={() => act(s => { acceptBounty(s, bounty.id); })}>
                  🏹 {t("Accept bounty")}
                </button>
              )}
              {status === "ready" && (
                <button style={{ ...storyBtn, marginTop: 6 }} onClick={() => act(s => { completeBounty(s, bounty.id); })}>
                  🎉 {t("Claim reward")}
                </button>
              )}
            </div>
          ))}
          <button onClick={onClose} style={{ ...storyBtn, marginTop: 4 }}>{t("Close")}</button>
        </div>
      </div>
    </div>
  );
};

export const QuestJournalDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [tab, setTab] = useState<"quests" | "codex" | "factions" | "titles">("quests");
  const vm = journalViewModel(state);
  const act = (fn: (s: GameState) => void) => { setState(fn); forceUpdate(); };
  const statusColor = (st: string) =>
    st === "done" ? "#4CAF50" : st === "ready" ? "#00FF80" : st === "active" ? "#FF9800" : st === "available" ? "#00E5FF" : "#666";
  const statusLabel = (st: string) =>
    st === "done" ? t("Completed") : st === "ready" ? t("Ready to complete") : st === "active" ? t("In Progress") : st === "available" ? t("Available") : t("Locked");

  const questRow = (row: (typeof vm.main)[number]) => (
    <div key={row.quest.id} style={{ ...cardStyle, opacity: row.status === "locked" ? 0.55 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
        <span style={{ color: row.status === "done" ? "#9E9E9E" : "#FFF", fontSize: 11.5, fontWeight: "bold", lineHeight: 1.3 }}>{row.quest.main ? "⭐" : "📜"} {row.quest.title}</span>
        <span style={statusPill(statusColor(row.status))}>{statusLabel(row.status)}</span>
      </div>
      <div style={{ color: "#AAA", fontSize: 10, margin: "4px 0", lineHeight: 1.4 }}>{row.quest.summary}</div>
      {(row.status === "active" || row.status === "ready") && row.objectives.map((o, i) => (
        <div key={i} style={{ color: o.done ? "#00FF80" : "#DDD", fontSize: 10, lineHeight: 1.5 }}>
          {o.done ? "✅" : "⬜"} {o.objective.text}
          {o.needed > 1 && o.objective.kind !== "skill" ? ` (${o.current}/${o.needed})` : ""}
          {!o.done && o.objective.hint ? <span style={{ color: "#888" }}> — {o.objective.hint}</span> : null}
        </div>
      ))}
      {row.objectives.filter(o => o.objective.kind === "boss").map((o, i) => {
        const rec = bossRecommendation(o.objective.targetId ?? o.objective.target ?? "");
        return rec ? (
          <div key={i} style={{ color: "#FF9800", fontSize: 9.5, marginTop: 2 }}>
            🐲 {rec.name} (Combat {rec.recommendedCombatLevel}+): {rec.tips}
          </div>
        ) : null;
      })}
      {row.choice && <div style={{ color: "#E040FB", fontSize: 9.5, marginTop: 4 }}>🧭 {row.choice}</div>}
      <div style={{ color: "#FFD700", fontSize: 9.5, marginTop: 4 }}>🎁 {row.rewards}</div>
      {(row.status === "active" || row.status === "ready") && (
        <button
          style={{ ...tabBtn, marginTop: 6, color: row.tracked ? "#00FF80" : "#FFD700", padding: "5px 10px", fontSize: 10 }}
          onClick={() => act(s => { trackQuest(s, row.tracked ? null : row.quest.id); })}>
          {row.tracked ? `🧭 ${t("Tracked on HUD")}` : `🧭 ${t("Track on HUD")}`}
        </button>
      )}
    </div>
  );

  const acts = [...new Set(vm.main.map(r => String(r.quest.act)))];
  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(94vw, 440px)" }}>
        <div style={dialogHeader}>
          <span style={dialogTitle}>
            📜 {t("Quest Journal")} <span style={{ color: "#00FF80", fontSize: 10 }}>⭐ {state.player.questPoints ?? 0} QP</span>
            {vm.guild.current && <span style={{ color: "#E040FB", fontSize: 10 }}> · {rankName(vm.guild.current)}</span>}
          </span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 4, padding: 6, flexWrap: "wrap" }}>
          {(["quests", "codex", "factions", "titles"] as const).map(tabKey => (
            <button key={tabKey} onClick={() => setTab(tabKey)} style={{ ...(tab === tabKey ? activeTabBtn : tabBtn), padding: "6px 12px", fontSize: 11, textTransform: "capitalize" }}>
              {tabKey === "quests" ? t("📜 Quests") : tabKey === "codex" ? t("📖 Codex") : tabKey === "factions" ? t("🤝 Factions") : t("👑 Titles")}
            </button>
          ))}
        </div>
        <div style={{ ...listStyle, maxHeight: "68vh", padding: 8 }}>
          {tab === "quests" && (
            <>
              <div style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>{t("⭐ Main Story")}</div>
              {acts.map(actNo => (
                <div key={actNo}>
                  <div style={{ color: "#00E5FF", fontSize: 10, fontWeight: "bold", margin: "6px 0 4px" }}>{t("Act")} {actNo}</div>
                  {vm.main.filter(r => String(r.quest.act) === actNo).map(questRow)}
                </div>
              ))}
              <div style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>{t("📜 Side Quests")}</div>
              {vm.side.map(questRow)}
              {isQuestDone(state.player, "act5_the_ninth_oath") && (
                <>
                  <div style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>🏛️ {t("Oaths Beyond the Story")}</div>
                  {endgameGoalsFor(state.player).map(({ goal, progress, done }) => (
                    <div key={goal.id} style={{ ...cardStyle, opacity: done ? 0.6 : 1 }}>
                      <div style={{ color: done ? "#00FF80" : "#FFF", fontSize: 10.5, fontWeight: "bold" }}>{done ? "✅" : "🎯"} {goal.title}</div>
                      <div style={{ color: "#AAA", fontSize: 9.5, marginTop: 2 }}>{goal.description}</div>
                      <div style={{ color: "#00E5FF", fontSize: 9.5, marginTop: 3 }}>{t("Progress:")} {progress}/{goal.target} {goal.unit}</div>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
          {tab === "codex" && vm.codex.map(({ entry, unlocked }) => (
            <div key={entry.id} style={{ background: "#1C1610", border: "1px solid #4A3A2A", borderRadius: 6, padding: 8, marginBottom: 6, opacity: unlocked ? 1 : 0.55 }}>
              <div style={{ color: unlocked ? "#FFF" : "#888", fontSize: 11, fontWeight: "bold" }}>
                {unlocked ? "📖" : "🔒"} {unlocked ? entry.title : t("Undiscovered")}
                <span style={{ color: "#888", fontSize: 9, fontWeight: "normal" }}> · {entry.category}</span>
              </div>
              {unlocked && <div style={{ color: "#CCC", fontSize: 10.5, marginTop: 4, lineHeight: 1.5 }}>{entry.body}</div>}
            </div>
          ))}
          {tab === "factions" && (
            <>
              {vm.factions.map(({ faction, rep, tier }) => (
                <div key={faction.id} style={{ background: "#1C1610", border: "1px solid #4A3A2A", borderRadius: 6, padding: 8, marginBottom: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                    <span style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>{faction.emoji ?? "🤝"} {faction.name}</span>
                    <span style={{ color: rep >= 0 ? "#00FF80" : "#FF4444", fontSize: 10, whiteSpace: "nowrap" }}>{tier} ({rep})</span>
                  </div>
                  {faction.description && <div style={{ color: "#AAA", fontSize: 10, marginTop: 4, lineHeight: 1.4 }}>{faction.description}</div>}
                </div>
              ))}
              <div style={{ background: "#1C1610", border: "1px solid #4A3A2A", borderRadius: 6, padding: 8 }}>
                <div style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>{t("⚔️ Adventurers' Guild Rank")}</div>
                <div style={{ color: "#AAA", fontSize: 10, marginTop: 4 }}>
                  {vm.guild.current ? `${rankName(vm.guild.current)} — ${state.player.questPoints ?? 0} QP` : "Unranked"}
                  {vm.guild.next ? ` · ${t("Next")}: ${rankName(vm.guild.next)} @ ${vm.guild.next.questPoints} QP` : ` · ${t("Highest rank reached")}`}
                </div>
              </div>
            </>
          )}
          {tab === "titles" && (
            vm.titles.length === 0
              ? <div style={{ color: "#888", fontSize: 11 }}>{t("No titles yet. Complete story quests to earn them.")}</div>
              : vm.titles.map(title => (
                <div key={title} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1C1610", border: "1px solid #4A3A2A", borderRadius: 6, padding: 8, marginBottom: 6 }}>
                  <span style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold" }}>👑 {title}</span>
                  <button style={{ ...tabBtn, padding: "5px 10px", fontSize: 10, color: vm.activeTitle === title ? "#00FF80" : "#FFD700" }}
                    onClick={() => act(s => { setActiveTitle(s, vm.activeTitle === title ? null : title); })}>
                    {vm.activeTitle === title ? t("Worn") : t("Wear")}
                  </button>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
};

export const NpcDialog: React.FC<DialogProps & { entity: WorldEntity }> = ({ state, setState, forceUpdate, onClose, entity }) => {
  const [openSubShop, setOpenSubShop] = useState<string | null>(null);
  const [openBank, setOpenBank] = useState(false);
  const [openBounties, setOpenBounties] = useState(false);
  const [openTopic, setOpenTopic] = useState<number | null>(null);
  const isBanker = entity.type.includes("banker") || entity.type === "bank_booth";
  const isShopkeeper = entity.type.includes("shopkeeper") || entity.type === "npc_shopkeeper_weapons";
  const shopType = entity.type;
  const isTownGuard = entity.type === "npc_town_guard" || entity.id === "brindle_town_guard";

  // Talk hook: fires once when the dialog opens (before any shop/bank
  // routing, so talk objectives count for every NPC).
  const talkedRef = useRef(false);
  useEffect(() => {
    if (talkedRef.current) return;
    talkedRef.current = true;
    setState(s => { storyOnTalk(s, entity.id, entity.type); });
    forceUpdate();
    playNpcVoice(entity.type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => stopNpcVoice(), []);

  // Routing into a sub-dialog keeps NpcDialog mounted, so unmount cleanup
  // alone would leave the greeting talking over the shop/bank/board.
  useEffect(() => {
    if (openSubShop || openBank || openBounties) stopNpcVoice();
  }, [openSubShop, openBank, openBounties]);

  if (openSubShop) {
    return <ShopDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => setOpenSubShop(null)} shopType={openSubShop} />;
  }
  if (openBank) {
    return <BankDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => setOpenBank(false)} />;
  }
  if (openBounties) {
    return <BountyBoardDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => setOpenBounties(false)} />;
  }

  // A story interaction (available/active/ready quest) keeps the NPC dialog
  // open instead of jumping straight to bank/shop; those stay one tap away.
  const storyHere = questsForNpc(state, entity.id, entity.type);
  const hasStory = storyHere.available.length + storyHere.active.length + storyHere.ready.length > 0;
  if (isBanker && !hasStory && !state.player.gravestone) {
    return <BankDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={onClose} />;
  }
  if (isShopkeeper && SHOP_INVENTORIES[shopType] && entity.type !== "npc_shopkeeper_weapons" && !hasStory) {
    return <ShopDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={onClose} shopType={shopType} />;
  }

  const lines: string[] = [];
  const tutorialStep = state.player.tutorialStep ?? 0;
  const isTutorial = state.zoneId === "starter_isle";
  const player = state.player;

  // === TOOL LEPRECHAUN ===
  if (entity.type === "npc_leprechaun") {
    lines.push("🧝 Tool Leprechaun: 'Top of the mornin' to ye! I tend to the local farming patches.'");
    lines.push("🌱 Farming Guide:");
    lines.push("1. Buy a Seed Dibber & Seeds (Moonleaf, Frogflax, Starwort, or Magic Tree Seeds) from me.");
    lines.push("2. Click on the nearby Herb or Tree patch to plant your seeds.");
    lines.push("3. Watch your crops grow through their growth cycles, then harvest fresh herbs and logs!");
  }

  // (renamed for originality; see POLICY notes)
  else if (entity.type === "npc_slayer_master") {
    lines.push("🗡️ Slayer Master Vannor: 'Greetings warrior. I assign combat bounties to slay the realm's dangerous beasts!'");
    if (player.slayerTask) {
      lines.push(`🎯 ACTIVE BOUNTY: Slay ${player.slayerTask.countRemaining}/${player.slayerTask.totalCount} ${player.slayerTask.monsterName}!`);
      lines.push(`Reward: +${player.slayerTask.pointsReward} Slayer Points & +${player.slayerTask.xpReward} Slayer XP.`);
    } else {
      lines.push("You do not currently have an active Slayer task. Click below to take on a monster bounty!");
    }
  }

  // (renamed for originality; see POLICY notes)
  else if (entity.type === "npc_emberkin_master") {
    lines.push("🌋 Emberkin Champion: 'Welcome, stranger, to the Emberkin Wave Survival Arena!'");
    lines.push("Fight through 10 escalating waves of volcanic monsters, culminating in the terror of Magmaw the Titan!");
    if (state.player.emberCave?.active) {
      lines.push(`🏆 Current run: Wave ${state.player.emberCave.wave}/${state.player.emberCave.totalWaves}.`);
    }
    lines.push("Conquer all 10 waves to earn the prestigious Ember Cape and thousands of Ember Tokens!");
  }

  // === GRACE (AGILITY ROOFTOP MASTER) ===
  else if (entity.type === "npc_grace") {
    lines.push("🏃 Wren: 'Keep moving, adventurer! Rooftop running keeps you nimble and swift.'");
    lines.push("Complete rooftop laps across the Brindle village rooftops to earn Rooftop Tokens (🌟).");
    lines.push("My featherweight Featherstep Outfit supercharges your Run Energy. I sell it for coins.");
  }

  // === ESTATE BUTLER (CONSTRUCTION & POH) ===
  else if (entity.type === "npc_estate_agent") {
    lines.push("🤵 Estate Butler: 'At your service, master of the estate! I can assist with expanding your housing realm.'");
    lines.push("You can build Parlours, Chapels (with Gilded Altars for x3.5 Prayer XP!), Portal Chambers, and Pet Menageries.");
    lines.push("Purchase saws, nails, planks, marble blocks, and gold leaf from my trade supply.");
  }

  // (renamed for originality; see POLICY notes)
  else if (entity.type === "npc_kolvar") {
    lines.push("🧙 Kolvar: 'You have entered the sanctum of the Emberwilds Sanctum in Deep Emberwilds.'");
    lines.push("Only the most fearless mages survive out here. I trade sacred Deity Capes blessed by Dawnlight, Wildheart, and Duskfire!");
  }

  // === STARTER ISLE NPCS ===
  else if (isTutorial) {
    if (entity.type === "npc_guide") {
      if (tutorialStep === 0) {
        lines.push("🧙 Starter Isle Guide: 'Greetings, adventurer! Welcome to Eldmere!'");
        lines.push("🎯 NEXT STEP: Chop down one of the nearby Trees (🌲) to the east to obtain some standard logs.");
        lines.push("I have marked the Tree with a glowing golden target on your map! Speak to me once you have logs in your inventory.");
        advanceTutorialOnce(setState, "npc_guide", tutorialStep);
      } else if (tutorialStep === 1) {
        if (countItem(player, "logs") > 0) {
          lines.push("🧙 Starter Isle Guide: 'Splendid work! You gathered standard logs.'");
          lines.push("🎯 NEXT STEP: Head south-east to the Fishing & Cooking Tutor (🎣).");
          lines.push("She will show you how to catch raw food and cook it on the range!");
          setTimeout(() => {
            setState(s => { talkTutorialNpc(s, "npc_guide"); });
          }, 100);
        } else {
          lines.push("🧙 Starter Isle Guide: 'Chop down one of the Trees to the east to get Logs.'");
        }
      } else {
        lines.push("🧙 Starter Isle Guide: 'Follow the glowing goal markers on your screen to complete your island trials!'");
      }
    } else if (entity.type === "npc_fishing_tutor") {
      if (tutorialStep < 2) {
        lines.push("🎣 Fishing Tutor: 'Speak to the Starter Isle Guide first!'");
      } else if (tutorialStep === 2) {
        if (countItem(player, "shrimps") > 0) {
          lines.push("🎣 Fishing Tutor: 'Delightful! You caught and cooked fresh shrimps.'");
          lines.push("🎯 NEXT STEP: Head west to the Mining & Smithing Tutor (⛏️) to learn how to forge armor.");
          advanceTutorialOnce(setState, "npc_fishing_tutor", tutorialStep);
        } else {
          lines.push("🎣 Fishing Tutor: 'Welcome! I will teach you survival cooking.'");
          lines.push("🎯 NEXT STEP: Click the Fishing Spot (🐟) with your Small Fishing Net to catch Raw Shrimps.");
          lines.push("Then click the nearby Cooking Range (🍳) to cook them!");
        }
      } else if (tutorialStep === 3) {
        lines.push("🎣 Fishing Tutor: 'Well done! Cooked food heals your Hitpoints.'");
        lines.push("🎯 NEXT STEP: Head west to the Mining & Smithing Tutor (⛏️).");
      } else {
        lines.push("🎣 Fishing Tutor: 'Good luck on the mainland! Always carry food when fighting.'");
      }
    } else if (entity.type === "npc_mining_tutor") {
      if (tutorialStep < 4) {
        lines.push("⛏️ Mining Tutor: 'Complete the Woodcutting and Cooking tutorials first!'");
      } else if (tutorialStep === 4) {
        lines.push("⛏️ Mining Tutor: 'Time to forge your first weapon!'");
        lines.push("🎯 NEXT STEP: Mine Copper Ore and Tin Ore from the rocks, smelt a Bronze Bar at the Furnace (🔥), then hammer a Bronze Dagger at the Anvil (⚒️)!'");
      } else if (tutorialStep === 5) {
        lines.push("⛏️ Mining Tutor: 'A fine Bronze Dagger! Now speak to the Combat Instructor to the north.'");
        advanceTutorialOnce(setState, "npc_mining_tutor", tutorialStep);
      } else {
        lines.push("⛏️ Mining Tutor: 'May your pickaxe strike true!'");
      }
    } else if (entity.type === "npc_combat_tutor") {
      if (tutorialStep < 5) {
        lines.push("⚔️ Combat Instructor: 'Halt recruit! Speak to the crafting tutors first.'");
      } else if (tutorialStep === 5 || tutorialStep === 6) {
        if (tutorialStep === 5) {
          advanceTutorialOnce(setState, "npc_combat_tutor", tutorialStep);
        }
        lines.push("⚔️ Combat Instructor: 'Welcome to combat training!'");
        lines.push("🎯 NEXT STEP: Open your Equipment tab on the bottom right and equip your Bronze Dagger.");
        lines.push("Then click on a Giant Rat (🐀) to attack and defeat it in battle!");
      } else if (tutorialStep >= 7) {
        lines.push("⚔️ Combat Instructor: 'Magnificent victory! You have mastered the fundamentals.'");
        lines.push("🎯 NEXT STEP: Head south to the Departure Dock (⛵) and take the ferry to the mainland village of Brindle!");
      }
    }
  }

  // === MAINLAND QUEST NPCS ===
  else {
    if (entity.type === "npc_cook") {
      lines.push("👨‍🍳 Head Cook: 'The hearth needs feeding, and the refugees are already at the door.'");
      lines.push("🎯 Bring flour, an egg and fresh milk. The quest card below tracks each one.");
    }

    else if (entity.type === "npc_priest") {
      lines.push("👴 Father Joshua: 'Warden Sella still walks the graveyard. Her burial skull was stolen.'");
      lines.push("🎯 Take the Ghostspeak Amulet, recover the skull, then speak with her.");
    }

    else if (entity.type === "npc_ghost") {
      const wearing = player.equipment.AMULET === "ghostspeak_amulet";
      lines.push(wearing
        ? "👻 Restless Spirit: 'You hear me, oathsworn. Bring back what the reavers stole.'"
        : "👻 Restless Spirit: 'Wooooo... wooo woooo!' (You cannot understand the ghost without wearing the Ghostspeak Amulet.)");
    }

    else if (entity.type === "npc_shopkeeper_weapons") {
      lines.push("⚔️ Guildmaster Brian: 'Steel and oath, squire. Take a contract from the board below.'");
    }

    else if (isTownGuard) {
      lines.push("💂 Town Guard: 'Keep your blade sheathed in Brindle, traveller. The bounty board is mine to mind — honest coin for dishonest creatures.'");
      lines.push("🛏️ The inn across the plaza will rest you properly, if the road has worn you down.");
    }

    else {
      const dialogue = npcDialogueLines(entity.id, entity.type);
      if (dialogue.length > 0) {
        lines.push(...dialogue);
      } else if (entity.chatterLines.length > 0) {
        lines.push(entity.chatterLines[Math.floor(Math.random() * entity.chatterLines.length)]);
      } else {
        lines.push(entity.examineText);
      }
    }
  }

  return (
    <div style={overlayStyle}>
      <div style={dialogStyle}>
        <div style={dialogHeader}>
          <span style={{ fontSize: 18 }}>{entity.emoji}</span>
          <span style={{ color: "#FFD700", fontWeight: "bold", flex: 1, marginLeft: 6 }}>{entity.name}</span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>
        <div style={{ padding: 12, overflowY: "auto" }}>
          {lines.map((line, i) => (
            <p key={i} style={{ color: line.startsWith("🎯") ? "#00E5FF" : line.startsWith("🏆") ? "#00FF44" : "#FFF", fontSize: 11, marginBottom: 8, lineHeight: 1.4 }}>
              {line}
            </p>
          ))}

          {npcDialogueTopics(entity.id, entity.type).map((topic, i) => (
            <div key={i} style={{ marginTop: 4 }}>
              <button
                onClick={() => setOpenTopic(openTopic === i ? null : i)}
                style={{ ...tabBtn, width: "100%", textAlign: "left", padding: "6px 8px", fontSize: 11, color: "#00E5FF" }}>
                💬 {topic.label}
              </button>
              {openTopic === i && topic.lines.map((line, j) => (
                <p key={j} style={{ color: "#E0D7FF", fontSize: 11, margin: "6px 0 6px 8px", lineHeight: 1.4 }}>{line}</p>
              ))}
            </div>
          ))}

          <StoryQuestSection state={state} setState={setState} forceUpdate={forceUpdate} onClose={onClose} entity={entity} />

          {/* Special Contextual NPC Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
            {entity.type === "npc_leprechaun" && (
              <button
                onClick={() => setOpenSubShop("npc_leprechaun")}
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center" }}
              >
                🌱 Open Farming & Seeds Store
              </button>
            )}

            {entity.type === "npc_slayer_master" && (
              <div style={{ display: "flex", gap: 4 }}>
                <button
                  onClick={() => {
                    setState(s => { assignSlayerTask(s); });
                    forceUpdate();
                  }}
                  style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center" }}
                >
                  {player.slayerTask ? t("New Task") : `🗡️ ${t("Assign Slayer Task")}`}
                </button>
                {player.slayerTask && (
                  <button
                    onClick={() => {
                      setState(s => { cancelSlayerTask(s); });
                      forceUpdate();
                    }}
                    style={{ ...tabBtn, flex: 1, padding: "6px 0", textAlign: "center", color: "#FF4444" }}
                  >
                    {t("Cancel (30 Pts)")}
                  </button>
                )}
                <button
                  onClick={() => setOpenSubShop("npc_slayer_master")}
                  style={{ ...activeTabBtn, flex: 1, padding: "6px 0", textAlign: "center" }}
                >
                  {t("Slayer Shop 💎")}
                </button>
              </div>
            )}

            {entity.type === "npc_grace" && (
              <button
                onClick={() => setOpenSubShop("npc_grace")}
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #00BCD4 0%, #00838F 100%)" }}
              >
                🏃 Wren's Featherstep Clothing Shop (Coins)
              </button>
            )}

            {entity.type === "npc_estate_agent" && (
              <button
                onClick={() => setOpenSubShop("npc_estate_agent")}
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #795548 0%, #4E342E 100%)" }}
              >
                🏠 Estate Construction Store & Materials
              </button>
            )}

            {entity.type === "npc_kolvar" && (
              <button
                onClick={() => setOpenSubShop("npc_kolvar")}
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #673AB7 0%, #311B92 100%)" }}
              >
                🧙 Emberwilds Sanctum Deity Capes Shop
              </button>
            )}

            {entity.type === "npc_emberkin_master" && (
              <div style={{ display: "flex", gap: 4 }}>
                <button
                  onClick={() => {
                    onClose();
                    setState(s => { startEmberCaves(s); });
                    forceUpdate();
                  }}
                  style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #E65100 0%, #BF360C 100%)" }}
                >
                  {state.player.emberCave?.active ? "🌋 Restart from Wave 1" : "🌋 Enter Ember Caves"}
                </button>
                <button
                  onClick={() => setOpenSubShop("npc_emberkin_master")}
                  style={{ ...activeTabBtn, flex: 1, padding: "6px 0", textAlign: "center" }}
                >
                  Ember Tokens Shop 🔥
                </button>
              </div>
            )}

            {entity.type === "npc_shopkeeper_weapons" && (
              <button
                onClick={() => setOpenSubShop("npc_shopkeeper_weapons")}
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center" }}
              >
                Trade Weapons Shop ⚔️
              </button>
            )}

            {isTownGuard && (
              <>
                <button onClick={() => setOpenBounties(true)} style={{ ...buyBtn, padding: "6px 0", textAlign: "center" }}>
                  🏹 Bounty Board
                </button>
                {state.player.gravestone && (
                  <button
                    onClick={() => { setState(s => { reclaimGravestone(s); }); forceUpdate(); }}
                    style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #616161 0%, #212121 100%)" }}>
                    🪦 Reclaim gravestone ({state.player.gravestone.items.length} stacks)
                  </button>
                )}
                <button
                  onClick={() => { setState(s => { restAtInn(s); }); forceUpdate(); }}
                  style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #5E35B1 0%, #311B92 100%)" }}>
                  🛏️ Rest at the inn ({INN_REST_COST} coins)
                </button>
              </>
            )}

            {isBanker && state.player.gravestone && (
              <button
                onClick={() => { setState(s => { reclaimGravestone(s); }); forceUpdate(); }}
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #616161 0%, #212121 100%)" }}>
                🪦 Reclaim gravestone ({state.player.gravestone.items.length} stacks)
              </button>
            )}
            {isBanker && hasStory && (
              <button onClick={() => setOpenBank(true)} style={{ ...buyBtn, padding: "6px 0", textAlign: "center" }}>
                🏦 Open Bank Vault
              </button>
            )}

            {isShopkeeper && hasStory && SHOP_INVENTORIES[shopType] && entity.type !== "npc_shopkeeper_weapons" && (
              <button onClick={() => setOpenSubShop(shopType)} style={{ ...buyBtn, padding: "6px 0", textAlign: "center" }}>
                🏪 Trade
              </button>
            )}

            <button onClick={onClose} style={{ ...buyBtn, padding: "6px 0", textAlign: "center" }}>
              {t("Continue")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RiddleScrollDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const clue = state.player.activeRiddle;
  if (!clue) return null;

  const currentStep = clue.currentStep;
  // One rule for the button and the reward path: engine.isAtClueTarget.
  const isNearTarget = isAtClueTarget(state, currentStep);

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(340px, calc(100vw - 16px))", background: "linear-gradient(180deg, #F3E5AB 0%, #D4B26F 100%)", border: "2px solid #8D6E63", color: "#3E2723" }}>
        <div style={{ ...dialogHeader, background: "#8D6E63" }}>
          <span style={{ color: "#FFF", fontWeight: "bold", fontSize: 11 }}>{t("📜 Riddle Scroll")} ({clue.tier})</span>
          <span style={{ color: "#FFE082", fontSize: 9.5, marginLeft: 8 }}>{t("Step")} {clue.stepNumber}/{clue.totalSteps}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontStyle: "italic", fontSize: 11.5, lineHeight: 1.5, background: "rgba(255,255,255,0.45)", padding: 10, borderRadius: 6, border: "1px dashed #8D6E63", textAlign: "center" }}>
            "{riddleTextOf(currentStep)}"
          </div>

          <div style={{ fontSize: 9.5, color: "#4E342E", background: "rgba(0,0,0,0.06)", padding: 6, borderRadius: 4 }}>
            💡 <strong>{t("Hint:")}</strong> {currentStep.hint}
          </div>

          <div style={{ fontSize: 9, color: "#5D4037" }}>
            📍 <strong>{t("Target Area:")}</strong> {currentStep.targetZone.replace(/_/g, " ").toUpperCase()} {currentStep.targetX !== undefined ? `(${currentStep.targetX}, ${currentStep.targetY})` : ""}
          </div>

          <button
            onClick={() => {
              if (isNearTarget) {
                setState(s => { solveRiddleStep(s); });
                forceUpdate();
                if (clue.stepNumber >= clue.totalSteps) onClose();
              } else {
                addChat(state, `You search the area, but find nothing of interest here. Check the riddle hint!`, "#FF9800");
                forceUpdate();
              }
            }}
            style={{
              ...buyBtn,
              background: isNearTarget ? "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)" : "linear-gradient(180deg, #FF9800 0%, #F57C00 100%)",
              fontSize: 10,
              padding: "8px 0",
              textAlign: "center",
            }}
          >
            {isNearTarget ? `✨ ${t("Investigate / Dig Riddle Target!")} ✨` : `🔍 ${t("Search Current Location (Not at target yet)")}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export const HouseBuilderDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [tab, setTab] = useState<"rooms" | "furniture">("rooms");
  const player = state.player;
  const conLevel = getSkillLevel(player, "construction");

  const availableRooms: { type: HouseRoomType; name: string; reqLvl: number; cost: number; emoji: string }[] = [
    { type: "GARDEN", name: "Formal Garden", reqLvl: 1, cost: 1000, emoji: "🌳" },
    { type: "PARLOUR", name: "Parlour", reqLvl: 1, cost: 5000, emoji: "🪑" },
    { type: "WORKSHOP", name: "Workshop", reqLvl: 15, cost: 10000, emoji: "⚒️" },
    { type: "MENAGERIE", name: "Pet Menagerie", reqLvl: 37, cost: 30000, emoji: "🛋️" },
    { type: "CHAPEL", name: "Chapel (Altars)", reqLvl: 45, cost: 50000, emoji: "✝️" },
    { type: "PORTAL_CHAMBER", name: "Portal Chamber", reqLvl: 50, cost: 100000, emoji: "🌀" },
  ];

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(380px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 12 }}>{t("🏠 Estate Architecture Workshop")}</span>
          <span style={{ color: "#00E5FF", fontSize: 10, marginLeft: 8 }}>Con Lvl: {conLevel}</span>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>

        <div style={{ display: "flex", gap: 4, padding: 4 }}>
          <button onClick={() => setTab("rooms")} style={tab === "rooms" ? activeTabBtn : tabBtn}>{t("Build Rooms 🏛️")}</button>
          <button onClick={() => setTab("furniture")} style={tab === "furniture" ? activeTabBtn : tabBtn}>{t("Craft Furniture 🪚")}</button>
        </div>

        <div style={listStyle}>
          {tab === "rooms" ? (
            availableRooms.map(r => {
              const alreadyBuilt = player.house.rooms.some(rm => rm.type === r.type);
              const canBuild = conLevel >= r.reqLvl && countItem(player, "coins") >= r.cost && !alreadyBuilt;

              return (
                <div key={r.type} style={listItemStyle}>
                  <span style={{ fontSize: 20 }}>{r.emoji}</span>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ color: "#FFF", fontSize: 10, fontWeight: "bold" }}>{r.name}</span>
                    <span style={{ color: conLevel >= r.reqLvl ? "#00FF80" : "#FF4444", fontSize: 9 }}>
                      Req: Lvl {r.reqLvl} Construction • Cost: {r.cost.toLocaleString()}gp
                    </span>
                  </div>
                  <button
                    disabled={!canBuild}
                    onClick={() => {
                      setState(s => { buildHouseRoom(s, r.type, 0, 0); });
                      forceUpdate();
                    }}
                    style={{
                      ...buyBtn,
                      background: alreadyBuilt ? "#333" : canBuild ? "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)" : "#42372A",
                      fontSize: 9,
                      cursor: canBuild ? "pointer" : "not-allowed",
                    }}
                  >
                    {alreadyBuilt ? `${t("Built")} ✅` : t("Build")}
                  </button>
                </div>
              );
            })
          ) : (
            FURNITURE_RECIPES.map(f => {
              const canCraft = conLevel >= f.levelReq;
              return (
                <div key={f.id} style={listItemStyle}>
                  <span style={{ fontSize: 18 }}>{f.emoji}</span>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ color: "#FFF", fontSize: 9.5, fontWeight: "bold" }}>{f.name}</span>
                    <span style={{ color: "#FFD700", fontSize: 9 }}>Req: Lvl {f.levelReq} Con • +{f.xp} XP</span>
                    <span style={{ color: "#AAA", fontSize: 9 }}>{f.bonusDescription}</span>
                  </div>
                  <button
                    onClick={() => {
                      setState(s => { buildFurniture(s, f.id); });
                      forceUpdate();
                    }}
                    style={{ ...buyBtn, fontSize: 9 }}
                  >
                    {t("Craft")}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const ExpeditionDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const raid = state.player.raidState;
  const isRaiding = !!(raid && raid.active);

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(380px, calc(100vw - 16px))", border: "2px solid #E040FB" }}>
        <div style={{ ...dialogHeader, background: "linear-gradient(180deg, #4A148C 0%, #1A0033 100%)" }}>
          <span style={{ color: "#E040FB", fontWeight: "bold", fontSize: 12 }}>{t("🐉 Chambers of the Deep Expedition")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <p style={{ color: "#FFF", fontSize: 9.5, lineHeight: 1.4 }}>
            Delve deep into the ancient Mount Quillmere ruins. Battle through 3 chambers of mythical titans to claim legendary rewards!
          </p>

          <div style={{ background: "#120D1A", padding: 8, borderRadius: 4, border: "1px solid #7B1FA2" }}>
            <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold", marginBottom: 4 }}>🏰 Chamber Progression:</div>
            <div style={{ color: isRaiding && raid?.currentRoom === 1 ? "#00E5FF" : "#AAA", fontSize: 9 }}>
              1. 🔨 Ferron the Obsidian Smith (Hammer strikes & forge meteors)
            </div>
            <div style={{ color: isRaiding && raid?.currentRoom === 2 ? "#00E5FF" : "#AAA", fontSize: 9 }}>
              2. 🐊 Mossasaur & Sacred Tree of Life (Tidal surges & healing)
            </div>
            <div style={{ color: isRaiding && raid?.currentRoom === 3 ? "#00E5FF" : "#AAA", fontSize: 9 }}>
              3. 🐉 The Great Ulm (Crystal rain & lightning surge walls)
            </div>
          </div>

          <div style={{ background: "#1C1424", padding: 6, borderRadius: 4, fontSize: 9, color: "#E040FB" }}>
            🌟 <strong>Unique spoils drop from the bosses</strong> at printed bestiary odds (Warpwood Bow 1/384, Pet Ulmlet 1/512). The chest pays coins + supplies once Ulm falls.
          </div>

          {isRaiding ? (
            <div style={{ display: "flex", gap: 4 }}>
              <button
                onClick={() => {
                  setState(s => { progressRaid(s); });
                  forceUpdate();
                }}
                style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #00C853 0%, #007E33 100%)" }}
              >
                ⚔️ {t("Advance Chamber / Fight")}
              </button>
              <button
                onClick={() => {
                  setState(s => { finishRaidAndReward(s); });
                  forceUpdate();
                }}
                style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #FFD700 0%, #FF8F00 100%)", color: "#000" }}
              >
                💎 {t("Claim Raid Spoils")}
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                onClose();
                setState(s => { startRaid(s); });
                forceUpdate();
              }}
              style={{ ...buyBtn, padding: "8px 0", textAlign: "center", background: "linear-gradient(180deg, #7B1FA2 0%, #4A148C 100%)" }}
            >
              🚀 Launch Chambers of the Deep Raid Expedition
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const PetMenagerieDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const player = state.player;
  const activePetId = player.activePet;
  const activePet = activePetId ? PETS_DATABASE[activePetId] : null;

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(360px, calc(100vw - 16px))", border: "2px solid #00BCD4" }}>
        <div style={{ ...dialogHeader, background: "linear-gradient(180deg, #006064 0%, #002224 100%)" }}>
          <span style={{ color: "#00E5FF", fontWeight: "bold", fontSize: 12 }}>{t("🐾 Pet Menagerie & Companions")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {activePet ? (
            <div style={{ background: "#0A1F24", border: "1px solid #00838F", borderRadius: 6, padding: 8, textAlign: "center" }}>
              <div style={{ fontSize: 32 }}>{activePet.emoji}</div>
              <div style={{ color: "#00E5FF", fontSize: 11, fontWeight: "bold" }}>{activePet.name}</div>
              <div style={{ color: "#FFEE33", fontSize: 9, marginTop: 2 }}>{activePet.perkDescription}</div>
              <div style={{ color: "#AAA", fontSize: 9, fontStyle: "italic", marginTop: 4 }}>"{activePet.dialogue}"</div>

              <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
                <button
                  onClick={() => {
                    setState(s => { interactPet(s, "trick"); });
                    forceUpdate();
                  }}
                  style={{ ...buyBtn, flex: 1, fontSize: 9, padding: "4px 0" }}
                >
                  ✨ {t("Do Trick")}
                </button>
                <button
                  onClick={() => {
                    setState(s => { interactPet(s, "feed"); });
                    forceUpdate();
                  }}
                  style={{ ...buyBtn, flex: 1, fontSize: 9, padding: "4px 0", background: "linear-gradient(180deg, #FF9800 0%, #E65100 100%)" }}
                >
                  🍖 {t("Feed Treat")}
                </button>
                <button
                  onClick={() => {
                    setState(s => { summonPet(s, activePet.id); });
                    forceUpdate();
                  }}
                  style={{ ...tabBtn, flex: 1, fontSize: 9, padding: "4px 0", color: "#FF5252" }}
                >
                  {t("Dismiss")}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ color: "#AAA", fontSize: 9, textAlign: "center", padding: 8, background: "#111", borderRadius: 4 }}>
              You do not have an active pet summoned. Click on any pet in your inventory or below to summon!
            </div>
          )}

          <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold" }}>{t("🐾 Available Companions:")}</div>
          <div style={{ maxHeight: 120, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {Object.values(PETS_DATABASE).map(p => {
              const hasInInv = countItem(player, p.id) > 0;
              const isCurrent = activePetId === p.id;
              return (
                <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isCurrent ? "#00363A" : "#1A1A1A", padding: "4px 6px", borderRadius: 4, border: "1px solid #333" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 16 }}>{p.emoji}</span>
                    <span style={{ color: "#FFF", fontSize: 9 }}>{p.name}</span>
                  </div>
                  <button
                    disabled={!hasInInv && !isCurrent}
                    onClick={() => {
                      setState(s => { summonPet(s, p.id); });
                      forceUpdate();
                    }}
                    style={{
                      ...buyBtn,
                      fontSize: 9,
                      padding: "2px 6px",
                      background: isCurrent ? "#D32F2F" : hasInInv ? "#00C853" : "#444",
                    }}
                  >
                    {isCurrent ? t("Dismiss") : hasInInv ? t("Summon") : t("Locked")}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// === Grand Market Trading Dialog ===
export const GrandMarketDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [selectedItemId, setSelectedItemId] = useState("lobster");
  const [price, setPrice] = useState(250);
  const [quantity, setQuantity] = useState(1);
  const [isBuy, setIsBuy] = useState(true);

  const player = state.player;

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(400px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("⚖️ Brindle Grand Market")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setIsBuy(true)}
              style={{ ...activeTabBtn, flex: 1, background: isBuy ? "#2E7D32" : "#1A1A1A", color: isBuy ? "#FFF" : "#888" }}
            >
              🛒 {t("Create Buy Offer")}
            </button>
            <button
              onClick={() => setIsBuy(false)}
              style={{ ...activeTabBtn, flex: 1, background: !isBuy ? "#C62828" : "#1A1A1A", color: !isBuy ? "#FFF" : "#888" }}
            >
              🏷️ {t("Create Sell Offer")}
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, background: "#181410", padding: 10, borderRadius: 6, border: "1px solid #3A2A1A" }}>
            <label style={{ color: "#AAA", fontSize: 9 }}>{t("Item ID:")}</label>
            <input
              type="text"
              value={selectedItemId}
              onChange={e => setSelectedItemId(e.target.value.toLowerCase().replace(/\s+/g, "_"))}
              style={{ background: "#251E17", border: "1px solid #5A442E", color: "#FFD700", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
            />

            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <label style={{ color: "#AAA", fontSize: 9 }}>{t("Price per Item (Coins):")}</label>
                <input
                  type="number"
                  value={price}
                  onChange={e => setPrice(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ background: "#251E17", border: "1px solid #5A442E", color: "#FFF", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
                />
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <label style={{ color: "#AAA", fontSize: 9 }}>{t("Quantity:")}</label>
                <input
                  type="number"
                  value={quantity}
                  onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ background: "#251E17", border: "1px solid #5A442E", color: "#FFF", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
                />
              </div>
            </div>

            <div style={{ color: "#00E5FF", fontSize: 9, fontWeight: "bold", textAlign: "right" }}>
              {t("Total Value:")} 🪙 {(price * quantity).toLocaleString()} {t("Coins")}
            </div>

            <button
              onClick={() => {
                setState(s => { createMarketOffer(s, selectedItemId, price, quantity, isBuy); });
                forceUpdate();
              }}
              style={{
                background: isBuy ? "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)" : "linear-gradient(180deg, #E53935 0%, #C62828 100%)",
                border: "none", color: "#FFF", fontWeight: "bold", padding: "6px 0", borderRadius: 4, cursor: "pointer", fontSize: 10,
              }}
            >
              {isBuy ? t("Confirm Buy Order") : t("Confirm Sell Order")}
            </button>
          </div>

          <div style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold" }}>📜 Recent merchant trades (offline NPC merchants; fair prices only — buys at/above value, sells at/below shop price; bound trophies never trade):</div>
          <div style={{ maxHeight: 110, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {player.marketOffers.length > 0 ? (
              player.marketOffers.slice().reverse().map(o => (
                <div key={o.id} style={{ display: "flex", justifyContent: "space-between", background: "#111", padding: "4px 6px", borderRadius: 3, border: "1px solid #333", fontSize: 9 }}>
                  <span style={{ color: o.isBuyOffer ? "#4CAF50" : "#E53935" }}>{o.isBuyOffer ? "[BUY]" : "[SELL]"} {o.totalQty}x {o.itemName}</span>
                  <span style={{ color: "#FFD700" }}>@ {o.pricePerItem} ea</span>
                </div>
              ))
            ) : (
              <span style={{ color: "#888", fontSize: 9, textAlign: "center" }}>No active or past trade offers recorded.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// === Battle Honours Dialog ===
export const BattleHonoursDialog: React.FC<DialogProps> = ({ state, onClose }) => {
  const ca = state.player.battleHonours;

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(400px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🏆 Battle Honours")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", background: "#1A1A1A", padding: "6px 10px", borderRadius: 4, border: "1px solid #333" }}>
            <span style={{ color: "#00E5FF", fontSize: 9, fontWeight: "bold" }}>{t("Tasks Completed:")} {ca.completedTasks.length}/{BATTLE_HONOURS.length}</span>
            <span style={{ color: "#FFD700", fontSize: 9, fontWeight: "bold" }}>Ghalak Hilts Unlocked: {ca.completedTasks.length}</span>
          </div>

          <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {BATTLE_HONOURS.map(task => {
              const isDone = ca.completedTasks.includes(task.id);
              return (
                <div key={task.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isDone ? "#1B3A1B" : "#181410", padding: "6px 8px", borderRadius: 4, border: isDone ? "1px solid #4CAF50" : "1px solid #3A2A1A" }}>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ color: isDone ? "#00FF80" : "#AAA", fontWeight: "bold", fontSize: 9 }}>{task.name}</span>
                      <span style={{ background: "#333", color: "#FFD700", fontSize: 9, padding: "1px 4px", borderRadius: 2 }}>{task.tier}</span>
                    </div>
                    <span style={{ color: "#888", fontSize: 9 }}>{task.desc}</span>
                  </div>
                  <span style={{ color: isDone ? "#00FF80" : "#FF5252", fontWeight: "bold", fontSize: 10 }}>
                    {isDone ? `✓ ${t("DONE")}` : t("LOCKED")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// === Treasure Album Dialog ===
export const TreasureAlbumDialog: React.FC<DialogProps> = ({ state, onClose }) => {
  const [activeCat, setActiveCat] = useState("raids_deep");
  const log = state.player.treasureAlbum;
  const currentCat = TREASURE_ALBUM_CATEGORIES.find(c => c.id === activeCat) ?? TREASURE_ALBUM_CATEGORIES[0];

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(420px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("📖 Universal Treasure Album")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", gap: 4, overflowX: "auto", paddingBottom: 4 }}>
            {TREASURE_ALBUM_CATEGORIES.map(c => (
              <button
                key={c.id}
                onClick={() => setActiveCat(c.id)}
                style={{ ...tabBtn, background: activeCat === c.id ? "#4A3A2A" : "#1A1A1A", color: activeCat === c.id ? "#FFD700" : "#AAA" }}
              >
                {c.emoji} {c.name}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, maxHeight: 200, overflowY: "auto", background: "#110D0A", padding: 8, borderRadius: 6, border: "1px solid #33271C" }}>
            {currentCat.items.map(id => {
              const item = getItem(id);
              const count = log[id] ?? 0;
              const obtained = count > 0;
              return (
                <div key={id} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: obtained ? "#2E241A" : "#181818", border: obtained ? "1px solid #FFD700" : "1px solid #333", borderRadius: 4, padding: 6, opacity: obtained ? 1 : 0.4 }}>
                  <span style={{ fontSize: 20 }}>{item.iconEmoji}</span>
                  <span style={{ color: obtained ? "#FFF" : "#777", fontSize: 9, textAlign: "center", fontWeight: "bold", marginTop: 2 }}>{item.name}</span>
                  <span style={{ color: obtained ? "#00FF80" : "#FF5252", fontSize: 9, fontWeight: "900" }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// === Guild Hall & Registrar Dialog ===
export const GuildHallDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [guildNameInput, setGuildNameInput] = useState("Dragons of Brindle");
  const player = state.player;

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(380px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🚩 Guild Hall & Registrar")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          {player.guild ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, background: "#1A1510", padding: 10, borderRadius: 6, border: "1px solid #8D6E63" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 24 }}>{player.guild.bannerEmoji}</span>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ color: "#FFD700", fontSize: 12, fontWeight: "bold" }}>Guild [{player.guild.name}]</span>
                  <span style={{ color: "#00E5FF", fontSize: 9 }}>Rank: {player.guild.rank} | Solo guild hall (offline, on this device)</span>
                </div>
              </div>

              <button
                onClick={() => {
                  setState(s => { changeZone(s, "guild_hall"); });
                  onClose();
                }}
                style={{ background: "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)", border: "none", color: "#FFF", fontWeight: "bold", padding: "6px 0", borderRadius: 4, cursor: "pointer", fontSize: 9.5 }}
              >
                🚪 {t("Enter Guild Hall")}
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, background: "#181410", padding: 10, borderRadius: 6, border: "1px solid #3A2A1A" }}>
              <span style={{ color: "#FFD700", fontSize: 10, fontWeight: "bold" }}>{t("📜 Found a New Guild:")}</span>
              <input
                type="text"
                value={guildNameInput}
                onChange={e => setGuildNameInput(e.target.value)}
                style={{ background: "#251E17", border: "1px solid #5A442E", color: "#FFD700", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
              />
              <button
                onClick={() => {
                  setState(s => { createGuild(s, guildNameInput, "🚩"); });
                  forceUpdate();
                }}
                style={{ background: "linear-gradient(180deg, #FFB300 0%, #E65100 100%)", border: "none", color: "#211406", fontWeight: "bold", padding: "6px 0", borderRadius: 4, cursor: "pointer", fontSize: 9.5 }}
              >
                {t("Register Guild Charter (Requires Charter Scroll)")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// === Sunken Crypts Dialog ===
export const SunkenCryptsDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const bs = state.player.cryptState;

  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(380px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("⚰️ Sunken Crypts Mound")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ background: "#1A1510", padding: 10, borderRadius: 6, border: "1px solid #8D6E63", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ color: "#FFD700", fontSize: 11, fontWeight: "bold" }}>{t("Defeat the six Crypt Wardens!")}</span>
            <span style={{ color: "#AAA", fontSize: 9 }}>Wardens defeated: {Math.min(Object.keys(bs.wardensDefeated ?? {}).length, 6)}/6 · Chests looted: {bs.chestsLooted} · Chest odds: equal 1/8 · 12.5% each (Durgan/Garran gear, 100 death runes, 100 blood runes, 50,000 coins), once per clear.</span>
          </div>

          <button
            onClick={() => {
              setState(s => { openCryptChest(s); });
              forceUpdate();
            }}
            style={{ background: "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)", border: "none", color: "#FFF", fontWeight: "bold", padding: "8px 0", borderRadius: 4, cursor: "pointer", fontSize: 10 }}
          >
            ⚰️ {t("Search Sunken Crypt Rewards Chest")}
          </button>
        </div>
      </div>
    </div>
  );
};

// === Theatre of Thorns Dialog ===
export const ThornsRaidDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(380px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🩸 Theatre of Thorns Expedition")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ background: "#1A1010", padding: 10, borderRadius: 6, border: "1px solid #C62828", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ color: "#E53935", fontSize: 11, fontWeight: "bold" }}>Verza Thorne's Sanguine Chamber</span>
            <span style={{ color: "#AAA", fontSize: 8.5 }}>Defeat Verza Thorne in the Theatre: her uniques drop at printed odds (Ember Defender 1/128, Sanguine Staff 1/256, Scythe of Thorne 1/384, Pet Lil' Thorn 1/512). The chest then pays 50,000 coins + supplies, once per kill.</span>
          </div>

          <button
            onClick={() => {
              setState(s => { finishThornsRaid(s); });
              forceUpdate();
            }}
            style={{ background: "linear-gradient(180deg, #E53935 0%, #B71C1C 100%)", border: "none", color: "#FFF", fontWeight: "bold", padding: "8px 0", borderRadius: 4, cursor: "pointer", fontSize: 10 }}
          >
            🩸 {t("Challenge Verza Thorne & Claim Sanguine Chest")}
          </button>
        </div>
      </div>
    </div>
  );
};

// === Your Records Dialog (local, single-player; no online ranking) ===
export const YourRecordsDialog: React.FC<DialogProps> = ({ state, onClose }) => {
  const player = state.player;
  const totalLevel = Object.values(player.skills).reduce((s, v) => s + v.level, 0);
  const totalXp = Object.values(player.skills).reduce((s, v) => s + v.xp, 0);
  const rows: [string, string][] = [
    [t("Hero"), player.name],
    [t("Combat level"), String(player.combatLevel)],
    [`${t("Total level")} (${Object.keys(player.skills).length} ${t("skills")})`, String(totalLevel)],
    [t("Total XP"), totalXp.toLocaleString()],
    [t("Quest points"), String(player.questPoints ?? 0)],
    [t("Crypt chests looted"), String(player.cryptState?.chestsLooted ?? 0)],
    [t("Rooftop tokens"), String(player.rooftopTokens ?? 0)],
  ];
  return (
    <div style={overlayStyle}>
      <div style={{ ...dialogStyle, width: "min(360px, calc(100vw - 16px))" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#FFD700", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🥇 Your Records")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 6 }}>
          <p style={{ color: "#AAA", fontSize: 9, margin: 0 }}>Stored only on this device. Eldmere: The Ninth Oath is single-player and offline — there is no online leaderboard.</p>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", background: "#181410", padding: "6px 8px", borderRadius: 4, border: "1px solid #333", fontSize: 9 }}>
              <span style={{ color: "#AAA" }}>{k}</span><span style={{ color: "#FFF", fontWeight: "bold" }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
