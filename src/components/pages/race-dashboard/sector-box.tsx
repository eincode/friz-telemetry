import { StyleSheet, View } from "react-native";

import { Box, boxLabelStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, Fonts, Palette, Radius, Type } from "@/constants/theme";
import { SectorTimes } from "@/utils/telemetry.ts/sectorTimer";

/** Violet only for personal bests. */
const BEST = Palette.tertiary;
const LAST = Palette.onSurfaceVariant;
const LIVE = Palette.primary;

/** S.sss under a minute, M:SS.sss above. */
function formatSector(ms: number | null | undefined): string {
  if (ms == null) return "--.---";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const f = Math.floor(ms % 1000);
  const ss = `${m > 0 ? String(s).padStart(2, "0") : s}.${String(f).padStart(3, "0")}`;
  return m > 0 ? `${m}:${ss}` : ss;
}

/** Purple beats the session best, green beats the last lap. */
function sectorColor(ms: number, best: number | null, last: number | undefined): string {
  if (best === null || ms < best) return BEST;
  if (last !== undefined && ms < last) return Palette.secondary;
  return Palette.onSurface;
}

export function SectorBox({ sectors, currentLapMs }: { sectors: SectorTimes; currentLapMs: number }) {
  const { count, current, lap, sectorStartMs, lastLap, best } = sectors;

  return (
    <Box hue="times" label="SECTORS" style={styles.box}>
      {count === 0 ? (
        <ThemedText style={styles.empty}>WAITING FOR TRACK MATCH</ThemedText>
      ) : (
        <View style={styles.table}>
          <View style={styles.row}>
            <ThemedText style={[styles.head, styles.nameCol]}> </ThemedText>
            <ThemedText style={[styles.head, styles.cell]}>THIS LAP</ThemedText>
            <ThemedText style={[styles.head, styles.cell, { color: LAST }]}>LAST</ThemedText>
            <ThemedText style={[styles.head, styles.cell, { color: BEST }]}>BEST</ThemedText>
          </View>

          {Array.from({ length: count }, (_, i) => {
            const done = lap[i];
            const live = i === current ? Math.max(0, currentLapMs - sectorStartMs) : undefined;
            const color =
              done !== undefined ? sectorColor(done, best[i] ?? null, lastLap?.[i]) : live !== undefined ? LIVE : Palette.outline;
            return (
              <View key={i} style={[styles.row, i === current && styles.currentRow]}>
                <ThemedText style={[styles.name, styles.nameCol]}>S{i + 1}</ThemedText>
                <ThemedText style={[styles.value, styles.cell, { color }]}>{formatSector(done ?? live)}</ThemedText>
                <ThemedText style={[styles.value, styles.cell, { color: LAST }]}>{formatSector(lastLap?.[i])}</ThemedText>
                <ThemedText style={[styles.value, styles.cell, { color: BEST }]}>{formatSector(best[i])}</ThemedText>
              </View>
            );
          })}
        </View>
      )}
    </Box>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0 },
  table: { gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  currentRow: { backgroundColor: alpha(Palette.primary, 0.1) },
  nameCol: { width: 28 },
  cell: { flex: 1, textAlign: "right" },
  head: { ...boxLabelStyle, color: Palette.primary },
  name: { ...Type.monoSm, color: Palette.onSurfaceVariant },
  value: {
    fontFamily: Fonts.monoSemiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 15,
    lineHeight: 20,
  },
  empty: { ...boxLabelStyle, color: Palette.outline },
});
