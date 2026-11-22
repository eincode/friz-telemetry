import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Platform, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/pages/Welcome/Action";
import { Branding } from "@/components/pages/Welcome/Branding";
import { AmbientGraph } from "@/components/ui/ambient-graph";
import { ScreenBackground } from "@/components/ui/screen-background";
import { TopBar } from "@/components/ui/top-bar";
import { WebBadge } from "@/components/web-badge";
import { Palette, Space } from "@/constants/theme";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { useServerStore } from "@/store/serverStore";

const queryClient = new QueryClient();

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Field by field: this screen stays mounted under the dashboard, and a
  // whole-store selector would re-render it on every telemetry update.
  const status = useConsoleConnectionStore((s) => s.status);
  const connect = useConsoleConnectionStore((s) => s.connect);
  const disconnect = useConsoleConnectionStore((s) => s.disconnect);
  const clearSession = useServerStore((s) => s.clearSession);
  const pad: ViewStyle = {
    paddingLeft: Math.max(Space.section, insets.left),
    paddingRight: Math.max(Space.section, insets.right),
  };

  useEffect(() => {
    if (status === "connected") {
      router.push("/RaceDashboard");
    }
  }, [status, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <View style={styles.root}>
        <ScreenBackground />
        <TopBar style={pad} />
        <View
          style={[
            styles.body,
            pad,
            { paddingBottom: Math.max(Space.lg, insets.bottom) },
          ]}
        >
          <AmbientGraph />

          <Branding />

          <Action
            onStartTelemetry={() => {
              // Offline mode: drop any server session left over from an
              // earlier run, or the dashboard would see its token and go
              // online again.
              clearSession();
              if (status === "error") disconnect();
              connect();
            }}
            onServerConnect={() => router.push("/ServerConnect")}
          />
        </View>
        {Platform.OS === "web" && <WebBadge />}
      </View>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.background },

  body: { flex: 1, flexDirection: "row", alignItems: "stretch" },
});
