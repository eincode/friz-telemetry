import { StyleSheet, View, type TextStyle, type ViewStyle } from "react-native";

import type { TyreCorner } from "@/app/RaceDashboard";
import { ChamferCell, PANEL } from "@/components/pages/race-dashboard/chamfer-cell";
import {
  DASH,
  deltaColor,
  formatBoost,
  formatDiff,
  formatSuggestedGear,
  headlampColor,
  lapTime,
  LightsIcon,
  predictedLapMs,
  readFlags,
  rpmColor,
  shade,
  tankUnits,
  tracks,
  useMeasuredSize,
  type Track,
  formatGear,
} from "@/components/pages/race-dashboard/dash-shared";
import { ThemedText } from "@/components/themed-text";
import { alpha, BANDS, DataColor, Fonts, Palette, TABULAR, tyreBand } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";

/*
 * View 7 — a sim-racing wheel dash of chamfered grey plates on black: a tyre
 * column on the left (suspension travel and temps in their band colour, fuel,
 * suggested gear, driver-aid tiles, position and boost), a huge gear over
 * delta and best lap, RPM over the lap times, speed and fuel use on the right,
 * and a small status cluster in the bottom-right corner.
 */

const INK = PANEL.ink;
const DIM = "#6b707b";
/** Dim text on a colour-filled plate. */
const DIM_ON_FILL = alpha("#ffffff", 0.45);
const YELLOW = "#f5e04a";
const BLUE = "#3b9be0";
const RED = "#e0354a";
const ORANGE = "#f0a030";

/** Colour-filled tiles: plate and its outline. */
const TILE = {
  tc: { fill: "#1f6fb8", edge: "#5aa6e8" },
  oil: { fill: "#2f8a3a", edge: "#6cc879" },
  asm: { fill: "#a3248f", edge: "#d863c4" },
  map: { fill: "#c0281e", edge: "#f0675e" },
  pos: { fill: "#d6d6d6", edge: "#f4f4f4" },
} as const;
const POS_INK = "#111111";

/** Column gap and row gap. */
const GAP_X = 7;
const GAP_Y = 6;
/** Gap inside the 2 × 2 blocks and the tile rows. */
const INNER = 6;

/** Column widths, in the reference's proportions. */
const COLS = [28, 25, 26, 21];
/** Row heights of columns B–D: RPM, lap, predicted, last, then two rows for the bottom cluster. */
const ROWS = [70, 54, 53, 40, 52, 52];
/** Column A above the fuel row: suspension ×2, caption, tyre temps ×2. */
const LEFT_TOP = [40, 40, 14, 40, 40];
/** Fuel % | suggested gear. */
const FUEL_ROW = [64, 36];
/** The bottom-right cluster starts this far into column C, as in the reference. */
const CLUSTER_INSET = 0.25;

/** GT7's per-wheel arrays run FL, FR, RL, RR. */
const CORNERS: TyreCorner[] = ["FL", "FR", "RL", "RR"];

const at = (x: Track, y: Track): ViewStyle => ({
  position: "absolute",
  left: x.at,
  top: y.at,
  width: x.len,
  height: y.len,
});

