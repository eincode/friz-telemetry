import * as Application from "expo-application";
import Constants from "expo-constants";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { GlassTile } from "@/components/ui/glass-card";
import { Stat } from "@/components/ui/stat";
import { alpha, Palette, Space, Type } from "@/constants/theme";
import {
  ConnectionStatus,
  useConsoleConnectionStore,
} from "@/store/consoleConnectionStore";

// Emerald is reserved for a live connection; coral for a failure.
const STATUS_COLOR: Record<ConnectionStatus, string> = {
  idle: Palette.outline,
  connecting: Palette.primary,
  connected: Palette.secondary,
  error: Palette.error,
};

const STATUS_MESSAGE: Record<ConnectionStatus, string> = {
  idle: "Idle",
  connecting: "Connecting",
  connected: "Connected",
  error: "Error",
};

// Read from the installed binary (CFBundleShortVersionString / CFBundleVersion on
// iOS, versionName / versionCode on Android), so every EAS build shows its own
// number. Web has no native binary, so fall back to the app config version.
const APP_VERSION =
  Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? "—";
const BUILD_NUMBER = Application.nativeBuildVersion;

export function Branding() {
  const status = useConsoleConnectionStore((s) => s.status);
  return (
    <View style={styles.brandCol}>
      <View style={styles.kickerRow}>
        <ThemedText variant="labelSm" style={styles.kicker}>
          SYSTEM READY
        </ThemedText>
        <View style={styles.kickerDot} />
        <ThemedText variant="monoSm" style={styles.version}>
          v{APP_VERSION}
          {BUILD_NUMBER ? ` (build ${BUILD_NUMBER})` : ""}
        </ThemedText>
      </View>

      <ThemedText style={styles.headline}>
        Live telemetry for{"\n"}
        <ThemedText style={[styles.headline, styles.headlineAccent]}>
          Gran Turismo 7
        </ThemedText>
      </ThemedText>

      <ThemedText variant="bodyMd" style={styles.lede}>
        Live lap, tyre and throttle data read straight from your console
        session. No account, no setup.
      </ThemedText>

      <View style={styles.statRow}>
        <GlassTile style={styles.tile} padding={Space.md}>
          <Stat
            label="LOCAL FEED"
            value={STATUS_MESSAGE[status]}
            dotColor={STATUS_COLOR[status]}
          />
        </GlassTile>
        <GlassTile style={styles.tile} padding={Space.md}>
          <Stat label="SAMPLE RATE" value="60 Hz" />
        </GlassTile>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brandCol: {
    flex: 1.1,
    justifyContent: "center",
    gap: Space.md,
    paddingRight: Space.section,
  },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: Space.sm },
  kicker: { color: Palette.onSurfaceVariant },
  kickerDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: alpha(Palette.onSurfaceVariant, 0.6),
  },
  version: { color: Palette.outline },
  headline: { ...Type.headlineLg, color: Palette.onSurface },
  headlineAccent: { color: Palette.primary },
  lede: { color: Palette.onSurfaceVariant, maxWidth: 360 },
  statRow: { flexDirection: "row", gap: Space.md, marginTop: Space.xs },
  tile: { minWidth: 136, paddingHorizontal: Space.lg },
});
