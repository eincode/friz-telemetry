import { ScrollView, StyleSheet, View } from "react-native";

import { Driver, DriverCard } from "@/components/ui/driver-card";
import { Space } from "@/constants/theme";

/** One width for every driver card and skeleton so rows never reflow. */
export const DRIVER_CARD_WIDTH = 204;

export function DriverSelection({
  drivers,
  selectedId,
  onSelect,
  disabled = false,
}: {
  drivers: Driver[];
  selectedId: string | null;
  onSelect: (driver: Driver) => void;
  disabled?: boolean;
}) {
  return (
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
            photoUrl={d.photoUrl}
            index={index}
            selected={selectedId === d.id}
            disabled={disabled}
            onPress={() => onSelect(d)}
          />
        </View>
      ))}
    </ScrollView>
  );
}

export const gridStyles = StyleSheet.create({
  /* Shared with DriverLoading so skeletons sit exactly where cards will.
     The row fills the body's height and stretches each cell (and card) to
     it, down to the body's bottom padding. */
  scroll: { flex: 1 },
  row: { gap: Space.lg },
  cell: { width: DRIVER_CARD_WIDTH },
});

const styles = gridStyles;
