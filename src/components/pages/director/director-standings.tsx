import { Box } from "@/components/pages/race-dashboard/box";
import { formatGap, UNKNOWN_DRIVER_NAME } from "@/components/pages/race-dashboard/leaderboard-box";
import { ThemedText } from "@/components/themed-text";
import { alpha, Fonts, Glass, Palette, Radius, Space, Type } from "@/constants/theme";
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
const LEADER = Palette.primary;
/** Dimming for a driver whose telemetry link is down. */
const DISCONNECTED_OPACITY = 0.4;

// Timing-based ease-out: settles exactly on target, no spring overshoot/jiggle.
const rowLayout = LinearTransition.duration(220).easing(Easing.out(Easing.cubic));

type ListView = "drivers" | "positions";

/** Places the game can focus, laid out four to a row. */
const POSITION_ROWS = Array.from({ length: Math.ceil(FOCUS_POSITIONS / 4) }, (_, r) =>
  Array.from({ length: 4 }, (_, c) => r * 4 + c + 1).filter((p) => p <= FOCUS_POSITIONS),
);

function ViewToggle({ value, onChange }: { value: ListView; onChange: (v: ListView) => void }) {
  return (
    <View style={styles.toggle}>
      {(["drivers", "positions"] as const).map((v) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            onPress={() => onChange(v)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            hitSlop={6}
            style={[styles.toggleSeg, on && styles.toggleSegOn]}
          >
            <ThemedText
              variant={v === "drivers" ? "labelLg" : "monoSm"}
              style={[styles.toggleLabel, on && styles.selectedText]}
            >
              {v === "drivers" ? "Drivers" : `P1–${FOCUS_POSITIONS}`}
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
          {row.map((p) => {
            return (
              <Pressable
                key={p}
                onPress={() => onSelect(p)}
                accessibilityRole="button"
                accessibilityLabel={`Focus position ${p}`}
                style={({ pressed }) => [styles.cell, pressed && styles.rowPressed]}
              >
                <ThemedText style={[styles.cellLabel, p === 1 && styles.leaderText]}>
                  P{p}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * The session's standings sized for touch: tapping a row focuses the camera
 * on that place. Same feed and order as the dashboard leaderboard. The game
 * only has focus keys down to 16th, so rows past that can't be tapped. The
 * toggle swaps the list for a grid of raw places, for drivers not on the server.
 */
export function DirectorStandings({ onFocus }: { onFocus: (rank: number) => void }) {
  const [view, setView] = useState<ListView>("drivers");
  const standings = useOverlayStore((s) => s.standings);
  const roster = useOverlayStore((s) => s.roster);
  const mode = useOverlayStore((s) => s.mode);
  const names = useMemo(() => new Map(roster.map((r) => [r.id, r.name])), [roster]);

  return (
    <Box
      hue="position"
      label="STANDINGS"
      right={
        <View style={styles.headRight}>
          {mode ? (
            <View style={styles.modeBadge}>
              <ThemedText variant="labelSm" style={styles.mode}>
                {MODE_LABEL[mode]}
              </ThemedText>
            </View>
          ) : null}
          <ViewToggle value={view} onChange={setView} />
        </View>
      }
      style={styles.box}
    >
      {view === "positions" ? (
        <PositionGrid onSelect={onFocus} />
      ) : standings.length === 0 ? (
        <View style={styles.emptyWrap}>
          <ThemedText variant="bodyMd" style={styles.empty}>
            Waiting for drivers
          </ThemedText>
        </View>
      ) : (
        <>
          <View style={styles.columns}>
            <ThemedText variant="labelSm" style={[styles.colHead, styles.posCol]}>
              POS
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.colHead, styles.nameCol]}>
              DRIVER
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.colHead, styles.gapCol]}>
              GAP
            </ThemedText>
          </View>
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {standings.map((c) => {
              const isLeader = c.rank === 1;
              const focusable = focusKey(c.rank) !== null;
              return (
                <Animated.View
                  key={c.id}
                  layout={rowLayout}
                  entering={FadeIn.duration(150)}
                  exiting={FadeOut.duration(150)}
                >
                  <Pressable
                    onPress={() => onFocus(c.rank)}
                    disabled={!focusable}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !focusable }}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.rowPressed,
                      !c.connected && styles.rowDisconnected,
                    ]}
                  >
                    <ThemedText style={[styles.pos, isLeader && styles.leaderText]}>
                      {c.rank}
                    </ThemedText>
                    <ThemedText variant="titleMd" numberOfLines={1} style={styles.name}>
                      {c.unknown ? UNKNOWN_DRIVER_NAME : (names.get(c.id) ?? `Driver ${c.id}`)}
                    </ThemedText>
                    <ThemedText
                      variant={isLeader ? "labelSm" : "monoSm"}
                      style={[styles.gap, styles.gapCol, isLeader && styles.leaderText]}
                    >
                      {isLeader ? "LEADER" : formatGap(c.toLeader)}
                    </ThemedText>
                  </Pressable>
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
  headRight: { flexDirection: "row", alignItems: "center", gap: Space.sm },
  modeBadge: {
    minHeight: 24,
    paddingHorizontal: Space.md,
    justifyContent: "center",
    borderRadius: Radius.full,
    backgroundColor: Glass.tile.backgroundColor,
  },
  mode: { color: Palette.onSurfaceVariant },
  toggle: {
    flexDirection: "row",
    padding: 3,
    gap: 2,
    borderRadius: Radius.full,
    backgroundColor: Glass.tile.backgroundColor,
  },
  toggleSeg: {
    minHeight: 30,
    paddingHorizontal: Space.md,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
  },
  toggleSegOn: { backgroundColor: alpha(Palette.primary, 0.18) },
  toggleLabel: { color: Palette.onSurfaceVariant },
  grid: { flex: 1, minHeight: 0, gap: Space.sm },
  gridRow: { flex: 1, flexDirection: "row", gap: Space.sm },
  cell: {
    ...Glass.tile,
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  cellLabel: {
    ...Type.monoLg,
    fontSize: 22,
    lineHeight: 26,
    color: Palette.onSurface,
  },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { color: Palette.onSurfaceVariant },
  columns: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingHorizontal: Space.lg,
  },
  colHead: { color: Palette.warning },
  posCol: { width: 30 },
  nameCol: { flex: 1 },
  gapCol: { minWidth: 72, textAlign: "right" },
  list: { flex: 1, minHeight: 0 },
  listContent: { gap: Space.sm },
  row: {
    ...Glass.tile,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    minHeight: 52,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
  },
  rowPressed: { backgroundColor: alpha(Palette.primary, 0.16) },
  rowDisconnected: { opacity: DISCONNECTED_OPACITY },
  selectedText: { color: Palette.primary },
  leaderText: { color: LEADER },
  pos: {
    ...Type.monoMd,
    width: 30,
    fontFamily: Fonts.monoSemiBold,
    fontSize: 20,
    lineHeight: 24,
    color: Palette.onSurfaceVariant,
  },
  name: { flex: 1, minWidth: 0, color: Palette.onSurface },
  gap: { color: Palette.onSurfaceVariant },
});
