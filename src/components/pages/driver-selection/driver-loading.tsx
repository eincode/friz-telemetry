import { View } from "react-native";

import { gridStyles as styles } from "@/components/pages/driver-selection/driver-selection";
import { ThemedText } from "@/components/themed-text";
import { SkeletonCard } from "@/components/ui/driver-card";

const PLACEHOLDERS = 4;

/**
 * Loading state: skeletons in exactly the populated grid's row, cell width
 * and footer slot, so nothing shifts when the registry arrives.
 */
export function DriverLoading() {
  return (
    <>
      <View
        // Clipped like the populated ScrollView when cards exceed the width.
        style={[styles.scroll, styles.row, { flexDirection: "row", overflow: "hidden" }]}
        accessibilityLabel="Loading drivers"
      >
        {Array.from({ length: PLACEHOLDERS }).map((_, i) => (
          <View key={i} style={styles.cell}>
            <SkeletonCard />
          </View>
        ))}
      </View>
      <View style={styles.footer}>
        <ThemedText variant="labelMd" style={styles.footerText}>
          Scanning the driver registry…
        </ThemedText>
      </View>
    </>
  );
}
