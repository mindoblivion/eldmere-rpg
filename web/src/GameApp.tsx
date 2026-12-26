import React, { useState, useRef, useCallback, useEffect } from "react";
import { createInitialState, findPath, findPathBeside, recalcCombatLevel, pickupGroundItem, addChat, saveGameState, addToInventory, isBlocked, solveRiddleStep, isAtClueTarget, stepSideways, armParry, drinkOathFlask, armSigilArt, type GameState, type WorldEntity } from "./engine";
import { getCottageBonuses } from "./characterStats";
import { needsItemForActiveQuest } from "./storyEngine";
import { startGameLoop } from "./tick";
import { GameCanvas } from "./GameCanvas";
import { Hud } from "./Hud";
import { NpcDialog, ShrineDialog } from "./Dialogs";
import { LevelUpCelebration } from "./components/LevelUpCelebration";
import { VirtualJoystick } from "./components/VirtualJoystick";
import { loadSettings, saveSettings, type GameSettings } from "./settings";
import { hasValidSave } from "./saveSlots";
import { getNewHeroStartupChoices, type StartupAppearance, type OathMode } from "./startupCharacter";
import { defaultOathModes, clampDifficultyForMode } from "./oathModes";
import { soundEngine, applyAudioSettings } from "./audio";
import { stopNpcVoice } from "./npcVoice";
import { shouldResumeAfterVisibilityChange } from "./visibilityLifecycle";
import { installBackBridge, pushBackHandler } from "./backStack";

export interface GameAppProps {
  playerName: string;
  characterClass: string;
  characterEmoji: string;
  appearance?: StartupAppearance;
  oathMode?: OathMode;
}

// Desktop walking keys: WASD and the arrow keys. One direction per key, so a
// diagonal press stays two separate straight steps.
const KEY_DIRS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

// How many tiles a held key may queue ahead. A short cap keeps the hero near
// the key press instead of running to the far end of a long queued path.
const MAX_KEY_PATH = 8;

// A held key adds one queued tile at this rate. Movement itself still takes
// one game tick per tile (TICK_MS in tick.ts), so this keeps the walk fed.
const KEY_REPEAT_MS = 180;

