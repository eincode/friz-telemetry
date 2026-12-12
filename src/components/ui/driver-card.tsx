import { ThemedText } from "@/components/themed-text";
import { Divider } from "@/components/ui/glass-card";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { Sweep } from "@/components/ui/sweep";
import {
  alpha,
  Glass,
  Motion,
  Palette,
  Radius,
  Space,
  TABULAR,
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

/*
 * Fixed line boxes shared by the card and its skeleton so both occupy exactly
 * the same footprint, and no state (selected / joined / pressed) can change a
 * card's size. Heights match the type tokens' line heights.
 */
const LINE = {
  meta: 16, // labelMd — driver number + status
  name: 20, // titleMd
  psn: 18, // bodySm
  foot: 20, // the select radio (labelLg is 18)
} as const;

const RADIO = 20;

/**
 * A selectable driver (DESIGN.md → row-level choices): the whole glass card
 * is the hit target. Selected = indigo active tint + border (no ring, no
 * scale); joined = disabled, green `JOINED` status, muted name. Pressed only
 * shifts colour.
 */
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

  const cta = hasJoinedSession ? "In session" : selected ? "Selected" : "Select";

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
      style={[styles.card, selected && Glass.cardActive]}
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

      <View style={styles.meta}>
        <ThemedText variant="labelMd" style={styles.number}>
          {driverNumber}
        </ThemedText>
        <StatusIndicator
          kind={hasJoinedSession ? "online" : "offline"}
          label={joinedText}
        />
      </View>

      <View style={styles.identity}>
        <ThemedText
          variant="titleMd"
          style={[styles.name, hasJoinedSession && styles.nameJoined]}
          numberOfLines={1}
        >
          {fullName}
        </ThemedText>
        <ThemedText variant="bodySm" style={styles.psnId} numberOfLines={1}>
          {psnId || "—"}
        </ThemedText>
      </View>

      <Divider />

      <View style={styles.foot}>
        <ThemedText
          variant="labelLg"
          style={[
            styles.cta,
            selected && styles.ctaSelected,
            hasJoinedSession && styles.ctaJoined,
          ]}
        >
          {cta}
        </ThemedText>
        <SelectIndicator selected={selected} joined={hasJoinedSession} />
      </View>
    </Pressable>
  );
}

/** Radio: hollow ring; solid indigo fill with a white check when selected. */
function SelectIndicator({
  selected,
  joined,
}: {
  selected: boolean;
  joined: boolean;
}) {
  if (selected) {
    return (
      <View style={[styles.radio, styles.radioOn]}>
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
  return <View style={[styles.radio, joined && styles.radioJoined]} />;
}

/**
 * Placeholder while the driver registry loads: the same glass card and the
 * same line boxes as `DriverCard`, with one calm shimmer.
 */
export function SkeletonCard() {
  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.highlight} />
      <Sweep active />
      <View style={styles.meta}>
        <View style={[styles.bone, { width: 18, height: 10 }]} />
        <View style={[styles.bone, { width: 64, height: 10 }]} />
      </View>
      <View style={styles.identity}>
        <View style={styles.nameLine}>
          <View style={[styles.bone, { width: "72%", height: 12 }]} />
        </View>
        <View style={styles.psnLine}>
          <View style={[styles.bone, styles.boneFaint, { width: "48%", height: 10 }]} />
        </View>
      </View>
      <Divider />
      <View style={styles.foot}>
        <View style={[styles.bone, styles.boneFaint, { width: 44, height: 10 }]} />
        <View style={[styles.radio, styles.radioJoined]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Natural height, not `flex: 1`: in the horizontal ScrollView row nothing
  // gives the cell a height, so a flexing card collapses to zero and clips.
  // Every line box below is fixed, so all cards come out the same height.
  card: {
    ...Glass.card,
    gap: Space.md,
    padding: Space.lg,
    overflow: "hidden",
  },
  highlight: {
    position: "absolute",
    top: 0,
    left: Radius.base,
    right: Radius.base,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Glass.highlight,
  },
  pressOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Glass.pressed,
  },
  pressOverlaySelected: {
    backgroundColor: alpha(Palette.primary, 0.1),
  },
  meta: {
    height: LINE.meta,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  number: { color: Palette.onSurfaceDim, fontVariant: TABULAR },
  identity: { gap: Space.xs },
  nameLine: { height: LINE.name, justifyContent: "center" },
  psnLine: { height: LINE.psn, justifyContent: "center" },
  name: { color: Palette.onSurface, height: LINE.name },
  nameJoined: { color: Palette.onSurfaceMuted },
  psnId: { color: Palette.onSurfaceMuted, height: LINE.psn },
  foot: {
    height: LINE.foot,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cta: { color: Palette.onSurface },
  ctaSelected: { color: Palette.primaryText },
  ctaJoined: { color: Palette.onSurfaceDim },
  radio: {
    width: RADIO,
    height: RADIO,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Palette.onSurfaceDim,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  radioJoined: { borderColor: alpha(Palette.onSurfaceDim, 0.35) },
  bone: {
    borderRadius: Radius.sm,
    backgroundColor: "rgba(255,255,255,0.09)",
  },
  boneFaint: { backgroundColor: "rgba(255,255,255,0.06)" },
});
