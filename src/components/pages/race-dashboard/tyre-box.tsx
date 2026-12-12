import { StyleSheet, View } from "react-native";

import type { TyreCorner } from "@/app/RaceDashboard";
import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassTile } from "@/components/ui/glass-card";
import { BANDS, Palette, Space, tyreBand } from "@/constants/theme";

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
  /**
   * Stretch to the height of the parent instead of hugging the 2×2 grid, with
   * larger readouts and a card title (manager page).
   */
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
      label="Tyre temp °C"
      heading={fill}
      style={fill ? styles.boxFill : undefined}
      right={
        <ThemedText variant="labelMd" style={{ color: BANDS[hottest].label }}>
          {hottest}
        </ThemedText>
      }
    >
      <View style={[styles.tyreGrid, fill && styles.tyreGridFill]}>
        {ROWS.map((row) => (
          <View key={row.join("")} style={[styles.tyreRow, fill && styles.tyreRowFill]}>
            {row.map((c) => {
              const temp = temps[c];
              const b = BANDS[tyreBand(temp)];
              return (
                // Borderless tonal tile tinted by band — no nested bordered box.
                <GlassTile
                  key={c}
                  padding={0}
                  style={[styles.tyreCell, fill && styles.tyreCellFill, { backgroundColor: b.bg }]}
                  accessible
                  accessibilityLabel={`${c} ${Math.round(temp)} degrees`}
                >
                  <ThemedText variant="labelMd" style={{ color: b.label }}>
                    {c}
                  </ThemedText>
                  <ThemedText variant={fill ? "readoutLg" : "readoutMd"} style={styles.tyreTemp}>
                    {Math.round(temp)}°
                  </ThemedText>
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
  tyreGrid: { gap: Space.sm },
  tyreGridFill: { flex: 1, minHeight: 0 },
  tyreRow: { flexDirection: "row", gap: Space.sm },
  tyreRowFill: { flex: 1, minHeight: 0 },
  // Compact: corner and temperature on one line, so the 2×2 grid fits the
  // dashboard's left column.
  tyreCell: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.md - 2,
    paddingVertical: 6,
  },
  // Filled (manager page): corner over a larger temperature.
  tyreCellFill: {
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "center",
    // Corner label + 36px readout = 52px; the manager page gives each row ~63.
    paddingVertical: Space.xs,
  },
  tyreTemp: { color: Palette.onSurface },
});
