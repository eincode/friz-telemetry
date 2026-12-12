import { StyleSheet, View, type TextStyle, type ViewStyle } from "react-native";

import type { TyreCorner } from "@/app/RaceDashboard";
import {
  DASH,
  deltaColor,
  formatBoost,
  formatDiff,
  formatLapCount,
  formatSuggestedGear,
  headlampColor,
  lapTime,
  LightsIcon,
  readFlags,
  SESSION_NAME,
  suspensionMm,
  tankUnits,
  tracks,
  useMeasuredSize,
  type Track,
  formatGear,
} from "@/components/pages/race-dashboard/dash-shared";
import { joinStyle, PAIR, PAIR_EDGE_W, PAIR_RADIUS, PairCell } from "@/components/pages/race-dashboard/pair-cell";
import { RpmBar } from "@/components/pages/race-dashboard/rpm-bar";
import { ThemedText } from "@/components/themed-text";
import { BANDS, DataColor, Fonts, Palette, TABULAR, tyreBand } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { useOverlayStore } from "@/store/overlayStore";

/*
 * View 8 — a club-racing dash of rounded label/value pairs on black: a slim
 * rev bar across the top; session, headlamp, speed, lap and position in a top
 * strip; boost / shift / pedal tiles beside a temps-and-fuel table on the
 * left with the driver-aid pills under them; a huge gear over a tyre box
 * (temps in the corners, suspension travel inside) in the centre; lap time,
 * delta and best lap on the right over fuel per lap; fuel remaining along
 * the bottom.
 */

const INK = PAIR.ink;
const DIM = "#6b707b";
const GREY = PAIR.edge;
const YELLOW = "#e8d24f";
/** Text on the yellow TYRE tab: dark reads far better than the reference's white. */
const ON_YELLOW = "#000000";

/** Coloured tile and pill borders, in the reference's hues. */
const EDGE = {
  green: "#5fd35a",
  cyan: "#3fd0e0",
  amber: "#d9a93a",
  white: "#e6e6e6",
  red: "#e0353a",
  blue: "#2f4bff",
} as const;

/** The slim rev bar: its height and the gap under it. */
const RPM_H = 6;
const RPM_GAP = 4;

/** Column and row gaps. */
const GAP_X = 5;
const GAP_Y = 4;
/** Gap between the tiles, between the table rows and between tiles and table. */
const INNER = 4;

/** Left | centre | right column groups. */
const COLS = [38, 24, 38];
/** Top strip, main block, tyre row, fuel-remaining row. */
const ROWS = [40, 151, 90, 50];
/** Left group: tile column | table. */
const LEFT = [34, 66];
/** Table label cells' share of each row. */
const TABLE_LABEL = "48%";
/** Laptime panel's share of the right group's main block; the delta row takes the rest. */
const LAPTIME_SHARE = 0.51;

/** Top-strip items, as fractions of the right group's width, and heights in dp. */
const LAP_PILL = { x: 0.08, w: 0.4, h: 30 };
const POS_TILE = { w: 0.21, h: 26 };
/** Driver-aid pills: width, left edges (fractions of the left group), height, top inset and row gap. */
const AID = { w: 0.34, tc: 0.28, revLim: 0.66, asm: 0.47, h: 31, top: 8, gap: 12 };
/** Fuel-per-lap pill, in the tyre row of the right group. */
const FUEL_LAP = { x: 0.1, w: 0.62, h: 30 };
/** TYRE tab, centred along the top of the box. */
const TYRE_TAB = { left: "29%", width: "42%", h: 16 } as const;

/** GT7's per-wheel arrays run FL, FR, RL, RR. */
const CORNERS: TyreCorner[] = ["FL", "FR", "RL", "RR"];

const at = (x: Track, y: Track): ViewStyle => ({
  position: "absolute",
  left: x.at,
  top: y.at,
  width: x.len,
  height: y.len,
});

