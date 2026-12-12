import { useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import type { ServerState } from "@/app/ServerConnect";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { PrimaryButton } from "@/components/ui/primary-button";
import { Sweep } from "@/components/ui/sweep";
import {
  Glass,
  Motion,
  Palette,
  Radius,
  Space,
  TABULAR,
  Type,
} from "@/constants/theme";

const CONNECT_LABEL: Record<ServerState, string> = {
  idle: "Connect",
  connecting: "Connecting…",
  error: "Retry",
  success: "Connected",
};

/** Input / checkbox border (≥ 3:1 against the glass card). */
const CONTROL_BORDER = Palette.outlineStrong;

const EASE_OUT = Easing.out(Easing.quad);

export function FormColumn({
  state,
  address,
  onChangeAddress,
  onConnect,
  asDirector,
  onToggleDirector,
  errorCode,
  errorMessage,
}: {
  state: ServerState;
  address: string;
  onChangeAddress: (value: string) => void;
  onConnect: () => void;
  asDirector: boolean;
  onToggleDirector: () => void;
  errorCode?: string;
  errorMessage?: string;
}) {
  const connecting = state === "connecting";
  const error = state === "error";

  // Purely visual: fades the 2px focus ring in and out (120ms ease-out).
  const [focused, setFocused] = useState(false);
  const ring = useSharedValue(0);
  useEffect(() => {
    ring.value = withTiming(focused ? 1 : 0, {
      duration: Motion.stateChange.duration,
      easing: EASE_OUT,
    });
  }, [focused, ring]);
  const ringStyle = useAnimatedStyle(() => ({ opacity: ring.value }));

  return (
    <View style={styles.formCol}>
      <GlassCard padding={Space.xl} style={styles.card}>
        <View style={styles.field}>
          <ThemedText variant="labelMd" style={styles.label}>
            Server address
          </ThemedText>

          <View>
            <View
              style={[
                styles.inputWrap,
                error && { borderColor: Palette.destructive },
              ]}
            >
              <TextInput
                value={address}
                onChangeText={onChangeAddress}
                placeholder="192.168.1.24:8080"
                placeholderTextColor={Palette.onSurfaceDim}
                selectionColor={Palette.primaryText}
                cursorColor={Palette.primaryText}
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                keyboardType="url"
                inputMode="url"
                returnKeyType="go"
                onSubmitEditing={onConnect}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                editable={!connecting}
                allowFontScaling={false}
                accessibilityLabel="Server address"
                accessibilityHint="Host and port of the telemetry server"
                accessibilityState={{ disabled: connecting }}
                style={styles.input}
              />
              {/* The single loading shimmer for this form. */}
              <Sweep active={connecting} />
            </View>
            <Animated.View
              pointerEvents="none"
              style={[styles.focusRing, ringStyle]}
            />
          </View>

          {/* Reserved two-line slot: helper text and the error message
              swap in place so a failure never pushes the form around. */}
          <View style={styles.messageSlot}>
            {error ? (
              <ThemedText
                variant="bodySm"
                numberOfLines={2}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={styles.errorText}
              >
                {errorCode ? (
                  <ThemedText variant="labelLg" style={styles.errorText}>
                    {errorCode}
                    {" · "}
                  </ThemedText>
                ) : null}
                {errorMessage}
              </ThemedText>
            ) : (
              <ThemedText
                variant="bodySm"
                numberOfLines={2}
                style={styles.helper}
              >
                {connecting
                  ? "Probing port · timeout 8s"
                  : "IPv4 or hostname · default port 8080"}
              </ThemedText>
            )}
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={onToggleDirector}
            disabled={connecting}
            accessibilityRole="checkbox"
            accessibilityLabel="Connect as director"
            accessibilityState={{ checked: asDirector, disabled: connecting }}
            hitSlop={4}
            style={({ pressed }) => [
              styles.checkRow,
              pressed && styles.checkRowPressed,
              connecting && styles.disabled,
            ]}
          >
            <View style={[styles.checkBox, asDirector && styles.checkBoxOn]}>
              {asDirector ? <View style={styles.checkMark} /> : null}
            </View>
            <View style={styles.checkText}>
              <ThemedText
                variant="labelLg"
                numberOfLines={1}
                style={styles.checkLabel}
              >
                Connect as director
              </ThemedText>
              <ThemedText
                variant="labelMd"
                numberOfLines={1}
                style={styles.checkCaption}
              >
                Watch the whole session
              </ThemedText>
            </View>
          </Pressable>

          <PrimaryButton
            text={CONNECT_LABEL[state]}
            onPress={onConnect}
            style={styles.connect}
          >
            {connecting ? null : <View style={styles.arrow} />}
          </PrimaryButton>
        </View>
      </GlassCard>
    </View>
  );
}

const INPUT_HEIGHT = 48;

const styles = StyleSheet.create({
  formCol: { flex: 1.15, justifyContent: "center" },
  card: { gap: Space.lg },

  field: { gap: Space.sm },
  label: { color: Palette.onSurfaceMuted },

  inputWrap: {
    height: INPUT_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: Space.lg,
    overflow: "hidden",
    backgroundColor: Glass.tile.backgroundColor,
    borderRadius: Radius.base,
    borderWidth: 1,
    borderColor: CONTROL_BORDER,
  },
  input: {
    padding: 0,
    ...Type.readoutSm,
    color: Palette.onSurface,
  },
  // Drawn over the 1px border so focusing never changes the field's size.
  focusRing: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: Radius.base,
    borderWidth: 2,
    borderColor: Palette.primaryText,
  },

  messageSlot: {
    minHeight: Type.bodySm.lineHeight * 2,
    paddingHorizontal: Space.xs,
  },
  helper: { color: Palette.onSurfaceMuted, fontVariant: TABULAR },
  errorText: { color: Palette.destructive },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.lg,
  },

  checkRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    minHeight: INPUT_HEIGHT,
    paddingHorizontal: Space.sm,
    marginLeft: -Space.sm,
    borderRadius: Radius.base,
  },
  checkRowPressed: { backgroundColor: Glass.pressed },
  disabled: { opacity: 0.45 },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: Radius.base,
    borderWidth: 1.5,
    borderColor: CONTROL_BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBoxOn: {
    borderColor: Palette.primary,
    backgroundColor: Palette.primary,
  },
  checkMark: {
    width: 10,
    height: 5,
    marginTop: -2,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: Palette.onPrimary,
    transform: [{ rotate: "-45deg" }],
  },
  checkText: { flexShrink: 1 },
  checkLabel: { color: Palette.onSurface },
  checkCaption: { color: Palette.onSurfaceMuted },

  // Fixed minimum width so the label swap (Connect → Connecting… → Retry)
  // never resizes the button.
  connect: { minWidth: 168, minHeight: INPUT_HEIGHT },
  arrow: {
    width: 8,
    height: 8,
    marginLeft: -2,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: Palette.onPrimary,
    borderRadius: 1,
    transform: [{ rotate: "45deg" }],
  },
});
