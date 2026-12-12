import { StyleSheet, View } from "react-native";

import { Box, captionStyle } from "@/components/pages/race-dashboard/box";
import { FuelGauge, fuelLevelColor } from "@/components/pages/race-dashboard/fuel-box";
import { ThemedText } from "@/components/themed-text";
import { GlassTile } from "@/components/ui/glass-card";
import { DataColor, Palette, Space } from "@/constants/theme";
import { formatCountdown, useFuelProjection } from "@/hooks/use-fuel-projection";

/** Below this many laps of fuel left, the projections turn amber (caution). */
const CRITICAL_LAPS = 2;

const EMPTY = "—";

function StatCell({
  label,
  value,
  note,
  color,
}: {
  label: string;
  value: string;
  note: string;
  color?: string;
}) {
  return (
    <GlassTile padding={0} style={styles.cell} accessible accessibilityLabel={`${label} ${value}, ${note}`}>
      <ThemedText variant="labelMd" numberOfLines={1} style={captionStyle}>
        {label}
      </ThemedText>
      <View style={styles.cellValueWrap}>
        <ThemedText variant="readoutLg" numberOfLines={1} style={[styles.cellValue, color ? { color } : null]}>
          {value}
        </ThemedText>
      </View>
      <ThemedText variant="labelSm" numberOfLines={1} style={styles.cellNote}>
        {note}
      </ThemedText>
    </GlassTile>
  );
}

export function FuelManagementBox({
  fuel,
  lastLapMs,
  bestLapMs,
}: {
  /** Tank level, 0–100. */
  fuel: number;
  lastLapMs: number | null;
  bestLapMs: number | null;
}) {
  const { lapAverage, laps, liveEstimate, perLap, lapsLeft, countdownMs } = useFuelProjection({
    fuel,
    lastLapMs,
    bestLapMs,
  });

  const critical = lapsLeft != null && lapsLeft < CRITICAL_LAPS;
  const fuelColor = critical ? DataColor.caution : fuelLevelColor(fuel);
  const projectionColor = critical ? DataColor.caution : undefined;

  const perLapNote =
    lapAverage != null
      ? `${laps}-lap avg`
      : liveEstimate != null
        ? "Live estimate"
        : "Measuring";

  return (
    <Box
      label="Fuel management"
      heading
      style={styles.box}
      right={
        <View style={styles.baseline}>
          <ThemedText variant="readoutMd" style={[styles.total, { color: fuelColor }]}>
            {Math.round(fuel)}
          </ThemedText>
          <ThemedText variant="labelMd" style={styles.totalUnit}>
            %
          </ThemedText>
        </View>
      }
    >
      <FuelGauge percent={fuel} critical={critical || fuel <= 20} />

      <View style={styles.cells}>
        <StatCell
          label="% per lap"
          value={perLap != null ? perLap.toFixed(1) : EMPTY}
          note={perLapNote}
        />
        <StatCell
          label="Laps left"
          value={lapsLeft != null ? lapsLeft.toFixed(1) : EMPTY}
          note="Remaining"
          color={projectionColor}
        />
        <StatCell
          label="Time left"
          value={countdownMs != null ? formatCountdown(countdownMs) : EMPTY}
          note="To empty"
          color={projectionColor}
        />
      </View>
    </Box>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0, minWidth: 0 },
  baseline: { flexDirection: "row", alignItems: "baseline", gap: Space.xs / 2 },
  // Fixed width, right-aligned: "100" → "9" never shifts the % sign.
  total: { minWidth: 40, textAlign: "right" },
  totalUnit: { color: Palette.onSurfaceMuted },
  cells: { flex: 1, minHeight: 0, flexDirection: "row", gap: Space.sm },
  cell: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs / 2,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm + 2,
  },
  cellValueWrap: { flex: 1, minHeight: 0, justifyContent: "center" },
  cellValue: { color: Palette.onSurface },
  cellNote: { color: Palette.onSurfaceDim },
});
