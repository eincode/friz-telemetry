import { ThemedText } from "@/components/themed-text";
import { Divider } from "@/components/ui/glass-card";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { Sweep } from "@/components/ui/sweep";
import {
  alpha,
  Fonts,
  Glass,
  Motion,
  Palette,
  Radius,
  Space,
  TABULAR,
} from "@/constants/theme";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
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
  /** Relay photo URL; absent when the driver has none. */
  photoUrl?: string;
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
  name: 30, // headlineLg — first name
  surname: 18, // labelLg — the rest of the name
  psn: 18, // bodySm
  foot: 20, // the select radio (labelLg is 18)
} as const;

const RADIO = 20;

/** "Adam Alamsyah" → ["Adam", "Alamsyah"]: big first line, small second. */
function splitName(fullName: string): [string, string] {
  const [first = "", ...rest] = fullName.trim().split(/\s+/);
  return [first, rest.join(" ")];
}

/** Up to two initials for a driver without a photo. */
function initialsOf(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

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
  photoUrl,
  index,
  selected = false,
  disabled = false,
  onPress,
}: {
  fullName: string;
  psnId: string;
  hasJoinedSession: boolean;
  photoUrl?: string;
  index: number;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const pressed = useSharedValue(0);
  const [firstName, surname] = splitName(fullName);
  // Fall back to initials if the relay drops it (session reset, driver removed).
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = !!photoUrl && failedUrl !== photoUrl;
  const driverNumber = String(index + 1).padStart(2, "0");
  const joinedText = hasJoinedSession ? "JOINED" : "NOT JOINED";
  const isDisabled = disabled || hasJoinedSession;

  const pressStyle = useAnimatedStyle(() => ({
    opacity: pressed.value,
  }));

  const cta = hasJoinedSession
    ? "In session"
    : selected
      ? "Selected"
      : "Select";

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
      {/* Full-bleed portrait behind everything, anchored to the top so heads
          are never cut; fades into the card for the text below. */}
      <View
        pointerEvents="none"
        style={[styles.backdrop, hasJoinedSession && styles.backdropJoined]}
      >
        {showPhoto ? (
          <Image
            source={{ uri: photoUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="top"
            transition={Motion.stateChange.duration}
            onError={() => setFailedUrl(photoUrl)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <ThemedText style={styles.initials}>
            {initialsOf(fullName)}
          </ThemedText>
        )}
      </View>
      <LinearGradient
        pointerEvents="none"
        colors={[alpha(Palette.surface, 0.55), "transparent"]}
        locations={[0, 1]}
        style={styles.topFade}
      />
      <LinearGradient
        pointerEvents="none"
        colors={["transparent", alpha(Palette.surface, 0.94)]}
        locations={[0.35, 0.8]}
        style={StyleSheet.absoluteFill}
      />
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

      <View style={styles.spacer} />

      <View>
        <ThemedText
          variant="headlineLg"
          style={[styles.name, hasJoinedSession && styles.nameJoined]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {firstName}
        </ThemedText>
        <ThemedText variant="labelLg" style={styles.surname} numberOfLines={1}>
          {surname}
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
      <View style={styles.spacer} />
      <View>
        <View style={styles.nameLine}>
          <View style={[styles.bone, { width: "56%", height: 18 }]} />
        </View>
        <View style={styles.surnameLine}>
          <View
            style={[
              styles.bone,
              styles.boneFaint,
              { width: "64%", height: 10 },
            ]}
          />
        </View>
        <View style={styles.psnLine}>
          <View
            style={[
              styles.bone,
              styles.boneFaint,
              { width: "48%", height: 10 },
            ]}
          />
        </View>
      </View>
      <Divider />
      <View style={styles.foot}>
        <View
          style={[styles.bone, styles.boneFaint, { width: 44, height: 10 }]}
        />
        <View style={[styles.radio, styles.radioJoined]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Fills its cell, which the row stretches to the screen's height; the
  // photo slot takes whatever the fixed line boxes leave over.
  card: {
    ...Glass.card,
    flex: 1,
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
  backdrop: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  backdropJoined: { opacity: 0.5 },
  topFade: { position: "absolute", top: 0, left: 0, right: 0, height: 72 },
  initials: {
    fontFamily: Fonts.display,
    fontSize: 56,
    lineHeight: 64,
    color: alpha(Palette.onSurfaceDim, 0.5),
    // Sit above the name block, not dead centre behind it.
    marginBottom: 96,
  },
  spacer: { flex: 1 },
  nameLine: { height: LINE.name, justifyContent: "center" },
  surnameLine: { height: LINE.surname, justifyContent: "center" },
  psnLine: { height: LINE.psn, justifyContent: "center", marginTop: Space.xs },
  name: {
    color: Palette.onSurface,
    height: LINE.name,
    textTransform: "uppercase",
  },
  nameJoined: { color: Palette.onSurfaceMuted },
  surname: {
    color: Palette.onSurfaceMuted,
    height: LINE.surname,
    textTransform: "uppercase",
    letterSpacing: 1.6,
  },
  psnId: {
    color: Palette.primaryText,
    height: LINE.psn,
    marginTop: Space.xs,
  },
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
