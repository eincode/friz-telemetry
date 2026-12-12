import { StyleSheet, Text, type TextProps } from "react-native";

import { Type, type ThemeColor, type TypeToken } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type ThemedTextProps = TextProps & {
  /** A DESIGN.md type-scale token (`headlineMd`, `labelMd`, `readoutMd`, …). */
  variant?: TypeToken;
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  variant,
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      // The dashboard is laid out to fixed sizes — readouts sit in tight boxes
      // with hand-tuned margins, so OS text scaling overflows them.
      // Placed before `rest` so a caller can still opt back in explicitly.
      allowFontScaling={false}
      style={[
        // Android pads every line with the font's full ascent/descent; iOS
        // doesn't. Turning it off keeps the two platforms' boxes the same.
        { color: theme[themeColor ?? "white"], includeFontPadding: false },
        variant ? Type[variant] : styles.default,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: Type.bodyMd,
});
