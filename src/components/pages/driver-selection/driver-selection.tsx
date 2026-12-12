import { ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Driver, DriverCard } from "@/components/ui/driver-card";
import { Palette, Space, TABULAR } from "@/constants/theme";

/** One width for every driver card and skeleton so rows never reflow. */
export const DRIVER_CARD_WIDTH = 204;

export function DriverSelection({
  drivers,
  selectedId,
  onSelect,
  total,
  disabled = false,
}: {
  drivers: Driver[];
  selectedId: string | null;
  onSelect: (driver: Driver) => void;
  total: number;
  disabled?: boolean;
}) {
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.row}
        /* Landscape gives width, not height: page through cards sideways. */
      >
        {drivers.map((d, index) => (
          <View key={d.id} style={styles.cell}>
            <DriverCard
              fullName={d.fullName}
              psnId={d.psnId}
              hasJoinedSession={d.hasJoinedSession}
              index={index}
              selected={selectedId === d.id}
              disabled={disabled}
              onPress={() => onSelect(d)}
            />
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <ThemedText variant="labelMd" style={styles.footerText}>
          <ThemedText variant="labelMd" style={styles.count}>
            {total}
          </ThemedText>{" "}
          registered drivers · Swipe for more
        </ThemedText>
      </View>
    </>
  );
}

export const gridStyles = StyleSheet.create({
  /* Shared with DriverLoading so skeletons sit exactly where cards will. */
  scroll: { flexGrow: 0 },
  row: { gap: Space.lg },
  cell: { width: DRIVER_CARD_WIDTH },
  footer: { minHeight: 16, flexDirection: "row", alignItems: "center" },
  footerText: { color: Palette.onSurfaceMuted },
  count: { color: Palette.onSurface, fontVariant: TABULAR },
});

const styles = gridStyles;
