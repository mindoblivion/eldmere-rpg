import React, { useState, useEffect, useRef } from "react";
import type { GameState, WorldEntity } from "./engine";
import {
  SHOP_INVENTORIES, buyFromShop, sellToShop, depositToBank, withdrawFromBank,
  countItem, addChat, changeZone, assignSlayerTask, cancelSlayerTask, buySlayerReward, startEmberCaves, buyFromEmberTokenShop,
  cleanHerb, mixPotion, getSkillLevel, buildHouseRoom, buildFurniture, startRaid, progressRaid,
  finishRaidAndReward, solveRiddleStep, isAtClueTarget, riddleTextOf, summonPet, interactPet,
  createMarketOffer, createGuild, openCryptChest, finishThornsRaid, reclaimGravestone, WORKBENCH_PLANK_RECIPES, sawPlankAtWorkbench, craftProductionRecipe, findPath, setDisplayedTrophy, shopSellPrice, pickpocketTarget,
  relightShrine, restAtShrine, travelToShrine, setRespawnShrine, shrineBlocker,
  abandonRun, chooseBossRemnant, setRemnantAttuned, claimLedgerPerk, ledgerSnapshot,
  swearSecondOath, startExpeditionRun, spendGloomSight, autoFillCottageMuseum, setSigilArt,
  restAtHearth, setCottageDisplay, xpGrantFor, formatXpGrant,
  craftSmithingRecipe, craftOffering, useOfferingAtShrine
} from "./engine";
import { SIGIL_ARTS, SIGIL_ARTS_RULES_TEXT, defaultSigilArts, sigilArtById, sigilArtForBoss } from "./sigilArts";
import { defaultDeepening, DEEPENING_RULES_TEXT, deepeningSummaryLines, remnantChoiceLines, remnantsForBoss, remnantById, expeditionKeyLines, EXPEDITIONS, type ExpeditionId } from "./deepening";
import { defaultOathModes, oathSummary, badgeView, canEnterSecondOath, SECOND_OATH_RULES_TEXT, canUseGrandMarket, marketRefusalText, IRON_RULES_TEXT } from "./oathModes";
import { defaultLedgerState, ledgerViewModel } from "./ledgers";
import { defaultDimmingState, dimmingViewModel, SIGHT_UPGRADES, hasSightUpgrade, DIMMING_RULES_TEXT, SIGHT_RULES_TEXT } from "./dimming";
import { defaultHearthState, hearthView, hearthGreeting, displayableIds, displayName } from "./hearth";
import { getCottageBonuses } from "./characterStats";
import { craftingLedgerViewModel } from "./loops";
import { dropTables } from "./dropTables";
import { SMITHING_RECIPES, OFFERING_RECIPES } from "./data/gameConfig";
import { OFFERINGS, OFFERING_RULES, canSummonCheck, offeringSummary } from "./offerings";
import { bossRecommendation } from "./progressionEngine";
import { ZONES } from "./data/zones";
import { AppearanceModal } from "./components/AppearanceModal";
import { CreatureSprite } from "./components/CreatureSprite";
import { ProceduralSprite } from "./components/ProceduralSprite";
import { BOSS_CODEX, bossCodexEntry } from "./data/bossCodex";
import { dialogWidthCss, dialogMaxHeightCss } from "./hudLayout";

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
import { HERBALISM_RECIPES, FURNITURE_RECIPES, PETS_DATABASE, BATTLE_HONOURS, TREASURE_ALBUM_CATEGORIES, CRAFTING_RECIPES, FLETCHING_RECIPES, THIEVING_TARGETS } from "./data/gameConfig";
import type { HouseRoomType } from "./types";
import {
  questsForNpc, startQuest, completeQuest, chooseOption, choiceOptions, choicePrompt, choiceConsequence,
  objectiveRows, canComplete, npcDialogueLines, npcDialogueTopics, storyOnTalk, journalViewModel,
  trackQuest, setActiveTitle, acceptBounty, completeBounty, restAtInn, INN_REST_COST,
  townLineContext, townScheduleLine, townIdleLine, townErrandView, completeTownErrand,
  rankName, isQuestDone, storyComplete, endgameGoalsFor, activeObjective, questCompleteLines, rewardLine, type StoryQuest,
  lanternState, ARENA_LANTERN_RULE,
} from "./storyEngine";
import { flameLabel } from "./lanternWorld";
import { LANTERN_SHRINES, SHRINE_RULES, isShrineLit, shrineById, shrineInZone } from "./shrines";
import { playNpcVoice, stopNpcVoice } from "./npcVoice";
import { t } from "./i18n";
import { PANEL_BACKGROUND, CARD_BACKGROUND } from "./theme";

/** Names used when a quest must be handed in at another person. */
const NPC_DISPLAY: Record<string, string> = {
  npc_cook: "the Head Cook",
  npc_priest: "Father Joshua",
  npc_ghost: "Sella, the Unquiet Warden",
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

// One look for every window: Lantern Pine — deep pine panel, sage frame,
// lantern-amber header, woven-cloth pattern (see theme.ts).
// All dialogs share these tokens, so a change here restyles the whole game.
const overlayStyle: React.CSSProperties = {
  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
  background: "radial-gradient(circle at 50% 38%, rgba(11,23,19,0.55), rgba(0,0,0,0.82))",
  display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 100,
};

const dialogStyle: React.CSSProperties = {
  background: PANEL_BACKGROUND,
  border: "2px solid #7D9684", borderRadius: 12,
  width: dialogWidthCss(), maxHeight: dialogMaxHeightCss(), display: "flex", flexDirection: "column",
  boxShadow: "0 18px 50px rgba(0,0,0,0.85), inset 0 1px 0 rgba(224,180,110,0.14)",
  overflow: "hidden",
};

const dialogHeader: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 8, padding: "10px 12px",
  borderBottom: "1px solid #2E483B",
  background: "linear-gradient(180deg, #263B30 0%, #121C17 100%)",
};

/** Title text inside a header. Same colour and weight everywhere. */
const dialogTitle: React.CSSProperties = {
  color: "#E0A458", fontWeight: "bold", fontSize: 13, letterSpacing: 0.2,
  textShadow: "0 1px 0 #000", flex: 1,
};

const closeBtn: React.CSSProperties = {
  background: "linear-gradient(180deg, #C0392B 0%, #8E2418 100%)",
  border: "1px solid #E57373", color: "#FFF", width: 44, height: 44, marginLeft: "auto",
  borderRadius: 999, cursor: "pointer", fontSize: 12, lineHeight: 1,
  fontWeight: "bold", flexShrink: 0,
};

const tabBtn: React.CSSProperties = {
  padding: "5px 12px", minHeight: 44, border: "1px solid #263B30", background: "#121C17",
  color: "#CBBFA3", fontSize: 10.5, cursor: "pointer", borderRadius: 6,
  // Tab rows scroll sideways instead of squeezing labels into each other
  // (playtest Dec 25: Treasure Album tabs overlapped unreadably on phone).
  flexShrink: 0, whiteSpace: "nowrap",
};

const activeTabBtn: React.CSSProperties = {
  ...tabBtn, background: "linear-gradient(180deg, #2E483B 0%, #1E2E26 100%)",
  border: "1px solid #B98A4E", color: "#E0A458", fontWeight: "bold",
};

const listStyle: React.CSSProperties = {
  overflowY: "auto", flex: 1, minHeight: 0, padding: 8,
};

const listItemStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 8, padding: "7px 6px",
  borderBottom: "1px solid #1E2E26",
};

const buyBtn: React.CSSProperties = {
  padding: "5px 12px", minHeight: 44, background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)",
  border: "1px solid #81C784", color: "#FFF", fontSize: 10.5, fontWeight: "bold",
  cursor: "pointer", borderRadius: 6, boxShadow: "0 1px 0 rgba(0,0,0,0.4)",
};

/** One card for quests and bounties: raised pine panel, woven pattern. */
const cardStyle: React.CSSProperties = {
  background: CARD_BACKGROUND,
  border: "1px solid #263B30", borderRadius: 8, padding: 9, marginBottom: 7,
  boxShadow: "inset 0 1px 0 rgba(224,180,110,0.07)",
};

/** Small status chip: coloured border and text for Available/Ready/Done. */
const statusPill = (color: string): React.CSSProperties => ({
  color, border: `1px solid ${color}`, borderRadius: 999, padding: "1px 8px",
  fontSize: 9, fontWeight: "bold", whiteSpace: "nowrap",
  background: "rgba(0,0,0,0.35)",
});


/**
 * Sigil Arts (weapon skills) list — one shared surface for the shrine
 * dialog, the cottage dialog and the read-only journal section, so the
 * printed numbers (all from sigilArts.ts) cannot drift. Slot buttons
 * render only when `act` is given; the engine re-checks the location
 * either way (setSigilArt), the disabled state here is just honesty.
 */
