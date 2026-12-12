import { StyleSheet, View } from "react-native";

import { STAGE_GAP } from "@/components/pages/race-dashboard/box";
import { FuelBox } from "@/components/pages/race-dashboard/fuel-box";
import { GearSpeedBox } from "@/components/pages/race-dashboard/gear-speed-box";
import { InputsBox } from "@/components/pages/race-dashboard/inputs-box";
import { LapBox } from "@/components/pages/race-dashboard/lap-box";
import { PositionBox } from "@/components/pages/race-dashboard/position-box";
import { RpmBar } from "@/components/pages/race-dashboard/rpm-bar";
import { TimesBox } from "@/components/pages/race-dashboard/times-box";
import { TyreBox } from "@/components/pages/race-dashboard/tyre-box";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";

/**
 * View 1 — the GT7 Glass dashboard. Subscribes to telemetry itself, so it
 * only maps and re-renders packets while it is the view on screen.
 */
export function DashView1() {
  const d = useTelemetryMapped();
  return (
    <>
      <RpmBar rpm={d.rpm} minAlertRpm={d.minAlertRpm} maxAlertRpm={d.maxAlertRpm} />

      <View style={styles.grid}>
        {/* left column */}
        <View style={styles.leftCol}>
          <View style={styles.row9}>
            <PositionBox currentPos={d.position} totalPlayers={d.positionOf} />
            <LapBox currentLap={d.lap} totalLap={d.lapOf} />
          </View>

          <TyreBox flTemp={d.tyreTemps.FL} frTemp={d.tyreTemps.FR} rrTemp={d.tyreTemps.RR} rlTemp={d.tyreTemps.RL} />

          <FuelBox currentFuelPercent={d.fuel} />
        </View>

        {/* center column — gear over speed */}
        <View style={styles.centerCol}>
          <GearSpeedBox currentSpeed={d.speed} currentGear={d.gear} />

          <TimesBox currentLapMs={d.currentLapMs} lastLapMs={d.lastLapMs} bestLapMs={d.bestLapMs} />
        </View>

        {/* right column — pedal inputs */}
        <InputsBox throttle={d.throttle} brake={d.brake} angle={d.steeringWheelAngle || 0} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1, flexDirection: "row", gap: STAGE_GAP, minHeight: 0 },
  leftCol: { width: 216, gap: STAGE_GAP },
  centerCol: { flex: 1, minWidth: 0, gap: STAGE_GAP },
  row9: { flexDirection: "row", gap: STAGE_GAP },
});
