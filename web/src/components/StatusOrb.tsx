import React from "react";

interface Props {
  icon: string;
  currentVal: number;
  maxVal: number;
  fillColor: string;
  borderColor: string;
  size?: number;
}

export const StatusOrb: React.FC<Props> = ({ icon, currentVal, maxVal, fillColor, borderColor, size = 26 }) => {
  const pct = Math.max(0, Math.min(1, currentVal / maxVal));
  const r = size / 2;
  const innerR = r - 3;
  const circ = 2 * Math.PI * innerR;
  const dash = circ * pct;

  return (
    <div style={{ width: size, height: size, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
      <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
        {/* Stone bezel */}
        <defs>
          <radialGradient id={`bezel-${icon}-${size}`}>
            <stop offset="0%" stopColor="#4E4133" />
            <stop offset="60%" stopColor="#2C241B" />
            <stop offset="100%" stopColor="#13100C" />
          </radialGradient>
        </defs>
        <circle cx={r} cy={r} r={r} fill={`url(#bezel-${icon}-${size})`} />
        <circle cx={r} cy={r} r={r - 0.5} fill="none" stroke={borderColor} strokeWidth={1.5} />
        {/* Inner void */}
        <circle cx={r} cy={r} r={innerR} fill="#090705" />
        {/* Fluid arc */}
        <circle
          cx={r} cy={r} r={innerR}
          fill="none"
          stroke={fillColor}
          strokeWidth={3}
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${r} ${r})`}
        />
        {/* Specular highlight */}
        <circle cx={r} cy={r} r={innerR} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
      </svg>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
        <span style={{ fontSize: 10, lineHeight: 1 }}>{icon}</span>
        <span style={{ fontSize: 7, fontWeight: "bold", color: pct < 0.25 ? "#FF4444" : "#FFF", textShadow: "1px 1px 1px #000" }}>{currentVal}</span>
      </div>
    </div>
  );
};
