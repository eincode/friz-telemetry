import { StyleSheet, View } from "react-native";

import type { TyreCorner } from "@/app/RaceDashboard";
import { Box, boxLabelStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassTile } from "@/components/ui/glass-card";
import { BANDS, Fonts, Palette, tyreBand } from "@/constants/theme";

/** Laid out as the car sees it — front row above rear row. */
const ROWS: TyreCorner[][] = [
  ["FL", "FR"],
  ["RL", "RR"],
];

export function TyreBox({
  flTemp,
  frTemp,
  rrTemp,
  rlTemp,
  fill = false,
}: {
  flTemp: number;
  frTemp: number;
  rrTemp: number;
  rlTemp: number;
  /** Stretch to the height of the parent instead of hugging the 2×2 grid. */
  fill?: boolean;
}) {
  const temps: Record<TyreCorner, number> = {
    FL: flTemp,
    FR: frTemp,
    RR: rrTemp,
    RL: rlTemp,
  };
  const hottest = tyreBand(Math.max(flTemp, frTemp, rrTemp, rlTemp));

  return (
    <Box
      hue="tyres"
      label="TYRE TEMP °C"
      style={fill ? styles.boxFill : undefined}
      right={<ThemedText style={[styles.bandName, { color: BANDS[hottest].label }]}>{hottest}</ThemedText>}
    >
      <View style={[styles.tyreGrid, fill && styles.tyreGridFill]}>
        {ROWS.map((row) => (
          <View key={row.join("")} style={[styles.tyreRow, fill && styles.tyreRowFill]}>
            {row.map((c) => {
              const temp = temps[c];
              const b = BANDS[tyreBand(temp)];
              return (
                // Tinted tile per band; no border, per the nested-tile recipe.
                <GlassTile
                  key={c}
                  padding={0}
                  style={[styles.tyreCell, fill && styles.tyreCellFill, { backgroundColor: b.bg }]}
                >
                  <ThemedText style={[styles.tyreLabel, { color: b.label }]}>{c}</ThemedText>
                  <ThemedText style={[styles.tyreTemp, fill && styles.tyreTempFill]}>{Math.round(temp)}°</ThemedText>
                </GlassTile>
              );
            })}
          </View>
        ))}
      </View>
    </Box>
  );
}

const styles = StyleSheet.create({
  boxFill: { flex: 1, minHeight: 0 },
  bandName: boxLabelStyle,
  tyreGrid: { gap: 8 },
  tyreGridFill: { flex: 1, minHeight: 0 },
  tyreRow: { flexDirection: "row", gap: 8 },
  tyreRowFill: { flex: 1, minHeight: 0 },
  // Compact: corner and temperature on one line, so the 2×2 grid fits the
  // dashboard's left column.
  tyreCell: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  // Filled (manager page): corner over a larger temperature.
  tyreCellFill: {
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 8,
  },
  tyreLabel: boxLabelStyle,
  tyreTemp: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 22,
    lineHeight: 26,
    color: Palette.onSurface,
  },
  tyreTempFill: { fontSize: 30, lineHeight: 34 },
});
