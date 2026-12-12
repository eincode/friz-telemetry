import { version } from "expo/package.json";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "./themed-text";

import { Glass, Palette, Radius, Space } from "@/constants/theme";

/** Web-only footer: a quiet glass chip with the Expo SDK version and badge. */
export function WebBadge() {
  return (
    <View style={styles.container}>
      <View style={styles.pill}>
        <ThemedText variant="readoutSm" style={styles.versionText}>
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
    paddingBottom: Space.lg,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.base,
    backgroundColor: Glass.card.backgroundColor,
    borderWidth: 1,
    borderColor: Glass.card.borderColor,
  },
  versionText: { color: Palette.onSurfaceMuted },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 14,
    backgroundColor: Glass.divider,
  },
  badgeImage: {
    width: 98,
    aspectRatio: 123 / 24,
    opacity: 0.75,
  },
});
