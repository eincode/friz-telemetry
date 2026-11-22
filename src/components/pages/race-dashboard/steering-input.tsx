import { boxLabelStyle, BOX_PADDING } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { alpha, HUE, Palette, Radius } from "@/constants/theme";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

/** Wheel ink: soft on-surface, with the 12 o'clock mark in primary cyan. */
const WHEEL = alpha(Palette.onSurface, 0.85);

export function SteeringPanel({ angle }: { angle: number }) {
  const rot = useSharedValue(angle);
  useEffect(() => {
    rot.value = withTiming(angle, { duration: 1, easing: Easing.linear });
  }, [angle, rot]);
  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.value}deg` }],
  }));

  return (
    <GlassCard padding={BOX_PADDING} style={styles.steerBox}>
      <View style={styles.inputHead}>
        <ThemedText style={[styles.boxLabel, { color: HUE.steering.label }]}>STEERING</ThemedText>
      </View>
      <View style={styles.steerStage}>
        <View style={styles.steerCentreTick} />
        <Animated.View style={[styles.wheel, wheelStyle]}>
          <View style={styles.wheelRim} />
          <View style={[styles.wheelSpoke, styles.wheelSpokeLeft]} />
          <View style={[styles.wheelSpoke, styles.wheelSpokeRight]} />
          <View style={styles.wheelSpokeDown} />
          <View style={styles.wheelHub} />
          <View style={styles.wheelMark} />
        </Animated.View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  inputHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  boxLabel: boxLabelStyle,
  steerBox: { flex: 1, minHeight: 0, gap: 6 },
  steerStage: {
    flex: 1,
    minHeight: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  steerCentreTick: {
    position: "absolute",
    top: 0,
    width: 3,
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.onSurfaceVariant, 0.7),
  },
  wheel: { width: 74, height: 74 },
  wheelRim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 37,
    borderWidth: 5,
    borderColor: WHEEL,
  },
  wheelSpoke: {
    position: "absolute",
    top: 34,
    height: 6,
    borderRadius: 3,
    backgroundColor: WHEEL,
  },
  wheelSpokeLeft: { left: 7, right: 37 },
  wheelSpokeRight: { right: 7, left: 37 },
  wheelSpokeDown: {
    position: "absolute",
    left: 34,
    top: 34,
    bottom: 7,
    width: 6,
    borderRadius: 3,
    backgroundColor: WHEEL,
  },
  wheelHub: {
    position: "absolute",
    left: 26,
    top: 26,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.surfaceContainerHighest,
    borderWidth: 3,
    borderColor: WHEEL,
  },
  wheelMark: {
    position: "absolute",
    left: 32,
    top: 0,
    width: 10,
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: Palette.primary,
  },
});
