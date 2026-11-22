import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { GlassCard, GlassTile } from "@/components/ui/glass-card";
import { PrimaryButton } from "@/components/ui/primary-button";
import { Palette, Space } from "@/constants/theme";

const noop = () => {};

export function EmptyDriver({ onUseLocal }: { onUseLocal?: () => void }) {
  return (
    <View style={styles.emptyWrap}>
      <GlassCard radius="xl" padding={Space.section} style={styles.emptyBox}>
        <GlassTile padding={0} style={styles.glyph}>
          <Svg width={26} height={26} viewBox="0 0 24 24">
            <Circle
              cx={12}
              cy={8.5}
              r={3.5}
              stroke={Palette.onSurfaceVariant}
              strokeWidth={1.6}
              fill="none"
            />
            <Path
              d="M5 19.5c1.2-3.2 3.9-5 7-5s5.8 1.8 7 5"
              stroke={Palette.onSurfaceVariant}
              strokeWidth={1.6}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </GlassTile>

        <View style={styles.copy}>
          <ThemedText variant="titleLg" style={styles.emptyTitle}>
            No drivers registered
          </ThemedText>
          <ThemedText variant="bodyMd" style={styles.emptyText}>
            The server is reachable but has no drivers in its registry. Start a
            session on the console, or continue with the Local Feed.
          </ThemedText>
        </View>

        <PrimaryButton text="Use Local Feed" onPress={onUseLocal ?? noop} />
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.section,
    maxWidth: 680,
  },
  glyph: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { gap: Space.sm, flexShrink: 1 },
  emptyTitle: { color: Palette.onSurface },
  emptyText: { color: Palette.onSurfaceVariant, maxWidth: 340 },
});
