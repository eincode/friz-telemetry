import { StyleSheet, TextStyle, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Fonts, Palette, Type } from "@/constants/theme";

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
      <ThemedText style={[styles.bigValue, style]}>{value}</ThemedText>
      {of ? <ThemedText style={styles.ofValue}>/{of}</ThemedText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  baseline: { flexDirection: "row", alignItems: "baseline", gap: 2 },
  bigValue: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: -0.5,
    color: Palette.onSurface,
  },
  ofValue: { ...Type.monoSm, color: Palette.onSurfaceVariant },
});
