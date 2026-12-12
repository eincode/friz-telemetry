import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import type { Telemetry } from "@/app/RaceDashboard";
import {
  DASH,
  formatBoost,
  formatDiff,
  formatSuggestedGear,
  lapTime,
  LightsIcon,
  readFlags,
  formatGear,
} from "@/components/pages/race-dashboard/dash-shared";
import { RpmBar } from "@/components/pages/race-dashboard/rpm-bar";
import { ThemedText } from "@/components/themed-text";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { alpha, BANDS, DataColor, Fonts, Palette, TABULAR, tyreBand } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { formatLapTime } from "@/utils/formatLapTime";

/*
 * View 3 — an endurance-style wheel dash: tyre block and fuel on the left,
 * gear / speed / RPM stacked in the middle, coloured driver-aid tiles and lap
 * timing on the right, a strip of engine and race figures along the bottom.
 * Pure black with light outlined boxes, like View 2 — not GT7 Glass.
 */

const INK = "#ffffff";
const DIM = "#6b707b";
const BG = "#000000";
const EDGE = "#d4d4d4";
const GAP = 8;

const GEAR_GREEN = "#6ee787";
const TILE = {
  shift: "#ffffff",
  shiftPill: "#a8dcf4",
  boost: "#f01818",
  tcs: "#1717d8",
  asm: "#3cbc84",
  revPill: "#a8dcf4",
  turboPill: "#b8e26c",
} as const;


