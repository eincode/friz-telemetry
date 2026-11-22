import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { boxLabelStyle, BOX_PADDING } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { alpha, Fonts, HUE, Palette, Radius } from "@/constants/theme";

/** Soft pedal fills: emerald throttle, coral brake, easing in from the left. */
export const PEDAL_FILL: Record<"brake" | "throttle", [string, string]> = {
  throttle: [alpha(Palette.secondary, 0.5), Palette.secondary],
  brake: [alpha(Palette.error, 0.5), Palette.error],
};

export function InputBar({
  hue,
  label,
  value,
  colors,
}: {
  hue: "brake" | "throttle";
  label: string;
  value: number;
  colors: [string, string];
}) {
  return (
    <GlassCard padding={BOX_PADDING} style={styles.inputBox}>
      <View style={styles.inputHead}>
        <ThemedText style={[styles.boxLabel, { color: HUE[hue].label }]}>{label}</ThemedText>
        <ThemedText style={styles.inputValue}>{Math.round(value)}%</ThemedText>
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
  inputBox: { flex: 1, minHeight: 0, gap: 6 },
  boxLabel: boxLabelStyle,
  inputHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  inputValue: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 20,
    lineHeight: 24,
    color: Palette.onSurface,
  },
  inputTrack: {
    flex: 1,
    minHeight: 8,
    flexDirection: "row",
    borderRadius: Radius.sm,
    backgroundColor: alpha(Palette.surfaceContainerHighest, 0.9),
    overflow: "hidden",
  },
  inputFill: { height: "100%", borderRadius: Radius.sm },
});
