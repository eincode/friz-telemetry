import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { Divider } from "@/components/ui/glass-card";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { Fonts, Palette, Space, TABULAR } from "@/constants/theme";

/**
 * Screen title + one-line hint. Both lines are single-line and fixed height,
 * so the countdown and joining states swap text without moving the grid.
 */
export function TitleRow({
  selectedCountdown,
  joining,
}: {
  selectedCountdown: number | null;
  joining: boolean;
}) {
  const subtitle = joining
    ? "Connecting you to the console…"
    : selectedCountdown != null
      ? "Tap your card again to cancel."
      : "Choose who you're driving as to open the race dashboard.";

  return (
    <View style={styles.heading}>
      <ThemedText variant="headlineLg" style={styles.title} numberOfLines={1}>
        {joining ? (
          "Joining session"
        ) : selectedCountdown != null ? (
          <>
            Entering dashboard in{" "}
            <ThemedText variant="headlineLg" style={styles.titleNum}>
              {selectedCountdown}
            </ThemedText>
          </>
        ) : (
          "Select driver"
        )}
      </ThemedText>
      <ThemedText variant="bodySm" style={styles.subtitle} numberOfLines={1}>
        {subtitle}
      </ThemedText>
    </View>
  );
}

/**
 * Top-bar leading action: a quiet ghost "Change server" (session-changing
 * actions sit in the bar, never as a primary control).
 */
export function ChangeServerAction({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.lead}>
      <Divider vertical style={styles.leadDivider} />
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
    </View>
  );
}

/** Top-bar trailing status: the server connection is live. */
export function ServerStatus() {
  return <StatusIndicator kind="online" label="ONLINE" />;
}

const styles = StyleSheet.create({
  heading: { gap: Space.xs },
  title: { color: Palette.onSurface },
  // Numbers are Inter tabular, accent text is primaryText (never primary).
  titleNum: {
    fontFamily: Fonts.interSemiBold,
    fontVariant: TABULAR,
    letterSpacing: 0,
    color: Palette.primaryText,
  },
  subtitle: { color: Palette.onSurfaceMuted },
  lead: { flexDirection: "row", alignItems: "center", gap: Space.xs },
  leadDivider: { height: 20, alignSelf: "center" },
});
