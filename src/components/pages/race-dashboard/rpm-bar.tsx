import { StyleSheet, View } from "react-native";

import { boxLabelStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, Fonts, Palette } from "@/constants/theme";

const RPM_SEGMENTS = 44;
/** Unlit segment: a faint step up from the background. */
const OFF = alpha(Palette.surfaceContainerHighest, 0.85);

export function RpmBar({
  rpm,
  maxAlertRpm,
  minAlertRpm,
}: {
  rpm: number;
  maxAlertRpm: number;
  minAlertRpm: number;
}) {
  const pct = Math.max(0, Math.min(1, rpm / maxAlertRpm));
  const lit = Math.round(pct * RPM_SEGMENTS);
  const yellowFrac = minAlertRpm / maxAlertRpm;
  const redline = rpm > maxAlertRpm;

  return (
    <View style={styles.rpmRow}>
      <ThemedText style={styles.microLabel}>RPM</ThemedText>
      <View style={styles.rpmTrack}>
        {Array.from({ length: RPM_SEGMENTS }).map((_, i) => {
          const frac = (i + 1) / RPM_SEGMENTS;
          const on = i < lit;
          const color = redline ? Palette.error : frac > yellowFrac ? Palette.warning : Palette.primary;
          return (
            <View
              key={i}
              style={[styles.segment, { height: 10 + Math.round(frac * 16), backgroundColor: on ? color : OFF }]}
            />
          );
        })}
      </View>
      <ThemedText
        style={[
          styles.rpmValue,
          {
            color: pct > 0.92 ? Palette.error : pct > yellowFrac ? Palette.warning : Palette.onSurface,
          },
        ]}
      >
        {rpm.toLocaleString("en-US")}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  microLabel: { ...boxLabelStyle, color: Palette.onSurfaceVariant },
  rpmRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  rpmTrack: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 26,
  },
  segment: { flex: 1, borderRadius: 3 },
  rpmValue: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 22,
    lineHeight: 26,
    minWidth: 92,
    textAlign: "right",
  },
});
