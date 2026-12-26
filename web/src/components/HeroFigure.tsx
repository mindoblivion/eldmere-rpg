import React from "react";

/**
 * HeroFigure — the one drawn hero, shared by the creator, the wardrobe,
 * the character sheet and the worn-equipment menu.
 *
 * Every creator choice is visible on the figure, not just stored:
 *  - class      -> silhouette (pauldrons / fitted scout / flared robe),
 *                  starter weapon + shield when no equipment is passed,
 *                  and the origin sash + badge (derived from class, so
 *                  existing saves need no new field)
 *  - crest      -> the saved emoji crest mapped to a drawn chest emblem
 *                  (no emoji is rendered; the save value is untouched)
 *  - appearance -> hair style + colour, skin, outfit dye (torso, sleeves,
 *                  tabard), trim dye (cape, collar, cuffs, hem, clasp,
 *                  belt buckle, crest disc rim)
 *  - equipment  -> weapon / shield / head / body (plus cape, legs,
 *                  gloves, boots, amulet, ammo) drawn by item-id shape
 *                  and material tint. Hair always peeks out from under
 *                  head gear, so a helmet never erases the hair choice.
 *
 * Pure helpers first (no React) so GameCanvas can reuse the exact same
 * crest/origin mapping for the in-world hero.
 */

export interface HeroAppearance {
  hairStyle?: "short" | "long" | "ponytail" | "spiky" | "bald";
  hairColor?: string;
  skinColor?: string;
  outfitColor?: string;
  trimColor?: string;
}

export type HeroEquipment = Partial<
  Record<
    "HEAD" | "CAPE" | "AMULET" | "WEAPON" | "BODY" | "SHIELD" | "LEGS" | "GLOVES" | "BOOTS" | "RING" | "AMMO",
    string
  >
>;

// --- pure helpers (no React) ---

export type CrestKind = "mage" | "knight" | "rogue" | "hero" | "ranger" | "lantern";

/** Saved crest emoji -> drawn glyph. Unknown/legacy values get the lantern. */
export function crestKindForEmoji(emoji: string | null | undefined): CrestKind {
  const e = (emoji ?? "").trim();
  if (e.startsWith("🧙")) return "mage"; // 🧙‍♂️ Arcane Sorcerer
  if (e.startsWith("🪖")) return "knight"; // 🪖 Iron Vanguard
  if (e.startsWith("🥷")) return "rogue"; // 🥷 Shadow Assassin
  if (e.startsWith("👑")) return "hero"; // 👑 Eldmere Champion
  if (e.startsWith("🤠")) return "ranger"; // 🤠 Wildlands Marksman
  return "lantern";
}

export interface HeroOrigin {
  name: string;
  /** Sash colour — fixed per origin so it reads even when dyes change. */
  sash: string;
  sashDark: string;
  badge: "tower" | "leaf" | "flame";
}

/** Origin is a function of class (creator step 1), never a save field. */
export function originForClass(characterClass: string | null | undefined): HeroOrigin {
  switch ((characterClass ?? "").trim().toLowerCase()) {
    case "ranger":
    case "rogue":
      return { name: "Emberwilds Scout", sash: "#3f7a34", sashDark: "#2c5724", badge: "leaf" };
    case "wizard":
    case "mage":
      return { name: "Elemental Adept", sash: "#2b4d8c", sashDark: "#1d3563", badge: "flame" };
    case "warrior":
    case "knight":
    case "hero":
    default:
      return { name: "Brindle Oathguard", sash: "#a8382f", sashDark: "#7c2820", badge: "tower" };
  }
}

