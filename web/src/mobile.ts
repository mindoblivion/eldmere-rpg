// Mobile view + quality helpers (pure, unit-tested in tests/mobile-opt.ts).
// Android-first: landscape phone ~740x360, narrow portrait/split-screen
// 360px wide, DPR 2-3, 60-120Hz panels, notch/gesture-bar safe areas.

/** Minimum touch target (WCAG 2.5.8 / Material 48dp guidance floor: 44). */
export const TOUCH_MIN = 44;

/** Frame cap: the world tick is 600ms and canvas motion reads smooth at
 *  60fps; drawing at 120Hz on a high-refresh phone doubles GPU/battery
 *  cost for no visible gain. */
export const FRAME_CAP_MS = 1000 / 60;

/** True when enough time has passed to draw the next capped frame.
 *  A 1ms tolerance keeps a true 60Hz panel from skipping every other
 *  frame to 30fps through rAF timestamp jitter. */
export function shouldDrawFrame(lastDrawMs: number, nowMs: number): boolean {
  return nowMs - lastDrawMs >= FRAME_CAP_MS - 1;
}

export type VideoQualityLike = "low" | "medium" | "high" | "ultra";

/** Backing-store DPR for a quality tier. Default "high" caps at 2: a
 *  740x360 CSS canvas at DPR 3 is 2.4M pixels/frame vs 1.07M at DPR 2,
 *  for sharpness the isometric art cannot show. "ultra" opts into 2.5. */
export function dprForQuality(quality: VideoQualityLike, deviceDpr: number): number {
  const cap = quality === "low" ? 1 : quality === "medium" ? 1.5 : quality === "ultra" ? 2.5 : 2;
  const dpr = Number.isFinite(deviceDpr) && deviceDpr > 0 ? deviceDpr : 1;
  return Math.min(dpr, cap);
}

/** Dynamic-resolution step from measured frame time. Sustained slow
 *  frames (>22ms avg, i.e. under ~45fps) step the render scale down in
 *  0.15 increments to a 0.6 floor; comfortable frames (<12ms) recover
 *  toward 1. The dead band between prevents oscillation. */
export function adaptiveRenderScale(avgMs: number, scale: number): number {
  if (!Number.isFinite(avgMs) || avgMs <= 0) return scale;
  if (avgMs > 22) return Math.max(0.6, Math.round((scale - 0.15) * 100) / 100);
  if (avgMs < 12) return Math.min(1, Math.round((scale + 0.15) * 100) / 100);
  return scale;
}

/** Ember particles for the title screen, scaled to area so a 360px
 *  phone does not pay the desktop count; none under reduced motion. */
export function particleCount(width: number, height: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  const area = Math.max(0, width) * Math.max(0, height);
  return Math.max(14, Math.min(45, Math.round(area / 26000)));
}

/** WebView text zoom from the Android system font scale. Respect the
 *  player's accessibility setting, capped at 130% so the dense HUD
 *  still fits a 360px-tall landscape screen; never shrink below 100%. */
export function textZoomPercent(fontScale: number): number {
  if (!Number.isFinite(fontScale) || fontScale <= 0) return 100;
  return Math.round(Math.min(1.3, Math.max(1, fontScale)) * 100);
}

/** Layout breakpoints shared by HUD decisions (kept in one place so the
 *  360px and landscape-short cases cannot drift apart per component). */
export function layoutMode(vw: number, vh: number): { compact: boolean; short: boolean; tiny: boolean } {
  return { compact: vw < 560, short: vh < 520, tiny: vw < 420 };
}
