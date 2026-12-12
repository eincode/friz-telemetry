import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { StatusDot, type StatusKind } from "@/components/ui/status-indicator";
import { Palette, Space } from "@/constants/theme";

/** Small labelled readout: `label-md` muted caption over an Inter tabular value. */
export function Stat({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  /** Optional status dot before the value (online / waiting / offline / error). */
  status?: StatusKind;
}) {
  return (
    <View style={styles.wrap}>
      <ThemedText variant="labelMd" style={styles.label}>
        {label}
      </ThemedText>
      <View style={styles.valueRow}>
        {status ? <StatusDot kind={status} /> : null}
        <ThemedText variant="readoutSm" style={styles.value}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Space.xs },
  valueRow: { flexDirection: "row", alignItems: "center", gap: Space.sm },
  label: { color: Palette.onSurfaceMuted },
  value: { color: Palette.onSurface },
});
