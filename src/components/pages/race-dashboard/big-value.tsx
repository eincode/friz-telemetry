import { StyleSheet, TextStyle, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Palette, Space } from "@/constants/theme";

/** Large tabular readout with an optional "/of" suffix (position, lap). */
export function BigValue({
  value,
  of,
  style,
}: {
  value: string;
  of?: string;
  style?: TextStyle;
}) {
  return (
    <View style={styles.baseline}>
      <ThemedText variant="readoutLg" style={[styles.bigValue, style]}>
        {value}
      </ThemedText>
      {of ? (
        <ThemedText variant="readoutSm" style={styles.ofValue}>
          /{of}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  baseline: { flexDirection: "row", alignItems: "baseline", gap: Space.xs / 2 },
  bigValue: { color: Palette.onSurface },
  ofValue: { color: Palette.onSurfaceMuted },
});
