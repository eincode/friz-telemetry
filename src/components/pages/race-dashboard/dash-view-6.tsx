import { StyleSheet, View, type TextStyle, type ViewStyle } from "react-native";

import type { TyreCorner } from "@/app/RaceDashboard";
import {
  DASH,
  formatBoost,
  formatDiff,
  formatSuggestedGear,
  lapTime,
  readFlags,
  rpmColor,
  tankUnits,
  tracks,
  useMeasuredSize,
  type Track,
  formatGear,
} from "@/components/pages/race-dashboard/dash-shared";
import { BG, CAPTION_OVERHANG, INK, NotchCell, notchValueStyle } from "@/components/pages/race-dashboard/notch-cell";
import { ThemedText } from "@/components/themed-text";
import { alpha, BANDS, DataColor, Fonts, Palette, tyreBand } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { SessionMode, useOverlayStore } from "@/store/overlayStore";

/*
 * View 6 — a blocky wheel dash in four rows: eight status tiles across the
 * top, lap time | speed | split under them, a tall gear between two tyre
 * clusters (temps outside, suspension travel inside, filled in the temp
 * band's colour), and boost, fuel, RPM and fuel remaining along the bottom.
 * Outlined, notched-caption cells on pure black, as in Views 2 and 4.
 */

const DIM = "#6b707b";
/** Dim text on a filled cell. */
const DIM_ON_FILL = alpha("#000000", 0.4);
const ON_FILL = "#000000";

const EDGE = {
  green: "#3fcf5e",
  purple: "#c43ad6",
  orange: "#ef7d2a",
  red: "#e0354a",
  amber: "#c8861e",
  cyan: "#22d3ee",
} as const;
const FILL = { blue: "#3d63ff", fuel: Palette.online } as const;

/** Row gap. Captions poke ~9px above their cell, so rows need more than that. */
const GAP = 10;
/** Gap between the eight top tiles, which have no caption beside them. */
const TILE_GAP = 6;
/** Gap inside a tyre cluster. */
const CLUSTER_GAP = 8;
/** The inner cluster column starts this much lower than the outer one. */
const INNER_DROP = 14;

/** Row heights, in the reference's proportions. */
const ROWS = [22, 18, 40, 20];
/** Laptime | speed | split. */
const ROW2 = [37, 26, 37];
/** Left cluster | gear | right cluster. */
const ROW3 = [35, 30, 35];
/** Outer (tyre temp) | inner (suspension) column of a cluster. */
const CLUSTER = [55, 45];
/** Boost | fuel | RPM | remaining. */
const ROW4 = [15, 25, 25, 35];

const SESSION_LETTER: Record<SessionMode, string> = { race: "R", qualifying: "Q", practice: "P" };

/** GT7's per-wheel arrays run FL, FR, RL, RR. */
const CORNERS: TyreCorner[] = ["FL", "FR", "RL", "RR"];

