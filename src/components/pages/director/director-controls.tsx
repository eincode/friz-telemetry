import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import {
  alpha,
  DIRECTOR_STYLE,
  type DirectorKind,
  Fonts,
  Motion,
  Palette,
  Radius,
  Space,
  Type,
} from "@/constants/theme";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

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

/** DESIGN.md state-change: 120ms ease-out. */
const PRESS_TIMING = { duration: Motion.stateChange.duration, easing: Easing.out(Easing.quad) };

/**
 * Rounded director button: a soft tint of its kind's color (info = sky-cyan,
 * warning = amber, penalty = coral) with matching text. Press deepens the
 * tint and settles back over 120ms.
 */
function ControlButton({
  label,
  seconds,
  kind,
  disabled = false,
  onPress,
}: {
  label: string;
  /** Leading figure, set in mono (e.g. the "5" of "5 seconds"). */
  seconds?: number;
  kind: DirectorKind;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { color, border } = DIRECTOR_STYLE[kind];
  const pressed = useSharedValue(0);
  const rest = alpha(color, 0.12);
  const down = alpha(color, 0.26);

  const animated = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pressed.value, [0, 1], [rest, down]),
    transform: [{ scale: 1 - pressed.value * 0.02 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        pressed.set(withTiming(1, PRESS_TIMING));
      }}
      onPressOut={() => {
        pressed.set(withTiming(0, PRESS_TIMING));
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={styles.pressable}
    >
      <Animated.View
        style={[
          styles.button,
          { borderColor: border },
          disabled ? styles.buttonDisabled : animated,
        ]}
      >
        <ThemedText
          variant="titleMd"
          // Fixed size on purpose: adjustsFontSizeToFit shrank each label by a
          // different amount, so long ones ("Replay camera") came out tiny.
          numberOfLines={1}
          style={[styles.buttonLabel, { color: disabled ? Palette.onSurfaceVariant : color }]}
        >
          {seconds !== undefined ? (
            // Plain nested Text so it inherits the label color.
            <Text style={styles.figure}>{seconds}</Text>
          ) : null}
          {label}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
}

export function CameraControl({ onSelect }: { onSelect: (camera: CameraView) => void }) {
  return (
    <Box hue="times" label="CAMERA CONTROL" style={styles.box}>
      <View style={styles.row}>
        <ControlButton label="Replay camera" kind="info" onPress={() => onSelect("replay")} />
      </View>
      <View style={styles.row}>
        {CAMERAS.map((c) => (
          <ControlButton key={c.id} label={c.label} kind="info" onPress={() => onSelect(c.id)} />
        ))}
      </View>
    </Box>
  );
}

export function ReplayControl({ onAction }: { onAction: (action: ReplayAction) => void }) {
  return (
    <Box hue="fuel" label="REPLAY CONTROL" style={styles.box}>
      <View style={styles.row}>
        <ControlButton label="Set keyframe" kind="warning" onPress={() => onAction("keyframe")} />
      </View>
      <View style={styles.row}>
        {REPLAY_SKIPS.map((r) => (
          <ControlButton
            key={r.id}
            seconds={r.seconds}
            label=" seconds"
            kind="warning"
            onPress={() => onAction(r.id)}
          />
        ))}
      </View>
    </Box>
  );
}

/** One fixed label size for every control button, a touch under title-md. */
const LABEL_SIZE = 15;
const LABEL_LINE = 20;

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0, gap: Space.sm },
  row: { flex: 1, flexDirection: "row", gap: Space.sm },
  pressable: { flex: 1 },
  button: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    // Four buttons share a row (~80dp each), so keep side padding minimal or
    // "Cockpit" / "Bumper" truncate.
    paddingHorizontal: Space.xs,
    borderWidth: 1,
    borderRadius: Radius.lg,
  },
  buttonDisabled: {
    backgroundColor: alpha(Palette.surfaceContainerHigh, 0.4),
    borderColor: alpha(Palette.outlineVariant, 0.25),
    opacity: 0.5,
  },
  buttonLabel: { textAlign: "center", fontSize: LABEL_SIZE, lineHeight: LABEL_LINE },
  figure: {
    ...Type.monoMd,
    fontFamily: Fonts.monoSemiBold,
    fontSize: LABEL_SIZE,
    lineHeight: LABEL_LINE,
  },
});