// Lazy-loaded behind the startup screen (see App.tsx): the engine, HUD,
// dialogs, story/loot data and audio all live in this chunk, so the title
// screen only parses React + StartupScreen. Save keys are unchanged.
export const GameApp: React.FC<GameAppProps> = ({ playerName, characterClass, characterEmoji, appearance, oathMode }) => {
  const [settings, setSettings] = useState<GameSettings>(loadSettings());
  
  const stateRef = useRef<GameState>(createInitialState());
  const [, setRender] = useState(0);
  const [activeTab, setActiveTab] = useState("");
  const [dialogEntity, setDialogEntity] = useState<WorldEntity | null>(null);
  // An NPC clicked from farther away: walk up, then open the dialog on arrival.
  const pendingDialogRef = useRef<string | null>(null);

  const [showJoystick, setShowJoystick] = useState(true);
  // Android Back opens this pause card instead of closing the app. A thumb
  // tap on Back used to end the session at once, mid-fight, with no confirm.
  const [exitPrompt, setExitPrompt] = useState(false);

  const forceUpdate = useCallback(() => setRender(r => r + 1), []);

  // Back closes one layer at a time: pause card, dialog, open panel. With
  // nothing open it shows the pause card. The Hud adds its own drawers.
  useEffect(() => {
    installBackBridge();
    return pushBackHandler(() => {
      if (exitPrompt) { setExitPrompt(false); return true; }
      if (dialogEntity) { setDialogEntity(null); return true; }
      if (activeTab) { setActiveTab(""); return true; }
      setExitPrompt(true);
      return true;
    });
  }, [exitPrompt, dialogEntity, activeTab]);

  const handleJoystickMove = useCallback((dx: number, dy: number) => {
    const s = stateRef.current;
    const targetX = s.player.tileX + dx;
    const targetY = s.player.tileY + dy;
    if (targetX >= 0 && targetY >= 0 && targetX < s.zone.width && targetY < s.zone.height) {
      if (!isBlocked(s, targetX, targetY)) {
        s.path = [{ x: targetX, y: targetY }];
        s.combatTargetId = null;
        s.skillingTargetId = null;
        // Walking away cancels a pending "walk up and talk" click.
        pendingDialogRef.current = null;
        forceUpdate();
      }
    }
  }, [forceUpdate]);
  // Escape closes the NPC dialogue (which also stops its voice line).
  useEffect(() => {
    if (!dialogEntity) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDialogEntity(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogEntity]);

  const setState = useCallback((updater: (s: GameState) => void) => {
    updater(stateRef.current);
    saveGameState(stateRef.current);
  }, []);

  // Update game settings
  const handleSettingsChanged = useCallback((newSettings: GameSettings) => {
    setSettings(newSettings);
    // Options sliders/mute/voice apply at once, not after a reload.
    applyAudioSettings(newSettings);
    if (newSettings.muted || newSettings.npcVoice === false || newSettings.volumeSfx <= 0) stopNpcVoice();
    // Every panel that changes a setting must also save it, or the next
    // screen shows a different value.
    saveSettings(newSettings);
    // Propagate playerName to game state player name. An empty box keeps the
    // current name instead of leaving the hero nameless.
    const name = newSettings.playerName.trim();
    if (name) stateRef.current.player.name = name;
    forceUpdate();
  }, [forceUpdate]);

  // Start game loop
  useEffect(() => {
    const stop = startGameLoop(stateRef.current, () => {
      forceUpdate();
    });
    return stop;
  }, [forceUpdate]);

  // Apply the saved mute and volume once on entry: after a reload the music
  // used to come back at the engine defaults, not the player's levels.
  useEffect(() => {
    applyAudioSettings(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A phone can close or freeze the tab without warning. Save the moment the
  // app goes to the back, so no progress is lost.
  useEffect(() => {
    const save = () => saveGameState(stateRef.current);
    let wasHidden = document.visibilityState === "hidden";
    const pauseAll = () => {
      save();
      soundEngine.suspendForBackground();
      stopNpcVoice();
    };
    const resumeAll = () => {
      if (document.visibilityState === "visible") {
        wasHidden = false;
        soundEngine.resumeFromBackground();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        wasHidden = true;
        pauseAll();
      } else if (shouldResumeAfterVisibilityChange(wasHidden, document.visibilityState)) {
        wasHidden = false;
        soundEngine.resumeFromBackground();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pauseAll);
    window.addEventListener("pageshow", resumeAll);
    // Chrome on Android fires "freeze" when it parks the page without a
    // visibility change. Save there too, and on blur as the last safety net.
    document.addEventListener("freeze", pauseAll);
    window.addEventListener("blur", pauseAll);
    window.addEventListener("focus", resumeAll);
    if (wasHidden) pauseAll();
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pauseAll);
      window.removeEventListener("pageshow", resumeAll);
      document.removeEventListener("freeze", pauseAll);
      window.removeEventListener("blur", pauseAll);
      window.removeEventListener("focus", resumeAll);
    };
  }, []);

  // Escape closes the top-most layer: a dialog first, then the open panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (exitPrompt) {
        setExitPrompt(false);
        e.preventDefault();
        return;
      }
      if (dialogEntity) {
        setDialogEntity(null);
        e.preventDefault();
        return;
      }
      if (activeTab) {
        setActiveTab("");
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogEntity, activeTab, exitPrompt]);

  // Desktop walking: WASD and arrow keys. A press takes one step through the
  // same blocked-tile rule as the thumbstick; holding the key keeps the path
  // fed with one more tile every KEY_REPEAT_MS. Click and touch are untouched.
  useEffect(() => {
    let repeatTimer: number | null = null;
    let heldKey: string | null = null;

    const stopWalk = () => {
      if (repeatTimer !== null) {
        window.clearInterval(repeatTimer);
        repeatTimer = null;
      }
      heldKey = null;
    };

    // Never steal keys from a text field (chat, name box, search).
    const isEditable = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el || !el.tagName) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    };

    const walkStep = (dx: number, dy: number): boolean => {
      const s = stateRef.current;
      if (!s.player || s.player.hp <= 0) return false;
      // Queue from the end of the current key path, not from a click path.
      const from = s.path.length > 0 ? s.path[s.path.length - 1] : { x: s.player.tileX, y: s.player.tileY };
      const tx = from.x + dx;
      const ty = from.y + dy;
      if (tx < 0 || ty < 0 || tx >= s.zone.width || ty >= s.zone.height) return false;
      if (isBlocked(s, tx, ty)) return false;
      if (s.path.length === 0) s.path = [{ x: tx, y: ty }];
      else if (s.path.length < MAX_KEY_PATH) s.path.push({ x: tx, y: ty });
      else return false;
      s.combatTargetId = null;
      s.skillingTargetId = null;
      // Walking away cancels a pending "walk up and talk" click.
      pendingDialogRef.current = null;
      forceUpdate();
      return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditable(e.target)) return;
      // G steps sideways into the Gloom / back (same action as the
      // Step Sideways buttons; engine prints refusals). A dialog keeps
      // the hero still, like walking.
      if (e.key === "g" || e.key === "G") {
        if (dialogEntity || exitPrompt) return;
        e.preventDefault();
        stepSideways(stateRef.current);
        saveGameState(stateRef.current);
        forceUpdate();
        return;
      }
      if (e.key === "f" || e.key === "F" || e.key === "q" || e.key === "Q" || e.key === "r" || e.key === "R") {
        if (dialogEntity || exitPrompt || activeTab) return;
        e.preventDefault();
        const key = e.key.toLowerCase();
        if (key === "f") armParry(stateRef.current, loadSettings().parryWindow === "wide");
        else if (key === "r") armSigilArt(stateRef.current);
        else drinkOathFlask(stateRef.current);
        forceUpdate(); return;
      }
      if (!KEY_DIRS[e.key]) return;
      // A dialog or an open HUD panel keeps the hero still; Escape closes it.
      if (dialogEntity || activeTab) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      if (heldKey !== null) return;
      heldKey = e.key;
      const [dx, dy] = KEY_DIRS[e.key];
      // A new direction replaces a long click path instead of extending it,
      // but a blocked step leaves the old walk alone.
      const prevPath = stateRef.current.path;
      stateRef.current.path = [];
      if (!walkStep(dx, dy)) stateRef.current.path = prevPath;
      repeatTimer = window.setInterval(() => walkStep(dx, dy), KEY_REPEAT_MS);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== heldKey) return;
      stopWalk();
    };

    // A lost keyup (tab switch, phone call) must not leave the hero walking.
    const onBlur = () => stopWalk();
    const onHide = () => { if (document.visibilityState === "hidden") stopWalk(); };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      stopWalk();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [dialogEntity, activeTab, exitPrompt, forceUpdate]);

  // Apply the startup-screen choices exactly once, on entry. This is the
  // former handlePlay body, unchanged apart from running on mount.
  const enteredRef = useRef(false);
  useEffect(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    const player = stateRef.current.player;

    // A returning hero's saved identity and build are authoritative. The
    // title-screen creator only configures a genuinely new hero.
    // Corrupt text is not a valid existing hero: it starts fresh after the
    // unreadable save has been quarantined by the load path.
    const hasExistingSave = hasValidSave();
    const newHeroChoices = getNewHeroStartupChoices(hasExistingSave, {
      name: playerName,
      characterClass,
      emoji: characterEmoji,
      appearance,
      oathMode,
    });
    if (newHeroChoices) {
      player.name = newHeroChoices.name;
      player.class = newHeroChoices.characterClass;
      player.emoji = newHeroChoices.emoji;
      player.appearance = { ...newHeroChoices.appearance };
      player.oathModes = defaultOathModes(newHeroChoices.oathMode, Date.now());
      if (newHeroChoices.oathMode === "ashen") player.difficulty = clampDifficultyForMode("ashen", player.difficulty) as typeof player.difficulty;
      if (newHeroChoices.characterClass === "Warrior") {
        addToInventory(player, "bronze_scimitar", 1);
        addToInventory(player, "bronze_kite_shield", 1);
        if (player.skills["attack"]) {
          player.skills["attack"].level = 3;
          player.skills["attack"].xp = 175; // XP for level 3
        }
      } else if (newHeroChoices.characterClass === "Ranger") {
        addToInventory(player, "shortbow", 1);
        addToInventory(player, "bronze_arrow", 50);
        if (player.skills["ranged"]) {
          player.skills["ranged"].level = 3;
          player.skills["ranged"].xp = 175;
        }
      } else if (newHeroChoices.characterClass === "Wizard") {
        addToInventory(player, "staff_basic", 1);
        addToInventory(player, "air_rune", 100);
        addToInventory(player, "mind_rune", 100);
        if (player.skills["magic"]) {
          player.skills["magic"].level = 3;
          player.skills["magic"].xp = 175;
        }
      }
      // Class bonus raises a combat skill to 3: recompute now, or the
      // saved Combat Lv (3) disagrees with the reloaded one (4).
      recalcCombatLevel(player);
    }

    // Save character configuration instantly
    saveGameState(stateRef.current);

    forceUpdate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEntityClick = useCallback((entity: WorldEntity) => {
    const state = stateRef.current;
    // A new click replaces any earlier "walk up and talk" request.
    pendingDialogRef.current = null;

    // A riddle step that names this NPC: solve it, but only from close by.
    // Before this, a click said "solved" and gave nothing; the scroll dialog
    // was the only way to claim the step.
    const activeRiddle = state.player.activeRiddle;
    if (activeRiddle && activeRiddle.currentStep && activeRiddle.currentStep.targetEntityId === entity.id) {
      if (isAtClueTarget(state, activeRiddle.currentStep)) {
        setState(s => { solveRiddleStep(s); });
      } else {
        setState(s => {
          addChat(s, "Walk up to the riddle target, then search it again.", "#FF9800");
        });
      }
      forceUpdate();
    }

    // Milk a cow instead of attacking it while The Cook's Errand needs milk
    if (entity.type === "cow" && !entity.isDead && needsItemForActiveQuest(state.player, "fresh_milk")) {
      setState(s => {
        s.skillingTargetId = entity.id;
        s.combatTargetId = null;
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }

    // Combat NPC
    if (entity.isCombatNpc || entity.combatLevel > 0) {
      if (entity.isDead) {
        addChat(state, "This creature is dead.", "#888");
        forceUpdate();
        return;
      }
      // A fair fight needs a similar level: warn about very strong enemies.
      const gap = (entity.combatLevel ?? 0) - (state.player.combatLevel ?? 3);
      if (gap >= 15) {
        addChat(state, `⚠️ ${entity.name} is Combat ${entity.combatLevel}, ${gap} levels above you. Train on weaker foes first, and bring food.`, "#FF9800");
      }
      setState(s => {
        s.combatTargetId = entity.id;
        s.skillingTargetId = null;
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }
    // Resource node
    if (entity.isResource) {
      setState(s => {
        s.skillingTargetId = entity.id;
        s.combatTargetId = null;
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }
    // Lantern Shrine: walk beside it, then open its dialog (relight /
    // rest / travel), like talking to an NPC.
    if (entity.type === "lantern_shrine") {
      const d = Math.max(
        Math.abs(state.player.tileX - entity.tileX),
        Math.abs(state.player.tileY - entity.tileY),
      );
      if (d <= 1) {
        setDialogEntity(entity);
        return;
      }
      pendingDialogRef.current = entity.id;
      setState(s => {
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
        s.combatTargetId = null;
        s.skillingTargetId = null;
      });
      forceUpdate();
      return;
    }
    // Interactive objects (cooking range, furnace, altar, zone transitions)
    if (entity.type === "poh_teleport_portal" && getCottageBonuses(state.player).hasPortalVolcano) {
      const d = Math.max(
        Math.abs(state.player.tileX - entity.tileX),
        Math.abs(state.player.tileY - entity.tileY),
      );
      if (d <= 1) {
        setDialogEntity(entity);
        return;
      }
      pendingDialogRef.current = entity.id;
      setState(s => {
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
        s.combatTargetId = null;
        s.skillingTargetId = null;
      });
      forceUpdate();
      return;
    }
    if (entity.isInteractiveObject) {
      setState(s => {
        s.skillingTargetId = entity.id;
        s.combatTargetId = null;
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }
    // NPC (banker, shopkeeper, etc.). Talking needs you next to the NPC.
    if (entity.isNpc) {
      const d = Math.max(
        Math.abs(state.player.tileX - entity.tileX),
        Math.abs(state.player.tileY - entity.tileY),
      );
      if (d <= 1) {
        setDialogEntity(entity);
        return;
      }
      pendingDialogRef.current = entity.id;
      setState(s => {
        s.path = findPathBeside(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
        s.combatTargetId = null;
        s.skillingTargetId = null;
      });
      forceUpdate();
      return;
    }
  }, [setState, forceUpdate]);

  // Opens the dialog of an NPC the player clicked from a distance, once the
  // walk there is done and the two stand together.
  useEffect(() => {
    const pendingId = pendingDialogRef.current;
    if (!pendingId) return;
    // A dialog is already open: do not open a second one behind it.
    if (dialogEntity) {
      pendingDialogRef.current = null;
      return;
    }
    const s = stateRef.current;
    const entity = s.entities.find(e => e.id === pendingId);
    if (!entity) {
      pendingDialogRef.current = null;
      return;
    }
    if (s.path.length > 0) return;
    pendingDialogRef.current = null;
    const d = Math.max(
      Math.abs(s.player.tileX - entity.tileX),
      Math.abs(s.player.tileY - entity.tileY),
    );
    if (d <= 1) setDialogEntity(entity);
    else addChat(s, `You cannot reach ${entity.name} from here.`, "#FF9800");
  });

  const handleGroundItemClick = useCallback((item: any) => {
    const state = stateRef.current;
    void state;
    pendingDialogRef.current = null;
    setState(s => {
      // Walk to item first if not adjacent
      const d = Math.max(Math.abs(s.player.tileX - item.tileX), Math.abs(s.player.tileY - item.tileY));
      if (d > 1) {
        s.path = findPath(s, s.player.tileX, s.player.tileY, item.tileX, item.tileY);
      } else {
        pickupGroundItem(s, item);
      }
    });
    forceUpdate();
  }, [setState, forceUpdate]);

  // Choose screen filters from Settings
  let filterCss = "none";
  if (settings.screenFilter === "retro") {
    filterCss = "contrast(1.25) brightness(0.95) saturate(1.15)";
  } else if (settings.screenFilter === "vintage") {
    filterCss = "sepia(0.4) contrast(0.95) saturate(0.9)";
  } else if (settings.screenFilter === "crt") {
    filterCss = "brightness(1.05) contrast(1.1)";
  }

  return (
    <div style={{
      width: "100dvw", height: "100dvh", position: "relative", overflow: "hidden", background: "#1a1a2e",
      filter: filterCss,
    }}>
      <h1 style={{
        position: "absolute", width: 1, height: 1, margin: -1, padding: 0,
        overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0,
      }}>Eldmere: The Ninth Oath</h1>
      {/* CRT Scanline Effect */}
      {settings.screenFilter === "crt" && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          background: "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.22) 50%)",
          backgroundSize: "100% 4px", zIndex: 999, pointerEvents: "none",
          opacity: 0.3,
        }} />
      )}

      {/* Retro grain or grid effect */}
      {settings.screenFilter === "retro" && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          background: "radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.08) 1px, transparent 0)",
          backgroundSize: "3px 3px", zIndex: 999, pointerEvents: "none",
          opacity: 0.45,
        }} />
      )}

      <GameCanvas
        state={stateRef.current}
        setState={setState}
        forceUpdate={forceUpdate}
        onEntityClick={handleEntityClick}
        onGroundItemClick={handleGroundItemClick}
        settings={settings}
      />
      <Hud
        state={stateRef.current}
        setState={setState}
        forceUpdate={forceUpdate}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        onSettingsChanged={handleSettingsChanged}
        onEntityClick={handleEntityClick}
      />

      {/* Floating Mobile Virtual Thumbstick */}
      <div style={{
        position: "absolute",
        // Above the chat box (bottom-left), respecting Android notch/gesture insets.
        bottom: "calc(132px + env(safe-area-inset-bottom))",
        left: "calc(16px + env(safe-area-inset-left))",
        zIndex: 35,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 6,
        touchAction: "none",
        userSelect: "none",
      }}>
        {showJoystick && (
          <VirtualJoystick onMove={handleJoystickMove} size={84} />
        )}
        <button
          onClick={() => setShowJoystick(v => !v)}
          style={{
            background: "rgba(25, 20, 15, 0.9)",
            border: "1px solid #8D6E63",
            color: showJoystick ? "#FFD700" : "#C5B9AD",
            borderRadius: 14,
            padding: "4px 9px", minHeight: 44,
            fontSize: 10,
            fontWeight: "bold",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 4,
            boxShadow: "0 2px 6px rgba(0,0,0,0.6)",
          }}
          aria-pressed={showJoystick}
          title="Toggle On-screen Movement Thumbstick" aria-label={showJoystick ? "Thumbstick ON — tap to hide" : "Thumbstick OFF — tap to show"}
        >
          <span>🕹️</span>
          <span aria-hidden="true">{showJoystick ? "ON" : "OFF"}</span>
        </button>
      </div>
      {dialogEntity && dialogEntity.type === "lantern_shrine" ? (
        <ShrineDialog
          key={dialogEntity.id}
          state={stateRef.current}
          setState={setState}
          forceUpdate={forceUpdate}
          entity={dialogEntity}
          onClose={() => setDialogEntity(null)}
        />
      ) : dialogEntity && (
        <NpcDialog
          key={dialogEntity.id}
          state={stateRef.current}
          setState={setState}
          forceUpdate={forceUpdate}
          entity={dialogEntity}
          onClose={() => setDialogEntity(null)}
        />
      )}

      {stateRef.current.player.levelUpEvent && (
        <LevelUpCelebration
          skillName={stateRef.current.player.levelUpEvent.skillName}
          newLevel={stateRef.current.player.levelUpEvent.newLevel}
          emoji={stateRef.current.player.levelUpEvent.emoji}
          onClose={() => {
            setState(s => {
              s.player.levelUpEvent = null;
            });
            forceUpdate();
          }}
        />
      )}

      {/* Android Back pause card. Shown by the Back button, closed by Back,
          Escape, Keep playing or Save and exit. */}
      {exitPrompt && (
        <div
          data-hud="exit-confirm"
          style={{
            position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.72)", zIndex: 1200,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 10,
          }}
        >
          <div role="alertdialog" aria-modal="true" aria-label="Leave Eldmere?" tabIndex={-1} autoFocus style={{
            width: "min(320px, calc(100vw - 24px))",
            background: "#1E1813", border: "2px solid #C9A227", borderRadius: 8,
            padding: "12px 14px", color: "#FFF",
            fontFamily: "monospace, sans-serif", boxShadow: "0 10px 25px rgba(0,0,0,0.8)",
          }}>
            <h2 style={{ color: "#FFD700", fontSize: 13, fontWeight: "bold", marginBottom: 4 }}>
              Leave Eldmere?
            </h2>
            <p style={{ color: "#C0B29F", fontSize: 10, margin: "0 0 10px" }}>
              Your hero is saved on this device.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                data-hud="exit-stay"
                onClick={() => setExitPrompt(false)}
                style={{
                  flex: 1, minHeight: 44, borderRadius: 6, cursor: "pointer",
                  background: "#5A4833", border: "1.5px solid #FFEE33",
                  color: "#FFEE33", fontSize: 11, fontWeight: "bold",
                }}
              >
                Keep playing
              </button>
              <button
                type="button"
                data-hud="exit-leave"
                onClick={() => {
                  saveGameState(stateRef.current);
                  const bridge = (globalThis as any).EldmereAndroid;
                  if (bridge && typeof bridge.exitToDesktop === "function") {
                    try { bridge.exitToDesktop(); } catch (_e) { setExitPrompt(false); }
                  } else {
                    // Web and test builds: close the card, stay in the game.
                    setExitPrompt(false);
                  }
                }}
                style={{
                  flex: 1, minHeight: 44, borderRadius: 6, cursor: "pointer",
                  background: "#2e251f", border: "1.5px solid #8D6E63",
                  color: "#F5E6C8", fontSize: 11, fontWeight: "bold",
                }}
              >
                Save and exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
