import { StyleSheet, Text, type TextProps } from "react-native";

import { Fonts, Type, type ThemeColor, type TypeToken } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type ThemedTextProps = TextProps & {
  /** Legacy roles, mapped onto the GT7 Glass fonts. Prefer `variant`. */
  type?: "default" | "display" | "heading" | "label" | "body" | "data" | "code";
  /** A DESIGN.md type-scale token (`titleMd`, `labelSm`, `monoMd`, …). */
  variant?: TypeToken;
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = "default",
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
        variant
          ? Type[variant]
          : [
              (type === "default" || type === "body") && styles.default,
              type === "heading" && styles.heading,
              type === "label" && styles.label,
              type === "display" && styles.display,
              (type === "data" || type === "code") && styles.data,
            ],
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: { fontFamily: Fonts.body, fontSize: 14 },
  display: { fontFamily: Fonts.displayBold, fontSize: 48 },
  heading: { fontFamily: Fonts.displaySemiBold, fontSize: 22 },
  label: { fontFamily: Fonts.bodySemiBold, fontSize: 13 },
  data: { fontFamily: Fonts.monoMedium, fontSize: 14, fontVariant: ["tabular-nums"] },
});
