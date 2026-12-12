import { StyleSheet, View } from "react-native";

import { Box } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { DataColor, Glass, Palette, Radius, Space } from "@/constants/theme";
import { SectorTimes } from "@/utils/telemetry.ts/sectorTimer";

/** Indigo only for personal bests. */
const BEST = DataColor.best;
const LAST = Palette.onSurfaceMuted;
/** The sector being driven right now. */
const LIVE = Palette.onSurface;
/** A sector not reached yet this lap. */
const PENDING = Palette.onSurfaceDim;

/** S.sss under a minute, M:SS.sss above. */
function formatSector(ms: number | null | undefined): string {
  if (ms == null) return "--.---";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const f = Math.floor(ms % 1000);
  const ss = `${m > 0 ? String(s).padStart(2, "0") : s}.${String(f).padStart(3, "0")}`;
  return m > 0 ? `${m}:${ss}` : ss;
}

/** Indigo beats the session best, green beats the last lap. */
function sectorColor(ms: number, best: number | null, last: number | undefined): string {
  if (best === null || ms < best) return BEST;
  if (last !== undefined && ms < last) return DataColor.faster;
  return Palette.onSurface;
}

export function SectorBox({ sectors, currentLapMs }: { sectors: SectorTimes; currentLapMs: number }) {
  const { count, current, lap, sectorStartMs, lastLap, best } = sectors;

  return (
    <Box label="Sectors" style={styles.box}>
      {count === 0 ? (
        <ThemedText variant="bodySm" style={styles.empty}>
          Waiting for track match
        </ThemedText>
      ) : (
        <View style={styles.table}>
          <View style={styles.headRow}>
            <View style={styles.nameCol} />
            <ThemedText variant="labelSm" style={[styles.head, styles.cell]}>
              This lap
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.head, styles.cell]}>
              Last
            </ThemedText>
            <ThemedText variant="labelSm" style={[styles.head, styles.cell]}>
              Best
            </ThemedText>
          </View>

          {Array.from({ length: count }, (_, i) => {
            const done = lap[i];
            const live = i === current ? Math.max(0, currentLapMs - sectorStartMs) : undefined;
            const color =
              done !== undefined ? sectorColor(done, best[i] ?? null, lastLap?.[i]) : live !== undefined ? LIVE : PENDING;
            return (
              // Fixed height; the live sector only changes tint, never layout.
              <View key={i} style={[styles.row, i === current && styles.currentRow]}>
                <ThemedText variant="labelMd" style={[styles.name, styles.nameCol]}>
                  S{i + 1}
                </ThemedText>
                <ThemedText variant="readoutSm" style={[styles.cell, { color }]}>
                  {formatSector(done ?? live)}
                </ThemedText>
                <ThemedText variant="readoutSm" style={[styles.cell, { color: LAST }]}>
                  {formatSector(lastLap?.[i])}
                </ThemedText>
                <ThemedText variant="readoutSm" style={[styles.cell, { color: BEST }]}>
                  {formatSector(best[i])}
                </ThemedText>
              </View>
            );
          })}
        </View>
      )}
    </Box>
  );
}

const ROW_H = 24;

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0 },
  table: { gap: Space.xs / 2 },
  headRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: Space.sm },
  row: {
    height: ROW_H,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Space.sm,
    borderRadius: Radius.base,
  },
  // Borderless active tint: a tonal shift, not a nested box.
  currentRow: { backgroundColor: Glass.cardActive.backgroundColor },
  nameCol: { width: 28 },
  cell: { flex: 1, textAlign: "right" },
  head: { color: Palette.onSurfaceMuted },
  name: { color: Palette.onSurfaceMuted },
  empty: { color: Palette.onSurfaceMuted },
});
