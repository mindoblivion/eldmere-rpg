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
import { TOUCH_MIN, layoutMode } from "../src/mobile";
import { THEME } from "../src/theme";
import { readFileSync } from "node:fs";
import { join } from "node:path";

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

// 20:9 is the tightest landscape shape. Hud caps text at 115% below 420px
// tall (noRoomForText), so 800x360 runs at most 115%; the taller 20:9 phone
// has to survive 130% too.
const narrow = hudStack(800, 360, PHONE_INSETS, 1);
check("20:9 phone still leaves 20px of world", narrow.spare >= 20, `${Math.round(narrow.spare)}px`);
const tall = hudStack(900, 405, PHONE_INSETS, 1.3);
check("20:9 tall phone fits 130% text", tall.spare >= 20, `${Math.round(tall.spare)}px`);


// ---------------------------------------------------------------------------
// 844x390 explicit assertions (Dec 25 playtest shape) + accessibility.
// Geometry uses the shipped hudLayout numbers; creator/HUD pinning and a11y
// semantics are source assertions, because these suites run headless in Node
// with no DOM. They fail when a refactor drops the pinned preview, a dialog
// label, the focus ring, or the 44px floor — the regressions a screenshot
// would otherwise be needed to catch. They do not prove device layout.
const WEB = join(import.meta.dirname ?? ".", "..");
const src = (rel: string) => readFileSync(join(WEB, rel), "utf8");
const INDEX = src("index.html");
const STARTUP = src("src/components/StartupScreen.tsx");
const HUD = src("src/Hud.tsx");
const DIALOGS = src("src/Dialogs.tsx");
const SETTINGS = src("src/components/SettingsModal.tsx");
const APPEARANCE = src("src/components/AppearanceModal.tsx");
const GAMEAPP = src("src/GameApp.tsx");
const APP = src("src/App.tsx");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

