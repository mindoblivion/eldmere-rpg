import React, { useEffect, useState } from "react";
import { creatureSpritePath } from "./ItemSprite";
import { ProceduralSprite } from "./ProceduralSprite";

interface CreatureSpriteProps {
  creatureId: string;
  fallback?: React.ReactNode;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** Portrait-only artwork; world creatures remain rendered by the game's procedural/3D systems. */
export const CreatureSprite: React.FC<CreatureSpriteProps> = ({ creatureId, fallback = "🐾", size = 64, className, style }) => {
  const src = creatureSpritePath(creatureId);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <ProceduralSprite id={creatureId} kind="creature" size={size} className={className} style={style} />;
  return <img className={className} src={src} alt={creatureId.replace(/_/g, " ")} loading="lazy" draggable={false}
    onError={() => setFailed(true)}
    style={{ width: size, height: size, objectFit: "contain", flexShrink: 0, ...style }} />;
};
