import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import type { ServerState } from "@/app/ServerConnect";
import { ThemedText } from "@/components/themed-text";
import { GlassCard } from "@/components/ui/glass-card";
import { Sweep } from "@/components/ui/sweep";
import {
  alpha,
  Fonts,
  Glass,
  Palette,
  Radius,
  Space,
} from "@/constants/theme";

const CONNECT_LABEL: Record<ServerState, string> = {
  idle: "Connect",
  connecting: "Connecting…",
  error: "Retry",
  success: "Connected",
};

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
  // Purely visual: drives the soft primary ring around the focused field.
  const [focused, setFocused] = useState(false);
  const inputBorder = error
    ? alpha(Palette.error, 0.55)
    : connecting || focused
      ? alpha(Palette.primary, 0.5)
      : "transparent";

  return (
    <View style={styles.formCol}>
      <GlassCard radius="xl" style={styles.card}>
        <View style={styles.addressBlock}>
          <ThemedText variant="labelSm" style={styles.microLabel}>
            SERVER ADDRESS
          </ThemedText>
          <View
            style={[
              styles.inputWrap,
              { borderColor: inputBorder },
              (focused || connecting) && !error && styles.inputWrapActive,
            ]}
          >
            <View
              style={[
                styles.node,
                error && { borderColor: Palette.error },
              ]}
            />
            <TextInput
              value={address}
              onChangeText={onChangeAddress}
              placeholder="192.168.1.24:8080"
              placeholderTextColor={alpha(Palette.onSurfaceVariant, 0.5)}
              selectionColor={Palette.primary}
              cursorColor={Palette.primary}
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
              style={styles.input}
            />
            <ThemedText variant="labelSm" style={styles.inputHint}>
              HOST:PORT
            </ThemedText>
            <Sweep
              active={connecting}
              colors={[
                "transparent",
                alpha(Palette.primary, 0.16),
                "transparent",
              ]}
            />
          </View>
          <ThemedText variant="bodyMd" style={styles.formHint}>
            {connecting ? (
              <>
                Probing port · timeout{" "}
                <ThemedText variant="monoSm" style={styles.formHintMono}>
                  8s
                </ThemedText>
              </>
            ) : (
              <>
                IPv4 or hostname · default port{" "}
                <ThemedText variant="monoSm" style={styles.formHintMono}>
                  8080
                </ThemedText>
              </>
            )}
          </ThemedText>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <ThemedText variant="monoSm" style={styles.errorCode}>
              {errorCode}
            </ThemedText>
            <ThemedText variant="bodyMd" style={styles.errorText}>
              {errorMessage}
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.actionRow}>
          <Pressable
            onPress={onConnect}
            // disabled={connecting}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.connectWrap,
              !connecting && !error && Glass.shadow,
              pressed && !connecting && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.connect,
                connecting
                  ? styles.connectBusy
                  : error
                    ? styles.connectError
                    : styles.connectSolid,
              ]}
            >
              <ThemedText
                variant="titleLg"
                style={{
                  color: connecting
                    ? Palette.primary
                    : error
                      ? Palette.onErrorContainer
                      : Palette.onPrimary,
                }}
              >
                {CONNECT_LABEL[state]}
              </ThemedText>
              {!connecting && !error ? <View style={styles.arrow} /> : null}
              <Sweep
                active={connecting}
                width="40%"
                colors={[
                  "transparent",
                  alpha(Palette.primary, 0.22),
                  "transparent",
                ]}
              />
            </View>
          </Pressable>
        </View>

        <Pressable
          onPress={onToggleDirector}
          disabled={connecting}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: asDirector, disabled: connecting }}
          hitSlop={8}
          style={[styles.checkRow, connecting && styles.checkRowDisabled]}
        >
          <View style={[styles.checkBox, asDirector && styles.checkBoxOn]}>
            {asDirector ? <View style={styles.checkMark} /> : null}
          </View>
          <ThemedText
            variant="labelLg"
            style={[
              styles.checkLabel,
              asDirector && { color: Palette.primary },
            ]}
          >
            Connect as Director
          </ThemedText>
        </Pressable>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  formCol: { flex: 1.15, justifyContent: "center" },
  card: { gap: Space.lg },
  addressBlock: { gap: Space.sm },
  microLabel: { color: Palette.onSurfaceVariant },

  inputWrap: {
    position: "relative",
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    minHeight: 52,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
    ...Glass.tile,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  inputWrapActive: {
    backgroundColor: alpha(Palette.surfaceContainerHighest, 0.7),
  },
  node: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
    borderWidth: 2,
    borderColor: Palette.primary,
  },
  input: {
    flex: 1,
    padding: 0,
    fontFamily: Fonts.monoMedium,
    fontSize: 17,
    letterSpacing: 0.2,
    fontVariant: ["tabular-nums"],
    color: Palette.onSurface,
  },
  inputHint: { color: alpha(Palette.onSurfaceVariant, 0.7) },

  formHint: { color: Palette.onSurfaceVariant, paddingHorizontal: Space.xs },
  formHintMono: { color: Palette.onSurfaceVariant },

  errorBox: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: Space.md,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.md,
    backgroundColor: alpha(Palette.errorContainer, 0.35),
  },
  errorCode: { color: Palette.error },
  errorText: { flex: 1, color: Palette.onErrorContainer },

  actionRow: { flexDirection: "row", alignItems: "center", gap: Space.md },
  connectWrap: { flex: 1, borderRadius: Radius.full },
  pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  connect: {
    minHeight: 52,
    flexDirection: "row",
    paddingVertical: Space.md,
    paddingHorizontal: Space.section,
    alignItems: "center",
    justifyContent: "center",
    gap: Space.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    overflow: "hidden",
  },
  connectSolid: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  connectBusy: {
    backgroundColor: alpha(Palette.primary, 0.12),
    borderColor: alpha(Palette.primary, 0.35),
  },
  connectError: {
    backgroundColor: alpha(Palette.errorContainer, 0.45),
    borderColor: alpha(Palette.error, 0.45),
  },
  arrow: {
    width: 9,
    height: 9,
    marginLeft: -2,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: Palette.onPrimary,
    borderRadius: 1,
    transform: [{ rotate: "45deg" }],
  },

  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    alignSelf: "flex-start",
    paddingHorizontal: Space.xs,
  },
  checkRowDisabled: { opacity: 0.5 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: alpha(Palette.outline, 0.8),
    backgroundColor: Glass.tile.backgroundColor,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBoxOn: {
    borderColor: Palette.primary,
    backgroundColor: Palette.primary,
  },
  checkMark: {
    width: 11,
    height: 6,
    marginTop: -3,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: Palette.onPrimary,
    transform: [{ rotate: "-45deg" }],
  },
  checkLabel: { color: Palette.onSurface },
});
