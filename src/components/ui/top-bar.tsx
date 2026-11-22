import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { alpha, Palette, Radius, Space } from "@/constants/theme";

/** App header: a calm brand row — soft cyan pip plus the product name. */
export function TopBar({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.header, style]}>
      <View style={styles.brand}>
        <View style={styles.pip} />
        <ThemedText variant="titleMd" style={styles.title}>
          Friz Telemetry
        </ThemedText>
        <ThemedText variant="labelSm" style={styles.tag}>
          GT7 COMPANION
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: Space.md },
  pip: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
    backgroundColor: Palette.primary,
    shadowColor: Palette.primary,
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  title: { color: Palette.onSurface },
  tag: {
    color: Palette.onSurfaceVariant,
    paddingHorizontal: Space.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.55),
    overflow: "hidden",
  },
});
