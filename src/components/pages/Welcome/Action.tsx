import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { PrimaryButton } from "@/components/ui/primary-button";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { alpha, Palette, Space } from "@/constants/theme";

function ArrowIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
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

export function Action({
  onStartTelemetry,
  onServerConnect,
}: {
  onStartTelemetry: () => void;
  onServerConnect: () => void;
}) {
  return (
    <View style={styles.actionCol}>
      <GlassCard radius="xl" style={styles.card}>
        <View style={styles.header}>
          <ThemedText variant="titleLg" style={styles.title}>
            Start a session
          </ThemedText>
          <ThemedText variant="bodyMd" style={styles.body}>
            Read your console directly, or join a shared server.
          </ThemedText>
        </View>

        <PrimaryButton
          text="Start telemetry"
          onPress={() => {
            onStartTelemetry();
          }}
        >
          <ArrowIcon />
        </PrimaryButton>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <ThemedText variant="labelSm" style={styles.dividerLabel}>
            OPTIONAL
          </ThemedText>
          <View style={styles.dividerLine} />
        </View>

        <SecondaryButton
          text="Connect to server"
          subtitle="Multi-driver"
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
    paddingLeft: Space.section,
  },
  card: { width: "100%", maxWidth: 400, gap: Space.md },
  header: { gap: Space.xs, marginBottom: Space.xs },
  title: { color: Palette.onSurface },
  body: { color: Palette.onSurfaceVariant },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: Space.md },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: alpha(Palette.outlineVariant, 0.6),
  },
  dividerLabel: { color: Palette.outline },
});
