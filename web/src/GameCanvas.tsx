import React, { useRef, useEffect, useCallback, useState } from "react";
import type { GameState, WorldEntity } from "./engine";
import { findPath, dist, isBlocked } from "./engine";
import { getItem } from "./data/items";
import type { ZoneTileType } from "./types";

const TILE_SIZE = 32;

const TILE_COLORS: Record<ZoneTileType, string> = {
  GRASS: "#3a5a2a",
  PATH_COBBLE: "#8a8a7a",
  DIRT: "#6b5337",
  SAND: "#d4c08a",
  WATER: "#2a4a7a",
  BRIDGE: "#8a6a4a",
  FLOOR_WOOD: "#9a7a5a",
  FLOOR_STONE: "#aaa",
  WALL_STONE: "#555",
  WALL_WOOD: "#6a4a2a",
  FENCE: "#8a6a4a",
  JUNGLE: "#2a4a1a",
  OCEAN_WATER: "#1a3a6a",
  BEACH_SAND: "#e4d4a0",
  LAVA: "#cc4400",
  SWAMP_MUCK: "#4a4a2a",
  MARBLE_STONE: "#ddd",
  AUTUMN_DIRT: "#8a6a3a",
  SNOW: "#eef",
};

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  onEntityClick: (entity: WorldEntity) => void;
  onGroundItemClick: (item: any) => void;
}

