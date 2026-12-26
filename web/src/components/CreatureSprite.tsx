import React, { useEffect, useState } from "react";
import { creatureSpritePath } from "./ItemSprite";
import { ProceduralSprite } from "./ProceduralSprite";

import bossUrsalor from "../assets/props/blender_boss_ursalor.webp";
import bossVenomara from "../assets/props/blender_boss_venomara.webp";
import bossTekton from "../assets/props/blender_boss_tekton.webp";
import bossMutadile from "../assets/props/blender_boss_mutadile.webp";
import bossUlm from "../assets/props/blender_boss_ulm.webp";
import bossVerza from "../assets/props/blender_boss_verza.webp";
import bossGraardor from "../assets/props/blender_boss_graardor.webp";
import bossZilyana from "../assets/props/blender_boss_zilyana.webp";
import bloodfiend from "../assets/props/blender_bloodfiend.webp";
import trophyCup from "../assets/props/blender_trophy_cup.webp";
const BOSS_SPRITES: Record<string,string> = { boss_ursalor:bossUrsalor,boss_venomara:bossVenomara,boss_tekton:bossTekton,boss_mutadile:bossMutadile,boss_ulm:bossUlm,boss_verza:bossVerza,boss_graardor:bossGraardor,boss_zilyana:bossZilyana,bloodfiend,blender_trophy_cup:trophyCup };
interface CreatureSpriteProps {
  creatureId: string;
  fallback?: React.ReactNode;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** Portrait-only artwork; world creatures remain rendered by the game's procedural/3D systems. */
export const CreatureSprite: React.FC<CreatureSpriteProps> = ({ creatureId, fallback = "🐾", size = 64, className, style }) => {
  const src = BOSS_SPRITES[creatureId.toLowerCase()] ?? creatureSpritePath(creatureId);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <ProceduralSprite id={creatureId} kind="creature" size={size} className={className} style={style} />;
  return <img className={className} src={src} alt={creatureId.replace(/_/g, " ")} loading="lazy" draggable={false}
    onError={() => setFailed(true)}
    style={{ width: size, height: size, objectFit: "contain", flexShrink: 0, ...style }} />;
};
