/**
 * Friz Telemetry — "Calm Frosted-Glass Indigo" design tokens (see DESIGN.md,
 * which adapts the portal's portal-DESIGN.md to the app).
 *
 * The app is dark-only. `Palette` mirrors the DESIGN.md color roles
 * one-to-one. Use `Palette`, `Type`, `Radius`, `Space`, `Glass`, `Motion`.
 *
 * Rules worth repeating here:
 * - `Palette.primary` is for FILLS (primary button, selected indicator).
 *   Accent TEXT and ICONS use `Palette.primaryText`.
 * - Red (`destructive`) is for destructive actions, errors, brake and
 *   overheat only. Offline is grey with a hollow dot.
 * - Zero monospace: numbers use Inter with tabular-nums (`Type.readout*`).
 */

import "@/global.css";
import type { TextStyle, ViewStyle } from "react-native";

/* ------------------------------------------------------------------ */
/* Color roles (DESIGN.md → colors)                                    */
/* ------------------------------------------------------------------ */

const ROLES = {
  surface: "#0f1013",
  onSurface: "#f4f4f6",
  onSurfaceMuted: "#bec2cc",
  onSurfaceDim: "#9196a1",
  surfaceContainer: "#181a1f",
  onSurfaceContainer: "#f4f4f6",
  surfaceElevated: "#20232a",
  onSurfaceElevated: "#f4f4f6",
  primary: "#4f5ef0",
  primaryHover: "#4352e0",
  primaryPressed: "#3a48cc",
  onPrimary: "#ffffff",
  primaryText: "#8f9bff",
  primaryContainer: "#1b2048",
  onPrimaryContainer: "#f4f4f6",
  online: "#34d399",
  onOnline: "#052e1e",
  waiting: "#fbbf24",
  onWaiting: "#2b2004",
  offline: "#9ca3af",
  onOffline: "#111317",
  destructive: "#ff6b6b",
  destructiveFill: "#d93a3a",
  destructivePressed: "#bf3030",
  onDestructive: "#333333",
  /** Race-director penalty: a pastel red, softer than `destructive`, for a notice rather than an error. */
  penalty: "#ff9e9e",
  outline: "#323640",
  /** Control edges (inputs, checkboxes, switch tracks): ≥ 3:1 on glass. */
  outlineStrong: "#6b707b",
} as const;

export const Palette = {
  ...ROLES,

} as const;

export type PaletteColor = keyof typeof Palette;

/** `rgba()` of a `#RRGGBB` color — for translucent tints. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * Theme map for `ThemedText themeColor` / `ThemedView type` / `useTheme`.
 * Small, role-named; prefer `Palette` directly in styles.
 */
export const Colors = {
  white: ROLES.onSurface,
  text: ROLES.onSurface,
  textMuted: ROLES.onSurfaceMuted,
  textDim: ROLES.onSurfaceDim,
  accent: ROLES.primaryText,
  primary: ROLES.primary,
  error: ROLES.destructive,
  success: ROLES.online,
  warn: ROLES.waiting,
  background: ROLES.surface,
  panel: ROLES.surfaceContainer,
} as const;

export type ThemeColor = keyof typeof Colors;

/* ------------------------------------------------------------------ */
/* Typography (DESIGN.md → typography) — Montserrat + Inter only       */
/* ------------------------------------------------------------------ */

/** Font family names as registered in `src/app/_layout.tsx`. */
export const Fonts = {
  display: "Montserrat-SemiBold",
  inter: "Inter-Regular",
  interMedium: "Inter-Medium",
  interSemiBold: "Inter-SemiBold",
  interBold: "Inter-Bold",

} as const;

export const TABULAR: TextStyle["fontVariant"] = ["tabular-nums"];

