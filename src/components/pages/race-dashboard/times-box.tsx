import { StyleSheet, View } from "react-native";

import { boxLabelStyle, BOX_PADDING } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { Fonts, HUE, Palette } from "@/constants/theme";
import { formatLapTime } from "@/utils/formatLapTime";

export function TimesBox({
  currentLapMs,
  lastLapMs,
  bestLapMs,
}: {
  currentLapMs: number;
  lastLapMs: number | null;
  bestLapMs: number | null;
}) {
  return (
    <GlassCard padding={BOX_PADDING} style={styles.timesBox}>
      <View style={styles.timeCell}>
        <ThemedText style={[styles.boxLabel, { color: HUE.times.label }]}>CURRENT</ThemedText>
        <ThemedText numberOfLines={1} style={styles.timeValue}>
          {formatLapTime(currentLapMs)}
        </ThemedText>
      </View>
      <View style={styles.timeCell}>
        <ThemedText style={[styles.boxLabel, { color: Palette.onSurfaceVariant }]}>LAST</ThemedText>
        <ThemedText numberOfLines={1} style={[styles.timeValue, { color: Palette.onSurfaceVariant }]}>
          {formatLapTime(lastLapMs)}
        </ThemedText>
      </View>
      {/* Violet is reserved for the personal best. */}
      <View style={styles.timeCell}>
        <ThemedText style={[styles.boxLabel, { color: Palette.tertiary }]}>BEST</ThemedText>
        <ThemedText numberOfLines={1} style={[styles.timeValue, { color: Palette.tertiary }]}>
          {formatLapTime(bestLapMs)}
        </ThemedText>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  boxLabel: boxLabelStyle,
  timesBox: { flexDirection: "row", gap: 8 },
  timeCell: { flex: 1, minWidth: 0, gap: 2 },
  // 14px so three M:SS.sss readouts (or the --:--.--- placeholder) fit side
  // by side in the centre column of the stage.
  timeValue: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 14,
    lineHeight: 20,
    color: Palette.onSurface,
  },
});
