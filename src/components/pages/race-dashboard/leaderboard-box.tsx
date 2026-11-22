import { Box, boxLabelStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, Fonts, Glass, HUE, Palette, Radius, Type } from "@/constants/theme";
import { OverlayStanding, SessionMode, useOverlayStore } from "@/store/overlayStore";
import { useServerStore } from "@/store/serverStore";
import { formatLapTime } from "@/utils/formatLapTime";
import { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

const MODE_LABEL: Record<SessionMode, string> = {
  race: "RACE",
  qualifying: "QUALIFYING",
  practice: "PRACTICE",
};
const LEADER = Palette.warning;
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
  heads: ["INT", "LEADER"],
  // Interval: the server's game-order gap label where it has one (the same
  // text the broadcast overlay shows), else its inferred gap.
  values: (c, isLeader) =>
    isLeader ? ["—", "LEADER"] : [c.gapText ?? formatGap(c.toAhead), formatGap(c.toLeader)],
};

const TIMED_COLUMNS: Columns = {
  heads: ["BEST", "GAP"],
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
      hue="position"
      label="LEADERBOARD"
      right={
        mode ? (
          <ThemedText type="data" style={styles.mode}>
            {MODE_LABEL[mode]}
          </ThemedText>
        ) : null
      }
      style={styles.box}
    >
      {standings.length === 0 ? (
        <ThemedText type="data" style={styles.empty}>
          WAITING FOR DRIVERS
        </ThemedText>
      ) : (
        <>
          <View style={styles.headRow}>
            <ThemedText type="data" style={[styles.head, styles.posCol]}>
              P
            </ThemedText>
            <ThemedText type="data" style={[styles.head, styles.nameCol]}>
              DRIVER
            </ThemedText>
            <ThemedText type="data" style={[styles.head, styles.gapCol]}>
              {columns.heads[0]}
            </ThemedText>
            <ThemedText type="data" style={[styles.head, styles.gapCol]}>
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
                <Animated.View
                  key={c.id}
                  layout={rowLayout}
                  entering={FadeIn.duration(150)}
                  exiting={FadeOut.duration(150)}
                  style={[styles.row, isUser && styles.rowUser, !c.connected && styles.rowDisconnected]}
                >
                  <ThemedText
                    type="data"
                    style={[styles.pos, styles.posCol, isLeader && styles.leaderText, isUser && styles.userText]}
                  >
                    {c.rank}
                  </ThemedText>
                  <ThemedText
                    type="label"
                    numberOfLines={1}
                    style={[styles.name, styles.nameCol, isUser && styles.userText, dim]}
                  >
                    {c.unknown ? UNKNOWN_DRIVER_NAME : (names.get(c.id) ?? `Driver ${c.id}`)}
                  </ThemedText>
                  <ThemedText type="data" style={[styles.gap, styles.gapCol, isUser && styles.userText, dim]}>
                    {first}
                  </ThemedText>
                  <ThemedText
                    type="data"
                    style={[
                      styles.gap,
                      styles.gapCol,
                      isLeader && mode === "race" && styles.leaderText,
                      isUser && styles.userText,
                      dim,
                    ]}
                  >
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

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0 },
  mode: { ...boxLabelStyle, color: Palette.onSurfaceVariant },
  empty: { ...boxLabelStyle, color: Palette.outline },
  list: { flex: 1, minHeight: 0 },
  listContent: { gap: 4 },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
  },
  // Leaderboard headers read in amber.
  head: { ...boxLabelStyle, color: HUE.position.label },
  // Nested tiles: no border; our own row is tinted primary instead of outlined.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: Radius.base,
    backgroundColor: Glass.tile.backgroundColor,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  rowUser: { backgroundColor: alpha(Palette.primary, 0.16) },
  rowDisconnected: { opacity: DISCONNECTED_OPACITY },
  unknownText: { opacity: UNKNOWN_TEXT_OPACITY },
  userText: { color: Palette.primary },
  leaderText: { color: LEADER },
  posCol: { width: 18 },
  nameCol: { flex: 1, minWidth: 0 },
  gapCol: { width: 68, textAlign: "right" },
  pos: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 12,
    lineHeight: 18,
    color: Palette.onSurfaceVariant,
  },
  name: { ...Type.labelLg, fontSize: 13, lineHeight: 18, color: Palette.onSurface },
  gap: {
    fontFamily: Fonts.monoMedium,
    fontVariant: ["tabular-nums"],
    fontSize: 12,
    lineHeight: 18,
    color: Palette.onSurfaceVariant,
  },
});
