import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { alpha, Palette } from "@/constants/theme";

/**
 * Midnight-slate backdrop with two soft, wide color glows. Glass cards are
 * translucent, so this is what gives them their frosted depth. Place it as the
 * first child of a screen root (it fills absolutely and ignores touches).
 */
export function ScreenBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[Palette.surfaceContainerLow, Palette.background, Palette.background]}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[alpha(Palette.primaryContainer, 0.32), "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.7 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={["transparent", alpha(Palette.surfaceBright, 0.38)]}
        start={{ x: 0.35, y: 0.25 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
