import { type ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Palette, Radius, Space } from "@/constants/theme";

/**
 * Primary action (DESIGN.md → Components): solid indigo fill, white Inter
 * label, 6px corners. Only the single most important action in a group gets
 * this. Pressed changes colour only — never scale or position.
 *
 * `children` trail the label (an icon). `tone="destructive"` is the solid
 * red fill reserved for a final confirmation step.
 */
export function PrimaryButton({
  text,
  onPress,
  children,
  disabled,
  tone = "primary",
  style,
  accessibilityLabel,
}: {
  text: string;
  onPress: () => void;
  children?: ReactNode;
  disabled?: boolean;
  tone?: "primary" | "destructive";
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const fill = tone === "destructive" ? Palette.destructiveFill : Palette.primary;
  const fillPressed =
    tone === "destructive" ? Palette.destructivePressed : Palette.primaryPressed;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.cta,
        { backgroundColor: pressed ? fillPressed : fill },
        disabled && styles.disabled,
        style,
      ]}
    >
      <ThemedText variant="labelLg" style={styles.label}>
        {text}
      </ThemedText>
      {children ? <View style={styles.trail}>{children}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cta: {
    minHeight: 44,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.base,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Space.sm,
  },
  disabled: { opacity: 0.45 },
  label: { color: Palette.onPrimary },
  trail: { alignItems: "center", justifyContent: "center" },
});
