import React, { useId } from "react";
import type { GameState } from "../engine";
import { activeObjective } from "../storyEngine";
import { isTileLit } from "../lantern";
import { isShrineLit, shrineInZone, shrineLightSource } from "../shrines";

interface Props {
  state: GameState;
  size?: number;
}

/**
 * Round radar map. Only the drawing changed here: the same dots, the same
 * scale and the same props. Rings, a soft vignette and a gold north marker
 * make it easier to read at phone size.
 */
export const Minimap: React.FC<Props> = ({ state, size = 76 }) => {
  const uid = useId().replace(/[:]/g, "");
  const r = size / 2;
  const scale = (size - 8) / Math.max(state.zone.width, state.zone.height);
  const clipId = `mm-clip-${uid}`;
  const bgId = `mm-bg-${uid}`;
  const vigId = `mm-vig-${uid}`;

  const px = 4 + state.player.tileX * scale;
  const py = 4 + state.player.tileY * scale;

  return (
    <div style={{ width: size, height: size, position: "relative", cursor: "pointer", padding: 3, boxSizing: "content-box", borderRadius: "50%", background: "linear-gradient(145deg, #d4b477 0%, #654a2c 24%, #17120d 52%, #a7834d 78%, #2a1c10 100%)", border: "1px solid #d0ad69", boxShadow: "0 4px 14px rgba(0,0,0,.78), inset 0 1px 2px rgba(255,235,190,.3)" }}>
      <svg width={size} height={size} style={{ display: "block", borderRadius: "50%", boxShadow: "0 1px 5px rgba(0,0,0,0.8), inset 0 0 8px rgba(0,0,0,.5)", border: "1px solid rgba(224,190,125,.65)" }}>
        <defs>
          <clipPath id={clipId}>
            <circle cx={r} cy={r} r={r - 3} />
          </clipPath>
          <radialGradient id={bgId}>
            <stop offset="0%" stopColor="#34422A" />
            <stop offset="100%" stopColor="#141C10" />
          </radialGradient>
          <radialGradient id={vigId}>
            <stop offset="55%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
          </radialGradient>
        </defs>

        {/* Stone frame: dark rim, gold hairline, inner shadow */}
        <circle cx={r} cy={r} r={r - 0.8} fill="#13110E" stroke="#6B583E" strokeWidth={2} />
        <circle cx={r} cy={r} r={r - 2.4} fill="none" stroke="rgba(255,238,51,0.35)" strokeWidth={0.8} />

        <g clipPath={`url(#${clipId})`}>
          <rect x={0} y={0} width={size} height={size} fill={`url(#${bgId})`} />

          {/* Soft range rings, as on a real radar */}
          <circle cx={r} cy={r} r={(r - 3) * 0.5} fill="none" stroke="rgba(0,255,0,0.10)" strokeWidth={1} />
          <circle cx={r} cy={r} r={(r - 3) * 0.78} fill="none" stroke="rgba(0,255,0,0.08)" strokeWidth={1} />

          {/* Crosshair */}
          <line x1={r} y1={2} x2={r} y2={size - 2} stroke="rgba(0,255,0,0.12)" strokeWidth={1} />
          <line x1={2} y1={r} x2={size - 2} y2={r} stroke="rgba(0,255,0,0.12)" strokeWidth={1} />

          {/* Entity dots: enemies warm, nodes green, people pale */}
          {state.entities.filter(e => !e.isDead && e.type !== "lantern_shrine"
            && isTileLit(state.player.lantern, state.zoneId, state.player.tileX, state.player.tileY, e.tileX, e.tileY,
              shrineLightSource(state.player.sideways, state.zoneId))).map(e => {
            const ex = 4 + e.tileX * scale;
            const ey = 4 + e.tileY * scale;
            const isCombat = e.combatLevel > 0;
            const color = isCombat ? "#FFCC33" : e.isResource ? "#5FD36A" : "#E8EEF5";
            return <circle key={e.id} cx={ex} cy={ey} r={isCombat ? 1.6 : 1.4} fill={color} opacity={isCombat ? 0.95 : 0.8} />;
          })}

          {/* Quest step marker: one gold diamond on the tracked target, so the
              player can see where to walk without opening the journal. It is
              drawn before the player dot and finds the target by entity id. */}
          {(() => {
            const targetId = activeObjective(state)?.targetEntityId;
            if (!targetId) return null;
            const target = state.entities.find(e => (e.id === targetId || e.type === targetId) && !e.isDead);
            if (!target) return null;
            const qx = 4 + target.tileX * scale;
            const qy = 4 + target.tileY * scale;
            const diamond = `M ${qx} ${qy - 4} L ${qx + 4} ${qy} L ${qx} ${qy + 4} L ${qx - 4} ${qy} Z`;
            return (
              <g>
                <circle cx={qx} cy={qy} r={4.8} fill="#FFD700" opacity={0.18} />
                <path d={diamond} fill="none" stroke="#1A1206" strokeWidth={2.6} />
                <path d={diamond} fill="none" stroke="#FFD700" strokeWidth={1.3} />
              </g>
            );
          })()}

          {/* Ground items */}
          {state.groundItems.filter(g =>
            isTileLit(state.player.lantern, state.zoneId, state.player.tileX, state.player.tileY, g.tileX, g.tileY,
              shrineLightSource(state.player.sideways, state.zoneId))).map(g => (
            <circle key={g.id} cx={4 + g.tileX * scale} cy={4 + g.tileY * scale} r={1.1} fill="#FF6B6B" opacity={0.9} />
          ))}

          {/* Placed lanterns: amber dots where your light stands */}
          {(state.player.lantern?.placed ?? []).filter(pl => pl.zoneId === state.zoneId).map((pl, i) => (
            <circle key={`lantern-${i}`} cx={4 + pl.x * scale} cy={4 + pl.y * scale} r={2} fill="#FFD98A" stroke="#8A6A34" strokeWidth={0.8} opacity={0.95} />
          ))}

          {/* Lantern shrine: amber diamond when lit, grey when dark */}
          {(() => {
            const shrine = shrineInZone(state.zoneId);
            if (!shrine) return null;
            const lit = isShrineLit(state.player.sideways, shrine.id);
            const sx = 4 + shrine.x * scale, sy = 4 + shrine.y * scale;
            return (
              <path d={`M ${sx} ${sy - 3.4} L ${sx + 3.4} ${sy} L ${sx} ${sy + 3.4} L ${sx - 3.4} ${sy} Z`}
                fill={lit ? "#FFD54F" : "#666"} stroke="#1A1206" strokeWidth={0.8} opacity={0.95}>
                <title>{`${shrine.name} — ${lit ? "lit" : "unlit"}`}</title>
              </path>
            );
          })()}

          {/* Player: bright core with a soft halo */}
          <circle cx={px} cy={py} r={4.5} fill="#00E5FF" opacity={0.18} />
          <circle cx={px} cy={py} r={2.4} fill="#FFF" stroke="#00E5FF" strokeWidth={1} />

          {/* Vignette keeps the dots in the middle easy to see */}
          <rect x={0} y={0} width={size} height={size} fill={`url(#${vigId})`} />
        </g>

        {/* Gold north marker */}
        <path d={`M ${r} 2 L ${r - 3} ${8} L ${r + 3} ${8} Z`} fill="#FFEE33" opacity={0.95} />
        <text x={r} y={size - 4} textAnchor="middle" fill="rgba(255,238,51,0.75)" fontSize={6.5} fontWeight="bold">N</text>
      </svg>
    </div>
  );
};
