import { Box } from "@/components/pages/race-dashboard/box";
import { BigValue } from "@/components/pages/race-dashboard/big-value";

export function LapBox({
  currentLap,
  totalLap,
}: {
  currentLap: number;
  totalLap: number;
}) {
  // "drive" (primary) rather than "lap": violet is kept for personal bests.
  return (
    <Box hue="drive" label="LAP" style={{ flex: 1 }}>
      <BigValue value={String(currentLap)} of={String(totalLap)} />
    </Box>
  );
}