export function shade(hex: string, amt: number): string {
  const m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec((hex ?? "").trim());
  if (!m) return hex || "#888888";
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  const ch = (v: number) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

export interface MaterialTint { main: string; light: string; dark: string }

/** Item-id material -> tint, mirroring the canvas weapon/shield metals. */
export function materialTintForItem(itemId: string | null | undefined): MaterialTint {
  const id = (itemId ?? "").toLowerCase();
  const t = (main: string): MaterialTint => ({ main, light: shade(main, 0.32), dark: shade(main, -0.34) });
  if (/dragon|infernal|ember|cinder/.test(id)) return t("#b71c1c");
  if (/rune|runite/.test(id)) return t("#00838f");
  if (/adamant/.test(id)) return t("#2e7d32");
  if (/mithril/.test(id)) return t("#1565c0");
  if (/frost|ice|glacial|crystal/.test(id)) return t("#7fc4d8");
  if (/gold|gilded/.test(id)) return t("#c9971c");
  if (/bronze|copper/.test(id)) return t("#b85c28");
  if (/iron/.test(id)) return t("#78909c");
  if (/steel/.test(id)) return t("#9fb2bd");
  if (/obsidian|void|shadow/.test(id)) return t("#33383f");
  if (/leather|hide|fur/.test(id)) return t("#7a5230");
  if (/cloth|robe|silk|wool/.test(id)) return t("#6a5a8c");
  if (/wood|oak|yew|willow/.test(id)) return t("#6d4c2f");
  return t("#8d9aa5");
}

export type WeaponKind = "bow" | "crossbow" | "staff" | "dagger" | "scimitar" | "maul" | "axe" | "spear" | "sword" | "none";
export function weaponKindForItem(itemId: string | null | undefined): WeaponKind {
  const id = (itemId ?? "").toLowerCase();
  if (!id) return "none";
  if (id.includes("crossbow")) return "crossbow";
  if (id.includes("bow")) return "bow";
  if (/staff|wand|sceptre|scepter/.test(id)) return "staff";
  if (/dagger|knife|dirk/.test(id)) return "dagger";
  if (id.includes("scimitar")) return "scimitar";
  if (/maul|hammer|mace|warhammer/.test(id)) return "maul";
  if (/axe|hatchet/.test(id)) return "axe";
  if (/spear|halberd|lance|pike/.test(id)) return "spear";
  return "sword";
}

export type ShieldKind = "kite" | "round" | "tower" | "none";
export function shieldKindForItem(itemId: string | null | undefined): ShieldKind {
  const id = (itemId ?? "").toLowerCase();
  if (!id) return "none";
  if (/round|buckler/.test(id)) return "round";
  if (/tower|square|pavise/.test(id)) return "tower";
  return "kite";
}

export type HeadKind = "hood" | "helmet" | "wizardHat" | "hat" | "crown" | "mask" | "cap" | "none";
export function headKindForItem(itemId: string | null | undefined): HeadKind {
  const id = (itemId ?? "").toLowerCase();
  if (!id) return "none";
  if (/crown|circlet|diadem|tiara/.test(id)) return "crown";
  if (/mask|veil/.test(id)) return "mask";
  if (/wizard|pointed/.test(id) && /hat|cap/.test(id)) return "wizardHat";
  if (/hood|cowl/.test(id)) return "hood";
  if (/helm|helmet|greathelm|coif/.test(id)) return "helmet";
  if (id.includes("hat")) return "hat";
  return "cap";
}

export type BodyKind = "plate" | "chain" | "robe" | "leather" | "none";
export function bodyKindForItem(itemId: string | null | undefined): BodyKind {
  const id = (itemId ?? "").toLowerCase();
  if (!id) return "none";
  if (/plate|platebody|cuirass|breastplate/.test(id)) return "plate";
  if (/chain|mail/.test(id)) return "chain";
  if (/robe|gown|vestment/.test(id)) return "robe";
  if (/leather|hide|studded/.test(id)) return "leather";
  // Named metal bodies (bronze_body etc.) read as plate; cloth as robe.
  if (/bronze|iron|steel|mithril|adamant|rune|dragon|gold|frost|infernal/.test(id)) return "plate";
  return "leather";
}

/** Creator starter gear, shown only when no equipment record is passed. */
export function starterEquipmentForClass(characterClass: string | null | undefined): HeroEquipment {
  switch ((characterClass ?? "").trim().toLowerCase()) {
    case "ranger":
    case "rogue":
      return { WEAPON: "shortbow", AMMO: "bronze_arrow" };
    case "wizard":
    case "mage":
      return { WEAPON: "elemental_staff" };
    default:
      return { WEAPON: "bronze_scimitar", SHIELD: "bronze_kiteshield" };
  }
}

// --- drawn glyphs (crest + origin badge), shared by figure and pickers ---

const INK = "rgba(24,16,8,0.55)";

/** Glyph centred on (0,0) in a ~20x20 box. Colour is the caller's. */
function glyphPaths(kind: CrestKind | HeroOrigin["badge"], color: string): React.ReactNode {
  switch (kind) {
    case "mage": // crescent + star
      return (
        <g fill={color}>
          <path d="M4,-8 A9,9 0 1,0 4,8 A7,7 0 1,1 4,-8 Z" />
          <path d="M6,-7 l1.4,3.4 L11,-2.2 l-3.6,1.4 L6,2.6 L4.6,-0.8 L1,-2.2 l3.6,-1.4 Z" />
        </g>
      );
    case "knight": // helm with plume
      return (
        <g fill={color}>
          <path d="M-2,-9 q6,-2 9,2 q-5,0 -7,2 Z" />
          <path d="M-7,7 v-6 a7,7 0 0,1 14,0 v6 h-4 v-5 h-6 v5 Z" />
          <rect x="-1.2" y="-6" width="2.4" height="13" />
        </g>
      );
    case "rogue": // dagger, point down
      return (
        <g fill={color}>
          <path d="M0,9 L-2.6,-2 h5.2 Z" />
          <rect x="-5.5" y="-4.6" width="11" height="2.6" rx="1.2" />
          <rect x="-1.4" y="-9" width="2.8" height="4.6" rx="1.2" />
        </g>
      );
    case "hero": // crown
      return (
        <g fill={color}>
          <path d="M-8,6 L-9,-5 L-3.5,0 L0,-8 L3.5,0 L9,-5 L8,6 Z" />
          <rect x="-8" y="7" width="16" height="2.6" rx="1" />
          <circle cx="0" cy="-9.4" r="1.8" />
        </g>
      );
    case "ranger": // crossed arrow + leaf
      return (
        <g stroke={color} fill={color}>
          <path d="M-7,8 L6,-5" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M2,-9 L8,-8 L7,-2 L3.4,-5.4 Z" stroke="none" />
          <path d="M-9,3 q6,-1 7,5 q-6,1 -7,-5 Z" stroke="none" />
        </g>
      );
    case "tower": // Brindle Oathguard
      return (
        <g fill={color}>
          <path d="M-6,9 v-13 h3 v3 h2.4 v-3 h1.2 v3 h2.4 v-3 h3 v13 Z" />
          <path d="M-1.8,9 v-4 a1.8,1.8 0 0,1 3.6,0 v4 Z" fill="rgba(0,0,0,0.35)" />
        </g>
      );
    case "leaf": // Emberwilds Scout
      return (
        <g fill={color}>
          <path d="M7,-8 C-4,-7 -8,1 -7,8 C1,8 7,2 7,-8 Z" />
          <path d="M-6,7 C-2,2 2,-2 6,-7" stroke="rgba(0,0,0,0.35)" strokeWidth="1.6" fill="none" />
        </g>
      );
    case "flame": // Elemental Adept
      return (
        <path
          fill={color}
          d="M0,-9 C3,-4 7,-1.5 7,3 a7,6.4 0 1,1 -14,0 C-7,-1.5 -3,-4 0,-9 Z M0,0 C1.6,2.4 3.4,3.6 3.4,5.6 a3.4,3 0 1,1 -6.8,0 C-3.4,3.6 -1.6,2.4 0,0 Z"
          fillRule="evenodd"
        />
      );
    case "lantern":
    default: // the Ninth Oath lantern
      return (
        <g fill={color}>
          <path d="M-2.6,-9 h5.2 l1.4,3 h-8 Z" />
          <path d="M-5,-5.4 h10 l-1.4,11 h-7.2 Z" />
          <path d="M0,-3.4 C1.8,-0.8 2.8,0.6 2.8,2.2 a2.8,2.6 0 1,1 -5.6,0 C-2.8,0.6 -1.8,-0.8 0,-3.4 Z" fill="rgba(0,0,0,0.35)" />
          <rect x="-4" y="6.6" width="8" height="2.2" rx="1" />
        </g>
      );
  }
}

/** Standalone crest glyph for picker buttons / sheet header (no emoji). */
export const CrestGlyph: React.FC<{ emoji?: string | null; size?: number; color?: string }> = ({
  emoji,
  size = 22,
  color = "#e0c56a",
}) => (
  <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true" focusable="false" style={{ display: "block" }}>
    {glyphPaths(crestKindForEmoji(emoji), color)}
  </svg>
);

// --- the figure ---

export interface HeroFigureProps {
  appearance?: HeroAppearance | null;
  characterClass?: string | null;
  /** Saved crest emoji; rendered as a drawn emblem, never as emoji. */
  crestEmoji?: string | null;
  /**
   * Equipped item ids. Omit entirely in the creator to preview the
   * class starter gear; pass the record (even empty) in game so the
   * figure only wears what is actually equipped.
   */
  equipment?: HeroEquipment | null;
  /** Rendered width in px; height follows the 120x160 viewBox. */
  size?: number;
  backdrop?: boolean;
  label?: string;
  style?: React.CSSProperties;
}

export const HeroFigure: React.FC<HeroFigureProps> = ({
  appearance,
  characterClass,
  crestEmoji,
  equipment,
  size = 120,
  backdrop = true,
  label,
  style,
}) => {
  const cls = (characterClass ?? "Warrior").trim() || "Warrior";
  const clsKey = cls.toLowerCase();
  const isWizard = clsKey === "wizard" || clsKey === "mage";
  const isRanger = clsKey === "ranger" || clsKey === "rogue";
  const origin = originForClass(cls);
  const crest = crestKindForEmoji(crestEmoji);

  const hairStyle = appearance?.hairStyle ?? "short";
  const hair = appearance?.hairColor || "#4a3220";
  const skin = appearance?.skinColor || "#e3b58f";
  const outfit = appearance?.outfitColor || "#a8382f";
  const trim = appearance?.trimColor || "#e0c56a";

  const eq: HeroEquipment = equipment ?? starterEquipmentForClass(cls);
  const weapon = weaponKindForItem(eq.WEAPON);
  const weaponTint = materialTintForItem(eq.WEAPON);
  const shield = shieldKindForItem(eq.SHIELD);
  const shieldTint = materialTintForItem(eq.SHIELD);
  const head = headKindForItem(eq.HEAD);
  const headTint = materialTintForItem(eq.HEAD);
  const body = bodyKindForItem(eq.BODY);
  const bodyTint = materialTintForItem(eq.BODY);
  const capeTint = eq.CAPE ? materialTintForItem(eq.CAPE) : null;
  const legTint = eq.LEGS ? materialTintForItem(eq.LEGS) : null;
  const gloveTint = eq.GLOVES ? materialTintForItem(eq.GLOVES) : null;
  const bootTint = eq.BOOTS ? materialTintForItem(eq.BOOTS) : null;

  const outfitDark = shade(outfit, -0.28);
  const capeFill = capeTint ? capeTint.main : shade(trim, -0.42);

  // Torso silhouette per class.
  const torso = isWizard
    ? "M42,58 L78,58 L90,146 L30,146 Z" // flared robe to the ankles
    : isRanger
      ? "M42,58 L78,58 L82,116 L38,116 Z" // fitted scout tunic
      : "M38,56 L82,56 L80,112 L40,112 Z"; // broad oathguard torso
  const hemY = isWizard ? 146 : isRanger ? 116 : 112;

  const aria =
    label ??
    `${cls} of the ${origin.name}, ${hairStyle} hair, crest ${crest}` +
      (eq.WEAPON ? `, wielding ${eq.WEAPON.replace(/_/g, " ")}` : "") +
      (eq.SHIELD ? `, shield ${eq.SHIELD.replace(/_/g, " ")}` : "");

  return (
    <svg
      width={size}
      height={Math.round((size * 160) / 120)}
      viewBox="0 0 120 160"
      role="img"
      aria-label={aria}
      style={{ display: "block", flexShrink: 0, ...style }}
    >
      <title>{aria}</title>
      {backdrop && (
        <g aria-hidden="true">
          <circle cx="60" cy="76" r="55" fill="rgba(0,0,0,0.38)" />
          <circle cx="60" cy="76" r="55" fill="none" stroke={trim} strokeOpacity="0.45" strokeWidth="1.6" />
          <circle cx="60" cy="76" r="49" fill="none" stroke={origin.sash} strokeOpacity="0.5" strokeWidth="1" strokeDasharray="3 4" />
          <ellipse cx="60" cy="149" rx="34" ry="5.5" fill="rgba(0,0,0,0.45)" />
        </g>
      )}

      {/* Cape (trim dye; an equipped cape re-tints and lengthens it) */}
      <path
        d={eq.CAPE ? "M40,56 C26,84 22,118 26,150 L94,150 C98,118 94,84 80,56 L68,50 L52,50 Z"
                   : "M42,56 C31,82 28,112 32,142 L88,142 C92,112 89,82 78,56 L68,50 L52,50 Z"}
        fill={capeFill} stroke={INK} strokeWidth="1.2"
      />
      <path d="M32,142 L88,142" stroke={trim} strokeWidth="3" strokeLinecap="round" opacity="0.9" />

      {/* Quiver behind the shoulder (ranger starter / equipped ammo) */}
      {(eq.AMMO || isRanger) && (
        <g aria-hidden="true">
          <rect x="82" y="42" width="9" height="34" rx="3" transform="rotate(14 86 59)" fill="#6d4c2f" stroke={INK} />
          <path d="M84,44 l-3,-9 M89,45 l0,-10 M94,47 l3,-9" stroke="#c9b18a" strokeWidth="2" strokeLinecap="round" />
          <path d="M81,35 l-4,-3 M89,35 l-1,-5 M97,38 l3,-4" stroke={origin.sash} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* Long hair / ponytail fall behind the shoulders */}
      {hairStyle === "long" && (
        <path d="M43,34 C38,58 38,84 42,104 L52,104 C48,80 48,58 50,40 Z M77,34 C82,58 82,84 78,104 L68,104 C72,80 72,58 70,40 Z"
          fill={hair} stroke={INK} strokeWidth="1" />
      )}
      {hairStyle === "ponytail" && (
        <path d="M45,28 C36,44 34,68 38,92 C42,96 47,94 47,88 C44,66 45,46 50,32 Z" fill={hair} stroke={INK} strokeWidth="1" />
      )}

      {/* Legs + boots (wizard robe covers all but the boots) */}
      {!isWizard && (
        <g>
          <path d="M44,110 h13 l-1,30 h-11 Z" fill={legTint ? legTint.main : shade(outfit, -0.45)} stroke={INK} />
          <path d="M63,110 h13 l1,30 h-11 Z" fill={legTint ? legTint.dark : shade(outfit, -0.52)} stroke={INK} />
          {legTint && <path d="M45,124 h11 M64,124 h11" stroke={legTint.light} strokeWidth="2" />}
        </g>
      )}
      <path d="M42,140 h15 l3,8 h-20 Z" fill={bootTint ? bootTint.main : "#2a2019"} stroke={INK} />
      <path d="M63,140 h15 l3,8 h-20 Z" fill={bootTint ? bootTint.dark : "#211913"} stroke={INK} />
      {bootTint && <path d="M42,140 h15 M63,140 h15" stroke={trim} strokeWidth="2" />}

      {/* Torso: outfit dye is always the base layer */}
      <path d={torso} fill={outfit} stroke={INK} strokeWidth="1.4" />
      <path d={isWizard ? "M60,58 L78,58 L90,146 L60,146 Z" : isRanger ? "M60,58 L78,58 L82,116 L60,116 Z" : "M60,56 L82,56 L80,112 L60,112 Z"}
        fill="rgba(0,0,0,0.16)" />

      {/* Equipped body armour over the outfit; tabard keeps the dye visible */}
      {body === "plate" && (
        <g>
          <path d="M40,58 L80,58 L78,104 L42,104 Z" fill={bodyTint.main} stroke={INK} strokeWidth="1.3" />
          <path d="M40,58 L60,58 L60,104 L42,104 Z" fill={bodyTint.light} opacity="0.55" />
          <path d="M52,58 h16 l2,58 h-20 Z" fill={outfit} stroke={trim} strokeWidth="1.6" />
          <path d="M42,72 h36 M43,90 h34" stroke={bodyTint.dark} strokeWidth="1.6" opacity="0.7" />
        </g>
      )}
      {body === "chain" && (
        <g>
          <path d="M40,58 L80,58 L78,104 L42,104 Z" fill={bodyTint.main} stroke={INK} strokeWidth="1.3" />
          {[66, 76, 86, 96].map((y) => (
            <path key={y} d={`M43,${y} q4,4 8,0 q4,4 8,0 q4,4 8,0 q4,4 8,0`} fill="none" stroke={bodyTint.dark} strokeWidth="1.4" />
          ))}
          <path d="M54,58 h12 l1,50 h-14 Z" fill={outfit} stroke={trim} strokeWidth="1.4" />
        </g>
      )}
      {body === "leather" && (
        <g>
          <path d="M40,58 L56,58 L54,106 L42,106 Z M80,58 L64,58 L66,106 L78,106 Z" fill={bodyTint.main} stroke={INK} strokeWidth="1.2" />
          <path d="M56,58 L60,72 L64,58" fill="none" stroke={trim} strokeWidth="2" />
          <circle cx="48" cy="74" r="1.8" fill={trim} /><circle cx="72" cy="74" r="1.8" fill={trim} />
          <circle cx="48" cy="90" r="1.8" fill={trim} /><circle cx="72" cy="90" r="1.8" fill={trim} />
        </g>
      )}
      {body === "robe" && (
        <g>
          <path d="M42,58 L78,58 L88,144 L32,144 Z" fill={bodyTint.main} opacity="0.92" stroke={INK} strokeWidth="1.2" />
          <path d="M60,58 L60,144" stroke={trim} strokeWidth="2.4" />
          <path d="M34,136 L86,136" stroke={trim} strokeWidth="3" />
        </g>
      )}

      {/* Class silhouette extras */}
      {!isWizard && !isRanger && (
        <g aria-hidden="true">
          <ellipse cx="37" cy="60" rx="11" ry="8" fill={body !== "none" ? bodyTint.main : outfitDark} stroke={trim} strokeWidth="1.8" />
          <ellipse cx="83" cy="60" rx="11" ry="8" fill={body !== "none" ? bodyTint.dark : shade(outfit, -0.38)} stroke={trim} strokeWidth="1.8" />
        </g>
      )}
      {isRanger && (
        <path d="M46,56 q14,-8 28,0 l-3,7 q-11,-5 -22,0 Z" fill={outfitDark} stroke={trim} strokeWidth="1.4" aria-hidden="true" />
      )}
      {isWizard && body === "none" && (
        <g fill={trim} opacity="0.85" aria-hidden="true">
          <path d="M44,96 l1.6,3.6 3.6,1.6 -3.6,1.6 -1.6,3.6 -1.6,-3.6 -3.6,-1.6 3.6,-1.6 Z" />
          <path d="M74,118 l1.3,3 3,1.3 -3,1.3 -1.3,3 -1.3,-3 -3,-1.3 3,-1.3 Z" />
          <circle cx="52" cy="128" r="1.7" /><circle cx="70" cy="86" r="1.5" />
        </g>
      )}

      {/* Arms: outfit sleeves, trim cuffs, skin/glove hands */}
      <path d="M40,62 C30,74 27,88 29,100 L39,102 C38,88 40,76 45,66 Z" fill={outfitDark} stroke={INK} />
      <path d="M80,62 C90,74 93,88 91,100 L81,102 C82,88 80,76 75,66 Z" fill={shade(outfit, -0.38)} stroke={INK} />
      <path d="M29,96 L39,98 M91,96 L81,98" stroke={trim} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="33" cy="104" r="5" fill={gloveTint ? gloveTint.main : skin} stroke={INK} />
      <circle cx="87" cy="104" r="5" fill={gloveTint ? gloveTint.dark : skin} stroke={INK} />

      {/* Origin sash + badge (class-derived, over armour and outfit) */}
      <path d="M45,62 L76,106" stroke={origin.sashDark} strokeWidth="11" strokeLinecap="round" />
      <path d="M45,62 L76,106" stroke={origin.sash} strokeWidth="8" strokeLinecap="round" />
      <path d="M45,62 L76,106" stroke={trim} strokeWidth="1.4" strokeDasharray="2.5 3.5" strokeLinecap="round" opacity="0.9" />
      <g transform="translate(77 108)">
        <circle r="8" fill={origin.sashDark} stroke={trim} strokeWidth="1.8" />
        <g transform="scale(0.62)">{glyphPaths(origin.badge, "#f5e6c8")}</g>
      </g>

      {/* Belt + trim buckle, collar, hem */}
      {!isWizard && (
        <g>
          <rect x="40" y="106" width="40" height="7" fill="#3a2a1a" stroke={INK} />
          <rect x="55" y="107" width="10" height="5" fill="none" stroke={trim} strokeWidth="2" />
        </g>
      )}
      <path d="M48,56 L60,68 L72,56 L72,51 L48,51 Z" fill={trim} stroke={INK} strokeWidth="0.8" />
      <path d={`M${isWizard ? 33 : 41},${hemY - 4} L${isWizard ? 87 : 79},${hemY - 4}`} stroke={trim} strokeWidth="3.4" strokeLinecap="round" />

      {/* Crest medallion on the chest, over the sash */}
      <g transform="translate(60 86)">
        <circle r="11.5" fill="rgba(20,14,8,0.88)" stroke={trim} strokeWidth="2.2" />
        <circle r="9" fill="none" stroke={origin.sash} strokeWidth="1" />
        <g transform="scale(0.78)">{glyphPaths(crest, trim)}</g>
      </g>
      {/* Cape clasp + chain in trim */}
      <path d="M46,54 q14,7 28,0" fill="none" stroke={trim} strokeWidth="1.6" strokeDasharray="2.4 2" />
      <circle cx="46" cy="54" r="3" fill={trim} stroke={INK} />
      <circle cx="74" cy="54" r="3" fill={trim} stroke={INK} />
      {eq.AMULET && (
        <g>
          <path d="M52,56 q8,10 16,0" fill="none" stroke={materialTintForItem(eq.AMULET).light} strokeWidth="1.6" />
          <path d="M60,63 l4,5 -4,6 -4,-6 Z" fill={materialTintForItem(eq.AMULET).main} stroke={trim} strokeWidth="1.2" />
        </g>
      )}

      {/* Neck + head */}
      <rect x="54" y="48" width="12" height="9" fill={shade(skin, -0.14)} />
      <circle cx="44.5" cy="40" r="3.4" fill={skin} stroke={INK} strokeWidth="0.8" />
      <circle cx="75.5" cy="40" r="3.4" fill={skin} stroke={INK} strokeWidth="0.8" />
      <ellipse cx="60" cy="39" rx="15.5" ry="17" fill={skin} stroke={INK} strokeWidth="1.2" />
      <ellipse cx="54" cy="33" rx="6" ry="8" fill="rgba(255,255,255,0.14)" />

      {/* Hair (front) — every style reads differently */}
      {hairStyle === "bald" && <ellipse cx="54" cy="29" rx="5" ry="3" fill="rgba(255,255,255,0.4)" transform="rotate(-18 54 29)" />}
      {hairStyle === "short" && (
        <path d="M44.5,38 C44,24 52,20 60,20 C68,20 76,24 75.5,38 C70,29 64,28 60,30 C52,27 47,30 44.5,38 Z" fill={hair} stroke={INK} strokeWidth="1" />
      )}
      {hairStyle === "long" && (
        <path d="M43,42 C41,24 50,19 60,19 C70,19 79,24 77,42 C74,30 68,27 60,28 C52,27 46,30 43,42 Z" fill={hair} stroke={INK} strokeWidth="1" />
      )}
      {hairStyle === "ponytail" && (
        <g>
          <path d="M44.5,38 C44,24 52,20 60,20 C68,20 76,24 75.5,38 C70,29 64,28 60,30 C52,27 47,30 44.5,38 Z" fill={hair} stroke={INK} strokeWidth="1" />
          <circle cx="46" cy="27" r="3.2" fill={trim} stroke={INK} strokeWidth="0.8" />
        </g>
      )}
      {hairStyle === "spiky" && (
        <path d="M44,40 L42,24 L50,30 L52,16 L59,27 L65,14 L68,27 L76,20 L75,32 L77,40 C70,30 64,29 60,31 C52,29 47,32 44,40 Z"
          fill={hair} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      )}

      {/* Face */}
      <path d="M49,38 q3,-2 6,0 M65,38 q3,-2 6,0" stroke={hairStyle === "bald" ? shade(skin, -0.45) : hair} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="52.5" cy="42" r="1.7" fill="#241a12" />
      <circle cx="67.5" cy="42" r="1.7" fill="#241a12" />
      <path d="M60,43 l-1.4,4 h2.8" fill="none" stroke={shade(skin, -0.35)} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M55,51 q5,3 10,0" fill="none" stroke="#7c4a3a" strokeWidth="1.7" strokeLinecap="round" />
      <ellipse cx="48" cy="48" rx="3" ry="1.8" fill="rgba(200,110,90,0.28)" />
      <ellipse cx="72" cy="48" rx="3" ry="1.8" fill="rgba(200,110,90,0.28)" />

      {/* Head gear over the hair — side locks/fringe still peek out below */}
      {head === "helmet" && (
        <g>
          <path d="M43,36 C43,22 51,17 60,17 C69,17 77,22 77,36 L43,36 Z" fill={headTint.main} stroke={INK} strokeWidth="1.3" />
          <path d="M43,36 C43,22 51,17 60,17 L60,36 Z" fill={headTint.light} opacity="0.6" />
          <rect x="42" y="34" width="36" height="5" rx="2" fill={headTint.dark} stroke={trim} strokeWidth="1.2" />
          <rect x="57.8" y="36" width="4.4" height="11" fill={headTint.dark} stroke={INK} strokeWidth="0.8" />
          <path d="M60,17 q2,-7 8,-8 q-1,6 -5,9 Z" fill={trim} stroke={INK} strokeWidth="0.8" />
        </g>
      )}
      {head === "hood" && (
        <g>
          <path d="M41,46 C39,26 48,16 60,16 C72,16 81,26 79,46 L73,46 C74,32 68,25 60,25 C52,25 46,32 47,46 Z"
            fill={shade(outfit, -0.18)} stroke={trim} strokeWidth="1.6" />
          <path d="M60,16 q3,-6 9,-6 q-2,6 -7,8 Z" fill={shade(outfit, -0.3)} stroke={INK} strokeWidth="0.8" />
        </g>
      )}
      {head === "wizardHat" && (
        <g>
          <ellipse cx="60" cy="30" rx="21" ry="4.6" fill={headTint.dark} stroke={INK} />
          <path d="M47,29 C50,16 56,8 66,3 C64,13 68,20 73,29 Z" fill={headTint.main} stroke={INK} strokeWidth="1.2" />
          <path d="M48,26 q12,4 24,0 l1,4 q-13,4 -26,0 Z" fill={trim} />
          <path d="M58,14 l1.2,2.8 2.8,1.2 -2.8,1.2 -1.2,2.8 -1.2,-2.8 -2.8,-1.2 2.8,-1.2 Z" fill={trim} />
        </g>
      )}
      {head === "hat" && (
        <g>
          <ellipse cx="60" cy="31" rx="22" ry="5" fill={headTint.main} stroke={INK} />
          <path d="M47,30 C47,20 52,16 60,16 C68,16 73,20 73,30 Z" fill={headTint.light} stroke={INK} />
          <path d="M47,27 q13,4 26,0 l0,4 q-13,4 -26,0 Z" fill={trim} />
        </g>
      )}
      {head === "crown" && (
        <g>
          <path d="M45,30 L43,17 L52,24 L60,14 L68,24 L77,17 L75,30 Z" fill="#e0b53c" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
          <rect x="45" y="29" width="30" height="4.4" rx="2" fill="#c9971c" stroke={INK} strokeWidth="0.8" />
          <circle cx="52" cy="27" r="2" fill="#d93b3b" /><circle cx="60" cy="26" r="2.3" fill="#3b9ad9" /><circle cx="68" cy="27" r="2" fill="#3fb56c" />
        </g>
      )}
      {head === "mask" && (
        <g>
          <path d="M45,38 q15,-7 30,0 q-1,9 -6,12 q-9,4 -18,0 q-5,-3 -6,-12 Z" fill={headTint.main} stroke={trim} strokeWidth="1.4" />
          <ellipse cx="52.5" cy="42" rx="3.4" ry="2.2" fill="#17110b" />
          <ellipse cx="67.5" cy="42" rx="3.4" ry="2.2" fill="#17110b" />
        </g>
      )}
      {head === "cap" && (
        <g>
          <path d="M44,34 C45,23 52,19 60,19 C68,19 75,23 76,34 Z" fill={headTint.main} stroke={INK} strokeWidth="1.2" />
          <path d="M42,34 q18,5 36,0 l0,4 q-18,5 -36,0 Z" fill={trim} stroke={INK} strokeWidth="0.8" />
        </g>
      )}
      {/* Hair peeking below any head gear */}
      {head !== "none" && hairStyle !== "bald" && (
        <g fill={hair} stroke={INK} strokeWidth="0.7" aria-hidden="true">
          {hairStyle === "long" ? (
            <>
              <path d="M43,40 q-2,26 2,44 l6,0 q-4,-22 -2,-42 Z" />
              <path d="M77,40 q2,26 -2,44 l-6,0 q4,-22 2,-42 Z" />
            </>
          ) : hairStyle === "spiky" ? (
            <path d="M46,36 l3,7 3,-6 4,6 4,-6 4,6 3,-6 3,7 2,-9 q-13,-5 -26,0 Z" />
          ) : (
            <>
              <path d="M43.5,36 q-1,12 2,20 l5,-1 q-3,-9 -2,-18 Z" />
              <path d="M76.5,36 q1,12 -2,20 l-5,-1 q3,-9 2,-18 Z" />
              {hairStyle === "ponytail" && <circle cx="45" cy="34" r="2.8" fill={trim} />}
            </>
          )}
        </g>
      )}

      {/* Shield on the off hand */}
      {shield === "kite" && (
        <g>
          <path d="M16,76 L42,76 L40,104 L29,120 L18,104 Z" fill={shieldTint.main} stroke={trim} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M16,76 L29,76 L29,120 L18,104 Z" fill={shieldTint.light} opacity="0.55" />
          <path d="M20,84 L38,84" stroke={outfit} strokeWidth="5" />
          <g transform="translate(29 96) scale(0.55)">{glyphPaths(crest, trim)}</g>
        </g>
      )}
      {shield === "round" && (
        <g>
          <circle cx="29" cy="96" r="17" fill={shieldTint.main} stroke={trim} strokeWidth="2.6" />
          <circle cx="29" cy="96" r="11.5" fill="none" stroke={outfit} strokeWidth="3.4" />
          <g transform="translate(29 96) scale(0.6)">{glyphPaths(crest, trim)}</g>
        </g>
      )}
      {shield === "tower" && (
        <g>
          <rect x="13" y="70" width="32" height="50" rx="4" fill={shieldTint.main} stroke={trim} strokeWidth="2.4" />
          <rect x="13" y="70" width="16" height="50" fill={shieldTint.light} opacity="0.5" />
          <path d="M17,84 h24" stroke={outfit} strokeWidth="5" />
          <g transform="translate(29 99) scale(0.62)">{glyphPaths(crest, trim)}</g>
        </g>
      )}

      {/* Weapon in the main hand */}
      {weapon === "bow" && (
        <g fill="none">
          <path d="M96,58 C108,76 108,104 96,124" stroke="#6d4c2f" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M96,58 L96,124" stroke="rgba(240,240,230,0.9)" strokeWidth="1.4" />
          <path d="M78,91 L104,91" stroke="#c9b18a" strokeWidth="2.4" />
          <path d="M104,91 l-7,-3.4 v6.8 Z" fill={weaponTint.light} stroke="none" />
          <path d="M78,91 l6,-4 M78,91 l6,4" stroke={origin.sash} strokeWidth="2.6" />
        </g>
      )}
      {weapon === "crossbow" && (
        <g>
          <path d="M82,72 q14,-10 28,0" fill="none" stroke="#6d4c2f" strokeWidth="4" strokeLinecap="round" />
          <path d="M82,72 L110,72" stroke="rgba(240,240,230,0.9)" strokeWidth="1.3" />
          <rect x="92" y="68" width="7" height="38" rx="3" fill="#5a4028" stroke={INK} />
          <path d="M95.5,62 v22" stroke="#c9b18a" strokeWidth="2.4" />
          <path d="M95.5,58 l-3.4,7 h6.8 Z" fill={weaponTint.light} />
        </g>
      )}
      {weapon === "staff" && (
        <g>
          <path d="M88,126 L96,44" stroke="#5a4028" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M88,126 L96,44" stroke="#7a5a38" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="97" cy="38" r="10" fill={trim} opacity="0.28" />
          <circle cx="97" cy="38" r="6.4"
            fill={/fire|cinder|ember/.test((eq.WEAPON ?? "").toLowerCase()) ? "#ff7043"
              : /water|ice|frost/.test((eq.WEAPON ?? "").toLowerCase()) ? "#4fc3e8"
              : /earth|sylvan|nature/.test((eq.WEAPON ?? "").toLowerCase()) ? "#66bb6a" : "#ba68c8"}
            stroke="#fff3d6" strokeWidth="1.6" />
          <path d="M91,46 q6,5 12,0" fill="none" stroke={trim} strokeWidth="2.4" />
        </g>
      )}
      {(weapon === "sword" || weapon === "dagger" || weapon === "scimitar") && (
        <g>
          {weapon === "scimitar" ? (
            <path d="M90,98 C96,78 104,62 112,52 C110,72 102,90 94,102 Z" fill={weaponTint.main} stroke={INK} strokeWidth="1.1" />
          ) : weapon === "dagger" ? (
            <path d="M89,100 L104,72 L109,76 L94,104 Z" fill={weaponTint.main} stroke={INK} strokeWidth="1.1" />
          ) : (
            <path d="M89,100 L103,54 L109,58 L95,104 Z" fill={weaponTint.main} stroke={INK} strokeWidth="1.1" />
          )}
          <path d={weapon === "dagger" ? "M91,98 L105,74" : "M92,98 L105,58"} stroke={weaponTint.light} strokeWidth="2" />
          <path d="M82,100 L96,110" stroke={trim} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M88,104 L83,114" stroke="#4a3220" strokeWidth="4.6" strokeLinecap="round" />
          <circle cx="82" cy="116" r="3.2" fill={trim} stroke={INK} strokeWidth="0.8" />
        </g>
      )}
      {weapon === "maul" && (
        <g>
          <path d="M86,116 L100,58" stroke="#5a4028" strokeWidth="4.6" strokeLinecap="round" />
          <rect x="88" y="38" width="24" height="19" rx="3" transform="rotate(14 100 47)" fill={weaponTint.main} stroke={INK} strokeWidth="1.3" />
          <path d="M92,42 l16,4 M91,50 l16,4" stroke={weaponTint.dark} strokeWidth="2.4" />
          <circle cx="100" cy="47" r="3" fill={trim} />
        </g>
      )}
      {weapon === "axe" && (
        <g>
          <path d="M86,116 L100,54" stroke="#5a4028" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M98,44 C112,46 116,58 112,72 C104,64 98,62 94,64 C96,56 96,50 98,44 Z" fill={weaponTint.main} stroke={INK} strokeWidth="1.2" />
          <path d="M110,50 C113,56 113,64 111,70" fill="none" stroke={weaponTint.light} strokeWidth="2.4" />
        </g>
      )}
      {weapon === "spear" && (
        <g>
          <path d="M86,124 L100,40" stroke="#6d4c2f" strokeWidth="4" strokeLinecap="round" />
          <path d="M100,24 L106,42 L94,42 Z" fill={weaponTint.main} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M97,44 q-6,8 -4,16 q5,-6 7,-12 Z" fill={origin.sash} stroke={INK} strokeWidth="0.8" />
        </g>
      )}
      {eq.RING && <circle cx="87" cy="108" r="2.4" fill="none" stroke={trim} strokeWidth="1.6" />}
    </svg>
  );
};
