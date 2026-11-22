import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { ScreenBackground } from '@/components/ui/screen-background';
import { alpha, Glass, Palette, Radius } from '@/constants/theme';

/** Brand mark: a rounded glass tile holding a soft cyan telemetry trace. */
const TRACE = 'M8 34 C14 34 16 22 22 22 S30 38 36 30 S44 12 50 14 S58 26 64 22';

function SplashMark() {
  return (
    <View style={styles.mark}>
      <View style={styles.markHighlight} />
      <Svg width={72} height={48} viewBox="0 0 72 48">
        <Path
          d={TRACE}
          fill="none"
          stroke={Palette.primary}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <View style={styles.pip} />
    </View>
  );
}

const DURATION = 600;

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const splashKeyframe = new Keyframe({
    0: {
      transform: [{ scale: 1 }],
      opacity: 1,
    },
    20: {
      opacity: 1,
    },
    70: {
      opacity: 0,
      easing: Easing.elastic(0.7),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1 }],
      easing: Easing.elastic(0.7),
    },
  });

  const image = (
    <>
      <ScreenBackground />
      <SplashMark />
    </>
  );

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}>
      {image}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 112,
    height: 112,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Glass.card.backgroundColor,
    borderWidth: 1,
    borderColor: Glass.card.borderColor,
  },
  markHighlight: {
    position: 'absolute',
    top: 0,
    left: Radius.xl * 0.6,
    right: Radius.xl * 0.6,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Glass.highlight,
  },
  pip: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 8,
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: Palette.secondary,
    borderWidth: 2,
    borderColor: alpha(Palette.secondary, 0.25),
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Palette.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
