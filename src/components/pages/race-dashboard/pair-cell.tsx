import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Fonts, TABULAR } from "@/constants/theme";

/*
 * The label/value pair of View 8: a light-grey label cell joined to a black
 * value cell, the two sharing one thin rounded border. The label sits on the
 * left ("side") or as a bar along the top ("top"). With `labelFill={null}` the
 * label sits on the black plate instead, for the coloured-border tiles; with
 * no label at all it is a plain rounded box around the value.
 *
 * Plain Views only, so the per-packet re-renders just touch the text.
 */

export const PAIR = {
  /** Default border. */
  edge: "#9a9a9a",
  labelFill: "#c4c4c4",
  /** Label text on the grey fill. */
  labelInk: "#ffffff",
  ink: "#ffffff",
  bg: "#000000",
} as const;

export const PAIR_EDGE_W = 1.5;
export const PAIR_RADIUS = 7;
/** Height of a top label bar. */
export const PAIR_HEADER_H = 18;
/** Room between the value and the cell's sides. */
export const PAIR_PAD_X = 5;

export function PairCell({
  label,
  value,
  color = PAIR.ink,
  edge = PAIR.edge,
  labelAt = "side",
  labelFill = PAIR.labelFill,
  labelColor,
  labelSize,
  align = "center",
  valueStyle,
  labelStyle,
  style,
  children,
}: {
  /** No label cell without one. */
  label?: string;
  value?: string;
  /** Value colour. */
  color?: string;
  /** Border colour. */
  edge?: string;
  /** Label beside the value ("side") or as a bar on top of it ("top"). */
  labelAt?: "side" | "top";
  /** Label cell fill; null puts the label on the black plate (a coloured tile). */
  labelFill?: string | null;
  /** Defaults to white on either fill. */
  labelColor?: string;
  /** Label cell width ("side") or height ("top"). A side label hugs its text by default. */
  labelSize?: DimensionValue;
  align?: "center" | "right";
  /** Font size and the like for the value (no default size: every slot sets its own). */
  valueStyle?: TextStyle;
  labelStyle?: TextStyle;
  style?: StyleProp<ViewStyle>;
  /** Replaces the value. */
  children?: React.ReactNode;
}) {
  const top = labelAt === "top";
  const bare = labelFill == null;
  return (
    <View style={[styles.cell, top ? null : styles.row, { borderColor: edge }, style]}>
      {label ? (
        <View
          style={[
            styles.label,
            bare ? styles.labelBare : { backgroundColor: labelFill },
            top ? { height: labelSize ?? PAIR_HEADER_H } : labelSize != null ? { width: labelSize } : null,
          ]}
        >
          <ThemedText
            numberOfLines={1}
            style={[styles.labelText, { color: labelColor ?? PAIR.labelInk }, labelStyle]}
          >
            {label}
          </ThemedText>
        </View>
      ) : null}
      <View style={[styles.body, label && bare && !top ? styles.bodyBare : null]}>
        {children ?? (
          <ThemedText
            numberOfLines={1}
            style={[styles.value, align === "right" ? styles.right : null, valueStyle, { color }]}
          >
            {value}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

/**
 * Squares the corners on the sides where a cell meets a neighbour, so a row
 * or stack of pairs reads as one panel. The border is dropped on a joined top
 * or left side, leaving the neighbour's border as the single divider.
 */
export function joinStyle(sides: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean }): ViewStyle {
  const { top, bottom, left, right } = sides;
  return {
    ...(top || left ? { borderTopLeftRadius: 0 } : null),
    ...(top || right ? { borderTopRightRadius: 0 } : null),
    ...(bottom || left ? { borderBottomLeftRadius: 0 } : null),
    ...(bottom || right ? { borderBottomRightRadius: 0 } : null),
    ...(top ? { borderTopWidth: 0 } : null),
    ...(left ? { borderLeftWidth: 0 } : null),
  };
}

const styles = StyleSheet.create({
  cell: {
    minWidth: 0,
    borderWidth: PAIR_EDGE_W,
    borderRadius: PAIR_RADIUS,
    backgroundColor: PAIR.bg,
    // Clips the label fill to the rounded corners.
    overflow: "hidden",
  },
  row: { flexDirection: "row" },
  label: { justifyContent: "center", paddingHorizontal: PAIR_PAD_X },
  // On the black plate the label hugs the left edge and the value takes the rest.
  labelBare: { paddingRight: 2 },
  labelText: {
    fontFamily: Fonts.interSemiBold,
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
  body: { flex: 1, minWidth: 0, justifyContent: "center", paddingHorizontal: PAIR_PAD_X },
  bodyBare: { paddingLeft: 2 },
  value: {
    fontFamily: Fonts.interBold,
    fontVariant: TABULAR,
    textAlign: "center",
    alignSelf: "stretch",
  },
  right: { textAlign: "right" },
});
