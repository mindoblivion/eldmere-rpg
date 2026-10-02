import React, { useRef, useEffect, useCallback } from "react";
import type { GameState, WorldEntity } from "./engine";
import { findPath } from "./engine";
import { getItem } from "./data/items";
import type { ZoneTileType } from "./types";

const TILE_W = 48;
const TILE_H = 24;
const WALL_H = 22;
const FENCE_H = 12;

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

const ELEVATED_TILES = new Set<string>(["WALL_STONE", "WALL_WOOD", "FENCE"]);
const WATER_TILES = new Set<string>(["WATER", "OCEAN_WATER"]);

function darken(hex: string, amt: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.floor(r * (1 - amt))},${Math.floor(g * (1 - amt))},${Math.floor(b * (1 - amt))})`;
}

function lighten(hex: string, amt: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.min(255, Math.floor(r + (255 - r) * amt))},${Math.min(255, Math.floor(g + (255 - g) * amt))},${Math.min(255, Math.floor(b + (255 - b) * amt))})`;
}

function getRelativeCombatLevelColor(target: number, player: number): string {
  const d = target - player;
  if (d >= 10) return "#FF3333";
  if (d >= 4) return "#FF6600";
  if (d >= 1) return "#FFAA00";
  if (d === 0) return "#FFEE33";
  if (d >= -3) return "#B4FF33";
  if (d >= -9) return "#66FF44";
  return "#00FF44";
}

function drawDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, fill: string) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawDiamondStroke(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, stroke: string, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();
}

function drawWallBlock(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, height: number, topColor: string) {
  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.lineTo(cx - w / 2, cy - height);
  ctx.lineTo(cx, cy - height + h / 2);
  ctx.lineTo(cx, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = darken(topColor, 0.25);
  ctx.fill();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + w / 2, cy);
  ctx.lineTo(cx + w / 2, cy - height);
  ctx.lineTo(cx, cy - height + h / 2);
  ctx.lineTo(cx, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = darken(topColor, 0.45);
  ctx.fill();

  // Top diamond
  drawDiamond(ctx, cx, cy - height, w, h, topColor);
  drawDiamondStroke(ctx, cx, cy - height, w, h, "rgba(0,0,0,0.25)");
}

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  onEntityClick: (entity: WorldEntity) => void;
  onGroundItemClick: (item: any) => void;
}

