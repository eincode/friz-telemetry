import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import Svg, { Path } from "react-native-svg";

import { DataColor, Palette } from "@/constants/theme";
import type { SessionMode } from "@/store/overlayStore";
import { formatLapTime } from "@/utils/formatLapTime";
import { GT7Telemetry } from "@/utils/telemetry.ts/types";

/*
 * Pieces shared by the wheel-style dashboard views (Views 2–9).
 */

export const DASH = "–";

// GT7 packs these status bits into the two bytes at 0x8E (parsed as flags1/flags2).
const FLAG1_HAS_TURBO = 1 << 4;
const FLAG1_REV_LIMIT = 1 << 5;
const FLAG1_LIGHTS = 1 << 7;
const FLAG2_HIGH_BEAM = 1 << 0;
const FLAG2_LOW_BEAM = 1 << 1;
const FLAG2_ASM = 1 << 2;
const FLAG2_TCS = 1 << 3;

export interface CarFlags {
  hasTurbo: boolean;
  /** The rev-limiter warning is flashing. */
  revLimit: boolean;
  lightsOn: boolean;
  highBeam: boolean;
  /** Stability management is cutting in right now. */
  asm: boolean;
  /** Traction control is cutting in right now. */
  tcs: boolean;
}

export function readFlags(t: GT7Telemetry | null): CarFlags {
  const f1 = t?.flags1 ?? 0;
  const f2 = t?.flags2 ?? 0;
  return {
    hasTurbo: (f1 & FLAG1_HAS_TURBO) !== 0,
    revLimit: (f1 & FLAG1_REV_LIMIT) !== 0,
    lightsOn: (f1 & FLAG1_LIGHTS) !== 0 || (f2 & (FLAG2_HIGH_BEAM | FLAG2_LOW_BEAM)) !== 0,
    highBeam: (f2 & FLAG2_HIGH_BEAM) !== 0,
    asm: (f2 & FLAG2_ASM) !== 0,
    tcs: (f2 & FLAG2_TCS) !== 0,
  };
}

/** Gauge boost in bar (GT7 reports absolute pressure), or a dash without a turbo. */
export function formatBoost(t: GT7Telemetry | null, flags: CarFlags): string {
  return t && flags.hasTurbo ? (t.boost - 1).toFixed(2) : DASH;
}

/** GT7 sends 15 in the suggested-gear nibble when it has no suggestion. */
const NO_SUGGESTED_GEAR = 15;

/** GT7's suggested gear for the next corner, or a dash when it has none. */
export function formatSuggestedGear(t: GT7Telemetry | null): string {
  return t && t.suggestedGear !== NO_SUGGESTED_GEAR && t.suggestedGear > 0 ? String(t.suggestedGear) : DASH;
}

/** Fuel in the tank's own units (litres for most cars) from a % of the tank. */
export function tankUnits(pct: number | null, t: GT7Telemetry | null): number | null {
  const capacity = t?.fuelCapacity ?? 0;
  return pct != null && capacity > 0 ? (pct / 100) * capacity : null;
}

/** ±S.sss (or fewer decimals) vs the best lap. */
export function formatDiff(ms: number | null, decimals = 3): string {
  if (ms == null) return `-.${"-".repeat(decimals)}`;
  const sign = ms < 0 ? "−" : ms > 0 ? "+" : "";
  return `${sign}${(Math.abs(ms) / 1000).toFixed(decimals)}`;
}

/** Colour for a lap delta: faster / slower by its sign, `base` when level or unknown. */
export function deltaColor(ms: number | null, base: string): string {
  return ms == null || ms === 0 ? base : ms < 0 ? DataColor.faster : DataColor.slower;
}

/** This lap's projected time: the best lap plus the running delta to it, or null without both. */
export function predictedLapMs(refLapMs: number | null, lapDeltaMs: number | null): number | null {
  return refLapMs && lapDeltaMs != null ? refLapMs + lapDeltaMs : null;
}

