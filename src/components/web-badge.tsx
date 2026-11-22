import { version } from "expo/package.json";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "./themed-text";

import { alpha, Palette, Radius, Space } from "@/constants/theme";

/** Web-only footer: a quiet glass pill with the Expo SDK version and badge. */
export function WebBadge() {
  return (
    <View style={styles.container}>
      <View style={styles.pill}>
        <ThemedText variant="monoSm" style={styles.versionText}>
          v{version}
        </ThemedText>
        <View style={styles.divider} />
        {/* The app is dark-only, so the light-on-dark badge always applies. */}
        <Image
          source={require("@/assets/images/expo-badge-white.png")}
          style={styles.badgeImage}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingTop: Space.sm,
    paddingBottom: Space.xl,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.full,
    backgroundColor: alpha(Palette.surfaceContainer, 0.65),
    borderWidth: 1,
    borderColor: alpha(Palette.outlineVariant, 0.35),
  },
  versionText: { color: Palette.onSurfaceVariant },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 14,
    backgroundColor: alpha(Palette.outlineVariant, 0.6),
  },
  badgeImage: {
    width: 98,
    aspectRatio: 123 / 24,
    opacity: 0.75,
  },
});
