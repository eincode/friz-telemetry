import { StyleSheet, View } from "react-native";

import { STAGE_GAP } from "@/components/pages/race-dashboard/box";
import { InputBar, PEDAL_FILL } from "@/components/pages/race-dashboard/input-bar";
import { SteeringPanel } from "./steering-input";

export function InputsBox({
  throttle,
  brake,
  angle,
}: {
  throttle: number;
  brake: number;
  angle: number;
}) {
  return (
    <View style={styles.rightCol}>
      <View style={styles.pedals}>
        <InputBar hue="throttle" label="THRTL" value={throttle} colors={PEDAL_FILL.throttle} />
        <InputBar hue="brake" label="BRK" value={brake} colors={PEDAL_FILL.brake} />
      </View>
      <View style={styles.steer}>
        <SteeringPanel angle={angle} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rightCol: { width: 230, gap: STAGE_GAP },
  pedals: { flex: 1, minHeight: 0, gap: STAGE_GAP },
  steer: { flex: 1, minHeight: 0 },
});
