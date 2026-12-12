import { StyleSheet, View } from "react-native";
import Svg, { Ellipse } from "react-native-svg";

import type { TyreCorner } from "@/app/RaceDashboard";
import {
  DASH,
  formatBoost,
  formatDiff,
  formatSuggestedGear,
  lapTime,
  LightsIcon,
  predictedLapMs,
  readFlags,
  tankUnits,
  formatGear,
} from "@/components/pages/race-dashboard/dash-shared";
import { ThemedText } from "@/components/themed-text";
import { BANDS, DataColor, Fonts, Palette, TABULAR, tyreBand } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { SessionMode, useOverlayStore } from "@/store/overlayStore";
import { GT7Telemetry } from "@/utils/telemetry.ts/types";

/*
 * View 5 — an open, borderless wheel dash: fuel figures listed down the left,
 * RPM over a gear oval in the middle, lap times listed down the right, then
 * three per-wheel blocks and a row of outlined tiles. Pure black.
 */

const INK = "#ffffff";
const DIM = "#6b707b";
const BG = "#000000";
const RULE = "#1e5fd0";
const DIVIDER = "#9a9a9a";
const OVAL = "#0b1a7a";
const GAP = 6;

const OVAL_W = 330;
const OVAL_H = 104;

const SESSION_LABEL: Record<SessionMode, string> = {
  race: "RACE",
  qualifying: "QUALI",
  practice: "PRACTICE",
};

/** Below ~11 km/h, slip ratios are noise. */
const SLIP_MIN_SPEED = 3;
/** Slip beyond this many % is worth a colour. */
const SLIP_WARN = 10;

const CORNERS: TyreCorner[] = ["FL", "FR", "RL", "RR"];

/** One figure in the side lists: caption over value, a blue rule under it. */
function ListItem({
  label,
  value,
  color = INK,
  align,
  rule = true,
}: {
  label: string;
  value: string;
  color?: string;
  align: "left" | "right";
  rule?: boolean;
}) {
  return (
    <View style={[styles.item, { alignItems: align === "left" ? "flex-start" : "flex-end" }]}>
      <ThemedText numberOfLines={1} style={styles.itemLabel}>
        {label}
      </ThemedText>
      <ThemedText numberOfLines={1} style={[styles.itemValue, { color }]}>
        {value}
      </ThemedText>
      {rule ? <View style={styles.itemRule} /> : <View style={styles.itemRuleSpace} />}
    </View>
  );
}

/** Captioned 2×2 of per-wheel figures, split by a thin cross. */
function WheelBlock({ label, values }: { label: string; values: { text: string; color?: string }[] }) {
  const cell = (i: number) => (
    <View style={styles.wheelCell}>
      <ThemedText numberOfLines={1} style={[styles.wheelValue, { color: values[i].color ?? INK }]}>
        {values[i].text}
      </ThemedText>
    </View>
  );
  return (
    <View style={styles.wheelBlock}>
      <ThemedText numberOfLines={1} style={styles.wheelLabel}>
        {label}
      </ThemedText>
      <View style={styles.wheelGrid}>
        <View style={styles.wheelRow}>
          {cell(0)}
          <View style={styles.vRule} />
          {cell(1)}
        </View>
        <View style={styles.hRule} />
        <View style={styles.wheelRow}>
          {cell(2)}
          <View style={styles.vRule} />
          {cell(3)}
        </View>
      </View>
    </View>
  );
}

/** Rounded outlined tile, caption in the outline's colour. */
function Tile({ label, value, edge, color = INK, small = false }: {
  label: string;
  value: string;
  edge: string;
  color?: string;
  small?: boolean;
}) {
  return (
    <View style={[styles.tile, { borderColor: edge }]}>
      <ThemedText numberOfLines={1} style={[styles.tileLabel, { color: edge }]}>
        {label}
      </ThemedText>
      <ThemedText numberOfLines={1} style={[styles.tileValue, small && styles.tileValueSmall, { color }]}>
        {value}
      </ThemedText>
    </View>
  );
}

/** Suspension travel per wheel, mm (GT7 reports metres). */
function suspension(t: GT7Telemetry | null) {
  return CORNERS.map((_, i) => ({ text: t ? String(Math.round(t.suspensionHeight[i] * 1000)) : DASH }));
}

/**
 * Wheel slip per wheel, %: the tyre's surface speed against the car's speed.
 * Positive is wheelspin (amber), negative a locking wheel (red).
 */