export const GameCanvas: React.FC<Props> = ({ state, setState, forceUpdate, onEntityClick, onGroundItemClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [camera, setCamera] = useState({ x: 0, y: 0 });

  // Center camera on player
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cols = Math.ceil(canvas.width / TILE_SIZE);
    const rows = Math.ceil(canvas.height / TILE_SIZE);
    setCamera({
      x: state.player.tileX - Math.floor(cols / 2),
      y: state.player.tileY - Math.floor(rows / 2),
    });
  }, [state.player.tileX, state.player.tileY]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cols = Math.ceil(canvas.width / TILE_SIZE) + 2;
    const rows = Math.ceil(canvas.height / TILE_SIZE) + 2;
    const startX = state.player.tileX - Math.floor(cols / 2);
    const startY = state.player.tileY - Math.floor(rows / 2);

    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw tiles
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = startX + c;
        const ty = startY + r;
        if (tx < 0 || ty < 0 || tx >= state.zone.width || ty >= state.zone.height) continue;
        const tileKey = `${tx},${ty}`;
        const tileType = state.zone.customTileMap.get(tileKey) ?? "GRASS";
        const color = TILE_COLORS[tileType] ?? TILE_COLORS.GRASS;
        const px = c * TILE_SIZE;
        const py = r * TILE_SIZE;
        ctx.fillStyle = color;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Grid lines
        ctx.strokeStyle = "rgba(0,0,0,0.15)";
        ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
      }
    }

    // Draw ground items
    for (const item of state.groundItems) {
      const px = (item.tileX - startX) * TILE_SIZE;
      const py = (item.tileY - startY) * TILE_SIZE;
      if (px < -TILE_SIZE || py < -TILE_SIZE || px > canvas.width || py > canvas.height) continue;
      ctx.font = "20px serif";
      ctx.textAlign = "center";
      ctx.fillText(getItem(item.itemId).iconEmoji, px + TILE_SIZE / 2, py + TILE_SIZE - 4);
      if (item.qty > 1) {
        ctx.font = "bold 10px sans-serif";
        ctx.fillStyle = "#FFD700";
        ctx.textAlign = "left";
        ctx.fillText(`${item.qty}`, px + 2, py + 12);
      }
    }

    // Draw entities
    for (const e of state.entities) {
      if (e.isDead) continue;
      const px = (e.tileX - startX) * TILE_SIZE;
      const py = (e.tileY - startY) * TILE_SIZE;
      if (px < -TILE_SIZE || py < -TILE_SIZE || px > canvas.width || py > canvas.height) continue;
      ctx.font = "22px serif";
      ctx.textAlign = "center";
      if (e.depleted) {
        ctx.globalAlpha = 0.3;
      }
      ctx.fillText(e.emoji, px + TILE_SIZE / 2, py + TILE_SIZE - 4);
      ctx.globalAlpha = 1;
      // Combat level
      if (e.combatLevel > 0) {
        ctx.font = "bold 9px sans-serif";
        ctx.fillStyle = e.combatLevel > state.player.combatLevel ? "#FF4444" : "#4CAF50";
        ctx.textAlign = "left";
        ctx.fillText(`${e.combatLevel}`, px + 1, py + 10);
      }
      // HP bar for damaged NPCs
      if (e.currentHp < e.maxHp && e.maxHp > 1) {
        const barW = TILE_SIZE - 4;
        const barH = 3;
        ctx.fillStyle = "#000";
        ctx.fillRect(px + 2, py + 1, barW, barH);
        ctx.fillStyle = "#FF4444";
        ctx.fillRect(px + 2, py + 1, barW * (e.currentHp / e.maxHp), barH);
      }
      // Name for NPCs
      if (e.isNpc || e.isInteractiveObject) {
        ctx.font = "8px sans-serif";
        ctx.fillStyle = "#FFF";
        ctx.textAlign = "center";
        const name = e.name.length > 14 ? e.name.substring(0, 12) + ".." : e.name;
        ctx.fillText(name, px + TILE_SIZE / 2, py - 2);
      }
    }

    // Draw player
    const ppx = (state.player.tileX - startX) * TILE_SIZE;
    const ppy = (state.player.tileY - startY) * TILE_SIZE;
    ctx.font = "22px serif";
    ctx.textAlign = "center";
    ctx.fillText("🧙", ppx + TILE_SIZE / 2, ppy + TILE_SIZE - 4);
    // Player name
    ctx.font = "bold 9px sans-serif";
    ctx.fillStyle = "#00E5FF";
    ctx.fillText(state.player.name, ppx + TILE_SIZE / 2, ppy - 2);
    // Combat target indicator
    if (state.combatTargetId) {
      const target = state.entities.find(e => e.id === state.combatTargetId);
      if (target && !target.isDead) {
        const tpx = (target.tileX - startX) * TILE_SIZE;
        const tpy = (target.tileY - startY) * TILE_SIZE;
        ctx.strokeStyle = "#FF4444";
        ctx.lineWidth = 2;
        ctx.strokeRect(tpx + 1, tpy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }
    // Skilling target indicator
    if (state.skillingTargetId) {
      const target = state.entities.find(e => e.id === state.skillingTargetId);
      if (target) {
        const tpx = (target.tileX - startX) * TILE_SIZE;
        const tpy = (target.tileY - startY) * TILE_SIZE;
        ctx.strokeStyle = "#4CAF50";
        ctx.lineWidth = 2;
        ctx.strokeRect(tpx + 1, tpy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }

    // Draw path
    for (let i = 0; i < state.path.length; i++) {
      const p = state.path[i];
      const px = (p.x - startX) * TILE_SIZE;
      const py = (p.y - startY) * TILE_SIZE;
      ctx.fillStyle = i === 0 ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.15)";
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    }

    // Draw hitsplats
    const now = Date.now();
    for (const h of state.hitsplats) {
      const px = (h.tileX - startX) * TILE_SIZE + TILE_SIZE / 2;
      const py = (h.tileY - startY) * TILE_SIZE;
      const age = now - h.timestamp;
      const alpha = Math.max(0, 1 - age / 2000);
      const yOffset = (age / 2000) * 20;
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = h.isHeal ? `rgba(0,255,0,${alpha})` : `rgba(255,${h.damage === 0 ? 100 : 0},${h.damage === 0 ? 255 : 0},${alpha})`;
      ctx.fillText(h.damage === 0 ? "0" : `${h.damage}`, px, py - yOffset);
    }
  }, [state]);

  // Animation loop
  useEffect(() => {
    let raf: number;
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  // Resize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cols = Math.ceil(canvas.width / TILE_SIZE) + 2;
    const rows = Math.ceil(canvas.height / TILE_SIZE) + 2;
    const startX = state.player.tileX - Math.floor(cols / 2);
    const startY = state.player.tileY - Math.floor(rows / 2);
    const tx = startX + Math.floor(x / TILE_SIZE);
    const ty = startY + Math.floor(y / TILE_SIZE);

    // Check if clicked on an entity
    const clickedEntity = state.entities.find(en => !en.isDead && en.tileX === tx && en.tileY === ty);
    if (clickedEntity) {
      onEntityClick(clickedEntity);
      return;
    }
    // Check ground items
    const clickedItem = state.groundItems.find(g => g.tileX === tx && g.tileY === ty);
    if (clickedItem) {
      onGroundItemClick(clickedItem);
      return;
    }
    // Walk
    if (tx >= 0 && ty >= 0 && tx < state.zone.width && ty < state.zone.height) {
      setState(s => {
        s.combatTargetId = null;
        s.skillingTargetId = null;
        s.path = findPath(s, s.player.tileX, s.player.tileY, tx, ty);
      });
      forceUpdate();
    }
  }, [state, setState, forceUpdate, onEntityClick, onGroundItemClick]);

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      style={{ width: "100%", height: "100%", display: "block", cursor: "pointer", imageRendering: "pixelated" }}
    />
  );
};
