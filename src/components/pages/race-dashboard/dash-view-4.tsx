import { useState } from "react";
import { LayoutChangeEvent, StyleSheet, View, type ViewStyle } from "react-native";

import { DASH, formatGear, formatBoost, formatDiff, lapTime, readFlags } from "@/components/pages/race-dashboard/dash-shared";
import { BG, CAPTION_OVERHANG, INK, NotchCell, notchValueStyle } from "@/components/pages/race-dashboard/notch-cell";
import { RevScaleBar } from "@/components/pages/race-dashboard/rev-scale-bar";
import { ThemedText } from "@/components/themed-text";
import { DataColor, Palette } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { formatLapTime } from "@/utils/formatLapTime";

/*
 * View 4 — a compact 4 × 4 wheel dash under a numbered rev bar: temps, lap
 * and position on the left, split time over a tall gear in the middle, speed,
 * driver aids and fuel on the right, best lap and fuel remaining along the
 * bottom. Same outlined, notched-caption cells as View 2.
 */

const DIM = "#6b707b";
/** Grid gap. Captions poke ~9px above their cell, so rows need more than that. */
const GAP = 10;
/** Gap between cells inside the driver-aid group. */
const AID_GAP = 6;
const AID = { tcs: "#b5d65a", asm: "#3fc8e0", boost: "#e8a04a" } as const;

/** Column widths, in the reference's proportions; rows are equal. */
const COLS = [135, 136, 292, 292];
const ROWS = [1, 1, 1, 1];

/** Start offset and length of each track, sharing `total` after the gaps. */
function tracks(weights: number[], total: number) {
  const free = total - GAP * (weights.length - 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  let at = 0;
  return weights.map((w) => {
    const len = (free * w) / sum;
    const track = { at, len };
    at += len + GAP;
    return track;
  });
}

/**
 * The grid is laid out from its measured size, so cells that span columns or
 * rows line up exactly with the ones that don't — flex rows with different
 * numbers of gaps drift apart by a few pixels.
 */
function useGrid() {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  };
  const cols = size ? tracks(COLS, size.w) : [];
  const rows = size ? tracks(ROWS, size.h) : [];
  const cell = (c: number, r: number, cs = 1, rs = 1): ViewStyle => ({
    position: "absolute",
    left: cols[c].at,
    top: rows[r].at,
    width: cols[c + cs - 1].at + cols[c + cs - 1].len - cols[c].at,
    height: rows[r + rs - 1].at + rows[r + rs - 1].len - rows[r].at,
  });
  return { ready: size != null, onLayout, cell };
}

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView4() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });
  const { ready, onLayout, cell } = useGrid();

  const gear = formatGear(d.gear);
  const boost = formatBoost(t, flags);
  const splitColor =
    d.lapDeltaMs == null || d.lapDeltaMs === 0 ? INK : d.lapDeltaMs < 0 ? DataColor.faster : DataColor.slower;

  return (
    <View style={styles.root}>
      <RevScaleBar rpm={d.rpm} minAlertRpm={d.minAlertRpm} maxAlertRpm={d.maxAlertRpm} />

      <View style={styles.grid} onLayout={onLayout}>
        {ready ? (
          <>
            {/* Row 1 */}
            <NotchCell label="T Water" value={t ? String(Math.round(t.waterTemp)) : DASH} style={cell(0, 0)} />
            <NotchCell label="Lap" value={String(d.lap)} style={cell(1, 0)} />
            <NotchCell
              label="Split Time"
              value={formatDiff(d.lapDeltaMs, 2)}
              color={splitColor}
              edge={splitColor}
              style={cell(2, 0)}
            />
            <NotchCell label="Speed" value={String(d.speed)} style={cell(3, 0)} />

            {/* Rows 2–3 */}
            <NotchCell label="T Oil" value={t ? String(Math.round(t.oilTemp)) : DASH} style={cell(0, 1)} />
            <NotchCell label="Pos" value={d.position ? String(d.position) : DASH} style={cell(1, 1)} />
            <View style={[cell(2, 1, 1, 2), styles.gearSlot]}>
              <NotchCell label="Gear" value={gear} size="lg" valueStyle={styles.gearValue} style={styles.flex} />
            </View>
            <View style={[cell(3, 1), styles.aids]}>
              <NotchCell
                label="TCS"
                value={flags.tcs ? "ON" : DASH}
                color={flags.tcs ? Palette.waiting : DIM}
                edge={AID.tcs}
                style={styles.flex}
              />
              <NotchCell
                label="ASM"
                value={flags.asm ? "ON" : DASH}
                color={flags.asm ? Palette.waiting : DIM}
                edge={AID.asm}
                style={styles.flex}
              />
              <NotchCell
                label="Boost"
                value={boost}
                color={boost === DASH ? DIM : INK}
                edge={AID.boost}
                size="xs"
                style={styles.flex}
              />
            </View>
            <NotchCell label="Lap Time" value={formatLapTime(d.currentLapMs)} style={cell(0, 2, 2)} />
            <NotchCell label="Fuel" value={t ? t.fuelLevel.toFixed(1) : DASH} style={cell(3, 2)} />

            {/* Row 4 */}
            <NotchCell label="Best Lap" value={lapTime(d.bestLapMs)} style={cell(0, 3, 2)} />
            <NotchCell label="Rem Time / Laps" style={cell(2, 3, 2)}>
              <View style={styles.remRow}>
                <ThemedText numberOfLines={1} style={[...notchValueStyle("md"), styles.remValue]}>
                  {fuel.countdownMs != null ? formatCountdown(fuel.countdownMs) : "-:--"}
                </ThemedText>
                <ThemedText numberOfLines={1} style={[...notchValueStyle("md"), styles.remValue]}>
                  {fuel.lapsLeft != null ? fuel.lapsLeft.toFixed(1) : DASH}
                </ThemedText>
              </View>
            </NotchCell>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: CAPTION_OVERHANG + 4, backgroundColor: BG },
  grid: { flex: 1, minHeight: 0 },
  flex: { flex: 1, minWidth: 0 },
  // The gear box sits a little inside its column, as in the reference.
  gearSlot: { paddingHorizontal: "5%" },
  gearValue: { fontSize: 124, lineHeight: 128, letterSpacing: -3 },
  aids: { flexDirection: "row", gap: AID_GAP },
  remRow: { alignSelf: "stretch", flexDirection: "row" },
  remValue: { flex: 1, color: INK },
});