const at = (x: Track, y: Track): ViewStyle => ({
  position: "absolute",
  left: x.at,
  top: y.at,
  width: x.len,
  height: y.len,
});

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView6() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const mode = useOverlayStore((s) => s.mode);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });
  const { size, onLayout } = useMeasuredSize();

  const lap = d.lapOf > 0 ? `${d.lap}/${d.lapOf}` : String(d.lap);
  const suggested = formatSuggestedGear(t);
  const gear = formatGear(d.gear);
  const boost = formatBoost(t, flags);
  const fuelLeft = tankUnits(d.fuel, t);
  const splitColor =
    d.lapDeltaMs == null || d.lapDeltaMs === 0 ? INK : d.lapDeltaMs < 0 ? DataColor.faster : DataColor.slower;

  /** A corner's tyre temp (outer) and suspension travel (inner), filled in its temp band. */
  const corner = (i: number, temp: ViewStyle, susp: ViewStyle) => {
    if (!t) {
      return (
        <>
          <NotchCell value={DASH} color={DIM} edge={DIM} valueStyle={styles.tyreValue} style={temp} />
          <NotchCell value={DASH} color={DIM} edge={DIM} valueStyle={styles.suspValue} style={susp} />
        </>
      );
    }
    const c = d.tyreTemps[CORNERS[i]];
    const fill = BANDS[tyreBand(c)].label;
    return (
      <>
        <NotchCell
          value={String(c)}
          color={ON_FILL}
          edge={fill}
          valueStyle={styles.tyreValue}
          style={[temp, { backgroundColor: fill }]}
        />
        <NotchCell
          value={String(Math.round(t.suspensionHeight[i] * 1000))}
          color={ON_FILL}
          edge={fill}
          valueStyle={styles.suspValue}
          style={[susp, { backgroundColor: fill }]}
        />
      </>
    );
  };

  const renderGrid = (w: number, h: number) => {
    const [y1, y2, y3, y4] = tracks(ROWS, h, GAP);
    const top = tracks([1, 1, 1, 1, 1, 1, 1, 1], w, TILE_GAP);
    const [lapX, speedX, splitX] = tracks(ROW2, w, GAP);
    const [leftX, gearX, rightX] = tracks(ROW3, w, GAP);
    const [lOuter, lInner] = tracks(CLUSTER, leftX.len, CLUSTER_GAP, leftX.at);
    const [rInner, rOuter] = tracks([...CLUSTER].reverse(), rightX.len, CLUSTER_GAP, rightX.at);
    const [outerTop, outerBottom] = tracks([1, 1], y3.len, CLUSTER_GAP, y3.at);
    const [innerTop, innerBottom] = tracks([1, 1], y3.len - INNER_DROP, CLUSTER_GAP, y3.at + INNER_DROP);
    const [boostX, fuelX, rpmX, remX] = tracks(ROW4, w, GAP);

    const tile = (i: number): ViewStyle[] => [at(top[i], y1), styles.tile];

    return (
      <>
        {/* Row 1 — status tiles */}
        <NotchCell
          label="Lap"
          value={lap}
          edge={EDGE.green}
          valueStyle={lap.length > 3 ? styles.tileValueLong : styles.tileValue}
          style={tile(0)}
        />
        <NotchCell
          label="Shift"
          value={suggested}
          color={suggested === DASH ? DIM_ON_FILL : ON_FILL}
          edge={FILL.blue}
          valueStyle={styles.tileValue}
          style={[...tile(1), { backgroundColor: FILL.blue }]}
        />
        <NotchCell
          label="Water"
          value={t ? String(Math.round(t.waterTemp)) : DASH}
          color={t ? INK : DIM}
          edge={EDGE.purple}
          valueStyle={styles.tileValue}
          style={tile(2)}
        />
        <NotchCell
          label="ASM"
          value={flags.asm ? "ON" : DASH}
          color={flags.asm ? Palette.waiting : DIM}
          edge={EDGE.orange}
          valueStyle={styles.tileValue}
          style={tile(3)}
        />
        <NotchCell
          label="TCS"
          value={flags.tcs ? "ON" : DASH}
          color={flags.tcs ? Palette.waiting : DIM}
          edge={EDGE.green}
          valueStyle={styles.tileValue}
          style={tile(4)}
        />
        <NotchCell
          label="Thr"
          value={String(d.throttle)}
          color={DataColor.throttle}
          valueStyle={styles.tileValue}
          style={tile(5)}
        />
        <NotchCell
          label="Ses"
          value={mode ? SESSION_LETTER[mode] : DASH}
          color={mode ? INK : DIM}
          edge={EDGE.red}
          valueStyle={styles.tileValue}
          style={tile(6)}
        />
        <NotchCell
          label="Pos"
          value={d.position ? String(d.position) : DASH}
          color={d.position ? INK : DIM}
          edge={EDGE.amber}
          valueStyle={styles.tileValue}
          style={tile(7)}
        />

        {/* Row 2 — lap time | speed | split */}
        <NotchCell label="Laptime" value={lapTime(d.currentLapMs)} valueStyle={styles.bold} style={at(lapX, y2)} />
        <NotchCell
          value={String(d.speed)}
          color={ON_FILL}
          valueStyle={styles.speedValue}
          style={[at(speedX, y2), { backgroundColor: INK }]}
        />
        <NotchCell
          label="Split"
          value={formatDiff(d.lapDeltaMs, 2)}
          color={splitColor}
          valueStyle={styles.bold}
          style={at(splitX, y2)}
        />

        {/* Row 3 — tyre clusters either side of the gear */}
        {corner(0, at(lOuter, outerTop), at(lInner, innerTop))}
        {corner(2, at(lOuter, outerBottom), at(lInner, innerBottom))}
        <NotchCell label="Gear" value={gear} size="lg" valueStyle={styles.bold} style={at(gearX, y3)} />
        {corner(1, at(rOuter, outerTop), at(rInner, innerTop))}
        {corner(3, at(rOuter, outerBottom), at(rInner, innerBottom))}

        {/* Row 4 — boost, fuel, RPM, remaining */}
        <NotchCell
          label="Boost"
          value={boost}
          color={boost === DASH ? DIM : INK}
          size="sm"
          valueStyle={styles.bold}
          style={at(boostX, y4)}
        />
        <NotchCell
          label="Fuel"
          value={fuelLeft != null ? fuelLeft.toFixed(1) : DASH}
          color={fuelLeft != null ? ON_FILL : DIM_ON_FILL}
          edge={FILL.fuel}
          valueStyle={styles.bottomValue}
          style={[at(fuelX, y4), { backgroundColor: FILL.fuel }]}
        />
        <NotchCell
          label="RPM"
          value={String(d.rpm)}
          color={rpmColor(d, flags, EDGE.cyan)}
          edge={EDGE.cyan}
          valueStyle={styles.bottomValue}
          style={at(rpmX, y4)}
        />
        <NotchCell label="Remaining" style={at(remX, y4)}>
          <View style={styles.remRow}>
            <ThemedText
              numberOfLines={1}
              style={[...notchValueStyle("md"), styles.remValue, styles.remTime, fuel.countdownMs == null && styles.dim]}
            >
              {fuel.countdownMs != null ? formatCountdown(fuel.countdownMs) : DASH}
            </ThemedText>
            <ThemedText
              numberOfLines={1}
              style={[...notchValueStyle("md"), styles.remValue, styles.remLaps, fuel.lapsLeft == null && styles.dim]}
            >
              {fuel.lapsLeft != null ? fuel.lapsLeft.toFixed(1) : DASH}
            </ThemedText>
          </View>
        </NotchCell>
      </>
    );
  };

  return (
    <View style={styles.root}>
      <View style={styles.grid} onLayout={onLayout}>
        {size ? renderGrid(size.w, size.h) : null}
      </View>
    </View>
  );
}

