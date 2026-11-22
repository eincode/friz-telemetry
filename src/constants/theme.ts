/**
 * Friz Telemetry — "GT7 Glass" design tokens (see DESIGN.md).
 *
 * The app is dark-only. `Palette` mirrors the DESIGN.md dark color roles
 * one-to-one; `Colors` keeps the older semantic names the screens were built
 * with, re-pointed at the new palette so nothing renders in the old look.
 * New code should prefer `Palette`, `Type`, `Radius`, `Space` and `Glass`.
 */

import "@/global.css";
import type { TextStyle, ViewStyle } from "react-native";

/* ------------------------------------------------------------------ */
/* Color roles (DESIGN.md → colors.dark)                               */
/* ------------------------------------------------------------------ */

export const Palette = {
  primary: "#A5CCE5",
  onPrimary: "#1B4459",
  primaryContainer: "#30576C",
  onPrimaryContainer: "#C5E8FF",
  secondary: "#45DFA4",
  onSecondary: "#004A32",
  secondaryContainer: "#00452E",
  onSecondaryContainer: "#3BD79D",
  tertiary: "#C890FF",
  onTertiary: "#400072",
  tertiaryContainer: "#BC80F8",
  onTertiaryContainer: "#2E0055",
  error: "#FB7373",
  onError: "#490008",
  errorContainer: "#881D24",
  onErrorContainer: "#FF9996",
  warning: "#F9BD22",
  onWarning: "#402D00",
  warningContainer: "#5C4300",
  onWarningContainer: "#FFDF9F",
  background: "#000F21",
  onBackground: "#D7E6FF",
  surface: "#000F21",
  surfaceDim: "#000F21",
  surfaceBright: "#002D53",
  surfaceContainerLowest: "#000000",
  surfaceContainerLow: "#00142A",
  surfaceContainer: "#001A34",
  surfaceContainerHigh: "#00203E",
  surfaceContainerHighest: "#002749",
  onSurface: "#D7E6FF",
  surfaceVariant: "#002749",
  onSurfaceVariant: "#8AADDC",
  outline: "#5477A4",
  outlineVariant: "#244A73",
  inverseSurface: "#F8F9FF",
  inverseOnSurface: "#46566C",
  inversePrimary: "#3D6479",
} as const;

export type PaletteColor = keyof typeof Palette;

/** `rgba()` of a `#RRGGBB` color — for the translucent glass tints. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * Legacy semantic names, re-pointed at the GT7 Glass palette. Kept so shared
 * code (and anything not yet migrated) still compiles and picks up the new
 * look; prefer `Palette` for new styles.
 */
export const Colors = {
  white: Palette.onSurface,
  primary: Palette.primary,
  error: Palette.error,
  background: Palette.background,
  panel: Palette.surfaceContainer,
  hairline: alpha(Palette.outlineVariant, 0.6),
  hairlineDim: alpha(Palette.outlineVariant, 0.35),
  divider: alpha(Palette.outlineVariant, 0.45),
  borderPressed: Palette.outline,
  text: Palette.onSurface,
  textBright: Palette.onSurface,
  textMuted: "#B4CBEA",
  textDim: Palette.onSurfaceVariant,
  textSecondary: Palette.onSurfaceVariant,
  textTertiary: "#6F92C0",
  textFaint: Palette.outline,
  textQuiet: "#46668F",
  accent: Palette.primary,
  accentDeep: "#86B4D3",
  accentFg: Palette.onPrimary,
  accentFaint: alpha(Palette.primary, 0.06),
  accentDim: alpha(Palette.primary, 0.12),
  accentSoft: alpha(Palette.primary, 0.18),
  signalDim: Palette.outlineVariant,
  controlBorder: Palette.outline,
  textInput: Palette.onSurface,
  textSoft: "#7A9DCB",
  textSubtle: "#355A85",
  errorBright: Palette.onErrorContainer,
  errorMuted: "#C9A3A8",
  errorFaint: alpha(Palette.error, 0.08),
  success: Palette.secondary,
  warn: Palette.warning,
} as const;

