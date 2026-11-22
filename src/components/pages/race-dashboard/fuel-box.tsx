import { StyleSheet, View } from "react-native";

import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, Palette, Radius, Type } from "@/constants/theme";

/** Readout color for a tank level: coral when low, amber when getting there. */
export function fuelLevelColor(percent: number): string {
  return percent <= 20 ? Palette.error : percent <= 35 ? Palette.warning : Palette.onSurface;
}

/**
 * Rounded fuel gauge with a tick at the 20% reserve line. Amber is the fuel
 * color; it turns coral once the tank (or the projection) is critical.
 */
export function FuelGauge({ percent, critical }: { percent: number; critical: boolean }) {
  return (
    <View style={styles.fuelTrack}>
      <View
        style={[
          styles.fuelFill,
          {
            width: `${Math.max(0, Math.min(100, percent))}%`,
            backgroundColor: critical ? Palette.error : Palette.warning,
          },
        ]}
      />
      <View style={styles.fuelReserve} />
    </View>
  );
}

export function FuelBox({
  currentFuelPercent,
}: {
  currentFuelPercent: number;
}) {
  const fuelColor = fuelLevelColor(currentFuelPercent);

  return (
    <Box
      hue="fuel"
      label="FUEL"
      right={
        <View style={styles.baseline}>
          <ThemedText style={[styles.fuelValue, { color: fuelColor }]}>
            {Math.round(currentFuelPercent)}
          </ThemedText>
          <ThemedText style={styles.ofValue}>%</ThemedText>
        </View>
      }
      style={{ flex: 1, justifyContent: "space-between" }}
    >
      <FuelGauge percent={currentFuelPercent} critical={currentFuelPercent <= 20} />
    </Box>
  );
}

const styles = StyleSheet.create({
  baseline: { flexDirection: "row", alignItems: "baseline", gap: 2 },
  fuelValue: { ...Type.monoLg },
  ofValue: { ...Type.monoSm, color: Palette.onSurfaceVariant },
  fuelTrack: {
    height: 8,
    flexDirection: "row",
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.surfaceContainerHighest, 0.9),
    overflow: "hidden",
  },
  fuelFill: { height: "100%", borderRadius: Radius.full },
  fuelReserve: {
    position: "absolute",
    left: "20%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: alpha(Palette.onSurface, 0.22),
  },
});