/** One track covering `a` through `b`. */
const span = (a: Track, b: Track): Track => ({ at: a.at, len: b.at + b.len - a.at });

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView7() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });
  const { size, onLayout } = useMeasuredSize();

  const live = t != null;
  const gear = !live ? DASH : formatGear(d.gear);
  const lap = !live ? DASH : d.lapOf > 0 ? `${d.lap}/${d.lapOf}` : String(d.lap);
  const suggested = formatSuggestedGear(t);
  const boost = formatBoost(t, flags);
  const fuelLeft = tankUnits(live ? d.fuel : null, t);
  const perLap = tankUnits(fuel.perLap, t);
  const lastLapFuel = tankUnits(fuel.lastLap, t);
  const predicted = predictedLapMs(d.lapDeltaRefMs, d.lapDeltaMs);
  const lights = !live ? DASH : !flags.lightsOn ? "Off" : flags.highBeam ? "High" : "Low";

  /** A 2 × 2 tyre block cell: band-coloured plate, or a grey one with a dash before telemetry. */
  const tyreCell = (key: string, i: number, value: (i: number) => string, style: ViewStyle) => {
    if (!t) return <ChamferCell key={key} value={DASH} color={DIM} valueStyle={styles.tyreValue} style={style} />;
    const band = BANDS[tyreBand(d.tyreTemps[CORNERS[i]])].label;
    return (
      <ChamferCell
        key={key}
        value={value(i)}
        fill={shade(band, 0.55)}
        edge={shade(band, 0.85)}
        valueStyle={styles.tyreValue}
        style={style}
      />
    );
  };
  const suspension = (i: number) => String(Math.round((t?.suspensionHeight[i] ?? 0) * 1000));
  const tyreTemp = (i: number) => String(d.tyreTemps[CORNERS[i]]);

  const renderGrid = (w: number, h: number) => {
    const [colA, colB, colC, colD] = tracks(COLS, w, GAP_X);
    const [r1, r2, r3, r4, r5, r6] = tracks(ROWS, h, GAP_Y);

    // Column A
    const [s1, s2, caption, t1, t2] = tracks(LEFT_TOP, r3.at + r3.len, GAP_Y);
    const [half1, half2] = tracks([1, 1], colA.len, INNER, colA.at);
    const [fuelX, shiftX] = tracks(FUEL_ROW, colA.len, INNER, colA.at);
    const [tile1, tile2, tile3] = tracks([1, 1, 1], colA.len, INNER, colA.at);

    // Bottom-right cluster, and the two "remaining" cells left of it.
    const clusterAt = colC.at + colC.len * CLUSTER_INSET;
    const cluster = tracks([1, 1, 1, 1], w - clusterAt, INNER, clusterAt);
    const [remTimeX, remLapsX] = tracks([1, 1], clusterAt - GAP_X - colB.at, INNER, colB.at);

    const block = (rows: [Track, Track], value: (i: number) => string, key: string) =>
      [
        [half1, rows[0]],
        [half2, rows[0]],
        [half1, rows[1]],
        [half2, rows[1]],
      ].map(([x, y], i) => tyreCell(`${key}${i}`, i, value, at(x, y)));

    return (
      <>
        {/* Column A — suspension travel (mm), tyre temps, fuel, aids, position, boost */}
        {block([s1, s2], suspension, "susp")}
        <View style={[at(colA, caption), styles.caption]}>
          <ThemedText numberOfLines={1} style={styles.captionText}>
            Tyre Temps (°C)
          </ThemedText>
        </View>
        {block([t1, t2], tyreTemp, "temp")}

        <ChamferCell
          value={live ? `${d.fuel.toFixed(1)}%` : DASH}
          color={live ? INK : DIM}
          valueStyle={styles.fuelPct}
          style={at(fuelX, r4)}
        />
        <ChamferCell
          value={suggested}
          color={suggested === DASH ? DIM : INK}
          valueStyle={styles.shift}
          style={at(shiftX, r4)}
        />

        <ChamferCell
          label="TC"
          value={flags.tcs ? "ON" : DASH}
          color={flags.tcs ? Palette.waiting : DIM_ON_FILL}
          {...TILE.tc}
          valueStyle={styles.aid}
          style={at(tile1, r5)}
        />
        <ChamferCell
          label="Oil P"
          value={t ? t.oilPressure.toFixed(1) : DASH}
          color={t ? INK : DIM_ON_FILL}
          {...TILE.oil}
          valueStyle={styles.aidLong}
          style={at(tile2, r5)}
        />
        <ChamferCell
          label="ASM"
          value={flags.asm ? "ON" : DASH}
          color={flags.asm ? Palette.waiting : DIM_ON_FILL}
          {...TILE.asm}
          valueStyle={styles.aid}
          style={at(tile3, r5)}
        />

        <ChamferCell
          label="POS"
          value={d.position ? String(d.position) : DASH}
          color={d.position ? POS_INK : alpha(POS_INK, 0.4)}
          labelColor={POS_INK}
          {...TILE.pos}
          valueStyle={styles.pos}
          style={at(tile1, r6)}
        />
        <ChamferCell
          label="Boost"
          value={boost}
          color={boost === DASH ? DIM_ON_FILL : INK}
          {...TILE.map}
          valueStyle={styles.boost}
          style={at(tile3, r6)}
        />

        {/* Column B — gear, delta, best lap */}
        <View style={[at(colB, span(r1, r2)), styles.gearSlot]}>
          <ThemedText numberOfLines={1} style={[styles.gear, !live && styles.dim]}>
            {gear}
          </ThemedText>
        </View>
        <ChamferCell
          value={formatDiff(d.lapDeltaMs, 2)}
          color={deltaColor(d.lapDeltaMs, INK)}
          valueStyle={styles.delta}
          style={at(colB, r3)}
        />
        <ChamferCell
          value={lapTime(d.bestLapMs)}
          color={d.bestLapMs ? INK : DIM}
          valueStyle={styles.lapShort}
          style={at(colB, r4)}
        />

        {/* Column C — RPM, current, predicted and last lap */}
        <ChamferCell
          value={live ? String(d.rpm) : DASH}
          color={live ? rpmColor(d, flags, YELLOW) : DIM}
          valueStyle={styles.rpm}
          style={at(colC, r1)}
        />
        <ChamferCell
          value={lapTime(d.currentLapMs)}
          color={d.currentLapMs ? YELLOW : DIM}
          valueStyle={styles.lapLong}
          style={at(colC, r2)}
        />
        <ChamferCell
          value={predicted != null ? lapTime(predicted) : DASH}
          color={predicted != null ? deltaColor(d.lapDeltaMs, INK) : DIM}
          valueStyle={styles.lapLong}
          style={at(colC, r3)}
        />
        <ChamferCell
          value={lapTime(d.lastLapMs)}
          color={d.lastLapMs ? INK : DIM}
          valueStyle={styles.lapShort}
          style={at(colC, r4)}
        />

        {/* Column D — speed and fuel use, the headlamp under them */}
        <ChamferCell
          label="Speed (KMH)"
          value={live ? String(d.speed) : DASH}
          color={live ? YELLOW : DIM}
          align="right"
          valueStyle={styles.speed}
          style={at(colD, r1)}
        />
        <ChamferCell
          label="Fuel/Lap"
          value={perLap != null ? perLap.toFixed(2) : DASH}
          color={perLap != null ? YELLOW : DIM}
          align="right"
          valueStyle={styles.fuelUse}
          style={at(colD, r2)}
        />
        <ChamferCell
          label="Fuel/Last"
          value={lastLapFuel != null ? lastLapFuel.toFixed(2) : DASH}
          color={lastLapFuel != null ? YELLOW : DIM}
          align="right"
          valueStyle={styles.fuelUse}
          style={at(colD, r3)}
        />
        <View style={[at(colD, r4), styles.lights]}>
          <LightsIcon high={flags.highBeam} color={headlampColor(flags, DIM)} size={34} />
        </View>

        {/* Bottom row — fuel remaining as time and laps */}
        <ChamferCell
          label="Rem/Time"
          value={fuel.countdownMs != null ? formatCountdown(fuel.countdownMs) : DASH}
          color={fuel.countdownMs != null ? INK : DIM}
          align="right"
          valueStyle={styles.rem}
          style={at(remTimeX, r6)}
        />
        <ChamferCell
          label="Rem/Laps"
          value={fuel.lapsLeft != null ? fuel.lapsLeft.toFixed(1) : DASH}
          color={fuel.lapsLeft != null ? INK : DIM}
          align="right"
          valueStyle={styles.rem}
          style={at(remLapsX, r6)}
        />

        {/* Bottom-right cluster */}
        <ChamferCell
          label="Brake"
          value={live ? String(d.brake) : DASH}
          color={live ? DataColor.brake : DIM}
          valueStyle={styles.small}
          style={at(cluster[0], r5)}
        />
        <ChamferCell
          label="Fuel"
          value={fuelLeft != null ? fuelLeft.toFixed(1) : DASH}
          color={fuelLeft != null ? BLUE : DIM}
          labelColor={BLUE}
          valueStyle={styles.smallLong}
          style={at(cluster[1], r5)}
        />
        <ChamferCell
          label="Lap"
          value={lap}
          color={live ? YELLOW : DIM}
          labelColor={YELLOW}
          valueStyle={lap.length > 3 ? styles.smallLap : styles.small}
          style={at(cluster[2], r5)}
        />
        <ChamferCell
          label="T.Wat"
          value={t ? String(Math.round(t.waterTemp)) : DASH}
          color={t ? ORANGE : DIM}
          labelColor={ORANGE}
          valueStyle={styles.small}
          style={at(cluster[3], r5)}
        />

        <View style={[at(cluster[0], r6), styles.status]}>
          <ThemedText numberOfLines={1} style={[styles.statusLabel, { color: BLUE }]}>
            Rev Lim
          </ThemedText>
          <ThemedText
            numberOfLines={1}
            style={[styles.statusValue, { color: !live ? DIM : flags.revLimit ? DataColor.rpmRedline : BLUE }]}
          >
            {!live ? DASH : flags.revLimit ? "On" : "Off"}
          </ThemedText>
        </View>
        <View style={[at(cluster[1], r6), styles.status]}>
          <ThemedText numberOfLines={1} style={[styles.statusLabel, { color: RED }]}>
            Lights
          </ThemedText>
          <ThemedText numberOfLines={1} style={[styles.statusValue, { color: live ? RED : DIM }]}>
            {lights}
          </ThemedText>
        </View>
        <ChamferCell
          label="Thr"
          value={live ? String(d.throttle) : DASH}
          color={live ? DataColor.throttle : DIM}
          labelColor={DataColor.throttle}
          valueStyle={styles.small}
          style={at(cluster[2], r6)}
        />
        <ChamferCell
          label="T.Oil"
          value={t ? String(Math.round(t.oilTemp)) : DASH}
          color={t ? INK : DIM}
          valueStyle={styles.small}
          style={at(cluster[3], r6)}
        />
      </>
    );
  };

  return (
    <View style={styles.root} onLayout={onLayout}>
      {size ? renderGrid(size.w, size.h) : null}
    </View>
  );
}

