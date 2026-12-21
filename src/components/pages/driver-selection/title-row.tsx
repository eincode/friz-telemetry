import { StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { Fonts, Palette, TABULAR } from "@/constants/theme";

/**
 * Screen title for the top bar's centre. Single line, so the countdown and
 * joining states swap text without moving anything.
 */
export function ScreenTitle({
  selectedCountdown,
  joining,
}: {
  selectedCountdown: number | null;
  joining: boolean;
}) {
  return (
    <ThemedText variant="headlineMd" style={styles.title} numberOfLines={1}>
      {joining ? (
        "Joining session"
      ) : selectedCountdown != null ? (
        <>
          Entering dashboard in{" "}
          <ThemedText variant="headlineMd" style={styles.titleNum}>
            {selectedCountdown}
          </ThemedText>
        </>
      ) : (
        "Select driver"
      )}
    </ThemedText>
  );
}

/**
 * Top-bar leading action: a quiet ghost "Change server" (session-changing
 * actions sit in the bar, never as a primary control).
 */
export function ChangeServerAction({ onPress }: { onPress: () => void }) {
  return (
    <SecondaryButton ghost text="Change server" onPress={onPress}>
      <Svg width={14} height={14} viewBox="0 0 14 14">
        <Path
          d="M8.5 3 L4.5 7 L8.5 11"
          stroke={Palette.onSurfaceMuted}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </SecondaryButton>
  );
}

/** Top-bar trailing status: the server connection is live. */
export function ServerStatus() {
  return <StatusIndicator kind="online" label="ONLINE" />;
}

const styles = StyleSheet.create({
  title: { color: Palette.onSurface },
  // Numbers are Inter tabular, accent text is primaryText (never primary).
  titleNum: {
    fontFamily: Fonts.interSemiBold,
    fontVariant: TABULAR,
    letterSpacing: 0,
    color: Palette.primaryText,
  },
});
