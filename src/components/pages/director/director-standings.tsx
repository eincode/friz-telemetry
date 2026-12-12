import { DirectorCard } from "@/components/pages/director/director-controls";
import { formatGap, UNKNOWN_DRIVER_NAME } from "@/components/pages/race-dashboard/leaderboard-box";
import { ThemedText } from "@/components/themed-text";
import { StatusDot, StatusIndicator } from "@/components/ui/status-indicator";
import { Glass, Palette, Radius, Space, TABULAR } from "@/constants/theme";
import { FOCUS_POSITIONS, focusKey } from "@/service/directorCommand";
import { SessionMode, useOverlayStore } from "@/store/overlayStore";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

const MODE_LABEL: Record<SessionMode, string> = {
  race: "Race",
  qualifying: "Qualifying",
  practice: "Practice",
};

/** Fixed row height: state (pressed, offline) never resizes a row. */
const ROW_HEIGHT = 44;
/** Column widths shared by the header row and every standings row. */
const POS_WIDTH = 32;
const DOT_SIZE = 8;
const GAP_WIDTH = 84;

// Timing-based ease-out: settles exactly on target, no spring overshoot/jiggle.
const rowLayout = LinearTransition.duration(220).easing(Easing.out(Easing.cubic));

type ListView = "drivers" | "positions";

const VIEWS: { id: ListView; label: string; a11y: string }[] = [
  { id: "drivers", label: "Drivers", a11y: "Drivers on the server" },
  { id: "positions", label: `P1–${FOCUS_POSITIONS}`, a11y: `Positions 1 to ${FOCUS_POSITIONS}` },
];

/** Places the game can focus, laid out four to a row. */
const POSITION_ROWS = Array.from({ length: Math.ceil(FOCUS_POSITIONS / 4) }, (_, r) =>
  Array.from({ length: 4 }, (_, c) => r * 4 + c + 1).filter((p) => p <= FOCUS_POSITIONS),
);

/**
 * Two-segment control (DESIGN.md → Shapes: 6px, no pills). The selected
 * segment takes the solid primary fill; the other stays quiet. Segments keep
 * a fixed size, so switching never shifts the header.
 */
