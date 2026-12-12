import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { ScreenBackground } from '@/components/ui/screen-background';
import { Palette, Radius } from '@/constants/theme';

/**
 * Brand mark: an indigo tile holding a white telemetry trace — the same path
 * as `BrandMark`, and drawn to match the native splash image
 * (assets/images/splash-icon.png at imageWidth 96) so the hand-off is seamless.
 */
const TRACE = 'M4 34 C12 34 14 20 22 20 S30 40 38 30 S46 8 54 12 S62 26 68 20';

function SplashMark() {
  return (
    <View style={styles.mark}>
      <Svg width={67.2} height={48} viewBox="0 0 72 48">
        <Path
          d={TRACE}
          fill="none"
          stroke={Palette.onPrimary}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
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
    width: 96,
    height: 96,
    borderRadius: Radius.base,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.primary,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
