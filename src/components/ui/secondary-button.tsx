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
 * Secondary / quiet action (DESIGN.md → Components): outlined glass, 6px
 * corners, Inter `label-lg`. `children` render before the label (an icon);
 * `subtitle` trails in dim tabular text.
 *
 * - `ghost` drops the outline and fill — for header actions like Back.
 * - `tone="destructive"` gives red text with an outline (never a fill).
 */
export function SecondaryButton({
  text,
  onPress,
  subtitle,
  children,
  ghost = false,
  tone = "neutral",
  disabled,
  containerStyle,
  accessibilityLabel,
}: {
  text: string;
  onPress: () => void;
  subtitle?: string;
  children?: ReactNode;
  ghost?: boolean;
  tone?: "neutral" | "destructive";
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const destructive = tone === "destructive";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        ghost ? styles.ghost : styles.outlined,
        destructive && !ghost && styles.destructiveOutline,
        pressed &&
          (destructive ? styles.pressedDestructive : styles.pressed),
        disabled && styles.disabled,
        containerStyle,
      ]}
    >
      {children}
      <ThemedText
        variant="labelLg"
        style={[styles.label, destructive && styles.labelDestructive]}
      >
        {text}
      </ThemedText>
      {subtitle ? (
        <ThemedText variant="readoutSm" style={styles.meta}>
          {subtitle}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Space.sm,
    minHeight: 40,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.base,
  },
  outlined: {
    backgroundColor: Glass.card.backgroundColor,
    borderWidth: 1,
    borderColor: Glass.card.borderColor,
  },
  ghost: {
    paddingHorizontal: Space.md,
    backgroundColor: "transparent",
  },
  destructiveOutline: {
    borderColor: alpha(Palette.destructive, 0.45),
  },
  pressed: { backgroundColor: Glass.pressed },
  pressedDestructive: { backgroundColor: alpha(Palette.destructive, 0.12) },
  disabled: { opacity: 0.45 },
  label: { color: Palette.onSurface },
  labelDestructive: { color: Palette.destructive },
  meta: { color: Palette.onSurfaceDim },
});
