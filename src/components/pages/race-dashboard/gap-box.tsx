import { StyleSheet } from "react-native";

import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { Fonts, Palette } from "@/constants/theme";

/** ±S.sss vs the previous lap. */
function formatGap(ms: number | null): string {
  if (ms == null) return "±-.---";
  const sign = ms <= 0 ? "−" : "+";
  return `${sign}${(Math.abs(ms) / 1000).toFixed(3)}`;
}

export function GapBox({ gapMs }: { gapMs: number | null }) {
  const color = gapMs == null ? Palette.outline : gapMs <= 0 ? Palette.secondary : Palette.error;
  return (
    <Box hue="times" label="GAP · PREV LAP">
      <ThemedText style={[styles.value, { color }]}>{formatGap(gapMs)}</ThemedText>
    </Box>
  );
}

const styles = StyleSheet.create({
  // Large and centred so it reads at a glance.
  value: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.5,
    textAlign: "center",
  },
});
