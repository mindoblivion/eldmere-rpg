import React, { useState, useEffect } from "react";
import type { GameState } from "./engine";
import { combinedObjective } from "./quests";
import { worldFlavor, guildRank, rankName } from "./storyEngine";
import { CharacterSheet } from "./components/CharacterSheet";
import { LootUI } from "./components/LootUI";
import { isCasketItem, casketOddsText, openCasketItem } from "./lootEngine";
import { equipmentBonusAccessor, newSkillDefs } from "./engine";
import { getLevelForXp, getXpForLevel, SKILLS } from "./data/gameConfig";
import { getItem } from "./data/items";
import type { EquipmentSlot } from "./types";
import { equipItem, unequipItem, consumeItem, findPath, cleanHerb } from "./engine";
import { StatusOrb } from "./components/StatusOrb";
import { Minimap } from "./components/Minimap";
import { Chatbox } from "./components/Chatbox";
import { SettingsModal } from "./components/SettingsModal";
import { HerbalismDialog, RiddleScrollDialog, HouseBuilderDialog, ExpeditionDialog, PetMenagerieDialog, GrandMarketDialog, EmbermawQuestDialog, BattleHonoursDialog, TreasureAlbumDialog, GuildHallDialog, SunkenCryptsDialog, ThornsRaidDialog, YourRecordsDialog, QuestJournalDialog, BountyBoardDialog } from "./Dialogs";
import { soundEngine } from "./audio";
import { openRiddleScroll, openRewardCasket, changeZone, summonPet } from "./engine";
import type { GameSettings } from "./settings";

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  activeTab: string;
  setActiveTab: (t: string) => void;
  settings: GameSettings;
  onSettingsChanged: (s: GameSettings) => void;
}

const MAIN_TABS = [
  { id: "inventory", icon: "🎒", label: "Inv" },
  { id: "worn_equipment", icon: "🛡️", label: "Equip" },
  { id: "combat_stats", icon: "⚔️", label: "Combat" },
  { id: "magic_spellbook", icon: "🧙", label: "Mage" },
  { id: "prayer", icon: "🕯️", label: "Sigils" },
  { id: "skills", icon: "📊", label: "Stats" },
  { id: "quest_journal", icon: "📜", label: "Quest" },
];

const UTILITY_TABS = [
  { id: "settings", icon: "⚙️", label: "Options" },
  { id: "music_player", icon: "🎵", label: "Music" },
  { id: "emotes", icon: "🕺", label: "Emotes" },
];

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

const MUSIC_TRACKS = [
  { id: "Harmony", name: "Harmony", area: "Brindle Mainland", emoji: "🏰" },
  { id: "FirstSteps", name: "First Steps", area: "Starter Isle", emoji: "🏝️" },
  { id: "Inferno", name: "Inferno (Ember Caves)", area: "Emberkin Wave Arena", emoji: "🌋" },
  { id: "Dragonfire", name: "Dragonfire", area: "Cindervale Volcano Crypt", emoji: "🐲" },
  { id: "Warpath", name: "Warpath", area: "Slayer Crypt & Grimjaw Den", emoji: "⚔️" },
  { id: "Spooky", name: "Spooky", area: "Restless Graveyard Crypt", emoji: "💀" },
  { id: "Garden", name: "Garden", area: "Farming Allotments", emoji: "🌱" },
];

function countCoins(player: any): number {
  return player.inventory.reduce((sum: number, s: any) => sum + (s?.itemId === "coins" ? s.amount : 0), 0);
}