/** Oil pressure in bar to 1 decimal, or a dash without telemetry. */
export function formatOilPressure(t: GT7Telemetry | null): string {
  return t ? t.oilPressure.toFixed(1) : DASH;
}

/**
 * Range a tyre-temp gauge spans, in °C. `tyreBand` only defines the inner
 * edges (70° and 95°), so this brackets them: cold at about a third, overheat
 * from about two thirds up.
 */
export const TYRE_GAUGE = { min: 40, max: 120 } as const;

/** How full a tyre-temp gauge is for `temp`, 0–1, clamped to {@link TYRE_GAUGE}. */
export function tyreGaugeFraction(temp: number): number {
  const f = (temp - TYRE_GAUGE.min) / (TYRE_GAUGE.max - TYRE_GAUGE.min);
  return f <= 0 ? 0 : f >= 1 ? 1 : f;
}

/** Headlamp colour: blue on high beam, green on low, `dim` when off. */
export function headlampColor(flags: CarFlags, dim: string): string {
  return !flags.lightsOn ? dim : flags.highBeam ? "#3b82f6" : Palette.online;
}

/** A `#RRGGBB` colour scaled towards black by `k` (1 keeps it, 0 is black). */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(v * k).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/**
 * Colour for an RPM readout: `base` below the shift window, amber inside it,
 * red past the redline or while the rev limiter is flashing.
 */
export function rpmColor(
  { rpm, minAlertRpm, maxAlertRpm }: { rpm: number; minAlertRpm: number; maxAlertRpm: number },
  flags: CarFlags,
  base: string,
): string {
  if (flags.revLimit || (maxAlertRpm > 0 && rpm > maxAlertRpm)) return DataColor.rpmRedline;
  if (minAlertRpm > 0 && rpm >= minAlertRpm) return DataColor.rpmShift;
  return base;
}

/** Start offset and length of one row or column of a measured grid. */
export interface Track {
  at: number;
  len: number;
}

/** Splits `total` into tracks in proportion to `weights`, `gap` apart, starting at `from`. */
export function tracks(weights: number[], total: number, gap: number, from = 0): Track[] {
  const free = total - gap * (weights.length - 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  let at = from;
  return weights.map((w) => {
    const len = (free * w) / sum;
    const track = { at, len };
    at += len + gap;
    return track;
  });
}

/**
 * The measured size of a container, for laying cells out absolutely so edges
 * line up exactly across rows (flex rows with different numbers of gaps drift
 * apart by a few pixels). Null until the first layout.
 */
export function useMeasuredSize() {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  };
  return { size, onLayout };
}

/** Session name for a server session's mode. */
export const SESSION_NAME: Record<SessionMode, string> = { race: "RACE", qualifying: "QUALI", practice: "PRACTICE" };

/** "lap/of", or just the lap when the race has no lap count. */
export function formatLapCount(lap: number, lapOf: number): string {
  return lapOf > 0 ? `${lap}/${lapOf}` : String(lap);
}

/** Suspension travel of wheel `i` (FL, FR, RL, RR) in whole mm, or a dash without telemetry. */
export function suspensionMm(t: GT7Telemetry | null, i: number): string {
  return t ? String(Math.round(t.suspensionHeight[i] * 1000)) : DASH;
}

/** A lap time, or a placeholder for GT7's 0 / null "no time set". */
export function lapTime(ms: number | null): string {
  return ms ? formatLapTime(ms) : "-:--.---";
}

/** Headlamp: beams on the left, horizontal for high beam, dipped for low. */
export function LightsIcon({ high, color, size = 40 }: { high: boolean; color: string; size?: number }) {
  const beams = high ? "M2 7h8M2 12h8M2 17h8" : "M3 6l7 2M3 11l7 2M3 16l7 2";
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M14 4c7 0 7 16 0 16z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d={beams} stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** GT7 reports reverse as 0 and neutral as 15 in the current-gear nibble. */
export function formatGear(gear: number): string {
  if (gear === 15) return "N";
  return gear < 1 ? "R" : String(gear);
}
