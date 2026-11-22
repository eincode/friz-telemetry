import { StyleSheet, View } from "react-native";

import { boxLabelStyle, BOX_PADDING } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { Fonts, HUE, Palette, Type } from "@/constants/theme";

export function GearSpeedBox({
  currentSpeed,
  currentGear,
}: {
  currentSpeed: number;
  currentGear: number;
}) {
  return (
    <GlassCard padding={BOX_PADDING} style={styles.driveBox}>
      <View style={styles.group}>
        <ThemedText style={styles.boxLabel}>GEAR</ThemedText>
        <ThemedText style={styles.gear}>{currentGear < 1 ? "R" : currentGear}</ThemedText>
      </View>
      <View style={styles.group}>
        <ThemedText style={styles.boxLabel}>SPEED</ThemedText>
        <View style={styles.baseline}>
          <ThemedText style={styles.speed}>{Math.round(currentSpeed)}</ThemedText>
          <ThemedText style={styles.speedUnit}>KM/H</ThemedText>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  driveBox: {
    flex: 1,
    minHeight: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  group: { alignItems: "center" },
  boxLabel: { ...boxLabelStyle, color: HUE.drive.label },
  // The display-gear role, scaled up: it is the one hero figure on the page.
  gear: {
    ...Type.displayGear,
    fontSize: 100,
    lineHeight: 106,
    letterSpacing: -2,
    color: Palette.onSurface,
  },
  baseline: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  speed: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -1,
    color: Palette.onSurface,
  },
  speedUnit: { ...boxLabelStyle, color: Palette.onSurfaceVariant },
});
