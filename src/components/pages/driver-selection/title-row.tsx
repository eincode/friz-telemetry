import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { PulseDot } from "@/components/ui/pulse-dot";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { alpha, Glass, Palette, Radius, Space, Type } from "@/constants/theme";

export function TitleRow({
  onBack,
  isLoading,
  driverCount,
  selectedCountdown,
  joining,
}: {
  onBack: () => void;
  isLoading: boolean;
  driverCount: number;
  selectedCountdown: number | null;
  joining: boolean;
}) {
  const subtitle = joining
    ? "Connecting you to the console…"
    : selectedCountdown != null
      ? "Tap your card again to cancel."
      : "Choose who you're driving as to open the race dashboard.";

  return (
    <View style={styles.titleRow}>
      <View style={styles.lead}>
        <SecondaryButton
          text="Back"
          onPress={onBack}
          containerStyle={styles.back}
        >
          <Svg width={14} height={14} viewBox="0 0 14 14">
            <Path
              d="M8.5 3 L4.5 7 L8.5 11"
              stroke={Palette.onSurface}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </SecondaryButton>
        <View style={styles.heading}>
          <ThemedText
            variant="headlineLgMobile"
            style={styles.title}
            numberOfLines={1}
          >
            {joining ? (
              "Joining session"
            ) : selectedCountdown != null ? (
              <>
                Entering dashboard in{" "}
                <ThemedText style={styles.titleNum}>
                  {selectedCountdown}
                </ThemedText>
              </>
            ) : (
              "Select driver"
            )}
          </ThemedText>
          <ThemedText
            variant="bodyMd"
            style={styles.subtitle}
            numberOfLines={1}
          >
            {subtitle}
          </ThemedText>
        </View>
      </View>

      <View style={styles.status}>
        <PulseDot color={Palette.secondary} />
        <ThemedText variant="labelLg" style={styles.statusText}>
          Connected
        </ThemedText>
        <View style={styles.statusDivider} />
        {isLoading ? (
          <ThemedText variant="monoSm" style={styles.statusMeta}>
            —
          </ThemedText>
        ) : (
          <ThemedText variant="bodyMd" style={styles.statusMeta}>
            <ThemedText variant="monoSm" style={styles.statusCount}>
              {driverCount}
            </ThemedText>{" "}
            drivers
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.lg,
  },
  lead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.lg,
    flexShrink: 1,
  },
  back: {
    minHeight: 44,
    paddingVertical: Space.sm,
    paddingLeft: Space.md,
    paddingRight: Space.lg,
    gap: Space.sm,
  },
  heading: { flexShrink: 1, gap: 2 },
  title: { color: Palette.onSurface },
  titleNum: {
    ...Type.monoLg,
    fontSize: 26,
    lineHeight: 32,
    color: Palette.primary,
  },
  subtitle: { color: Palette.onSurfaceVariant },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.full,
    backgroundColor: Glass.card.backgroundColor,
    borderWidth: 1,
    borderColor: Glass.card.borderColor,
  },
  statusText: { color: Palette.secondary },
  statusDivider: {
    width: 1,
    height: 14,
    backgroundColor: alpha(Palette.outlineVariant, 0.6),
  },
  statusMeta: { color: Palette.onSurfaceVariant },
  statusCount: { color: Palette.onSurface },
});
