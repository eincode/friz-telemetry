import { Box, captionStyle, smallFigureStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { DataColor, Glass, Palette, Radius, Space, Type } from "@/constants/theme";
import { OverlayStanding, SessionMode, useOverlayStore } from "@/store/overlayStore";
import { useServerStore } from "@/store/serverStore";
import { formatLapTime } from "@/utils/formatLapTime";
import { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

const MODE_LABEL: Record<SessionMode, string> = {
  race: "Race",
  qualifying: "Qualifying",
  practice: "Practice",
};
/** Dimming for a driver whose telemetry link is down. */
const DISCONNECTED_OPACITY = 0.4;
/** Name and gap text for a place the game reports no connected driver in. */
export const UNKNOWN_DRIVER_NAME = "Unknown driver";
const UNKNOWN_GAP_TEXT = "---";
/** Opacity of an unknown row's text, so it reads as a placeholder. */
const UNKNOWN_TEXT_OPACITY = 0.55;

// Timing-based ease-out: settles exactly on target, no spring overshoot/jiggle.
const rowLayout = LinearTransition.duration(220).easing(Easing.out(Easing.cubic));

/** "+0.412" under a minute, "+1:02.345" above; "--" when there is no gap. */
export function formatGap(s: number | null): string {
  if (s === null) return "--";
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(3);
  return m > 0 ? `+${m}:${rest.padStart(6, "0")}` : `+${rest}`;
}

/** Two value columns per row, by session mode. */
interface Columns {
  heads: [string, string];
  values: (c: OverlayStanding, isLeader: boolean) => [string, string];
}

const RACE_COLUMNS: Columns = {
  heads: ["Interval", "Leader"],
  // Interval: the server's game-order gap label where it has one (the same
  // text the broadcast overlay shows), else its inferred gap.
  values: (c, isLeader) =>
    isLeader ? ["—", "Leader"] : [c.gapText ?? formatGap(c.toAhead), formatGap(c.toLeader)],
};

const TIMED_COLUMNS: Columns = {
  heads: ["Best", "Gap"],
  values: (c, isLeader) => [formatLapTime(c.bestLapMs), isLeader ? "—" : formatGap(c.toLeader)],
};

/**
 * Everyone in the server session, in the same order as the broadcast
 * overlay's leaderboard: the places each driver's game reports by default, or
 * the server's inferred order when the overlay control switches to it.
 * Places the game counts but no connected driver reports show as unknown
 * rows, so the ranks after them stay right. A race shows the interval and
 * the gap to the leader; qualifying and practice show each driver's session
 * best and its gap to the fastest. Order and gaps refresh together once a
 * second, so drivers trading places don't keep reshuffling the rows. Reads
 * the overlay feed itself so its updates only redraw this box.
 */
export function LeaderboardBox() {
  const standings = useOverlayStore((s) => s.standings);
  const roster = useOverlayStore((s) => s.roster);
  const mode = useOverlayStore((s) => s.mode);
  const selfId = useServerStore((s) => s.driverId);
  const names = useMemo(() => new Map(roster.map((r) => [r.id, r.name])), [roster]);
  const columns = mode === "race" || mode === null ? RACE_COLUMNS : TIMED_COLUMNS;

  return (
    <Box
      label="Leaderboard"
      right={
        mode ? (
          <ThemedText variant="labelMd" style={captionStyle}>
            {MODE_LABEL[mode]}
          </ThemedText>
        ) : null
      }
      style={styles.box}
    >
      {standings.length === 0 ? (
        <ThemedText variant="bodySm" style={styles.empty}>
          Waiting for drivers
        </ThemedText>
      ) : (
        <>
          <View style={styles.headRow}>
            <ThemedText variant="labelSm" style={[styles.head, styles.posCol]}>
              P
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.head, styles.nameCol]}>
              Driver
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.head, styles.gapCol]}>
              {columns.heads[0]}
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.head, styles.gapCol]}>
              {columns.heads[1]}
            </ThemedText>
          </View>
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            {standings.map((c) => {
              const isUser = c.id === selfId;
              const isLeader = c.rank === 1;
              const [first, second] = c.unknown
                ? [UNKNOWN_GAP_TEXT, UNKNOWN_GAP_TEXT]
                : columns.values(c, isLeader);
              const dim = c.unknown && styles.unknownText;
              return (
                // Fixed height; our row only changes tint, never layout.
                <Animated.View
                  key={c.id}
                  layout={rowLayout}
                  entering={FadeIn.duration(150)}
                  exiting={FadeOut.duration(150)}
                  style={[styles.row, isUser && styles.rowUser, !c.connected && styles.rowDisconnected]}
                >
                  <ThemedText style={[styles.pos, styles.posCol, isUser && styles.userText]}>{c.rank}</ThemedText>
                  <ThemedText
                    variant="labelLg"
                    numberOfLines={1}
                    style={[styles.name, styles.nameCol, isUser && styles.userText, dim]}
                  >
                    {c.unknown ? UNKNOWN_DRIVER_NAME : (names.get(c.id) ?? `Driver ${c.id}`)}
                  </ThemedText>
                  <ThemedText numberOfLines={1} style={[styles.gap, styles.gapCol, isUser && styles.userText, dim]}>
                    {first}
                  </ThemedText>
                  <ThemedText numberOfLines={1} style={[styles.gap, styles.gapCol, isUser && styles.userText, dim]}>
                    {second}
                  </ThemedText>
                </Animated.View>
              );
            })}
          </ScrollView>
        </>
      )}
    </Box>
  );
}

/** Every row the same height, so standings never shift the layout. */
const ROW_H = 26;

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0 },
  empty: { color: Palette.onSurfaceMuted },
  list: { flex: 1, minHeight: 0 },
  listContent: { gap: Space.xs },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    paddingHorizontal: Space.md - 2,
  },
  head: { color: Palette.onSurfaceMuted },
  // Borderless tonal rows. Every row carries a transparent 1px border so the
  // active tint's border on our own row doesn't move any text.
  row: {
    height: ROW_H,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    borderRadius: Radius.base,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: Glass.tile.backgroundColor,
    paddingHorizontal: Space.md - 3,
  },
  rowUser: Glass.cardActive,
  rowDisconnected: { opacity: DISCONNECTED_OPACITY },
  unknownText: { opacity: UNKNOWN_TEXT_OPACITY },
  userText: { color: DataColor.self },
  posCol: { width: 18 },
  nameCol: { flex: 1, minWidth: 0 },
  // 12px tabular: "+1:02.345" fits with room to spare.
  gapCol: { width: 72, textAlign: "right" },
  pos: { ...smallFigureStyle, fontFamily: Type.labelLg.fontFamily, color: Palette.onSurfaceMuted },
  name: { color: Palette.onSurface },
  gap: { ...smallFigureStyle, color: Palette.onSurfaceMuted },
});
