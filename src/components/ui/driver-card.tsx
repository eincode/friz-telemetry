import { ThemedText } from "@/components/themed-text";
import { Sweep } from "@/components/ui/sweep";
import {
  alpha,
  Glass,
  Motion,
  Palette,
  Radius,
  Space,
} from "@/constants/theme";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

export interface Driver {
  id: string;
  fullName: string;
  psnId: string;
  hasJoinedSession: boolean;
}

const PRESS_TIMING = {
  duration: Motion.stateChange.duration,
  easing: Easing.out(Easing.quad),
};

/** DESIGN.md `card-interactive`: a selectable glass card for one driver. */
export function DriverCard({
  fullName,
  psnId,
  hasJoinedSession,
  index,
  selected = false,
  disabled = false,
  onPress,
}: {
  fullName: string;
  psnId: string;
  hasJoinedSession: boolean;
  index: number;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const pressed = useSharedValue(0);
  const driverNumber = String(index + 1).padStart(2, "0");
  const joinedText = hasJoinedSession ? "JOINED" : "NOT JOINED";
  const isDisabled = disabled || hasJoinedSession;

  const pressStyle = useAnimatedStyle(() => ({
    opacity: pressed.value,
  }));
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.015 }],
  }));

  return (
    <Pressable
      onPress={isDisabled ? undefined : onPress}
      onPressIn={() => {
        if (!isDisabled) pressed.set(withTiming(1, PRESS_TIMING));
      }}
      onPressOut={() => {
        pressed.set(withTiming(0, PRESS_TIMING));
      }}
      accessibilityRole="button"
      accessibilityState={{
        selected: selected || hasJoinedSession,
        disabled: isDisabled,
      }}
      accessibilityLabel={`Driver ${driverNumber} ${fullName}, ${psnId || "no PSN ID"}, ${joinedText}`}
      style={styles.pressable}
    >
      <Animated.View style={[styles.frame, scaleStyle]}>
        {selected ? <View pointerEvents="none" style={styles.ring} /> : null}

        <View
          style={[
            styles.card,
            selected && styles.cardSelected,
            hasJoinedSession && styles.cardJoined,
          ]}
        >
          <View pointerEvents="none" style={styles.highlight} />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pressOverlay,
              selected && styles.pressOverlaySelected,
              pressStyle,
            ]}
          />

          <View style={styles.cardTop}>
            <View style={[styles.numBadge, selected && styles.numBadgeSelected]}>
              <ThemedText
                variant="monoMd"
                style={[
                  styles.numText,
                  selected && { color: Palette.onPrimaryContainer },
                ]}
              >
                {driverNumber}
              </ThemedText>
            </View>

            <View style={styles.statusBadge}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: hasJoinedSession
                      ? Palette.secondary
                      : Palette.outline,
                  },
                ]}
              />
              <ThemedText
                variant="labelSm"
                style={[
                  styles.statusText,
                  hasJoinedSession && { color: Palette.secondary },
                ]}
              >
                {hasJoinedSession ? "Joined" : "Not joined"}
              </ThemedText>
            </View>
          </View>

          <View style={styles.identity}>
            <ThemedText
              variant="titleLg"
              style={[styles.name, hasJoinedSession && styles.dimmed]}
              numberOfLines={1}
            >
              {fullName}
            </ThemedText>
            <ThemedText
              variant="monoSm"
              style={styles.psnId}
              numberOfLines={1}
            >
              {psnId || "—"}
            </ThemedText>
          </View>

          <View style={styles.cardFoot}>
            <ThemedText
              variant="labelLg"
              style={[
                styles.cta,
                selected && { color: Palette.primary },
                hasJoinedSession && { color: Palette.onSurfaceVariant },
              ]}
            >
              {hasJoinedSession ? "In session" : selected ? "Selected" : "Select"}
            </ThemedText>
            <SelectIndicator selected={selected} joined={hasJoinedSession} />
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** Radio-style indicator: empty ring, a cyan check when selected. */
function SelectIndicator({
  selected,
  joined,
}: {
  selected: boolean;
  joined: boolean;
}) {
  if (selected) {
    return (
      <View style={[styles.indicator, styles.indicatorOn]}>
        <Svg width={12} height={12} viewBox="0 0 12 12">
          <Path
            d="M2.5 6.2 L5 8.6 L9.5 3.6"
            stroke={Palette.onPrimary}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.indicator,
        joined && { borderColor: alpha(Palette.outlineVariant, 0.6) },
      ]}
    />
  );
}

