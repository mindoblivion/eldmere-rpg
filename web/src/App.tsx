import React, { useState, useRef, useCallback, useEffect } from "react";
import { createInitialState, findPath, pickupGroundItem, addChat, type GameState, type WorldEntity } from "./engine";
import { startGameLoop } from "./tick";
import { GameCanvas } from "./GameCanvas";
import { Hud } from "./Hud";
import { NpcDialog } from "./Dialogs";
import { COMBAT_NPCS, RESOURCES, FISHING_SPOTS } from "./data/gameConfig";

export const App: React.FC = () => {
  const stateRef = useRef<GameState>(createInitialState());
  const [, setRender] = useState(0);
  const [activeTab, setActiveTab] = useState("");
  const [dialogEntity, setDialogEntity] = useState<WorldEntity | null>(null);

  const forceUpdate = useCallback(() => setRender(r => r + 1), []);

  const setState = useCallback((updater: (s: GameState) => void) => {
    updater(stateRef.current);
  }, []);

  // Start game loop
  useEffect(() => {
    const stop = startGameLoop(stateRef.current, () => {
      forceUpdate();
    });
    return stop;
  }, [forceUpdate]);

  const handleEntityClick = useCallback((entity: WorldEntity) => {
    const state = stateRef.current;
    // Combat NPC
    if (entity.isCombatNpc || entity.combatLevel > 0) {
      if (entity.isDead) {
        addChat(state, "This creature is dead.", "#888");
        forceUpdate();
        return;
      }
      setState(s => {
        s.combatTargetId = entity.id;
        s.skillingTargetId = null;
        s.path = findPath(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }
    // Resource node
    if (entity.isResource) {
      setState(s => {
        s.skillingTargetId = entity.id;
        s.combatTargetId = null;
        s.path = findPath(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }
    // Interactive objects (cooking range, furnace, altar, zone transitions)
    if (entity.isInteractiveObject) {
      setState(s => {
        s.skillingTargetId = entity.id;
        s.combatTargetId = null;
        s.path = findPath(s, s.player.tileX, s.player.tileY, entity.tileX, entity.tileY);
      });
      forceUpdate();
      return;
    }
    // NPC (banker, shopkeeper, etc.)
    if (entity.isNpc) {
      setDialogEntity(entity);
      return;
    }
  }, [setState, forceUpdate]);

  const handleGroundItemClick = useCallback((item: any) => {
    const state = stateRef.current;
    setState(s => {
      // Walk to item first if not adjacent
      const d = Math.max(Math.abs(s.player.tileX - item.tileX), Math.abs(s.player.tileY - item.tileY));
      if (d > 1) {
        s.path = findPath(s, s.player.tileX, s.player.tileY, item.tileX, item.tileY);
        // Pickup will happen after movement via a queued action - for simplicity, pickup now if close
      } else {
        pickupGroundItem(s, item);
      }
    });
    forceUpdate();
  }, [setState, forceUpdate]);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden", background: "#1a1a2e" }}>
      <GameCanvas
        state={stateRef.current}
        setState={setState}
        forceUpdate={forceUpdate}
        onEntityClick={handleEntityClick}
        onGroundItemClick={handleGroundItemClick}
      />
      <Hud
        state={stateRef.current}
        setState={setState}
        forceUpdate={forceUpdate}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />
      {dialogEntity && (
        <NpcDialog
          state={stateRef.current}
          setState={setState}
          forceUpdate={forceUpdate}
          entity={dialogEntity}
          onClose={() => setDialogEntity(null)}
        />
      )}
    </div>
  );
};