export type ThemeColor = keyof typeof Colors;

/* ------------------------------------------------------------------ */
/* Typography (DESIGN.md → typography)                                 */
/* ------------------------------------------------------------------ */

/** Font family names as registered in `src/app/_layout.tsx`. */
export const Fonts = {
  displayBold: "Montserrat-Bold",
  displaySemiBold: "Montserrat-SemiBold",
  displayMedium: "Montserrat-Medium",
  body: "InstrumentSans-Regular",
  bodyMedium: "InstrumentSans-Medium",
  bodySemiBold: "InstrumentSans-SemiBold",
  bodyBold: "InstrumentSans-Bold",
  mono: "RedHatMono-Regular",
  monoMedium: "RedHatMono-Medium",
  monoSemiBold: "RedHatMono-SemiBold",
  monoBold: "RedHatMono-Bold",
} as const;

const TABULAR: TextStyle["fontVariant"] = ["tabular-nums"];

/**
 * The DESIGN.md type scale as React Native text styles. Weight is carried by
 * the font family (no `fontWeight`, which Android mis-resolves for custom
 * fonts). Mono roles are tabular.
 */
export const Type = {
  displayLg: { fontFamily: Fonts.displayBold, fontSize: 48, lineHeight: 54, letterSpacing: -0.5 },
  displayLgMobile: { fontFamily: Fonts.displayBold, fontSize: 32, lineHeight: 38, letterSpacing: -0.25 },
  displayGear: { fontFamily: Fonts.displayBold, fontSize: 56, lineHeight: 60, letterSpacing: -1 },
  displayGearMobile: { fontFamily: Fonts.displayBold, fontSize: 32, lineHeight: 36, letterSpacing: -0.5 },
  headlineLg: { fontFamily: Fonts.displayBold, fontSize: 34, lineHeight: 40, letterSpacing: -0.25 },
  headlineLgMobile: { fontFamily: Fonts.displayBold, fontSize: 26, lineHeight: 32, letterSpacing: -0.25 },
  headlineMd: { fontFamily: Fonts.displaySemiBold, fontSize: 22, lineHeight: 28, letterSpacing: 0 },
  titleLg: { fontFamily: Fonts.displaySemiBold, fontSize: 18, lineHeight: 24, letterSpacing: 0 },
  titleMd: { fontFamily: Fonts.displaySemiBold, fontSize: 16, lineHeight: 22, letterSpacing: 0.1 },
  bodyLg: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodyMd: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 21, letterSpacing: 0.1 },
  labelLg: { fontFamily: Fonts.bodySemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0.2 },
  /** Compact uppercase telemetry header — pair with uppercase text. */
  labelSm: { fontFamily: Fonts.bodySemiBold, fontSize: 11, lineHeight: 16, letterSpacing: 0.8 },
  monoLg: { fontFamily: Fonts.monoSemiBold, fontSize: 24, lineHeight: 30, letterSpacing: -0.2, fontVariant: TABULAR },
  monoMd: { fontFamily: Fonts.monoMedium, fontSize: 16, lineHeight: 22, letterSpacing: 0, fontVariant: TABULAR },
  monoSm: { fontFamily: Fonts.monoMedium, fontSize: 13, lineHeight: 18, letterSpacing: 0.1, fontVariant: TABULAR },
} as const satisfies Record<string, TextStyle>;

export type TypeToken = keyof typeof Type;

/* ------------------------------------------------------------------ */
/* Spacing, shape, motion                                              */
/* ------------------------------------------------------------------ */

/** DESIGN.md → spacing. */
export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  section: 24,
  pageMargin: 20,
} as const;

