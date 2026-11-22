import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { PulseDot } from "@/components/ui/pulse-dot";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { alpha, Palette, Radius, Space } from "@/constants/theme";

export function TitleColumn({
  onBack,
  status,
}: {
  onBack: () => void;
  status: { text: string; color: string };
}) {
  return (
    <View style={styles.infoCol}>
      <View style={styles.infoStack}>
        <SecondaryButton
          text="Back"
          onPress={onBack}
          containerStyle={styles.back}
        >
          <View style={styles.backGlyph} />
        </SecondaryButton>

        <View style={styles.titleBlock}>
          <ThemedText variant="headlineLg" style={styles.title}>
            Server Connection
          </ThemedText>
          <ThemedText variant="bodyMd" style={styles.lede}>
            Sync with a shared session server to compare telemetry across
            registered drivers.
          </ThemedText>
        </View>
      </View>

      <View style={styles.statusBlock}>
        <ThemedText variant="labelSm" style={styles.microLabel}>
          SERVER STATUS
        </ThemedText>
        <View
          style={[
            styles.statusPill,
            { backgroundColor: alpha(status.color, 0.1) },
          ]}
        >
          <PulseDot color={status.color} />
          <ThemedText
            variant="titleMd"
            style={{ color: status.color }}
          >
            {status.text}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  infoCol: {
    flex: 0.85,
    justifyContent: "space-between",
    paddingTop: Space.lg,
    paddingBottom: Space.sm,
  },
  infoStack: { gap: Space.xl, alignItems: "flex-start" },
  back: {
    minHeight: 40,
    paddingVertical: Space.sm,
    paddingLeft: Space.lg,
    paddingRight: Space.xl,
    gap: Space.sm,
  },
  backGlyph: {
    width: 8,
    height: 8,
    marginLeft: 3,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: Palette.onSurfaceVariant,
    borderRadius: 1,
    transform: [{ rotate: "45deg" }],
  },
  titleBlock: { gap: Space.sm },
  title: { color: Palette.onSurface },
  lede: { color: Palette.onSurfaceVariant, maxWidth: 280 },
  microLabel: { color: Palette.onSurfaceVariant },
  statusBlock: { gap: Space.sm, alignItems: "flex-start" },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.full,
  },
});