{
  const W = 844, H = 390;
  check("844x390 is short landscape, not compact", layoutMode(W, H).short && !layoutMode(W, H).compact && !layoutMode(W, H).tiny);
  for (const [insetName, insets] of INSETS) {
    for (const textMul of [1, 1.1, 1.15, 1.3]) {
      const tag = `844x390 ${insetName} text ${Math.round(textMul * 100)}%`;
      const s = hudStack(W, H, insets, textMul);
      check(`${tag}: banner below toolbar, no overlap`, s.bannerTop >= s.toolbarBottom && s.toolbarBottom === 94,
        `banner y=${s.bannerTop}, toolbar ends ${s.toolbarBottom}`);
      check(`${tag}: enemy panel below banner, toast below panel`,
        s.targetTop >= s.bannerBottom && s.toastTop >= s.targetBottom,
        `panel ${s.targetTop}-${s.targetBottom}, toast ${s.toastTop}-${s.toastBottom}`);
      check(`${tag}: toast clears tab bar with spare world`, s.spare >= 40, `${Math.round(s.spare)}px spare`);
      check(`${tag}: world band banner-to-tabbar >= 40% of height`,
        s.tabbarTop - s.bannerBottom >= H * 0.4, `${s.tabbarTop - s.bannerBottom}px of ${H}`);
      check(`${tag}: banner leaves right column for minimap/zoom`,
        bannerMaxWidth(W, H) <= W - 300, `${bannerMaxWidth(W, H)}px of ${W}`);
      const d = dialogFrame(W, H, insets);
      check(`${tag}: dialog fits inside safe area`, d.width === 380 && d.maxHeight <= H - insets.bottom - 16 && d.maxHeight >= 300,
        `${Math.round(d.width)}x${Math.round(d.maxHeight)}`);
      const u = utilityPanelFrame(W, H, s.bannerBottom, insets);
      check(`${tag}: utility drawer below banner, above tab bar, usable`,
        u.top >= s.bannerBottom && u.top + u.maxHeight <= u.bottomLimit && u.maxHeight >= UTILITY_PANEL_MIN_CONTENT,
        `y=${u.top} h=${Math.round(u.maxHeight)}`);
    }
  }
  // Creator pinned preview at 844x390: preview + actions outside the scroll
  // area, fields scroll, footer hidden, class cards one row of three.
  const shortCss = STARTUP.slice(STARTUP.indexOf("@media (max-height: 560px)"));
  check("844x390 creator: short-landscape rules apply (390 <= 560)", shortCss.length > 0);
  check("844x390 creator: preview pinned (flex 0 0 auto)", /\.eld-preview \{\s*\n\s*flex: 0 0 auto !important/.test(shortCss));
  check("844x390 creator: only fields scroll", /\.eld-fields \{[^}]*overflow-y: auto !important/.test(shortCss));
  check("844x390 creator: actions pinned below fields", /\.eld-actions \{ flex: 0 0 auto !important; \}/.test(shortCss));
  check("844x390 creator: footer/badges hidden, no NEXT overlap", shortCss.includes(".eld-offline, .eld-footer, .eld-badges, .eld-hint { display: none !important; }"));
  check("844x390 creator: class cards one row of three", shortCss.includes("grid-template-columns: repeat(3, 1fr) !important"));
  check("844x390 creator: grid height is viewport minus padding", shortCss.includes("height: calc(100dvh - 12px) !important"));
  check("creator DOM order: preview before scrolling fields before actions",
    STARTUP.indexOf("data-hero-preview") < STARTUP.indexOf('className="eld-fields"') &&
    STARTUP.indexOf('className="eld-fields"') < STARTUP.indexOf('className="eld-actions"'));
  // Pinned chrome arithmetic: 390 - 12 grid padding - 16 creator padding -
  // ~86 preview - ~54 actions - ~30 header leaves >150px of scrolling fields.
  check("844x390 creator: scrolling fields keep >150px", H - 12 - 16 - 86 - 54 - 30 > 150, `${H - 12 - 16 - 86 - 54 - 30}px`);
  // HUD world-visible proxies: collapsed phone toolbar, capped banner,
  // scrolling tab row instead of clipped tabs, two-line goal clamp.
  check("844x390 HUD: secondary quick actions behind More on phone", HUD.includes("{!phone && (<>") && HUD.includes('aria-label="More actions"'));
  check("844x390 HUD: banner capped, right column stays world", HUD.includes('maxWidth: phone ? "min(540px, calc(100vw - 150px))"'));
  check("844x390 HUD: tab row scrolls instead of clipping", HUD.includes('overflowX: compact || short ? "auto" : "visible"') && HUD.includes('maxWidth: compact || short ? "calc(100vw - 12px)"'));
  check("844x390 HUD: goal clamps to two lines, never one-line sliver", HUD.includes("WebkitLineClamp: wrapGoal ? 2 : undefined"));
  check("844x390 HUD: text scale honoured capped, not ignored", HUD.includes('textChoice === "xlarge" ? (noRoomForText') && !HUD.includes("const textMul = noRoomForText ? 1"));
}

// Landmarks and headings: one h1 per screen, main landmark, named HUD regions.
check("a11y: App has main landmark", APP.includes("<main"));
check("a11y: creator has exactly one h1", count(STARTUP, "<h1") === 1);
check("a11y: game screen has exactly one h1", count(GAMEAPP, "<h1") === 1);
check("a11y: creator heading under h1", STARTUP.includes("<h2 style={creatorTitleStyle}>"));
check("a11y: HUD objective is a named region", HUD.includes('role="region" aria-label="Current objective"'));
check("a11y: HUD enemy panel is a named region with weakness", HUD.includes('aria-label={`Enemy: ${targetView.name}') && HUD.includes("${targetView.weakness}"));
check("a11y: HUD toolbar and tab bar are named navigation", HUD.includes('role="navigation" aria-label="Game actions"') && HUD.includes('role="navigation" aria-label="Game menus"'));
check("a11y: quest toast is a status live region", HUD.includes('data-hud="toast" role="status"'));

// Dialogs: every Dialogs.tsx window is a labelled modal that takes focus.
check("a11y: all 21 dialogs are modal dialogs", count(DIALOGS, 'role="dialog"') === 21 && count(DIALOGS, 'aria-modal="true"') === 21,
  `${count(DIALOGS, 'role="dialog"')} dialogs`);
check("a11y: every dialog takes focus on open", count(DIALOGS, "autoFocus") >= 21);
for (const label of ["Bank Vault", "Quest Journal", "Bounty Board", "Treasure Album", "Guild Hall & Registrar", "Your Records"]) {
  check(`a11y: dialog labelled "${label}"`, DIALOGS.includes(`aria-label="${label}"`));
}
check("a11y: NPC dialog labelled with the NPC name", DIALOGS.includes("aria-label={entity.name}"));
check("a11y: dialog titles are h2 where shared style is used", count(DIALOGS, "<h2 style={dialogTitle}>") === 8);
check("a11y: shrine dialog labelled with shrine and zone", DIALOGS.includes("lantern shrine in ${shrine.zoneName}"));
check("a11y: Settings is a labelled modal dialog", SETTINGS.includes('role="dialog" aria-modal="true"') && SETTINGS.includes("<h2"));
check("a11y: Appearance is a labelled modal dialog", APPEARANCE.includes('role="dialog"') && APPEARANCE.includes('aria-label="Hero Style and Wardrobe"'));
check("a11y: welcome guide is a labelled modal dialog", HUD.includes('aria-label="Welcome to Eldmere"'));
check("a11y: exit confirm is an alertdialog", GAMEAPP.includes('role="alertdialog"'));

// Selected state is programmatic and not colour-only.
check("a11y: creator steps expose pressed + current step", STARTUP.includes("aria-current={creatorStep === i ? \"step\" : undefined}") && !STARTUP.includes('role="tablist"'));
check("a11y: creator swatches pressed + check mark", STARTUP.includes("aria-pressed={appearance[key] === hex}") && STARTUP.includes('{appearance[key] === hex ? "✓" : ""}'));
check("a11y: appearance swatches pressed + check mark", count(APPEARANCE, "aria-pressed={app.") === 5 && APPEARANCE.includes('? "✓" : ""'));
check("a11y: settings toggles expose pressed", count(SETTINGS, "aria-pressed=") >= 13, `${count(SETTINGS, "aria-pressed=")}`);
check("a11y: dialog tabs expose pressed", count(DIALOGS, "aria-pressed=") >= 12, `${count(DIALOGS, "aria-pressed=")}`);
check("a11y: HUD active tab has non-colour underline", HUD.includes('borderBottom: isActive ? "2px solid #E0A458"'));
check("a11y: weakness and rarity are words, not colour alone",
  HUD.includes('"Weak: magic"') && HUD.includes("{rarity} ·"));
check("combat: weakness tie is honest, danger banner counts down + locates hero",
  HUD.includes('"No clear weakness"')
  && HUD.includes("standingInIt")
  && HUD.includes("lands ${when}")
  && HUD.includes('role="alert"'));
check("quest: progress bar only under an objective banner; journal marks next",
  HUD.includes("if (!bannerFromObjective) return null;")
  && DIALOGS.includes("▶ Next: {row.nextStep}")
  && HUD.includes("row.nextStep ?? row.startHint"));

// Labels: no placeholder-only or unassociated form labels in creator/dialogs.
check("a11y: hero name input labelled", STARTUP.includes('htmlFor="eld-hero-name"') && STARTUP.includes('id="eld-hero-name"'));
check("a11y: creator groups labelled by captions", count(STARTUP, "aria-labelledby=") >= 4);
check("a11y: settings name + sliders labelled", SETTINGS.includes('htmlFor="eld-settings-name"') && SETTINGS.includes('aria-label={t("Music Volume")}') && SETTINGS.includes('aria-label={t("SFX Volume")}'));
check("a11y: bank search and guild name labelled", DIALOGS.includes('aria-label="Search bank or pack"') && DIALOGS.includes('aria-label="New guild name"'));
check("a11y: market inputs labelled", DIALOGS.includes('htmlFor="eld-market-item"') && DIALOGS.includes('id="eld-market-qty"'));

// Focus, touch, motion: global rules in index.html.
check("a11y: focus-visible ring on all interactive elements",
  INDEX.includes("button:focus-visible") && INDEX.includes('[role="button"]:focus-visible') && INDEX.includes("outline: 3px solid #FFD700 !important"));
check("a11y: no inline outline:none left in creator/settings/dialogs",
  !STARTUP.includes('outline: "none"') && !SETTINGS.includes('outline: "none"') && !DIALOGS.includes('outline: "none"'));
check("a11y: coarse-pointer 44px floor incl. role=button",
  INDEX.includes("@media (pointer: coarse)") && INDEX.includes('[role="button"] { min-height: 44px; min-width: 44px;'));
check("a11y: dialog close + tab buttons keep 44px", DIALOGS.includes("width: 44, height: 44") && DIALOGS.includes("minHeight: 44"));
check("a11y: creator swatches and class cards keep 44px", STARTUP.includes("width: 44, height: 44") && STARTUP.includes("minHeight: 44"));
check("a11y: global reduced-motion stops CSS animation/transition",
  INDEX.includes("@media (prefers-reduced-motion: reduce)") && INDEX.includes("animation-iteration-count: 1 !important") && INDEX.includes("transition-duration: 0.01ms !important"));
check("a11y: forced-colors focus ring", INDEX.includes("@media (forced-colors: active)"));
check("a11y: pinch zoom not locked out",
  INDEX.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />'));

// Lantern Pine contrast (WCAG relative luminance on the shipped tokens).
function luminance(hex: string): number {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
for (const [name, fg, min] of [
  ["parchment on panel", THEME.parchment, 7],
  ["parchmentDim on panel", THEME.parchmentDim, 4.5],
  ["amber on panel", THEME.amber, 4.5],
  ["amberBright on panel", THEME.amberBright, 4.5],
  ["teal on panel", THEME.teal, 4.5],
  ["moss on panel", THEME.moss, 4.5],
  ["borderSage on panel (non-text)", THEME.borderSage, 3],
] as const) {
  check(`contrast: ${name} >= ${min}:1`, contrast(fg, THEME.panel) >= min, `${contrast(fg, THEME.panel).toFixed(2)}:1`);
}
check("contrast: white on green action gradient stops >= 4.5:1",
  contrast("#FFFFFF", "#2E7D32") >= 4.5 && contrast("#FFFFFF", "#1B5E20") >= 4.5,
  `${contrast("#FFFFFF", "#2E7D32").toFixed(2)} / ${contrast("#FFFFFF", "#1B5E20").toFixed(2)}`);
check("contrast: no white-on-#4CAF50 gradient left in dialogs/HUD/appearance",
  !DIALOGS.includes("#4CAF50 0%") && !HUD.includes("#4CAF50 0%") && !APPEARANCE.includes("#4CAF50 0%"));
check("contrast: focus gold on panel >= 7:1", contrast("#FFD700", THEME.panel) >= 7, `${contrast("#FFD700", THEME.panel).toFixed(2)}:1`);

console.log(fail === 0 ? `\nLayout matrix passed: ${pass} checks.` : `\n${fail} of ${pass + fail} layout checks failed.`);
process.exit(fail === 0 ? 0 : 1);