/** Soft glass placeholder shown while the driver registry loads. */
export function SkeletonCard() {
  return (
    <View style={[styles.card, styles.skeleton]}>
      <View pointerEvents="none" style={styles.highlight} />
      <Sweep
        active
        colors={["transparent", alpha(Palette.primary, 0.05), "transparent"]}
      />
      <View style={styles.cardTop}>
        <View style={[styles.bone, { width: 44, height: 30, borderRadius: Radius.base }]} />
        <View style={[styles.bone, { width: 72, height: 22 }]} />
      </View>
      <View style={styles.identity}>
        <View style={[styles.bone, { width: "78%", height: 16 }]} />
        <View style={[styles.bone, styles.boneFaint, { width: "52%", height: 10 }]} />
      </View>
      <View style={styles.cardFoot}>
        <View style={[styles.bone, styles.boneFaint, { width: 48, height: 10 }]} />
        <View style={[styles.bone, styles.boneFaint, { width: 22, height: 22 }]} />
      </View>
    </View>
  );
}

const RING = 4;

const styles = StyleSheet.create({
  pressable: { flex: 1 },
  frame: { flex: 1 },
  ring: {
    position: "absolute",
    top: -RING,
    left: -RING,
    right: -RING,
    bottom: -RING,
    borderRadius: Radius.lg + RING,
    borderWidth: 2,
    borderColor: alpha(Palette.primary, 0.22),
  },
  card: {
    ...Glass.card,
    flex: 1,
    justifyContent: "space-between",
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.lg,
    overflow: "hidden",
  },
  cardSelected: {
    backgroundColor: alpha(Palette.primaryContainer, 0.42),
    borderColor: alpha(Palette.primary, 0.85),
  },
  cardJoined: {
    backgroundColor: alpha(Palette.surfaceContainerLow, 0.55),
    borderColor: alpha(Palette.outlineVariant, 0.25),
  },
  highlight: {
    position: "absolute",
    top: 0,
    left: Radius.lg * 0.6,
    right: Radius.lg * 0.6,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Glass.highlight,
  },
  pressOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: alpha(Palette.surfaceContainerHighest, 0.55),
  },
  pressOverlaySelected: {
    backgroundColor: alpha(Palette.primary, 0.08),
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  numBadge: {
    minWidth: 44,
    paddingVertical: Space.xs,
    paddingHorizontal: Space.sm,
    borderRadius: Radius.base,
    alignItems: "center",
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.55),
  },
  numBadgeSelected: {
    backgroundColor: alpha(Palette.primary, 0.18),
  },
  numText: { color: Palette.onSurfaceVariant },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 3,
    paddingHorizontal: Space.sm,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.55),
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { color: Palette.onSurfaceVariant },
  identity: { gap: Space.xs },
  name: { color: Palette.onSurface },
  dimmed: { color: Palette.onSurfaceVariant },
  psnId: { color: Palette.onSurfaceVariant },
  cardFoot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cta: { color: Palette.onSurface },
  indicator: {
    width: 22,
    height: 22,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: alpha(Palette.outline, 0.8),
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorOn: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  skeleton: {
    borderColor: alpha(Palette.outlineVariant, 0.25),
    backgroundColor: alpha(Palette.surfaceContainer, 0.5),
  },
  bone: {
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.surfaceContainerHighest, 0.7),
  },
  boneFaint: {
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.7),
  },
});
