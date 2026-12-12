import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { Divider, GlassCard } from "@/components/ui/glass-card";
import { PrimaryButton } from "@/components/ui/primary-button";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { Palette, Space } from "@/constants/theme";

function ArrowIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 20 20">
      <Path
        d="M4 10h11M10.5 5l5 5-5 5"
        fill="none"
        stroke={Palette.onPrimary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Session entry card: one solid primary action (the local feed) and one
 * outlined secondary (a shared server), separated by a hairline "or" rule —
 * a single glass surface, no nested boxes.
 */
export function Action({
  onStartTelemetry,
  onServerConnect,
}: {
  onStartTelemetry: () => void;
  onServerConnect: () => void;
}) {
  return (
    <View style={styles.actionCol}>
      <GlassCard padding={Space.xl} style={styles.card}>
        <View style={styles.header}>
          <ThemedText
            variant="headlineMd"
            style={styles.title}
            accessibilityRole="header"
          >
            Start a session
          </ThemedText>
          <ThemedText variant="bodySm" style={styles.body}>
            Read your console directly, or join a shared server.
          </ThemedText>
        </View>

        <PrimaryButton
          text="Start telemetry"
          accessibilityLabel="Start telemetry from the local feed"
          onPress={() => {
            onStartTelemetry();
          }}
        >
          <ArrowIcon />
        </PrimaryButton>

        <View
          style={styles.orRow}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Divider style={styles.orLine} />
          <ThemedText variant="labelMd" style={styles.orLabel}>
            or
          </ThemedText>
          <Divider style={styles.orLine} />
        </View>

        <SecondaryButton
          text="Connect to server"
          subtitle="Multi-driver"
          accessibilityLabel="Connect to server, multi-driver"
          onPress={onServerConnect}
        />
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  actionCol: {
    flex: 0.9,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingLeft: Space.xl,
  },
  card: { width: "100%", maxWidth: 380, gap: Space.lg },
  header: { gap: Space.xs },
  title: { color: Palette.onSurface },
  body: { color: Palette.onSurfaceMuted },
  orRow: { flexDirection: "row", alignItems: "center", gap: Space.md },
  orLine: { flex: 1 },
  orLabel: { color: Palette.onSurfaceDim },
});
