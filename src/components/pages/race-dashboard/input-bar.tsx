import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { BOX_PADDING, captionStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { alpha, DataColor, Palette, Radius, Space } from "@/constants/theme";

/** Pedal fills: green throttle, red brake, easing in from the left. */
export const PEDAL_FILL: Record<"brake" | "throttle", [string, string]> = {
  throttle: [alpha(DataColor.throttle, 0.5), DataColor.throttle],
  brake: [alpha(DataColor.brake, 0.5), DataColor.brake],
};

/** Unlit track behind a pedal fill. */
export const PEDAL_TRACK = alpha(Palette.onSurface, 0.08);

export function InputBar({
  label,
  value,
  colors,
}: {
  label: string;
  value: number;
  colors: [string, string];
}) {
  const pct = Math.round(value);
  return (
    <GlassCard
      padding={BOX_PADDING}
      style={styles.inputBox}
      accessible
      accessibilityLabel={`${label} ${pct} percent`}
    >
      <View style={styles.inputHead}>
        <ThemedText variant="labelMd" style={captionStyle}>
          {label}
        </ThemedText>
        <ThemedText variant="readoutMd" style={styles.inputValue}>
          {pct}%
        </ThemedText>
      </View>
      <View style={styles.inputTrack}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.inputFill, { width: `${Math.max(0, Math.min(100, value))}%` }]}
        />
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  inputBox: { flex: 1, minHeight: 0, gap: Space.sm },
  inputHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  // Fixed width, right-aligned: "5%" → "100%" never moves.
  inputValue: { minWidth: 56, textAlign: "right", color: Palette.onSurface },
  inputTrack: {
    flex: 1,
    minHeight: 8,
    flexDirection: "row",
    borderRadius: Radius.sm,
    backgroundColor: PEDAL_TRACK,
    overflow: "hidden",
  },
  inputFill: { height: "100%", borderRadius: Radius.sm },
});
