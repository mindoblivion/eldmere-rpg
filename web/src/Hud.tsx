import React, { useState, useEffect, useRef } from "react";
import type { GameState, WorldEntity } from "./engine";
import { activeObjective, journalViewModel, worldFlavor, guildRank, rankName, storyComplete, nextEndgameGoal, claimDailyBlessing, claimDailyObjective, dailyOathView, dailyOathCoinsForStreak, lanternState, lanternSummary as worldLanternSummary } from "./storyEngine";
import { CharacterSheet } from "./components/CharacterSheet";
import { ItemSprite } from "./components/ItemSprite";
import { LootUI } from "./components/LootUI";
import { isCasketItem, casketOddsText, openCasketItem } from "./lootEngine";
import { equipmentBonusAccessor, newSkillDefs } from "./engine";
import { weakestDefenceStyle, SKILL_GUIDE } from "./characterStats";
import { getLevelForXp, getXpForLevel, SKILLS, COMBAT_NPCS } from "./data/gameConfig";
import { getItem } from "./data/items";
import type { EquipmentSlot } from "./types";
import { equipItem, unequipItem, consumeItem, findPathBeside, equipTutorialDagger, cleanHerb, addChat, equipBestGear, eatBestFood, dropInventoryItem, homeTeleport, isBoundItem, countItem, swapInventorySlots, burnLog, carveYewBow, FIREMAKING_XP, toggleLantern, placeLantern, retrieveLantern, stepSideways, armParry, drinkOathFlask, setDifficulty, armSigilArt, toggleSpecialAttack } from "./engine";
import { difficultyFor, flaskMaxFor, flaskHealFor, FLASK_COOLDOWN_TICKS } from "./kindled";
import { sigilArtById, ART_TICK_SECONDS } from "./sigilArts";
import { lanternSummary, tileDist, MAX_PLACED } from "./lantern";
import { memorialLines } from "./oathModes";
import { sidewaysSummary, nextEchoAtTicks, isGloomSafeZone } from "./sideways";
import { shrineSummary } from "./shrines";
import { StatusOrb } from "./components/StatusOrb";
import { Minimap } from "./components/Minimap";
import { t } from "./i18n";
import { Chatbox } from "./components/Chatbox";
import { SettingsModal } from "./components/SettingsModal";
import { AppearanceModal } from "./components/AppearanceModal";
import { HeroFigure } from "./components/HeroFigure";
import { pushBackHandler } from "./backStack";
import { HerbalismDialog, RiddleScrollDialog, HouseBuilderDialog, ExpeditionDialog, PetMenagerieDialog, GrandMarketDialog, BattleHonoursDialog, TreasureAlbumDialog, GuildHallDialog, SunkenCryptsDialog, ThornsRaidDialog, YourRecordsDialog, QuestJournalDialog, BountyBoardDialog, ArtisanWorkshopDialog, ZoneMapDialog } from "./Dialogs";
import { soundEngine } from "./audio";
import { stopNpcVoice } from "./npcVoice";
import { openRiddleScroll, openRewardCasket, changeZone, summonPet } from "./engine";
import type { GameSettings } from "./settings";
import {
  bannerTop as bannerTopFor,
  targetPanelHeight as panelHeightFor,
  utilityPanelFrame,
  TOAST_BOTTOM,
} from "./hudLayout";

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  activeTab: string;
  setActiveTab: (t: string) => void;
  settings: GameSettings;
  onSettingsChanged: (s: GameSettings) => void;
  /** Same act-on-arrival path as tapping the entity (talk/shop/fight). */
  onEntityClick?: (entity: WorldEntity) => void;
}

// Plain labels first (Bag/Gear/Magic/Oaths/Skills/Quests); the OSRS-style
// names (Inv, Sigils...) live in tooltips, not as minute-one jargon.
const MAIN_TABS = [
  { id: "inventory", icon: "🎒", label: "Bag", title: "Bag — your inventory" },
  { id: "worn_equipment", icon: "🛡️", label: "Gear", title: "Gear — equipment you are wearing" },
  { id: "combat_stats", icon: "⚔️", label: "Combat", title: "Combat — style, special attack, fight-back" },
  { id: "magic_spellbook", icon: "🧙", label: "Magic", title: "Magic — spells and Home Teleport" },
  { id: "prayer", icon: "🕯️", label: "Oaths", title: "Lantern Sigils (Oaths) — buffs powered by Radiance" },
  { id: "skills", icon: "📊", label: "Skills", title: "Skills — levels and XP" },
  { id: "quest_journal", icon: "📜", label: "Quests", title: "Quests — journal and oath points" },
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
  { id: "Caldera", name: "Caldera (Ember Caves)", area: "Emberkin Wave Arena", emoji: "🌋" },
  { id: "Dragonfire", name: "Dragonfire", area: "Cindervale Volcano Crypt", emoji: "🐲" },
  { id: "Warpath", name: "Warpath", area: "Slayer Crypt & Grimjaw Den", emoji: "⚔️" },
  { id: "Spooky", name: "Spooky", area: "Restless Graveyard Crypt", emoji: "💀" },
  { id: "Garden", name: "Garden", area: "Farming Allotments", emoji: "🌱" },
];

function countCoins(player: any): number {
  return player.inventory.reduce((sum: number, s: any) => sum + (s?.itemId === "coins" ? s.amount : 0), 0);
}

// One card for the quest reward. The HUD draws it from the real story toast or
// from the HUD test button, so both paths share one shape.
const QuestToast: React.FC<{
  toast: { title: string; qp?: number; coins?: number; item?: string; titleUnlocked?: string };
  top: number;
  compact: boolean;
  short: boolean;
  fs: (n: number) => number;
  guildLabel?: string | null;
  rightAlign: boolean;
}> = ({ toast, top, compact, short, fs, guildLabel, rightAlign }) => {
  // A 640x360 screen has no free centre: banner and enemy panel take the top
  // band, the chat owns the bottom left and the tab bar the bottom right. The
  // card docks just above the tab bar on the right, as one title row plus one
  // badge row, so it covers no button and no chat line.
  const tight = rightAlign;
  return (
  <div data-hud="toast" role="status" style={{
    position: "absolute",
    // Under the banner, and under the target panel when a fight is on.
    top: tight ? undefined : top,
    bottom: tight ? `calc(${TOAST_BOTTOM}px + env(safe-area-inset-bottom))` : undefined,
    // Right of the chat, which ends near 240px on the narrow layouts.
    left: tight ? "auto" : "50%",
    right: tight ? "calc(8px + env(safe-area-inset-right))" : "auto",
    transform: tight ? "translateY(-6px)" : "translateX(-50%)",
    zIndex: 60,
    background: "linear-gradient(180deg, rgba(46,32,14,0.97) 0%, rgba(24,16,8,0.97) 100%)",
    border: tight ? "1px solid #E0A458" : "2px solid #E0A458", borderRadius: 10,
    padding: tight ? "0px 6px" : (compact || short ? "7px 10px" : "12px 20px"),
    textAlign: "center",
    boxShadow: "0 10px 36px rgba(0,0,0,0.85), 0 0 22px rgba(224,164,88,0.35)", pointerEvents: "none",
    maxWidth: tight ? "calc(100vw - 268px)" : (compact || short ? "min(94%, 520px)" : "92%"),
    // The centred card pops in from the middle. The docked card is anchored
    // on its right edge, so the same keyframes would throw it half its width
    // to the left for a moment and put it over the chat.
    animation: tight ? "eld-pop-right 220ms ease-out" : "eld-pop 220ms ease-out",
  }}>
    <div style={{
      color: "#8FBC6A", fontSize: fs(tight ? 8 : (compact || short ? 13 : 16)),
      lineHeight: tight ? "8px" : undefined,
      fontWeight: 900, letterSpacing: 0.5,
      whiteSpace: tight ? "nowrap" : undefined,
      overflow: tight ? "hidden" : undefined,
      textOverflow: tight ? "ellipsis" : undefined,
    }}>
      🎉 Quest Complete!{tight && <span style={{ color: "#E0A458" }}> {toast.title}</span>}
    </div>
    {!tight && (
      <div style={{ color: "#E0A458", fontSize: fs(compact || short ? 11 : 13), fontWeight: "bold", marginTop: 1 }}>{toast.title}</div>
    )}
    <div style={{ display: "flex", gap: tight ? 2 : (compact || short ? 3 : 6), justifyContent: "center", flexWrap: "wrap", marginTop: tight ? 0 : (compact || short ? 3 : 4) }}>
      {typeof toast.qp === "number" && (
        <span style={{ background: "rgba(143,188,106,0.12)", border: "1px solid #8FBC6A", color: "#8FBC6A", fontSize: fs(tight ? 9 : (compact || short ? 10 : 11)), lineHeight: tight ? "11px" : undefined, fontWeight: "bold", padding: tight ? "0px 3px" : "1px 6px", borderRadius: 10 }}>⭐ +{toast.qp} oath pts</span>
      )}
      {!!toast.coins && (
        <span style={{ background: "rgba(224,164,88,0.12)", border: "1px solid #E0A458", color: "#E0A458", fontSize: fs(tight ? 9 : (compact || short ? 10 : 11)), lineHeight: tight ? "11px" : undefined, fontWeight: "bold", padding: tight ? "0px 3px" : "1px 6px", borderRadius: 10 }}>🪙 +{toast.coins}</span>
      )}
      {toast.item && (
        <span style={{ background: "rgba(224,64,251,0.12)", border: "1px solid #E040FB", color: "#63C7B2", fontSize: fs(tight ? 9 : (compact || short ? 10 : 11)), lineHeight: tight ? "11px" : undefined, fontWeight: "bold", padding: tight ? "0px 3px" : "1px 6px", borderRadius: 10 }}>🎁 {toast.item}</span>
      )}
      {toast.titleUnlocked && (
        <span style={{ background: "rgba(224,164,88,0.12)", border: "1px solid #E0A458", color: "#E0A458", fontSize: fs(tight ? 9 : (compact || short ? 10 : 11)), lineHeight: tight ? "11px" : undefined, fontWeight: "bold", padding: tight ? "0px 3px" : "1px 6px", borderRadius: 10 }}>👑 {toast.titleUnlocked}</span>
      )}
    </div>
    {guildLabel && !tight && (
      <div style={{ color: "#63C7B2", fontSize: fs(9), marginTop: compact || short ? 2 : 4 }}>Guild rank: {guildLabel}</div>
    )}
  </div>
  );
};

