import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { HUE, Space, Type } from "@/constants/theme";

/**
 * Inner padding of a telemetry card. The dashboard pages are laid out on a
 * fixed 750 × 350 stage, so cards use the compact 12px step instead of the
 * 20px DESIGN.md default.
 */
export const BOX_PADDING = Space.md;

/** Gap between cards on the dashboard stage (16 does not fit 350dp tall). */
export const STAGE_GAP = Space.md;

/**
 * A frosted glass telemetry card with a compact uppercase `labelSm` header in
 * the card's semantic color. No shadow: these redraw on every packet.
 */
export function Box({
  hue,
  label,
  right,
  children,
  style,
  padding = BOX_PADDING,
}: {
  hue: keyof typeof HUE;
  label: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Inner padding; defaults to {@link BOX_PADDING}. */
  padding?: number;
}) {
  return (
    <GlassCard padding={padding} style={[styles.box, style]}>
      <View style={styles.boxHead}>
        <ThemedText numberOfLines={1} style={[styles.boxLabel, { color: HUE[hue].label }]}>
          {label}
        </ThemedText>
        {right}
      </View>
      {children}
    </GlassCard>
  );
}

/** Uppercase `labelSm` header text, for card headers drawn outside {@link Box}. */
export const boxLabelStyle = {
  ...Type.labelSm,
  textTransform: "uppercase",
} as const;

const styles = StyleSheet.create({
  box: { gap: 6 },
  boxHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
    minHeight: Type.labelSm.lineHeight,
  },
  boxLabel: { ...boxLabelStyle, flexShrink: 1 },
});
