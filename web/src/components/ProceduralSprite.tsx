import React, { useId } from "react";

type SpriteKind = "item" | "creature" | "armor";
interface ProceduralSpriteProps { id: string; kind?: SpriteKind; size?: number; className?: string; style?: React.CSSProperties; }

/** Offline-safe fantasy iconography. Uses vector shapes, not a missing binary asset pack. */
export const ProceduralSprite: React.FC<ProceduralSpriteProps> = ({ id, kind = "item", size = 32, className, style }) => {
  const instanceId = useId().replace(/:/g, "");
  const metalGradientId = `eldmere-metal-${instanceId}`;
  const glowGradientId = `eldmere-glow-${instanceId}`;
  const key = id.toLowerCase();
  const hue = kind === "creature" ? (key.includes("dragon") || key.includes("malakor") ? "#b85b42" : "#76936c") : kind === "armor" ? "#9aabb5" : key.includes("potion") ? "#6b9fd0" : key.includes("ore") || key.includes("bar") ? "#9a8b78" : key.includes("coin") || key.includes("gold") ? "#d7aa4c" : "#b78a55";
  const glyph = kind === "armor" ? "armor" : kind === "creature" ? "creature" : /potion|elixir|flask/.test(key) ? "potion" : /sword|blade|dagger|axe|spear|staff|bow|maul|hammer|mace/.test(key) ? "weapon" : /ore|bar|log|wood|fish|bread|meat/.test(key) ? "resource" : /map|scroll|casket|chest|key|skull/.test(key) ? "relic" : "gem";
  return <svg className={className} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={id.replace(/[_-]/g, " ")} style={{ flexShrink: 0, overflow: "visible", ...style }}>
    <defs><linearGradient id={metalGradientId} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3d99a"/><stop offset=".48" stopColor={hue}/><stop offset="1" stopColor="#3d3028"/></linearGradient><radialGradient id={glowGradientId}><stop stopColor={hue} stopOpacity=".55"/><stop offset="1" stopColor="#17120f" stopOpacity=".05"/></radialGradient></defs>
    <path d="M32 3 55 16v32L32 61 9 48V16Z" fill="#17130f" stroke="#9a7544" strokeWidth="2.5"/><path d="M32 8 50 19v26L32 56 14 45V19Z" fill={`url(#${glowGradientId})`} stroke="#5d4935" strokeWidth="1.2"/>
    {glyph === "weapon" && <g fill={`url(#${metalGradientId})`} stroke="#2a211a" strokeWidth="1.5"><path d="m30 12 5-3 3 31-6 7-5-7Z"/><path d="m21 37 22 0-2 5H23Z"/><path d="m29 42 7 0-2 13h-4Z"/></g>}
    {glyph === "armor" && <g fill={`url(#${metalGradientId})`} stroke="#2a211a" strokeWidth="1.6"><path d="M20 17 27 11h10l7 6 8 8-7 9-5-4v17H24V30l-5 4-7-9Z"/><path d="M27 12q5 7 10 0" fill="none" stroke="#f5dfad"/></g>}
    {glyph === "creature" && <g fill={hue} stroke="#261b17" strokeWidth="2"><path d="M17 44q-5-15 4-23l-4-9 12 5q7-4 14 1l9-5-2 12q7 11-2 21l-8 5H25Z"/><path d="m21 23-6-8 12 4m16 4 7-9-1 13" fill={hue}/><circle cx="26" cy="31" r="2.5" fill="#f4d58a" stroke="none"/><circle cx="40" cy="31" r="2.5" fill="#f4d58a" stroke="none"/><path d="M28 42q4 3 9 0" fill="none" stroke="#211914"/></g>}
    {glyph === "potion" && <g stroke="#34251e" strokeWidth="2"><path d="M25 13h14v8l8 8v19q0 5-5 5H22q-5 0-5-5V29l8-8Z" fill={hue}/><path d="M25 13h14m-14 8h14" stroke="#e7d5ad"/><path d="M19 37h26" stroke="#d8e9ee" strokeWidth="2"/></g>}
    {glyph === "resource" && <g fill={`url(#${metalGradientId})`} stroke="#2c2119" strokeWidth="2"><path d="m13 41 12-23 9 10 9-14 9 27-10 8H21Z"/><path d="m25 18 4 12m14-16-3 17" fill="none" stroke="#f0d49b"/></g>}
    {glyph === "relic" && <g fill={`url(#${metalGradientId})`} stroke="#2a211a" strokeWidth="2"><path d="M18 23h28v25H18Z"/><path d="M15 20h34v7H15Zm12 3v-8h10v8"/><path d="M32 31v10m-5-5h10" stroke="#4a3020" strokeWidth="3"/></g>}
    {glyph === "gem" && <g fill={`url(#${metalGradientId})`} stroke="#2a211a" strokeWidth="2"><path d="m32 12 17 13-7 24H22l-7-24Z"/><path d="m15 25 17 5 17-5M32 12v18l10 19" fill="none" stroke="#f2d99c" strokeWidth="1.5"/></g>}
    <path d="M13 50 32 59 51 50" fill="none" stroke="#d2ad70" strokeOpacity=".55"/>
  </svg>;
};
