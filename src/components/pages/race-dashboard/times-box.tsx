import { StyleSheet, View } from "react-native";

import { BOX_PADDING, captionStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { DataColor, Palette, Space, Type } from "@/constants/theme";
import { formatLapTime } from "@/utils/formatLapTime";

/**
 * Current, last and best lap. The live lap is the larger figure; last and
 * best are secondary. Indigo marks the personal best.
 */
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
      <View style={[styles.timeCell, styles.currentCell]}>
        <ThemedText variant="labelMd" style={captionStyle}>
          Current
        </ThemedText>
        <View style={styles.valueSlot}>
          <ThemedText variant="readoutMd" numberOfLines={1} style={styles.current}>
            {formatLapTime(currentLapMs)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.timeCell}>
        <ThemedText variant="labelMd" style={captionStyle}>
          Last
        </ThemedText>
        <View style={styles.valueSlot}>
          <ThemedText variant="readoutSm" numberOfLines={1} style={styles.last}>
            {formatLapTime(lastLapMs)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.timeCell}>
        <ThemedText variant="labelMd" style={captionStyle}>
          Best
        </ThemedText>
        <View style={styles.valueSlot}>
          <ThemedText variant="readoutSm" numberOfLines={1} style={styles.best}>
            {formatLapTime(bestLapMs)}
          </ThemedText>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  timesBox: { flexDirection: "row", gap: Space.sm },
  // 4 : 3 : 3, so the larger live readout (M:SS.sss at 20px) fits the
  // dashboard's centre column beside the two 14px readouts.
  timeCell: { flex: 3, minWidth: 0, gap: Space.xs / 2 },
  currentCell: { flex: 4 },
  // Same height in every cell, values bottom-aligned, so the captions line up.
  valueSlot: { height: Type.readoutMd.lineHeight, justifyContent: "flex-end" },
  current: { color: Palette.onSurface },
  last: { color: Palette.onSurfaceMuted },
  best: { color: DataColor.best },
});
