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
import { ScreenBackground } from "@/components/ui/screen-background";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { alpha, Palette, Radius, Space } from "@/constants/theme";
import { useDirectorCommand } from "@/hooks/api/useDirectorCommand";
import { focusKey } from "@/service/directorCommand";
import { useOverlayStore } from "@/store/overlayStore";
import { useServerStore } from "@/store/serverStore";
import { wsUrl } from "@/utils/serverUrl";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { AppState, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
    paddingLeft: Math.max(Space.pageMargin, insets.left),
    paddingRight: Math.max(Space.pageMargin, insets.right),
  };

  return (
    <View style={[styles.root, pad]}>
      <ScreenBackground />
      <View style={styles.header}>
        <SecondaryButton text="Back" onPress={router.back} containerStyle={styles.back}>
          <View style={styles.backGlyph} />
        </SecondaryButton>
        <View style={styles.titleBlock}>
          <ThemedText variant="titleLg" numberOfLines={1} style={styles.title}>
            Race director
          </ThemedText>
          {serverUrl ? (
            <ThemedText variant="monoSm" numberOfLines={1} style={styles.session}>
              {serverUrl}
            </ThemedText>
          ) : null}
        </View>
        {command.isError ? (
          <View style={styles.errorPill}>
            <ThemedText variant="monoSm" numberOfLines={1} style={styles.error}>
              Command failed · {command.error.message}
            </ThemedText>
          </View>
        ) : null}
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background,
    paddingTop: Space.md,
    paddingBottom: Space.md,
    gap: Space.md,
  },
  header: { flexDirection: "row", alignItems: "center", gap: Space.lg },
  back: {
    minHeight: 40,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.lg,
    gap: Space.sm,
  },
  backGlyph: {
    width: 0,
    height: 0,
    borderTopWidth: 4.5,
    borderBottomWidth: 4.5,
    borderRightWidth: 7,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: Palette.onSurfaceVariant,
  },
  titleBlock: { flexShrink: 1, minWidth: 0 },
  title: { color: Palette.onSurface },
  session: { color: Palette.onSurfaceVariant },
  errorPill: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-end",
  },
  error: {
    maxWidth: "100%",
    overflow: "hidden",
    paddingVertical: Space.xs,
    paddingHorizontal: Space.md,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.error, 0.12),
    color: Palette.error,
  },
  body: { flex: 1, flexDirection: "row", gap: Space.md, minHeight: 0 },
  half: { flex: 1, minWidth: 0, gap: Space.md },
});
