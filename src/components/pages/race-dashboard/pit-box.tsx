import { useEffect, useState } from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Fonts, Space, TABULAR } from "@/constants/theme";
import { getPitTimeMs, useConsoleConnectionStore } from "@/store/consoleConnectionStore";

const PIT_YELLOW = "#FFD600";
const PIT_TEXT = "#000000";
const PIT_RADIUS = 12;
/** The readout counts in tenths, so a 10 Hz tick is all it needs. */
const TICK_MS = 100;
/** How long the final pit time stays up after the car leaves the pit. */
const HOLD_AFTER_EXIT_MS = 5000;

/** Decelerates in, accelerates out: it arrives with intent and clears fast. */
const ENTER = { duration: 320, easing: Easing.out(Easing.cubic) };
const EXIT = { duration: 240, easing: Easing.in(Easing.cubic) };
/**
 * Share of the box's width the content travels while the wipe reveals it.
 * The wipe's edge covers the whole width, so the content trails it.
 */
const SLIDE_SHARE = 0.4;

/**
 * Bright yellow "PIT 12.3s" box, shown over every dashboard view while the
 * car is in the pit, then with the final stop time for 5 s after it leaves.
 * Positioned in the right of the upper third. It only selects `inPit`, so it
 * doesn't re-render per packet; the clock runs on its own timer.
 */
export function PitOverlay({ style }: { style?: ViewStyle }) {
  const inPit = useConsoleConnectionStore((s) => s.inPit);
  const holding = usePitExitHold();
  return (
    <View pointerEvents="none" style={[styles.upperThird, style]}>
      <PitBox visible={inPit || holding} live={inPit} />
    </View>
  );
}

/**
 * True for HOLD_AFTER_EXIT_MS after the car drives out of the pit. A session
 * reset or disconnect also clears `inPit`, but bumps `sessionId` in the same
 * update, so those don't hold the box up.
 */
function usePitExitHold(): boolean {
  const [holding, setHolding] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };
    const unsubscribe = useConsoleConnectionStore.subscribe((s, prev) => {
      if (s.inPit === prev.inPit && s.sessionId === prev.sessionId) return;
      stop();
      const exited = prev.inPit && !s.inPit && s.sessionId === prev.sessionId;
      setHolding(exited);
      if (exited) timer = setTimeout(() => setHolding(false), HOLD_AFTER_EXIT_MS);
    });
    return () => {
      unsubscribe();
      stop();
    };
  }, []);
  return holding;
}

/**
 * Slides in from the right while a wipe reveals it from the right edge
 * leftwards; on the way out it slides back right while the wipe hides it
 * from the left edge rightwards. A clipping frame holds the box's final
 * bounds; inside it a window, also clipping, moves in from the right, so the
 * window's left edge is the wipe. The content counter-moves inside the
 * window so that, on screen, it only slides by SLIDE_SHARE of the width.
 * Offsets are percentages of the box's own width, so nothing is measured.
 *
 * The readout re-renders at 10 Hz inside these animated views, and those
 * commits appear to put back the style React last rendered, the hidden
 * first frame, over the animated one: the box stayed hidden while the timer
 * ran. So nothing is set from JS outside React (an earlier version gated on
 * a measured width), and once the entry settles the box re-renders, so the
 * style React holds is the shown one.
 *
 * It stays mounted until the exit has finished; showing again mid-exit turns
 * it straight back round.
 */
function PitBox({ visible, live }: { visible: boolean; live: boolean }) {
  const [mounted, setMounted] = useState(visible);
  // Mounted in render, not an effect, so the entry starts on this frame.
  if (visible && !mounted) setMounted(true);

  // Bumped when an entry settles, only to re-render (see above).
  const [, setShownCount] = useState(0);
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!mounted) return;
    const onShown = () => setShownCount((n) => n + 1);
    progress.value = withTiming(visible ? 1 : 0, visible ? ENTER : EXIT, (finished) => {
      // Not finished means it was turned round; that run settles instead.
      if (!finished) return;
      if (visible) scheduleOnRN(onShown);
      else scheduleOnRN(setMounted, false);
    });
  }, [visible, mounted, progress]);

  // How far the box is from shown, in % of its width.
  const windowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: `${(1 - progress.value) * 100}%` as const }],
  }));
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: `${-(1 - progress.value) * 100 * (1 - SLIDE_SHARE)}%` as const }],
  }));

  if (!mounted) return null;
  return (
    <View style={styles.frame}>
      <Animated.View style={[styles.window, windowStyle]}>
        <Animated.View style={contentStyle}>
          <PitReadout live={live} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** While `live` the time counts up; after that it stays on the last reading. */
function PitReadout({ live }: { live: boolean }) {
  const [ms, setMs] = useState(getPitTimeMs);
  useEffect(() => {
    if (!live) return;
    const tick = () => setMs(getPitTimeMs());
    tick();
    const id = setInterval(tick, TICK_MS);
    return () => {
      clearInterval(id);
      // The stop's final time, timed to when the car first passed the limit.
      tick();
    };
  }, [live]);

  const seconds = (Math.floor(ms / 100) / 10).toFixed(1);
  return (
    <View
      style={styles.box}
      accessibilityRole="alert"
      accessibilityLabel={live ? `In pit, ${seconds} seconds` : `Pit stop, ${seconds} seconds`}
    >
      <Text style={styles.label} allowFontScaling={false}>
        PIT
      </Text>
      <Text style={[styles.label, styles.time]} allowFontScaling={false}>
        {seconds}s
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // The top third of the dashboard; the box sits centred in it, on the right.
  upperThird: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "33.333%",
    justifyContent: "center",
    alignItems: "flex-end",
    zIndex: 2,
  },
  frame: { borderRadius: PIT_RADIUS, overflow: "hidden" },
  window: { overflow: "hidden" },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xxl,
    backgroundColor: PIT_YELLOW,
    borderRadius: PIT_RADIUS,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.md,
  },
  label: {
    color: PIT_TEXT,
    fontFamily: Fonts.interBold,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -0.5,
    fontVariant: TABULAR,
  },
  // Fixed width for "00.0s", so the box doesn't twitch as digits change.
  time: { minWidth: 128, textAlign: "right" },
});
