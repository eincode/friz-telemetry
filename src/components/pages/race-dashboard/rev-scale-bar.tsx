import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { DataColor, Fonts, TABULAR } from "@/constants/theme";

/*
 * View 4's rev bar: a solid fill over a ×1000 rpm scale, a tick and a number
 * at every thousand. The scale runs to the car's rev limit rounded up to the
 * next thousand, so a 7,500 rpm car reads 0–8 and a 10,000 rpm car 0–10.
 */

const INK = "#ffffff";
const FILL = "#4a86d8";
const LABEL_W = 24;
const BAR_H = 22;

export function RevScaleBar({
  rpm,
  minAlertRpm,
  maxAlertRpm,
}: {
  rpm: number;
  minAlertRpm: number;
  maxAlertRpm: number;
}) {
  const steps = Math.max(1, Math.ceil(maxAlertRpm / 1000));
  const scaleMax = steps * 1000;
  const pct = Math.max(0, Math.min(1, rpm / scaleMax)) * 100;
  // Blue while revving, amber in the shift window, red past the limiter —
  // the same hues as the app's RPM bar.
  const fill = rpm > maxAlertRpm ? DataColor.rpmRedline : minAlertRpm > 0 && rpm >= minAlertRpm ? DataColor.rpmShift : FILL;
  const marks = Array.from({ length: steps + 1 }, (_, i) => i);

  return (
    // Inset by half a label so the end numbers centre on their ticks.
    <View style={styles.root} accessible accessibilityLabel={`${rpm} rpm`}>
      <View style={styles.labels}>
        {marks.map((i) => (
          <ThemedText key={i} style={[styles.label, { left: `${(i / steps) * 100}%` }]}>
            {i}
          </ThemedText>
        ))}
      </View>
      <View style={styles.bar}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fill }]} />
        {marks.map((i) => (
          <View key={i} style={[styles.tick, { left: `${(i / steps) * 100}%` }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginHorizontal: LABEL_W / 2, gap: 4 },
  labels: { height: 18 },
  label: {
    position: "absolute",
    width: LABEL_W,
    marginLeft: -LABEL_W / 2,
    textAlign: "center",
    fontFamily: Fonts.interBold,
    fontVariant: TABULAR,
    fontSize: 16,
    lineHeight: 18,
    color: INK,
  },
  bar: { height: BAR_H },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  tick: { position: "absolute", top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: INK },
});
