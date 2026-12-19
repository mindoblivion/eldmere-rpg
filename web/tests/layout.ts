// Landscape HUD matrix for issue #18: at 16:9 and 20:9, with and without
// notch insets, at 100-130% text, the toolbar, objective banner, enemy panel,
// quest toast, utility drawer and shared dialog frame must not collide or
// run off the screen. Geometry comes from src/hudLayout.ts, which Hud.tsx and
// Dialogs.tsx use, so these are the shipped numbers, not a copy.
import {
  NO_INSETS, PHONE_INSETS, hudStack, bannerMaxWidth, toolbarBottom,
  targetPanelHeight, utilityPanelFrame, dialogFrame, dialogWidthCss,
  dialogMaxHeightCss, TABBAR_RESERVE, TOAST_BOTTOM, DIALOG_MAX_WIDTH,
  UTILITY_PANEL_MIN_CONTENT, type Insets,
} from "../src/hudLayout";
import { TOUCH_MIN } from "../src/mobile";

let pass = 0, fail = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (ok) pass++; else fail++;
}

type Size = { w: number; h: number; label: string };

// The ratios issue #18 names, plus the Android-first 740x360 target from
// src/mobile.ts and the two portrait shapes the HUD also has to survive.
const LANDSCAPE: Size[] = [
  { w: 640, h: 360, label: "16:9 small phone" },
  { w: 960, h: 540, label: "16:9 phone" },
  { w: 1280, h: 720, label: "16:9 tablet" },
  { w: 740, h: 360, label: "20:9 android target" },
  { w: 800, h: 360, label: "20:9 phone" },
  { w: 900, h: 405, label: "20:9 tall phone" },
  { w: 1080, h: 486, label: "20:9 large phone" },
  { w: 844, h: 390, label: "19.5:9 iphone" },
  { w: 932, h: 430, label: "19.5:9 iphone max" },
];
const PORTRAIT: Size[] = [
  { w: 360, h: 640, label: "portrait small" },
  { w: 390, h: 844, label: "portrait phone" },
];
const TABLET: Size[] = [{ w: 1024, h: 768, label: "4:3 tablet" }];

const INSETS: [string, Insets][] = [["flat", NO_INSETS], ["notch", PHONE_INSETS]];
const TEXT_SCALES = [1, 1.15, 1.3];
// Hud.tsx passes the banner's measured bottom to the drawer; the model's own
// banner bottom stands in for it here.

for (const size of [...LANDSCAPE, ...PORTRAIT, ...TABLET]) {
  for (const [insetName, insets] of INSETS) {
    for (const textMul of TEXT_SCALES) {
      const tag = `${size.label} ${size.w}x${size.h} ${insetName} text ${Math.round(textMul * 100)}%`;
      const s = hudStack(size.w, size.h, insets, textMul);

      check(`${tag}: banner clears the toolbar`, s.bannerTop >= s.toolbarBottom,
        `banner y=${s.bannerTop}, toolbar ends ${s.toolbarBottom}`);
      check(`${tag}: enemy panel sits under the banner`, s.targetTop >= s.bannerBottom - 0.5,
        `panel y=${s.targetTop}, banner ends ${s.bannerBottom}`);
      check(`${tag}: toast sits under the enemy panel`, s.toastTop >= s.targetBottom - 0.5,
        `toast y=${s.toastTop}, panel ends ${s.targetBottom}`);
      check(`${tag}: toast clears the tab bar`, s.spare >= 0, `${Math.round(s.spare)}px spare`);
      check(`${tag}: toast stays on screen`, s.toastBottom <= size.h - insets.bottom,
        `toast ends ${s.toastBottom} of ${size.h}`);
      const bw = bannerMaxWidth(size.w, size.h);
      check(`${tag}: banner keeps a readable width`, bw >= TOUCH_MIN * 4 && bw <= size.w,
        `${bw}px of ${size.w}`);

      // Hud hands the drawer the banner's measured bottom, so the model does.
      const u = utilityPanelFrame(size.w, size.h, s.bannerBottom, insets);
      check(`${tag}: utility drawer opens below the banner`, u.top >= s.bannerBottom - 1,
        `drawer y=${u.top}, banner ends ${s.bannerBottom}`);
      check(`${tag}: utility drawer clears the tab bar`,
        u.top + u.maxHeight <= u.bottomLimit + 1, `bottom ${u.top + u.maxHeight} of ${u.bottomLimit}`);
      check(`${tag}: utility drawer keeps content visible`, u.maxHeight >= UTILITY_PANEL_MIN_CONTENT,
        `${Math.round(u.maxHeight)}px`);
      check(`${tag}: utility drawer keeps a usable width`, u.width >= 150 && u.width <= size.w,
        `${Math.round(u.width)}px`);

      const d = dialogFrame(size.w, size.h, insets);
      check(`${tag}: dialog fits the safe width`,
        d.width > 0 && d.width <= size.w - insets.left - insets.right,
        `${Math.round(d.width)}px of ${size.w - insets.left - insets.right}`);
      check(`${tag}: dialog fits the safe height`,
        d.maxHeight > 0 && d.maxHeight <= size.h - insets.top - insets.bottom,
        `${Math.round(d.maxHeight)}px of ${size.h - insets.top - insets.bottom}`);
      check(`${tag}: dialog stays readable`, d.width >= Math.min(280, size.w - insets.left - insets.right),
        `${Math.round(d.width)}px`);
    }
  }
}

// Decisions the matrix leans on, stated once.
check("phone toolbar reserves the quick-action row", toolbarBottom(800, 360) === 94 && toolbarBottom(1280, 720) === 52);
check("bigger text grows the enemy panel", targetPanelHeight(1.3) > targetPanelHeight(1) && targetPanelHeight(0.8) === targetPanelHeight(1));
check("toast bottom offset clears the tab bar", TOAST_BOTTOM >= TABBAR_RESERVE + TOUCH_MIN, `${TOAST_BOTTOM} >= ${TABBAR_RESERVE + TOUCH_MIN}`);
check("dialog keeps its 380px cap", DIALOG_MAX_WIDTH === 380);
check("dialog width css respects the viewport gutter", dialogWidthCss().includes("100dvw - 16px") && dialogWidthCss().includes("env(safe-area-inset-left)"));
check("dialog height css respects the viewport gutter", dialogMaxHeightCss().includes("88dvh") && dialogMaxHeightCss().includes("env(safe-area-inset-bottom)"));

// 20:9 is the tightest landscape shape. Hud pins text at 100% below 420px
// tall (noRoomForText), so 800x360 runs at 100%; the taller 20:9 phone has to
// survive 130% too.
const narrow = hudStack(800, 360, PHONE_INSETS, 1);
check("20:9 phone still leaves 20px of world", narrow.spare >= 20, `${Math.round(narrow.spare)}px`);
const tall = hudStack(900, 405, PHONE_INSETS, 1.3);
check("20:9 tall phone fits 130% text", tall.spare >= 20, `${Math.round(tall.spare)}px`);

console.log(fail === 0 ? `\nLayout matrix passed: ${pass} checks.` : `\n${fail} of ${pass + fail} layout checks failed.`);
process.exit(fail === 0 ? 0 : 1);
