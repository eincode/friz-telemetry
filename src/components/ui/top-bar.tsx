import { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { Glass, Palette, Radius, Space } from "@/constants/theme";

/**
 * App bar (DESIGN.md → Layout): 56px, transparent over the canvas with a
 * bottom hairline. Brand mark + wordmark on the left (`brand={false}` drops
 * them); `left` content follows the brand (e.g. a ghost Back action);
 * `center` is a screen title, centred on the bar; `right` holds borderless
 * status indicators and quiet ghost actions.
 */
export function TopBar({
  style,
  brand = true,
  left,
  center,
  right,
}: {
  style?: StyleProp<ViewStyle>;
  brand?: boolean;
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <View style={[styles.header, style]}>
      {center ? (
        <View pointerEvents="none" style={styles.center}>
          {center}
        </View>
      ) : null}
      <View style={styles.side}>
        {brand ? (
          <>
            <BrandMark />
            <ThemedText variant="headlineMd" style={styles.title}>
              Friz Telemetry
            </ThemedText>
          </>
        ) : null}
        {left}
      </View>
      {right ? <View style={[styles.side, styles.right]}>{right}</View> : null}
    </View>
  );
}

/** 24px indigo tile with a white telemetry trace — the app's brand mark. */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size }]}>
      <Svg width={size * 0.7} height={size * 0.5} viewBox="0 0 72 48">
        <Path
          d="M4 34 C12 34 14 20 22 20 S30 40 38 30 S46 8 54 12 S62 26 68 20"
          fill="none"
          stroke={Palette.onPrimary}
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: Glass.divider,
  },
  side: { flexDirection: "row", alignItems: "center", gap: Space.md },
  // Full-width layer under the sides, so the title is centred on the bar
  // whatever the sides hold.
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  right: { gap: Space.lg },
  mark: {
    borderRadius: Radius.base,
    backgroundColor: Palette.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: Palette.onSurface },
});
