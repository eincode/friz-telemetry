import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { Palette, Space, TABULAR, Type } from "@/constants/theme";

/**
 * Inner padding of a telemetry card. The dashboard pages are laid out on a
 * fixed 750 × 350 stage, so cards use the compact 12px step instead of the
 * 16px DESIGN.md card default.
 */
export const BOX_PADDING = Space.md;

/** Gap between cards on the dashboard stage (DESIGN.md → 12px stage gap). */
export const STAGE_GAP = Space.md;

/**
 * Instrument caption (DESIGN.md → Numeric readouts): `label-md`, muted,
 * sentence case. A dashboard tile is a readout, not a card with a header.
 */
export const captionStyle: TextStyle = { ...Type.labelMd, color: Palette.onSurfaceMuted };

/** Small tabular figure for tight table cells (gaps, ranks, legends). */
export const smallFigureStyle: TextStyle = { ...Type.labelMd, fontVariant: TABULAR };

/**
 * A frosted glass telemetry card with a neutral instrument caption and an
 * optional `right` slot. No shadow: these redraw on every packet.
 *
 * `heading` swaps the caption for a Montserrat `headline-md` card title —
 * for the manager page, whose cards are real sections rather than readouts.
 */
export function Box({
  label,
  right,
  children,
  style,
  padding = BOX_PADDING,
  heading = false,
}: {
  label: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Inner padding; defaults to {@link BOX_PADDING}. */
  padding?: number;
  heading?: boolean;
}) {
  return (
    <GlassCard padding={padding} style={[styles.box, style]}>
      <View style={[styles.boxHead, heading && styles.boxHeadTitle]}>
        <ThemedText
          variant={heading ? "headlineMd" : "labelMd"}
          numberOfLines={1}
          style={heading ? styles.title : styles.caption}
          accessibilityRole={heading ? "header" : undefined}
        >
          {label}
        </ThemedText>
        {right}
      </View>
      {children}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  box: { gap: Space.sm },
  boxHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
    minHeight: Type.labelMd.lineHeight,
  },
  boxHeadTitle: { minHeight: Type.headlineMd.lineHeight },
  caption: { ...captionStyle, flexShrink: 1 },
  title: { color: Palette.onSurface, flexShrink: 1 },
});