function slip(t: GT7Telemetry | null) {
  return CORNERS.map((_, i) => {
    if (!t || t.speed < SLIP_MIN_SPEED) return { text: DASH, color: DIM };
    const wheelSpeed = Math.abs(t.wheelRpm[i]) * t.tyreRadius[i];
    const pct = Math.round(((wheelSpeed - t.speed) / t.speed) * 100);
    const color = pct >= SLIP_WARN ? DataColor.caution : pct <= -SLIP_WARN ? DataColor.brake : INK;
    const text = pct > 0 ? `+${pct}` : pct < 0 ? `−${-pct}` : "0";
    return { text, color };
  });
}

function tyreTemps(temps: Record<TyreCorner, number>) {
  return CORNERS.map((c) => {
    const band = tyreBand(temps[c]);
    return { text: String(temps[c]), color: band === "OPTIMAL" ? INK : BANDS[band].label };
  });
}

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView5() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const mode = useOverlayStore((s) => s.mode);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });

  const fuelLastLap = tankUnits(fuel.lastLap, t);
  const gear = formatGear(d.gear);
  // The delta runs against the best lap, so that lap plus the delta so far
  // is where this one is heading.
  const predictedMs = predictedLapMs(d.lapDeltaRefMs, d.lapDeltaMs);
  const lastIsBest = !!d.lastLapMs && d.lastLapMs === d.bestLapMs;
  const deltaColor =
    d.lapDeltaMs == null || d.lapDeltaMs === 0 ? INK : d.lapDeltaMs < 0 ? DataColor.faster : DataColor.slower;
  const yellowFrac = d.maxAlertRpm > 0 ? d.minAlertRpm / d.maxAlertRpm : 1;
  const rpmFrac = d.maxAlertRpm > 0 ? d.rpm / d.maxAlertRpm : 0;
  const rpmColor = rpmFrac > 1 ? DataColor.rpmRedline : d.minAlertRpm > 0 && rpmFrac >= yellowFrac ? DataColor.rpmShift : INK;
  const lightsColor = !flags.lightsOn ? DIM : flags.highBeam ? "#3b82f6" : Palette.online;
  const boost = formatBoost(t, flags);

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        {/* Left — fuel */}
        <View style={styles.list}>
          <ListItem label="Fuel Last Lap" value={fuelLastLap != null ? fuelLastLap.toFixed(2) : DASH} align="left" />
          <ListItem label="Fuel" value={t ? t.fuelLevel.toFixed(1) : DASH} align="left" />
          <ListItem
            label="Rem Time"
            value={fuel.countdownMs != null ? formatCountdown(fuel.countdownMs) : "-:--"}
            align="left"
          />
          <ListItem
            label="Rem Laps"
            value={fuel.lapsLeft != null ? fuel.lapsLeft.toFixed(1) : DASH}
            align="left"
            rule={false}
          />
        </View>

        {/* Centre — RPM, gear oval, speed */}
        <View style={styles.center}>
          <ThemedText numberOfLines={1} style={[styles.rpm, { color: rpmColor }]}>
            {d.rpm}
          </ThemedText>
          <View style={styles.oval}>
            <Svg width={OVAL_W} height={OVAL_H} style={StyleSheet.absoluteFill}>
              <Ellipse
                cx={OVAL_W / 2}
                cy={OVAL_H / 2}
                rx={OVAL_W / 2 - 2}
                ry={OVAL_H / 2 - 2}
                fill={OVAL}
                stroke={INK}
                strokeWidth={3}
              />
            </Svg>
            {mode ? (
              <ThemedText numberOfLines={1} style={styles.session}>
                {SESSION_LABEL[mode]}
              </ThemedText>
            ) : null}
            <ThemedText numberOfLines={1} style={styles.gear}>
              {gear}
            </ThemedText>
          </View>
          <View style={styles.speedRow}>
            <ThemedText style={styles.speedUnit}>km/h</ThemedText>
            <ThemedText numberOfLines={1} style={styles.speed}>
              {d.speed}
            </ThemedText>
          </View>
        </View>

        {/* Right — lap times, the lights beside them */}
        <View style={styles.icons}>
          <LightsIcon high={flags.highBeam} color={lightsColor} size={30} />
        </View>
        <View style={styles.list}>
          <ListItem
            label="Last Lap"
            value={lapTime(d.lastLapMs)}
            color={lastIsBest ? DataColor.faster : INK}
            align="right"
          />
          <ListItem label="Delta" value={formatDiff(d.lapDeltaMs, 2)} color={deltaColor} align="right" />
          <ListItem label="Predicted" value={lapTime(predictedMs)} align="right" />
          <ListItem label="Best Lap" value={lapTime(d.bestLapMs)} align="right" rule={false} />
        </View>
      </View>

      <View style={styles.separator} />

      <View style={styles.wheels}>
        <WheelBlock label="Susp (mm)" values={suspension(t)} />
        <WheelBlock label="Slip (%)" values={slip(t)} />
        <WheelBlock label="t_Tyre" values={tyreTemps(d.tyreTemps)} />
      </View>

      <View style={styles.tiles}>
        <Tile label="Boost" value={boost} edge="#2f6fc4" color={boost === DASH ? DIM : INK} small />
        <Tile label="Throttle" value={String(d.throttle)} edge={DataColor.throttle} />
        <Tile label="Brake" value={String(d.brake)} edge={DataColor.brake} />
        <Tile
          label="TCS"
          value={flags.tcs ? "ON" : DASH}
          edge="#2a35c8"
          color={flags.tcs ? Palette.waiting : DIM}
        />
        <Tile
          label="ASM"
          value={flags.asm ? "ON" : DASH}
          edge="#2a35c8"
          color={flags.asm ? Palette.waiting : DIM}
        />
        <Tile label="Shift" value={formatSuggestedGear(t)} edge="#d6c63a" />
        <Tile label="POS" value={d.position ? String(d.position) : DASH} edge="#8a8a8a" />
        <Tile label="Lap" value={String(d.lap)} edge="#c8c8c8" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: GAP, backgroundColor: BG },
  top: { height: 184, flexDirection: "row", gap: 12 },

  list: { width: 170, justifyContent: "space-between" },
  item: { alignSelf: "stretch" },
  itemLabel: { fontFamily: Fonts.interMedium, fontSize: 14, lineHeight: 16, color: INK },
  itemValue: { fontFamily: Fonts.interBold, fontVariant: TABULAR, fontSize: 22, lineHeight: 25, letterSpacing: -0.3 },
  itemRule: { alignSelf: "stretch", height: 2, marginTop: 2, backgroundColor: RULE },
  itemRuleSpace: { height: 4 },

  center: { flex: 1, minWidth: 0, alignItems: "center", gap: 4 },
  rpm: { fontFamily: Fonts.interBold, fontVariant: TABULAR, fontSize: 34, lineHeight: 36, letterSpacing: -0.6 },
  oval: { width: OVAL_W, height: OVAL_H, alignItems: "center", justifyContent: "center" },
  session: {
    position: "absolute",
    left: OVAL_W * 0.13,
    fontFamily: Fonts.interBold,
    fontSize: 12,
    lineHeight: 15,
    color: INK,
  },
  gear: { fontFamily: Fonts.interBold, fontSize: 92, lineHeight: 96, letterSpacing: -2, color: INK },
  speedRow: { flexDirection: "row", alignItems: "baseline", gap: 14 },
  speedUnit: { fontFamily: Fonts.interMedium, fontSize: 15, lineHeight: 18, color: INK },
  speed: { fontFamily: Fonts.interBold, fontVariant: TABULAR, fontSize: 28, lineHeight: 32, letterSpacing: -0.5, color: INK },

  icons: { width: 30, justifyContent: "flex-end", paddingBottom: 40 },

  separator: { height: 3, backgroundColor: RULE },

  wheels: { flex: 1, minHeight: 0, flexDirection: "row", gap: 40, paddingHorizontal: 12 },
  wheelBlock: { flex: 1, minWidth: 0, gap: 2 },
  wheelLabel: { fontFamily: Fonts.interMedium, fontSize: 14, lineHeight: 16, color: INK, textAlign: "center" },
  wheelGrid: { flex: 1, minHeight: 0 },
  wheelRow: { flex: 1, flexDirection: "row" },
  wheelCell: { flex: 1, minWidth: 0, justifyContent: "center" },
  wheelValue: {
    fontFamily: Fonts.interBold,
    fontVariant: TABULAR,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.4,
    textAlign: "center",
  },
  vRule: { width: 1.5, backgroundColor: DIVIDER },
  hRule: { height: 1.5, backgroundColor: DIVIDER },

  tiles: { height: 56, flexDirection: "row", gap: 10 },
  tile: {
    flex: 1,
    minWidth: 0,
    borderWidth: 2,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: { fontFamily: Fonts.interMedium, fontSize: 13, lineHeight: 15 },
  tileValue: { fontFamily: Fonts.interBold, fontVariant: TABULAR, fontSize: 28, lineHeight: 32, letterSpacing: -0.4 },
  tileValueSmall: { fontSize: 20, lineHeight: 32 },
});