type ValueSize = "sm" | "md" | "lg";
const VALUE: Record<ValueSize, TextStyle> = {
  sm: { fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  md: { fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  lg: { fontSize: 30, lineHeight: 34, letterSpacing: -0.6 },
};

/** Outlined box, caption across the top, figure centred underneath. */
function Box({
  label,
  value,
  color = INK,
  size = "md",
  style,
}: {
  label: string;
  value: string;
  color?: string;
  size?: ValueSize;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.box, style]}>
      <ThemedText numberOfLines={1} style={styles.caption}>
        {label}
      </ThemedText>
      <View style={styles.valueWrap}>
        <ThemedText numberOfLines={1} style={[styles.value, VALUE[size], { color }]}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

/** Solid coloured driver-aid tile. `lit` false fades it back. */
function Tile({
  label,
  value,
  fill,
  lit = true,
  dark = false,
}: {
  label: string;
  value: string;
  fill: string;
  lit?: boolean;
  /** Black text, for the light tiles. */
  dark?: boolean;
}) {
  const ink = !lit ? alpha(INK, 0.55) : dark ? BG : INK;
  return (
    <View style={[styles.tile, { backgroundColor: lit ? fill : alpha(fill, 0.28), borderColor: EDGE }]}>
      <ThemedText numberOfLines={1} style={[styles.tileLabel, { color: ink }]}>
        {label}
      </ThemedText>
      <ThemedText numberOfLines={1} style={[styles.tileValue, { color: ink }]}>
        {value}
      </ThemedText>
    </View>
  );
}

/** Suggested-gear tile: white, with the caption in a light-blue pill. */
function ShiftTile({ value }: { value: string }) {
  return (
    <View style={[styles.tile, { backgroundColor: TILE.shift, borderColor: EDGE }]}>
      <View style={[styles.tilePill, { backgroundColor: TILE.shiftPill }]}>
        <ThemedText numberOfLines={1} style={[styles.tileLabel, { color: BG }]}>
          SHIFT
        </ThemedText>
      </View>
      <ThemedText numberOfLines={1} style={[styles.tileValue, { color: BG }]}>
        {value}
      </ThemedText>
    </View>
  );
}

/** Status pill under the speed; faded while its condition is off. */
function Pill({ label, fill, lit }: { label: string; fill: string; lit: boolean }) {
  return (
    <View style={[styles.pill, { backgroundColor: lit ? fill : alpha(fill, 0.18) }]}>
      <ThemedText numberOfLines={1} style={[styles.pillText, { color: lit ? BG : alpha(INK, 0.45) }]}>
        {label}
      </ThemedText>
    </View>
  );
}

function tyreColor(temp: number): string {
  const band = tyreBand(temp);
  return band === "OPTIMAL" ? GEAR_GREEN : BANDS[band].label;
}

function TyreBlock({ temps }: { temps: Telemetry["tyreTemps"] }) {
  const corner = (t: number) => (
    <View style={styles.tyreCell}>
      <ThemedText numberOfLines={1} style={[styles.value, styles.tyreValue, { color: tyreColor(t) }]}>
        {t}
      </ThemedText>
    </View>
  );
  return (
    <View style={styles.tyreBlock}>
      <View style={styles.tyreHead}>
        <ThemedText numberOfLines={1} style={styles.tyreTitle}>
          TYRE TEMP
        </ThemedText>
      </View>
      <View style={styles.tyreGrid}>
        <View style={styles.tyreRow}>
          {corner(temps.FL)}
          {corner(temps.FR)}
        </View>
        <View style={styles.tyreRow}>
          {corner(temps.RL)}
          {corner(temps.RR)}
        </View>
      </View>
    </View>
  );
}

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView3() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });

  const capacity = t?.fuelCapacity ?? 0;
  // FuelTracker works in % of the tank; show litres, like the tank level.
  const toTank = (pct: number) => (pct / 100) * capacity;
  const fuelLastLap = fuel.lastLap != null && capacity > 0 ? toTank(fuel.lastLap).toFixed(2) : DASH;
  const remaining = `${fuel.countdownMs != null ? formatCountdown(fuel.countdownMs) : "-:--"} ${
    fuel.lapsLeft != null ? fuel.lapsLeft.toFixed(1) : DASH
  }`;

  const gear = formatGear(d.gear);
  const suggested = formatSuggestedGear(t);
  const deltaColor =
    d.lapDeltaMs == null || d.lapDeltaMs === 0 ? INK : d.lapDeltaMs < 0 ? DataColor.faster : DataColor.slower;
  const lightsColor = !flags.lightsOn ? DIM : flags.highBeam ? "#3b82f6" : Palette.online;

  return (
    <View style={styles.root}>
      <RpmBar rpm={d.rpm} minAlertRpm={d.minAlertRpm} maxAlertRpm={d.maxAlertRpm} showValue={false} />

      <View style={styles.main}>
        {/* Left — tyres and fuel */}
        <View style={styles.leftCol}>
          <TyreBlock temps={d.tyreTemps} />
          <Box label="FUEL LAST LAP" value={fuelLastLap} style={styles.fuelBox} />
          <Box label="REMAINING" value={remaining} size="sm" style={styles.fuelBox} />
        </View>

        {/* Centre — gear, speed, RPM, status */}
        <View style={styles.centerCol}>
          <ThemedText style={styles.gearLabel}>GEAR</ThemedText>
          <ThemedText numberOfLines={1} style={[styles.value, styles.gear]}>
            {gear}
          </ThemedText>
          <ThemedText numberOfLines={1} style={[styles.value, styles.speed]}>
            {d.speed}
          </ThemedText>
          <ThemedText numberOfLines={1} style={[styles.value, styles.rpm]}>
            {d.rpm}
          </ThemedText>
          <View style={styles.flex} />
          <View style={styles.statusRow}>
            <Pill label="REV LIMIT" fill={TILE.revPill} lit={flags.revLimit} />
            <Pill label="TURBO" fill={TILE.turboPill} lit={flags.hasTurbo} />
            <View style={styles.flex} />
            <LightsIcon high={flags.highBeam} color={lightsColor} size={28} />
          </View>
        </View>

        {/* Right — timing, under the aid tiles */}
        <View style={styles.rightCol}>
          <Box label="DELTA TIME" value={formatDiff(d.lapDeltaMs, 2)} color={deltaColor} style={styles.flex} />
          <Box label="LAP TIME" value={formatLapTime(d.currentLapMs)} style={styles.flex} />
          <Box label="BEST LAP" value={lapTime(d.bestLapMs)} style={styles.flex} />
        </View>

        {/* Driver-aid tiles, top right; wider than the timing column, as in the reference. */}
        <View style={styles.tiles}>
          <ShiftTile value={suggested} />
          <Tile label="BOOST" value={formatBoost(t, flags)} fill={TILE.boost} lit={flags.hasTurbo} />
          <Tile label="TCS" value={flags.tcs ? "ON" : DASH} fill={TILE.tcs} lit={flags.tcs} />
          <Tile label="ASM" value={flags.asm ? "ON" : DASH} fill={TILE.asm} lit={flags.asm} />
        </View>
      </View>

      {/* Bottom strip */}
      <View style={styles.bottom}>
        <Box label="WATER" value={t ? String(Math.round(t.waterTemp)) : DASH} size="lg" style={{ flex: 125 }} />
        <Box label="OIL" value={t ? String(Math.round(t.oilTemp)) : DASH} size="lg" style={{ flex: 125 }} />
        <Box label="FUEL" value={t ? t.fuelLevel.toFixed(1) : DASH} size="lg" style={{ flex: 200 }} />
        <Box label="OIL BAR" value={t ? t.oilPressure.toFixed(1) : DASH} size="lg" style={{ flex: 225 }} />
        <Box label="LAST LAP" value={lapTime(d.lastLapMs)} size="sm" style={{ flex: 205 }} />
        <Box label="TOTAL" value={d.lapOf > 0 ? String(d.lapOf) : DASH} size="lg" style={{ flex: 125 }} />
        <Box label="LAP" value={String(d.lap)} size="lg" style={{ flex: 125 }} />
        <Box label="POS" value={d.position ? String(d.position) : DASH} size="lg" style={{ flex: 125 }} />
      </View>
    </View>
  );
}

