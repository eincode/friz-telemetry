import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { SecondaryButton } from "@/components/ui/secondary-button";
import {
  StatusIndicator,
  type StatusKind,
} from "@/components/ui/status-indicator";
import { Palette, Space } from "@/constants/theme";

export function TitleColumn({
  onBack,
  status,
}: {
  onBack: () => void;
  status: { text: string; kind: StatusKind };
}) {
  return (
    <View style={styles.infoCol}>
      <View style={styles.infoStack}>
        {/* Session-changing action: quiet ghost, never a filled button. */}
        <SecondaryButton
          ghost
          text="Back"
          onPress={onBack}
          accessibilityLabel="Go back"
          containerStyle={styles.back}
        >
          <View style={styles.backGlyph} />
        </SecondaryButton>

        <View style={styles.titleBlock}>
          <ThemedText
            variant="headlineLg"
            accessibilityRole="header"
            style={styles.title}
          >
            Server connection
          </ThemedText>
          <ThemedText variant="bodyMd" style={styles.lede}>
            Sync with a shared session server to compare telemetry across
            registered drivers.
          </ThemedText>
        </View>
      </View>

      {/* Fixed-height block: status changes recolour it, never move it. */}
      <View style={styles.statusBlock}>
        <ThemedText variant="labelMd" style={styles.caption}>
          Server status
        </ThemedText>
        <StatusIndicator
          kind={status.kind}
          label={status.text}
          style={styles.status}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  infoCol: {
    flex: 0.85,
    justifyContent: "space-between",
    paddingBottom: Space.sm,
  },
  infoStack: { gap: Space.lg, alignItems: "flex-start" },
  // Ghost padding is 12px; pull it back so the chevron lines up with the
  // title's left edge.
  back: { marginLeft: -Space.md, minHeight: 44 },
  backGlyph: {
    width: 8,
    height: 8,
    marginLeft: 3,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: Palette.onSurfaceMuted,
    borderRadius: 1,
    transform: [{ rotate: "45deg" }],
  },
  titleBlock: { gap: Space.sm },
  title: { color: Palette.onSurface },
  lede: { color: Palette.onSurfaceMuted, maxWidth: 300 },
  statusBlock: { gap: Space.xs, alignItems: "flex-start" },
  caption: { color: Palette.onSurfaceMuted },
  status: { minHeight: 20 },
});