function ViewToggle({ value, onChange }: { value: ListView; onChange: (v: ListView) => void }) {
  return (
    <View style={styles.toggle} accessibilityRole="tablist">
      {VIEWS.map((v) => {
        const on = v.id === value;
        return (
          <Pressable
            key={v.id}
            onPress={() => onChange(v.id)}
            accessibilityRole="tab"
            accessibilityLabel={v.a11y}
            accessibilityState={{ selected: on }}
            hitSlop={6}
            style={({ pressed }) => [
              styles.toggleSeg,
              on ? styles.toggleSegOn : pressed && styles.toggleSegPressed,
            ]}
          >
            <ThemedText
              variant="labelLg"
              numberOfLines={1}
              style={[styles.toggleLabel, on && styles.toggleLabelOn]}
            >
              {v.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Every place the game can focus, whoever is in it. Not every driver in the
 * race is on the server, so its standings can skip places; this reaches them all.
 */
function PositionGrid({ onSelect }: { onSelect: (rank: number) => void }) {
  return (
    <View style={styles.grid}>
      {POSITION_ROWS.map((row, i) => (
        <View key={i} style={styles.gridRow}>
          {row.map((p) => (
            <Pressable
              key={p}
              onPress={() => onSelect(p)}
              accessibilityRole="button"
              accessibilityLabel={`Focus camera on position ${p}`}
              style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
            >
              <ThemedText variant="readoutMd" style={styles.cellLabel}>
                P{p}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * The session's standings sized for touch: tapping anywhere on a row focuses
 * the camera on that place. Same feed and order as the dashboard leaderboard.
 * The game only has focus keys down to 16th, so rows past that can't be
 * tapped. The toggle swaps the list for a grid of raw places, for drivers not
 * on the server.
 */
export function DirectorStandings({ onFocus }: { onFocus: (rank: number) => void }) {
  const [view, setView] = useState<ListView>("drivers");
  const standings = useOverlayStore((s) => s.standings);
  const roster = useOverlayStore((s) => s.roster);
  const mode = useOverlayStore((s) => s.mode);
  const names = useMemo(() => new Map(roster.map((r) => [r.id, r.name])), [roster]);

  return (
    <DirectorCard
      title="Standings"
      right={
        <>
          {mode ? (
            <ThemedText variant="labelMd" numberOfLines={1} style={styles.mode}>
              {MODE_LABEL[mode]}
            </ThemedText>
          ) : null}
          <ViewToggle value={view} onChange={setView} />
        </>
      }
      style={styles.card}
    >
      {view === "positions" ? (
        <PositionGrid onSelect={onFocus} />
      ) : standings.length === 0 ? (
        <View style={styles.emptyWrap}>
          <StatusIndicator kind="waiting" label="Waiting for drivers" />
        </View>
      ) : (
        <View style={styles.table}>
          <View
            style={styles.columns}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <ThemedText variant="labelMd" style={[styles.colHead, styles.posCol]}>
              Pos
            </ThemedText>
            <View style={styles.dotCol} />
            <ThemedText variant="labelMd" style={[styles.colHead, styles.nameCol]}>
              Driver
            </ThemedText>
            <ThemedText variant="labelMd" style={[styles.colHead, styles.gapCol]}>
              Gap
            </ThemedText>
          </View>
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {standings.map((c) => {
              const isLeader = c.rank === 1;
              const focusable = focusKey(c.rank) !== null;
              const name = c.unknown
                ? UNKNOWN_DRIVER_NAME
                : (names.get(c.id) ?? `Driver ${c.id}`);
              // Unknown rows are placeholders; offline drivers keep their row
              // but go dim with a hollow grey dot (never red).
              const dim = c.unknown || !c.connected;
              const gap = isLeader ? "LEADER" : formatGap(c.toLeader);
              return (
                <Animated.View
                  key={c.id}
                  layout={rowLayout}
                  entering={FadeIn.duration(150)}
                  exiting={FadeOut.duration(150)}
                  style={styles.rowWrap}
                >
                  <Pressable
                    onPress={() => onFocus(c.rank)}
                    disabled={!focusable}
                    accessibilityRole="button"
                    accessibilityLabel={`P${c.rank}, ${name}${
                      c.unknown ? "" : c.connected ? "" : ", offline"
                    }, ${isLeader ? "leader" : `gap ${gap}`}`}
                    accessibilityHint={focusable ? "Focuses the camera on this place" : undefined}
                    accessibilityState={{ disabled: !focusable }}
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  >
                    <ThemedText
                      variant="readoutMd"
                      style={[styles.pos, styles.posCol, dim && styles.dimText]}
                    >
                      {c.rank}
                    </ThemedText>
                    <View style={styles.dotCol}>
                      {c.unknown ? null : (
                        <StatusDot kind={c.connected ? "online" : "offline"} size={DOT_SIZE} />
                      )}
                    </View>
                    <ThemedText
                      variant="titleMd"
                      numberOfLines={1}
                      style={[styles.name, styles.nameCol, dim && styles.dimText]}
                    >
                      {name}
                    </ThemedText>
                    <ThemedText
                      variant={isLeader ? "labelSm" : "readoutSm"}
                      numberOfLines={1}
                      style={[styles.gap, styles.gapCol, dim && styles.dimText]}
                    >
                      {gap}
                    </ThemedText>
                  </Pressable>
                </Animated.View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </DirectorCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minHeight: 0 },
  mode: { color: Palette.onSurfaceMuted },

  toggle: {
    flexDirection: "row",
    padding: 2,
    gap: 2,
    borderRadius: Radius.base,
    backgroundColor: Glass.tile.backgroundColor,
  },
  toggleSeg: {
    minHeight: 28,
    minWidth: 72,
    paddingHorizontal: Space.md,
    alignItems: "center",
    justifyContent: "center",
    // Inner fill nested in the 6px track (DESIGN.md → rounded.sm).
    borderRadius: Radius.sm,
  },
  toggleSegOn: { backgroundColor: Palette.primary },
  toggleSegPressed: { backgroundColor: Glass.pressed },
  toggleLabel: { color: Palette.onSurfaceMuted, fontVariant: TABULAR },
  toggleLabelOn: { color: Palette.onPrimary },

  grid: { flex: 1, minHeight: 0, gap: Space.sm },
  gridRow: { flex: 1, flexDirection: "row", gap: Space.sm },
  cell: {
    ...Glass.tile,
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  cellLabel: { color: Palette.onSurface },

  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center" },

  table: { flex: 1, minHeight: 0, gap: Space.xs },
  columns: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingHorizontal: Space.sm,
  },
  colHead: { color: Palette.onSurfaceMuted },
  posCol: { width: POS_WIDTH },
  dotCol: { width: DOT_SIZE, alignItems: "center", justifyContent: "center" },
  nameCol: { flex: 1, minWidth: 0 },
  gapCol: { width: GAP_WIDTH, textAlign: "right" },

  list: { flex: 1, minHeight: 0 },
  // Hairline separator inside the fixed height, so every row is the same size.
  rowWrap: {
    height: ROW_HEIGHT,
    borderBottomWidth: 1,
    borderBottomColor: Glass.divider,
  },
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingHorizontal: Space.sm,
    borderRadius: Radius.base,
  },
  pressed: { backgroundColor: Glass.cardActive.backgroundColor },
  pos: { color: Palette.onSurface },
  name: { color: Palette.onSurface },
  gap: { color: Palette.onSurfaceMuted },
  dimText: { color: Palette.onSurfaceDim },
});
