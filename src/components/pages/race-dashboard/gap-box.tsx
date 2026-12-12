import { StyleSheet } from "react-native";

import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { DataColor, Palette } from "@/constants/theme";

/** ±S.sss vs the best lap. */
function formatGap(ms: number | null): string {
  if (ms == null) return "±-.---";
  const sign = ms <= 0 ? "−" : "+";
  return `${sign}${(Math.abs(ms) / 1000).toFixed(3)}`;
}

/** Live delta to the session's best lap: green when faster, red when slower. */
export function GapBox({ gapMs }: { gapMs: number | null }) {
  const color = gapMs == null ? Palette.onSurfaceDim : gapMs <= 0 ? DataColor.faster : DataColor.slower;
  return (
    <Box label="Gap · best lap">
      <ThemedText variant="readoutLg" numberOfLines={1} style={[styles.value, { color }]}>
        {formatGap(gapMs)}
      </ThemedText>
    </Box>
  );
}

const styles = StyleSheet.create({
  // Centred so it reads at a glance; tabular, so the digits never jitter.
  value: { textAlign: "center" },
});