export const Hud: React.FC<Props> = ({ state, setState, forceUpdate, activeTab, setActiveTab, settings, onSettingsChanged }) => {
  const player = state.player;
  const isMainTabOpen = MAIN_TABS.some(t => t.id === activeTab);
  const isUtilityTabOpen = UTILITY_TABS.some(t => t.id === activeTab);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showHerbalismLab, setShowHerbalismLab] = useState(false);
  const [showRiddleDialog, setShowRiddleDialog] = useState(false);
  const [showHouseBuilder, setShowHouseBuilder] = useState(false);
  const [showExpeditionDialog, setShowExpeditionDialog] = useState(false);
  const [showPetDialog, setShowPetDialog] = useState(false);
  const [showMarket, setShowMarket] = useState(false);
  const [showEmbermawQuest, setShowEmbermawQuest] = useState(false);
  const [showHonours, setShowHonours] = useState(false);
  const [showAlbum, setShowAlbum] = useState(false);
  const [showGuild, setShowGuild] = useState(false);
  const [showCrypts, setShowCrypts] = useState(false);
  const [showThorns, setShowThorns] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showBounties, setShowBounties] = useState(false);
  const [showCharacter, setShowCharacter] = useState(false);
  const [showLoot, setShowLoot] = useState(false);
  const [casketPrompt, setCasketPrompt] = useState<string | null>(null);
  const [musicVol, setMusicVol] = useState(0.5);
  const [sfxVol, setSfxVol] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTrackPlaying, setCurrentTrackPlaying] = useState<string>("Harmony");

  useEffect(() => {
    if (state.zone?.musicTrack) {
      setCurrentTrackPlaying(state.zone.musicTrack);
    }
  }, [state.zoneId]);

  // Determine current active objective and target entity
  let currentGoalText = "Explore the realm of Eldmere!";
  let targetEntityId: string | null = null;
  let targetLocationHint = "";

  if (state.zoneId === "starter_isle") {
    const step = player.tutorialStep ?? 0;
    if (step === 0) {
      currentGoalText = "Speak to Starter Isle Guide (🧙)";
      targetEntityId = "tut_guide";
      targetLocationHint = "Center of Island";
    } else if (step === 1) {
      currentGoalText = "Chop a Tree (🌲) for Logs";
      targetEntityId = "tut_tree_1";
      targetLocationHint = "East path";
    } else if (step === 2) {
      currentGoalText = "Fish Raw Shrimps (🐟) & Cook on Range (🍳)";
      targetEntityId = "tut_fish_spot";
      targetLocationHint = "South-east shore";
    } else if (step === 3) {
      currentGoalText = "Mine Copper/Tin & Smelt Bronze Bar (🔥)";
      targetEntityId = "tut_copper_rock";
      targetLocationHint = "West smithy";
    } else if (step === 4) {
      currentGoalText = "Forge Bronze Dagger at Anvil (⚒️)";
      targetEntityId = "tut_anvil";
      targetLocationHint = "Beside Furnace";
    } else if (step === 5) {
      currentGoalText = "Equip Bronze Dagger & speak to Combat Instructor (⚔️)";
      targetEntityId = "tut_combat";
      targetLocationHint = "North gate";
    } else if (step === 6) {
      currentGoalText = "Defeat a Giant Rat (🐀) in combat!";
      targetEntityId = "tut_rat_1";
      targetLocationHint = "Combat pit";
    } else if (step >= 7) {
      currentGoalText = "Board the Departure Ferry (⛵) to Mainland";
      targetEntityId = "tut_dock";
      targetLocationHint = "South dock";
    }
  } else if (state.zoneId === "ember_caves") {
    currentGoalText = `Survive Ember Caves Wave ${player.emberCave?.wave ?? 1}/10! (Defeat Magmaw the Titan for Ember Cape)`;
    targetLocationHint = "Volcanic Arena";
  } else if (state.zoneId === "slayer_crypt") {
    currentGoalText = "Slay Bloodfiends (👅) & Dark Beasts (🐂) in the Slayer Dungeon!";
    targetLocationHint = "Dungeon Depths";
  } else if (state.zoneId === "brindle_mainland") {
    const objective = combinedObjective(player);
    currentGoalText = objective.text;
    targetEntityId = objective.targetEntityId;
    targetLocationHint = objective.hint;
    if (player.slayerTask && !player.storyTrackedQuestId) {
      // Slayer task stays visible in chat/journal; tracker keeps quest priority.
    }
  } else if (state.zoneId === "skeleton_crypt") {
    currentGoalText = "Defeat Skeleton Warlord Malakor (💀) & loot Golden Skull!";
    targetEntityId = "boss_malakor_1";
    targetLocationHint = "Crypt Sanctum";
  } else if (state.zoneId === "dragon_crypt") {
    currentGoalText = "Slay Embermaw the Green Dragon (🐲)! (Use Dragonscale Shield)";
    targetEntityId = "boss_embermaw_1";
    targetLocationHint = "Volcanic Heart";
  } else if (state.zoneId === "grimjaw_lair") {
    currentGoalText = "Defeat Goblin Warlord Grimjaw (👺)! Dodge Ground Slams!";
    targetEntityId = "boss_grimjaw_1";
    targetLocationHint = "Goblin Den";
  }

  const handleWalkToGoal = () => {
    if (!targetEntityId) return;
    const target = state.entities.find(e => e.id === targetEntityId || e.type === targetEntityId);
    if (target) {
      setState(s => {
        s.path = findPath(s, s.player.tileX, s.player.tileY, target.tileX, target.tileY);
      });
      forceUpdate();
    }
  };

  const handleInvClick = (slotIndex: number) => {
    const slot = player.inventory[slotIndex];
    if (!slot) return;
    const def = getItem(slot.itemId);

    if (slot.itemId.startsWith("riddle_scroll")) {
      setState(s => { openRiddleScroll(s, slot.itemId); });
      setShowRiddleDialog(true);
    } else if (isCasketItem(slot.itemId)) {
      setCasketPrompt(slot.itemId); // printed odds first, then confirm
    } else if (slot.itemId.startsWith("reward_casket")) {
      setState(s => { openRewardCasket(s, slot.itemId); });
    } else if (slot.itemId === "house_teleport_tab") {
      setState(s => {
        changeZone(s, "hero_cottage");
      });
    } else if (def.isPet) {
      setState(s => { summonPet(s, slot.itemId); });
    } else if (slot.itemId.startsWith("grimy_")) {
      setState(s => { cleanHerb(s, slotIndex); });
    } else if (def.slot) {
      setState(s => { equipItem(s, slotIndex); });
    } else if (def.isConsumable || def.prayerXp || def.isSurpriseChest) {
      setState(s => { consumeItem(s, slotIndex); });
    }
    forceUpdate();
  };

  const handleEquipClick = (slot: EquipmentSlot) => {
    setState(s => { unequipItem(s, slot); });
    forceUpdate();
  };

  const toggleTab = (id: string) => setActiveTab(activeTab === id ? "" : id);

  const togglePlugin = (key: keyof typeof settings.plugins) => {
    const updated = {
      ...settings,
      plugins: {
        ...settings.plugins,
        [key]: !settings.plugins[key],
      },
    };
    onSettingsChanged(updated);
  };

  const weaponDef = player.equipment.WEAPON ? getItem(player.equipment.WEAPON) : null;

  return (
    <>
      {/* === TOP-CENTER: Direct On-Boarding & Active Goal Banner === */}
      <div style={{
        position: "absolute",
        top: 6,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 25,
        display: "flex",
        alignItems: "center",
        gap: 6,
        background: "linear-gradient(180deg, rgba(32, 22, 14, 0.96) 0%, rgba(18, 12, 8, 0.98) 100%)",
        border: "1.5px solid #FFD700",
        borderRadius: 6,
        padding: "4px 10px",
        boxShadow: "0 4px 14px rgba(0,0,0,0.8), 0 0 10px rgba(255, 215, 0, 0.25)",
        maxWidth: "92%",
      }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ color: "#FFD700", fontSize: 9, fontWeight: 900, letterSpacing: 0.5 }}>
              🎯 OBJECTIVE:
            </span>
            <span style={{ color: "#00E5FF", fontSize: 9, fontWeight: "bold" }}>
              {currentGoalText}
            </span>
          </div>
          {targetLocationHint && (
            <span style={{ color: "#D7CCC8", fontSize: 7.5, opacity: 0.85 }}>
              📍 Hint: {targetLocationHint}
            </span>
          )}
        </div>

        {targetEntityId && (
          <button
            onClick={handleWalkToGoal}
            title="Auto-walk directly to active goal"
            style={{
              background: "linear-gradient(180deg, #FFB300 0%, #E65100 100%)",
              border: "1px solid #FFE082",
              color: "#211406",
              fontWeight: 900,
              fontSize: 8.5,
              padding: "3px 7px",
              borderRadius: 3,
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(0,0,0,0.5)",
              whiteSpace: "nowrap",
            }}
          >
            Walk to Goal 🧭
          </button>
        )}
      </div>

      {/* === TOP-LEFT: Status strip & Utility Toolbar === */}
      <div style={{
        position: "absolute", top: 4, left: 4, zIndex: 20,
        display: "flex", flexDirection: "column", gap: 3,
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          background: "rgba(27,22,17,0.92)", border: "1px solid #423525",
          borderRadius: 4, padding: "2px 6px",
        }}>
          <span style={{ color: "#FFEE33", fontSize: 9, fontWeight: "bold", textShadow: "1px 1px 1px #000" }}>⚔️ Eldmere</span>
          <span style={{ color: "#FFF", fontSize: 8, textShadow: "1px 1px 1px #000" }}>{state.zone.name}</span>
          <span style={{ color: "#FFD700", fontSize: 8, textShadow: "1px 1px 1px #000" }}>🪙 {countCoins(player)}</span>
          <span style={{ color: "#00E5FF", fontSize: 8, textShadow: "1px 1px 1px #000" }}>CB: {player.combatLevel}</span>
          <span style={{ color: "#00FF80", fontSize: 8, textShadow: "1px 1px 1px #000" }}>⭐ QP: {player.questPoints ?? 0}</span>
          {player.slayerPoints > 0 && (
            <span style={{ color: "#E040FB", fontSize: 8, textShadow: "1px 1px 1px #000" }}>💀 Pts: {player.slayerPoints}</span>
          )}
          {player.activeTitle && (
            <span style={{ color: "#FFD700", fontSize: 8, textShadow: "1px 1px 1px #000" }}>👑 {player.activeTitle}</span>
          )}
          <span style={{ color: "#B0BEC5", fontSize: 8, textShadow: "1px 1px 1px #000" }}>{worldFlavor(state).label}</span>
        </div>

        {/* Quick System Action Buttons */}
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          <button
            onClick={() => setShowCharacter(true)}
            style={{ background: "#4A3A2A", border: "1px solid #FFD700", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Character sheet: attributes, derived stats, all skills"
          >
            🧑 Character
          </button>
          <button
            onClick={() => setShowJournal(true)}
            style={{ background: "#4A3A2A", border: "1px solid #8D6E63", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Quest journal, codex, factions, titles"
          >
            📜 Journal
          </button>
          <button
            onClick={() => setShowBounties(true)}
            style={{ background: "#4A3A2A", border: "1px solid #8D6E63", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Bounty board (also at the Town Guard)"
          >
            🏹 Bounties
          </button>
          <button
            onClick={() => setShowLoot(true)}
            style={{ background: "#4A3A2A", border: "1px solid #8D6E63", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Bestiary drop tables with printed odds + collection log"
          >
            🐲 Bestiary
          </button>
          <button
            onClick={() => setShowHouseBuilder(true)}
            style={{ background: "#4A3A2A", border: "1px solid #8D6E63", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Hero's Cottage Builder"
          >
            🏠 POH Estate
          </button>
          <button
            onClick={() => setShowExpeditionDialog(true)}
            style={{ background: "#311B92", border: "1px solid #7B1FA2", color: "#E040FB", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Chambers of the Deep Raid"
          >
            🐉 CoX Raid
          </button>
          {player.activeRiddle && (
            <button
              onClick={() => setShowRiddleDialog(true)}
              style={{ background: "#E65100", border: "1px solid #FF9800", color: "#FFF", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
              title="View Active Riddle Scroll Step"
            >
              📜 Riddle Step {player.activeRiddle.stepNumber}/{player.activeRiddle.totalSteps}
            </button>
          )}
          <button
            onClick={() => setShowMarket(true)}
            style={{ background: "#1B5E20", border: "1px solid #4CAF50", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Brindle Grand Market"
          >
            ⚖️ Market
          </button>
          <button
            onClick={() => setShowEmbermawQuest(true)}
            style={{ background: "#B71C1C", border: "1px solid #FF5252", color: "#FFF", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Embermaw's Fall"
          >
            🐉 Quest
          </button>
          <button
            onClick={() => setShowHonours(true)}
            style={{ background: "#E65100", border: "1px solid #FF9800", color: "#FFF", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Battle Honours"
          >
            🏆 Honours
          </button>
          <button
            onClick={() => setShowAlbum(true)}
            style={{ background: "#4A148C", border: "1px solid #AB47BC", color: "#EA80FC", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Treasure Album"
          >
            📖 Log
          </button>
          <button
            onClick={() => setShowGuild(true)}
            style={{ background: "#3E2723", border: "1px solid #8D6E63", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Guild Hall"
          >
            🚩 Guild
          </button>
          <button
            onClick={() => setShowThorns(true)}
            style={{ background: "#B71C1C", border: "1px solid #FF1744", color: "#FFF", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Theatre of Thorns Expedition"
          >
            🩸 Thorns
          </button>
          <button
            onClick={() => setShowCrypts(true)}
            style={{ background: "#3E2723", border: "1px solid #D7CCC8", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Sunken Crypts"
          >
            ⚰️ Crypts
          </button>
          <button
            onClick={() => setShowRecords(true)}
            style={{ background: "#004D40", border: "1px solid #00BFA5", color: "#00E5FF", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }}
            title="Your Records"
          >
            🥇 Records
          </button>
          {state.zoneId === "deep_emberwilds" && (
            <span style={{ background: "#B71C1C", border: "1px solid #FF1744", color: "#FFF", fontSize: 7.5, fontWeight: "bold", padding: "1px 5px", borderRadius: 3 }}>
              ⚠️ EMBERWILDS LVL 45 (MARKED)
            </span>
          )}
        </div>

        {/* Compact Utility Toolbar (Options, Music, Emotes) */}
        <div style={{
          display: "flex", gap: 2, background: "rgba(20,16,12,0.92)",
          border: "1px solid #423525", borderRadius: 4, padding: "2px 4px",
          width: "fit-content",
        }}>
          {UTILITY_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => toggleTab(tab.id)}
              style={{
                background: activeTab === tab.id ? "#5A442E" : "transparent",
                border: activeTab === tab.id ? "1.5px solid #FFD700" : "1.5px solid transparent",
                borderRadius: 3, padding: "1px 4px", cursor: "pointer",
                display: "flex", alignItems: "center", gap: 2,
              }}
              title={tab.label}
            >
              <span style={{ fontSize: 10 }}>{tab.icon}</span>
              <span style={{ color: activeTab === tab.id ? "#FFD700" : "#AAA", fontSize: 7, fontWeight: "bold" }}>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* === TOP-RIGHT: Minimap & Status Orbs Frame === */}
      <div style={{
        position: "absolute", top: 4, right: 4, zIndex: 15,
        pointerEvents: "auto",
      }}>
        <div style={{ position: "relative", width: 122, height: 112 }}>
          {/* Minimap Circle */}
          <div style={{ position: "absolute", top: 8, right: 0 }}>
            <Minimap state={state} size={88} />
          </div>

          {/* Status Orbs wrapping around the circular Minimap rim */}
          {/* 1. Hitpoints Orb (Top-Left of Minimap) */}
          <div style={{ position: "absolute", top: 2, left: 4, zIndex: 2 }}>
            <StatusOrb
              icon="❤️"
              currentVal={player.hp}
              maxVal={player.maxHp}
              fillColor="#00D13B"
              borderColor="#D32F2F"
              size={30}
              tooltip="Hitpoints (Click to view Inventory/Eat)"
              onClick={() => setActiveTab("inventory")}
            />
          </div>

          {/* 2. Prayer Orb (Mid-Left of Minimap) */}
          <div style={{ position: "absolute", top: 36, left: -4, zIndex: 2 }}>
            <StatusOrb
              icon="✝️"
              currentVal={player.prayer}
              maxVal={player.maxPrayer}
              fillColor="#00E5FF"
              borderColor="#0288D1"
              size={30}
              tooltip="Prayer Points (Click to open Prayer Tab)"
              onClick={() => setActiveTab("prayer")}
            />
          </div>

          {/* 3. Run Energy Orb (Bottom-Left of Minimap) */}
          <div style={{ position: "absolute", top: 70, left: 8, zIndex: 2 }}>
            <StatusOrb
              icon="⚡"
              currentVal={player.runEnergy}
              maxVal={100}
              fillColor="#FFD700"
              borderColor="#2E7D32"
              size={28}
              tooltip="Run Energy"
            />
          </div>

          {/* 4. Special Attack Orb (Bottom-Right of Minimap) */}
          <div style={{ position: "absolute", top: 70, right: 10, zIndex: 2 }}>
            <StatusOrb
              icon="⚔️"
              currentVal={player.specEnergy ?? 100}
              maxVal={100}
              fillColor="#00E5FF"
              borderColor="#0D47A1"
              size={28}
              isActive={player.specActive}
              tooltip="Special Attack Energy (Click to Toggle Spec)"
              onClick={() => {
                setState(s => { s.player.specActive = !s.player.specActive; });
                forceUpdate();
              }}
            />
          </div>
        </div>
      </div>

      {/* === BOTTOM-LEFT: Chatbox === */}
      <Chatbox messages={state.chatLogs} width="240px" />

      {/* === BOTTOM-RIGHT: Unified Non-Overlapping HUD Panel & Tab Bar === */}
      <div style={{
        position: "absolute",
        bottom: 6,
        right: 6,
        zIndex: 30,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
      }}>
        {/* Content Drawer (sits cleanly ABOVE the tab bar) */}
        {isMainTabOpen && (
          <div style={{
            width: 228,
            maxHeight: 275,
            background: "linear-gradient(180deg, rgba(28, 20, 14, 0.98) 0%, rgba(16, 12, 8, 0.99) 100%)",
            border: "1.5px solid #8D6E63",
            borderBottom: "1px solid #4A3A2A",
            borderRadius: "6px 6px 0 0",
            overflowY: "auto",
            padding: 8,
            boxShadow: "0 -4px 16px rgba(0,0,0,0.85)",
            marginBottom: 2,
          }}>
            {/* Tab Header with Close Button */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, paddingBottom: 2, borderBottom: "1px solid #4A3A2A" }}>
              <span style={{ color: "#FFD700", fontSize: 8.5, fontWeight: "bold" }}>
                {MAIN_TABS.find(t => t.id === activeTab)?.icon} {MAIN_TABS.find(t => t.id === activeTab)?.label}
              </span>
              <button
                onClick={() => setActiveTab("")}
                style={{ background: "none", border: "none", color: "#FF4444", cursor: "pointer", fontSize: 10, fontWeight: "bold" }}
                title="Close Tab"
              >
                ✕
              </button>
            </div>

            {/* Inventory Tab */}
            {activeTab === "inventory" && (
              <div>
                <button
                  onClick={() => setShowHerbalismLab(true)}
                  style={{
                    width: "100%",
                    background: "linear-gradient(180deg, #00897B 0%, #004D40 100%)",
                    border: "1px solid #4DB6AC",
                    color: "#E0F2F1",
                    fontSize: 8,
                    fontWeight: "bold",
                    padding: "3px 0",
                    borderRadius: 3,
                    cursor: "pointer",
                    marginBottom: 4,
                  }}
                >
                  🧪 Open Herbalism Laboratory ⚗️
                </button>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2 }}>
                  {player.inventory.map((slot, i) => (
                    <div key={i} onClick={() => handleInvClick(i)} style={invSlotStyle} title={slot ? getItem(slot.itemId).name : `Empty (${i + 1})`}>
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

            {/* Worn Equipment Tab */}
            {activeTab === "worn_equipment" && (
              <div>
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

                {/* Follower Pet */}
                <div style={{ marginTop: 6, background: "rgba(0,0,0,0.4)", padding: 4, borderRadius: 3, border: "1px solid #4A3A2A" }}>
                  <span style={{ color: "#FFD700", fontSize: 8, fontWeight: "bold" }}>🐾 Follower Pet: </span>
                  <span style={{ color: player.activePet ? "#00FF80" : "#888", fontSize: 8 }}>
                    {player.activePet ? getItem(player.activePet).name : "None (Summon from inv)"}
                  </span>
                </div>
              </div>
            )}

            {/* Combat Tab */}
            {activeTab === "combat_stats" && (
              <div>
                <div style={{ color: "#FFF", fontSize: 7.5, marginBottom: 3 }}>Combat Level: <span style={{ color: "#FFEE33", fontWeight: "bold" }}>{player.combatLevel}</span></div>
                
                {/* Special Attack Bar */}
                <div style={{ marginBottom: 4, background: "rgba(0,0,0,0.5)", padding: 4, borderRadius: 4, border: "1px solid #4A3A2A" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                    <span style={{ color: "#FFD700", fontSize: 8, fontWeight: "bold" }}>⚡ SPECIAL ATTACK</span>
                    <span style={{ color: "#00E5FF", fontSize: 8, fontWeight: "bold" }}>{player.specEnergy ?? 100}%</span>
                  </div>
                  <div style={{ width: "100%", height: 6, background: "#1a1a0a", borderRadius: 3, overflow: "hidden", marginBottom: 4 }}>
                    <div style={{ width: `${player.specEnergy ?? 100}%`, height: "100%", background: "linear-gradient(90deg, #00C853, #00E5FF)" }} />
                  </div>

                  {weaponDef?.specialAttackCost ? (
                    <button
                      onClick={() => {
                        setState(s => { s.player.specActive = !s.player.specActive; });
                        forceUpdate();
                      }}
                      style={{
                        width: "100%",
                        padding: "3px 0",
                        background: player.specActive ? "linear-gradient(180deg, #00C853 0%, #007E33 100%)" : "#2A1E14",
                        border: player.specActive ? "1.5px solid #00FF80" : "1px solid #5A442E",
                        color: player.specActive ? "#FFF" : "#FFD700",
                        fontSize: 8,
                        fontWeight: "bold",
                        cursor: "pointer",
                        borderRadius: 3,
                      }}
                    >
                      {player.specActive ? `⚡ SPEC ACTIVE: ${weaponDef.specialAttackName}` : `Activate Spec (${weaponDef.specialAttackCost}%)`}
                    </button>
                  ) : (
                    <div style={{ color: "#888", fontSize: 7, textAlign: "center" }}>
                      Equip Dragon weaponry or Godblade for special attacks!
                    </div>
                  )}
                </div>

                {/* Slayer Active Bounty Banner */}
                {player.slayerTask && (
                  <div style={{ marginBottom: 4, background: "rgba(224,64,251,0.12)", border: "1px solid #AB47BC", padding: 4, borderRadius: 3 }}>
                    <div style={{ color: "#E040FB", fontSize: 7.5, fontWeight: "bold" }}>🗡️ Slayer Bounty</div>
                    <div style={{ color: "#FFF", fontSize: 7 }}>
                      {player.slayerTask.countRemaining}/{player.slayerTask.totalCount} {player.slayerTask.monsterName}
                    </div>
                  </div>
                )}

                <div style={{ color: "#FFF", fontSize: 7.5, marginBottom: 2 }}>Combat Style:</div>
                {(["ACCURATE", "AGGRESSIVE", "DEFENSIVE"] as const).map(style => (
                  <button
                    key={style}
                    onClick={() => { setState(s => { s.player.combatStyle = style; }); forceUpdate(); }}
                    style={{
                      display: "block", width: "100%", padding: "2px 4px", marginBottom: 2,
                      color: "#FFF", fontSize: 7.5, cursor: "pointer", borderRadius: 3,
                      background: player.combatStyle === style ? "#4a3a2a" : "#2a2a1a",
                      border: player.combatStyle === style ? "1px solid #FFEE33" : "1px solid #555",
                    }}
                  >
                    {style}
                  </button>
                ))}
              </div>
            )}

            {/* Magic Tab */}
            {activeTab === "magic_spellbook" && (
              <div>
                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {[
                    { id: "wind_strike", name: "Wind Strike", icon: "💨", desc: "1 Air, 1 Mind rune", max: "8 dmg", color: "#81D4FA" },
                    { id: "fire_blast", name: "Fire Blast", icon: "🔥", desc: "4 Fire, 3 Air, 1 Chaos", max: "18 dmg", color: "#FF7043" },
                    { id: "glacial_barrage", name: "Glacial Barrage", icon: "❄️", desc: "6 Water, 4 Death, 2 Blood", max: "30 dmg + Freeze", color: "#00E5FF" },
                  ].map(spell => {
                    const isAutocasting = player.autocastSpell === spell.id;
                    return (
                      <div
                        key={spell.id}
                        onClick={() => {
                          setState(s => {
                            s.player.autocastSpell = isAutocasting ? null : spell.id;
                          });
                          forceUpdate();
                        }}
                        style={{
                          background: isAutocasting ? "rgba(0, 229, 255, 0.25)" : "#1C1610",
                          border: isAutocasting ? "1.5px solid #00E5FF" : "1px solid #4A3A2A",
                          borderRadius: 3,
                          padding: "3px 5px",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ color: spell.color, fontSize: 8, fontWeight: "bold" }}>
                            {spell.icon} {spell.name}
                          </span>
                          <span style={{ fontSize: 7, color: isAutocasting ? "#00FF80" : "#AAA", fontWeight: "bold" }}>
                            {isAutocasting ? "AUTOCASTING" : spell.max}
                          </span>
                        </div>
                        <div style={{ color: "#888", fontSize: 6.5 }}>{spell.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lantern Sigils & Oaths Tab */}
            {activeTab === "prayer" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #4A3A2A", paddingBottom: 3 }}>
                  <span style={{ color: "#FFD700", fontSize: 8, fontWeight: "bold" }}>
                    🕯️ Radiance: {player.prayer}/{player.maxPrayer}
                  </span>
                  <span style={{ color: "#AAA", fontSize: 7 }}>
                    Active: {(player.activeSigils ?? []).length}
                  </span>
                </div>
                <div style={{ maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 }}>
                  {[
                    { id: "sigil_hearth", name: "Sigil of the Hearth", emoji: "🕯️", levelReq: 1, desc: "Restores +2 HP every 5 ticks while active.", color: "#FFB74D" },
                    { id: "sigil_cinder", name: "Cinderstrike Oath", emoji: "🔥", levelReq: 10, desc: "Imbues strikes with burning embers (+15% Dmg).", color: "#FF5722" },
                    { id: "sigil_iron_ward", name: "Iron Ward", emoji: "🛡️", levelReq: 20, desc: "Hardens resolve (+25% Armor & +8% Damage Reduction).", color: "#90CAF9" },
                    { id: "sigil_sylvan_eye", name: "Sylvan Eagle Eye", emoji: "🦅", levelReq: 30, desc: "Eagle focus (+20% Ranged & +8% Crit Chance).", color: "#66BB6A" },
                    { id: "sigil_astral_surge", name: "Astral Surge", emoji: "✨", levelReq: 40, desc: "Celestial ether amplifying magical surge by +25%.", color: "#BA68C8" },
                    { id: "sigil_ninth_oath", name: "The Ninth Oath", emoji: "👑", levelReq: 50, desc: "Mastery: +10% Crit, +10% Damage Reduction, Void Shield.", color: "#FFD700" },
                  ].map(sigil => {
                    const oathLvl = player.skills["prayer"]?.level ?? 1;
                    const isUnlocked = oathLvl >= sigil.levelReq;
                    const isActive = (player.activeSigils ?? []).includes(sigil.id);

                    return (
                      <div
                        key={sigil.id}
                        onClick={() => {
                          if (!isUnlocked) {
                            addChat(state, `Requires Oathkeeping / Prayer level ${sigil.levelReq}!`, "#FF4444");
                            return;
                          }
                          if (player.prayer <= 0 && !isActive) {
                            addChat(state, "You have no Oath Radiance left! Visit a town shrine or drink a potion.", "#FF4444");
                            return;
                          }
                          setState(s => {
                            const act = s.player.activeSigils ?? [];
                            if (act.includes(sigil.id)) {
                              s.player.activeSigils = act.filter(id => id !== sigil.id);
                            } else {
                              s.player.activeSigils = [...act, sigil.id];
                            }
                          });
                          if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
                          forceUpdate();
                        }}
                        style={{
                          background: isActive
                            ? "linear-gradient(180deg, #3E2B1E 0%, #20150D 100%)"
                            : isUnlocked ? "#17120E" : "#110D0A",
                          border: isActive ? `1.5px solid ${sigil.color}` : isUnlocked ? "1px solid #4A3A2A" : "1px dashed #2A2018",
                          boxShadow: isActive ? `0 0 8px ${sigil.color}55` : "none",
                          borderRadius: 4,
                          padding: "4px 6px",
                          cursor: isUnlocked ? "pointer" : "not-allowed",
                          opacity: isUnlocked ? 1 : 0.45,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          userSelect: "none",
                        }}
                      >
                        <span style={{ fontSize: 16 }}>{sigil.emoji}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ color: isActive ? sigil.color : "#FFF", fontSize: 7.5, fontWeight: "bold" }}>
                              {sigil.name}
                            </span>
                            <span style={{ color: isUnlocked ? (isActive ? "#00FF80" : "#888") : "#FF4444", fontSize: 6.5, fontWeight: "bold" }}>
                              {isUnlocked ? (isActive ? "ACTIVE" : `Lvl ${sigil.levelReq}`) : `Lvl ${sigil.levelReq}`}
                            </span>
                          </div>
                          <div style={{ color: "#AAA", fontSize: 6.5, lineHeight: 1.2, marginTop: 1 }}>
                            {sigil.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stats Tab */}
            {activeTab === "skills" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "2px 4px" }}>
                {[...SKILLS, ...newSkillDefs()].map(skill => {
                  const s = player.skills[skill.id];
                  if (!s) return null;
                  const level = getLevelForXp(s.xp);
                  return (
                    <div key={skill.id} style={{ display: "flex", alignItems: "center", gap: 2, padding: "1px 0" }} title={`${skill.name}: ${s.xp.toLocaleString()} XP`}>
                      <span style={{ fontSize: 9 }}>{skill.iconEmoji}</span>
                      <span style={{ color: "#FFF", fontSize: 7, width: 42, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{skill.name}</span>
                      <span style={{ color: "#FFEE33", fontSize: 7.5, fontWeight: "bold" }}>{level}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quests Tab */}
            {activeTab === "quest_journal" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ color: "#FFD700", fontSize: 8, fontWeight: "bold" }}>📜 Quests</span>
                  <span style={{ color: "#00FF80", fontSize: 7.5, fontWeight: "bold" }}>⭐ {player.questPoints ?? 0} QP</span>
                  <button
                    onClick={() => setShowJournal(true)}
                    style={{ background: "#4A3A2A", border: "1px solid #FFD700", color: "#FFD700", fontSize: 7.5, fontWeight: "bold", padding: "2px 6px", borderRadius: 3, cursor: "pointer" }}>
                    Open Journal
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {[
                    {
                      id: "starter_isle",
                      name: "🗺️ Starter Isle",
                      status: (player.tutorialStep ?? 0) >= 8 || player.quests.starter_isle === 100 ? "Completed" : "In Progress",
                      color: (player.tutorialStep ?? 0) >= 8 ? "#4CAF50" : "#FF9800",
                      reward: "Access to Mainland",
                    },
                    {
                      id: "cooks_errand",
                      name: "👨‍🍳 The Cook's Errand",
                      status: player.quests.cooks_errand === 100 ? "Completed" : player.quests.cooks_errand === 1 ? "In Progress" : "Not Started",
                      color: player.quests.cooks_errand === 100 ? "#4CAF50" : player.quests.cooks_errand === 1 ? "#FF9800" : "#FF4444",
                      reward: "+1 QP • 500 Cooking XP • Coins",
                    },
                    {
                      id: "restless_spirit",
                      name: "👻 The Restless Spirit",
                      status: player.quests.restless_spirit === 100 ? "Completed" : player.quests.restless_spirit === 1 ? "In Progress" : "Not Started",
                      color: player.quests.restless_spirit === 100 ? "#4CAF50" : player.quests.restless_spirit === 1 ? "#FF9800" : "#FF4444",
                      reward: "+1 QP • 1,125 Prayer XP • Amulet",
                    },
                    {
                      id: "embermaw_quest",
                      name: "🐲 Embermaw's Fall",
                      status: player.quests.embermaw_quest === 100 ? "Completed" : player.quests.embermaw_quest >= 1 ? "In Progress" : "Not Started",
                      color: player.quests.embermaw_quest === 100 ? "#4CAF50" : player.quests.embermaw_quest >= 1 ? "#FF9800" : "#FF4444",
                      reward: "+2 QP • Dragon Scimitar & Armor",
                    },
                  ].map(q => (
                    <div key={q.id} style={{ background: "#1C1610", padding: "3px 5px", borderRadius: 3, border: "1px solid #4A3A2A" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ color: q.color, fontSize: 7.5, fontWeight: "bold" }}>{q.name}</span>
                        <span style={{ color: q.color, fontSize: 6.5, fontWeight: "bold" }}>{q.status}</span>
                      </div>
                      <div style={{ color: "#888", fontSize: 6.5 }}>{q.reward}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Quick Combat Action Belt */}
        <div style={{
          display: "flex",
          gap: 4,
          marginBottom: 3,
          background: "rgba(18, 14, 10, 0.94)",
          border: "1px solid #4A3A2A",
          borderRadius: 6,
          padding: "3px 4px",
          touchAction: "manipulation",
          userSelect: "none",
        }}>
          {/* Quick Eat */}
          <button
            onClick={() => {
              const idx = player.inventory.findIndex(s => {
                if (!s) return false;
                const it = getItem(s.itemId);
                return it && (it.isConsumable || it.healAmount) && !it.isPotion;
              });
              if (idx >= 0) {
                setState(s => { consumeItem(s, idx); });
                if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
                forceUpdate();
              }
            }}
            style={{
              background: "linear-gradient(180deg, #3E2723 0%, #21120D 100%)",
              border: "1px solid #FF7043",
              color: "#FFF",
              borderRadius: 4,
              padding: "4px 8px",
              minHeight: 32,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontSize: 10,
              fontWeight: "bold",
            }}
            title="Quick Eat Food"
          >
            <span>🍗</span>
            <span>Eat</span>
          </button>

          {/* Quick Potion */}
          <button
            onClick={() => {
              const idx = player.inventory.findIndex(s => {
                if (!s) return false;
                const it = getItem(s.itemId);
                return it && (it.isPotion || s.itemId.includes("potion") || s.itemId.includes("brew"));
              });
              if (idx >= 0) {
                setState(s => { consumeItem(s, idx); });
                if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
                forceUpdate();
              }
            }}
            style={{
              background: "linear-gradient(180deg, #01579B 0%, #002f56 100%)",
              border: "1px solid #29B6F6",
              color: "#FFF",
              borderRadius: 4,
              padding: "4px 8px",
              minHeight: 32,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontSize: 10,
              fontWeight: "bold",
            }}
            title="Quick Drink Potion"
          >
            <span>🧪</span>
            <span>Potion</span>
          </button>

          {/* Quick Special Attack / Oath Power */}
          <button
            onClick={() => {
              setState(s => { s.player.specActive = !s.player.specActive; });
              if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
              forceUpdate();
            }}
            style={{
              background: player.specActive
                ? "linear-gradient(180deg, #F57F17 0%, #E65100 100%)"
                : "linear-gradient(180deg, #372A1C 0%, #1F1710 100%)",
              border: player.specActive ? "1.5px solid #FFD700" : "1px solid #5A442E",
              color: player.specActive ? "#FFF" : "#FFD700",
              boxShadow: player.specActive ? "0 0 8px rgba(255,215,0,0.6)" : "none",
              borderRadius: 4,
              padding: "4px 8px",
              minHeight: 32,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontSize: 10,
              fontWeight: "bold",
            }}
            title="Toggle Special Attack / Oath Power"
          >
            <span>⚡</span>
            <span>Spec {player.specEnergy ?? 100}%</span>
          </button>
        </div>

        {/* Permanently Visible Main Gameplay Tab Buttons Row */}
        <div style={{
          display: "flex",
          gap: 2,
          background: "rgba(20, 16, 12, 0.96)",
          border: "1.5px solid #5A442E",
          borderRadius: isMainTabOpen ? "0 0 6px 6px" : "6px",
          padding: "2px 3px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.75)",
        }}>
          {MAIN_TABS.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => toggleTab(tab.id)}
                style={{
                  background: isActive ? "linear-gradient(180deg, #5A442E 0%, #2D2015 100%)" : "transparent",
                  border: isActive ? "1.5px solid #FFD700" : "1.5px solid transparent",
                  borderRadius: 4,
                  padding: "3px 4px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 1,
                  minWidth: 26,
                  boxShadow: isActive ? "0 0 6px rgba(255, 215, 0, 0.4)" : "none",
                }}
                title={tab.label}
              >
                <span style={{ fontSize: 13 }}>{tab.icon}</span>
                <span style={{ color: isActive ? "#FFD700" : "#AAA", fontSize: 6.5, fontWeight: "bold" }}>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Utility Tab Modals (Options, Music Player, Emotes) */}
      {isUtilityTabOpen && (
        <div style={{
          position: "absolute",
          top: 36,
          left: 6,
          width: 235,
          background: "linear-gradient(180deg, rgba(28, 20, 14, 0.98) 0%, rgba(16, 12, 8, 0.99) 100%)",
          border: "1.5px solid #8D6E63",
          borderRadius: 6,
          padding: 8,
          zIndex: 35,
          boxShadow: "0 8px 24px rgba(0,0,0,0.85)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, borderBottom: "1px solid #4A3A2A", paddingBottom: 2 }}>
            <span style={{ color: "#FFD700", fontSize: 8.5, fontWeight: "bold" }}>
              {UTILITY_TABS.find(t => t.id === activeTab)?.icon} {UTILITY_TABS.find(t => t.id === activeTab)?.label}
            </span>
            <button aria-label="Close" onClick={() => setActiveTab("")} style={{ background: "none", border: "none", color: "#FF4444", cursor: "pointer", fontSize: 10, fontWeight: "bold" }}>✕</button>
          </div>

          {activeTab === "music_player" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, background: "#120D0A", padding: "4px 6px", borderRadius: 4, border: "1px solid #4A3A2A" }}>
                <div>
                  <span style={{ color: "#00E5FF", fontSize: 8, fontWeight: "bold" }}>Now Playing: </span>
                  <span style={{ color: "#FFF", fontSize: 8 }}>{currentTrackPlaying}</span>
                </div>
                <button
                  onClick={() => {
                    const newMute = !isMuted;
                    setIsMuted(newMute);
                    soundEngine.setMuted(newMute);
                  }}
                  style={{
                    background: isMuted ? "#B71C1C" : "#2E7D32",
                    border: "none",
                    color: "#FFF",
                    fontSize: 7.5,
                    fontWeight: "bold",
                    padding: "2px 6px",
                    borderRadius: 3,
                    cursor: "pointer",
                  }}
                >
                  {isMuted ? "🔇 Unmute" : "🔊 Mute"}
                </button>
              </div>

              {/* Volume sliders */}
              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "#AAA", fontSize: 7 }}>Music Volume</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={musicVol}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setMusicVol(v);
                      soundEngine.setMusicVolume(v);
                    }}
                    style={{ width: 110, accentColor: "#FFD700" }}
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "#AAA", fontSize: 7 }}>SFX Volume</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={sfxVol}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setSfxVol(v);
                      soundEngine.setSfxVolume(v);
                    }}
                    style={{ width: 110, accentColor: "#00E5FF" }}
                  />
                </div>
              </div>

              {/* Track list */}
              <div style={{ maxHeight: 130, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
                {MUSIC_TRACKS.map(t => {
                  const isCurrent = currentTrackPlaying.replace(/\s+/g, "") === t.id.replace(/\s+/g, "");
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setCurrentTrackPlaying(t.name);
                        soundEngine.startBackgroundMusic(t.id);
                      }}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: isCurrent ? "#3A2A1A" : "#120D0A",
                        border: isCurrent ? "1px solid #FFD700" : "1px solid #33271C",
                        padding: "3px 6px",
                        borderRadius: 3,
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ fontSize: 10 }}>{t.emoji}</span>
                        <span style={{ color: isCurrent ? "#FFD700" : "#FFF", fontSize: 7.5, fontWeight: isCurrent ? "bold" : "normal" }}>
                          {t.name}
                        </span>
                      </div>
                      <span style={{ color: "#888", fontSize: 6.5 }}>{t.area}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div>
              <button
                onClick={() => setShowAdvanced(true)}
                style={{
                  width: "100%", background: "#5a4833", border: "1px solid #FFEE33",
                  color: "#FFEE33", fontSize: 8, fontWeight: "bold", padding: "4px 2px",
                  borderRadius: 3, cursor: "pointer", marginBottom: 6,
                }}
              >
                ⚙️ OPEN ADVANCED CONFIG
              </button>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {[
                  { key: "trueTile", label: "📍 Player True Tile" },
                  { key: "groundItems", label: "🎒 Ground Items labels" },
                  { key: "entityHider", label: "👥 Entity Hider toggle" },
                  { key: "xpTracker", label: "📊 XP Tracker widget" },
                ].map(item => {
                  const enabled = settings.plugins[item.key as keyof typeof settings.plugins];
                  return (
                    <div
                      key={item.key}
                      onClick={() => togglePlugin(item.key as keyof typeof settings.plugins)}
                      style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        background: "#120D0A", padding: "3px 4px", borderRadius: 2,
                        cursor: "pointer", fontSize: 7, border: "1px solid #42372A",
                      }}
                    >
                      <span style={{ color: "#C0B29F" }}>{item.label}</span>
                      <span style={{ color: enabled ? "#00FF44" : "#FF3333", fontWeight: "bold" }}>
                        {enabled ? "ON" : "OFF"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "emotes" && (
            <div style={{ color: "#AAA", fontSize: 7.5, textAlign: "center", padding: 12 }}>
              Single-player: emotes play on this device only.
            </div>
          )}
        </div>
      )}

      {showHerbalismLab && (
        <HerbalismDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowHerbalismLab(false)}
        />
      )}

      {showRiddleDialog && (
        <RiddleScrollDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowRiddleDialog(false)}
        />
      )}

      {showHouseBuilder && (
        <HouseBuilderDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowHouseBuilder(false)}
        />
      )}

      {showExpeditionDialog && (
        <ExpeditionDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowExpeditionDialog(false)}
        />
      )}

      {showPetDialog && (
        <PetMenagerieDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowPetDialog(false)}
        />
      )}

      {showMarket && (
        <GrandMarketDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowMarket(false)}
        />
      )}

      {showEmbermawQuest && (
        <EmbermawQuestDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowEmbermawQuest(false)}
        />
      )}

      {showHonours && (
        <BattleHonoursDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowHonours(false)}
        />
      )}

      {showAlbum && (
        <TreasureAlbumDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowAlbum(false)}
        />
      )}

      {showGuild && (
        <GuildHallDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowGuild(false)}
        />
      )}

      {showCrypts && (
        <SunkenCryptsDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowCrypts(false)}
        />
      )}

      {showThorns && (
        <ThornsRaidDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowThorns(false)}
        />
      )}

      {showRecords && (
        <YourRecordsDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowRecords(false)}
        />
      )}

      {showJournal && (
        <QuestJournalDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => setShowJournal(false)} />
      )}
      {showBounties && (
        <BountyBoardDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => setShowBounties(false)} />
      )}
      {showCharacter && (
        <CharacterSheet player={{ ...player, activeTitle: player.activeTitle ?? undefined }} equipBonus={equipmentBonusAccessor(player)} onClose={() => setShowCharacter(false)} />
      )}
      {showLoot && (
        <LootUI player={player} onClose={() => setShowLoot(false)} />
      )}
      {casketPrompt && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 90,
          background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{
            background: "#251E17", border: "2px solid #FFD700", borderRadius: 8,
            width: "min(94vw, 400px)", maxHeight: "85%", display: "flex", flexDirection: "column",
            boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
          }}>
            <div style={{ padding: "8px 12px", borderBottom: "1px solid #4a3a2a", color: "#FFD700", fontWeight: "bold", fontSize: 12 }}>
              🎁 {getItem(casketPrompt).name} — printed odds
            </div>
            <div style={{ overflowY: "auto", padding: 10 }}>
              <div style={{ color: "#AAA", fontSize: 10, marginBottom: 6 }}>
                Earned from riddle scrolls. Every chance below is exactly as rolled — no purchases, no surprises.
              </div>
              {casketOddsText(casketPrompt).map((row, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "3px 0", borderBottom: "1px solid #3a3a2a" }}>
                  <span style={{ color: "#FFF", fontSize: 10.5 }}>{row.label}</span>
                  <span style={{ color: "#00E5FF", fontSize: 10, whiteSpace: "nowrap" }}>{row.odds}</span>
                </div>
              ))}
              <button
                onClick={() => { setState(s => { openCasketItem(s, casketPrompt); }); setCasketPrompt(null); forceUpdate(); }}
                style={{ width: "100%", marginTop: 10, padding: "8px 0", background: "linear-gradient(180deg, #4CAF50 0%, #2E7D32 100%)", border: "1px solid #81C784", color: "#FFF", fontSize: 12, fontWeight: "bold", cursor: "pointer", borderRadius: 4 }}>
                🎁 Open casket
              </button>
              <button
                onClick={() => setCasketPrompt(null)}
                style={{ width: "100%", marginTop: 6, padding: "8px 0", background: "#2a2a1a", border: "1px solid #4a3a2a", color: "#AAA", fontSize: 11, cursor: "pointer", borderRadius: 4 }}>
                Keep it for later
              </button>
            </div>
          </div>
        </div>
      )}
      {player.storyToast && Date.now() - player.storyToast.at < 6000 && (
        <div style={{
          position: "absolute", top: "18%", left: "50%", transform: "translateX(-50%)", zIndex: 60,
          background: "linear-gradient(180deg, rgba(46,32,14,0.97) 0%, rgba(24,16,8,0.97) 100%)",
          border: "2px solid #FFD700", borderRadius: 8, padding: "10px 18px", textAlign: "center",
          boxShadow: "0 8px 30px rgba(0,0,0,0.85)", pointerEvents: "none", maxWidth: "92%",
        }}>
          <div style={{ color: "#00FF80", fontSize: 13, fontWeight: 900 }}>🎉 Quest Complete!</div>
          <div style={{ color: "#FFD700", fontSize: 12, fontWeight: "bold" }}>{player.storyToast.title}</div>
          {guildRank(player).current && (
            <div style={{ color: "#E040FB", fontSize: 9 }}>Guild rank: {rankName(guildRank(player).current)}</div>
          )}
        </div>
      )}
      {showAdvanced && (
        <SettingsModal
          onClose={() => setShowAdvanced(false)}
          onSettingsChanged={onSettingsChanged}
        />
      )}
    </>
  );
};

const invSlotStyle: React.CSSProperties = {
  width: "100%", aspectRatio: "1", background: "rgba(20,15,10,0.85)",
  border: "1px solid #423525", borderRadius: 3,
  display: "flex", alignItems: "center", justifyContent: "center",
  position: "relative", cursor: "pointer",
};

const equipSlotStyle: React.CSSProperties = {
  width: "100%", aspectRatio: "1", background: "rgba(20,15,10,0.85)",
  border: "1px solid #423525", borderRadius: 3,
  display: "flex", alignItems: "center", justifyContent: "center",
  cursor: "pointer",
};

const stackCountStyle: React.CSSProperties = {
  position: "absolute", top: 1, left: 2, color: "#FFD700",
  fontSize: 7, fontWeight: "bold", textShadow: "1px 1px 1px #000",
};