/*
 * Fixed sizes, checked against the widest value of each cell at the 750 × 350
 * stage: "105" / "100" in a top tile, "12/20" in the lap tile, "-:--.---" lap
 * time, "1:23:45" countdown.
 */
const BOLD: TextStyle = { fontFamily: Fonts.interBold };

const styles = StyleSheet.create({
  // The top tiles' captions poke above the grid, so leave room for them.
  root: { flex: 1, paddingTop: CAPTION_OVERHANG + 1, backgroundColor: BG },
  grid: { flex: 1, minHeight: 0 },
  bold: BOLD,
  dim: { color: DIM },

  tile: { paddingHorizontal: 3 },
  tileValue: { ...BOLD, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  tileValueLong: { ...BOLD, fontSize: 24, lineHeight: 28, letterSpacing: -0.5 },

  speedValue: { ...BOLD, fontSize: 46, lineHeight: 50, letterSpacing: -1 },

  tyreValue: { ...BOLD, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  suspValue: { ...BOLD, fontSize: 32, lineHeight: 36, letterSpacing: -0.5 },

  bottomValue: { ...BOLD, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  remRow: { alignSelf: "stretch", flexDirection: "row" },
  remValue: { ...BOLD, fontSize: 32, lineHeight: 36, letterSpacing: -0.5, color: INK },
  remTime: { flex: 3 },
  remLaps: { flex: 2 },
});
