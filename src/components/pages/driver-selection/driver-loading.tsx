import { View } from "react-native";

import { gridStyles as styles } from "@/components/pages/driver-selection/driver-selection";
import { SkeletonCard } from "@/components/ui/driver-card";

const PLACEHOLDERS = 4;

/**
 * Loading state: skeletons in exactly the populated grid's row and cell
 * width, so nothing shifts when the registry arrives.
 */
export function DriverLoading() {
  return (
    <View
      // Clipped like the populated ScrollView when cards exceed the width.
      style={[
        styles.scroll,
        styles.row,
        { flexDirection: "row", overflow: "hidden" },
      ]}
      accessibilityLabel="Loading drivers"
    >
      {Array.from({ length: PLACEHOLDERS }).map((_, i) => (
        <View key={i} style={styles.cell}>
          <SkeletonCard />
        </View>
      ))}
    </View>
  );
}
