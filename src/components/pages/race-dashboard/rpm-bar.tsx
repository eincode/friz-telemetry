import { StyleSheet, View } from "react-native";

import { captionStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, DataColor, Palette, Radius, Space } from "@/constants/theme";

const RPM_SEGMENTS = 44;
/** Unlit segment: a borderless tonal step up from the glass. */
const OFF = alpha(Palette.onSurface, 0.08);
/** Lit segments below the shift window: the active indigo fill. */
const LIT = DataColor.rpm;

/**
 * Segmented rev bar: indigo while revving, amber (caution) in the shift
 * window, red once past the limiter — the same hues as everywhere else.
 */
export function RpmBar({
  rpm,
  maxAlertRpm,
  minAlertRpm,
  showValue = true,
  slim,
}: {
  rpm: number;
  maxAlertRpm: number;
  minAlertRpm: number;
  /** Off where the page shows RPM in a box of its own (View 2). */
  showValue?: boolean;
  /**
   * Height in dp of a slim strip: equal-height segments with no caption and
   * no value, for views that only want a thin bar across the top (View 8).
   */
  slim?: number;
}) {
  const pct = Math.max(0, Math.min(1, rpm / maxAlertRpm));
  const lit = Math.round(pct * RPM_SEGMENTS);
  const yellowFrac = minAlertRpm / maxAlertRpm;
  const redline = rpm > maxAlertRpm;

  const segments = Array.from({ length: RPM_SEGMENTS }).map((_, i) => {
    const frac = (i + 1) / RPM_SEGMENTS;
    const on = i < lit;
    const color = redline ? DataColor.rpmRedline : frac > yellowFrac ? DataColor.rpmShift : LIT;
    const height = slim ?? 10 + Math.round(frac * 16);
    return <View key={i} style={[styles.segment, { height, backgroundColor: on ? color : OFF }]} />;
  });

  if (slim != null) {
    return <View style={[styles.rpmTrack, { flex: 0, height: slim }]}>{segments}</View>;
  }

  return (
    <View style={styles.rpmRow}>
      <ThemedText variant="labelMd" style={[captionStyle, styles.label]}>
        RPM
      </ThemedText>
      <View style={styles.rpmTrack}>{segments}</View>
      {showValue ? (
        <ThemedText
          variant="readoutMd"
          style={[
            styles.rpmValue,
            {
              color: pct > 0.92 ? DataColor.rpmRedline : pct > yellowFrac ? DataColor.rpmShift : Palette.onSurface,
            },
          ]}
        >
          {rpm.toLocaleString("en-US")}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rpmRow: { flexDirection: "row", alignItems: "center", gap: Space.md },
  label: { width: 28 },
  rpmTrack: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 26,
  },
  segment: { flex: 1, borderRadius: Radius.sm },
  // Fixed width, right-aligned: "9,850" → "10,200" never moves the bar.
  rpmValue: { width: 80, textAlign: "right" },
});
