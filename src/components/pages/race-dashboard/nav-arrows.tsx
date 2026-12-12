import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { Glass, Motion, Space } from "@/constants/theme";

export type ArrowDirection = "up" | "down" | "left" | "right";

/** How long the arrows stay up after the last touch, then how long they take to fade. */
const VISIBLE_MS = 3000;
const FADE_MS = 1000;
/** 44 dp: the minimum comfortable touch target. */
const SIZE = 44;
const ICON = 22;

const ROTATION: Record<ArrowDirection, string> = {
  right: "0deg",
  down: "90deg",
  left: "180deg",
  up: "-90deg",
};

const LABEL: Record<ArrowDirection, string> = {
  up: "Previous dashboard view",
  down: "Next dashboard view",
  left: "Page to the left",
  right: "Page to the right",
};

/**
 * Glass circle buttons with white chevrons along the screen edges, for paging
 * the dashboard without a swipe. They show for 3 s, then fade out over 1 s;
 * each change of `touches` (bumped on any touch of the screen) brings them
 * back for another 3 s. Faded arrows ignore touches, so the screen
 * underneath gets them.
 */
export function NavArrows({
  touches,
  directions,
  onPress,
}: {
  touches: SharedValue<number>;
  directions: readonly ArrowDirection[];
  onPress: (direction: ArrowDirection) => void;
}) {
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(1);
  const [live, setLive] = useState(true);
  // Bumped per touch; restarting the effect below restarts the 3 s.
  const [shownAt, setShownAt] = useState(0);

  const show = () => {
    setLive(true);
    setShownAt((n) => n + 1);
    opacity.set(withTiming(1, Motion.stateChange));
  };
  useAnimatedReaction(
    () => touches.value,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(show);
    },
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      opacity.set(
        withTiming(0, { duration: FADE_MS }, (finished) => {
          // Not finished means a touch brought them back mid-fade.
          if (finished) scheduleOnRN(setLive, false);
        }),
      );
    }, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [shownAt, opacity]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const place: Record<ArrowDirection, ViewStyle> = {
    left: { left: Math.max(Space.md, insets.left), top: "50%", marginTop: -SIZE / 2 },
    right: { right: Math.max(Space.md, insets.right), top: "50%", marginTop: -SIZE / 2 },
    up: { top: Math.max(Space.md, insets.top), left: "50%", marginLeft: -SIZE / 2 },
    down: { bottom: Math.max(Space.md, insets.bottom), left: "50%", marginLeft: -SIZE / 2 },
  };

  return (
    <Animated.View pointerEvents={live ? "box-none" : "none"} style={[StyleSheet.absoluteFill, fadeStyle]}>
      {directions.map((d) => (
        <Pressable
          key={d}
          accessibilityRole="button"
          accessibilityLabel={LABEL[d]}
          hitSlop={Space.sm}
          onPress={() => onPress(d)}
          style={[styles.circle, place[d]]}
        >
          {({ pressed }) => (
            <>
              <Frost />
              {pressed ? <View pointerEvents="none" style={styles.pressed} /> : null}
              <Svg width={ICON} height={ICON} viewBox="0 0 24 24" style={{ transform: [{ rotate: ROTATION[d] }] }}>
                <Path
                  d="M9 5l7 7-7 7"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </>
          )}
        </Pressable>
      ))}
    </Animated.View>
  );
}

/**
 * The frost: a milky sheen, brightest at the top edge where the light
 * catches it, over the circle's translucent fill. There is no cheap backdrop
 * blur in React Native (theme.ts → Glass), so the frost is drawn on, and
 * reads the same over the glass dashboard and the black wheel dashes.
 */
function Frost() {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="frost" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
          <Stop offset="0.55" stopColor="#ffffff" stopOpacity={0.06} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0.1} />
        </LinearGradient>
      </Defs>
      <Circle cx="50" cy="50" r="50" fill="url(#frost)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  // Glass recipe, made round and frostier than a card: a denser milky fill
  // and a brighter rim, so the arrows hold up over busy or pure-black pages.
  circle: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  pressed: { ...StyleSheet.absoluteFill, backgroundColor: Glass.pressed },
});
