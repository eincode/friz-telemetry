import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { SkeletonCard } from "@/components/ui/driver-card";
import { Sweep } from "@/components/ui/sweep";
import { alpha, Palette, Radius, Space } from "@/constants/theme";

const COLUMNS = 4;

export function DriverLoading() {
  return (
    <>
      <View style={styles.grid}>
        {Array.from({ length: COLUMNS }).map((_, i) => (
          <View key={i} style={styles.gridCell}>
            <SkeletonCard />
          </View>
        ))}
      </View>
      <View style={styles.scanRow}>
        <ThemedText variant="bodyMd" style={styles.scanLabel}>
          Scanning the driver registry…
        </ThemedText>
        <View style={styles.scanTrack}>
          <Sweep
            width="38%"
            height="100%"
            colors={[
              "transparent",
              alpha(Palette.primary, 0.7),
              "transparent",
            ]}
            active
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, flexDirection: "row", gap: Space.lg },
  gridCell: { flex: 1 },
  scanLabel: { color: Palette.onSurfaceVariant },
  scanRow: { flexDirection: "row", alignItems: "center", gap: Space.lg },
  scanTrack: {
    flex: 1,
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.8),
    overflow: "hidden",
  },
});