export const Hud: React.FC<Props> = ({ state, setState, forceUpdate, activeTab, setActiveTab, settings, onSettingsChanged, onEntityClick }) => {
  const player = state.player;
  const slottedArt = sigilArtById(player.sigilArts?.slotted);
  const isMainTabOpen = MAIN_TABS.some(t => t.id === activeTab);
  const isUtilityTabOpen = UTILITY_TABS.some(t => t.id === activeTab);
  const [showAdvanced, setShowAdvanced] = useState(false);
  // Phone layout: below this width the toolbar, banner and bottom bar need
  // less room, or they overlap each other.
  const [vw, setVw] = useState<number>(() => (typeof window !== "undefined" ? window.innerWidth : 1024));
  const [vh, setVh] = useState<number>(() => (typeof window !== "undefined" ? window.innerHeight : 768));
  useEffect(() => {
    const onResize = () => { setVw(window.innerWidth); setVh(window.innerHeight); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const compact = vw < 560;
  // The shipped Android build is landscape-locked, so a phone is often WIDE
  // but shallow (860x400). Width alone cannot see that: the action row wrapped
  // to three lines and covered the world.
  const short = vh < 520;
  // Narrow short-landscape phones need separate target and toast lanes.
  const compactLandscapeLane = short && vw >= 560 && vw <= 699;
  // Narrowest phones: the 7-tab row reaches the chat's filter buttons, so the
  // chat has to start above it (see the BOTTOM-LEFT block below).
  const tiny = vw < 420;
  // Phone (short landscape or narrow): top tabs collapse behind More and
  // chat starts as a one-line pill, so most of 844x390 stays world.
  const phone = compact || short;
  const [chatOpen, setChatOpen] = useState(false);
  // Text size from Options. A missing or unknown value means normal.
  // Below 400px wide the banner already runs close to the minimap column, so
  // the largest step is capped there.
  const textChoice = (settings as any).textScale as "normal" | "large" | "xlarge" | undefined;
  // A 360-390px-tall screen has little spare line, so the largest step is
  // capped there — but Large/Biggest must still do something at 844x390,
  // the shipped phone shape, instead of being silently ignored.
  const noRoomForText = vh < 420;
  const textMul = textChoice === "xlarge" ? (noRoomForText || vw < 400 || short ? 1.15 : 1.3)
    : textChoice === "large" ? (vw < 400 || short ? 1.1 : 1.15)
    : 1;
  // Whole sizes only, and never under the 9px floor the HUD already keeps.
  const fs = (n: number) => Math.max(9, Math.round(n * textMul));
  // Height of the enemy panel: two label rows, a health bar and padding.
  // Larger text makes it taller, so the estimate grows with it and the toast
  // keeps its gap below the panel instead of covering it.
  const targetPanelHeight = panelHeightFor(textMul);
  // A short landscape screen (640x360) holds the goal text on two rows. One
  // row with an ellipsis cut the title ("Speak to Starter ..."), and the
  // player lost the rest of the instruction. On a narrow portrait screen the
  // walk and oath buttons take the banner width, so the text keeps one row
  // with its ellipsis there. The banner reports its height below.
  // Portrait phones: the goal takes its own full-width row and may use two
  // lines, so the text is never cut to a sliver next to the Walk button.
  const wrapGoal = short || compact;
  const [showHerbalismLab, setShowHerbalismLab] = useState(false);
  const [showRiddleDialog, setShowRiddleDialog] = useState(false);
  const [showHouseBuilder, setShowHouseBuilder] = useState(false);
  const [showExpeditionDialog, setShowExpeditionDialog] = useState(false);
  const [showPetDialog, setShowPetDialog] = useState(false);
  const [showMarket, setShowMarket] = useState(false);
  const [showHonours, setShowHonours] = useState(false);
  const [showAlbum, setShowAlbum] = useState(false);
  const [showGuild, setShowGuild] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showCrypts, setShowCrypts] = useState(false);
  const [showThorns, setShowThorns] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [showWorkshopDialog, setShowWorkshopDialog] = useState(false);
  const [showZoneMap, setShowZoneMap] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  // Developer aid: shows the quest toast and the enemy panel so both can be
  // read without finishing a quest. Only a test URL or test flag turns it on;
  // players cannot switch it on from Options.
  const [debugHud] = useState<boolean>(() =>
    (typeof window !== "undefined" && (window as any).__ELDMERE_TEST_HUD__ === true) || (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("hudTest") === "1")
  );
  const [demoAt, setDemoAt] = useState(0);
  // What's new: the gold dot stays until the player reads the note once.
  const [newsSeen, setNewsSeen] = useState<boolean>(() => {
    try { return localStorage.getItem("eldmere_news_seen") === "1"; } catch (_e) { return true; }
  });
  // The test card clears itself, so it cannot sit on the world for good.
  useEffect(() => {
    if (!demoAt) return;
    const id = window.setTimeout(() => setDemoAt(0), 7000);
    return () => window.clearTimeout(id);
  }, [demoAt]);
  // The objective banner grows when the goal text wraps. The enemy panel and
  // the quest toast sit under it, so they follow its real bottom edge instead
  // of a guessed number.
  const bannerRef = useRef<HTMLDivElement | null>(null);
  // Measured top-left toolbar bottom: the objective banner starts below
  // whatever the toolbar actually wraps to (desktop two-row included).
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [toolbarBottomPx, setToolbarBottomPx] = useState(70);
  useEffect(() => {
    const measure = () => {
      const el = toolbarRef.current;
      if (!el) return;
      const bottom = Math.round(el.getBoundingClientRect().bottom);
      setToolbarBottomPx(prev => (Math.abs(prev - bottom) > 1 ? bottom : prev));
    };
    measure();
    const id = window.setInterval(measure, 500);
    window.addEventListener("resize", measure);
    return () => { window.clearInterval(id); window.removeEventListener("resize", measure); };
  }, []);
  const [bannerBottom, setBannerBottom] = useState(144);
  // Landscape geometry lives in src/hudLayout.ts (guarded by tests/layout.ts).
  const utilityPanel = utilityPanelFrame(vw, vh, bannerBottom);
  // The bottom tab bar grows to several rows on a portrait phone. Measure it
  // so the chat can sit above it instead of under it.
  const tabbarRef = useRef<HTMLDivElement | null>(null);
  const [tabbarH, setTabbarH] = useState(50);
  useEffect(() => {
    const el = tabbarRef.current;
    if (!el) return;
    const measure = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      setTabbarH(prev => (Math.abs(prev - h) > 1 ? h : prev));
    };
    measure();
    window.addEventListener("resize", measure);
    let ro: ResizeObserver | null = null;
    try {
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(measure);
        ro.observe(el);
      }
    } catch (_e) { ro = null; }
    const id = window.setInterval(measure, 500);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearInterval(id);
      ro?.disconnect();
    };
  }, []);
  useEffect(() => {
    const el = bannerRef.current;
    if (!el) return;
    const measure = () => {
      const bottom = Math.round(el.getBoundingClientRect().bottom);
      setBannerBottom(prev => (Math.abs(prev - bottom) > 1 ? bottom : prev));
    };
    measure();
    window.addEventListener("resize", measure);
    // The banner grows when the goal wraps or a button appears. A size
    // observer reports that at once, so the panel and toast never sit on the
    // banner for the first half second. The poll stays as a fallback.
    let ro: ResizeObserver | null = null;
    try {
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(measure);
        ro.observe(el);
      }
    } catch (_e) { ro = null; }
    const id = window.setInterval(measure, 500);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearInterval(id);
      ro?.disconnect();
    };
  }, []);
  const [showDailyOath, setShowDailyOath] = useState(false);
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    // Only a brand-new hero sees the guide. An older save already knows how to
    // play, so the card must not cover the world on the first load after an
    // update. The flag stops a repeat for the next hero on this device.
    try {
      if (localStorage.getItem("eldmere_guide_seen") === "1") return false;
      const p = state.player;
      const noQuests = Object.keys(p.storyQuests ?? {}).length === 0;
      return (p.tutorialStep ?? 0) === 0 && (p.questPoints ?? 0) === 0 && noQuests;
    } catch (_e) {
      return false;
    }
  });
  const moreActionsRef = useRef<HTMLDivElement | null>(null);
  const [showJournal, setShowJournal] = useState(false);
  const [journalInitialTab, setJournalInitialTab] = useState<"quests"|"codex"|"deepening"|"ledgers"|"hearth"|"works"|undefined>(undefined);
  const [showBounties, setShowBounties] = useState(false);
  const [showCharacter, setShowCharacter] = useState(false);
  const [showLoot, setShowLoot] = useState(false);
  const [casketPrompt, setCasketPrompt] = useState<string | null>(null);
  const [inspectMode, setInspectMode] = useState(false);
  const [inspectedSlot, setInspectedSlot] = useState<number | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [moveSourceSlot, setMoveSourceSlot] = useState<number | null>(null);
  const invPressTimerRef = useRef<number | null>(null);
  const invPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const invLongPressedRef = useRef(false);
  // Start from the saved Options volumes, so the Music panel and Options
  // cannot show two different levels.
  const [musicVol, setMusicVol] = useState<number>(() => Math.min(1, Math.max(0, (settings.volumeMusic ?? 70) / 100)));
  const [sfxVol, setSfxVol] = useState<number>(() => Math.min(1, Math.max(0, (settings.volumeSfx ?? 80) / 100)));
  const [isMuted, setIsMuted] = useState<boolean>(!!settings.muted);
  const [currentTrackPlaying, setCurrentTrackPlaying] = useState<string>("Harmony");

  // === XP Tracker widget (Settings > Helpers) ===
  // Session gains come from diffing the player's skill XP between renders.
  // The panel keeps no engine state and writes nothing to storage.
  const [xpCollapsed, setXpCollapsed] = useState(() => typeof window !== "undefined" && window.innerHeight < 520);
  const [, setXpTick] = useState(0);
  const xpSessionRef = useRef({
    startedAt: Date.now(),
    prevTotal: 0,
    prevBySkill: {} as Record<string, number>,
    gained: 0,
    gainBySkill: {} as Record<string, number>,
    lastSkill: "",
  });
  useEffect(() => {
    if (!settings.plugins.xpTracker) return;
    // One slow tick keeps the XP/hour figure moving without an animation loop.
    const t = setInterval(() => setXpTick(n => n + 1), 1000);
    return () => clearInterval(t);
  }, [settings.plugins.xpTracker]);

  useEffect(() => {
    if (state.zone?.musicTrack) {
      setCurrentTrackPlaying(state.zone.musicTrack);
    }
  }, [state.zoneId]);

  // The "More" drawer closes on a click outside it and on Escape, so a
  // phone player is never stuck with it open over the game.
  useEffect(() => {
    if (!showMoreActions) return;
    const onPointerDown = (ev: PointerEvent) => {
      const el = moreActionsRef.current;
      if (el && ev.target instanceof Node && !el.contains(ev.target)) {
        setShowMoreActions(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setShowMoreActions(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showMoreActions]);

  // Android Back closes one layer of the Hud at a time: Options first, then
  // any open drawer. The GameApp stack handles the dialog and the tab panel.
  useEffect(() => pushBackHandler(() => {
    if (showAdvanced) { setShowAdvanced(false); return true; }
    if (showHerbalismLab) { setShowHerbalismLab(false); return true; }
    if (showRiddleDialog) { setShowRiddleDialog(false); return true; }
    if (showHouseBuilder) { setShowHouseBuilder(false); return true; }
    if (showExpeditionDialog) { setShowExpeditionDialog(false); return true; }
    if (showPetDialog) { setShowPetDialog(false); return true; }
    if (showMarket) { setShowMarket(false); return true; }
    if (showHonours) { setShowHonours(false); return true; }
    if (showAlbum) { setShowAlbum(false); return true; }
    if (showGuild) { setShowGuild(false); return true; }
    if (showCrypts) { setShowCrypts(false); return true; }
    if (showThorns) { setShowThorns(false); return true; }
    if (showRecords) { setShowRecords(false); return true; }
    if (showWorkshopDialog) { setShowWorkshopDialog(false); return true; }
    if (showZoneMap) { setShowZoneMap(false); return true; }
    if (showMoreActions) { setShowMoreActions(false); return true; }
    return false;
  }), [showAdvanced, showHerbalismLab, showRiddleDialog, showHouseBuilder, showExpeditionDialog, showPetDialog, showMarket, showHonours, showAlbum, showGuild, showCrypts, showThorns, showRecords, showWorkshopDialog, showZoneMap, showMoreActions]);

  // The note shows as soon as the drawer opens, so the dot has done its job.
  useEffect(() => {
    if (!showMoreActions || newsSeen) return;
    setNewsSeen(true);
    try { localStorage.setItem("eldmere_news_seen", "1"); } catch (_e) {}
  }, [showMoreActions, newsSeen]);

  // Options can change the volumes/mute while the Music panel is open.
  useEffect(() => {
    setMusicVol(Math.min(1, Math.max(0, (settings.volumeMusic ?? 70) / 100)));
    setSfxVol(Math.min(1, Math.max(0, (settings.volumeSfx ?? 80) / 100)));
    setIsMuted(!!settings.muted);
  }, [settings.volumeMusic, settings.volumeSfx, settings.muted]);
  const lastDifficultyRef = useRef(settings.difficulty);
  useEffect(() => { // mount: hero save is truth, align Settings display
    const truth = difficultyFor(player.difficulty).id;
    if (settings.difficulty !== truth) { lastDifficultyRef.current = truth; onSettingsChanged({ ...settings, difficulty: truth }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (settings.difficulty && settings.difficulty !== lastDifficultyRef.current) {
      lastDifficultyRef.current = settings.difficulty;
      setState(st => { setDifficulty(st, settings.difficulty); });
      forceUpdate();
    }
  }, [settings.difficulty]);

  // Determine current active objective and target entity
  const oath = dailyOathView(player, new Date(), { errandReachable: state.zoneId !== "starter_isle" });
  let currentGoalText = "Explore the realm of Eldmere!";
  let targetEntityId: string | null = null;
  let targetLocationHint = "";
  // True only when the banner text came from activeObjective, so the count
  // bar under it can never belong to a different goal than the words above.
  let bannerFromObjective = false;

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
      // Two actions, one banner: point at whichever is actually next, or
      // "Walk to Goal" sends a player holding raw shrimp back to the water.
      if (countItem(player, "raw_shrimp") > 0 || countItem(player, "raw_anchovies") > 0) {
        currentGoalText = "Cook your Raw Shrimps on the Range (🍳)";
        targetEntityId = "tut_cooking_range";
        targetLocationHint = "Beside the fishing shore";
      } else {
        currentGoalText = "Fish Raw Shrimps (🐟) at the Fishing Spot";
        targetEntityId = "tut_fish_spot";
        targetLocationHint = "South-east shore";
      }
    } else if (step === 3) {
      const hasCopper = countItem(player, "copper_ore") > 0;
      const hasTin = countItem(player, "tin_ore") > 0;
      if (hasCopper && hasTin) {
        currentGoalText = "Smelt a Bronze Bar at the Furnace (🔥)";
        targetEntityId = "tut_furnace";
        targetLocationHint = "West smithy";
      } else if (hasCopper) {
        currentGoalText = "Mine Tin Ore (🪨) — you already have Copper";
        targetEntityId = "tut_tin_rock";
        targetLocationHint = "West smithy";
      } else {
        currentGoalText = "Mine Copper Ore (🪨), then Tin Ore";
        targetEntityId = "tut_copper_rock";
        targetLocationHint = "West smithy";
      }
    } else if (step === 4) {
      currentGoalText = "Forge Bronze Dagger at Anvil (⚒️)";
      targetEntityId = "tut_anvil";
      targetLocationHint = "Beside Furnace";
    } else if (step === 5) {
      currentGoalText = player.equipment.WEAPON === "bronze_dagger"
        ? "Speak to Combat Instructor (⚔️)"
        : "Equip the Bronze Dagger from your bag (🎒 Inv), then speak to Combat Instructor (⚔️)";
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
  } else if (state.zoneId === "ember_caves" && player.emberCave?.active) {
    // Only during a live run: entering with no run used to claim "Wave 1/10"
    // forever and hide the tracked quest.
    currentGoalText = `Survive Ember Caves Wave ${player.emberCave.wave}/${player.emberCave.totalWaves || 10}! (Defeat Magmaw the Titan for Ember Cape)`;
    targetLocationHint = "Volcanic Arena";
  } else if (state.zoneId === "slayer_crypt" && player.slayerTask) {
    currentGoalText = `Slayer: ${player.slayerTask.countRemaining}x ${player.slayerTask.monsterName} remaining`;
    targetLocationHint = "Dungeon Depths";
  } else if (state.zoneId === "skeleton_crypt" || state.zoneId === "dragon_crypt" || state.zoneId === "grimjaw_lair") {
    // Inside a boss dungeon the banner names the boss only while it stands:
    // once it is down (or on a later revisit) it follows the story tracker
    // to the hand-in instead of ordering a kill that already happened.
    const bossId = state.zoneId === "skeleton_crypt" ? "boss_malakor_1"
      : state.zoneId === "dragon_crypt" ? "boss_embermaw_1" : "boss_grimjaw_1";
    const bossAlive = state.entities.some(e => e.id === bossId && !e.isDead);
    const objective = activeObjective(state);
    if (bossAlive && !(objective && objective.hint.startsWith("Quest ready"))) {
      if (state.zoneId === "skeleton_crypt") {
        currentGoalText = "Slay Skeleton Warlord Malakor (💀) in the Crypt Sanctum!";
        targetLocationHint = "Crypt Sanctum";
      } else if (state.zoneId === "dragon_crypt") {
        currentGoalText = "Slay Embermaw the Cinderwyrm (🐲)! (Wear the Dragonscale Shield)";
        targetLocationHint = "Volcanic Heart";
      } else {
        currentGoalText = "Defeat Goblin Warlord Grimjaw (👺)! Dodge Ground Slams!";
        targetLocationHint = "Goblin Den";
      }
      targetEntityId = bossId;
    } else if (objective) {
      currentGoalText = objective.text;
      targetEntityId = objective.targetEntityId;
      targetLocationHint = objective.hint;
      bannerFromObjective = true;
    } else if (!storyComplete(player)) {
      currentGoalText = "No main quest is open. Open the Quest Journal (📜) for what is next.";
      targetLocationHint = "Quest Journal";
    }
  } else if (state.zoneId === "brindle_mainland") {
    const objective = activeObjective(state);
    if (objective) {
      currentGoalText = objective.text;
      targetEntityId = objective.targetEntityId;
      targetLocationHint = objective.hint;
      bannerFromObjective = true;
    } else {
      currentGoalText = "No main quest is open. Take a bounty or explore a dungeon!";
      targetLocationHint = "Anywhere";
    }
  } else {
    // Every other zone (cottage, raids, Cindervale, …) used to fall through
    // to "Explore the realm!", hiding the tracked quest exactly when the
    // player had left Brindle to do it.
    const objective = activeObjective(state);
    if (objective) {
      currentGoalText = objective.text;
      targetEntityId = objective.targetEntityId;
      targetLocationHint = objective.hint;
      bannerFromObjective = true;
    } else if (!storyComplete(player)) {
      currentGoalText = "No main quest is open. Open the Quest Journal (📜) for what is next.";
      targetLocationHint = "Quest Journal";
    }
  }

  // Once every story quest is done, the tracker carries the next long-term goal.
  const storyDone = storyComplete(player);
  const endgame = storyDone ? nextEndgameGoal(player) : null;
  // A countable quest step gets a bar, so the goal reads at a glance.
  const goalProgress = (() => {
    if (!bannerFromObjective) return null;
    const objective = activeObjective(state);
    if (!objective || typeof objective.current !== "number" || !objective.needed || objective.needed <= 1) return null;
    return { current: objective.current, needed: objective.needed };
  })();
  // Target panel: one fixed place to read the fight. Labels in the world
  // stack up on a small screen, so the numbers belong in the HUD.
  const targetEntity = state.combatTargetId ? state.entities.find(e => e.id === state.combatTargetId) : undefined;
  const targetDefurable = targetEntity ? (COMBAT_NPCS as any)[targetEntity.type] : undefined;
  const weakest = targetEntity ? weakestDefenceStyle({
    defBonus: (targetEntity as any).defBonus ?? targetDefurable?.defBonus,
    rangedDefBonus: (targetEntity as any).rangedDefBonus ?? targetDefurable?.rangedDefBonus,
    magicDefBonus: (targetEntity as any).magicDefBonus ?? targetDefurable?.magicDefBonus,
  }) : null;
  const targetInfo = targetEntity && !targetEntity.isDead && targetDefurable ? {
    name: (targetEntity as any).name ?? targetDefurable.name,
    level: (targetEntity as any).combatLevel || targetDefurable.combatLevel || 1,
    hp: Math.max(0, Math.round((targetEntity as any).currentHp ?? targetDefurable.hp)),
    max: Math.max(1, Math.round((targetEntity as any).maxHp ?? targetDefurable.hp)),
    // Lowest defence bonus wins; a tie is honestly "no clear weakness"
    // instead of the old blanket "Weak: melee" on every enemy.
    weakness: weakest === "magic" ? "Weak: magic"
      : weakest === "ranged" ? "Weak: ranged"
      : weakest === "melee" ? "Weak: melee" : "No clear weakness",
  } : null;
  // The test card uses the same shape as a real fight, so one render path
  // draws both.
  const demoTargetInfo = demoAt > 0
    ? { name: "Giant rat", level: 3, hp: 3, max: 5, weakness: "Weak: melee" }
    : null;
  const targetView = targetInfo ?? demoTargetInfo;
  // A real quest reward wins over the test card.
  const realToast = player.storyToast && Date.now() - player.storyToast.at < 7000 ? player.storyToast : null;
  const demoToast = demoAt > 0
    ? { title: "The Unlit Hearth", at: demoAt, qp: 1, coins: 500, titleUnlocked: "Hearthtender of Brindle" }
    : null;
  const toastView = realToast ?? demoToast;

  const handleWalkToGoal = () => {
    if (!targetEntityId) return;
    const target = state.entities.find(e => e.id === targetEntityId || e.type === targetEntityId);
    if (!target) {
      // The goal is in another zone (a quest giver on the mainland, for
      // example). Say so instead of leaving a dead button.
      addChat(state, "That goal is in another area. Check the Journal for the next step.", "#FF9800");
      forceUpdate();
      return;
    }
    // Tutorial equip beat: Walk equips the dagger first (step 5/6),
    // never bypassing it on the way to the instructor/rat.
    if (state.zoneId === "starter_isle") {
      setState(s => {
        equipTutorialDagger(s);
        // End beside the target, not on its tile; the canvas arrival
        // action then talks/chops/fights. Already beside/on: empty
        // path still re-arms that action, so Walk is never a no-op.
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, target.tileX, target.tileY);
      });
      forceUpdate();
      return;
    }
    // Off the tutorial island Walk must act, not just arrive: delegate
    // to the entity-click path, which opens the dialog at once when
    // beside/on the NPC tile and walks beside them (then opens it)
    // from farther away. Parking on the cook's tile doing nothing was
    // the first-quest dead end.
    if (onEntityClick) { onEntityClick(target); return; }
    setState(s => {
      s.path = findPathBeside(s, s.player.tileX, s.player.tileY, target.tileX, target.tileY);
    });
    forceUpdate();
  };

  const handleInvClick = (slotIndex: number) => {
    const slot = player.inventory[slotIndex];
    if (!slot) return;
    const def = getItem(slot.itemId);

    if (slot.itemId.startsWith("riddle_scroll") || slot.itemId.startsWith("clue_scroll")) {
      setState(s => { openRiddleScroll(s, slot.itemId); });
      setShowRiddleDialog(true);
    } else if (isCasketItem(slot.itemId)) {
      setCasketPrompt(slot.itemId); // printed odds first, then confirm
    } else if (slot.itemId.startsWith("reward_casket")) {
      setState(s => { openRewardCasket(s, slot.itemId); });
    } else if (slot.itemId === "house_teleport_tab") {
      // A teleport tablet is used up when it works, like any other consumable.
      setState(s => {
        if (!changeZone(s, "hero_cottage")) return;
        const idx = s.player.inventory.findIndex(x => x && x.itemId === "house_teleport_tab");
        if (idx >= 0) {
          const stack = s.player.inventory[idx]!;
          stack.amount -= 1;
          if (stack.amount <= 0) s.player.inventory[idx] = null;
        }
      });
    } else if (def.isPet) {
      setState(s => { summonPet(s, slot.itemId); });
    } else if (slot.itemId.startsWith("grimy_")) {
      setState(s => { cleanHerb(s, slotIndex); });
    } else if (FIREMAKING_XP[slot.itemId]) {
      // Logs: yew + knife carves a bow (Fletching 60); anything else burns
      // with a tinderbox (Firemaking). Both actions were test-only before.
      setState(s => {
        if (slot.itemId === "yew_logs" && countItem(s.player, "knife") > 0) carveYewBow(s, slotIndex);
        else burnLog(s, slotIndex);
      });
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
  const hasFood = player.inventory.some(sl => { const it = sl ? getItem(sl.itemId) : null; return !!it && (it.healAmount ?? 0) > 0; });
  const hasPotion = player.inventory.some(sl => { const it = sl ? getItem(sl.itemId) : null; return !!it && (!!it.isPotion || sl!.itemId.includes("potion") || sl!.itemId.includes("brew")); });
  const hasSpecial = !!weaponDef?.specialAttackCost;
  // One quest list for the HUD tab and the Journal dialog.
  const questVm = journalViewModel(state);
  const questRows = [...questVm.main, ...questVm.side];

  // Totals and session diff for the XP Tracker panel.
  const skillRows = Object.entries(player.skills ?? {}) as [string, { level?: number; xp?: number } | undefined][];
  const xpTotalLevel = skillRows.reduce((n, [, s]) => n + (s?.level ?? 1), 0);
  const xpTotal = skillRows.reduce((n, [, s]) => n + (s?.xp ?? 0), 0);
  const xpSess = xpSessionRef.current;
  if (settings.plugins.xpTracker) {
    if (xpSess.prevTotal === 0) xpSess.prevTotal = xpTotal;
    if (xpTotal > xpSess.prevTotal) {
      xpSess.gained += xpTotal - xpSess.prevTotal;
      for (const [id, s] of skillRows) {
        const before = xpSess.prevBySkill[id];
        const now = s?.xp ?? 0;
        if (before != null && now > before) {
          xpSess.gainBySkill[id] = (xpSess.gainBySkill[id] ?? 0) + (now - before);
          xpSess.lastSkill = id;
        }
      }
    }
    xpSess.prevTotal = xpTotal;
    for (const [id, s] of skillRows) xpSess.prevBySkill[id] = s?.xp ?? 0;
  }
  const xpElapsedHours = (Date.now() - xpSess.startedAt) / 3_600_000;
  const xpRate = xpSess.gained > 0 && xpElapsedHours > 1 / 120 ? Math.floor(xpSess.gained / xpElapsedHours) : null;
  const lastSkillId = xpSess.lastSkill;
  const lastSkillDef = [...SKILLS, ...newSkillDefs()].find(s => s.id === lastSkillId);
  const lastSkillRow = lastSkillId ? (player.skills as any)?.[lastSkillId] : null;
  const lastSkillName = lastSkillDef?.name ?? (lastSkillId ? lastSkillId : "None yet");
  const lastSkillIcon = lastSkillDef?.iconEmoji ?? "✨";
  const lastSkillLevel = lastSkillRow?.level ?? 1;
  const lastSkillGain = Math.floor(xpSess.gainBySkill[lastSkillId] ?? 0);
  const fmtXp = (n: number) => Math.floor(n).toLocaleString();
  // Works (Crafting Ledger) button tooltip. The hint is the skill with the
  // fewest XP left to its next level, read from the live save only.
  let worksHint = "Crafting Ledger: Forge, Grove and Hearth loops, recipe ingredients and where they are found. Forge bronze and iron gear at the anvil and craft offerings for the Brindle shrine.";
  {
    let best: { name: string; level: number; remaining: number } | null = null;
    for (const def of [...SKILLS, ...newSkillDefs()]) {
      const row = player.skills?.[def.id];
      if (!row) continue;
      const level = getLevelForXp(row.xp);
      if (level >= 99) continue;
      const remaining = Math.max(0, getXpForLevel(level + 1) - row.xp);
      if (!best || remaining < best.remaining) best = { name: def.name, level, remaining };
    }
    if (best) worksHint += ` Closest level-up: ${best.name} ${best.level} (${fmtXp(best.remaining)} XP to ${best.level + 1}).`;
  }

  return (
    <>
      {/* Ashen death is final in-session too: the memorial covers the
          screen instead of the hero quietly playing on at 0 HP. */}
      {player.oathModes?.status === "fallen" && (
        <div role="alertdialog" aria-label="Your hero has fallen" style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(5,5,10,0.92)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ maxWidth: 420, textAlign: "center", color: "#E8E0D0" }}>
            <div style={{ fontSize: 34 }}>🕯️</div>
            {(player.oathModes.memorial
              ? memorialLines(player.oathModes.memorial)
              : [`${player.name} has fallen. The Ashen Oath is ended.`]
            ).map((line, i) => (
              <p key={i} style={{ fontSize: i === 0 ? 15 : 12, lineHeight: 1.6, margin: "6px 0", fontWeight: i === 0 ? "bold" : "normal" }}>{line}</p>
            ))}
            <button
              onClick={() => { if (typeof location !== "undefined") location.reload(); }}
              style={{ marginTop: 12, minHeight: 44, padding: "10px 18px", fontSize: 13, fontWeight: "bold", color: "#FFD98A", background: "#263B30", border: "1px solid #E0A458", borderRadius: 6, cursor: "pointer" }}>
              Return to the title screen
            </button>
          </div>
        </div>
      )}
      {/* Tab labels must not shrink into the next button: at 9px the row is
          wider than the space, and flex shrink was cutting the last letters. */}
      <style>{`
        .hud-quick-actions > button { flex: 0 0 auto; white-space: nowrap; text-shadow: 0 1px 2px rgba(0,0,0,0.9); }
        /* Transparent 44px tap targets on phones. The row keeps its width, so
           the 860x400 one-row fit (718/718 px) does not change: only the hit
           area grows. The row is 44px tall so the overlay is not clipped. */
        .hud-touch > button { position: relative; }
        .hud-touch > button::after {
          content: ""; position: absolute; left: 0; right: 0; top: 50%;
          height: 44px; transform: translateY(-50%);
        }
        @keyframes eld-pop {
          from { transform: translate(-50%, -10px) scale(0.92); opacity: 0; }
          to { transform: translate(-50%, 0) scale(1); opacity: 1; }
        }
        @keyframes eld-pop-right {
          from { transform: translateY(-10px) scale(0.92); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }
        /* Mobile-landscape field kit: smoked oak, aged brass and parchment. */
        [data-hud="banner"], [data-hud="target"] {
          background: linear-gradient(135deg, rgba(66,48,29,.97), rgba(20,16,12,.985) 58%, rgba(38,27,17,.98)) !important;
          border: 1px solid rgba(190,151,82,.9) !important;
          border-radius: 3px !important;
          box-shadow: 0 5px 18px rgba(0,0,0,.72), inset 0 1px 0 rgba(255,224,160,.18), inset 0 -1px 0 rgba(0,0,0,.8), 0 0 0 1px rgba(34,23,14,.9) !important;
          backdrop-filter: blur(8px) saturate(.82);
          -webkit-backdrop-filter: blur(8px) saturate(.82);
        }
        [data-hud="banner"] { border-top: 2px solid #d0ad69 !important; }
        [data-hud="target"] { border-left: 2px solid #9d7540 !important; }
        [data-hud="tabbar"] > div:first-child:not(:last-child) {
          border: 1px solid #a98a58 !important; border-top: 2px solid #d1b477 !important;
          border-radius: 4px 4px 1px 1px !important;
          background: linear-gradient(155deg, rgba(49,37,26,.985), rgba(13,11,9,.99) 70%) !important;
          box-shadow: 0 -8px 24px rgba(0,0,0,.72), inset 0 1px 0 rgba(255,232,183,.12) !important;
        }
        [data-hud="tabbar"] > div:last-child {
          background: linear-gradient(180deg, #302419, #100d09 88%) !important;
          border: 1px solid #8c7048 !important; border-top: 2px solid #c5a46b !important;
          border-radius: 3px !important;
          box-shadow: 0 4px 14px rgba(0,0,0,.75), inset 0 1px 0 rgba(255,230,180,.12) !important;
          padding: 3px !important;
        }
        [data-hud="tabbar"] .hud-tab-btn {
          min-width: 44px !important; min-height: 44px !important; border-radius: 3px !important;
          transition: background 120ms ease, border-color 120ms ease, transform 120ms ease;
        }
        [data-hud="tabbar"] .hud-tab-btn:active { filter: brightness(1.25); transform: translateY(1px) scale(.97) !important; }
        [data-hud="tabbar"] .hud-tab-btn[aria-pressed="true"] {
          background: linear-gradient(180deg, #735631, #342316) !important;
          border-color: #d5b875 !important;
          box-shadow: inset 0 1px 0 rgba(255,238,190,.2), 0 0 9px rgba(196,153,77,.22) !important;
        }
        [data-hud="toast"] {
          border-color: #c5a46b !important; border-radius: 3px !important;
          background: linear-gradient(145deg, rgba(58,43,27,.98), rgba(17,13,9,.99)) !important;
          box-shadow: 0 8px 24px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,229,173,.14) !important;
          backdrop-filter: blur(8px);
        }
        @media (orientation: landscape) and (max-height: 520px) {
          [data-hud="banner"] { padding: 3px 7px !important; }
          [data-hud="tabbar"] > div:first-child:not(:last-child) { max-height: min(238px, calc(100dvh - 128px)); }
          [data-hud="tabbar"] .hud-tab-btn { min-width: 44px !important; }
        }
        @media (orientation: landscape) and (min-width: 560px) and (max-width: 699px) and (max-height: 420px) {
          [data-hud="toast"] { bottom: calc(147px + env(safe-area-inset-bottom)) !important; }
        }
        @media (orientation: landscape) and (min-width: 700px) and (max-height: 420px) {
          [data-hud="toast"] { bottom: calc(146px + env(safe-area-inset-bottom)) !important; }
        }
        /* At 700–799px, keep the centered target clear of the right-side toast. */
        @media (orientation: landscape) and (min-width: 700px) and (max-width: 799px) and (max-height: 420px) {
          [data-hud="target"] {
            width: 220px !important;
            left: calc(50% - 20px) !important;
            transform: translateX(-50%) !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-hud="tabbar"] .hud-tab-btn { transition: none !important; }
        }
        .hud-tab-btn { position: relative; }
        .hud-touch-tabs .hud-tab-btn::after {
          content: ""; position: absolute; left: 0; right: 0; top: 50%;
          height: 44px; transform: translateY(-50%);
        }
      `}</style>
      {/* First-run guide. One card, three lines, one big button. This is the
          shape every top phone RPG uses: teach by doing, then get out of the
          way. Shown once, remembered in localStorage. */}
      {showGuide && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 300,
          background: "rgba(4,6,5,0.72)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 12,
        }}>
          <div role="dialog" aria-modal="true" aria-label="Welcome to Eldmere" tabIndex={-1} autoFocus style={{
            width: "min(420px, 94vw)", maxHeight: "92vh", overflowY: "auto",
            background: "linear-gradient(180deg, #15211B 0%, #0A100D 100%)",
            border: "2px solid #B98A4E", borderRadius: 14,
            boxShadow: "0 18px 48px rgba(0,0,0,0.8), 0 0 26px rgba(224,164,88,0.25)",
            padding: "16px 16px 14px", color: "#ECE0C8",
          }}>
            <h2 style={{ color: "#E0A458", fontSize: 15, fontWeight: 900, letterSpacing: 0.5, textAlign: "center" }}>
              ⚔️ Welcome to Eldmere
            </h2>
            <div style={{ color: "#CBBFA3", fontSize: 10, textAlign: "center", margin: "4px 0 12px" }}>
              Three things and you are playing.
            </div>
            {[
              ["🕹️", "Drag the left circle to walk."],
              ["👆", "Tap a tree, rock or fish to work."],
              ["🎯", "Follow the gold bar at the top."],
            ].map(([icon, line]) => (
              <div key={line} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 2px" }}>
                <span style={{ fontSize: 20, flex: "0 0 auto" }}>{icon}</span>
                <span style={{ fontSize: 12, lineHeight: 1.35, fontWeight: "bold" }}>{line}</span>
              </div>
            ))}
            <button
              onClick={() => {
                try { localStorage.setItem("eldmere_guide_seen", "1"); } catch (_e) {}
                setShowGuide(false);
              }}
              style={{
                width: "100%", marginTop: 12, minHeight: 46,
                background: "linear-gradient(180deg, #EEC27F 0%, #A8743A 100%)",
                border: "1px solid #F6EAD0", borderRadius: 10,
                color: "#211406", fontSize: 14, fontWeight: 900, cursor: "pointer",
                textShadow: "0 1px 0 rgba(255,255,255,0.35)",
              }}
            >
              Let's play ▶
            </button>
          </div>
        </div>
      )}
      {/* === TOP-CENTER: Direct On-Boarding & Active Goal Banner === */}
      <div ref={bannerRef} data-hud="banner" role="region" aria-label="Current objective" style={{
        position: "absolute",
        // Below the top-left toolbar: at top:6 this banner covered the quick
        // tabs (Honours, Log, ...) and swallowed their clicks.
        // The 44px quick-action row pushes the utility toolbar down to y=94.
        // At 640 wide the centered banner reached x=151 and swallowed the
        // Emotes tap, so on short screens it starts below the toolbar.
        // Phone toolbar is now one collapsed row (~70px); desktop keeps
        // its full two-row toolbar, so the banner starts below both
        // instead of overlapping the tab row.
        top: Math.max(phone ? 76 : Math.max(bannerTopFor(vw, vh), 98), toolbarBottomPx + 6),
        // On a phone the banner sits left of the zoom buttons.
        left: phone ? "calc(8px + env(safe-area-inset-left))" : "50%",
        transform: phone ? "none" : "translateX(-50%)",
        zIndex: 25,
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 6,
        rowGap: 4,
        background: "linear-gradient(180deg, rgba(19,30,25, 0.96) 0%, rgba(8,12,10, 0.98) 100%)",
        border: "1px solid #B98A4E",
        borderRadius: 8,
        padding: "4px 9px 4px 6px",
        boxShadow: "0 6px 18px rgba(0,0,0,0.75), 0 0 16px rgba(224,164,88, 0.22), inset 0 1px 0 rgba(236,224,200,0.16)",
        // The banner stops short of the right column (XP Tracker at 126 wide
        // plus its margin). 62% of a 320px screen still touched that panel.
        maxWidth: phone ? "min(540px, calc(100vw - 150px))" : "58%",
      }}>
        <span style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          width: 20, height: 20, borderRadius: "50%", flex: "0 0 auto",
          background: "radial-gradient(circle at 32% 28%, #F2DDB0 0%, #C98F4A 55%, #6E4F2A 100%)",
          boxShadow: "0 0 10px rgba(224,164,88, 0.55), inset 0 0 5px rgba(0,0,0,0.35)",
          fontSize: 10,
        }}>🎯</span>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: compact ? "1 1 calc(100% - 32px)" : 1 }}>
          <span style={{ color: "#E0A458", fontSize: fs(9), fontWeight: 900, letterSpacing: 1.2, opacity: 0.9 }}>
            OBJECTIVE
          </span>
          <span data-hud="goal" style={{
            color: "#EAF8FF", fontSize: fs(10), fontWeight: "bold",
            textShadow: "0 1px 2px rgba(0,0,0,0.8)",
            whiteSpace: wrapGoal ? "normal" : "nowrap",
            overflow: "hidden", textOverflow: "ellipsis",
            lineHeight: wrapGoal ? 1.2 : undefined,
            display: wrapGoal ? "-webkit-box" : undefined,
            WebkitLineClamp: wrapGoal ? 2 : undefined,
            WebkitBoxOrient: wrapGoal ? "vertical" : undefined,
          }}>
            {currentGoalText}
          </span>
          {goalProgress && (
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2 }}>
              <div style={{ flex: 1, height: 4, borderRadius: 2, background: "#15211B", overflow: "hidden", minWidth: 50 }}>
                <div style={{
                  width: `${Math.min(100, (goalProgress.current / goalProgress.needed) * 100)}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #C98F4A 0%, #ECD3A0 100%)",
                }} />
              </div>
              <span style={{ color: "#ECD3A0", fontSize: fs(9), fontWeight: "bold", whiteSpace: "nowrap" }}>
                {goalProgress.current}/{goalProgress.needed}
              </span>
            </div>
          )}
          {targetLocationHint && !short && (
            <span style={{ color: "#CBBFA3", fontSize: fs(9), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              📍 {targetLocationHint}
            </span>
          )}
          {storyDone && (
            <span
              title={endgame
                ? `${endgame.goal.description} — ${endgame.progress}/${endgame.goal.target} ${endgame.goal.unit}`
                : "Every long-term goal is met."}
              style={{ color: "#E0A458", fontSize: fs(9), fontWeight: "bold", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
            >
              🕯️ {endgame
                ? `${endgame.goal.title} ${endgame.progress}/${endgame.goal.target}: ${endgame.goal.description}`
                : "Every long-term oath is kept. Eldmere is yours."}
            </span>
          )}
        </div>

        {targetEntityId && (
          <button
            onClick={handleWalkToGoal}
            title="Auto-walk directly to active goal"
            style={{
              background: "linear-gradient(180deg, #E0A458 0%, #A8743A 100%)",
              border: "1px solid #ECD3A0",
              color: "#211406",
              fontWeight: 900,
              fontSize: fs(9),
              padding: "3px 7px", minHeight: 44,
              borderRadius: 3,
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(0,0,0,0.5)",
                          whiteSpace: "nowrap",
          }}
          >
            {short && !compact ? "Walk 🧭" : "Walk to Goal 🧭"}
          </button>
        )}
        <button
          data-hud="daily-oath"
          onClick={() => {
            // One tap still claims the blessing; the card opens so the
            // streak and today's deed are never hidden behind it.
            if (oath.due) claimDailyBlessing(state);
            setShowDailyOath(open => oath.due ? true : !open);
            forceUpdate();
          }}
          title={oath.due
            ? `Daily Oath: claim +${oath.claimCoins} coins (day ${oath.claimStreak} streak), once a day`
            : `Daily Oath: ${oath.objective.text} (${oath.objectiveProgress}/${oath.objective.needed}) for +${oath.objective.rewardCoins} coins`}
          aria-expanded={showDailyOath}
          style={{
            background: oath.due || oath.objectiveClaimable
              ? "linear-gradient(180deg, #ECD3A0 0%, #A8743A 100%)"
              : "rgba(32,49,40, 0.94)",
            border: `1px solid ${oath.due || oath.objectiveClaimable ? "#F6EAD0" : "#4A6B58"}`,
            color: oath.due || oath.objectiveClaimable ? "#211406" : "#CBBFA3",
            fontWeight: 900,
            fontSize: fs(9), padding: "3px 7px", minHeight: 44, borderRadius: 3, cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          🕯️ {short || compact ? "Oath" : "Daily Oath"}
          {oath.due ? ` +${oath.claimCoins}` : oath.objectiveClaimable ? ` +${oath.objective.rewardCoins}` : oath.streak > 0 ? ` 🔥${oath.streak}` : ""}
        </button>
      </div>
      {showDailyOath && (
        <div data-hud="daily-oath-card" style={{
          position: "absolute",
          top: bannerBottom + 6,
          left: phone ? "calc(8px + env(safe-area-inset-left))" : "50%",
          transform: phone ? "none" : "translateX(-50%)",
          zIndex: 40,
          width: "min(340px, calc(100vw - 16px))",
          maxHeight: `calc(100dvh - ${bannerBottom + 84}px)`,
          overflowY: "auto",
          background: "linear-gradient(180deg, rgba(30,42,34,0.98) 0%, rgba(10,16,12,0.99) 100%)",
          border: "1px solid #B98A4E", borderRadius: 8,
          boxShadow: "0 10px 28px rgba(0,0,0,0.85)",
          padding: "8px 10px", color: "#ECE0C8",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ color: "#E0A458", fontSize: fs(11), fontWeight: 900, flex: 1 }}>
              🕯️ Daily Oath{oath.streak > 0 ? ` · 🔥 ${oath.streak}-day streak` : ""}
            </span>
            <button onClick={() => setShowDailyOath(false)} aria-label="Close Daily Oath"
              style={{ width: 44, height: 44, flex: "0 0 auto", background: "transparent", border: "1px solid #4A6B58", borderRadius: 6, color: "#CBBFA3", cursor: "pointer", fontSize: 13 }}>
              ✕
            </button>
          </div>
          <div style={{ fontSize: fs(10), lineHeight: 1.45, color: "#CBBFA3" }}>
            {oath.due
              ? <>Blessing ready: <b style={{ color: "#ECD3A0" }}>+{oath.claimCoins} coins</b> for day {oath.claimStreak} of your streak.</>
              : oath.clockAhead
                ? <>Today's blessing is already claimed on a later date. It returns the day after that date.</>
                : <>Blessing claimed. Come back tomorrow{oath.streak > 0 ? <> to reach day {oath.streak + 1} and <b style={{ color: "#ECD3A0" }}>+{dailyOathCoinsForStreak(oath.streak + 1)} coins</b></> : ""}.</>}
            {oath.bestStreak > 0 && <> Best streak {oath.bestStreak} · {oath.totalClaims} claims.</>}
          </div>
          <div style={{ marginTop: 6, padding: "6px 8px", background: "rgba(0,0,0,0.28)", border: "1px solid #2E483B", borderRadius: 6 }}>
            <div style={{ fontSize: fs(10), fontWeight: 900, color: "#E0A458" }}>
              Today's deed — {oath.objective.title}
            </div>
            <div style={{ fontSize: fs(10), lineHeight: 1.45, marginTop: 2 }}>
              {oath.objective.text} ({oath.objectiveProgress}/{oath.objective.needed})
              {" "}· reward <b style={{ color: "#ECD3A0" }}>+{oath.objective.rewardCoins} coins</b>
              {oath.objectiveClaimed ? " · claimed ✓" : ""}
            </div>
            {oath.objectiveClaimable && (
              <button
                onClick={() => { if (claimDailyObjective(state)) forceUpdate(); }}
                style={{
                  width: "100%", marginTop: 6, minHeight: 44,
                  background: "linear-gradient(180deg, #ECD3A0 0%, #A8743A 100%)",
                  border: "1px solid #F6EAD0", borderRadius: 6,
                  color: "#211406", fontWeight: 900, fontSize: fs(11), cursor: "pointer",
                }}
              >
                Claim deed +{oath.objective.rewardCoins} coins
              </button>
            )}
          </div>
          <div style={{ fontSize: fs(9), color: "#8FA89A", marginTop: 6, lineHeight: 1.4 }}>
            A new deed and blessing arrive each local day. No account, no network — the oath is kept on this device.
          </div>
        </div>
      )}
      {/* === ACTIVE BUFF STRIP (Oaths, Potions, Dragonfire Ward, Autocast) === */}
      {(() => {
        const buffs: { key: string; icon: string; label: string; color: string; bg: string; onClick?: () => void }[] = [];
        const sigils = player.activeSigils ?? [];
        if (sigils.length > 0) {
          const sigilNames: Record<string, string> = {
            sigil_hearth: "Hearth",
            sigil_cinder: "Cinder",
            sigil_iron_ward: "Ward",
            sigil_sylvan_eye: "Eagle",
            sigil_astral_surge: "Astral",
            sigil_ninth_oath: "9th Oath",
          };
          buffs.push({
            key: "sigils",
            icon: "🕯️",
            label: sigils.length === 1 ? (sigilNames[sigils[0]] ?? "Oath") : `${sigils.length} Oaths`,
            color: "#63C7B2",
            bg: "rgba(30,74,62, 0.92)",
            onClick: () => setActiveTab("prayer"),
          });
        }
        if (player.combatBoost && player.combatBoost.expiresTick > state.tick) {
          const secs = Math.max(1, Math.ceil((player.combatBoost.expiresTick - state.tick) * 0.6));
          const shortStat = player.combatBoost.stat === "COMBAT"
            ? "Battle"
            : player.combatBoost.stat.charAt(0) + player.combatBoost.stat.slice(1).toLowerCase();
          buffs.push({
            key: "boost",
            icon: "⚗️",
            label: `${shortStat} ${secs}s`,
            color: "#E0A458",
            bg: "rgba(32,49,40, 0.94)",
          });
        }
        if (player.equipment.SHIELD === "dragonscale_shield" || player.equipment.SHIELD === "anti_dragon_shield") {
          buffs.push({
            key: "fire_ward",
            icon: "🛡️",
            label: "Fire Ward",
            color: "#81C784",
            bg: "rgba(27, 94, 32, 0.90)",
            onClick: () => setActiveTab("worn_equipment"),
          });
        }
        if (player.autocastSpell) {
          const spellInfo: Record<string, [string, string]> = {
            wind_strike: ["💨", "Wind"],
            fire_blast: ["🔥", "Fire"],
            glacial_barrage: ["❄️", "Glacial"],
          };
          const [icon, label] = spellInfo[player.autocastSpell] ?? ["✨", "Spell"];
          buffs.push({
            key: "autocast",
            icon,
            label,
            color: "#80DEEA",
            bg: "rgba(13, 71, 161, 0.90)",
            onClick: () => setActiveTab("magic_spellbook"),
          });
        }
        return (
          <>
            {buffs.length > 0 && (
              <div data-hud="buffs" style={{
                position: "absolute",
                top: bannerBottom + (compact ? 6 : 4),
                left: compact ? 8 : "50%",
                transform: compact ? "none" : "translateX(-50%)",
                zIndex: 24,
                display: "flex",
                flexWrap: "wrap",
                gap: 4,
                maxWidth: compact ? "calc(100vw - 148px)" : 360,
                pointerEvents: "auto",
              }}>
                {buffs.map(b => (
                  <button
                    key={b.key}
                    type="button"
                    disabled={!b.onClick}
                    aria-label={b.onClick ? `${b.label} (tap to open)` : b.label}
                    onClick={b.onClick}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      background: b.bg,
                      border: `1px solid ${b.color}`,
                      color: b.color,
                      borderRadius: 999,
                      padding: "1px 6px",
                      fontSize: fs(9),
                      fontWeight: "bold",
                      cursor: b.onClick ? "pointer" : "default",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.45)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span>{b.icon}</span>
                    <span>{b.label}</span>
                  </button>
                ))}
              </div>
            )}
            {targetView && (
              <div data-hud="target" role="region" aria-label={`Enemy: ${targetView.name}, level ${targetView.level}, ${targetView.hp} of ${targetView.max} hitpoints. ${targetView.weakness}`} style={{
                position: "absolute",
                top: bannerBottom + (compact ? 12 : compactLandscapeLane ? 4 : 6) + (buffs.length > 0 ? 24 : 0),
                left: compact || compactLandscapeLane ? 8 : "50%",
                transform: compact || compactLandscapeLane ? "none" : "translateX(-50%)",
                zIndex: 24, pointerEvents: "none",
                width: compactLandscapeLane ? "calc(100vw - 300px)" : compact ? "calc(100vw - 148px)" : 250,
                background: "rgba(10,16,13,0.94)", border: "1px solid #7D9684",
                borderRadius: 6, padding: "4px 8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.6)",
              }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
            <span style={{ color: "#FFF", fontSize: fs(10), fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              ⚔️ {targetView.name}
            </span>
            <span style={{ color: "#E0A458", fontSize: fs(9), fontWeight: "bold", flex: "0 0 auto", whiteSpace: "nowrap" }}>Lv {targetView.level}</span>
          </div>
          <div style={{ height: 5, borderRadius: 3, background: "#1E2E26", overflow: "hidden", marginTop: 2 }}>
            <div style={{
              width: `${Math.min(100, (targetView.hp / targetView.max) * 100)}%`,
              height: "100%",
              background: "linear-gradient(90deg, #C62828 0%, #FF5252 100%)",
            }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginTop: 1 }}>
            <span style={{ color: "#E0B498", fontSize: fs(9), fontWeight: "bold", whiteSpace: "nowrap" }}>{targetView.hp}/{targetView.max}</span>
            <span style={{ color: "#B0BEC5", fontSize: fs(9), whiteSpace: "nowrap" }}>{targetView.weakness}</span>
          </div>
        </div>
            )}
          </>
        );
      })()}

      {state.dangerTiles && state.dangerTiles.length > 0 && (() => {
        // Name the attack, count it down, and say whether the hero is
        // actually standing in it — the old banner shouted STEP ASIDE even
        // for random tiles across the room, with no timing at all.
        const soonest = [...state.dangerTiles].sort((a, b) => a.explodeTick - b.explodeTick)[0];
        const ticksLeft = Math.max(0, soonest.explodeTick - state.tick);
        const standingInIt = state.dangerTiles.some(d =>
          d.explodeTick === soonest.explodeTick && d.x === player.tileX && d.y === player.tileY);
        const when = ticksLeft <= 1 ? "NOW" : `in ${ticksLeft}`;
        return (
          <div role="alert" style={{
            position: "absolute",
            top: bannerBottom + (compact ? 34 : 28),
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 26,
            background: standingInIt
              ? "linear-gradient(180deg, #B71C1C 0%, #7F0000 100%)"
              : "linear-gradient(180deg, #4E342E 0%, #2A1A12 100%)",
            border: `2px solid ${standingInIt ? "#FF1744" : "#FF9800"}`,
            borderRadius: 6,
            padding: "3px 12px",
            color: "#FFF",
            fontSize: fs(10),
            fontWeight: 900,
            boxShadow: "0 0 14px rgba(255, 23, 68, 0.75)",
            whiteSpace: "nowrap",
            pointerEvents: "none",
            maxWidth: "calc(100vw - 16px)",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}>
            {standingInIt
              ? `⚠️ MOVE! ${soonest.label} lands ${when} — step off the marked tiles!`
              : `⚠️ ${soonest.label} lands ${when} — stay off the marked tiles`}
          </div>
        );
      })()}

      {/* === TOP-LEFT: Status strip & Utility Toolbar === */}
      <div ref={toolbarRef} role="navigation" aria-label="Game actions" style={{
        // Safe-area insets keep the strip clear of a notch or rounded corner.
        // Above the banner (25): on a 320px screen the More drawer opens over
        // the banner, and the banner was swallowing the taps on its first rows.
        position: "absolute", top: "calc(4px + env(safe-area-inset-top))", left: "calc(4px + env(safe-area-inset-left))", zIndex: 30,
        display: "flex", flexDirection: "column", gap: 3,
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          background: "rgba(14,21,17,0.92)", border: "1px solid #22342B",
          borderRadius: 4, padding: "2px 6px",
          // Long zone names and the flavour line used to run past the screen
          // edge and under the toolbar buttons.
          maxWidth: phone ? "calc(100vw - 150px)" : "calc(100vw - 360px)", minWidth: 0, overflow: "hidden",
          whiteSpace: "nowrap",
        }}>
          {!phone && <span style={{ color: "#E8C47A", fontSize: 9, fontWeight: "bold", textShadow: "1px 1px 1px #000" }}>⚔️ Eldmere</span>}
          <span style={{ color: "#FFF", fontSize: 9, textShadow: "1px 1px 1px #000", overflow: "hidden", textOverflow: "ellipsis" }}>{state.zone.name}</span>
          <span title="Coins in your bag" style={{ color: "#E0A458", fontSize: 9, textShadow: "1px 1px 1px #000", whiteSpace: "nowrap" }}>🪙 {countCoins(player)}</span>
          <span title="Combat Level — your overall fighting level" style={{ color: "#63C7B2", fontSize: 9, textShadow: "1px 1px 1px #000", whiteSpace: "nowrap" }}>Combat Lv {player.combatLevel}</span>
          <span title="Oath Points — earned by finishing quests" style={{ color: "#8FBC6A", fontSize: 9, textShadow: "1px 1px 1px #000", whiteSpace: "nowrap" }}>⭐ Oath pts {player.questPoints ?? 0}</span>
          {/* Lantern count (Lane B): derived from hand-ins, shown even on
              compact phones where the flavour line is hidden. */}
          <span title={`Lanterns lit — ${worldLanternSummary(lanternState(player))}`} style={{ color: "#FFD54F", fontSize: 9, textShadow: "1px 1px 1px #000", whiteSpace: "nowrap" }}>🕯️ {lanternState(player).litCount}/9</span>
          {player.slayerPoints > 0 && (
            <span style={{ color: "#63C7B2", fontSize: 9, textShadow: "1px 1px 1px #000" }}>💀 Pts: {player.slayerPoints}</span>
          )}
          {player.activeTitle && (
            <span style={{ color: "#E0A458", fontSize: 9, textShadow: "1px 1px 1px #000" }}>👑 {player.activeTitle}</span>
          )}
          {!compact && !short && <span style={{
            color: "#B0BEC5", fontSize: 9, textShadow: "1px 1px 1px #000",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0,
          }}>{worldFlavor(state).label}</span>}
        </div>

        {/* Quick System Action Buttons. Primary actions stay in the row; the
            less-used ones move behind a "More" drawer on phone screens so the
            row no longer scrolls or clips. */}
        <div ref={moreActionsRef} style={{ position: "relative" }}>
        <div className={(compact || short ? "hud-touch " : "") + "hud-quick-actions"} style={{
          display: "flex", gap: 2,
          alignItems: compact || short ? "center" : undefined,
          minHeight: compact || short ? 44 : undefined,
          flexWrap: compact || short ? "nowrap" : "wrap",
          overflowX: compact || short ? "auto" : "visible",
          width: phone ? "fit-content" : undefined,
          maxWidth: phone ? "calc(100vw - 140px)" : undefined,
          scrollbarWidth: "none",
        }}>
          <button
            onClick={() => setShowCharacter(true)}
            style={{ background: "#263B30", border: "1px solid #E0A458", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
            title="Character sheet: attributes, derived stats, all skills"
          >
            🧑 Character
          </button>
          <button
            onClick={() => setShowJournal(true)}
            style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
            title="Quest journal, codex, factions, titles"
          >
            📜 Journal
          </button>
          {!phone && (<>
          <button
            onClick={() => setShowBounties(true)}
            style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
            title="Bounty board (also at the Town Guard)"
          >
            🏹 Bounties
          </button>
          <button
            onClick={() => setShowLoot(true)}
            style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
            title="Bestiary drop tables with printed odds + collection log"
          >
            🐲 Bestiary
          </button>
          <button
            onClick={() => setShowHouseBuilder(true)}
            style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
            title="Hero's Cottage (player-owned house)"
          >
            🏠 Cottage
          </button>
          <button
            onClick={() => setShowExpeditionDialog(true)}
            style={{ background: "#311B92", border: "1px solid #7B1FA2", color: "#F3E5F5", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
            title="Chambers of the Deep — 3-boss raid"
          >
            🐉 Deep Raid
          </button>
          </>)}
          {player.activeRiddle && (
            <button
              onClick={() => setShowRiddleDialog(true)}
              style={{ background: "#E65100", border: "1px solid #FF9800", color: "#1A0D00", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
              title="View Active Riddle Scroll Step"
            >
              📜 Riddle Step {player.activeRiddle.stepNumber}/{player.activeRiddle.totalSteps}
            </button>
          )}
          {(compact || short) && (
            <button
              onClick={() => setShowMoreActions(v => !v)}
              aria-expanded={showMoreActions}
              aria-haspopup="true"
              aria-label="More actions"
              style={{ background: "#203128", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3, minHeight: 44, cursor: "pointer" }}
              title="More actions"
            >
              ⋯ More
            </button>
          )}
          {debugHud && (
            <button
              type="button"
              data-hud-test-trigger
              onClick={() => setDemoAt(Date.now())}
              style={{ background: "#263238", border: "1px solid #8FC7BA", color: "#C4DDD2", fontSize: 9, fontWeight: "bold", padding: "2px 5px", minHeight: 32, borderRadius: 3, cursor: "pointer" }}
              title="Show the sample enemy panel and quest toast for layout testing"
            >
              🧪 HUD test
            </button>
          )}
          {state.zoneId === "deep_emberwilds" && (
            <span style={{ background: "#B71C1C", border: "1px solid #FF1744", color: "#FFF", fontSize: 9, fontWeight: "bold", padding: short ? "2px 3px" : "1px 5px", borderRadius: 3 }}>
              ⚠️ EMBERWILDS LVL 45 (MARKED)
            </span>
          )}
          {/* On wider screens keep the secondary actions inline. */}
          {!(compact || short) && (
            <>
              <button onClick={() => setShowMarket(true)} style={{ background: "#1B5E20", border: "1px solid #4CAF50", color: "#ECE0C8", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Brindle Grand Market">⚖️ Market</button>
              <button onClick={() => setShowHonours(true)} style={{ background: "#E65100", border: "1px solid #FF9800", color: "#1A0D00", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Battle Honours">🏆 Honours</button>
              <button onClick={() => setShowAlbum(true)} style={{ background: "#4A148C", border: "1px solid #AB47BC", color: "#EA80FC", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Treasure Album: rare drops you have found. Bosses: Journal → Boss Codex">📖 Album</button>
              <button onClick={() => setShowGuild(true)} style={{ background: "#203128", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Guild Hall">🚩 Guild</button>
              <button onClick={() => setShowThorns(true)} style={{ background: "#B71C1C", border: "1px solid #FF1744", color: "#FFF", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Theatre of Thorns Expedition">🩸 Thorns</button>
              <button onClick={() => setShowCrypts(true)} style={{ background: "#203128", border: "1px solid #ECE0C8", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Sunken Crypts">⚰️ Crypts</button>
              <button onClick={() => { setJournalInitialTab("works"); setShowJournal(true); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title={worksHint}>⚒️ Works</button>
              <button onClick={() => setShowWorkshopDialog(true)} style={{ background: "#283E33", border: "1px solid #E0B498", color: "#ECD9B8", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Artisan Crafting & Fletching">🛠️ Craft</button>
              <button onClick={() => setShowRecords(true)} style={{ background: "#1E4A3E", border: "1px solid #4FAE9D", color: "#63C7B2", fontSize: 9, fontWeight: "bold", padding: "1px 5px", borderRadius: 3, cursor: "pointer" }} title="Your Records">🥇 Records</button>
            </>
          )}
        </div>
        {(compact || short) && showMoreActions && (
          <div style={{
            position: "absolute", top: "100%", left: 0, marginTop: 2,
            display: "flex", flexDirection: "column", gap: 2,
            background: "rgba(10,16,13,0.96)", border: "1px solid #22342B",
            borderRadius: 4, padding: 4, zIndex: 40,
            minWidth: 176, maxHeight: "calc(100vh - 72px)", overflowY: "auto",
            maxWidth: "calc(100vw - 140px)",
          }}>
            <button onClick={() => { setShowBounties(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Bounty board (also at the Town Guard)">🏹 Bounties</button>
            <button onClick={() => { setShowLoot(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Bestiary drop tables with printed odds + collection log">🐲 Bestiary</button>
            <button onClick={() => { setJournalInitialTab("codex"); setShowJournal(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Boss Codex: defeated bosses, lore and tactics">🏆 Boss Codex</button>
            <button onClick={() => { setJournalInitialTab("deepening"); setShowJournal(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Deepening keys, boss remnants and your oath">🗝️ Deepening</button>
            <button onClick={() => { setJournalInitialTab("ledgers"); setShowJournal(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Lantern Ledgers: region diaries and printed perks">📒 Ledgers</button>
            <button onClick={() => { setJournalInitialTab("hearth"); setShowJournal(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Hearth: cottage museum, town memory, Realm Dimming, Gloom Sight">🏠 Hearth</button>
            <button onClick={() => { setJournalInitialTab("works"); setShowJournal(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title={worksHint}>⚒️ Works</button>
            <button onClick={() => { setShowHouseBuilder(true); setShowMoreActions(false); }} style={{ background: "#263B30", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Hero's Cottage (player-owned house)">🏠 Cottage</button>
            <button onClick={() => { setShowExpeditionDialog(true); setShowMoreActions(false); }} style={{ background: "#311B92", border: "1px solid #7B1FA2", color: "#F3E5F5", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Chambers of the Deep — 3-boss raid">🐉 Deep Raid</button>
            {UTILITY_TABS.map(tab => (
              <button key={tab.id} onClick={() => { toggleTab(tab.id); setShowMoreActions(false); }} style={{ background: "#203128", border: "1px solid #7D9684", color: "#ECE0C8", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title={t(tab.label)}>{tab.icon} {t(tab.label)}</button>
            ))}
            <button onClick={() => { setShowMarket(true); setShowMoreActions(false); }} style={{ background: "#1B5E20", border: "1px solid #4CAF50", color: "#ECE0C8", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Brindle Grand Market">⚖️ Market</button>
            <button onClick={() => { setShowHonours(true); setShowMoreActions(false); }} style={{ background: "#E65100", border: "1px solid #FF9800", color: "#1A0D00", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Battle Honours">🏆 Honours</button>
            <button onClick={() => { setShowAlbum(true); setShowMoreActions(false); }} style={{ background: "#4A148C", border: "1px solid #AB47BC", color: "#EA80FC", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Treasure Album: rare drops you have found. Bosses: Journal → Boss Codex">📖 Album</button>
            <button onClick={() => { setShowGuild(true); setShowMoreActions(false); }} style={{ background: "#203128", border: "1px solid #7D9684", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Guild Hall">🚩 Guild</button>
            <button onClick={() => { setShowThorns(true); setShowMoreActions(false); }} style={{ background: "#B71C1C", border: "1px solid #FF1744", color: "#FFF", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Theatre of Thorns Expedition">🩸 Thorns</button>
            <button onClick={() => { setShowCrypts(true); setShowMoreActions(false); }} style={{ background: "#203128", border: "1px solid #ECE0C8", color: "#E0A458", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Sunken Crypts">⚰️ Crypts</button>
            <button onClick={() => { setShowWorkshopDialog(true); setShowMoreActions(false); }} style={{ background: "#283E33", border: "1px solid #E0B498", color: "#ECD9B8", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Artisan Crafting & Fletching">🛠️ Craft</button>
            <button onClick={() => { setShowRecords(true); setShowMoreActions(false); }} style={{ background: "#1E4A3E", border: "1px solid #4FAE9D", color: "#63C7B2", fontSize: 9.5, fontWeight: "bold", padding: "4px 8px", minHeight: 44, borderRadius: 3, cursor: "pointer" }} title="Your Records">🥇 Records</button>
          </div>
        )}
        </div>

        {/* Compact Utility Toolbar (Options, Music, Emotes) — desktop only;
            on phone these live in the More drawer. */}
        {!phone && (
        <div style={{
          display: "flex", gap: 2, background: "rgba(10,16,13,0.92)",
          border: "1px solid #22342B", borderRadius: 4, padding: "2px 4px",
          width: "fit-content",
        }}>
          {UTILITY_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => toggleTab(tab.id)}
              style={{
                background: activeTab === tab.id ? "#2E483B" : "transparent",
                border: activeTab === tab.id ? "1.5px solid #E0A458" : "1.5px solid transparent",
                borderRadius: 3, padding: "1px 4px", cursor: "pointer",
                display: "flex", alignItems: "center", gap: 2,
              }}
              title={t(tab.label)}
            >
              <span style={{ fontSize: 10 }}>{tab.icon}</span>
              <span style={{ color: activeTab === tab.id ? "#E0A458" : "#AAA", fontSize: fs(9), fontWeight: "bold" }}>{t(tab.label)}</span>
            </button>
          ))}
        </div>
        )}
      </div>

      {/* === TOP-RIGHT: Minimap & Status Orbs Frame === */}
      <div style={{
        position: "absolute", top: "calc(4px + env(safe-area-inset-top))", right: "calc(4px + env(safe-area-inset-right))", zIndex: 15,
        pointerEvents: "auto",
      }}>
        <div style={{ position: "relative", width: 122, height: 112 }}>
          {/* Minimap Circle (tap to open interactive zone map & world atlas) */}
          <div
            onClick={() => setShowZoneMap(true)}
            style={{ position: "absolute", top: 8, right: 0, cursor: "pointer" }}
            title="Tap to open Zone Map & World Atlas"
          >
            <Minimap state={state} size={88} />
            <span style={{
              position: "absolute", bottom: -2, right: 0,
              background: "rgba(9,14,11, 0.92)", border: "1px solid #7D9684",
              borderRadius: 999, padding: "1px 4px", fontSize: 9, lineHeight: 1.1,
              pointerEvents: "none",
            }}>🗺️</span>
          </div>

          {/* Status Orbs wrapping around the circular Minimap rim */}
          {/* 1. Hitpoints Orb (Top-Left of Minimap) */}
          <div style={{ position: "absolute", top: 2, left: 4, zIndex: 2 }}>
            <StatusOrb
              icon="❤️"
              currentVal={player.hp}
              maxVal={player.maxHp}
              fillColor="#6FAE5E"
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
              fillColor="#63C7B2"
              borderColor="#0288D1"
              size={30}
              tooltip="Radiance (prayer points) — tap to open Oaths / Lantern Sigils"
              onClick={() => setActiveTab("prayer")}
            />
          </div>

          {/* 3. Run Energy Orb (Bottom-Left of Minimap) */}
          <div style={{ position: "absolute", top: 70, left: 8, zIndex: 2 }}>
            <StatusOrb
              icon="⚡"
              currentVal={player.runEnergy}
              maxVal={100}
              fillColor="#E0A458"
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
              fillColor="#63C7B2"
              borderColor="#0D47A1"
              size={28}
              isActive={player.specActive}
              tooltip="Special attack energy (tap to arm your weapon's special attack)"
              onClick={() => {
                setState(s => { toggleSpecialAttack(s); });
                forceUpdate();
              }}
            />
          </div>
        </div>
      </div>

      {/* === RIGHT SIDE: XP Tracker widget (Settings > Helpers) ===
          Sits under the minimap and the zoom buttons, above the tab bar, so it
          never covers the status orbs, the chat or the action tabs. */}
      {settings.plugins.xpTracker && !short && (
        <div style={{
          position: "absolute",
          top: 174,
          right: "calc(6px + env(safe-area-inset-right))",
          width: compact ? 126 : 148,
          zIndex: 16,
          background: "linear-gradient(180deg, rgba(14,22,18,0.94) 0%, rgba(8,12,10,0.96) 100%)",
          border: "1px solid #2E483B",
          borderRadius: 4,
          boxShadow: "0 2px 8px rgba(0,0,0,0.6)",
          color: "#ECE0C8",
          fontSize: 9,
        }}>
          <div
            onClick={() => setXpCollapsed(c => !c)}
            title="XP Tracker (Settings > Helpers)"
            style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "2px 5px", cursor: "pointer",
              borderBottom: xpCollapsed ? "none" : "1px solid #1E2E26",
            }}
          >
            <span style={{ color: "#E0A458", fontWeight: "bold", fontSize: 9 }}>📊 XP Tracker</span>
            <span style={{ color: "#7D9684", fontSize: 9 }}>{xpCollapsed ? "▸" : "▾"}</span>
          </div>
          {!xpCollapsed && (
            <div style={{ padding: "3px 5px 4px", display: "flex", flexDirection: "column", gap: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Total lv</span>
                <span style={{ color: "#FFF", fontWeight: "bold" }}>{xpTotalLevel}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>XP</span>
                <span style={{ color: "#EAF8FF" }}>{fmtXp(xpTotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Session</span>
                <span style={{ color: xpSess.gained > 0 ? "#8FBC6A" : "#777", fontWeight: xpSess.gained > 0 ? "bold" : "normal" }}>
                  +{fmtXp(xpSess.gained)}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#AAA" }}>Rate</span>
                <span style={{ color: "#63C7B2" }}>{xpRate == null ? "—" : `${fmtXp(xpRate)}/h`}</span>
              </div>
              <div style={{
                marginTop: 2, paddingTop: 2, borderTop: "1px solid #1A2821",
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}>
                <span style={{ color: "#E0A458" }}>{lastSkillIcon}</span>{" "}
                <span style={{ color: "#FFF" }}>{lastSkillName}</span>{" "}
                <span style={{ color: "#AAA" }}>Lv {lastSkillLevel}</span>
                {lastSkillGain > 0 && <span style={{ color: "#8FBC6A" }}> +{fmtXp(lastSkillGain)}</span>}
              </div>
            </div>
          )}
        </div>
      )}

      {/* === BOTTOM-LEFT: Chatbox === */}
      {/* Phone: chat starts collapsed to a one-line pill showing the newest
          message, so it stops covering the world/hero. Tap to open the
          full chat; desktop keeps the always-open chatbox. */}
      {phone && !chatOpen ? (
        <button
          type="button"
          data-hud="chat-pill"
          onClick={() => setChatOpen(true)}
          title="Open chat"
          aria-label="Open chat"
          style={{
            position: "absolute", left: "calc(196px + env(safe-area-inset-left))",
            bottom: "calc(8px + env(safe-area-inset-bottom))", zIndex: 6,
            maxWidth: "min(230px, calc(100vw - 210px))", minHeight: 44,
            display: "flex", alignItems: "center", gap: 5,
            background: "rgba(14,21,17,0.92)", border: "1px solid #3d5546",
            borderRadius: 999, padding: "4px 12px", cursor: "pointer",
            color: "#ece0c8", fontSize: 10, fontWeight: "bold",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}
        >
          💬 {(() => { const msgs = state.chatLogs.map(l => String(l?.message ?? "")).filter(m => m && !/Auto-save/i.test(m)); const last = msgs[msgs.length - 1]; return last ? (last.length > 34 ? last.slice(0, 34) + "…" : last) : "Chat"; })()}
        </button>
      ) : (
      <div style={{
        position: "absolute", left: tiny ? 150 : 0, right: 0,
        bottom: tiny ? tabbarH + 14 : 0,
        height: 0, zIndex: 5, pointerEvents: "none",
      }}>
        <div style={{ pointerEvents: "auto" }}>
          <Chatbox
            messages={state.chatLogs}
            showFilters={!tiny && !short}
            width={compactLandscapeLane ? "calc(100vw - 340px)" : compact ? (tiny ? "calc(100vw - 158px)" : "44vw") : "240px"}
          />
          {phone && (
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              title="Collapse chat"
              aria-label="Collapse chat"
              style={{
                position: "absolute", left: 248, bottom: 8, zIndex: 6,
                minWidth: 44, minHeight: 44, borderRadius: 999, cursor: "pointer",
                background: "rgba(14,21,17,0.92)", border: "1px solid #3d5546",
                color: "#ece0c8", fontSize: 11, fontWeight: "bold",
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>
      )}

      {/* === BOTTOM-RIGHT: Unified Non-Overlapping HUD Panel & Tab Bar === */}
      <div ref={tabbarRef} data-hud="tabbar" role="navigation" aria-label="Game menus" style={{
        position: "absolute",
        // Clear of the screen edge: at bottom 6 the tab labels were clipped.
        bottom: "calc(10px + env(safe-area-inset-bottom))",
        right: "calc(6px + env(safe-area-inset-right))",
        zIndex: 30,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
      }}>
        {/* Content Drawer (sits cleanly ABOVE the tab bar) */}
        {isMainTabOpen && (
          <div style={{
            // 228 leaves 96px of the chat visible on a 320px screen.
            width: compact ? "min(228px, calc(100vw - 140px))" : 228,
            maxHeight: "min(275px, calc(100dvh - 150px))",
            background: "linear-gradient(180deg, rgba(14,22,18, 0.98) 0%, rgba(8,12,10, 0.99) 100%)",
            border: "1.5px solid #7D9684",
            borderBottom: "1px solid #263B30",
            borderRadius: "6px 6px 0 0",
            overflowY: "auto",
            padding: 8,
            boxShadow: "0 -4px 16px rgba(0,0,0,0.85)",
            marginBottom: 2,
          }}>
            {/* Tab Header with Close Button */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, paddingBottom: 2, borderBottom: "1px solid #263B30" }}>
              <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>
                {MAIN_TABS.find(tab => tab.id === activeTab)?.icon} {t(MAIN_TABS.find(tab => tab.id === activeTab)?.label ?? "")}
              </span>
              <button
                onClick={() => setActiveTab("")}
                aria-label="Close tab"
                style={{ background: "none", border: "none", color: "#FF6666", cursor: "pointer", fontSize: 12, fontWeight: "bold", minWidth: 44, minHeight: 44 }}
                title="Close Tab"
              >
                ✕
              </button>
            </div>

            {/* Inventory Tab */}
            {activeTab === "inventory" && (
              <div>
                <div style={{ display: "flex", gap: 2, marginBottom: 4 }}>
                  <button
                    onClick={() => {
                      setState(s => {
                        const n = equipBestGear(s);
                        addChat(s, n > 0
                          ? `⚡ Equipped your best gear (${n} slot${n === 1 ? "" : "s"}).`
                          : "⚡ You already wear the best gear you carry.", n > 0 ? "#8FBC6A" : "#E0A458");
                      });
                      forceUpdate();
                    }}
                    style={{ flex: 1, background: "linear-gradient(180deg, #2E483B 0%, #1A2821 100%)", border: "1px solid #B98A4E", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: "4px 0", borderRadius: 3, cursor: "pointer" }}
                    title="Wear the best weapon, armour and shield you carry"
                  >
                    ⚡ Best
                  </button>
                  <button
                    onClick={() => {
                      setState(s => {
                        if (!eatBestFood(s, 1)) addChat(s, "You have no plain food in the bag.", "#FF9800");
                      });
                      forceUpdate();
                    }}
                    style={{ flex: 1, background: "linear-gradient(180deg, #1B5E20 0%, #0E3A12 100%)", border: "1px solid #4CAF50", color: "#C8F5C8", fontSize: 9, fontWeight: "bold", padding: "4px 0", borderRadius: 3, cursor: "pointer" }}
                    title="Eat the best plain food in the bag"
                  >
                    🍗 Eat
                  </button>
                  <button
                    onClick={() => {
                      setMoveMode(v => !v);
                      setInspectMode(false);
                      setMoveSourceSlot(null);
                    }}
                    style={{
                      flex: 1,
                      background: moveMode
                        ? "linear-gradient(180deg, #0D47A1 0%, #07285C 100%)"
                        : "linear-gradient(180deg, #16231D 0%, #0D1410 100%)",
                      border: moveMode ? "1px solid #63C7B2" : "1px solid #385747",
                      color: moveMode ? "#E1F5FE" : "#ECE0C8",
                      fontSize: 9, fontWeight: "bold", padding: "4px 0", borderRadius: 3, cursor: "pointer",
                    }}
                    title="Toggle Move Mode to rearrange pack slots"
                  >
                    {moveMode ? "🔄 Move ✓" : "🔄 Move"}
                  </button>
                  <button
                    onClick={() => {
                      setInspectMode(v => !v);
                      setMoveMode(false);
                      setInspectedSlot(null);
                      setMoveSourceSlot(null);
                    }}
                    style={{
                      flex: 1,
                      background: inspectMode
                        ? "linear-gradient(180deg, #2E6B5E 0%, #173D33 100%)"
                        : "linear-gradient(180deg, #16231D 0%, #0D1410 100%)",
                      border: inspectMode ? "1px solid #63C7B2" : "1px solid #385747",
                      color: inspectMode ? "#E0F7FA" : "#ECE0C8",
                      fontSize: 9, fontWeight: "bold", padding: "4px 0", borderRadius: 3, cursor: "pointer",
                    }}
                    title="Toggle Inspect Mode (or long-press any item)"
                  >
                    {inspectMode ? "🔍 Info ✓" : "🔍 Info"}
                  </button>
                </div>
                <button
                  onClick={() => setShowHerbalismLab(true)}
                  style={{
                    width: "100%",
                    background: "linear-gradient(180deg, #3D8578 0%, #1E4A3E 100%)",
                    border: "1px solid #63B3A2",
                    color: "#E0F2F1",
                    fontSize: 9,
                    fontWeight: "bold",
                    padding: "3px 0",
                    borderRadius: 3,
                    cursor: "pointer",
                    marginBottom: 4,
                  }}
                >
                  🧪 Open Herbalism Laboratory ⚗️
                </button>

                {/* Item Inspector Card (long-press or Info mode) */}
                {inspectedSlot !== null && player.inventory[inspectedSlot] && (() => {
                  const slot = player.inventory[inspectedSlot]!;
                  const def = getItem(slot.itemId);
                  const affix = (slot as any).affix as { displayName: string; rarity: string; mods: Record<string, number> } | undefined;
                  const rarity = (affix?.rarity ?? def.tier ?? "COMMON").toUpperCase();
                  const tierColor = rarity === "MYTHIC" || rarity === "LEGENDARY"
                    ? "#D99A4E"
                    : rarity === "RARE" || rarity === "EPIC"
                      ? "#E040FB"
                      : rarity === "UNCOMMON" ? "#4CAF50" : "#ECE0C8";
                  const bound = isBoundItem(slot.itemId);
                  const primaryLabel =
                    (slot.itemId.startsWith("riddle_scroll") || slot.itemId.startsWith("clue_scroll")) ? "📜 Read"
                      : (isCasketItem(slot.itemId) || slot.itemId.startsWith("reward_casket") || def.isSurpriseChest) ? "🎁 Open"
                        : slot.itemId === "house_teleport_tab" ? "🌀 Teleport"
                          : def.isPet ? (player.activePet === slot.itemId ? "🐾 Dismiss" : "🐾 Summon")
                            : slot.itemId.startsWith("grimy_") ? "🌿 Clean"
                              : slot.itemId === "slayer_gem" ? "💎 Check bounty"
                                : slot.itemId === "slayer_ring" ? "💍 Teleport to Brindle"
                                  : FIREMAKING_XP[slot.itemId] ? (slot.itemId === "yew_logs" && countItem(player, "knife") > 0 ? "🏹 Carve bow" : "🔥 Burn")
                              : def.slot ? "⚔️ Equip"
                                : def.prayerXp ? "🕯️ Bury"
                                  : (def.isPotion || slot.itemId.includes("potion") || slot.itemId.includes("brew")) ? "🧪 Drink"
                                    : (def.isConsumable || def.healAmount) ? "🍗 Eat"
                                      : null;
                  const statTags: string[] = [];
                  const atk = Math.max(def.attackBonus ?? 0, def.attackSlash ?? 0, def.attackCrush ?? 0, def.attackStab ?? 0);
                  if (atk > 0) statTags.push(`ATK +${atk}`);
                  if ((def.strengthBonus ?? 0) > 0) statTags.push(`STR +${def.strengthBonus}`);
                  if ((def.attackRanged ?? 0) > 0) statTags.push(`RNG +${def.attackRanged}`);
                  if ((def.attackMagic ?? 0) > 0) statTags.push(`MAG +${def.attackMagic}`);
                  const armor = Math.max(def.defenceBonus ?? 0, def.defenceMelee ?? 0);
                  if (armor > 0) statTags.push(`DEF +${armor}`);
                  if ((def.healAmount ?? 0) > 0) statTags.push(`+${def.healAmount} HP`);
                  if ((def.prayerRestore ?? 0) > 0) statTags.push(`+${def.prayerRestore} Pray`);
                  if ((def.levelRequirement ?? 0) > 1) statTags.push(`Req Lv ${def.levelRequirement}`);
                  return (
                    <div style={{
                      marginBottom: 5,
                      background: "rgba(9,14,11, 0.98)",
                      border: `1px solid ${tierColor}`,
                      borderRadius: 5,
                      padding: 6,
                    }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 0 }}>
                          <span style={{ fontSize: 16 }}>{def.iconEmoji}</span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ color: tierColor, fontSize: 10, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {affix?.displayName ?? def.name}{slot.amount > 1 ? ` ×${slot.amount}` : ""}
                            </div>
                            <div style={{ color: "#9E9E9E", fontSize: 9 }}>
                              {rarity} · {def.value.toLocaleString()} gp{bound ? " · 🔒 Bound" : ""}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => setInspectedSlot(null)}
                          style={{ background: "none", border: "none", color: "#EF9A9A", fontSize: 11, fontWeight: "bold", cursor: "pointer", padding: "0 2px" }}
                          title="Close inspector"
                          aria-label="Close inspector"
                        >
                          ✕
                        </button>
                      </div>
                      <div style={{ color: "#ECE0C8", fontSize: 9, lineHeight: 1.25, marginTop: 3 }}>
                        {def.examine}
                      </div>
                      {statTags.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginTop: 4 }}>
                          {statTags.map(tag => (
                            <span key={tag} style={{ background: "#15211B", border: "1px solid #2E483B", color: "#ECD3A0", fontSize: 9, padding: "1px 4px", borderRadius: 3 }}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {affix?.mods && Object.keys(affix.mods).length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginTop: 3 }}>
                          {Object.entries(affix.mods).map(([k, v]) => (
                            <span key={k} style={{ background: "rgba(171,71,188,0.18)", border: "1px solid #AB47BC", color: "#EA80FC", fontSize: 9, padding: "1px 4px", borderRadius: 3 }}>
                              ✨ +{typeof v === "number" && v < 1 ? `${Math.round(v * 100)}%` : v} {k}
                            </span>
                          ))}
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
                        {primaryLabel && (
                          <button
                            onClick={() => {
                              handleInvClick(inspectedSlot);
                              setInspectedSlot(null);
                            }}
                            style={{ flex: 1, background: "linear-gradient(180deg, #1B5E20 0%, #0E3A12 100%)", border: "1px solid #4CAF50", color: "#E8F5E9", fontSize: 9, fontWeight: "bold", padding: "5px 4px", borderRadius: 3, cursor: "pointer" }}
                          >
                            {primaryLabel}
                          </button>
                        )}
                        <button
                          disabled={bound}
                          onClick={() => {
                            setState(s => { dropInventoryItem(s, inspectedSlot); });
                            setInspectedSlot(null);
                            forceUpdate();
                          }}
                          style={{
                            flex: 1,
                            background: bound ? "#111A15" : "linear-gradient(180deg, #5D1A1A 0%, #3A0E0E 100%)",
                            border: bound ? "1px solid #263B30" : "1px solid #EF5350",
                            color: bound ? "#777" : "#FFCDD2",
                            fontSize: 9, fontWeight: "bold", padding: "5px 4px", borderRadius: 3,
                            cursor: bound ? "not-allowed" : "pointer",
                          }}
                        >
                          {bound ? "🔒 Bound" : "🗑️ Drop"}
                        </button>
                      </div>
                    </div>
                  );
                })()}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2 }}>
                  {player.inventory.map((slot, i) => {
                    const hasAffix = !!(slot as any)?.affix;
                    const isSelected = inspectedSlot === i;
                    const isMoveSrc = moveSourceSlot === i;
                    return (
                      <div
                        key={i}
                        onPointerDown={e => {
                          if (!slot) return;
                          invLongPressedRef.current = false;
                          invPressStartRef.current = { x: e.clientX, y: e.clientY };
                          if (invPressTimerRef.current) window.clearTimeout(invPressTimerRef.current);
                          invPressTimerRef.current = window.setTimeout(() => {
                            invLongPressedRef.current = true;
                            setInspectedSlot(i);
                            if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
                          }, 380);
                        }}
                        onPointerMove={e => {
                          if (!invPressStartRef.current || !invPressTimerRef.current) return;
                          const dx = e.clientX - invPressStartRef.current.x;
                          const dy = e.clientY - invPressStartRef.current.y;
                          if (Math.hypot(dx, dy) > 10) {
                            window.clearTimeout(invPressTimerRef.current);
                            invPressTimerRef.current = null;
                          }
                        }}
                        onPointerUp={() => {
                          if (invPressTimerRef.current) {
                            window.clearTimeout(invPressTimerRef.current);
                            invPressTimerRef.current = null;
                          }
                        }}
                        onPointerCancel={() => {
                          if (invPressTimerRef.current) {
                            window.clearTimeout(invPressTimerRef.current);
                            invPressTimerRef.current = null;
                          }
                        }}
                        onContextMenu={e => {
                          if (!slot) return;
                          e.preventDefault();
                          setInspectedSlot(i);
                        }}
                        onClick={() => {
                          if (invLongPressedRef.current) {
                            invLongPressedRef.current = false;
                            return;
                          }
                          if (moveMode) {
                            if (moveSourceSlot === null) {
                              if (slot) setMoveSourceSlot(i);
                            } else {
                              setState(s => { swapInventorySlots(s, moveSourceSlot, i); });
                              setMoveSourceSlot(null);
                              forceUpdate();
                            }
                            return;
                          }
                          if (!slot) return;
                          if (inspectMode) {
                            setInspectedSlot(isSelected ? null : i);
                            return;
                          }
                          handleInvClick(i);
                        }}
                        style={{
                          ...invSlotStyle,
                          border: isMoveSrc
                            ? "1.5px solid #8FBC6A"
                            : isSelected
                              ? "1.5px solid #63C7B2"
                              : hasAffix
                                ? "1px solid #AB47BC"
                                : invSlotStyle.border,
                        }}
                        title={slot ? `${(slot as any).affix?.displayName ?? getItem(slot.itemId).name} (hold to inspect)` : `Empty (${i + 1})`}
                      >
                        {slot && (
                          <>
                            <ItemSprite itemId={slot.itemId} fallback={getItem(slot.itemId).iconEmoji} size={28} />
                            {hasAffix && (
                              <span style={{ position: "absolute", top: 1, left: 2, fontSize: 7, color: "#EA80FC", pointerEvents: "none" }}>✨</span>
                            )}
                            {slot.amount > 1 && <span style={stackCountStyle}>{slot.amount}</span>}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Worn Equipment Tab */}
            {activeTab === "worn_equipment" && (
              <div>
                {/* The hero as worn, so equipping reads on the figure too */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, marginBottom: 6 }}>
                  <HeroFigure
                    appearance={player.appearance}
                    characterClass={player.class}
                    crestEmoji={player.emoji}
                    equipment={player.equipment}
                    size={84}
                  />
                  <div style={{ color: "#E8D9BC", fontSize: 9, fontWeight: "bold" }}>
                    {player.name} · {player.class || "Warrior"}
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 2 }}>
                  {EQUIP_SLOTS.map(({ slot, label, emoji }) => {
                    const itemId = player.equipment[slot];
                    const def = itemId ? getItem(itemId) : null;
                    return (
                      <div key={slot} onClick={() => itemId && handleEquipClick(slot)} style={equipSlotStyle} title={def ? `${def.name} (tap to unequip)` : label}>
                        {def ? <ItemSprite itemId={itemId!} fallback={def.iconEmoji} size={28} /> : <span style={{ fontSize: 10, opacity: 0.3 }}>{emoji}</span>}
                      </div>
                    );
                  })}
                </div>

                {/* Follower Pet */}
                <div style={{ marginTop: 6, background: "rgba(0,0,0,0.4)", padding: 4, borderRadius: 3, border: "1px solid #263B30" }}>
                  <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>🐾 Follower Pet: </span>
                  <span style={{ color: player.activePet ? "#8FBC6A" : "#888", fontSize: 9 }}>
                    {player.activePet ? getItem(player.activePet).name : "None (Summon from inv)"}
                  </span>
                </div>

                <button
                  onClick={() => setShowAppearanceModal(true)}
                  style={{
                    marginTop: 6,
                    width: "100%",
                    minHeight: 44,
                    padding: "6px 0",
                    background: "linear-gradient(180deg, #6B4C9A 0%, #42296B 100%)",
                    border: "1px solid #B98A4E",
                    borderRadius: 4,
                    color: "#E0A458",
                    fontSize: 10,
                    fontWeight: "bold",
                    cursor: "pointer",
                  }}
                >
                  🪞 Style Hero &amp; Outfit Dyes
                </button>
              </div>
            )}

            {/* Combat Tab */}
            {activeTab === "combat_stats" && (
              <div>
                <div style={{ color: "#FFF", fontSize: 9, marginBottom: 3 }}>Combat Level: <span style={{ color: "#E8C47A", fontWeight: "bold" }}>{player.combatLevel}</span></div>
                
                {/* Special Attack Bar */}
                <div style={{ marginBottom: 4, background: "rgba(0,0,0,0.5)", padding: 4, borderRadius: 4, border: "1px solid #263B30" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                    <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>⚡ SPECIAL ATTACK</span>
                    <span style={{ color: "#63C7B2", fontSize: 9, fontWeight: "bold" }}>{player.specEnergy ?? 100}%</span>
                  </div>
                  <div style={{ width: "100%", height: 6, background: "#1a1a0a", borderRadius: 3, overflow: "hidden", marginBottom: 4 }}>
                    <div style={{ width: `${player.specEnergy ?? 100}%`, height: "100%", background: "linear-gradient(90deg, #6FAE5E, #63C7B2)" }} />
                  </div>

                  {weaponDef?.specialAttackCost ? (
                    <button
                      onClick={() => {
                        setState(s => { toggleSpecialAttack(s); });
                        forceUpdate();
                      }}
                      style={{
                        width: "100%",
                        padding: "3px 0",
                        background: player.specActive ? "linear-gradient(180deg, #6FAE5E 0%, #007E33 100%)" : "#15211B",
                        border: player.specActive ? "1.5px solid #8FBC6A" : "1px solid #2E483B",
                        color: player.specActive ? "#FFF" : "#E0A458",
                        fontSize: 9,
                        fontWeight: "bold",
                        cursor: "pointer",
                        borderRadius: 3,
                      }}
                    >
                      {player.specActive ? `⚡ SPECIAL ACTIVE: ${weaponDef.specialAttackName}` : `Arm special attack (${weaponDef.specialAttackCost}% energy)`}
                    </button>
                  ) : slottedArt ? (
                    <div style={{ color: "#9DB8A6", fontSize: 9, textAlign: "center" }}>
                      No weapon special — your Sigil Art (weapon skill) below spends this energy instead.
                    </div>
                  ) : (
                    <div style={{ color: "#888", fontSize: 9, textAlign: "center" }}>
                      Equip Dragon weaponry or Godblade for special attacks!
                    </div>
                  )}
                  {slottedArt && (
                    <div style={{ marginTop: 4, color: "#ECD3A0", fontSize: 9, lineHeight: 1.4 }}>
                      ✨ Sigil Art (weapon skill): {slottedArt.emoji} <b>{slottedArt.name}</b> — {slottedArt.printed}{" "}
                      {state.kindled?.artArmed
                        ? "ARMED for your next attack."
                        : state.tick < (state.kindled?.artReadyTick ?? 0)
                          ? `Cooling down (${Math.ceil(((state.kindled?.artReadyTick ?? 0) - state.tick) * ART_TICK_SECONDS)}s).`
                          : "Tap ART (key R) to arm it."}
                    </div>
                  )}
                </div>

                {/* Slayer Active Bounty Banner */}
                {player.slayerTask && (
                  <div style={{ marginBottom: 4, background: "rgba(224,64,251,0.12)", border: "1px solid #AB47BC", padding: 4, borderRadius: 3 }}>
                    <div style={{ color: "#63C7B2", fontSize: 9, fontWeight: "bold" }}>🗡️ Slayer Bounty</div>
                    <div style={{ color: "#FFF", fontSize: 9 }}>
                      {player.slayerTask.countRemaining}/{player.slayerTask.totalCount} {player.slayerTask.monsterName}
                    </div>
                  </div>
                )}

                <div style={{ color: "#FFF", fontSize: 9, marginBottom: 2 }}>Combat Style:</div>
                {(["ACCURATE", "AGGRESSIVE", "DEFENSIVE"] as const).map(style => (
                  <button
                    key={style}
                    onClick={() => { setState(s => { s.player.combatStyle = style; }); forceUpdate(); }}
                    style={{
                      display: "block", width: "100%", padding: "2px 4px", marginBottom: 2,
                      color: "#FFF", fontSize: 9, cursor: "pointer", borderRadius: 3,
                      background: player.combatStyle === style ? "#263B30" : "#2a2a1a",
                      border: player.combatStyle === style ? "1px solid #E8C47A" : "1px solid #555",
                    }}
                  >
                    {style}
                  </button>
                ))}

                <button
                  onClick={() => {
                    setState(s => {
                      s.player.autoRetaliate = !(s.player.autoRetaliate !== false);
                    });
                    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
                    forceUpdate();
                  }}
                  style={{
                    marginTop: 4,
                    width: "100%",
                    padding: "4px 6px",
                    borderRadius: 4,
                    fontSize: 9,
                    fontWeight: "bold",
                    cursor: "pointer",
                    background: player.autoRetaliate !== false
                      ? "linear-gradient(180deg, #1B5E20 0%, #0E3A12 100%)"
                      : "#131E19",
                    border: player.autoRetaliate !== false ? "1px solid #4CAF50" : "1px solid #2E483B",
                    color: player.autoRetaliate !== false ? "#C8F5C8" : "#B0BEC5",
                  }}
                  title="Fight back (auto-retaliate): automatically strike back when attacked while idle"
                >
                  {player.autoRetaliate !== false ? "⚔️ Fight back: ON" : "🛡️ Fight back: OFF"}
                </button>
              </div>
            )}

            {/* Magic Tab */}
            {activeTab === "magic_spellbook" && (
              <div>
                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {[
                    { id: "wind_strike", name: "Wind Strike", icon: "💨", runes: [["air_rune", "Air", 1], ["mind_rune", "Mind", 1]] as const, max: "8 dmg", color: "#81D4FA" },
                    { id: "fire_blast", name: "Fire Blast", icon: "🔥", runes: [["fire_rune", "Fire", 4], ["air_rune", "Air", 3], ["chaos_rune", "Chaos", 1]] as const, max: "18 dmg", color: "#FF7043" },
                    { id: "glacial_barrage", name: "Glacial Barrage", icon: "❄️", runes: [["water_rune", "Water", 6], ["death_rune", "Death", 4], ["blood_rune", "Blood", 2]] as const, max: "30 dmg + Freeze", color: "#63C7B2" },
                  ].map(spell => {
                    const isAutocasting = player.autocastSpell === spell.id;
                    const canCast = spell.runes.every(([id, , need]) => countItem(player, id) >= need);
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
                          background: isAutocasting ? "rgba(99,199,178, 0.25)" : "#0E1612",
                          border: isAutocasting ? "1.5px solid #63C7B2" : "1px solid #263B30",
                          borderRadius: 3,
                          padding: "3px 5px",
                          cursor: "pointer",
                          opacity: canCast || isAutocasting ? 1 : 0.78,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ color: spell.color, fontSize: 9, fontWeight: "bold" }}>
                            {spell.icon} {spell.name}
                          </span>
                          <span style={{ fontSize: 9, color: isAutocasting ? "#8FBC6A" : "#AAA", fontWeight: "bold" }}>
                            {isAutocasting ? "AUTOCASTING" : spell.max}
                          </span>
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
                          {spell.runes.map(([runeId, label, need]) => {
                            const have = countItem(player, runeId);
                            const ok = have >= need;
                            return (
                              <span key={runeId} style={{
                                fontSize: 9,
                                fontWeight: "bold",
                                color: ok ? "#81C784" : "#EF9A9A",
                              }}>
                                {label} {have}/{need}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {(() => {
                  const cdTicks = Math.max(0, (state.homeTeleportReadyTick ?? 0) - state.tick);
                  const cdSecs = Math.ceil(cdTicks * 0.6);
                  const disabled = cdTicks > 0 || state.zoneId === "deep_emberwilds";
                  return (
                    <button
                      onClick={() => {
                        setState(s => { homeTeleport(s); });
                        if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
                        forceUpdate();
                      }}
                      style={{
                        marginTop: 5,
                        width: "100%",
                        padding: "5px 6px",
                        borderRadius: 4,
                        fontSize: 9,
                        fontWeight: "bold",
                        cursor: disabled ? "not-allowed" : "pointer",
                        background: disabled ? "#111A15" : "linear-gradient(180deg, #0D47A1 0%, #07285C 100%)",
                        border: disabled ? "1px solid #263B30" : "1px solid #4FC3F7",
                        color: disabled ? "#9E9E9E" : "#E1F5FE",
                      }}
                      title="Free teleport back to Brindle Town (30s cooldown)"
                    >
                      {cdTicks > 0 ? `🏠 Home Teleport (${cdSecs}s)` : "🏠 Brindle Home Teleport"}
                    </button>
                  );
                })()}
              </div>
            )}

            {/* Lantern Sigils & Oaths Tab */}
            {activeTab === "prayer" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #263B30", paddingBottom: 3 }}>
                  <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>
                    🕯️ Radiance: {player.prayer}/{player.maxPrayer}
                  </span>
                  <span style={{ color: "#AAA", fontSize: 9 }}>
                    Active: {(player.activeSigils ?? []).length}
                  </span>
                </div>
                <div style={{ color: "#9DB8A6", fontSize: 9, lineHeight: 1.35 }}>
                  Lantern Sigils below are Radiance toggles. Sigil Arts (weapon skills) are
                  different: active skills earned from bosses/quests, slotted at a lit shrine
                  or your cottage (Journal → Boss Codex lists them).
                </div>
                {/* Lantern Oath controls: carried light + placed lanterns.
                    Lives here (not only the quick belt) so compact phones,
                    where the belt is hidden, can always reach it. */}
                <div style={{ background: "#0B120F", border: "1px solid #8A6A34", borderRadius: 4, padding: "5px 6px", display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ color: "#FFD98A", fontSize: 9, lineHeight: 1.35 }}>🏮 {lanternSummary(player.lantern)}</div>
                  <div style={{ color: "#ECD3A0", fontSize: 9, lineHeight: 1.35 }}>🏮 {shrineSummary(player.sideways)} Tap a shrine to rest or travel; the journal lists every shrine.</div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button
                      onClick={() => { setState(st => { toggleLantern(st); }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15); forceUpdate(); }}
                      style={{ flex: 1, minHeight: 44, background: player.lantern?.lit ? "linear-gradient(180deg, #6B4E1E 0%, #3D2C10 100%)" : "linear-gradient(180deg, #15211B 0%, #0D1410 100%)", border: "1px solid #E0A458", color: "#FFE9BC", borderRadius: 4, fontSize: 10, fontWeight: "bold", cursor: "pointer" }}
                      title="Oath lantern: tap to douse or relight the light you carry (lights 4 tiles in dark places)">
                      🏮 Lantern {player.lantern?.taught ? (player.lantern.lit ? "ON" : "OFF") : "—"}
                    </button>
                    {(() => {
                      const nearPlaced = (player.lantern?.placed ?? []).some(pl =>
                        pl.zoneId === state.zoneId && tileDist(player.tileX, player.tileY, pl.x, pl.y) <= 2);
                      return (
                        <button
                          onClick={() => { setState(st => { if (nearPlaced) retrieveLantern(st); else placeLantern(st); }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15); forceUpdate(); }}
                          style={{ flex: 1, minHeight: 44, background: "linear-gradient(180deg, #203128 0%, #111A15 100%)", border: "1px solid #8A6A34", color: "#FFE9BC", borderRadius: 4, fontSize: 10, fontWeight: "bold", cursor: "pointer" }}
                          title={nearPlaced ? "Pick this placed lantern back up (revealed paths stay open)" : `Set a lantern down here (lights 3 tiles; reveals gloom-hidden paths; ${player.lantern?.placed.length ?? 0}/${MAX_PLACED} placed)`}>
                          {nearPlaced ? "🏮 Pick up" : `🏮 Place (${player.lantern?.placed.length ?? 0}/${MAX_PLACED})`}
                        </button>
                      );
                    })()}
                  </div>
                  <div style={{ color: "#CE93D8", fontSize: 9, lineHeight: 1.35 }}>{sidewaysSummary(player.sideways, state.zoneId)}</div>
                  <button
                    onClick={() => { setState(st => { stepSideways(st); }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20); forceUpdate(); }}
                    style={{ width: "100%", minHeight: 44, background: player.sideways?.inGloom ? "linear-gradient(180deg, #4A2A6B 0%, #2A1745 100%)" : "linear-gradient(180deg, #241A38 0%, #140E24 100%)", border: "1.5px solid #7E5CA8", color: "#EBDFFF", borderRadius: 4, fontSize: 11, fontWeight: "bold", cursor: "pointer" }}
                    title={player.sideways?.inGloom
                      ? "Step back into the waking world. Always safe — Hollow Echoes cannot follow."
                      : "Step sideways into the Gloom (lit lantern required; G key). Stronger, richer creatures; a Hollow Echo hunts after 250 ticks (2.5 min). Boss arenas refuse the step."}>
                    {player.sideways?.inGloom
                      ? isGloomSafeZone(state.zoneId)
                        ? "🌑 Step Back (safe zone — no Echo)"
                        : `🌑 Step Back (Echo in ${nextEchoAtTicks(player.sideways.gloomTicks) - player.sideways.gloomTicks} ticks)`
                      : "🌑 Step Sideways into the Gloom"}
                  </button>
                </div>
                <div style={{ maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 }}>
                  {[
                    { id: "sigil_hearth", name: "Sigil of the Hearth", emoji: "🕯️", levelReq: 1, desc: "Restores +2 HP every 5 ticks while active.", color: "#E8B878" },
                    { id: "sigil_cinder", name: "Cinderstrike Oath", emoji: "🔥", levelReq: 10, desc: "Imbues strikes with burning embers (+15% Dmg).", color: "#FF5722" },
                    { id: "sigil_iron_ward", name: "Iron Ward", emoji: "🛡️", levelReq: 20, desc: "Hardens resolve (+25% Armor & +8% Damage Reduction).", color: "#90CAF9" },
                    { id: "sigil_sylvan_eye", name: "Sylvan Eagle Eye", emoji: "🦅", levelReq: 30, desc: "Eagle focus (+20% Ranged & +8% Crit Chance).", color: "#66BB6A" },
                    { id: "sigil_astral_surge", name: "Astral Surge", emoji: "✨", levelReq: 40, desc: "Celestial ether amplifying magical surge by +25%.", color: "#BA68C8" },
                    { id: "sigil_ninth_oath", name: "The Ninth Oath", emoji: "👑", levelReq: 50, desc: "Mastery: +10% Crit, +10% Damage Reduction, Void Shield.", color: "#E0A458" },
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
                            ? "linear-gradient(180deg, #203128 0%, #101915 100%)"
                            : isUnlocked ? "#0B120F" : "#080D0B",
                          border: isActive ? `1.5px solid ${sigil.color}` : isUnlocked ? "1px solid #263B30" : "1px dashed #15211B",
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
                            <span style={{ color: isActive ? sigil.color : "#FFF", fontSize: 9, fontWeight: "bold" }}>
                              {sigil.name}
                            </span>
                            <span style={{ color: isUnlocked ? (isActive ? "#8FBC6A" : "#888") : "#FF4444", fontSize: 9, fontWeight: "bold" }}>
                              {isUnlocked ? (isActive ? "ACTIVE" : `Lvl ${sigil.levelReq}`) : `Lvl ${sigil.levelReq}`}
                            </span>
                          </div>
                          <div style={{ color: "#AAA", fontSize: 9, lineHeight: 1.2, marginTop: 1 }}>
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
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    onClick={() => setShowWorkshopDialog(true)}
                    style={{
                      flex: 1, background: "linear-gradient(180deg, #283E33 0%, #16231D 100%)",
                      border: "1px solid #7D9684", color: "#ECD9B8", fontSize: 9, fontWeight: "bold",
                      borderRadius: 4, padding: "3px 4px", cursor: "pointer",
                    }}
                  >
                    🛠️ Craft &amp; Fletch
                  </button>
                  <button
                    onClick={() => setShowHerbalismLab(true)}
                    style={{
                      flex: 1, background: "linear-gradient(180deg, #1E4A3E 0%, #12291F 100%)",
                      border: "1px solid #4FAE9D", color: "#C4DDD2", fontSize: 9, fontWeight: "bold",
                      borderRadius: 4, padding: "3px 4px", cursor: "pointer",
                    }}
                  >
                    🧪 Brew Herbs
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "2px 4px" }}>
                                    {[...SKILLS, ...newSkillDefs()].map(skill => {
                    const s = player.skills[skill.id];
                    if (!s) return null;
                    const level = getLevelForXp(s.xp);
                    const floorXp = getXpForLevel(level);
                    const nextXp = getXpForLevel(level + 1);
                    const pct = nextXp > floorXp ? Math.min(100, Math.max(0, ((s.xp - floorXp) / (nextXp - floorXp)) * 100)) : 100;
                    return (
                      <div key={skill.id} style={{ display: "flex", flexDirection: "column", gap: 1, padding: "1px 0 2px" }} title={`${skill.name} ${level}: ${Math.floor(s.xp).toLocaleString()} XP (next level at ${nextXp.toLocaleString()}). ${SKILL_GUIDE[skill.id] ?? ""}`}>
                        <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                          <span style={{ fontSize: 9 }}>{skill.iconEmoji}</span>
                          <span style={{ color: "#FFF", fontSize: 9, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{skill.name}</span>
                          <span style={{ color: "#E8C47A", fontSize: 9, fontWeight: "bold", marginLeft: "auto" }}>{level}</span>
                        </div>
                        <div style={{ height: 1.5, background: "rgba(0,0,0,0.5)", borderRadius: 2, overflow: "hidden", opacity: 0.8 }}>
                          <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg, #7A5A34, #C9A05E)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quests Tab */}
            {activeTab === "quest_journal" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>📜 Quests</span>
                  <span style={{ color: "#8FBC6A", fontSize: 9, fontWeight: "bold" }}>⭐ {player.questPoints ?? 0} Oath Points</span>
                  <button
                    onClick={() => setShowJournal(true)}
                    style={{ background: "#263B30", border: "1px solid #E0A458", color: "#E0A458", fontSize: 9, fontWeight: "bold", padding: "2px 6px", borderRadius: 3, cursor: "pointer" }}>
                    Open Journal
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {questRows.map(row => {
                    const color = row.status === "done" ? "#4CAF50" : row.status === "ready" ? "#8FBC6A" : row.status === "active" ? "#FF9800" : row.status === "locked" ? "#666" : "#63C7B2";
                    const label = row.status === "done" ? "Completed" : row.status === "ready" ? "Ready" : row.status === "active" ? "In Progress" : row.status === "locked" ? "Locked" : "Available";
                    return (
                      <div key={row.quest.id} style={{ background: "linear-gradient(90deg, rgba(14,22,18,0.98), rgba(9,14,11,0.98))", padding: "3px 5px 3px 6px", borderRadius: 4, border: "1px solid #263B30", borderLeft: `3px solid ${color}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ color, fontSize: 9, fontWeight: "bold" }}>{row.quest.main ? "⭐" : "📜"} {row.quest.title}</span>
                          <span style={{ color, fontSize: 9, fontWeight: "bold" }}>{label}</span>
                        </div>
                        {(row.nextStep || row.startHint) && (
                          <div style={{ color: "#CBBFA3", fontSize: 9 }}>▶ {row.nextStep ?? row.startHint}</div>
                        )}
                        <div style={{ color: "#888", fontSize: 9 }}>{row.rewards}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Quick Combat Action Belt. Hidden on phones: it crowded the
            chat window and the tab bar. The same actions live in the pack. */}
        {!compact && (hasFood || hasPotion || hasSpecial || player.lantern?.taught || (player.activeSigils ?? []).length > 0 || (player.skills["prayer"]?.level ?? 1) > 1) && <div style={{
          display: "flex",
          gap: 4,
          marginBottom: 3,
          background: "rgba(9,14,11, 0.94)",
          border: "1px solid #263B30",
          borderRadius: 6,
          padding: "3px 4px",
          touchAction: "manipulation",
          userSelect: "none",
        }}>
          {/* Quick Eat (the one Eat button; no duplicate Eat Food bar) */}
          {hasFood && (
          <button
            onClick={() => {
              const idx = player.inventory.findIndex(s => {
                if (!s) return false;
                const it = getItem(s.itemId);
                return it && (it.healAmount ?? 0) > 0;
              });
              if (idx >= 0) {
                setState(s => { consumeItem(s, idx); });
                if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
                forceUpdate();
              } else {
                addChat(state, "You have no food in your pack.", "#FF9800");
                forceUpdate();
              }
            }}
            style={{
              background: "linear-gradient(180deg, #203128 0%, #111A15 100%)",
              border: "1px solid #FF7043",
              color: "#FFF",
              borderRadius: 4,
              padding: "4px 8px",
              minHeight: 44,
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
          )}

          {/* Quick Potion */}
          {hasPotion && (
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
              } else {
                addChat(state, "You have no potion in your pack.", "#FF9800");
                forceUpdate();
              }
            }}
            style={{
              background: "linear-gradient(180deg, #01579B 0%, #1C3A44 100%)",
              border: "1px solid #29B6F6",
              color: "#FFF",
              borderRadius: 4,
              padding: "4px 8px",
              minHeight: 44,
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
          )}

          {/* Special attack: hidden until a weapon with one is equipped */}
          {hasSpecial && (
          <button
            onClick={() => {
              setState(s => { toggleSpecialAttack(s); });
              if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
              forceUpdate();
            }}
            style={{
              background: player.specActive
                ? "linear-gradient(180deg, #F57F17 0%, #E65100 100%)"
                : "linear-gradient(180deg, #1C2C24 0%, #101814 100%)",
              border: player.specActive ? "1.5px solid #E0A458" : "1px solid #2E483B",
              color: player.specActive ? "#FFF" : "#E0A458",
              boxShadow: player.specActive ? "0 0 8px rgba(224,164,88,0.6)" : "none",
              borderRadius: 4,
              padding: "4px 8px",
              minHeight: 44,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontSize: 10,
              fontWeight: "bold",
            }}
            title="Special attack: tap to arm it for your next hit (uses Special energy)"
          >
            <span>⚡</span>
            <span>Special {player.specEnergy ?? 100}%</span>
          </button>
          )}

          {/* Lantern Sigil toggle: appears once Radiance passes level 1 */}
          {((player.activeSigils ?? []).length > 0 || (player.skills["prayer"]?.level ?? 1) > 1) && (() => {
            const oathActive = (player.activeSigils ?? []).length > 0;
            return (
              <button
                onClick={() => {
                  if (oathActive) {
                    setState(s => { s.player.activeSigils = []; });
                    soundEngine.playUiClick();
                    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
                    forceUpdate();
                    return;
                  }
                  if (player.prayer <= 0) {
                    addChat(state, "You have no Oath Radiance left! Visit a shrine or drink a potion.", "#FF4444");
                    forceUpdate();
                    return;
                  }
                  const oathLvl = player.skills["prayer"]?.level ?? 1;
                  const wpn = player.equipment.WEAPON ? getItem(player.equipment.WEAPON) : null;
                  const isRanged = !!(wpn && (wpn.attackRanged ?? 0) > (wpn.attackBonus ?? 0));
                  const isMage = !!player.autocastSpell || !!(wpn && (wpn.attackMagic ?? 0) > (wpn.attackBonus ?? 0));
                  let sigilId = "sigil_hearth";
                  if (oathLvl >= 50) sigilId = "sigil_ninth_oath";
                  else if (isMage && oathLvl >= 40) sigilId = "sigil_astral_surge";
                  else if (isRanged && oathLvl >= 30) sigilId = "sigil_sylvan_eye";
                  else if (oathLvl >= 20) sigilId = "sigil_iron_ward";
                  else if (oathLvl >= 10) sigilId = "sigil_cinder";
                  setState(s => { s.player.activeSigils = [sigilId]; });
                  soundEngine.playPrayerSound();
                  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
                  forceUpdate();
                }}
                style={{
                  background: oathActive
                    ? "linear-gradient(180deg, #2E6B5E 0%, #173D33 100%)"
                    : "linear-gradient(180deg, #15211B 0%, #0D1410 100%)",
                  border: oathActive ? "1.5px solid #63C7B2" : "1px solid #2E483B",
                  color: oathActive ? "#E0F7FA" : "#C4BBA6",
                  boxShadow: oathActive ? "0 0 8px rgba(99,199,178,0.45)" : "none",
                  borderRadius: 4,
                  padding: "4px 8px",
                  minHeight: 44,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  fontSize: 10,
                  fontWeight: "bold",
                }}
                title="Lantern Sigil (Oath buff): tap to turn your best unlocked sigil on or off"
              >
                <span>🕯️</span>
                <span>{oathActive ? "Sigil ON" : "Sigil"}</span>
              </button>
            );
          })()}

          {/* Oath lantern: carried light toggle + place/pick-up. Same
              actions as the Oaths tab card (the belt is hidden on
              compact phones, so the tab card is the guaranteed route). */}
          {player.lantern?.taught && (
          <>
          <button
            onClick={() => { setState(st => { toggleLantern(st); }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15); forceUpdate(); }}
            style={{
              background: player.lantern.lit
                ? "linear-gradient(180deg, #6B4E1E 0%, #3D2C10 100%)"
                : "linear-gradient(180deg, #15211B 0%, #0D1410 100%)",
              border: player.lantern.lit ? "1.5px solid #E0A458" : "1px solid #2E483B",
              color: "#FFE9BC",
              boxShadow: player.lantern.lit ? "0 0 8px rgba(224,164,88,0.5)" : "none",
              borderRadius: 4, padding: "4px 8px", minHeight: 44, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 3, fontSize: 10, fontWeight: "bold",
            }}
            title="Oath lantern: tap to douse or relight the light you carry (lights 4 tiles in dark places)"
          >
            <span>🏮</span>
            <span>Lantern {player.lantern.lit ? "ON" : "OFF"}</span>
          </button>
          {(() => {
            const nearPlaced = (player.lantern?.placed ?? []).some(pl =>
              pl.zoneId === state.zoneId && tileDist(player.tileX, player.tileY, pl.x, pl.y) <= 2);
            return (
              <button
                onClick={() => { setState(st => { if (nearPlaced) retrieveLantern(st); else placeLantern(st); }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15); forceUpdate(); }}
                style={{
                  background: "linear-gradient(180deg, #203128 0%, #111A15 100%)",
                  border: "1px solid #8A6A34", color: "#FFE9BC",
                  borderRadius: 4, padding: "4px 8px", minHeight: 44, cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 3, fontSize: 10, fontWeight: "bold",
                }}
                title={nearPlaced ? "Pick this placed lantern back up (revealed paths stay open)" : `Set a lantern down here (lights 3 tiles; reveals gloom-hidden paths; ${player.lantern?.placed.length ?? 0}/${MAX_PLACED} placed)`}
              >
                <span>🏮</span>
                <span>{nearPlaced ? "Pick up" : `Place (${player.lantern?.placed.length ?? 0}/${MAX_PLACED})`}</span>
              </button>
            );
          })()}
          <button
            onClick={() => { setState(st => { stepSideways(st); }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20); forceUpdate(); }}
            style={{
              background: player.sideways?.inGloom
                ? "linear-gradient(180deg, #4A2A6B 0%, #2A1745 100%)"
                : "linear-gradient(180deg, #241A38 0%, #140E24 100%)",
              border: "1.5px solid #7E5CA8",
              color: "#EBDFFF",
              boxShadow: player.sideways?.inGloom ? "0 0 8px rgba(155,107,214,0.55)" : "none",
              borderRadius: 4, padding: "4px 8px", minHeight: 44, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 3, fontSize: 10, fontWeight: "bold",
            }}
            title={player.sideways?.inGloom
              ? "Step back into the waking world. Always safe — Hollow Echoes cannot follow."
              : "Step sideways into the Gloom (lit lantern required; G key). Stronger, richer creatures; a Hollow Echo hunts after 250 ticks (2.5 min)."}
          >
            <span>🌑</span>
            <span>{player.sideways?.inGloom
              ? isGloomSafeZone(state.zoneId)
                ? "Step Back (safe zone)"
                : `Step Back (Echo in ${nextEchoAtTicks(player.sideways.gloomTicks) - player.sideways.gloomTicks} ticks)`
              : "Step Sideways"}</span>
          </button>
          </>
          )}
        </div>}

        {/* No duplicate Eat Food / Home Tele / Retaliate bar: Eat is in the
            belt above, Home Teleport in the Magic tab, fight-back
            (auto-retaliate) in the Combat tab. */}
        {/* Permanently Visible Main Gameplay Tab Buttons Row */}
        <div className={compact || short ? "hud-touch-tabs" : undefined} style={{
          display: "flex",
          gap: compact ? 1 : 2,
          alignItems: "center",
          minHeight: compact || short ? 48 : undefined,
          background: "rgba(10,16,13, 0.96)",
          border: "1.5px solid #2E483B",
          borderRadius: isMainTabOpen ? "0 0 6px 6px" : "6px",
          padding: compact ? "2px 2px" : "2px 3px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.75)",
          // Never run off the left edge on a very narrow screen: the row
          // scrolls instead of losing its first tabs. Landscape phones are
          // wide but shallow, so their larger labels need the same guard.
          maxWidth: compact || short ? "calc(100vw - 12px)" : undefined,
          overflowX: compact || short ? "auto" : "visible",
          scrollbarWidth: "none",
        }}>
          {MAIN_TABS.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className="hud-tab-btn"
                aria-pressed={isActive}
                aria-label={t(tab.label)}
                onClick={() => toggleTab(tab.id)}
                style={{
                  background: isActive ? "linear-gradient(180deg, #375546 0%, #17241D 100%)" : "transparent",
                  border: isActive ? "1px solid #E0A458" : "1px solid transparent",
                  borderRadius: 5,
                  padding: "3px 4px 4px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 1,
                  minWidth: short ? 44 : 26,
                  boxShadow: isActive
                    ? "0 0 10px rgba(224,164,88, 0.45), inset 0 1px 0 rgba(255, 245, 200, 0.25), inset 0 -6px 8px rgba(0,0,0,0.35)"
                    : "none",
                  transform: isActive ? "translateY(-1px)" : "none",
                }}
                title={tab.title}
              >
                <span style={{ fontSize: 13 }}>{tab.icon}</span>
                <span style={{ color: isActive ? "#E0A458" : "#AAA", fontSize: fs(9), fontWeight: "bold", whiteSpace: "nowrap", borderBottom: isActive ? "2px solid #E0A458" : "2px solid transparent", paddingBottom: 1 }}>{t(tab.label)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Utility Tab Modals (Options, Music Player, Emotes) */}
      {isUtilityTabOpen && (
        <div style={{
          position: "absolute",
          // Below the objective banner: at top 126 it covered the goal text on
          // every phone. Scrolls instead of running under the tab bar.
          top: Math.max(utilityPanel.top, bannerBottom + 6),
          left: "calc(6px + env(safe-area-inset-left))",
          // On a 320px screen 235 wide covered the minimap and its orbs.
          width: utilityPanel.width,
          maxHeight: `calc(${Math.max(120, vh - Math.max(utilityPanel.top, bannerBottom + 6) - 70)}px - env(safe-area-inset-bottom))`,
          overflowY: "auto",
          background: "linear-gradient(180deg, rgba(14,22,18, 0.98) 0%, rgba(8,12,10, 0.99) 100%)",
          border: "1px solid #7D9684",
          borderTop: "2px solid #E0A458",
          borderRadius: 6,
          padding: 8,
          zIndex: 35,
          boxShadow: "0 10px 28px rgba(0,0,0,0.85), 0 0 12px rgba(224,164,88,0.12)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, borderBottom: "1px solid #263B30", paddingBottom: 2 }}>
            <span style={{ color: "#E0A458", fontSize: 9, fontWeight: "bold" }}>
              {UTILITY_TABS.find(tab => tab.id === activeTab)?.icon} {t(UTILITY_TABS.find(tab => tab.id === activeTab)?.label ?? "")}
            </span>
            <button aria-label="Close panel" onClick={() => setActiveTab("")} style={{ background: "none", border: "none", color: "#FF8A80", cursor: "pointer", fontSize: 12, fontWeight: "bold", minWidth: 44, minHeight: 44 }}>✕</button>
          </div>

          {activeTab === "music_player" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, background: "#090E0B", padding: "4px 6px", borderRadius: 4, border: "1px solid #263B30" }}>
                <div>
                  <span style={{ color: "#63C7B2", fontSize: 9, fontWeight: "bold" }}>Now Playing: </span>
                  <span style={{ color: "#FFF", fontSize: 9 }}>{currentTrackPlaying}</span>
                </div>
                <button
                  onClick={() => {
                    const newMute = !isMuted;
                    setIsMuted(newMute);
                    soundEngine.setMuted(newMute);
                    if (newMute) stopNpcVoice();
                    // Remember the choice: the game was loud again after a reload.
                    onSettingsChanged({ ...settings, muted: newMute });
                  }}
                  style={{
                    background: isMuted ? "#B71C1C" : "#2E7D32",
                    border: "none",
                    color: "#FFF",
                    fontSize: 9,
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
                  <span style={{ color: "#AAA", fontSize: 9 }}>Music Volume</span>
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
                      // Save it, so Options and this panel show one number.
                      onSettingsChanged({ ...settings, volumeMusic: Math.round(v * 100) });
                    }}
                    style={{ width: 110, accentColor: "#E0A458" }}
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "#AAA", fontSize: 9 }}>SFX Volume</span>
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
                      onSettingsChanged({ ...settings, volumeSfx: Math.round(v * 100) });
                    }}
                    style={{ width: 110, accentColor: "#63C7B2" }}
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
                        background: isCurrent ? "#1E2E26" : "#090E0B",
                        border: isCurrent ? "1px solid #E0A458" : "1px solid #1A2821",
                        padding: "3px 6px",
                        borderRadius: 3,
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ fontSize: 10 }}>{t.emoji}</span>
                        <span style={{ color: isCurrent ? "#E0A458" : "#FFF", fontSize: 9, fontWeight: isCurrent ? "bold" : "normal" }}>
                          {t.name}
                        </span>
                      </div>
                      <span style={{ color: "#888", fontSize: 9 }}>{t.area}</span>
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
                  width: "100%", background: "#2E483B", border: "1px solid #E8C47A",
                  color: "#E8C47A", fontSize: 9, fontWeight: "bold", padding: "4px 2px",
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
                        background: "#090E0B", padding: "3px 4px", borderRadius: 2,
                        cursor: "pointer", fontSize: 9, border: "1px solid #22342B",
                      }}
                    >
                      <span style={{ color: "#C1B7A3" }}>{item.label}</span>
                      <span style={{ color: enabled ? "#7FB45E" : "#FF3333", fontWeight: "bold" }}>
                        {enabled ? "ON" : "OFF"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "emotes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ color: "#E0A458", fontSize: 9.5, fontWeight: "bold", textAlign: "center", borderBottom: "1px solid #263B30", paddingBottom: 3 }}>
                🕺 Hero Emotes
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
                {[
                  { emoji: "⚔️", label: "Battle Cry" },
                  { emoji: "🛡️", label: "Shield Up" },
                  { emoji: "💃", label: "Dance" },
                  { emoji: "🎉", label: "Cheer" },
                  { emoji: "🕯️", label: "Oath Salute" },
                  { emoji: "🔥", label: "Roar" },
                  { emoji: "👋", label: "Wave" },
                  { emoji: "🍺", label: "Toast" },
                  { emoji: "💤", label: "Rest" },
                ].map(em => (
                  <button
                    key={em.label}
                    onClick={() => {
                      setState(s => {
                        s.activeEmote = { emoji: em.emoji, label: em.label, untilMs: Date.now() + 2600 };
                        addChat(s, `✨ ${em.emoji} ${em.label}!`, "#FFD54F");
                      });
                      soundEngine.playUiClick();
                      forceUpdate();
                    }}
                    style={{
                      background: "linear-gradient(180deg, #1C2C24 0%, #101814 100%)",
                      border: "1px solid #375445",
                      borderRadius: 4,
                      padding: "6px 4px",
                      color: "#ECE0C8",
                      fontSize: 9,
                      fontWeight: "bold",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 2,
                      minHeight: 40,
                      justifyContent: "center",
                    }}
                  >
                    <span style={{ fontSize: 15 }}>{em.emoji}</span>
                    <span>{em.label}</span>
                  </button>
                ))}
              </div>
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

      {showWorkshopDialog && (
        <ArtisanWorkshopDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowWorkshopDialog(false)}
        />
      )}

      {showZoneMap && (
        <ZoneMapDialog
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowZoneMap(false)}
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
        <QuestJournalDialog state={state} setState={setState} forceUpdate={forceUpdate} onClose={() => { setShowJournal(false); setJournalInitialTab(undefined); }} initialTab={journalInitialTab} />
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
            background: "#131D18", border: "2px solid #E0A458", borderRadius: 8,
            width: "min(94vw, 400px)", maxHeight: "85%", display: "flex", flexDirection: "column",
            boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
          }}>
            <div style={{ padding: "8px 12px", borderBottom: "1px solid #263B30", color: "#E0A458", fontWeight: "bold", fontSize: 12 }}>
              🎁 {getItem(casketPrompt).name} — printed odds
            </div>
            <div style={{ overflowY: "auto", padding: 10 }}>
              <div style={{ color: "#AAA", fontSize: 10, marginBottom: 6 }}>
                Earned from riddle scrolls. Every chance below is exactly as rolled — no purchases, no surprises.
              </div>
              {casketOddsText(casketPrompt).map((row, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "3px 0", borderBottom: "1px solid #3a3a2a" }}>
                  <span style={{ color: "#FFF", fontSize: 10.5 }}>{row.label}</span>
                  <span style={{ color: "#63C7B2", fontSize: 10, whiteSpace: "nowrap" }}>{row.odds}</span>
                </div>
              ))}
              <button
                onClick={() => { setState(s => { openCasketItem(s, casketPrompt); }); setCasketPrompt(null); forceUpdate(); }}
                style={{ width: "100%", marginTop: 10, padding: "8px 0", background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)", border: "1px solid #81C784", color: "#FFF", fontSize: 12, fontWeight: "bold", cursor: "pointer", borderRadius: 4 }}>
                🎁 Open casket
              </button>
              <button
                onClick={() => setCasketPrompt(null)}
                style={{ width: "100%", marginTop: 6, padding: "8px 0", background: "#2a2a1a", border: "1px solid #263B30", color: "#AAA", fontSize: 11, cursor: "pointer", borderRadius: 4 }}>
                Keep it for later
              </button>
            </div>
          </div>
        </div>
      )}
      {toastView && (
        <QuestToast
          toast={toastView}
          top={targetView
            ? bannerBottom + (compact ? 12 : 6) + targetPanelHeight + 6
            : bannerBottom + 8}
          compact={compact}
          short={short}
          rightAlign={short}
          fs={fs}
          guildLabel={guildRank(player).current ? rankName(guildRank(player).current) : null}
        />
      )}

      {/* Kindled combat cluster: big thumb buttons, right-middle on phones */}
      {(player.lantern?.taught || slottedArt) && !activeTab && (
        <div data-hud="kindled" style={{position:"fixed",right:"calc(14px + env(safe-area-inset-right))",bottom:172,zIndex:30,display:"flex",alignItems:"flex-end",gap:8}}>
          {slottedArt && (
          <button data-hud="sigil-art" aria-label={`Sigil Art (weapon skill): ${slottedArt.name}. ${slottedArt.printed} ${state.kindled?.artArmed ? "Armed for your next attack; tap to disarm." : state.tick < (state.kindled?.artReadyTick ?? 0) ? `Cooling down, ready in ${Math.ceil(((state.kindled?.artReadyTick ?? 0) - state.tick) * ART_TICK_SECONDS)} seconds.` : "Tap to arm it for your next attack."} Key R.`}
            aria-pressed={!!state.kindled?.artArmed}
            onPointerDown={(e)=>{e.preventDefault();setState(st=>{armSigilArt(st);});if(settings.haptics&&navigator.vibrate)navigator.vibrate(15);forceUpdate();}}
            style={{width:56,height:56,borderRadius:"50%",background:state.kindled?.artArmed?"#6D4C00":"#241A38",border:state.kindled?.artArmed?"3px solid #FFF":"2px solid #B39DDB",color:"#EDE7F6",fontWeight:"bold",fontSize:10,touchAction:"none"}}>
            {slottedArt.emoji}<br/>{state.kindled?.artArmed?"ARMED":state.tick<(state.kindled?.artReadyTick??0)?`ART ${Math.ceil(((state.kindled?.artReadyTick??0)-state.tick)*ART_TICK_SECONDS)}s`:`ART ${slottedArt.cost}%`}
          </button>
          )}
          <button aria-label={`Oath Flask: ${player.oathFlaskCharges ?? flaskMaxFor((player.defeatedBosses??[]).length)} of ${flaskMaxFor((player.defeatedBosses??[]).length)} charges, heals 40% (${flaskHealFor(player.maxHp)} HP), ${FLASK_COOLDOWN_TICKS}-tick cooldown between drinks. Key Q.`}
            onPointerDown={(e)=>{e.preventDefault();setState(st=>{drinkOathFlask(st);});if(settings.haptics&&navigator.vibrate)navigator.vibrate(15);forceUpdate();}}
            style={{width:56,height:56,borderRadius:"50%",background:"#17351F",border:"2px solid #81C784",color:"#E8F5E9",fontWeight:"bold",fontSize:10,touchAction:"none"}}>
            🧪<br/>FLASK<br/>{player.oathFlaskCharges ?? flaskMaxFor((player.defeatedBosses??[]).length)}/{flaskMaxFor((player.defeatedBosses??[]).length)}
          </button>
          <button aria-label={`Lantern Parry: covers the tick you tap and the following ${settings.parryWindow==="wide"?3:2} ticks; a hit landing then is negated. Key F.`}
            onPointerDown={(e)=>{e.preventDefault();setState(st=>{armParry(st,settings.parryWindow==="wide");});if(settings.haptics&&navigator.vibrate)navigator.vibrate(20);forceUpdate();}}
            style={{width:68,height:68,borderRadius:"50%",background:state.tick<=(state.kindled?.parryArmedUntilTick??-1)?"#6D4C00":"#2A1E0A",border:state.tick<=(state.kindled?.parryArmedUntilTick??-1)?"3px solid #FFF":"2px solid #FFD700",color:"#FFF8E1",fontWeight:"bold",fontSize:11,touchAction:"none"}}>
            🛡️<br/>{state.tick<=(state.kindled?.parryArmedUntilTick??-1)?"ARMED":state.tick<(state.kindled?.parryReadyTick??0)?`PARRY ${Math.ceil(((state.kindled?.parryReadyTick??0)-state.tick)*0.6)}s`:"PARRY"}
          </button>
        </div>
      )}
      {(state.kindled?.rallyPool??0)>0 && state.tick<=(state.kindled?.rallyUntilTick??-1) && (
        <div aria-live="polite" title={`Ember Rally pool, capped at half your max HP (${Math.ceil(player.maxHp / 2)} HP)`} style={{position:"fixed",left:196,bottom:86,zIndex:30,background:"rgba(40,16,4,.92)",border:"1px solid #FF8A65",color:"#FFCCBC",borderRadius:12,padding:"4px 10px",fontSize:11,fontWeight:"bold"}}>
          🔥 Rally +{state.kindled!.rallyPool}/{Math.ceil(player.maxHp / 2)} HP — land hits to win it back!
        </div>
      )}
      <div style={{position:"fixed",left:8,bottom:86,zIndex:29,background:"rgba(20,14,10,.75)",color:"#FFD98A",borderRadius:10,padding:"3px 8px",fontSize:10}}>
        {difficultyFor(player.difficulty).name}
      </div>
      {showAdvanced && (
        <SettingsModal
          onClose={() => setShowAdvanced(false)}
          onSettingsChanged={onSettingsChanged}
        />
      )}
      {showAppearanceModal && (
        <AppearanceModal
          state={state}
          setState={setState}
          forceUpdate={forceUpdate}
          onClose={() => setShowAppearanceModal(false)}
        />
      )}
    </>
  );
};