export const GameCanvas: React.FC<Props> = ({ state, setState, forceUpdate, onEntityClick, onGroundItemClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;

    const camX = (state.player.tileX - state.player.tileY) * TILE_W / 2;
    const camY = (state.player.tileX + state.player.tileY) * TILE_H / 2;

    const toScreen = (tx: number, ty: number) => ({
      x: W / 2 + (tx - ty) * TILE_W / 2 - camX,
      y: H / 2 + (tx + ty) * TILE_H / 2 - camY,
    });

    // Sky/void background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#0a0a14");
    bgGrad.addColorStop(0.5, "#12121e");
    bgGrad.addColorStop(1, "#0a0a14");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const zone = state.zone;

    // === PASS 1: Flat ground tiles ===
    for (let ty = 0; ty < zone.height; ty++) {
      for (let tx = 0; tx < zone.width; tx++) {
        const s = toScreen(tx, ty);
        if (s.x < -TILE_W || s.x > W + TILE_W || s.y < -TILE_H * 2 || s.y > H + TILE_H * 2) continue;

        const tileKey = `${tx},${ty}`;
        const tileType = zone.customTileMap.get(tileKey) ?? "GRASS";
        const baseColor = TILE_COLORS[tileType] ?? TILE_COLORS.GRASS;
        const checker = (tx + ty) % 2 === 0;
        const color = checker ? lighten(baseColor, 0.04) : baseColor;

        if (WATER_TILES.has(tileType)) {
          // Water: darker, with subtle inner highlight
          drawDiamond(ctx, s.x, s.y, TILE_W, TILE_H, darken(color, 0.15));
          drawDiamond(ctx, s.x, s.y, TILE_W - 6, TILE_H - 3, color);
        } else if (ELEVATED_TILES.has(tileType)) {
          // Draw ground base for walls
          drawDiamond(ctx, s.x, s.y, TILE_W, TILE_H, darken(color, 0.5));
        } else {
          drawDiamond(ctx, s.x, s.y, TILE_W, TILE_H, color);
          drawDiamondStroke(ctx, s.x, s.y, TILE_W, TILE_H, "rgba(0,0,0,0.08)");
        }
      }
    }

    // === PASS 2: Depth-sorted elevated objects ===
    type RenderObj = { depth: number; kind: string; tx: number; ty: number; data?: any };
    const queue: RenderObj[] = [];

    for (let ty = 0; ty < zone.height; ty++) {
      for (let tx = 0; tx < zone.width; tx++) {
        const tileType = zone.customTileMap.get(`${tx},${ty}`) ?? "GRASS";
        if (!ELEVATED_TILES.has(tileType)) continue;
        const s = toScreen(tx, ty);
        if (s.x < -TILE_W * 2 || s.x > W + TILE_W * 2 || s.y < -TILE_H * 4 || s.y > H + TILE_H * 4) continue;
        queue.push({ depth: tx + ty, kind: "wall", tx, ty, data: tileType });
      }
    }

    for (const e of state.entities) {
      if (e.isDead) continue;
      const s = toScreen(e.tileX, e.tileY);
      if (s.x < -TILE_W * 2 || s.x > W + TILE_W * 2 || s.y < -TILE_H * 4 || s.y > H + TILE_H * 4) continue;
      queue.push({ depth: e.tileX + e.tileY + 0.1, kind: "entity", tx: e.tileX, ty: e.tileY, data: e });
    }

    for (const item of state.groundItems) {
      const s = toScreen(item.tileX, item.tileY);
      if (s.x < -TILE_W || s.x > W + TILE_W || s.y < -TILE_H * 2 || s.y > H + TILE_H * 2) continue;
      queue.push({ depth: item.tileX + item.tileY + 0.05, kind: "item", tx: item.tileX, ty: item.tileY, data: item });
    }

    queue.push({ depth: state.player.tileX + state.player.tileY + 0.1, kind: "player", tx: state.player.tileX, ty: state.player.tileY });

    queue.sort((a, b) => a.depth - b.depth);

    for (const obj of queue) {
      const s = toScreen(obj.tx, obj.ty);
      const cx = s.x, cy = s.y;

      if (obj.kind === "wall") {
        const tileType = obj.data as ZoneTileType;
        const color = TILE_COLORS[tileType] ?? "#555";
        const h = tileType === "FENCE" ? FENCE_H : WALL_H;
        drawWallBlock(ctx, cx, cy, TILE_W, TILE_H, h, color);
      } else if (obj.kind === "item") {
        const item = obj.data;
        drawShadow(ctx, cx, cy + 2, TILE_W * 0.25, TILE_H * 0.25);
        ctx.font = "18px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(getItem(item.itemId).iconEmoji, cx, cy - 4);
        if (item.qty > 1) {
          ctx.font = "bold 9px sans-serif";
          ctx.fillStyle = "#FFD700";
          ctx.textAlign = "left";
          ctx.fillText(`${item.qty}`, cx - TILE_W / 4, cy + 2);
        }
      } else if (obj.kind === "entity") {
        const e = obj.data as WorldEntity;
        drawShadow(ctx, cx, cy + 2, TILE_W * 0.3, TILE_H * 0.3);
        ctx.globalAlpha = e.depleted ? 0.3 : 1;
        ctx.font = "24px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(e.emoji, cx, cy - 10);
        ctx.globalAlpha = 1;

        // Name
        if (e.isNpc || e.isInteractiveObject) {
          ctx.font = "bold 8px sans-serif";
          ctx.fillStyle = "#FFF";
          ctx.textAlign = "center";
          const name = e.name.length > 14 ? e.name.substring(0, 12) + ".." : e.name;
          ctx.fillText(name, cx, cy - TILE_H / 2 - 10);
        }

        // Combat level
        if (e.combatLevel > 0) {
          ctx.font = "bold 9px sans-serif";
          ctx.fillStyle = getRelativeCombatLevelColor(e.combatLevel, state.player.combatLevel);
          ctx.textAlign = "center";
          const yOffset = e.isNpc || e.isInteractiveObject ? 18 : 10;
          ctx.fillText(`${e.combatLevel}`, cx, cy - TILE_H / 2 - yOffset);
        }

        // HP bar
        if (e.currentHp < e.maxHp && e.maxHp > 1) {
          const bw = TILE_W - 8, bh = 4, by = cy - TILE_H / 2 - 4;
          ctx.fillStyle = "#000";
          ctx.fillRect(cx - bw / 2, by, bw, bh);
          ctx.fillStyle = "#FF4444";
          ctx.fillRect(cx - bw / 2, by, bw * (e.currentHp / e.maxHp), bh);
        }
      } else if (obj.kind === "player") {
        drawShadow(ctx, cx, cy + 2, TILE_W * 0.3, TILE_H * 0.3);
        ctx.font = "26px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🧙", cx, cy - 12);

        ctx.font = "bold 9px sans-serif";
        ctx.fillStyle = "#00E5FF";
        ctx.textAlign = "center";
        ctx.fillText(state.player.name, cx, cy - TILE_H / 2 - 12);

        if (state.player.hp < state.player.maxHp) {
          const bw = TILE_W - 8, bh = 4, by = cy - TILE_H / 2 - 4;
          ctx.fillStyle = "#000";
          ctx.fillRect(cx - bw / 2, by, bw, bh);
          ctx.fillStyle = "#00FF00";
          ctx.fillRect(cx - bw / 2, by, bw * (state.player.hp / state.player.maxHp), bh);
        }
      }
    }

    // === PASS 3: Overlays ===
    // Path indicators
    for (let i = 0; i < state.path.length; i++) {
      const p = state.path[i];
      const s = toScreen(p.x, p.y);
      ctx.fillStyle = i === 0 ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)";
      drawDiamond(ctx, s.x, s.y, TILE_W - 8, TILE_H - 4, ctx.fillStyle);
    }

    // Combat target
    if (state.combatTargetId) {
      const t = state.entities.find(e => e.id === state.combatTargetId);
      if (t && !t.isDead) {
        const s = toScreen(t.tileX, t.tileY);
        drawDiamondStroke(ctx, s.x, s.y, TILE_W, TILE_H, "#FF4444", 2);
      }
    }
    // Skilling target
    if (state.skillingTargetId) {
      const t = state.entities.find(e => e.id === state.skillingTargetId);
      if (t) {
        const s = toScreen(t.tileX, t.tileY);
        drawDiamondStroke(ctx, s.x, s.y, TILE_W, TILE_H, "#4CAF50", 2);
      }
    }

    // Hitsplats
    const now = Date.now();
    for (const h of state.hitsplats) {
      const s = toScreen(h.tileX, h.tileY);
      const age = now - h.timestamp;
      const alpha = Math.max(0, 1 - age / 2000);
      const yOff = (age / 2000) * 25;
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = h.isHeal ? `rgba(0,255,0,${alpha})` : `rgba(255,${h.damage === 0 ? 100 : 0},${h.damage === 0 ? 255 : 0},${alpha})`;
      ctx.fillText(h.damage === 0 ? "0" : `${h.damage}`, s.x, s.y - TILE_H / 2 - yOff);
    }

    // Vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }, [state]);

  // Animation loop
  useEffect(() => {
    let raf: number;
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  // Resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const camX = (state.player.tileX - state.player.tileY) * TILE_W / 2;
    const camY = (state.player.tileX + state.player.tileY) * TILE_H / 2;
    const a = (sx - canvas.width / 2 + camX) / (TILE_W / 2);
    const b = (sy - canvas.height / 2 + camY) / (TILE_H / 2);
    const tx = Math.round((a + b) / 2);
    const ty = Math.round((b - a) / 2);

    const clickedEntity = state.entities.find(en => !en.isDead && en.tileX === tx && en.tileY === ty);
    if (clickedEntity) { onEntityClick(clickedEntity); return; }

    const clickedItem = state.groundItems.find(g => g.tileX === tx && g.tileY === ty);
    if (clickedItem) { onGroundItemClick(clickedItem); return; }

    if (tx >= 0 && ty >= 0 && tx < state.zone.width && ty < state.zone.height) {
      setState(s => { s.combatTargetId = null; s.skillingTargetId = null; s.path = findPath(s, s.player.tileX, s.player.tileY, tx, ty); });
      forceUpdate();
    }
  }, [state, setState, forceUpdate, onEntityClick, onGroundItemClick]);

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      style={{ width: "100%", height: "100%", display: "block", cursor: "pointer", touchAction: "none" }}
    />
  );
};