const SigilArtList: React.FC<{
  state: GameState;
  act?: (fn: (s: GameState) => boolean) => void;
  canSlot: boolean;
  where?: { shrineId: string } | { cottage: true };
  disabledReason?: string;
}> = ({ state, act, canSlot, where, disabledReason }) => {
  const arts = state.player.sigilArts ?? defaultSigilArts();
  const slotted = sigilArtById(arts.slotted);
  return (
    <div data-sigil-arts="list">
      <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>
        ✨ {t("Sigil Arts (weapon skills)")} {arts.unlocked.length}/{SIGIL_ARTS.length}
        <span style={{ color: "#8FBC6A", fontSize: 10 }}> · {t("slotted")}: {slotted ? `${slotted.emoji} ${slotted.name}` : t("none")}</span>
      </div>
      <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, marginBottom: 7 }}>{SIGIL_ARTS_RULES_TEXT}</div>
      {!canSlot && disabledReason && (
        <div role="status" style={{ color: "#E0A458", fontSize: 10, lineHeight: 1.4, marginBottom: 7 }}>⚠️ {disabledReason}</div>
      )}
      {SIGIL_ARTS.map(art => {
        const unlocked = arts.unlocked.includes(art.id);
        const isSlotted = arts.slotted === art.id;
        return (
          <div key={art.id} style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, opacity: unlocked ? 1 : 0.65 }}>
            <span style={{ color: "#DDD", fontSize: 10, lineHeight: 1.45, minWidth: 0 }}>
              {unlocked ? art.emoji : "🔒"} <b>{art.name}</b> — {art.printed}
              {!unlocked && <span style={{ display: "block", color: "#FFD98A" }}>{t("Earn")}: {art.earn.label}.</span>}
              {isSlotted && <span style={{ display: "block", color: "#8FBC6A", fontWeight: "bold" }}>{t("Slotted ✓ — tap ART (key R) in combat to arm it.")}</span>}
            </span>
            {act && where && unlocked && (
              <button
                disabled={!canSlot}
                aria-pressed={isSlotted}
                aria-label={isSlotted ? `Unslot Sigil Art ${art.name}` : `Slot Sigil Art ${art.name}: ${art.printed}`}
                style={{ ...tabBtn, minHeight: 44, color: isSlotted ? "#8FBC6A" : "#E0A458", opacity: canSlot ? 1 : 0.55, cursor: canSlot ? "pointer" : "not-allowed" }}
                onClick={() => act(st => setSigilArt(st, isSlotted ? null : art.id, where))}>
                {isSlotted ? t("Unslot") : t("Slot")}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const ShopDialog: React.FC<DialogProps & { shopType: string }> = ({ state, setState, forceUpdate, onClose, shopType }) => {
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const items = SHOP_INVENTORIES[shopType] ?? [];
  const isEmberToken = shopType === "npc_emberkin_master";
  const isSlayer = shopType === "npc_slayer_master";

  const getCurrencyLabel = () => {
    if (isEmberToken) return `🌋 ${countItem(state.player, "ember_tokens")} Ember Tokens`;
    if (isSlayer) return `💀 ${state.player.slayerPoints ?? 0} Slayer Pts`;
    return `🪙 ${countItem(state.player, "coins")} coins`;
  };

  const handleBuy = (itemId: string, price: number) => {
    setState(s => {
      if (isEmberToken) {
        buyFromEmberTokenShop(s, itemId, price);
      } else if (isSlayer) {
        buySlayerReward(s, itemId, price);
      } else {
        buyFromShop(s, itemId, price, 1);
      }
    });
    forceUpdate();
  };

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label={isEmberToken ? "Emberkin Ember Tokens Exchange" : isSlayer ? "Slayer Rewards Vault" : "Merchant Shop"} tabIndex={-1} autoFocus style={dialogStyle}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>
            {isEmberToken ? t("🌋 Emberkin Ember Tokens Exchange") : isSlayer ? t("💀 Slayer Rewards Vault") : t("🏪 Merchant Shop")}
          </h2>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ display: "flex", gap: 6, padding: "6px 8px", borderBottom: "1px solid #1A2821" }}>
          <button aria-pressed={mode === "buy"} onClick={() => setMode("buy")} style={mode === "buy" ? activeTabBtn : tabBtn}>{t("Buy")}</button>
          {!isEmberToken && !isSlayer && (
            <button aria-pressed={mode === "sell"} onClick={() => setMode("sell")} style={mode === "sell" ? activeTabBtn : tabBtn}>{t("Sell")}</button>
          )}
          <span style={{ color: "#E0A458", fontSize: 11, marginLeft: "auto", alignSelf: "center", fontWeight: "bold", background: "rgba(0,0,0,0.35)", border: "1px solid #2E483B", borderRadius: 999, padding: "2px 10px" }}>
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
                  <span style={{ color: "#A8B3A0", fontSize: 9, lineHeight: 1.3 }}>{getItem(item.itemId).examine}</span>
                </div>
                <span style={{ color: isEmberToken ? "#FF5722" : isSlayer ? "#63C7B2" : "#E0A458", fontSize: 10.5, fontWeight: "bold", marginRight: 4 }}>
                  {item.price} {isEmberToken ? "Ember Tokens" : isSlayer ? "Pts" : "gp"}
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
              // Print the exact price sellToShop pays (bound/capped/zero
              // included) instead of a second hand-rolled 60% formula.
              const sellPrice = shopSellPrice(state, slot.itemId);
              const tradable = sellPrice > 0 && !(slot as any).affix;
              return (
                <div key={i} style={listItemStyle}>
                  <span style={{ fontSize: 16 }}>{def.iconEmoji}</span>
                  <span style={{ color: "#FFF", fontSize: 11, flex: 1 }}>{def.name} <span style={{ color: "#A8B3A0", fontSize: 9.5 }}>×{slot.amount}</span></span>
                  <span style={{ color: tradable ? "#E0A458" : "#8D8D8D", fontSize: 10.5 }}>{tradable ? `${sellPrice}gp` : t("Trophy")}</span>
                  <button
                    disabled={!tradable}
                    title={tradable ? "Sell one" : "Merchants will not buy this for coins"}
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
  const [searchQuery, setSearchQuery] = useState("");
  const [qtyMode, setQtyMode] = useState<1 | 5 | 10 | "all">("all");
  const q = searchQuery.trim().toLowerCase();

  const bankEntries = Object.entries(state.player.bank).filter(([itemId, qty]) => {
    if (qty <= 0) return false;
    if (!q) return true;
    return getItem(itemId).name.toLowerCase().includes(q);
  });

  const invEntries = state.player.inventory
    .map((slot, idx) => ({ slot, idx }))
    .filter(({ slot }) => {
      if (!slot) return false;
      if (!q) return true;
      return getItem(slot.itemId).name.toLowerCase().includes(q);
    });

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Bank Vault" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(96vw, 480px)" }}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>{t("🏦 Bank Vault")}</h2>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        {/* Search, Qty Mode, and Deposit Pack bar */}
        <div style={{
          display: "flex", alignItems: "center", gap: 6, padding: "6px 8px",
          borderBottom: "1px solid #1E2E26", flexWrap: "wrap", background: "#0E1511",
        }}>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            aria-label="Search bank or pack"
            placeholder="🔍 Search bank or pack..."
            style={{
              flex: "1 1 120px", minWidth: 100, background: "#131D18",
              border: "1px solid #2E483B", color: "#FFF", borderRadius: 6,
              padding: "4px 8px", fontSize: 10.5,
            }}
          />
          <div style={{ display: "flex", gap: 3 }}>
            {([1, 5, 10, "all"] as const).map(mode => (
              <button
                key={String(mode)}
                aria-pressed={qtyMode === mode}
                onClick={() => setQtyMode(mode)}
                style={{
                  ...(qtyMode === mode ? activeTabBtn : tabBtn),
                  padding: "3px 7px", fontSize: 9.5,
                }}
                title={`Set transfer quantity to ${mode === "all" ? "All" : mode}`}
              >
                {mode === "all" ? t("All") : `${mode}×`}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              setState(s => {
                let moved = 0;
                for (const slot of [...s.player.inventory]) {
                  if (slot && !(slot as any).affix) {
                    const before = s.player.bank[slot.itemId] ?? 0;
                    depositToBank(s, slot.itemId, slot.amount);
                    if ((s.player.bank[slot.itemId] ?? 0) > before) moved++;
                  }
                }
                if (moved > 0) {
                  addChat(s, `🏦 Deposited ${moved} plain stack(s) from your pack.`, "#63C7B2");
                } else {
                  addChat(s, "No plain pack items available to deposit.", "#FF9800");
                }
              });
              forceUpdate();
            }}
            style={{
              ...buyBtn,
              padding: "4px 8px", fontSize: 9.5,
              background: "linear-gradient(180deg, #304A3D 0%, #203128 100%)",
              border: "1px solid #A19989",
            }}
            title="Deposit all non-affixed items in pack"
          >
            📥 {t("Deposit Pack")}
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, padding: 4, flex: 1, minHeight: 0, maxHeight: "min(58vh, 260px)" }}>
          <div style={{ flex: 1, ...listStyle }}>
            <div style={{ color: "#888", fontSize: 10, padding: 4 }}>{t("Inventory")}</div>
            {invEntries.length === 0 && <div style={{ color: "#666", fontSize: 10, padding: 4 }}>{q ? t("No match") : t("Empty")}</div>}
            {invEntries.map(({ slot, idx }) => slot && (
              <div key={idx} onClick={() => setSelected(slot.itemId)} style={{
                ...listItemStyle,
                background: selected === slot.itemId ? "#263B30" : "transparent",
                cursor: "pointer",
              }}>
                <span style={{ fontSize: 14 }}>{getItem(slot.itemId).iconEmoji}</span>
                <span style={{ color: "#FFF", fontSize: 10, flex: 1 }}>{getItem(slot.itemId).name}</span>
                <span style={{ color: "#aaa", fontSize: 10 }}>{slot.amount}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const amt = qtyMode === "all" ? slot.amount : Math.min(slot.amount, qtyMode);
                    setState(s => { depositToBank(s, slot.itemId, amt); });
                    forceUpdate();
                  }}
                  style={buyBtn}
                >→</button>
              </div>
            ))}
          </div>
          <div style={{ flex: 1, ...listStyle }}>
            <div style={{ color: "#888", fontSize: 10, padding: 4 }}>{t("Bank")}</div>
            {bankEntries.length === 0 && <div style={{ color: "#666", fontSize: 10, padding: 4 }}>{q ? t("No match") : t("Empty")}</div>}
            {bankEntries.map(([itemId, qty]) => {
              const amt = qtyMode === "all" ? qty : Math.min(qty, qtyMode);
              return (
                <div key={itemId} style={listItemStyle}>
                  <span style={{ fontSize: 14 }}>{getItem(itemId).iconEmoji}</span>
                  <span style={{ color: "#FFF", fontSize: 10, flex: 1 }}>{getItem(itemId).name}</span>
                  <span style={{ color: "#aaa", fontSize: 10 }}>{qty}</span>
                  <button
                    onClick={() => { setState(s => { withdrawFromBank(s, itemId, amt); }); forceUpdate(); }}
                    style={buyBtn}
                  >←</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const HerbalismDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [tab, setTab] = useState<"potions" | "clean">("potions");
  const player = state.player;
  const herbLvl = getSkillLevel(player, "herblore"); // skill id is herblore; "herbalism" always read level 1

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Herbalism Laboratory" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 380px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#63C7B2", fontWeight: "bold", fontSize: 12 }}>{t("🧪 Herbalism Laboratory")}</span>
          <span style={{ color: "#E8C47A", fontSize: 10, marginLeft: 8 }}>Lvl: {herbLvl}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ display: "flex", gap: 4, padding: 4 }}>
          <button aria-pressed={tab === "potions"} onClick={() => setTab("potions")} style={tab === "potions" ? activeTabBtn : tabBtn}>{t("Brew Potions ⚗️")}</button>
          <button aria-pressed={tab === "clean"} onClick={() => setTab("clean")} style={tab === "clean" ? activeTabBtn : tabBtn}>{t("Clean Herbs 🌿")}</button>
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
                      <span style={{ color: herbLvl >= recipe.levelReq ? "#8FBC6A" : "#FF4444", fontSize: 9 }}>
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
                      background: canBrew ? "linear-gradient(180deg, #6FAE5E 0%, #007E33 100%)" : "#22342B",
                      borderColor: canBrew ? "#8FBC6A" : "#555",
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
      <div key={quest.id} style={{ ...cardStyle, border: "1px solid #7D9684", marginTop: 8 }}>
        <div style={{ color: "#E0A458", fontSize: 12, fontWeight: "bold" }}>
          {quest.main ? "⭐" : "📜"} {quest.title}
          <span style={{ color: "#AAA", fontSize: 9, fontWeight: "normal" }}> · {t("Act")} {quest.act}{quest.main ? ` · ${t("Main story")}` : ` · ${t("Side quest")}`}</span>
        </div>
        {mode === "available" && quest.intro.map((line, i) => (
          <p key={i} style={{ color: "#FFF", fontSize: 11, margin: "6px 0", lineHeight: 1.4 }}>{line}</p>
        ))}
        <div style={{ color: "#E0A458", fontSize: 10, margin: "6px 0 0" }}>🎁 {t("Rewards")}: {rewardLine(quest)}</div>
        {mode === "ready" && questCompleteLines(state, quest).map((line, i) => (
          <p key={i} style={{ color: "#E0D7FF", fontSize: 11, margin: "6px 0", lineHeight: 1.4 }}>{line}</p>
        ))}
        {mode !== "available" && (
          <div style={{ margin: "6px 0" }}>
            {objectiveRows(state, quest).map((o, i) => (
              <div key={i} style={{ color: o.done ? "#8FBC6A" : o.isNext ? "#FFF" : "#DDD", fontSize: 10.5, lineHeight: 1.5, fontWeight: o.isNext ? "bold" : "normal" }}>
                {o.done ? "✅" : o.isNext ? "▶" : "⬜"} {o.isNext ? "Next: " : ""}{o.objective.text}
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
                <span style={{ display: "block", color: "#E1BEE7", fontSize: 9.5, fontWeight: "normal", marginTop: 2 }}>{choiceConsequence(opt)}</span>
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
          <p style={{ color: "#E0A458", fontSize: 10.5, margin: "6px 0 0" }}>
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
      <div role="dialog" aria-modal="true" aria-label="Bounty Board" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 420px)" }}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>{t("🏹 Bounty Board")}</h2>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ ...listStyle, maxHeight: "70vh", padding: 8 }}>
          {vm.bounties.map(({ bounty, status, progress, needed }) => (
            <div key={bounty.id} style={cardStyle}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CreatureSprite
                  creatureId={bounty.targetId}
                  fallback={bounty.targetId.includes("skeleton") ? "💀" : bounty.targetId.includes("bat") ? "🦇" : bounty.targetId.includes("grimjaw") ? "👹" : "🐾"}
                  size={40}
                  style={{ padding: 3, borderRadius: 4, background: "rgba(0,0,0,.28)", border: "1px solid rgba(190,151,82,.45)" }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                    <span style={{ color: status === "claimed" ? "#9E9E9E" : "#FFF", fontSize: 11.5, fontWeight: "bold", lineHeight: 1.3 }}>{bounty.title}</span>
                    <span style={statusPill(status === "claimed" ? "#4CAF50" : status === "ready" ? "#8FBC6A" : status === "active" ? "#FF9800" : "#63C7B2")}>
                      {status === "claimed" ? t("Claimed") : status === "ready" ? t("Ready") : status === "active" ? t("In Progress") : t("Open")}
                    </span>
                  </div>
                  <div style={{ color: "#E0A458", fontSize: 10.5, marginTop: 3 }}>🪙 {bounty.rewardCoins ?? ""} coins</div>
                </div>
              </div>
              <div style={{ color: "#AAA", fontSize: 10, margin: "4px 0", lineHeight: 1.4 }}>{bounty.description}</div>
              <div style={{ color: "#63C7B2", fontSize: 10 }}>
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

export const QuestJournalDialog: React.FC<DialogProps & { initialTab?: "quests" | "codex" | "deepening" | "ledgers" | "hearth" | "works" }> = ({ state, setState, forceUpdate, onClose, initialTab }) => {
  const [tab, setTab] = useState<"quests" | "codex" | "factions" | "titles" | "deepening" | "ledgers" | "hearth" | "works">(initialTab ?? "quests");
  const vm = journalViewModel(state);
  const act = (fn: (s: GameState) => void) => { setState(fn); forceUpdate(); };
  const statusColor = (st: string) =>
    st === "done" ? "#4CAF50" : st === "ready" ? "#8FBC6A" : st === "active" ? "#FF9800" : st === "available" ? "#63C7B2" : "#666";
  const statusLabel = (st: string) =>
    st === "done" ? t("Completed") : st === "ready" ? t("Ready to complete") : st === "active" ? t("In Progress") : st === "available" ? t("Available") : t("Locked");

  const questRow = (row: (typeof vm.main)[number]) => (
    <div key={row.quest.id} style={{ ...cardStyle, opacity: row.status === "locked" ? 0.55 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
        <span style={{ color: row.status === "done" ? "#9E9E9E" : "#FFF", fontSize: 11.5, fontWeight: "bold", lineHeight: 1.3 }}>{row.quest.main ? "⭐" : "📜"} {row.quest.title}</span>
        <span style={statusPill(statusColor(row.status))}>{statusLabel(row.status)}</span>
      </div>
      <div style={{ color: "#AAA", fontSize: 10, margin: "4px 0", lineHeight: 1.4 }}>{row.quest.summary}</div>
      {row.lockedByTitle && (
        <div style={{ color: "#E0A458", fontSize: 10, margin: "2px 0" }}>🔒 Complete “{row.lockedByTitle}” first to unlock this quest.</div>
      )}
      {row.startHint && (
        <div style={{ color: "#63C7B2", fontSize: 10, margin: "2px 0" }}>🧭 {row.startHint}</div>
      )}
      {row.nextStep && (
        <div style={{ color: "#ECD3A0", fontSize: 10, margin: "2px 0", fontWeight: "bold" }}>▶ Next: {row.nextStep}</div>
      )}
      {row.branchNote && (
        <div style={{ color: "#CE93D8", fontSize: 10, margin: "2px 0", lineHeight: 1.4 }}>{row.branchNote}</div>
      )}
      {(row.status === "active" || row.status === "ready") && row.objectives.map((o, i) => (
        <div key={i} style={{ color: o.done ? "#8FBC6A" : o.isNext ? "#FFF" : "#DDD", fontSize: 10, lineHeight: 1.5, fontWeight: o.isNext ? "bold" : "normal" }}>
          {o.done ? "✅" : o.isNext ? "▶" : "⬜"} {o.objective.text}
          {o.needed > 1 && o.objective.kind !== "skill" ? ` (${o.current}/${o.needed})` : ""}
          {!o.done && o.objective.hint ? <span style={{ color: "#888" }}> — {o.objective.hint}</span> : null}
        </div>
      ))}
      {row.objectives.filter(o => o.objective.kind === "boss").map((o, i) => {
        const rec = bossRecommendation(o.objective.targetId ?? o.objective.target ?? "");
        return rec ? (
          <div key={i} style={{ color: "#E0A458", fontSize: 9.5, marginTop: 2 }}>
            🐲 {rec.name} (Combat {rec.recommendedCombatLevel}+): {rec.tips}
          </div>
        ) : null;
      })}
      <div style={{ color: "#E0A458", fontSize: 9.5, marginTop: 4 }}>🎁 {row.rewards}</div>
      {(row.status === "active" || row.status === "ready") && (
        <button
          style={{ ...tabBtn, marginTop: 6, color: row.tracked ? "#8FBC6A" : "#E0A458", padding: "5px 10px", fontSize: 10 }}
          onClick={() => act(s => { trackQuest(s, row.tracked ? null : row.quest.id); })}>
          {row.tracked ? `🧭 ${t("Tracked on screen")}` : `🧭 ${t("Track on screen")}`}
        </button>
      )}
    </div>
  );

  const acts = [...new Set(vm.main.map(r => String(r.quest.act)))];
  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Quest Journal" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 440px)" }}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>
            📜 {t("Quest Journal")} <span style={{ color: "#8FBC6A", fontSize: 10 }}>⭐ {state.player.questPoints ?? 0} {t("Oath Points")}</span>
            {vm.guild.current && <span style={{ color: "#E040FB", fontSize: 10 }}> · {rankName(vm.guild.current)}</span>}
          </h2>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ display: "flex", gap: 4, padding: 6, flexWrap: "wrap" }}>
          {(["quests", "codex", "deepening", "ledgers", "hearth", "works", "factions", "titles"] as const).map(tabKey => (
            <button key={tabKey} aria-pressed={tab === tabKey} onClick={() => setTab(tabKey)} title={tabKey === "quests" ? t("Every quest, and what to do next") : tabKey === "codex" ? t("Bosses you have defeated, their lore and tactics") : tabKey === "deepening" ? t("Expedition keys, boss remnants and your oath") : tabKey === "ledgers" ? t("Region diaries: tasks, tiers and printed perks") : tabKey === "hearth" ? t("Cottage museum, town memory, Realm Dimming and Gloom Sight") : tabKey === "works" ? t("Crafting Ledger: recipes, ingredients and where they come from") : tabKey === "factions" ? t("How each faction feels about you") : t("Titles you can wear")} style={{ ...(tab === tabKey ? activeTabBtn : tabBtn), padding: "6px 10px", fontSize: 11, textTransform: "capitalize" }}>
              {tabKey === "quests" ? t("📜 Quests") : tabKey === "codex" ? t("🏆 Boss Codex") : tabKey === "deepening" ? t("🗝️ Deepening") : tabKey === "ledgers" ? t("📒 Ledgers") : tabKey === "hearth" ? t("🏠 Hearth") : tabKey === "works" ? t("⚒️ Works") : tabKey === "factions" ? t("🤝 Factions") : t("👑 Titles")}
            </button>
          ))}
        </div>
        <div style={{ ...listStyle, maxHeight: "68vh", padding: 8 }}>
          {tab === "quests" && (
            <>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>
                {t("This journal is the full quest list. Out in the world, the gold objective bar at the top of the screen always shows your next step — tap “Track on screen” on a quest to pin it there.")}
              </div>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>{t("⭐ Main Story")}</div>
              {acts.map(actNo => (
                <div key={actNo}>
                  <div style={{ color: "#63C7B2", fontSize: 10, fontWeight: "bold", margin: "6px 0 4px" }}>{t("Act")} {actNo}</div>
                  {vm.main.filter(r => String(r.quest.act) === actNo).map(questRow)}
                </div>
              ))}
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>{t("📜 Side Quests")}</div>
              {vm.side.map(questRow)}
              {storyComplete(state.player) && (
                <>
                  <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>🏛️ {t("Oaths Beyond the Story")}</div>
                  {endgameGoalsFor(state.player).map(({ goal, progress, done }) => (
                    <div key={goal.id} style={{ ...cardStyle, opacity: done ? 0.6 : 1 }}>
                      <div style={{ color: done ? "#8FBC6A" : "#FFF", fontSize: 10.5, fontWeight: "bold" }}>{done ? "✅" : "🎯"} {goal.title}</div>
                      <div style={{ color: "#AAA", fontSize: 9.5, marginTop: 2 }}>{goal.description}</div>
                      <div style={{ color: "#63C7B2", fontSize: 9.5, marginTop: 3 }}>{t("Progress:")} {progress}/{goal.target} {goal.unit}</div>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
          {tab === "codex" && (
            <>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>
                🏆 {t("Boss Codex")} <span style={{ color: "#8FBC6A", fontSize: 10 }}>{(state.player.defeatedBosses ?? []).length}/{BOSS_CODEX.length} {t("defeated")}</span>
              </div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>
                {t("The catalogued bosses of Eldmere. Defeat one to unlock its lore, its tactic, and a trophy for your Hero's Cottage. Arena bosses like Magmaw are fought in the Ember Caves and are not catalogued here. (Rare drops live in the Treasure Album — the 📖 Album button.)")}
              </div>
              {[...BOSS_CODEX].sort((a,b)=>a.combatLevel-b.combatLevel).map(boss => {
                const defeated = (state.player.defeatedBosses ?? []).includes(boss.id);
                const displayed = state.player.displayedTrophy === boss.id;
                return (
                  <div key={boss.id} style={{ background: "#0E1612", border: `1px solid ${displayed ? "#B98A4E" : "#263B30"}`, borderRadius: 6, padding: 8, marginBottom: 6, opacity: defeated ? 1 : 0.65 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                      <CreatureSprite creatureId={boss.id} size={44}
                        style={{ padding: 3, borderRadius: 4, background: "rgba(0,0,0,.28)", border: "1px solid rgba(190,151,82,.45)", filter: defeated ? undefined : "grayscale(1) brightness(0.35)" }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ color: defeated ? "#FFF" : "#888", fontSize: 11, fontWeight: "bold", lineHeight: 1.3 }}>
                          {defeated ? boss.name : `🔒 ${t("Undiscovered boss")}`}
                          <span style={{ color: "#888", fontSize: 9, fontWeight: "normal" }}> · {t("Combat")} {boss.combatLevel}</span>
                          {displayed && <span style={{ color: "#E0A458", fontSize: 9 }}> · 🏆 {t("On display")}</span>}
                        </div>
                        <div style={{ color: "#63C7B2", fontSize: 9.5, marginTop: 2 }}>🧭 {boss.haunt}</div>
                        {defeated ? (
                          <>
                            <div style={{ color: "#CCC", fontSize: 10, marginTop: 4, lineHeight: 1.5 }}>{boss.lore}</div>
                            <div style={{ color: "#E0A458", fontSize: 9.5, marginTop: 3, lineHeight: 1.45 }}>⚔️ {boss.tactic}{(() => { const art = sigilArtForBoss(boss.id); return art ? ` ✨ ${t("First defeat teaches the Sigil Art (weapon skill)")}: ${art.emoji} ${art.name}.` : ""; })()}</div>
                            <button style={{ ...tabBtn, marginTop: 6, padding: "5px 10px", fontSize: 10, color: displayed ? "#8FBC6A" : "#E0A458" }}
                              onClick={() => act(st => { setDisplayedTrophy(st, displayed ? null : boss.id); })}>
                              {displayed ? `🏆 ${t("Displayed in cottage — tap to clear")}` : `🏆 ${t("Display")} ${boss.trophyName} ${t("in cottage")}`}
                            </button>
                          </>
                        ) : (
                          <div style={{ color: "#888", fontSize: 9.5, marginTop: 3 }}>{t("Defeat this boss to unlock its lore, tactic and cottage trophy.")}</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <SigilArtList state={state} canSlot={false}
                disabledReason={t("Read-only here — slot Sigil Arts (weapon skills) at a lit shrine or while standing in your cottage.")} />
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>📖 {t("Lore Codex")}</div>
              <div style={{ color: "#FFD98A", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>🏮 {vm.lantern}</div>
              <div style={{ color: "#CE93D8", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>{vm.sideways}</div>
              <div style={{ color: "#D1C4E9", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>🕯️ {vm.wisps}</div>
            </>
          )}
          {tab === "codex" && vm.codex.map(({ entry, unlocked }) => (
            <div key={entry.id} style={{ background: "#0E1612", border: "1px solid #263B30", borderRadius: 6, padding: 8, marginBottom: 6, opacity: unlocked ? 1 : 0.55 }}>
              <div style={{ color: unlocked ? "#FFF" : "#888", fontSize: 11, fontWeight: "bold" }}>
                {unlocked ? "📖" : "🔒"} {unlocked ? entry.title : t("Undiscovered")}
                <span style={{ color: "#888", fontSize: 9, fontWeight: "normal" }}> · {entry.category}</span>
              </div>
              {unlocked && <div style={{ color: "#CCC", fontSize: 10.5, marginTop: 4, lineHeight: 1.5 }}>{entry.body}</div>}
            </div>
          ))}
                    {tab === "deepening" && (() => {
            const d = state.player.deepening ?? defaultDeepening();
            const oath = state.player.oathModes ?? defaultOathModes();
            const gate = canEnterSecondOath(oath, storyComplete(state.player));
            return (<>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>🗝️ {t("The Deepening")}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, whiteSpace: "pre-line", marginBottom: 7 }}>{DEEPENING_RULES_TEXT}</div>
              {deepeningSummaryLines(d).map((l, i) => <div key={i} style={{ color: "#ECD3A0", fontSize: 10, lineHeight: 1.5 }}>{l}</div>)}
              {d.activeRun && <button style={{ ...tabBtn, minHeight: 44, marginTop: 6 }} onClick={() => act(s => { abandonRun(s); })}>🗝️ {t("Abandon run (key unchanged)")}</button>}
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>🪨 {t("Boss Remnants")} ({d.remnantsOwned.length}/26 · {t("attuned")} {d.remnantsAttuned.length}/3)</div>
              {d.pendingRemnantChoices.map(bossId => (
                <div key={bossId} style={cardStyle}>
                  {remnantChoiceLines(bossId).map((l, i) => <div key={i} style={{ color: "#DDD", fontSize: 10, lineHeight: 1.5 }}>{l}</div>)}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                    {remnantsForBoss(bossId).map(r => (
                      <button key={r.id} style={{ ...tabBtn, minHeight: 44, flex: 1 }} onClick={() => act(s => { chooseBossRemnant(s, bossId, r.id); })}>🪨 {r.name}</button>
                    ))}
                  </div>
                </div>
              ))}
              {d.remnantsOwned.map(id => { const r = remnantById(id); if (!r) return null; const on = d.remnantsAttuned.includes(id); return (
                <div key={id} style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "#DDD", fontSize: 10, lineHeight: 1.45 }}>🪨 <b>{r.name}</b> — {r.printed}</span>
                  <button style={{ ...tabBtn, minHeight: 44, color: on ? "#8FBC6A" : "#E0A458" }} onClick={() => act(s => { setRemnantAttuned(s, id, !on); })}>{on ? t("Attuned ✓") : t("Attune")}</button>
                </div>); })}
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>🏮 {t("Your Oath")}</div>
              <div style={{ color: "#ECD3A0", fontSize: 10.5, lineHeight: 1.5 }}>{oathSummary(oath)}</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", margin: "6px 0" }}>
                {badgeView(oath).map(b => <span key={b.id} title={`${b.name} — ${b.description}`} style={{ ...statusPill(b.earned ? "#4CAF50" : "#555"), opacity: b.earned ? 1 : 0.55 }}>{b.emoji} {b.name}</span>)}
              </div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, whiteSpace: "pre-line" }}>{SECOND_OATH_RULES_TEXT}</div>
              {gate.ok ? (
                <button style={{ ...tabBtn, minHeight: 44, marginTop: 8, color: "#FFD700" }} onClick={() => { if (window.confirm(t("Swear the Second Oath? Story resets, you keep hero/skills/gear/collections, creatures grow stronger. Your pre-oath hero is kept as the restore backup (export first for a permanent copy)."))) act(s => { const r = swearSecondOath(s); if (!r.ok) window.alert(r.message); }); }}>🏮 {t("Swear the Second Oath")}</button>
              ) : <div style={{ color: "#888", fontSize: 9.5, marginTop: 6 }}>🔒 {(gate as any).message}</div>}
            </>);
          })()}
          {tab === "ledgers" && (() => {
            const vmL = ledgerViewModel(ledgerSnapshot(state) as any, state.player.ledgers ?? defaultLedgerState());
            return (<>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>📒 {t("Lantern Ledgers")} <span style={{ color: "#8FBC6A", fontSize: 10 }}>{vmL.tasksDone}/{vmL.tasksTotal}</span></div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, marginBottom: 7 }}>{vmL.rules}</div>
              {vmL.regions.map(region => (
                <div key={region.region.id} style={cardStyle}>
                  <div style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>{region.region.emoji} {region.region.name} <span style={{ color: "#8FBC6A", fontSize: 9.5 }}>{region.doneCount}/{region.totalCount}</span>{region.here ? <span style={{ color: "#FFD700", fontSize: 9.5 }}> 📍 {t("You are here")}</span> : null}</div>
                  <div style={{ color: "#888", fontSize: 9 }}>{region.region.zoneNames.join(" · ")}</div>
                  <div style={{ color: "#AAA", fontSize: 9.5, margin: "2px 0 4px" }}>{region.region.blurb}</div>
                  {region.tiers.map(tier => (
                    <div key={tier.tier} style={{ marginTop: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <span style={{ color: "#ECD3A0", fontSize: 10, fontWeight: "bold" }}>{tier.label} · {tier.doneCount}/{tier.totalCount}</span>
                        <span style={statusPill(tier.claimed ? "#4CAF50" : tier.claimable ? "#FFD700" : "#FF9800")}>{tier.claimed ? t("Claimed") : tier.claimable ? t("Ready to claim") : t("In Progress")}</span>
                      </div>
                      {tier.tasks.map(({ task, done, current, target }) => (
                        <div key={task.id} style={{ color: done ? "#8FBC6A" : "#DDD", fontSize: 9.5, lineHeight: 1.45 }}>
                          {done ? "✅" : "⬜"} {task.text}{target > 1 ? ` (${current}/${target})` : ""}
                          {!done && <span style={{ color: "#888" }}> — 🧭 {task.where}</span>}
                        </div>
                      ))}
                      <div style={{ color: "#E0A458", fontSize: 9.5, marginTop: 2 }}>🎁 {tier.perkText}</div>
                      {tier.claimable && <button style={{ ...tabBtn, minHeight: 44, marginTop: 4 }} onClick={() => act(s => { claimLedgerPerk(s, region.region.id, tier.tier); })}>📒 {t("Claim")} {tier.label} {t("perk")}</button>}
                    </div>
                  ))}
                </div>
              ))}
            </>);
          })()}
{tab === "hearth" && (() => {
            const hv = hearthView(state.player.hearth ?? defaultHearthState(), state.player as any);
            const dim = state.player.dimming ?? defaultDimmingState();
            const dv = dimmingViewModel(dim, state.player as any);
            return (<>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>🏠 {t("Hearth & Dimming")}</div>
              <div style={{ color: "#ECD3A0", fontSize: 10, lineHeight: 1.5 }}>{hv.summary}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, margin: "4px 0" }}>{hv.rules} {hv.cottageLine}</div>
              {hv.plaque.map((l,i)=><div key={i} style={{color:"#FFD98A",fontSize:10}}>🪧 {l}</div>)}
              {(() => {
                const inCottage = state.zoneId === "hero_cottage" && !state.player.sideways?.inGloom;
                const cost = hv.comfort.level.restCostCoins;
                return (<>
                  <button style={{ ...tabBtn, minHeight: 44, margin: "6px 0", width: "100%", color: "#FFD98A" }}
                    aria-label={cost === null
                      ? "Hearth rest locked: show 1 museum piece to unlock it"
                      : `Hearth rest at your cottage: restore HP, Oath Radiance and run energy to full${hv.comfort.level.flaskRefill ? " and refill your Oath Flask" : ""}, ${cost === 0 ? "free" : `${cost} coins`}`}
                    onClick={() => act(s => { restAtHearth(s); })}>
                    🛏️ {t("Hearth rest")} — {cost === null
                      ? t("show 1 museum piece to unlock")
                      : cost === 0 ? t("free") : `${cost} ${t("coins")}`}
                    {hv.comfort.level.flaskRefill ? ` · ${t("refills Oath Flask")}` : ""}
                  </button>
                  <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45 }}>
                    {inCottage
                      ? t("You are in your cottage: rest and museum arranging work here.")
                      : t("Hearth rest and museum arranging happen while standing in your Hero's Cottage (waking world).")}
                  </div>
                  <button style={{ ...tabBtn, minHeight: 44, margin: "6px 0" }} onClick={() => act(s => { autoFillCottageMuseum(s); })}>🏠 {t("Fill empty museum slots")}</button>
                  {hv.slots.map(slot => {
                    const eligible = displayableIds(state.player as any, slot.kind);
                    return (
                      <div key={slot.kind + slot.index} style={cardStyle}>
                        <b style={{ color: "#FFF", fontSize: 10 }}>{slot.label}: {slot.name}</b>
                        <div style={{ color: "#AAA", fontSize: 9.5 }}>{slot.detail} · {slot.eligibleCount} {t("earned")}</div>
                        <select
                          aria-label={`${slot.label}: choose a piece to display`}
                          disabled={!inCottage}
                          value={slot.id ?? ""}
                          onChange={e => act(s => { setCottageDisplay(s, slot.kind, slot.index, e.target.value === "" ? null : e.target.value); })}
                          style={{ marginTop: 4, minHeight: 44, width: "100%", background: "#0B120F", color: "#FFE9BC", border: "1px solid #8A6A34", borderRadius: 4, fontSize: 10 }}>
                          <option value="">{t("Empty")}</option>
                          {eligible.map(id => (
                            <option key={id} value={id}>{displayName(slot.kind, id) ?? id}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </>);
              })()}
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>🌗 {t("Realm Dimming")}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, whiteSpace: "pre-line" }}>{DIMMING_RULES_TEXT}</div>
              {dv.map((r)=><div key={r.region.id} style={cardStyle}><b style={{color:"#FFF",fontSize:10}}>{r.region.name}: {r.tier.label} ({r.meter})</b><div style={{color:"#AAA",fontSize:9.5}}>{r.effectsText} {r.howToBrighten}</div></div>)}
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "10px 0 6px" }}>👁️ {t("Gloom Sight")}: {dim.sight}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, whiteSpace: "pre-line" }}>{SIGHT_RULES_TEXT}</div>
              {SIGHT_UPGRADES.map(u=>{const owned=hasSightUpgrade(dim,u.id); return <div key={u.id} style={{...cardStyle,display:"flex",justifyContent:"space-between",gap:6,alignItems:"center"}}><span style={{color:"#DDD",fontSize:10}}>👁️ <b>{u.name}</b> ({u.cost}) — {u.text}</span><button disabled={owned} style={{...tabBtn,minHeight:44,color:owned?"#8FBC6A":"#E0A458"}} onClick={()=>act(s=>{spendGloomSight(s,u.id);})}>{owned?t("Owned ✓"):t("Spend")}</button></div>;})}
            </>);
          })()}
          {tab === "works" && (() => {
            const ledger = craftingLedgerViewModel(state);
            const drops = dropTables();
            return (<>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "2px 0 6px" }}>⚒️ {t("Crafting Ledger")}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 8px" }}>
                {t("Three loops: Forge (bars and weapons), Grove (logs, leather and cloth) and Hearth (food and potions). Owned counts include your pack and your bank. Locked recipes stay listed greyed with the level that opens them. Ingredient sources come from the real map, shops and drop tables.")}
              </div>
              <div role="navigation" aria-label={t("Jump to Crafting Ledger section")} style={{ position: "sticky", top: -8, zIndex: 2, display: "flex", gap: 4, flexWrap: "wrap", margin: "0 -8px 8px", padding: "4px 8px", background: PANEL_BACKGROUND, borderBottom: "1px solid #2E483B" }}>
                {([["works-loop-forge", "🔨 Forge"], ["works-loop-grove", "🌲 Grove"], ["works-loop-hearth", "🔥 Hearth"], ["works-offerings", "🕯️ Offerings"]] as const).map(([id, label]) => (
                  <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start" })} style={{ ...tabBtn, color: "#ECD3A0", fontWeight: "bold" }}>{t(label)}</button>
                ))}
              </div>
              {ledger.loops.map(loop => (
                <div key={loop.id} id={`works-loop-${loop.id}`} style={{ marginBottom: 10, scrollMarginTop: 54 }}>
                  <div style={{ color: "#FFF", fontSize: 12, fontWeight: "bold", margin: "6px 0 2px" }}>🔨 {loop.name}</div>
                  <div style={{ color: "#AAA", fontSize: 9.5, marginBottom: 4, lineHeight: 1.4 }}>{loop.blurb}</div>
                  {loop.skills.map(sk => (
                    <div key={sk.skillId} style={{ ...cardStyle, background: "#101A15" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "baseline" }}>
                        <span style={{ color: "#ECD3A0", fontSize: 10, fontWeight: "bold" }}>{sk.skillName} {sk.level}</span>
                        <span style={{ color: "#8FBC6A", fontSize: 9 }}>{sk.xpToNext === "MAX" ? t("Level 99 (max)") : `${sk.xpToNext.toLocaleString()} ${t("XP to next")}`}</span>
                      </div>
                      <div style={{ color: "#63C7B2", fontSize: 9.5, lineHeight: 1.4 }}>
                        {sk.nextUnlock ? `Next: ${sk.nextUnlock}` : t("Every recipe and node in this loop is open.")}
                      </div>
                      {sk.guide && <div style={{ color: "#9DB8A6", fontSize: 9, lineHeight: 1.4 }}>{sk.guide}</div>}
                    </div>
                  ))}
                  {loop.recipes.map(r => (
                    <div key={r.id} style={{ ...cardStyle, opacity: r.locked ? 0.55 : 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "baseline" }}>
                        <span style={{ color: r.locked ? "#AAA" : "#FFF", fontSize: 10.5, fontWeight: "bold" }}>{r.locked ? "🔒" : "⚒️"} {r.name}</span>
                        <span style={{ color: "#8FBC6A", fontSize: 9, whiteSpace: "nowrap" }}>{r.skillName} {r.reqLevel}</span>
                      </div>
                      <div style={{ color: "#ECD3A0", fontSize: 9.5, lineHeight: 1.45 }}>
                        {t("Makes")} {r.output.qty > 1 ? `${r.output.qty}× ` : ""}{r.output.name} · +{r.xp} {r.skillName} {t("XP")}{r.note ? ` · ${r.note}` : ""}
                      </div>
                      {r.inputs.map(i => (
                        <div key={i.itemId} style={{ color: i.short ? "#FF6B6B" : "#8FBC6A", fontSize: 9.5, lineHeight: 1.45 }}>
                          {i.short ? "✗" : "✓"} {i.qtyOwned}/{i.qtyNeeded} {i.name}
                          <span style={{ color: "#9DB8A6" }}> — {i.source}</span>
                        </div>
                      ))}
                      {r.quality && (
                        <div style={{ color: "#E0A458", fontSize: 9, lineHeight: 1.45 }}>
                          {t("Quality at your level:")} Plain {r.quality.plain}% · Fine {r.quality.fine}% · Masterwork {r.quality.masterwork}%
                        </div>
                      )}
                      {r.locked && (
                        <div style={{ color: "#E0A458", fontSize: 9, lineHeight: 1.45 }}>🔒 {t("Unlocks at")} {r.skillName} {r.reqLevel} ({t("you are at")} {r.currentLevel})</div>
                      )}
                      {!r.locked && SMITHING_RECIPES.some(x => x.id === r.id) && (
                        <button onClick={() => { craftSmithingRecipe(state, r.id); forceUpdate(); }} style={{ marginTop: 4, background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 10px", minHeight: 36, borderRadius: 3, cursor: "pointer" }}>⚒️ {t("Smith")}</button>
                      )}
                      {!r.locked && OFFERING_RECIPES.some(x => x.id === r.id) && (
                        <button onClick={() => { craftOffering(state, r.id); forceUpdate(); }} style={{ marginTop: 4, background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 10px", minHeight: 36, borderRadius: 3, cursor: "pointer" }}>🕯️ {t("Craft offering")}</button>
                      )}
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "12px 0 6px" }}>🎁 {t("Drop tables")}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>
                {t("Every monster and boss drop, printed with its true chance per kill. No pity counter exists in the game yet, so none is shown.")}
              </div>
              {drops.map(entry => (
                <div key={entry.npcId} style={cardStyle}>
                  <div style={{ color: "#FFF", fontSize: 10.5, fontWeight: "bold" }}>
                    {entry.isBoss ? "🐲" : "⚔️"} {entry.name}
                    <span style={{ color: "#888", fontSize: 9, fontWeight: "normal" }}> · {t("Combat")} {entry.combatLevel}</span>
                  </div>
                  {entry.alwaysDrops.length > 0 && (
                    <div style={{ color: "#8FBC6A", fontSize: 9.5, lineHeight: 1.45 }}>{t("Always")}: {entry.alwaysDrops.map(d => d.itemName).join(", ")}</div>
                  )}
                  {entry.rows.map((row, i) => (
                    <div key={`${row.itemId}_${i}`} style={{ color: row.isRare ? "#E0A458" : "#DDD", fontSize: 9.5, lineHeight: 1.45 }}>
                      {row.itemName} ×{row.qtyMin === row.qtyMax ? row.qtyMin : `${row.qtyMin}–${row.qtyMax}`} — {row.chancePct}%{row.isRare ? ` (${t("rare")})` : ""}
                    </div>
                  ))}
                  {entry.rows.length === 0 && (
                    <div style={{ color: "#888", fontSize: 9.5 }}>{t("No extra drops listed.")}</div>
                  )}
                </div>
              ))}
              <div id="works-offerings" style={{ scrollMarginTop: 54 }}>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold", margin: "12px 0 6px" }}>🕯️ {t("Offerings")}</div>
              <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, margin: "0 0 7px" }}>{OFFERING_RULES}</div>
              {OFFERINGS.map(def => {
                const check = canSummonCheck(state, def.id);
                return (
                  <div key={def.id} style={cardStyle}>
                    <div style={{ color: "#FFF", fontSize: 10.5, fontWeight: "bold" }}>🔥 {def.name}</div>
                    <div style={{ color: "#AAA", fontSize: 9.5, lineHeight: 1.45 }}>{def.blurb}</div>
                    <div style={{ color: "#ECD3A0", fontSize: 9.5, lineHeight: 1.45 }}>{offeringSummary(state)}</div>
                    <div style={{ color: check.ok ? "#8FBC6A" : "#E0A458", fontSize: 9.5, lineHeight: 1.45 }}>{check.reason}</div>
                    <button disabled={!check.ok} onClick={() => { useOfferingAtShrine(state, def.id); forceUpdate(); }} style={{ marginTop: 5, background: "#263B30", border: "1px solid #7D9684", color: check.ok ? "#E0A458" : "#666", fontSize: 10, fontWeight: "bold", padding: "5px 12px", minHeight: 36, borderRadius: 3, cursor: check.ok ? "pointer" : "not-allowed", opacity: check.ok ? 1 : 0.6 }}>🔥 {t("Call the Hearth Wisp")}</button>
                  </div>
                );
              })}
              </div>
            </>);
          })()}
          {tab === "factions" && (
            <>
              {/* The nine lanterns (Lane B): derived from hand-ins, so this
                  list, Brindle's lamps and the cottage pair always agree. */}
              <div style={{ background: "#0E1612", border: "1px solid #B98A4E", borderRadius: 6, padding: 8, marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>🕯️ {t("The Nine Lanterns")}</span>
                  <span style={{ color: "#FFD54F", fontSize: 10, whiteSpace: "nowrap" }}>
                    {vm.lanterns.litCount}/{vm.lanterns.total} {t("lit")}
                    {vm.lanterns.ninthFlame ? ` · ${flameLabel(vm.lanterns.ninthFlame)}` : ""}
                  </span>
                </div>
                <div style={{ color: "#AAA", fontSize: 9.5, marginTop: 3, lineHeight: 1.4 }}>{vm.lanternSummary}</div>
                <div style={{ marginTop: 5, display: "flex", flexDirection: "column", gap: 2 }}>
                  {vm.lanterns.lanterns.map(l => (
                    <div key={l.id} style={{ display: "flex", gap: 6, fontSize: 9.5, lineHeight: 1.35, color: l.lit ? "#ECD3A0" : "#777" }}>
                      <span aria-hidden>{l.lit ? "🕯️" : "🌑"}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>{l.name}</b> — {l.lit
                          ? `${t("lit")}${l.flame ? ` (${flameLabel(l.flame)})` : ""}, ${l.where}`
                          : `${t("dark")}; ${t("finish")} "${l.questTitle}"`}
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ color: "#63C7B2", fontSize: 9.5, marginTop: 5, lineHeight: 1.4 }}>{ARENA_LANTERN_RULE}</div>
              </div>
              {/* Lantern Shrines (shrines.ts): every shrine lit/unlit,
                  its lore, and the wake-after-death choice. */}
              <div style={{ background: "#0E1612", border: "1px solid #B98A4E", borderRadius: 6, padding: 8, marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>🏮 {t("Lantern Shrines")}</span>
                  <span style={{ color: "#FFD54F", fontSize: 10, whiteSpace: "nowrap" }}>
                    {vm.shrines.litCount}/{vm.shrines.total} {t("lit")}
                  </span>
                </div>
                <div style={{ color: "#AAA", fontSize: 9.5, marginTop: 3, lineHeight: 1.4 }}>{vm.shrines.summary}</div>
                <div style={{ color: "#9DB8A6", fontSize: 9.5, marginTop: 3, lineHeight: 1.4 }}>{SHRINE_RULES}</div>
                <div style={{ marginTop: 5, display: "flex", flexDirection: "column", gap: 4 }}>
                  {vm.shrines.list.map(({ shrine, lit, wake }) => (
                    <div key={shrine.id} style={{ display: "flex", gap: 6, alignItems: "flex-start", fontSize: 9.5, lineHeight: 1.35, color: lit ? "#ECD3A0" : "#777" }}>
                      <span aria-hidden>{lit ? "🏮" : "🌑"}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>{shrine.name}</b> — {shrine.zoneName}, {lit ? t("lit") : t("unlit")}
                        {wake ? ` · 🌅 ${t("you wake here")}` : ""}
                        <span style={{ display: "block", color: lit ? "#AAA" : "#666" }}>{shrine.lore}</span>
                      </span>
                      {lit && !wake && (
                        <button style={{ ...tabBtn, padding: "5px 10px", fontSize: 10, color: "#E0A458" }}
                          aria-label={`Wake at the ${shrine.name} after death`}
                          onClick={() => act(s => { setRespawnShrine(s, shrine.id); })}>
                          🌅 {t("Wake here")}
                        </button>
                      )}
                    </div>
                  ))}
                  <button style={{ ...tabBtn, padding: "5px 10px", fontSize: 10, color: vm.shrines.respawnShrine ? "#E0A458" : "#8FBC6A", alignSelf: "flex-start" }}
                    aria-pressed={!vm.shrines.respawnShrine}
                    aria-label="Wake in Brindle Plaza after death"
                    onClick={() => act(s => { setRespawnShrine(s, null); })}>
                    🌅 {vm.shrines.respawnShrine ? t("Wake in Brindle Plaza instead") : t("You wake in Brindle Plaza")}
                  </button>
                </div>
              </div>
              {vm.factions.map(({ faction, rep, tier, nextTier, nextAt, toNext, howToEarn }) => (
                <div key={faction.id} style={{ background: "#0E1612", border: "1px solid #263B30", borderRadius: 6, padding: 8, marginBottom: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                    <span style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>{faction.emoji ?? "🤝"} {faction.name}</span>
                    <span style={{ color: rep >= 0 ? "#8FBC6A" : "#FF4444", fontSize: 10, whiteSpace: "nowrap" }}>{tier} ({rep})</span>
                  </div>
                  {faction.description && <div style={{ color: "#AAA", fontSize: 10, marginTop: 4, lineHeight: 1.4 }}>{faction.description}</div>}
                  <div style={{ color: "#63C7B2", fontSize: 9.5, marginTop: 4, lineHeight: 1.4 }}>
                    {nextTier ? `Next: ${nextTier} at ${nextAt} (${toNext} to go). ` : "Highest standing reached. "}
                    {howToEarn}
                  </div>
                </div>
              ))}
              <div style={{ background: "#0E1612", border: "1px solid #263B30", borderRadius: 6, padding: 8 }}>
                <div style={{ color: "#FFF", fontSize: 11, fontWeight: "bold" }}>{t("⚔️ Adventurers' Guild Rank")}</div>
                <div style={{ color: "#AAA", fontSize: 10, marginTop: 4 }}>
                  {vm.guild.current ? `${rankName(vm.guild.current)} — ${state.player.questPoints ?? 0} Oath Points` : "Unranked"}
                  {vm.guild.next ? ` · ${t("Next")}: ${rankName(vm.guild.next)} at ${vm.guild.next.questPoints} Oath Points` : ` · ${t("Highest rank reached")}`}
                </div>
              </div>
            </>
          )}
          {tab === "titles" && (
            vm.titles.length === 0
              ? <div style={{ color: "#888", fontSize: 11 }}>{t("No titles yet. Complete story quests to earn them.")}</div>
              : vm.titles.map(title => (
                <div key={title} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#0E1612", border: "1px solid #263B30", borderRadius: 6, padding: 8, marginBottom: 6 }}>
                  <span style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold" }}>👑 {title}</span>
                  <button style={{ ...tabBtn, padding: "5px 10px", fontSize: 10, color: vm.activeTitle === title ? "#8FBC6A" : "#E0A458" }}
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

// Lantern Shrine dialog: relight / rest / travel / wake choice. Sized
// for the 844x390 landscape phone: header + one scrolling column,
// every action a 44px touch target with an accessible name.
export const ShrineDialog: React.FC<DialogProps & { entity: WorldEntity }> = ({ state, setState, forceUpdate, onClose, entity }) => {
  const shrine = shrineById(entity.id);
  if (!shrine) return null;
  const sideways = state.player.sideways;
  const lit = isShrineLit(sideways, shrine.id);
  const wakeHere = sideways?.respawnShrine === shrine.id;
  const lantern = state.player.lantern;
  const blocker = shrineBlocker(state);
  const restBlocker = shrineBlocker(state, true);
  const act = (fn: (s: GameState) => boolean, closeOnSuccess = false) => {
    let ok = false;
    setState(s => { ok = fn(s); });
    forceUpdate();
    if (ok && closeOnSuccess) onClose();
  };
  const actionBtn = (enabled: boolean): React.CSSProperties => ({
    ...buyBtn, width: "100%", minHeight: 44, textAlign: "left",
    opacity: enabled ? 1 : 0.55, cursor: enabled ? "pointer" : "not-allowed",
  });
  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label={`${shrine.name}, lantern shrine in ${shrine.zoneName}`} tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 440px)" }}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>
            {lit ? "🏮" : "🌑"} {shrine.name}
            <span style={{ color: lit ? "#FFD54F" : "#888", fontSize: 10 }}>
              {" "}· {lit ? t("lit") : t("unlit")} · {sideways?.shrinesLit.length ?? 0}/{LANTERN_SHRINES.length} {t("shrines lit")}
            </span>
          </h2>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ ...listStyle, maxHeight: "68vh", padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ color: "#ECD3A0", fontSize: 10.5, lineHeight: 1.45 }}>{shrine.lore}</div>
          <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45 }}>{SHRINE_RULES}</div>
          {blocker && (
            <div role="status" style={{ color: "#E0A458", fontSize: 10, lineHeight: 1.4 }}>⚠️ {t("Travel")}: {blocker}</div>
          )}
          {lit && sideways?.inGloom && !restBlocker && (
            <div role="status" style={{ color: "#8FBC6A", fontSize: 10, lineHeight: 1.4 }}>
              🏮 {t("Resting here steps you out of the Gloom and resets its pressure.")}
            </div>
          )}
          {lit && restBlocker && restBlocker !== blocker && (
            <div role="status" style={{ color: "#E0A458", fontSize: 10, lineHeight: 1.4 }}>⚠️ {t("Rest")}: {restBlocker}</div>
          )}
          {!lit && (
            <button
              style={actionBtn(!!lantern?.taught && !!lantern?.lit && !sideways?.inGloom)}
              aria-label={`Relight the ${shrine.name} with your oath lantern`}
              onClick={() => act(s => relightShrine(s, shrine.id))}>
              🏮 {t("Relight with your oath lantern")}
              {!lantern?.taught
                ? ` — ${t("speak to the Starter Isle Guide first")}`
                : !lantern?.lit
                  ? ` — ${t("your lantern is doused; relight it in the Oaths tab")}`
                  : ""}
            </button>
          )}
          {lit && (
            <>
              <button
                style={actionBtn(!restBlocker)}
                aria-label={`Rest at the ${shrine.name}: refill Hitpoints, Oath Radiance, Special Attack and Run Energy. Resting wakes the wilds: ordinary creatures return to their posts.`}
                onClick={() => act(s => restAtShrine(s, shrine.id), true)}>
                🛌 {t("Rest")} — {t("Hitpoints")} {Math.ceil(state.player.hp)}/{state.player.maxHp}
                {" · "}{t("Radiance")} {Math.ceil(state.player.prayer)}/{state.player.maxPrayer}
                {" · "}{t("Special")} {Math.floor(state.player.specEnergy)}%
                {" · "}{t("Run")} {Math.floor(state.player.runEnergy)}%
                <span style={{ display: "block", fontSize: 9, fontWeight: "normal" }}>
                  ⚠️ {t("Resting wakes the wilds: ordinary creatures return to their posts (bosses do not reset).")}
                </span>
              </button>
              <button
                style={actionBtn(true)}
                aria-pressed={wakeHere}
                aria-label={wakeHere
                  ? `Wake in Brindle Plaza after death instead of the ${shrine.name}`
                  : `Wake at the ${shrine.name} after death`}
                onClick={() => act(s => setRespawnShrine(s, wakeHere ? null : shrine.id))}>
                {wakeHere
                  ? `🌅 ${t("You wake here after death — tap to wake in Brindle Plaza instead")}`
                  : `🌅 ${t("Wake here after death")}`}
              </button>
              <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold" }}>
                🏮 {t("Travel to a lit shrine")}
              </div>
              {LANTERN_SHRINES.filter(other => other.id !== shrine.id).map(other => {
                const otherLit = isShrineLit(sideways, other.id);
                const warded = shrine.zoneId === "deep_emberwilds";
                const enabled = otherLit && !blocker && !warded;
                return (
                  <button
                    key={other.id}
                    style={actionBtn(enabled)}
                    aria-label={otherLit
                      ? `Travel to the ${other.name} in ${other.zoneName}`
                      : `The ${other.name} in ${other.zoneName} is unlit`}
                    onClick={() => act(s => travelToShrine(s, other.id), true)}>
                    {otherLit ? "🏮" : "🌑"} {other.name} — {other.zoneName}
                    {otherLit ? "" : ` (${t("unlit")})`}
                    {warded && otherLit ? ` (${t("Deep Emberwilds wards block travel out")})` : ""}
                  </button>
                );
              })}
              <SigilArtList state={state} act={act} canSlot={!blocker}
                where={{ shrineId: shrine.id }}
                disabledReason={blocker ?? undefined} />
            </>
          )}
          {!lit && (
            <SigilArtList state={state} canSlot={false}
              disabledReason={t("This shrine is unlit — relight it before slotting a Sigil Art (weapon skill).")} />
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
  const [openWorkshop, setOpenWorkshop] = useState(false);
  const [openTopic, setOpenTopic] = useState<number | null>(null);
  const isBanker = entity.type.includes("banker") || entity.type === "bank_booth";
  const isShopkeeper = entity.type.includes("shopkeeper") || entity.type === "npc_shopkeeper_weapons";
  const shopType = entity.type;
  const isTownGuard = entity.type === "npc_town_guard" || entity.id === "brindle_town_guard";

  // Talk hook: fires once when the dialog opens (before any shop/bank
  // routing, so talk objectives count for every NPC).
  const talkedRef = useRef(false);
  useEffect(() => {
    if (talkedRef.current || !entity.isNpc) return;
    talkedRef.current = true;
    setState(s => { storyOnTalk(s, entity.id, entity.type); });
    forceUpdate();
    playNpcVoice(entity.type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => stopNpcVoice(), []);

  if (entity.type === "poh_teleport_portal") {
    const bonuses = getCottageBonuses(state.player);
    return (
      <div style={overlayStyle}>
        <div role="dialog" aria-modal="true" aria-label="Cottage Nexus Portal" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 360px)" }}>
          <div style={dialogHeader}>
            <h2 style={dialogTitle}>{t("🌀 Cottage Nexus Portal")}</h2>
            <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
          </div>
          <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", flex: 1 }}>
            <div style={{ color: "#ECE0C8", fontSize: 10.5, lineHeight: 1.4 }}>
              Choose a destination anchored to your Hero&apos;s Cottage Portal Chamber:
            </div>
            <button
              onClick={() => {
                setState(s => {
                  changeZone(s, "brindle_mainland");
                  addChat(s, "🌀 Teleported to Brindle Mainland village.", "#8FBC6A");
                  s.skillingTargetId = null;
                });
                forceUpdate();
                onClose();
              }}
              style={{ ...buyBtn, padding: "8px 10px", textAlign: "center" }}
            >
              🏘️ {t("Teleport to Brindle Mainland")}
            </button>
            <button
              disabled={!bonuses.hasPortalVolcano}
              onClick={() => {
                setState(s => {
                  if (changeZone(s, "cindervale_isle")) {
                    addChat(s, "🌋 Stepped through the Volcano Portal to Cindervale Isle!", "#FF7043");
                  }
                  s.skillingTargetId = null;
                });
                forceUpdate();
                onClose();
              }}
              style={{
                ...buyBtn,
                padding: "8px 10px",
                textAlign: "center",
                background: bonuses.hasPortalVolcano
                  ? "linear-gradient(180deg, #E65100 0%, #BF360C 100%)"
                  : "#1A2821",
                border: bonuses.hasPortalVolcano ? "1px solid #E0B498" : "1px solid #2C4438",
                opacity: bonuses.hasPortalVolcano ? 1 : 0.6,
                cursor: bonuses.hasPortalVolcano ? "pointer" : "not-allowed",
              }}
            >
              🌋 {t("Teleport to Cindervale Volcano")}
            </button>
            <button
              onClick={() => setOpenWorkshop(true)}
              style={{ ...tabBtn, padding: "6px 10px", textAlign: "center", color: "#E0A458" }}
            >
              ⚒️ {t("Open Cottage Workshop")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (openWorkshop) {
    return <HouseBuilderDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => setOpenWorkshop(false)} initialTab="workshop" />;
  }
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
    lines.push("1. Buy a Seed Dibber from me; Seed Master Martin sells starter Moon Grass seeds (Farming 1).");
    lines.push("2. Click on the nearby Herb or Tree patch to plant your seeds.");
    lines.push("3. Watch your crops grow through their growth cycles, then harvest fresh herbs and logs!");
  }

  // (renamed for originality; see POLICY notes)
  else if (entity.type === "npc_slayer_master") {
    lines.push("🗡️ Beastwarden Vannor: 'Greetings warrior. I assign combat bounties to slay the realm's dangerous beasts!'");
    if (player.slayerTask) {
      lines.push(`🎯 ACTIVE BOUNTY: Slay ${player.slayerTask.countRemaining}/${player.slayerTask.totalCount} ${player.slayerTask.monsterName}!`);
      lines.push(`Reward: +${player.slayerTask.pointsReward} Slayer Points & +${formatXpGrant(xpGrantFor(player, player.slayerTask.xpReward))} Slayer XP.`);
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
        lines.push("🏮 Guide: 'First, your oath lantern. Lit, it lights the dark around you; the Oaths tab (🕯️) douses, relights and places lanterns. A placed lantern reveals paths the gloom hides — the dark grove north-west is good practice.'");
        lines.push("🏮 Guide: 'And mind the lantern shrines — 13 across Eldmere, the first by the altar north-east of here. Relight one with your lit lantern to rest there, travel shrine to shrine, and wake there after death instead of Brindle. The journal lists them all.'");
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
      lines.push("👨‍🍳 Head Cook: 'Ember loaves for the queue, and a lit hearth-lantern to eat by — that is the job.'");
      lines.push("🎯 Bring stone-milled flour, a warm roost egg and a pail of morning milk. The quest card below tracks each one.");
    }

    else if (entity.type === "npc_priest") {
      lines.push("👴 Father Joshua: 'Warden Sella still walks her watch. Reavers stole the oath medallion that would relieve her.'");
      lines.push("🎯 Take the Warden's Listening Charm, recover the medallion, then relieve her of the watch.");
    }

    else if (entity.type === "npc_ghost") {
      const wearing = player.equipment.AMULET === "ghostspeak_amulet";
      lines.push(wearing
        ? "👻 Sella, Unquiet Warden: 'You hear me, oathsworn. Bring back the medallion the reavers stole, and my watch can end.'"
        : "👻 Sella, Unquiet Warden: '...the watch... the medallion...' (Her oath-words are too faint to follow without the Warden's Listening Charm.)");
    }

    else if (entity.type === "npc_shopkeeper_weapons") {
      lines.push("⚔️ Guildmaster Brian: 'Steel and oath, squire. Take a contract from the board below.'");
    }

    else if (isTownGuard) {
      lines.push("💂 Town Guard: 'Keep your blade sheathed in Brindle, traveller. The bounty board is mine to mind — honest coin for dishonest creatures.'");
      if (!isQuestDone(state.player, "side_the_toll_takers_bell")
          && isQuestDone(state.player, "act1_the_unlit_hearth")) {
        lines.push("🎯 Snagtooth's toll gang is on my south road. The quest card below is the job — and mind the red tiles when he winds up.");
      }
      lines.push("🛏️ The inn across the plaza will rest you properly, if the road has worn you down.");
    }

    else {
      const dialogue = npcDialogueLines(entity.id, entity.type);
      if (dialogue.length > 0) {
        lines.push(...dialogue);
      } else if (entity.chatterLines.length > 0) {
        const seed = Math.floor(Date.now() / 86_400_000);
        lines.push(entity.chatterLines[seed % entity.chatterLines.length]);
      } else {
        lines.push(entity.examineText);
      }
    }
  }

  // Town life: what this person is doing at this hour, and a line that
  // knows the phase and how far the hero has come. Added under the
  // quest/shop dialogue, never instead of it.
  const townCtx = townLineContext(state);
  // B1: deed-tier greeting (hearth.ts) had zero callers — the town now
  // actually greets you by your deeds, ahead of the idle line.
  const greetingLine = hearthGreeting(entity.type, state.player as any).line;
  if (greetingLine && !lines.some(l => l.includes(greetingLine))) lines.push(greetingLine);
  const idleLine = townIdleLine(entity.type, townCtx);
  if (idleLine && !lines.some(l => l.includes(idleLine))) lines.push(idleLine);
  const scheduleLine = townScheduleLine(entity.type, townCtx.phase);
  if (scheduleLine) lines.push(scheduleLine);
  const errandView = townErrandView(state, entity.type);

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label={entity.name} tabIndex={-1} autoFocus style={dialogStyle}>
        <div style={dialogHeader}>
          <span style={{ fontSize: 18 }}>{entity.emoji}</span>
          <span style={{ color: "#E0A458", fontWeight: "bold", flex: 1, marginLeft: 6 }}>{entity.name}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        {/* Quest/shop actions first, flavour and chat topics after:
            on a phone the accept/trade button must be in the first
            screenful, not below three chat topics with no scroll cue. */}
        <div style={{ padding: 12, overflowY: "auto", display: "flex", flexDirection: "column" }}>
          <div style={{ order: 3 }}>
          {lines.map((line, i) => (
            <p key={i} style={{ color: line.startsWith("🎯") ? "#63C7B2" : line.startsWith("🏆") ? "#7FB45E" : "#FFF", fontSize: 11, marginBottom: 8, lineHeight: 1.4 }}>
              {line}
            </p>
          ))}
          </div>

          <div style={{ order: 4 }}>
          {npcDialogueTopics(entity.id, entity.type, townCtx).map((topic, i) => (
            <div key={i} style={{ marginTop: 4 }}>
              <button
                onClick={() => setOpenTopic(openTopic === i ? null : i)}
                style={{ ...tabBtn, width: "100%", textAlign: "left", padding: "6px 8px", fontSize: 11, color: "#63C7B2" }}>
                💬 {topic.label}
              </button>
              {openTopic === i && topic.lines.map((line, j) => (
                <p key={j} style={{ color: "#E0D7FF", fontSize: 11, margin: "6px 0 6px 8px", lineHeight: 1.4 }}>{line}</p>
              ))}
            </div>
          ))}
          </div>

          <div style={{ order: 2 }} data-npc-quest-first>
          <StoryQuestSection state={state} setState={setState} forceUpdate={forceUpdate} onClose={onClose} entity={entity} />
          </div>

          {/* Special Contextual NPC Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10, order: 1 }} data-npc-actions-first>
            {(() => {
              // Thieving targets (wave3 audit): pickpocketTarget had no UI
              // caller, so Thieving could not be trained in play at all.
              const targetId = {
                npc_villager: "man", npc_seed_master: "farmer", npc_town_guard: "knight",
              }[entity.type];
              const target = THIEVING_TARGETS.find(t2 => t2.id === targetId);
              if (!target) return null;
              const lvl = getSkillLevel(player, "thieving");
              return (
                <button
                  onClick={() => { setState(s => { pickpocketTarget(s, target.id); }); forceUpdate(); }}
                  style={{ ...tabBtn, padding: "6px 0", textAlign: "center", color: lvl >= target.reqLevel ? "#FFCC80" : "#888" }}
                >
                  🗡️ Pickpocket {target.name} (Thieving {target.reqLevel}, +{formatXpGrant(xpGrantFor(player, target.xpAward))} XP)
                </button>
              );
            })()}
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
                style={{ ...buyBtn, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #4FAE9D 0%, #3D8578 100%)" }}
              >
                🏃 Wren's Featherstep Clothing Shop (Coins)
              </button>
            )}

            {entity.type === "npc_estate_agent" && (
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                <button
                  onClick={() => setOpenSubShop("npc_estate_agent")}
                  style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #3E604F 0%, #283E33 100%)" }}
                >
                  🏠 Estate Supply Store
                </button>
                <button
                  onClick={() => setOpenWorkshop(true)}
                  style={{ ...activeTabBtn, flex: 1, padding: "6px 0", textAlign: "center" }}
                >
                  ⚒️ Cottage Workshop
                </button>
              </div>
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

          </div>
          <div style={{ order: 5, marginTop: 10 }}>
            {errandView && (
              <div style={{ background: "#0E1612", border: "1px solid #2E483B", borderRadius: 6, padding: 8 }}>
                <div style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold" }}>
                  🤝 Town errand · +{errandView.errand.rewardCoins} coins
                </div>
                <p style={{ color: "#ECE0C8", fontSize: 11, lineHeight: 1.4, margin: "4px 0" }}>
                  {errandView.errand.ask}
                </p>
                <button
                  disabled={!errandView.canFinish}
                  onClick={() => { setState(s => { completeTownErrand(s, entity.type); }); forceUpdate(); }}
                  style={{
                    ...buyBtn, width: "100%", padding: "6px 0", textAlign: "center",
                    opacity: errandView.canFinish ? 1 : 0.55,
                    cursor: errandView.canFinish ? "pointer" : "not-allowed",
                  }}
                >
                  {!errandView.available
                    ? "Errand done today — back tomorrow"
                    : errandView.canFinish
                      ? `Bring ${errandView.errand.count}× ${errandView.errand.itemName} (have ${errandView.have}) — +${errandView.errand.rewardCoins} coins`
                      : `Needs ${errandView.errand.count}× ${errandView.errand.itemName} (have ${errandView.have}) — +${errandView.errand.rewardCoins} coins`}
                </button>
              </div>
            )}
          </div>
          <div style={{ order: 6, marginTop: 10 }}>
            <button onClick={onClose} style={{ ...buyBtn, width: "100%", padding: "6px 0", textAlign: "center" }}>
              {t("Continue")}
            </button>
          </div>
          <div style={{ order: 7, color: "#8FA89A", fontSize: 9.5, textAlign: "center", marginTop: 8 }}>
            ↑ Quest &amp; shop actions are at the top · scroll for chat topics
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
      <div role="dialog" aria-modal="true" aria-label="Riddle Scroll" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 340px)", background: "linear-gradient(180deg, #E6D7AE 0%, #C9A874 100%)", border: "2px solid #7D9684", color: "#203128" }}>
        <div style={{ ...dialogHeader, background: "#7D9684" }}>
          <span style={{ color: "#FFF", fontWeight: "bold", fontSize: 11 }}>{t("📜 Riddle Scroll")} ({clue.tier})</span>
          <span style={{ color: "#ECD3A0", fontSize: 9.5, marginLeft: 8 }}>{t("Step")} {clue.stepNumber}/{clue.totalSteps}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", flex: 1 }}>
          <div style={{ fontStyle: "italic", fontSize: 11.5, lineHeight: 1.5, background: "rgba(255,255,255,0.45)", padding: 10, borderRadius: 6, border: "1px dashed #7D9684", textAlign: "center" }}>
            "{riddleTextOf(currentStep)}"
          </div>

          <div style={{ fontSize: 9.5, color: "#283E33", background: "rgba(0,0,0,0.06)", padding: 6, borderRadius: 4 }}>
            💡 <strong>{t("Hint:")}</strong> {currentStep.hint}
          </div>

          <div style={{ fontSize: 9, color: "#304A3D" }}>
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
              background: isNearTarget ? "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)" : "linear-gradient(180deg, #FF9800 0%, #F57C00 100%)",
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

export const HouseBuilderDialog: React.FC<DialogProps & { initialTab?: "rooms" | "furniture" | "workshop" }> = ({ state, setState, forceUpdate, onClose, initialTab = "rooms" }) => {
  const [tab, setTab] = useState<"rooms" | "furniture" | "workshop">(initialTab);
  const [showWardrobeModal, setShowWardrobeModal] = useState(false);
  const player = state.player;
  const conLevel = getSkillLevel(player, "construction");
  const cottageBonuses = getCottageBonuses(player);
  // Cottage lantern display (Lane B): same derived state as the physical
  // lamp pair flanking the cottage altar and Brindle's plaza lamps.
  const cottageLanterns = lanternState(player);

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
      <div role="dialog" aria-modal="true" aria-label="Hero's Cottage — Build & Furnish" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 400px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 12 }}>{t("🏠 Hero's Cottage — Build & Furnish")}</span>
          <span style={{ color: "#63C7B2", fontSize: 10, marginLeft: 8 }} title={t("Your Construction skill level")}>{t("Construction level")}: {conLevel}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45, padding: "6px 10px 0" }}>
          {t("Your own house (the 🏠 POH button): build rooms and furniture here for lasting bonuses, then visit it in the world.")}
        </div>
        <div style={{ display: "flex", gap: 4, padding: 4, flexWrap: "wrap" }}>
          <button aria-pressed={tab === "rooms"} onClick={() => setTab("rooms")} style={tab === "rooms" ? activeTabBtn : tabBtn}>{t("Build Rooms 🏛️")}</button>
          <button aria-pressed={tab === "furniture"} onClick={() => setTab("furniture")} style={tab === "furniture" ? activeTabBtn : tabBtn}>{t("Craft Furniture 🪚")}</button>
          <button aria-pressed={tab === "workshop"} onClick={() => setTab("workshop")} style={tab === "workshop" ? activeTabBtn : tabBtn}>{t("Workshop & Portals 🌀")}</button>
        </div>

        {/* Lantern display: nine lamps, lit exactly as the world shows.
            Wraps on a phone; the list below keeps the scroll. */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", padding: "5px 10px", borderTop: "1px solid #1E2E26", borderBottom: "1px solid #1E2E26" }}
          title={t("The lamp pair by your cottage altar mirrors the Hearth and Ninth lanterns")}>
          <span style={{ fontSize: 13, letterSpacing: 1 }} aria-label={`${cottageLanterns.litCount} of 9 lanterns lit`}>
            {cottageLanterns.lanterns.map(l => (
              <span key={l.id} title={`${l.name}: ${l.lit ? "lit" : `dark — finish "${l.questTitle}"`}`} style={{ opacity: l.lit ? 1 : 0.35 }}>
                {l.lit ? "🕯️" : "🌑"}
              </span>
            ))}
          </span>
          <span style={{ color: "#FFD54F", fontSize: 9.5, fontWeight: "bold", whiteSpace: "nowrap" }}>
            {cottageLanterns.litCount}/9 {t("lanterns lit")}
            {cottageLanterns.ninthFlame ? ` · ${flameLabel(cottageLanterns.ninthFlame)}` : ""}
          </span>
          <span style={{ color: "#9DB8A6", fontSize: 9, lineHeight: 1.35, flex: "1 1 140px", minWidth: 0 }}>
            {cottageLanterns.next
              ? `${t("Next")}: ${cottageLanterns.next.name} — "${cottageLanterns.next.questTitle}"`
              : t("All nine burn. The cottage lamps answer.")}
          </span>
        </div>

        <div style={listStyle}>
          <button
            onClick={() => { setState(s => { restAtHearth(s); }); forceUpdate(); }}
            style={{ ...buyBtn, width: "100%", minHeight: 44, padding: "6px 8px", textAlign: "center", marginBottom: 6, background: "linear-gradient(180deg, #6B4E1E 0%, #3D2C10 100%)" }}>
            🛏️ {t("Hearth rest at your cottage")} ({t("Comfort price in Journal → Hearth; Comfort 8+ refills your Oath Flask")})
          </button>
          <SigilArtList state={state}
            act={(fn) => { setState(s => { fn(s); }); forceUpdate(); }}
            canSlot={state.zoneId === "hero_cottage" && !state.player.sideways?.inGloom}
            where={{ cottage: true }}
            disabledReason={state.zoneId !== "hero_cottage"
              ? t("Slot Sigil Arts (weapon skills) at a lit shrine, or here while standing in your cottage.")
              : state.player.sideways?.inGloom
                ? t("The Gloom holds you here — step back into the light before slotting a Sigil Art (weapon skill).")
                : undefined} />
          {tab === "rooms" ? (
            availableRooms.map(r => {
              const alreadyBuilt = player.house.rooms.some(rm => rm.type === r.type);
              const canBuild = conLevel >= r.reqLvl && countItem(player, "coins") >= r.cost && !alreadyBuilt;

              return (
                <div key={r.type} style={listItemStyle}>
                  <span style={{ fontSize: 20 }}>{r.emoji}</span>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ color: "#FFF", fontSize: 10, fontWeight: "bold" }}>{r.name}</span>
                    <span style={{ color: conLevel >= r.reqLvl ? "#8FBC6A" : "#FF4444", fontSize: 9 }}>
                      Requires Construction level {r.reqLvl} • Cost: {r.cost.toLocaleString()} coins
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
                      background: alreadyBuilt ? "#333" : canBuild ? "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)" : "#22342B",
                      fontSize: 9,
                      cursor: canBuild ? "pointer" : "not-allowed",
                    }}
                  >
                    {alreadyBuilt ? `${t("Built")} ✅` : t("Build")}
                  </button>
                </div>
              );
            })
          ) : tab === "furniture" ? (
            FURNITURE_RECIPES.map(f => {
              const alreadyBuilt = player.house.rooms.some(rm => Object.values(rm.furniture ?? {}).includes(f.id));
              const meetsLevel = conLevel >= f.levelReq;
              const canBuild = !alreadyBuilt && meetsLevel;
              const matList = f.materials.map(m => `${m.qty}x ${getItem(m.itemId).name}`).join(", ");
              return (
                <div key={f.id} style={listItemStyle}>
                  <span style={{ fontSize: 18 }}>{f.emoji}</span>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ color: "#FFF", fontSize: 9.5, fontWeight: "bold" }}>{f.name}</span>
                    <span style={{ color: meetsLevel ? "#8FBC6A" : "#FF4444", fontSize: 9 }}>
                      Requires Construction level {f.levelReq} • {matList} • +{formatXpGrant(xpGrantFor(player, f.xp))} XP
                    </span>
                    <span style={{ color: "#AAA", fontSize: 9 }}>{f.bonusDescription}</span>
                  </div>
                  <button
                    disabled={!canBuild}
                    onClick={() => {
                      setState(s => { buildFurniture(s, f.id); });
                      forceUpdate();
                    }}
                    style={{
                      ...buyBtn,
                      background: alreadyBuilt ? "#333" : canBuild ? "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)" : "#22342B",
                      fontSize: 9,
                      cursor: canBuild ? "pointer" : "not-allowed",
                    }}
                  >
                    {alreadyBuilt ? `${t("Built")} ✅` : t("Craft")}
                  </button>
                </div>
              );
            })
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={cardStyle}>
                <div style={{ color: "#63C7B2", fontSize: 10.5, fontWeight: "bold", marginBottom: 6 }}>
                  🌀 {t("Cottage Nexus Portals")}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <button
                    disabled={!cottageBonuses.hasPortalBrindle}
                    onClick={() => {
                      setState(s => { changeZone(s, "brindle_mainland"); addChat(s, "🌀 Nexus teleport to Brindle Mainland!", "#8FBC6A"); });
                      forceUpdate();
                      onClose();
                    }}
                    style={{
                      ...buyBtn,
                      padding: "6px 8px",
                      opacity: cottageBonuses.hasPortalBrindle ? 1 : 0.55,
                      background: cottageBonuses.hasPortalBrindle ? "linear-gradient(180deg, #1E88E5 0%, #0D47A1 100%)" : "#1A2821",
                      cursor: cottageBonuses.hasPortalBrindle ? "pointer" : "not-allowed",
                    }}
                  >
                    {cottageBonuses.hasPortalBrindle
                      ? `🏘️ ${t("Teleport: Brindle Mainland")}`
                      : `🔒 ${t("Brindle Portal (Build in Furniture tab)")}`}
                  </button>
                  <button
                    disabled={!cottageBonuses.hasPortalVolcano}
                    onClick={() => {
                      setState(s => {
                        if (changeZone(s, "cindervale_isle")) {
                          addChat(s, "🌋 Nexus teleport to Cindervale Volcano!", "#FF7043");
                        }
                      });
                      forceUpdate();
                      onClose();
                    }}
                    style={{
                      ...buyBtn,
                      padding: "6px 8px",
                      opacity: cottageBonuses.hasPortalVolcano ? 1 : 0.55,
                      background: cottageBonuses.hasPortalVolcano ? "linear-gradient(180deg, #E65100 0%, #BF360C 100%)" : "#1A2821",
                      cursor: cottageBonuses.hasPortalVolcano ? "pointer" : "not-allowed",
                    }}
                  >
                    {cottageBonuses.hasPortalVolcano
                      ? `🌋 ${t("Teleport: Cindervale Volcano")}`
                      : `🔒 ${t("Volcano Portal (Build Lvl 70 Con in Furniture)")}`}
                  </button>
                </div>
              </div>

              <div style={cardStyle}>
                <div style={{ color: "#E0A458", fontSize: 10.5, fontWeight: "bold", marginBottom: 4 }}>
                  ⚒️ {t("Plank Workbench (Saw Logs at Home)")}
                </div>
                {!cottageBonuses.hasWorkbench ? (
                  <div style={{ color: "#AAA", fontSize: 9.5 }}>
                    🔒 Build the Workshop room &amp; Plank Workbench (Lvl 15 Construction) to saw logs into planks for free.
                  </div>
                ) : (
                  WORKBENCH_PLANK_RECIPES.map(r => {
                    const logDef = getItem(r.logId);
                    const plankDef = getItem(r.plankId);
                    const have = countItem(player, r.logId);
                    const canSaw = conLevel >= r.levelReq && have > 0;
                    return (
                      <div key={r.logId} style={listItemStyle}>
                        <span style={{ fontSize: 16 }}>{plankDef.iconEmoji}</span>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                          <span style={{ color: "#FFF", fontSize: 9.5, fontWeight: "bold" }}>
                            1× {logDef.name} → {plankDef.name}
                          </span>
                          <span style={{ color: conLevel >= r.levelReq ? "#8FBC6A" : "#FF4444", fontSize: 9 }}>
                            Lvl {r.levelReq} Con • Have: {have} • +{r.xp} XP
                          </span>
                        </div>
                        <button
                          disabled={!canSaw}
                          onClick={() => {
                            setState(s => { sawPlankAtWorkbench(s, r.logId); });
                            forceUpdate();
                          }}
                          style={{
                            ...buyBtn,
                            fontSize: 9,
                            background: canSaw ? "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)" : "#22342B",
                            cursor: canSaw ? "pointer" : "not-allowed",
                          }}
                        >
                          {t("Saw")}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div style={cardStyle}>
                <div style={{ color: "#E0A458", fontSize: 10.5, fontWeight: "bold", marginBottom: 4 }}>
                  🪞 {t("Parlour Vanity & Trophy Hall")}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <button
                    onClick={() => setShowWardrobeModal(true)}
                    style={{
                      ...buyBtn,
                      padding: "6px 8px",
                      background: "linear-gradient(180deg, #6B4C9A 0%, #42296B 100%)",
                      border: "1px solid #B98A4E",
                    }}
                  >
                    🪞 {cottageBonuses.hasWardrobe ? t("Open Carved Wardrobe (Style & Dyes)") : t("Customize Hero Style & Dyes")}
                  </button>
                  <div style={{ fontSize: 9.5, color: cottageBonuses.hasDragonTrophy ? "#8FBC6A" : "#AAA" }}>
                    {cottageBonuses.hasDragonTrophy
                      ? "🐲 Cinderwyrm Dragon Trophy Mounted! (+5% Attack Power & +2% Crit)"
                      : "🔒 Craft the Cinderwyrm Dragon Trophy (Lvl 40 Con) to mount it here."}
                  </div>
                  {/* Boss trophy plinth: reuses the blender_trophy_cup prop
                      concept (guildhall dressing) as a procedural cup — no
                      new binary art. Choice persists via displayedTrophy. */}
                  <div style={{ borderTop: "1px solid #263B30", paddingTop: 6, marginTop: 2 }}>
                    <div style={{ color: "#E0A458", fontSize: 10, fontWeight: "bold", marginBottom: 4 }}>🏆 {t("Boss Trophy Plinth")}</div>
                    {(() => {
                      const shown = player.displayedTrophy ? bossCodexEntry(player.displayedTrophy) : undefined;
                      return shown ? (
                        <div style={{ display: "flex", gap: 8, alignItems: "center", background: "rgba(0,0,0,.25)", border: "1px solid #B98A4E", borderRadius: 6, padding: 6 }}>
                          <CreatureSprite creatureId="blender_trophy_cup" size={40} />
                          <CreatureSprite creatureId={shown.id} size={40} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ color: "#FFD700", fontSize: 10.5, fontWeight: "bold" }}>{shown.trophyName}</div>
                            <div style={{ color: "#AAA", fontSize: 9 }}>{shown.name} · {t("Combat")} {shown.combatLevel}</div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: "flex", gap: 8, alignItems: "center", color: "#888", fontSize: 9.5 }}>
                          <CreatureSprite creatureId="blender_trophy_cup" size={32} style={{ opacity: 0.35, filter: "grayscale(1)" }} />
                          <span>{t("The plinth stands empty. Defeat a boss, then display its trophy here.")}</span>
                        </div>
                      );
                    })()}
                    {(player.defeatedBosses ?? []).length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
                        {(player.defeatedBosses ?? []).map(bossId => {
                          const boss = bossCodexEntry(bossId);
                          if (!boss) return null;
                          const active = player.displayedTrophy === bossId;
                          return (
                            <button key={bossId}
                              onClick={() => { setState(st => { setDisplayedTrophy(st, active ? null : bossId); }); forceUpdate(); }}
                              style={{ ...tabBtn, padding: "4px 8px", fontSize: 9.5, color: active ? "#8FBC6A" : "#E0A458" }}>
                              {active ? "🏆 " : ""}{boss.trophyName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {showWardrobeModal && (
        <AppearanceModal
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowWardrobeModal(false)}
        />
      )}
    </div>
  );
};

export const DepthPicker: React.FC<{ state: GameState; id: ExpeditionId; depth: number; setDepth: (n: number) => void }> = ({ state, id, depth, setDepth }) => {
  const d = state.player.deepening ?? defaultDeepening();
  const key = d.expeditions[id]?.keyDepth ?? 1;
  return (
    <div style={{ background: "#141021", padding: 8, borderRadius: 6, border: "1px solid #7B1FA2" }}>
      <div style={{ color: "#E0A458", fontSize: 10, fontWeight: "bold" }}>🗝️ {t("Deepening Key")} — {t("Depth")} {depth} / {key}</div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", margin: "6px 0" }}>
        {Array.from({ length: key }, (_, i) => i + 1).map(n => (
          <button key={n} aria-pressed={depth === n} onClick={() => setDepth(n)} style={{ ...(depth === n ? activeTabBtn : tabBtn), minWidth: 44, minHeight: 44 }}>{n}</button>
        ))}
      </div>
      {expeditionKeyLines(d, id, depth).map((l, i) => <div key={i} style={{ color: "#DDD", fontSize: 9.5, lineHeight: 1.5 }}>{l}</div>)}
      {d.activeRun && <div style={{ color: "#E0A458", fontSize: 9.5, marginTop: 4 }}>🗝️ {t("A run is already open — finish or abandon it in Journal → Deepening.")}</div>}
    </div>
  );
};

export const ExpeditionDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [depth, setDepth] = useState(() => (state.player.deepening ?? defaultDeepening()).expeditions.chambers_of_the_deep.keyDepth);
  const raid = state.player.raidState;
  const isRaiding = !!(raid && raid.active);

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Chambers of the Deep Expedition" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 380px)", border: "2px solid #E040FB" }}>
        <div style={{ ...dialogHeader, background: "linear-gradient(180deg, #4A148C 0%, #1A0033 100%)" }}>
          <span style={{ color: "#E040FB", fontWeight: "bold", fontSize: 12 }}>{t("🐉 Chambers of the Deep Expedition")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", flex: 1 }}>
          <p style={{ color: "#FFF", fontSize: 9.5, lineHeight: 1.4 }}>
            {t("Fight through 3 boss chambers deep in the Mount Quillmere ruins, then claim the spoils chest. Boss tactics are in Journal → 🏆 Boss Codex.")}
          </p>

          {!isRaiding && <DepthPicker state={state} id="chambers_of_the_deep" depth={depth} setDepth={setDepth} />}
          <div style={{ background: "#120D1A", padding: 8, borderRadius: 4, border: "1px solid #7B1FA2" }}>
            <div style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold", marginBottom: 4 }}>🏰 Chamber Progression:</div>
            <div style={{ color: isRaiding && raid?.currentRoom === 1 ? "#63C7B2" : "#AAA", fontSize: 9 }}>
              1. 🔨 Ferron the Obsidian Smith (Hammer strikes & forge meteors)
            </div>
            <div style={{ color: isRaiding && raid?.currentRoom === 2 ? "#63C7B2" : "#AAA", fontSize: 9 }}>
              2. 🐊 Mossasaur & Sacred Tree of Life (Tidal surges & healing)
            </div>
            <div style={{ color: isRaiding && raid?.currentRoom === 3 ? "#63C7B2" : "#AAA", fontSize: 9 }}>
              3. 🐉 The Great Ulm (Crystal rain & lightning surge walls)
            </div>
          </div>

          <div style={{ background: "#1C1424", padding: 6, borderRadius: 4, fontSize: 9, color: "#E040FB" }}>
            🌟 <strong>Mythic Unique Spoils:</strong> Warpwood Bow, Primordial Maul, Starwoven Robes, Prayer Scrolls, Pet Ulmlet!
          </div>

          {isRaiding ? (
            <div style={{ display: "flex", gap: 4 }}>
              <button
                onClick={() => {
                  setState(s => { progressRaid(s); });
                  forceUpdate();
                }}
                style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #6FAE5E 0%, #007E33 100%)" }}
              >
                ⚔️ {t("Advance Chamber / Fight")}
              </button>
              <button
                onClick={() => {
                  setState(s => { finishRaidAndReward(s); });
                  forceUpdate();
                }}
                style={{ ...buyBtn, flex: 1, padding: "6px 0", textAlign: "center", background: "linear-gradient(180deg, #E0A458 0%, #D99A4E 100%)", color: "#000" }}
              >
                💎 {t("Claim Raid Spoils")}
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                onClose();
                setState(s => { if (startExpeditionRun(s, "chambers_of_the_deep", depth)) startRaid(s); });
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
      <div role="dialog" aria-modal="true" aria-label="Pet Menagerie & Companions" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 360px)", border: "2px solid #4FAE9D" }}>
        <div style={{ ...dialogHeader, background: "linear-gradient(180deg, #2A5F57 0%, #122622 100%)" }}>
          <span style={{ color: "#63C7B2", fontWeight: "bold", fontSize: 12 }}>{t("🐾 Pet Menagerie & Companions")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", flex: 1 }}>
          {activePet ? (
            <div style={{ background: "#0A1F24", border: "1px solid #3D8578", borderRadius: 6, padding: 8, textAlign: "center" }}>
              <div style={{ fontSize: 32 }}>{activePet.emoji}</div>
              <div style={{ color: "#63C7B2", fontSize: 11, fontWeight: "bold" }}>{activePet.name}</div>
              <div style={{ color: "#E8C47A", fontSize: 9, marginTop: 2 }}>{activePet.perkDescription}</div>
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

          <div style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>{t("🐾 Available Companions:")}</div>
          <div style={{ maxHeight: 120, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {Object.values(PETS_DATABASE).map(p => {
              const hasInInv = countItem(player, p.id) > 0;
              const isCurrent = activePetId === p.id;
              return (
                <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isCurrent ? "#173A34" : "#1A1A1A", padding: "4px 6px", borderRadius: 4, border: "1px solid #333" }}>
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
                      background: isCurrent ? "#D32F2F" : hasInInv ? "#6FAE5E" : "#444",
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
      <div role="dialog" aria-modal="true" aria-label="Brindle Grand Market" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 400px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("⚖️ Brindle Grand Market")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", flex: 1 }}>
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

          <div style={{ display: "flex", flexDirection: "column", gap: 6, background: "#0C130F", padding: 10, borderRadius: 6, border: "1px solid #1E2E26" }}>
            <label htmlFor="eld-market-item" style={{ color: "#AAA", fontSize: 9 }}>{t("Item ID:")}</label>
            <input
              type="text"
              id="eld-market-item"
              value={selectedItemId}
              onChange={e => setSelectedItemId(e.target.value.toLowerCase().replace(/\s+/g, "_"))}
              style={{ background: "#131D18", border: "1px solid #2E483B", color: "#E0A458", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
            />

            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <label htmlFor="eld-market-price" style={{ color: "#AAA", fontSize: 9 }}>{t("Price per Item (Coins):")}</label>
                <input
                  type="number"
                  id="eld-market-price"
                  value={price}
                  onChange={e => setPrice(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ background: "#131D18", border: "1px solid #2E483B", color: "#FFF", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
                />
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <label htmlFor="eld-market-qty" style={{ color: "#AAA", fontSize: 9 }}>{t("Quantity:")}</label>
                <input
                  type="number"
                  id="eld-market-qty"
                  value={quantity}
                  onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ background: "#131D18", border: "1px solid #2E483B", color: "#FFF", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
                />
              </div>
            </div>

            <div style={{ color: "#63C7B2", fontSize: 9, fontWeight: "bold", textAlign: "right" }}>
              {t("Total Value:")} 🪙 {(price * quantity).toLocaleString()} {t("Coins")}
            </div>

            <button
              onClick={() => {
                setState(s => { createMarketOffer(s, selectedItemId, price, quantity, isBuy); });
                forceUpdate();
              }}
              style={{
                background: isBuy ? "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)" : "linear-gradient(180deg, #E53935 0%, #C62828 100%)",
                border: "none", color: "#FFF", fontWeight: "bold", padding: "6px 0", borderRadius: 4, cursor: "pointer", fontSize: 10,
              }}
            >
              {isBuy ? t("Confirm Buy Order") : t("Confirm Sell Order")}
            </button>
          </div>

          <div style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>📜 Recent merchant trades (offline NPC merchants; no other players):</div>
          <div style={{ maxHeight: 110, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {player.marketOffers.length > 0 ? (
              player.marketOffers.slice().reverse().map(o => (
                <div key={o.id} style={{ display: "flex", justifyContent: "space-between", background: "#111", padding: "4px 6px", borderRadius: 3, border: "1px solid #333", fontSize: 9 }}>
                  <span style={{ color: o.isBuyOffer ? "#4CAF50" : "#E53935" }}>{o.isBuyOffer ? "[BUY]" : "[SELL]"} {o.totalQty}x {o.itemName}</span>
                  <span style={{ color: "#E0A458" }}>@ {o.pricePerItem} ea</span>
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
      <div role="dialog" aria-modal="true" aria-label="Battle Honours" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 400px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🏆 Battle Honours")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", background: "#1A1A1A", padding: "6px 10px", borderRadius: 4, border: "1px solid #333" }}>
            <span style={{ color: "#63C7B2", fontSize: 9, fontWeight: "bold" }}>{t("Tasks Completed:")} {ca.completedTasks.length}/{BATTLE_HONOURS.length}</span>
            <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>Ghalak Hilts Unlocked: {ca.completedTasks.length}</span>
          </div>

          <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {BATTLE_HONOURS.map(task => {
              const isDone = ca.completedTasks.includes(task.id);
              return (
                <div key={task.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isDone ? "#1B3A1B" : "#0C130F", padding: "6px 8px", borderRadius: 4, border: isDone ? "1px solid #4CAF50" : "1px solid #1E2E26" }}>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ color: isDone ? "#8FBC6A" : "#AAA", fontWeight: "bold", fontSize: 9 }}>{task.name}</span>
                      <span style={{ background: "#333", color: "#E0A458", fontSize: 9, padding: "1px 4px", borderRadius: 2 }}>{task.tier}</span>
                    </div>
                    <span style={{ color: "#888", fontSize: 9 }}>{task.desc}</span>
                  </div>
                  <span style={{ color: isDone ? "#8FBC6A" : "#FF5252", fontWeight: "bold", fontSize: 10 }}>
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
      <div role="dialog" aria-modal="true" aria-label="Treasure Album" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 420px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("📖 Treasure Album")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", flex: 1 }}>
          <div style={{ color: "#9DB8A6", fontSize: 9.5, lineHeight: 1.45 }}>
            {t("Rare drops you have found, grouped by where they drop. Swipe the tabs sideways for more. (The bosses themselves are in Journal → 🏆 Boss Codex.)")}
          </div>
          <div style={{ display: "flex", gap: 4, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "thin" }}>
            {TREASURE_ALBUM_CATEGORIES.map(c => (
              <button
                key={c.id}
                onClick={() => setActiveCat(c.id)}
                style={{ ...tabBtn, background: activeCat === c.id ? "#263B30" : "#1A1A1A", color: activeCat === c.id ? "#E0A458" : "#AAA" }}
              >
                {c.emoji} {c.name}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, maxHeight: 200, overflowY: "auto", background: "#080D0B", padding: 8, borderRadius: 6, border: "1px solid #1A2821" }}>
            {currentCat.items.map(id => {
              const item = getItem(id);
              const count = log[id] ?? 0;
              const obtained = count > 0;
              return (
                <div key={id} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: obtained ? "#17241E" : "#181818", border: obtained ? "1px solid #E0A458" : "1px solid #333", borderRadius: 4, padding: 6, opacity: obtained ? 1 : 0.4 }}>
                  <span style={{ fontSize: 20 }}>{item.iconEmoji}</span>
                  <span style={{ color: obtained ? "#FFF" : "#777", fontSize: 9, textAlign: "center", fontWeight: "bold", marginTop: 2 }}>{item.name}</span>
                  <span style={{ color: obtained ? "#8FBC6A" : "#FF5252", fontSize: 9, fontWeight: "900" }}>{count}</span>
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
      <div role="dialog" aria-modal="true" aria-label="Guild Hall & Registrar" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 380px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🚩 Guild Hall & Registrar")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", flex: 1 }}>
          {player.guild ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, background: "#0D1411", padding: 10, borderRadius: 6, border: "1px solid #7D9684" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 24 }}>{player.guild.bannerEmoji}</span>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ color: "#E0A458", fontSize: 12, fontWeight: "bold" }}>Guild [{player.guild.name}]</span>
                  <span style={{ color: "#63C7B2", fontSize: 9 }}>Rank: {player.guild.rank} | Solo guild hall (offline, on this device)</span>
                </div>
              </div>

              <button
                onClick={() => {
                  setState(s => { changeZone(s, "guild_hall"); });
                  onClose();
                }}
                style={{ background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)", border: "none", color: "#FFF", fontWeight: "bold", padding: "6px 0", borderRadius: 4, cursor: "pointer", fontSize: 9.5 }}
              >
                🚪 {t("Enter Guild Hall")}
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, background: "#0C130F", padding: 10, borderRadius: 6, border: "1px solid #1E2E26" }}>
              <span style={{ color: "#E0A458", fontSize: 10, fontWeight: "bold" }}>{t("📜 Found a New Guild:")}</span>
              <input
                type="text"
                aria-label="New guild name"
                value={guildNameInput}
                onChange={e => setGuildNameInput(e.target.value)}
                style={{ background: "#131D18", border: "1px solid #2E483B", color: "#E0A458", padding: "4px 8px", borderRadius: 4, fontSize: 10 }}
              />
              <button
                onClick={() => {
                  setState(s => { createGuild(s, guildNameInput, "🚩"); });
                  forceUpdate();
                }}
                style={{ background: "linear-gradient(180deg, #E0A458 0%, #E65100 100%)", border: "none", color: "#211406", fontWeight: "bold", padding: "6px 0", borderRadius: 4, cursor: "pointer", fontSize: 9.5 }}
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
  const [depth, setDepth] = useState(() => (state.player.deepening ?? defaultDeepening()).expeditions.sunken_crypts.keyDepth);
  const bs = state.player.cryptState;

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Sunken Crypts Mound" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 380px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("⚰️ Sunken Crypts Mound")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", flex: 1 }}>
          <div style={{ background: "#0D1411", padding: 10, borderRadius: 6, border: "1px solid #7D9684", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ color: "#E0A458", fontSize: 11, fontWeight: "bold" }}>{t("Defeat the six Crypt Wardens!")}</span>
            <span style={{ color: "#AAA", fontSize: 9 }}>{t("Total Crypt Chests Looted:")} {bs.chestsLooted}</span>
          </div>
          <DepthPicker state={state} id="sunken_crypts" depth={depth} setDepth={setDepth} />
          <button onClick={() => { setState(s => { startExpeditionRun(s, "sunken_crypts", depth); }); forceUpdate(); }} style={{ ...tabBtn, minHeight: 44 }}>🗝️ {t("Open Depth")} {depth} {t("run")}</button>

          <button
            onClick={() => {
              setState(s => { openCryptChest(s); });
              forceUpdate();
            }}
            style={{ background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)", border: "none", color: "#FFF", fontWeight: "bold", padding: "8px 0", borderRadius: 4, cursor: "pointer", fontSize: 10 }}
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
  const [depth, setDepth] = useState(() => (state.player.deepening ?? defaultDeepening()).expeditions.theatre_of_thorns.keyDepth);
  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Theatre of Thorns Expedition" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 380px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🩸 Theatre of Thorns Expedition")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", flex: 1 }}>
          <div style={{ background: "#1A1010", padding: 10, borderRadius: 6, border: "1px solid #C62828", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ color: "#E53935", fontSize: 11, fontWeight: "bold" }}>Verza Thorne's Sanguine Chamber</span>
            <span style={{ color: "#AAA", fontSize: 9 }}>Face the Thorn Matron, Bramble Hulk, Sothren, and Verza Thorne for Scythe of Thorne & Sanguine Staff!</span>
          </div>
          <DepthPicker state={state} id="theatre_of_thorns" depth={depth} setDepth={setDepth} />
          <button onClick={() => { setState(s => { startExpeditionRun(s, "theatre_of_thorns", depth); }); forceUpdate(); }} style={{ ...tabBtn, minHeight: 44 }}>🗝️ {t("Open Depth")} {depth} {t("run (then enter / re-enter the Theatre)")}</button>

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
    [t(`Total level (${Object.keys(player.skills).length} skills)`), String(totalLevel)],
    [t("Total XP"), totalXp.toLocaleString()],
    [t("Oath points"), String(player.questPoints ?? 0)],
    [t("Crypt chests looted"), String(player.cryptState?.chestsLooted ?? 0)],
    [t("Rooftop tokens"), String(player.rooftopTokens ?? 0)],
  ];
  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Your Records" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 360px)" }}>
        <div style={dialogHeader}>
          <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 13, flex: 1 }}>{t("🥇 Your Records")}</span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", flex: 1 }}>
          <p style={{ color: "#AAA", fontSize: 9, margin: 0 }}>Stored only on this device. Eldmere: The Ninth Oath is single-player and offline — there is no online leaderboard.</p>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", background: "#0C130F", padding: "6px 8px", borderRadius: 4, border: "1px solid #333", fontSize: 9 }}>
              <span style={{ color: "#AAA" }}>{k}</span><span style={{ color: "#FFF", fontWeight: "bold" }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// === Artisan Crafting & Fletching Workshop Dialog ===
export const ArtisanWorkshopDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [filter, setFilter] = useState<"all" | "Crafting" | "Fletching">("all");
  const player = state.player;
  const craftLvl = getSkillLevel(player, "crafting");
  const fletchLvl = getSkillLevel(player, "fletching");
  const allRecipes = [...CRAFTING_RECIPES, ...FLETCHING_RECIPES];
  const shown = filter === "all" ? allRecipes : allRecipes.filter(r => r.skillName === filter);

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label="Artisan Crafting & Fletching" tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(94vw, 400px)" }}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>{t("🛠️ Artisan Crafting & Fletching")}</h2>
          <span style={{ color: "#63C7B2", fontSize: 9.5 }}>
            Craft {craftLvl} · Fletch {fletchLvl}
          </span>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ display: "flex", gap: 4, padding: 6, borderBottom: "1px solid #1E2E26", flexWrap: "wrap" }}>
          {(["all", "Crafting", "Fletching"] as const).map(f => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} style={filter === f ? activeTabBtn : tabBtn}>
              {f === "all" ? t("All Recipes") : f === "Crafting" ? "🧵 Crafting" : "🏹 Fletching"}
            </button>
          ))}
        </div>

        <div style={listStyle}>
          {shown.map(recipe => {
            const skillLvl = getSkillLevel(player, recipe.skillName.toLowerCase());
            const meetsLevel = skillLvl >= recipe.reqLevel;
            const hasMats = recipe.inputs.every(inp => countItem(player, inp.itemId) >= inp.qty);
            const canCraft = meetsLevel && hasMats;
            return (
              <div key={recipe.id} style={{ ...listItemStyle, opacity: meetsLevel ? 1 : 0.72 }}>
                <span style={{ fontSize: 20 }}>{recipe.emoji}</span>
                <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  <span style={{ color: "#FFF", fontSize: 10.5, fontWeight: "bold" }}>{recipe.name}</span>
                  <span style={{ color: meetsLevel ? "#8FBC6A" : "#FF5252", fontSize: 9 }}>
                    Req: Lvl {recipe.reqLevel} {recipe.skillName} · +{recipe.xp} XP
                  </span>
                  <span style={{ color: "#CBBFA3", fontSize: 9 }}>
                    {recipe.inputs.map(inp => {
                      const have = countItem(player, inp.itemId);
                      return `${inp.qty}× ${getItem(inp.itemId).name} (${have}/${inp.qty} ${have >= inp.qty ? "✅" : "❌"})`;
                    }).join(" + ")}
                  </span>
                </div>
                <button
                  disabled={!canCraft}
                  onClick={() => {
                    setState(s => { craftProductionRecipe(s, recipe.id); });
                    forceUpdate();
                  }}
                  style={{
                    ...buyBtn,
                    fontSize: 9.5,
                    background: canCraft ? "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)" : "#22342B",
                    cursor: canCraft ? "pointer" : "not-allowed",
                  }}
                >
                  {t("Craft")}
                </button>
              </div>
            );
          })}
          <div style={{ ...cardStyle, marginTop: 8, fontSize: 9.5, color: "#C4BBA6", lineHeight: 1.45 }}>
            💡 <strong>Tip:</strong> Start with cowhides and logs. Spin farmed flax into bowstring at Crafting 10; carve Yew Logs with a Knife at Fletching 60.
          </div>
        </div>
      </div>
    </div>
  );
};

// === Interactive Zone & World Atlas Dialog ===
const ZONE_CONNECTIONS: Record<string, string> = {
  starter_isle: "Starter region · Board Ferry at South Dock to Brindle",
  brindle_mainland: "Central hub · Connects to Crypts, Cottage, Farms & Ferries",
  hero_cottage: "Private estate · Enter from Brindle Cottage Portal",
  grimjaw_lair: "Cave dungeon · Enter from Brindle Goblin Cave",
  skeleton_crypt: "Crypt dungeon · Enter from Brindle Graveyard Gate",
  dragon_crypt: "Volcanic cavern · Sail on Brindle East Expedition Ship",
  cindervale_isle: "Volcanic island · Requires an Emberward Shield (ferry or volcano portal)",
  ember_caves: "10-wave survival arena · Enter via Brindle Southeast Arena Portal",
  slayer_crypt: "Slayer dungeon · Enter from Beastwarden's Crypt Gate",
  deep_emberwilds: "High-risk frontier · Cross North Boundary in Brindle",
  chambers_of_the_deep: "3-boss expedition · Mount Quillmere Raid Portal",
  farming_guild: "Herb & crop sanctuary · North Farming Gate",
  guild_hall: "Private guild coffer · Guild Registrar in Brindle",
  sunken_crypts: "Six-warden crypt · Sunken Mound",
  theatre_of_thorns: "Sanguine raid · Verza Thorne's Arena",
  shattered_gods_dungeon: "Twin warlords · Shattered Gods Rift",
};

export const ZoneMapDialog: React.FC<DialogProps> = ({ state, setState, forceUpdate, onClose }) => {
  const [tab, setTab] = useState<"zone" | "atlas">("zone");
  const zone = state.zone;
  const targetEntityId = activeObjective(state)?.targetEntityId;
  const allZones = Object.values(ZONES);

  const tileColor = (tx: number, ty: number) => {
    const tType = zone.customTileMap.get(`${tx},${ty}`) ?? "GRASS";
    switch (tType) {
      case "WATER":
      case "OCEAN_WATER": return "#1E5B88";
      case "LAVA": return "#C62828";
      case "WALL_STONE":
      case "WALL_WOOD": return "#1E2F26";
      case "FENCE": return "#385747";
      case "DIRT":
      case "AUTUMN_DIRT": return "#7D9684";
      case "PATH_COBBLE":
      case "BRIDGE": return "#757575";
      case "SAND":
      case "BEACH_SAND": return "#C9A26B";
      case "FLOOR_WOOD": return "#7A4B2A";
      case "FLOOR_STONE":
      case "MARBLE_STONE": return "#525661";
      case "SWAMP_MUCK": return "#3E4A2A";
      case "SNOW": return "#CFD8DC";
      case "JUNGLE": return "#1B5E20";
      default: return "#2F4E24";
    }
  };

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label={`Map: ${zone.name}`} tabIndex={-1} autoFocus style={{ ...dialogStyle, width: "min(96vw, 460px)" }}>
        <div style={dialogHeader}>
          <h2 style={dialogTitle}>🗺️ {zone.name}</h2>
          <button onClick={onClose} style={closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={{ display: "flex", gap: 4, padding: 6, borderBottom: "1px solid #1E2E26", flexWrap: "wrap" }}>
          <button aria-pressed={tab === "zone"} onClick={() => setTab("zone")} style={tab === "zone" ? activeTabBtn : tabBtn}>
            📍 {t("Zone Map")}
          </button>
          <button aria-pressed={tab === "atlas"} onClick={() => setTab("atlas")} style={tab === "atlas" ? activeTabBtn : tabBtn}>
            🌍 {t("World Atlas")} ({allZones.length})
          </button>
        </div>

        <div style={{ padding: 10, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          {tab === "zone" ? (
            <>
              <div style={{ display: "flex", justifyContent: "center" }}>
                <svg
                  viewBox={`0 0 ${zone.width} ${zone.height}`}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const tx = Math.floor(((e.clientX - rect.left) / rect.width) * zone.width);
                    const ty = Math.floor(((e.clientY - rect.top) / rect.height) * zone.height);
                    if (tx < 0 || ty < 0 || tx >= zone.width || ty >= zone.height) return;
                    const path = findPath(state, state.player.tileX, state.player.tileY, tx, ty);
                    if (path.length === 0 && (tx !== state.player.tileX || ty !== state.player.tileY)) {
                      setState(s => { addChat(s, `🗺️ (${tx}, ${ty}) is blocked or unreachable from here.`, "#FF9800"); });
                      forceUpdate();
                      return;
                    }
                    setState(s => {
                      s.combatTargetId = null;
                      s.skillingTargetId = null;
                      s.path = path;
                      addChat(s, `🗺️ Walking toward (${tx}, ${ty}) on the map.`, "#63C7B2");
                    });
                    forceUpdate();
                    onClose();
                  }}
                  style={{
                    width: "min(76vw, 290px)",
                    maxHeight: "48vh",
                    aspectRatio: `${zone.width} / ${zone.height}`,
                    border: "2px solid #7D9684",
                    borderRadius: 6,
                    background: "#121610",
                    cursor: "crosshair",
                    touchAction: "manipulation",
                  }}
                >
                  {Array.from({ length: zone.height }, (_, ty) =>
                    Array.from({ length: zone.width }, (_, tx) => (
                      <rect key={`${tx},${ty}`} x={tx} y={ty} width={1.03} height={1.03} fill={tileColor(tx, ty)} />
                    ))
                  )}
                  {state.entities.filter(en => !en.isDead).map(en => {
                    const isQuestTarget = targetEntityId === en.id;
                    const fill = en.isBoss
                      ? "#E0A458"
                      : en.type.includes("portal") || en.type.includes("ferry") || en.type.includes("ship") || en.type.includes("door") || en.type.includes("gate") || en.type.includes("dock") || en.type.includes("cave")
                      ? "#E040FB"
                      : en.isCombatNpc
                      ? "#FF5252"
                      : en.isNpc
                      ? "#4FC3F7"
                      : "#66BB6A";
                    return (
                      <g key={en.id}>
                        {isQuestTarget && (
                          <circle cx={en.tileX + 0.5} cy={en.tileY + 0.5} r={1.35} fill="none" stroke="#E0A458" strokeWidth={0.45} />
                        )}
                        <circle cx={en.tileX + 0.5} cy={en.tileY + 0.5} r={en.isBoss ? 0.72 : 0.48} fill={fill} />
                      </g>
                    );
                  })}
                  {(() => {
                    const shrine = shrineInZone(zone.id);
                    if (!shrine) return null;
                    const lit = isShrineLit(state.player.sideways, shrine.id);
                    const cx = shrine.x + 0.5, cy = shrine.y + 0.5;
                    return (
                      <g>
                        <path d={`M ${cx} ${cy - 1} L ${cx + 1} ${cy} L ${cx} ${cy + 1} L ${cx - 1} ${cy} Z`}
                          fill={lit ? "#FFD54F" : "#555"} stroke="#1A1206" strokeWidth={0.18} />
                        <title>{`${shrine.name} — ${lit ? "lit" : "unlit"}`}</title>
                      </g>
                    );
                  })()}
                  <circle cx={state.player.tileX + 0.5} cy={state.player.tileY + 0.5} r={0.95} fill="rgba(99,199,178,0.32)" />
                  <circle cx={state.player.tileX + 0.5} cy={state.player.tileY + 0.5} r={0.55} fill="#FFF" stroke="#63C7B2" strokeWidth={0.3} />
                </svg>
              </div>
              <div style={{
                display: "flex", flexWrap: "wrap", gap: "4px 10px", justifyContent: "center",
                fontSize: 9.5, color: "#ECE0C8", background: "#0B110E", padding: "6px 8px", borderRadius: 6, border: "1px solid #1E2E26",
              }}>
                <span>🔵 Hero ({state.player.tileX},{state.player.tileY})</span>
                <span>🟣 Portal/Ship</span>
                <span>🟡 Boss</span>
                <span>🔴 Enemy</span>
                <span>🔵 NPC</span>
                <span>🟢 Resource</span>
                <span>🏮 Lantern shrine ({state.player.sideways?.shrinesLit.length ?? 0}/{LANTERN_SHRINES.length} lit)</span>
                <span style={{ color: "#63C7B2" }}>Tap map to walk</span>
              </div>
            </>
          ) : (
            allZones.map(z => {
              const isCurrent = z.id === state.zoneId;
              return (
                <div
                  key={z.id}
                  style={{
                    ...cardStyle,
                    marginBottom: 4,
                    border: isCurrent ? "1.5px solid #63C7B2" : "1px solid #263B30",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span style={{ color: isCurrent ? "#63C7B2" : "#FFF", fontSize: 10.5, fontWeight: "bold" }}>
                      {isCurrent ? "📍 " : "🗺️ "}{z.name}
                    </span>
                    <span style={{ color: "#E0A458", fontSize: 9 }}>
                      {z.width}×{z.height} · 🎵 {z.musicTrack}
                    </span>
                  </div>
                  <div style={{ color: "#CBBFA3", fontSize: 9.5, marginTop: 3 }}>
                    {ZONE_CONNECTIONS[z.id] ?? "Accessible realm region."}
                  </div>
                  {(() => {
                    const shrine = shrineInZone(z.id);
                    if (!shrine) return (
                      <div style={{ color: "#777", fontSize: 9.5, marginTop: 2 }}>🌑 {t("Expedition arena — no lantern shrine")}</div>
                    );
                    const lit = isShrineLit(state.player.sideways, shrine.id);
                    const wake = state.player.sideways?.respawnShrine === shrine.id;
                    return (
                      <div style={{ color: lit ? "#FFD54F" : "#888", fontSize: 9.5, marginTop: 2 }}>
                        {lit ? "🏮" : "🌑"} {shrine.name} — {lit ? t("lit") : t("unlit")}
                        {wake ? ` · 🌅 ${t("you wake here")}` : ""}
                      </div>
                    );
                  })()}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
