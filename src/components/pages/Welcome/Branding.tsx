import * as Application from "expo-application";
import Constants from "expo-constants";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { GlassTile } from "@/components/ui/glass-card";
import { Stat } from "@/components/ui/stat";
import type { StatusKind } from "@/components/ui/status-indicator";
import { Palette, Space, TABULAR } from "@/constants/theme";
import {
  ConnectionStatus,
  useConsoleConnectionStore,
} from "@/store/consoleConnectionStore";

// One colour, one meaning: green only when live, amber while connecting,
// red only for a failure, grey hollow dot when idle.
const STATUS_KIND: Record<ConnectionStatus, StatusKind> = {
  idle: "offline",
  connecting: "waiting",
  connected: "online",
  error: "error",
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
      <ThemedText variant="labelMd" style={styles.version}>
        Version {APP_VERSION}
        {BUILD_NUMBER ? ` · build ${BUILD_NUMBER}` : ""}
      </ThemedText>

      <ThemedText
        variant="headlineLg"
        style={styles.headline}
        accessibilityRole="header"
      >
        Live telemetry for{"\n"}
        <ThemedText variant="headlineLg" style={styles.headlineAccent}>
          Gran Turismo 7
        </ThemedText>
      </ThemedText>

      <ThemedText variant="bodyMd" style={styles.lede}>
        Live lap, tyre and throttle data read straight from your console
        session. No account, no setup.
      </ThemedText>

      <View style={styles.statRow}>
        {/* Fixed, equal widths: a status change never resizes the row. */}
        <GlassTile
          style={styles.tile}
          padding={Space.md}
          accessible
          accessibilityLabel={`Local feed: ${STATUS_MESSAGE[status]}`}
        >
          <Stat
            label="Local feed"
            value={STATUS_MESSAGE[status]}
            status={STATUS_KIND[status]}
          />
        </GlassTile>
        <GlassTile
          style={styles.tile}
          padding={Space.md}
          accessible
          accessibilityLabel="Sample rate: 60 hertz"
        >
          <Stat label="Sample rate" value="60 Hz" />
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
    paddingRight: Space.xl,
  },
  version: { color: Palette.onSurfaceDim, fontVariant: TABULAR },
  headline: { color: Palette.onSurface },
  headlineAccent: { color: Palette.primaryText },
  lede: { color: Palette.onSurfaceMuted, maxWidth: 380 },
  statRow: { flexDirection: "row", gap: Space.md, marginTop: Space.sm },
  tile: { width: 148, paddingHorizontal: Space.lg },
});