const SCALE = {
  /* Montserrat — structural titles only */
  headlineLg: { fontFamily: Fonts.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  headlineMd: { fontFamily: Fonts.display, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  /* Inter — content & UI */
  titleMd: { fontFamily: Fonts.interSemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  bodyMd: { fontFamily: Fonts.interMedium, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  bodySm: { fontFamily: Fonts.inter, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  labelLg: { fontFamily: Fonts.interSemiBold, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  labelMd: { fontFamily: Fonts.interMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  labelSm: { fontFamily: Fonts.interMedium, fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
  /* Inter tabular — numeric readouts (app extension) */
  /** The single hero figure on a page (the gear). */
  readoutHero: { fontFamily: Fonts.interSemiBold, fontSize: 98, lineHeight: 102, letterSpacing: -2, fontVariant: TABULAR },
  readoutXl: { fontFamily: Fonts.interSemiBold, fontSize: 56, lineHeight: 60, letterSpacing: -1.5, fontVariant: TABULAR },
  readoutLg: { fontFamily: Fonts.interSemiBold, fontSize: 32, lineHeight: 36, letterSpacing: -0.6, fontVariant: TABULAR },
  readoutMd: { fontFamily: Fonts.interSemiBold, fontSize: 20, lineHeight: 24, letterSpacing: -0.3, fontVariant: TABULAR },
  readoutSm: { fontFamily: Fonts.interMedium, fontSize: 14, lineHeight: 18, letterSpacing: 0, fontVariant: TABULAR },
} as const satisfies Record<string, TextStyle>;

/**
 * The DESIGN.md type scale as React Native text styles. Weight is carried by
 * the font family (no `fontWeight`, which Android mis-resolves for custom
 * fonts).
 */
export const Type = SCALE;

export type TypeToken = keyof typeof Type;

/* ------------------------------------------------------------------ */
/* Spacing, shape, motion                                              */
/* ------------------------------------------------------------------ */

/** DESIGN.md → spacing (4 / 8 / 12 / 16 / 24 / 32 / 48). */
export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  page: 24,
} as const;

/** DESIGN.md → rounded. Everything rectangular is 6px; dots are full. */
export const Radius = {
  sm: 4,
  base: 6,
  full: 9999,
} as const;

/** DESIGN.md → motion, for reanimated `withTiming`. */
export const Motion = {
  stateChange: { duration: 120 },
  modalEnter: { duration: 200, bezier: [0.2, 0, 0, 1] as const },
  modalExit: { duration: 160, bezier: [0.3, 0, 1, 1] as const },
} as const;

/* ------------------------------------------------------------------ */
/* Elevation — frosted glass                                           */
/* ------------------------------------------------------------------ */

/**
 * Glass surface recipes. React Native has no cheap backdrop blur, so the
 * frost is a translucent tint over the `ScreenBackground` glows plus a light
 * border and a top highlight edge (see `GlassCard`).
 */
export const Glass = {
  /** Level-2 glass card. */
  card: {
    backgroundColor: "rgba(255,255,255,0.055)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.13)",
    borderRadius: Radius.base,
  },
  /** Active / selected glass card. */
  cardActive: {
    backgroundColor: "rgba(79,94,240,0.16)",
    borderColor: "rgba(143,155,255,0.45)",
  },
  /** Borderless tonal shift inside a card (never a nested bordered box). */
  tile: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: Radius.base,
  },
  /** Pressed overlay for glass controls. */
  pressed: "rgba(255,255,255,0.06)",
  /** Hairline divider inside cards. */
  divider: "rgba(255,255,255,0.07)",
  /** Top highlight edge. */
  highlight: "rgba(255,255,255,0.12)",
  /** Dimmed backdrop behind popups and sheets. */
  backdrop: "rgba(15,16,19,0.70)",
  /** Soft diffuse shadow for floating surfaces (popups, sheets). */
  shadow: {
    shadowColor: "#000",
    shadowOpacity: 0.55,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
} as const satisfies Record<string, ViewStyle | string>;

/* ------------------------------------------------------------------ */
/* Telemetry semantics (DESIGN.md → Telemetry data colours)            */
/* ------------------------------------------------------------------ */

/** Data-series colours. Same hue, same meaning as the UI state colours. */
export const DataColor = {
  throttle: ROLES.online,
  brake: ROLES.destructive,
  steering: ROLES.onSurfaceMuted,
  self: ROLES.primaryText,
  best: ROLES.primaryText,
  caution: ROLES.waiting,
  other: ROLES.onSurfaceDim,
  faster: ROLES.online,
  slower: ROLES.destructive,
  /** RPM bar: indigo below the shift window, amber inside it, red past redline. */
  rpm: ROLES.primary,
  rpmShift: ROLES.waiting,
  rpmRedline: ROLES.destructive,
  /** Radar: neutral when clear, amber as a car closes, red when alongside. */
  proximityWarn: ROLES.waiting,
  proximityDanger: ROLES.destructive,
} as const;

export type TyreBandName = "COLD" | "OPTIMAL" | "OVERHEAT";

export const BANDS = {
  COLD: {
    bg: alpha(ROLES.primaryText, 0.12),
    border: alpha(ROLES.primaryText, 0.35),
    label: ROLES.primaryText,
  },
  OPTIMAL: {
    bg: alpha(ROLES.online, 0.12),
    border: alpha(ROLES.online, 0.35),
    label: ROLES.online,
  },
  OVERHEAT: {
    bg: alpha(ROLES.destructive, 0.12),
    border: alpha(ROLES.destructive, 0.4),
    label: ROLES.destructive,
  },
} as const;

/** cold < 70°, optimal 70–95°, overheat > 95° */
export function tyreBand(temp: number): TyreBandName {
  if (temp < 70) return "COLD";
  if (temp <= 95) return "OPTIMAL";
  return "OVERHEAT";
}

export type DirectorLevel = "info" | "warning" | "penalty";

/**
 * Race-director popup per message level. `label` is the popup headline,
 * `code` the uppercase tag. `flash` levels pulse the border, tag and drain
 * bar (≤ 2 Hz, steady under reduce motion); info stays calm and neutral.
 */
export const DIRECTOR_STYLE: Record<
  DirectorLevel,
  { label: string; code: string; color: string; border: string; flash: boolean }
> = {
  info: {
    label: "Info",
    code: "INFO",
    color: ROLES.onSurfaceMuted,
    border: alpha(ROLES.onSurfaceMuted, 0.35),
    flash: false,
  },
  warning: {
    label: "Warning",
    code: "WARN",
    color: ROLES.waiting,
    border: alpha(ROLES.waiting, 0.45),
    flash: true,
  },
  penalty: {
    label: "Penalty",
    code: "PEN",
    color: ROLES.penalty,
    border: alpha(ROLES.penalty, 0.45),
    flash: true,
  },
};
