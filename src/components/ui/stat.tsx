import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { PulseDot } from "@/components/ui/pulse-dot";
import { Palette, Space } from "@/constants/theme";

/** Small labelled readout: `label-sm` caption over a `mono-md` value. */
export function Stat({
  label,
  value,
  dotColor,
}: {
  label: string;
  value: string;
  dotColor?: string;
}) {
  return (
    <View style={styles.wrap}>
      <ThemedText variant="labelSm" style={styles.label}>
        {label}
      </ThemedText>
      <View style={styles.valueRow}>
        {dotColor && <PulseDot color={dotColor} />}
        <ThemedText variant="monoMd" style={styles.value}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Space.xs },
  valueRow: { flexDirection: "row", alignItems: "center", gap: Space.sm },
  label: { color: Palette.onSurfaceVariant },
  value: { color: Palette.onSurface },
});
