import { memo, useEffect, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { alpha, DIRECTOR_STYLE, DirectorKind, Glass, Motion, Palette, Radius, Space, TABULAR } from "@/constants/theme";

/** DESIGN.md modal motion: decelerate in (200ms), accelerate out (160ms). */
const ENTER = FadeIn.duration(Motion.modalEnter.duration).easing(Easing.bezier(...Motion.modalEnter.bezier));
const EXIT = FadeOut.duration(Motion.modalExit.duration).easing(Easing.bezier(...Motion.modalExit.bezier));

export interface DirectorMessage {
  kind: DirectorKind;
  title: string;
  body: string;
  /** Auto-dismiss window in ms; the timer bar drains over this. Default 6000. */
  duration?: number;
}

/**
 * Race-director message as an elevated glass sheet over a scrim. Memoised:
 * the dashboard re-renders per packet, but this only needs to when the lap
 * or the elapsed-time readout changes.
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
  const directorStyle = DIRECTOR_STYLE[message.kind];
  const duration = message.duration ?? 6000;
  const w = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    w.value = 1;
    w.value = withTiming(0, { duration, easing: Easing.linear });
    timer.current = setTimeout(onDismiss, duration);
    return () => {
      cancelAnimation(w);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [message, duration, onDismiss, w]);

  const drain = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));

  return (
    <Animated.View entering={ENTER} exiting={EXIT} style={styles.overlay}>
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={`Race director ${directorStyle.code}: ${message.title}. ${message.body}. Tap to dismiss`}
        style={styles.press}
      >
        <View style={styles.scrim} />
        <GlassCard elevated style={[styles.popup, { borderColor: directorStyle.border }]}>
          <View style={styles.popupMetaRow}>
            <View style={styles.kickerRow}>
              <View style={[styles.codeTag, { backgroundColor: alpha(directorStyle.color, 0.16) }]}>
                <ThemedText variant="labelMd" style={{ color: directorStyle.color }}>
                  {directorStyle.code}
                </ThemedText>
              </View>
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
              {message.title}
            </ThemedText>
            <ThemedText variant="bodyMd" style={styles.popupText}>
              {message.body}
            </ThemedText>
          </View>

          <View style={styles.popupFoot}>
            <View style={styles.drainTrack}>
              <Animated.View style={[styles.drainFill, { backgroundColor: directorStyle.color }, drain]} />
            </View>
            <ThemedText variant="labelMd" style={styles.dismissHint}>
              Tap anywhere to dismiss
            </ThemedText>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
  },
  press: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 76,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Glass.backdrop,
  },
  // Opaque elevated surface: the sheet sits on a backdrop anyway, and a solid
  // fill lets iOS draw the ambient shadow from a cheap rounded-rect path.
  popup: {
    width: 566,
    maxWidth: "92%",
    gap: Space.md,
    backgroundColor: Palette.surfaceElevated,
  },
  popupMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.md,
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
