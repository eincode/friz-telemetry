import { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { Palette, Space } from "@/constants/theme";

export type CameraView = "replay" | "cockpit" | "hood" | "normal" | "chase";
export type ReplayAction = "keyframe" | "back5" | "back10" | "back15";

/** Game key the server presses for each control. */
export const CAMERA_KEY: Record<CameraView, string> = {
  replay: "g",
  cockpit: "h",
  hood: "j",
  normal: "k",
  chase: "l",
};
export const REPLAY_KEY: Record<ReplayAction, string> = {
  keyframe: "z",
  back5: "x",
  back10: "c",
  back15: "v",
};

const CAMERAS: { id: CameraView; label: string }[] = [
  { id: "cockpit", label: "Cockpit" },
  { id: "hood", label: "Hood" },
  { id: "normal", label: "Bumper" },
  { id: "chase", label: "Chase" },
];

const REPLAY_SKIPS: { id: ReplayAction; seconds: number }[] = [
  { id: "back5", seconds: 5 },
  { id: "back10", seconds: 10 },
  { id: "back15", seconds: 15 },
];

/**
 * Inner padding of the director's cards. The console is a dense landscape
 * control screen, so cards use the compact 12px step (DESIGN.md → dense stage).
 */
export const DIRECTOR_CARD_PADDING = Space.md;

/**
 * A director glass card: Montserrat `headline-md` header with an optional
 * right-aligned slot (meta text, a segmented control), then the content.
 */
export function DirectorCard({
  title,
  right,
  children,
  style,
}: {
  title: string;
  right?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <GlassCard padding={DIRECTOR_CARD_PADDING} style={[styles.card, style]}>
      <View style={styles.head}>
        <ThemedText
          variant="headlineMd"
          numberOfLines={1}
          accessibilityRole="header"
          style={styles.title}
        >
          {title}
        </ThemedText>
        {right ? <View style={styles.headRight}>{right}</View> : null}
      </View>
      {children}
    </GlassCard>
  );
}

/**
 * One momentary control. Neither camera nor replay state is shown as current
 * (both also change in the game, so a remembered one would drift), so these
 * are plain outlined buttons rather than a selectable segmented control.
 * Pressed changes colour only.
 */
function ControlButton({
  label,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  return (
    <SecondaryButton
      text={label}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      // Four buttons share a row (~80dp each), so keep side padding minimal
      // or "Cockpit" / "Bumper" truncate. Rows stretch the buttons to height.
      containerStyle={styles.button}
    />
  );
}

export function CameraControl({ onSelect }: { onSelect: (camera: CameraView) => void }) {
  return (
    <DirectorCard title="Camera" style={styles.fill}>
      <View style={styles.rows}>
        <View style={styles.row}>
          <ControlButton
            label="Replay camera"
            accessibilityLabel="Switch to replay camera"
            onPress={() => onSelect("replay")}
          />
        </View>
        <View style={styles.row}>
          {CAMERAS.map((c) => (
            <ControlButton
              key={c.id}
              label={c.label}
              accessibilityLabel={`Switch to ${c.label.toLowerCase()} camera`}
              onPress={() => onSelect(c.id)}
            />
          ))}
        </View>
      </View>
    </DirectorCard>
  );
}

export function ReplayControl({ onAction }: { onAction: (action: ReplayAction) => void }) {
  return (
    <DirectorCard title="Replay" style={styles.fill}>
      <View style={styles.rows}>
        <View style={styles.row}>
          <ControlButton label="Set keyframe" onPress={() => onAction("keyframe")} />
        </View>
        <View style={styles.row}>
          {REPLAY_SKIPS.map((r) => (
            <ControlButton
              key={r.id}
              label={`Rewind ${r.seconds}s`}
              accessibilityLabel={`Rewind ${r.seconds} seconds`}
              onPress={() => onAction(r.id)}
            />
          ))}
        </View>
      </View>
    </DirectorCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: Space.md },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.md,
    // Same height as the standings segmented control, so card bodies align.
    minHeight: 32,
  },
  title: { flexShrink: 1, color: Palette.onSurface },
  headRight: { flexDirection: "row", alignItems: "center", gap: Space.md },
  fill: { flex: 1, minHeight: 0 },
  rows: { flex: 1, minHeight: 0, gap: Space.sm },
  row: { flex: 1, flexDirection: "row", gap: Space.sm },
  button: { flex: 1, paddingHorizontal: Space.xs },
});