/** A track `frac` of the way into `t`, `len` long. */
const part = (t: Track, frac: number, len: number): Track => ({ at: t.at + t.len * frac, len });
/** A track of `len` centred in `t`. */
const middle = (t: Track, len: number): Track => ({ at: t.at + (t.len - len) / 2, len });

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView8() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const mode = useOverlayStore((s) => s.mode);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });
  const { size, onLayout } = useMeasuredSize();

  const live = t != null;
  const gear = !live ? DASH : formatGear(d.gear);
  const lap = live ? formatLapCount(d.lap, d.lapOf) : DASH;
  const boost = formatBoost(t, flags);
  const suggested = formatSuggestedGear(t);
  const fuelLeft = tankUnits(live ? d.fuel : null, t);
  const lastLapFuel = tankUnits(fuel.lastLap, t);
  const perLap = tankUnits(fuel.perLap, t);

  /** A driver-aid pill: "ON" in `onColor` while active, else a dim dash. */
  const aid = (label: string, on: boolean, onColor: string, edge: string, style: ViewStyle) => (
    <PairCell
      label={label}
      labelFill={null}
      value={on ? "ON" : DASH}
      color={on ? onColor : DIM}
      edge={edge}
      align="right"
      labelStyle={styles.tileLabel}
      valueStyle={styles.aid}
      style={style}
    />
  );

  /** One corner of the tyre box: band-coloured temp at the outer corner, suspension travel by the cross. */
  const tyreCorner = (i: number) => {
    const right = i % 2 === 1;
    const rear = i >= 2;
    const temp = d.tyreTemps[CORNERS[i]];
    return (
      <View key={i} style={[styles.quad, rear ? styles.quadRear : null]}>
        <ThemedText
          numberOfLines={1}
          style={[
            styles.tyreTemp,
            right ? styles.toRight : styles.toLeft,
            { color: live ? BANDS[tyreBand(temp)].label : DIM },
          ]}
        >
          {live ? String(temp) : DASH}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          style={[styles.susp, right ? styles.toLeft : styles.toRight, { color: live ? INK : DIM }]}
        >
          {suspensionMm(t, i)}
        </ThemedText>
      </View>
    );
  };

  const renderGrid = (w: number, h: number) => {
    const [left, centre, right] = tracks(COLS, w, GAP_X);
    const [top, main, tyre, rem] = tracks(ROWS, h, GAP_Y);

    // Left group
    const [tileX, tableX] = tracks(LEFT, left.len, INNER, left.at);
    const rows = tracks([1, 1, 1, 1], main.len, INNER, main.at);
    const [aidRow1, aidRow2] = tracks([1, 1], AID.h * 2 + AID.gap, AID.gap, tyre.at + AID.top);
    const aidW = left.len * AID.w;

    // Right group
    const lapTimeY: Track = { at: main.at, len: main.len * LAPTIME_SHARE };
    const deltaY: Track = { at: lapTimeY.at + lapTimeY.len, len: main.len - lapTimeY.len };
    const [diffX, bestX] = tracks([1, 1], right.len, 0, right.at);
    const remX: Track = { at: centre.at, len: right.at + right.len - centre.at };

    /** A left-hand tile: small label on the plate, bold value on the right. */
    const tile = (label: string, value: string, color: string, edge: string, row: Track, valueStyle: TextStyle) => (
      <PairCell
        label={label}
        labelFill={null}
        value={value}
        color={color}
        edge={edge}
        align="right"
        labelStyle={styles.tileLabel}
        valueStyle={valueStyle}
        style={at(tileX, row)}
      />
    );
    /** A row of the temps-and-fuel table. */
    const tableRow = (label: string, value: string | null, row: Track) => (
      <PairCell
        label={label}
        labelSize={TABLE_LABEL}
        value={value ?? DASH}
        color={value != null ? INK : DIM}
        valueStyle={styles.table}
        style={at(tableX, row)}
      />
    );

    return (
      <>
        {/* Top strip — session and headlamp | speed | lap and position */}
        <View style={[at(left, top), styles.session]}>
          <ThemedText numberOfLines={1} style={styles.sessionText}>
            {mode ? SESSION_NAME[mode] : ""}
          </ThemedText>
          <LightsIcon high={flags.highBeam} color={headlampColor(flags, DIM)} size={24} />
        </View>
        <PairCell
          value={live ? String(d.speed) : DASH}
          color={live ? INK : DIM}
          valueStyle={styles.speed}
          style={at(centre, top)}
        />
        <PairCell
          label="Lap"
          labelSize="40%"
          value={lap}
          color={live ? INK : DIM}
          valueStyle={lap.length > 3 ? styles.lapLong : styles.lap}
          style={at(part(right, LAP_PILL.x, right.len * LAP_PILL.w), middle(top, LAP_PILL.h))}
        />
        <PairCell
          value={d.position ? `P${d.position}` : DASH}
          color={d.position ? INK : DIM}
          edge={EDGE.cyan}
          valueStyle={styles.pos}
          style={at(part(right, 1 - POS_TILE.w, right.len * POS_TILE.w), middle(top, POS_TILE.h))}
        />

        {/* Left group — tiles beside the temps-and-fuel table */}
        {tile("Boost", boost, boost === DASH ? DIM : INK, EDGE.green, rows[0], styles.tileLong)}
        {tile("Shift", suggested, suggested === DASH ? DIM : INK, EDGE.cyan, rows[1], styles.tileValue)}
        {tile(
          "Thr",
          live ? String(d.throttle) : DASH,
          live ? DataColor.throttle : DIM,
          EDGE.amber,
          rows[2],
          styles.tileValue,
        )}
        {tile("Brk", live ? String(d.brake) : DASH, live ? DataColor.brake : DIM, EDGE.white, rows[3], styles.tileValue)}

        {tableRow("Oil Temp", t ? String(Math.round(t.oilTemp)) : null, rows[0])}
        {tableRow("Water Temp", t ? String(Math.round(t.waterTemp)) : null, rows[1])}
        {tableRow("Fuel L. Lap", lastLapFuel != null ? lastLapFuel.toFixed(2) : null, rows[2])}
        {tableRow("Fuel", fuelLeft != null ? fuelLeft.toFixed(1) : null, rows[3])}

        {/* Driver-aid pills: TC and Rev Lim, ASM centred under them */}
        {aid("TC", flags.tcs, Palette.waiting, EDGE.red, at(part(left, AID.tc, aidW), aidRow1))}
        {aid("Rev Lim", flags.revLimit, DataColor.rpmRedline, EDGE.green, at(part(left, AID.revLim, aidW), aidRow1))}
        {aid("ASM", flags.asm, Palette.waiting, EDGE.blue, at(part(left, AID.asm, aidW), aidRow2))}

        {/* Centre — gear over the tyre box */}
        <PairCell value={gear} color={live ? INK : DIM} valueStyle={styles.gear} style={at(centre, main)} />
        <View style={[at(centre, tyre), styles.tyreBox]}>
          <View style={styles.crossV} />
          <View style={styles.crossH} />
          <View style={styles.quadRow}>
            {tyreCorner(0)}
            {tyreCorner(1)}
          </View>
          <View style={styles.quadRow}>
            {tyreCorner(2)}
            {tyreCorner(3)}
          </View>
          <View style={styles.tyreTab}>
            <ThemedText numberOfLines={1} style={styles.tyreTabText}>
              TYRE
            </ThemedText>
          </View>
        </View>

        {/* Right group — lap time over delta | best lap, then fuel per lap */}
        <PairCell
          label="Laptime"
          labelAt="top"
          value={lapTime(d.currentLapMs)}
          color={d.currentLapMs ? INK : DIM}
          valueStyle={styles.lapTime}
          style={[at(right, lapTimeY), joinStyle({ bottom: true })]}
        />
        <PairCell
          label="Time diff"
          labelAt="top"
          value={formatDiff(d.lapDeltaMs, 2)}
          color={d.lapDeltaMs != null ? deltaColor(d.lapDeltaMs, INK) : DIM}
          valueStyle={styles.diff}
          style={[at(diffX, deltaY), joinStyle({ top: true, right: true })]}
        />
        <PairCell
          label="Best Lap"
          labelAt="top"
          value={lapTime(d.bestLapMs)}
          color={d.bestLapMs ? INK : DIM}
          valueStyle={styles.best}
          style={[at(bestX, deltaY), joinStyle({ top: true, left: true })]}
        />
        <PairCell
          label="Fuel/Lap"
          labelSize="48%"
          value={perLap != null ? perLap.toFixed(2) : DASH}
          color={perLap != null ? INK : DIM}
          valueStyle={styles.fuelLap}
          style={at(part(right, FUEL_LAP.x, right.len * FUEL_LAP.w), middle(tyre, FUEL_LAP.h))}
        />

        {/* Bottom — fuel remaining as time and laps, under the centre and right groups */}
        <PairCell label="Fuel Rem" labelSize="24%" labelStyle={styles.remLabel} style={at(remX, rem)}>
          <View style={styles.remRow}>
            <ThemedText
              numberOfLines={1}
              style={[styles.rem, styles.remTime, fuel.countdownMs == null && styles.dim]}
            >
              {fuel.countdownMs != null ? formatCountdown(fuel.countdownMs) : DASH}
            </ThemedText>
            <ThemedText numberOfLines={1} style={[styles.rem, styles.remLaps, fuel.lapsLeft == null && styles.dim]}>
              {fuel.lapsLeft != null ? `${fuel.lapsLeft.toFixed(1)} laps` : DASH}
            </ThemedText>
          </View>
        </PairCell>
      </>
    );
  };

  return (
    <View style={styles.root}>
      <View style={styles.rpm}>
        <RpmBar rpm={d.rpm} minAlertRpm={d.minAlertRpm} maxAlertRpm={d.maxAlertRpm} slim={RPM_H} />
      </View>
      <View style={styles.grid} onLayout={onLayout}>
        {size ? renderGrid(size.w, size.h) : null}
      </View>
    </View>
  );
}

