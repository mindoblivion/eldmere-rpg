// Landscape HUD geometry in one place (pure; guarded by tests/layout.ts).
//
// Hud.tsx and Dialogs.tsx read these numbers instead of keeping private
// copies, so the 16:9 / 20:9 phone matrix in tests/layout.ts fails when a
// real offset would push the objective banner, the enemy panel, the quest
// toast, the utility drawer or a dialog into each other, under the tab bar
// or outside the notch insets.
import { layoutMode } from "./mobile";

export type Insets = { top: number; right: number; bottom: number; left: number };

/** No notch, no gesture bar (desktop browser, plain Android). */
export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Landscape phone: notch / rounded corner on the leading edge + gesture bar. */
export const PHONE_INSETS: Insets = { top: 0, right: 0, bottom: 24, left: 44 };

/** Bottom edge of the phone toolbar (quick-action row + utility row) and of
 *  the single desktop row. The banner must start below it: at top 6 the
 *  banner covered the quick tabs and swallowed their taps. */
export function toolbarBottom(vw: number, vh: number): number {
  const { compact, short } = layoutMode(vw, vh);
  return compact || short ? 94 : 52;
}

/** Top edge of the objective banner. */
export function bannerTop(vw: number, vh: number): number {
  const { compact, short } = layoutMode(vw, vh);
  return compact ? 104 : short ? 98 : 62;
}

/** Banner height: the goal wraps to two rows on phones, one row on desktop. */
export function bannerHeight(vw: number, vh: number): number {
  const { compact, short } = layoutMode(vw, vh);
  return compact || short ? 52 : 30;
}

/** Width the banner may use: phone = full width minus the zoom column. */
export function bannerMaxWidth(vw: number, vh: number): number {
  const { compact } = layoutMode(vw, vh);
  return compact ? Math.max(0, vw - 148) : Math.round(vw * 0.58);
}

/** Enemy/target panel: two label rows, a health bar and padding. Larger text
 *  makes it taller, so the toast keeps its gap below the panel. */
export function targetPanelHeight(textMul: number): number {
  const mul = Number.isFinite(textMul) && textMul > 1 ? textMul : 1;
  return 46 + Math.round((mul - 1) * 30);
}

/** Quest-toast height: one compact line on phones, the full card on desktop. */
export function toastHeight(vw: number, vh: number): number {
  const { compact, short } = layoutMode(vw, vh);
  return compact || short ? 44 : 78;
}

/** Bottom offset of the right-aligned toast: clears the tab bar. */
export const TOAST_BOTTOM = 136;

/** Tab bar: its measured default height plus the gap to the screen edge. */
export const TABBAR_HEIGHT = 50;
export const TABBAR_EDGE = 10;
export const TABBAR_RESERVE = TABBAR_HEIGHT + TABBAR_EDGE;

export type HudStack = {
  toolbarBottom: number;
  bannerTop: number;
  bannerHeight: number;
  bannerBottom: number;
  targetTop: number;
  targetHeight: number;
  targetBottom: number;
  toastTop: number;
  toastBottom: number;
  tabbarTop: number;
  /** Pixels between the toast and the tab bar; negative means overlap. */
  spare: number;
};

/** The vertical card stack on the top of the screen, top to bottom:
 *  toolbar, objective banner, enemy panel, quest toast. */
export function hudStack(vw: number, vh: number, insets: Insets = NO_INSETS, textMul = 1): HudStack {
  const { compact } = layoutMode(vw, vh);
  const bTop = bannerTop(vw, vh);
  const bHeight = bannerHeight(vw, vh);
  const bBottom = bTop + bHeight;
  const gap = compact ? 12 : 6;
  const tHeight = targetPanelHeight(textMul);
  const tTop = bBottom + gap;
  const tBottom = tTop + tHeight;
  const toastTop = tBottom + 6;
  const toastBottom = toastTop + toastHeight(vw, vh);
  const tabbarTop = vh - insets.bottom - TABBAR_RESERVE;
  return {
    toolbarBottom: toolbarBottom(vw, vh),
    bannerTop: bTop, bannerHeight: bHeight, bannerBottom: bBottom,
    targetTop: tTop, targetHeight: tHeight, targetBottom: tBottom,
    toastTop, toastBottom, tabbarTop,
    spare: tabbarTop - toastBottom,
  };
}

/** Utility drawer (Options / Music / Emotes). It opens under the toolbar and
 *  used to cover the objective banner on phones, so on a phone it starts
 *  below the measured banner and scrolls instead of running under the tabs. */
export const UTILITY_PANEL_TOP = 126;
export const UTILITY_PANEL_WIDTH = 235;
export const UTILITY_PANEL_MIN_CONTENT = 120;

export function utilityPanelFrame(vw: number, vh: number, bannerBottomPx: number, insets: Insets = NO_INSETS) {
  const { compact, short } = layoutMode(vw, vh);
  const measured = Number.isFinite(bannerBottomPx) ? Math.round(bannerBottomPx) : 144;
  const top = compact || short ? Math.max(UTILITY_PANEL_TOP, measured + 6) : UTILITY_PANEL_TOP;
  const width = compact
    ? Math.max(0, Math.min(UTILITY_PANEL_WIDTH, vw - 150 - insets.left - insets.right))
    : UTILITY_PANEL_WIDTH;
  const bottomLimit = vh - insets.bottom - TABBAR_RESERVE;
  return { top, width, bottomLimit, maxHeight: Math.max(0, bottomLimit - top) };
}

/** Every dialog shares one frame (Dialogs.tsx). */
export const DIALOG_MAX_WIDTH = 380;
export const DIALOG_GUTTER = 16;
export const DIALOG_MAX_HEIGHT_SHARE = 0.88;

export function dialogWidthCss(): string {
  return `min(${DIALOG_MAX_WIDTH}px, calc(100dvw - ${DIALOG_GUTTER}px - env(safe-area-inset-left) - env(safe-area-inset-right)))`;
}

export function dialogMaxHeightCss(): string {
  return `min(${Math.round(DIALOG_MAX_HEIGHT_SHARE * 100)}dvh, calc(100dvh - ${DIALOG_GUTTER}px - env(safe-area-inset-top) - env(safe-area-inset-bottom)))`;
}

/** The dialog frame in pixels, for the layout matrix. */
export function dialogFrame(vw: number, vh: number, insets: Insets = NO_INSETS) {
  return {
    width: Math.max(0, Math.min(DIALOG_MAX_WIDTH, vw - insets.left - insets.right - DIALOG_GUTTER)),
    maxHeight: Math.max(0, Math.min(vh * DIALOG_MAX_HEIGHT_SHARE, vh - insets.top - insets.bottom - DIALOG_GUTTER)),
  };
}
