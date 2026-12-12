import {
  CAMERA_KEY,
  CameraControl,
  CameraView,
  REPLAY_KEY,
  ReplayAction,
  ReplayControl,
} from "@/components/pages/director/director-controls";
import { DirectorStandings } from "@/components/pages/director/director-standings";
import { ThemedText } from "@/components/themed-text";
import { Divider } from "@/components/ui/glass-card";
import { ScreenBackground } from "@/components/ui/screen-background";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { StatusDot, StatusIndicator, type StatusKind } from "@/components/ui/status-indicator";
import { Glass, Palette, Space } from "@/constants/theme";
import { useDirectorCommand } from "@/hooks/api/useDirectorCommand";
import { focusKey } from "@/service/directorCommand";
import { type OverlayConnectionStatus, useOverlayStore } from "@/store/overlayStore";
import { useServerStore } from "@/store/serverStore";
import { wsUrl } from "@/utils/serverUrl";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { AppState, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

/** Overlay feed status as a borderless dot-and-text indicator. */
const FEED_STATUS: Record<OverlayConnectionStatus, { kind: StatusKind; label: string }> = {
  connected: { kind: "online", label: "ONLINE" },
  connecting: { kind: "waiting", label: "Connecting" },
  reconnecting: { kind: "waiting", label: "Reconnecting" },
  idle: { kind: "offline", label: "OFFLINE" },
};

/**
 * Director mode: the session's standings on the left, camera and replay
 * controls on the right. A director joins no driver slot and sends no
 * telemetry, so only the overlay feed is opened and none of the driver
 * telemetry pages are reachable from here.
 */
export default function DirectorScreen() {
  const router = useRouter();
  const serverUrl = useServerStore((s) => s.serverUrl);
  const connectOverlay = useOverlayStore((s) => s.connect);
  const disconnectOverlay = useOverlayStore((s) => s.disconnect);
  const feedStatus = useOverlayStore((s) => s.status);

  useEffect(() => {
    if (!serverUrl) return;

    const connect = () => connectOverlay(`${wsUrl(serverUrl)}/overlay`);
    connect();

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") connect();
    });

    return () => {
      subscription.remove();
      disconnectOverlay();
    };
  }, [serverUrl, connectOverlay, disconnectOverlay]);

  const command = useDirectorCommand();
  const send = (key: string) => command.mutate({ key });

  // Nothing is shown as current, camera or focus: both change in the game
  // too, so a remembered one would drift. Every tap just sends its key.
  const onFocus = (rank: number) => {
    const key = focusKey(rank);
    if (key) send(key);
  };
  const onSelectCamera = (view: CameraView) => send(CAMERA_KEY[view]);
  const onReplayAction = (action: ReplayAction) => send(REPLAY_KEY[action]);

  const insets = useSafeAreaInsets();
  const pad: ViewStyle = {
    paddingLeft: Math.max(Space.page, insets.left),
    paddingRight: Math.max(Space.page, insets.right),
  };

  const feed = FEED_STATUS[feedStatus];

  return (
    <View style={[styles.root, pad]}>
      <ScreenBackground />
      {/* App bar: quiet ghost Back, the screen title, status on the right. */}
      <View style={styles.header}>
        <SecondaryButton
          text="Back"
          ghost
          onPress={router.back}
          accessibilityLabel="Back"
          containerStyle={styles.back}
        >
          <BackChevron />
        </SecondaryButton>
        <Divider vertical style={styles.headerDivider} />
        <View style={styles.titleBlock}>
          <ThemedText
            variant="headlineLg"
            numberOfLines={1}
            accessibilityRole="header"
            style={styles.title}
          >
            Race director
          </ThemedText>
          {serverUrl ? (
            <ThemedText variant="readoutSm" numberOfLines={1} style={styles.session}>
              {serverUrl}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.headerRight}>
          {command.isError ? (
            <View
              style={styles.error}
              accessibilityRole="alert"
              accessibilityLabel={`Command failed: ${command.error.message}`}
            >
              <StatusDot kind="error" />
              <ThemedText variant="labelMd" numberOfLines={1} style={styles.errorText}>
                Command failed · {command.error.message}
              </ThemedText>
            </View>
          ) : null}
          <StatusIndicator kind={feed.kind} label={feed.label} />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.half}>
          <DirectorStandings onFocus={onFocus} />
        </View>
        <View style={styles.half}>
          <CameraControl onSelect={onSelectCamera} />
          <ReplayControl onAction={onReplayAction} />
        </View>
      </View>
    </View>
  );
}

/** Left chevron for the Back action. */
function BackChevron() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path
        d="M10 3 L5 8 L10 13"
        fill="none"
        stroke={Palette.onSurfaceMuted}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.surface,
    paddingBottom: Space.md,
    gap: Space.md,
  },
  // Matches TopBar: 56px, transparent over the canvas, bottom hairline.
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    borderBottomWidth: 1,
    borderBottomColor: Glass.divider,
  },
  // Ghost already drops the outline; pull it left so the chevron lines up
  // with the page edge like the cards below.
  back: { marginLeft: -Space.md },
  headerDivider: { height: 24, alignSelf: "center" },
  titleBlock: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "baseline",
    gap: Space.md,
  },
  title: { color: Palette.onSurface },
  session: { flexShrink: 1, color: Palette.onSurfaceDim },
  headerRight: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: Space.lg,
  },
  error: { flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: Space.sm },
  errorText: { flexShrink: 1, color: Palette.destructive },
  body: { flex: 1, flexDirection: "row", gap: Space.md, minHeight: 0 },
  half: { flex: 1, minWidth: 0, gap: Space.md },
});
