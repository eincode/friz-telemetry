import { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

import { Glass, Space } from "@/constants/theme";

/**
 * Level-2 frosted-glass surface (DESIGN.md → Elevation): translucent white
 * fill, light border, top highlight edge, uniform 6px corners. Padding
 * defaults to the 16px card padding; pass `padding={0}` for edge content
 * such as maps or traces.
 *
 * `active` applies the indigo tint and border (selected / live state).
 * `elevated` adds the soft diffuse shadow — for popups and sheets only.
 */
export function GlassCard({
  children,
  style,
  padding = Space.lg,
  active = false,
  elevated = false,
  ...rest
}: ViewProps & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  active?: boolean;
  elevated?: boolean;
}) {
  return (
    <View
      style={[
        Glass.card,
        { padding },
        active && Glass.cardActive,
        elevated && Glass.shadow,
        style,
      ]}
      {...rest}
    >
      <View pointerEvents="none" style={styles.highlight} />
      {children}
    </View>
  );
}

/**
 * Borderless tonal shift inside a glass card — groups a value without
 * creating a nested bordered box (DESIGN.md: max two surface levels).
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

/** 1px hairline divider between items inside a card. */
export function Divider({
  vertical = false,
  style,
}: {
  vertical?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        vertical ? styles.dividerV : styles.dividerH,
        { backgroundColor: Glass.divider },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  highlight: {
    position: "absolute",
    top: 0,
    left: 6,
    right: 6,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Glass.highlight,
  },
  dividerH: { height: 1, alignSelf: "stretch" },
  dividerV: { width: 1, alignSelf: "stretch" },
});