/*
 * Fixed sizes, checked against the widest value of each slot at the 750 × 350
 * stage: "1:23:45" countdown, "100.0" fuel and "-0.99" boost in the small
 * tiles, "12000" RPM, "9:59.999" lap times, "+123.45" delta.
 */
const BOLD: TextStyle = { fontFamily: Fonts.interBold, fontVariant: TABULAR };

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: "#000000" },
  dim: { color: DIM },

  caption: { justifyContent: "center" },
  captionText: { fontFamily: Fonts.interSemiBold, fontSize: 12, lineHeight: 13, color: INK, textAlign: "center" },

  tyreValue: { ...BOLD, fontSize: 30, lineHeight: 34, letterSpacing: -0.5 },
  fuelPct: { ...BOLD, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  shift: { ...BOLD, fontSize: 28, lineHeight: 32 },
  aid: { ...BOLD, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  aidLong: { ...BOLD, fontSize: 20, lineHeight: 24, letterSpacing: -0.3 },
  boost: { ...BOLD, fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },
  pos: { ...BOLD, fontSize: 24, lineHeight: 28, letterSpacing: -0.5 },

  gearSlot: { alignItems: "center", justifyContent: "center" },
  gear: { ...BOLD, fontSize: 124, lineHeight: 128, letterSpacing: -3, color: INK, textAlign: "center" },
  delta: { ...BOLD, fontSize: 36, lineHeight: 40, letterSpacing: -0.8 },
  lapShort: { ...BOLD, fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },

  rpm: { ...BOLD, fontSize: 50, lineHeight: 54, letterSpacing: -1 },
  lapLong: { ...BOLD, fontSize: 32, lineHeight: 36, letterSpacing: -0.6 },

  speed: { ...BOLD, fontSize: 36, lineHeight: 40, letterSpacing: -0.8 },
  fuelUse: { ...BOLD, fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  lights: { alignItems: "center", justifyContent: "center" },

  rem: { ...BOLD, fontSize: 24, lineHeight: 28, letterSpacing: -0.5 },

  small: { ...BOLD, fontSize: 20, lineHeight: 24, letterSpacing: -0.3 },
  smallLong: { ...BOLD, fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },
  smallLap: { ...BOLD, fontSize: 16, lineHeight: 20, letterSpacing: -0.3 },
  status: { justifyContent: "center", alignItems: "center" },
  statusLabel: { fontFamily: Fonts.interSemiBold, fontSize: 14, lineHeight: 18 },
  statusValue: { ...BOLD, fontSize: 18, lineHeight: 22 },
});
