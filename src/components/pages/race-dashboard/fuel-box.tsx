import { StyleSheet, View } from "react-native";

import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, DataColor, Palette, Radius, Space } from "@/constants/theme";

/** Below this tank level fuel reads as low (amber caution). */
const LOW_FUEL_PERCENT = 20;

/** Readout color for a tank level: amber caution when low, neutral otherwise. */
export function fuelLevelColor(percent: number): string {
  return percent <= LOW_FUEL_PERCENT ? DataColor.caution : Palette.onSurface;
}

/**
 * Fuel gauge with a tick at the 20% reserve line. The fill is neutral and
 * turns amber (caution) once the tank — or the projection — runs low.
 */
export function FuelGauge({ percent, critical }: { percent: number; critical: boolean }) {
  return (
    <View style={styles.fuelTrack}>
      <View
        style={[
          styles.fuelFill,
          {
            width: `${Math.max(0, Math.min(100, percent))}%`,
            backgroundColor: critical ? DataColor.caution : Palette.onSurfaceMuted,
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
      label="Fuel"
      right={
        <View style={styles.baseline}>
          <ThemedText variant="readoutMd" style={[styles.fuelValue, { color: fuelColor }]}>
            {Math.round(currentFuelPercent)}
          </ThemedText>
          <ThemedText variant="labelMd" style={styles.unit}>
            %
          </ThemedText>
        </View>
      }
      style={{ flex: 1, justifyContent: "space-between" }}
    >
      <FuelGauge percent={currentFuelPercent} critical={currentFuelPercent <= LOW_FUEL_PERCENT} />
    </Box>
  );
}

const styles = StyleSheet.create({
  baseline: { flexDirection: "row", alignItems: "baseline", gap: Space.xs / 2 },
  // Fixed width, right-aligned: "100" → "9" never shifts the % sign.
  fuelValue: { minWidth: 40, textAlign: "right" },
  unit: { color: Palette.onSurfaceMuted },
  fuelTrack: {
    height: 10,
    flexDirection: "row",
    borderRadius: Radius.sm,
    backgroundColor: alpha(Palette.onSurface, 0.08),
    overflow: "hidden",
  },
  fuelFill: { height: "100%", borderRadius: Radius.sm },
  fuelReserve: {
    position: "absolute",
    left: "20%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: alpha(Palette.onSurface, 0.3),
  },
});
