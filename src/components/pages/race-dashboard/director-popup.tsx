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

import { boxLabelStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { alpha, DIRECTOR_STYLE, DirectorKind, Motion, Palette, Radius, Type } from "@/constants/theme";

/** DESIGN.md surface motion: decelerate in, accelerate out. */
const ENTER = FadeIn.duration(Motion.surfaceEnter.duration).easing(Easing.bezier(...Motion.surfaceEnter.bezier));
const EXIT = FadeOut.duration(Motion.surfaceExit.duration).easing(Easing.bezier(...Motion.surfaceExit.bezier));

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
  }, [message, duration]);

  const drain = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));

  return (
    <Animated.View entering={ENTER} exiting={EXIT} style={styles.overlay}>
      <Pressable onPress={onDismiss} accessibilityRole="button" style={styles.press}>
        <View style={styles.scrim} />
        <GlassCard radius="xl" elevated style={[styles.popup, { borderColor: directorStyle.border }]}>
          <View style={styles.popupMetaRow}>
            <View style={styles.kickerRow}>
              <View style={[styles.badge, { backgroundColor: alpha(directorStyle.color, 0.16) }]}>
                <ThemedText style={[styles.badgeCode, { color: directorStyle.color }]}>{directorStyle.code}</ThemedText>
              </View>
              <ThemedText style={styles.popupKicker}>RACE DIRECTOR</ThemedText>
            </View>
            <ThemedText style={styles.popupMeta}>
              LAP {lap} · {elapsed} ELAPSED
            </ThemedText>
          </View>

          <View style={styles.popupContent}>
            <ThemedText style={[styles.popupTitle, { color: directorStyle.color }]}>{message.title}</ThemedText>
            <ThemedText style={styles.popupText}>{message.body}</ThemedText>
          </View>

          <View style={styles.popupFoot}>
            <View style={styles.drainTrack}>
              <Animated.View style={[styles.drainFill, { backgroundColor: directorStyle.color }, drain]} />
            </View>
            <ThemedText style={styles.dismissHint}>Tap anywhere to dismiss</ThemedText>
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
    backgroundColor: alpha(Palette.background, 0.66),
  },
  // Opaque elevated surface: the sheet sits on a scrim anyway, and a solid
  // fill lets iOS draw the ambient shadow from a cheap rounded-rect path.
  popup: {
    width: 566,
    maxWidth: "92%",
    gap: 12,
    backgroundColor: Palette.surfaceContainerHigh,
  },
  popupMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: {
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeCode: boxLabelStyle,
  popupKicker: { ...boxLabelStyle, color: Palette.onSurfaceVariant },
  popupMeta: { ...Type.monoSm, color: Palette.outline },
  popupContent: { gap: 4 },
  popupTitle: Type.headlineMd,
  popupText: { ...Type.bodyMd, color: alpha(Palette.onSurface, 0.85) },
  popupFoot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  drainTrack: {
    flex: 1,
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.outlineVariant, 0.6),
    overflow: "hidden",
  },
  drainFill: { height: "100%", borderRadius: Radius.full },
  dismissHint: { ...Type.bodyMd, fontSize: 12, lineHeight: 16, color: Palette.outline },
});
