import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { alpha, Palette } from "@/constants/theme";

/**
 * Decorative telemetry trace behind the welcome screen: a soft, low-contrast
 * indigo curve over a faded fill, with a fainter second trace for depth.
 * Static — built once at module load, never re-renders with telemetry.
 */

/** Catmull-Rom → cubic Bézier, so the trace reads as a smooth signal. */
function smoothPath(points: readonly (readonly [number, number])[]): string {
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

const MAIN = [
  [0, 30], [8, 24], [16, 27], [25, 17], [34, 21], [43, 12], [52, 18],
  [61, 14], [70, 23], [79, 18], [88, 25], [100, 21],
] as const;

const ECHO = [
  [0, 34], [10, 31], [21, 33], [32, 27], [44, 29], [56, 24], [68, 29],
  [80, 26], [91, 30], [100, 28],
] as const;

const MAIN_LINE = smoothPath(MAIN);
const MAIN_FILL = `${MAIN_LINE} L100,40 L0,40 Z`;
const ECHO_LINE = smoothPath(ECHO);

export function AmbientGraph() {
  return (
    <View pointerEvents="none" style={styles.ambient}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="ambientFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={Palette.primary} stopOpacity={0.10} />
            <Stop offset="1" stopColor={Palette.primary} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={MAIN_FILL} fill="url(#ambientFill)" />
        <Path
          d={ECHO_LINE}
          fill="none"
          stroke={alpha(Palette.onSurfaceDim, 0.14)}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
        <Path
          d={MAIN_LINE}
          fill="none"
          stroke={alpha(Palette.primaryText, 0.30)}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  ambient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "58%",
  },
});