/** Legacy spacing scale. */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** DESIGN.md → rounded. Outer cards lg/xl, nested tiles md, pills full. */
export const Radius = {
  sm: 8,
  base: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

/** DESIGN.md → motion, for reanimated `withTiming`. */
export const Motion = {
  stateChange: { duration: 120 },
  surfaceEnter: { duration: 240, bezier: [0.2, 0, 0, 1] as const },
  surfaceExit: { duration: 160, bezier: [0.3, 0, 1, 1] as const },
} as const;

/* ------------------------------------------------------------------ */
/* Elevation — frosted glass                                           */
/* ------------------------------------------------------------------ */

/**
 * Glass surface recipes. React Native has no backdrop blur here, so the frost
 * is a translucent tint over the `ScreenBackground` glows plus a ghost border
 * and a faint top highlight (see `GlassCard`).
 */
export const Glass = {
  /** Outer glass card: surface-container/65 + outline-variant/35 border. */
  card: {
    backgroundColor: alpha(Palette.surfaceContainer, 0.65),
    borderWidth: 1,
    borderColor: alpha(Palette.outlineVariant, 0.35),
    borderRadius: Radius.lg,
  },
  /** Nested tile inside a glass card: surface-container-high/55, no border. */
  tile: {
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.55),
    borderRadius: Radius.md,
  },
  /** Inner top highlight line color. */
  highlight: "rgba(255,255,255,0.06)",
  /** Soft ambient lift for floating pills and primary CTAs. */
  shadow: {
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
} as const satisfies Record<string, ViewStyle | string>;

/* ------------------------------------------------------------------ */
/* Telemetry semantics                                                 */
/* ------------------------------------------------------------------ */

const GHOST = alpha(Palette.outlineVariant, 0.35);

/**
 * Per-box accent hues for telemetry panels. Under GT7 Glass the border is the
 * shared ghost outline; only the label carries the semantic color.
 */
export const HUE = {
  position: { border: GHOST, label: Palette.warning },
  lap: { border: GHOST, label: Palette.tertiary },
  tyres: { border: GHOST, label: Palette.secondary },
  fuel: { border: GHOST, label: Palette.warning },
  drive: { border: GHOST, label: Palette.primary },
  times: { border: GHOST, label: Palette.primary },
  brake: { border: GHOST, label: Palette.error },
  throttle: { border: GHOST, label: Palette.secondary },
  steering: { border: GHOST, label: Palette.onSurfaceVariant },
} as const;

export type TyreBandName = "COLD" | "OPTIMAL" | "OVERHEAT";

export const BANDS = {
  COLD: {
    bg: alpha(Palette.primary, 0.14),
    border: alpha(Palette.primary, 0.3),
    label: Palette.primary,
  },
  OPTIMAL: {
    bg: alpha(Palette.secondary, 0.14),
    border: alpha(Palette.secondary, 0.3),
    label: Palette.secondary,
  },
  OVERHEAT: {
    bg: alpha(Palette.error, 0.16),
    border: alpha(Palette.error, 0.34),
    label: Palette.error,
  },
} as const;

/** blue < 70°, green 70–95°, red > 95° */
export function tyreBand(temp: number): TyreBandName {
  if (temp < 70) return "COLD";
  if (temp <= 95) return "OPTIMAL";
  return "OVERHEAT";
}

export type DirectorKind = "info" | "warning" | "penalty";

export const DIRECTOR_STYLE: Record<
  DirectorKind,
  { code: string; color: string; border: string; stripe: string }
> = {
  info: {
    code: "INFO",
    color: Palette.primary,
    border: alpha(Palette.primary, 0.3),
    stripe: Palette.primary,
  },
  warning: {
    code: "WARN",
    color: Palette.warning,
    border: alpha(Palette.warning, 0.3),
    stripe: Palette.warning,
  },
  penalty: {
    code: "PEN",
    color: Palette.error,
    border: alpha(Palette.error, 0.3),
    stripe: Palette.error,
  },
};
