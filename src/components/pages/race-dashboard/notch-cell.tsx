import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Fonts, TABULAR } from "@/constants/theme";

/*
 * The outlined cell of the wheel-style dashes (Views 2 and 4): black, a thin
 * light border, the caption sitting in a notch cut into the top border, and a
 * big figure centred in what is left.
 */

export const INK = "#ffffff";
export const BG = "#000000";
const CAPTION_H = 16;
/** How far a caption pokes above its cell; gaps above a cell should exceed it. */
export const CAPTION_OVERHANG = CAPTION_H / 2 + 1;

/*
 * Fixed sizes, picked so the longest value of each cell fits the 750 × 350
 * stage (lap times "0:00.000" are the widest). No adjustsFontSizeToFit: it
 * shrank some cells to a few pixels on device.
 */
export type ValueSize = "xs" | "sm" | "md" | "lg";
const VALUE: Record<ValueSize, TextStyle> = {
  xs: { fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  sm: { fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  md: { fontSize: 36, lineHeight: 40, letterSpacing: -0.8 },
  lg: { fontSize: 104, lineHeight: 108, letterSpacing: -2 },
};

export function NotchCell({
  label,
  value,
  color = INK,
  edge = INK,
  size = "md",
  valueStyle,
  style,
  children,
}: {
  label?: string;
  value?: string;
  color?: string;
  /** Border colour. */
  edge?: string;
  size?: ValueSize;
  /** Overrides on top of `size`, for a one-off figure such as a hero gear. */
  valueStyle?: TextStyle;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.cell, { borderColor: edge }, label ? styles.cellLabelled : null, style]}>
      {label ? (
        <View style={styles.captionNotch} pointerEvents="none">
          <ThemedText style={styles.caption} numberOfLines={1}>
            {label}
          </ThemedText>
        </View>
      ) : null}
      {children ?? (
        <ThemedText numberOfLines={1} style={[styles.value, VALUE[size], valueStyle, { color }]}>
          {value}
        </ThemedText>
      )}
    </View>
  );
}

export const notchValueStyle = (size: ValueSize): TextStyle[] => [styles.value, VALUE[size]];

const styles = StyleSheet.create({
  cell: {
    minWidth: 0,
    borderWidth: 1.5,
    borderRadius: 2,
    backgroundColor: BG,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  // Room under the notched caption so the figure centres in what is left.
  cellLabelled: { paddingTop: CAPTION_H / 2 },
  captionNotch: {
    position: "absolute",
    top: -CAPTION_OVERHANG,
    alignSelf: "center",
    paddingHorizontal: 5,
    backgroundColor: BG,
    maxWidth: "90%",
  },
  caption: {
    fontFamily: Fonts.interSemiBold,
    fontSize: 13,
    lineHeight: CAPTION_H,
    color: INK,
  },
  value: {
    fontFamily: Fonts.interSemiBold,
    fontVariant: TABULAR,
    textAlign: "center",
    alignSelf: "stretch",
  },
});
