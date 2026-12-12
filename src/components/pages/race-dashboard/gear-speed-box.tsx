import { StyleSheet, View } from "react-native";

import { formatGear } from "@/components/pages/race-dashboard/dash-shared";
import { BOX_PADDING, captionStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { Palette, Space, Type } from "@/constants/theme";

/**
 * Gear over speed — the two largest figures on the dashboard. Speed sits in a
 * fixed-width, right-aligned slot so 2- and 3-digit values never shift the
 * unit or re-centre the row.
 */
export function GearSpeedBox({
  currentSpeed,
  currentGear,
}: {
  currentSpeed: number;
  currentGear: number;
}) {
  const gear = formatGear(currentGear);
  const speed = Math.round(currentSpeed);
  return (
    <GlassCard padding={BOX_PADDING} style={styles.driveBox}>
      <View style={styles.group} accessible accessibilityLabel={`Gear ${gear}`}>
        <ThemedText variant="labelMd" style={captionStyle}>
          Gear
        </ThemedText>
        <ThemedText variant="readoutXl" style={styles.gear}>
          {gear}
        </ThemedText>
      </View>
      <View style={styles.speedRow} accessible accessibilityLabel={`Speed ${speed} kilometres per hour`}>
        <ThemedText variant="readoutXl" numberOfLines={1} style={styles.speed}>
          {speed}
        </ThemedText>
        <ThemedText variant="labelMd" style={[captionStyle, styles.speedUnit]}>
          KM/H
        </ThemedText>
      </View>
    </GlassCard>
  );
}

/** Three tabular digits of `readout-xl`, with a little slack. */
const SPEED_W = 108;
/** Same width as the value, so the value column stays visually centred. */
const UNIT_W = 40;

const styles = StyleSheet.create({
  driveBox: {
    flex: 1,
    minHeight: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: Space.xs,
  },
  group: { alignItems: "center" },
  // The gear is the one hero figure on the page.
  gear: {
    ...Type.readoutHero,
    color: Palette.onSurface,
  },
  speedRow: { flexDirection: "row", alignItems: "baseline", gap: Space.sm, paddingLeft: UNIT_W + Space.sm },
  speed: { width: SPEED_W, textAlign: "right", color: Palette.onSurface },
  speedUnit: { width: UNIT_W },
});
