import { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

import { Glass, Radius, Space } from "@/constants/theme";

/**
 * Outer frosted-glass card (DESIGN.md → Elevation): translucent
 * surface-container, ghost outline, faint inner top highlight, rounded-2xl.
 * Padding defaults to the 20px card padding; pass `padding={0}` for edge
 * content such as maps or traces.
 */
export function GlassCard({
  children,
  style,
  padding = Space.xl,
  radius = "lg",
  elevated = false,
  ...rest
}: ViewProps & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  radius?: "md" | "lg" | "xl";
  /** Adds the soft ambient shadow — for floating sheets, popups, nav pills. */
  elevated?: boolean;
}) {
  const r = Radius[radius];
  return (
    <View
      style={[Glass.card, { borderRadius: r, padding }, elevated && Glass.shadow, style]}
      {...rest}
    >
      <View
        pointerEvents="none"
        style={[styles.highlight, { left: r * 0.6, right: r * 0.6 }]}
      />
      {children}
    </View>
  );
}

/**
 * Nested metric tile inside a glass card: surface-container-high/55,
 * rounded-xl, no border.
 */
export function GlassTile({
  children,
  style,
  padding = Space.md,
  ...rest
}: ViewProps & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
}) {
  return (
    <View style={[Glass.tile, { padding }, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  highlight: {
    position: "absolute",
    top: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Glass.highlight,
  },
});
