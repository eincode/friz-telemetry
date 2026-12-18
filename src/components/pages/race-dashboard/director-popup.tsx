import { memo, useEffect, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { alpha, DIRECTOR_STYLE, DirectorLevel, Glass, Motion, Palette, Radius, Space, TABULAR } from "@/constants/theme";
import type { DirectorMessage } from "@/store/directorMessageStore";

/** DESIGN.md modal motion: decelerate in (200ms), accelerate out (160ms). */
const ENTER = FadeIn.duration(Motion.modalEnter.duration).easing(Easing.bezier(...Motion.modalEnter.bezier));
const EXIT = FadeOut.duration(Motion.modalExit.duration).easing(Easing.bezier(...Motion.modalExit.bezier));

/** Auto-dismiss window per level, in ms; the drain bar empties over it. */
const DURATION_MS: Record<DirectorLevel, number> = {
  info: 6000,
  warning: 10000,
  penalty: 15000,
};

/**
 * Half a flash cycle (bright → dim). A full cycle is 800 ms, 1.25 flashes a
 * second: well under WCAG 2.3.1's three flashes per second.
 */
const FLASH_HALF_MS = 400;

/** Side bars' opacity at the dim end of the pulse (bright end is 1). */
const SIDE_BAR_DIM = 0.2;
/** Gap between the card and each side bar. */
const SIDE_BAR_GAP = Space.lg;

/**
 * Race-director message as an elevated glass sheet over a scrim. The level
 * label is the headline. Warning and penalty flash their border, code tag and
 * drain bar, plus a full-height level-coloured bar on each side running from
 * the card's margin to the screen edge (all steady under reduce motion); info is calm
 * and neutral, with no side bars. Memoised:
 * the dashboard re-renders per packet, but this only needs to when the lap or
 * the elapsed-time readout changes. The auto-dismiss timer restarts per
 * message id, not on re-render.
 */
export const DirectorPopup = memo(function DirectorPopup({
  message,
  lap,
  elapsed,
  onDismiss,
}: {
  message: DirectorMessage;
  lap: number;
  elapsed: string;
  onDismiss: () => void;
}) {
  const directorStyle = DIRECTOR_STYLE[message.level];
  const duration = DURATION_MS[message.level];
  const reduceMotion = useReducedMotion();
  const flashing = directorStyle.flash && !reduceMotion;

  // Latest dismiss handler, so a new callback never restarts the timer.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  const w = useSharedValue(1);
  useEffect(() => {
    w.value = 1;
    // The drain is a countdown, not decoration: it runs under reduce motion too.
    w.value = withTiming(0, { duration, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
    const timer = setTimeout(() => onDismissRef.current(), duration);
    return () => {
      cancelAnimation(w);
      clearTimeout(timer);
    };
  }, [message.id, duration, w]);

  // 1 = bright, 0 = dim. Held at 1 (steady, emphasised) when not flashing.
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = 1;
    if (!flashing) return;
    pulse.value = withRepeat(
      withTiming(0, { duration: FLASH_HALF_MS, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [message.id, flashing, pulse]);

  const drain = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));

  const flashColor = directorStyle.color;
  // Tag tint peaks at 0.24 so the code text keeps ≥ 4.5:1 on it.
  const tagDim = alpha(flashColor, 0.08);
  const tagBright = alpha(flashColor, 0.24);
  const ringStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const tagStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pulse.value, [0, 1], [tagDim, tagBright]),
  }));
  const drainFlash = useAnimatedStyle(() => ({ opacity: 0.35 + 0.65 * pulse.value }));
  const sideBarStyle = useAnimatedStyle(() => ({ opacity: SIDE_BAR_DIM + (1 - SIDE_BAR_DIM) * pulse.value }));

  return (
    <Animated.View entering={ENTER} exiting={EXIT} style={styles.overlay}>
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={`Race director ${directorStyle.label}: ${message.body}. Tap to dismiss`}
        style={styles.press}
      >
        <View style={styles.scrim} />
        <View style={styles.row}>
          {/* Warning / penalty: a full-height bar from the card's margin out to each screen edge, pulsing with the card. */}
          {directorStyle.flash ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.sideBar, styles.sideBarLeft, { backgroundColor: flashColor }, sideBarStyle]}
            />
          ) : null}
          <View style={styles.cardColumn}>
            <GlassCard elevated style={[styles.popup, { borderColor: directorStyle.border }]}>
              {/* Full-colour border over the tinted one; its opacity is the flash. */}
              {directorStyle.flash ? (
                <Animated.View pointerEvents="none" style={[styles.flashRing, { borderColor: flashColor }, ringStyle]} />
              ) : null}
              <View style={styles.popupMetaRow}>
                <View style={styles.kickerRow}>
                  <Animated.View
                    style={[
                      styles.codeTag,
                      directorStyle.flash ? tagStyle : { backgroundColor: alpha(directorStyle.color, 0.16) },
                    ]}
                  >
                    <ThemedText variant="labelMd" style={{ color: directorStyle.color }}>
                      {directorStyle.code}
                    </ThemedText>
                  </Animated.View>
                  <ThemedText variant="labelMd" style={styles.popupKicker}>
                    Race director
                  </ThemedText>
                </View>
                <ThemedText variant="labelMd" style={styles.popupMeta}>
                  Lap {lap} · {elapsed} elapsed
                </ThemedText>
              </View>

              <View style={styles.popupContent}>
                <ThemedText variant="headlineMd" accessibilityRole="header" style={styles.popupTitle}>
                  {directorStyle.label}
                </ThemedText>
                <ThemedText variant="bodyMd" style={styles.popupText}>
                  {message.body}
                </ThemedText>
              </View>

              <View style={styles.popupFoot}>
                <View style={styles.drainTrack}>
                  <Animated.View
                    style={[styles.drainFill, { backgroundColor: directorStyle.color }, drain, directorStyle.flash && drainFlash]}
                  />
                </View>
                <ThemedText variant="labelMd" style={styles.dismissHint}>
                  Tap anywhere to dismiss
                </ThemedText>
              </View>
            </GlassCard>
          </View>
          {directorStyle.flash ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.sideBar, styles.sideBarRight, { backgroundColor: flashColor }, sideBarStyle]}
            />
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
  },
  press: { flex: 1 },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Glass.backdrop,
  },
  // Opaque elevated surface: the sheet sits on a backdrop anyway, and a solid
  // fill lets iOS draw the ambient shadow from a cheap rounded-rect path.
  // Full-screen row: [left bar][card column][right bar]. The card stays
  // centred near the top; the bars take the remaining width on each side and
  // run the full height of the screen.
  row: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
  },
  sideBar: { flex: 1, minWidth: 0 },
  sideBarLeft: { marginRight: SIDE_BAR_GAP },
  sideBarRight: { marginLeft: SIDE_BAR_GAP },
  cardColumn: {
    width: 566,
    maxWidth: "92%",
    flexShrink: 1,
    paddingTop: 76,
  },
  popup: {
    gap: Space.md,
    backgroundColor: Palette.surfaceElevated,
  },
  popupMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.md,
  },
  // Sits exactly over the card's 1px border.
  flashRing: {
    position: "absolute",
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderWidth: 1,
    borderRadius: Radius.base,
  },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: Space.sm },
  // A short uppercase code as a tonal tag, 6px like every rectangle.
  codeTag: {
    borderRadius: Radius.base,
    paddingHorizontal: Space.sm,
    paddingVertical: 2,
  },
  popupKicker: { color: Palette.onSurfaceMuted },
  popupMeta: { color: Palette.onSurfaceDim, fontVariant: TABULAR },
  popupContent: { gap: Space.xs },
  popupTitle: { color: Palette.onSurface },
  popupText: { color: Palette.onSurfaceMuted },
  popupFoot: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
  },
  drainTrack: {
    flex: 1,
    height: 4,
    borderRadius: Radius.sm,
    backgroundColor: alpha(Palette.onSurface, 0.08),
    overflow: "hidden",
  },
  drainFill: { height: "100%", borderRadius: Radius.sm },
  dismissHint: { color: Palette.onSurfaceDim },
});
