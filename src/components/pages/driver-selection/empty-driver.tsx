import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { PrimaryButton } from "@/components/ui/primary-button";
import { Palette, Space } from "@/constants/theme";

const noop = () => {};

/**
 * Empty registry: one glass card, one placeholder glyph, one primary action.
 */
export function EmptyDriver({ onUseLocal }: { onUseLocal?: () => void }) {
  return (
    <View style={styles.wrap}>
      <GlassCard padding={Space.xl} style={styles.card}>
        <Svg width={32} height={32} viewBox="0 0 24 24">
          <Circle
            cx={12}
            cy={8.5}
            r={3.5}
            stroke={Palette.onSurfaceDim}
            strokeWidth={1.5}
            fill="none"
          />
          <Path
            d="M5 19.5c1.2-3.2 3.9-5 7-5s5.8 1.8 7 5"
            stroke={Palette.onSurfaceDim}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>

        <View style={styles.copy}>
          <ThemedText variant="headlineMd" style={styles.title}>
            No drivers registered
          </ThemedText>
          <ThemedText variant="bodySm" style={styles.text}>
            The server is reachable but has no drivers in its registry. Start a
            session on the console, or continue with the local feed.
          </ThemedText>
        </View>

        <PrimaryButton text="Use local feed" onPress={onUseLocal ?? noop} />
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xl,
    maxWidth: 680,
  },
  copy: { gap: Space.xs, flexShrink: 1 },
  title: { color: Palette.onSurface },
  text: { color: Palette.onSurfaceMuted, maxWidth: 340 },
});