const invSlotStyle: React.CSSProperties = {
  width: "100%", aspectRatio: "1", minHeight: 44,
  background: "linear-gradient(160deg, rgba(20,32,26,0.95) 0%, rgba(8,12,10,0.95) 100%)",
  border: "1px solid #283E33", borderRadius: 4,
  boxShadow: "inset 0 1px 0 rgba(255,235,190,0.07), inset 0 -6px 10px rgba(0,0,0,0.35)",
  display: "flex", alignItems: "center", justifyContent: "center",
  position: "relative", cursor: "pointer",
};

const equipSlotStyle: React.CSSProperties = {
  width: "100%", aspectRatio: "1", minHeight: 44,
  background: "linear-gradient(160deg, rgba(23,36,30,0.95) 0%, rgba(9,14,11,0.95) 100%)",
  border: "1px solid #375546", borderRadius: 4,
  boxShadow: "inset 0 1px 0 rgba(255,225,160,0.10), inset 0 -6px 10px rgba(0,0,0,0.38)",
  display: "flex", alignItems: "center", justifyContent: "center",
  cursor: "pointer",
};

const stackCountStyle: React.CSSProperties = {
  position: "absolute", top: 1, left: 2, color: "#E0A458",
  fontSize: 9, fontWeight: "bold", textShadow: "1px 1px 2px #000",
  background: "rgba(0,0,0,0.6)", padding: "0 2px", borderRadius: 3,
};