/*
 * Fixed sizes, checked against the widest value of each slot at the 750 × 350
 * stage: "-1.00" boost in a tile, "100.0" in the table, "12/20" lap,
 * "9:59.999" lap times, "+123.45" delta, "1:23:45" and "123.4 laps" fuel
 * remaining, "888" tyre temps.
 */
const BOLD: TextStyle = { fontFamily: Fonts.interBold, fontVariant: TABULAR };

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: PAIR.bg },
  dim: { color: DIM },

  rpm: { marginBottom: RPM_GAP },
  grid: { flex: 1, minHeight: 0 },

  session: { flexDirection: "row", alignItems: "center", paddingLeft: 20, gap: 12 },
  sessionText: {
    fontFamily: Fonts.interBold,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 0.3,
    width: 72,
    color: DataColor.slower,
  },
  speed: { ...BOLD, fontSize: 30, lineHeight: 34, letterSpacing: -0.5 },
  lap: { ...BOLD, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  lapLong: { ...BOLD, fontSize: 16, lineHeight: 20, letterSpacing: -0.3 },
  pos: { ...BOLD, fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },

  tileLabel: { fontSize: 11, lineHeight: 14 },
  tileValue: { ...BOLD, fontSize: 20, lineHeight: 24, letterSpacing: -0.3 },
  tileLong: { ...BOLD, fontSize: 15, lineHeight: 19, letterSpacing: -0.3 },
  table: { ...BOLD, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  aid: { ...BOLD, fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },

  gear: { ...BOLD, fontSize: 136, lineHeight: 142, letterSpacing: -3 },

  tyreBox: {
    borderWidth: PAIR_EDGE_W,
    borderColor: YELLOW,
    borderRadius: PAIR_RADIUS,
    backgroundColor: PAIR.bg,
    overflow: "hidden",
  },
  tyreTab: {
    position: "absolute",
    top: 0,
    left: TYRE_TAB.left,
    width: TYRE_TAB.width,
    height: TYRE_TAB.h,
    backgroundColor: YELLOW,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    justifyContent: "center",
  },
  tyreTabText: {
    fontFamily: Fonts.interBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.5,
    textAlign: "center",
    color: ON_YELLOW,
  },
  // The cross: vertical from under the tab, horizontal across the middle.
  crossV: { position: "absolute", left: "50%", top: TYRE_TAB.h, bottom: 0, width: 1, backgroundColor: GREY },
  crossH: { position: "absolute", top: "50%", left: 0, right: 0, height: 1, backgroundColor: GREY },
  quadRow: { flex: 1, flexDirection: "row" },
  // Temp in the outer corner, suspension travel against the cross.
  quad: { flex: 1, justifyContent: "space-between", paddingHorizontal: 5, paddingVertical: 1 },
  quadRear: { flexDirection: "column-reverse" },
  toLeft: { alignSelf: "flex-start" },
  toRight: { alignSelf: "flex-end" },
  tyreTemp: { ...BOLD, fontSize: 16, lineHeight: 19, letterSpacing: -0.2 },
  susp: { ...BOLD, fontSize: 17, lineHeight: 20, letterSpacing: -0.2 },

  lapTime: { ...BOLD, fontSize: 46, lineHeight: 50, letterSpacing: -0.8 },
  diff: { ...BOLD, fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  best: { ...BOLD, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  fuelLap: { ...BOLD, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },

  remLabel: { fontSize: 13 },
  remRow: { alignSelf: "stretch", flexDirection: "row", alignItems: "center" },
  rem: { ...BOLD, fontSize: 32, lineHeight: 36, letterSpacing: -0.5, color: INK, textAlign: "center" },
  remTime: { flex: 4 },
  remLaps: { flex: 5 },
});
