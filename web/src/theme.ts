// Lantern Pine — Eldmere's menu/UI theme (Dec 20, 2026).
// Deep pine panels, sage borders, parchment text, lantern-amber accent.
// Hud.tsx and Dialogs.tsx inline styles use these values; import from here
// for new UI so the whole game stays on one palette.
export const THEME = {
  panel: "#16261f",
  panelDeep: "#0b1713",
  panelRaised: "#1e3328",
  border: "#3d5546",
  borderSage: "#7d9684",
  parchment: "#ece0c8",
  parchmentDim: "#cbbfa3",
  amber: "#e0a458",
  amberBright: "#eec27f",
  amberDeep: "#a8743a",
  teal: "#63c7b2",
  moss: "#8fbc6a",
} as const;

// Woven-cloth pattern layered over panel gradients: two faint diagonal
// weaves in sage and amber. Use as the first background layer, e.g.
// background: `${WOVEN_PATTERN}, linear-gradient(...)`.
export const WOVEN_PATTERN =
  "repeating-linear-gradient(45deg, rgba(125,150,132,0.05) 0 2px, transparent 2px 6px), " +
  "repeating-linear-gradient(-45deg, rgba(224,164,88,0.04) 0 2px, transparent 2px 6px)";

export const PANEL_BACKGROUND = `${WOVEN_PATTERN}, linear-gradient(180deg, ${THEME.panel} 0%, ${THEME.panelDeep} 100%)`;
export const CARD_BACKGROUND = `${WOVEN_PATTERN}, linear-gradient(180deg, ${THEME.panelRaised} 0%, ${THEME.panelDeep} 100%)`;

export const FONT_DISPLAY = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif";
export const FONT_BODY = "system-ui,Roboto,'Segoe UI',Tahoma,sans-serif";
export const RADIUS = { chip: 999, btn: 6, card: 8, panel: 12 } as const;
export const TYPE = { caption: 10, label: 11, body: 12.5, emphasis: 14, heading: 17, display: 24 } as const;
