import { StyleSheet, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { Palette } from "@/constants/theme";

/**
 * Near-black canvas (`#0f1013`) with large, soft ambient glows (DESIGN.md →
 * Elevation): indigo top-left, cool slate mid-left, teal/blue bottom-right —
 * never red. Glass cards are translucent, so this is what gives them depth.
 * Place it as the first child of a screen root (fills absolutely, ignores
 * touches). Static: renders once.
 */
export function ScreenBackground() {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.canvas]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="glowIndigo" cx="8" cy="0" r="62" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#4f5ef0" stopOpacity={0.22} />
            <Stop offset="1" stopColor="#4f5ef0" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="glowSlate" cx="0" cy="58" r="48" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#64748b" stopOpacity={0.12} />
            <Stop offset="1" stopColor="#64748b" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="glowTeal" cx="100" cy="100" r="66" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#0ea5b7" stopOpacity={0.14} />
            <Stop offset="0.5" stopColor="#3b82f6" stopOpacity={0.06} />
            <Stop offset="1" stopColor="#3b82f6" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowIndigo)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowSlate)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowTeal)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { backgroundColor: Palette.surface },
});
