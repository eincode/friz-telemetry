import { type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { alpha, Glass, Palette, Radius, Space } from "@/constants/theme";

/**
 * Secondary action (DESIGN.md `button-with-icon`): glass pill with a ghost
 * outline. `children` render before the label (an icon); `subtitle` trails in
 * mono.
 */
export function SecondaryButton({
  text,
  onPress,
  subtitle,
  children,
  containerStyle,
}: {
  text: string;
  onPress: () => void;
  subtitle?: string;
  children?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondary,
        containerStyle,
        pressed && styles.pressed,
      ]}
    >
      {children}
      <ThemedText variant="labelLg" style={styles.label}>
        {text}
      </ThemedText>
      {subtitle ? (
        <ThemedText variant="monoSm" style={styles.meta}>
          {subtitle}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  secondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.md,
    minHeight: 48,
    paddingVertical: Space.md,
    paddingHorizontal: Space.xl,
    borderRadius: Radius.full,
    backgroundColor: Glass.card.backgroundColor,
    borderWidth: 1,
    borderColor: Glass.card.borderColor,
  },
  pressed: {
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.8),
    borderColor: alpha(Palette.outline, 0.6),
  },
  label: { color: Palette.onSurface },
  meta: { color: Palette.onSurfaceVariant },
});
