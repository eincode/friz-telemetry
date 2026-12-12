import { StyleSheet, View } from "react-native";

import { DASH, formatGear, formatBoost, formatDiff, lapTime, LightsIcon, readFlags } from "@/components/pages/race-dashboard/dash-shared";
import { RpmBar } from "@/components/pages/race-dashboard/rpm-bar";
import { BG, INK, NotchCell as Cell } from "@/components/pages/race-dashboard/notch-cell";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { BANDS, DataColor, Palette, tyreBand } from "@/constants/theme";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { formatLapTime } from "@/utils/formatLapTime";

/*
 * View 2 — a wheel-display style grid: pure black, thin white outlined cells,
 * the caption sitting in a notch on each cell's top border, big white figures.
 * Deliberately not GT7 Glass: it is meant to read like a car's own dash.
 */

const DIM = "#6b707b";
/** Row and column gap. Captions poke ~8px above their cell, so keep it ≥ 10. */
const GAP = 10;

/** Empty space in the grid, as in the reference layout. */
function Gap({ flex }: { flex: number }) {
  return <View style={{ flex }} />;
}

/** Tyre temps keep the dashboard's cold / optimal / overheat meaning. */
function tyreColor(temp: number): string {
  const band = tyreBand(temp);
  return band === "OPTIMAL" ? INK : BANDS[band].label;
}

/** Subscribes to telemetry itself, so it only runs while it is the view on screen. */
export function DashView2() {
  const d = useTelemetryMapped();
  const t = useConsoleConnectionStore((s) => s.telemetry);
  const perLap = useConsoleConnectionStore((s) => s.fuelStats?.perLap ?? null);

  const flags = readFlags(t);
  const { tcs, asm, lightsOn, highBeam } = flags;
  const lightsColor = !lightsOn ? DIM : highBeam ? "#3b82f6" : Palette.online;

  const boost = formatBoost(t, flags);
  const capacity = t?.fuelCapacity ?? 0;
  // perLap is % of the tank; shown in the same unit as the tank level.
  const fuelLap = perLap != null && capacity > 0 ? ((perLap / 100) * capacity).toFixed(1) : DASH;

  const gear = formatGear(d.gear);
  const diffColor = d.lapDeltaMs == null || d.lapDeltaMs === 0 ? INK : d.lapDeltaMs < 0 ? DataColor.faster : DataColor.slower;

  return (
    <View style={styles.root}>
      <RpmBar rpm={d.rpm} minAlertRpm={d.minAlertRpm} maxAlertRpm={d.maxAlertRpm} showValue={false} />

      <View style={styles.grid}>
        {/* Top: tyres 2×2 | gear | driver aids */}
        <View style={[styles.row, styles.top]}>
          <View style={[styles.col, { flex: 275 }]}>
            <View style={styles.row}>
              <Cell value={String(d.tyreTemps.FL)} color={tyreColor(d.tyreTemps.FL)} style={styles.flex} />
              <Cell value={String(d.tyreTemps.FR)} color={tyreColor(d.tyreTemps.FR)} style={styles.flex} />
            </View>
            <View style={styles.row}>
              <Cell value={String(d.tyreTemps.RL)} color={tyreColor(d.tyreTemps.RL)} style={styles.flex} />
              <Cell value={String(d.tyreTemps.RR)} color={tyreColor(d.tyreTemps.RR)} style={styles.flex} />
            </View>
          </View>

          <Cell label="gear" value={gear} size="lg" style={{ flex: 250 }} />

          <View style={[styles.col, { flex: 265 }]}>
            <View style={styles.row}>
              <Cell label="TCS" value={tcs ? "ON" : DASH} color={tcs ? Palette.waiting : DIM} style={styles.flex} />
              <Cell label="ASM" value={asm ? "ON" : DASH} color={asm ? Palette.waiting : DIM} style={styles.flex} />
              <Cell label="pos" value={d.position ? String(d.position) : DASH} style={styles.flex} />
            </View>
            <View style={styles.row}>
              <Cell label="boost" value={boost} color={boost === DASH ? DIM : INK} size="xs" style={styles.flex} />
              <Gap flex={2} />
            </View>
          </View>
        </View>

        {/* RPM | gap | best lap | speed */}
        <View style={[styles.row, styles.flex]}>
          <Cell value={String(d.rpm)} style={{ flex: 205 }} />
          <Gap flex={228} />
          <Cell label="best lap" value={lapTime(d.bestLapMs)} size="sm" style={{ flex: 170 }} />
          <Cell label="speed" value={String(d.speed)} style={{ flex: 173 }} />
        </View>

        {/* Lap time | lap | lights | diff */}
        <View style={[styles.row, styles.flex]}>
          <Cell label="Lap Time" value={formatLapTime(d.currentLapMs)} style={{ flex: 265 }} />
          <Cell label="lap" value={String(d.lap)} style={{ flex: 90 }} />
          <Cell label="lights" style={{ flex: 95 }}>
            <LightsIcon high={highBeam} color={lightsColor} />
          </Cell>
          <Cell label="diff" value={formatDiff(d.lapDeltaMs)} color={diffColor} style={{ flex: 315 }} />
        </View>

        {/* Bottom strip */}
        <View style={[styles.row, styles.bottom]}>
          <Cell label="last lap" value={lapTime(d.lastLapMs)} size="xs" style={styles.flex} />
          <Cell label="oil bar" value={t ? t.oilPressure.toFixed(1) : DASH} size="sm" style={styles.flex} />
          <Cell label="water" value={t ? String(Math.round(t.waterTemp)) : DASH} size="sm" style={styles.flex} />
          <Cell label="oil" value={t ? String(Math.round(t.oilTemp)) : DASH} size="sm" style={styles.flex} />
          <Cell label="fuel lap" value={fuelLap} size="sm" style={styles.flex} />
          <Cell label="fuel" value={t ? String(Math.round(t.fuelLevel)) : DASH} size="sm" style={styles.flex} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: GAP, backgroundColor: BG },
  grid: { flex: 1, gap: GAP, minHeight: 0 },
  row: { flex: 1, flexDirection: "row", gap: GAP, minWidth: 0 },
  col: { gap: GAP, minWidth: 0 },
  flex: { flex: 1, minWidth: 0 },
  top: { flex: 2 },
  bottom: { flex: 0.9 },
});
