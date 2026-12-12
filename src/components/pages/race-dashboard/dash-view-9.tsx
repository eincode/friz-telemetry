import { memo, useId, useMemo } from "react";
import { StyleSheet, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import type { TyreCorner } from "@/app/RaceDashboard";
import {
  DASH,
  deltaColor,
  formatBoost,
  formatDiff,
  formatLapCount,
  formatOilPressure,
  formatSuggestedGear,
  headlampColor,
  lapTime,
  LightsIcon,
  predictedLapMs,
  readFlags,
  rpmColor,
  SESSION_NAME,
  suspensionMm,
  tankUnits,
  tracks,
  tyreGaugeFraction,
  useMeasuredSize,
  type Track,
  formatGear,
} from "@/components/pages/race-dashboard/dash-shared";
import { ThemedText } from "@/components/themed-text";
import { BANDS, Fonts, Palette, TABULAR, tyreBand } from "@/constants/theme";
import { useFuelProjection } from "@/hooks/use-fuel-projection";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { useOverlayStore } from "@/store/overlayStore";

/*
 * View 9 — a GT3-style dash with no boxes: orange captions over big white
 * figures straight on black. Boost, TCS, shift, ASM and oil pressure across
 * the top; predicted lap, delta, last lap, laps and temps on the left; RPM,
 * a huge orange gear and speed down the centre; tyre data (suspension travel
 * over temp beside four temp gauges) and fuel on the right; session and
 * position bottom-left, headlamp bottom-right. Thin orange swooshes sit above
 * and below the side panels.
 */

const BG = "#000000";
const INK = "#ffffff";
const DIM = "#6b707b";
/** The dash's one orange: every caption, the gear, the swooshes and oil pressure. */
const ORANGE = "#f5a623";
const BLUE = "#2f6bff";
const SALMON = "#f4a08c";
const CYAN = "#22d3ee";
/** Unfilled part of a tyre-temp gauge. */
const GAUGE_TRACK = "#1a1a1a";

/** Left panel | centre | right panel. */
const COLS = [37, 26, 37];
const GAP_X = 8;
/** Top strip, top swooshes, main block, bottom swooshes, bottom row (sums to the 350 dp stage). */
const ROWS = [42, 14, 246, 14, 34];
/** Panel text sits this far in from the screen edge and from the centre column. */
const PAD_OUT = 14;
const PAD_IN = 6;
/** The top strip spans this middle slice of the width, leaving the corners empty. */
const STRIP = { x: 0.24, w: 0.52 };

/** Left panel: predicted lap, delta, last lap | laps, water | oil temp. */
const LEFT_ROWS = [60, 56, 50, 50];
/** Last-lap column | laps column. */
const LAST_LAP_COLS = [60, 40];
/** Centre: RPM label, RPM, gear, speed, SPEED label. */
const CENTRE_ROWS = [16, 40, 178, 40, 16];
/** Right panel: TYRE DATA, front tyres, rear tyres, fuel laps | level, fuel last lap. */
const RIGHT_ROWS = [16, 56, 56, 46, 46];
const ROW_GAP = 8;
const RIGHT_GAP = 5;

/** Temp gauges: width, gap between the two of an axle, gap to the corner text, vertical inset. */
const GAUGE = { w: 18, gap: 14, textGap: 12, inset: 3 };

/** Swooshes: share of their column they span (from its outer edge), and their sag and peak thickness. */
const SWOOSH = { from: 0.22, to: 0.98, sag: 6, thick: 2.5 };

/** GT7's per-wheel arrays run FL, FR, RL, RR. */
const CORNERS: TyreCorner[] = ["FL", "FR", "RL", "RR"];

/** Absolute placement in the grid; untyped so it fits both View and Text styles. */
const at = (x: Track, y: Track) => ({
  position: "absolute" as const,
  left: x.at,
  top: y.at,
  width: x.len,
  height: y.len,
});

/** A track inset by `start` and `end`. */
const inset = (t: Track, start: number, end: number): Track => ({ at: t.at + start, len: t.len - start - end });

/**
 * One swoosh as a filled crescent: two cubic arcs that share their ends, so
 * it is thickest in the middle and tapers to nothing. The ends sit on the
 * panel side of the band (`below` flips it for the swooshes under a panel).
 */
function swooshPath(w: number, h: number, below: boolean) {
  const y = (v: number) => Math.round((below ? h - v : v) * 2) / 2;
  const end = h - 1.5;
  // A cubic with both handles at the same height reaches 3/4 of the way to them at its midpoint.
  const outer = end - SWOOSH.sag / 0.75;
  const inner = end - (SWOOSH.sag - SWOOSH.thick) / 0.75;
  const a = w * 0.25;
  const b = w * 0.75;
  return (
    `M0 ${y(end)}C${a} ${y(outer)} ${b} ${y(outer)} ${w} ${y(end)}` +
    `C${b} ${y(inner)} ${a} ${y(inner)} 0 ${y(end)}Z`
  );
}

/**
 * A swoosh, brighter in the centre. Static: memoised on its size alone, so
 * the per-packet re-renders never touch it.
 */
const Swoosh = memo(function Swoosh({ w, h, below }: { w: number; h: number; below: boolean }) {
  const d = useMemo(() => swooshPath(w, h, below), [w, h, below]);
  // Gradient ids are document-wide on web, so each swoosh gets its own.
  const gradientId = `swoosh${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width={w} height={h} pointerEvents="none">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={ORANGE} stopOpacity={0.2} />
          <Stop offset="0.5" stopColor={ORANGE} stopOpacity={0.85} />
          <Stop offset="1" stopColor={ORANGE} stopOpacity={0.2} />
        </LinearGradient>
      </Defs>
      <Path d={d} fill={`url(#${gradientId})`} />
    </Svg>
  );
});

/** An orange caption over a value, both aligned to `align`. */
function Pair({
  label,
  value,
  color,
  valueStyle,
  align = "center",
  style,
}: {
  label: string;
  value: string;
  color: string;
  valueStyle: TextStyle;
  align?: "left" | "center" | "right";
  style: ViewStyle;
}) {
  const textAlign = { textAlign: align } as const;
  return (
    <View style={style}>
      <ThemedText numberOfLines={1} style={[styles.label, textAlign]}>
        {label}
      </ThemedText>
      <ThemedText numberOfLines={1} style={[valueStyle, textAlign, { color }]}>
        {value}
      </ThemedText>
    </View>
  );
}

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView9() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const mode = useOverlayStore((s) => s.mode);
  const flags = readFlags(t);
  const fuel = useFuelProjection({ fuel: d.fuel, lastLapMs: d.lastLapMs, bestLapMs: d.bestLapMs });
  const { size, onLayout } = useMeasuredSize();

  const live = t != null;
  const gear = !live ? DASH : formatGear(d.gear);
  const boost = formatBoost(t, flags);
  const suggested = formatSuggestedGear(t);
  const predicted = live ? predictedLapMs(d.lapDeltaRefMs, d.lapDeltaMs) : null;
  const lap = live ? formatLapCount(d.lap, d.lapOf) : DASH;
  const fuelLeft = tankUnits(live ? d.fuel : null, t);
  const lastLapFuel = tankUnits(fuel.lastLap, t);

  /** A driver aid: "ON" in amber while it is cutting in, else a dim dash. */
  const aid = (on: boolean) => ({ value: on ? "ON" : DASH, color: on ? Palette.waiting : DIM });

  const renderGrid = (w: number, h: number) => {
    const [left, centre, right] = tracks(COLS, w, GAP_X);
    const [top, swooshTop, main, swooshBottom, bottom] = tracks(ROWS, h, 0);
    const strip = tracks([1, 1, 1, 1, 1], w * STRIP.w, 0, w * STRIP.x);

    // Panel text areas, inset from the screen edge and the centre column.
    const leftX = inset(left, PAD_OUT, PAD_IN);
    const rightX = inset(right, PAD_IN, PAD_OUT);

    // Left panel
    const [predY, deltaY, lastY, tempY] = tracks(LEFT_ROWS, main.len, ROW_GAP, main.at);
    const [lastLapX, lapsX] = tracks(LAST_LAP_COLS, leftX.len, ROW_GAP, leftX.at);
    const [waterX, oilX] = tracks([1, 1], leftX.len, ROW_GAP, leftX.at);

    // Centre, from the top of the panels to the bottom of the stage
    const centreY: Track = { at: main.at, len: h - main.at };
    const [rpmLabelY, rpmY, gearY, speedY, speedLabelY] = tracks(CENTRE_ROWS, centreY.len, 0, centreY.at);

    // Right panel
    const [tyreLabelY, frontY, rearY, fuelY, fuelLastY] = tracks(RIGHT_ROWS, main.len, RIGHT_GAP, main.at);
    const mid = rightX.at + rightX.len / 2;
    const gaugeL: Track = { at: mid - GAUGE.gap / 2 - GAUGE.w, len: GAUGE.w };
    const gaugeR: Track = { at: mid + GAUGE.gap / 2, len: GAUGE.w };
    const cornerL: Track = { at: rightX.at, len: gaugeL.at - GAUGE.textGap - rightX.at };
    const cornerR: Track = {
      at: gaugeR.at + GAUGE.w + GAUGE.textGap,
      len: rightX.at + rightX.len - (gaugeR.at + GAUGE.w + GAUGE.textGap),
    };
    const [fuelLapsX, fuelLevelX] = tracks([1, 1], rightX.len, ROW_GAP, rightX.at);

    // Swooshes, biased towards the centre as in the reference
    const swooshW = left.len * (SWOOSH.to - SWOOSH.from);
    const swooshL: Track = { at: left.at + left.len * SWOOSH.from, len: swooshW };
    const swooshR: Track = { at: right.at + right.len * (1 - SWOOSH.to), len: swooshW };

    /** One tyre: suspension travel over its band-coloured temp, right-aligned as in the reference. */
    const tyre = (i: number, x: Track, y: Track) => {
      const temp = d.tyreTemps[CORNERS[i]];
      return (
        <View key={`t${i}`} style={[at(x, y), styles.tyre]}>
          <ThemedText numberOfLines={1} style={[styles.tyreValue, { color: live ? CYAN : DIM }]}>
            {suspensionMm(t, i)}
          </ThemedText>
          <ThemedText
            numberOfLines={1}
            style={[styles.tyreValue, { color: live ? BANDS[tyreBand(temp)].label : DIM }]}
          >
            {live ? String(temp) : DASH}
          </ThemedText>
        </View>
      );
    };

    /** A tyre-temp gauge: a dark track filled from the bottom in the temp band's colour. */
    const gauge = (i: number, x: Track, row: Track) => {
      const y = inset(row, GAUGE.inset, GAUGE.inset);
      const temp = d.tyreTemps[CORNERS[i]];
      const fill = live ? Math.round(y.len * tyreGaugeFraction(temp)) : 0;
      return (
        <View key={`g${i}`} style={[at(x, y), styles.gauge]}>
          <View style={[styles.gaugeFill, { height: fill, backgroundColor: BANDS[tyreBand(temp)].label }]} />
        </View>
      );
    };

    return (
      <>
        {/* Top strip — five pairs across the middle, brand corners left empty */}
        <Pair
          label="BOOST"
          value={boost}
          color={boost === DASH ? DIM : BLUE}
          valueStyle={styles.strip}
          style={at(strip[0], top)}
        />
        <Pair label="TCS" {...aid(flags.tcs)} valueStyle={styles.strip} style={at(strip[1], top)} />
        <Pair
          label="SHIFT"
          value={suggested}
          color={suggested === DASH ? DIM : SALMON}
          valueStyle={styles.strip}
          style={at(strip[2], top)}
        />
        <Pair label="ASM" {...aid(flags.asm)} valueStyle={styles.strip} style={at(strip[3], top)} />
        <Pair
          label="OIL P"
          value={formatOilPressure(t)}
          color={live ? ORANGE : DIM}
          valueStyle={styles.strip}
          style={at(strip[4], top)}
        />

        {/* Swooshes above and below each side panel */}
        <View style={at(swooshL, swooshTop)}>
          <Swoosh w={swooshL.len} h={swooshTop.len} below={false} />
        </View>
        <View style={at(swooshR, swooshTop)}>
          <Swoosh w={swooshR.len} h={swooshTop.len} below={false} />
        </View>
        <View style={at(swooshL, swooshBottom)}>
          <Swoosh w={swooshL.len} h={swooshBottom.len} below />
        </View>
        <View style={at(swooshR, swooshBottom)}>
          <Swoosh w={swooshR.len} h={swooshBottom.len} below />
        </View>

        {/* Left panel */}
        <Pair
          label="PREDICTED LAPTIME"
          value={predicted != null ? lapTime(predicted) : DASH}
          color={predicted != null ? INK : DIM}
          valueStyle={styles.predicted}
          style={at(leftX, predY)}
        />
        <Pair
          label="LAP DELTA"
          value={live ? formatDiff(d.lapDeltaMs, 2) : DASH}
          color={live && d.lapDeltaMs != null ? deltaColor(d.lapDeltaMs, INK) : DIM}
          valueStyle={styles.delta}
          style={at(leftX, deltaY)}
        />
        <Pair
          label="LAST LAP"
          value={live ? lapTime(d.lastLapMs) : DASH}
          color={live && d.lastLapMs ? INK : DIM}
          valueStyle={styles.value}
          align="left"
          style={at(lastLapX, lastY)}
        />
        <Pair
          label="LAPS"
          value={lap}
          color={live ? INK : DIM}
          valueStyle={lap.length > 3 ? styles.valueLong : styles.value}
          align="right"
          style={at(lapsX, lastY)}
        />
        <Pair
          label="WATER TEMP"
          value={t ? String(Math.round(t.waterTemp)) : DASH}
          color={live ? INK : DIM}
          valueStyle={styles.value}
          style={at(waterX, tempY)}
        />
        <Pair
          label="OIL TEMP"
          value={t ? String(Math.round(t.oilTemp)) : DASH}
          color={live ? INK : DIM}
          valueStyle={styles.value}
          style={at(oilX, tempY)}
        />

        {/* Centre — RPM over a huge gear over speed */}
        <ThemedText numberOfLines={1} style={[styles.label, styles.centred, at(centre, rpmLabelY)]}>
          RPM
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          style={[styles.centreValue, at(centre, rpmY), { color: live ? rpmColor(d, flags, INK) : DIM }]}
        >
          {live ? String(d.rpm) : DASH}
        </ThemedText>
        <View style={[at(centre, gearY), styles.gearBox]}>
          <ThemedText numberOfLines={1} style={[styles.gear, { color: live ? ORANGE : DIM }]}>
            {gear}
          </ThemedText>
        </View>
        <ThemedText numberOfLines={1} style={[styles.centreValue, at(centre, speedY), { color: live ? INK : DIM }]}>
          {live ? String(d.speed) : DASH}
        </ThemedText>
        <ThemedText numberOfLines={1} style={[styles.label, styles.centred, at(centre, speedLabelY)]}>
          SPEED
        </ThemedText>

        {/* Right panel — tyre data, then fuel */}
        <ThemedText numberOfLines={1} style={[styles.label, styles.centred, at(rightX, tyreLabelY)]}>
          TYRE DATA
        </ThemedText>
        {tyre(0, cornerL, frontY)}
        {gauge(0, gaugeL, frontY)}
        {gauge(1, gaugeR, frontY)}
        {tyre(1, cornerR, frontY)}
        {tyre(2, cornerL, rearY)}
        {gauge(2, gaugeL, rearY)}
        {gauge(3, gaugeR, rearY)}
        {tyre(3, cornerR, rearY)}
        <Pair
          label="FUEL LAPS"
          value={live && fuel.lapsLeft != null ? fuel.lapsLeft.toFixed(1) : DASH}
          color={live && fuel.lapsLeft != null ? INK : DIM}
          valueStyle={styles.value}
          style={at(fuelLapsX, fuelY)}
        />
        <Pair
          label="FUEL LEVEL"
          value={fuelLeft != null ? fuelLeft.toFixed(1) : DASH}
          color={fuelLeft != null ? INK : DIM}
          valueStyle={styles.value}
          style={at(fuelLevelX, fuelY)}
        />
        <Pair
          label="FUEL LAST LAP"
          value={live && lastLapFuel != null ? lastLapFuel.toFixed(2) : DASH}
          color={live && lastLapFuel != null ? INK : DIM}
          valueStyle={styles.value}
          style={at(rightX, fuelLastY)}
        />

        {/* Bottom row — session and position | headlamp */}
        <View style={[at(leftX, bottom), styles.bottomRow]}>
          <ThemedText numberOfLines={1} style={styles.session}>
            {mode ? `${SESSION_NAME[mode]} ` : ""}
            <ThemedText style={[styles.session, { color: d.position ? INK : DIM }]}>
              {d.position ? `P${d.position}` : DASH}
            </ThemedText>
          </ThemedText>
        </View>
        <View style={[at(rightX, bottom), styles.bottomRow, styles.lights]}>
          <LightsIcon high={flags.highBeam} color={headlampColor(flags, DIM)} size={30} />
        </View>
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
 * stage: "-1.00" boost and "99.9" oil pressure in the top strip, "19:59.999"
 * predicted and last lap, "+999.99" delta, "123/200" laps, "12345" RPM,
 * "-100" suspension, "999.9" fuel and "PRACTICE P16" bottom-left.
 */
const BOLD: TextStyle = { fontFamily: Fonts.interBold, fontVariant: TABULAR };

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: BG },

  label: {
    fontFamily: Fonts.interSemiBold,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 0.3,
    color: ORANGE,
  },
  centred: { textAlign: "center" },

  strip: { ...BOLD, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },

  predicted: { ...BOLD, fontSize: 38, lineHeight: 42, letterSpacing: -0.8 },
  delta: { ...BOLD, fontSize: 34, lineHeight: 38, letterSpacing: -0.6 },
  value: { ...BOLD, fontSize: 26, lineHeight: 30, letterSpacing: -0.4 },
  // Same line height as `value`, so "12/20" sits level with the last lap.
  valueLong: { ...BOLD, fontSize: 20, lineHeight: 30, letterSpacing: -0.3 },

  centreValue: { ...BOLD, fontSize: 36, lineHeight: 40, letterSpacing: -0.6, textAlign: "center" },
  gearBox: { alignItems: "center", justifyContent: "center" },
  gear: { ...BOLD, fontSize: 160, lineHeight: 166, letterSpacing: -3 },

  tyre: { justifyContent: "center", alignItems: "flex-end" },
  tyreValue: { ...BOLD, fontSize: 24, lineHeight: 27, letterSpacing: -0.3 },
  gauge: { backgroundColor: GAUGE_TRACK, justifyContent: "flex-end", overflow: "hidden" },
  gaugeFill: { alignSelf: "stretch" },

  bottomRow: { justifyContent: "center" },
  session: { fontFamily: Fonts.interBold, fontSize: 22, lineHeight: 26, letterSpacing: 0.2, color: ORANGE },
  lights: { alignItems: "flex-end" },
});
