import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { PulseDot } from "@/components/ui/pulse-dot";
import { Palette, Space } from "@/constants/theme";

export type StatusKind = "online" | "waiting" | "offline" | "error";

const COLOR: Record<StatusKind, string> = {
  online: Palette.online,
  waiting: Palette.waiting,
  offline: Palette.offline,
  error: Palette.destructive,
};

/**
 * Borderless dot-and-text status (DESIGN.md → Components). One color, one
 * meaning: online = green solid dot, waiting = amber pulsing dot, offline =
 * grey HOLLOW dot (never red), error = red solid dot.
 *
 * Labels are short uppercase tags (`ONLINE`) or calm sentence case when
 * longer (`Waiting for console`). The text colour matches the dot except
 * offline, which stays muted grey.
 */
export function StatusIndicator({
  kind,
  label,
  size = 8,
  style,
}: {
  kind: StatusKind;
  label?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const color = COLOR[kind];
  return (
    <View
      style={[styles.row, style]}
      accessibilityRole="text"
      accessibilityLabel={label ?? kind}
    >
      <StatusDot kind={kind} size={size} />
      {label ? (
        <ThemedText variant="labelMd" style={{ color }}>
          {label}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Just the dot, for tight spots (table rows, map legends). */
export function StatusDot({ kind, size = 8 }: { kind: StatusKind; size?: number }) {
  const color = COLOR[kind];
  if (kind === "waiting") return <PulseDot color={color} size={size} />;
  if (kind === "offline") {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: color,
          backgroundColor: "transparent",
        }}
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: Space.sm },
});