/** Height of the aid tiles; the timing column starts below them. */
const TILE_H = 60;
const LEFT_W = 212;
const FUEL_W = 160;
const RIGHT_W = 190;
const TILES_W = 300;

const styles = StyleSheet.create({
  root: { flex: 1, gap: GAP, backgroundColor: BG },
  flex: { flex: 1, minWidth: 0, minHeight: 0 },
  main: { flex: 1, minHeight: 0, flexDirection: "row", gap: GAP },
  leftCol: { width: LEFT_W, gap: GAP },
  centerCol: { flex: 1, minWidth: 0, alignItems: "center" },
  rightCol: { width: RIGHT_W, gap: GAP, paddingTop: TILE_H + GAP },
  bottom: { height: 66, flexDirection: "row", gap: 6 },

  box: {
    minWidth: 0,
    borderWidth: 2,
    borderColor: EDGE,
    borderRadius: 2,
    backgroundColor: BG,
    alignItems: "center",
    paddingHorizontal: 4,
    paddingTop: 3,
  },
  fuelBox: { flex: 0.8, width: FUEL_W },
  caption: {
    fontFamily: Fonts.interBold,
    fontSize: 12,
    lineHeight: 15,
    color: INK,
  },
  valueWrap: { flex: 1, alignSelf: "stretch", justifyContent: "center" },
  value: {
    fontFamily: Fonts.interBold,
    fontVariant: TABULAR,
    textAlign: "center",
    color: INK,
  },

  tyreBlock: {
    flex: 1.35,
    borderWidth: 2,
    borderColor: EDGE,
    borderRadius: 2,
    backgroundColor: BG,
  },
  tyreHead: {
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: EDGE,
  },
  tyreTitle: { fontFamily: Fonts.interBold, fontSize: 14, lineHeight: 17, color: INK },
  tyreGrid: { flex: 1, padding: 3, gap: 3 },
  tyreRow: { flex: 1, flexDirection: "row", gap: 3 },
  tyreCell: { flex: 1, backgroundColor: "#262626", justifyContent: "center" },
  tyreValue: { fontSize: 28, lineHeight: 30, letterSpacing: -0.6 },

  gearLabel: { fontFamily: Fonts.interBold, fontSize: 16, lineHeight: 18, color: INK },
  gear: { fontSize: 80, lineHeight: 82, letterSpacing: -2, color: GEAR_GREEN },
  speed: { fontSize: 72, lineHeight: 74, letterSpacing: -2 },
  rpm: { fontSize: 24, lineHeight: 26, letterSpacing: -0.5 },
  statusRow: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 6, height: 28 },
  pill: { height: 24, paddingHorizontal: 10, justifyContent: "center", borderRadius: 2 },
  pillText: { fontFamily: Fonts.interBold, fontSize: 12, lineHeight: 15 },

  tiles: {
    position: "absolute",
    top: 0,
    right: 0,
    width: TILES_W,
    height: TILE_H,
    flexDirection: "row",
    gap: 4,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    borderWidth: 2,
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  tilePill: { alignSelf: "stretch", alignItems: "center", marginHorizontal: 2 },
  tileLabel: { fontFamily: Fonts.interBold, fontSize: 12, lineHeight: 15 },
  tileValue: {
    fontFamily: Fonts.interBold,
    fontVariant: TABULAR,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
});
