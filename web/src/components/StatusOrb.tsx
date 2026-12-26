import React, { useId } from "react";

interface Props {
  icon: string;
  currentVal: number;
  maxVal: number;
  fillColor: string;
  borderColor: string;
  size?: number;
  onClick?: () => void;
  isActive?: boolean;
  tooltip?: string;
}

/**
 * Round status orb (health, prayer, stamina, special).
 *
 * Web-safe numbers never change here: only the drawing. The fluid arc is
 * drawn as a dashed circle so a full ring stays perfectly smooth, and the
 * number sits on a dark plate so it reads over any fill colour.
 */
export const StatusOrb: React.FC<Props> = ({
  icon, currentVal, maxVal, fillColor, borderColor, size = 30, onClick, isActive, tooltip
}) => {
  const uid = useId().replace(/[:]/g, "");
  // Guard a zero maximum: the ratio would be NaN and the fill broke.
  const pct = maxVal > 0 ? Math.max(0, Math.min(1, currentVal / maxVal)) : 0;
  const r = size / 2;
  const innerR = r - 3.5;
  const circ = 2 * Math.PI * innerR;
  const dash = circ * pct;
  const low = pct < 0.25;
  const hit = onClick ? Math.max(size, 44) : size;
  const bezelId = `bezel-${uid}`;
  const shadeId = `shade-${uid}`;
  const glowId = `glow-${uid}`;

  return (
    <div
      onClick={onClick}
      title={tooltip}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={tooltip ? `${tooltip}: ${currentVal} of ${maxVal}${low ? ", low" : ""}` : `${currentVal} of ${maxVal}`}
      aria-pressed={isActive === undefined ? undefined : isActive}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      style={{
        width: hit,
        height: hit,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: onClick ? "pointer" : "default",
        borderRadius: "50%",
        boxShadow: isActive ? "0 0 10px #00FF80, 0 0 4px #FFD700" : "0 2px 6px rgba(0,0,0,0.8)",
        transition: "transform 0.1s ease, box-shadow 0.2s ease",
      }}
    >
      <svg aria-hidden="true" width={size} height={size} style={{ position: "absolute", top: (hit - size) / 2, left: (hit - size) / 2, overflow: "visible" }}>
        <defs>
          {/* Stone bezel */}
          <radialGradient id={bezelId}>
            <stop offset="0%" stopColor="#6A5641" />
            <stop offset="55%" stopColor="#33261C" />
            <stop offset="100%" stopColor="#120D09" />
          </radialGradient>
          {/* Inner well shading */}
          <radialGradient id={shadeId} cx="42%" cy="34%" r="70%">
            <stop offset="0%" stopColor="#1B1510" />
            <stop offset="70%" stopColor="#0B0806" />
            <stop offset="100%" stopColor="#050403" />
          </radialGradient>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={fillColor} stopOpacity="0.55" />
            <stop offset="100%" stopColor={fillColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft aura behind the orb, stronger when the value is low */}
        <circle cx={r} cy={r} r={r + 2} fill={`url(#${glowId})`} opacity={low ? 0.9 : 0.35} />

        <circle cx={r} cy={r} r={r} fill={`url(#${bezelId})`} />
        <circle cx={r} cy={r} r={r - 0.5} fill="none" stroke={isActive ? "#00FF80" : borderColor} strokeWidth={1.6} />

        {/* Engraved ticks around the rim */}
        {[0, 90, 180, 270].map(deg => (
          <line
            key={deg}
            x1={r} y1={0.8} x2={r} y2={2.6}
            stroke="rgba(255,255,255,0.28)" strokeWidth={1}
            transform={`rotate(${deg} ${r} ${r})`}
          />
        ))}

        <circle cx={r} cy={r} r={innerR} fill={`url(#${shadeId})`} />
        <circle cx={r} cy={r} r={innerR} fill="none" stroke="rgba(0,0,0,0.7)" strokeWidth={1} />

        {/* Fluid arc */}
        <circle
          cx={r} cy={r} r={innerR}
          fill="none"
          stroke={fillColor}
          strokeWidth={3.2}
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${r} ${r})`}
          style={{ transition: "stroke-dasharray 0.25s ease-out", filter: `drop-shadow(0 0 1.5px ${fillColor})` }}
        />

        {/* Specular highlight */}
        <circle cx={r} cy={r} r={innerR} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={1} />
      </svg>

      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
        <span style={{ fontSize: Math.round(size * 0.34), lineHeight: 1, filter: "drop-shadow(0 1px 1px #000)" }}>{icon}</span>
        <span
          style={{
            fontSize: Math.round(size * 0.25),
            fontWeight: 900,
            color: low ? "#FF6B6B" : "#FFF",
            textShadow: "0 1px 2px #000, 0 0 3px #000",
            letterSpacing: -0.2,
          }}
        >
          {currentVal}
        </span>
      </div>
    </div>
  );
};
