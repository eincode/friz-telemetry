import { type ReactNode } from "react";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Glass, Palette, Radius, Space } from "@/constants/theme";

/** Primary CTA (DESIGN.md `button-primary`): solid sky-cyan pill, ambient lift. */
export function PrimaryButton({
  text,
  onPress,
  children,
  disabled,
  style,
}: {
  text: string;
  onPress: () => void;
  /** Trailing content, e.g. an icon. */
  children?: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.cta,
        Glass.shadow,
        style,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <ThemedText variant="titleLg" style={styles.label}>
        {text}
      </ThemedText>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cta: {
    minHeight: 56,
    paddingVertical: Space.lg,
    paddingHorizontal: Space.section,
    borderRadius: Radius.full,
    backgroundColor: Palette.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.md,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.45 },
  label: { color: Palette.onPrimary },
});
