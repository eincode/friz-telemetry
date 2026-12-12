import { FormColumn } from "@/components/pages/server-connect/FormColumn";
import { TitleColumn } from "@/components/pages/server-connect/TitleColumn";
import { ScreenBackground } from "@/components/ui/screen-background";
import type { StatusKind } from "@/components/ui/status-indicator";
import { TopBar } from "@/components/ui/top-bar";
import { Palette, Space } from "@/constants/theme";
import { useGetSession } from "@/hooks/api/useGetSession";
import { useServerStore } from "@/store/serverStore";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ServerState = "idle" | "connecting" | "error" | "success";

/**
 * One colour, one meaning: idle is grey with a hollow dot (never red),
 * connecting is amber, a failed attempt is red, connected is green.
 */
const STATUS: Record<ServerState, { text: string; kind: StatusKind }> = {
  idle: { text: "OFFLINE", kind: "offline" },
  connecting: { text: "CONNECTING", kind: "waiting" },
  error: { text: "UNREACHABLE", kind: "error" },
  success: { text: "ONLINE", kind: "online" },
};

export default function ServerConnectPage() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [asDirector, setAsDirector] = useState(false);
  const insets = useSafeAreaInsets();
  const pad: ViewStyle = {
    paddingLeft: Math.max(Space.page, insets.left),
    paddingRight: Math.max(Space.page, insets.right),
  };

  const { isPending, isError, mutate, error, data } = useGetSession();
  const setServerUrl = useServerStore((s) => s.setServerUrl);

  const state: ServerState = useMemo(() => {
    if (isPending) return "connecting";
    if (isError && error) return "error";
    if (data) return "success";
    return "idle";
  }, [isPending, isError, data, error]);

  const status = STATUS[state];
  const handleConnect = () => {
    mutate(
      { serverUrl: address },
      {
        onSuccess: () => {
          setServerUrl(address);
          // A director picks no driver; they watch the session as a whole.
          router.push(asDirector ? "/Director" : "/DriverSelection");
        },
      },
    );
  };

  return (
    <View style={styles.root}>
      <ScreenBackground />
      <TopBar style={pad} />

      <View
        style={[
          styles.body,
          pad,
          { paddingBottom: Math.max(Space.xl, insets.bottom) },
        ]}
      >
        <TitleColumn onBack={router.back} status={status} />
        <FormColumn
          state={state}
          address={address}
          onChangeAddress={setAddress}
          onConnect={handleConnect}
          asDirector={asDirector}
          onToggleDirector={() => setAsDirector((v) => !v)}
          errorCode={error?.name}
          errorMessage={error?.message}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.surface },

  body: {
    flex: 1,
    flexDirection: "row",
    gap: Space.xxl,
    paddingTop: Space.xl,
  },
});
