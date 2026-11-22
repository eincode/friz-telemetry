import { ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Driver, DriverCard } from "@/components/ui/driver-card";
import { Palette, Space } from "@/constants/theme";

/** Room around the cards for the selected card's outer ring. */
const RING_ROOM = 6;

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
        contentContainerStyle={styles.scrollGrid}
        /* Landscape gives width, not height: page through cards sideways. */
      >
        {drivers.map((d, index) => (
          <View key={d.id} style={styles.scrollCell}>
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

      <View style={styles.pagerRow}>
        <ThemedText variant="bodyMd" style={styles.pagerText}>
          Swipe for more ·{" "}
          <ThemedText variant="monoSm" style={styles.pagerCount}>
            {total}
          </ThemedText>{" "}
          registered drivers
        </ThemedText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -RING_ROOM, marginVertical: -RING_ROOM },
  scrollGrid: { gap: Space.lg, padding: RING_ROOM },
  scrollCell: { width: 204 },
  pagerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pagerText: { color: Palette.onSurfaceVariant },
  pagerCount: { color: Palette.onSurface },
});
